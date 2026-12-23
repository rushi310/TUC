import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'authentication-application',
  title: 'Authentication Application',
  level: 'intermediate',
  minutes: 540,
  summary: 'Build a complete authentication application: registration, login, logout, a protected profile page and password rules, with an Express API issuing short-lived access tokens and rotating refresh tokens in HttpOnly cookies, bcrypt password hashing, rate limiting, an Angular client with an interceptor and guard, tests and a security checklist.',

  definition: [
    'An authentication application lets users create an account, prove who they are and access protected pages; the project implements the full flow on both client and server, including token refresh and logout, rather than only a login form.',
  ],
  why: [
    'Almost every real application needs authentication, and interviewers probe it deeply: hashing, token storage, refresh, expiry, CSRF and XSS trade-offs; building it end to end turns those answers from memorised text into experience.',
  ],
  internals: [
    'Requirements: register with name, email and password (at least 12 characters, not in a common-password list); login; logout that invalidates the session; a profile endpoint; locked accounts cannot log in; consistent error messages that do not reveal whether an email exists; rate-limited login.',
    'Architecture: the API issues a 15-minute access token returned in the JSON body and kept only in memory by the client, plus a random refresh token stored hashed in the database and sent as an HttpOnly, Secure, SameSite cookie scoped to the refresh path; refresh rotates the token and detects reuse.',
    'Database schema: users (id, name, email unique lower-case, passwordHash, status, createdAt) and refresh_tokens (id, userId, tokenHash, familyId, expiresAt, revokedAt, replacedBy).',
    'API specification: POST /api/v1/auth/register (201), POST /api/v1/auth/login (200 with accessToken), POST /api/v1/auth/refresh (200 with a new accessToken and cookie), POST /api/v1/auth/logout (204), GET /api/v1/auth/me (200 or 401).',
    'Testing and deployment: test registration rules, wrong password, locked account, refresh rotation and reuse detection, logout and 401 handling; deploy behind HTTPS with secrets in environment variables, strict CORS for the front-end origin and security headers.',
  ],
  syntax: [
    {
      title: 'Token flow',
      level: 'intermediate',
      language: 'text',
      code: `1. POST /auth/login {email, password}
   ← 200 {accessToken (15 min)}  +  Set-Cookie: rt=<random>; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth
2. GET /api/... Authorization: Bearer <accessToken>
3. Access token expires → API returns 401
4. POST /auth/refresh (browser sends rt cookie automatically)
   ← 200 {new accessToken} + Set-Cookie: rt=<new random>   (old token marked replaced)
5. Old rt presented again → reuse detected → revoke whole family → 401, user must log in
6. POST /auth/logout → revoke current family, clear cookie → 204`,
    },
  ],
  examples: [
    {
      title: 'Password hashing and login checks',
      level: 'beginner',
      language: 'javascript',
      filename: 'password.js',
      code: `// Node.js 24 (CommonJS): scrypt from node:crypto stands in for bcrypt so this runs without packages
const { scryptSync, randomBytes, timingSafeEqual } = require('node:crypto');

function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return \`scrypt$\${salt.toString('hex')}$\${hash.toString('hex')}\`;
}

function verifyPassword(password, stored) {
  const [, saltHex, hashHex] = stored.split('$');
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(actual, expected);
}

const COMMON = new Set(['password1234', 'qwertyuiop12', '123456789012']);
function checkPolicy(password) {
  if (password.length < 12) return 'Password must be at least 12 characters';
  if (COMMON.has(password.toLowerCase())) return 'Password is too common';
  return null;
}

const users = new Map();
users.set('asha@example.dev', { passwordHash: hashPassword('correct horse battery'), status: 'active' });
users.set('ravi@example.dev', { passwordHash: hashPassword('another long secret'), status: 'locked' });

function login(email, password) {
  const user = users.get(email.trim().toLowerCase());
  if (!user || !verifyPassword(password, user.passwordHash)) return '401 Invalid email or password';
  if (user.status !== 'active') return '403 Account is locked';
  return '200 Logged in';
}

const a = hashPassword('same password here');
const b = hashPassword('same password here');
console.log('same password, different hashes:', a !== b);
console.log('hash shape:', a.split('$').map((part) => part.length).join(','));
console.log('policy short:', checkPolicy('short'));
console.log('policy common:', checkPolicy('Password1234'));
console.log('policy ok:', checkPolicy('correct horse battery'));
console.log('login ok:', login(' Asha@Example.dev ', 'correct horse battery'));
console.log('wrong password:', login('asha@example.dev', 'wrong password!!'));
console.log('unknown email:', login('nobody@example.dev', 'whatever123456'));
console.log('locked account:', login('ravi@example.dev', 'another long secret'));`,
      output: `same password, different hashes: true
hash shape: 6,32,128
policy short: Password must be at least 12 characters
policy common: Password is too common
policy ok: null
login ok: 200 Logged in
wrong password: 401 Invalid email or password
unknown email: 401 Invalid email or password
locked account: 403 Account is locked`,
      runnable: true,
      steps: [
        'Run with node password.js. In the project, bcrypt or Argon2 from npm play the same role; scrypt from node:crypto is also a recognised slow password hash.',
        'A random salt per password makes identical passwords produce different hashes, defeating precomputed tables. The stored string records the algorithm, salt and hash, so the algorithm can be upgraded later.',
        'timingSafeEqual compares in constant time. Wrong password and unknown email return the same message so attackers cannot discover registered emails; the locked check happens only after the password is verified, so it reveals nothing to someone without the password.',
      ],
    },
    {
      title: 'Refresh token rotation with reuse detection',
      level: 'intermediate',
      language: 'javascript',
      filename: 'refresh-rotation.js',
      code: `// Node.js 24 (CommonJS): the rotation rules, with an in-memory table standing in for the database
const { randomBytes, createHash, randomUUID } = require('node:crypto');

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const tokens = new Map();                                   // tokenHash -> record

function issue(userId, familyId = randomUUID()) {
  const raw = randomBytes(32).toString('base64url');
  tokens.set(sha256(raw), { userId, familyId, revoked: false, replaced: false });
  return raw;                                               // only the cookie ever holds the raw value
}

function revokeFamily(familyId) {
  for (const t of tokens.values()) if (t.familyId === familyId) t.revoked = true;
}

function refresh(raw) {
  const record = tokens.get(sha256(raw ?? ''));
  if (!record) return { status: 401, reason: 'unknown token' };
  if (record.revoked) return { status: 401, reason: 'revoked' };
  if (record.replaced) {
    revokeFamily(record.familyId);                          // a used token came back: assume theft
    return { status: 401, reason: 'reuse detected, family revoked' };
  }
  record.replaced = true;
  return { status: 200, token: issue(record.userId, record.familyId) };
}

const t1 = issue('user-1');
const r1 = refresh(t1);
console.log('first refresh:', r1.status);
const r2 = refresh(r1.token);
console.log('second refresh:', r2.status);
console.log('old token replayed:', refresh(t1));
console.log('latest token after reuse:', refresh(r2.token));
console.log('stored values are hashes:', [...tokens.keys()].every((k) => /^[0-9a-f]{64}$/.test(k)));`,
      output: `first refresh: 200
second refresh: 200
old token replayed: { status: 401, reason: 'reuse detected, family revoked' }
latest token after reuse: { status: 401, reason: 'revoked' }
stored values are hashes: true`,
      runnable: true,
      steps: [
        'Run with node refresh-rotation.js.',
        'Each refresh replaces the token and remembers the old one as used. If a stolen old token is replayed, the server cannot tell who is the attacker, so it revokes the whole family and both parties must log in again.',
        'Only SHA-256 hashes of the high-entropy random tokens are stored, so a leaked database table cannot be used to refresh sessions; a fast hash is acceptable here because the tokens are random, unlike passwords.',
      ],
    },
    {
      title: 'Angular interceptor that refreshes once',
      level: 'advanced',
      language: 'typescript',
      filename: 'auth.interceptor.ts',
      code: `// Angular 22: attach the in-memory access token and retry once after a refresh
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthSession } from './auth-session';    // holds accessToken in a signal, exposes refresh(): Observable<string>

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(AuthSession);
  const router = inject(Router);
  const isAuthCall = req.url.startsWith('/api/v1/auth/');
  const token = session.accessToken();
  const authed = token && !isAuthCall ? req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }) : req;

  return next(authed).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401 || isAuthCall) return throwError(() => err);
      return session.refresh().pipe(                // shared: concurrent 401s wait for one refresh call
        switchMap((fresh) => next(req.clone({ setHeaders: { Authorization: \`Bearer \${fresh}\` } }))),
        catchError((refreshErr) => {
          session.clear();
          router.navigate(['/login'], { queryParams: { returnUrl: router.url, reason: 'expired' } });
          return throwError(() => refreshErr);
        }),
      );
    }),
  );
};
// app.config.ts: provideHttpClient(withFetch(), withInterceptors([authInterceptor]))
// refresh() calls POST /api/v1/auth/refresh with { withCredentials: true } and shares the result with shareReplay(1)`,
      output: `Behaviour (illustrative): a request made after the access token expired gets 401, one refresh call
returns a new token, the original request is retried and succeeds; if refresh fails, the user is sent to
/login?returnUrl=%2Fprofile&reason=expired and the page explains that the session expired.`,
      steps: [
        'Illustrative; AuthSession keeps the access token in a signal in memory only, so a page reload calls refresh first to restore the session from the HttpOnly cookie.',
        'Calls to /auth/ endpoints are never retried, which prevents an infinite loop when refresh itself returns 401. Sharing one refresh observable means five parallel 401s trigger one refresh, not five that would trip reuse detection.',
        'The token is never written to localStorage, so injected scripts cannot read it from storage; XSS defences such as Angular\'s escaping and a content security policy are still required.',
      ],
    },
  ],
  lineByLine: [
    { code: 'timingSafeEqual(actual, expected)', note: 'Constant-time comparison of hashes.' },
    { code: 'if (record.replaced) { revokeFamily(record.familyId) }', note: 'Replay of a used token revokes the session.' },
    { code: 'if (err.status !== 401 || isAuthCall)', note: 'Never retry the auth endpoints themselves.' },
  ],
  realWorld: [
    'TUC\'s Institute Management System uses exactly this design: staff log in, the Angular app keeps the access token in memory, and the refresh cookie silently renews the session until logout or a reuse alert revokes the whole token family.',
  ],
  mistakes: [
    { mistake: 'Storing tokens in localStorage.', fix: 'Keep the access token in memory and the refresh token in an HttpOnly cookie.' },
    { mistake: 'Different errors for unknown email and wrong password.', fix: 'Return one generic message.' },
    { mistake: 'Long-lived access tokens with no revocation.', fix: 'Short access tokens plus revocable refresh tokens.' },
  ],
  bestPractices: [
    'Hash passwords with a slow algorithm such as bcrypt or Argon2.',
    'Keep access tokens short-lived and in memory.',
    'Rotate refresh tokens and detect reuse.',
  ],
  interview: [
    { level: 'beginner', question: 'How should passwords be stored?', answer: 'Never in plain text or with fast hashes; store a salted hash from a deliberately slow algorithm such as bcrypt, scrypt or Argon2 with a tuned cost factor, together with the parameters needed to verify it.' },
    { level: 'beginner', question: 'Why use both an access token and a refresh token?', answer: 'The short-lived access token limits the damage if it leaks and avoids a database lookup per request, while the long-lived refresh token, stored safely and revocable on the server, renews access without asking for the password again.' },
    { level: 'intermediate', question: 'Where should the client keep tokens in a browser application?', answer: 'Keep the access token in memory and the refresh token in an HttpOnly, Secure, SameSite cookie limited to the refresh path, so scripts cannot read either from storage.' },
    { level: 'intermediate', question: 'How does the authentication application implement refresh token rotation and reuse detection?', answer: 'Each refresh issues a new token and marks the old one as used; if a used token is presented again, the server assumes theft and revokes every token in that family.' },
    { level: 'advanced', question: 'How do you prevent CSRF when the refresh token is a cookie?', answer: 'Use SameSite Strict or Lax, scope the cookie path to the refresh endpoint, accept only POST with a JSON content type, check the Origin header and keep CORS limited to the front-end origin.' },
    { level: 'scenario', question: 'Several API calls fire at once just after the access token expires and users get logged out. What is wrong?', answer: 'Each 401 triggers its own refresh, so the second refresh presents an already rotated token and trips reuse detection; share one in-flight refresh and queue the retries behind it.' },
    { level: 'production', question: 'What security checks do you add to a login endpoint?', answer: 'Rate limiting per IP and per account, generic error messages, constant-time comparison, account status checks, logging of failed attempts without passwords, HTTPS only and optional multi-factor authentication.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement register, login, refresh, logout and me.', expected: 'Tokens behave as in the flow diagram.' },
    { level: 'intermediate', title: 'Attack', task: 'Write tests that replay an old refresh token and brute-force login.', expected: 'Reuse revokes, brute force is rate-limited.' },
    { level: 'advanced', title: 'Client', task: 'Build the Angular login page, guard and interceptor.', expected: 'Expired sessions redirect with a message.' },
  ],
  quiz: [
    { question: 'Where should the refresh token live in the browser?', options: ['localStorage', 'An HttpOnly Secure cookie', 'A global variable'], answer: 1, explanation: 'HttpOnly cookies are unreadable by scripts.' },
    { question: 'What should happen when a used refresh token is presented again?', options: ['Issue a new one', 'Revoke the whole token family', 'Ignore it'], answer: 1, explanation: 'Reuse indicates the token was stolen.' },
    { question: 'Why give the same error for unknown email and wrong password?', options: ['It is shorter', 'To avoid revealing which emails are registered', 'HTTP requires it'], answer: 1, explanation: 'This prevents account enumeration.' },
  ],
  diagrams: ['jwt-auth'],
};
