import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'refresh-tokens',
  title: 'Refresh Tokens and Token Rotation',
  level: 'advanced',
  minutes: 18,
  summary: 'Implementing refresh tokens in Express: why short-lived access tokens need a longer-lived refresh token, storing refresh tokens as hashes in the database, sending them in HttpOnly SameSite cookies scoped to the auth path, rotating on every use, detecting reuse to revoke a compromised token family, and logout.',

  definition: [
    'A refresh token is a long-lived, revocable credential that a client exchanges at a dedicated endpoint for a new short-lived access token, letting users stay signed in without making access tokens long-lived.',
  ],
  why: [
    'Short access tokens limit damage if one leaks, but users should not log in every 15 minutes; refresh tokens solve this while keeping sessions revocable on the server.',
  ],
  internals: [
    'Access token: short-lived (about 15 minutes), sent in the Authorization header, held in memory by the client; refresh token: long-lived (days), opaque random string, stored server-side as a hash.',
    'Send the refresh token in a cookie with `HttpOnly` (unreadable by JavaScript), `Secure`, `SameSite=Strict` or `Lax`, and `Path=/api/v1/auth` so it is only sent to auth endpoints.',
    'Rotation: every refresh call invalidates the presented token and issues a new one in the same "family".',
    'Reuse detection: if an already-used refresh token is presented again, assume it was stolen and revoke the whole family, forcing a new login.',
    'Logout deletes the server record and clears the cookie; "log out everywhere" deletes all of a user\'s refresh records.',
    'Store only a hash (for example SHA-256) of each refresh token, so a database leak cannot be replayed, and expire records with a TTL index.',
  ],
  syntax: [
    {
      title: 'Refresh token record (MongoDB)',
      level: 'intermediate',
      language: 'json',
      code: `{
  "_id": "665f1c...",
  "userId": "665f0a...",
  "tokenHash": "9f2c4e...sha256 hex...",
  "family": "a81b7c3d2e9f0011",
  "expiresAt": "2026-03-08T10:00:00Z",
  "usedAt": null,
  "revokedAt": null,
  "userAgent": "Mozilla/5.0 ...",
  "createdAt": "2026-03-01T10:00:00Z"
}`,
    },
  ],
  examples: [
    {
      title: 'Access and refresh token lifetimes',
      level: 'beginner',
      language: 'javascript',
      filename: 'token-lifetimes.js',
      code: `let now = 0;                                         // simulated clock in milliseconds
const MIN = 60_000;
const DAY = 1440 * MIN;

const issueAccess = (userId) => ({ userId, exp: now + 15 * MIN });
const sessions = new Map();                         // refresh token -> { userId, exp }
let counter = 0;
const issueRefresh = (userId) => {
  const token = \`rt-\${++counter}\`;
  sessions.set(token, { userId, exp: now + 7 * DAY });
  return token;
};

const callApi = (access) => (access.exp > now ? '200 data' : '401 access token expired');
function refresh(token) {
  const s = sessions.get(token);
  if (!s || s.exp <= now) return null;
  sessions.delete(token);                             // rotation: each refresh token works once
  return { access: issueAccess(s.userId), refresh: issueRefresh(s.userId) };
}

let access = issueAccess('u1');
let rt = issueRefresh('u1');

now = 10 * MIN;
console.log('t+10min  API:', callApi(access));
now = 16 * MIN;
console.log('t+16min  API:', callApi(access));
const pair = refresh(rt);
access = pair.access;
rt = pair.refresh;
console.log('t+16min  refreshed, new refresh token:', rt);
console.log('t+16min  API:', callApi(access));
now = 16 * MIN + 8 * DAY;
console.log('t+8days  API:', callApi(access));
console.log('t+8days  refresh:', refresh(rt) ? 'ok' : 'refresh token expired, log in again');`,
      output: `t+10min  API: 200 data
t+16min  API: 401 access token expired
t+16min  refreshed, new refresh token: rt-2
t+16min  API: 200 data
t+8days  API: 401 access token expired
t+8days  refresh: refresh token expired, log in again`,
      runnable: true,
      steps: [
        'The access token works for 15 minutes; after that the API answers 401 and the client calls the refresh endpoint.',
        'Refreshing returns a new access token and a new refresh token; the old refresh token is deleted.',
        'After 7 days without activity even the refresh token has expired, so the user must log in again.',
      ],
    },
    {
      title: 'Hashed storage, rotation and reuse detection',
      level: 'intermediate',
      language: 'javascript',
      filename: 'rotation.js',
      code: `const { randomBytes, createHash } = require('node:crypto');

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const store = new Map();                    // tokenHash -> record (a collection in production)
let now = 0;
const DAY = 86_400_000;

function issue(userId, family = randomBytes(8).toString('hex')) {
  const token = randomBytes(32).toString('base64url');
  store.set(sha256(token), { userId, family, expiresAt: now + 7 * DAY, usedAt: null, revoked: false });
  return token;                              // only the client ever sees the raw value
}

function rotate(token) {
  const rec = store.get(sha256(token));
  if (!rec) return { error: 'unknown token' };
  if (rec.revoked) return { error: 'revoked' };
  if (rec.usedAt !== null) {                 // an already-used token came back: assume theft
    for (const r of store.values()) if (r.family === rec.family) r.revoked = true;
    return { error: 'reuse detected, family revoked' };
  }
  if (rec.expiresAt <= now) return { error: 'expired' };
  rec.usedAt = now;
  return { token: issue(rec.userId, rec.family) };
}

const show = (label, r) => console.log(\`\${label}: \${r.token ? 'new token issued' : r.error}\`);

const t1 = issue('u1');
const r1 = rotate(t1);
show('rotate t1 (legit user)', r1);
show('replay t1 (attacker)', rotate(t1));
show('rotate t2 (legit user)', rotate(r1.token));
console.log('raw tokens stored:', [...store.keys()].includes(t1) || [...store.keys()].includes(r1.token));
const t3 = issue('u2');
now += 8 * DAY;
show('rotate t3 after 8 days', rotate(t3));
show('random string', rotate('not-a-real-token'));`,
      output: `rotate t1 (legit user): new token issued
replay t1 (attacker): reuse detected, family revoked
rotate t2 (legit user): revoked
raw tokens stored: false
rotate t3 after 8 days: expired
random string: unknown token`,
      runnable: true,
      steps: [
        'Only SHA-256 hashes are stored, so a copy of the database cannot be used to refresh sessions.',
        'When the stolen t1 is replayed after the legitimate rotation, the server cannot tell who is the attacker, so it revokes the entire family; both parties must log in again.',
        'A fast hash is fine here (unlike passwords) because refresh tokens are 32 random bytes and cannot be guessed.',
      ],
    },
    {
      title: 'Refresh endpoint with an HttpOnly cookie',
      level: 'advanced',
      language: 'javascript',
      filename: 'refresh-endpoint.js',
      code: `const express = require('express');
const { randomBytes, createHash } = require('node:crypto');

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const refreshStore = new Map();                              // tokenHash -> userId
const COOKIE = { httpOnly: true, secure: true, sameSite: 'strict', path: '/api/v1/auth' };
const SEVEN_DAYS_MS = 7 * 24 * 3600 * 1000;

function parseCookies(header) {
  const out = {};
  for (const part of (header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function startSession(res, userId) {
  const token = randomBytes(32).toString('base64url');
  refreshStore.set(sha256(token), userId);
  res.cookie('rt', token, { ...COOKIE, maxAge: SEVEN_DAYS_MS });
  return { accessToken: \`access-for-\${userId}\` };              // a real JWT in production
}

const app = express();
const auth = express.Router();
auth.post('/login', (req, res) => res.json(startSession(res, 'u1')));
auth.post('/refresh', (req, res) => {
  const token = parseCookies(req.get('Cookie')).rt;
  const userId = token && refreshStore.get(sha256(token));
  if (!userId) return res.status(401).json({ error: 'invalid refresh token' });
  refreshStore.delete(sha256(token));                           // rotate
  res.json(startSession(res, userId));
});
auth.post('/logout', (req, res) => {
  const token = parseCookies(req.get('Cookie')).rt;
  if (token) refreshStore.delete(sha256(token));
  res.clearCookie('rt', COOKIE).sendStatus(204);
});
app.use('/api/v1/auth', auth);

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1/auth\`;
  const post = (path, cookie) => fetch(base + path, { method: 'POST', headers: cookie ? { Cookie: cookie } : {} });
  const redact = (c) => c.replace(/^rt=[^;]+/, 'rt=<random>').replace(/Expires=[^;]+/, 'Expires=<7 days from now>');

  let res = await post('/login');
  const first = res.headers.getSetCookie()[0];
  console.log('login', res.status, redact(first));
  res = await post('/refresh', first.split(';')[0]);
  const second = res.headers.getSetCookie()[0];
  console.log('refresh', res.status, 'rotated:', second.split(';')[0] !== first.split(';')[0]);
  res = await post('/refresh', first.split(';')[0]);
  console.log('old cookie again', res.status, await res.text());
  res = await post('/logout', second.split(';')[0]);
  console.log('logout', res.status, res.headers.getSetCookie()[0]);
  res = await post('/refresh', second.split(';')[0]);
  console.log('refresh after logout', res.status, await res.text());
  server.close();
});`,
      output: `login 200 rt=<random>; Max-Age=604800; Path=/api/v1/auth; Expires=<7 days from now>; HttpOnly; Secure; SameSite=Strict
refresh 200 rotated: true
old cookie again 401 {"error":"invalid refresh token"}
logout 204 rt=; Path=/api/v1/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict
refresh after logout 401 {"error":"invalid refresh token"}`,
      runnable: true,
      steps: [
        '`HttpOnly` keeps the refresh token away from JavaScript, so an XSS bug cannot read it; `Path=/api/v1/auth` stops the browser sending it to every API call.',
        'The random cookie value and the expiry date differ on each run, so the example redacts them before printing.',
        '`clearCookie` must use the same path and flags as the original cookie, otherwise the browser keeps the old one.',
        'Real browsers do not send `Secure` cookies over plain http, except to localhost in most browsers; the script sets the Cookie header manually.',
      ],
    },
  ],
  lineByLine: [
    { code: 'res.json({ accessToken, refreshToken })', note: 'A refresh token in the JSON body ends up in JavaScript memory or localStorage; send it in an HttpOnly cookie.' },
    { code: 'refreshTokens.insertOne({ token })', note: 'Storing raw tokens lets a database leak hijack sessions; store a SHA-256 hash.' },
    { code: 'res.cookie(\'rt\', token, { httpOnly: true }) // path defaults to /', note: 'The cookie is sent with every request; scope it with path: \'/api/v1/auth\'.' },
  ],
  realWorld: [
    'TUC\'s backend issues a 15-minute access JWT in the login response body and a 7-day refresh token in an HttpOnly cookie on `/api/v1/auth`; on page reload Angular calls `/auth/refresh` to restore the in-memory access token.',
  ],
  mistakes: [
    { mistake: 'Not rotating refresh tokens.', fix: 'Issue a new token and invalidate the old one on every refresh.' },
    { mistake: 'Forgetting to clear the cookie on logout.', fix: 'Delete the server record and call clearCookie with matching options.' },
  ],
  bestPractices: [
    'Rotate refresh tokens on every use.',
    'Store only hashes of refresh tokens.',
    'Scope the cookie to the auth path with HttpOnly, Secure and SameSite.',
  ],
  interview: [
    { level: 'beginner', question: 'Why use refresh tokens instead of long-lived access tokens?', answer: 'Access tokens are verified without a database lookup and cannot easily be revoked, so they should expire quickly; a refresh token is checked against server state on each use, keeping long sessions revocable.' },
    { level: 'beginner', question: 'Where should a browser application keep access and refresh tokens?', answer: 'Keep the access token in JavaScript memory only and the refresh token in an HttpOnly, Secure, SameSite cookie scoped to the auth path, so XSS cannot read the long-lived credential and reloading triggers a silent refresh.' },
    { level: 'intermediate', question: 'What is refresh token rotation?', answer: 'Each time a refresh token is used, the server invalidates it and issues a new one, so every token is single-use and a stolen token becomes useless once the legitimate client refreshes.' },
    { level: 'intermediate', question: 'How does reuse detection work?', answer: 'Tokens belong to a family; if a token that was already used is presented again, someone holds a copy, so the server revokes every token in that family and requires a new login.' },
    { level: 'advanced', question: 'Why store refresh tokens hashed, and why is SHA-256 acceptable here?', answer: 'Hashing means a database leak cannot be replayed; unlike passwords, refresh tokens are long random values with enough entropy that brute force is infeasible, so a fast hash is sufficient.' },
    { level: 'scenario', question: 'Users on flaky mobile networks get logged out because two parallel requests refresh at the same time. How do you fix it?', answer: 'Make the client serialise refreshes behind a single in-flight promise, and on the server allow a short grace period where the just-rotated token returns the same new pair instead of triggering reuse detection.' },
    { level: 'production', question: 'How would you implement "log out of all devices"?', answer: 'Delete or revoke every refresh token record for the user, increment a tokenVersion so outstanding access tokens are rejected at the next check, and clear the cookie on the current device.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rotation', task: 'Implement issue and rotate with hashed storage and reuse detection.', expected: 'Replay revokes the family.' },
    { level: 'intermediate', title: 'Cookie', task: 'Build /auth/login, /auth/refresh and /auth/logout using an HttpOnly cookie scoped to /api/v1/auth.', expected: 'Cookie flags verified.' },
    { level: 'advanced', title: 'Expiry', task: 'Add a MongoDB TTL index on expiresAt and explain when documents disappear.', expected: 'Index created.' },
  ],
  quiz: [
    { question: 'Where should a browser app store the refresh token?', options: ['localStorage', 'An HttpOnly Secure cookie', 'A global variable'], answer: 1, explanation: 'HttpOnly cookies cannot be read by injected scripts.' },
    { question: 'What happens when a used refresh token is presented again?', options: ['It works normally', 'The token family is revoked', 'The server restarts'], answer: 1, explanation: 'Reuse signals theft, so all related tokens are revoked.' },
    { question: 'Why scope the refresh cookie to /api/v1/auth?', options: ['It is required by Express', 'So it is not sent with every API request', 'To make it readable by JavaScript'], answer: 1, explanation: 'A narrow path reduces exposure of the credential.' },
  ],
  diagrams: [],
};
