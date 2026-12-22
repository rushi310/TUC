import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'http',
  title: 'http',
  level: 'intermediate',
  minutes: 18,
  summary: 'The node:http module in Node.js 24: creating a server with http.createServer, the IncomingMessage request object (method, url, headers, body stream), the ServerResponse object (statusCode, setHeader, writeHead, end), reading and limiting request bodies, and server timeouts.',

  definition: [
    'The `node:http` module is Node\'s built-in HTTP/1.1 implementation; `http.createServer` calls a handler with a request (a readable stream) and a response (a writable stream) for every incoming HTTP request.',
  ],
  why: [
    'Express, Fastify and every Node web framework are built on this module; knowing it explains how routing, body parsing and middleware work and how to debug them.',
  ],
  internals: [
    '`req.method`, `req.url` (path plus query string) and `req.headers` (lower-cased names) describe the request; parse the URL with `new URL(req.url, \'http://localhost\')`.',
    'The request body is not parsed for you: `req` is a readable stream, so collect its chunks and parse them yourself, with a size limit.',
    'Respond with `res.statusCode` and `res.setHeader`, or `res.writeHead(status, headers)`, then `res.end(body)`; headers cannot change after the body starts.',
    'Every request must end with exactly one response; forgetting `res.end()` leaves the client waiting until a timeout.',
    'Server timeouts (`requestTimeout`, `headersTimeout`, `keepAliveTimeout`) protect against slow clients holding connections open.',
  ],
  syntax: [
    {
      title: 'The smallest HTTP server',
      level: 'beginner',
      language: 'javascript',
      code: `const http = require('node:http');

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Hello from Node');
}).listen(3000, () => console.log('http://localhost:3000'));`,
    },
  ],
  examples: [
    {
      title: 'A server with two responses',
      level: 'beginner',
      language: 'javascript',
      filename: 'server.js',
      code: `const http = require('node:http');

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('ok');
    return;
  }
  res.statusCode = 404;
  res.end('not found');
});

// port 0 asks the operating system for any free port
server.listen(0, '127.0.0.1', async () => {
  const { port } = server.address();
  for (const path of ['/health', '/missing']) {
    const res = await fetch(\`http://127.0.0.1:\${port}\${path}\`);
    console.log(path, res.status, res.headers.get('content-type'), await res.text());
  }
  server.close();
});`,
      output: `/health 200 text/plain; charset=utf-8 ok
/missing 404 null not found`,
      runnable: true,
      steps: [
        'The handler runs once per request; `req.method` and `req.url` decide what to send.',
        '`writeHead` sets the status and headers in one call; the 404 branch sets only the status, so no Content-Type is sent and `get` returns null.',
        '`return` after `res.end` prevents the code below from trying to respond a second time.',
      ],
    },
    {
      title: 'Reading a JSON request body',
      level: 'intermediate',
      language: 'javascript',
      filename: 'json-body.js',
      code: `const http = require('node:http');

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const students = [];
const server = http.createServer(async (req, res) => {
  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };
  if (req.method === 'POST' && req.url === '/students') {
    let body;
    try { body = JSON.parse(await readBody(req)); }
    catch { return send(400, { error: 'Body must be valid JSON' }); }
    if (typeof body.name !== 'string' || body.name.trim() === '') return send(422, { error: 'name is required' });
    const student = { id: students.length + 1, name: body.name.trim() };
    students.push(student);
    return send(201, student);
  }
  send(404, { error: 'Not found' });
});

server.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/students\`;
  for (const body of ['{"name":" Asha "}', '{name: Asha}', '{"age":20}']) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    console.log(res.status, await res.text());
  }
  server.close();
});`,
      output: `201 {"id":1,"name":"Asha"}
400 {"error":"Body must be valid JSON"}
422 {"error":"name is required"}`,
      runnable: true,
      steps: [
        'The body arrives as Buffer chunks; joining them with `Buffer.concat` before decoding avoids splitting multi-byte characters.',
        'Invalid JSON is the client\'s fault, so it gets 400 instead of crashing the handler.',
        '201 Created and the new resource are the conventional response to a successful POST.',
      ],
    },
    {
      title: 'Method, content type and size limits',
      level: 'advanced',
      language: 'javascript',
      filename: 'limits.js',
      code: `const http = require('node:http');

const LIMIT = 1024; // bytes

function readLimited(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= limit) chunks.push(chunk);     // stop buffering past the limit
    });
    req.on('end', () => {
      if (size > limit) reject(Object.assign(new Error('Payload too large'), { status: 413 }));
      else resolve(Buffer.concat(chunks));
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== 'POST') {
      res.writeHead(405, { Allow: 'POST' });
      return res.end();
    }
    if (!req.headers['content-type']?.startsWith('application/json')) {
      req.resume();                               // discard the body
      res.writeHead(415);
      return res.end();
    }
    const body = await readLimited(req, LIMIT);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ bytes: body.length }));
  } catch (err) {
    res.writeHead(err.status ?? 500);
    res.end();
  }
});
server.requestTimeout = 30_000;   // whole request must arrive within 30 s
server.headersTimeout = 10_000;   // headers within 10 s

server.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/upload\`;
  const json = { 'Content-Type': 'application/json' };
  let res = await fetch(url);
  console.log('GET', res.status, 'allow=' + res.headers.get('allow'));
  res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'hi' });
  console.log('text/plain', res.status);
  res = await fetch(url, { method: 'POST', headers: json, body: JSON.stringify({ data: 'x'.repeat(2000) }) });
  console.log('2 KB body', res.status);
  res = await fetch(url, { method: 'POST', headers: json, body: JSON.stringify({ name: 'Asha' }) });
  console.log('small body', res.status, await res.text());
  server.close();
});`,
      output: `GET 405 allow=POST
text/plain 415
2 KB body 413
small body 200 {"bytes":15}`,
      runnable: true,
      steps: [
        '405 Method Not Allowed must include an `Allow` header listing the methods that are supported.',
        'The size limit stops buffering after 1 KB, so a huge upload cannot exhaust memory; production code often destroys the socket instead of draining it.',
        '`requestTimeout` and `headersTimeout` limit how long a slow client can hold a connection, a defence against slowloris-style attacks.',
      ],
    },
  ],
  lineByLine: [
    { code: 'res.write(\'done\'); // no res.end()', note: 'The response never finishes and the client waits until it times out.' },
    { code: 'res.end(\'a\'); res.end(\'b\');', note: 'Responding twice throws ERR_STREAM_WRITE_AFTER_END or "headers already sent"; return after responding.' },
  ],
  realWorld: [
    'Before adopting Express, the TUC team wrote a 60-line health-check and metrics server with node:http; it starts in milliseconds and has no dependencies.',
  ],
  mistakes: [
    { mistake: 'Calling JSON.parse on each data chunk.', fix: 'Collect all chunks, then parse once.' },
    { mistake: 'Using string concatenation on Buffer chunks.', fix: 'Use Buffer.concat so multi-byte characters are not split.' },
  ],
  bestPractices: [
    'Always set Content-Type on responses.',
    'Limit request body size before buffering it.',
    'Wrap async handlers so a thrown error becomes a 500 response, not a hung request.',
  ],
  interview: [
    { level: 'beginner', question: 'What does http.createServer return and how is it used?', answer: 'It returns an http.Server whose request listener is called with `(req, res)` for every request; you call `server.listen(port)` to start accepting connections and `server.close()` to stop.' },
    { level: 'beginner', question: 'What is the req object in a Node HTTP server?', answer: 'An `http.IncomingMessage`: a readable stream carrying the request body plus properties such as `method`, `url`, `headers` with lower-cased names, and `socket` for the underlying connection.' },
    { level: 'intermediate', question: 'How do you read a POST body with the plain http module?', answer: 'Listen for `data` events to collect Buffer chunks, then on `end` concatenate them with Buffer.concat, decode to a string and parse it, enforcing a size limit and handling invalid input.' },
    { level: 'intermediate', question: 'What is the difference between res.setHeader and res.writeHead?', answer: 'setHeader queues one header and can be called several times before sending; writeHead sets the status code and any headers and sends them immediately, after which headers cannot change.' },
    { level: 'advanced', question: 'Why must every request handler end the response exactly once?', answer: 'HTTP needs one complete response per request: no `end()` leaves the client hanging until a timeout, and a second response throws because headers and body were already sent.' },
    { level: 'scenario', question: 'Your plain Node server\'s memory spikes when a client uploads a 2 GB file. How do you fix it?', answer: 'Check Content-Length and count bytes while reading, rejecting with 413 past a limit, and stream large uploads to disk or object storage instead of buffering the whole body in memory.' },
    { level: 'production', question: 'How do server timeouts protect a production HTTP server?', answer: 'headersTimeout and requestTimeout close connections from clients that send data too slowly, and keepAliveTimeout closes idle sockets, so slow or malicious clients cannot hold every connection open.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Server', task: 'Write a server that returns HTML at / and JSON at /api/time.', expected: 'Both routes respond with correct Content-Type.' },
    { level: 'intermediate', title: 'Body', task: 'Accept POST /notes with a JSON body and return 201 with the stored note.', expected: 'Invalid JSON returns 400.' },
    { level: 'advanced', title: 'Limits', task: 'Add a 10 KB body limit and a 415 response for non-JSON requests.', expected: 'Tested with curl.' },
  ],
  quiz: [
    { question: 'Which property holds the request path and query string?', options: ['req.path', 'req.url', 'req.query'], answer: 1, explanation: 'The http module has no req.path or req.query; those are added by Express.' },
    { question: 'What is req in an http server?', options: ['A string', 'A readable stream', 'A JSON object'], answer: 1, explanation: 'The body arrives as chunks that you must read and parse yourself.' },
    { question: 'What happens if a handler never calls res.end()?', options: ['Node ends it automatically', 'The client waits until a timeout', 'The server crashes'], answer: 1, explanation: 'The response stays open, so the connection hangs until a timeout closes it.' },
  ],
  diagrams: [],
};
