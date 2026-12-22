import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'production-architecture',
  title: 'Production Architecture',
  level: 'intermediate',
  minutes: 16,
  summary: 'Structuring an Express 5 application for production: a feature-based folder layout, separating app creation from server start, validated configuration from environment variables with .env and .env.example, development versus production settings, health checks, graceful shutdown, and running behind a reverse proxy.',

  definition: [
    'Production architecture is the set of structural and operational decisions that let an application run reliably, securely and maintainably for real users: code organisation, configuration, process lifecycle, observability and deployment.',
  ],
  why: [
    'Code that works on a laptop often fails in production because of missing configuration, unhandled shutdowns, missing health checks or development-only settings left enabled.',
  ],
  internals: [
    'Layout: `src/app.js` builds and exports the app, `src/server.js` connects resources and listens, `src/config/`, `src/modules/<feature>/{routes,controller,service,repository,schema}`, `src/middleware/`, `tests/`.',
    'Configuration comes from environment variables, validated at startup; `.env` is for local development only and never committed; `.env.example` documents every variable without real values.',
    'Fail fast: if a required variable is missing or invalid, log a clear message and exit before accepting traffic.',
    '`NODE_ENV=production` changes behaviour: Express hides stack traces in default error pages and caches views; your own code should also hide internal error details.',
    'Health endpoints: `/health/live` (process is running) and `/health/ready` (dependencies such as MongoDB are reachable) for load balancers and orchestrators.',
    'Graceful shutdown: on SIGTERM stop accepting connections, finish in-flight requests, close database connections, then exit, with a forced timeout.',
    'Behind Nginx or a cloud load balancer, set `app.set(\'trust proxy\', 1)` so `req.ip` and `req.secure` are correct.',
  ],
  syntax: [
    {
      title: 'A production project layout',
      level: 'beginner',
      language: 'text',
      code: `tuc-api/
  .env.example            # documented variables, no secrets
  package.json
  src/
    config/index.js       # reads and validates process.env
    app.js                # createApp(config): middleware, routes, error handler
    server.js             # connect DB, listen, graceful shutdown
    middleware/           # auth, validate, error-handler, request-id
    modules/
      auth/               # auth.routes.js, auth.controller.js, auth.service.js
      progress/
      notes/
    lib/                  # logger, db connection
  tests/
    unit/
    integration/`,
    },
  ],
  examples: [
    {
      title: 'Validated configuration with fail-fast',
      level: 'beginner',
      language: 'javascript',
      filename: 'config.js',
      code: `function loadConfig(env) {
  const errors = [];
  const required = (name) => {
    const v = env[name];
    if (v === undefined || v === '') errors.push(\`\${name} is required\`);
    return v;
  };
  const nodeEnv = env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) errors.push(\`NODE_ENV must be development, test or production\`);
  const port = Number(env.PORT ?? 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push('PORT must be an integer between 1 and 65535');
  const mongoUri = required('MONGODB_URI');
  const jwtSecret = required('JWT_ACCESS_SECRET');
  if (jwtSecret && jwtSecret.length < 32) errors.push('JWT_ACCESS_SECRET must be at least 32 characters');
  const origins = (env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (nodeEnv === 'production' && origins.length === 0) errors.push('CORS_ORIGINS is required in production');
  if (errors.length) return { ok: false, errors };
  return { ok: true, config: Object.freeze({ nodeEnv, port, mongoUri, jwtSecret, corsOrigins: origins, isProd: nodeEnv === 'production' }) };
}
const show = (r) => (r.ok ? JSON.stringify({ ...r.config, jwtSecret: '***', mongoUri: r.config.mongoUri.replace(/\\/\\/.*@/, '//***@') }) : 'FAIL: ' + r.errors.join('; '));

console.log(show(loadConfig({ MONGODB_URI: 'mongodb://localhost:27017/tuc', JWT_ACCESS_SECRET: 'x'.repeat(32) })));
console.log(show(loadConfig({ NODE_ENV: 'production', PORT: '8080', MONGODB_URI: 'mongodb+srv://app:pw@cluster0.example.net/tuc', JWT_ACCESS_SECRET: 'y'.repeat(48), CORS_ORIGINS: 'https://tuc.dev, https://www.tuc.dev' })));
console.log(show(loadConfig({ NODE_ENV: 'production', PORT: 'eighty', JWT_ACCESS_SECRET: 'short' })));`,
      output: `{"nodeEnv":"development","port":4000,"mongoUri":"mongodb://localhost:27017/tuc","jwtSecret":"***","corsOrigins":[],"isProd":false}
{"nodeEnv":"production","port":8080,"mongoUri":"mongodb+srv://***@cluster0.example.net/tuc","jwtSecret":"***","corsOrigins":["https://tuc.dev","https://www.tuc.dev"],"isProd":true}
FAIL: PORT must be an integer between 1 and 65535; MONGODB_URI is required; JWT_ACCESS_SECRET must be at least 32 characters; CORS_ORIGINS is required in production`,
      runnable: true,
      steps: [
        'All problems are reported together, so one deployment attempt reveals every missing variable.',
        'In `server.js` a failed result is logged and followed by `process.exit(1)` before any port is opened.',
        'Secrets are masked whenever the configuration is printed, and the frozen object cannot be changed at runtime.',
      ],
    },
    {
      title: 'createApp, health checks and graceful shutdown',
      level: 'intermediate',
      language: 'javascript',
      filename: 'server.js',
      code: `const express = require('express');

function createApp({ db }) {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.get('/health/live', (req, res) => res.json({ status: 'ok' }));
  app.get('/health/ready', (req, res) => (db.connected
    ? res.json({ status: 'ready' })
    : res.status(503).json({ status: 'unavailable', reason: 'database disconnected' })));
  app.get('/slow', async (req, res) => {
    await new Promise((r) => setTimeout(r, 100));
    if (req.app.locals.closing) res.set('Connection', 'close');   // do not keep the socket alive
    res.json({ done: true });
  });
  return app;
}

function startServer(app, db, log) {
  const server = app.listen(0, '127.0.0.1');
  let shuttingDown = false;
  const shutdown = (signal) => new Promise((resolve) => {
    if (shuttingDown) return resolve();
    shuttingDown = true;
    app.locals.closing = true;
    log(\`\${signal} received: closing server\`);
    const force = setTimeout(() => { log('forced exit'); resolve(); }, 5000).unref();
    server.close(() => {                            // waits for in-flight requests to finish
      db.connected = false;
      log('server closed, database disconnected');
      clearTimeout(force);
      resolve();
    });
  });
  return { server, shutdown };
}

const db = { connected: true };
const log = (m) => console.log('[log]', m);
const { server, shutdown } = startServer(createApp({ db }), db, log);
server.on('listening', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  console.log('live:', (await fetch(\`\${base}/health/live\`)).status);
  console.log('ready:', (await fetch(\`\${base}/health/ready\`)).status);
  const inflight = fetch(\`\${base}/slow\`).then((r) => r.json());
  await new Promise((r) => setTimeout(r, 20));
  const closed = shutdown('SIGTERM');                 // what process.on('SIGTERM') would call
  const body = await inflight;
  await closed;
  console.log('in-flight request finished with:', JSON.stringify(body));
  const after = await fetch(\`\${base}/health/live\`).then(() => 'accepted', () => 'refused');
  console.log('new connection after shutdown:', after);
});`,
      output: `live: 200
ready: 200
[log] SIGTERM received: closing server
[log] server closed, database disconnected
in-flight request finished with: {"done":true}
new connection after shutdown: refused`,
      runnable: true,
      steps: [
        '`createApp` has no side effects, so tests can create it with a fake database and use it without opening a port.',
        '`server.close` stops accepting new connections but lets the in-flight `/slow` request complete before the callback runs; the `Connection: close` header stops the client keeping that socket open.',
        'In production you would register `process.on(\'SIGTERM\', () => shutdown(\'SIGTERM\'))`; orchestrators send SIGTERM before stopping a container.',
        '`/health/ready` returns 503 when the database is down, so the load balancer stops sending traffic to that instance.',
      ],
    },
    {
      title: 'Production versus development error responses',
      level: 'advanced',
      language: 'javascript',
      filename: 'env-errors.js',
      code: `const express = require('express');

function createApp({ isProd }) {
  const app = express();
  app.get('/fail', () => { throw new Error('Cannot read properties of undefined (reading "email")'); });
  app.use((err, req, res, next) => {
    const status = err.status ?? 500;
    const body = { error: status >= 500 ? 'Internal Server Error' : err.message };
    if (!isProd) body.detail = err.message;          // helpful locally, dangerous in production
    res.status(status).json(body);
  });
  return app;
}

async function call(isProd) {
  const server = createApp({ isProd }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/fail\`);
  const text = await res.text();
  server.close();
  return \`\${res.status} \${text}\`;
}
(async () => {
  console.log('development:', await call(false));
  console.log('production: ', await call(true));
})();`,
      output: `development: 500 {"error":"Internal Server Error","detail":"Cannot read properties of undefined (reading \\"email\\")"}
production:  500 {"error":"Internal Server Error"}`,
      runnable: true,
      steps: [
        'Internal error messages reveal code structure and are useful to attackers, so production returns a generic message and logs the details instead.',
        'The same `createApp` function is configured by the environment rather than duplicated, so behaviour differs only where intended.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Committing .env', note: 'Secrets leak through Git history; commit .env.example only.' },
    { code: 'app.listen inside app.js', note: 'Tests cannot import the app without opening a port; split app and server.' },
    { code: 'process.exit(0) on SIGTERM immediately', note: 'Drops in-flight requests; close the server first.' },
  ],
  realWorld: [
    'TUC\'s backend follows this layout: `createApp(config)` is imported by tests with Supertest, and `server.js` validates configuration, connects MongoDB, listens and handles SIGTERM during deployments.',
  ],
  mistakes: [
    { mistake: 'Reading process.env all over the code.', fix: 'Read and validate once in a config module.' },
    { mistake: 'Returning stack traces in production.', fix: 'Log them; send generic messages.' },
  ],
  bestPractices: [
    'Separate app creation from listening.',
    'Validate configuration at startup and fail fast.',
    'Implement health checks and graceful shutdown.',
  ],
  interview: [
    { level: 'beginner', question: 'Why separate app.js from server.js?', answer: 'app.js builds the Express application without side effects so tests and other entry points can import it, while server.js handles configuration, database connections, listening and shutdown.' },
    { level: 'beginner', question: 'How should configuration be managed in production?', answer: 'Read everything from environment variables or a secrets manager, validate types and required values at startup, fail fast with clear errors, document variables in .env.example and never commit real secrets.' },
    { level: 'intermediate', question: 'What is the difference between liveness and readiness checks?', answer: 'Liveness says the process is running and should not be restarted, while readiness says it can serve traffic, for example after the database is connected; failing readiness removes the instance from the load balancer.' },
    { level: 'intermediate', question: 'What is graceful shutdown?', answer: 'On SIGTERM the server stops accepting new connections, lets in-flight requests finish, closes database and queue connections and then exits, with a timeout that forces exit if something hangs.' },
    { level: 'advanced', question: 'What does NODE_ENV=production change?', answer: 'Express and many libraries enable optimisations and hide debug details, such as no stack traces in default error responses and cached view templates, and your own code uses it to choose safe settings.' },
    { level: 'scenario', question: 'After a deployment, requests fail for a few seconds. What could be wrong?', answer: 'The old instances may be killed without graceful shutdown, or new ones receive traffic before they are ready; add SIGTERM handling and readiness checks so traffic switches only to healthy instances.' },
    { level: 'production', question: 'Why does trust proxy matter in production?', answer: 'Behind a reverse proxy, the connection comes from the proxy, so without trust proxy req.ip, req.protocol and req.secure are wrong, breaking rate limiting, logging and secure cookies.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Config', task: 'Write a validated config module and .env.example for the TUC API.', expected: 'Startup fails clearly without MONGODB_URI.' },
    { level: 'intermediate', title: 'Shutdown', task: 'Implement SIGTERM handling that closes the server and database.', expected: 'In-flight requests complete.' },
    { level: 'advanced', title: 'Health', task: 'Add live and ready endpoints.', expected: 'Ready returns 503 when the DB is down.' },
  ],
  quiz: [
    { question: 'Which file should be committed?', options: ['.env', '.env.example', 'Both'], answer: 1, explanation: '.env.example documents variables without secrets.' },
    { question: 'What should readiness check?', options: ['CPU temperature', 'Dependencies such as the database', 'The Git branch'], answer: 1, explanation: 'Readiness reflects ability to serve traffic.' },
    { question: 'What does server.close() do?', options: ['Kills all requests instantly', 'Stops new connections and waits for in-flight ones', 'Restarts the server'], answer: 1, explanation: 'close lets existing requests finish.' },
  ],
  diagrams: [],
};
