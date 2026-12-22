import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'authentication',
  title: 'Authentication and Password Hashing',
  level: 'intermediate',
  minutes: 18,
  summary: 'Implementing username and password authentication in Express 5: why passwords are hashed with slow, salted algorithms (bcrypt, scrypt, Argon2), registration with a password policy, login with generic error messages, account status checks, and protecting login against brute force and user enumeration.',

  definition: [
    'Authentication is the process of verifying who a user is, typically by checking submitted credentials against a stored, salted, slow password hash, before issuing a session or token that identifies the user on later requests.',
  ],
  why: [
    'Leaked password databases are one of the most common breaches; correct hashing and login design determine whether a leak exposes millions of reusable passwords or only useless hashes.',
  ],
  internals: [
    'Never store passwords or reversible encryption of them; store a hash from a deliberately slow algorithm with a unique random salt per user: bcrypt (cost 10 to 12), scrypt or Argon2id.',
    'A salt makes identical passwords produce different hashes and defeats precomputed rainbow tables; the salt is stored alongside the hash and is not secret.',
    'Compare hashes with a constant-time comparison (`crypto.timingSafeEqual`, or the library\'s verify function) to avoid timing leaks.',
    'Return the same message and status for "unknown email" and "wrong password" (401 "invalid email or password"), and spend similar time on both by verifying against a dummy hash.',
    'Check account status (active, suspended, unverified) after the password is verified, and never return password hashes in any response.',
    'Protect login with rate limiting and temporary lockout, remembering that per-account lockout can be abused to lock out real users.',
  ],
  syntax: [
    {
      title: 'Hashing with bcrypt (requires npm install bcrypt)',
      level: 'intermediate',
      language: 'javascript',
      code: `const bcrypt = require('bcrypt');

const COST = 12;                                   // about 250 ms per hash on a typical server
const passwordHash = await bcrypt.hash(plainPassword, COST);   // salt is generated and embedded
// stored value looks like: $2b$12$<22-char salt><31-char hash>

const ok = await bcrypt.compare(attempt, user.passwordHash);   // constant-time internally`,
    },
  ],
  examples: [
    {
      title: 'Salted scrypt hashing with node:crypto',
      level: 'beginner',
      language: 'javascript',
      filename: 'hash-password.js',
      code: `const { scrypt, randomBytes, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const scryptAsync = promisify(scrypt);
const PARAMS = { N: 16384, r: 8, p: 1 };          // cost parameters, stored with the hash

async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64, PARAMS);
  return ['scrypt', PARAMS.N, PARAMS.r, PARAMS.p, salt.toString('base64url'), key.toString('base64url')].join('$');
}

async function verifyPassword(password, stored) {
  const [alg, N, r, p, saltB64, keyB64] = stored.split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(keyB64, 'base64url');
  const actual = await scryptAsync(password, Buffer.from(saltB64, 'base64url'), expected.length, { N: Number(N), r: Number(r), p: Number(p) });
  return timingSafeEqual(actual, expected);
}

(async () => {
  const a = await hashPassword('Correct-Horse-42');
  const b = await hashPassword('Correct-Horse-42');
  console.log('format:', a.split('$').slice(0, 4).join('$'));
  console.log('parts:', a.split('$').length);
  console.log('same password, same hash?', a === b);
  console.log('verify correct:', await verifyPassword('Correct-Horse-42', a));
  console.log('verify wrong case:', await verifyPassword('correct-horse-42', a));
  console.log('hash contains password?', a.includes('Correct-Horse-42'));
})();`,
      output: `format: scrypt$16384$8$1
parts: 6
same password, same hash? false
verify correct: true
verify wrong case: false
hash contains password? false`,
      runnable: true,
      steps: [
        'Each hash gets a fresh 16-byte random salt, so the same password produces different stored values.',
        'The algorithm and cost parameters are stored with the hash, so they can be raised later and old hashes still verify.',
        '`timingSafeEqual` compares in constant time; a normal `===` on secrets can leak how many bytes matched.',
      ],
    },
    {
      title: 'Register and login endpoints',
      level: 'intermediate',
      language: 'javascript',
      filename: 'register-login.js',
      code: `const express = require('express');
const { scryptSync, randomBytes, timingSafeEqual } = require('node:crypto');

const hash = (pw) => { const salt = randomBytes(16); return \`\${salt.toString('hex')}:\${scryptSync(pw, salt, 32).toString('hex')}\`; };
const verify = (pw, stored) => {
  const [salt, key] = stored.split(':');
  return timingSafeEqual(scryptSync(pw, Buffer.from(salt, 'hex'), 32), Buffer.from(key, 'hex'));
};
const strongEnough = (pw) => typeof pw === 'string' && pw.length >= 10 && /[a-z]/i.test(pw) && /\\d/.test(pw);

const users = [];
const toPublic = ({ id, email }) => ({ id, email });

const app = express();
app.use(express.json());
app.post('/register', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  if (!strongEnough(req.body?.password)) return res.status(422).json({ error: 'password must be at least 10 characters and include a letter and a digit' });
  if (users.some((u) => u.email === email)) return res.status(409).json({ error: 'email already registered' });
  const user = { id: users.length + 1, email, passwordHash: hash(req.body.password), status: 'active' };
  users.push(user);
  res.status(201).json(toPublic(user));
});
app.post('/login', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const user = users.find((u) => u.email === email);
  if (!user || !verify(String(req.body?.password ?? ''), user.passwordHash)) {
    return res.status(401).json({ error: 'invalid email or password' });
  }
  if (user.status !== 'active') return res.status(403).json({ error: 'account suspended' });
  res.json(toPublic(user));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const post = async (path, body) => {
    const res = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const text = await res.text();
    console.log(path, res.status, text);
    return text;
  };
  await post('/register', { email: 'asha@tuc.dev', password: 'short' });
  await post('/register', { email: 'asha@tuc.dev', password: 'Correct-Horse-42' });
  await post('/register', { email: 'ASHA@tuc.dev', password: 'Another-Pass-77' });
  await post('/login', { email: 'asha@tuc.dev', password: 'wrong-password-1' });
  await post('/login', { email: 'nobody@tuc.dev', password: 'Correct-Horse-42' });
  const ok = await post('/login', { email: 'Asha@TUC.dev', password: 'Correct-Horse-42' });
  console.log('response leaks hash?', ok.includes('passwordHash'));
  users[0].status = 'suspended';
  await post('/login', { email: 'asha@tuc.dev', password: 'Correct-Horse-42' });
  server.close();
});`,
      output: `/register 422 {"error":"password must be at least 10 characters and include a letter and a digit"}
/register 201 {"id":1,"email":"asha@tuc.dev"}
/register 409 {"error":"email already registered"}
/login 401 {"error":"invalid email or password"}
/login 401 {"error":"invalid email or password"}
/login 200 {"id":1,"email":"asha@tuc.dev"}
response leaks hash? false
/login 403 {"error":"account suspended"}`,
      runnable: true,
      steps: [
        'Emails are trimmed and lower-cased on both register and login, so "ASHA@tuc.dev" is a duplicate and "Asha@TUC.dev" logs in.',
        'Wrong password and unknown email return the identical 401, so attackers cannot discover which emails are registered.',
        '`toPublic` decides exactly which fields leave the server; the hash and status never do.',
        'The account status is checked only after the password is verified, so the 403 does not reveal account details to strangers.',
      ],
    },
    {
      title: 'Lockout and equal-time login checks',
      level: 'advanced',
      language: 'javascript',
      filename: 'login-protection.js',
      code: `const { scryptSync, randomBytes, timingSafeEqual } = require('node:crypto');

const hash = (pw) => { const salt = randomBytes(16); return { salt, key: scryptSync(pw, salt, 32) }; };
const matches = (pw, rec) => timingSafeEqual(scryptSync(pw, rec.salt, 32), rec.key);

const DUMMY = hash('dummy-password-never-used');   // verified for unknown emails to equalise timing
const users = new Map([['asha@tuc.dev', hash('Correct-Horse-42')]]);
const failures = new Map();
const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES = 5;
let now = 0;                                       // injectable clock in milliseconds

function login(email, password) {
  const f = failures.get(email);
  if (f && f.count >= MAX_FAILURES && now - f.first < WINDOW_MS) {
    return { status: 429, retryAfterSec: Math.ceil((f.first + WINDOW_MS - now) / 1000) };
  }
  const rec = users.get(email);
  const ok = matches(password, rec ?? DUMMY) && rec !== undefined;
  if (!ok) {
    const current = f && now - f.first < WINDOW_MS ? f : { count: 0, first: now };
    current.count += 1;
    failures.set(email, current);
    return { status: 401 };
  }
  failures.delete(email);
  return { status: 200 };
}

for (let i = 1; i <= 6; i++) console.log(\`attempt \${i} wrong password:\`, JSON.stringify(login('asha@tuc.dev', \`guess\${i}\`)));
now = 60_000;
console.log('correct password 1 min later:', JSON.stringify(login('asha@tuc.dev', 'Correct-Horse-42')));
now = 16 * 60_000;
console.log('correct password 16 min later:', JSON.stringify(login('asha@tuc.dev', 'Correct-Horse-42')));
console.log('unknown email:', JSON.stringify(login('ghost@tuc.dev', 'whatever123')));`,
      output: `attempt 1 wrong password: {"status":401}
attempt 2 wrong password: {"status":401}
attempt 3 wrong password: {"status":401}
attempt 4 wrong password: {"status":401}
attempt 5 wrong password: {"status":401}
attempt 6 wrong password: {"status":429,"retryAfterSec":900}
correct password 1 min later: {"status":429,"retryAfterSec":840}
correct password 16 min later: {"status":200}
unknown email: {"status":401}`,
      runnable: true,
      steps: [
        'After five failures within 15 minutes, further attempts are refused without checking the password at all, even a correct one.',
        'Unknown emails still run one scrypt computation against a dummy hash, so response time does not reveal whether an account exists.',
        'Per-account lockout lets an attacker lock out a real user deliberately; production systems combine it with per-IP rate limits, CAPTCHA after failures and notifications.',
        'In a real API the 429 response also sets the `Retry-After` header to `retryAfterSec`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'users.push({ email, password: req.body.password })', note: 'Stores the plain password; store only a slow, salted hash.' },
    { code: 'createHash(\'sha256\').update(password).digest(\'hex\')', note: 'Fast unsalted hashes are cracked by GPUs and rainbow tables; use bcrypt, scrypt or Argon2id.' },
    { code: 'if (!user) return res.status(404).json({ error: \'No account with that email\' })', note: 'Reveals which emails are registered; use one generic 401 message.' },
  ],
  realWorld: [
    'TUC stores `passwordHash` with bcrypt cost 12 in the Users collection, enforces a 10-character minimum with letters and digits, and returns only `{ id, email, displayName }` from register and login.',
  ],
  mistakes: [
    { mistake: 'Logging the request body of the login route.', fix: 'Redact password fields from all logs.' },
    { mistake: 'Comparing hashes with ===.', fix: 'Use timingSafeEqual or the library\'s compare function.' },
    { mistake: 'Returning the whole user document after login.', fix: 'Map to a public DTO without passwordHash.' },
  ],
  bestPractices: [
    'Hash with bcrypt, scrypt or Argon2id and a per-user salt.',
    'Use one generic login error message.',
    'Never include password hashes in responses or logs.',
  ],
  interview: [
    { level: 'beginner', question: 'Why must passwords be hashed rather than encrypted?', answer: 'Encryption is reversible by anyone who obtains the key, so a breach exposes every password; a one-way hash cannot be reversed, and the server only needs to check that a login attempt produces the same hash.' },
    { level: 'beginner', question: 'What is a salt and why is it needed?', answer: 'A unique random value generated per password and stored with the hash; it makes identical passwords hash differently and makes precomputed rainbow tables useless, forcing attackers to crack each hash separately.' },
    { level: 'intermediate', question: 'Why use bcrypt, scrypt or Argon2 instead of SHA-256 for passwords?', answer: 'They are deliberately slow and tunable, and scrypt and Argon2 are also memory-hard, so each guess costs significant time and memory, while SHA-256 is designed to be fast and allows billions of guesses per second on GPUs.' },
    { level: 'intermediate', question: 'How do you prevent user enumeration on login and registration?', answer: 'Return the same status and message for unknown email and wrong password, spend similar time by verifying a dummy hash, and on registration or password reset avoid confirming whether an email already exists, for example by sending an email instead.' },
    { level: 'advanced', question: 'How do you choose the bcrypt cost factor?', answer: 'Benchmark on production hardware and pick the highest cost that keeps a single hash around 100 to 300 milliseconds, usually 10 to 12, and rehash on login when the configured cost increases.' },
    { level: 'scenario', question: 'An attacker is trying thousands of passwords against many accounts from many IPs. What defences help?', answer: 'Breached-password checks at registration, rate limits per IP and per account, progressive delays or CAPTCHA after failures, multi-factor authentication, monitoring for credential stuffing patterns and alerts to affected users.' },
    { level: 'production', question: 'Your company migrated from MD5 password hashes. How do you upgrade existing users without forcing resets?', answer: 'Wrap the old hashes by storing bcrypt(md5) immediately, verify logins accordingly, and on each successful login replace the record with a direct bcrypt hash of the password, marking the algorithm in the stored format.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hashing', task: 'Implement hashPassword and verifyPassword with scrypt and store parameters with the hash.', expected: 'Unit tests pass.' },
    { level: 'intermediate', title: 'Endpoints', task: 'Build register and login with a password policy, generic errors and a public DTO.', expected: 'No hash in responses.' },
    { level: 'advanced', title: 'Protection', task: 'Add a 5-failure lockout with Retry-After and a dummy-hash check for unknown emails.', expected: 'Behaviour demonstrated.' },
  ],
  quiz: [
    { question: 'Why is a unique salt used per password?', options: ['To encrypt the password', 'So identical passwords produce different hashes', 'To speed up hashing'], answer: 1, explanation: 'Salts defeat rainbow tables and identical-hash detection.' },
    { question: 'Which algorithm suits password storage?', options: ['SHA-256', 'MD5', 'bcrypt'], answer: 2, explanation: 'bcrypt is slow and salted by design.' },
    { question: 'What should login return for an unknown email?', options: ['404 No such user', 'The same 401 as a wrong password', '200 with an empty body'], answer: 1, explanation: 'A single generic message prevents user enumeration.' },
  ],
  diagrams: [],
};
