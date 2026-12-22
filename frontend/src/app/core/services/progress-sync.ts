import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, inject, PLATFORM_ID, Service, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { LearningApi, type ProgressSnapshot, type SyncOp } from '../api/learning-api';

const OUTBOX_PREFIX = 'fsm.outbox.v1.';
const IMPORT_DONE_PREFIX = 'fsm.import.done.';
const IMPORT_PENDING_PREFIX = 'fsm.import.pending.';
/** Recovery copy of the browser's progress, written before the first upload and never deleted by the app. */
export const BACKUP_KEY = 'fsm.progress.v1.backup';
const KEY_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const NOTE_MAX = 10_000;
const MAX_BACKOFF_MS = 60_000;

export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error';

export interface MigrationOutcome {
  state: ProgressSnapshot;
  skipped: string[];
  noteConflicts: string[];
}

/**
 * Sends a signed-in learner's changes to the API.
 *
 * Changes go into a per-user outbox in localStorage first, so nothing is lost when offline or when the tab
 * closes; the outbox is flushed in order, with backoff, and again when the browser comes back online.
 * Repeated changes to the same lesson collapse to the latest one (quiz attempts are all kept).
 */
@Service()
export class ProgressSync {
  private readonly api = inject(LearningApi);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private userId: string | null = null;
  private flushing: Promise<boolean> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private backoff = 2_000;

  readonly status = signal<SyncStatus>('idle');
  readonly pending = signal(0);

  constructor() {
    if (this.isBrowser) {
      const online = () => void this.flush();
      window.addEventListener('online', online);
      inject(DestroyRef).onDestroy(() => {
        window.removeEventListener('online', online);
        clearTimeout(this.retryTimer);
      });
    }
  }

  /** Starts syncing for this user (null when signed out). */
  setUser(userId: string | null): void {
    this.userId = userId;
    clearTimeout(this.retryTimer);
    this.backoff = 2_000;
    this.pending.set(userId ? this.readOutbox().length : 0);
    this.status.set('idle');
  }

  enqueue(op: SyncOp): void {
    if (!this.userId || !KEY_RE.test(op.key)) {
      return;
    }
    const outbox = this.readOutbox();
    const collapsible = op.kind !== 'quiz';
    const next = collapsible ? outbox.filter((o) => !(o.kind === op.kind && o.key === op.key)) : outbox;
    next.push(op);
    this.writeOutbox(next);
    void this.flush();
  }

  /** Sends queued changes. Resolves true when the outbox is empty afterwards. */
  flush(): Promise<boolean> {
    if (!this.userId || !this.isBrowser) {
      return Promise.resolve(false);
    }
    this.flushing ??= this.doFlush().finally(() => {
      this.flushing = null;
    });
    return this.flushing;
  }

  /**
   * Uploads the browser's anonymous progress to the account once. Idempotent: the import id is saved before
   * sending, so a retry after a lost response replays the same import instead of creating a second one.
   * Local data is only ever copied, never deleted. Returns null when there was nothing to import or it
   * already happened; throws when the upload failed (it will be tried again on the next sign-in).
   */
  async migrate(local: ProgressSnapshot): Promise<MigrationOutcome | null> {
    const userId = this.userId;
    if (!userId || !this.isBrowser) {
      return null;
    }
    if (localStorage.getItem(IMPORT_DONE_PREFIX + userId)) {
      return null;
    }
    const state = sanitize(local);
    if (isEmpty(state)) {
      safeSet(IMPORT_DONE_PREFIX + userId, 'empty');
      return null;
    }
    if (!localStorage.getItem(BACKUP_KEY)) {
      safeSet(BACKUP_KEY, JSON.stringify({ savedAt: new Date().toISOString(), state: local }));
    }
    let importId = localStorage.getItem(IMPORT_PENDING_PREFIX + userId);
    if (!importId) {
      importId = crypto.randomUUID();
      safeSet(IMPORT_PENDING_PREFIX + userId, importId);
    }
    const result = await this.api.importLocal(importId, state);
    // Only now, with the server's confirmation in hand, record the import as done.
    safeSet(IMPORT_DONE_PREFIX + userId, result.importId);
    localStorage.removeItem(IMPORT_PENDING_PREFIX + userId);
    return { state: result.state, skipped: result.skipped, noteConflicts: result.noteConflicts };
  }

