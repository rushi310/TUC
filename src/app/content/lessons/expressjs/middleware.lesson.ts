import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'middleware',
  title: 'Express Middleware',
  level: 'intermediate',
  minutes: 45,
  summary:
    'Middleware functions form the request pipeline of every Express app: parsing, logging, security, authentication, validation, routing and centralized error handling.',

  definition: [
    'In Express, middleware is a function with the signature `(req, res, next)` that runs during the request–response cycle. It can read or modify `req` and `res`, end the cycle by sending a response, or pass control to the next middleware by calling `next()`.',
    'Error-handling middleware has four parameters, `(err, req, res, next)`. Express calls it when any earlier middleware calls `next(err)` or throws (including rejected promises in Express 5).',
  ],
  why: [
    'Every API needs the same cross-cutting steps for many routes: parse JSON, add security headers, enable CORS, log requests, authenticate users, validate input, handle errors. Writing these inside each route handler would duplicate code and make it easy to forget a check.',
    'Middleware lets you compose these concerns as small, reusable, ordered steps. Applying `authenticate` to a router protects every route in it; one error handler gives every endpoint the same error format. This is also how most of the Express ecosystem works — `cors`, `helmet`, `morgan`, `multer` and `express-rate-limit` are all middleware.',
  ],
  internals: [
    'An Express application keeps an ordered stack of layers. `app.use(fn)` and `router.use(fn)` add middleware that matches any HTTP method for a path prefix (default `/`); `app.get(path, ...handlers)` adds route handlers that match a method and an exact path pattern. Order of registration is order of execution.',
    'For each request Express walks the stack. For each matching layer it calls the function and passes a `next` callback. Calling `next()` continues to the next matching layer; calling `next("route")` skips the remaining handlers of the current route; calling `next(err)` switches to error mode, where only four-argument middleware is invoked. Sending a response (`res.json`, `res.send`, `res.end`) finishes the cycle; if neither happens, the request hangs until the client times out.',
    'Express 5 (the current major version) forwards rejected promises from async middleware and handlers to the error pipeline automatically, so `async (req, res) => { throw new NotFoundError() }` reaches the error handler without a try/catch. In Express 4 you had to call `next(err)` yourself or use a wrapper.',
    'Router-level middleware (`router.use`) only runs for requests that reach that router, so you can scope authentication or validation to a feature such as `/api/v1/students`.',
  ],
  syntax: [
    {
      title: 'Middleware forms',
      level: 'beginner',
      language: 'javascript',
      code: `// Application-level: every request
app.use(express.json());

// Path-scoped
app.use('/api', apiLimiter);

// Route-level: several handlers for one route
app.get('/students/:id', authenticate, authorize('admin', 'faculty'), getStudent);

// Router-level
const router = express.Router();
router.use(authenticate);
app.use('/api/v1/students', router);

// Custom middleware
function requestLogger(req, res, next) {
  console.log(req.method, req.originalUrl);
  next();
}

// Error-handling middleware: 4 parameters, registered last
app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ message: err.message });
});`,
    },
  ],
  examples: [
    {
      title: 'Logger middleware and execution order',
      level: 'beginner',
      language: 'javascript',
      filename: 'app.js',
      code: `import express from 'express';

const app = express();

app.use((req, res, next) => {
  console.log('1. first middleware');
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(\`4. \${req.method} \${req.originalUrl} → \${res.statusCode} in \${Date.now() - start}ms\`);
  });
  console.log('2. logger registered');
  next();
});

app.get('/hello', (req, res) => {
  console.log('3. route handler');
  res.json({ message: 'Hello from Express' });
});

app.listen(3000, () => console.log('Listening on 3000'));
// curl http://localhost:3000/hello`,
      output: `Listening on 3000
1. first middleware
2. logger registered
3. route handler
4. GET /hello → 200 in 2ms`,
      steps: [
        'Middleware runs in the order it was registered with `app.use`.',
        'The logger cannot know the status code yet, so it subscribes to the response’s `finish` event and calls `next()`.',
        'The route handler sends JSON, which ends the request; the `finish` event then fires and the log line is written.',
      ],
    },
    {
      title: 'Authentication, authorization and validation middleware',
      level: 'intermediate',
      language: 'javascript',
      filename: 'middleware/auth.js',
      code: `import jwt from 'jsonwebtoken';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function authenticate(req, res, next) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Missing bearer token'));
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(new HttpError(401, 'Invalid or expired token'));
  }
}

export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(new HttpError(403, 'Forbidden'));

export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body); // e.g. a zod schema
  if (!result.success) {
    return res.status(422).json({ message: 'Validation failed', errors: result.error.issues });
  }
  req.body = result.data;
  next();
};

// routes/students.js
// router.post('/', authenticate, authorize('admin'), validate(createStudentSchema), createStudent);`,
      steps: [
        '`authenticate` reads the `Authorization` header, verifies the JWT and attaches `req.user` for later middleware.',
        'Failures call `next(err)` so the centralized error handler formats every 401 the same way.',
        '`authorize` is a middleware factory: calling `authorize("admin")` returns a middleware configured with allowed roles.',
        '`validate(schema)` rejects bad input with 422 before the controller runs and replaces `req.body` with the parsed, typed data.',
      ],
    },
    {
      title: 'Production pipeline with centralized error handling (Express 5)',
      level: 'advanced',
      language: 'javascript',
      filename: 'server.js',
      code: `import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { authenticate, HttpError } from './middleware/auth.js';
import { studentRouter } from './routes/students.js';

const app = express();

// 1. Security and parsing (order matters)
app.use(helmet());
app.use(cors({ origin: ['https://app.example.com'], credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use('/api/', rateLimit({ windowMs: 60_000, limit: 100 }));

// 2. Public routes
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// 3. Protected feature router
app.use('/api/v1/students', authenticate, studentRouter);

// 4. 404 for unmatched routes
app.use((req, res, next) => next(new HttpError(404, \`Route \${req.method} \${req.originalUrl} not found\`)));

// 5. Centralized error handler — registered last, four parameters
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err); // log details server-side only
  res.status(status).json({
    status,
    message: status >= 500 ? 'Internal server error' : err.message,
  });
});

app.listen(process.env.PORT ?? 3000);

// routes/students.js — async handler, no try/catch needed in Express 5:
// studentRouter.get('/:id', async (req, res) => {
//   const student = await Student.findById(req.params.id).lean();
//   if (!student) throw new HttpError(404, 'Student not found');
//   res.json(student);
// });`,
      output: `GET /health                        → 200 {"status":"ok"}
GET /api/v1/students/42 (no token) → 401 {"status":401,"message":"Missing bearer token"}
GET /api/v1/students/999 (valid)   → 404 {"status":404,"message":"Student not found"}
GET /api/v1/nope                   → 404 {"status":404,"message":"Route GET /api/v1/nope not found"}`,
      steps: [
        'Security headers, CORS and body parsing run first for every request.',
        'The rate limiter applies only to paths under `/api/`.',
        '`authenticate` is attached at mount time, so every student route is protected.',
        'An async handler that throws is forwarded to the error handler automatically in Express 5.',
        'Unmatched routes fall through to the 404 middleware, which creates an error for the same handler.',
        'The error handler hides internal details for 5xx errors while returning helpful messages for 4xx errors.',
      ],
    },
  ],
  lineByLine: [
    { code: 'function requestLogger(req, res, next) { …; next(); }', note: 'A middleware must either call `next()` or send a response; otherwise the request hangs.' },
    { code: "res.on('finish', () => { … })", note: 'Runs after the response is sent, which is when the status code and duration are known.' },
    { code: 'export const authorize = (...roles) => (req, res, next) => …', note: 'A middleware factory: configuration in the outer function, the actual middleware returned.' },
    { code: 'app.use((err, req, res, next) => { … })', note: 'Exactly four parameters mark error middleware; register it after all routes.' },
  ],
  realWorld: [
    'A typical production Express app registers: helmet → cors → compression → body parsers → request id/logger (pino-http) → rate limiter → routers (with authenticate/authorize/validate per route) → 404 → error handler.',
    'Multer is middleware for multipart uploads (`upload.single("avatar")`), placed only on the routes that accept files.',
    'The TUC backend curriculum’s Week 2 practicals — logger, request validation and API authentication middleware — are exactly the building blocks shown in the examples above.',
  ],
  mistakes: [
    { mistake: 'Forgetting to call `next()` or send a response.', fix: 'Every code path must call `next()`, `next(err)` or send a response.' },
    { mistake: 'Registering `express.json()` after the routes.', fix: 'Parsers must run before handlers that read `req.body`.' },
    { mistake: 'Writing the error handler with three parameters.', fix: 'Express recognises error middleware only by its four-parameter signature.' },
    { mistake: 'Calling `next()` after sending a response, causing "Cannot set headers after they are sent".', fix: 'Use `return res.json(…)` or `return next(err)` so execution stops.' },
    { mistake: 'Leaking stack traces and internal messages to clients.', fix: 'Log details server-side and return a generic message for 5xx errors.' },
  ],
  bestPractices: [
    'Keep each middleware focused on one concern.',
    'Order: security → parsing → logging → rate limiting → routes → 404 → error handler.',
    'Scope middleware to routers when it is not global (auth, uploads, validation).',
    'Use one centralized error handler and custom error classes with status codes.',
    'Validate input at the edge with schemas and pass typed data to controllers.',
    'Write integration tests with Supertest for middleware behaviour (401, 403, 422, 404).',
  ],
  interview: [
    { level: 'beginner', question: 'What is middleware in Express?', answer: 'Middleware is a function `(req, res, next)` that runs in the request–response cycle. It can inspect or change the request and response, end the request by sending a response, or call `next()` to pass control to the next middleware. Express apps are built as a chain of middleware — body parsing, logging, authentication, routing and error handling.' },
    { level: 'beginner', question: 'What does next() do?', answer: '`next()` passes control to the next matching middleware or route handler. `next(err)` skips all normal middleware and jumps to error-handling middleware. `next("route")` skips the remaining handlers of the current route. If a middleware neither calls `next` nor sends a response, the request hangs.' },
    { level: 'intermediate', question: 'Difference between app.use() and app.get()?', answer: '`app.use(path, fn)` registers middleware for all HTTP methods and matches any URL that starts with the path (prefix match), so it suits cross-cutting logic and mounting routers. `app.get(path, fn)` registers a route handler only for GET requests whose path matches the pattern exactly (with parameters).' },
    { level: 'intermediate', question: 'Explain the middleware execution flow.', answer: 'Express keeps middleware and routes in a stack in the order they were registered. For each request it runs every matching layer in turn; each one calls `next()` to continue. A response ends the chain. If an error is passed to `next(err)` or thrown (async errors are caught automatically in Express 5), Express skips to the four-argument error middleware, which sends the error response.' },
    { level: 'advanced', question: 'How do you implement centralized error handling?', answer: 'Create custom error classes carrying an HTTP status (e.g. `HttpError`, `NotFoundError`, `ValidationError`). In controllers and services, throw them or call `next(err)`. Register a 404 middleware after all routes, then a single four-parameter error handler at the very end that logs the error, maps it to a status code, hides internal details for 5xx responses and returns a consistent JSON shape. In Express 5 async handlers do not need try/catch.' },
    { level: 'scenario', question: 'Requests to one endpoint never complete and eventually time out, without any error. What would you check?', answer: 'A middleware or handler on that path is not calling `next()` and not sending a response — for example a code branch that returns early, an awaited promise that never settles, or a callback-style API whose callback is never called. Add logging per middleware, check every branch for `next`/`res`, and add a request timeout middleware so hanging requests are detected.' },
    { level: 'production', question: 'How would you design middleware for a multi-tenant API?', answer: 'Add a tenant-resolution middleware early (from subdomain, header or JWT claim) that validates the tenant and sets `req.tenant`. Then authentication verifies the user belongs to that tenant, authorization checks roles per tenant, and data-access code always filters by `req.tenant.id`. Rate limits are keyed by tenant. Log the tenant id with a request id for tracing, and test cross-tenant access attempts explicitly.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Logger middleware', task: 'Write a middleware that logs method, URL, status code and duration for every request.', expected: 'Each request prints one line after completion, including the correct status code.' },
    { level: 'intermediate', title: 'Request validation middleware', task: 'Write `validate(schema)` using zod and protect POST/PUT routes of a Product API so invalid bodies return 422 with field errors.', expected: 'Supertest tests prove valid input reaches the controller and invalid input never does.' },
    { level: 'advanced', title: 'Employee Management API pipeline', task: 'Complete the TUC Week 2 machine test: Employee CRUD with search, department filter, sorting, pagination and centralized error handling, structured as routes → controllers → services.', expected: 'All endpoints return consistent JSON, unknown routes return 404 JSON, and thrown errors never crash the process.' },
  ],
  quiz: [
    { question: 'How does Express recognise error-handling middleware?', options: ['It is named errorHandler', 'It has four parameters', 'It is registered with app.error()', 'It returns a Promise'], answer: 1, explanation: 'The (err, req, res, next) signature marks error middleware.' },
    { question: 'Where must express.json() be registered?', options: ['After all routes', 'Before the handlers that read req.body', 'Only in error handlers', 'It is automatic'], answer: 1, explanation: 'Middleware runs in registration order.' },
    { question: 'What happens in Express 5 when an async handler throws?', options: ['The process crashes', 'The request hangs', 'The error is forwarded to error middleware', 'Express retries the handler'], answer: 2, explanation: 'Express 5 forwards rejected promises to the error pipeline.' },
  ],
  diagrams: ['express-middleware'],
};
