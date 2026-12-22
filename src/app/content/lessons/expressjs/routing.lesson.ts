import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'routing',
  title: 'Routing',
  level: 'beginner',
  minutes: 14,
  summary: 'Routing in Express 5: app.get, post, put, patch and delete, route order, app.route() for chaining, express.Router() for modular routes mounted under a prefix, dynamic route segments, optional segments and wildcards in the Express 5 path syntax.',

  definition: [
    'Express routing is the mechanism that matches an incoming request\'s method and path against registered routes, in registration order, and calls the first matching handler chain.',
  ],
  why: [
    'Every Express API is organised around routes; well-structured routers keep a growing API readable and make URL design, versioning and middleware scoping easy.',
  ],
  internals: [
    '`app.METHOD(path, ...handlers)` registers a route for one HTTP method; `app.all` matches every method.',
    'Routes are checked in the order they are registered, so a specific path like `/courses/new` must come before `/courses/:id`.',
    '`express.Router()` creates a mini-app with its own routes and middleware, mounted with `app.use(\'/api/v1/courses\', router)`; inside the router paths are relative to the mount point.',
    '`app.route(\'/courses\').get(list).post(create)` chains several methods on one path without repeating it.',
    'Express 5 path syntax: `:param` for a segment, `{/:param}` for an optional part, `*name` for a wildcard; inline regular expressions are no longer supported in path strings.',
  ],
  syntax: [
    {
      title: 'Registering routes',
      level: 'beginner',
      language: 'javascript',
      code: `app.get('/courses', listCourses);
app.post('/courses', createCourse);
app.get('/courses/:id', getCourse);
app.put('/courses/:id', replaceCourse);
app.patch('/courses/:id', updateCourse);
app.delete('/courses/:id', deleteCourse);`,
    },
  ],
  examples: [
    {
      title: 'CRUD routes on one resource',
      level: 'beginner',
      language: 'javascript',
      filename: 'courses-routes.js',
      code: `const express = require('express');

const courses = new Map([['node', { id: 'node', title: 'Node.js' }]]);
const app = express();
app.use(express.json());

app.get('/courses', (req, res) => res.json([...courses.values()]));
app.post('/courses', (req, res) => {
  courses.set(req.body.id, req.body);
  res.status(201).json(req.body);
});
app.patch('/courses/:id', (req, res) => {
  const course = courses.get(req.params.id);
  if (!course) return res.sendStatus(404);
  Object.assign(course, { title: req.body.title });
  res.json(course);
});
app.delete('/courses/:id', (req, res) => {
  res.sendStatus(courses.delete(req.params.id) ? 204 : 404);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const call = async (method, path, body) => {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    console.log(method.padEnd(6), path.padEnd(16), res.status, await res.text());
  };
  await call('POST', '/courses', { id: 'express', title: 'Express' });
  await call('PATCH', '/courses/express', { title: 'Express 5' });
  await call('DELETE', '/courses/node');
  await call('DELETE', '/courses/node');
  await call('GET', '/courses');
  server.close();
});`,
      output: `POST   /courses         201 {"id":"express","title":"Express"}
PATCH  /courses/express 200 {"id":"express","title":"Express 5"}
DELETE /courses/node    204
DELETE /courses/node    404 Not Found
GET    /courses         200 [{"id":"express","title":"Express 5"}]`,
      runnable: true,
      steps: [
        'Each HTTP method on the same path is a separate route.',
        '`res.sendStatus(404)` sets the status and sends its standard text, "Not Found", as the body.',
        'The PATCH handler copies only `title`; copying the whole body would let clients overwrite any field.',
      ],
    },
    {
      title: 'Modular routers mounted under a prefix',
      level: 'intermediate',
      language: 'javascript',
      filename: 'routers.js',
      code: `const express = require('express');

// routes/courses.js
const coursesRouter = express.Router();
coursesRouter.use((req, res, next) => { res.set('X-Router', 'courses'); next(); });   // only for this router
coursesRouter.route('/')
  .get((req, res) => res.json({ action: 'list courses' }))
  .post((req, res) => res.status(201).json({ action: 'create course' }));
coursesRouter.get('/:id', (req, res) => res.json({ action: \`get course \${req.params.id}\` }));

// routes/students.js
const studentsRouter = express.Router();
studentsRouter.get('/', (req, res) => res.json({ action: 'list students' }));

// app.js
const app = express();
app.use('/api/v1/courses', coursesRouter);
app.use('/api/v1/students', studentsRouter);

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const [method, path] of [['GET', '/api/v1/courses'], ['POST', '/api/v1/courses'], ['GET', '/api/v1/courses/node'], ['GET', '/api/v1/students']]) {
    const res = await fetch(base + path, { method });
    console.log(method, path, res.status, res.headers.get('x-router') ?? '-', await res.text());
  }
  server.close();
});`,
      output: `GET /api/v1/courses 200 courses {"action":"list courses"}
POST /api/v1/courses 201 courses {"action":"create course"}
GET /api/v1/courses/node 200 courses {"action":"get course node"}
GET /api/v1/students 200 - {"action":"list students"}`,
      runnable: true,
      steps: [
        'Inside a router, paths are relative: `/` is `/api/v1/courses` and `/:id` is `/api/v1/courses/:id` once mounted.',
        'Middleware added with `router.use` runs only for that router\'s routes, so the students responses have no X-Router header.',
        '`router.route(\'/\')` chains GET and POST without repeating the path.',
      ],
    },
    {
      title: 'Route order, optional segments and wildcards',
      level: 'advanced',
      language: 'javascript',
      filename: 'route-order.js',
      code: `const express = require('express');

const app = express();

app.get('/courses/new', (req, res) => res.send('form for a new course'));     // before :id
app.get('/courses/:id', (req, res) => res.send(\`course \${req.params.id}\`));
app.get('/courses/:id/lessons{/:lessonId}', (req, res) =>                    // optional segment
  res.send(req.params.lessonId ? \`lesson \${req.params.lessonId}\` : 'all lessons'));
app.get('/docs/*path', (req, res) => res.send(\`doc path: \${req.params.path.join('/')}\`));
app.all('/courses', (req, res) => res.status(405).set('Allow', 'GET').send('Method not allowed'));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const checks = [['GET', '/courses/new'], ['GET', '/courses/42'], ['GET', '/courses/42/lessons'],
    ['GET', '/courses/42/lessons/7'], ['GET', '/docs/express/routing/intro'], ['DELETE', '/courses']];
  for (const [method, path] of checks) {
    const res = await fetch(base + path, { method });
    console.log(method, path, '->', res.status, await res.text());
  }
  server.close();
});`,
      output: `GET /courses/new -> 200 form for a new course
GET /courses/42 -> 200 course 42
GET /courses/42/lessons -> 200 all lessons
GET /courses/42/lessons/7 -> 200 lesson 7
GET /docs/express/routing/intro -> 200 doc path: express/routing/intro
DELETE /courses -> 405 Method not allowed`,
      runnable: true,
      steps: [
        'If `/courses/:id` were registered first, `/courses/new` would match it with `id = "new"`.',
        '`{/:lessonId}` makes the last segment optional in Express 5 (Express 4 used `:lessonId?`).',
        'Express does not send 405 automatically; this example adds an `app.all` fallback, registered after the real routes, for an unsupported method.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.get(\'/courses/:id\', ...); app.get(\'/courses/search\', ...)', note: '/courses/search is captured by :id; register the static route first.' },
    { code: 'app.get(\'/files/:name(\\\\w+)\', ...)', note: 'Inline regex in paths was removed in Express 5; validate the parameter in middleware.' },
  ],
  realWorld: [
    'TUC\'s API mounts separate routers for /api/v1/auth, /api/v1/progress, /api/v1/bookmarks and /api/v1/notes, each in its own file with its own authentication middleware.',
  ],
  mistakes: [
    { mistake: 'Putting every route in app.js.', fix: 'Split routes into routers per resource and mount them.' },
    { mistake: 'Using verbs in URLs like /getCourses.', fix: 'Use nouns (/courses) and let the HTTP method describe the action.' },
  ],
  bestPractices: [
    'One router per resource or feature.',
    'Register specific paths before parameterised ones.',
    'Keep URLs as nouns and use methods for actions.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Express decide which route handles a request?', answer: 'It walks the stack of routes and middleware in registration order and runs the first route whose method and path pattern both match, continuing only if a handler calls next().' },
    { level: 'beginner', question: 'What is express.Router and why use it?', answer: 'A router is an isolated instance of middleware and routes that can be mounted at a path prefix, letting you split an API into modules, scope middleware to a feature and reuse route groups.' },
    { level: 'intermediate', question: 'What does app.route() do?', answer: 'It returns a single route object for one path on which you chain handlers for several methods, such as .get().post(), avoiding repeated path strings and typos.' },
    { level: 'intermediate', question: 'Why does route order matter for /courses/new and /courses/:id?', answer: 'Both match the path /courses/new; whichever is registered first wins, so the static path must be registered before the parameterised one or it will be treated as an id.' },
    { level: 'advanced', question: 'How are optional parameters and wildcards written in Express 5?', answer: 'Optional parts go in braces, as in /lessons{/:lessonId}, and wildcards must be named, as in /docs/*path, which provides an array of the matched segments in req.params.path.' },
    { level: 'scenario', question: 'A colleague adds router.use(authenticate) to the students router, and suddenly course routes require login too. Why might that happen?', answer: 'The middleware was added to a router mounted at a shared or root path, or app.use was used instead of router.use; scope it to the correct router or mount point so it only runs for those routes.' },
    { level: 'production', question: 'How would you organise routes for a large API with 30 resources?', answer: 'One router module per resource or feature folder, mounted under a versioned prefix such as /api/v1, with route definitions mapping to controllers and middleware for auth and validation declared per route or router.' },
  ],
  assignments: [
    { level: 'beginner', title: 'CRUD', task: 'Build GET, POST, PATCH and DELETE routes for lessons in an in-memory Map.', expected: 'Correct status for each case.' },
    { level: 'intermediate', title: 'Router', task: 'Move course and student routes into two routers mounted under /api/v1.', expected: 'Same URLs still work.' },
    { level: 'advanced', title: 'Order', task: 'Write a test showing the /courses/new versus /courses/:id ordering bug and fix it.', expected: 'Test passes after reordering.' },
  ],
  quiz: [
    { question: 'In which order does Express check routes?', options: ['Alphabetical', 'Registration order', 'Most specific first'], answer: 1, explanation: 'Express runs the first registered route that matches the method and path.' },
    { question: 'How is an optional segment written in Express 5?', options: [':id?', '{/:id}', '(:id)'], answer: 1, explanation: 'Express 5 uses braces for optional parts of a path.' },
    { question: 'What is the path / inside a router mounted at /api/v1/courses?', options: ['The site root', '/api/v1/courses', '/courses'], answer: 1, explanation: 'Router paths are relative to their mount point.' },
  ],
  diagrams: [],
};
