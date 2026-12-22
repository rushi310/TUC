import { createHash, randomBytes } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import type { Config } from '../config.ts';
import { unauthorized } from './errors.ts';

export type Role = 'learner' | 'admin';

export interface AccessClaims {
  userId: string;
  role: Role;
}

export interface AccessTokens {
  sign(claims: AccessClaims): Promise<{ token: string; expiresIn: number }>;
  verify(token: string): Promise<AccessClaims>;
}

/** Short-lived HS256 access tokens. The client keeps them in memory only; they are never put in cookies or storage. */
export function createAccessTokens(config: Config): AccessTokens {
  const key = new TextEncoder().encode(config.JWT_ACCESS_SECRET);
  const ttl = config.ACCESS_TOKEN_TTL_SECONDS;
  return {
    async sign({ userId, role }) {
      const token = await new SignJWT({ role })
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setSubject(userId)
        .setIssuer(config.JWT_ISSUER)
        .setAudience(config.JWT_AUDIENCE)
        .setIssuedAt()
        .setExpirationTime(`${ttl}s`)
        .sign(key);
      return { token, expiresIn: ttl };
    },
    async verify(token) {
      try {
        const { payload } = await jwtVerify(token, key, {
          algorithms: ['HS256'],
          issuer: config.JWT_ISSUER,
          audience: config.JWT_AUDIENCE,
          clockTolerance: 5,
        });
        const role = payload['role'];
        if (typeof payload.sub !== 'string' || (role !== 'learner' && role !== 'admin')) {
          throw new Error('bad claims');
        }
        return { userId: payload.sub, role };
      } catch {
        throw unauthorized('TOKEN_INVALID', 'Your session has expired. Sign in again.');
      }
    },
  };
}

/** Opaque refresh token: 256 random bits. Only its SHA-256 hash is stored. */
export function newRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
