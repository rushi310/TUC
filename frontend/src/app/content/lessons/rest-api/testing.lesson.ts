import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'testing',
  title: 'API Testing',
  level: 'intermediate',
  minutes: 16,
  summary: 'How to test APIs at the right levels: integration tests that start the real app and send HTTP requests, Supertest for Express with Jest or Vitest, MockMvc for Spring controllers, isolated test data per test, and consumer-driven contract tests that stop a provider from breaking its clients.',

  definition: [
    'API testing verifies that an API\'s endpoints accept the documented inputs, return the documented responses and status codes, enforce security rules, and keep their contract stable as the code changes.',
  ],
  why: [
    'APIs are contracts many clients depend on; automated tests catch regressions in status codes, validation, authorization and response shapes before a deploy breaks the frontend or a partner integration.',
  ],
  internals: [
    'Levels: unit tests for pure logic, integration tests through the HTTP layer with a real or containerized database, contract tests between consumer and provider, and a few end-to-end tests through the UI.',
    'Express: export the app without calling listen, and test it with Supertest (`request(app).get(\'/path\').expect(200)`) under Jest, Vitest or node:test; it binds an ephemeral port automatically.',
    'Spring Boot: @WebMvcTest with MockMvc tests one controller slice with mocked services (@MockitoBean since Boot 3.4), and @SpringBootTest with Testcontainers tests the full stack against a real database.',
    'Test data: give each test its own state (fresh app, transaction rollback, unique ids or a cleaned database) so tests can run in any order and in parallel.',
    'What to cover: success cases, validation errors, 401 without a token, 403 for wrong roles, 404 for other users\' resources (ownership), pagination limits, and that secrets such as password hashes never appear in responses.',
    'Contract tests: the consumer records the requests it makes and the fields it reads (Pact is the common tool); the provider verifies those expectations in its pipeline before deploying.',
  ],
  syntax: [
    {
      title: 'MockMvc controller slice test in Spring Boot',
      level: 'intermediate',
      language: 'java',
      code: `@WebMvcTest(NoteController.class)
class NoteControllerTest {

  @Autowired MockMvc mvc;
  @MockitoBean NoteService notes;

  @Test
  @WithMockUser(username = "u1")
  void createsNote() throws Exception {
    given(notes.create(eq("u1"), any())).willReturn(new NoteDto("n1", "jwt", "exp is in seconds"));

    mvc.perform(post("/api/v1/notes")
            .with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"topicId":"jwt","text":"exp is in seconds"}
                """))
        .andExpect(status().isCreated())
        .andExpect(header().string("Location", "/api/v1/notes/n1"))
        .andExpect(jsonPath("$.id").value("n1"));
  }

  @Test
  void rejectsAnonymousRequests() throws Exception {
    mvc.perform(get("/api/v1/notes")).andExpect(status().isUnauthorized());
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Integration tests against a real HTTP server',
      level: 'beginner',
      language: 'javascript',
      filename: 'notes-api.test.js',
      code: `const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');

function createApp() {
  const app = express();
  app.use(express.json());
  const notes = new Map();
  let nextId = 1;
  app.get('/notes', (req, res) => res.json([...notes.values()]));
  app.post('/notes', (req, res) => {
    if (typeof req.body.text !== 'string' || req.body.text.trim() === '') return res.status(422).json({ errors: { text: 'required' } });
    const note = { id: String(nextId++), text: req.body.text.trim() };
    notes.set(note.id, note);
    res.status(201).location(\`/notes/\${note.id}\`).json(note);
  });
  app.delete('/notes/:id', (req, res) => (notes.delete(req.params.id) ? res.status(204).end() : res.status(404).json({ title: 'Not Found' })));
  return app;
}

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const post = (base, body) => fetch(\`\${base}/notes\`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('GET /notes starts empty', async (base) => {
  const res = await fetch(\`\${base}/notes\`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), []);
});
test('POST /notes creates a note with a Location header', async (base) => {
  const res = await post(base, { text: '  exp is in seconds ' });
  assert.equal(res.status, 201);
  assert.equal(res.headers.get('location'), '/notes/1');
  assert.deepEqual(await res.json(), { id: '1', text: 'exp is in seconds' });
});
test('POST /notes rejects blank text with 422', async (base) => {
  const res = await post(base, { text: '   ' });
  assert.equal(res.status, 422);
  assert.deepEqual(await res.json(), { errors: { text: 'required' } });
});
test('DELETE /notes/:id returns 204 then 404', async (base) => {
  await (await post(base, { text: 'temp' })).text();
  const first = await fetch(\`\${base}/notes/1\`, { method: 'DELETE' });
  const second = await fetch(\`\${base}/notes/1\`, { method: 'DELETE' });
  await second.text();
  assert.deepEqual([first.status, second.status], [204, 404]);
});

async function run() {
  let passed = 0;
  for (const [index, { name, fn }] of tests.entries()) {
    const server = createApp().listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      await fn(\`http://127.0.0.1:\${server.address().port}\`);
      passed += 1;
      console.log(\`ok \${index + 1} - \${name}\`);
    } catch (err) {
      console.log(\`not ok \${index + 1} - \${name}: \${err.message}\`);
    } finally {
      server.close();
    }
  }
  console.log(\`\${passed}/\${tests.length} passed\`);
}
run();`,
      output: `ok 1 - GET /notes starts empty
ok 2 - POST /notes creates a note with a Location header
ok 3 - POST /notes rejects blank text with 422
ok 4 - DELETE /notes/:id returns 204 then 404
4/4 passed`,
      runnable: true,
      steps: [
        'Run with `node notes-api.test.js` after `npm install express`; the tiny runner avoids timing lines so the output is reproducible, and in a project you would use node:test, Jest or Vitest.',
        'Every test gets a fresh app and in-memory store on its own port, so the tests do not depend on each other\'s data or order.',
        'The tests check status codes, headers and bodies through real HTTP, including the validation error and the 404 after deletion, not only the happy path.',
      ],
    },
    {
      title: 'Supertest with authentication and ownership checks',
      level: 'intermediate',
      language: 'javascript',
      filename: 'notes.routes.test.js',
      code: `const request = require('supertest');
const { createApp } = require('../src/app');
const { createTestDatabase } = require('./helpers/database');

describe('notes API', () => {
  let app;
  let db;
  const login = async (email) => {
    const res = await request(app).post('/api/v1/auth/login').send({ email, password: 'correct horse battery' }).expect(200);
    return res.body.accessToken;
  };

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.seedUsers(['asha@example.com', 'ravi@example.com']);
    app = createApp({ db });
  });
  afterEach(() => db.drop());

  it('creates a note for the signed-in learner', async () => {
    const token = await login('asha@example.com');
    const res = await request(app)
      .post('/api/v1/notes')
      .set('Authorization', \`Bearer \${token}\`)
      .send({ topicId: 'jwt', text: 'exp is in seconds' })
      .expect('Content-Type', /json/)
      .expect(201);
    expect(res.body).toMatchObject({ topicId: 'jwt', text: 'exp is in seconds' });
    expect(res.body).not.toHaveProperty('userId');
  });

  it('rejects requests without a token', () => request(app).get('/api/v1/notes').expect(401));

  it("does not reveal another learner's note", async () => {
    const asha = await login('asha@example.com');
    const created = await request(app).post('/api/v1/notes').set('Authorization', \`Bearer \${asha}\`).send({ topicId: 'jwt', text: 'private' });
    const ravi = await login('ravi@example.com');
    await request(app).get(\`/api/v1/notes/\${created.body.id}\`).set('Authorization', \`Bearer \${ravi}\`).expect(404);
  });
});`,
      output: `PASS  test/notes.routes.test.js
  notes API
    ✓ creates a note for the signed-in learner
    ✓ rejects requests without a token
    ✓ does not reveal another learner's note

Tests: 3 passed, 3 total`,
      steps: [
        'Install with `npm install --save-dev supertest jest`; createApp and createTestDatabase are helpers your own project provides, for example backed by mongodb-memory-server or a Testcontainers database.',
        'Supertest takes the app without listen() and binds an ephemeral port itself; chained expect calls assert status and headers. The output is illustrative Jest output.',
        'The ownership test is the most important one for a multi-user API: a second user changing the id must get 404, never someone else\'s data.',
      ],
    },
    {
      title: 'Consumer-driven contract verification',
      level: 'advanced',
      language: 'javascript',
      filename: 'contract-verify.js',
      code: `const express = require('express');
const { once } = require('node:events');

const angularClientContract = [
  { name: 'get progress for a topic', method: 'GET', path: '/api/v1/progress/java', status: 200, fields: { topicId: 'string', completed: 'object', percent: 'number' } },
  { name: 'create a bookmark', method: 'POST', path: '/api/v1/bookmarks', body: { topicId: 'jwt' }, status: 201, fields: { id: 'string', topicId: 'string' } },
];

function provider(version) {
  const app = express();
  app.use(express.json());
  app.get('/api/v1/progress/:topicId', (req, res) => {
    const base = { topicId: req.params.topicId, completed: ['variables', 'loops'] };
    res.json(version === 1 ? { ...base, percent: 40 } : { ...base, percentage: 40, updatedAt: '2026-01-01' });
  });
  app.post('/api/v1/bookmarks', (req, res) => res.status(version === 1 ? 201 : 200).json({ id: 'b1', topicId: req.body.topicId, createdAt: '2026-01-01' }));
  return app;
}

async function verify(version) {
  const server = provider(version).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  let failures = 0;
  for (const c of angularClientContract) {
    const init = { method: c.method, headers: { 'Content-Type': 'application/json' } };
    if (c.body) init.body = JSON.stringify(c.body);
    const res = await fetch(base + c.path, init);
    const body = await res.json();
    const problems = [];
    if (res.status !== c.status) problems.push(\`status \${c.status} expected, got \${res.status}\`);
    for (const [field, type] of Object.entries(c.fields)) {
      if (typeof body[field] !== type) problems.push(\`\${field} should be \${type}, got \${typeof body[field]}\`);
    }
    failures += problems.length ? 1 : 0;
    console.log(\`v\${version} \${problems.length ? 'FAIL' : 'ok'}: \${c.name}\${problems.length ? \` (\${problems.join('; ')})\` : ''}\`);
  }
  console.log(\`v\${version} verdict: \${failures ? 'breaks the Angular client, do not deploy' : 'safe to deploy'}\`);
  server.close();
}
verify(1).then(() => verify(2));`,
      output: `v1 ok: get progress for a topic
v1 ok: create a bookmark
v1 verdict: safe to deploy
v2 FAIL: get progress for a topic (percent should be number, got undefined)
v2 FAIL: create a bookmark (status 201 expected, got 200)
v2 verdict: breaks the Angular client, do not deploy`,
      runnable: true,
      steps: [
        'Run with `node contract-verify.js` after `npm install express`.',
        'The consumer lists only the fields it actually reads, so extra fields such as createdAt or updatedAt are allowed: providers may add, but not remove or rename.',
        'Provider v2 renamed percent and changed 201 to 200, and verification blocks the deploy before any user sees the broken screen. Pact automates this with contract files shared through a broker.',
      ],
    },
  ],
  lineByLine: [
    { code: '`request(app).post(\'/api/v1/notes\').expect(201)`', note: 'Supertest sends a request to an app without listen().' },
    { code: '`@WebMvcTest(NoteController.class)`', note: 'Loads only the web layer for one controller.' },
    { code: '`typeof body[field] !== type`', note: 'Checks only the fields the consumer actually reads.' },
  ],
  realWorld: [
    'TUC\'s backend plan includes integration tests for every /api/v1 route, including tests proving that one user cannot read or change another user\'s notes, bookmarks, progress or quiz results.',
  ],
  mistakes: [
    { mistake: 'Testing only successful responses.', fix: 'Cover validation, 401, 403 and 404 cases.' },
    { mistake: 'Tests sharing one database state.', fix: 'Isolate data per test.' },
    { mistake: 'Renaming response fields without telling consumers.', fix: 'Verify consumer contracts in CI.' },
  ],
  bestPractices: [
    'Test errors and authorization, not just success.',
    'Isolate test data so order does not matter.',
    'Verify consumer contracts before deploying a provider.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between unit, integration and contract tests for an API?', answer: 'Unit tests check logic in isolation, integration tests send real HTTP requests through routing, middleware and the database, and contract tests check that a provider still satisfies what each consumer relies on.' },
    { level: 'beginner', question: 'How does Supertest test an Express app?', answer: 'It accepts the app object, binds it to an ephemeral port, sends requests with a fluent API, and asserts status, headers and bodies with expect, without a separately running server.' },
    { level: 'intermediate', question: 'What is the difference between @WebMvcTest and @SpringBootTest?', answer: '@WebMvcTest loads only the MVC layer for selected controllers with mocked dependencies and MockMvc, while @SpringBootTest starts the whole application context, often with Testcontainers.' },
    { level: 'intermediate', question: 'Which security behaviours should API tests cover?', answer: 'Missing or expired tokens give 401, wrong roles give 403, other users\' resources give 404, validation rejects bad input, rate limits apply, and secrets never appear in responses.' },
    { level: 'advanced', question: 'How do you keep API tests independent?', answer: 'Create fresh state for each test with a new app, transaction rollback, cleaned collections or unique ids, and avoid relying on test order or data created by another test.' },
    { level: 'scenario', question: 'A test suite passes alone but fails when run in parallel. What is likely wrong?', answer: 'Tests share mutable state such as one database, fixed ids or ports, or a global clock; give each test or worker its own database or namespace and use ephemeral ports.' },
    { level: 'production', question: 'How do consumer-driven contract tests prevent breaking changes?', answer: 'Consumers publish the requests and fields they depend on, and the provider verifies them in its pipeline, so renaming or removing a used field fails the provider build before deployment.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Integration', task: 'Write HTTP integration tests for a notes API including error cases.', expected: 'Tests pass in any order.' },
    { level: 'intermediate', title: 'Supertest', task: 'Test authentication and ownership with Supertest.', expected: 'Another user\'s note returns 404.' },
    { level: 'advanced', title: 'Contract', task: 'Verify a provider against a consumer contract.', expected: 'Renamed fields fail.' },
  ],
  quiz: [
    { question: 'Does Supertest need app.listen()?', options: ['Yes', 'No', 'Only in CI'], answer: 1, explanation: 'Supertest binds an ephemeral port itself.' },
    { question: 'What should requesting another user\'s note return?', options: ['200', '500', '404'], answer: 2, explanation: '404 avoids revealing that the note exists.' },
    { question: 'Which Spring annotation tests one controller slice?', options: ['@SpringBootApplication', '@WebMvcTest', '@DataJpaTest'], answer: 1, explanation: '@WebMvcTest loads only the web layer.' },
  ],
  diagrams: [],
};
