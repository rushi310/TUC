import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'express-interview-questions',
  title: 'Express.js Interview Questions',
  level: 'intermediate',
  minutes: 90,
  summary: 'Express.js interview question bank from beginner to production level: middleware and request flow, app.use versus app.get, route and query parameters, next() and error middleware, async errors in Express 5, PUT versus PATCH, authentication and authorization, security hardening and structuring a production API.',

  definition: [
    'This bank collects the Express questions asked for Node and MEAN stack roles: how middleware works, how a request moves through an application, how to handle errors and validation, and how to secure and structure a production REST API.',
  ],
  why: [
    'Express is the most used Node web framework, so interviews test it in depth; questions about middleware order, error handling and access control show whether a candidate has built real APIs or only followed tutorials.',
  ],
  internals: [
    'Request flow: middleware functions receive req, res and next and run in registration order; app.use matches path prefixes for any method, while app.get and friends match exact paths for one method; a response ends the chain, next() continues and next(err) jumps to error middleware.',
    'Express 5 changes: rejected promises from async handlers go to error middleware automatically, path syntax follows path-to-regexp 8 (named wildcards such as /*splat), req.query is read-only, and removed methods such as res.send(status) must be replaced.',
    'Production API: layered structure (routes, controllers, services, repositories), validation at the boundary, centralised error handling, helmet, CORS with an allow-list, rate limiting, request logging with correlation ids, JWT authentication and ownership checks on every resource.',
  ],
  syntax: [
    {
      title: 'Recommended middleware order',
      level: 'intermediate',
      language: 'javascript',
      code: `app.disable('x-powered-by');
app.use(helmet());                                     // security headers
app.use(cors({ origin: ['https://tuc.example'], credentials: true }));
app.use(rateLimit({ windowMs: 60_000, limit: 100 }));  // per IP
app.use(express.json({ limit: '100kb' }));             // body parsing with a size limit
app.use(requestLogger);                                // correlation id + timing
app.use('/api/v1', apiRouter);                         // routes (auth middleware inside)
app.use(notFoundHandler);                              // 404 for unmatched routes
app.use(errorHandler);                                 // (err, req, res, next) last`,
    },
  ],
  examples: [
    {
      title: 'Middleware order and request flow',
      level: 'beginner',
      language: 'javascript',
      filename: 'middleware-flow.js',
      code: `// Express 5: middleware order, app.use vs app.get, route vs query params
const express = require('express');

const app = express();
const trace = [];

app.use((req, _res, next) => { trace.push(\`use(all) \${req.method} \${req.path}\`); next(); });
app.use('/api', (req, _res, next) => { trace.push(\`use('/api') sees path \${req.path}\`); next(); });
app.use(express.json());

app.get('/api/courses/:id', (req, res) => {
  trace.push(\`get handler id=\${req.params.id} include=\${req.query.include}\`);
  res.json({ id: req.params.id, include: req.query.include ?? null });
});

app.post('/api/courses', (req, res) => {
  trace.push(\`post handler title=\${req.body.title}\`);
  res.status(201).json({ created: req.body.title });
});

// Reached only when no route above sent a response
app.use((req, res) => { trace.push('404 fallback'); res.status(404).json({ error: \`No route for \${req.method} \${req.path}\` }); });

const server = app.listen(0, async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const calls = [
    ['GET', '/api/courses/42?include=modules'],
    ['POST', '/api/courses', { title: 'Express 5' }],
    ['GET', '/health'],
  ];
  for (const [method, path, body] of calls) {
    trace.length = 0;
    const res = await fetch(base + path, {
      method,
      headers: body ? { 'content-type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    console.log(\`\${method} \${path} -> \${res.status} \${await res.text()}\`);
    for (const step of trace) console.log(\`   \${step}\`);
  }
  server.close();
});`,
      output: `GET /api/courses/42?include=modules -> 200 {"id":"42","include":"modules"}
   use(all) GET /api/courses/42
   use('/api') sees path /courses/42
   get handler id=42 include=modules
POST /api/courses -> 201 {"created":"Express 5"}
   use(all) POST /api/courses
   use('/api') sees path /courses
   post handler title=Express 5
GET /health -> 404 {"error":"No route for GET /health"}
   use(all) GET /health
   404 fallback`,
      runnable: true,
      steps: [
        'Install Express 5 with npm install express, save as middleware-flow.js and run node middleware-flow.js (Node 18 or later for the built-in fetch; written for Node 24).',
        'app.use runs for every method and path prefix, and inside app.use(\'/api\') req.path no longer includes /api; :id comes from req.params and include from req.query.',
        '/health matches no route, so the request falls through to the 404 middleware registered last.',
      ],
    },
    {
      title: 'Async errors, centralised handling and PUT versus PATCH',
      level: 'intermediate',
      language: 'javascript',
      filename: 'errors.js',
      code: `// Express 5: async errors reach the error handler automatically; PUT replaces, PATCH updates
const express = require('express');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const courses = new Map([['1', { id: '1', title: 'Node.js', fee: 40000, published: true }]]);
const app = express();
app.use(express.json());

const findCourse = async (id) => {
  await new Promise((r) => setTimeout(r, 5));       // pretend database call
  const course = courses.get(id);
  if (!course) throw new HttpError(404, \`Course \${id} not found\`);
  return course;
};

app.get('/courses/:id', async (req, res) => {        // no try/catch needed in Express 5
  res.json(await findCourse(req.params.id));
});

app.put('/courses/:id', async (req, res) => {        // PUT: full replacement
  await findCourse(req.params.id);
  const { title, fee, published } = req.body;
  if (typeof title !== 'string' || typeof fee !== 'number' || typeof published !== 'boolean') {
    throw new HttpError(400, 'PUT needs title, fee and published');
  }
  const replaced = { id: req.params.id, title, fee, published };
  courses.set(req.params.id, replaced);
  res.json(replaced);
});

app.patch('/courses/:id', async (req, res) => {      // PATCH: change only the fields sent
  const course = await findCourse(req.params.id);
  const allowed = ['title', 'fee', 'published'];
  for (const key of Object.keys(req.body)) {
    if (!allowed.includes(key)) throw new HttpError(400, \`Unknown field \${key}\`);
  }
  const updated = { ...course, ...req.body };
  courses.set(req.params.id, updated);
  res.json(updated);
});

// Centralised error handler: four arguments, registered last
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body' });
  const status = err.status ?? 500;
  const message = status === 500 ? 'Internal server error' : err.message;   // never leak internals
  res.status(status).json({ error: message });
});

const server = app.listen(0, async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const send = async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json' },
      body: typeof body === 'string' ? body : body && JSON.stringify(body),
    });
    console.log(\`\${method} \${path} \${body ? (typeof body === 'string' ? body : JSON.stringify(body)) + ' ' : ''}-> \${res.status} \${await res.text()}\`);
  };
  await send('GET', '/courses/1');
  await send('GET', '/courses/9');
  await send('PATCH', '/courses/1', { fee: 35000 });
  await send('PUT', '/courses/1', { title: 'Node.js 24' });
  await send('PUT', '/courses/1', { title: 'Node.js 24', fee: 38000, published: false });
  await send('PATCH', '/courses/1', { isAdmin: true });
  await send('PATCH', '/courses/1', '{"fee": 1,');
  server.close();
});`,
      output: `GET /courses/1 -> 200 {"id":"1","title":"Node.js","fee":40000,"published":true}
GET /courses/9 -> 404 {"error":"Course 9 not found"}
PATCH /courses/1 {"fee":35000} -> 200 {"id":"1","title":"Node.js","fee":35000,"published":true}
PUT /courses/1 {"title":"Node.js 24"} -> 400 {"error":"PUT needs title, fee and published"}
PUT /courses/1 {"title":"Node.js 24","fee":38000,"published":false} -> 200 {"id":"1","title":"Node.js 24","fee":38000,"published":false}
PATCH /courses/1 {"isAdmin":true} -> 400 {"error":"Unknown field isAdmin"}
PATCH /courses/1 {"fee": 1, -> 400 {"error":"Malformed JSON body"}`,
      runnable: true,
      steps: [
        'Install Express 5 with npm install express, save as errors.js and run node errors.js (Node 24).',
        'In Express 5 an error thrown in an async handler reaches the error middleware without try/catch; in Express 4 you needed next(err) or a wrapper.',
        'PUT replaces the whole resource and rejects incomplete bodies, PATCH changes only the fields sent and rejects unknown fields (mass assignment protection), and a malformed body gets a fixed 400 message.',
      ],
    },
    {
      title: 'Authentication and ownership checks',
      level: 'advanced',
      language: 'javascript',
      filename: 'ownership.js',
      code: `// Express 5: authentication middleware plus ownership checks that stop IDOR attacks
const express = require('express');

// Stand-in for JWT verification: maps a bearer token to a user (real code verifies a signed token)
const tokens = { 'token-asha': { id: 'u1', name: 'Asha', role: 'student' }, 'token-admin': { id: 'u9', name: 'Admin', role: 'admin' } };
const notes = [
  { id: 'n1', ownerId: 'u1', text: 'Revise closures' },
  { id: 'n2', ownerId: 'u2', text: 'Rohan private note' },
];

const authenticate = (req, res, next) => {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  const user = scheme === 'Bearer' ? tokens[token] : undefined;
  if (!user) return res.status(401).json({ error: 'Authentication required' });
  req.user = user;
  next();
};

const requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ error: 'Forbidden' });

const app = express();
app.use('/api/v1', authenticate);

// WRONG: trusts the id in the URL
app.get('/api/v1/unsafe/notes/:id', (req, res) => {
  const note = notes.find((n) => n.id === req.params.id);
  return note ? res.json(note) : res.status(404).json({ error: 'Not found' });
});

// RIGHT: the query includes the owner from the verified token; other users' notes look like 404
app.get('/api/v1/notes/:id', (req, res) => {
  const note = notes.find((n) => n.id === req.params.id && n.ownerId === req.user.id);
  return note ? res.json(note) : res.status(404).json({ error: 'Not found' });
});

app.get('/api/v1/admin/notes', requireRole('admin'), (_req, res) => res.json({ count: notes.length }));

const server = app.listen(0, async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const call = async (label, path, token) => {
    const res = await fetch(base + path, { headers: token ? { authorization: \`Bearer \${token}\` } : {} });
    console.log(\`\${label.padEnd(30)} \${res.status} \${await res.text()}\`);
  };
  await call('no token', '/api/v1/notes/n1');
  await call('Asha reads own note', '/api/v1/notes/n1', 'token-asha');
  await call('Asha changes id (unsafe)', '/api/v1/unsafe/notes/n2', 'token-asha');
  await call('Asha changes id (safe)', '/api/v1/notes/n2', 'token-asha');
  await call('Asha calls admin route', '/api/v1/admin/notes', 'token-asha');
  await call('admin calls admin route', '/api/v1/admin/notes', 'token-admin');
  server.close();
});`,
      output: `no token                       401 {"error":"Authentication required"}
Asha reads own note            200 {"id":"n1","ownerId":"u1","text":"Revise closures"}
Asha changes id (unsafe)       200 {"id":"n2","ownerId":"u2","text":"Rohan private note"}
Asha changes id (safe)         404 {"error":"Not found"}
Asha calls admin route         403 {"error":"Forbidden"}
admin calls admin route        200 {"count":2}`,
      runnable: true,
      steps: [
        'Install Express 5 with npm install express, save as ownership.js and run node ownership.js (Node 24). The token map stands in for JWT verification to keep the example self-contained.',
        'The unsafe route returns Rohan\'s note to Asha just because she changed the id; this is an insecure direct object reference (IDOR), one of the most common API vulnerabilities.',
        'The safe route filters by the owner taken from the verified token and answers 404, which also avoids confirming the note exists; roles are checked separately with requireRole.',
      ],
    },
  ],
  lineByLine: [
    { code: 'router.param(\'courseId\', loadCourse)', note: 'runs a loader whenever a route has the courseId parameter' },
    { code: 'res.status(201).location(`/api/v1/notes/${note.id}`).json(note)', note: 'a correct response for a created resource' },
    { code: 'app.use(express.json({ limit: \'100kb\' }))', note: 'parses JSON bodies and rejects oversized payloads with 413' },
  ],
  realWorld: [
    'At TUC, Express is the API framework in the MEAN path, and this platform\'s planned back end follows the same layered Express design; these questions match the Express round of MEAN stack interviews.',
  ],
  mistakes: [
    { mistake: 'Registering the error handler before the routes', fix: 'Register error middleware with four parameters after all routes and the 404 handler.' },
    { mistake: 'Calling next() after sending a response', fix: 'Return after res.json or res.send so no later middleware tries to respond again.' },
    { mistake: 'Spreading req.body directly into a database update', fix: 'Pick allowed fields explicitly so clients cannot set fields like role or ownerId.' },
  ],
  bestPractices: [
    'Register middleware in a deliberate order: security, parsing, routes, 404, errors.',
    'Validate input at the edge and check ownership on every resource.',
    'Return consistent JSON errors without internal details.',
  ],
  interview: [
    { level: 'beginner', question: 'In an interview, how would you explain Express middleware?', answer: 'A function with req, res and next that runs during request handling; it can read or change the request, end the response, or pass control on with next.' },
    { level: 'beginner', question: 'What is the difference between app.use and app.get?', answer: 'app.use mounts middleware for all HTTP methods on a path prefix, while app.get registers a handler only for GET requests on a matching path.' },
    { level: 'intermediate', question: 'What is the difference between route parameters and query parameters?', answer: 'Route parameters are part of the path, such as :id in /courses/:id, and identify a resource; query parameters follow the question mark and filter, sort or paginate.' },
    { level: 'intermediate', question: 'What does next() do and what does next(err) do?', answer: 'next() passes control to the next matching middleware; next with an error skips normal middleware and goes to the error-handling middleware with four parameters.' },
    { level: 'advanced', question: 'How do you handle errors centrally in Express?', answer: 'Throw or pass errors with a status from handlers, add a final (err, req, res, next) middleware that logs them and returns a consistent JSON shape, hiding internal details for 500 errors.' },
    { level: 'scenario', question: 'A user can read another user\'s orders by changing the id in the URL. How do you fix it?', answer: 'Always include the authenticated user\'s id from the verified token in the database query, return 404 when it does not match, and add tests that try cross-user access on every route.' },
    { level: 'production', question: 'Your API is hit by thousands of login attempts from bots. What do you add?', answer: 'Rate limiting per IP and per account, progressive delays or temporary lockout, generic error messages, logging and alerts, and optionally CAPTCHA after repeated failures.' },
    { level: 'advanced', question: 'In an interview, how would you compare PUT and PATCH, including idempotency?', answer: 'PUT replaces the entire resource with the representation sent and is idempotent, while PATCH applies a partial update to only the fields provided.' },
    { level: 'advanced', question: 'What changed in Express 5 that matters for error handling?', answer: 'Rejected promises from async route handlers and middleware are forwarded to error handlers automatically, so async code no longer needs wrappers like express-async-handler.' },
    { level: 'production', question: 'How would you structure a large Express API?', answer: 'Split into routers per resource, thin controllers that parse input, services with business rules, repositories for data access, shared middleware for auth and validation, and configuration loaded once at startup.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Middleware lab', task: 'Build logging, request id, authentication and validation middleware, and prove their order with tests.', expected: 'Supertest cases show the correct status for missing tokens, invalid bodies and successful requests.' },
    { level: 'intermediate', title: 'Secure notes API', task: 'Build CRUD endpoints for notes with JWT auth, ownership checks, field allow-lists and rate limiting.', expected: 'Automated tests confirm a user can never read, update or delete another user\'s note.' },
    { level: 'advanced', title: 'Error contract', task: 'Design a single JSON error format and implement it for validation, not found, conflict and server errors.', expected: 'Every error response in the API matches the documented shape, checked by tests.' },
  ],
  quiz: [
    { question: 'In Express, which middleware signature handles errors?', options: ['(req, res)', '(req, res, next)', '(err, req, res, next)', '(err, next)'], answer: 2, explanation: 'Express identifies error middleware by its four parameters.' },
    { question: 'Inside app.use(\'/api\', fn), what is req.path for a request to /api/courses?', options: ['/api/courses', '/courses', '/api', 'courses'], answer: 1, explanation: 'The mount path is stripped from req.path inside mounted middleware.' },
    { question: 'Which response is best when a user requests another user\'s note by id?', options: ['200 with the note', '404 Not Found', '500 Internal Server Error', '302 redirect to login'], answer: 1, explanation: 'Returning 404 hides whether the record exists and prevents leaking other users\' data.' },
  ],
  diagrams: ['express-middleware', 'jwt-auth'],
};
