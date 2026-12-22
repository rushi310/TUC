import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';

/**
 * Per-IP limits (in-memory store: correct for one API instance; use a shared store such as Redis when
 * running several). Account lockout in the auth service separately limits guesses against one account.
 */
export function rateLimits(enabled: boolean) {
  const make = (windowMinutes: number, limit: number, message: string): RequestHandler =>
    enabled
      ? rateLimit({
          windowMs: windowMinutes * 60_000,
          limit,
          standardHeaders: 'draft-8',
          legacyHeaders: false,
          handler: (req, res, _next, options) => {
            res.status(options.statusCode).json({ error: { code: 'RATE_LIMITED', message, requestId: req.requestId } });
          },
        })
      : (_req, _res, next) => next();
  return {
    login: make(15, 20, 'Too many sign-in attempts. Wait a few minutes and try again.'),
    register: make(60, 10, 'Too many accounts created from this network. Try again later.'),
    refresh: make(15, 120, 'Too many session refreshes. Wait a moment and try again.'),
    api: make(1, 300, 'Too many requests. Slow down and try again shortly.'),
  };
}
