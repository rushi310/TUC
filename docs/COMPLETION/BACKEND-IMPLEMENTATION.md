# Backend implementation

The API lives in `backend/`. It is an Express 5 application on Node.js 24 that talks to MongoDB through the official driver (v7). Node runs the TypeScript directly with type stripping, so there is no build step. The frontend (`frontend/`) and the API deploy separately.

## Layout

```
backend/
  src/
    index.ts            Loads config, connects to MongoDB, creates indexes, starts listening
    app.ts              createApp(): middleware, routers, error handler (no I/O, so tests can reuse it)
    config.ts           Environment variables validated with zod. Error messages never echo secret values
    db.ts               Typed collections and every index
    catalog.ts          Read-only catalogue of domains and topics from data/catalog.json
    schemas.ts          zod schemas for every request body and query
    lib/                password hashing, password policy, tokens, errors, validation, logger
    middleware/         auth (Bearer access token), CSRF header, CORS allowlist, rate limits, error handler, request id
    repositories/       users, refresh tokens, learning data: the only code that queries MongoDB
    services/           auth (register, login, refresh rotation, logout), learning (progress, notes, import)
    routes/             auth, catalog, learning routers mounted under /api/v1
  data/catalog.json     Generated from the frontend content by `npm run api:catalog` (run in frontend/)
  test/                 node:test integration tests against a throwaway MongoDB (mongodb-memory-server)
```

## Data model

| Collection | Contents | Indexes |
| --- | --- | --- |
| `users` | email (lower-case), name, passwordHash, failed-login counter, lockedUntil, createdAt | unique `email` |
| `refreshTokens` | userId, SHA-256 of the token, family, expiresAt, familyExpiresAt, revokedAt | unique `tokenHash`; TTL on `expiresAt`; `family`; `userId` |
| `progress` | userId, lessonKey, completedAt | unique `{userId, lessonKey}` |
| `bookmarks` | userId, lessonKey, createdAt | unique `{userId, lessonKey}`; `{userId, createdAt}` |
| `notes` | userId, lessonKey, text (max 10,000 chars), updatedAt | unique `{userId, lessonKey}`; `{userId, updatedAt}` |
| `quizResults` | userId, lessonKey, score, total, createdAt | `{userId, lessonKey, createdAt}` |
| `activity` | userId, type `lesson_viewed`, lessonKey, at | `{userId, at}`; TTL on `at` |
| `imports` | userId, importId, result | unique `{userId, importId}` (makes the migration idempotent) |

Lesson content is not stored in MongoDB. It ships with the frontend as prerendered pages. The API only needs the catalogue to reject progress for lessons that do not exist.

## Authentication

- **Passwords**: scrypt from `node:crypto`, cost N = 131072 by default (r = 8, p = 1), with a random salt. The stored format `scrypt$N$r$p$salt$hash` lets the cost be raised later. Comparison uses `timingSafeEqual`. The policy follows NIST SP 800-63B: at least 12 characters, a block list of common passwords, and the password must not contain the user's name or email.
- **Login**: an unknown email still runs a dummy hash, so the response time does not reveal which emails have accounts, and both failures return the same message. After `MAX_FAILED_LOGINS` failures (default 5) the account locks for `LOCKOUT_MINUTES` (default 15).
- **Access token**: a JWT signed with HS256 using `jose`, valid for 15 minutes. It carries issuer, audience and subject (the user id). The browser keeps it in memory only, never in localStorage.
- **Refresh token**: 256 random bits in an `HttpOnly` cookie with `SameSite=Strict`, `Path=/api/v1/auth`, and `Secure` in production. Only its SHA-256 hash is stored. Every refresh rotates it. Reusing a rotated token revokes the whole sign-in (token family). One sign-in can never outlive `SESSION_MAX_DAYS` (default 30).
- **CSRF**: `/auth/refresh` and `/auth/logout` require the custom header `x-tuc-csrf`. A cross-site form cannot set that header, and the CORS allowlist does not grant it to other origins.
- **Logout**: `/auth/logout` revokes the current family. `/auth/logout-all` revokes every refresh token of the user.

## Authorization

Every learning route sits behind `requireAuth`. The user id always comes from the verified token (`req.user.id`) and is never read from the URL or the body. Each repository function takes `userId` as its first argument and puts it in every filter. Changing an id in a request therefore cannot reach another user's data. The integration test "keeps one user out of another user's notes and bookmarks" and E2E journey 12 check this.

## Cross-cutting

- `helmet`: CSP `default-src 'none'; frame-ancestors 'none'`, same-origin resource policy, HSTS, and the other helmet defaults. `x-powered-by` is disabled.
- Responses default to `Cache-Control: no-store`. Catalogue routes override it with public caching.
- JSON bodies are limited to 100 kB (2 MB for `/me/import`).
- Rate limits are per IP and kept in memory: login 20 per 15 min, register 10 per hour, refresh 120 per 15 min, signed-in API 300 per minute.
- Errors always have the shape `{ error: { code, message, details?, requestId } }`. Stack traces and driver errors are logged, never sent.
- Logs are JSON lines with a request id, method, path (without the query string), status and duration. Bodies, cookies and tokens are never logged.

## Configuration

Every variable is listed in `backend/.env.example` and validated by `src/config.ts`. Startup fails if any of these hold:

- `MONGODB_URI` is missing.
- `JWT_ACCESS_SECRET` is shorter than 32 characters.
- `CORS_ORIGINS` contains a wildcard or a path.
- `COOKIE_SECURE=false` is set together with `NODE_ENV=production`.

## Running

```bash
cd backend
cp .env.example .env        # then fill in MONGODB_URI and JWT_ACCESS_SECRET
npm install
npm start                   # http://127.0.0.1:3000/api/v1/health
npm test                    # 17 integration tests, in-memory MongoDB
```

## Known limitations

- Rate limits are kept in memory, so they are correct only for a single instance. Several instances need a shared store such as Redis.
- There is no email verification, password reset or account deletion endpoint yet.
- The API is not deployed. The approved Vercel deployment covers the frontend only (see [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md)).
