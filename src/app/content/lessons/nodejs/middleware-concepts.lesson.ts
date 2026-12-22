import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'middleware-concepts',
  title: 'Middleware Concepts',
  level: 'intermediate',
  minutes: 14,
  summary: 'The middleware pattern in Node.js: a request pipeline of small functions with the (req, res, next) signature, ordering, short-circuiting, passing errors to error handlers, and composing async middleware in the onion model, implemented by hand before using Express.',

  definition: [
    'Middleware is a function that receives the request and response (and a `next` callback), does one job such as logging, parsing or authentication, and then either ends the response or passes control to the next function in the pipeline.',
  ],
  why: [
    'Express, Koa, Fastify hooks and Angular HTTP interceptors all use this pattern; understanding composition explains why order matters and how one bug in a middleware can hang every request.',
  ],
  internals: [
    'A pipeline is an ordered list of functions; each calls `next()` to continue or responds to stop the chain, for example an authentication check returning 401.',
    'Calling `next(err)` skips ordinary middleware and jumps to error-handling middleware, which in Express has four parameters `(err, req, res, next)`.',
    'Order matters: body parsing must run before handlers read the body, and authentication before protected routes.',
    'In the onion model, code before `await next()` runs on the way in and code after it runs on the way out, which is how timing and response logging work.',
    'Middleware should do one thing and attach results to the request object, such as `req.user` or `req.body`.',
  ],
  syntax: [
    {
      title: 'The middleware signature',
      level: 'beginner',
      language: 'javascript',
      code: `function logger(req, res, next) {
  console.log(req.method, req.url);
  next();                         // continue to the next middleware
}
function requireJson(req, res, next) {
  if (req.headers['content-type'] !== 'application/json') return res.writeHead(415).end();
  next();
}`,
    },
  ],
  examples: [
    {
      title: 'Running a pipeline by hand',
      level: 'beginner',
      language: 'javascript',
      filename: 'pipeline.js',
      code: `function runPipeline(middlewares, req, res) {
  let index = 0;
  function next() {
    const fn = middlewares[index++];
    if (fn) fn(req, res, next);
  }
  next();
}

const log = (label) => (req, res, next) => { req.trail.push(label); next(); };
const auth = (req, res, next) => {
  if (!req.headers.authorization) { res.status = 401; req.trail.push('auth: rejected'); return; }
  req.user = 'asha';
  req.trail.push('auth: ok');
  next();
};
const handler = (req, res) => { res.status = 200; req.trail.push(\`handler for \${req.user}\`); };

const stack = [log('request id'), log('logger'), auth, handler];

for (const headers of [{ authorization: 'Bearer token' }, {}]) {
  const req = { headers, trail: [] };
  const res = {};
  runPipeline(stack, req, res);
  console.log(res.status, req.trail.join(' -> '));
}`,
      output: `200 request id -> logger -> auth: ok -> handler for asha
401 request id -> logger -> auth: rejected`,
      runnable: true,
      steps: [
        '`next` advances an index into the list, which is all a basic pipeline is.',
        'The auth middleware short-circuits by responding without calling `next`, so the handler never runs.',
        'Data such as `req.user` is attached by one middleware and read by later ones.',
      ],
    },
    {
      title: 'The onion model with async middleware',
      level: 'intermediate',
      language: 'javascript',
      filename: 'onion.js',
      code: `function compose(middlewares) {
  return function run(ctx) {
    function dispatch(i) {
      const fn = middlewares[i];
      if (!fn) return Promise.resolve();
      return Promise.resolve(fn(ctx, () => dispatch(i + 1)));
    }
    return dispatch(0);
  };
}

const steps = [];
const app = compose([
  async (ctx, next) => {
    steps.push('timer: start');
    await next();
    steps.push(\`timer: end (status \${ctx.status})\`);
  },
  async (ctx, next) => {
    steps.push('headers: in');
    await next();
    ctx.headers['X-Content-Type-Options'] = 'nosniff';   // added on the way out
    steps.push('headers: out');
  },
  async (ctx) => {
    await new Promise((r) => setTimeout(r, 10));        // pretend database call
    ctx.status = 200;
    ctx.body = { courses: 3 };
    steps.push('route');
  },
]);

const ctx = { headers: {} };
app(ctx).then(() => {
  steps.forEach((s) => console.log(s));
  console.log(ctx.status, ctx.headers, ctx.body);
});`,
      output: `timer: start
headers: in
route
headers: out
timer: end (status 200)
200 { 'X-Content-Type-Options': 'nosniff' } { courses: 3 }`,
      runnable: true,
      steps: [
        'Code before `await next()` runs from the outside in; code after it runs from the inside out, like layers of an onion.',
        'The timer can measure the full duration and log the final status because it resumes after everything inside has finished.',
        'This is the model Koa uses; Express middleware can do the same with `res.on(\'finish\')`.',
      ],
    },
    {
      title: 'Error-handling middleware on a real server',
      level: 'advanced',
      language: 'javascript',
      filename: 'error-middleware.js',
      code: `const http = require('node:http');

function createApp() {
  const stack = [];
  const app = (req, res) => {
    let i = 0;
    const next = (err) => {
      const layer = stack[i++];
      if (!layer) {
        res.writeHead(err ? 500 : 404, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ error: err ? 'Internal server error' : 'Not found' }));
      }
      const isErrorHandler = layer.length === 4;
      try {
        if (err && isErrorHandler) return layer(err, req, res, next);
        if (!err && !isErrorHandler) return layer(req, res, next);
        next(err);                                   // skip layers of the wrong kind
      } catch (thrown) {
        next(thrown);
      }
    };
    next();
  };
  app.use = (fn) => stack.push(fn);
  return app;
}

const app = createApp();
app.use((req, res, next) => { req.startedAt = 0; next(); });
app.use((req, res, next) => {
  if (req.url === '/admin' && req.headers['x-role'] !== 'admin') {
    return next(Object.assign(new Error('Admins only'), { status: 403 }));
  }
  next();
});
app.use((req, res, next) => {
  if (req.url === '/boom') throw new Error('secret connection string');
  if (req.url === '/admin' || req.url === '/') return res.end('ok ' + req.url);
  next();
});
app.use((err, req, res, next) => {        // four parameters: error handler
  const status = err.status ?? 500;
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: status < 500 ? err.message : 'Internal server error' }));
});

const server = http.createServer(app);
server.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const calls = [['/', {}], ['/admin', {}], ['/admin', { 'x-role': 'admin' }], ['/boom', {}], ['/missing', {}]];
  for (const [path, headers] of calls) {
    const res = await fetch(base + path, { headers });
    console.log(path, JSON.stringify(headers), res.status, await res.text());
  }
  server.close();
});`,
      output: `/ {} 200 ok /
/admin {} 403 {"error":"Admins only"}
/admin {"x-role":"admin"} 200 ok /admin
/boom {} 500 {"error":"Internal server error"}
/missing {} 404 {"error":"Not found"}`,
      runnable: true,
      steps: [
        '`next(err)` skips normal middleware until it finds a function with four parameters, which is exactly how Express recognises error handlers.',
        'A synchronous throw is caught and turned into `next(err)`, so it reaches the error handler too.',
        'Unknown paths fall off the end of the stack and get the final 404; this toy app trusts an `x-role` header only to show flow, real apps derive roles from a verified token.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.use((req, res, next) => { if (!req.user) res.status(401).send(); next(); })', note: 'After sending 401 it still calls next(), so the route runs and tries to respond again.' },
    { code: 'app.use(errorHandler); app.use(routes);', note: 'An error handler registered before the routes never sees their errors.' },
  ],
  realWorld: [
    'The TUC API pipeline is: request id, logging, security headers, CORS, JSON body parser with limit, rate limiter, authentication on /api/v1, routes, a 404 handler and a final error handler.',
  ],
  mistakes: [
    { mistake: 'Forgetting to call next() in a logging middleware.', fix: 'Every request hangs; call next() once work is done.' },
    { mistake: 'Doing several jobs in one middleware.', fix: 'Split them so each can be reordered and tested.' },
  ],
  bestPractices: [
    'Keep each middleware focused on a single concern.',
    'Always call next() or send a response, never both and never neither.',
    'Put the error handler last.',
  ],
  interview: [
    { level: 'beginner', question: 'What is middleware in a Node web server?', answer: 'A function in the request pipeline with access to the request, the response and a next callback, which performs one task such as logging or authentication and then either responds or passes control on.' },
    { level: 'beginner', question: 'What happens if middleware neither calls next() nor sends a response?', answer: 'The pipeline stops and no response is ever sent, so the client waits until a timeout; every code path must call next exactly once or end the response.' },
    { level: 'intermediate', question: 'Why does the order of middleware matter?', answer: 'Each function runs in registration order and can depend on earlier ones: a body parser must run before handlers read req.body, authentication before protected routes, and the error handler after everything it should catch.' },
    { level: 'intermediate', question: 'What does calling next(err) do in Express-style middleware?', answer: 'It skips the remaining ordinary middleware and routes and transfers control to the next error-handling middleware, the ones declared with four parameters (err, req, res, next).' },
    { level: 'advanced', question: 'Explain the onion model of middleware.', answer: 'Each middleware wraps the rest of the pipeline: code before awaiting next runs on the way in, the inner layers run, then code after it runs on the way out, allowing timing, response headers and logging of the final status.' },
    { level: 'scenario', question: 'A request-logging middleware always logs status 200 even for errors. Why, and how do you fix it?', answer: 'It logs immediately before the route has responded, when res.statusCode is still the default; log inside a res.on(\'finish\') listener or after awaiting next() so the final status is known.' },
    { level: 'production', question: 'How would you design the middleware pipeline for a production REST API?', answer: 'Request id first, then structured logging, security headers, CORS, body parsing with size limits, rate limiting, authentication, route-level authorization and validation, the routes, a 404 handler and finally one central error handler.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Pipeline', task: 'Implement runPipeline with support for next(err) and a final error handler.', expected: 'Errors reach the handler.' },
    { level: 'intermediate', title: 'Timing', task: 'Write a middleware that logs method, path, status and duration after the response finishes.', expected: 'Logs show correct statuses.' },
    { level: 'advanced', title: 'Auth', task: 'Add an authentication middleware that sets req.user from a header and returns 401 otherwise.', expected: 'Protected route needs the header.' },
  ],
  quiz: [
    { question: 'How does Express recognise an error-handling middleware?', options: ['Its name', 'It declares four parameters', 'It is registered first'], answer: 1, explanation: 'Express checks the function\'s length; (err, req, res, next) marks an error handler.' },
    { question: 'What does a middleware do to stop the pipeline deliberately?', options: ['Throws always', 'Sends a response without calling next', 'Calls next twice'], answer: 1, explanation: 'Responding without next short-circuits the chain, as an authentication check does.' },
    { question: 'In the onion model, when does code after await next() run?', options: ['Before the route', 'After the inner middleware and route finish', 'Never'], answer: 1, explanation: 'It runs on the way back out, once the inner layers have completed.' },
  ],
  diagrams: [],
};
