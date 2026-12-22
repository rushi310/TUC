import { z } from 'zod';

/** Lesson keys are `${domainId}/${topicId}` with slug ids, exactly as the Angular client builds them. */
export const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Must be a lowercase slug.').max(80);
export const lessonKey = z.string().max(161).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Must look like domain/topic.');

export const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.').max(254));

export const registerBody = z.object({
  email,
  name: z.string().trim().min(1, 'Enter your name.').max(80),
  // Upper bound stops very long inputs from tying up the password hasher; the policy gives the real limits.
  password: z.string().min(1, 'Enter a password.').max(1024),
});

export const loginBody = z.object({
  email,
  password: z.string().min(1, 'Enter your password.').max(1024),
});

export const NOTE_MAX = 10_000;
export const noteBody = z.object({ text: z.string().max(NOTE_MAX) });

export const quizBody = z
  .object({
    lessonKey,
    score: z.number().int().min(0),
    total: z.number().int().min(1).max(100),
    answers: z.array(z.number().int().min(-1).max(20)).max(100).default([]),
  })
  .refine((q) => q.score <= q.total, { message: 'score cannot exceed total', path: ['score'] });

export const quizQuery = z.object({
  lessonKey: lessonKey.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const activityBody = z.object({ type: z.literal('lesson_viewed'), lessonKey });

export const activityQuery = z.object({
  before: z.iso.datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const topicsQuery = z.object({
  domainId: slug.optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  hasLesson: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export const searchQuery = z.object({
  q: z.string().trim().min(2, 'Search for at least 2 characters.').max(100),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

/** The localStorage state written by ProgressService (key fsm.progress.v1). */
export const progressImportBody = z.object({
  importId: z.uuid(),
  state: z.object({
    version: z.literal(1),
    completed: z.array(z.string().max(161)).max(5000).default([]),
    bookmarks: z.array(z.string().max(161)).max(5000).default([]),
    recent: z
      .array(z.object({ domainId: z.string().max(80), topicId: z.string().max(80), title: z.string().max(300).optional(), at: z.number() }))
      .max(100)
      .default([]),
    notes: z.record(z.string().max(161), z.string().max(NOTE_MAX)).default({}),
    quizzes: z
      .record(z.string().max(161), z.object({ score: z.number().int().min(0), total: z.number().int().min(1).max(100) }))
      .default({}),
  }),
});

export type ProgressImport = z.infer<typeof progressImportBody>;
