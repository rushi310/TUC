import type { NextFunction, Request, Response } from 'express';
import { unauthorized } from '../lib/errors.ts';
import type { AccessClaims, AccessTokens } from '../lib/tokens.ts';

/** Requires `Authorization: Bearer <access token>`. Cookies are never accepted here, so these routes are not CSRF-prone. */
export function requireAuth(tokens: AccessTokens) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const header = req.get('authorization') ?? '';
    const match = /^Bearer ([A-Za-z0-9._~+/-]+=*)$/.exec(header);
    if (!match?.[1]) {
      throw unauthorized();
    }
    req.auth = await tokens.verify(match[1]);
    next();
  };
}

/** The authenticated user, for handlers mounted behind requireAuth. */
export function auth(req: Request): AccessClaims {
  if (!req.auth) {
    throw unauthorized();
  }
  return req.auth;
}
