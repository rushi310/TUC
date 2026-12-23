import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'testing',
  title: 'Express Testing',
  level: 'intermediate',
  minutes: 18,
  summary: 'Testing Express 5 APIs: manual exploration with Postman, unit tests for services with Jest or the node:test runner, integration tests with Supertest against the real app, testing authentication and error scenarios, test databases, and organising a reliable test suite.',

  definition: [
    'API testing verifies that endpoints and the code behind them behave correctly: unit tests check individual functions in isolation, integration tests send real HTTP requests through the whole Express stack, and manual tools like Postman help explore and document behaviour.',
  ],
  why: [
    'Without automated tests, every change risks silently breaking login, permissions or validation; a fast test suite catches regressions before deployment and documents expected behaviour.',
  ],
  internals: [
    'Postman or Thunder Client send requests manually, store collections and environments, and can run collections in CI with Newman.',
    'Unit tests target services and utilities with fake dependencies: `const service = createCourseService({ repo: fakeRepo })`.',
    'Jest: `test(\'name\', () => { expect(x).toBe(y); })`, mocks with `jest.fn()`; Node\'s built-in `node:test` with `node:assert` needs no installation.',
    'Supertest calls an Express app without a port: `await request(app).post(\'/auth/login\').send({...}).expect(200)`.',
    'Test the unhappy paths: missing token (401), wrong role (403), invalid input (422), not found (404), duplicates (409), and that error responses never leak internals.',
    'Use a separate test database (mongodb-memory-server or a test URI), reset data between tests, and never run tests against production.',
  ],
  syntax: [
    {
      title: 'Jest and Supertest integration test (requires npm install -D jest supertest)',
      level: 'intermediate',
      language: 'javascript',
      code: `const request = require('supertest');
const { createApp } = require('../src/app');

describe('POST /api/v1/auth/login', () => {
  let app;
  beforeAll(async () => { app = createApp(await testConfig()); });
  afterEach(async () => { await resetDatabase(); });

  test('returns an access token for valid credentials', async () => {
    await request(app).post('/api/v1/auth/register').send({ email: 'asha@tuc.dev', password: 'Str0ng!Passw0rd' }).expect(201);
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'asha@tuc.dev', password: 'Str0ng!Passw0rd' }).expect(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/);
  });

  test('rejects a wrong password with 401 and a generic message', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'asha@tuc.dev', password: 'wrong' }).expect(401);
    expect(res.body).toEqual({ error: 'Invalid email or password' });
  });
});`,
    },
  ],
  examples: [
    {
      title: 'Unit testing a service with fakes and node:assert',
      level: 'beginner',
      language: 'javascript',
      filename: 'service.test.js',
      code: `const assert = require('node:assert/strict');

function createEnrollmentService({ repo, clock }) {
  return {
    async enroll(userId, courseId) {
      const course = await repo.findCourse(courseId);
      if (!course) throw Object.assign(new Error('Course not found'), { status: 404 });
      if (await repo.isEnrolled(userId, courseId)) throw Object.assign(new Error('Already enrolled'), { status: 409 });
      if (course.seats <= 0) throw Object.assign(new Error('Course is full'), { status: 409 });
      return repo.saveEnrollment({ userId, courseId, at: clock() });
    },
  };
}

function fakeRepo({ courses = {}, enrolled = [] } = {}) {
  const saved = [];
  return {
    saved,
    findCourse: async (id) => courses[id] ?? null,
    isEnrolled: async (u, c) => enrolled.includes(\`\${u}:\${c}\`),
    saveEnrollment: async (e) => { saved.push(e); return e; },
  };
}

const results = [];
async function test(name, fn) {
  try { await fn(); results.push(\`ok   \${name}\`); } catch (err) { results.push(\`FAIL \${name}: \${err.message.split('\\n')[0]}\`); } // assert adds a diff after the first line
}

(async () => {
  const clock = () => '2026-03-01T10:00:00Z';
  await test('enrolls when seats are available', async () => {
    const repo = fakeRepo({ courses: { c1: { seats: 3 } } });
    const e = await createEnrollmentService({ repo, clock }).enroll('u1', 'c1');
    assert.deepEqual(e, { userId: 'u1', courseId: 'c1', at: '2026-03-01T10:00:00Z' });
    assert.equal(repo.saved.length, 1);
  });
  await test('404 for an unknown course', async () => {
    const svc = createEnrollmentService({ repo: fakeRepo(), clock });
    await assert.rejects(svc.enroll('u1', 'nope'), { status: 404, message: 'Course not found' });
  });
  await test('409 when already enrolled, nothing saved', async () => {
    const repo = fakeRepo({ courses: { c1: { seats: 3 } }, enrolled: ['u1:c1'] });
    await assert.rejects(createEnrollmentService({ repo, clock }).enroll('u1', 'c1'), { status: 409 });
    assert.equal(repo.saved.length, 0);
  });
  await test('409 when the course is full', async () => {
    const repo = fakeRepo({ courses: { c1: { seats: 0 } } });
    await assert.rejects(createEnrollmentService({ repo, clock }).enroll('u2', 'c1'), { message: 'Course is full' });
  });
  await test('this deliberately wrong expectation shows a failure', async () => {
    const repo = fakeRepo({ courses: { c1: { seats: 1 } } });
    const e = await createEnrollmentService({ repo, clock }).enroll('u3', 'c1');
    assert.equal(e.userId, 'u1', 'expected the enrolled user to be u1');
  });
  console.log(results.join('\\n'));
  console.log(\`\${results.filter((r) => r.startsWith('ok')).length} passed, \${results.filter((r) => r.startsWith('FAIL')).length} failed\`);
})();`,
      output: `ok   enrolls when seats are available
ok   404 for an unknown course
ok   409 when already enrolled, nothing saved
ok   409 when the course is full
FAIL this deliberately wrong expectation shows a failure: expected the enrolled user to be u1
4 passed, 1 failed`,
      runnable: true,
      steps: [
        'The service receives its repository and clock as parameters, so tests replace them with fakes and need no database.',
        'Each test covers one rule, including the error paths, and asserts that nothing was saved when the request was rejected.',
        'The last test fails on purpose to show what a failing assertion message looks like; without a custom message, assert prints a diff of the actual and expected values.',
        'With the built-in runner, the same tests are written as `test(\'name\', async () => { ... })` from `node:test` and run with `node --test`.',
      ],
    },
    {
      title: 'Integration tests for auth and error scenarios over HTTP',
      level: 'intermediate',
      language: 'javascript',
      filename: 'api.test.js',
      code: `const express = require('express');
const assert = require('node:assert/strict');

function createApp() {
  const tokens = { 'tok-student': { id: 'u1', role: 'student' }, 'tok-admin': { id: 'a1', role: 'admin' } };
  const notes = [{ id: 'n1', owner: 'u1', text: 'closures' }, { id: 'n2', owner: 'u9', text: 'private' }];
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => { req.user = tokens[(req.get('authorization') ?? '').replace('Bearer ', '')]; next(); });
  const auth = (req, res, next) => (req.user ? next() : res.status(401).json({ error: 'Authentication required' }));
  const admin = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Forbidden' }));
  app.get('/notes/:id', auth, (req, res) => {
    const note = notes.find((n) => n.id === req.params.id && n.owner === req.user.id);
    return note ? res.json(note) : res.status(404).json({ error: 'Note not found' });
  });
  app.post('/notes', auth, (req, res) => {
    if (typeof req.body?.text !== 'string' || !req.body.text.trim()) return res.status(422).json({ error: 'text is required' });
    res.status(201).json({ id: 'n3', owner: req.user.id, text: req.body.text });
  });
  app.delete('/users/:id', auth, admin, (req, res) => res.status(204).end());
  return app;
}

const cases = [
  ['GET own note', 'GET', '/notes/n1', 'tok-student', null, 200],
  ['GET without token', 'GET', '/notes/n1', null, null, 401],
  ['GET another user note', 'GET', '/notes/n2', 'tok-student', null, 404],
  ['POST valid note', 'POST', '/notes', 'tok-student', { text: 'promises' }, 201],
  ['POST empty note', 'POST', '/notes', 'tok-student', { text: '  ' }, 422],
  ['DELETE user as student', 'DELETE', '/users/u2', 'tok-student', null, 403],
  ['DELETE user as admin', 'DELETE', '/users/u2', 'tok-admin', null, 204],
];

const server = createApp().listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  let passed = 0;
  for (const [name, method, path, token, body, expected] of cases) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = \`Bearer \${token}\`;
    const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    try {
      assert.equal(res.status, expected);
      if (res.status >= 400) assert.ok(!(await res.text()).includes('    at '), 'no stack traces');
      passed++;
      console.log(\`ok   \${name.padEnd(24)} \${res.status}\`);
    } catch (err) {
      console.log(\`FAIL \${name}: \${err.message}\`);
    }
  }
  console.log(\`\${passed}/\${cases.length} passed\`);
  server.close();
});`,
      output: `ok   GET own note             200
ok   GET without token        401
ok   GET another user note    404
ok   POST valid note          201
ok   POST empty note          422
ok   DELETE user as student   403
ok   DELETE user as admin     204
7/7 passed`,
      runnable: true,
      steps: [
        'These run through the real middleware chain over HTTP, which is what Supertest does without needing a port.',
        'Accessing another user\'s note returns 404 rather than 403, so the API does not even reveal that the note exists.',
        'A table of cases makes it cheap to add another scenario, and every error response is also checked for stack traces.',
      ],
    },
    {
      title: 'Test isolation: shared state versus a fresh store per test',
      level: 'advanced',
      language: 'javascript',
      filename: 'isolation.test.js',
      code: `const express = require('express');

function createApp({ store, now }) {
  const app = express();
  app.use(express.json());
  app.post('/courses', (req, res) => {
    if (store.some((c) => c.slug === req.body.slug)) return res.status(409).json({ error: 'duplicate slug' });
    const course = { slug: req.body.slug, createdAt: new Date(now()).toISOString() };
    store.push(course);
    res.status(201).json(course);
  });
  app.get('/courses', (req, res) => res.json({ count: store.length }));
  return app;
}

async function withApp(deps, fn) {
  const server = createApp(deps).listen(0);
  await new Promise((r) => server.once('listening', r));
  try { return await fn(\`http://127.0.0.1:\${server.address().port}\`); }
  finally { await new Promise((r) => server.close(r)); }
}

const post = (base, slug) => fetch(\`\${base}/courses\`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug }),
});

const tests = [
  ['creates a course', async (base) => {
    const r = await post(base, 'node');
    return r.status === 201 && (await r.json()).createdAt === '2026-01-01T00:00:00.000Z';
  }],
  ['rejects a duplicate slug', async (base) => {
    await post(base, 'node');
    return (await post(base, 'node')).status === 409;
  }],
  ['starts with no courses', async (base) => (await (await fetch(\`\${base}/courses\`)).json()).count === 0],
];

async function run(label, freshPerTest) {
  const shared = [];
  const lines = [];
  for (const [name, fn] of tests) {
    const store = freshPerTest ? [] : shared;          // the fix: new state for every test
    const ok = await withApp({ store, now: () => Date.UTC(2026, 0, 1) }, fn);
    lines.push(\`  \${ok ? 'ok  ' : 'FAIL'} \${name}\`);
  }
  console.log(label);
  for (const line of lines) console.log(line);
}

(async () => {
  await run('shared store (order-dependent):', false);
  await run('fresh store per test:', true);
})();`,
      output: `shared store (order-dependent):
  ok   creates a course
  ok   rejects a duplicate slug
  FAIL starts with no courses
fresh store per test:
  ok   creates a course
  ok   rejects a duplicate slug
  ok   starts with no courses`,
      runnable: true,
      steps: [
        'With a shared store, the first test leaves a course behind, so the "no courses" test fails only because of the order the tests run in.',
        'The duplicate test also passes for the wrong reason with shared state: its first POST already gets 409.',
        'Giving each test a fresh store and a fixed clock makes every test independent and repeatable; with MongoDB the same idea is clearing collections in `beforeEach`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Tests sharing one database without cleanup', note: 'Order-dependent failures; reset data in beforeEach or afterEach.' },
    { code: 'Running tests against the development or production database', note: 'Destroys real data; use a dedicated test database.' },
    { code: 'Only testing status 200', note: 'Auth and validation bugs slip through; test 401, 403, 404 and 422 too.' },
  ],
  realWorld: [
    'TUC\'s backend has unit tests for the password policy and progress service, plus Supertest integration tests that register, log in, refresh, access another user\'s notes (expecting 404), and log out.',
  ],
  mistakes: [
    { mistake: 'Mocking so much that the test checks only the mocks.', fix: 'Keep integration tests that use the real app and a test database.' },
    { mistake: 'Tests depending on Date.now or random values.', fix: 'Inject clocks and seeds.' },
  ],
  bestPractices: [
    'Test services in isolation and routes through HTTP.',
    'Cover authentication and error scenarios.',
    'Isolate test data from development and production.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between unit and integration tests in an Express API?', answer: 'Unit tests check one function such as a service with its dependencies replaced by fakes, while integration tests send HTTP requests through routing, middleware, validation and the database to check the pieces together.' },
    { level: 'beginner', question: 'How does Supertest work?', answer: 'It takes the Express app, starts it on an ephemeral port internally, sends HTTP requests with a fluent API and lets you assert on status, headers and body without running a separate server.' },
    { level: 'intermediate', question: 'Why separate createApp from app.listen for testing?', answer: 'Tests can import and configure the app directly, for example with a test database, and Supertest can drive it without port conflicts or a running server.' },
    { level: 'intermediate', question: 'What authentication scenarios should be tested?', answer: 'Successful login, wrong password, missing token, malformed and expired tokens, refresh and rotation, logout revoking the session, insufficient role returning 403, and access to another user\'s resources being denied.' },
    { level: 'advanced', question: 'How do you handle the database in API tests?', answer: 'Use mongodb-memory-server or a dedicated test database, seed data per test, clean up between tests and close connections at the end so tests are isolated and repeatable.' },
    { level: 'scenario', question: 'A test passes locally but fails in CI. How do you investigate?', answer: 'Look for differences in environment variables, time zones, ordering, shared state, network access and timing; make tests deterministic by injecting clocks, isolating data and avoiding real external services.' },
    { level: 'production', question: 'What is the role of Postman in API development?', answer: 'Postman lets developers explore endpoints manually, save requests in collections with environments and tokens, share them with the team and run them automatically with Newman as smoke tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Unit', task: 'Write unit tests for the enrollment service with fakes.', expected: 'Rules and errors covered.' },
    { level: 'intermediate', title: 'Integration', task: 'Write Supertest tests for register, login and a protected route.', expected: '401 and 403 cases included.' },
    { level: 'advanced', title: 'CI', task: 'Run the test suite in GitHub Actions with a MongoDB service.', expected: 'Pipeline fails on regressions.' },
  ],
  quiz: [
    { question: 'Which tool sends HTTP requests to an Express app in tests?', options: ['Mongoose', 'Supertest', 'Helmet'], answer: 1, explanation: 'Supertest drives the app over HTTP.' },
    { question: 'What should a missing token return?', options: ['200', '401', '500'], answer: 1, explanation: 'Unauthenticated requests get 401.' },
    { question: 'Where should integration tests store data?', options: ['The production database', 'An isolated test database', 'localStorage'], answer: 1, explanation: 'Tests must not touch real data.' },
  ],
  diagrams: [],
};
