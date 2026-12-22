import { z } from 'zod';

const bool = z.enum(['true', 'false']).transform((v) => v === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  API_HOST: z.string().min(1).default('127.0.0.1'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  MONGODB_DB: z.string().min(1).default('tuc'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_ISSUER: z.string().min(1).default('tuc-api'),
  JWT_AUDIENCE: z.string().min(1).default('tuc-web'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  /** A refresh-token family (one sign-in) can never outlive this, however often it rotates. */
  SESSION_MAX_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  /** Comma-separated exact origins allowed for cross-origin calls. Empty = same-origin only (the default setup). */
  CORS_ORIGINS: z.string().default(''),
  /** Secure cookies need HTTPS. Only set to false for local http development. */
  COOKIE_SECURE: bool.optional(),
  /** Number of reverse-proxy hops in front of the API, used for client IPs in rate limiting. */
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  /** scrypt cost N (power of two). 131072 = OWASP minimum for N with r=8, p=1. */
  SCRYPT_N: z.coerce.number().int().min(16384).max(1048576).default(131072),
  MAX_FAILED_LOGINS: z.coerce.number().int().min(3).max(20).default(5),
  LOCKOUT_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
  /** Set to false in tests that exercise many logins from one address. */
  RATE_LIMIT_ENABLED: bool.default(true),
  LOG_REQUESTS: bool.optional(),
});

type Raw = z.infer<typeof schema>;

export interface Config extends Omit<Raw, 'CORS_ORIGINS' | 'COOKIE_SECURE' | 'LOG_REQUESTS'> {
  CORS_ORIGINS: string[];
  COOKIE_SECURE: boolean;
  LOG_REQUESTS: boolean;
}

/** Reads and validates configuration. Throws with every problem listed, never echoing secret values. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid API configuration:\n  ${problems.join('\n  ')}`);
  }
  const raw = parsed.data;
  const origins = raw.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  for (const origin of origins) {
    if (origin === '*' || !/^https?:\/\/[^/\s]+$/.test(origin)) {
      throw new Error(`Invalid API configuration:\n  CORS_ORIGINS: "${origin}" must be an exact origin such as https://learn.example.com (no wildcards, no paths)`);
    }
  }
  const config: Config = {
    ...raw,
    CORS_ORIGINS: origins,
    COOKIE_SECURE: raw.COOKIE_SECURE ?? raw.NODE_ENV === 'production',
    LOG_REQUESTS: raw.LOG_REQUESTS ?? raw.NODE_ENV !== 'test',
  };
  if (config.NODE_ENV === 'production' && !config.COOKIE_SECURE) {
    throw new Error('Invalid API configuration:\n  COOKIE_SECURE cannot be false in production');
  }
  return config;
}
