import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'testing',
  title: 'Testing',
  level: 'intermediate',
  minutes: 16,
  summary: 'Testing Node.js 24 code: the test pyramid, assertions with node:assert, the built-in node:test runner with describe, it, hooks and mocks, Jest and Vitest, designing code for testability with dependency injection, and testing HTTP endpoints.',

  definition: [
    'Automated testing means writing code that runs your application code with known inputs and checks the outputs, so regressions are caught by a command instead of by users.',
  ],
  why: [
    'Without tests, every change risks breaking something unseen; with them, refactoring, dependency updates and deployments become routine and safe.',
  ],
  internals: [
    'The test pyramid: many fast unit tests for pure logic, fewer integration tests for modules working together with a real database or HTTP layer, and a few end-to-end tests of complete user journeys.',
    '`node:test` provides `describe`, `it`, `before` and `after` hooks, `mock.fn()` and `mock.method()`; run with `node --test`, no extra packages needed.',
    '`node:assert/strict` offers `equal`, `deepEqual`, `throws` and `rejects`; tests fail when an assertion throws.',
    'Jest and Vitest add watch mode, snapshots, rich matchers and module mocking; Vitest is ESM-native and fast, Jest is widespread in older codebases.',
    'Testable code receives its dependencies (database, clock, mailer) as parameters, so tests can pass fakes; HTTP endpoints are tested by starting the app on a random port or with supertest.',
  ],
  syntax: [
    {
      title: 'A node:test file',
      level: 'beginner',
      language: 'javascript',
      code: `// grade.test.js -- run with: node --test
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { grade } = require('./grade');

describe('grade', () => {
  it('returns A for 90 and above', () => assert.equal(grade(95), 'A'));
  it('rejects scores above 100', () => assert.throws(() => grade(101), RangeError));
});`,
    },
  ],
  examples: [
    {
      title: 'What a test runner does',
      level: 'beginner',
      language: 'javascript',
      filename: 'mini-runner.js',
      code: `const assert = require('node:assert/strict');

function grade(score) {
  if (!Number.isFinite(score) || score < 0 || score > 100) throw new RangeError('score must be 0-100');
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 50) return 'C';
  return 'F';
}

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

test('90 and above is A', () => assert.equal(grade(90), 'A'));
test('boundary 74 is C', () => assert.equal(grade(74), 'C'));
test('negative score throws', () => assert.throws(() => grade(-1), RangeError));
test('49 should be C (wrong expectation)', () => assert.equal(grade(49), 'C', 'expected 49 to be C'));

let failed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    console.log(\`pass  \${name}\`);
  } catch (err) {
    failed++;
    console.log(\`FAIL  \${name}: \${err.message.split('\\n')[0]}\`); // assert adds a diff after the first line
  }
}
console.log(\`\${tests.length - failed} passed, \${failed} failed\`);
process.exitCode = failed ? 1 : 0;   // CI reads the exit code`,
      output: `pass  90 and above is A
pass  boundary 74 is C
pass  negative score throws
FAIL  49 should be C (wrong expectation): expected 49 to be C
3 passed, 1 failed`,
      runnable: true,
      exitCode: 1,
      steps: [
        'A test runner collects test functions, runs each in try/catch and reports which assertions threw; node:test, Jest and Vitest do the same with better reporting.',
        'Boundary values (74, 90, -1) catch most off-by-one bugs.',
        'The non-zero exit code is what makes a CI pipeline fail; the deliberately wrong test shows what a failure looks like.',
      ],
    },
    {
      title: 'Faking dependencies to test a service',
      level: 'intermediate',
      language: 'javascript',
      filename: 'enrol-service.js',
      code: `const assert = require('node:assert/strict');

// production code: dependencies are passed in, not imported directly
function createEnrolmentService({ repo, mailer, clock }) {
  return {
    async enrol(studentId, courseId) {
      if (await repo.isEnrolled(studentId, courseId)) throw new Error('Already enrolled');
      const enrolment = { studentId, courseId, enrolledAt: clock() };
      await repo.save(enrolment);
      await mailer.send(studentId, \`Welcome to \${courseId}\`);
      return enrolment;
    },
  };
}

// test doubles
const saved = [];
const sent = [];
const fakeRepo = {
  isEnrolled: async (s, c) => saved.some((e) => e.studentId === s && e.courseId === c),
  save: async (e) => { saved.push(e); },
};
const fakeMailer = { send: async (to, text) => { sent.push({ to, text }); } };
const fixedClock = () => '2026-01-15T10:00:00.000Z';

(async () => {
  const service = createEnrolmentService({ repo: fakeRepo, mailer: fakeMailer, clock: fixedClock });

  const result = await service.enrol('s1', 'nodejs');
  assert.deepEqual(result, { studentId: 's1', courseId: 'nodejs', enrolledAt: '2026-01-15T10:00:00.000Z' });
  assert.equal(saved.length, 1);
  assert.deepEqual(sent, [{ to: 's1', text: 'Welcome to nodejs' }]);
  console.log('enrols and sends one welcome email: ok');

  await assert.rejects(service.enrol('s1', 'nodejs'), { message: 'Already enrolled' });
  assert.equal(sent.length, 1);
  console.log('rejects duplicates without emailing again: ok');
})();`,
      output: `enrols and sends one welcome email: ok
rejects duplicates without emailing again: ok`,
      runnable: true,
      steps: [
        'Because the service receives `repo`, `mailer` and `clock`, the test runs without a database, an email server or a changing clock.',
        'The fakes record calls, so the test checks behaviour (one save, one email) rather than private details.',
        '`assert.rejects` checks that the async function fails with the expected error, and the second assertion proves no extra email was sent.',
      ],
    },
    {
      title: 'Testing an HTTP endpoint with node:test',
      level: 'advanced',
      language: 'javascript',
      filename: 'app.test.js',
      code: `// app.test.js -- run with: node --test
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./app');   // returns an http.Server without calling listen

describe('GET /api/v1/courses', () => {
  let server;
  let base;

  before(async () => {
    server = createApp({ courses: [{ id: 'nodejs', title: 'Node.js' }] });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = \`http://127.0.0.1:\${server.address().port}\`;
  });

  after(() => new Promise((resolve) => server.close(resolve)));

  it('returns the course list as JSON', async () => {
    const res = await fetch(\`\${base}/api/v1/courses\`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /application\\/json/);
    assert.deepEqual(await res.json(), [{ id: 'nodejs', title: 'Node.js' }]);
  });

  it('returns 404 for an unknown course', async () => {
    const res = await fetch(\`\${base}/api/v1/courses/rust\`);
    assert.equal(res.status, 404);
  });
});`,
      output: `▶ GET /api/v1/courses
  ✔ returns the course list as JSON
  ✔ returns 404 for an unknown course
✔ GET /api/v1/courses
ℹ tests 2
ℹ pass 2
ℹ fail 0
(timings omitted; they differ on every run)`,
      steps: [
        '`createApp` receives its data, so each test suite controls exactly what the server returns.',
        'Listening on port 0 picks a free port, so tests can run in parallel without clashing.',
        'The `after` hook closes the server; leaving it open keeps the test process alive and the run never finishes.',
      ],
    },
  ],
  lineByLine: [
    { code: 'assert.equal(result, expected) // inside a .then() without return', note: 'The test finishes before the promise settles, so failures are never seen; await or return the promise.' },
    { code: 'const now = new Date() // inside the function under test', note: 'Tests that depend on the real clock break at midnight or month ends; inject a clock.' },
  ],
  realWorld: [
    'TUC\'s backend uses node:test for services with fake repositories, and supertest against an in-memory MongoDB for route tests; CI blocks merges when either suite fails.',
  ],
  mistakes: [
    { mistake: 'Tests that depend on each other\'s order or shared state.', fix: 'Reset state in beforeEach so each test stands alone.' },
    { mistake: 'Mocking everything, including the code under test.', fix: 'Fake only external boundaries such as databases, network and time.' },
  ],
  bestPractices: [
    'Test behaviour, not implementation details.',
    'Inject dependencies such as time and databases so they can be faked.',
    'Keep unit tests fast and independent of each other.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the test pyramid?', answer: 'A guideline to have many fast, isolated unit tests at the base, a smaller number of integration tests that check modules working together, and only a few slow end-to-end tests at the top.' },
    { level: 'beginner', question: 'What does the built-in node:test module provide?', answer: 'A test runner launched with node --test, with test, describe and it, lifecycle hooks, subtests, mocking through mock.fn and mock.method, timers mocking and coverage, all without installing a framework.' },
    { level: 'intermediate', question: 'What is the difference between a unit test and an integration test?', answer: 'A unit test checks one function or class in isolation with fakes for its dependencies; an integration test runs several real parts together, such as a route, the service and a test database.' },
    { level: 'intermediate', question: 'What is dependency injection and how does it help testing?', answer: 'Passing a module\'s collaborators, such as repositories, clocks and HTTP clients, in from outside instead of importing them directly, so a test can substitute fakes and check behaviour without real infrastructure.' },
    { level: 'advanced', question: 'How do you test asynchronous code correctly?', answer: 'Make the test function async and await the code under test, use assert.rejects for expected failures, and never leave promises unawaited, otherwise the test may pass before assertions run.' },
    { level: 'scenario', question: 'A test suite passes locally but fails randomly in CI. What could cause it?', answer: 'Shared state between tests, dependence on execution order, real time or timezones, fixed ports, network calls or race conditions; isolate state, inject clocks, use random ports and await all async work.' },
    { level: 'production', question: 'How would you choose between node:test, Jest and Vitest for a new Node project?', answer: 'node:test has zero dependencies and suits libraries and backends; Vitest is fast, ESM-native and shares config with Vite front ends; Jest fits existing codebases already built around it. Team familiarity matters too.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Unit', task: 'Write node:test tests for grade() covering every boundary value.', expected: 'All boundaries covered.' },
    { level: 'intermediate', title: 'Fakes', task: 'Test a password reset service with a fake mailer and a fixed clock.', expected: 'Asserts on the email sent.' },
    { level: 'advanced', title: 'HTTP', task: 'Write route tests for POST /students covering 201, 400 and 409.', expected: 'Tests start and close a server.' },
  ],
  quiz: [
    { question: 'Which command runs node:test files?', options: ['node test', 'node --test', 'npm node-test'], answer: 1, explanation: 'The --test flag finds and runs test files with the built-in runner.' },
    { question: 'What should a unit test fake?', options: ['The function being tested', 'External boundaries such as the database or clock', 'Nothing ever'], answer: 1, explanation: 'Fakes replace slow or unpredictable dependencies while the real logic is tested.' },
    { question: 'Why does an async test without await sometimes pass wrongly?', options: ['Node skips it', 'It completes before the assertion runs', 'Assertions are ignored in async code'], answer: 1, explanation: 'Unawaited promises settle after the test has already reported success.' },
  ],
  diagrams: [],
};