  private async doFlush(): Promise<boolean> {
    clearTimeout(this.retryTimer);
    const userId = this.userId;
    let outbox = this.readOutbox();
    if (!outbox.length) {
      this.status.set('idle');
      return true;
    }
    this.status.set('syncing');
    while (outbox.length && this.userId === userId) {
      const op = outbox[0]!;
      try {
        await this.api.send(op);
      } catch (err) {
        if (err instanceof HttpErrorResponse && err.status >= 400 && err.status < 500 && err.status !== 401 && err.status !== 408 && err.status !== 429) {
          // The server will never accept this change (e.g. a lesson that no longer exists): drop it, keep going.
        } else {
          this.status.set(err instanceof HttpErrorResponse && err.status === 0 ? 'offline' : 'error');
          this.retryTimer = setTimeout(() => void this.flush(), this.backoff);
          this.backoff = Math.min(this.backoff * 2, MAX_BACKOFF_MS);
          return false;
        }
      }
      // Re-read: new changes may have been queued while this request was in flight.
      outbox = this.readOutbox();
      const index = outbox.findIndex((o) => sameOp(o, op));
      if (index >= 0) {
        outbox.splice(index, 1);
      }
      this.writeOutbox(outbox);
    }
    this.backoff = 2_000;
    this.status.set('idle');
    return outbox.length === 0;
  }

  private readOutbox(): SyncOp[] {
    if (!this.userId || !this.isBrowser) {
      return [];
    }
    try {
      const raw = localStorage.getItem(OUTBOX_PREFIX + this.userId);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as SyncOp[]) : [];
    } catch {
      return [];
    }
  }

  private writeOutbox(ops: SyncOp[]): void {
    if (this.userId) {
      safeSet(OUTBOX_PREFIX + this.userId, JSON.stringify(ops));
    }
    this.pending.set(ops.length);
  }
}

function sameOp(a: SyncOp, b: SyncOp): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage full or blocked: the in-memory state still works.
  }
}

function isEmpty(s: ProgressSnapshot): boolean {
  return !s.completed.length && !s.bookmarks.length && !s.recent.length && !Object.keys(s.notes).length && !Object.keys(s.quizzes).length;
}

/** Keeps only entries the API will accept, so one bad value cannot block the whole import. */
export function sanitize(s: ProgressSnapshot): ProgressSnapshot {
  const keys = (list: unknown) => (Array.isArray(list) ? [...new Set(list.filter((k): k is string => typeof k === 'string' && KEY_RE.test(k)))].slice(0, 5000) : []);
  const notes: Record<string, string> = {};
  for (const [k, v] of Object.entries(s.notes ?? {})) {
    if (KEY_RE.test(k) && typeof v === 'string' && v.trim() && v.length <= NOTE_MAX) {
      notes[k] = v;
    }
  }
  const quizzes: Record<string, { score: number; total: number }> = {};
  for (const [k, v] of Object.entries(s.quizzes ?? {})) {
    if (KEY_RE.test(k) && v && Number.isInteger(v.score) && Number.isInteger(v.total) && v.total >= 1 && v.total <= 100 && v.score >= 0 && v.score <= v.total) {
      quizzes[k] = { score: v.score, total: v.total };
    }
  }
  const recent = (Array.isArray(s.recent) ? s.recent : [])
    .filter((r) => r && KEY_RE.test(`${r.domainId}/${r.topicId}`) && Number.isFinite(r.at))
    .slice(0, 100)
    .map((r) => ({ domainId: r.domainId, topicId: r.topicId, title: String(r.title ?? '').slice(0, 300), at: r.at }));
  return { version: 1, completed: keys(s.completed), bookmarks: keys(s.bookmarks), recent, notes, quizzes };
}
