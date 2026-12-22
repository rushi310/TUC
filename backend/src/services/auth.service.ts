import { randomUUID } from 'node:crypto';
import type { Config } from '../config.ts';
import type { UserDoc } from '../db.ts';
import { AppError, badRequest, conflict, forbidden, unauthorized } from '../lib/errors.ts';
import { passwordProblems } from '../lib/password-policy.ts';
import { createDummyVerifier, hashPassword, needsRehash, verifyPassword } from '../lib/password.ts';
import { hashToken, newRefreshToken, type AccessTokens } from '../lib/tokens.ts';
import type { RefreshTokensRepository } from '../repositories/refresh-tokens.repository.ts';
import type { UsersRepository } from '../repositories/users.repository.ts';

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: UserDoc['role'];
  status: UserDoc['status'];
  createdAt: string;
}

export interface Session {
  user: PublicUser;
  accessToken: string;
  expiresIn: number;
  /** Goes only into the HttpOnly cookie, never into a response body. */
  refreshToken: string;
  refreshExpiresAt: Date;
}

/** The only shape of a user that ever leaves the API: no hash, counters or lock state. */
export function toPublicUser(user: UserDoc): PublicUser {
  return {
    id: user._id.toHexString(),
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
  };
}

const DAY = 24 * 60 * 60 * 1000;
/** A token rotated this recently is treated as a concurrent refresh (two tabs), not as theft. */
const RACE_GRACE_MS = 10_000;

