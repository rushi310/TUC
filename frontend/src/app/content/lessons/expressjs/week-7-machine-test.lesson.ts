import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'week-7-machine-test',
  title: 'Week 7 Machine Test: Production Readiness',
  level: 'advanced',
  minutes: 30,
  summary: 'A timed production-readiness exercise for an Express 5 API: writing unit and integration tests, producing OpenAPI documentation, finding and fixing intentionally introduced bugs, deploying the backend with environment configuration, and submitting the repository and live API URL with a readiness checklist.',

  definition: [
    'The Week 7 machine test checks that you can take a working Express API and make it production ready: verified by tests, documented, debugged, configured through environment variables and deployed to a reachable URL.',
  ],
  why: [
    'Interviews and real jobs judge whether code survives outside your laptop; this test practises the full path from code to a deployed, documented, tested service.',
  ],
  internals: [
    'Requirement 1: unit tests for at least two services and integration tests for auth, one CRUD resource and error cases.',
    'Requirement 2: an OpenAPI document covering every route, served at `/api-docs` outside production and as JSON.',
    'Requirement 3: find and fix the intentionally introduced bugs in the provided code, each with a regression test.',
    'Requirement 4: deploy (for example Render, Railway or a VPS with Docker) using environment variables for MONGODB_URI, JWT secrets and CORS origins; `/health/ready` must return 200.',
    'Requirement 5: submit the GitHub repository (without `.env`) and the live API URL with a README describing setup, scripts and environment variables.',
    'Marking: tests and coverage of failure paths 30%, bug fixes 25%, documentation 15%, deployment and configuration 20%, code quality and README 10%.',
  ],
  syntax: [
    {
      title: 'Deployment checklist',
      level: 'beginner',
      language: 'text',
      code: `[ ] npm test passes locally and in CI
[ ] .env is in .gitignore, .env.example lists every variable
[ ] NODE_ENV=production, trust proxy set, Helmet and CORS allowlist enabled
[ ] Rate limiting on /auth routes
[ ] MONGODB_URI points to a production database with its own user and IP access list
[ ] JWT secrets are long, random and different from development
[ ] GET /health/live and /health/ready return 200 on the deployed URL
[ ] /api/v1/openapi.json is reachable; Swagger UI disabled or protected in production
[ ] Logs visible in the hosting dashboard; errors include request ids
[ ] README: setup, scripts, environment variables, live URL`,
    },
  ],
  examples: [
    {
      title: 'Finding the intentionally introduced bugs',
      level: 'intermediate',
      language: 'javascript',
      filename: 'buggy-service.js',
      code: `// Provided code with three planted bugs; each fix is checked by a regression test.
const buggy = {
  paginate: (items, page, limit) => items.slice(page * limit, page * limit + limit),
  isAdmin: (user) => user.role = 'admin',
  totalFees: (payments) => payments.reduce((sum, p) => sum + p.amount),
};
const fixed = {
  paginate: (items, page, limit) => items.slice((page - 1) * limit, page * limit),
  isAdmin: (user) => user.role === 'admin',
  totalFees: (payments) => payments.reduce((sum, p) => sum + p.amount, 0),
};

const tests = [
  ['page 1 returns the first items', (s) => JSON.stringify(s.paginate([1, 2, 3, 4, 5], 1, 2)) === '[1,2]'],
  ['students are not admins', (s) => { const u = { role: 'student' }; return s.isAdmin(u) === false && u.role === 'student'; }],
  ['total of payments is a number', (s) => s.totalFees([{ amount: 500 }, { amount: 250 }]) === 750],
  ['total of no payments is zero', (s) => { try { return s.totalFees([]) === 0; } catch { return false; } }],
];
for (const [label, impl] of [['buggy', buggy], ['fixed', fixed]]) {
  console.log(\`\${label}:\`);
  for (const [name, check] of tests) console.log(\`  \${check(impl) ? 'ok  ' : 'FAIL'} \${name}\`);
}`,
      output: `buggy:
  FAIL page 1 returns the first items
  FAIL students are not admins
  FAIL total of payments is a number
  FAIL total of no payments is zero
fixed:
  ok   page 1 returns the first items
  ok   students are not admins
  ok   total of payments is a number
  ok   total of no payments is zero`,
      runnable: true,
      steps: [
        '`paginate` treated page as zero-based, so page 1 skipped the first two items.',
        '`isAdmin` used `=` instead of `===`, which made every user an admin and overwrote their role: a privilege-escalation bug.',
        '`reduce` without an initial value used the first payment object as the starting sum, producing `"[object Object]250"`, and throws on an empty array.',
        'Each test fails before the fix and passes after it, which proves the bug existed and stays fixed.',
      ],
    },
    {
      title: 'A smoke test for the deployed API',
      level: 'intermediate',
      language: 'javascript',
      filename: 'smoke-test.js',
      code: `const express = require('express');

// stands in for the deployed service; in the test, BASE_URL is the live URL
const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); next(); });
app.get('/health/live', (req, res) => res.json({ status: 'ok' }));
app.get('/health/ready', (req, res) => res.json({ status: 'ready' }));
app.get('/api/v1/openapi.json', (req, res) => res.json({ openapi: '3.1.0', paths: { '/courses': {} } }));
app.get('/api/v1/me', (req, res) => res.status(401).json({ error: 'Authentication required' }));
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

async function smoke(base) {
  const checks = [
    ['liveness', async () => (await fetch(\`\${base}/health/live\`)).status === 200],
    ['readiness', async () => (await fetch(\`\${base}/health/ready\`)).status === 200],
    ['openapi document', async () => (await (await fetch(\`\${base}/api/v1/openapi.json\`)).json()).openapi.startsWith('3.')],
    ['protected route needs auth', async () => (await fetch(\`\${base}/api/v1/me\`)).status === 401],
    ['unknown route is JSON 404', async () => { const r = await fetch(\`\${base}/nope\`); return r.status === 404 && r.headers.get('content-type').includes('json'); }],
    ['no X-Powered-By header', async () => !(await fetch(\`\${base}/health/live\`)).headers.has('x-powered-by')],
    ['nosniff header present', async () => (await fetch(\`\${base}/health/live\`)).headers.get('x-content-type-options') === 'nosniff'],
  ];
  let failed = 0;
  for (const [name, check] of checks) {
    const ok = await check().catch(() => false);
    if (!ok) failed++;
    console.log(\`\${ok ? 'PASS' : 'FAIL'} \${name}\`);
  }
  return failed;
}

const server = app.listen(0, '127.0.0.1', async () => {
  const failed = await smoke(process.env.BASE_URL ?? \`http://127.0.0.1:\${server.address().port}\`);
  console.log(failed ? \`\${failed} checks failed\` : 'deployment looks healthy');
  server.close();
});`,
      output: `PASS liveness
PASS readiness
PASS openapi document
PASS protected route needs auth
PASS unknown route is JSON 404
PASS no X-Powered-By header
PASS nosniff header present
deployment looks healthy`,
      runnable: true,
      steps: [
        'After deploying, run the same checks with `BASE_URL=https://your-api.example.com` to verify the live service, not only localhost.',
        'The checks cover health, documentation, authentication and basic hardening, which are the most common deployment mistakes.',
        'A smoke test is a quick sanity check after each deployment; it does not replace the full test suite.',
      ],
    },
    {
      title: 'Machine test submission review',
      level: 'advanced',
      language: 'javascript',
      filename: 'review.js',
      code: `const submission = {
  files: ['src/app.js', 'src/server.js', 'src/config/index.js', 'tests/auth.test.js', 'tests/notes.test.js', 'openapi.json', '.env.example', 'README.md', '.gitignore'],
  gitignore: ['node_modules', '.env', 'coverage'],
  readme: '## Setup\\nnpm ci\\n## Environment\\nMONGODB_URI, JWT_ACCESS_SECRET, CORS_ORIGINS\\n## Live\\nhttps://tuc-api.example.com',
  testsRun: { passed: 38, failed: 0, failurePathTests: 14 },
  openapiRoutes: 17, expressRoutes: 17,
  bugsFixed: [{ bug: 'paginate offset', test: true }, { bug: 'isAdmin assignment', test: true }, { bug: 'reduce initial value', test: false }],
  liveChecks: { ready: 200, me: 401 },
};
const criteria = [
  ['tests pass', 30, (s) => s.testsRun.failed === 0 && s.testsRun.passed > 0 && s.testsRun.failurePathTests >= 10],
  ['bugs fixed with regression tests', 25, (s) => s.bugsFixed.length === 3 && s.bugsFixed.every((b) => b.test)],
  ['every route documented', 15, (s) => s.openapiRoutes === s.expressRoutes],
  ['deployed and configured', 20, (s) => s.liveChecks.ready === 200 && s.liveChecks.me === 401 && s.gitignore.includes('.env') && !s.files.includes('.env')],
  ['README and structure', 10, (s) => /## Setup/.test(s.readme) && /## Environment/.test(s.readme) && s.files.includes('.env.example')],
];
let score = 0;
for (const [name, weight, check] of criteria) {
  const ok = check(submission);
  if (ok) score += weight;
  console.log(\`\${ok ? 'met    ' : 'not met'} \${String(weight).padStart(2)}%  \${name}\`);
}
console.log(\`score: \${score}/100\`);
console.log('feedback: add a regression test for', submission.bugsFixed.filter((b) => !b.test).map((b) => b.bug).join(', '));`,
      output: `met     30%  tests pass
not met 25%  bugs fixed with regression tests
met     15%  every route documented
met     20%  deployed and configured
met     10%  README and structure
score: 75/100
feedback: add a regression test for reduce initial value`,
      runnable: true,
      steps: [
        'The rubric weights match the marking scheme, so you can check your own submission before handing it in.',
        'A fixed bug without a regression test earns no credit for that criterion, because nothing stops it returning.',
        'Checks such as "no .env in the repository" are cheap to automate and prevent the most damaging mistake.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (user.role = \'admin\')', note: 'Assignment always truthy; use ===.' },
    { code: 'items.reduce((s, x) => s + x.amount)', note: 'No initial value; pass 0.' },
    { code: 'Submitting the repo with .env committed', note: 'Leaks credentials; remove it, rotate secrets, add to .gitignore.' },
  ],
  realWorld: [
    'TUC\'s own backend is checked against the same list before every release: tests pass in CI, the OpenAPI document covers all routes, configuration is validated, and health checks pass after deployment.',
  ],
  mistakes: [
    { mistake: 'Testing only on localhost.', fix: 'Run smoke tests against the live URL.' },
    { mistake: 'Fixing bugs without tests.', fix: 'Write a failing test first, then fix.' },
  ],
  bestPractices: [
    'Write a failing test before fixing each bug.',
    'Never commit secrets; provide .env.example.',
    'Verify the deployed URL, not only localhost.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you approach debugging an unfamiliar codebase with planted bugs?', answer: 'Run the tests and the app to reproduce failures, read error messages and stack traces, narrow down with logging or the debugger, write a failing test for each bug, fix it and confirm the test passes without breaking others.' },
    { level: 'beginner', question: 'Why write a regression test for every fixed bug?', answer: 'The test proves the bug existed and is fixed, documents the expected behaviour and prevents the same bug from returning unnoticed in future changes.' },
    { level: 'intermediate', question: 'What makes an Express API production ready?', answer: 'Validated configuration, security middleware, rate limiting, structured logging, centralised error handling, health checks, graceful shutdown, tests, documentation and a repeatable deployment with secrets managed outside the code.' },
    { level: 'intermediate', question: 'What is a smoke test?', answer: 'A small set of quick checks run against a deployed environment, such as health endpoints and a protected route, to confirm the deployment basically works before deeper testing or real traffic.' },
    { level: 'advanced', question: 'How do you deploy an Express API with MongoDB Atlas?', answer: 'Create an Atlas cluster with a dedicated database user and network access, configure environment variables on the hosting platform, deploy with npm ci and npm start or a Docker image, then verify health checks and logs.' },
    { level: 'scenario', question: 'The deployed API returns 502 while local works. What do you check?', answer: 'Check the platform logs for startup crashes, missing environment variables, the app listening on the PORT the platform provides and on 0.0.0.0, database network access, and health check paths.' },
    { level: 'production', question: 'What should a backend README contain?', answer: 'A short description, prerequisites, setup commands, environment variables with examples from .env.example, scripts for development, tests and production, API documentation links and the deployed URL.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Tests', task: 'Reach at least 10 failure-path integration tests.', expected: 'Suite passes in CI.' },
    { level: 'intermediate', title: 'Bugs', task: 'Fix the three planted bugs, each with a regression test.', expected: 'Tests fail before and pass after.' },
    { level: 'advanced', title: 'Deploy', task: 'Deploy and run the smoke test against the live URL.', expected: 'All checks pass.' },
  ],
  quiz: [
    { question: 'Why does if (user.role = \'admin\') grant access to everyone?', options: ['It compares strings', 'It assigns, and the result is truthy', 'It throws'], answer: 1, explanation: 'Assignment returns the assigned value.' },
    { question: 'What should be committed?', options: ['.env', '.env.example', 'node_modules'], answer: 1, explanation: 'Only the documented example of variables.' },
    { question: 'What does a smoke test verify?', options: ['Every branch of code', 'That the deployment basically works', 'Code formatting'], answer: 1, explanation: 'Smoke tests are quick post-deploy checks.' },
  ],
  diagrams: [],
};
