# API documentation

The API is in `backend/`. Every route sits under `/api/v1`. Requests and responses use JSON. Every request body and query is checked with zod (`backend/src/schemas.ts`).

## Conventions

| Item | Rule |
| --- | --- |
| Signed-in routes | Need `Authorization: Bearer <accessToken>`. The API never accepts a cookie as proof of sign-in on these routes. |
| Refresh cookie | The cookie is HttpOnly, `SameSite=Strict` and `Path=/api/v1/auth`. It is `Secure` when `COOKIE_SECURE=true`, which production requires. |
| CSRF | `POST /auth/refresh` and `POST /auth/logout` need the header `x-tuc-csrf: 1`. A page on another site cannot send that header without a CORS preflight, and the preflight fails. |
| Lesson key | `domainId/topicId`. Both parts are lowercase slugs of up to 80 characters each. The lesson must exist in the curriculum, or the API returns 404. |
| Body size | Up to 100 kB. `POST /me/import` accepts up to 2 MB. |
| Caching | Responses carry `Cache-Control: no-store`. The catalog routes are the exception and use `public, max-age=300`. |
| Errors | `{ "error": { "code", "message", "details?", "requestId" } }`. Validation errors return 400 with `code: VALIDATION_FAILED` and the fields in `details`. Unknown routes return 404 with `ROUTE_NOT_FOUND`. |

## Rate limits

Limits are counted in memory, per IP address. Over the limit, the API returns 429.

| Route | Limit |
| --- | --- |
| `POST /auth/login` | 20 per 15 min |
| `POST /auth/register` | 10 per 60 min |
| `POST /auth/refresh` | 120 per 15 min |
| All signed-in routes | 300 per min |

## Health

`GET /health` pings the database and returns 200 with `{ "status": "ok" }`. When the ping fails, the request goes to the error handler and returns an error response.

## Auth: `/auth`

| Method and path | Body | Success |
| --- | --- | --- |
| `POST /register` | `{ email, name (1–80), password }` | 201 with `{ user, accessToken, expiresIn, tokenType: "Bearer" }`, and the response sets the refresh cookie. A password that breaks the policy (12 characters or more, not a common password, not containing the name or email) returns 400. An email that is already registered returns 409. |
| `POST /login` | `{ email, password }` | 200 with the same response shape as register. A wrong password and an unknown email give the same 401. After 5 failures, the account is locked for 15 minutes. |
| `POST /refresh` | none: needs the cookie and `x-tuc-csrf: 1` | 200 with a new session. The refresh token rotates on every call. Reusing an old token revokes every session in that token's family. |
| `POST /logout` | none: needs `x-tuc-csrf: 1` | 204. The server revokes the token and clears the cookie. |
| `POST /logout-all` | none: needs a Bearer token | 204. The server revokes every session for the user. |
| `GET /me` | none: needs a Bearer token | 200 with `{ user }`. |

`user` is `{ id, email, name, role, status, createdAt }`. No response ever includes a password hash or a token hash.

## Catalog: public, no sign-in

| Method and path | Query | Returns |
| --- | --- | --- |
| `GET /domains` | none | The list of domains. |
| `GET /domains/:domainId` | none | One domain with its modules, or 404. |
| `GET /topics` | `domainId?`, `level?` (beginner, intermediate or advanced), `hasLesson?`, `page` (default 1), `pageSize` (1–100, default 50) | One page of topics. |
| `GET /topics/:domainId/:topicId` | none | One topic, or 404. |
| `GET /search` | `q` (2–100 characters), `limit` (1–50, default 20) | Matching topics. |

## Learning data: needs a Bearer token

The server takes the user id from the access token. No route accepts a user id from the client, so a user can only read and change their own data.

| Method and path | Body or query | Success |
| --- | --- | --- |
| `GET /me/state` | none | 200 with `{ state }`: completed lessons, bookmarks, notes and quiz scores in one call. |
| `POST /me/import` | `{ importId: uuid, state }`. `state` uses the `fsm.progress.v1` localStorage format. See [DATA-MIGRATION.md](DATA-MIGRATION.md). | 201 on the first import. A repeat with the same `importId` returns 200 with the first result. |
| `GET /progress` | none | `{ items }` |
| `PUT /progress/:domainId/:topicId` | none | 204. Calling it twice is safe. |
| `DELETE /progress/:domainId/:topicId` | none | 204. Calling it twice is safe. |
| `GET /bookmarks` | none | `{ items }`, oldest first. |
| `PUT /bookmarks/:domainId/:topicId`, `DELETE /bookmarks/:domainId/:topicId` | none | 204. Calling either twice is safe. |
| `GET /notes` | none | `{ items }`, most recently updated first. |
| `GET /notes/:domainId/:topicId` | none | `{ note }`, which is `null` when there is no note. |
| `PUT /notes/:domainId/:topicId` | `{ text }` (up to 10,000 characters) | 200 with `{ note }`. An empty or whitespace-only text deletes the note and returns 204. |
| `DELETE /notes/:domainId/:topicId` | none | 204 |
| `GET /quiz-results` | `lessonKey?`, `limit` (1–100, default 50) | `{ items }`, newest first. |
| `POST /quiz-results` | `{ lessonKey, score, total (1–100), answers? }`. `score` must not be greater than `total`. | 201 with `{ result }` |
| `GET /activity` | `before?` (ISO date and time), `limit` (1–100, default 50) | `{ items, nextBefore }`. `nextBefore` is the cursor for the next page and is `null` on the last page. |
| `POST /activity` | `{ type: "lesson_viewed", lessonKey }` | 204 |

The server deletes activity records 365 days after they are written.

## Example

```http
POST /api/v1/auth/login
Content-Type: application/json

{"email":"ada@example.test","password":"correct horse battery staple 42"}
```

```http
HTTP/1.1 200 OK
Set-Cookie: tuc_rt=…; Path=/api/v1/auth; HttpOnly; SameSite=Strict
Content-Type: application/json

{"user":{"id":"…","email":"ada@example.test","name":"Ada","role":"…","status":"…","createdAt":"…"},"accessToken":"…","expiresIn":900,"tokenType":"Bearer"}
```

The cookie is named `tuc_rt` when `COOKIE_SECURE=false`, as in local development. With `COOKIE_SECURE=true` it is named `__Secure-tuc_rt` and also carries the `Secure` attribute.

## Tests

The routes are covered by `backend/test/auth.test.ts` and `backend/test/learning.test.ts` (17 tests) and by the Playwright journeys in `frontend/e2e/`.
