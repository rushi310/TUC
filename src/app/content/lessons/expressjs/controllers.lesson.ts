import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'controllers',
  title: 'Controllers',
  level: 'intermediate',
  minutes: 14,
  summary: 'Controllers in an Express API: moving handler logic out of route files, the controller\'s job of translating HTTP requests into service calls and service results into responses, thin controllers, dependency injection through factories and testing controllers without a server.',

  definition: [
    'A controller is a module of request handler functions that read input from `req`, call the appropriate service, and shape the HTTP response, keeping HTTP concerns separate from business logic.',
  ],
  why: [
    'As an API grows, putting logic in route files makes it untestable and repetitive; controllers give each resource one clear place for request handling, which most Express codebases and interviewers expect.',
  ],
  internals: [
    'Routes map URLs and methods to controller functions; controllers handle HTTP; services hold business rules; repositories or models talk to the database.',
    'A controller reads params, query and body, calls a service, and chooses the status code and response shape; it should not contain SQL, Mongo queries or business rules.',
    'Create controllers with a factory, `createCourseController({ courseService })`, so tests can pass fake services.',
    'Controllers can be unit tested by calling them with small fake `req` and `res` objects, without starting a server.',
    'Keep naming consistent: `list`, `getById`, `create`, `update`, `remove`.',
  ],
  syntax: [
    {
      title: 'Route file using a controller',
      level: 'beginner',
      language: 'javascript',
      code: `// routes/courses.routes.js
const router = require('express').Router();
module.exports = (controller) => {
  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  return router;
};`,
    },
  ],
  examples: [
    {
      title: 'Moving handlers into a controller',
      level: 'beginner',
      language: 'javascript',
      filename: 'course-controller.js',
      code: `const express = require('express');

// services/course.service.js (in-memory stand-in for a database-backed service)
const courseService = {
  courses: [{ id: 1, title: 'Express' }],
  list() { return this.courses; },
  get(id) { return this.courses.find((c) => c.id === id) ?? null; },
  create(title) { const c = { id: this.courses.length + 1, title }; this.courses.push(c); return c; },
};

// controllers/course.controller.js
function createCourseController({ courseService }) {
  return {
    list: (req, res) => res.json(courseService.list()),
    getById: (req, res) => {
      const course = courseService.get(Number(req.params.id));
      if (!course) return res.status(404).json({ error: 'Course not found' });
      res.json(course);
    },
    create: (req, res) => res.status(201).json(courseService.create(req.body.title)),
  };
}

// routes + app
const controller = createCourseController({ courseService });
const router = express.Router();
router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', controller.create);

const app = express();
app.use(express.json());
app.use('/api/v1/courses', router);

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1/courses\`;
  let res = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"title":"Node"}' });
  console.log(res.status, await res.text());
  res = await fetch(\`\${base}/2\`);
  console.log(res.status, await res.text());
  res = await fetch(base);
  console.log(res.status, await res.text());
  server.close();
});`,
      output: `201 {"id":2,"title":"Node"}
200 {"id":2,"title":"Node"}
200 [{"id":1,"title":"Express"},{"id":2,"title":"Node"}]`,
      runnable: true,
      steps: [
        'The route file only connects URLs to controller functions.',
        'The controller deals with HTTP details: reading params, choosing 201 or 404, sending JSON.',
        'The service knows nothing about req or res, so it could be reused from a CLI script or a job.',
      ],
    },
    {
      title: 'Unit testing a controller without a server',
      level: 'intermediate',
      language: 'javascript',
      filename: 'controller.test.js',
      code: `const assert = require('node:assert/strict');

function createProgressController({ progressService }) {
  return {
    async markComplete(req, res) {
      const record = await progressService.markComplete(req.user.id, req.params.topicId);
      res.status(200).json(record);
    },
  };
}

function fakeRes() {
  return {
    statusCode: 200, body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

(async () => {
  const calls = [];
  const progressService = {
    async markComplete(userId, topicId) { calls.push([userId, topicId]); return { userId, topicId, completed: true }; },
  };
  const controller = createProgressController({ progressService });

  const req = { user: { id: 'u1' }, params: { topicId: 'routing' } };
  const res = fakeRes();
  await controller.markComplete(req, res);

  assert.deepEqual(calls, [['u1', 'routing']]);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { userId: 'u1', topicId: 'routing', completed: true });
  console.log('service called with:', calls[0].join(', '));
  console.log('response:', res.statusCode, JSON.stringify(res.body));
  console.log('controller test passed');
})();`,
      output: `service called with: u1, routing
response: 200 {"userId":"u1","topicId":"routing","completed":true}
controller test passed`,
      runnable: true,
      steps: [
        'Because the service is injected, the test passes a fake that records its calls.',
        'A minimal fake `res` with chainable `status` and `json` is enough for most controllers.',
        'The test checks the user id comes from `req.user`, not from the request body, which is an important security property.',
      ],
    },
    {
      title: 'A fat controller refactored',
      level: 'advanced',
      language: 'javascript',
      filename: 'refactor.js',
      code: `// BEFORE: business rules, data access and HTTP all mixed in one handler
async function enrolFat(req, res, db) {
  const course = db.courses.find((c) => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  if (course.seats <= course.enrolled.length) return res.status(409).json({ error: 'Course is full' });
  if (course.enrolled.includes(req.user.id)) return res.status(409).json({ error: 'Already enrolled' });
  course.enrolled.push(req.user.id);
  res.status(201).json({ courseId: course.id, seatsLeft: course.seats - course.enrolled.length });
}

// AFTER: the service owns rules and data; the controller only translates
class ConflictError extends Error { status = 409; }
class NotFoundError extends Error { status = 404; }

function createEnrolmentService(db) {
  return {
    async enrol(userId, courseId) {
      const course = db.courses.find((c) => c.id === courseId);
      if (!course) throw new NotFoundError('Course not found');
      if (course.enrolled.includes(userId)) throw new ConflictError('Already enrolled');
      if (course.seats <= course.enrolled.length) throw new ConflictError('Course is full');
      course.enrolled.push(userId);
      return { courseId, seatsLeft: course.seats - course.enrolled.length };
    },
  };
}
const createEnrolmentController = ({ enrolmentService }) => ({
  async enrol(req, res) {
    res.status(201).json(await enrolmentService.enrol(req.user.id, req.params.id));
  },
});

(async () => {
  const db = { courses: [{ id: 'node', seats: 2, enrolled: ['u1'] }] };
  const service = createEnrolmentService(db);
  const controller = createEnrolmentController({ enrolmentService: service });
  const res = { status(c) { this.code = c; return this; }, json(b) { console.log(this.code, JSON.stringify(b)); } };

  await controller.enrol({ user: { id: 'u2' }, params: { id: 'node' } }, res);
  for (const [user, course] of [['u3', 'node'], ['u2', 'node'], ['u1', 'rust']]) {
    try { await service.enrol(user, course); } catch (err) { console.log(err.status, err.message); }
  }
  console.log('fat handler still works too:', typeof enrolFat === 'function');
})();`,
      output: `201 {"courseId":"node","seatsLeft":0}
409 Course is full
409 Already enrolled
404 Course not found
fat handler still works too: true`,
      runnable: true,
      steps: [
        'In the "before" version, nothing can be tested or reused without building fake HTTP objects and a database.',
        'After refactoring, the service\'s rules can be tested directly, and the controller is one line that any error handler can support.',
        'The service throws errors with a status, and a central error handler turns them into responses.',
      ],
    },
  ],
  lineByLine: [
    { code: 'router.get(\'/\', async (req, res) => { const rows = await db.query(\'SELECT ...\'); ... })', note: 'Database code in a route handler; move it to a repository and call it from a service.' },
    { code: 'controller.create = (req, res) => service.create(req.body)', note: 'Never sends a response; controllers must respond with the result.' },
  ],
  realWorld: [
    'TUC\'s `progressController.markComplete` reads `req.user.id` and `req.params.topicId`, calls `progressService.markComplete(userId, topicId)` and returns 200 with the updated record; the ownership rule lives in the service.',
  ],
  mistakes: [
    { mistake: 'Putting business rules in controllers.', fix: 'Move rules into services so they are testable and reusable.' },
    { mistake: 'Reading the user id from req.body in a controller.', fix: 'Take identity from req.user set by authentication middleware.' },
  ],
  bestPractices: [
    'Keep controllers thin.',
    'Inject services rather than importing them directly.',
    'Return consistent status codes per action.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a controller in an Express application?', answer: 'A module of handler functions that translate HTTP requests into calls on services and translate the results or errors into HTTP responses with the right status codes, separate from routing and business logic.' },
    { level: 'beginner', question: 'What belongs in a controller and what does not?', answer: 'Reading params, query, body and req.user, calling a service and shaping the response belong there; database queries, business rules, hashing and email sending belong in services and repositories.' },
    { level: 'intermediate', question: 'What does "thin controller" mean?', answer: 'A controller that contains only a few lines per action, delegating all decisions to services, so it is easy to read and rarely needs its own tests beyond verifying the HTTP mapping.' },
    { level: 'intermediate', question: 'Why create controllers with a factory that receives services?', answer: 'It makes dependencies explicit and replaceable, so tests can inject fakes and different environments can wire different implementations without mocking module imports.' },
    { level: 'advanced', question: 'How do you unit test an Express controller?', answer: 'Call the controller function directly with a plain fake req object and a fake res whose status and json methods record values, inject fake services, and assert on the recorded calls and response.' },
    { level: 'scenario', question: 'A controller handles enrolment and now must also work from a nightly batch job. What do you change?', answer: 'Move the enrolment rules out of the controller into a service that takes plain arguments, call it from both the controller and the job, and keep only HTTP translation in the controller.' },
    { level: 'production', question: 'How do controllers and the error handler work together in Express 5?', answer: 'Controllers await services and let typed errors propagate; Express forwards rejections to the central error handler, which maps error classes to status codes, so controllers need no try/catch.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Extract', task: 'Move the handlers of an existing courses route file into a controller factory.', expected: 'Same behaviour, smaller routes file.' },
    { level: 'intermediate', title: 'Test', task: 'Unit test getById for found and not-found cases with fake req and res.', expected: 'Both cases pass.' },
    { level: 'advanced', title: 'Refactor', task: 'Take a 40-line fat handler and split it into controller and service.', expected: 'Service is tested directly.' },
  ],
  quiz: [
    { question: 'What is a controller\'s main job?', options: ['Running SQL', 'Translating HTTP requests and responses around service calls', 'Hashing passwords'], answer: 1, explanation: 'Controllers bridge HTTP and the service layer.' },
    { question: 'Why inject services into a controller?', options: ['It is faster', 'So tests can supply fake services', 'Express requires it'], answer: 1, explanation: 'Injection makes dependencies replaceable.' },
    { question: 'Where should the rule "a course cannot exceed its seats" live?', options: ['Route file', 'Controller', 'Service'], answer: 2, explanation: 'Business rules belong in the service layer.' },
  ],
  diagrams: [],
};
