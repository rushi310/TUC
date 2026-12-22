import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'http-server',
  title: 'HTTP Server',
  level: 'intermediate',
  minutes: 16,
  summary: 'Building a complete HTTP server with node:http in Node.js 24: choosing status codes, setting response headers, serving JSON with correct Content-Type and Content-Length, serving static files safely with path traversal protection, and HTTP caching with ETag and 304 Not Modified.',

  definition: [
    'An HTTP server is a long-running program that listens on a port, interprets each request\'s method, path and headers, and replies with a status code, headers and an optional body.',
  ],
  why: [
    'Correct status codes and headers decide whether browsers cache, clients retry, proxies compress and monitoring alerts; a static file bug can expose source code or secrets.',
  ],
  internals: [
    'Status classes: 2xx success (200, 201, 204), 3xx redirection (301, 304, 308), 4xx client errors (400, 401, 403, 404, 405, 409, 422), 5xx server errors (500, 503).',
    'JSON responses need `Content-Type: application/json`; setting `Content-Length` from `Buffer.byteLength` lets clients know the exact size.',
    'Static files: map the URL to a file under one root folder, reject paths that resolve outside it, set the right MIME type and stream the file.',
    'ETag plus `If-None-Match` lets the server answer 304 Not Modified with no body when the client already has the current version.',
    'Security headers such as `X-Content-Type-Options: nosniff` stop browsers from guessing content types.',
  ],
  syntax: [
    {
      title: 'Choosing status codes',
      level: 'beginner',
      language: 'text',
      code: `GET /students          -> 200 OK with a JSON array
POST /students         -> 201 Created with the new student and a Location header
DELETE /students/7     -> 204 No Content
GET /students/999      -> 404 Not Found
POST with invalid data -> 422 Unprocessable Content (or 400 Bad Request)
Unexpected exception   -> 500 Internal Server Error, without the stack trace`,
    },
  ],
  examples: [
    {
      title: 'Serving JSON with correct headers',
      level: 'beginner',
      language: 'javascript',
      filename: 'json-server.js',
      code: `const http = require('node:http');

const students = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ravi' }];

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/api/students') return sendJson(res, 200, students);
  if (req.method === 'DELETE' && req.url === '/api/students/2') { res.writeHead(204); return res.end(); }
  sendJson(res, 404, { error: \`No route for \${req.method} \${req.url}\` });
});

server.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const [method, path] of [['GET', '/api/students'], ['DELETE', '/api/students/2'], ['GET', '/api/teachers']]) {
    const res = await fetch(base + path, { method });
    console.log(method, path, res.status, res.headers.get('content-length'), JSON.stringify(await res.text()));
  }
  server.close();
});`,
      output: `GET /api/students 200 51 "[{\\"id\\":1,\\"name\\":\\"Asha\\"},{\\"id\\":2,\\"name\\":\\"Ravi\\"}]"
DELETE /api/students/2 204 null ""
GET /api/teachers 404 39 "{\\"error\\":\\"No route for GET /api/teachers\\"}"`,
      runnable: true,
      steps: [
        '`Buffer.byteLength` counts bytes, which differs from string length when the text has non-ASCII characters.',
        '204 No Content must not have a body, so the server sends none and no Content-Length.',
        'A JSON 404 body helps API clients; HTML error pages confuse them.',
      ],
    },
    {
      title: 'A safe static file server',
      level: 'intermediate',
      language: 'javascript',
      filename: 'static-server.js',
      code: `const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { pipeline } = require('node:stream/promises');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

function createStaticServer(root) {
  return http.createServer(async (req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.resolve(root, '.' + (urlPath.endsWith('/') ? urlPath + 'index.html' : urlPath));
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
    try {
      const stat = await fsp.stat(file);
      if (!stat.isFile()) throw Object.assign(new Error('not a file'), { code: 'ENOENT' });
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Content-Length': stat.size });
      await pipeline(fs.createReadStream(file), res);
    } catch (err) {
      if (!res.headersSent) { res.writeHead(err.code === 'ENOENT' ? 404 : 500); res.end(); }
    }
  });
}

// raw request so "../" reaches the server unchanged (fetch would normalise it)
function rawGet(port, p) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: p }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve(\`\${res.statusCode} \${res.headers['content-type'] ?? '-'} \${body.length}\`));
    }).on('error', reject);
  });
}

(async () => {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'site-'));
  const root = path.join(dir, 'public');
  await fsp.mkdir(root);
  await fsp.writeFile(path.join(root, 'index.html'), '<h1>TUC</h1>');
  await fsp.writeFile(path.join(root, 'site.css'), 'h1{color:teal}');
  await fsp.writeFile(path.join(dir, 'secret.env'), 'JWT_SECRET=do-not-leak');

  const server = createStaticServer(root);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  for (const p of ['/', '/site.css', '/missing.png', '/../secret.env', '/%2e%2e/secret.env']) {
    console.log(p.padEnd(19), await rawGet(port, p));
  }
  server.close();
  await fsp.rm(dir, { recursive: true, force: true });
})();`,
      output: `/                   200 text/html; charset=utf-8 12
/site.css           200 text/css; charset=utf-8 14
/missing.png        404 - 0
/../secret.env      404 - 0
/%2e%2e/secret.env  404 - 0`,
      runnable: true,
      steps: [
        '`new URL(...).pathname` already removes `..` segments, and `path.resolve` plus the `startsWith(root + sep)` check is a second barrier for anything that slips through.',
        'Both traversal attempts stay inside the public folder and get 404; the secret file next to it is never read.',
        'The file is streamed with `pipeline`, so large files do not load into memory and errors close the stream.',
      ],
    },
    {
      title: 'Caching with ETag and 304 Not Modified',
      level: 'advanced',
      language: 'javascript',
      filename: 'etag.js',
      code: `const http = require('node:http');
const { createHash } = require('node:crypto');

let content = 'Lesson v1';
const etagOf = (text) => '"' + createHash('sha256').update(text).digest('base64url').slice(0, 16) + '"';

const server = http.createServer((req, res) => {
  const etag = etagOf(content);
  const headers = { ETag: etag, 'Cache-Control': 'no-cache' };   // cache, but revalidate each time
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, headers);
    return res.end();
  }
  res.writeHead(200, { ...headers, 'Content-Type': 'text/plain' });
  res.end(content);
});

server.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/lesson\`;
  const first = await fetch(url);
  const tag = first.headers.get('etag');
  console.log('first:', first.status, await first.text());

  const second = await fetch(url, { headers: { 'If-None-Match': tag } });
  console.log('revalidate:', second.status, JSON.stringify(await second.text()));

  content = 'Lesson v2';
  const third = await fetch(url, { headers: { 'If-None-Match': tag } });
  console.log('after change:', third.status, await third.text(), 'new etag:', third.headers.get('etag') !== tag);
  server.close();
});`,
      output: `first: 200 Lesson v1
revalidate: 304 ""
after change: 200 Lesson v2 new etag: true`,
      runnable: true,
      steps: [
        'The ETag is a fingerprint of the content; the client sends it back in `If-None-Match`.',
        'A matching tag returns 304 with no body, saving bandwidth while guaranteeing freshness.',
        '`Cache-Control: no-cache` means "store it but check first"; `no-store` would forbid caching entirely.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const file = path.join(root, req.url)', note: 'Without a containment check, encoded or raw ../ segments can escape the root and read any file.' },
    { code: 'res.writeHead(200); res.end(JSON.stringify({ error: \'not found\' }))', note: 'Error bodies with 200 break clients, caches and monitoring; send the real status.' },
  ],
  realWorld: [
    'The TUC docs site is served by a small Node server: hashed asset files get `Cache-Control: max-age=31536000, immutable`, while index.html gets `no-cache` with an ETag so new releases appear immediately.',
  ],
  mistakes: [
    { mistake: 'Returning 500 for invalid client input.', fix: 'Use 400 or 422 so clients know they must fix the request.' },
    { mistake: 'Sending stack traces in error responses.', fix: 'Log them on the server; send a generic message.' },
  ],
  bestPractices: [
    'Choose the most specific status code for each outcome.',
    'Resolve and check every file path against the static root.',
    'Stream files instead of reading them fully into memory.',
  ],
  interview: [
    { level: 'beginner', question: 'What do the five classes of HTTP status codes mean?', answer: '1xx informational, 2xx the request succeeded, 3xx the client must take another step such as following a redirect, 4xx the client sent a bad request, and 5xx the server failed to handle a valid request.' },
    { level: 'beginner', question: 'When should you return 201, 204 and 404?', answer: '201 Created after a POST creates a resource, ideally with a Location header; 204 No Content after a successful action with no body such as DELETE; 404 when the requested resource does not exist.' },
    { level: 'intermediate', question: 'Why set Content-Type and Content-Length on JSON responses?', answer: 'Content-Type tells clients how to parse the body and stops browsers from content sniffing; Content-Length, computed with Buffer.byteLength, lets clients know when the body is complete.' },
    { level: 'intermediate', question: 'What is a path traversal vulnerability in a static file server?', answer: 'A request containing ../ segments, raw or encoded, resolves to a file outside the public folder, letting an attacker read source code, .env files or system files.' },
    { level: 'advanced', question: 'How do ETag and If-None-Match work together?', answer: 'The server sends a fingerprint of the content as ETag; on the next request the client sends it in If-None-Match, and if it still matches the server replies 304 Not Modified without a body.' },
    { level: 'scenario', question: 'Users report they still see an old version of the app after a deploy. How do you fix caching?', answer: 'Serve index.html with Cache-Control: no-cache and an ETag so it is revalidated every time, and give hashed asset files long-lived immutable caching, since their names change on every build.' },
    { level: 'production', question: 'An endpoint returns 200 with {"error": "..."} for failures. Why is that a problem?', answer: 'Clients, retries, caches, load balancers and monitoring all rely on status codes; a 200 makes failures look like success, so errors go unnoticed and may even be cached.' },
  ],
  assignments: [
    { level: 'beginner', title: 'JSON', task: 'Build GET, POST and DELETE handlers that use 200, 201, 204, 404 and 422 correctly.', expected: 'Verified with curl -i.' },
    { level: 'intermediate', title: 'Static', task: 'Serve a public folder with MIME types and a traversal test suite.', expected: 'Traversal attempts return 403 or 404.' },
    { level: 'advanced', title: 'Cache', task: 'Add ETag support to the static server and observe 304s in browser dev tools.', expected: 'Second load shows 304.' },
  ],
  quiz: [
    { question: 'Which status fits a successful DELETE with no body?', options: ['200', '204', '202'], answer: 1, explanation: '204 No Content signals success and tells the client not to expect a body.' },
    { question: 'What does 304 Not Modified mean?', options: ['The resource was deleted', 'The client\'s cached copy is still current', 'Redirect permanently'], answer: 1, explanation: 'The server confirms the ETag still matches, so the client reuses its cached body.' },
    { question: 'What protects a static server from ../ attacks?', options: ['Lower-casing the URL', 'Resolving the path and checking it stays inside the root', 'Removing .html'], answer: 1, explanation: 'Only a check on the final resolved path covers every encoding trick.' },
  ],
  diagrams: [],
};
