import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'authorization',
  title: 'Authorization: Roles, Permissions and Ownership',
  level: 'intermediate',
  minutes: 18,
  summary: 'Implementing authorization in Express 5 after authentication: role-based access control for Admin, Faculty and Student, requireRole middleware, permission and policy functions, ownership checks that scope every query to the current user, deny-by-default rules, and choosing between 403 and 404.',

  definition: [
    'Authorization is the decision, made after a user is authenticated, about whether that user may perform a specific action on a specific resource, based on roles, permissions, ownership or other attributes.',
  ],
  why: [
    'Broken access control is the number one risk in the OWASP Top 10; most real breaches of this kind are simply changing an id in a URL and reading someone else\'s data.',
  ],
  internals: [
    'Role-based access control (RBAC) maps roles such as admin, faculty and student to allowed actions; `requireRole(\'admin\')` middleware guards whole routes.',
    'Ownership checks belong in the data access: query `{ _id: noteId, ownerId: req.user.id }` instead of loading by id and comparing afterwards, so a forgotten check cannot leak data.',
    'Return 404 rather than 403 for resources the user does not own, so attackers cannot learn which ids exist; use 403 for actions the user can see but not perform.',
    'Policy functions such as `can(user, \'course:update\', course)` centralise attribute-based rules (faculty may edit only courses they teach) and are easy to unit test.',
    'Deny by default: unknown actions, missing policies and missing roles must result in refusal, never in access.',
    'Never trust role, ownerId or userId values sent by the client; take identity from `req.user` and roles from the server\'s records.',
  ],
  syntax: [
    {
      title: 'Ownership-scoped queries (MongoDB)',
      level: 'intermediate',
      language: 'javascript',
      code: `// risky: load by id, then remember to compare
const anyonesNote = await Note.findById(req.params.id);

// safe: ownership is part of the query itself
const note = await Note.findOne({ _id: req.params.id, ownerId: req.user.id });
if (!note) throw new NotFoundError('Note not found');   // same answer for "missing" and "not yours"`,
    },
  ],
  examples: [
    {
      title: 'Role-based access with requireRole',
      level: 'beginner',
      language: 'javascript',
      filename: 'rbac.js',
      code: `const express = require('express');

// stand-in for requireAuth: the demo header names the role of a verified user
const demoAuth = (req, res, next) => {
  const role = req.get('X-Demo-Role');
  if (!role) return res.status(401).json({ error: 'authentication required' });
  req.user = { id: \`\${role}-1\`, role };
  next();
};
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'forbidden' });

const app = express();
app.use(demoAuth);
app.get('/courses', (req, res) => res.json(['Node.js']));
app.post('/courses', requireRole('faculty', 'admin'), (req, res) => res.status(201).json({ created: true }));
app.delete('/users/:id', requireRole('admin'), (req, res) => res.sendStatus(204));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const checks = [['GET', '/courses'], ['POST', '/courses'], ['DELETE', '/users/7']];
  for (const role of ['student', 'faculty', 'admin', null]) {
    const results = [];
    for (const [method, path] of checks) {
      const res = await fetch(base + path, { method, headers: role ? { 'X-Demo-Role': role } : {} });
      results.push(\`\${method} \${path}=\${res.status}\`);
    }
    console.log(\`\${role ?? 'anonymous'}: \${results.join(' ')}\`);
  }
  server.close();
});`,
      output: `student: GET /courses=200 POST /courses=403 DELETE /users/7=403
faculty: GET /courses=200 POST /courses=201 DELETE /users/7=403
admin: GET /courses=200 POST /courses=201 DELETE /users/7=204
anonymous: GET /courses=401 POST /courses=401 DELETE /users/7=401`,
      runnable: true,
      steps: [
        'Authentication runs first: anonymous requests get 401 before any role is considered.',
        '`requireRole` lists the roles allowed for each route; everyone else gets 403.',
        'In a real app `demoAuth` is the token-verifying `requireAuth`, and the role comes from the user record, never from a request header.',
      ],
    },
    {
      title: 'Ownership checks for notes',
      level: 'intermediate',
      language: 'javascript',
      filename: 'ownership.js',
      code: `const express = require('express');

const users = { u1: { id: 'u1', role: 'student' }, u2: { id: 'u2', role: 'student' }, a1: { id: 'a1', role: 'admin' } };
const notes = [
  { id: 'n1', ownerId: 'u1', text: 'Routers group routes' },
  { id: 'n2', ownerId: 'u2', text: 'Ravi private note' },
];

// the repository always receives the acting user; ownership is part of the lookup
const noteRepo = {
  listFor: (user) => notes.filter((n) => n.ownerId === user.id),
  findFor: (user, id) => notes.find((n) => n.id === id && (user.role === 'admin' || n.ownerId === user.id)),
};

const app = express();
app.use(express.json());
app.use((req, res, next) => { req.user = users[req.get('X-Demo-User')]; next(); });   // stand-in for requireAuth
app.get('/notes', (req, res) => res.json(noteRepo.listFor(req.user).map((n) => n.id)));
app.get('/notes/:id', (req, res) => {
  const note = noteRepo.findFor(req.user, req.params.id);
  return note ? res.json(note) : res.status(404).json({ error: 'Note not found' });
});
app.patch('/notes/:id', (req, res) => {
  const note = noteRepo.findFor(req.user, req.params.id);
  if (!note) return res.status(404).json({ error: 'Note not found' });
  if (typeof req.body.text === 'string') note.text = req.body.text;      // ownerId in the body is ignored
  res.json(note);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const call = async (user, method, path, body) => {
    const res = await fetch(base + path, { method, headers: { 'X-Demo-User': user, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    console.log(user, method, path, res.status, await res.text());
  };
  await call('u1', 'GET', '/notes');
  await call('u1', 'GET', '/notes/n1');
  await call('u1', 'GET', '/notes/n2');
  await call('u1', 'PATCH', '/notes/n2', { text: 'hijacked' });
  await call('u1', 'PATCH', '/notes/n1', { text: 'Routers group related routes', ownerId: 'u2' });
  await call('a1', 'GET', '/notes/n2');
  server.close();
});`,
      output: `u1 GET /notes 200 ["n1"]
u1 GET /notes/n1 200 {"id":"n1","ownerId":"u1","text":"Routers group routes"}
u1 GET /notes/n2 404 {"error":"Note not found"}
u1 PATCH /notes/n2 404 {"error":"Note not found"}
u1 PATCH /notes/n1 200 {"id":"n1","ownerId":"u1","text":"Routers group related routes"}
a1 GET /notes/n2 200 {"id":"n2","ownerId":"u2","text":"Ravi private note"}`,
      runnable: true,
      steps: [
        'Changing the id in the URL to n2 gives 404, exactly as if the note did not exist, so u1 learns nothing about other users\' notes.',
        'The ownership rule lives in the repository, so every route that uses `findFor` is protected automatically.',
        'The `ownerId: \'u2\'` sent by the client was ignored; only `text` is editable.',
      ],
    },
    {
      title: 'Policy functions for attribute-based rules',
      level: 'advanced',
      language: 'javascript',
      filename: 'policies.js',
      code: `const courses = new Map([['node', { id: 'node', facultyIds: ['f1'] }]]);
const submission = { id: 's-100', courseId: 'node', studentId: 's1' };
const teaches = (user, courseId) => user.role === 'faculty' && courses.get(courseId).facultyIds.includes(user.id);

// every rule in one place; anything not listed is denied
const policies = {
  'course:update': (user, course) => user.role === 'admin' || teaches(user, course.id),
  'submission:read': (user, sub) => user.role === 'admin' || sub.studentId === user.id || teaches(user, sub.courseId),
  'submission:grade': (user, sub) => teaches(user, sub.courseId) && sub.studentId !== user.id,
};
function can(user, action, resource) {
  const policy = Object.hasOwn(policies, action) ? policies[action] : null;
  return policy ? policy(user, resource) === true : false;
}

const people = [
  { id: 'a1', role: 'admin' },
  { id: 'f1', role: 'faculty' },        // teaches node
  { id: 'f2', role: 'faculty' },        // teaches something else
  { id: 's1', role: 'student' },        // owns the submission
];
const checks = [
  ['course:update', courses.get('node')],
  ['submission:read', submission],
  ['submission:grade', submission],
  ['course:delete', courses.get('node')],
];
for (const user of people) {
  console.log(\`\${user.id} (\${user.role}): \${checks.map(([action, r]) => \`\${action}=\${can(user, action, r)}\`).join(' ')}\`);
}`,
      output: `a1 (admin): course:update=true submission:read=true submission:grade=false course:delete=false
f1 (faculty): course:update=true submission:read=true submission:grade=true course:delete=false
f2 (faculty): course:update=false submission:read=false submission:grade=false course:delete=false
s1 (student): course:update=false submission:read=true submission:grade=false course:delete=false`,
      runnable: true,
      steps: [
        'Roles alone are not enough: f1 and f2 are both faculty, but only f1 teaches the node course.',
        '`course:delete` has no policy, so it is denied for everyone, including the admin; that is deny-by-default.',
        'Admins cannot grade here by design; policies make such business decisions explicit and testable.',
        'In a route: `if (!can(req.user, \'course:update\', course)) throw new ForbiddenError()`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (req.body.role === \'admin\') next()', note: 'Trusts the client; read roles from the server-side user record.' },
    { code: 'const note = await Note.findById(id); res.json(note)', note: 'No ownership check; filter by ownerId in the query.' },
    { code: 'if (user.role !== \'student\') next()', note: 'Allow-lists are safer than deny-lists; new roles would gain access automatically.' },
  ],
  realWorld: [
    'In TUC, students read their own progress and notes; faculty can view progress for courses they teach; admins manage users. Every repository method takes `userId` as its first argument, so cross-user reads are impossible by construction.',
  ],
  mistakes: [
    { mistake: 'Hiding buttons in the UI instead of checking on the server.', fix: 'UI checks are convenience only; enforce every rule in the API.' },
    { mistake: 'Checking ownership in some handlers but not others.', fix: 'Put the user scope in repository methods.' },
  ],
  bestPractices: [
    'Check authorization on the server for every request.',
    'Scope queries by the authenticated user\'s id.',
    'Deny by default and test denied paths.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between authentication and authorization?', answer: 'Authentication establishes who the caller is, for example by verifying a token; authorization decides whether that identity may perform a particular action on a particular resource.' },
    { level: 'beginner', question: 'What is RBAC and what are its limits?', answer: 'Role-based access control grants permissions to roles assigned to users; it is simple but cannot express rules that depend on resource attributes, such as faculty editing only courses they teach, which need ownership or attribute checks.' },
    { level: 'intermediate', question: 'What is an IDOR vulnerability?', answer: 'An insecure direct object reference lets a user access another user\'s data by changing an identifier in the request, because the server loads the object by id without checking that the caller is allowed to access it.' },
    { level: 'intermediate', question: 'When should an API return 404 instead of 403?', answer: 'When revealing that a resource exists would leak information, such as another user\'s note; returning 404 for both missing and not-owned resources prevents enumeration, while 403 suits actions on visible resources the user cannot perform.' },
    { level: 'advanced', question: 'How do you prevent privilege escalation through the API?', answer: 'Never accept role or permission fields from ordinary users, allowlist editable fields, restrict role changes to admins with audit logging, and load the current role from the database rather than trusting stale claims.' },
    { level: 'scenario', question: 'How would you test authorization in an Express API?', answer: 'Write integration tests for each endpoint and role combination, including negative cases where user A accesses user B\'s resources by id, assert 401, 403 or 404 as designed, and unit test policy functions with a role and attribute matrix.' },
    { level: 'production', question: 'A faculty member should see progress only for students in their courses. How would you implement it?', answer: 'Look up the course ids the faculty member teaches, then query progress with courseId in that set, enforce it in the repository or policy layer, and add an index on courseId and userId for efficient filtering.' },
  ],
  assignments: [
    { level: 'beginner', title: 'RBAC', task: 'Add requireRole to course and user routes for Admin, Faculty and Student.', expected: 'Role matrix printed.' },
    { level: 'intermediate', title: 'Ownership', task: 'Scope notes repository methods by user and return 404 for others\' notes.', expected: 'IDOR tests pass.' },
    { level: 'advanced', title: 'Policies', task: 'Write can(user, action, resource) with deny-by-default and unit tests.', expected: 'All matrix cases pass.' },
  ],
  quiz: [
    { question: 'Which OWASP category covers changing an id to read other users\' data?', options: ['Injection', 'Broken access control', 'Cryptographic failures'], answer: 1, explanation: 'IDOR is a form of broken access control.' },
    { question: 'Where should ownership be enforced?', options: ['Only in the Angular UI', 'In the server-side query or policy', 'In the database password'], answer: 1, explanation: 'Client-side checks can be bypassed.' },
    { question: 'What should happen for an action with no policy defined?', options: ['Allow it', 'Deny it', 'Log and allow'], answer: 1, explanation: 'Deny by default is the safe choice.' },
  ],
  diagrams: [],
};
