import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'refresh-tokens',
  title: 'Refresh Tokens',
  level: 'advanced',
  minutes: 16,
  summary: 'How to keep users signed in without long-lived access tokens: short-lived access tokens with an exp claim, opaque refresh tokens stored only as hashes on the server, rotation on every use with reuse detection that revokes the whole token family, and delivery in HttpOnly, Secure, SameSite cookies scoped to the auth path.',

  definition: [
    'A refresh token is a long-lived credential that a client exchanges at the authorization endpoint for a new short-lived access token, so the access token can expire quickly while the user stays signed in.',
  ],
  why: [
    'Access tokens such as JWTs are verified without a database lookup, so they cannot be revoked easily; keeping them short (5 to 15 minutes) limits the damage of a leak, and refresh tokens restore the session without asking for the password again.',
  ],
  internals: [
    'Access token: short-lived, sent as a Bearer header, kept in memory by the SPA. Refresh token: long-lived (days), random and opaque, stored server-side as a hash so a database leak does not expose usable tokens.',
    'Rotation: every refresh returns a new refresh token and invalidates the old one. If an already-used token is presented again, someone has a copy, so the server revokes the whole family and forces a new login (OAuth 2.0 Security Best Current Practice, RFC 9700).',
    'Browser storage: an HttpOnly, Secure, SameSite=Strict (or Lax) cookie with Path set to the auth route keeps the refresh token away from JavaScript and from unrelated requests. localStorage is readable by any injected script.',
    'Because cookies are sent automatically, the refresh endpoint needs CSRF protection: SameSite plus an Origin check or a CSRF token.',
    'Logout and "log out everywhere" revoke stored refresh tokens; password changes should revoke all of a user\'s tokens.',
  ],
  syntax: [
    {
      title: 'Token exchange',
      level: 'beginner',
      language: 'text',
      code: `POST /api/v1/auth/refresh
Cookie: refresh=<opaque token>
X-CSRF-Header: 1
→ 200 { "accessToken": "eyJ..." }
  Set-Cookie: refresh=<new token>; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth`,
    },
  ],
  examples: [
    {
      title: 'Short-lived access tokens with exp',
      level: 'beginner',
      language: 'javascript',
      filename: 'access-expiry.js',
      code: `const crypto = require('node:crypto');
const SECRET = 'demo-access-secret';
const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const mac = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');

function signAccess(userId, now) {
  const header = b64({ alg: 'HS256', typ: 'JWT' });
  const payload = b64({ sub: userId, iat: now, exp: now + 900 });
  return \`\${header}.\${payload}.\${mac(\`\${header}.\${payload}\`)}\`;
}
function verifyAccess(token, now) {
  const [header, payload, sig] = token.split('.');
  const expected = mac(\`\${header}.\${payload}\`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return 'invalid signature';
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
  if (now >= claims.exp) return 'expired';
  return \`valid for \${claims.exp - now}s\`;
}

const issuedAt = 1767225600;
const token = signAccess('u1', issuedAt);
const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
console.log('lifetime', claims.exp - claims.iat, 'seconds');
for (const offset of [0, 600, 899, 900, 3600]) console.log(\`t+\${offset}s: \${verifyAccess(token, issuedAt + offset)}\`);
const [header, , sig] = token.split('.');
const tampered = \`\${header}.\${b64({ sub: 'admin', iat: issuedAt, exp: issuedAt + 86400 })}.\${sig}\`;
console.log('tampered:', verifyAccess(tampered, issuedAt));`,
      output: `lifetime 900 seconds
t+0s: valid for 900s
t+600s: valid for 300s
t+899s: valid for 1s
t+900s: expired
t+3600s: expired
tampered: invalid signature`,
      runnable: true,
      steps: [
        'Run with `node access-expiry.js`; the clock is passed in so the expiry is deterministic.',
        'The token is a minimal HS256 JWT built with Node\'s crypto module; real projects use a maintained library such as jose or jsonwebtoken, which also check the algorithm, issuer and audience.',
        'After 15 minutes the token is useless even if stolen, and changing the payload breaks the signature, which is why a refresh flow is needed to get a new one.',
      ],
    },
    {
      title: 'Hashed refresh-token storage and revocation',
      level: 'intermediate',
      language: 'javascript',
      filename: 'refresh-store.js',
      code: `const crypto = require('node:crypto');
const store = new Map();
const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');
const DAY = 86400;
let now = 1767225600;

function issue(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  store.set(hash(token), { userId, expiresAt: now + 7 * DAY, revoked: false });
  return token;
}
function check(token) {
  const record = store.get(hash(token));
  if (!record) return 'unknown token';
  if (record.revoked) return 'revoked';
  if (now >= record.expiresAt) return 'expired';
  return \`ok for \${record.userId}\`;
}
function logoutEverywhere(userId) {
  let count = 0;
  for (const record of store.values()) {
    if (record.userId === userId && !record.revoked) {
      record.revoked = true;
      count++;
    }
  }
  return count;
}

const laptop = issue('u1');
const phone = issue('u1');
const other = issue('u2');
console.log(\`token length \${laptop.length}, stored key length \${[...store.keys()][0].length}\`);
console.log('raw token stored:', store.has(laptop));
console.log('laptop:', check(laptop));
console.log('guess:', check('not-a-real-token'));
console.log(\`log out everywhere for u1 revoked \${logoutEverywhere('u1')} tokens\`);
console.log('phone:', check(phone));
console.log('other user:', check(other));
now += 8 * DAY;
console.log('other user after 8 days:', check(other));`,
      output: `token length 43, stored key length 64
raw token stored: false
laptop: ok for u1
guess: unknown token
log out everywhere for u1 revoked 2 tokens
phone: revoked
other user: ok for u2
other user after 8 days: expired`,
      runnable: true,
      steps: [
        'Run with `node refresh-store.js`; the Map stands in for a MongoDB collection with an index on the hash and a TTL index on expiresAt.',
        'Refresh tokens are 32 random bytes, so a fast SHA-256 hash is enough here; unlike passwords they cannot be guessed, and the database never holds a usable token.',
        'Revocation flips a flag per token, which is how logout, "log out everywhere" and password changes end sessions immediately.',
      ],
    },
    {
      title: 'Rotation with reuse detection in cookies',
      level: 'advanced',
      language: 'javascript',
      filename: 'rotation.js',
      code: `const express = require('express');
const crypto = require('node:crypto');
const app = express();
const tokens = new Map();
const families = new Map();
const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

function readCookie(req, name) {
  for (const part of (req.get('Cookie') ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
  return '';
}
function issueRefresh(res, userId, familyId) {
  const token = crypto.randomBytes(32).toString('base64url');
  tokens.set(hash(token), { userId, familyId, used: false });
  res.cookie('refresh', token, { httpOnly: true, secure: true, sameSite: 'strict', path: '/auth', maxAge: 7 * 24 * 3600 * 1000 });
}

app.post('/auth/login', (req, res) => {
  const familyId = crypto.randomUUID();
  families.set(familyId, { revoked: false });
  issueRefresh(res, 'u1', familyId);
  res.json({ accessToken: 'access-for-u1' });
});
app.post('/auth/refresh', (req, res) => {
  const record = tokens.get(hash(readCookie(req, 'refresh')));
  if (!record) return res.status(401).json({ title: 'Unknown refresh token' });
  const family = families.get(record.familyId);
  if (family.revoked) return res.status(401).json({ title: 'Session revoked' });
  if (record.used) {
    family.revoked = true;
    return res.status(401).json({ title: 'Refresh token reuse detected; session revoked' });
  }
  record.used = true;
  issueRefresh(res, record.userId, record.familyId);
  res.json({ accessToken: \`access-for-\${record.userId}\` });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const cookieFrom = (res) => res.headers.get('set-cookie').split(';')[0];
  const refresh = (cookie) => fetch(\`\${base}/auth/refresh\`, { method: 'POST', headers: { Cookie: cookie } });
  const login = await fetch(\`\${base}/auth/login\`, { method: 'POST' });
  const flags = login.headers.get('set-cookie');
  console.log('login', login.status, ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/auth'].filter((f) => flags.includes(f)).join(' '));
  const first = cookieFrom(login);
  const r1 = await refresh(first);
  console.log('refresh with token 1', r1.status, await r1.text());
  const second = cookieFrom(r1);
  console.log('rotated:', second !== first);
  const replay = await refresh(first);
  console.log('replay token 1', replay.status, await replay.text());
  const r2 = await refresh(second);
  console.log('refresh with token 2', r2.status, await r2.text());
  server.close();
});`,
      output: `login 200 HttpOnly Secure SameSite=Strict Path=/auth
refresh with token 1 200 {"accessToken":"access-for-u1"}
rotated: true
replay token 1 401 {"title":"Refresh token reuse detected; session revoked"}
refresh with token 2 401 {"title":"Session revoked"}`,
      runnable: true,
      steps: [
        'Run with `node rotation.js` after `npm install express`; the Cookie header is sent by hand, and the access token is a placeholder for a signed JWT like the one in the beginner example.',
        'Each refresh marks the old token as used and sets a new cookie. When token 1 is replayed, as an attacker holding a stolen copy would do, the server revokes the whole family.',
        'Even the legitimate holder of token 2 must then log in again. This trade-off is deliberate: once theft is detected, nobody can tell which party is the real user.',
      ],
    },
  ],
  lineByLine: [
    { code: '`exp: now + 900`', note: 'Gives the access token a 15-minute lifetime.' },
    { code: '`store.set(hash(token), ...)`', note: 'Stores only a hash of each refresh token.' },
    { code: '`if (record.used) family.revoked = true`', note: 'Treats reuse as theft and revokes the session.' },
  ],
  realWorld: [
    'This is exactly TUC\'s planned design: an access JWT in memory, a rotating refresh token in an HttpOnly cookie on /api/v1/auth, and an Angular interceptor that calls refresh once on a 401 and retries the request.',
  ],
  mistakes: [
    { mistake: 'Long-lived access tokens with no refresh flow.', fix: 'Use minutes-long access tokens and rotating refresh tokens.' },
    { mistake: 'Keeping refresh tokens in localStorage.', fix: 'Use an HttpOnly, Secure, SameSite cookie scoped to the auth path.' },
    { mistake: 'Storing raw refresh tokens in the database.', fix: 'Store a hash and compare hashes.' },
  ],
  bestPractices: [
    'Keep access tokens short-lived.',
    'Rotate refresh tokens and detect reuse.',
    'Store refresh tokens hashed and send them in HttpOnly cookies.',
  ],
  interview: [
    { level: 'beginner', question: 'Why pair short-lived access tokens with refresh tokens?', answer: 'Access tokens are checked without a lookup and cannot be revoked easily, so they stay short-lived; a revocable, server-tracked refresh token renews them without asking the user to log in again.' },
    { level: 'beginner', question: 'How do rotation and reuse detection make refresh tokens safer?', answer: 'Each refresh issues a new refresh token and invalidates the old one; presenting an already-used token signals theft, so the server revokes the entire token family and forces a new login.' },
    { level: 'intermediate', question: 'Where should an SPA keep access and refresh tokens?', answer: 'The access token in memory only, and the refresh token in an HttpOnly, Secure, SameSite cookie limited to the auth path, so injected scripts cannot read either from storage.' },
    { level: 'intermediate', question: 'Why does a cookie-based refresh endpoint need CSRF protection?', answer: 'Browsers attach cookies to cross-site requests automatically, so the endpoint should rely on SameSite cookies plus an Origin check or CSRF token to ensure the request came from the real application.' },
    { level: 'advanced', question: 'How should an Angular app handle an expired access token?', answer: 'An interceptor catches 401, calls the refresh endpoint once while queuing other requests, retries them with the new token, and redirects to login if the refresh itself fails.' },
    { level: 'scenario', question: 'Users complain they are logged out when they open the app in two tabs at once. What is happening?', answer: 'Both tabs refresh concurrently with the same token; the second use looks like reuse and revokes the family. Share one refresh across tabs or allow a short grace period for the previous token.' },
    { level: 'production', question: 'What should happen to refresh tokens when a user changes their password?', answer: 'All of that user\'s refresh tokens should be revoked except possibly the current session, so an attacker who knew the old password loses access immediately.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Expiry', task: 'Issue 15-minute access tokens and test expiry with an injected clock.', expected: 'Expired tokens are rejected.' },
    { level: 'intermediate', title: 'Storage', task: 'Store hashed refresh tokens with expiry and a log-out-everywhere endpoint.', expected: 'Revoked tokens fail.' },
    { level: 'advanced', title: 'Rotation', task: 'Implement rotation with reuse detection and test a replay.', expected: 'Replay revokes the family.' },
  ],
  quiz: [
    { question: 'Where should an SPA keep a refresh token?', options: ['localStorage', 'An HttpOnly cookie', 'A JavaScript variable in the URL'], answer: 1, explanation: 'HttpOnly keeps it away from page scripts.' },
    { question: 'What does reuse of a rotated refresh token indicate?', options: ['Normal behavior', 'Possible token theft', 'Clock drift'], answer: 1, explanation: 'Only one party should hold the latest token.' },
    { question: 'How long should access tokens usually live?', options: ['Months', 'Minutes', 'Forever'], answer: 1, explanation: 'Short lifetimes limit damage because they are hard to revoke.' },
  ],
  diagrams: [],
};
