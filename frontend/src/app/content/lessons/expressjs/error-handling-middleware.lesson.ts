import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'error-handling-middleware',
  title: 'Error Handling Middleware',
  level: 'intermediate',
  minutes: 16,
  summary: 'Centralised error handling in Express 5: the four-argument (err, req, res, next) signature, calling next(err), automatic forwarding of async errors, custom error classes with status codes, a JSON 404 handler, hiding internal details in production, and checking res.headersSent.',

  definition: [
    'Error-handling middleware is middleware declared with four parameters, `(err, req, res, next)`, which Express calls only when an error is passed with `next(err)` or thrown or rejected by a handler.',
  ],
  why: [
    'A single error handler gives every endpoint the same error format, correct status codes and safe messages, and keeps try/catch noise out of controllers.',
  ],
  internals: [
    'Express recognises an error handler by its four declared parameters; register it after all routes and the 404 handler.',
    'Synchronous throws and, in Express 5, rejected promises from handlers are forwarded automatically; errors from callbacks or timers must be passed with `next(err)`.',
    'Define an `AppError` class with `status` and `code`, throw it from services, and translate it in the handler.',
    'Log the full error with its stack on the server, but send only a safe message for 500s in production.',
    'If `res.headersSent` is true, delegate to `next(err)` so Express closes the connection rather than trying to send a second response.',
  ],
  syntax: [
    {
      title: 'Error handler shape',
      level: 'beginner',
      language: 'javascript',
      code: `// last in app.js, after all routes
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status ?? 500).json({ error: err.status ? err.message : 'Internal server error' });
});`,
    },
  ],
  examples: [
    {
      title: 'A 404 handler and a central error handler',
      level: 'beginner',
      language: 'javascript',
      filename: 'error-basics.js',
      code: `const express = require('express');

const app = express();
app.use(express.json());

app.get('/divide', (req, res) => {
  const b = Number(req.query.b);
  if (b === 0) throw Object.assign(new Error('Cannot divide by zero'), { status: 400 });
  res.json({ result: Number(req.query.a) / b });
});
app.get('/crash', () => { null.boom; });

app.use((req, res) => res.status(404).json({ error: \`No route for \${req.method} \${req.path}\` }));
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ error: status < 500 ? err.message : 'Internal server error' });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/divide?a=10&b=4', '/divide?a=1&b=0', '/crash', '/nope']) {
    const res = await fetch(base + path);
    console.log(path.padEnd(17), res.status, await res.text());
  }
  const res = await fetch(base + '/divide', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  console.log('malformed body'.padEnd(17), res.status, await res.text());
  server.close();
});`,
      output: `/divide?a=10&b=4  200 {"result":2.5}
/divide?a=1&b=0   400 {"error":"Cannot divide by zero"}
/crash            500 {"error":"Internal server error"}
/nope             404 {"error":"No route for GET /nope"}
malformed body    400 {"error":"Expected property name or '}' in JSON at position 1 (line 1 column 2)"}`,
      runnable: true,
      steps: [
        'A synchronous throw in a handler reaches the error handler automatically.',
        'The TypeError from `/crash` is hidden behind a generic message, so internal details do not leak.',
        'The JSON parser\'s error has status 400, so its message is shown; you may prefer a fixed message such as "Malformed JSON" for parser errors.',
      ],
    },
    {
      title: 'Custom error classes and async services',
      level: 'intermediate',
      language: 'javascript',
      filename: 'app-errors.js',
      code: `const express = require('express');

class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
const NotFound = (what) => new AppError(404, 'NOT_FOUND', \`\${what} not found\`);
const Validation = (details) => new AppError(422, 'VALIDATION_FAILED', 'Request is invalid', details);

const enrolmentService = {
  async enrol(courseId, body) {
    if (courseId !== 'node') throw NotFound('Course');
    const problems = [];
    if (!body.email?.includes('@')) problems.push({ field: 'email', message: 'must be an email address' });
    if (!body.name) problems.push({ field: 'name', message: 'is required' });
    if (problems.length) throw Validation(problems);
    return { courseId, email: body.email };
  },
};

const app = express();
app.use(express.json());
app.post('/courses/:id/enrolments', async (req, res) => {
  res.status(201).json(await enrolmentService.enrol(req.params.id, req.body));   // no try/catch in Express 5
});
app.use((err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
  }
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const post = async (id, body) => {
    const res = await fetch(\`\${base}/courses/\${id}/enrolments\`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    console.log(res.status, await res.text());
  };
  await post('node', { name: 'Asha', email: 'asha@tuc.dev' });
  await post('rust', { name: 'Asha', email: 'asha@tuc.dev' });
  await post('node', { email: 'nope' });
  server.close();
});`,
      output: `201 {"courseId":"node","email":"asha@tuc.dev"}
404 {"error":{"code":"NOT_FOUND","message":"Course not found"}}
422 {"error":{"code":"VALIDATION_FAILED","message":"Request is invalid","details":[{"field":"email","message":"must be an email address"},{"field":"name","message":"is required"}]}}`,
      runnable: true,
      steps: [
        'Services throw meaningful errors without knowing anything about HTTP responses; the handler maps them to JSON.',
        'The route has no try/catch: Express 5 forwards the rejected promise from the async handler.',
        'Every error response has the same shape, so the Angular client can handle them with one interceptor.',
      ],
    },
    {
      title: 'Callback errors, headersSent and production logging',
      level: 'advanced',
      language: 'javascript',
      filename: 'error-advanced.js',
      code: `const express = require('express');
const fs = require('node:fs');

const logged = [];
const app = express();

app.get('/file', (req, res, next) => {
  fs.readFile('/definitely/missing/file.txt', 'utf8', (err, text) => {
    if (err) return next(err);           // callbacks are not caught automatically
    res.send(text);
  });
});

app.get('/stream', (req, res) => {
  res.write('partial data...');           // headers already sent
  throw new Error('failed mid-response');
});

app.use((err, req, res, next) => {
  logged.push(\`\${req.method} \${req.path}: \${err.code ?? err.message}\`);
  if (res.headersSent) return next(err);  // let Express close the connection
  const status = err.code === 'ENOENT' ? 404 : 500;
  res.status(status).json({ error: status === 404 ? 'File not found' : 'Internal server error' });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const res = await fetch(\`\${base}/file\`);
  console.log('/file', res.status, await res.text());
  try {
    const s = await fetch(\`\${base}/stream\`);
    await s.text();
    console.log('/stream completed unexpectedly');
  } catch (err) {
    console.log('/stream aborted by the server:', err.name);
  }
  console.log(logged.join('\\n'));
  server.close();
});`,
      output: `/file 404 {"error":"File not found"}
/stream aborted by the server: TypeError
GET /file: ENOENT
GET /stream: failed mid-response`,
      runnable: true,
      steps: [
        'Errors inside callbacks happen after the handler has returned, so they must be passed explicitly with `next(err)`.',
        'After part of a response is sent, a JSON error cannot be sent; passing the error on lets Express destroy the socket, and the client sees a failed request.',
        'Logging happens for both errors, even though only one could be turned into a clean response.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.use((err, req, res) => res.status(500).json(...))', note: 'With three parameters Express treats it as normal middleware; declare all four, including next.' },
    { code: 'res.status(500).json({ error: err.stack })', note: 'Exposes file paths and library versions to attackers; log the stack, send a generic message.' },
  ],
  realWorld: [
    'TUC\'s error handler returns `{ error: { code, message, requestId } }`; validation errors carry a `details` array, and unexpected errors are logged with the request id and returned as a generic 500.',
  ],
  mistakes: [
    { mistake: 'Wrapping every async handler in try/catch in Express 5.', fix: 'Rejections are forwarded automatically; catch only to add context or recover.' },
    { mistake: 'Registering the error handler before routes.', fix: 'Express only calls error handlers that come after the failing middleware.' },
  ],
  bestPractices: [
    'Throw typed errors from services and translate them in one place.',
    'Never send stack traces to clients in production.',
    'Include a request id so users can report errors.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Express recognise error-handling middleware?', answer: 'By its function length: a middleware declared with exactly four parameters, (err, req, res, next), is skipped during normal processing and invoked only when an error has been passed along.' },
    { level: 'beginner', question: 'How do errors reach the error handler in Express 5?', answer: 'Synchronous throws and rejected promises from handlers and middleware are forwarded automatically; errors in callbacks, timers or event emitters must be passed manually with next(err).' },
    { level: 'intermediate', question: 'Why use custom error classes in an Express API?', answer: 'They let services signal intent, such as not found or forbidden, with a status and machine-readable code, and let one handler translate them into consistent responses without HTTP logic in business code.' },
    { level: 'intermediate', question: 'What is the difference between the 404 handler and the error handler?', answer: 'The 404 handler is ordinary three-argument middleware placed after all routes that runs when nothing matched; the error handler has four arguments and runs only when an error was raised.' },
    { level: 'advanced', question: 'What should a production error response contain?', answer: 'A stable error code, a human-readable message that is safe to show and a request id for support, but never stack traces, SQL or internal paths, which are logged on the server instead.' },
    { level: 'scenario', question: 'Clients sometimes get a truncated download and the logs show "Cannot set headers after they are sent". What is happening?', answer: 'An error occurs after streaming started and the error handler tries to send JSON; check res.headersSent and delegate to next(err) so the connection is closed, and fix the underlying stream error.' },
    { level: 'production', question: 'How would you handle errors from Mongoose in a central handler?', answer: 'Map ValidationError to 422 with field details, CastError for bad ObjectIds to 400, duplicate key error 11000 to 409, and everything else to a logged 500 with a generic message.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Format', task: 'Create an AppError class and a handler that returns { error: { code, message, requestId } }.', expected: 'All errors share the format.' },
    { level: 'intermediate', title: 'Map', task: 'Map JSON parser errors to 400 MALFORMED_JSON and oversized bodies to 413.', expected: 'Tested with curl.' },
    { level: 'advanced', title: 'Callback', task: 'Convert a callback-based file route so read errors reach the handler.', expected: '404 for missing files.' },
  ],
  quiz: [
    { question: 'How many parameters must an error handler declare?', options: ['2', '3', '4'], answer: 2, explanation: 'Express detects error handlers by their four declared parameters.' },
    { question: 'What should the handler do if res.headersSent is true?', options: ['Send JSON anyway', 'Call next(err)', 'Ignore the error'], answer: 1, explanation: 'Delegating lets Express close the connection safely.' },
    { question: 'Which errors are NOT forwarded automatically in Express 5?', options: ['Rejected promises from handlers', 'Synchronous throws', 'Errors inside fs callbacks'], answer: 2, explanation: 'Callbacks run later, outside Express\'s try/catch, so use next(err).' },
  ],
  diagrams: [],
};
