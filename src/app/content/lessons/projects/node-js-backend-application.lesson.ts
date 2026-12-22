import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'node-js-backend-application',
  title: 'Node.js Backend Application',
  level: 'intermediate',
  minutes: 600,
  summary: 'Build a complete Node.js and Express backend for a batch scheduling service: requirements, a layered architecture with configuration, logging and validation, MongoDB persistence, JWT authentication, role checks, centralised errors, health checks, graceful shutdown, tests and Docker deployment.',

  definition: [
    'The Node.js backend application is a production-shaped API that schedules training batches and enrolments, combining everything from earlier backend lessons into one service that could be deployed and maintained by a team.',
  ],
  why: [
    'Interviewers for Node.js roles ask how you would structure, secure, configure, test and deploy a service; this project gives concrete answers by making you build each part in one coherent codebase.',
  ],
  internals: [
    'Requirements: authenticated staff create batches (course, trainer, start date, capacity); learners enrol while seats remain; admins see enrolment reports; every request is validated and logged with a request id; configuration comes from environment variables; the service exposes liveness and readiness checks.',
    'Architecture: src/config (validated environment), src/app.js (middleware pipeline), src/modules/<feature> with routes, controller, service and repository, src/middleware (auth, validate, error handler, request id), src/lib (logger, db); server.js starts the app and handles shutdown.',
    'Database: batches { course, trainerId, startsOn, capacity, enrolledCount } and enrolments { batchId, learnerId, createdAt } with a unique index on { batchId, learnerId }; seat reservation uses a conditional atomic update.',
    'API specification: POST /api/v1/batches (admin), GET /api/v1/batches?course=&from=, POST /api/v1/batches/:id/enrolments (learner), GET /api/v1/reports/enrolments (admin), GET /health/live, GET /health/ready.',
    'Testing and deployment: unit-test services with fake repositories, integration-test routes with a test database, run lint and tests in CI, build a small Docker image running as a non-root user, and deploy with secrets injected by the platform.',
  ],
  syntax: [
    {
      title: 'Project structure',
      level: 'intermediate',
      language: 'text',
      code: `batch-service/
  src/config/index.js            reads and validates process.env once
  src/lib/logger.js              structured JSON logs (pino)
  src/lib/db.js                  MongoDB connection, readiness flag
  src/middleware/                request-id.js  authenticate.js  authorize.js  validate.js  error-handler.js
  src/modules/batches/           batches.routes.js  batches.controller.js  batches.service.js  batches.repository.js
  src/modules/enrolments/        ...
  src/app.js                     builds the Express app (no listen)
  src/server.js                  connects DB, listens, handles SIGTERM
  test/                          unit and integration tests
  Dockerfile  .env.example  .dockerignore`,
    },
  ],
  examples: [
    {
      title: 'Validated configuration',
      level: 'beginner',
      language: 'javascript',
      filename: 'config.js',
      code: `// Node.js 24 (CommonJS): read and validate environment variables once, at startup
function loadConfig(env) {
  const errors = [];
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push('PORT must be an integer between 1 and 65535');
  if (!env.MONGODB_URI?.startsWith('mongodb')) errors.push('MONGODB_URI must be a MongoDB connection string');
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) errors.push('JWT_SECRET must be at least 32 characters');
  const nodeEnv = env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) errors.push('NODE_ENV must be development, test or production');
  if (errors.length) throw new Error(\`Invalid configuration:\\n- \${errors.join('\\n- ')}\`);
  return Object.freeze({ port, mongoUri: env.MONGODB_URI, jwtSecret: env.JWT_SECRET, nodeEnv, isProd: nodeEnv === 'production' });
}

try {
  loadConfig({ PORT: 'abc', JWT_SECRET: 'short' });
} catch (err) {
  console.log(err.message);
}
const config = loadConfig({ MONGODB_URI: 'mongodb://127.0.0.1:27017/batches', JWT_SECRET: 'x'.repeat(40), NODE_ENV: 'production' });
console.log(config.port, config.nodeEnv, config.isProd, Object.isFrozen(config));
console.log('secret printed?', JSON.stringify(config).includes('xxxx') ? 'yes - never log the config object' : 'no');`,
      output: `Invalid configuration:
- PORT must be an integer between 1 and 65535
- MONGODB_URI must be a MongoDB connection string
- JWT_SECRET must be at least 32 characters
3000 production true true
secret printed? yes - never log the config object`,
      runnable: true,
      steps: [
        'Run with node config.js. In the service, loadConfig(process.env) runs once in src/config and the process exits if it throws.',
        'Failing at startup with every problem listed is far better than crashing later on the first request that needs the missing value. The frozen object prevents accidental changes at runtime.',
        'The last line demonstrates why the config object must never be logged whole: it contains the secret. Log only safe fields such as port and environment.',
      ],
    },
    {
      title: 'Middleware pipeline with request ids and roles',
      level: 'intermediate',
      language: 'javascript',
      filename: 'app.js',
      code: `// Node.js 24 + Express 5 (CommonJS): the app pipeline; a fake token check keeps the example self-contained
const express = require('express');
const { randomUUID } = require('node:crypto');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  req.id = req.get('x-request-id') ?? randomUUID();
  res.set('x-request-id', req.id);
  next();
});
app.use(express.json({ limit: '100kb' }));

const TOKENS = { 'token-admin': { id: 'u1', role: 'admin' }, 'token-learner': { id: 'u2', role: 'learner' } };
function authenticate(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer /, '');
  req.user = TOKENS[token];
  if (!req.user) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Login required', requestId: req.id } });
  next();
}
const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not allowed', requestId: req.id } });

app.get('/health/live', (req, res) => res.json({ status: 'ok' }));
app.post('/api/v1/batches', authenticate, authorize('admin'), (req, res) => res.status(201).json({ course: req.body.course, createdBy: req.user.id }));
app.get('/api/v1/boom', () => { throw new Error('database password is hunter2'); });
app.use((err, req, res, next) => {
  console.log(\`error requestId=\${req.id} message=\${err.message}\`);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Unexpected error', requestId: req.id } });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const call = async (method, path, token, body) => {
    const headers = { 'content-type': 'application/json', 'x-request-id': \`req-\${method}-\${path.length}\` };
    if (token) headers.authorization = \`Bearer \${token}\`;
    const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) });
    console.log(\`\${method} \${path}\`.padEnd(26), res.status, await res.text());
  };
  await call('GET', '/health/live');
  await call('POST', '/api/v1/batches', null, { course: 'Angular' });
  await call('POST', '/api/v1/batches', 'token-learner', { course: 'Angular' });
  await call('POST', '/api/v1/batches', 'token-admin', { course: 'Angular' });
  await call('GET', '/api/v1/boom');
  server.close();
});`,
      output: `GET /health/live           200 {"status":"ok"}
POST /api/v1/batches       401 {"error":{"code":"UNAUTHENTICATED","message":"Login required","requestId":"req-POST-15"}}
POST /api/v1/batches       403 {"error":{"code":"FORBIDDEN","message":"Not allowed","requestId":"req-POST-15"}}
POST /api/v1/batches       201 {"course":"Angular","createdBy":"u1"}
error requestId=req-GET-12 message=database password is hunter2
GET /api/v1/boom           500 {"error":{"code":"INTERNAL","message":"Unexpected error","requestId":"req-GET-12"}}`,
      runnable: true,
      steps: [
        'Run with npm install express and node app.js. The token table stands in for JWT verification so the example needs no secrets.',
        'Middleware order matters: the request id comes first so every later log and error can include it; authenticate answers 401 for a missing identity, authorize answers 403 for a known user without the role.',
        'The error handler logs the real message with the request id for developers but sends clients only a generic message plus the id they can quote to support, so internal details never leak.',
      ],
    },
    {
      title: 'Atomic seat reservation and graceful shutdown',
      level: 'advanced',
      language: 'javascript',
      filename: 'enrolments.service.js',
      code: `// Node.js 24, MongoDB Node driver 6 (CommonJS): reserve a seat without overbooking
async function enrol(db, batchId, learnerId) {
  const batches = db.collection('batches');
  const enrolments = db.collection('enrolments');
  const seat = await batches.findOneAndUpdate(
    { _id: batchId, $expr: { $lt: ['$enrolledCount', '$capacity'] } },     // only if a seat is free
    { $inc: { enrolledCount: 1 } },
    { returnDocument: 'after' },
  );
  if (!seat) throw Object.assign(new Error('Batch is full or does not exist'), { status: 409 });
  try {
    await enrolments.insertOne({ batchId, learnerId, createdAt: new Date() });   // unique index { batchId, learnerId }
  } catch (err) {
    await batches.updateOne({ _id: batchId }, { $inc: { enrolledCount: -1 } });  // give the seat back
    if (err.code === 11000) throw Object.assign(new Error('Already enrolled'), { status: 409 });
    throw err;
  }
  return { batchId, learnerId, seatsLeft: seat.capacity - seat.enrolledCount };
}

// server.js: stop accepting traffic, finish requests, then close the database
function installShutdown(server, client, logger) {
  let closing = false;
  const stop = (signal) => {
    if (closing) return;
    closing = true;
    logger.info({ signal }, 'shutting down');
    server.close(async () => {
      await client.close();
      logger.info('closed cleanly');
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 15_000).unref();
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
module.exports = { enrol, installShutdown };`,
      output: `Behaviour (illustrative): with capacity 30 and 50 learners enrolling concurrently, exactly 30 calls succeed and 20 receive 409;
on SIGTERM the server stops accepting connections, finishes in-flight requests, closes MongoDB and exits 0.`,
      steps: [
        'Illustrative; it needs the mongodb driver and a running MongoDB. In version 6 of the driver, findOneAndUpdate returns the document (or null) directly.',
        'The filter and the increment are applied in one atomic server-side operation, so two requests can never both take the last seat; reading the count in JavaScript first and then updating would overbook under load.',
        'If the insert fails, the seat is returned with a compensating update; a transaction is an alternative when the deployment is a replica set. Graceful shutdown matters because container platforms send SIGTERM before every redeploy.',
      ],
    },
  ],
  lineByLine: [
    { code: 'req.id = req.get(\'x-request-id\') ?? randomUUID()', note: 'Every log line can be correlated to one request.' },
    { code: '{ $expr: { $lt: [\'$enrolledCount\', \'$capacity\'] } }', note: 'The seat check and increment are atomic.' },
    { code: 'if (!env.JWT_SECRET || env.JWT_SECRET.length < 32)', note: 'Weak secrets stop the service at startup.' },
  ],
  realWorld: [
    'TUC\'s backend capstone is built on this skeleton: the same config validation, request-id logging, role middleware and atomic seat reservation are reused for batches and machine tests in the TUC Institute Management Backend.',
  ],
  mistakes: [
    { mistake: 'Reading process.env all over the codebase.', fix: 'Validate once in a config module.' },
    { mistake: 'Checking capacity in JavaScript before updating.', fix: 'Use a conditional atomic update.' },
    { mistake: 'Sending error messages and stack traces to clients.', fix: 'Log details, return a generic message with a request id.' },
  ],
  bestPractices: [
    'Validate configuration at startup and fail fast.',
    'Keep business rules in services, not routes.',
    'Make shared counters atomic in the database.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you structure a production Node.js backend?', answer: 'Group code by feature with routes, controllers, services and repositories, keep cross-cutting concerns in middleware and lib modules, validate configuration in one place, and separate app construction from server start-up.' },
    { level: 'beginner', question: 'Why validate environment variables at startup?', answer: 'Missing or malformed settings then stop the process immediately with a clear list of problems, instead of causing confusing failures later when a request first needs the value.' },
    { level: 'intermediate', question: 'What is the difference between authentication and authorisation middleware?', answer: 'Authentication establishes who the caller is from a token and answers 401 when that fails; authorisation decides whether that known user may perform the action and answers 403.' },
    { level: 'intermediate', question: 'How do you prevent overbooking when many users enrol at once?', answer: 'Put the capacity condition in the database update itself, such as a conditional findOneAndUpdate with $inc, plus a unique index on batch and learner, so concurrent requests cannot both take the last seat.' },
    { level: 'advanced', question: 'Why does a Node.js service need graceful shutdown?', answer: 'Platforms send SIGTERM during deploys and scaling; closing the server lets in-flight requests finish and closing database connections avoids errors and lost work before the process exits.' },
    { level: 'scenario', question: 'Users report random 500 errors and support cannot find them in the logs. What do you add?', answer: 'Generate or propagate a request id, include it in every structured log line and in error responses, so a user can quote the id and engineers can find the exact failing request and stack trace.' },
    { level: 'production', question: 'What are liveness and readiness checks?', answer: 'Liveness reports that the process is running and should not be restarted; readiness reports that dependencies like the database are connected, so the load balancer only routes traffic to instances that can serve it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement batches and enrolments with auth and roles.', expected: '401, 403 and 409 cases are tested.' },
    { level: 'intermediate', title: 'Load', task: 'Fire 50 concurrent enrolments at a 30-seat batch.', expected: 'Exactly 30 succeed.' },
    { level: 'advanced', title: 'Deploy', task: 'Containerise with a non-root user and health checks.', expected: 'Container restarts cleanly on SIGTERM.' },
  ],
  quiz: [
    { question: 'Which status means authenticated but not permitted?', options: ['401', '403', '404'], answer: 1, explanation: '403 Forbidden is for known users without permission.' },
    { question: 'How do you stop two requests taking the last seat?', options: ['Check in JavaScript first', 'A conditional atomic update in the database', 'A longer timeout'], answer: 1, explanation: 'The condition and increment happen together.' },
    { question: 'What should a 500 response include for clients?', options: ['The stack trace', 'A generic message and a request id', 'Database credentials'], answer: 1, explanation: 'Details stay in server logs.' },
  ],
  diagrams: ['express-middleware', 'node-event-loop'],
};
