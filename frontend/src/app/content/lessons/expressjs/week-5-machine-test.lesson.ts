import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'week-5-machine-test',
  title: 'Week 5 Machine Test: Role-Based Authentication System',
  level: 'advanced',
  minutes: 120,
  summary: 'A timed machine test: build a role-based authentication system with Express 5 featuring registration with hashed passwords, login issuing JWT access tokens, a /me profile endpoint, Admin, Faculty and Student roles, admin-only user management, role-protected routes, and safeguards against privilege escalation, plus a grading checklist and verification script.',

  definition: [
    'The week 5 machine test assesses whether you can combine password hashing, token authentication, authentication middleware and role-based authorization into one secure, working API within a fixed time.',
  ],
  why: [
    'Authentication systems are a standard interview assignment because they reveal whether a developer understands security basics, not just routing; mistakes such as self-assigned admin roles are immediate failures.',
  ],
  internals: [
    'Endpoints: `POST /auth/register`, `POST /auth/login`, `GET /me`, `GET /admin/users` (admin), `PATCH /admin/users/:id/role` (admin), `POST /courses` (faculty or admin).',
    'Registration always creates students; a `role` field in the body is ignored. The first admin is seeded from configuration (`ADMIN_EMAIL`), never through an open endpoint.',
    'Passwords are hashed (bcrypt, scrypt or Argon2); login returns a short-lived JWT; responses never include password hashes.',
    'Middleware: `requireAuth` verifies the token and loads the user; `requireRole(...roles)` checks the current role from the database, so role changes apply immediately.',
    'Errors: 401 for missing or invalid credentials, 403 for insufficient role, 409 duplicate email, 422 validation, all through one error handler.',
  ],
  syntax: [
    {
      title: 'Grading checklist',
      level: 'beginner',
      language: 'text',
      code: `[ ] Passwords hashed with a slow, salted algorithm; no hash in any response or log
[ ] Register ignores role; first admin seeded from configuration
[ ] Login returns JWT (15 min) with sub only; generic 401 message for bad credentials
[ ] requireAuth: 401 + WWW-Authenticate for missing/invalid/expired tokens
[ ] requireRole: 403 for wrong role; role loaded from the database
[ ] Admin: list users, change roles (validated), cannot demote the last admin
[ ] Faculty/Admin: create courses; Student: 403
[ ] Central error handler, consistent error JSON, no stack traces
[ ] README: setup, env vars, curl examples per role`,
    },
  ],
  examples: [
    {
      title: 'Safe registration and role changes',
      level: 'beginner',
      language: 'javascript',
      filename: 'roles-service.js',
      code: `const ROLES = ['student', 'faculty', 'admin'];
const users = [];

function seedAdmin(env) {
  if (!env.ADMIN_EMAIL) throw new Error('ADMIN_EMAIL is required to seed the first admin');
  if (!users.some((u) => u.role === 'admin')) users.push({ id: 'u1', email: env.ADMIN_EMAIL, role: 'admin' });
}

function register({ email }) {                               // password hashing omitted here; see the auth lesson
  if (users.some((u) => u.email === email)) return { status: 409, error: 'email already registered' };
  const user = { id: \`u\${users.length + 1}\`, email, role: 'student' };   // any role in the input is ignored
  users.push(user);
  return { status: 201, user: { ...user } };
}

function changeRole(actor, targetId, role) {
  if (actor.role !== 'admin') return { status: 403, error: 'only admins can change roles' };
  if (!ROLES.includes(role)) return { status: 422, error: 'unknown role' };
  const target = users.find((u) => u.id === targetId);
  if (!target) return { status: 404, error: 'user not found' };
  if (target.role === 'admin' && role !== 'admin' && users.filter((u) => u.role === 'admin').length === 1) {
    return { status: 409, error: 'cannot demote the last admin' };
  }
  target.role = role;
  return { status: 200, user: { ...target } };
}

seedAdmin({ ADMIN_EMAIL: 'admin@tuc.dev' });
const admin = users[0];
const asha = register({ email: 'asha@tuc.dev', password: 'Student-Pass-1', role: 'admin' });
console.log('register with role admin:', JSON.stringify(asha));
console.log('student promotes self:', JSON.stringify(changeRole(users[1], 'u2', 'admin')));
console.log('admin makes asha faculty:', JSON.stringify(changeRole(admin, 'u2', 'faculty')));
console.log('unknown role:', JSON.stringify(changeRole(admin, 'u2', 'superuser')));
console.log('demote last admin:', JSON.stringify(changeRole(admin, 'u1', 'student')));
console.log('duplicate email:', JSON.stringify(register({ email: 'asha@tuc.dev' })));
try { users.length = 0; seedAdmin({}); } catch (e) { console.log('seed without env:', e.message); }`,
      output: `register with role admin: {"status":201,"user":{"id":"u2","email":"asha@tuc.dev","role":"student"}}
student promotes self: {"status":403,"error":"only admins can change roles"}
admin makes asha faculty: {"status":200,"user":{"id":"u2","email":"asha@tuc.dev","role":"faculty"}}
unknown role: {"status":422,"error":"unknown role"}
demote last admin: {"status":409,"error":"cannot demote the last admin"}
duplicate email: {"status":409,"error":"email already registered"}
seed without env: ADMIN_EMAIL is required to seed the first admin`,
      runnable: true,
      steps: [
        'The `role: \'admin\'` in the registration input is ignored; every new account is a student.',
        'Only admins can change roles, roles are validated against a fixed list, and the last admin cannot be demoted, so the system can never lock itself out.',
        'The first admin comes from configuration, so there is no public endpoint that can create an admin.',
      ],
    },
    {
      title: 'The complete HTTP API',
      level: 'intermediate',
      language: 'javascript',
      filename: 'role-auth-app.js',
      code: `const express = require('express');
const { scryptSync, randomBytes, timingSafeEqual, createHmac } = require('node:crypto');

const SECRET = 'week5-demo-secret-at-least-32-bytes';     // from the environment in a real app
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const mac = (s) => createHmac('sha256', SECRET).update(s).digest();
const signToken = (sub) => {
  const hp = \`\${enc({ alg: 'HS256', typ: 'JWT' })}.\${enc({ sub, exp: Math.floor(Date.now() / 1000) + 900 })}\`;
  return \`\${hp}.\${mac(hp).toString('base64url')}\`;
};
function verifyToken(token) {
  const [h, p, s] = String(token).split('.');
  const given = Buffer.from(s ?? '', 'base64url');
  const expected = mac(\`\${h}.\${p}\`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const claims = JSON.parse(Buffer.from(p, 'base64url'));
  return claims.exp > Date.now() / 1000 ? claims.sub : null;
}
const hashPw = (pw) => { const salt = randomBytes(16); return \`\${salt.toString('hex')}:\${scryptSync(pw, salt, 32).toString('hex')}\`; };
const checkPw = (pw, stored) => {
  const [salt, key] = stored.split(':');
  return timingSafeEqual(scryptSync(pw, Buffer.from(salt, 'hex'), 32), Buffer.from(key, 'hex'));
};

const users = [{ id: 'u1', email: 'admin@tuc.dev', role: 'admin', passwordHash: hashPw('Admin-Pass-2026') }];
const courses = [];
const toPublic = ({ id, email, role }) => ({ id, email, role });
const httpError = (status, message) => Object.assign(new Error(message), { status });

const requireAuth = (req, res, next) => {
  const id = verifyToken((req.get('Authorization') ?? '').replace(/^Bearer /, ''));
  const user = id && users.find((u) => u.id === id);
  if (!user) throw httpError(401, 'authentication required');
  req.user = user;                                           // current role from the store
  next();
};
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw httpError(403, \`requires role: \${roles.join(' or ')}\`);
  next();
};

const app = express();
app.use(express.json());
app.post('/auth/register', (req, res) => {
  const email = String(req.body?.email ?? '').toLowerCase();
  const password = req.body?.password;
  if (!/^[^@\\s]+@[^@\\s]+$/.test(email) || typeof password !== 'string' || password.length < 10) {
    throw httpError(422, 'valid email and 10+ character password required');
  }
  if (users.some((u) => u.email === email)) throw httpError(409, 'email already registered');
  const user = { id: \`u\${users.length + 1}\`, email, role: 'student', passwordHash: hashPw(password) };
  users.push(user);
  res.status(201).json(toPublic(user));
});
app.post('/auth/login', (req, res) => {
  const user = users.find((u) => u.email === String(req.body?.email ?? '').toLowerCase());
  if (!user || !checkPw(String(req.body?.password ?? ''), user.passwordHash)) throw httpError(401, 'invalid email or password');
  res.json({ accessToken: signToken(user.id) });
});
app.get('/me', requireAuth, (req, res) => res.json(toPublic(req.user)));
app.post('/courses', requireAuth, requireRole('faculty', 'admin'), (req, res) => {
  const course = { id: courses.length + 1, title: String(req.body?.title ?? ''), ownerId: req.user.id };
  courses.push(course);
  res.status(201).json(course);
});
const adminRouter = express.Router();
adminRouter.use(requireAuth, requireRole('admin'));
adminRouter.get('/users', (req, res) => res.json(users.map(toPublic)));
adminRouter.patch('/users/:id/role', (req, res) => {
  if (!['student', 'faculty', 'admin'].includes(req.body?.role)) throw httpError(422, 'unknown role');
  const user = users.find((u) => u.id === req.params.id);
  if (!user) throw httpError(404, 'user not found');
  user.role = req.body.role;
  res.json(toPublic(user));
});
app.use('/admin', adminRouter);
app.use((err, req, res, next) => res.status(err.status ?? 500).json({ error: err.status ? err.message : 'internal error' }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const call = async (label, method, path, token, body) => {
    const headers = { 'Content-Type': 'application/json', ...(token && { Authorization: \`Bearer \${token}\` }) };
    const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) });
    const text = await res.text();
    console.log(label, res.status, text.includes('accessToken') ? '{"accessToken":"<jwt>"}' : text);
    return text;
  };
  const login = async (email, password) => JSON.parse(await call(\`login \${email}\`, 'POST', '/auth/login', null, { email, password })).accessToken;

  await call('register asha', 'POST', '/auth/register', null, { email: 'asha@tuc.dev', password: 'Student-Pass-1', role: 'admin' });
  await call('register ravi', 'POST', '/auth/register', null, { email: 'ravi@tuc.dev', password: 'Teacher-Pass-2' });
  const adminToken = await login('admin@tuc.dev', 'Admin-Pass-2026');
  const ashaToken = await login('asha@tuc.dev', 'Student-Pass-1');
  const raviToken = await login('ravi@tuc.dev', 'Teacher-Pass-2');
  await call('asha creates course', 'POST', '/courses', ashaToken, { title: 'Hacking 101' });
  await call('asha lists users', 'GET', '/admin/users', ashaToken);
  await call('asha promotes self', 'PATCH', '/admin/users/u2/role', ashaToken, { role: 'admin' });
  await call('admin makes ravi faculty', 'PATCH', '/admin/users/u3/role', adminToken, { role: 'faculty' });
  await call('ravi creates course', 'POST', '/courses', raviToken, { title: 'Express APIs' });
  await call('admin lists users', 'GET', '/admin/users', adminToken);
  await call('no token /me', 'GET', '/me');
  server.close();
});`,
      output: `register asha 201 {"id":"u2","email":"asha@tuc.dev","role":"student"}
register ravi 201 {"id":"u3","email":"ravi@tuc.dev","role":"student"}
login admin@tuc.dev 200 {"accessToken":"<jwt>"}
login asha@tuc.dev 200 {"accessToken":"<jwt>"}
login ravi@tuc.dev 200 {"accessToken":"<jwt>"}
asha creates course 403 {"error":"requires role: faculty or admin"}
asha lists users 403 {"error":"requires role: admin"}
asha promotes self 403 {"error":"requires role: admin"}
admin makes ravi faculty 200 {"id":"u3","email":"ravi@tuc.dev","role":"faculty"}
ravi creates course 201 {"id":1,"title":"Express APIs","ownerId":"u3"}
admin lists users 200 [{"id":"u1","email":"admin@tuc.dev","role":"admin"},{"id":"u2","email":"asha@tuc.dev","role":"student"},{"id":"u3","email":"ravi@tuc.dev","role":"faculty"}]
no token /me 401 {"error":"authentication required"}`,
      runnable: true,
      steps: [
        'Ravi\'s token was issued while he was a student, yet his course creation succeeds after promotion because `requireAuth` reloads the role on every request.',
        'The token payload holds only `sub` and `exp`; roles are never trusted from the token in this design.',
        'The whole admin router is protected in one place with `adminRouter.use(requireAuth, requireRole(\'admin\'))`, scoped to `/admin` so it cannot block other routes.',
      ],
    },
    {
      title: 'Verifying a submission against the role matrix',
      level: 'advanced',
      language: 'javascript',
      filename: 'verify-roles.mjs',
      code: `// run against your server: node verify-roles.mjs http://localhost:3000
const base = process.argv[2] ?? 'http://localhost:3000';
const post = (path, body, token) => fetch(base + path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(token && { Authorization: \`Bearer \${token}\` }) },
  body: JSON.stringify(body),
});
let passed = 0;
let total = 0;
const expect = (name, actual, expected) => {
  total += 1;
  if (actual === expected) passed += 1;
  console.log(actual === expected ? 'PASS' : 'FAIL', name, \`(expected \${expected}, got \${actual})\`);
};

const email = \`student\${Date.now()}@tuc.dev\`;
const reg = await post('/auth/register', { email, password: 'Student-Pass-1', role: 'admin' });
const regBody = await reg.json();
expect('register ignores role', regBody.role, 'student');
expect('no password hash in response', JSON.stringify(regBody).toLowerCase().includes('hash'), false);
const { accessToken } = await (await post('/auth/login', { email, password: 'Student-Pass-1' })).json();
expect('wrong password is 401', (await post('/auth/login', { email, password: 'nope-nope-1' })).status, 401);
expect('student cannot create course', (await post('/courses', { title: 'x' }, accessToken)).status, 403);
expect('student cannot list users', (await fetch(\`\${base}/admin/users\`, { headers: { Authorization: \`Bearer \${accessToken}\` } })).status, 403);
expect('protected route without token', (await fetch(\`\${base}/me\`)).status, 401);
expect('tampered token rejected', (await fetch(\`\${base}/me\`, { headers: { Authorization: \`Bearer \${accessToken}x\` } })).status, 401);
console.log(\`\${passed}/\${total} checks passed\`);`,
      output: `PASS register ignores role (expected student, got student)
PASS no password hash in response (expected false, got false)
PASS wrong password is 401 (expected 401, got 401)
PASS student cannot create course (expected 403, got 403)
PASS student cannot list users (expected 403, got 403)
PASS protected route without token (expected 401, got 401)
PASS tampered token rejected (expected 401, got 401)
7/7 checks passed`,
      steps: [
        'Start your solution, then run this script; the expected output is what a correct solution prints.',
        'Each check targets an automatic-fail condition from the grading rules, such as self-assigned admin roles or leaked hashes.',
        'Extend it with admin and faculty checks once those accounts exist in your seed data.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const user = await User.create(req.body)', note: 'Mass assignment lets clients set role: \'admin\'; pick allowed fields explicitly.' },
    { code: 'if (decoded.role === \'admin\') next()', note: 'Trusting a role claim ignores demotions until expiry; load the current role.' },
    { code: 'app.post(\'/auth/create-admin\', ...) left open', note: 'Anyone can create admins; seed the first admin from configuration.' },
  ],
  realWorld: [
    'TUC mentors fail a submission immediately if a student can become admin, if any response contains a password hash, or if a protected route works without a token; everything else is scored by the checklist.',
  ],
  mistakes: [
    { mistake: 'Returning the user document with passwordHash after register.', fix: 'Map to a public DTO.' },
    { mistake: 'Using one error message for 401 and 403 cases.', fix: 'Distinguish not-authenticated from not-allowed.' },
  ],
  bestPractices: [
    'Ignore role fields from public registration.',
    'Load roles from the database on each request.',
    'Test every role against every protected route.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you prevent users from registering as admins?', answer: 'Build the new user object from explicitly allowed fields, always assign the student role, and create admins only through configuration seeding or an admin-only endpoint with auditing.' },
    { level: 'beginner', question: 'Why load the role from the database instead of the token?', answer: 'A role in a token stays valid until it expires, so demotions or suspensions would not apply immediately; reading the current role per request, possibly cached briefly, enforces changes at once.' },
    { level: 'intermediate', question: 'How do you seed the first admin user safely?', answer: 'Run a startup or CLI seeding step that reads ADMIN_EMAIL and an initial password or invite flow from environment configuration, creates the admin only if none exists, and forces a password change on first login.' },
    { level: 'intermediate', question: 'What safeguards should a role-change endpoint have?', answer: 'Admin-only access, validation against a fixed list of roles, protection against removing the last admin, audit logs recording who changed what, and revoking or refreshing sessions of the affected user.' },
    { level: 'advanced', question: 'How would you structure middleware for a role-based system?', answer: 'requireAuth verifies the token and attaches the current user, requireRole is a factory taking allowed roles, and both are mounted per route or per router path, with policies for ownership rules beyond roles.' },
    { level: 'scenario', question: 'During review you notice faculty can update any course. How do you fix it within the existing design?', answer: 'Add a policy that allows admins, or faculty whose id is in the course\'s facultyIds, enforce it in the service or a middleware that loads the course, return 404 or 403 consistently, and add tests for another faculty\'s course.' },
    { level: 'production', question: 'What would you add to make this system production-ready?', answer: 'Refresh tokens in HttpOnly cookies, rate-limited login, email verification and password reset, audit logging, validation with a schema library, helmet and CORS configuration, MongoDB unique indexes and automated integration tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement the complete role-based API within 120 minutes using the checklist.', expected: 'All endpoints work.' },
    { level: 'intermediate', title: 'Verify', task: 'Run the verification script and extend it with admin and faculty checks.', expected: 'All checks pass.' },
    { level: 'advanced', title: 'Harden', task: 'Add login rate limiting and an audit log for role changes.', expected: 'Changes recorded.' },
  ],
  quiz: [
    { question: 'What role should public registration assign?', options: ['The role in the request body', 'Always student', 'Admin for the first user automatically'], answer: 1, explanation: 'Public registration must not let users choose privileges.' },
    { question: 'Which status fits a student calling an admin endpoint?', options: ['401', '403', '404'], answer: 1, explanation: 'The user is authenticated but not permitted.' },
    { question: 'Why prevent demoting the last admin?', options: ['For performance', 'So the system cannot lose all administrative access', 'Because tokens require it'], answer: 1, explanation: 'Otherwise nobody could manage users.' },
  ],
  diagrams: [],
};
