import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'crud',
  title: 'CRUD Operations',
  level: 'beginner',
  minutes: 16,
  summary: 'Building complete CRUD (create, read, update, delete) endpoints with Express 5: mapping operations to POST, GET, PUT, PATCH and DELETE, validation of input, partial updates with allowlisted fields, idempotency, correct status codes, and a repository that could be swapped for MongoDB.',

  definition: [
    'CRUD refers to the four basic data operations, Create, Read, Update and Delete, which a REST API exposes on a resource through POST, GET, PUT or PATCH, and DELETE.',
  ],
  why: [
    'Most backend work starts with CRUD; doing it properly, with validation, allowlisted updates and correct status codes, is what separates a toy API from a usable one and is a staple machine-test task.',
  ],
  internals: [
    'Create: `POST /items` → 201 with the new item and Location; Read: `GET /items` (list) and `GET /items/:id` → 200 or 404.',
    'Update: `PUT` replaces the whole resource (missing fields are cleared); `PATCH` changes only the fields sent.',
    'Delete: `DELETE /items/:id` → 204; deleting again returns 404 (or 204 if you choose idempotent semantics, but be consistent).',
    'GET, PUT and DELETE are idempotent: repeating them has the same effect; POST is not, so retried POSTs can create duplicates.',
    'Validate input on create and update, and copy only allowed fields so clients cannot set ids, owners or timestamps.',
  ],
  syntax: [
    {
      title: 'CRUD mapping',
      level: 'beginner',
      language: 'text',
      code: `Create   POST   /students          201 Created  (+ Location)
Read     GET    /students          200 OK       (list)
Read     GET    /students/:id      200 OK / 404 Not Found
Update   PUT    /students/:id      200 OK       (full replacement)
Update   PATCH  /students/:id      200 OK       (partial)
Delete   DELETE /students/:id      204 No Content / 404`,
    },
  ],
  examples: [
    {
      title: 'Complete CRUD for students',
      level: 'beginner',
      language: 'javascript',
      filename: 'students-crud.js',
      code: `const express = require('express');

const students = new Map();
let nextId = 1;

function validate(body, partial) {
  const errors = [];
  if (!partial || 'name' in body) if (typeof body.name !== 'string' || body.name.trim().length < 2) errors.push('name must have at least 2 characters');
  if (!partial || 'email' in body) if (typeof body.email !== 'string' || !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(body.email)) errors.push('email is invalid');
  return errors;
}

const app = express();
app.use(express.json());
const r = express.Router();

r.post('/', (req, res) => {
  const errors = validate(req.body ?? {}, false);
  if (errors.length) return res.status(422).json({ errors });
  const student = { id: nextId++, name: req.body.name.trim(), email: req.body.email };
  students.set(student.id, student);
  res.status(201).location(\`/students/\${student.id}\`).json(student);
});
r.get('/', (req, res) => res.json([...students.values()]));
r.get('/:id', (req, res) => {
  const s = students.get(Number(req.params.id));
  return s ? res.json(s) : res.status(404).json({ error: 'Student not found' });
});
r.patch('/:id', (req, res) => {
  const s = students.get(Number(req.params.id));
  if (!s) return res.status(404).json({ error: 'Student not found' });
  const errors = validate(req.body ?? {}, true);
  if (errors.length) return res.status(422).json({ errors });
  for (const key of ['name', 'email']) if (key in req.body) s[key] = req.body[key];
  res.json(s);
});
r.delete('/:id', (req, res) => res.sendStatus(students.delete(Number(req.params.id)) ? 204 : 404));
app.use('/students', r);

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/students\`;
  const call = async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const text = await res.text();
    console.log(\`\${method} /students\${path}\`.padEnd(20), res.status, text);
  };
  await call('POST', '', { name: 'Asha', email: 'asha@tuc.dev' });
  await call('POST', '', { name: 'R', email: 'bad' });
  await call('PATCH', '/1', { email: 'asha.p@tuc.dev', id: 99 });
  await call('GET', '/1');
  await call('DELETE', '/1');
  await call('GET', '/1');
  await call('GET', '');
  server.close();
});`,
      output: `POST /students       201 {"id":1,"name":"Asha","email":"asha@tuc.dev"}
POST /students       422 {"errors":["name must have at least 2 characters","email is invalid"]}
PATCH /students/1    200 {"id":1,"name":"Asha","email":"asha.p@tuc.dev"}
GET /students/1      200 {"id":1,"name":"Asha","email":"asha.p@tuc.dev"}
DELETE /students/1   204
GET /students/1      404 {"error":"Student not found"}
GET /students        200 []`,
      runnable: true,
      steps: [
        'Create validates everything; PATCH validates only the fields present.',
        'The `id: 99` in the PATCH body was ignored because only name and email are copied.',
        'After deletion the same GET returns 404, and the list is empty.',
      ],
    },
    {
      title: 'PUT versus PATCH',
      level: 'intermediate',
      language: 'javascript',
      filename: 'put-vs-patch.js',
      code: `const express = require('express');

const profile = { id: 1, name: 'Asha', city: 'Pune', bio: 'Learner' };
const EDITABLE = ['name', 'city', 'bio'];

const app = express();
app.use(express.json());

app.put('/profile', (req, res) => {
  for (const key of EDITABLE) profile[key] = req.body[key] ?? null;   // full replacement
  res.json(profile);
});
app.patch('/profile', (req, res) => {
  for (const key of EDITABLE) if (key in req.body) profile[key] = req.body[key];   // partial
  res.json(profile);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/profile\`;
  const send = async (method, body) => {
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    console.log(method.padEnd(5), JSON.stringify(body).padEnd(17), '->', await res.text());
  };
  await send('PATCH', { city: 'Mumbai' });
  await send('PATCH', { city: 'Mumbai' });
  await send('PUT', { name: 'Asha' });
  server.close();
});`,
      output: `PATCH {"city":"Mumbai"} -> {"id":1,"name":"Asha","city":"Mumbai","bio":"Learner"}
PATCH {"city":"Mumbai"} -> {"id":1,"name":"Asha","city":"Mumbai","bio":"Learner"}
PUT   {"name":"Asha"}   -> {"id":1,"name":"Asha","city":null,"bio":null}`,
      runnable: true,
      steps: [
        'PATCH changes only `city`; repeating it gives the same result.',
        'PUT is a full replacement: fields not sent are cleared, which surprises clients that expected PATCH behaviour.',
        'Most JSON APIs use PATCH for edits from forms and reserve PUT for "replace the whole document".',
      ],
    },
    {
      title: 'Preventing duplicate creates with idempotency keys',
      level: 'advanced',
      language: 'javascript',
      filename: 'idempotency.js',
      code: `const express = require('express');

const orders = [];
const seenKeys = new Map();          // in production: a database collection with a TTL index

function idempotent(req, res, next) {
  const key = req.get('Idempotency-Key');
  if (!key) return res.status(400).json({ error: 'Idempotency-Key header is required' });
  const previous = seenKeys.get(key);
  if (previous) return res.status(previous.status).set('Idempotent-Replayed', 'true').json(previous.body);
  const json = res.json.bind(res);
  res.json = (body) => { seenKeys.set(key, { status: res.statusCode, body }); return json(body); };
  next();
}

const app = express();
app.use(express.json());
app.post('/orders', idempotent, (req, res) => {
  const order = { id: orders.length + 1, course: req.body.course };
  orders.push(order);
  res.status(201).json(order);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/orders\`;
  const post = async (key) => {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(key && { 'Idempotency-Key': key }) }, body: '{"course":"express"}' });
    console.log(key ?? '(no key)', res.status, res.headers.get('idempotent-replayed') ?? '-', await res.text());
  };
  await post('a1b2');            // first attempt
  await post('a1b2');            // client retried after a timeout
  await post('c3d4');            // a genuinely new order
  await post();
  console.log('orders stored:', orders.length);
  server.close();
});`,
      output: `a1b2 201 - {"id":1,"course":"express"}
a1b2 201 true {"id":1,"course":"express"}
c3d4 201 - {"id":2,"course":"express"}
(no key) 400 - {"error":"Idempotency-Key header is required"}
orders stored: 2`,
      runnable: true,
      steps: [
        'POST is not idempotent, so a client retrying after a network timeout could create two orders.',
        'The client sends a unique key per logical operation; a repeated key replays the stored response instead of creating again.',
        'Real implementations store keys in the database with an expiry and handle two concurrent requests with the same key using a unique index.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Object.assign(student, req.body)', note: 'Lets clients overwrite id, role or ownerId; copy allowlisted fields only.' },
    { code: 'res.status(200).json({ message: \'Deleted\' }) after deleting nothing', note: 'Report 404 when the resource did not exist, so clients know.' },
  ],
  realWorld: [
    'TUC\'s bookmarks API is pure CRUD: POST creates a bookmark for the current user (409 if it already exists), GET lists the user\'s bookmarks, DELETE removes one; every query filters by the authenticated user\'s id.',
  ],
  mistakes: [
    { mistake: 'Using PUT for partial updates.', fix: 'Use PATCH, or send the complete resource with PUT.' },
    { mistake: 'Returning 200 for creation.', fix: 'Return 201 with the new resource and its Location.' },
  ],
  bestPractices: [
    'Validate before writing.',
    'Allowlist updatable fields.',
    'Use the correct status code for every outcome.',
  ],
  interview: [
    { level: 'beginner', question: 'What does CRUD stand for and how does it map to HTTP?', answer: 'Create, Read, Update and Delete, mapped to POST for create, GET for read, PUT or PATCH for update and DELETE for delete on resource URLs such as /students and /students/:id.' },
    { level: 'beginner', question: 'How do PUT and PATCH differ in an Express CRUD API?', answer: 'PUT replaces the entire resource with the representation sent, clearing omitted fields; PATCH applies a partial modification, changing only the fields included in the request.' },
    { level: 'intermediate', question: 'Which HTTP methods are idempotent and why does it matter?', answer: 'GET, PUT, DELETE, HEAD and OPTIONS are idempotent, so clients and proxies can safely retry them; POST and usually PATCH are not, so retries can create duplicates unless the API adds idempotency keys.' },
    { level: 'intermediate', question: 'What status codes should CRUD endpoints return?', answer: '201 for create with Location, 200 for reads and updates returning the resource, 204 for delete, 404 when the id does not exist, 422 or 400 for invalid input and 409 for conflicts such as duplicates.' },
    { level: 'advanced', question: 'What is mass assignment and how do you prevent it?', answer: 'Copying a request body directly onto a stored object so clients can set fields like role, ownerId or price; prevent it by copying only an allowlist of editable fields after validation.' },
    { level: 'scenario', question: 'Users report duplicate orders when the network is slow. How would you fix the create endpoint?', answer: 'Require an Idempotency-Key header, store the key with the first result and replay it for repeats, back it with a unique index, and also add natural uniqueness constraints such as one enrolment per user and course.' },
    { level: 'production', question: 'How would you implement soft delete in a CRUD API?', answer: 'Set a deletedAt timestamp instead of removing the record, exclude soft-deleted items in every read query, return 404 for them, and purge or archive them later with a scheduled job.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Courses', task: 'Build full CRUD for courses with validation and allowlisted updates.', expected: 'All status codes correct.' },
    { level: 'intermediate', title: 'Patch', task: 'Add PATCH and PUT and demonstrate their difference with curl.', expected: 'Written explanation with outputs.' },
    { level: 'advanced', title: 'Retry', task: 'Add idempotency keys to POST /enrolments.', expected: 'Retries do not duplicate.' },
  ],
  quiz: [
    { question: 'Which method partially updates a resource?', options: ['PUT', 'PATCH', 'POST'], answer: 1, explanation: 'PATCH changes only the fields sent.' },
    { question: 'Which status fits a successful DELETE with no body?', options: ['200', '204', '202'], answer: 1, explanation: '204 No Content means success without a body.' },
    { question: 'Which method is NOT idempotent?', options: ['GET', 'DELETE', 'POST'], answer: 2, explanation: 'Repeating a POST can create a new resource each time.' },
  ],
  diagrams: [],
};
