import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'authorization',
  title: 'Authorization',
  level: 'advanced',
  minutes: 16,
  summary: 'How an API decides what an authenticated caller may do: role-based access control (RBAC) with permissions, attribute-based access control (ABAC) policies, per-object ownership checks that prevent broken object-level authorization, and the principle of least privilege.',

  definition: [
    'Authorization is the decision, made on every request, whether an authenticated subject may perform an action on a resource, based on roles, permissions, ownership and other attributes.',
  ],
  why: [
    'OWASP ranks Broken Object Level Authorization (API1) and Broken Function Level Authorization (API5) among the most common API vulnerabilities (API Security Top 10, 2023): an attacker changes an id in the URL and reads someone else\'s data.',
  ],
  internals: [
    'RBAC assigns users to roles, and roles to permissions such as course:read or user:manage. Check permissions in code, not role names, so roles can change without code changes.',
    'ABAC evaluates policies over attributes of the subject (role, department, account status), resource (owner, visibility), action and environment (time, network). It handles rules RBAC cannot express, such as "instructors may publish their own drafts during office hours".',
    'Object-level checks: every query that loads a resource by id must also filter by the owner or tenant (findOne({ _id, ownerId: req.user.id })). Returning 404 instead of 403 for other users\' objects avoids confirming that the id exists.',
    'Least privilege: give users, services, database accounts and API keys only the permissions they need, and deny by default when no rule matches.',
    'Enforce authorization on the server for every request. Hiding a button in Angular improves the user experience but protects nothing.',
  ],
  syntax: [
    {
      title: 'Checks per request',
      level: 'beginner',
      language: 'javascript',
      code: `function requireRole(...roles) {
  return (req, res, next) => roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ error: 'forbidden' })
}
// object level: always scope by the caller
async function getNote(req, res) {
  const note = await Note.findOne({ _id: req.params.id, ownerId: req.user.id })
  if (!note) return res.status(404).end()
  res.json(note)
}`,
    },
  ],
  examples: [
    {
      title: 'Role-based access with permissions',
      level: 'beginner',
      language: 'javascript',
      filename: 'rbac.js',
      code: `const express = require('express');
const app = express();
const tokens = new Map([['t1', { id: 's1', role: 'student' }], ['t2', { id: 'i1', role: 'instructor' }], ['t3', { id: 'a1', role: 'admin' }]]);
const permissions = {
  student: ['course:read'],
  instructor: ['course:read', 'course:write'],
  admin: ['course:read', 'course:write', 'user:manage'],
};

app.use((req, res, next) => {
  req.user = tokens.get((req.get('Authorization') ?? '').replace('Bearer ', ''));
  if (!req.user) return res.status(401).json({ title: 'Unauthenticated' });
  next();
});
const requirePermission = (permission) => (req, res, next) =>
  permissions[req.user.role].includes(permission) ? next() : res.status(403).json({ title: \`Missing \${permission}\` });

app.get('/courses', requirePermission('course:read'), (req, res) => res.json([]));
app.post('/courses', requirePermission('course:write'), (req, res) => res.status(201).json({ id: 'c9' }));
app.delete('/users/:id', requirePermission('user:manage'), (req, res) => res.status(204).end());

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const calls = [['GET', '/courses'], ['POST', '/courses'], ['DELETE', '/users/u9']];
  for (const [label, token] of [['student', 't1'], ['instructor', 't2'], ['admin', 't3'], ['anonymous', '']]) {
    const results = [];
    for (const [method, path] of calls) {
      const res = await fetch(base + path, { method, headers: { Authorization: \`Bearer \${token}\` } });
      await res.text();
      results.push(\`\${method} \${res.status}\`);
    }
    console.log(\`\${label}: \${results.join(' ')}\`);
  }
  server.close();
});`,
      output: `student: GET 200 POST 403 DELETE 403
instructor: GET 200 POST 201 DELETE 403
admin: GET 200 POST 201 DELETE 204
anonymous: GET 401 POST 401 DELETE 401`,
      runnable: true,
      steps: [
        'Run with `node rbac.js` after `npm install express`; the token map stands in for real JWT verification.',
        'Routes ask for a permission, not a role, so adding a "moderator" role only changes the permissions table.',
        '401 means the caller is unknown, and 403 means the caller is known but lacks the permission.',
      ],
    },
    {
      title: 'Ownership checks against BOLA',
      level: 'intermediate',
      language: 'javascript',
      filename: 'ownership.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());
const notes = [
  { id: 'n1', ownerId: 'u1', text: 'Asha note' },
  { id: 'n2', ownerId: 'u2', text: 'Ravi note' },
];
app.use((req, res, next) => {
  req.userId = req.get('X-Demo-User');
  next();
});

function findOwnedNote(req, res, next) {
  const note = notes.find((n) => n.id === req.params.id && n.ownerId === req.userId);
  if (!note) return res.status(404).json({ title: 'Note not found' });
  req.note = note;
  next();
}

app.get('/notes', (req, res) => res.json(notes.filter((n) => n.ownerId === req.userId).map((n) => n.id)));
app.get('/notes/:id', findOwnedNote, (req, res) => res.json(req.note));
app.patch('/notes/:id', findOwnedNote, (req, res) => {
  req.note.text = String(req.body.text);
  res.json(req.note);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const steps = [['u1', 'GET', '/notes'], ['u1', 'GET', '/notes/n1'], ['u1', 'GET', '/notes/n2'], ['u1', 'PATCH', '/notes/n2'], ['u2', 'GET', '/notes/n2']];
  for (const [user, method, path] of steps) {
    const res = await fetch(base + path, {
      method,
      headers: { 'X-Demo-User': user, 'Content-Type': 'application/json' },
      body: method === 'PATCH' ? JSON.stringify({ text: 'hacked' }) : undefined,
    });
    console.log(user, method, path, res.status, await res.text());
  }
  server.close();
});`,
      output: `u1 GET /notes 200 ["n1"]
u1 GET /notes/n1 200 {"id":"n1","ownerId":"u1","text":"Asha note"}
u1 GET /notes/n2 404 {"title":"Note not found"}
u1 PATCH /notes/n2 404 {"title":"Note not found"}
u2 GET /notes/n2 200 {"id":"n2","ownerId":"u2","text":"Ravi note"}`,
      runnable: true,
      steps: [
        'Run with `node ownership.js` after `npm install express`; the X-Demo-User header stands in for the user id taken from a verified token, and must never be trusted in a real API.',
        'The lookup matches both the note id and the owner, the in-memory equivalent of `Note.findOne({ _id: id, ownerId: userId })`.',
        'Asha gets 404 for Ravi\'s note, so she cannot even learn that n2 exists, and her PATCH changes nothing, as Ravi\'s final read shows.',
      ],
    },
    {
      title: 'Attribute-based policies',
      level: 'advanced',
      language: 'javascript',
      filename: 'abac.js',
      code: `const policies = [
  { effect: 'deny', reason: 'account not active', when: ({ user }) => user.status !== 'active' },
  { effect: 'allow', reason: 'admin', when: ({ user }) => user.role === 'admin' },
  { effect: 'allow', reason: 'public resource', when: ({ action, resource }) => action === 'read' && resource.visibility === 'public' },
  { effect: 'allow', reason: 'owner', when: ({ user, action, resource }) => resource.ownerId === user.id && action !== 'publish' },
  {
    effect: 'allow',
    reason: 'instructor publishing own draft in office hours',
    when: ({ user, action, resource, env }) =>
      action === 'publish' && user.role === 'instructor' && resource.ownerId === user.id && env.hour >= 9 && env.hour < 18,
  },
];

function decide(ctx) {
  const deny = policies.find((p) => p.effect === 'deny' && p.when(ctx));
  if (deny) return \`DENY (\${deny.reason})\`;
  const allow = policies.find((p) => p.effect === 'allow' && p.when(ctx));
  return allow ? \`ALLOW (\${allow.reason})\` : 'DENY (no matching policy)';
}

const student = { id: 's1', role: 'student', status: 'active' };
const instructor = { id: 'i1', role: 'instructor', status: 'active' };
const suspendedAdmin = { id: 'a1', role: 'admin', status: 'suspended' };
const publicCourse = { ownerId: 'i1', visibility: 'public' };
const draft = { ownerId: 'i1', visibility: 'private' };
const cases = [
  ['student reads public course', { user: student, action: 'read', resource: publicCourse, env: { hour: 10 } }],
  ['student edits draft', { user: student, action: 'update', resource: draft, env: { hour: 10 } }],
  ['instructor edits own draft', { user: instructor, action: 'update', resource: draft, env: { hour: 22 } }],
  ['instructor publishes at 10:00', { user: instructor, action: 'publish', resource: draft, env: { hour: 10 } }],
  ['instructor publishes at 22:00', { user: instructor, action: 'publish', resource: draft, env: { hour: 22 } }],
  ['suspended admin reads', { user: suspendedAdmin, action: 'read', resource: publicCourse, env: { hour: 10 } }],
];
for (const [label, ctx] of cases) console.log(\`\${label}: \${decide(ctx)}\`);`,
      output: `student reads public course: ALLOW (public resource)
student edits draft: DENY (no matching policy)
instructor edits own draft: ALLOW (owner)
instructor publishes at 10:00: ALLOW (instructor publishing own draft in office hours)
instructor publishes at 22:00: DENY (no matching policy)
suspended admin reads: DENY (account not active)`,
      runnable: true,
      steps: [
        'Run with `node abac.js`; no packages are needed.',
        'Deny rules are evaluated first and win over any allow, and anything not explicitly allowed is denied.',
        'Policy engines such as Open Policy Agent, Casbin or AWS Cedar express the same subject, action, resource and environment model in a dedicated policy language.',
      ],
    },
  ],
  lineByLine: [
    { code: '`permissions[req.user.role].includes(permission)`', note: 'Checks a permission rather than a role name.' },
    { code: '`n.id === req.params.id && n.ownerId === req.userId`', note: 'Scopes the lookup to the caller\'s own objects.' },
    { code: '`return allow ? ... : \'DENY (no matching policy)\'`', note: 'Denies by default when no policy matches.' },
  ],
  realWorld: [
    'TUC stores progress, bookmarks, notes and quiz results per user; every repository query in the planned backend includes userId from the verified token, so changing an id in the URL can never reach another learner\'s data.',
  ],
  mistakes: [
    { mistake: 'Loading an object by id without checking its owner.', fix: 'Include the owner or tenant in every query.' },
    { mistake: 'Relying on hidden buttons in the frontend.', fix: 'Enforce every rule on the server.' },
    { mistake: 'Checking role names throughout the code.', fix: 'Check permissions, and map roles to permissions in one place.' },
  ],
  bestPractices: [
    'Deny by default.',
    'Scope every query by owner or tenant.',
    'Check permissions on the server, not only in the UI.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Broken Object Level Authorization (BOLA)?', answer: 'An API returns or modifies an object chosen by an id in the request without checking that the caller may access that specific object, so changing the id exposes other users\' data.' },
    { level: 'beginner', question: 'Compare RBAC and ABAC.', answer: 'RBAC grants permissions through roles and is simple to audit; ABAC evaluates policies over user, resource, action and environment attributes and handles contextual rules, at the cost of more complexity.' },
    { level: 'intermediate', question: 'Should an API return 403 or 404 when a user requests another user\'s resource?', answer: 'Often 404, because 403 confirms the resource exists; use 403 when the resource is known to the caller but the action is not permitted, such as editing a shared read-only document.' },
    { level: 'intermediate', question: 'What is the principle of least privilege?', answer: 'Every user, service, key and database account receives only the permissions its job needs, for only as long as needed, so a compromise has the smallest possible blast radius.' },
    { level: 'advanced', question: 'What is broken function level authorization?', answer: 'Administrative or privileged endpoints such as DELETE /users/:id are reachable by ordinary users because the server checks authentication but not the specific permission for that function.' },
    { level: 'scenario', question: 'A tester changes /api/orders/1001 to /api/orders/1002 and sees another customer\'s order. How do you fix this systematically?', answer: 'Scope every repository query by the authenticated owner or tenant, add a shared ownership middleware, write tests that use two users, and consider non-sequential ids as defence in depth.' },
    { level: 'production', question: 'Where should authorization logic live in a layered backend?', answer: 'Coarse checks such as required permissions belong in route middleware or method annotations, while object-level rules belong in the service or repository layer where the resource is loaded.' },
  ],
  assignments: [
    { level: 'beginner', title: 'RBAC', task: 'Map three roles to permissions and protect routes with a requirePermission middleware.', expected: 'Matrix of 401, 403 and 2xx.' },
    { level: 'intermediate', title: 'Ownership', task: 'Add two-user tests proving no user can read or change another\'s notes.', expected: 'All cross-user calls return 404.' },
    { level: 'advanced', title: 'ABAC', task: 'Write deny-first policies for publishing content and test each rule.', expected: 'Every case matches expectations.' },
  ],
  quiz: [
    { question: 'What does BOLA stand for?', options: ['Basic Origin Login Attack', 'Broken Object Level Authorization', 'Bearer Only Login Access'], answer: 1, explanation: 'It is API1 in the OWASP API Security Top 10 of 2023.' },
    { question: 'What should happen when no policy matches?', options: ['Allow', 'Deny', 'Ask the client'], answer: 1, explanation: 'Deny by default limits damage from missing rules.' },
    { question: 'Is hiding a delete button enough?', options: ['Yes', 'No, the server must check', 'Only for admins'], answer: 1, explanation: 'Clients can call the API directly without the UI.' },
  ],
  diagrams: [],
};
