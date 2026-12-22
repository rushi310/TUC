import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'routing',
  title: 'Routing',
  level: 'intermediate',
  minutes: 14,
  summary: 'Manual routing in a plain Node.js 24 HTTP server: matching on method and path, parsing query strings with URL and URLSearchParams, route tables, path parameters like /students/:id, choosing 404 versus 405, and why frameworks such as Express exist.',

  definition: [
    'Routing is the step that maps an incoming request\'s HTTP method and URL path to the handler function that should produce the response.',
  ],
  why: [
    'Every API is a set of routes; writing a router by hand once shows what Express\'s `app.get(\'/students/:id\')` does internally and why its conventions exist.',
  ],
  internals: [
    'Match both method and path: `GET /students` and `POST /students` are different routes.',
    'Parse `req.url` with `new URL(req.url, \'http://localhost\')` to separate `pathname` from `searchParams`; never compare raw URLs containing query strings.',
    'Path parameters are matched with patterns (`/students/:id` becomes a regular expression with a capture group) and passed to the handler.',
    'A path that exists with the wrong method should return 405 with an `Allow` header, while an unknown path returns 404.',
    'Hand-written if/else chains grow unmanageable, which is why frameworks provide route tables, parameters, middleware and error handling.',
  ],
  syntax: [
    {
      title: 'An if/else router',
      level: 'beginner',
      language: 'javascript',
      code: `const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && pathname === '/students') return listStudents(req, res);
  if (req.method === 'POST' && pathname === '/students') return createStudent(req, res);
  res.writeHead(404).end();
});`,
    },
  ],
  examples: [
    {
      title: 'Routing with query strings',
      level: 'beginner',
      language: 'javascript',
      filename: 'query-router.js',
      code: `const http = require('node:http');

const students = [
  { id: 1, name: 'Asha', city: 'Pune' },
  { id: 2, name: 'Ravi', city: 'Mumbai' },
  { id: 3, name: 'Meera', city: 'Pune' },
];

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'GET' && url.pathname === '/students') {
    const city = url.searchParams.get('city');
    const limit = Number(url.searchParams.get('limit') ?? 10);
    const result = students.filter((s) => !city || s.city === city).slice(0, limit);
    return res.end(JSON.stringify(result.map((s) => s.name)));
  }
  res.statusCode = 404;
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/students', '/students?city=Pune', '/students?city=Pune&limit=1', '/teachers']) {
    const res = await fetch(base + path);
    console.log(path, '->', res.status, await res.text());
  }
  server.close();
});`,
      output: `/students -> 200 ["Asha","Ravi","Meera"]
/students?city=Pune -> 200 ["Asha","Meera"]
/students?city=Pune&limit=1 -> 200 ["Asha"]
/teachers -> 404 {"error":"Not found"}`,
      runnable: true,
      steps: [
        'Matching on `url.pathname` ignores the query string, so `/students?city=Pune` still reaches the list route.',
        '`searchParams.get` returns null for missing parameters, so defaults are easy to apply.',
        'Query values are always strings; convert and validate numbers like `limit`.',
      ],
    },
    {
      title: 'A route table with path parameters',
      level: 'intermediate',
      language: 'javascript',
      filename: 'route-table.js',
      code: `function compile(pattern) {
  const keys = [];
  const source = pattern.replace(/:(\\w+)/g, (_, key) => { keys.push(key); return '([^/]+)'; });
  return { regex: new RegExp(\`^\${source}$\`), keys };
}

const routes = [
  ['GET', '/students', () => 'list students'],
  ['POST', '/students', () => 'create student'],
  ['GET', '/students/:id', (p) => \`get student \${p.id}\`],
  ['DELETE', '/students/:id', (p) => \`delete student \${p.id}\`],
  ['GET', '/courses/:courseId/lessons/:lessonId', (p) => \`lesson \${p.lessonId} of \${p.courseId}\`],
].map(([method, pattern, handler]) => ({ method, handler, ...compile(pattern) }));

function dispatch(method, pathname) {
  const allowed = [];
  for (const route of routes) {
    const match = route.regex.exec(pathname);
    if (!match) continue;
    if (route.method !== method) { allowed.push(route.method); continue; }
    const params = Object.fromEntries(route.keys.map((k, i) => [k, decodeURIComponent(match[i + 1])]));
    return \`200 \${route.handler(params)}\`;
  }
  return allowed.length ? \`405 Allow: \${allowed.join(', ')}\` : '404 Not Found';
}

console.log(dispatch('GET', '/students'));
console.log(dispatch('GET', '/students/42'));
console.log(dispatch('GET', '/courses/node/lessons/streams'));
console.log(dispatch('PUT', '/students/42'));
console.log(dispatch('GET', '/students/42/extra'));`,
      output: `200 list students
200 get student 42
200 lesson streams of node
405 Allow: GET, DELETE
404 Not Found`,
      runnable: true,
      steps: [
        'Each pattern compiles once into a regular expression; `:id` becomes a capture group that matches one path segment.',
        'The router keeps checking other routes when only the method differs, so it can answer 405 with the correct `Allow` list.',
        'The `^...$` anchors stop `/students/42/extra` from matching `/students/:id`.',
      ],
    },
    {
      title: 'A small router with async handlers and errors',
      level: 'advanced',
      language: 'javascript',
      filename: 'mini-router.js',
      code: `const http = require('node:http');

class Router {
  #routes = [];
  add(method, pattern, handler) {
    const keys = [];
    const regex = new RegExp('^' + pattern.replace(/:(\\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '$');
    this.#routes.push({ method, regex, keys, handler });
    return this;
  }
  get(p, h) { return this.add('GET', p, h); }
  post(p, h) { return this.add('POST', p, h); }
  async handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const route = this.#routes.find((r) => r.method === req.method && r.regex.test(url.pathname));
    const send = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
    if (!route) return send(404, { error: 'Not found' });
    const match = route.regex.exec(url.pathname);
    req.params = Object.fromEntries(route.keys.map((k, i) => [k, match[i + 1]]));
    req.query = Object.fromEntries(url.searchParams);
    try {
      const result = await route.handler(req);
      send(result.status ?? 200, result.body);
    } catch (err) {
      send(err.status ?? 500, { error: err.status ? err.message : 'Internal server error' });  // hide internals
    }
  }
}

const db = new Map([['1', { id: 1, name: 'Asha' }]]);
const router = new Router()
  .get('/students/:id', async (req) => {
    if (!/^\\d+$/.test(req.params.id)) throw Object.assign(new Error('id must be numeric'), { status: 400 });
    const student = db.get(req.params.id);
    if (!student) throw Object.assign(new Error('Student not found'), { status: 404 });
    return { body: student };
  })
  .get('/crash', async () => { throw new Error('database password is hunter2'); });

const server = http.createServer((req, res) => router.handle(req, res));
server.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/students/1', '/students/abc', '/students/9', '/crash', '/nope']) {
    const res = await fetch(base + path);
    console.log(path, res.status, await res.text());
  }
  server.close();
});`,
      output: `/students/1 200 {"id":1,"name":"Asha"}
/students/abc 400 {"error":"id must be numeric"}
/students/9 404 {"error":"Student not found"}
/crash 500 {"error":"Internal server error"}
/nope 404 {"error":"Not found"}`,
      runnable: true,
      steps: [
        'Async handlers are awaited inside try/catch, so a rejected promise becomes a response instead of an unhandled rejection and a hanging request.',
        'Errors carrying a `status` are expected and their message is safe to show; any other error becomes a generic 500 so secrets never leak.',
        'Params, query parsing and error mapping are exactly what Express adds for you, which is why frameworks exist.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (req.url === \'/students\')', note: 'Fails for /students?page=2 because req.url includes the query string; compare url.pathname.' },
    { code: 'new RegExp(\'^/students/:id\')', note: 'Without $ and a real capture group, /students/1/delete also matches.' },
  ],
  realWorld: [
    'TUC\'s first internal API had a 300-line if/else router; adding a route meant reading all of it. Replacing it with a route table cut the file to 40 lines before the team moved to Express.',
  ],
  mistakes: [
    { mistake: 'Returning 404 when the path exists but the method is wrong.', fix: 'Return 405 with an Allow header.' },
    { mistake: 'Trusting path parameters as numbers.', fix: 'Validate and convert them; they are always strings.' },
  ],
  bestPractices: [
    'Use a route table instead of long if/else chains.',
    'Separate path matching from handler logic.',
    'Validate path parameters before using them.',
  ],
  interview: [
    { level: 'beginner', question: 'What is routing in a web server?', answer: 'Routing maps the combination of HTTP method and URL path of each request to the handler function responsible for it, extracting path parameters and query values for that handler.' },
    { level: 'beginner', question: 'How do you read query parameters with the plain http module?', answer: 'Build a URL object with `new URL(req.url, \'http://localhost\')` and read `url.searchParams.get(\'name\')`; values are strings or null and must be validated and converted.' },
    { level: 'intermediate', question: 'How are path parameters like /students/:id implemented?', answer: 'The pattern is compiled into a regular expression where each :name becomes a capture group matching one path segment; captured values are mapped to the parameter names and passed to the handler.' },
    { level: 'intermediate', question: 'What is the difference between returning 404 and 405?', answer: '404 means no resource exists at that path; 405 means the path exists but does not support the request method, and the response must list supported methods in an Allow header.' },
    { level: 'advanced', question: 'Why do frameworks like Express exist if Node already has http?', answer: 'They provide what every app otherwise rebuilds: routing with parameters, middleware pipelines, body parsing, error handling, response helpers and a plugin ecosystem, letting teams focus on business logic.' },
    { level: 'scenario', question: 'Two routes, /students/new and /students/:id, both match /students/new. How do you handle it?', answer: 'Order matters in a first-match router: register the static /students/new before the parameterised route, or validate that :id is numeric so the literal path never reaches the id handler.' },
    { level: 'production', question: 'An async route handler throws and the client request hangs until timeout. Why, and how do you fix it?', answer: 'The thrown error became a rejected promise that nobody caught, so no response was sent; wrap every handler in try/catch or an async wrapper that maps errors to status codes and always responds.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Query', task: 'Add sort and order query parameters to the students route, with validation.', expected: 'Invalid values return 400.' },
    { level: 'intermediate', title: 'Table', task: 'Extend the route table to support PUT and PATCH and report 405 correctly.', expected: 'Tested for each method.' },
    { level: 'advanced', title: 'Router', task: 'Add a use() method to the mini router that runs a logging function before each handler.', expected: 'Each request is logged once.' },
  ],
  quiz: [
    { question: 'Which part of a URL should you compare against route paths?', options: ['req.url', 'url.pathname', 'url.search'], answer: 1, explanation: 'req.url includes the query string, so it would not match the route path exactly.' },
    { question: 'What status suits a known path with an unsupported method?', options: ['404', '405', '400'], answer: 1, explanation: '405 Method Not Allowed, with an Allow header listing the supported methods.' },
    { question: 'What type is a path parameter\'s value?', options: ['number', 'string', 'any'], answer: 1, explanation: 'Everything parsed from a URL is a string until you convert and validate it.' },
  ],
  diagrams: [],
};
