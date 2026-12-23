import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'deployment',
  title: 'Deployment',
  level: 'intermediate',
  minutes: 16,
  summary: 'Deploying Node.js 24 applications to production: validating environment configuration at start-up, NODE_ENV, process managers such as PM2, Docker images with multi-stage builds and non-root users, liveness and readiness health checks, graceful shutdown on SIGTERM, logging, monitoring and backups.',

  definition: [
    'Deployment is the process of building an application, configuring it for a production environment and running it reliably on servers or containers, with health checks, restarts, monitoring and a way to roll back.',
  ],
  why: [
    'Code that works on a laptop can fail in production because of missing variables, crashed processes, dropped requests during restarts or a disk full of logs; a deployment checklist prevents these failures.',
  ],
  internals: [
    'Read all configuration from environment variables at start-up, validate it and exit immediately with a clear message if something is missing or invalid.',
    'Set `NODE_ENV=production`; install with `npm ci --omit=dev` so builds are reproducible and contain no dev tools.',
    'A process manager (PM2, systemd) or a container orchestrator restarts crashed processes; Docker images should use a small base, multi-stage builds and a non-root user.',
    'Liveness checks answer "is the process alive"; readiness checks answer "can it serve traffic now", for example whether the database is connected.',
    'On SIGTERM, stop accepting new connections, finish in-flight requests, close database connections and then exit, so rolling deploys do not drop requests.',
  ],
  syntax: [
    {
      title: 'A production Dockerfile',
      level: 'beginner',
      language: 'text',
      code: `# Dockerfile
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY src ./src
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]`,
    },
  ],
  examples: [
    {
      title: 'Validating configuration at start-up',
      level: 'beginner',
      language: 'javascript',
      filename: 'config.js',
      code: `function loadConfig(env) {
  const errors = [];
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push('PORT must be an integer between 1 and 65535');
  if (!env.MONGODB_URI?.startsWith('mongodb')) errors.push('MONGODB_URI is required and must be a MongoDB connection string');
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) errors.push('JWT_SECRET must be at least 32 characters');
  const nodeEnv = env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) errors.push(\`NODE_ENV "\${nodeEnv}" is not recognised\`);
  if (errors.length) return { ok: false, errors };
  return { ok: true, config: Object.freeze({ port, mongoUri: env.MONGODB_URI, jwtSecret: env.JWT_SECRET, nodeEnv }) };
}

// In server.js you would call loadConfig(process.env) and exit with code 1 on failure.
const good = loadConfig({ PORT: '8080', MONGODB_URI: 'mongodb://db:27017/tuc', JWT_SECRET: 'x'.repeat(48), NODE_ENV: 'production' });
console.log('valid:', good.ok, 'port', good.config.port, 'env', good.config.nodeEnv);

const bad = loadConfig({ PORT: 'eighty', JWT_SECRET: 'short', NODE_ENV: 'prod' });
console.log('invalid:', bad.ok);
bad.errors.forEach((e) => console.log(' -', e));`,
      output: `valid: true port 8080 env production
invalid: false
 - PORT must be an integer between 1 and 65535
 - MONGODB_URI is required and must be a MongoDB connection string
 - JWT_SECRET must be at least 32 characters
 - NODE_ENV "prod" is not recognised`,
      runnable: true,
      steps: [
        'All problems are reported at once, so an operator can fix the deployment in one attempt.',
        'Environment values are strings; PORT is converted and range-checked before use.',
        'The frozen config object is the only place the rest of the app reads settings from, which keeps secrets out of scattered `process.env` reads.',
      ],
    },
    {
      title: 'Liveness and readiness endpoints',
      level: 'intermediate',
      language: 'javascript',
      filename: 'health.js',
      code: `const http = require('node:http');

const state = { dbConnected: false };

const server = http.createServer((req, res) => {
  const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
  if (req.url === '/health/live') return send(200, { status: 'alive' });
  if (req.url === '/health/ready') {
    return state.dbConnected ? send(200, { status: 'ready' }) : send(503, { status: 'not ready', reason: 'database disconnected' });
  }
  send(404, { error: 'Not found' });
});

server.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const check = async (label) => {
    for (const path of ['/health/live', '/health/ready']) {
      const res = await fetch(base + path);
      console.log(label.padEnd(16), path.padEnd(14), res.status, await res.text());
    }
  };
  await check('starting up');
  state.dbConnected = true;          // e.g. after mongoose.connect resolves
  await check('database ready');
  state.dbConnected = false;         // e.g. on the connection's 'disconnected' event
  await check('database lost');
  server.close();
});`,
      output: `starting up      /health/live   200 {"status":"alive"}
starting up      /health/ready  503 {"status":"not ready","reason":"database disconnected"}
database ready   /health/live   200 {"status":"alive"}
database ready   /health/ready  200 {"status":"ready"}
database lost    /health/live   200 {"status":"alive"}
database lost    /health/ready  503 {"status":"not ready","reason":"database disconnected"}`,
      runnable: true,
      steps: [
        'Liveness stays 200 while the process works, so the platform does not restart it just because the database is down.',
        'Readiness returns 503 while dependencies are unavailable, so the load balancer sends traffic to other replicas instead.',
        '`Cache-Control: no-store` prevents proxies from caching a stale health answer.',
      ],
    },
    {
      title: 'Graceful shutdown on SIGTERM',
      level: 'advanced',
      language: 'javascript',
      filename: 'graceful.js',
      code: `const http = require('node:http');

let shuttingDown = false;
let closed;

const server = http.createServer((req, res) => {
  console.log('request started');
  setTimeout(() => {                         // a report that takes 200 ms to build
    if (shuttingDown) res.setHeader('Connection', 'close');   // do not keep the socket alive
    res.end('report ready');
    console.log('request finished');
  }, 200);
});

process.once('SIGTERM', () => {
  console.log('SIGTERM received: stop accepting, finish in-flight work');
  shuttingDown = true;
  closed = new Promise((resolve) => server.close(resolve));   // waits for open requests
  // in a real app: also close the database connection, then exit
  setTimeout(() => { console.log('forced exit after timeout'); process.exit(1); }, 10_000).unref();
});

server.listen(0, '127.0.0.1', async () => {
  const pending = fetch(\`http://127.0.0.1:\${server.address().port}/report\`);
  setTimeout(() => process.emit('SIGTERM'), 50);   // simulate the platform stopping this replica
  const res = await pending;
  console.log('client got:', res.status, await res.text());
  await closed;
  console.log('server closed cleanly, exit code 0');
});`,
      output: `request started
SIGTERM received: stop accepting, finish in-flight work
request finished
client got: 200 report ready
server closed cleanly, exit code 0`,
      runnable: true,
      steps: [
        '`server.close()` stops new connections immediately but lets the request already in progress complete, so the client still gets its report.',
        '`Connection: close` ensures the finished keep-alive socket is closed, otherwise `close` would wait for it to time out.',
        'The unref\'d timer is a safety net: if something never finishes, the process exits anyway before the platform kills it. The example uses `process.emit` to simulate the signal that Docker, Kubernetes or PM2 would send.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const secret = process.env.JWT_SECRET || \'dev-secret\'', note: 'A missing variable in production silently uses a known secret; fail at start-up instead.' },
    { code: 'CMD npm start', note: 'npm does not always forward SIGTERM to Node, so shutdown hooks may not run; start node directly.' },
  ],
  realWorld: [
    'TUC\'s API image is built in CI, scanned and pushed; the platform runs two replicas, waits for /health/ready before sending traffic, sends SIGTERM 30 seconds before killing old replicas, and MongoDB backups are restored monthly as a drill.',
  ],
  mistakes: [
    { mistake: 'Running the container as root.', fix: 'Add USER node or another unprivileged user.' },
    { mistake: 'Making liveness depend on the database.', fix: 'A database outage then restarts every replica in a loop; use readiness for dependencies.' },
  ],
  bestPractices: [
    'Validate configuration and fail fast at start-up.',
    'Implement readiness checks and graceful shutdown.',
    'Automate deploys and keep a tested rollback path.',
  ],
  interview: [
    { level: 'beginner', question: 'What should you check before deploying a Node app to production?', answer: 'Configuration is validated from environment variables, NODE_ENV is production, dependencies are installed with npm ci from the lockfile, logs and health checks work, secrets are stored safely and a rollback plan exists.' },
    { level: 'beginner', question: 'Why validate environment variables at start-up?', answer: 'Failing immediately with a clear list of missing or invalid settings is far better than starting successfully and crashing or misbehaving on the first request that needs the value.' },
    { level: 'intermediate', question: 'When deploying Node.js, how do liveness and readiness checks differ?', answer: 'Liveness tells the platform whether the process is alive or should be restarted; readiness tells the load balancer whether the instance can currently serve traffic, for example after the database connection is ready.' },
    { level: 'intermediate', question: 'Why handle SIGTERM in a Node service?', answer: 'Orchestrators and process managers send SIGTERM before stopping an instance; handling it lets the app stop accepting connections, complete in-flight requests and close resources, so deploys do not cut off users.' },
    { level: 'advanced', question: 'What makes a good production Docker image for Node?', answer: 'An official slim or alpine Node base pinned to a version, a multi-stage build installing only production dependencies with npm ci, a .dockerignore, a non-root user and node as the direct command.' },
    { level: 'scenario', question: 'After every deployment users see a burst of 502 errors for a few seconds. What is likely wrong?', answer: 'Old instances are killed before finishing requests or new ones receive traffic before they are ready; add graceful SIGTERM handling, readiness checks and a rolling deploy that waits for healthy replicas.' },
    { level: 'production', question: 'How would you monitor a Node API after it is deployed?', answer: 'Collect structured logs centrally, export metrics such as request rate, error rate, p95 latency, event loop delay and memory, set alerts on them, track errors with stack traces and test database backups by restoring them.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Config', task: 'Add start-up validation for every variable your API needs and print all errors at once.', expected: 'App refuses to start with bad config.' },
    { level: 'intermediate', title: 'Docker', task: 'Write a multi-stage Dockerfile with a non-root user and check the image size.', expected: 'Image runs and is smaller than a single-stage build.' },
    { level: 'advanced', title: 'Shutdown', task: 'Add SIGTERM handling that also closes the database connection and test it with a slow request.', expected: 'Request completes during shutdown.' },
  ],
  quiz: [
    { question: 'Which signal do platforms send before stopping a process?', options: ['SIGKILL', 'SIGTERM', 'SIGHUP'], answer: 1, explanation: 'SIGTERM asks the process to shut down; SIGKILL follows if it does not exit in time.' },
    { question: 'What should a readiness check return while the database is disconnected?', options: ['200', '503', '301'], answer: 1, explanation: '503 tells the load balancer to stop sending traffic to this instance for now.' },
    { question: 'How should production dependencies be installed?', options: ['npm install', 'npm ci --omit=dev', 'Copy node_modules from a laptop'], answer: 1, explanation: 'npm ci installs exactly the lockfile versions and --omit=dev skips development tools.' },
  ],
  diagrams: [],
};