export function authService(deps: { config: Config; users: UsersRepository; refreshTokens: RefreshTokensRepository; accessTokens: AccessTokens }) {
  const { config, users, refreshTokens, accessTokens } = deps;
  const dummyVerify = createDummyVerifier(config.SCRYPT_N);
  const invalidCredentials = () => unauthorized('INVALID_CREDENTIALS', 'Email or password is incorrect.');

  async function issue(user: UserDoc, family: string = randomUUID(), familyExpiresAt?: Date): Promise<Session> {
    const refreshToken = newRefreshToken();
    const now = Date.now();
    const familyEnd = familyExpiresAt ?? new Date(now + config.SESSION_MAX_DAYS * DAY);
    const expiresAt = new Date(Math.min(now + config.REFRESH_TOKEN_TTL_DAYS * DAY, familyEnd.getTime()));
    await refreshTokens.create({ userId: user._id, tokenHash: hashToken(refreshToken), family, expiresAt, familyExpiresAt: familyEnd });
    const access = await accessTokens.sign({ userId: user._id.toHexString(), role: user.role });
    return { user: toPublicUser(user), accessToken: access.token, expiresIn: access.expiresIn, refreshToken, refreshExpiresAt: expiresAt };
  }

  return {
    async register(input: { email: string; name: string; password: string }): Promise<Session> {
      const problems = passwordProblems(input.password, input);
      if (problems.length > 0) {
        throw badRequest('WEAK_PASSWORD', 'Choose a stronger password.', problems.map((message) => ({ path: 'password', message })));
      }
      if (await users.findByEmail(input.email)) {
        throw conflict('EMAIL_TAKEN', 'An account with this email already exists. Sign in instead.');
      }
      const passwordHash = await hashPassword(input.password, config.SCRYPT_N);
      let user: UserDoc;
      try {
        user = await users.create({ email: input.email, name: input.name, passwordHash });
      } catch (err) {
        // Two registrations for one email at the same moment: the unique index lets only one through.
        if ((err as { code?: number }).code === 11000) {
          throw conflict('EMAIL_TAKEN', 'An account with this email already exists. Sign in instead.');
        }
        throw err;
      }
      return issue(user);
    },

    async login(input: { email: string; password: string }): Promise<Session> {
      const user = await users.findByEmail(input.email);
      if (!user) {
        await dummyVerify(input.password);
        throw invalidCredentials();
      }
      if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
        throw new AppError(423, 'ACCOUNT_LOCKED', 'Too many failed sign-in attempts. Try again in a few minutes.');
      }
      if (!(await verifyPassword(input.password, user.passwordHash))) {
        await users.recordFailedLogin(user._id, config.MAX_FAILED_LOGINS, config.LOCKOUT_MINUTES);
        throw invalidCredentials();
      }
      if (user.status !== 'active') {
        throw forbidden('ACCOUNT_DISABLED', 'This account has been disabled.');
      }
      const upgraded = needsRehash(user.passwordHash, config.SCRYPT_N) ? await hashPassword(input.password, config.SCRYPT_N) : undefined;
      await users.recordSuccessfulLogin(user._id, upgraded);
      return issue(user);
    },

    /** Rotates a refresh token. A token that was already rotated is a replay: the whole sign-in is revoked. */
    async refresh(token: string | undefined): Promise<Session> {
      if (!token) {
        throw unauthorized('NO_SESSION', 'Sign in to continue.');
      }
      const stored = await refreshTokens.findByHash(hashToken(token));
      if (!stored) {
        throw unauthorized('SESSION_INVALID', 'Your session has ended. Sign in again.');
      }
      if (stored.revokedAt) {
        throw unauthorized('SESSION_REVOKED', 'Your session has ended. Sign in again.');
      }
      if (stored.replacedBy) {
        if (stored.rotatedAt && Date.now() - stored.rotatedAt.getTime() < RACE_GRACE_MS) {
          throw conflict('REFRESH_RACE', 'The session was refreshed by another tab. Retry.');
        }
        await refreshTokens.revokeFamily(stored.family);
        throw unauthorized('SESSION_REUSED', 'Your session was ended for your security. Sign in again.');
      }
      const now = Date.now();
      if (stored.expiresAt.getTime() <= now || stored.familyExpiresAt.getTime() <= now) {
        throw unauthorized('SESSION_EXPIRED', 'Your session has expired. Sign in again.');
      }
      const user = await users.findById(stored.userId.toHexString());
      if (!user || user.status !== 'active') {
        await refreshTokens.revokeFamily(stored.family);
        throw unauthorized('SESSION_INVALID', 'Your session has ended. Sign in again.');
      }
      const next = newRefreshToken();
      if (!(await refreshTokens.claim(stored._id, hashToken(next)))) {
        throw conflict('REFRESH_RACE', 'The session was refreshed by another tab. Retry.');
      }
      const refreshExpiresAt = new Date(Math.min(now + config.REFRESH_TOKEN_TTL_DAYS * DAY, stored.familyExpiresAt.getTime()));
      await refreshTokens.create({
        userId: user._id,
        tokenHash: hashToken(next),
        family: stored.family,
        expiresAt: refreshExpiresAt,
        familyExpiresAt: stored.familyExpiresAt,
      });
      const access = await accessTokens.sign({ userId: user._id.toHexString(), role: user.role });
      return { user: toPublicUser(user), accessToken: access.token, expiresIn: access.expiresIn, refreshToken: next, refreshExpiresAt };
    },

    /** Ends this sign-in. Always succeeds, so logout works even with a stale or missing cookie. */
    async logout(token: string | undefined): Promise<void> {
      if (!token) {
        return;
      }
      const stored = await refreshTokens.findByHash(hashToken(token));
      if (stored) {
        await refreshTokens.revokeFamily(stored.family);
      }
    },

    async logoutEverywhere(userId: string): Promise<void> {
      const user = await users.findById(userId);
      if (user) {
        await refreshTokens.revokeAllForUser(user._id);
      }
    },

    async me(userId: string): Promise<PublicUser> {
      const user = await users.findById(userId);
      if (!user || user.status !== 'active') {
        throw unauthorized('SESSION_INVALID', 'Your session has ended. Sign in again.');
      }
      return toPublicUser(user);
    },
  };
}

export type AuthService = ReturnType<typeof authService>;
