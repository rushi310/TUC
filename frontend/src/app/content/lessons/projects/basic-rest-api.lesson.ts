import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'basic-rest-api',
  title: 'Basic REST API',
  level: 'beginner',
  minutes: 300,
  summary: 'Build a first REST API with Node.js and Express for a course catalogue: requirements, resource design and URLs, a layered folder structure, an in-memory repository that can later be swapped for a database, validation, status codes, a consistent error format, tests with fetch and a deployment checklist.',

  definition: [
    'A basic REST API exposes resources such as courses over HTTP using standard methods (GET, POST, PUT or PATCH, DELETE), JSON bodies and status codes, so any client, from a browser to a mobile app, can create, read, update and delete data.',
  ],
  why: [
    'Every full-stack project needs an API; building a small one cleanly teaches routing, validation, status codes, error handling and testing before adding databases and authentication.',
  ],
  internals: [
    'Requirements: list courses with optional level filter, get one course, create, update with PATCH, delete; validate title (2 to 80 characters) and level (beginner, intermediate or advanced); return JSON errors with consistent shape; 404 for unknown ids and routes.',
    'API specification: GET /api/v1/courses?level=, GET /api/v1/courses/:id, POST /api/v1/courses (201 with Location), PATCH /api/v1/courses/:id (200), DELETE /api/v1/courses/:id (204); errors as { error: { code, message, details } }.',
    'Architecture: routes map URLs to controllers; controllers handle HTTP details; a repository module holds data access; an error middleware formats every failure; the app is exported separately from the server start so tests can use it.',
    'Folder structure: src/app.js, src/server.js, src/routes/courses.routes.js, src/controllers/courses.controller.js, src/repositories/courses.repository.js, src/middleware/error-handler.js, test/courses.test.js, .env.example, README.md.',
    'Testing and deployment: test every endpoint including validation and 404 cases; deploy to a Node host with PORT from the environment, a health endpoint, logging and a process manager or container.',
  ],
  syntax: [
    {
      title: 'API specification',
      level: 'beginner',
      language: 'yaml',
      code: `openapi: 3.1.0
info: { title: Course Catalogue API, version: 1.0.0 }
paths:
  /api/v1/courses:
    get:  { summary: List courses, parameters: [{ name: level, in: query, schema: { type: string } }], responses: { '200': { description: OK } } }
    post: { summary: Create a course, responses: { '201': { description: Created }, '422': { description: Validation failed } } }
  /api/v1/courses/{id}:
    get:    { summary: Get one course, responses: { '200': { description: OK }, '404': { description: Not found } } }
    patch:  { summary: Update fields, responses: { '200': { description: OK }, '404': { description: Not found }, '422': { description: Validation failed } } }
    delete: { summary: Delete, responses: { '204': { description: Deleted }, '404': { description: Not found } } }`,
    },
  ],
  examples: [
    {
      title: 'The complete API in one file',
      level: 'beginner',
      language: 'javascript',
      filename: 'courses-api.js',
      code: `// Node.js 24 + Express 5 (CommonJS); in the project these parts live in separate files
const express = require('express');

// repository: the only code that knows where data lives
const courses = new Map([[1, { id: 1, title: 'Angular Basics', level: 'beginner' }]]);
let nextId = 2;
const repo = {
  list: (level) => [...courses.values()].filter((c) => !level || c.level === level),
  find: (id) => courses.get(id),
  create: (data) => { const c = { id: nextId++, ...data }; courses.set(c.id, c); return c; },
  update: (id, data) => Object.assign(courses.get(id), data),
  remove: (id) => courses.delete(id),
};

class ApiError extends Error {
  constructor(status, code, message, details) { super(message); Object.assign(this, { status, code, details }); }
}
const LEVELS = ['beginner', 'intermediate', 'advanced'];
function validate(body, partial) {
  const details = [];
  if (!partial || 'title' in body) {
    if (typeof body.title !== 'string' || body.title.trim().length < 2 || body.title.length > 80) details.push('title must be 2 to 80 characters');
  }
  if (!partial || 'level' in body) {
    if (!LEVELS.includes(body.level)) details.push('level must be beginner, intermediate or advanced');
  }
  if (details.length) throw new ApiError(422, 'VALIDATION_FAILED', 'Invalid course', details);
  return { ...('title' in body && { title: body.title.trim() }), ...('level' in body && { level: body.level }) };
}
function findOr404(id) {
  const course = repo.find(Number(id));
  if (!course) throw new ApiError(404, 'NOT_FOUND', \`Course \${id} not found\`);
  return course;
}

const router = express.Router();
router.get('/', (req, res) => res.json(repo.list(req.query.level)));
router.get('/:id', (req, res) => res.json(findOr404(req.params.id)));
router.post('/', (req, res) => {
  const course = repo.create(validate(req.body ?? {}, false));
  res.status(201).location(\`/api/v1/courses/\${course.id}\`).json(course);
});
router.patch('/:id', (req, res) => {
  const course = findOr404(req.params.id);
  res.json(repo.update(course.id, validate(req.body ?? {}, true)));
});
router.delete('/:id', (req, res) => {
  findOr404(req.params.id);
  repo.remove(Number(req.params.id));
  res.sendStatus(204);
});

const app = express();
app.use(express.json());
app.use('/api/v1/courses', router);
app.use((req, res, next) => next(new ApiError(404, 'NOT_FOUND', \`No route for \${req.method} \${req.path}\`)));
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ error: { code: err.code ?? 'INTERNAL', message: status === 500 ? 'Unexpected error' : err.message, details: err.details } });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const call = async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    const text = await res.text();
    console.log(\`\${method} \${path} -> \${res.status}\${res.headers.get('location') ? ' ' + res.headers.get('location') : ''}\${text ? ' ' + text : ''}\`);
  };
  await call('POST', '/api/v1/courses', { title: ' Express APIs ', level: 'intermediate' });
  await call('POST', '/api/v1/courses', { title: 'X', level: 'expert' });
  await call('GET', '/api/v1/courses?level=beginner');
  await call('PATCH', '/api/v1/courses/2', { level: 'advanced' });
  await call('DELETE', '/api/v1/courses/1');
  await call('GET', '/api/v1/courses/1');
  await call('GET', '/api/v1/teachers');
  server.close();
});`,
      output: `POST /api/v1/courses -> 201 /api/v1/courses/2 {"id":2,"title":"Express APIs","level":"intermediate"}
POST /api/v1/courses -> 422 {"error":{"code":"VALIDATION_FAILED","message":"Invalid course","details":["title must be 2 to 80 characters","level must be beginner, intermediate or advanced"]}}
GET /api/v1/courses?level=beginner -> 200 [{"id":1,"title":"Angular Basics","level":"beginner"}]
PATCH /api/v1/courses/2 -> 200 {"id":2,"title":"Express APIs","level":"advanced"}
DELETE /api/v1/courses/1 -> 204
GET /api/v1/courses/1 -> 404 {"error":{"code":"NOT_FOUND","message":"Course 1 not found"}}
GET /api/v1/teachers -> 404 {"error":{"code":"NOT_FOUND","message":"No route for GET /api/v1/teachers"}}`,
      runnable: true,
      steps: [
        'Run with npm install express and node courses-api.js.',
        'Create returns 201 with a Location header. Invalid input returns 422 with every problem listed, and validate builds a clean object containing only allowed fields, so clients cannot set the id.',
        'Express 5 forwards errors thrown in route handlers (including async ones) to the error middleware, which produces one error format. details is undefined for 404s, so JSON.stringify leaves it out.',
        'Unknown ids and unknown routes both give 404 with a clear message, and 500 errors never leak internal messages.',
      ],
    },
    {
      title: 'Tests for the API',
      level: 'intermediate',
      language: 'javascript',
      filename: 'courses.test.js',
      code: `// Node.js 24: node --test (assumes src/app.js exports the Express app without calling listen)
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');

let server;
let base;
test.before(() => new Promise((resolve) => {
  server = app.listen(0, '127.0.0.1', () => {
    base = \`http://127.0.0.1:\${server.address().port}/api/v1/courses\`;
    resolve();
  });
}));
test.after(() => server.close());

const post = (body) => fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('creates a course and returns its location', async () => {
  const res = await post({ title: 'SQL Joins', level: 'beginner' });
  assert.equal(res.status, 201);
  const course = await res.json();
  assert.equal(res.headers.get('location'), \`/api/v1/courses/\${course.id}\`);
});

test('rejects an invalid level with 422', async () => {
  const res = await post({ title: 'SQL Joins', level: 'expert' });
  assert.equal(res.status, 422);
  assert.equal((await res.json()).error.code, 'VALIDATION_FAILED');
});

test('returns 404 for a missing course', async () => {
  const res = await fetch(\`\${base}/9999\`);
  assert.equal(res.status, 404);
});`,
      output: `✔ creates a course and returns its location
✔ rejects an invalid level with 422
✔ returns 404 for a missing course
ℹ tests 3
ℹ pass 3
ℹ fail 0`,
      steps: [
        'Illustrative excerpt of node --test output; it assumes the project layout from the folder structure, where src/app.js exports the app and src/server.js calls listen with process.env.PORT.',
        'Each test sends real HTTP requests to the app on a random port, so routing, validation, middleware and status codes are tested together, while the in-memory repository keeps tests fast and isolated.',
        'Later, when the repository uses MongoDB, run the same tests against a test database or an in-memory MongoDB server.',
      ],
    },
    {
      title: 'Production server entry point',
      level: 'advanced',
      language: 'javascript',
      filename: 'server.js',
      code: `// Node.js 24 + Express 5 (CommonJS): src/server.js starts the app exported by src/app.js
const app = require('./app');

const port = Number(process.env.PORT ?? 3000);
const server = app.listen(port, () => console.log(\`course API listening on port \${port}\`));

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(\`\${signal} received, closing server\`);
  server.close((err) => {
    if (err) {
      console.error('close failed', err);
      process.exit(1);
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();   // do not hang forever
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));`,
      output: `Illustrative console output (not captured):
course API listening on port 3000
SIGTERM received, closing server`,
      steps: [
        'Run with PORT=3000 node src/server.js and stop it with Ctrl+C or a SIGTERM from the host; the log lines are illustrative.',
        'Hosts such as Render, Railway or a Docker platform set PORT and send SIGTERM before replacing an instance, so reading the port from the environment and closing gracefully lets in-flight requests finish.',
        'The fallback timer exits after ten seconds if open keep-alive connections stop the server from closing; unref keeps that timer from holding the process open on its own. Add a GET /health route that the platform can poll.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.use((err, req, res, next) => {...})', note: 'Four arguments make it an error handler.' },
    { code: 'res.status(201).location(...)', note: 'Creation returns the new resource\'s URL.' },
    { code: 'message: status === 500 ? \'Unexpected error\' : err.message', note: 'Internal details are not leaked.' },
  ],
  realWorld: [
    'This API is the first backend milestone of the TUC Node.js path; the same course resource later moves to MongoDB with Mongoose and gains JWT authentication in the TUC Institute Management Backend capstone.',
  ],
  mistakes: [
    { mistake: 'Using verbs in URLs such as /getCourses.', fix: 'Use nouns and HTTP methods.' },
    { mistake: 'Returning 200 for every response.', fix: 'Use 201, 204, 404 and 422 correctly.' },
    { mistake: 'Spreading req.body straight into storage.', fix: 'Copy only validated fields.' },
  ],
  bestPractices: [
    'Use nouns for resources and HTTP methods for actions.',
    'Return correct status codes and one error format.',
    'Separate the app from the server for testing.',
  ],
  interview: [
    { level: 'beginner', question: 'What makes an API RESTful in a basic project?', answer: 'Resources are identified by noun URLs, standard HTTP methods express the operations, representations are JSON, requests are stateless and status codes describe outcomes.' },
    { level: 'beginner', question: 'Which status codes should a course API return?', answer: '200 for successful reads and updates, 201 with a Location header for creation, 204 for deletion, 404 for unknown resources, 422 or 400 for invalid input and 500 for unexpected failures.' },
    { level: 'intermediate', question: 'Why separate routes, controllers and repositories?', answer: 'Each layer has one job, so HTTP handling, business rules and data access can change independently, for example swapping an in-memory store for MongoDB without touching routes.' },
    { level: 'intermediate', question: 'How do you design a consistent error format?', answer: 'Return one JSON shape such as an error object with a machine-readable code, a human message and optional field details, generated by a single error middleware.' },
    { level: 'advanced', question: 'Why export the Express app separately from the server?', answer: 'Tests can start the app on a random port or pass it to a testing library without binding a fixed port, while server.js handles the environment, listening and shutdown.' },
    { level: 'scenario', question: 'A client reports that PATCH with an unknown field silently changed the stored id. What went wrong and how do you fix it?', answer: 'The handler copied the request body directly into the record; build the update from an allowlist of validated fields, reject unknown ones if needed, and add a regression test.' },
    { level: 'production', question: 'What would you add before deploying this API?', answer: 'Read the port and settings from environment variables, add a health endpoint, request logging, security headers, CORS rules, rate limiting, a real database and graceful shutdown.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement the course API with validation and errors.', expected: 'All endpoints behave as specified.' },
    { level: 'intermediate', title: 'Test', task: 'Write tests for every endpoint and error case.', expected: 'Tests pass on a random port.' },
    { level: 'advanced', title: 'Document', task: 'Write the OpenAPI file and a README with curl examples.', expected: 'Another developer can call every endpoint.' },
  ],
  quiz: [
    { question: 'Which status should POST return after creating a course?', options: ['200', '201 with a Location header', '204'], answer: 1, explanation: 'The client learns the new URL.' },
    { question: 'How does Express recognise error-handling middleware?', options: ['Its name', 'It has four parameters', 'It is registered first'], answer: 1, explanation: 'Express checks for the (err, req, res, next) signature.' },
    { question: 'Why validate into a new object rather than storing req.body?', options: ['Speed', 'To prevent unexpected fields being saved', 'To avoid JSON'], answer: 1, explanation: 'Only allowed fields are kept.' },
  ],
  diagrams: [],
};
