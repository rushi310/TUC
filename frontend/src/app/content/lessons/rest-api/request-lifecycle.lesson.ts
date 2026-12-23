import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'request-lifecycle',
  title: 'REST API Request Lifecycle',
  level: 'intermediate',
  minutes: 18,
  summary: 'Follow one REST request from an Angular HttpClient call to the database and back: DNS, TLS and the load balancer, then Express or Spring middleware, routing, controller, service and repository layers, the database query, response serialisation, and the error path, with a traced Express example.',

  definition: [
    'The request lifecycle is the ordered sequence of steps an API request passes through, across the network and inside the server, from the moment the client sends it until the response is delivered or fails.',
  ],
  why: [
    'When a request is slow or fails, knowing every hop tells you where to look: a CORS error is browser-side, a 502 is the proxy, a 401 is middleware and a 500 is usually in the service or database.',
  ],
  internals: [
    'Client: HttpClient builds the request, interceptors add the Authorization header, the browser applies CORS (possibly sending an OPTIONS preflight) and resolves DNS, connects and negotiates TLS.',
    'Edge: CDN or load balancer terminates TLS, applies rate limits, and forwards to an app instance with X-Forwarded-* headers.',
    'Server: global middleware (request id, logging, security headers, CORS, body parsing), authentication, routing, validation, then the controller translates HTTP to a service call; the service applies business rules and uses a repository for the database.',
    'Response: the controller maps the result to a DTO and status code; serialisation to JSON; middleware adds headers; the response travels back; Angular interceptors handle errors such as 401 by refreshing the token.',
    'Error path: any layer may throw; a centralised error handler maps known errors (validation 422, not found 404, conflict 409) and unknown ones to 500 with a request id for log correlation.',
  ],
  syntax: [
    {
      title: 'Path through an Express API',
      level: 'beginner',
      language: 'text',
      code: `client → DNS/TLS → load balancer
  → middleware: helmet · cors · body parser · auth · rate limit
  → router → controller (parse + validate input)
  → service (business rules) → repository (database)
  ← controller maps result to status + JSON
  ← error-handling middleware (err, req, res, next) for failures`,
    },
  ],
  examples: [
    {
      title: 'The Angular side of the lifecycle',
      level: 'beginner',
      language: 'typescript',
      filename: 'notes.service.ts',
      code: `import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';

@Service()
export class NotesService {
  private readonly http = inject(HttpClient);

  create(topicId: string, text: string) {
    return this.http.post<{ id: string; text: string }>(\`/api/v1/topics/\${topicId}/notes\`, { text });
  }
}

// In a component:
// this.notes.create('http', 'Status codes have classes').subscribe((note) => console.log('saved', note.id));`,
      output: `saved 6650f1c2a9e1b2c3d4e5f601`,
      steps: [
        'The output assumes a running API that stores the note and returns its MongoDB id; an auth interceptor registered with provideHttpClient(withInterceptors(...)) adds the Authorization header first.',
        'Nothing is sent until something subscribes: HttpClient observables are cold.',
        'If the API is on another origin, the browser may send an OPTIONS preflight before the POST because of the JSON Content-Type and Authorization header.',
      ],
    },
    {
      title: 'Tracing a request through server layers',
      level: 'intermediate',
      language: 'javascript',
      filename: 'lifecycle.js',
      code: `const express = require('express');
const trace = [];
const db = { notes: [] };

const repository = { insert: async (note) => { trace.push('repository: insert'); db.notes.push(note); return { id: String(db.notes.length), ...note }; } };
const service = {
  async create(userId, text) {
    trace.push('service: rules');
    if (text.trim().length < 3) throw Object.assign(new Error('text too short'), { status: 422 });
    return repository.insert({ userId, text: text.trim() });
  },
};
const app = express();
let counter = 0;
app.use((req, res, next) => { req.id = \`req-\${++counter}\`; trace.push(\`middleware: id \${req.id}\`); next(); });
app.use(express.json());
app.use((req, res, next) => {
  trace.push('middleware: auth');
  if (req.get('authorization') !== 'Bearer good') return res.status(401).json({ error: 'unauthenticated' });
  req.user = { id: 'u1' };
  next();
});
app.post('/api/v1/notes', async (req, res) => {
  trace.push('controller: map request');
  const note = await service.create(req.user.id, String(req.body.text ?? ''));
  trace.push('controller: 201');
  res.status(201).json(note);
});
app.use((err, req, res, next) => {
  trace.push(\`error handler: \${err.status ?? 500}\`);
  res.status(err.status ?? 500).json({ error: err.message, requestId: req.id });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/v1/notes\`;
  for (const [auth, text] of [['Bearer good', 'HTTP is stateless'], ['Bearer good', 'ok'], ['Bearer bad', 'x']]) {
    trace.length = 0;
    const res = await fetch(url, { method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    console.log(res.status, await res.text());
    console.log('trace: ' + trace.join(' > '));
  }
  server.close();
});`,
      output: `201 {"id":"1","userId":"u1","text":"HTTP is stateless"}
trace: middleware: id req-1 > middleware: auth > controller: map request > service: rules > repository: insert > controller: 201
422 {"error":"text too short","requestId":"req-2"}
trace: middleware: id req-2 > middleware: auth > controller: map request > service: rules > error handler: 422
401 {"error":"unauthenticated"}
trace: middleware: id req-3 > middleware: auth`,
      runnable: true,
      steps: [
        'Each request gets the next id from a counter; real ids come from a UUID or the proxy\'s X-Request-Id, and the trace is cleared before each request.',
        'Express 5 forwards a rejected promise from an async handler to the error handler automatically, so the 422 path needs no try/catch.',
        'The failed authentication stops at middleware: the controller, service and database are never reached.',
      ],
    },
    {
      title: 'Timing each hop with Server-Timing',
      level: 'advanced',
      language: 'javascript',
      filename: 'server-timing.js',
      code: `const express = require('express');
const app = express();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

app.get('/api/v1/dashboard', async (req, res) => {
  const timings = [];
  const measure = async (name, fn) => {
    const start = performance.now();
    const result = await fn();
    timings.push({ name, ms: performance.now() - start });
    return result;
  };
  const progress = await measure('db', async () => { await sleep(30); return { done: 12 }; });
  const view = await measure('render', async () => ({ ...progress, percent: Math.round((progress.done / 40) * 100) }));
  res.set('Server-Timing', timings.map((t) => \`\${t.name};dur=\${t.ms.toFixed(1)}\`).join(', '));
  res.json(view);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/api/v1/dashboard\`);
  const parts = res.headers.get('server-timing').split(', ').map((p) => p.split(';dur='));
  for (const [name, ms] of parts) console.log(name, Number(ms) >= (name === 'db' ? 25 : 0) ? 'measured' : 'too fast?');
  console.log(await res.text());
  server.close();
});`,
      output: `db measured
render measured
{"done":12,"percent":30}`,
      runnable: true,
      steps: [
        'The Server-Timing header reports how long each server stage took; Chrome DevTools shows it in the request\'s Timing tab next to network phases.',
        'The exact durations vary by run, so the example prints only whether each was measured; the database stage includes the simulated 30 ms query.',
        'Comparing network time with server time tells you whether to optimise the client, the network path or the backend.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Putting business rules in controllers', note: 'Hard to test and reuse; move them to services.' },
    { code: 'Catching errors in every route differently', note: 'Inconsistent responses; use one error handler.' },
    { code: 'Logging without a request id', note: 'Cannot correlate logs; add one per request.' },
  ],
  realWorld: [
    'TUC\'s planned backend follows exactly this chain: Angular interceptor, Express middleware, controllers, services, repositories and MongoDB, with one error handler producing consistent JSON errors.',
  ],
  mistakes: [
    { mistake: 'Calling the database from middleware for every route.', fix: 'Load data only where needed.' },
    { mistake: 'Forgetting CORS preflight in the lifecycle.', fix: 'OPTIONS must be answered before the real request.' },
  ],
  bestPractices: [
    'Give every request an id.',
    'Keep HTTP concerns in controllers and rules in services.',
    'Handle errors in one place.',
  ],
  interview: [
    { level: 'beginner', question: 'Describe the lifecycle of a REST request from Angular to MongoDB and back.', answer: 'HttpClient and interceptors build it, the browser handles CORS, DNS and TLS, a proxy forwards it, Express middleware authenticates and parses, the controller calls a service and repository, MongoDB answers, and JSON returns.' },
    { level: 'beginner', question: 'What is the role of each layer: controller, service and repository?', answer: 'The controller handles HTTP input and output, the service holds business rules and orchestration, and the repository encapsulates database queries and mapping.' },
    { level: 'intermediate', question: 'Where should authentication happen in the lifecycle?', answer: 'In middleware or a filter before routing to controllers, so every protected route is covered consistently and handlers receive an already verified user.' },
    { level: 'intermediate', question: 'How do you correlate logs for one request across layers and services?', answer: 'Assign or accept a request id at the edge, attach it to every log line, return it in errors, and propagate it in headers or tracing context to downstream calls.' },
    { level: 'advanced', question: 'What happens when an async Express 5 handler throws?', answer: 'The rejected promise is passed to next(err) automatically, so Express skips remaining handlers and runs the error-handling middleware with four parameters.' },
    { level: 'scenario', question: 'A request takes 3 seconds and the database query takes 50 ms. How do you find the rest?', answer: 'Add Server-Timing or tracing spans per stage, compare DevTools timing phases with server timings, and look for slow middleware, external calls, serialisation or the proxy.' },
    { level: 'production', question: 'Users get 502 errors only during deployments. Which part of the lifecycle is involved?', answer: 'The load balancer is routing to instances that are stopping or not yet ready; add readiness checks, graceful shutdown and connection draining.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Trace', task: 'Add a trace of each layer to your Express API.', expected: 'Trace printed.' },
    { level: 'intermediate', title: 'Diagram', task: 'Draw the lifecycle for login and note creation.', expected: 'Every hop shown.' },
    { level: 'advanced', title: 'Timing', task: 'Add Server-Timing and inspect it in DevTools.', expected: 'Stages visible.' },
  ],
  quiz: [
    { question: 'Which layer should hold business rules?', options: ['Controller', 'Service', 'Middleware'], answer: 1, explanation: 'The service layer holds business rules, so controllers stay thin and the rules can be tested on their own.' },
    { question: 'Where are unknown errors turned into 500 responses?', options: ['Repository', 'Error-handling middleware', 'Browser'], answer: 1, explanation: 'A central error-handling middleware with four arguments turns unexpected errors into 500 responses.' },
    { question: 'What may a browser send before a cross-origin JSON POST?', options: ['HEAD', 'An OPTIONS preflight', 'A redirect'], answer: 1, explanation: 'A cross-origin POST with a JSON body is not a simple request, so the browser first sends an OPTIONS preflight.' },
  ],
  diagrams: [],
};
