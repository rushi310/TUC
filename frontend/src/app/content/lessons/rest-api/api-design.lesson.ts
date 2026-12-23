import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'api-design',
  title: 'API Design',
  level: 'intermediate',
  minutes: 18,
  summary: 'Practical rules for designing a REST API that other teams can use without asking you: plural kebab-case resource names, nesting only for true ownership, one consistent response envelope, and machine-readable errors in the RFC 9457 Problem Details format.',

  definition: [
    'API design is the practice of choosing resource names, URL structure, request and response shapes, status codes and error formats so that an interface is consistent, predictable and evolvable for its consumers.',
  ],
  why: [
    'Inconsistent naming and ad-hoc error bodies force every frontend developer to special-case each endpoint; a consistent design lets one Angular interceptor and one error component handle the whole API.',
  ],
  internals: [
    'Naming: plural nouns for collections (/courses), an id for one item (/courses/angular), lowercase kebab-case for multi-word segments (/learning-paths), no verbs and no file extensions.',
    'Nesting: use /courses/:courseId/lessons when lessons belong to a course and the parent scopes the query; keep nesting to one level and expose /lessons/:id for direct access.',
    'Actions that are not CRUD are modelled as sub-resources or state changes, for example POST /orders/42/cancellation or PATCH /orders/42 with {"status":"cancelled"}.',
    'Envelopes: pick one shape, such as {"data": ...} with optional "meta" for collections, and use it everywhere. Many APIs return bare resources instead; consistency matters more than the choice.',
    'RFC 9457 Problem Details (which obsoletes RFC 7807) defines application/problem+json with type, title, status, detail and instance members, plus extension members such as a list of field errors.',
  ],
  syntax: [
    {
      title: 'Resource naming',
      level: 'beginner',
      language: 'text',
      code: `GET    /api/v1/courses                    plural nouns, no verbs
GET    /api/v1/courses/12/students        sub-resource
POST   /api/v1/courses/12/enrollments
GET    /api/v1/courses?level=beginner&sort=-createdAt&page=2
POST   /api/v1/payments/88/refunds        action modelled as a resource`,
    },
  ],
  examples: [
    {
      title: 'Linting resource paths',
      level: 'beginner',
      language: 'javascript',
      filename: 'lint-paths.js',
      code: `const verbs = ['get', 'create', 'update', 'delete', 'fetch', 'add', 'remove'];
const routes = ['GET /getAllCourses', 'GET /courses', 'POST /courses/7/delete', 'GET /courses/7/lessons', 'GET /Course_Items', 'GET /course/7'];

for (const route of routes) {
  const path = route.split(' ')[1];
  const segments = path.split('/').filter(Boolean);
  const problems = [];
  if (segments.some((s) => verbs.some((v) => s.toLowerCase().startsWith(v)))) problems.push('verb in path');
  if (/[A-Z_]/.test(path)) problems.push('use lowercase kebab-case');
  if (!segments[0].endsWith('s')) problems.push('use a plural collection');
  console.log(\`\${route} -> \${problems.length ? problems.join('; ') : 'ok'}\`);
}`,
      output: `GET /getAllCourses -> verb in path; use lowercase kebab-case
GET /courses -> ok
POST /courses/7/delete -> verb in path
GET /courses/7/lessons -> ok
GET /Course_Items -> use lowercase kebab-case
GET /course/7 -> use a plural collection`,
      runnable: true,
      steps: [
        'Run with `node lint-paths.js`; no packages are needed.',
        'The checks are deliberately simple heuristics: a real linter such as Spectral applies rules like these to an OpenAPI file in CI.',
        'POST /courses/7/delete should become DELETE /courses/7, and /getAllCourses should become GET /courses.',
      ],
    },
    {
      title: 'Nested resources with a consistent envelope',
      level: 'intermediate',
      language: 'javascript',
      filename: 'envelope.js',
      code: `const express = require('express');
const app = express();
const courses = new Map([['angular', { id: 'angular', title: 'Angular' }]]);
const lessons = [
  { id: 'signals', courseId: 'angular', title: 'Signals' },
  { id: 'routing', courseId: 'angular', title: 'Routing' },
];

app.get('/courses/:courseId/lessons', (req, res) => {
  if (!courses.has(req.params.courseId)) {
    return res.status(404).json({ error: { code: 'COURSE_NOT_FOUND', message: \`No course \${req.params.courseId}\` } });
  }
  const data = lessons.filter((l) => l.courseId === req.params.courseId);
  res.json({ data, meta: { count: data.length } });
});
app.get('/lessons/:id', (req, res) => {
  const lesson = lessons.find((l) => l.id === req.params.id);
  if (!lesson) return res.status(404).json({ error: { code: 'LESSON_NOT_FOUND', message: \`No lesson \${req.params.id}\` } });
  res.json({ data: lesson });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/courses/angular/lessons', '/lessons/routing', '/courses/react/lessons']) {
    const res = await fetch(base + path);
    console.log(res.status, path, JSON.stringify(await res.json()));
  }
  server.close();
});`,
      output: `200 /courses/angular/lessons {"data":[{"id":"signals","courseId":"angular","title":"Signals"},{"id":"routing","courseId":"angular","title":"Routing"}],"meta":{"count":2}}
200 /lessons/routing {"data":{"id":"routing","courseId":"angular","title":"Routing"}}
404 /courses/react/lessons {"error":{"code":"COURSE_NOT_FOUND","message":"No course react"}}`,
      runnable: true,
      steps: [
        'Run with `node envelope.js` after `npm install express`.',
        'The nested route answers "lessons of this course" and returns 404 when the parent does not exist, rather than an empty list.',
        'Collections and single items both use `data`, and collections add `meta`, so a client can unwrap every response the same way.',
      ],
    },
    {
      title: 'Errors as RFC 9457 problem details',
      level: 'advanced',
      language: 'javascript',
      filename: 'problem-details.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());

class Problem extends Error {
  constructor(status, type, title, detail, extra = {}) {
    super(title);
    Object.assign(this, { status, type, title, detail, extra });
  }
}
const toProblem = (err) => {
  if (err instanceof Problem) return err;
  if (err.type === 'entity.parse.failed') {
    return new Problem(400, 'https://tuc.example/problems/malformed-json', 'Malformed JSON', 'The request body is not valid JSON');
  }
  return new Problem(500, 'about:blank', 'Internal Server Error', 'Unexpected error');
};

app.post('/notes', (req, res) => {
  const errors = [];
  if (typeof req.body.title !== 'string' || req.body.title.trim() === '') errors.push({ field: 'title', message: 'is required' });
  if (req.body.tags !== undefined && !Array.isArray(req.body.tags)) errors.push({ field: 'tags', message: 'must be an array' });
  if (errors.length) {
    throw new Problem(422, 'https://tuc.example/problems/validation', 'Validation failed', \`\${errors.length} field(s) are invalid\`, { errors });
  }
  res.status(201).json({ id: 'n1', title: req.body.title });
});
app.use((err, req, res, next) => {
  const p = toProblem(err);
  res.status(p.status).type('application/problem+json')
    .json({ type: p.type, title: p.title, status: p.status, detail: p.detail, instance: req.originalUrl, ...p.extra });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/notes\`;
  for (const body of ['{"title":"REST"}', '{"title":"","tags":"api"}', '{"title":']) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    console.log(res.status, res.headers.get('content-type'));
    console.log(JSON.stringify(await res.json()));
  }
  server.close();
});`,
      output: `201 application/json; charset=utf-8
{"id":"n1","title":"REST"}
422 application/problem+json; charset=utf-8
{"type":"https://tuc.example/problems/validation","title":"Validation failed","status":422,"detail":"2 field(s) are invalid","instance":"/notes","errors":[{"field":"title","message":"is required"},{"field":"tags","message":"must be an array"}]}
400 application/problem+json; charset=utf-8
{"type":"https://tuc.example/problems/malformed-json","title":"Malformed JSON","status":400,"detail":"The request body is not valid JSON","instance":"/notes"}`,
      runnable: true,
      steps: [
        'Run with `node problem-details.js` after `npm install express`; Express 5 forwards the synchronous throw to the error handler.',
        'Every error, including the body-parser\'s malformed JSON error, leaves through one handler, so the format is always the same.',
        'The `errors` extension member lists field problems, which an Angular form can map onto its controls; 500 responses never include stack traces.',
      ],
    },
  ],
  lineByLine: [
    { code: '`res.type(\'application/problem+json\')`', note: 'Sets the RFC 9457 media type before the body is sent.' },
    { code: '`err.type === \'entity.parse.failed\'`', note: 'Recognises the JSON parser\'s own error for malformed bodies.' },
    { code: '`...p.extra`', note: 'Adds extension members such as the field error list.' },
  ],
  realWorld: [
    'TUC\'s API returns { data } envelopes for success and application/problem+json errors, so the Angular HttpClient interceptor maps every failure the same way.',
  ],
  mistakes: [
    { mistake: 'Mixing camelCase, snake_case and PascalCase in paths.', fix: 'Use lowercase kebab-case paths throughout.' },
    { mistake: 'Nesting three or four levels deep.', fix: 'Nest once and give child resources their own top-level path.' },
    { mistake: 'Returning a different error shape from each endpoint.', fix: 'Centralise errors in one handler producing problem details.' },
  ],
  bestPractices: [
    'Use plural, lowercase, kebab-case nouns.',
    'Nest at most one level deep.',
    'Return RFC 9457 problem details for every error.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you name REST resources?', answer: 'Use plural nouns for collections, identifiers for single items, lowercase kebab-case for multi-word segments, and keep verbs out of the path because the HTTP method already states the action.' },
    { level: 'beginner', question: 'When should a resource be nested under another?', answer: 'When the child only exists in the context of the parent and the parent scopes the query, such as /courses/{id}/lessons; keep it to one level and also offer direct access by the child id.' },
    { level: 'intermediate', question: 'How do you model an action like cancelling an order in REST?', answer: 'Either change state with PATCH /orders/{id} and a status field, or create a sub-resource such as POST /orders/{id}/cancellation that records who cancelled and why.' },
    { level: 'intermediate', question: 'What members does an RFC 9457 problem details object have?', answer: 'type (a URI identifying the problem kind), title, status, detail and instance, served as application/problem+json, plus any extension members such as an errors array.' },
    { level: 'advanced', question: 'Should an API wrap responses in an envelope?', answer: 'Either choice works if it is consistent; an envelope such as data and meta gives room for paging metadata, while bare resources are simpler, and mixing both styles is the real mistake.' },
    { level: 'scenario', question: 'Your mobile team complains that every endpoint reports validation errors differently. How do you fix it without breaking clients?', answer: 'Introduce a shared error middleware producing problem details, roll it out behind a new API version or with additive fields, document the format in OpenAPI and add contract tests.' },
    { level: 'production', question: 'Why return 404 for /courses/unknown/lessons instead of an empty array?', answer: 'An empty array means the course exists and has no lessons; 404 tells the client the parent resource itself is missing, which changes what the UI should show.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Names', task: 'Rename ten RPC-style endpoints of a shop API into resource-oriented paths.', expected: 'No verbs remain in paths.' },
    { level: 'intermediate', title: 'Envelope', task: 'Add data and meta envelopes to a list and detail endpoint and update the client.', expected: 'One unwrap function works for both.' },
    { level: 'advanced', title: 'Problems', task: 'Implement problem details for validation, not found and unexpected errors with tests.', expected: 'All errors use problem+json.' },
  ],
  quiz: [
    { question: 'Which path follows REST naming?', options: ['/getCourses', '/courses/angular', '/Course/Angular'], answer: 1, explanation: 'Plural lowercase nouns with an id are preferred.' },
    { question: 'What media type does RFC 9457 define?', options: ['application/error+json', 'application/problem+json', 'text/problem'], answer: 1, explanation: 'Problem details use application/problem+json.' },
    { question: 'How deep should nesting usually go?', options: ['Three levels', 'One level', 'As deep as the database'], answer: 1, explanation: 'One level keeps URLs short and flexible.' },
  ],
  diagrams: [],
};
