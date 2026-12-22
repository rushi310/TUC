import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'custom-middleware',
  title: 'Custom Middleware',
  level: 'intermediate',
  minutes: 15,
  summary: 'Writing your own Express 5 middleware: the (req, res, next) signature, request timing and request ids, configurable middleware factories, attaching data to req and res.locals, short-circuiting with a response, async middleware and per-route versus global registration.',

  definition: [
    'Custom middleware is a function you write with the signature `(req, res, next)` that runs during the request pipeline to inspect or modify the request and response, end the request, or pass control on with `next()`.',
  ],
  why: [
    'Cross-cutting needs such as request ids, timing, authentication, feature flags and maintenance mode belong in middleware, so they are written once instead of repeated in every handler.',
  ],
  internals: [
    'A middleware must do one of two things: send a response, or call `next()`; doing neither leaves the request hanging until the client times out.',
    'A factory function such as `requireRole(\'admin\')` returns a middleware configured by its arguments.',
    'Data for later handlers goes on `req` (for example `req.user`) or on `res.locals`, which lives for one request.',
    'To run code after the response, listen for `res.on(\'finish\')`; code after `next()` does not wait for async handlers to finish.',
    'In Express 5, a middleware that returns a rejected promise is forwarded to the error handler automatically, just like route handlers.',
  ],
  syntax: [
    {
      title: 'Middleware shape',
      level: 'beginner',
      language: 'javascript',
      code: `function requestTimer(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(\`\${req.method} \${req.originalUrl} \${res.statusCode} \${ms.toFixed(1)}ms\`);
  });
  next();
}
app.use(requestTimer);`,
    },
  ],
  examples: [
    {
      title: 'Request id and logging on finish',
      level: 'beginner',
      language: 'javascript',
      filename: 'request-id.js',
      code: `const express = require('express');
const { randomUUID } = require('node:crypto');

function requestId(req, res, next) {
  const incoming = req.get('X-Request-Id');
  req.id = incoming && /^[\\w-]{8,64}$/.test(incoming) ? incoming : randomUUID();
  res.set('X-Request-Id', req.id);
  next();
}

const logLines = [];
function requestLogger(req, res, next) {
  res.on('finish', () => logLines.push(\`\${req.id.length === 36 ? '<generated>' : req.id} \${req.method} \${req.originalUrl} -> \${res.statusCode}\`));
  next();
}

const app = express();
app.use(requestId, requestLogger);
app.get('/courses', (req, res) => res.json({ requestId: req.id === res.get('X-Request-Id') }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const a = await fetch(\`\${base}/courses\`);
  console.log('generated id length:', a.headers.get('x-request-id').length, await a.text());
  const b = await fetch(\`\${base}/courses\`, { headers: { 'X-Request-Id': 'client-trace-0001' } });
  console.log('propagated id:', b.headers.get('x-request-id'));
  const c = await fetch(\`\${base}/missing\`, { headers: { 'X-Request-Id': '<script>' } });
  console.log('unsafe id replaced:', c.headers.get('x-request-id') !== '<script>');
  setTimeout(() => { console.log(logLines.join('\\n')); server.close(); }, 50);
});`,
      output: `generated id length: 36 {"requestId":true}
propagated id: client-trace-0001
unsafe id replaced: true
<generated> GET /courses -> 200
client-trace-0001 GET /courses -> 200
<generated> GET /missing -> 404`,
      runnable: true,
      steps: [
        'One middleware gives every request an id, reusing a safe incoming id so traces can follow a request across services.',
        'Untrusted header values are validated before they are echoed back or written into logs.',
        'The logger records the final status, including the 404, because it listens for the `finish` event rather than logging before the handler runs.',
      ],
    },
    {
      title: 'Configurable middleware factories',
      level: 'intermediate',
      language: 'javascript',
      filename: 'factories.js',
      code: `const express = require('express');

function requireHeader(name, allowed) {
  return (req, res, next) => {
    const value = req.get(name);
    if (!allowed.includes(value)) {
      return res.status(400).json({ error: \`\${name} must be one of \${allowed.join(', ')}\` });
    }
    next();
  };
}

function maintenanceMode(isOn) {
  return (req, res, next) => (isOn() ? res.status(503).set('Retry-After', '120').json({ error: 'Down for maintenance' }) : next());
}

let maintenance = false;
const app = express();
app.use(maintenanceMode(() => maintenance));
app.get('/v/courses', requireHeader('Accept-Version', ['1', '2']), (req, res) => res.json({ version: req.get('Accept-Version') }));

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/v/courses\`;
  const show = async (label, headers) => {
    const res = await fetch(url, { headers });
    console.log(label.padEnd(16), res.status, res.headers.get('retry-after') ?? '-', await res.text());
  };
  await show('version 2', { 'Accept-Version': '2' });
  await show('version 9', { 'Accept-Version': '9' });
  maintenance = true;
  await show('maintenance on', { 'Accept-Version': '2' });
  server.close();
});`,
      output: `version 2        200 - {"version":"2"}
version 9        400 - {"error":"Accept-Version must be one of 1, 2"}
maintenance on   503 120 {"error":"Down for maintenance"}`,
      runnable: true,
      steps: [
        'A factory takes options and returns the real middleware, so one function serves many routes with different settings.',
        '`maintenanceMode` receives a function, so the flag can change at runtime without re-registering middleware.',
        'Middleware that ends the request (400, 503) does not call `next()`, so the route handler never runs.',
      ],
    },
    {
      title: 'Async middleware and res.locals',
      level: 'advanced',
      language: 'javascript',
      filename: 'async-middleware.js',
      code: `const express = require('express');

const featureStore = {
  async flagsFor(userId) {
    await new Promise((r) => setTimeout(r, 5));
    if (userId === 'broken') throw new Error('flag service unavailable');
    return { newDashboard: userId === 'asha' };
  },
};

async function loadFeatureFlags(req, res, next) {
  // Express 5: if this promise rejects, the error handler receives it
  res.locals.flags = await featureStore.flagsFor(req.get('X-User') ?? 'guest');
  next();
}

const app = express();
app.use(loadFeatureFlags);
app.get('/dashboard', (req, res) => res.json({ layout: res.locals.flags.newDashboard ? 'new' : 'classic' }));
app.use((err, req, res, next) => res.status(503).json({ error: err.message }));

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/dashboard\`;
  for (const user of ['asha', 'ravi', 'broken']) {
    const res = await fetch(url, { headers: { 'X-User': user } });
    console.log(user.padEnd(7), res.status, await res.text());
  }
  server.close();
});`,
      output: `asha    200 {"layout":"new"}
ravi    200 {"layout":"classic"}
broken  503 {"error":"flag service unavailable"}`,
      runnable: true,
      steps: [
        '`res.locals` is a per-request object meant for passing data from middleware to handlers and templates.',
        'The async middleware has no try/catch; Express 5 catches the rejection and calls the error handler.',
        'In Express 4 the same code would leave the "broken" request hanging, which is why older code wraps async middleware in helpers.',
      ],
    },
  ],
  lineByLine: [
    { code: 'function auth(req, res, next) { if (!req.user) res.status(401).end(); next(); }', note: 'Responds and then calls next, so the protected handler still runs; return after responding.' },
    { code: 'app.use((req, res, next) => { doWork(); })', note: 'Never calls next or responds, so every request hangs.' },
  ],
  realWorld: [
    'TUC\'s API has four custom middleware: `requestId` (sets X-Request-Id), `requestLogger` (logs method, path, status and duration on finish), `authenticate` (verifies the access token) and `requireRole(...roles)`.',
  ],
  mistakes: [
    { mistake: 'Storing per-request data in a module-level variable.', fix: 'Concurrent requests overwrite each other; use req or res.locals.' },
    { mistake: 'Logging status before the handler runs.', fix: 'Listen for res.on(\'finish\') to log the final status.' },
  ],
  bestPractices: [
    'Keep each middleware focused on one job.',
    'Use factories for configurable behaviour.',
    'Always either respond or call next.',
  ],
  interview: [
    { level: 'beginner', question: 'What must every Express middleware do?', answer: 'Either end the request-response cycle by sending a response, or call next() to pass control on, or call next(err) to skip to error handling; doing none of these leaves the client waiting.' },
    { level: 'beginner', question: 'What is a middleware factory?', answer: 'A function that accepts configuration such as allowed roles or limits and returns a configured (req, res, next) function, letting one implementation be reused with different options per route.' },
    { level: 'intermediate', question: 'What is res.locals used for?', answer: 'It is an object scoped to a single request where middleware can store data, such as the current user or feature flags, for later handlers and view templates to read.' },
    { level: 'intermediate', question: 'How do you run code after the response has been sent?', answer: 'Register a listener on res.on(\'finish\') (or \'close\' for aborted connections) inside the middleware; code placed after next() runs before async handlers complete, so it cannot see the final status.' },
    { level: 'advanced', question: 'How does Express 5 treat async middleware that throws?', answer: 'If the middleware returns a promise that rejects, Express catches it and forwards the error to the next error-handling middleware, so explicit try/catch or wrapper libraries are no longer required.' },
    { level: 'scenario', question: 'Requests to one route hang forever while others work. How do you debug it?', answer: 'Look for a middleware or handler on that route that neither responds nor calls next, including a branch that silently returns or an awaited promise that never settles; add logging on entry and on finish to find where the chain stops.' },
    { level: 'production', question: 'How would you design authentication and authorisation middleware for an API?', answer: 'An authenticate middleware verifies the token and sets req.user or returns 401; a requireRole(...roles) factory checks req.user.role and returns 403; ownership checks live in services that compare the resource owner with req.user.id.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Timer', task: 'Write middleware that adds an X-Response-Time header and logs slow requests over 200 ms.', expected: 'Header present on every response.' },
    { level: 'intermediate', title: 'Factory', task: 'Build requireRole(...roles) and protect two routes with different roles.', expected: '403 for wrong roles.' },
    { level: 'advanced', title: 'Locals', task: 'Load the current course in middleware into res.locals and use it in three handlers.', expected: 'One lookup per request.' },
  ],
  quiz: [
    { question: 'What happens if middleware never calls next() or responds?', options: ['Express calls next automatically', 'The request hangs', 'A 404 is sent'], answer: 1, explanation: 'Express waits for the middleware, so the client hangs until a timeout.' },
    { question: 'Where should per-request data be stored?', options: ['A global variable', 'req or res.locals', 'process.env'], answer: 1, explanation: 'These objects belong to one request, so concurrent requests cannot interfere.' },
    { question: 'How can middleware log the final status code?', options: ['Log before next()', 'Listen for res.on(\'finish\')', 'Read req.statusCode'], answer: 1, explanation: 'The finish event fires after the response is complete.' },
  ],
  diagrams: [],
};
