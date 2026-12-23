# Security audit

This audit covers the code in `frontend/` and `backend/` as it stood on 2026-12-22. **The application is not claimed to be completely secure.** This page lists the controls that are in place and the risks that remain.

## Controls in place (each checked in code or by a test)

### Authentication

| Control | Where | Checked by |
| --- | --- | --- |
| Passwords are hashed with scrypt (N=131072 by default, salted). The plain password is never stored. | `backend/src/lib/password.ts` | test *stores only a hashed password* |
| Password policy following NIST SP 800-63B: at least 12 characters, a list of blocked common passwords, and no part of the name or email | `lib/password-policy.ts` | test *rejects duplicate email and weak password* |
| Responses never include the hash | `auth.service.ts` (the public user object) | test *registers without exposing the password hash* |
| The same error for a wrong password and an unknown email, with a dummy hash check so the timing matches | `auth.service.ts` | test *same answer for wrong password and unknown email* |
| The account is locked for 15 minutes after 5 failed sign-ins | `auth.service.ts` | test *locks the account after repeated failures* |
| Access token: HS256 JWT signed by `jose`, valid for 15 minutes, with the issuer and audience checked, kept **only in memory** on the client | `lib/tokens.ts`, `frontend/.../auth` | E2E 12 |
| Refresh token: 32 random bytes, stored only as a SHA-256 hash, sent in an HttpOnly, `SameSite=Strict` cookie scoped to `/api/v1/auth` (`__Secure-` prefix in production) | `auth.routes.ts`, `refresh-tokens.repository.ts` | test *rotates refresh token…* |
| The refresh token rotates on every use. Reusing an old one revokes every session in its family. Every session ends after 30 days at most. | `auth.service.ts` | test *rotates refresh token and revokes family on reuse* |
| CSRF protection: refresh and logout need the `x-tuc-csrf: 1` header, and signed-in routes accept only Bearer tokens, never cookies | `middleware/csrf.ts`, `middleware/auth.ts` | test *requires CSRF header on refresh* |
| Sign-out revokes the token on the server | `auth.routes.ts` | test *logs out and cookie no longer refreshes* |

### Authorization

Every repository function takes the `userId` taken from the verified token as its first argument. No route reads a user id from the URL or the body.

**Checked by:**
- Backend test *keeps one user out of another's notes/bookmarks*.
- E2E 12: a second user cannot see the first user's bookmark.

### Input and output

- Every body, query and path parameter is checked with zod. Lesson keys must be slugs, and the lesson must exist. Sizes are capped: notes at 10,000 characters, request bodies at 100 kB, and imports at 2 MB.
- MongoDB queries are built from values that have already been checked, so a `$`-operator cannot be injected through them.
- Helmet sets security headers. The API's CSP is `default-src 'none'; frame-ancestors 'none'`. The API also sends `Cross-Origin-Resource-Policy: same-origin`, `X-Content-Type-Options` and other headers. `X-Powered-By` is removed. (Test: *sets security headers and hides the framework*.)
- Signed-in responses carry `Cache-Control: no-store`.
- Error responses carry a code, a message and a request id. Stack traces are never sent to the client.
- Logs record the method, the path without the query string, the status, the duration and the user id. They never record bodies, cookies or tokens.

### Configuration

- `config.ts` checks the environment with zod when the server starts. `JWT_ACCESS_SECRET` must be at least 32 characters. `CORS_ORIGINS` must list exact origins; a `*` wildcard is refused. `COOKIE_SECURE=false` is refused when `NODE_ENV=production`.
- Rate limits: sign-in 20 per 15 minutes, registration 10 per hour, refresh 120 per 15 minutes, signed-in API 300 per minute.
- The Angular app holds **no backend secrets**. Its only API setting is the relative path `/api/v1`.

### Frontend

- Angular escapes all bindings. No code uses `bypassSecurityTrust*` or sets `innerHTML` from user input. Notes are shown as plain text.
- SSR host validation is left on. `angular.json` sets `"allowedHosts": []`, so a production SSR server must be given `NG_ALLOWED_HOSTS` with exact host names. See [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md).

## Dependency audit (`npm audit`)

| Package set | Result |
| --- | --- |
| frontend, production dependencies | 0 vulnerabilities |
| frontend, all dependencies | 0 vulnerabilities |
| backend, production dependencies | 0 vulnerabilities |
| backend, all dependencies | **3 critical, development only.** They come from an older `mongodb` driver bundled inside `mongodb-memory-server-core`, which runs only in backend tests. It never runs in production. The suggested fix needs `npm audit fix --force`, a breaking change, so it was not applied without approval. |

## Remaining risks

1. **A real database credential is in `backend/.env.example`.** This is a local, uncommitted edit, and the file is tracked by git. It now holds a MongoDB Atlas connection string with a username and password. **Do not commit it.** Move the value to `backend/.env`, which git ignores, and put the empty placeholder back. Then **change that Atlas user's password**, because it has been stored in plain text outside the ignored file.
2. **Rate limits are kept in memory.** They reset when the server restarts and are not shared between instances. If more than one instance runs, use a shared store such as Redis, or limits at the edge.
3. **No email verification, password reset or account deletion.** Someone can register with an email address they do not own. A user who forgets their password cannot recover the account.
4. **The access token is readable by scripts on the page while it is valid** (15 minutes), because it is kept in memory. A cross-site scripting bug would expose it. The mitigations are Angular's escaping and the short lifetime.
5. **The frontend has no Content-Security-Policy**, because it is served by Vercel as static files. Adding one through `vercel.json` headers is recommended.
6. **Account lockout can be abused** to lock a known user out for 15 minutes. The trade-off was accepted as a defence against password guessing.
7. **The API is not deployed yet.** TLS, `TRUST_PROXY`, CORS and the cookie settings in production have not been tested against a live host.
8. The three development-only critical advisories listed above.
9. No external penetration test was done.
