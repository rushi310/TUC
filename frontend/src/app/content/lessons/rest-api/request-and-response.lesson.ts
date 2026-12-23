import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'request-and-response',
  title: 'Request and Response',
  level: 'beginner',
  minutes: 12,
  summary: 'The anatomy of HTTP requests and responses as an API developer sees them: request line, path parameters, query string, headers and body; status line, headers and body; and how to inspect both sides with Chrome DevTools, curl and an Express echo endpoint.',

  definition: [
    'An HTTP request is a message from client to server made of a method, a target URI with path and optional query, headers and an optional body; the response is the server\'s message made of a status code, headers and an optional body.',
  ],
  why: [
    'Knowing exactly where each piece of data travels (path, query, header or body) decides how you design endpoints, validate input and debug why a value is undefined on the server.',
  ],
  internals: [
    'Request target: `/api/v1/notes/42?include=tags&page=2`; the path identifies the resource, path parameters such as `:id` are parts of it, and the query string carries options such as filters and paging.',
    'Body: sent with POST, PUT and PATCH; its format is given by Content-Type (JSON, form-urlencoded, multipart/form-data) and its size by Content-Length or chunked transfer encoding.',
    'Express exposes `req.method`, `req.path`, `req.params`, `req.query`, `req.get(name)` and `req.body` (only after a body parser such as express.json()); responses are built with `res.status()`, `res.set()`, `res.json()`, `res.send()` and `res.end()`.',
    'In Chrome DevTools, the Network panel shows Headers, Payload, Preview, Response and Timing for each request; "Copy as cURL" reproduces it in a terminal.',
    'curl: `-X` method, `-H` header, `-d` body, `-i` include response headers, `-v` verbose, `-o /dev/null -w \'%{http_code}\'` status only.',
  ],
  syntax: [
    {
      title: 'Reading a request, writing a response (Express)',
      level: 'beginner',
      language: 'javascript',
      code: `app.get('/api/v1/students/:id', (req, res) => {
  req.params.id          // path parameter
  req.query.include      // query string value (string)
  req.get('accept')      // header
  res.status(200).set('Cache-Control', 'no-store').json({ id: req.params.id })
})
app.post('/api/v1/students', express.json(), (req, res) => {
  res.status(201).location('/api/v1/students/42').json(req.body)
})`,
    },
  ],
  examples: [
    {
      title: 'Copy as cURL from DevTools',
      level: 'beginner',
      language: 'bash',
      filename: 'copied.sh',
      code: `curl 'http://localhost:3000/api/v1/notes?topic=http&page=2' \\
  -H 'Accept: application/json' \\
  -H 'Authorization: Bearer eyJhbGciOi...' \\
  -s -o /dev/null -w '%{http_code} %{content_type} %{size_download} bytes\\n'`,
      output: `200 application/json; charset=utf-8 412 bytes`,
      steps: [
        'DevTools "Copy as cURL" produced the first three lines; the `-w` format prints the status, type and size instead of the body. The token is shortened.',
        'The output assumes a running notes API with an authenticated user who has 412 bytes of HTTP notes on page 2.',
        'Replaying the exact request in a terminal separates browser issues (CORS, cookies, cache) from server issues.',
      ],
    },
    {
      title: 'An echo endpoint showing where data travels',
      level: 'intermediate',
      language: 'javascript',
      filename: 'echo.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());

app.post('/api/v1/topics/:topicId/notes', (req, res) => {
  res.status(201).set('X-Request-Id', 'req-7').json({
    method: req.method,
    path: req.path,
    params: req.params,
    query: req.query,
    contentType: req.get('content-type'),
    body: req.body,
  });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/v1/topics/http/notes?draft=true&tag=a&tag=b\`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Status codes have classes' }),
  });
  console.log(res.status, res.statusText, res.headers.get('x-request-id'));
  const data = await res.json();
  for (const [key, value] of Object.entries(data)) console.log(key, JSON.stringify(value));
  server.close();
});`,
      output: `201 Created req-7
method "POST"
path "/api/v1/topics/http/notes"
params {"topicId":"http"}
query {"draft":"true","tag":["a","b"]}
contentType "application/json"
body {"text":"Status codes have classes"}`,
      runnable: true,
      steps: [
        'The path parameter topicId comes from the route pattern, the query values are always strings (`"true"`, not `true`), and repeated keys become arrays.',
        '`req.body` exists only because express.json() parsed the JSON body; without it, it would be undefined.',
        '`req.path` excludes the query string, which is available separately in `req.query`.',
      ],
    },
    {
      title: 'Streaming a large response',
      level: 'advanced',
      language: 'javascript',
      filename: 'stream-response.js',
      code: `const http = require('node:http');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
  let i = 0;
  const timer = setInterval(() => {
    i += 1;
    res.write(JSON.stringify({ row: i, topic: \`topic-\${i}\` }) + '\\n');
    if (i === 3) {
      clearInterval(timer);
      res.end();
    }
  }, 10);
});

server.listen(0, '127.0.0.1', async () => {
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/export\`);
  console.log('transfer-encoding', res.headers.get('transfer-encoding'), '| content-length', res.headers.get('content-length'));
  const decoder = new TextDecoder();
  let buffered = '';
  for await (const chunk of res.body) {
    buffered += decoder.decode(chunk, { stream: true });
    let newline;
    while ((newline = buffered.indexOf('\\n')) >= 0) {
      console.log('row', buffered.slice(0, newline));
      buffered = buffered.slice(newline + 1);
    }
  }
  server.close();
});`,
      output: `transfer-encoding chunked | content-length null
row {"row":1,"topic":"topic-1"}
row {"row":2,"topic":"topic-2"}
row {"row":3,"topic":"topic-3"}`,
      runnable: true,
      steps: [
        'With no Content-Length, Node sends the body in chunks, so the client can process rows as they arrive instead of waiting for the whole export.',
        'NDJSON (one JSON object per line) lets the client split on newlines; a chunk may hold part of a line, so the code buffers until it sees a newline.',
        'This pattern suits large exports; for small responses a single JSON body is simpler.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Sending a body with GET', note: 'Many servers and proxies ignore it; use query parameters.' },
    { code: 'Treating query values as numbers', note: 'They arrive as strings; parse and validate.' },
    { code: 'Putting tokens or passwords in the URL', note: 'URLs are logged; use headers or bodies.' },
  ],
  realWorld: [
    'TUC\'s planned API puts resource ids in the path (/api/v1/notes/:id), list options in the query (?page=2), credentials in the Authorization header and note content in the JSON body.',
  ],
  mistakes: [
    { mistake: 'Forgetting express.json().', fix: 'req.body is undefined.' },
    { mistake: 'Reading req.params for query values.', fix: 'Use req.query.' },
  ],
  bestPractices: [
    'Put identity in the path and options in the query.',
    'Never put secrets in URLs.',
    'Reproduce bugs with Copy as cURL.',
  ],
  interview: [
    { level: 'beginner', question: 'Where can a client put data in an HTTP request?', answer: 'In the path, including path parameters, in the query string, in headers, in cookies, and in the body for methods like POST, PUT and PATCH.' },
    { level: 'beginner', question: 'When should a value be a path parameter versus a query parameter?', answer: 'Use path parameters to identify a specific resource, such as a note id, and query parameters for optional modifiers like filters, sorting, paging and field selection.' },
    { level: 'intermediate', question: 'Why is req.body undefined in an Express route?', answer: 'No body-parsing middleware ran for that Content-Type, for example express.json() is missing, or the client did not send Content-Type: application/json.' },
    { level: 'intermediate', question: 'What is chunked transfer encoding?', answer: 'An HTTP/1.1 way of sending a body in pieces when its length is unknown upfront, each chunk prefixed with its size and ending with a zero-length chunk.' },
    { level: 'advanced', question: 'How do you reproduce a failing browser request outside the browser?', answer: 'Use Copy as cURL in the DevTools Network panel, run it in a terminal with -i or -v, and change one header or parameter at a time.' },
    { level: 'scenario', question: 'An API receives page=2 but the pagination returns the wrong slice. What is a likely cause?', answer: 'Query values are strings, so arithmetic like page * size may misbehave or string concatenation may occur; parse and validate numbers before use.' },
    { level: 'production', question: 'A login form\'s password shows up in the access logs. What went wrong?', answer: 'The form submitted with GET or the client built a URL with the password in the query string; send credentials in a POST body over HTTPS and avoid logging bodies.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Echo', task: 'Build an echo endpoint and send path, query, header and body data.', expected: 'Locations explained.' },
    { level: 'intermediate', title: 'cURL', task: 'Reproduce three DevTools requests with Copy as cURL.', expected: 'Same responses.' },
    { level: 'advanced', title: 'Stream', task: 'Stream a 10,000-row NDJSON export.', expected: 'Memory stays flat.' },
  ],
  quiz: [
    { question: 'Where do Express path parameters appear?', options: ['req.query', 'req.params', 'req.body'], answer: 1, explanation: 'Named route placeholders such as `/students/:id` end up in `req.params`.' },
    { question: 'What type are query values?', options: ['Numbers', 'Strings or arrays of strings', 'Objects'], answer: 1, explanation: 'Query values arrive as strings, or arrays when a key repeats, so parse and validate them before use.' },
    { question: 'Which flag shows response headers in curl?', options: ['-d', '-i', '-X'], answer: 1, explanation: '`curl -i` includes the response status line and headers in the output.' },
  ],
  diagrams: [],
};
