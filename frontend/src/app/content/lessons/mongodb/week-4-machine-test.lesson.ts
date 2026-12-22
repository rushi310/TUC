import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'week-4-machine-test',
  title: 'Week 4 Machine Test: Student and Batch Management APIs',
  level: 'intermediate',
  minutes: 90,
  summary: 'A timed machine test: build Express 5 and Mongoose 8.x APIs to create students and batches, assign students to batches, fetch a batch with its students and a student with batch details, enforce schema validation, and turn duplicate email errors into 409 responses, with requirements, grading weights, a reference structure and test cases.',

  definition: [
    'The week 4 machine test is a practical assessment in which you implement a small student and batch management API with MongoDB relationships, populate, validation and error handling within a fixed time.',
  ],
  why: [
    'It combines everything from the Mongoose and relationship lessons into the kind of task given in backend interviews, testing modelling, API design and error handling under time pressure.',
  ],
  internals: [
    'Requirements: `POST /api/batches`, `POST /api/students`, `PATCH /api/students/:id/batch` to assign, `GET /api/batches/:id` with its students, `GET /api/students/:id` with batch details.',
    'Validation: name required (2–50 characters), email required, trimmed, lowercased and unique, batch code matching `B` plus three digits, batch capacity between 1 and 60, startDate before endDate.',
    'Errors: 422 with field details for validation failures, 400 for malformed ids, 404 for missing documents, 409 for duplicate emails (MongoDB error 11000) and full batches.',
    'Structure: `models/`, `services/`, `controllers/`, `routes/`, a central error handler and an `app.js` exported separately from `server.js` for testing.',
    'Grading: correct endpoints and responses (40%), schema design and validation (20%), relationships and population (20%), error handling (10%), code structure (10%).',
  ],
  syntax: [
    {
      title: 'Reference schemas and routes',
      level: 'intermediate',
      language: 'javascript',
      code: `// models/batch.model.js
const batchSchema = new Schema({
  code: { type: String, required: true, unique: true, match: /^B\\d{3}$/ },
  capacity: { type: Number, required: true, min: 1, max: 60 },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
}, { timestamps: true });
batchSchema.virtual('students', { ref: 'Student', localField: '_id', foreignField: 'batch' });

// models/student.model.js
const studentSchema = new Schema({
  name: { type: String, required: true, trim: true, minLength: 2, maxLength: 50 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  batch: { type: Schema.Types.ObjectId, ref: 'Batch', default: null, index: true },
}, { timestamps: true });

// routes
router.post('/batches', ctrl.createBatch);
router.post('/students', ctrl.createStudent);
router.patch('/students/:id/batch', validateId, ctrl.assignBatch);
router.get('/batches/:id', validateId, ctrl.getBatchWithStudents);   // populate('students', 'name email')
router.get('/students/:id', validateId, ctrl.getStudentWithBatch);   // populate('batch', 'code startDate endDate')`,
    },
  ],
  examples: [
    {
      title: 'Expected responses for the test cases',
      level: 'beginner',
      language: 'text',
      filename: 'test-cases.http',
      code: `POST /api/batches {"code":"B101","capacity":2,"startDate":"2026-03-01","endDate":"2026-06-30"}
POST /api/batches {"code":"X1","capacity":0}
POST /api/students {"name":"Asha","email":" Asha@TUC.dev "}
POST /api/students {"name":"Asha R","email":"asha@tuc.dev"}
PATCH /api/students/<asha>/batch {"batchId":"<b101>"}
GET /api/batches/<b101>
GET /api/students/abc`,
      output: `201 {"_id":"<b101>","code":"B101","capacity":2,...}
422 {"error":{"code":"VALIDATION_FAILED","details":[{"field":"code",...},{"field":"capacity",...},{"field":"startDate",...},{"field":"endDate",...}]}}
201 {"_id":"<asha>","name":"Asha","email":"asha@tuc.dev","batch":null,...}
409 {"error":{"code":"DUPLICATE","message":"email already exists"}}
200 {"_id":"<asha>","name":"Asha","batch":"<b101>",...}
200 {"_id":"<b101>","code":"B101","students":[{"name":"Asha","email":"asha@tuc.dev"}],...}
400 {"error":{"code":"INVALID_ID","message":"Invalid id"}}`,
      steps: [
        'Each response line matches the request on the same line above; `...` marks fields left out for brevity and `<asha>` stands for a generated ObjectId.',
        'The second student is rejected with 409 because the first email was normalised to `asha@tuc.dev` before the unique index compared them.',
        'A graded submission includes an automated test (for example with supertest) for each of these cases.',
      ],
    },
    {
      title: 'The service rules without a database',
      level: 'intermediate',
      language: 'javascript',
      filename: 'service-rules.js',
      code: `const students = [];
const batches = [];
let seq = 0;
const newId = (prefix) => \`\${prefix}\${++seq}\`;
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

function createBatch({ code, capacity }) {
  if (!/^B\\d{3}$/.test(code ?? '')) throw new HttpError(422, 'code must look like B101');
  const b = { _id: newId('b'), code, capacity };
  batches.push(b);
  return b;
}
function createStudent({ name, email }) {
  if (!name || !email) throw new HttpError(422, 'name and email are required');
  const normalized = email.trim().toLowerCase();
  if (students.some((s) => s.email === normalized)) throw new HttpError(409, 'email already exists');
  const s = { _id: newId('s'), name, email: normalized, batch: null };
  students.push(s);
  return s;
}
function assign(studentId, batchId) {
  const s = students.find((x) => x._id === studentId);
  const b = batches.find((x) => x._id === batchId);
  if (!s || !b) throw new HttpError(404, 'student or batch not found');
  if (students.filter((x) => x.batch === batchId).length >= b.capacity) throw new HttpError(409, 'batch is full');
  s.batch = batchId;
  return s.batch;
}
const batchWithStudents = (id) => ({ code: batches.find((b) => b._id === id).code, students: students.filter((s) => s.batch === id).map((s) => s.name) });
const studentWithBatch = (id) => { const s = students.find((x) => x._id === id); return { name: s.name, batch: batches.find((b) => b._id === s.batch)?.code ?? null }; };
const run = (label, fn) => { try { console.log(label, JSON.stringify(fn())); } catch (e) { console.log(label, e.status, e.message); } };

const b101 = createBatch({ code: 'B101', capacity: 2 });
run('create batch X1:', () => createBatch({ code: 'X1', capacity: 5 }));
const [asha, ravi, meera] = ['Asha', 'Ravi', 'Meera'].map((name) => createStudent({ name, email: \`\${name.toLowerCase()}@tuc.dev\` }));
run('duplicate email:', () => createStudent({ name: 'Asha R', email: ' ASHA@tuc.dev ' }));
run('assign Asha:', () => assign(asha._id, b101._id));
run('assign Ravi:', () => assign(ravi._id, b101._id));
run('assign Meera:', () => assign(meera._id, b101._id));
run('batch with students:', () => batchWithStudents(b101._id));
run('student with batch:', () => studentWithBatch(meera._id));
run('assign unknown:', () => assign('s99', b101._id));`,
      output: `create batch X1: 422 code must look like B101
duplicate email: 409 email already exists
assign Asha: "b1"
assign Ravi: "b1"
assign Meera: 409 batch is full
batch with students: {"code":"B101","students":["Asha","Ravi"]}
student with batch: {"name":"Meera","batch":null}
assign unknown: 404 student or batch not found`,
      runnable: true,
      steps: [
        'Writing the rules as plain functions first lets you check the logic quickly before wiring Mongoose and Express.',
        'In the real API the duplicate check is the unique index (error 11000), not the `some` scan, because two simultaneous requests could both pass a scan.',
        'The capacity check is also racy under concurrency; a conditional update or a transaction on the batch\'s enrolled count closes that gap.',
      ],
    },
    {
      title: 'Automated API tests with supertest',
      level: 'advanced',
      language: 'javascript',
      filename: 'students.test.js',
      code: `const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const { Student, Batch } = require('../src/models');

beforeAll(async () => { await mongoose.connect(process.env.MONGODB_TEST_URI); await Promise.all([Student.init(), Batch.init()]); });
afterEach(async () => { await Promise.all([Student.deleteMany({}), Batch.deleteMany({})]); });
afterAll(() => mongoose.disconnect());

test('rejects a duplicate email with 409', async () => {
  await request(app).post('/api/students').send({ name: 'Asha', email: ' Asha@TUC.dev ' }).expect(201);
  const res = await request(app).post('/api/students').send({ name: 'Asha R', email: 'asha@tuc.dev' }).expect(409);
  expect(res.body.error.code).toBe('DUPLICATE');
});

test('returns a batch with its students', async () => {
  const batch = (await request(app).post('/api/batches').send({ code: 'B101', capacity: 2, startDate: '2026-03-01', endDate: '2026-06-30' })).body;
  const student = (await request(app).post('/api/students').send({ name: 'Asha', email: 'asha@tuc.dev' })).body;
  await request(app).patch(\`/api/students/\${student._id}/batch\`).send({ batchId: batch._id }).expect(200);
  const res = await request(app).get(\`/api/batches/\${batch._id}\`).expect(200);
  expect(res.body.students.map((s) => s.name)).toEqual(['Asha']);
});

test('rejects a malformed id with 400', () => request(app).get('/api/students/abc').expect(400));`,
      output: `PASS  tests/students.test.js
  ✓ rejects a duplicate email with 409
  ✓ returns a batch with its students
  ✓ rejects a malformed id with 400
Tests: 3 passed, 3 total`,
      steps: [
        '`Student.init()` waits for Mongoose to build the unique index, otherwise the duplicate test can pass or fail depending on timing.',
        'Collections are emptied after each test so tests do not depend on each other; the test database URI is separate from development data.',
        'The output is the summary a Jest run prints when the API meets the specification; it requires `supertest` and `jest`, plus a MongoDB test database.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Checking duplicates only with findOne before insert', note: 'Concurrent requests both pass; rely on the unique index and map 11000.' },
    { code: 'Returning 500 for invalid ObjectIds', note: 'Validate ids and return 400.' },
    { code: 'Populating every field of students in the batch response', note: 'Leaks data and slows responses; select fields.' },
  ],
  realWorld: [
    'TUC\'s own backend follows the same layering of routes, controllers, services and models with a central error mapper, which is the structure this test expects.',
  ],
  mistakes: [
    { mistake: 'Storing a students array in each batch as well as batch in each student.', fix: 'Two sources of truth drift; use one reference plus virtual populate.' },
    { mistake: 'Forgetting to build indexes before testing uniqueness.', fix: 'Run syncIndexes or createIndexes at startup in development.' },
  ],
  bestPractices: [
    'Model and index before writing routes.',
    'Map every error to a documented status.',
    'Test each endpoint with valid and invalid input.',
  ],
  interview: [
    { level: 'beginner', question: 'How would you design the student and batch schemas for this test?', answer: 'Batch with a unique code, capacity and dates, and Student with a normalised unique email and an indexed batch ObjectId reference, plus a virtual populate listing a batch\'s students.' },
    { level: 'beginner', question: 'How do you return the batch together with its students?', answer: 'Define a virtual students path on the batch schema with ref, localField and foreignField, and call findById(id).populate(\'students\', \'name email\') with lean.' },
    { level: 'intermediate', question: 'How do you handle duplicate email registrations correctly?', answer: 'Normalise the email in the schema, create a unique index, and map MongoDB\'s 11000 duplicate key error to a 409 response in the central error handler.' },
    { level: 'intermediate', question: 'Why is a findOne check not enough to prevent duplicate emails?', answer: 'Two concurrent requests can both see no existing student and both insert; only a unique index enforced by MongoDB rejects the second write reliably.' },
    { level: 'advanced', question: 'How do you stop assignments to a full batch under concurrent requests?', answer: 'Keep an enrolledCount on the batch and assign with a conditional updateOne that increments it only when below capacity, or perform the check and assignment in a transaction.' },
    { level: 'scenario', question: 'The duplicate email test passes locally but fails on a fresh test database. Why?', answer: 'The unique index was never built there; Mongoose builds indexes asynchronously with autoIndex, so tests must await Model.init or syncIndexes before running.' },
    { level: 'production', question: 'How would you structure the code so it can be tested with supertest?', answer: 'Export the Express app from app.js without calling listen, keep logic in services, connect to a test database in setup, and clean collections between tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement all five endpoints with validation and population.', expected: 'Every documented test case passes.' },
    { level: 'intermediate', title: 'Errors', task: 'Add the central error handler mapping 422, 400, 404 and 409.', expected: 'Consistent error bodies.' },
    { level: 'advanced', title: 'Tests', task: 'Write supertest tests for each case in the table.', expected: 'Suite passes against a test database.' },
  ],
  quiz: [
    { question: 'Which status suits an assignment to a full batch?', options: ['200', '409', '500'], answer: 1, explanation: 'The request conflicts with current state.' },
    { question: 'What reliably prevents duplicate emails?', options: ['A findOne check', 'A unique index', 'A front-end check'], answer: 1, explanation: 'The database enforces it.' },
    { question: 'How can a batch list students without storing their ids?', options: ['Embedding', 'Virtual populate', 'A text index'], answer: 1, explanation: 'Virtual populate queries by foreignField.' },
  ],
  diagrams: [],
};
