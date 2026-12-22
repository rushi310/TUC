import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'rest-api-architecture',
  title: 'REST API Architecture',
  level: 'intermediate',
  minutes: 16,
  summary: 'Designing a layered REST API with Express 5: resource-oriented URLs, the routes → controllers → services → repositories layers, consistent JSON envelopes and error formats, correct status codes, statelessness, and wiring all layers together in a composition root.',

  definition: [
    'REST API architecture in Express is the combination of resource-oriented URL and HTTP method design with a layered code structure in which each layer has one responsibility and depends only on the layer beneath it.',
  ],
  why: [
    'Interviewers and teams expect APIs that are predictable for clients and maintainable for developers; a clear architecture lets new endpoints follow a pattern instead of reinventing structure each time.',
  ],
  internals: [
    'URLs name resources with plural nouns (`/courses`, `/courses/:id/lessons`); methods express actions: GET reads, POST creates, PUT replaces, PATCH updates partly, DELETE removes.',
    'Layers: routes (URL to handler), middleware (auth, validation), controllers (HTTP translation), services (business rules), repositories (database).',
    'Use status codes consistently: 200 OK, 201 Created with Location, 204 No Content, 400 malformed, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 422 validation, 500 server error.',
    'Keep the server stateless: every request carries its own authentication, so any instance can serve it and the API scales horizontally.',
    'A composition root (often `app.js`) creates repositories, services and controllers once and wires them together, which makes swapping implementations in tests easy.',
  ],
  syntax: [
    {
      title: 'Resource URL design',
      level: 'beginner',
      language: 'text',
      code: `GET    /api/v1/courses                    list courses (filter, sort, paginate with query)
POST   /api/v1/courses                    create a course           -> 201 + Location
GET    /api/v1/courses/:id                one course                -> 200 or 404
PATCH  /api/v1/courses/:id                partial update            -> 200
DELETE /api/v1/courses/:id                remove                    -> 204
GET    /api/v1/courses/:id/lessons        lessons of a course
POST   /api/v1/courses/:id/enrolments     enrol the current user    -> 201 or 409`,
    },
  ],
  examples: [
    {
      title: 'All four layers in one file',
      level: 'beginner',
      language: 'javascript',
      filename: 'layers.js',
      code: `const express = require('express');

// repository: data access only
const courseRepository = {
  rows: [{ id: 'node', title: 'Node.js', published: true }, { id: 'draft', title: 'Draft', published: false }],
  async findPublished() { return this.rows.filter((r) => r.published); },
  async findById(id) { return this.rows.find((r) => r.id === id) ?? null; },
};

// service: business rules
const courseService = {
  async listPublic() { return courseRepository.findPublished(); },
  async getPublic(id) {
    const course = await courseRepository.findById(id);
    if (!course || !course.published) throw Object.assign(new Error('Course not found'), { status: 404 });
    return course;
  },
};

// controller: HTTP translation
const courseController = {
  list: async (req, res) => res.json({ data: await courseService.listPublic() }),
  get: async (req, res) => res.json({ data: await courseService.getPublic(req.params.id) }),
};

// routes + app
const router = express.Router();
router.get('/', courseController.list);
router.get('/:id', courseController.get);
const app = express();
app.use('/api/v1/courses', router);
app.use((err, req, res, next) => res.status(err.status ?? 500).json({ error: { message: err.message } }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1/courses\`;
  for (const p of ['', '/node', '/draft']) {
    const res = await fetch(base + p);
    console.log(\`GET /courses\${p}\`.padEnd(19), res.status, await res.text());
  }
  server.close();
});`,
      output: `GET /courses        200 {"data":[{"id":"node","title":"Node.js","published":true}]}
GET /courses/node   200 {"data":{"id":"node","title":"Node.js","published":true}}
GET /courses/draft  404 {"error":{"message":"Course not found"}}`,
      runnable: true,
      steps: [
        'Each layer calls only the one below it: routes → controller → service → repository.',
        'The "unpublished courses are hidden" rule lives in the service, so every caller respects it.',
        'Successful responses use a `data` envelope and failures an `error` envelope, so clients parse them the same way.',
      ],
    },
    {
      title: 'A composition root that wires dependencies',
      level: 'intermediate',
      language: 'javascript',
      filename: 'composition-root.js',
      code: `const express = require('express');

function createCourseRepository(seed) {
  const rows = [...seed];
  return { async all() { return rows; }, async add(c) { rows.push(c); return c; } };
}
function createCourseService({ courseRepository, clock }) {
  return {
    list: () => courseRepository.all(),
    async create(title) {
      if (!title || title.length < 3) throw Object.assign(new Error('title must have at least 3 characters'), { status: 422 });
      return courseRepository.add({ id: title.toLowerCase().replace(/\\W+/g, '-'), title, createdAt: clock().toISOString() });
    },
  };
}
function createCourseController({ courseService }) {
  return {
    list: async (req, res) => res.json({ data: await courseService.list() }),
    create: async (req, res) => {
      const course = await courseService.create(req.body?.title);
      res.status(201).location(\`/api/v1/courses/\${course.id}\`).json({ data: course });
    },
  };
}
function createApp({ seed = [], clock = () => new Date() } = {}) {
  const courseRepository = createCourseRepository(seed);
  const courseService = createCourseService({ courseRepository, clock });
  const controller = createCourseController({ courseService });

  const app = express();
  app.use(express.json());
  const courses = express.Router();
  courses.get('/', controller.list);
  courses.post('/', controller.create);
  app.use('/api/v1/courses', courses);
  app.use((err, req, res, next) => res.status(err.status ?? 500).json({ error: { message: err.message } }));
  return app;
}

// a test builds the app with a fixed clock and its own seed data
const app = createApp({ seed: [], clock: () => new Date('2026-01-15T10:00:00Z') });
const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1/courses\`;
  const post = (title) => fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
  let res = await post('Express APIs');
  console.log(res.status, res.headers.get('location'), await res.text());
  res = await post('JS');
  console.log(res.status, await res.text());
  res = await fetch(base);
  console.log(res.status, await res.text());
  server.close();
});`,
      output: `201 /api/v1/courses/express-apis {"data":{"id":"express-apis","title":"Express APIs","createdAt":"2026-01-15T10:00:00.000Z"}}
422 {"error":{"message":"title must have at least 3 characters"}}
200 {"data":[{"id":"express-apis","title":"Express APIs","createdAt":"2026-01-15T10:00:00.000Z"}]}`,
      runnable: true,
      steps: [
        '`createApp` is the only place that knows how pieces are connected; every other module receives what it needs.',
        'Tests call `createApp` with their own seed and clock, so results are deterministic and isolated.',
        'In production, `server.js` would pass a Mongo-backed repository instead of the in-memory one.',
      ],
    },
    {
      title: 'Statelessness and horizontal scaling',
      level: 'advanced',
      language: 'javascript',
      filename: 'stateless.js',
      code: `const express = require('express');
const { createHmac } = require('node:crypto');

const SECRET = 'demo-secret-from-config';
const sign = (userId) => \`\${userId}.\${createHmac('sha256', SECRET).update(userId).digest('base64url')}\`;
const verify = (token) => {
  const [userId, mac] = String(token).split('.');
  return mac && sign(userId) === token ? userId : null;
};

// two independent instances, as if behind a load balancer; no shared memory
function createInstance(name, statefulSessions) {
  const app = express();
  app.get('/me', (req, res) => {
    const token = req.get('Authorization')?.replace('Bearer ', '');
    const user = statefulSessions ? statefulSessions.get(token) : verify(token);
    if (!user) return res.status(401).json({ instance: name, error: 'not authenticated' });
    res.json({ instance: name, user });
  });
  return app;
}

async function call(app, token) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/me\`, { headers: { Authorization: \`Bearer \${token}\` } });
  const text = \`\${res.status} \${await res.text()}\`;
  server.close();
  return text;
}

(async () => {
  // stateful: the session exists only in instance A's memory
  const sessionsA = new Map([['session-123', 'asha']]);
  console.log('stateful  A:', await call(createInstance('A', sessionsA), 'session-123'));
  console.log('stateful  B:', await call(createInstance('B', new Map()), 'session-123'));
  // stateless: a signed token can be verified by any instance
  const token = sign('asha');
  console.log('stateless A:', await call(createInstance('A'), token));
  console.log('stateless B:', await call(createInstance('B'), token));
})();`,
      output: `stateful  A: 200 {"instance":"A","user":"asha"}
stateful  B: 401 {"instance":"B","error":"not authenticated"}
stateless A: 200 {"instance":"A","user":"asha"}
stateless B: 200 {"instance":"B","user":"asha"}`,
      runnable: true,
      steps: [
        'Sessions stored in one process\'s memory break as soon as a load balancer sends the next request to another instance.',
        'A signed token carries the identity with each request, so any instance can verify it with the shared secret.',
        'In practice use a real JWT library (next lessons) or a shared session store such as Redis rather than hand-rolled tokens.',
      ],
    },
  ],
  lineByLine: [
    { code: 'POST /api/v1/createCourse', note: 'An action in the URL; use POST /api/v1/courses.' },
    { code: 'res.status(200).json({ error: \'Not found\' })', note: 'Errors with 200 break clients and caches; use the correct 4xx or 5xx status.' },
  ],
  realWorld: [
    'TUC\'s backend wires `createApp({ db, config })`: it builds the Mongo repositories, then the services, controllers and routers, and mounts them under /api/v1 with one error handler and one response format.',
  ],
  mistakes: [
    { mistake: 'Storing user sessions in process memory on a scaled API.', fix: 'Use stateless tokens or a shared store such as Redis.' },
    { mistake: 'Each endpoint inventing its own response format.', fix: 'Define one success and one error envelope.' },
  ],
  bestPractices: [
    'Design URLs around resources, not actions.',
    'Keep each layer responsible for one concern.',
    'Return the same error shape everywhere.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main principles of a REST API?', answer: 'Resources identified by URLs, standard HTTP methods with defined semantics, representations such as JSON, stateless requests that carry all needed context, meaningful status codes and cacheable responses where appropriate.' },
    { level: 'beginner', question: 'Describe a typical layered Express architecture.', answer: 'Routes map URLs to controllers, middleware handles cross-cutting concerns, controllers translate HTTP, services hold business rules and repositories access the database; each layer depends only on the one beneath it.' },
    { level: 'intermediate', question: 'Which status codes should a REST API use for create, delete and validation failure?', answer: '201 Created with a Location header for successful creation, 204 No Content for successful deletion without a body, and 422 or 400 with field details for validation failures.' },
    { level: 'intermediate', question: 'What does "stateless" mean for a REST API and why does it matter?', answer: 'The server keeps no client session between requests; each request includes credentials and context, so any instance can handle it, enabling horizontal scaling, simpler failover and caching.' },
    { level: 'advanced', question: 'What is a composition root?', answer: 'The single place, often createApp, where concrete implementations are created and injected into each other, so the rest of the code depends on interfaces and tests can wire fakes instead.' },
    { level: 'scenario', question: 'A mobile team complains that your API returns errors in five different formats. How do you fix it?', answer: 'Define a single error envelope with code, message and details, throw typed errors from services, translate all of them, including parser and 404 errors, in one central handler and document the format in OpenAPI.' },
    { level: 'production', question: 'When might you deliberately break REST conventions in an Express API?', answer: 'For operations that are not natural resources, such as POST /reports/:id/regenerate or a search with a complex body, or for performance like batch endpoints, documenting them clearly and keeping them consistent.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Design', task: 'Design URLs and status codes for a TUC bookmarks API and write them in a table.', expected: 'Table reviewed.' },
    { level: 'intermediate', title: 'Layers', task: 'Implement courses with all four layers and an in-memory repository.', expected: 'Endpoints pass manual tests.' },
    { level: 'advanced', title: 'Root', task: 'Add createApp({ repositories, clock }) and write one test using fake repositories.', expected: 'Test passes.' },
  ],
  quiz: [
    { question: 'Which URL is RESTful for creating a course?', options: ['POST /createCourse', 'POST /courses', 'GET /courses/create'], answer: 1, explanation: 'Use a plural noun and let POST express creation.' },
    { question: 'What should a successful create return?', options: ['200 with no body', '201 with the resource and a Location header', '204'], answer: 1, explanation: '201 Created and Location tell the client where the new resource lives.' },
    { question: 'Why keep the API stateless?', options: ['It removes the need for HTTPS', 'Any instance can handle any request', 'It removes authentication'], answer: 1, explanation: 'Stateless requests allow horizontal scaling.' },
  ],
  diagrams: [],
};
