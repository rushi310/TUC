import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'tuc-ims-node',
  title: 'TUC Institute Management System (Node.js + MongoDB)',
  level: 'advanced',
  minutes: 1200,
  summary: 'Build the TUC Institute Management System capstone on Node.js, Express and MongoDB: authentication with JWT and RBAC, students and batches, machine tests, fees with EMI and receipt upload, aggregation-based reports and a schedule, structured as a layered, tested and documented API with an Angular client.',

  definition: [
    'The Node track\'s IMS capstone delivers the same institute workflows as the Spring Boot version (admissions, batches, machine tests, fee instalments, reports) using Express 5 for HTTP, MongoDB with Mongoose for persistence and an Angular front end, so MEAN-track students build a production-shaped system.',
  ],
  why: [
    'Building the same product on a second stack shows you understand the design rather than one framework: document modelling, middleware-based security, aggregation pipelines and file uploads are the skills Node back-end interviews probe hardest.',
  ],
  internals: [
    'Authentication and RBAC: register is admin-only for staff, login issues a short-lived access JWT and a rotating refresh token in an HttpOnly, Secure, SameSite cookie; an authenticate middleware sets req.user and requireRole(...) guards routes, while ownership checks live in services.',
    'Data model: users (email unique index, passwordHash, role, status), students (userId, name, phone, batchId indexed), batches (courseId, trainerId indexed, startDate, schedule array of { day, start, end }), machineTests (batchId, title, heldOn, maxMarks), results (testId plus studentId unique compound index), feePlans with an embedded instalments array.',
    'Embedding versus referencing: instalments are embedded in the fee plan because they are always read and updated with it and are bounded (at most 12); students reference their batch because batches are shared and change independently.',
    'Fees, EMI and upload: instalments are integer paise; a payment is applied with a single findOneAndUpdate guarded by a version field or inside a transaction on a replica set; receipt images go through multer with a size limit and MIME allowlist to object storage, and only the key is stored in MongoDB.',
    'Reports: aggregation pipelines compute batch averages ($match, $group, $sort), fee collection per month ($unwind instalments, $group by month) and pass rates; every report filters by the caller\'s scope first so a trainer\'s report never includes other batches.',
    'Structure and quality: routes, controllers, services, repositories (Mongoose models), validation with a schema library at the edge, a central error handler returning a consistent JSON error shape, Helmet, CORS allowlist, rate limiting on auth, pino logging with request IDs, and tests with Vitest or Jest plus Supertest against mongodb-memory-server.',
  ],
  syntax: [
    {
      title: 'Project structure',
      level: 'advanced',
      language: 'text',
      code: `tuc-ims-node/
  src/
    app.js                 express app: helmet, cors allowlist, json limit, routes, error handler
    server.js              connects MongoDB, listens, graceful shutdown on SIGTERM
    config.js              validated env: MONGODB_URI, JWT_SECRET, CORS_ORIGINS
    middleware/            authenticate.js, require-role.js, validate.js, request-id.js
    modules/
      auth/                auth.routes.js, auth.service.js, refresh-token.model.js
      students/            students.routes.js, students.service.js, student.model.js
      batches/             batches.routes.js, batches.service.js, batch.model.js
      tests/               tests.routes.js, results.service.js
      fees/                fees.routes.js, fees.service.js, fee-plan.model.js, upload.js
      reports/             reports.routes.js, reports.service.js (aggregations)
  test/                    integration tests with Supertest and mongodb-memory-server
  .env.example  README.md  openapi.yaml`,
    },
  ],
  examples: [
    {
      title: 'Fee plan with EMI instalments and overdue status',
      level: 'beginner',
      language: 'javascript',
      filename: 'fee-plan.js',
      code: `// Node 24, no dependencies: split a course fee into monthly instalments (EMI) and flag overdue ones
function buildPlan(totalPaise, count, firstDue) {
  if (!Number.isInteger(totalPaise) || totalPaise <= 0) throw new Error('total must be positive paise');
  if (!Number.isInteger(count) || count < 1 || count > 12) throw new Error('count must be 1..12');
  const base = Math.floor(totalPaise / count);
  const plan = [];
  for (let i = 0; i < count; i++) {
    const due = new Date(Date.UTC(firstDue.getUTCFullYear(), firstDue.getUTCMonth() + i, firstDue.getUTCDate()));
    const amount = i === count - 1 ? totalPaise - base * (count - 1) : base;
    plan.push({ no: i + 1, due: due.toISOString().slice(0, 10), amount, paid: 0 });
  }
  return plan;
}

function applyPayment(plan, paise) {
  let left = paise;
  for (const row of plan) {
    const open = row.amount - row.paid;
    const take = Math.min(open, left);
    row.paid += take;
    left -= take;
    if (left === 0) break;
  }
  return left; // anything left over is an overpayment to refund or hold
}

function status(plan, today) {
  return plan.map((r) => {
    const state = r.paid === r.amount ? 'PAID' : r.due < today ? 'OVERDUE' : 'DUE';
    return \`\${r.no} \${r.due} \${(r.amount / 100).toFixed(2).padStart(9)} paid \${(r.paid / 100).toFixed(2).padStart(9)} \${state}\`;
  });
}

const rupees = (n) => Math.round(n * 100);
const plan = buildPlan(rupees(35000), 3, new Date(Date.UTC(2026, 0, 10)));
console.log('sum check:', plan.reduce((s, r) => s + r.amount, 0) === rupees(35000));
console.log('overpaid:', applyPayment(plan, rupees(15000)));
for (const line of status(plan, '2026-02-15')) console.log(line);
try { buildPlan(rupees(1000), 0, new Date()); } catch (e) { console.log('rejected:', e.message); }`,
      output: `sum check: true
overpaid: 0
1 2026-01-10  11666.66 paid  11666.66 PAID
2 2026-02-10  11666.66 paid   3333.34 OVERDUE
3 2026-03-10  11666.68 paid      0.00 DUE
rejected: count must be 1..12`,
      runnable: true,
      steps: [
        'Save as fee-plan.js and run node fee-plan.js (Node 18 or later; written for Node 24).',
        'buildPlan works in integer paise and gives the remainder to the last instalment, so the parts always add up exactly to the total.',
        'applyPayment fills the oldest instalment first; status compares ISO date strings, which sort correctly as text, and derives PAID, OVERDUE or DUE instead of storing it.',
      ],
    },
    {
      title: 'Mongoose models and a scoped aggregation report',
      level: 'intermediate',
      language: 'javascript',
      filename: 'reports.service.js',
      code: `// Node 24, Mongoose 8 (illustrative; needs a running MongoDB)
const { Schema, model, Types } = require('mongoose');

const batchSchema = new Schema({
  name: { type: String, required: true, trim: true },
  trainerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  startDate: { type: Date, required: true },
}, { timestamps: true });

const resultSchema = new Schema({
  testId: { type: Schema.Types.ObjectId, ref: 'MachineTest', required: true },
  batchId: { type: Schema.Types.ObjectId, ref: 'Batch', required: true },
  studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
  marks: { type: Number, required: true, min: 0, max: 100 },
});
resultSchema.index({ testId: 1, studentId: 1 }, { unique: true });   // one result per student per test
resultSchema.index({ batchId: 1, testId: 1 });                        // supports the report's $match

const Batch = model('Batch', batchSchema);
const Result = model('Result', resultSchema);

// Batch performance for the caller: admins see all batches, trainers only their own.
async function batchPerformance(user) {
  const scope = user.role === 'ADMIN' ? {} : { trainerId: new Types.ObjectId(user.id) };
  const batchIds = await Batch.find(scope).distinct('_id');
  return Result.aggregate([
    { $match: { batchId: { $in: batchIds } } },                       // scope first, so indexes apply
    { $group: { _id: '$batchId', average: { $avg: '$marks' }, attempts: { $sum: 1 },
                passed: { $sum: { $cond: [{ $gte: ['$marks', 50] }, 1, 0] } } } },
    { $lookup: { from: 'batches', localField: '_id', foreignField: '_id', as: 'batch' } },
    { $project: { _id: 0, batch: { $first: '$batch.name' }, average: { $round: ['$average', 1] },
                  passRate: { $round: [{ $multiply: [{ $divide: ['$passed', '$attempts'] }, 100] }, 0] } } },
    { $sort: { average: -1 } },
  ]);
}

module.exports = { Batch, Result, batchPerformance };`,
      output: `Example result (illustrative) for a trainer who owns two batches:
[ { "batch": "FSJ-Jan", "average": 78.4, "passRate": 92 },
  { "batch": "MEAN-Feb", "average": 69.1, "passRate": 81 } ]`,
      steps: [
        'Illustrative; requires mongoose 8 and a MongoDB 7 or later server; call batchPerformance from a controller after authenticate has set req.user.',
        'The unique compound index makes a duplicate result for the same student and test a database error instead of silent double counting.',
        'The first stage restricts to the caller\'s batches, so the pipeline can use the batchId index and a trainer can never receive another trainer\'s numbers.',
      ],
    },
    {
      title: 'Role checks plus ownership checks in Express',
      level: 'advanced',
      language: 'javascript',
      filename: 'rbac.js',
      code: `// Node 24 + Express 5: role checks plus ownership checks for the TUC IMS batches API
const express = require('express');

const users = { t1: { id: 't1', role: 'TRAINER' }, t2: { id: 't2', role: 'TRAINER' }, a1: { id: 'a1', role: 'ADMIN' }, s1: { id: 's1', role: 'STUDENT' } };
const batches = [
  { id: 'b1', name: 'FSJ-Jan', trainerId: 't1', students: ['s1'] },
  { id: 'b2', name: 'MEAN-Feb', trainerId: 't2', students: [] },
];

// Demo authentication: a real app verifies a JWT here and copies its claims onto req.user.
function authenticate(req, res, next) {
  const user = users[req.get('x-demo-user')];
  if (!user) return res.status(401).json({ error: 'UNAUTHENTICATED' });
  req.user = user;
  next();
}
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'FORBIDDEN' });

// Ownership is decided on the server from the stored record, never from a client-supplied field.
function canSeeBatch(user, batch) {
  if (user.role === 'ADMIN') return true;
  if (user.role === 'TRAINER') return batch.trainerId === user.id;
  return batch.students.includes(user.id);
}

const app = express();
app.use(express.json());
app.use('/api/v1', authenticate);
app.get('/api/v1/batches', (req, res) => res.json(batches.filter((b) => canSeeBatch(req.user, b)).map((b) => b.name)));
app.get('/api/v1/batches/:id', (req, res) => {
  const batch = batches.find((b) => b.id === req.params.id);
  // 404 for both "missing" and "not yours" so IDs cannot be probed
  if (!batch || !canSeeBatch(req.user, batch)) return res.status(404).json({ error: 'NOT_FOUND' });
  res.json({ name: batch.name });
});
app.post('/api/v1/batches', requireRole('ADMIN'), (req, res) => res.status(201).json({ created: req.body.name }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1\`;
  const call = async (label, user, path, init = {}) => {
    const headers = { 'content-type': 'application/json', ...(user ? { 'x-demo-user': user } : {}) };
    const r = await fetch(base + path, { ...init, headers });
    console.log(\`\${label.padEnd(30)} \${r.status} \${await r.text()}\`);
  };
  await call('anonymous list', null, '/batches');
  await call('trainer t1 list', 't1', '/batches');
  await call('admin list', 'a1', '/batches');
  await call('student s1 list', 's1', '/batches');
  await call('t1 reads b2 (not theirs)', 't1', '/batches/b2');
  await call('t1 creates batch', 't1', '/batches', { method: 'POST', body: '{"name":"X"}' });
  await call('admin creates batch', 'a1', '/batches', { method: 'POST', body: '{"name":"SB-Mar"}' });
  server.close();
});`,
      output: `anonymous list                 401 {"error":"UNAUTHENTICATED"}
trainer t1 list                200 ["FSJ-Jan"]
admin list                     200 ["FSJ-Jan","MEAN-Feb"]
student s1 list                200 ["FSJ-Jan"]
t1 reads b2 (not theirs)       404 {"error":"NOT_FOUND"}
t1 creates batch               403 {"error":"FORBIDDEN"}
admin creates batch            201 {"created":"SB-Mar"}`,
      runnable: true,
      steps: [
        'Run from a folder where express 5 is installed: npm install express, then node rbac.js (Node 24 provides fetch).',
        'authenticate turns "who are you" into 401, requireRole turns "wrong role" into 403, and canSeeBatch decides from the stored record whether this user may see this batch.',
        'Reading another trainer\'s batch returns 404 rather than 403, so a trainer cannot discover which batch IDs exist by trying them.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Batch.find(scope).distinct(\'_id\')', note: 'resolves the caller\'s allowed batch IDs once before any report query' },
    { code: 'resultSchema.index({ testId: 1, studentId: 1 }, { unique: true })', note: 'enforces one result per student per test in the database' },
    { code: 'multer({ limits: { fileSize: 2 * 1024 * 1024 } })', note: 'caps receipt uploads at 2 MB before they reach your code' },
  ],
  realWorld: [
    'At TUC this is the MEAN and MERN capstone after the Node.js, Express.js, MongoDB and REST API modules; it is assessed in the same way as the Spring Boot version, so students can compare the two implementations of the same requirements.',
  ],
  mistakes: [
    { mistake: 'Trusting a trainerId sent in the request body to decide which batch can be edited', fix: 'Take the identity from the verified token (req.user) and load ownership from the database.' },
    { mistake: 'Storing uploaded receipts inside MongoDB documents as base64', fix: 'Store files in object storage, validate size and MIME type, and keep only the storage key in MongoDB.' },
    { mistake: 'Running aggregation reports over the whole collection and filtering in JavaScript afterwards', fix: 'Put the scope $match first so MongoDB filters with an index and never returns other users\' data.' },
  ],
  bestPractices: [
    'Check ownership in services, not only roles in middleware.',
    'Embed bounded child data; reference shared data.',
    'Keep money in integer paise and every report scoped to the caller.',
  ],
  interview: [
    { level: 'beginner', question: 'How does the Node IMS separate authentication from authorization?', answer: 'An authenticate middleware verifies the JWT and sets req.user (or answers 401); requireRole middleware checks the role (403); services then check ownership of the specific record.' },
    { level: 'beginner', question: 'Why are fee instalments embedded in the fee plan document?', answer: 'They are always read and updated together with the plan, they are owned by exactly one plan and their count is bounded at twelve, which are the classic conditions for embedding.' },
    { level: 'intermediate', question: 'Why do students reference a batch instead of embedding the batch inside each student?', answer: 'A batch is shared by many students and changes independently (trainer, schedule), so embedding would duplicate it and force multi-document updates whenever it changed.' },
    { level: 'intermediate', question: 'What indexes does the IMS results collection need and why?', answer: 'A unique compound index on testId and studentId to prevent duplicate marks, and an index on batchId and testId so batch-scoped reports and mark sheets avoid collection scans.' },
    { level: 'advanced', question: 'How do you record a payment safely when two counsellors submit at the same time?', answer: 'Use a transaction on a replica set or an optimistic update with findOneAndUpdate matching the plan\'s current version, and retry or reject when the version no longer matches.' },
    { level: 'scenario', question: 'A student says a receipt upload of a 40 MB phone photo hangs the server. What do you change?', answer: 'Set multer size limits and a MIME allowlist, stream uploads to object storage instead of memory, return 413 for oversized files, and resize images on the client before upload.' },
    { level: 'production', question: 'What must be in place before deploying the Node IMS to production?', answer: 'Validated environment config, a CORS allowlist, Helmet, rate-limited auth, MongoDB with authentication and backups, structured logs with request IDs, graceful shutdown and health checks.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build auth and RBAC', task: 'Implement register (admin only), login, refresh with rotation and logout, plus authenticate and requireRole middleware, using bcrypt or scrypt for passwords.', expected: 'Supertest tests for 401, 403 and a successful role-protected request, and a reused refresh token being rejected.' },
    { level: 'intermediate', title: 'Implement fees with upload', task: 'Create fee plans with instalments, a payment endpoint that allocates oldest first, and a receipt upload limited to 2 MB JPEG, PNG or PDF.', expected: 'Paying 15,000 rupees against a 35,000 plan leaves 20,000 outstanding, and a 5 MB upload returns 413.' },
    { level: 'advanced', title: 'Write the reports module', task: 'Build batch performance, monthly fee collection and pass-rate aggregations that are scoped to the caller.', expected: 'A trainer\'s report contains only their batches, verified by an integration test with two trainers.' },
  ],
  quiz: [
    { question: 'In the IMS, which layer should decide whether trainer t1 may read batch b2?', options: ['The Angular component', 'The MongoDB driver', 'The service, using the stored trainerId of b2 and the token\'s user ID', 'The CORS middleware'], answer: 2, explanation: 'Only the server, comparing stored ownership with the verified identity, can enforce this; the client can be bypassed.' },
    { question: 'Where should a receipt image be stored?', options: ['As base64 in the student document', 'In localStorage', 'In object storage, with only its key saved in MongoDB', 'In the JWT'], answer: 2, explanation: 'Documents have a 16 MB limit and large binary fields bloat every read; object storage is built for files.' },
    { question: 'Why put the scope $match as the first aggregation stage?', options: ['It is required by MongoDB syntax', 'It lets MongoDB use an index and guarantees later stages only see permitted data', 'It makes $group faster only on Windows', 'It sorts the output'], answer: 1, explanation: 'Filtering early reduces the documents every later stage processes and keeps the report inside the caller\'s scope.' },
  ],
  diagrams: ['fullstack-architecture', 'express-middleware', 'jwt-auth', 'node-event-loop'],
};
