import { Router, type Response } from 'express';
import type { Config } from '../config.ts';
import type { AccessTokens } from '../lib/tokens.ts';
import { parse } from '../lib/validate.ts';
import { auth, requireAuth } from '../middleware/auth.ts';
import { requireCsrfHeader } from '../middleware/csrf.ts';
import type { rateLimits } from '../middleware/rate-limits.ts';
import { loginBody, registerBody } from '../schemas.ts';
import type { AuthService, Session } from '../services/auth.service.ts';

export const COOKIE_PATH = '/api/v1/auth';

export function refreshCookieName(config: Config): string {
  // The __Secure- prefix makes browsers refuse the cookie unless it is Secure and set over HTTPS.
  return config.COOKIE_SECURE ? '__Secure-tuc_rt' : 'tuc_rt';
}

export function authRoutes(deps: { config: Config; service: AuthService; tokens: AccessTokens; limits: ReturnType<typeof rateLimits> }) {
  const { config, service, tokens, limits } = deps;
  const cookieName = refreshCookieName(config);
  const router = Router();

  const cookieOptions = { httpOnly: true, secure: config.COOKIE_SECURE, sameSite: 'strict', path: COOKIE_PATH } as const;

  /** Sends the session: refresh token in the HttpOnly cookie, access token in the body (kept in memory by the client). */
  const send = (res: Response, session: Session, status = 200) => {
    res.cookie(cookieName, session.refreshToken, { ...cookieOptions, expires: session.refreshExpiresAt });
    res.status(status).json({ user: session.user, accessToken: session.accessToken, expiresIn: session.expiresIn, tokenType: 'Bearer' });
  };
  const clear = (res: Response) => res.clearCookie(cookieName, cookieOptions);

  router.post('/register', limits.register, async (req, res) => {
    send(res, await service.register(parse(registerBody, req.body)), 201);
  });

  router.post('/login', limits.login, async (req, res) => {
    send(res, await service.login(parse(loginBody, req.body)));
  });

  router.post('/refresh', limits.refresh, requireCsrfHeader, async (req, res) => {
    try {
      send(res, await service.refresh(req.cookies?.[cookieName]));
    } catch (err) {
      // A lost race keeps the cookie (the winning response already replaced it); any other failure clears it.
      if ((err as { code?: string }).code !== 'REFRESH_RACE') clear(res);
      throw err;
    }
  });

  router.post('/logout', requireCsrfHeader, async (req, res) => {
    await service.logout(req.cookies?.[cookieName]);
    clear(res);
    res.status(204).end();
  });

  router.post('/logout-all', requireAuth(tokens), async (req, res) => {
    await service.logoutEverywhere(auth(req).userId);
    clear(res);
    res.status(204).end();
  });

  router.get('/me', requireAuth(tokens), async (req, res) => {
    res.json({ user: await service.me(auth(req).userId) });
  });

  return router;
}
