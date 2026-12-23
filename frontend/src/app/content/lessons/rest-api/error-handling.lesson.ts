import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'error-handling',
  title: 'Error Handling',
  level: 'intermediate',
  minutes: 14,
  summary: 'How APIs report failures consistently: a central error handler, an error taxonomy that maps domain errors to HTTP status codes, RFC 9457 Problem Details bodies with type, title, status, detail and instance, and generic messages plus request ids that keep stack traces, SQL and internal hosts out of responses.',

  definition: [
    'API error handling is the design of how failures are detected, classified, logged and turned into consistent HTTP responses that clients can act on without learning anything about the server\'s internals.',
  ],
  why: [
    'Inconsistent error shapes force clients to special-case every endpoint, and leaked stack traces, SQL fragments or internal IP addresses give attackers a map of the system (OWASP API8:2023 Security Misconfiguration).',
  ],
  internals: [
    'Central handling: Express 5 forwards rejected promises from async handlers to the error middleware (err, req, res, next); Spring uses @RestControllerAdvice with @ExceptionHandler and ProblemDetail.',
    'Taxonomy: validation (400 or 422), authentication (401), authorization (403), not found (404), conflict (409), rate limiting (429), and unexpected failures (500), with 502, 503 and 504 for upstream problems.',
    'RFC 9457 Problem Details (which replaced RFC 7807) uses media type application/problem+json and the members type (a URI), title, status, detail and instance, plus extensions such as errors or traceId.',
    'Do not leak internals: log the full error with a request id on the server, and return a generic message with the same id so support can find the log entry. Translate database errors such as duplicate keys into domain errors.',
    'Expected errors (bad input, missing resources) are part of the contract and logged quietly; unexpected errors are bugs and should be logged loudly and alerted on.',
  ],
  syntax: [
    {
      title: 'Problem details response',
      level: 'beginner',
      language: 'text',
      code: `HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/validation",
  "title": "Invalid request body",
  "status": 422,
  "errors": [{ "path": "email", "message": "Invalid email" }]
}`,
    },
  ],
  examples: [
    {
      title: 'Central error handling in Express 5',
      level: 'beginner',
      language: 'javascript',
      filename: 'central-errors.js',
      code: `const express = require('express');
const app = express();
const courses = new Map([['java', { id: 'java', title: 'Java' }]]);
const findCourse = async (id) => courses.get(id);
const loadStats = async () => {
  throw new Error('connect ECONNREFUSED 10.0.0.5:5432');
};

app.get('/courses/:id', async (req, res) => {
  const course = await findCourse(req.params.id);
  if (!course) return res.status(404).json({ error: { code: 'COURSE_NOT_FOUND', message: \`No course \${req.params.id}\` } });
  res.json(course);
});
app.get('/stats', async (req, res) => {
  res.json(await loadStats());
});
app.use((req, res) => res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: \`\${req.method} \${req.path} does not exist\` } }));
app.use((err, req, res, next) => {
  console.log('server log:', err.message);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong' } });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/courses/java', '/courses/rust', '/stats', '/nope']) {
    const res = await fetch(base + path);
    console.log(res.status, await res.text());
  }
  server.close();
});`,
      output: `200 {"id":"java","title":"Java"}
404 {"error":{"code":"COURSE_NOT_FOUND","message":"No course rust"}}
server log: connect ECONNREFUSED 10.0.0.5:5432
500 {"error":{"code":"INTERNAL","message":"Something went wrong"}}
404 {"error":{"code":"ROUTE_NOT_FOUND","message":"GET /nope does not exist"}}`,
      runnable: true,
      steps: [
        'Run with `node central-errors.js` after `npm install express`.',
        'Express 5 passes the rejected promise from the async /stats handler to the error middleware automatically; Express 4 needed try/catch or a wrapper.',
        'The internal address appears only in the server log, while the client gets a stable code and a generic message. The 404 middleware sits after all routes, the error handler last.',
      ],
    },
    {
      title: 'An error taxonomy with Problem Details',
      level: 'intermediate',
      language: 'javascript',
      filename: 'problem-errors.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());

class AppError extends Error {
  constructor(status, type, title, detail, extra = {}) {
    super(detail);
    Object.assign(this, { status, type, title, extra });
  }
}
class NotFoundError extends AppError {
  constructor(what, id) { super(404, 'not-found', 'Resource not found', \`\${what} \${id} does not exist\`); }
}
class ConflictError extends AppError {
  constructor(detail) { super(409, 'conflict', 'Conflict', detail); }
}
class ValidationError extends AppError {
  constructor(errors) { super(422, 'validation', 'Validation failed', 'The request body is invalid', { errors }); }
}

const emails = new Set(['asha@example.com']);
app.get('/users/:id', (req, res) => {
  throw new NotFoundError('User', req.params.id);
});
app.post('/users', (req, res) => {
  const email = req.body?.email;
  if (typeof email !== 'string' || !email.includes('@')) throw new ValidationError([{ pointer: '/email', detail: 'must be a valid email' }]);
  if (emails.has(email)) throw new ConflictError('Email is already registered');
  emails.add(email);
  res.status(201).json({ email });
});

app.use((err, req, res, next) => {
  const known = err instanceof AppError ? err
    : err.type === 'entity.parse.failed' ? new AppError(400, 'malformed-json', 'Malformed JSON', 'The body is not valid JSON')
      : new AppError(500, 'internal', 'Internal Server Error', 'An unexpected error occurred');
  res.status(known.status).type('application/problem+json').send(JSON.stringify({
    type: \`https://tuc.example.com/problems/\${known.type}\`,
    title: known.title,
    status: known.status,
    detail: known.message,
    instance: req.originalUrl,
    ...known.extra,
  }));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const post = (body) => fetch(\`\${base}/users\`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
  const responses = [
    await fetch(\`\${base}/users/u404\`),
    await post(JSON.stringify({ email: 'asha@example.com' })),
    await post(JSON.stringify({ email: 'bad' })),
    await post('{bad'),
  ];
  console.log('content-type:', responses[0].headers.get('content-type'));
  for (const res of responses) console.log(res.status, await res.text());
  server.close();
});`,
      output: `content-type: application/problem+json; charset=utf-8
404 {"type":"https://tuc.example.com/problems/not-found","title":"Resource not found","status":404,"detail":"User u404 does not exist","instance":"/users/u404"}
409 {"type":"https://tuc.example.com/problems/conflict","title":"Conflict","status":409,"detail":"Email is already registered","instance":"/users"}
422 {"type":"https://tuc.example.com/problems/validation","title":"Validation failed","status":422,"detail":"The request body is invalid","instance":"/users","errors":[{"pointer":"/email","detail":"must be a valid email"}]}
400 {"type":"https://tuc.example.com/problems/malformed-json","title":"Malformed JSON","status":400,"detail":"The body is not valid JSON","instance":"/users"}`,
      runnable: true,
      steps: [
        'Run with `node problem-errors.js` after `npm install express`.',
        'Route handlers only throw typed errors; the single error middleware turns each class into an RFC 9457 Problem Details body with the right status.',
        'Parser errors and unknown exceptions are mapped too, so every failure, expected or not, has the same shape for the Angular client to handle.',
      ],
    },
    {
      title: 'Not leaking internals, with request ids',
      level: 'advanced',
      language: 'javascript',
      filename: 'safe-errors.js',
      code: `const express = require('express');
const crypto = require('node:crypto');

function makeApp(mode) {
  const app = express();
  app.use((req, res, next) => {
    req.id = req.get('X-Request-Id') ?? crypto.randomUUID();
    res.set('X-Request-Id', req.id);
    next();
  });
  app.post('/users', async () => {
    const err = new Error('E11000 duplicate key error collection: tuc.users index: email_1 dup key: { email: "asha@example.com" }');
    err.code = 11000;
    throw err;
  });
  app.get('/profile', async () => {
    const user = undefined;
    return user.name;
  });
  app.use((err, req, res, next) => {
    console.log(\`[\${mode}] log \${req.id}: \${err.name}: \${err.message}\`);
    if (err.code === 11000) return res.status(409).json({ title: 'Email is already registered', status: 409, requestId: req.id });
    const body = { title: 'Internal Server Error', status: 500, requestId: req.id };
    if (mode === 'development') body.debug = \`\${err.name}: \${err.message}\`;
    res.status(500).json(body);
  });
  return app;
}

async function run(mode) {
  const server = makeApp(mode).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const [method, path, id] of [['POST', '/users', 'req-1'], ['GET', '/profile', 'req-2']]) {
    const res = await fetch(base + path, { method, headers: { 'X-Request-Id': id } });
    console.log(mode, res.status, await res.text());
  }
  server.close();
}
run('production').then(() => run('development'));`,
      output: `[production] log req-1: Error: E11000 duplicate key error collection: tuc.users index: email_1 dup key: { email: "asha@example.com" }
production 409 {"title":"Email is already registered","status":409,"requestId":"req-1"}
[production] log req-2: TypeError: Cannot read properties of undefined (reading 'name')
production 500 {"title":"Internal Server Error","status":500,"requestId":"req-2"}
[development] log req-1: Error: E11000 duplicate key error collection: tuc.users index: email_1 dup key: { email: "asha@example.com" }
development 409 {"title":"Email is already registered","status":409,"requestId":"req-1"}
[development] log req-2: TypeError: Cannot read properties of undefined (reading 'name')
development 500 {"title":"Internal Server Error","status":500,"requestId":"req-2","debug":"TypeError: Cannot read properties of undefined (reading 'name')"}`,
      runnable: true,
      steps: [
        'Run with `node safe-errors.js` after `npm install express`; the test sends fixed X-Request-Id values so the output is reproducible, and the server generates a UUID when none is sent.',
        'The MongoDB duplicate-key error (code 11000) is translated into a domain-level 409, so the collection and index names never reach the client.',
        'The unexpected TypeError is logged in full on the server, but only the development build adds a debug field. In production the client gets a request id that support can search for in the logs.',
      ],
    },
  ],
  lineByLine: [
    { code: '`app.use((err, req, res, next) => ...)`', note: 'Express recognizes four-argument middleware as an error handler.' },
    { code: '`type(\'application/problem+json\')`', note: 'The RFC 9457 media type for problem details.' },
    { code: '`if (err.code === 11000)`', note: 'Translates a database error into a domain error.' },
  ],
  realWorld: [
    'TUC\'s backend has one error middleware that turns typed application errors into Problem Details, attaches the request id, and never sends stack traces outside development.',
  ],
  mistakes: [
    { mistake: 'Sending err.stack or err.message to clients.', fix: 'Log them server-side and return a generic message.' },
    { mistake: 'Different error shapes per endpoint.', fix: 'Use one Problem Details format everywhere.' },
    { mistake: 'Returning 200 with an error flag in the body.', fix: 'Use the correct HTTP status code.' },
  ],
  bestPractices: [
    'Handle errors in one central place.',
    'Use one documented error format everywhere.',
    'Log details server-side and return a request id.',
  ],
  interview: [
    { level: 'beginner', question: 'What does a good API error response contain?', answer: 'A correct status code and a consistent body such as RFC 9457 Problem Details: a type URI, a human-readable title and detail, the instance path, and extensions like field errors or a request id.' },
    { level: 'beginner', question: 'How do you handle errors centrally in Express and in Spring Boot?', answer: 'Express uses a final four-argument error middleware that receives thrown or rejected errors; Spring uses a @RestControllerAdvice class whose @ExceptionHandler methods return ProblemDetail or ResponseEntity.' },
    { level: 'intermediate', question: 'Why must stack traces and database messages stay out of responses?', answer: 'They reveal frameworks, file paths, table and index names, queries and internal hosts, which help attackers plan injection and other attacks, and they mean nothing to end users.' },
    { level: 'intermediate', question: 'How do request ids help with error handling?', answer: 'Every log line and every error response carries the same id, so a user or the frontend can report it and engineers can find the exact server-side log entry with the full details.' },
    { level: 'advanced', question: 'What is the difference between expected and unexpected errors?', answer: 'Expected errors such as validation failures or missing resources are normal API outcomes with 4xx codes; unexpected ones are bugs or outages with 5xx codes that should trigger logs, alerts and fixes.' },
    { level: 'scenario', question: 'Clients report that some failed requests return HTML error pages instead of JSON. What is wrong?', answer: 'Some errors bypass the JSON error handler, for example unmatched routes, body-parser failures or proxy errors; add a JSON 404 handler and a catch-all error middleware and configure the proxy\'s error pages.' },
    { level: 'production', question: 'Should a duplicate email on registration return 409 or 422?', answer: '409 Conflict describes a clash with existing state, while 422 describes invalid input; either is defensible, but many teams return a generic message to avoid revealing which emails are registered.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Central', task: 'Add a 404 handler and an error middleware with a stable error shape.', expected: 'Async errors return JSON.' },
    { level: 'intermediate', title: 'Problems', task: 'Define typed errors and map them to Problem Details.', expected: 'Each error class has a status.' },
    { level: 'advanced', title: 'Safe', task: 'Add request ids and hide internals in production.', expected: 'Logs and responses share the id.' },
  ],
  quiz: [
    { question: 'Which media type does RFC 9457 define?', options: ['application/error+json', 'application/problem+json', 'text/error'], answer: 1, explanation: 'Problem Details use application/problem+json.' },
    { question: 'How many arguments does Express error middleware take?', options: ['Two', 'Three', 'Four'], answer: 2, explanation: 'The err parameter comes first, before req, res and next.' },
    { question: 'What should production 500 responses include?', options: ['The stack trace', 'A generic message and request id', 'The SQL query'], answer: 1, explanation: 'Details stay in server logs.' },
  ],
  diagrams: [],
};
