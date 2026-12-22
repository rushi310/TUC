import { ObjectId, type AnyBulkWriteOperation } from 'mongodb';
import type { ActivityDoc, ActivityType, Collections, QuizResultDoc } from '../db.ts';

/**
 * Per-learner data. Every query is scoped by the authenticated userId passed as the first argument,
 * and no method accepts a document id from the client, so one learner can never reach another's records.
 */
export function learningRepository(c: Collections) {
  return {
    // Progress
    listCompleted: (userId: ObjectId) =>
      c.progress.find({ userId }, { projection: { _id: 0, lessonKey: 1, completedAt: 1 } }).sort({ completedAt: 1 }).toArray(),
    markCompleted: (userId: ObjectId, lessonKey: string, at = new Date()) =>
      c.progress.updateOne({ userId, lessonKey }, { $setOnInsert: { _id: new ObjectId(), userId, lessonKey, completedAt: at } }, { upsert: true }),
    unmarkCompleted: (userId: ObjectId, lessonKey: string) => c.progress.deleteOne({ userId, lessonKey }),

    // Bookmarks
    listBookmarks: (userId: ObjectId) =>
      c.bookmarks.find({ userId }, { projection: { _id: 0, lessonKey: 1, createdAt: 1 } }).sort({ createdAt: 1 }).toArray(),
    addBookmark: (userId: ObjectId, lessonKey: string, at = new Date()) =>
      c.bookmarks.updateOne({ userId, lessonKey }, { $setOnInsert: { _id: new ObjectId(), userId, lessonKey, createdAt: at } }, { upsert: true }),
    removeBookmark: (userId: ObjectId, lessonKey: string) => c.bookmarks.deleteOne({ userId, lessonKey }),

    // Notes
    listNotes: (userId: ObjectId) =>
      c.notes.find({ userId }, { projection: { _id: 0, lessonKey: 1, text: 1, updatedAt: 1 } }).sort({ updatedAt: -1 }).toArray(),
    getNote: (userId: ObjectId, lessonKey: string) =>
      c.notes.findOne({ userId, lessonKey }, { projection: { _id: 0, lessonKey: 1, text: 1, updatedAt: 1 } }),
    saveNote: (userId: ObjectId, lessonKey: string, text: string) => {
      const now = new Date();
      return c.notes.findOneAndUpdate(
        { userId, lessonKey },
        { $set: { text, updatedAt: now }, $setOnInsert: { _id: new ObjectId(), userId, lessonKey, createdAt: now } },
        { upsert: true, returnDocument: 'after', projection: { _id: 0, lessonKey: 1, text: 1, updatedAt: 1 } },
      );
    },
    /** Inserts a note only when the learner has none for the lesson. Returns true if inserted. */
    async insertNoteIfAbsent(userId: ObjectId, lessonKey: string, text: string): Promise<boolean> {
      const now = new Date();
      const result = await c.notes.updateOne(
        { userId, lessonKey },
        { $setOnInsert: { _id: new ObjectId(), userId, lessonKey, text, createdAt: now, updatedAt: now } },
        { upsert: true },
      );
      return result.upsertedCount === 1;
    },
    deleteNote: (userId: ObjectId, lessonKey: string) => c.notes.deleteOne({ userId, lessonKey }),

    // Quiz results
    async addQuizResult(userId: ObjectId, input: { lessonKey: string; score: number; total: number; answers: number[] }) {
      const doc: QuizResultDoc = { _id: new ObjectId(), userId, ...input, source: 'quiz', createdAt: new Date() };
      await c.quizResults.insertOne(doc);
      return doc;
    },
    /** Imported scores: at most one per lesson, and only when the learner has no result for it yet. */
    async importQuizResult(userId: ObjectId, lessonKey: string, score: number, total: number): Promise<boolean> {
      if (await c.quizResults.countDocuments({ userId, lessonKey }, { limit: 1 })) {
        return false;
      }
      const result = await c.quizResults.updateOne(
        { userId, lessonKey, source: 'import' },
        { $setOnInsert: { _id: new ObjectId(), userId, lessonKey, score, total, answers: [], source: 'import', createdAt: new Date() } },
        { upsert: true },
      );
      return result.upsertedCount === 1;
    },
    listQuizResults: (userId: ObjectId, filter: { lessonKey?: string; limit: number }) =>
      c.quizResults
        .find(
          { userId, ...(filter.lessonKey ? { lessonKey: filter.lessonKey } : {}) },
          { projection: { userId: 0 } },
        )
        .sort({ createdAt: -1 })
        .limit(filter.limit)
        .toArray(),
    /** Latest result per lesson, for the progress snapshot. */
    latestQuizResults: (userId: ObjectId) =>
      c.quizResults
        .aggregate<{ _id: string; score: number; total: number }>([
          { $match: { userId } },
          { $sort: { createdAt: -1 } },
          { $group: { _id: '$lessonKey', score: { $first: '$score' }, total: { $first: '$total' } } },
        ])
        .toArray(),

    // Activity
    addActivity: (userId: ObjectId, type: ActivityType, lessonKey: string, at = new Date()) =>
      c.activity.insertOne({ _id: new ObjectId(), userId, type, lessonKey, at }),
    /** Idempotent insert used by the import: the same view at the same instant is stored once. */
    importViews: (userId: ObjectId, views: { lessonKey: string; at: Date }[]) => {
      if (views.length === 0) {
        return Promise.resolve(0);
      }
      const ops: AnyBulkWriteOperation<ActivityDoc>[] = views.map((v) => ({
        updateOne: {
          filter: { userId, type: 'lesson_viewed', lessonKey: v.lessonKey, at: v.at },
          update: { $setOnInsert: { _id: new ObjectId(), userId, type: 'lesson_viewed', lessonKey: v.lessonKey, at: v.at } },
          upsert: true,
        },
      }));
      return c.activity.bulkWrite(ops, { ordered: false }).then((r) => r.upsertedCount);
    },
    listActivity: (userId: ObjectId, filter: { before?: Date; limit: number }) =>
      c.activity
        .find({ userId, ...(filter.before ? { at: { $lt: filter.before } } : {}) }, { projection: { _id: 0, userId: 0 } })
        .sort({ at: -1 })
        .limit(filter.limit)
        .toArray(),
    /** Most recently viewed lessons, one entry per lesson. */
    recentViews: (userId: ObjectId, limit: number) =>
      c.activity
        .aggregate<{ _id: string; at: Date }>([
          { $match: { userId, type: 'lesson_viewed' } },
          { $sort: { at: -1 } },
          { $group: { _id: '$lessonKey', at: { $first: '$at' } } },
          { $sort: { at: -1 } },
          { $limit: limit },
        ])
        .toArray(),

    // Imports (idempotency records for the localStorage migration)
    findImport: (userId: ObjectId, importId: string) => c.imports.findOne({ userId, importId }),
    saveImport: (userId: ObjectId, importId: string, result: unknown) =>
      c.imports.insertOne({ _id: new ObjectId(), userId, importId, createdAt: new Date(), result }),
  };
}

export type LearningRepository = ReturnType<typeof learningRepository>;
