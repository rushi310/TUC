import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'request-and-response-objects',
  title: 'Request and Response Objects',
  level: 'beginner',
  minutes: 14,
  summary: 'The Express 5 request and response objects: req.body, req.params, req.query, req.headers and req.get, req.method, req.path, req.originalUrl and req.ip; res.status, res.json, res.send, res.sendStatus, res.set, res.location, res.redirect and res.type; and sending exactly one response.',

  definition: [
    'In Express, `req` represents the incoming HTTP request and `res` the outgoing response; both extend Node\'s own objects with convenience properties and methods.',
  ],
  why: [
    'Every handler reads input from `req` and writes output with `res`; knowing exactly what each property contains and which helper sets which header avoids most beginner bugs.',
  ],
  internals: [
    'Input: `req.params` (path), `req.query` (query string), `req.body` (after a body parser), `req.get(\'Header-Name\')` (case-insensitive header), `req.ip`, `req.method`.',
    '`req.path` is the path without the query string, `req.originalUrl` the full original URL, and inside a router `req.baseUrl` is the mount path.',
    'Output: `res.status(code)` sets the status and is chainable; `res.json()` and `res.send()` finish the response; `res.sendStatus(code)` sends a status with its standard text.',
    'Headers: `res.set(name, value)`, `res.type(\'text\')`, `res.location(url)`; `res.redirect(301, url)` sends a redirect.',
    'A response can be sent only once; calling `res.json` twice throws ERR_HTTP_HEADERS_SENT, so `return` after responding in branches.',
  ],
  syntax: [
    {
      title: 'The objects at a glance',
      level: 'beginner',
      language: 'javascript',
      code: `app.post('/api/v1/courses/:id/enrol', (req, res) => {
  req.params.id;                 // from the path
  req.query.source;              // from ?source=...
  req.body;                      // parsed by express.json()
  req.get('authorization');      // header, case-insensitive
  return res.status(201).location(\`/api/v1/enrolments/123\`).json({ ok: true });
});`,
    },
  ],
  examples: [
    {
      title: 'Inspecting the request',
      level: 'beginner',
      language: 'javascript',
      filename: 'inspect-request.js',
      code: `const express = require('express');

const app = express();
app.use(express.json());

const router = express.Router();
router.post('/:id/notes', (req, res) => {
  res.json({
    method: req.method,
    baseUrl: req.baseUrl,
    path: req.path,
    originalUrl: req.originalUrl,
    params: req.params,
    query: req.query,
    contentType: req.get('content-type'),
    customHeader: req.get('X-Client-Version'),
    body: req.body,
  });
});
app.use('/api/v1/lessons', router);

const server = app.listen(0, '127.0.0.1', async () => {
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/api/v1/lessons/streams/notes?draft=true\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-client-version': '2.1' },
    body: JSON.stringify({ text: 'Backpressure matters' }),
  });
  console.log(JSON.stringify(await res.json(), null, 2));
  server.close();
});`,
      output: `{
  "method": "POST",
  "baseUrl": "/api/v1/lessons",
  "path": "/streams/notes",
  "originalUrl": "/api/v1/lessons/streams/notes?draft=true",
  "params": {
    "id": "streams"
  },
  "query": {
    "draft": "true"
  },
  "contentType": "application/json",
  "customHeader": "2.1",
  "body": {
    "text": "Backpressure matters"
  }
}`,
      runnable: true,
      steps: [
        'Inside a router, `req.path` is relative to the mount point and `req.baseUrl` holds the mount path; `originalUrl` keeps everything.',
        '`req.get(\'X-Client-Version\')` finds the header even though the client sent it in lower case.',
        'The query value is the string "true", not a boolean.',
      ],
    },
    {
      title: 'Response helpers and the headers they set',
      level: 'intermediate',
      language: 'javascript',
      filename: 'response-helpers.js',
      code: `const express = require('express');

const app = express();
app.post('/courses', (req, res) => res.status(201).location('/courses/42').json({ id: 42 }));
app.delete('/courses/42', (req, res) => res.sendStatus(204));
app.get('/old-courses', (req, res) => res.redirect(301, '/courses'));
app.get('/robots.txt', (req, res) => res.type('text').send('User-agent: *\\nDisallow:'));
app.get('/report', (req, res) => res.set('Cache-Control', 'no-store').send(Buffer.from('PDF-BYTES')));
app.get('/teapot', (req, res) => res.sendStatus(418));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const calls = [['POST', '/courses'], ['DELETE', '/courses/42'], ['GET', '/old-courses'], ['GET', '/robots.txt'], ['GET', '/report'], ['GET', '/teapot']];
  for (const [method, path] of calls) {
    const res = await fetch(base + path, { method, redirect: 'manual' });
    const extra = res.headers.get('location') ?? res.headers.get('cache-control') ?? '';
    console.log(\`\${method} \${path}\`.padEnd(18), res.status, (res.headers.get('content-type') ?? '-').padEnd(32), extra);
  }
  server.close();
});`,
      output: `POST /courses      201 application/json; charset=utf-8  /courses/42
DELETE /courses/42 204 -
GET /old-courses   301 text/plain; charset=utf-8        /courses
GET /robots.txt    200 text/plain; charset=utf-8
GET /report        200 application/octet-stream         no-store
GET /teapot        418 text/plain; charset=utf-8`,
      runnable: true,
      steps: [
        '`res.location` adds the Location header that tells the client where the new resource lives.',
        '`res.sendStatus(204)` sends no body and therefore no Content-Type.',
        '`res.send` picks the content type from the value: a Buffer becomes `application/octet-stream`; `res.type(\'text\')` overrides it.',
      ],
    },
    {
      title: 'Sending exactly one response',
      level: 'advanced',
      language: 'javascript',
      filename: 'one-response.js',
      code: `const express = require('express');

const courses = new Map([['node', { id: 'node' }]]);
const app = express();

app.get('/buggy/:id', (req, res) => {
  const course = courses.get(req.params.id);
  if (!course) res.status(404).json({ error: 'Not found' });   // missing return
  try {
    res.json(course ?? null);
  } catch (err) {
    console.log('second response failed:', err.code);
  }
});

app.get('/fixed/:id', (req, res) => {
  const course = courses.get(req.params.id);
  if (!course) return res.status(404).json({ error: 'Not found' });
  res.json(course);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/buggy/rust', '/fixed/rust', '/fixed/node']) {
    const res = await fetch(base + path);
    console.log(path, res.status, await res.text());
  }
  server.close();
});`,
      output: `second response failed: ERR_HTTP_HEADERS_SENT
/buggy/rust 404 {"error":"Not found"}
/fixed/rust 404 {"error":"Not found"}
/fixed/node 200 {"id":"node"}`,
      runnable: true,
      steps: [
        'Without `return`, execution continues after the 404 and tries to send a second response, which Node refuses.',
        'The client still received the 404 here, but in real code the error would be thrown, logged as a crash or passed to the error handler.',
        '`return res.status(...).json(...)` ends the function in the same line that sends the response, so it is the idiomatic early exit.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (!user) res.status(401).json({ error: \'Login required\' }); res.json(user);', note: 'Missing return: the handler continues and tries to respond twice.' },
    { code: 'req.headers[\'Content-Type\']', note: 'Node lower-cases header names, so this is undefined; use req.get(\'Content-Type\') or the lower-case key.' },
  ],
  realWorld: [
    'A TUC endpoint returned both a 404 and then a 200 when a course was missing, because the handler did not return after the first response; the server logged ERR_HTTP_HEADERS_SENT on every miss until a `return` was added.',
  ],
  mistakes: [
    { mistake: 'Using res.send(JSON.stringify(data)).', fix: 'Use res.json(data) so the Content-Type is correct.' },
    { mistake: 'Expecting req.body without a parser.', fix: 'Register express.json() or express.urlencoded() first.' },
  ],
  bestPractices: [
    'Use return res.status(...).json(...) in early exits.',
    'Read headers with req.get, which is case-insensitive.',
    'Choose the most specific helper for each response.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main sources of input on the Express request object?', answer: 'req.params for path segments, req.query for the query string, req.body for the parsed body, req.get or req.headers for headers, plus req.ip, req.method and req.cookies when cookie-parser is used.' },
    { level: 'beginner', question: 'What is the difference between req.path, req.originalUrl and req.baseUrl?', answer: 'req.originalUrl is the full URL including query string; req.baseUrl is the path where the current router is mounted; req.path is the remaining path relative to that mount point, without the query.' },
    { level: 'intermediate', question: 'What does res.status() do and why can it be chained?', answer: 'It only sets the status code for the response and returns res itself, so another method such as json or send can be called on the same line to actually send the body.' },
    { level: 'intermediate', question: 'What does res.sendStatus(404) send?', answer: 'It sets the status to 404 and sends the standard reason phrase "Not Found" as a plain-text body, which is convenient for simple responses without custom JSON.' },
    { level: 'advanced', question: 'How does res.send decide the Content-Type?', answer: 'Strings become text/html, Buffers become application/octet-stream and objects or arrays are sent as JSON, unless a Content-Type was already set with res.type or res.set.' },
    { level: 'scenario', question: 'Your logs show "Cannot set headers after they are sent to the client". How do you find and fix it?', answer: 'A code path sends two responses: look for missing return after early responses, callbacks or promises that respond after next() was called, and middleware that both responds and calls next; make every path respond exactly once.' },
    { level: 'production', question: 'How would you design consistent response helpers for a team API?', answer: 'Create small functions or a middleware that add res.ok(data), res.created(data, location) and a central error format, so every endpoint returns the same JSON envelope and status rules.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Inspect', task: 'Build an /echo endpoint that returns method, path, query, headers you choose and body.', expected: 'Output matches the request.' },
    { level: 'intermediate', title: 'Helpers', task: 'Implement POST, DELETE and a redirect route using res.location, res.sendStatus and res.redirect.', expected: 'Correct headers checked with curl -i.' },
    { level: 'advanced', title: 'Fix', task: 'Find and fix three double-response bugs in a provided handler file.', expected: 'No ERR_HTTP_HEADERS_SENT in logs.' },
  ],
  quiz: [
    { question: 'Which property holds /students/streams/notes inside a router mounted at /students?', options: ['req.path', 'req.originalUrl', 'req.baseUrl'], answer: 1, explanation: 'originalUrl keeps the complete URL; path is relative to the mount point.' },
    { question: 'What does res.sendStatus(204) send?', options: ['JSON', 'Status 204 with no body', 'A redirect'], answer: 1, explanation: '204 responses have no body or content type.' },
    { question: 'Why write return before res.status(404).json(...)?', options: ['It is required syntax', 'To stop the handler from sending a second response', 'It makes it faster'], answer: 1, explanation: 'Returning ends the handler so no later code responds again.' },
  ],
  diagrams: [],
};
