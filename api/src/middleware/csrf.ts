import type { NextFunction, Request, Response } from 'express';
import { forbidden } from '../lib/errors.ts';

export const CSRF_HEADER = 'x-tuc-csrf';

/**
 * Guards the routes that read the refresh cookie (refresh, logout). Besides SameSite=Strict on the cookie,
 * they require a custom header: a cross-site form or link cannot set one, and a cross-origin script
 * would need a CORS preflight that this API refuses for unknown origins.
 */
export function requireCsrfHeader(req: Request, _res: Response, next: NextFunction) {
  if (req.get(CSRF_HEADER) !== '1') {
    throw forbidden('CSRF_HEADER_MISSING', 'This request must come from the TUC app.');
  }
  next();
}
