import type { NextFunction, Request, Response } from 'express';
import { CSRF_HEADER } from './csrf.ts';

/**
 * Exact-match CORS allowlist. The default deployment serves the app and the API from one origin and needs none.
 * Unknown origins get no CORS headers at all, so browsers block their scripts from reading responses.
 */
export function cors(allowed: string[]) {
  const origins = new Set(allowed);
  return (req: Request, res: Response, next: NextFunction) => {
    const origin = req.get('origin');
    if (origin && origins.has(origin)) {
      res.vary('Origin');
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Access-Control-Allow-Credentials', 'true');
      if (req.method === 'OPTIONS') {
        res.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE');
        res.set('Access-Control-Allow-Headers', `Authorization,Content-Type,${CSRF_HEADER}`);
        res.set('Access-Control-Max-Age', '600');
        res.status(204).end();
        return;
      }
    }
    next();
  };
}
