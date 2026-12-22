import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'route-organization',
  title: 'Route Organization',
  level: 'intermediate',
  minutes: 13,
  summary: 'Organising routes in a growing Express API: one router per resource, nested routers with mergeParams, an index router that mounts everything under /api/v1, feature-folder versus layer-folder layouts, per-router middleware and listing all registered routes.',

  definition: [
    'Route organisation is how an Express API\'s routers, route files and folders are structured and mounted so that URLs, middleware and code stay consistent as the number of endpoints grows.',
  ],
  why: [
    'A well-organised route tree makes it obvious where each endpoint lives, which middleware protects it and how URLs are versioned, avoiding duplicated paths and forgotten authentication.',
  ],
  internals: [
    'Create one router module per resource (`courses.routes.js`) and mount them all in a single `routes/index.js`.',
    'Nested resources such as `/courses/:courseId/lessons` use a child router created with `express.Router({ mergeParams: true })` so it can read the parent\'s `:courseId`.',
    'Apply middleware at the narrowest level: `router.use(authenticate)` for a protected router, or per route for single endpoints.',
    'Two common layouts: by layer (`routes/`, `controllers/`, `services/`) or by feature (`modules/courses/{routes,controller,service}.js`); feature folders scale better for large APIs.',
    'Keep public and protected routes visibly separate, so a missing authentication middleware is easy to spot in review.',
  ],
  syntax: [
    {
      title: 'Feature-folder layout',
      level: 'beginner',
      language: 'text',
      code: `src/
  app.js
  routes.js                 # mounts every module under /api/v1
  modules/
    courses/
      courses.routes.js
      courses.controller.js
      courses.service.js
      courses.repository.js
    lessons/
      lessons.routes.js     # mounted under /courses/:courseId/lessons
      ...
  middleware/
    authenticate.js`,
    },
  ],
  examples: [
    {
      title: 'An index router mounting resource routers',
      level: 'beginner',
      language: 'javascript',
      filename: 'index-router.js',
      code: `const express = require('express');

function coursesRoutes() {
  const r = express.Router();
  r.get('/', (req, res) => res.json('list courses'));
  r.get('/:courseId', (req, res) => res.json(\`course \${req.params.courseId}\`));
  return r;
}
function studentsRoutes() {
  const r = express.Router();
  r.get('/', (req, res) => res.json('list students'));
  return r;
}
function apiRouter() {
  const api = express.Router();
  api.use('/courses', coursesRoutes());
  api.use('/students', studentsRoutes());
  return api;
}

const app = express();
app.use('/api/v1', apiRouter());
app.use((req, res) => res.status(404).json(\`no route \${req.originalUrl}\`));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const p of ['/api/v1/courses', '/api/v1/courses/node', '/api/v1/students', '/courses']) {
    const res = await fetch(base + p);
    console.log(p.padEnd(21), res.status, await res.text());
  }
  server.close();
});`,
      output: `/api/v1/courses       200 "list courses"
/api/v1/courses/node  200 "course node"
/api/v1/students      200 "list students"
/courses              404 "no route /courses"`,
      runnable: true,
      steps: [
        'app.js mounts a single API router; adding a resource means adding one line in the index router.',
        'Prefixes compose: `/api/v1` + `/courses` + `/:courseId`.',
        'Paths outside the API prefix fall through to the 404 handler.',
      ],
    },
    {
      title: 'Nested routers with mergeParams',
      level: 'intermediate',
      language: 'javascript',
      filename: 'nested-routers.js',
      code: `const express = require('express');

const lessons = { node: ['events', 'streams'], express: ['routing'] };

const lessonsRouter = express.Router({ mergeParams: true });     // can see :courseId
lessonsRouter.get('/', (req, res) => res.json(lessons[req.params.courseId] ?? []));
lessonsRouter.get('/:lessonId', (req, res) => res.json({ course: req.params.courseId, lesson: req.params.lessonId }));

const withoutMerge = express.Router();
withoutMerge.get('/', (req, res) => res.json({ courseId: req.params.courseId ?? 'undefined' }));

const coursesRouter = express.Router();
coursesRouter.use('/:courseId/lessons', lessonsRouter);
coursesRouter.use('/:courseId/broken-lessons', withoutMerge);

const app = express();
app.use('/courses', coursesRouter);

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const p of ['/courses/node/lessons', '/courses/node/lessons/streams', '/courses/node/broken-lessons']) {
    const res = await fetch(base + p);
    console.log(p.padEnd(30), await res.text());
  }
  server.close();
});`,
      output: `/courses/node/lessons          ["events","streams"]
/courses/node/lessons/streams  {"course":"node","lesson":"streams"}
/courses/node/broken-lessons   {"courseId":"undefined"}`,
      runnable: true,
      steps: [
        'Without `mergeParams: true`, a child router cannot read parameters captured by its parent\'s mount path.',
        'The lessons router can be developed and tested separately and mounted wherever courses are mounted.',
        'Keep nesting shallow (one or two levels); deeper URLs are harder to use and to cache.',
      ],
    },
    {
      title: 'Separating public and protected routes',
      level: 'advanced',
      language: 'javascript',
      filename: 'protected-routes.js',
      code: `const express = require('express');

function authenticate(req, res, next) {
  if (req.get('Authorization') !== 'Bearer valid-token') return res.status(401).json({ error: 'Login required' });
  req.user = { id: 'u1' };
  next();
}

const publicApi = express.Router();
publicApi.get('/domains', (req, res) => res.json(['web', 'backend']));

const privateApi = express.Router();
privateApi.use(authenticate);                       // every route below is protected
privateApi.get('/progress', (req, res) => res.json({ user: req.user.id, completed: 12 }));
privateApi.get('/bookmarks', (req, res) => res.json({ user: req.user.id, items: [] }));

const app = express();
app.use('/api/v1', publicApi);
app.use('/api/v1', privateApi);

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1\`;
  for (const [p, token] of [['/domains'], ['/progress'], ['/progress', 'valid-token'], ['/bookmarks', 'valid-token']]) {
    const res = await fetch(base + p, { headers: token ? { Authorization: \`Bearer \${token}\` } : {} });
    console.log(p.padEnd(10), token ? 'with token' : 'no token  ', res.status, await res.text());
  }
  // list registered routes for documentation and review
  const list = (router) => router.stack.filter((l) => l.route).map((l) => \`\${Object.keys(l.route.methods)[0].toUpperCase()} \${l.route.path}\`);
  console.log('public:', list(publicApi).join(', '));
  console.log('protected:', list(privateApi).join(', '));
  server.close();
});`,
      output: `/domains   no token   200 ["web","backend"]
/progress  no token   401 {"error":"Login required"}
/progress  with token 200 {"user":"u1","completed":12}
/bookmarks with token 200 {"user":"u1","items":[]}
public: GET /domains
protected: GET /progress, GET /bookmarks`,
      runnable: true,
      steps: [
        '`privateApi.use(authenticate)` protects every route in that router, so a new endpoint cannot be added unprotected by accident.',
        'Public routes are mounted first; protected requests that do not match a public route fall through to the private router.',
        'Printing routes from `router.stack` gives a quick review list of what is public and what is protected (this relies on internals, so use it for tooling only).',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.use(\'/api\', authenticate); app.use(\'/api/auth\', authRoutes)', note: 'Authentication runs before login itself, so nobody can log in; mount public auth routes first or scope the middleware.' },
    { code: 'const lessons = express.Router(); router.use(\'/:courseId/lessons\', lessons)', note: 'Without mergeParams, req.params.courseId is undefined inside lessons.' },
  ],
  realWorld: [
    'TUC\'s `routes/index.js` mounts `/auth` (public), `/domains` and `/topics` (public, read-only) and `/progress`, `/bookmarks`, `/notes`, `/quiz-results` and `/activity` behind `authenticate`.',
  ],
  mistakes: [
    { mistake: 'Hundreds of routes in one file.', fix: 'Split by resource and mount from an index router.' },
    { mistake: 'Repeating authenticate on every single route.', fix: 'Apply it once with router.use on the protected router.' },
  ],
  bestPractices: [
    'Mount everything from one index router.',
    'Use mergeParams for nested routers.',
    'Group protected routers behind authentication explicitly.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you organise routes in a large Express API?', answer: 'One router module per resource or feature, all mounted from an index router under a versioned prefix, with controllers handling logic, and authentication middleware applied at the router level for protected groups.' },
    { level: 'beginner', question: 'What does mergeParams do in express.Router?', answer: 'It lets a child router access route parameters captured by the path at which it was mounted, such as :courseId in /courses/:courseId/lessons; without it those parameters are undefined in the child.' },
    { level: 'intermediate', question: 'What are the layer-based and feature-based folder layouts?', answer: 'Layer-based groups files by technical role (routes, controllers, services); feature-based groups everything for one domain area together (modules/courses/...), which keeps related code close as the app grows.' },
    { level: 'intermediate', question: 'How do you make sure no protected endpoint is accidentally left public?', answer: 'Put all protected routes in routers that apply authenticate with router.use, keep public routes in separate routers, review the generated route list and add tests that call each protected route without a token expecting 401.' },
    { level: 'advanced', question: 'When should you nest resources in URLs?', answer: 'When the child only exists within the parent, such as lessons of a course; limit nesting to one or two levels and expose children directly (/lessons/:id) when they have globally unique ids.' },
    { level: 'scenario', question: 'After a refactor, /api/v1/courses/node/lessons returns an empty list for every course. What is the likely cause?', answer: 'The lessons router was created without mergeParams: true, so req.params.courseId is undefined and the lookup finds nothing; recreate it with express.Router({ mergeParams: true }).' },
    { level: 'production', question: 'How would you organise routes to support both /api/v1 and /api/v2?', answer: 'Mount separate version routers that reuse the same services, share unchanged route modules between them, override only changed endpoints in v2, and keep each version\'s router in its own folder.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Index', task: 'Create routes/index.js mounting courses, students and lessons routers under /api/v1.', expected: 'All endpoints reachable.' },
    { level: 'intermediate', title: 'Nested', task: 'Implement /courses/:courseId/lessons with mergeParams and a test for the parent id.', expected: 'Test passes.' },
    { level: 'advanced', title: 'Protect', task: 'Split public and protected routers and write tests expecting 401 for protected routes.', expected: 'Tests pass.' },
  ],
  quiz: [
    { question: 'What does mergeParams: true allow?', options: ['Merging query strings', 'A child router to read parent route parameters', 'Combining two apps'], answer: 1, explanation: 'It exposes the parent\'s captured params to the child router.' },
    { question: 'Where should a resource\'s routers be mounted?', options: ['In each controller', 'From one index router', 'In server.js only'], answer: 1, explanation: 'A single index router gives one place to see all mounts.' },
    { question: 'What is a risk of applying authenticate to /api before /api/auth?', options: ['Slower requests', 'Login itself requires a token', 'CORS errors'], answer: 1, explanation: 'Login must be reachable without a token.' },
  ],
  diagrams: [],
};
