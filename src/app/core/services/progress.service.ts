import { computed, effect, inject, PLATFORM_ID, Service, signal, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { LearningApi, type SyncOp } from '../api/learning-api';
import { AuthService } from '../auth/auth.service';
import { type MigrationOutcome, ProgressSync } from './progress-sync';

export interface RecentLesson {
  domainId: string;
  topicId: string;
  title: string;
  at: number;
}

export interface QuizResult {
  score: number;
  total: number;
}

interface ProgressState {
  version: 1;
  completed: string[];
  bookmarks: string[];
  recent: RecentLesson[];
  notes: Record<string, string>;
  quizzes: Record<string, QuizResult>;
}

/** Progress of visitors who are not signed in. Kept as it is when they sign in (it is copied, not moved). */
const STORAGE_KEY = 'fsm.progress.v1';
/** Per-account cache of the server copy, so a signed-in page shows progress before the API answers. */
const USER_KEY_PREFIX = 'fsm.progress.user.';
const MAX_RECENT = 12;
const MIGRATION_RETRY_MS = 30_000;

const EMPTY: ProgressState = { version: 1, completed: [], bookmarks: [], recent: [], notes: {}, quizzes: {} };

/**
 * Learner progress: completion, bookmarks, recently viewed, notes and quiz scores.
 *
 * Signed out, progress lives in localStorage on this device. Signed in, the account on the server is the
 * source of truth: changes apply locally at once and are queued for the API (see ProgressSync), and the
 * first sign-in uploads the device's existing progress. Components only see the signals below either way.
 * State is only read in the browser after hydration (see App), so server and client renders match.
 */
@Service()
export class ProgressService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly auth = inject(AuthService);
  private readonly sync = inject(ProgressSync);
  private readonly api = inject(LearningApi);
  private readonly state = signal<ProgressState>(EMPTY);
  private storageKey = STORAGE_KEY;
  private currentUser: string | null = null;

  readonly ready = signal(false);
  readonly completed = computed(() => new Set(this.state().completed));
  readonly bookmarks = computed(() => this.state().bookmarks);
  readonly bookmarkSet = computed(() => new Set(this.state().bookmarks));
  readonly recent = computed(() => this.state().recent);
  readonly lastVisited = computed<RecentLesson | undefined>(() => this.state().recent[0]);
  readonly notes = computed(() => this.state().notes);
  readonly quizzes = computed(() => this.state().quizzes);

  /** Where progress is saved right now, for status messages. */
  readonly syncStatus = this.sync.status;
  readonly pendingChanges = this.sync.pending;
  /** Result of uploading this device's progress on first sign-in, for a one-time notice. */
  readonly migration = signal<MigrationOutcome | null>(null);

  constructor() {
    if (this.isBrowser) {
      effect(() => {
        const userId = this.auth.user()?.id ?? null;
        if (this.ready()) {
          untracked(() => this.switchUser(userId));
        }
      });
    }
  }

  /** Load persisted state. Called once, in the browser, after the first render. */
  init(): void {
    if (!this.isBrowser || this.ready()) {
      return;
    }
    this.state.set(read(STORAGE_KEY));
    this.ready.set(true);
  }

  isCompleted(key: string): boolean {
    return this.completed().has(key);
  }

  toggleCompleted(key: string): void {
    const on = !this.isCompleted(key);
    this.patch((s) => ({ ...s, completed: toggle(s.completed, key) }), { kind: 'progress', key, on });
  }

  isBookmarked(key: string): boolean {
    return this.bookmarkSet().has(key);
  }

  toggleBookmark(key: string): void {
    const on = !this.isBookmarked(key);
    this.patch((s) => ({ ...s, bookmarks: toggle(s.bookmarks, key) }), { kind: 'bookmark', key, on });
  }

  recordVisit(entry: Omit<RecentLesson, 'at'>): void {
    if (!this.isBrowser) {
      return;
    }
    this.patch(
      (s) => ({
        ...s,
        recent: [
          { ...entry, at: Date.now() },
          ...s.recent.filter((r) => !(r.domainId === entry.domainId && r.topicId === entry.topicId)),
        ].slice(0, MAX_RECENT),
      }),
      { kind: 'view', key: `${entry.domainId}/${entry.topicId}` },
    );
  }

  setNote(key: string, text: string): void {
    this.patch(
      (s) => {
        const notes = { ...s.notes };
        if (text.trim()) {
          notes[key] = text;
        } else {
          delete notes[key];
        }
        return { ...s, notes };
      },
      { kind: 'note', key, text },
    );
  }

  saveQuiz(key: string, result: QuizResult): void {
    this.patch((s) => ({ ...s, quizzes: { ...s.quizzes, [key]: result } }), { kind: 'quiz', key, ...result });
  }

  /** Completed lesson count for keys starting with `${domainId}/`. */
  completedIn(domainId: string): number {
    const prefix = `${domainId}/`;
    let count = 0;
    for (const key of this.completed()) {
      if (key.startsWith(prefix)) {
        count++;
      }
    }
    return count;
  }

  /** Clears the progress stored on this device. An account's server copy is not touched. */
  reset(): void {
    this.patch(() => EMPTY);
  }

  dismissMigrationNotice(): void {
    this.migration.set(null);
  }

  private switchUser(userId: string | null): void {
    if (userId === this.currentUser) {
      return;
    }
    const previous = this.currentUser;
    // On a shared computer the next person must not see the last account's progress. The cache is kept
    // only while it still holds changes the server has not received.
    if (previous && this.sync.pending() === 0) {
      try {
        localStorage.removeItem(USER_KEY_PREFIX + previous);
      } catch {
        // Storage blocked: nothing to remove.
      }
    }
    this.currentUser = userId;
    this.sync.setUser(userId);
    if (!userId) {
      this.storageKey = STORAGE_KEY;
      this.state.set(read(STORAGE_KEY));
      return;
    }
    this.storageKey = USER_KEY_PREFIX + userId;
    this.state.set(read(this.storageKey));
    void this.pull(userId);
  }

  /** Uploads this device's progress once, sends queued changes, then loads the account's state. */
  private async pull(userId: string): Promise<void> {
    try {
      const migrated = await this.sync.migrate(read(STORAGE_KEY));
      if (migrated && this.currentUser === userId) {
        this.migration.set(migrated);
      }
    } catch {
      // Offline or the server failed: nothing was deleted locally. Try again shortly.
      setTimeout(() => {
        if (this.currentUser === userId) {
          void this.pull(userId);
        }
      }, MIGRATION_RETRY_MS);
    }
    try {
      // Unsent changes must reach the server first, or loading its state would hide them.
      if (!(await this.sync.flush())) {
        return;
      }
      const server = await this.api.state();
      if (this.currentUser === userId) {
        this.state.set(normalize(server));
        this.persist();
      }
    } catch {
      // Keep showing the cached copy; the next change or sign-in syncs again.
    }
  }

  private patch(fn: (s: ProgressState) => ProgressState, op?: SyncOp): void {
    // Never write before stored state is loaded, or an early write would overwrite saved progress.
    if (!this.ready()) {
      return;
    }
    this.state.update(fn);
    this.persist();
    if (op && this.currentUser) {
      this.sync.enqueue(op);
    }
  }

  private persist(): void {
    if (this.isBrowser) {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.state()));
      } catch {
        // Quota exceeded or storage disabled — keep in-memory state.
      }
    }
  }
}

function read(key: string): ProgressState {
  try {
    const raw = localStorage.getItem(key);
    return raw ? normalize(JSON.parse(raw) as Partial<ProgressState>) : EMPTY;
  } catch {
    // Corrupt or inaccessible storage: start fresh rather than break the app.
    return EMPTY;
  }
}

function normalize(parsed: Partial<ProgressState>): ProgressState {
  return {
    version: 1,
    completed: Array.isArray(parsed.completed) ? parsed.completed : [],
    bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
    recent: Array.isArray(parsed.recent) ? parsed.recent : [],
    notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
    quizzes: parsed.quizzes && typeof parsed.quizzes === 'object' ? parsed.quizzes : {},
  };
}

function toggle(list: string[], key: string): string[] {
  return list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
}
