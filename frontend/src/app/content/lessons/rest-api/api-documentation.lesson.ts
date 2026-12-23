import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'api-documentation',
  title: 'API Documentation',
  level: 'beginner',
  minutes: 12,
  summary: 'Why API documentation is part of the product and how teams produce it: what every endpoint reference needs, code-first versus contract-first workflows, keeping docs in sync with the implementation, and checking the running API against its documented contract so drift is caught automatically.',

  definition: [
    'API documentation is the reference and guidance that tells consumers how to authenticate, which operations exist, what to send, what comes back, which errors to expect and how versions change.',
  ],
  why: [
    'An undocumented API forces every consumer to read source code or guess, multiplies support questions and causes integration bugs; outdated documentation is worse, because people trust it.',
  ],
  internals: [
    'A good reference entry covers method and path, purpose, authentication, path, query and body parameters with types and constraints, example requests and responses, every error status, rate limits and pagination rules.',
    'Beyond the reference: a getting-started guide, authentication walkthrough, error catalogue, changelog and deprecation policy.',
    'Code-first: write the implementation and generate the specification from code and annotations (springdoc, NestJS Swagger, tsoa). Quick to start, but design decisions happen implicitly in code.',
    'Contract-first: design the OpenAPI document first, review it with consumers, then generate server stubs, client SDKs and mocks. Frontend and backend can work in parallel against the agreed contract.',
    'Docs drift: generated docs, contract tests and CI checks that compare the running API with the specification keep documentation honest; Spectral lints style, and oasdiff detects breaking changes between versions.',
  ],
  syntax: [
    {
      title: 'What each endpoint needs',
      level: 'beginner',
      language: 'text',
      code: `METHOD /path            summary
Auth:                   none | Bearer token | role
Parameters:             path, query, headers (type, required, example)
Request body:           schema + example
Responses:              2xx body, every 4xx/5xx with its meaning
Example:                curl command and response`,
    },
  ],
  examples: [
    {
      title: 'A complete reference entry for one endpoint',
      level: 'beginner',
      language: 'text',
      filename: 'notes-create.md',
      code: `POST /api/v1/notes
Create a note on a lesson for the signed-in learner.

Authentication: Bearer access token (Authorization header). Rate limit: 60 requests per minute per user.

Request body (application/json)
  topicId   string   required   lesson id, lowercase letters, digits and hyphens
  text      string   required   1 to 2000 characters
  pinned    boolean  optional   default false

Responses
  201 Created               the note, with id and createdAt; Location header points to it
  401 Unauthorized          missing or expired access token
  404 Not Found             topicId does not exist
  422 Unprocessable Content validation errors, one entry per field
  429 Too Many Requests     see Retry-After

Example
  curl -X POST https://tuc.example.com/api/v1/notes \\
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \\
    -d '{"topicId":"jwt","text":"exp is in seconds"}'`,
      output: `HTTP/1.1 201 Created
Location: /api/v1/notes/n_81f2
Content-Type: application/json; charset=utf-8

{"id":"n_81f2","topicId":"jwt","text":"exp is in seconds","pinned":false,"createdAt":"2026-01-01T09:00:00.000Z"}`,
      steps: [
        'Read the entry as a consumer would: it answers who may call it, what to send, every possible outcome and how to try it, without opening the source code.',
        'The output is the illustrative response the example promises; ids and timestamps differ on a real server.',
        'The error list matters as much as the success case, because client code has to handle each of those statuses.',
      ],
    },
    {
      title: 'Code-first: documentation generated from route registration',
      level: 'intermediate',
      language: 'javascript',
      filename: 'code-first-docs.js',
      code: `const express = require('express');

function documentedRouter(prefix) {
  const router = express.Router();
  const docs = [];
  const register = (method) => (path, meta, ...handlers) => {
    docs.push({ method: method.toUpperCase(), path: prefix + path, ...meta });
    router[method](path, ...handlers);
  };
  return { router, docs, get: register('get'), post: register('post'), delete: register('delete') };
}

const api = documentedRouter('/api/v1');
api.get('/courses', { summary: 'List courses', auth: 'none', responses: '200' }, (req, res) => res.json([{ id: 'java' }]));
api.get('/courses/:id', { summary: 'Get one course', auth: 'none', responses: '200, 404' }, (req, res) => res.json({ id: req.params.id }));
api.post('/courses', { summary: 'Create a course', auth: 'admin', responses: '201, 401, 403, 422' }, (req, res) => res.status(201).json({}));
api.delete('/courses/:id', { summary: 'Delete a course', auth: 'admin', responses: '204, 401, 403, 404' }, (req, res) => res.status(204).end());

const app = express();
app.use('/api/v1', api.router);
app.get('/docs.md', (req, res) => {
  const rows = api.docs.map((d) => \`| \${d.method} | \${d.path} | \${d.summary} | \${d.auth} | \${d.responses} |\`);
  res.type('text/markdown').send(['| Method | Path | Summary | Auth | Responses |', '| --- | --- | --- | --- | --- |', ...rows].join('\\n'));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const live = await fetch(\`\${base}/api/v1/courses\`);
  console.log(\`GET /api/v1/courses -> \${live.status} \${await live.text()}\`);
  const docs = await fetch(\`\${base}/docs.md\`);
  console.log(await docs.text());
  server.close();
});`,
      output: `GET /api/v1/courses -> 200 [{"id":"java"}]
| Method | Path | Summary | Auth | Responses |
| --- | --- | --- | --- | --- |
| GET | /api/v1/courses | List courses | none | 200 |
| GET | /api/v1/courses/:id | Get one course | none | 200, 404 |
| POST | /api/v1/courses | Create a course | admin | 201, 401, 403, 422 |
| DELETE | /api/v1/courses/:id | Delete a course | admin | 204, 401, 403, 404 |`,
      runnable: true,
      steps: [
        'Run with `node code-first-docs.js` after `npm install express`.',
        'Routes cannot be registered without their documentation metadata, so the generated reference always lists every endpoint that exists.',
        'This is the code-first idea in miniature; springdoc and swagger-jsdoc do the same at scale, producing a full OpenAPI document from annotations or comments.',
      ],
    },
    {
      title: 'Contract-first: detecting drift between docs and the API',
      level: 'advanced',
      language: 'javascript',
      filename: 'contract-drift.js',
      code: `const express = require('express');

const contract = {
  'GET /courses/java': { status: 200, fields: { id: 'string', title: 'string', lessons: 'number' } },
  'GET /courses/nope': { status: 404, fields: { type: 'string', title: 'string', status: 'number' } },
  'POST /courses': { status: 401, fields: { title: 'string' } },
};

const app = express();
app.get('/courses/:id', (req, res) => {
  if (req.params.id !== 'java') return res.status(404).json({ type: 'about:blank', title: 'Not Found', status: 404 });
  res.json({ id: 'java', title: 'Java', lessonCount: 42 });
});
app.post('/courses', (req, res) => res.status(403).json({ title: 'Forbidden' }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  let passed = 0;
  for (const [operation, expected] of Object.entries(contract)) {
    const [method, path] = operation.split(' ');
    const res = await fetch(base + path, { method });
    const body = await res.json();
    const problems = [];
    if (res.status !== expected.status) {
      problems.push(\`expected status \${expected.status}, got \${res.status}\`);
    } else {
      for (const [field, type] of Object.entries(expected.fields)) {
        if (body[field] === undefined) problems.push(\`missing field \${field} (\${type})\`);
        else if (typeof body[field] !== type) problems.push(\`field \${field} should be \${type}\`);
      }
      for (const field of Object.keys(body)) if (!(field in expected.fields)) problems.push(\`undocumented field \${field}\`);
    }
    if (problems.length) console.log(\`FAIL \${operation}: \${problems.join('; ')}\`);
    else {
      passed += 1;
      console.log(\`PASS \${operation}\`);
    }
  }
  console.log(\`\${passed} of \${Object.keys(contract).length} operations match the documentation\`);
  server.close();
});`,
      output: `FAIL GET /courses/java: missing field lessons (number); undocumented field lessonCount
PASS GET /courses/nope
FAIL POST /courses: expected status 401, got 403
1 of 3 operations match the documentation`,
      runnable: true,
      steps: [
        'Run with `node contract-drift.js` after `npm install express`.',
        'The contract is the source of truth; the implementation drifted when someone renamed lessons to lessonCount and returned 403 where the documentation promises 401.',
        'Running a check like this in CI fails the build on drift. Real projects use OpenAPI-based tools such as Schemathesis, Dredd or Prism\'s validation proxy instead of a hand-written checker.',
      ],
    },
  ],
  lineByLine: [
    { code: '`docs.push({ method, path, ...meta })`', note: 'Registers documentation alongside each route.' },
    { code: '`if (body[field] === undefined) problems.push(...)`', note: 'Flags a documented field the API no longer returns.' },
    { code: '`fields: { id: \'string\', lessons: \'number\' }`', note: 'A minimal response contract for one operation.' },
  ],
  realWorld: [
    'TUC\'s API documentation lives in docs/COMPLETION/API-DOCUMENTATION.md, and the Angular services are written against the documented request and response shapes for /api/v1.',
  ],
  mistakes: [
    { mistake: 'Documenting only the happy path.', fix: 'List every error status and its body.' },
    { mistake: 'Writing docs once and never updating them.', fix: 'Generate or verify docs in CI.' },
    { mistake: 'Designing the API in code review only.', fix: 'Agree on the contract with consumers first.' },
  ],
  bestPractices: [
    'Document errors, auth and limits, not just success.',
    'Agree on the contract before building when teams work in parallel.',
    'Check the running API against its documentation in CI.',
  ],
  interview: [
    { level: 'beginner', question: 'Why is API documentation considered part of the product?', answer: 'Consumers can only use what they understand; clear docs reduce integration time, support load and misuse, and for public APIs they directly affect adoption.' },
    { level: 'beginner', question: 'What should a reference entry for an endpoint include?', answer: 'Method and path, purpose, authentication, parameters and body with types and constraints, example request and response, every error status, and rate limit or pagination rules.' },
    { level: 'intermediate', question: 'Compare code-first and contract-first API development.', answer: 'Code-first generates the specification from implemented code, which is fast but makes design implicit; contract-first agrees on the OpenAPI document before coding, enabling review, mocks and parallel frontend and backend work.' },
    { level: 'intermediate', question: 'How do you prevent documentation drift?', answer: 'Generate docs from code, or validate the running API against the specification with contract tests in CI, and lint and diff the specification on every change.' },
    { level: 'advanced', question: 'What belongs in an API changelog and deprecation policy?', answer: 'Dated entries for added, changed and removed behaviour, the version each applies to, migration notes, and how long deprecated features remain, signalled with Deprecation and Sunset headers.' },
    { level: 'scenario', question: 'The mobile team built against the docs, but the app breaks in production. What went wrong?', answer: 'The implementation drifted from the documentation, for example a renamed field or changed status; add contract tests in CI and treat the documentation as a reviewed artifact.' },
    { level: 'production', question: 'Who is the audience of API documentation, and how does that change it?', answer: 'Internal teams need accurate references and contracts, while external developers also need onboarding guides, authentication walkthroughs, SDK examples and clear versioning policies.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Reference', task: 'Write a full reference entry for one endpoint including errors.', expected: 'A consumer needs no source code.' },
    { level: 'intermediate', title: 'Generate', task: 'Generate a Markdown route table from route registration.', expected: 'Every route appears.' },
    { level: 'advanced', title: 'Drift', task: 'Check a running API against a documented contract.', expected: 'Mismatches fail.' },
  ],
  quiz: [
    { question: 'Which approach writes the specification before code?', options: ['Code-first', 'Contract-first', 'Test-first'], answer: 1, explanation: 'The contract is agreed before implementation.' },
    { question: 'What is documentation drift?', options: ['Docs hosted elsewhere', 'Docs no longer matching the API', 'Translated docs'], answer: 1, explanation: 'Drift means docs and behaviour diverged.' },
    { question: 'Which part is most often missing from docs?', options: ['Paths', 'Error responses', 'Methods'], answer: 1, explanation: 'Teams often document only successes.' },
  ],
  diagrams: [],
};
