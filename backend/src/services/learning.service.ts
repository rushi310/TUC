import { ObjectId } from 'mongodb';
import type { Catalog } from '../catalog.ts';
import { notFound, unauthorized } from '../lib/errors.ts';
import type { LearningRepository } from '../repositories/learning.repository.ts';
import type { ProgressImport } from '../schemas.ts';

export interface RecentLesson {
  domainId: string;
  topicId: string;
  title: string;
  at: number;
}

/** Same shape as the client's localStorage state, so the Angular ProgressService can hydrate from it directly. */
export interface ProgressSnapshot {
  version: 1;
  completed: string[];
  bookmarks: string[];
  recent: RecentLesson[];
  notes: Record<string, string>;
  quizzes: Record<string, { score: number; total: number }>;
}

export interface ImportResult {
  importId: string;
  replayed: boolean;
  imported: { completed: number; bookmarks: number; notes: number; quizzes: number; recent: number };
  /** Lesson keys that are not in the curriculum (renamed or removed topics); they were not stored. */
  skipped: string[];
  /** Lessons where the account already had a different note; the server copy was kept. */
  noteConflicts: string[];
  state: ProgressSnapshot;
}

const MAX_RECENT = 12;
const YEAR = 365 * 24 * 60 * 60 * 1000;

export function learningService(deps: { repo: LearningRepository; catalog: Catalog }) {
  const { repo, catalog } = deps;

  const oid = (userId: string) => {
    if (!ObjectId.isValid(userId)) {
      throw unauthorized();
    }
    return new ObjectId(userId);
  };

  /** Rejects keys that are not lessons in the curriculum, so the database never fills with junk keys. */
  const known = (key: string) => {
    if (!catalog.topic(key)) {
      throw notFound('UNKNOWN_LESSON', `There is no lesson "${key}".`);
    }
    return key;
  };

  async function snapshot(userId: ObjectId): Promise<ProgressSnapshot> {
    const [completed, bookmarks, notes, quizzes, recent] = await Promise.all([
      repo.listCompleted(userId),
      repo.listBookmarks(userId),
      repo.listNotes(userId),
      repo.latestQuizResults(userId),
      repo.recentViews(userId, MAX_RECENT),
    ]);
    return {
      version: 1,
      completed: completed.map((p) => p.lessonKey),
      bookmarks: bookmarks.map((b) => b.lessonKey),
      recent: recent.map((r) => {
        const topic = catalog.topic(r._id);
        const [domainId = '', topicId = ''] = r._id.split('/');
        return { domainId, topicId, title: topic?.title ?? topicId, at: r.at.getTime() };
      }),
      notes: Object.fromEntries(notes.map((n) => [n.lessonKey, n.text])),
      quizzes: Object.fromEntries(quizzes.map((q) => [q._id, { score: q.score, total: q.total }])),
    };
  }

  return {
    state: (userId: string) => snapshot(oid(userId)),

    listCompleted: (userId: string) => repo.listCompleted(oid(userId)),
    async setCompleted(userId: string, key: string, completed: boolean): Promise<void> {
      const id = oid(userId);
      if (completed) {
        const result = await repo.markCompleted(id, known(key));
        if (result.upsertedCount === 1) {
          await repo.addActivity(id, 'lesson_completed', key);
        }
      } else {
        await repo.unmarkCompleted(id, known(key));
      }
    },

    listBookmarks: (userId: string) => repo.listBookmarks(oid(userId)),
    async setBookmark(userId: string, key: string, bookmarked: boolean): Promise<void> {
      const id = oid(userId);
      if (bookmarked) {
        const result = await repo.addBookmark(id, known(key));
        if (result.upsertedCount === 1) {
          await repo.addActivity(id, 'bookmark_added', key);
        }
      } else {
        await repo.removeBookmark(id, known(key));
      }
    },

    listNotes: (userId: string) => repo.listNotes(oid(userId)),
    async getNote(userId: string, key: string) {
      const note = await repo.getNote(oid(userId), known(key));
      if (!note) {
        throw notFound('NOTE_NOT_FOUND', 'No note for this lesson.');
      }
      return note;
    },
    /** Saving blank text deletes the note, matching the client's behaviour. Returns null when deleted. */
    async saveNote(userId: string, key: string, text: string) {
      const id = oid(userId);
      known(key);
      if (!text.trim()) {
        await repo.deleteNote(id, key);
        return null;
      }
      const note = await repo.saveNote(id, key, text);
      await repo.addActivity(id, 'note_saved', key);
      return note;
    },
    deleteNote: async (userId: string, key: string) => {
      await repo.deleteNote(oid(userId), known(key));
    },

    async addQuizResult(userId: string, input: { lessonKey: string; score: number; total: number; answers: number[] }) {
      const id = oid(userId);
      known(input.lessonKey);
      const doc = await repo.addQuizResult(id, input);
      await repo.addActivity(id, 'quiz_submitted', input.lessonKey);
      const { userId: _owner, ...rest } = doc;
      return rest;
    },
    listQuizResults: (userId: string, filter: { lessonKey?: string; limit: number }) => repo.listQuizResults(oid(userId), filter),

    async recordView(userId: string, key: string): Promise<void> {
      await repo.addActivity(oid(userId), 'lesson_viewed', known(key));
    },
    listActivity: (userId: string, filter: { before?: Date; limit: number }) => repo.listActivity(oid(userId), filter),

    /**
     * Merges a browser's localStorage progress into the account. Idempotent by importId: repeating a request
     * (after a timeout, say) returns the first result and changes nothing. Server data is never overwritten
     * or deleted: completions and bookmarks are unions, an existing note wins, an existing quiz score wins.
     */
    async importLocal(userId: string, body: ProgressImport): Promise<ImportResult> {
      const id = oid(userId);
      const previous = await repo.findImport(id, body.importId);
      if (previous) {
        return { ...(previous.result as Omit<ImportResult, 'state' | 'replayed'>), replayed: true, state: await snapshot(id) };
      }

      const skipped = new Set<string>();
      const valid = (key: string) => {
        if (catalog.topic(key)) return true;
        skipped.add(key);
        return false;
      };
      const { state } = body;
      const imported = { completed: 0, bookmarks: 0, notes: 0, quizzes: 0, recent: 0 };
      const noteConflicts: string[] = [];

      for (const key of new Set(state.completed.filter(valid))) {
        if ((await repo.markCompleted(id, key)).upsertedCount === 1) imported.completed++;
      }
      for (const key of new Set(state.bookmarks.filter(valid))) {
        if ((await repo.addBookmark(id, key)).upsertedCount === 1) imported.bookmarks++;
      }
      for (const [key, text] of Object.entries(state.notes)) {
        if (!valid(key) || !text.trim()) continue;
        if (await repo.insertNoteIfAbsent(id, key, text)) {
          imported.notes++;
        } else if ((await repo.getNote(id, key))?.text !== text) {
          noteConflicts.push(key);
        }
      }
      for (const [key, q] of Object.entries(state.quizzes)) {
        if (!valid(key) || q.score > q.total) continue;
        if (await repo.importQuizResult(id, key, q.score, q.total)) imported.quizzes++;
      }
      const now = Date.now();
      const views = state.recent
        .map((r) => ({ lessonKey: `${r.domainId}/${r.topicId}`, at: new Date(Math.min(Math.max(Math.trunc(r.at), now - YEAR), now)) }))
        .filter((v) => valid(v.lessonKey));
      imported.recent = await repo.importViews(id, views);

      const result = { importId: body.importId, imported, skipped: [...skipped].slice(0, 200), noteConflicts };
      try {
        await repo.saveImport(id, body.importId, result);
      } catch (err) {
        // The same import ran concurrently and recorded first. The merge is idempotent, so both are correct.
        if ((err as { code?: number }).code !== 11000) throw err;
      }
      return { ...result, replayed: false, state: await snapshot(id) };
    },
  };
}

export type LearningService = ReturnType<typeof learningService>;
