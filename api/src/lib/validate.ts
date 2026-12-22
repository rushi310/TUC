import type { z } from 'zod';
import { badRequest } from './errors.ts';

/** Parses input with a zod schema; on failure throws a 400 listing each field and problem (never the submitted values). */
export function parse<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => ({ path: issue.path.join('.') || '(body)', message: issue.message }));
    throw badRequest('VALIDATION_FAILED', 'Some fields are missing or invalid.', fields);
  }
  return result.data;
}
