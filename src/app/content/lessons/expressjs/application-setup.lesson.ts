import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'application-setup',
  title: 'Application Setup',
  level: 'beginner',
  minutes: 14,
  summary: 'Setting up an Express 5 application for real projects: separating app.js from server.js, express.json() and other app-wide middleware, app settings such as x-powered-by and trust proxy, a sensible project layout, configuration from environment variables, start-up errors and restarting with node --watch or nodemon.',

  definition: [
    'Application setup is the code that creates the Express app, configures settings and global middleware, mounts routers and error handlers, and starts the HTTP server with validated configuration.',
  ],
  why: [
    'A clear setup makes the app easy to test, configure and deploy; mixing listen calls, routes and config in one file makes testing hard and leads to start-up bugs in production.',
  ],
  internals: [
    'Export the configured app from `app.js` (or a `createApp()` function) and call `listen` only in `server.js`, so tests can start the app on a random port or use supertest.',
    'Register global middleware in a deliberate order: security headers, CORS, body parsers, logging, then routers, then 404 and error handlers.',
    '`app.disable(\'x-powered-by\')` removes the header advertising Express; `app.set(\'trust proxy\', 1)` makes `req.ip` and `req.protocol` correct behind one reverse proxy.',
    'Read `PORT` and other settings from environment variables in one config module and fail fast if required values are missing.',
    '`node --watch server.js` (built into Node) or nodemon restarts the server on file changes during development.',
  ],
  syntax: [
    {
      title: 'A typical project layout',
      level: 'beginner',
      language: 'text',
      code: `tuc-api/
  package.json
  .env.example          # documented variables, no real secrets
  src/
    server.js           # loads config, connects db, calls listen
    app.js              # createApp(): middleware, routers, error handlers
    config.js           # reads and validates process.env
    routes/             # express.Router modules
    controllers/
    services/
    middleware/
  test/`,
    },
  ],
  examples: [
    {
      title: 'An app factory with JSON parsing',
      level: 'beginner',
      language: 'javascript',
      filename: 'app.js',
      code: `const express = require('express');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/v1/health', (req, res) => res.json({ status: 'ok' }));
  app.post('/api/v1/echo', (req, res) => res.json({ received: req.body }));

  app.use((req, res) => res.status(404).json({ error: \`Cannot \${req.method} \${req.path}\` }));
  return app;
}

// server.js would contain only the lines below, with a real port from config
const app = createApp();
const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  let res = await fetch(\`\${base}/api/v1/health\`);
  console.log(res.status, await res.text(), 'x-powered-by:', res.headers.get('x-powered-by'));
  res = await fetch(\`\${base}/api/v1/echo\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ course: 'express' }),
  });
  console.log(res.status, await res.text());
  res = await fetch(\`\${base}/api/v1/unknown\`);
  console.log(res.status, await res.text());
  server.close();
});`,
      output: `200 {"status":"ok"} x-powered-by: null
200 {"received":{"course":"express"}}
404 {"error":"Cannot GET /api/v1/unknown"}`,
      runnable: true,
      steps: [
        '`createApp` builds everything except the listening server, which is exactly what tests need.',
        'The X-Powered-By header is gone, so the response no longer advertises the framework.',
        'The JSON 404 handler is registered after all routes, so it only runs when nothing else matched.',
      ],
    },
    {
      title: 'Configuring the app from a config object',
      level: 'intermediate',
      language: 'javascript',
      filename: 'configured-app.js',
      code: `const express = require('express');

function loadConfig(env) {
  const missing = ['JWT_SECRET', 'MONGODB_URI'].filter((key) => !env[key]);
  if (missing.length) throw new Error(\`Missing environment variables: \${missing.join(', ')}\`);
  return {
    port: Number(env.PORT ?? 3000),
    trustProxy: env.TRUST_PROXY === '1',
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:4200',
  };
}

function createApp(config) {
  const app = express();
  if (config.trustProxy) app.set('trust proxy', 1);       // behind exactly one reverse proxy
  app.get('/whoami', (req, res) => res.json({ ip: req.ip, protocol: req.protocol }));
  return app;
}

try {
  loadConfig({ PORT: '3000' });
} catch (err) {
  console.log('start-up refused:', err.message);
}

const behindProxy = createApp(loadConfig({ JWT_SECRET: 'x', MONGODB_URI: 'mongodb://db/tuc', TRUST_PROXY: '1' }));
const direct = createApp(loadConfig({ JWT_SECRET: 'x', MONGODB_URI: 'mongodb://db/tuc' }));

(async () => {
  for (const [label, app] of [['trust proxy on ', behindProxy], ['trust proxy off', direct]]) {
    const server = app.listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
    const res = await fetch(\`http://127.0.0.1:\${server.address().port}/whoami\`, {
      headers: { 'X-Forwarded-For': '203.0.113.7', 'X-Forwarded-Proto': 'https' },
    });
    console.log(label, await res.text());
    server.close();
  }
})();`,
      output: `start-up refused: Missing environment variables: JWT_SECRET, MONGODB_URI
trust proxy on  {"ip":"203.0.113.7","protocol":"https"}
trust proxy off {"ip":"127.0.0.1","protocol":"http"}`,
      runnable: true,
      steps: [
        'Missing secrets stop the app before it listens, instead of failing on the first login request.',
        'With `trust proxy` enabled, Express reads the client IP and scheme from X-Forwarded-* headers set by the proxy.',
        'Without it, those headers are ignored, which is correct when there is no proxy, because clients can forge them.',
      ],
    },
    {
      title: 'Handling start-up failures',
      level: 'advanced',
      language: 'javascript',
      filename: 'startup.js',
      code: `const express = require('express');
const http = require('node:http');

function start(app, port) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.once('error', reject);                       // e.g. EADDRINUSE, EACCES
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

(async () => {
  const app = express();
  app.get('/', (req, res) => res.send('ok'));

  const first = await start(app, 0);
  const { port } = first.address();
  console.log('first server listening:', first.listening);

  try {
    await start(app, port);                             // same port again
  } catch (err) {
    console.log('second server failed:', err.code);
    console.log('a real server.js would log this and exit with code 1');
  }
  first.close();
})();`,
      output: `first server listening: true
second server failed: EADDRINUSE
a real server.js would log this and exit with code 1`,
      runnable: true,
      steps: [
        'Listening errors arrive as an `error` event on the server; without a listener the process crashes with an unhandled error.',
        'Wrapping start-up in a promise lets server.js `await` it, log a clear message and exit with a non-zero code so the process manager notices.',
        'EADDRINUSE usually means another copy of the app, or another program, is already using the port.',
      ],
    },
  ],
  lineByLine: [
    { code: 'module.exports = app.listen(3000)', note: 'Tests that require the module start a real server on a fixed port; export the app and listen elsewhere.' },
    { code: 'app.set(\'trust proxy\', true) // with no proxy in front', note: 'Clients can forge X-Forwarded-For to spoof their IP and bypass IP-based rate limits.' },
  ],
  realWorld: [
    'TUC\'s backend has `src/app.js` exporting `createApp({ config, db })`, `src/server.js` that loads config, connects to MongoDB and listens, and tests that call `createApp` with a test database.',
  ],
  mistakes: [
    { mistake: 'Registering routes before express.json().', fix: 'Body parsers must come before the handlers that read req.body.' },
    { mistake: 'Reading process.env all over the codebase.', fix: 'Read and validate it once in a config module.' },
  ],
  bestPractices: [
    'Separate app creation from listening.',
    'Configure the app from one validated config object.',
    'Register 404 and error handlers last.',
  ],
  interview: [
    { level: 'beginner', question: 'Why separate app.js from server.js in an Express project?', answer: 'app.js builds and exports the configured application without listening, so tests and tools can use it on random ports, while server.js handles config, database connections, listening and shutdown.' },
    { level: 'beginner', question: 'What does express.json() do?', answer: 'It is middleware that reads request bodies whose Content-Type is application/json, parses them and sets req.body, responding with 400 for malformed JSON and 413 when the body exceeds the size limit.' },
    { level: 'intermediate', question: 'What does the trust proxy setting change?', answer: 'It tells Express to derive req.ip, req.ips, req.protocol and req.hostname from X-Forwarded-* headers set by a trusted reverse proxy instead of the direct socket connection.' },
    { level: 'intermediate', question: 'Why disable the X-Powered-By header?', answer: 'It advertises that the server runs Express, which helps attackers fingerprint the stack; removing it costs nothing, though it is only a minor hardening step.' },
    { level: 'advanced', question: 'In what order should application-level middleware be registered?', answer: 'Security headers and CORS first, then body parsers and request logging, then authentication where global, then routers, then the 404 handler and finally the error handler.' },
    { level: 'scenario', question: 'The app works locally but in production req.ip is always the load balancer\'s address. How do you fix it?', answer: 'Set app.set(\'trust proxy\', 1), or the exact number of proxy hops or their addresses, so Express uses the X-Forwarded-For value the load balancer adds instead of the socket address.' },
    { level: 'production', question: 'How would you structure configuration for an Express app with several environments?', answer: 'Load environment variables in one config module, validate types and required keys at start-up, provide a documented .env.example, keep secrets out of Git and pass the config object into createApp.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Factory', task: 'Create createApp() and server.js for a TUC courses API, with a JSON 404 handler.', expected: 'Tests can import createApp.' },
    { level: 'intermediate', title: 'Config', task: 'Add a config module that validates PORT, MONGODB_URI and JWT_SECRET.', expected: 'Clear error when missing.' },
    { level: 'advanced', title: 'Watch', task: 'Run the server with node --watch and observe restarts when routes change.', expected: 'Server restarts on save.' },
  ],
  quiz: [
    { question: 'Where should app.listen be called?', options: ['In app.js', 'In server.js, after configuration is loaded', 'In each router'], answer: 1, explanation: 'Keeping listen out of app.js makes the app importable by tests.' },
    { question: 'What does app.disable(\'x-powered-by\') remove?', options: ['CORS headers', 'The header revealing Express', 'ETags'], answer: 1, explanation: 'It stops Express from sending X-Powered-By: Express.' },
    { question: 'Which built-in Node flag restarts a script on file changes?', options: ['--inspect', '--watch', '--reload'], answer: 1, explanation: 'node --watch restarts the process when imported files change.' },
  ],
  diagrams: [],
};
