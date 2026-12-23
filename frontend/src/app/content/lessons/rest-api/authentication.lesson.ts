import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'authentication',
  title: 'Authentication',
  level: 'intermediate',
  minutes: 18,
  summary: 'How an API proves who is calling: HTTP Basic authentication with a WWW-Authenticate challenge, server-side sessions held in HttpOnly cookies versus self-contained bearer tokens, API keys for machine clients, and multi-factor authentication with time-based one-time passwords (TOTP, RFC 6238).',

  definition: [
    'Authentication is the process of verifying the identity of a caller, a person or another system, from credentials such as a password, a session cookie, a signed token, an API key or a one-time code. It answers "who are you?", while authorization answers "what may you do?".',
  ],
  why: [
    'Every protected endpoint depends on it. Weak authentication (plain-text passwords, guessable session ids, keys in URLs, no MFA) is consistently among the top causes of breaches, and OWASP lists broken authentication as API2 in its API Security Top 10 (2023).',
  ],
  internals: [
    'The 401 Unauthorized status means "not authenticated" and should carry a WWW-Authenticate header naming the scheme (Basic, Bearer). 403 Forbidden means authenticated but not allowed.',
    'Basic auth (RFC 7617) sends base64(user:password) on every request. Base64 is an encoding, not encryption, so it is only acceptable over HTTPS, usually for internal tools or machine clients.',
    'Sessions: the server stores state and gives the browser a random session id in an HttpOnly, Secure, SameSite cookie. Revocation is easy (delete the row), but the store must be shared across instances and cookies need CSRF protection.',
    'Tokens: the server signs a token (for example a JWT) that carries the claims, so any instance can verify it without a lookup. Revocation is harder, so access tokens are short-lived and paired with refresh tokens.',
    'API keys identify an application, not a user. Store only a hash of the key, send it in a header (never a query string), scope it, rotate it and allow several active keys during rotation.',
    'Passwords must be hashed with a slow, salted algorithm: Argon2id, scrypt or bcrypt (OWASP Password Storage Cheat Sheet). MFA adds a second factor; TOTP derives a 6-digit code from a shared secret and the current 30-second step.',
  ],
  syntax: [
    {
      title: 'Sending credentials',
      level: 'beginner',
      language: 'text',
      code: `POST /api/v1/auth/login   { "email": "...", "password": "..." }
→ 200 { "accessToken": "eyJ..." }   Set-Cookie: refresh=...; HttpOnly; Secure; SameSite=Strict

GET /api/v1/me
Authorization: Bearer eyJ...
→ 200, or 401 with WWW-Authenticate: Bearer`,
    },
  ],
  examples: [
    {
      title: 'HTTP Basic authentication with a challenge',
      level: 'beginner',
      language: 'javascript',
      filename: 'basic-auth.js',
      code: `const express = require('express');
const crypto = require('node:crypto');
const app = express();

const salt = 'demo-salt-asha';
const users = new Map([['asha', { salt, hash: crypto.scryptSync('s3cret-pass', salt, 32) }]]);

function basicAuth(req, res, next) {
  const [scheme, encoded] = (req.get('Authorization') ?? '').split(' ');
  if (scheme === 'Basic' && encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const i = decoded.indexOf(':');
    const stored = users.get(decoded.slice(0, i));
    if (i > 0 && stored) {
      const hash = crypto.scryptSync(decoded.slice(i + 1), stored.salt, 32);
      if (crypto.timingSafeEqual(hash, stored.hash)) {
        req.user = decoded.slice(0, i);
        return next();
      }
    }
  }
  res.set('WWW-Authenticate', 'Basic realm="tuc", charset="UTF-8"');
  res.status(401).json({ title: 'Authentication required' });
}

app.get('/reports', basicAuth, (req, res) => res.json({ user: req.user }));

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/reports\`;
  const basic = (pair) => ({ Authorization: \`Basic \${Buffer.from(pair).toString('base64')}\` });
  const cases = [['no header', {}], ['wrong password', basic('asha:guess')], ['correct', basic('asha:s3cret-pass')]];
  for (const [label, headers] of cases) {
    const res = await fetch(url, { headers });
    console.log(label, res.status, res.headers.get('www-authenticate') ?? '-', await res.text());
  }
  server.close();
});`,
      output: `no header 401 Basic realm="tuc", charset="UTF-8" {"title":"Authentication required"}
wrong password 401 Basic realm="tuc", charset="UTF-8" {"title":"Authentication required"}
correct 200 - {"user":"asha"}`,
      runnable: true,
      steps: [
        'Run with `node basic-auth.js` after `npm install express`.',
        'The password is stored only as an scrypt hash with a salt (a fixed salt here for readability; use `crypto.randomBytes(16)` per user in practice), and the comparison uses `timingSafeEqual`.',
        'Both failures return the same 401 with a WWW-Authenticate challenge, so the response does not reveal whether the user name exists.',
      ],
    },
    {
      title: 'Server-side sessions in an HttpOnly cookie',
      level: 'intermediate',
      language: 'javascript',
      filename: 'sessions.js',
      code: `const express = require('express');
const crypto = require('node:crypto');
const app = express();
app.use(express.json());
const sessions = new Map();

function readCookie(req, name) {
  for (const part of (req.get('Cookie') ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
}

app.post('/login', (req, res) => {
  if (req.body.email !== 'asha@example.com' || req.body.password !== 'correct horse battery') {
    return res.status(401).json({ title: 'Invalid credentials' });
  }
  const id = crypto.randomBytes(32).toString('base64url');
  sessions.set(id, { userId: 'u1' });
  res.cookie('sid', id, { httpOnly: true, sameSite: 'lax', path: '/' });
  res.status(204).end();
});
app.get('/me', (req, res) => {
  const session = sessions.get(readCookie(req, 'sid'));
  if (!session) return res.status(401).json({ title: 'Not signed in' });
  res.json({ userId: session.userId, activeSessions: sessions.size });
});
app.post('/logout', (req, res) => {
  sessions.delete(readCookie(req, 'sid'));
  res.clearCookie('sid', { path: '/' });
  res.status(204).end();
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const login = await fetch(\`\${base}/login\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'asha@example.com', password: 'correct horse battery' }),
  });
  const setCookie = login.headers.get('set-cookie');
  const cookie = setCookie.split(';')[0];
  console.log('login', login.status, 'HttpOnly:', setCookie.includes('HttpOnly'), 'SameSite=Lax:', setCookie.includes('SameSite=Lax'));
  let me = await fetch(\`\${base}/me\`, { headers: { Cookie: cookie } });
  console.log('me', me.status, await me.text());
  const logout = await fetch(\`\${base}/logout\`, { method: 'POST', headers: { Cookie: cookie } });
  console.log('logout', logout.status);
  me = await fetch(\`\${base}/me\`, { headers: { Cookie: cookie } });
  console.log('me after logout', me.status, await me.text());
  server.close();
});`,
      output: `login 204 HttpOnly: true SameSite=Lax: true
me 200 {"userId":"u1","activeSessions":1}
logout 204
me after logout 401 {"title":"Not signed in"}`,
      runnable: true,
      steps: [
        'Run with `node sessions.js` after `npm install express`; the script sends the Cookie header by hand because Node\'s fetch does not keep a cookie jar like a browser.',
        'The session id is 32 random bytes, and the cookie is HttpOnly so page scripts cannot read it; production adds `secure: true` and a shared store such as Redis or MongoDB instead of an in-memory Map.',
        'Logging out deletes the server-side record, so the same cookie is useless afterwards. This instant revocation is the main advantage of sessions over self-contained tokens.',
      ],
    },
    {
      title: 'Time-based one-time passwords for MFA',
      level: 'advanced',
      language: 'javascript',
      filename: 'totp.js',
      code: `const crypto = require('node:crypto');

function hotp(secret, counter, digits) {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const mac = crypto.createHmac('sha1', secret).update(buf).digest();
  const offset = mac[mac.length - 1] & 0xf;
  const code = (mac.readUInt32BE(offset) & 0x7fffffff) % 10 ** digits;
  return String(code).padStart(digits, '0');
}
const totp = (secret, unixSeconds, digits = 6) => hotp(secret, Math.floor(unixSeconds / 30), digits);

function verify(secret, code, unixSeconds) {
  const step = Math.floor(unixSeconds / 30);
  for (const drift of [-1, 0, 1]) {
    const candidate = Buffer.from(hotp(secret, step + drift, code.length));
    if (crypto.timingSafeEqual(candidate, Buffer.from(code))) return true;
  }
  return false;
}

// Test vectors from RFC 6238 Appendix B (SHA-1, 8 digits)
const secret = Buffer.from('12345678901234567890');
const vectors = [[59, '94287082'], [1111111109, '07081804'], [1111111111, '14050471'], [1234567890, '89005924'], [2000000000, '69279037']];
for (const [time, expected] of vectors) {
  console.log(time, totp(secret, time, 8), totp(secret, time, 8) === expected ? 'ok' : 'MISMATCH');
}
const code = totp(secret, 59);
console.log('6-digit code at t=59:', code);
for (const time of [59, 75, 150]) console.log(\`verify at t=\${time}:\`, verify(secret, code, time));`,
      output: `59 94287082 ok
1111111109 07081804 ok
1111111111 14050471 ok
1234567890 89005924 ok
2000000000 69279037 ok
6-digit code at t=59: 287082
verify at t=59: true
verify at t=75: true
verify at t=150: false`,
      runnable: true,
      steps: [
        'Run with `node totp.js`; it uses only Node\'s crypto module and reproduces the official RFC 6238 test vectors.',
        'Authenticator apps compute the same value from the shared secret (shown to the user once as a QR code) and the current 30-second step.',
        'The verifier accepts one step of clock drift either way, so the code still works at t=75 but not at t=150. Production code also rejects a code that was already used and rate-limits attempts.',
      ],
    },
  ],
  lineByLine: [
    { code: '`res.set(\'WWW-Authenticate\', \'Basic realm="tuc"\')`', note: 'Tells the client which scheme a 401 expects.' },
    { code: '`crypto.scryptSync(password, salt, 32)`', note: 'Derives a slow, salted password hash.' },
    { code: '`res.cookie(\'sid\', id, { httpOnly: true })`', note: 'Keeps the session id out of reach of page scripts.' },
  ],
  realWorld: [
    'TUC\'s planned backend authenticates with email and password hashed by bcrypt, returns a short-lived access JWT held in memory by Angular, and keeps a rotating refresh token in an HttpOnly cookie, as docs/ARCHITECTURE.md describes.',
  ],
  mistakes: [
    { mistake: 'Storing passwords with plain SHA-256 or MD5.', fix: 'Use Argon2id, scrypt or bcrypt with a per-user salt.' },
    { mistake: 'Putting API keys in query strings.', fix: 'Send them in a header so they stay out of logs and history.' },
    { mistake: 'Different errors for unknown user and wrong password.', fix: 'Return one generic message to prevent account enumeration.' },
  ],
  bestPractices: [
    'Hash passwords with Argon2id, scrypt or bcrypt.',
    'Compare secrets with constant-time functions.',
    'Send credentials only over HTTPS and never in URLs.',
  ],
  interview: [
    { level: 'beginner', question: 'In a REST API, how do authentication and authorization differ?', answer: 'Authentication establishes who the caller is from their credentials; authorization then decides whether that identified caller may perform a specific action on a specific resource.' },
    { level: 'beginner', question: 'Compare server-side sessions with token-based authentication.', answer: 'Sessions keep state on the server and are easy to revoke but need a shared store; signed tokens are verified without a lookup and scale easily, but revocation needs short lifetimes or deny-lists.' },
    { level: 'intermediate', question: 'When is HTTP Basic authentication acceptable?', answer: 'Only over HTTPS, for simple internal or machine-to-machine cases, because the base64-encoded credentials travel with every request and browsers cache them with no clean logout.' },
    { level: 'intermediate', question: 'How should API keys be issued and stored?', answer: 'Generate long random keys, show them once, store only a hash with a visible prefix for lookup, scope and expire them, accept them in a header, and support several active keys for rotation.' },
    { level: 'advanced', question: 'Why must password hashing be slow?', answer: 'Leaked hashes are attacked offline with billions of guesses per second; deliberately slow, salted functions such as Argon2id, scrypt or bcrypt make each guess expensive.' },
    { level: 'scenario', question: 'How does TOTP-based MFA work?', answer: 'Server and authenticator app share a secret; both compute an HMAC of the current 30-second time step and truncate it to six digits, so a matching code proves possession of the device.' },
    { level: 'production', question: 'Attackers are trying leaked passwords against your login endpoint. What do you do?', answer: 'Rate-limit by account and IP, add progressive delays or CAPTCHA, check passwords against breach lists, offer or require MFA, alert on spikes, and keep error messages generic.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Basic', task: 'Protect an admin endpoint with Basic auth backed by scrypt hashes.', expected: '401 includes WWW-Authenticate.' },
    { level: 'intermediate', title: 'Sessions', task: 'Implement login, me and logout with a session cookie and an in-memory store.', expected: 'Logout invalidates the cookie.' },
    { level: 'advanced', title: 'MFA', task: 'Add TOTP enrollment and verification, testing with the RFC 6238 vectors.', expected: 'All vectors match.' },
  ],
  quiz: [
    { question: 'Which status means the caller is not authenticated?', options: ['403', '401', '404'], answer: 1, explanation: '401 asks the client to authenticate, usually with WWW-Authenticate.' },
    { question: 'Is Basic auth encrypted?', options: ['Yes, with base64', 'No, base64 is only an encoding', 'Only with cookies'], answer: 1, explanation: 'Anyone who sees the header can decode it, so HTTPS is required.' },
    { question: 'Which algorithm suits password storage?', options: ['SHA-256', 'MD5', 'Argon2id'], answer: 2, explanation: 'It is slow, salted and memory-hard by design.' },
  ],
  diagrams: [],
};
