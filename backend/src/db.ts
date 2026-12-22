import { MongoClient, type Collection, type Db, type ObjectId } from 'mongodb';
import type { Role } from './lib/tokens.ts';

export type AccountStatus = 'active' | 'disabled';

export interface UserDoc {
  _id: ObjectId;
  /** Lower-cased and trimmed; unique. */
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  status: AccountStatus;
  failedLogins: number;
  lockedUntil: Date | null;
  lastLoginAt: Date | null;
  passwordChangedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface RefreshTokenDoc {
  _id: ObjectId;
  userId: ObjectId;
  tokenHash: string;
  /** All tokens rotated from one sign-in share a family; reuse of a rotated token revokes the whole family. */
  family: string;
  expiresAt: Date;
  familyExpiresAt: Date;
  createdAt: Date;
  rotatedAt: Date | null;
  replacedBy: string | null;
  revokedAt: Date | null;
}

export interface ProgressDoc {
  _id: ObjectId;
  userId: ObjectId;
  lessonKey: string;
  completedAt: Date;
}

export interface BookmarkDoc {
  _id: ObjectId;
  userId: ObjectId;
  lessonKey: string;
  createdAt: Date;
}

export interface NoteDoc {
  _id: ObjectId;
  userId: ObjectId;
  lessonKey: string;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface QuizResultDoc {
  _id: ObjectId;
  userId: ObjectId;
  lessonKey: string;
  score: number;
  total: number;
  /** Selected option index per question, when the client sends them. */
  answers: number[];
  source: 'quiz' | 'import';
  createdAt: Date;
}

export type ActivityType = 'lesson_viewed' | 'lesson_completed' | 'bookmark_added' | 'note_saved' | 'quiz_submitted';

export interface ActivityDoc {
  _id: ObjectId;
  userId: ObjectId;
  type: ActivityType;
  lessonKey: string;
  at: Date;
}

export interface ImportDoc {
  _id: ObjectId;
  userId: ObjectId;
  importId: string;
  createdAt: Date;
  result: unknown;
}

export interface Collections {
  users: Collection<UserDoc>;
  refreshTokens: Collection<RefreshTokenDoc>;
  progress: Collection<ProgressDoc>;
  bookmarks: Collection<BookmarkDoc>;
  notes: Collection<NoteDoc>;
  quizResults: Collection<QuizResultDoc>;
  activity: Collection<ActivityDoc>;
  imports: Collection<ImportDoc>;
}

export function collections(db: Db): Collections {
  return {
    users: db.collection<UserDoc>('users'),
    refreshTokens: db.collection<RefreshTokenDoc>('refreshTokens'),
    progress: db.collection<ProgressDoc>('progress'),
    bookmarks: db.collection<BookmarkDoc>('bookmarks'),
    notes: db.collection<NoteDoc>('notes'),
    quizResults: db.collection<QuizResultDoc>('quizResults'),
    activity: db.collection<ActivityDoc>('learningActivity'),
    imports: db.collection<ImportDoc>('imports'),
  };
}

const ACTIVITY_RETENTION_SECONDS = 365 * 24 * 60 * 60;

/** Creates every index the queries rely on. Safe to run on every start: existing identical indexes are left alone. */
export async function ensureIndexes(c: Collections): Promise<void> {
  await Promise.all([
    c.users.createIndex({ email: 1 }, { unique: true, name: 'email_unique' }),
    c.refreshTokens.createIndex({ tokenHash: 1 }, { unique: true, name: 'tokenHash_unique' }),
    c.refreshTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'expiresAt_ttl' }),
    c.refreshTokens.createIndex({ family: 1 }, { name: 'family' }),
    c.refreshTokens.createIndex({ userId: 1 }, { name: 'userId' }),
    c.progress.createIndex({ userId: 1, lessonKey: 1 }, { unique: true, name: 'user_lesson_unique' }),
    c.bookmarks.createIndex({ userId: 1, lessonKey: 1 }, { unique: true, name: 'user_lesson_unique' }),
    c.bookmarks.createIndex({ userId: 1, createdAt: -1 }, { name: 'user_created' }),
    c.notes.createIndex({ userId: 1, lessonKey: 1 }, { unique: true, name: 'user_lesson_unique' }),
    c.notes.createIndex({ userId: 1, updatedAt: -1 }, { name: 'user_updated' }),
    c.quizResults.createIndex({ userId: 1, lessonKey: 1, createdAt: -1 }, { name: 'user_lesson_created' }),
    c.activity.createIndex({ userId: 1, at: -1 }, { name: 'user_at' }),
    c.activity.createIndex({ userId: 1, type: 1, lessonKey: 1, at: -1 }, { name: 'user_type_lesson_at' }),
    c.activity.createIndex({ at: 1 }, { expireAfterSeconds: ACTIVITY_RETENTION_SECONDS, name: 'at_ttl' }),
    c.imports.createIndex({ userId: 1, importId: 1 }, { unique: true, name: 'user_import_unique' }),
  ]);
}

export async function connect(uri: string, dbName: string): Promise<{ client: MongoClient; db: Db }> {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000, appName: 'tuc-api' });
  await client.connect();
  return { client, db: client.db(dbName) };
}
