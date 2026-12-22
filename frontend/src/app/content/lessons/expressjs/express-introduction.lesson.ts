import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'express-introduction',
  title: 'Express Introduction',
  level: 'beginner',
  minutes: 12,
  summary: 'Express.js 5 on Node.js 24: what Express is, installing it, a first server with app.get and res.json, how it compares with the raw node:http module, and the main Express 5 changes such as automatic handling of rejected promises and the new path syntax.',

  definition: [
    'Express is a minimal, unopinionated web framework for Node.js that adds routing, middleware, request parsing and response helpers on top of the built-in http module.',
  ],
  why: [
    'Express is the most widely used Node.js server framework; most Node backend jobs, tutorials and libraries such as Passport, Multer and Helmet assume it, and it is the backend of the MEAN and MERN stacks.',
  ],
  internals: [
    'Install with `npm install express`; Express 5 requires Node.js 18 or newer and became the default `latest` release in 2025.',
    '`const app = express()` creates an application; `app.get(path, handler)` registers a route, and `app.listen(port)` starts an http server.',
    'Handlers receive `req` and `res` objects that extend Node\'s own, adding helpers such as `req.params`, `req.query`, `res.status()` and `res.json()`.',
    'Unmatched routes get an automatic 404 response, and thrown errors get a 500 from the built-in final handler.',
    'In Express 5, a rejected promise from an async handler is passed to error-handling middleware automatically, req.body is undefined unless a body parser runs, and wildcards must be named such as `/*splat`.',
  ],
  syntax: [
    {
      title: 'Installing and starting',
      level: 'beginner',
      language: 'bash',
      code: `mkdir tuc-api && cd tuc-api
npm init -y
npm install express
node --watch server.js     # restarts automatically when files change`,
    },
  ],
  examples: [
    {
      title: 'Your first Express server',
      level: 'beginner',
      language: 'javascript',
      filename: 'server.js',
      code: `const express = require('express');

const app = express();

app.get('/', (req, res) => res.send('Hello from Express'));
app.get('/api/status', (req, res) => res.json({ ok: true, framework: 'express' }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/', '/api/status', '/nope']) {
    const res = await fetch(base + path);
    const body = await res.text();
    console.log(path, res.status, res.headers.get('content-type'), res.status === 404 ? '(default 404 page)' : body);
  }
  server.close();
});`,
      output: `/ 200 text/html; charset=utf-8 Hello from Express
/api/status 200 application/json; charset=utf-8 {"ok":true,"framework":"express"}
/nope 404 text/html; charset=utf-8 (default 404 page)`,
      runnable: true,
      steps: [
        '`res.send` with a string sets an HTML content type; `res.json` serialises the object and sets the JSON content type.',
        'Express answers unknown paths with a 404 page for you.',
        'In a real project you would listen on a fixed port such as 3000; port 0 picks any free port so the example cannot clash.',
      ],
    },
    {
      title: 'A small API compared with raw http',
      level: 'intermediate',
      language: 'javascript',
      filename: 'students-api.js',
      code: `const express = require('express');

const students = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ravi' }];
const app = express();
app.use(express.json());                                   // parses JSON bodies into req.body

app.get('/students/:id', (req, res) => {
  const student = students.find((s) => s.id === Number(req.params.id));
  if (!student) return res.status(404).json({ error: 'Student not found' });
  res.json(student);
});

app.post('/students', (req, res) => {
  const student = { id: students.length + 1, name: req.body.name };
  students.push(student);
  res.status(201).json(student);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const calls = [
    ['POST', '/students', { name: 'Meera' }],
    ['GET', '/students/3'],
    ['GET', '/students/99'],
  ];
  for (const [method, path, body] of calls) {
    const res = await fetch(base + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    console.log(method, path, '->', res.status, await res.text());
  }
  server.close();
});`,
      output: `POST /students -> 201 {"id":3,"name":"Meera"}
GET /students/3 -> 200 {"id":3,"name":"Meera"}
GET /students/99 -> 404 {"error":"Student not found"}`,
      runnable: true,
      steps: [
        '`:id` is extracted into `req.params.id` with no regular expressions of your own.',
        '`express.json()` collects and parses the body; with raw http you would read chunks, join them and call JSON.parse yourself.',
        '`res.status(201).json(...)` sets status, headers and body in one chain. Input validation is missing here on purpose; a later lesson adds it.',
      ],
    },
    {
      title: 'What changed in Express 5',
      level: 'advanced',
      language: 'javascript',
      filename: 'express5.js',
      code: `const express = require('express');

const app = express();

async function loadReport(id) {
  if (id !== '1') throw Object.assign(new Error(\`Report \${id} not found\`), { status: 404 });
  return { id, title: 'Weekly progress' };
}

// 1. async handler: a rejected promise reaches the error handler automatically
app.get('/reports/:id', async (req, res) => {
  res.json(await loadReport(req.params.id));
});

// 2. named wildcard: matches the rest of the path as an array of segments
app.get('/files/*filepath', (req, res) => res.json(req.params.filepath));

// 3. no body parser registered, so req.body is undefined (it was {} in Express 4)
app.post('/echo', (req, res) => res.json({ bodyType: typeof req.body }));

app.use((err, req, res, next) => res.status(err.status ?? 500).json({ error: err.message }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/reports/1', '/reports/7', '/files/docs/2026/guide.pdf']) {
    const res = await fetch(base + path);
    console.log(path, res.status, await res.text());
  }
  const res = await fetch(base + '/echo', { method: 'POST', body: 'hello' });
  console.log('/echo', res.status, await res.text());
  server.close();
});`,
      output: `/reports/1 200 {"id":"1","title":"Weekly progress"}
/reports/7 404 {"error":"Report 7 not found"}
/files/docs/2026/guide.pdf 200 ["docs","2026","guide.pdf"]
/echo 200 {"bodyType":"undefined"}`,
      runnable: true,
      steps: [
        'In Express 4 the rejected promise from `loadReport` would have left the request hanging; Express 5 forwards it to the error handler.',
        'Wildcards need a name in Express 5 (`*filepath`), and the value is an array of path segments.',
        'Code that read `req.body.x` without a parser crashes in Express 5, so always register `express.json()` where bodies are expected.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.get(\'/users/*\', handler)', note: 'Express 5 rejects unnamed wildcards at start-up; write \'/users/*splat\'.' },
    { code: 'app.get(\'/a\', (req, res) => { res.send(\'one\'); res.send(\'two\'); })', note: 'The second send throws ERR_HTTP_HEADERS_SENT; respond once and return.' },
  ],
  realWorld: [
    'The TUC API started as 150 lines of raw http routing; rewriting it in Express replaced manual URL parsing, JSON parsing and error handling with about 40 lines of routes and middleware.',
  ],
  mistakes: [
    { mistake: 'Calling res.send(200) to send a status.', fix: 'Express 5 removed this; use res.sendStatus(200) or res.status(200).send(...).' },
    { mistake: 'Assuming req.body exists without express.json().', fix: 'Register the body parser before the routes that need it.' },
  ],
  bestPractices: [
    'Use Express 5 for new projects.',
    'Keep handlers small and push logic into functions you can test.',
    'Always send exactly one response per request.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Express.js and why is it used?', answer: 'A minimal Node.js web framework that layers routing, middleware, body parsing and response helpers over the core http module, letting developers build APIs and web servers with far less boilerplate.' },
    { level: 'beginner', question: 'What does app.listen do in Express?', answer: 'It creates a Node http server with the Express app as its request handler and starts listening on the given port and host, returning the http.Server instance so you can close it later.' },
    { level: 'intermediate', question: 'What is the difference between res.send and res.json?', answer: 'res.send handles strings, buffers and objects and picks a content type such as text/html; res.json always serialises its argument with JSON.stringify and sets Content-Type to application/json.' },
    { level: 'intermediate', question: 'What does Express provide that the raw http module does not?', answer: 'Declarative routing with parameters, a middleware pipeline, body parsers, static file serving, response helpers like res.status and res.json, and central error handling.' },
    { level: 'advanced', question: 'Name three important changes in Express 5.', answer: 'Rejected promises from async handlers are forwarded to error middleware, path syntax changed so wildcards must be named and regex strings are gone, and req.body is undefined unless a parser runs; removed APIs include res.send(status).' },
    { level: 'scenario', question: 'An Express 4 app is upgraded to 5 and fails to start with a path error. What is the likely cause?', answer: 'A route uses syntax path-to-regexp v8 no longer accepts, such as an unnamed * wildcard, an optional ? suffix or an inline regex like :id(\\\\d+); rewrite them as /*splat, {/:param} and in-handler validation.' },
    { level: 'production', question: 'When would you choose Express over a framework like NestJS or Fastify?', answer: 'When you want a small, flexible core with the largest ecosystem and freedom over structure; NestJS adds opinionated modules and dependency injection for large teams, and Fastify adds schema-based validation and higher raw throughput.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hello', task: 'Create an Express server with /, /about and /api/time routes.', expected: 'Each route responds with the right content type.' },
    { level: 'intermediate', title: 'Compare', task: 'Implement GET /students/:id with raw http and with Express and compare line counts.', expected: 'Short written comparison.' },
    { level: 'advanced', title: 'Upgrade', task: 'Rewrite three Express 4 routes using *, ? and an inline regex into Express 5 syntax.', expected: 'Server starts and routes match.' },
  ],
  quiz: [
    { question: 'What does res.json set automatically?', options: ['Cache-Control', 'Content-Type: application/json', 'A cookie'], answer: 1, explanation: 'res.json serialises the body and sets the JSON content type.' },
    { question: 'In Express 5, what happens when an async handler rejects?', options: ['The request hangs', 'The error goes to error-handling middleware', 'The server crashes'], answer: 1, explanation: 'Express 5 catches rejected promises and calls next(err) for you.' },
    { question: 'What is req.body without any body parser in Express 5?', options: ['{}', 'undefined', 'null'], answer: 1, explanation: 'Express 5 leaves req.body undefined until a parser such as express.json() sets it.' },
  ],
  diagrams: [],
};
