import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'built-in-middleware',
  title: 'Built-in Middleware',
  level: 'intermediate',
  minutes: 14,
  summary: 'The middleware bundled with Express 5: express.json for JSON bodies with limit, strict and type options, express.urlencoded for HTML form posts, express.static for serving files with caching options, express.text and express.raw, and how parser errors appear as 400 and 413 responses.',

  definition: [
    'Built-in middleware are the functions shipped inside the express package (json, urlencoded, text, raw and static) that parse request bodies or serve static files without extra dependencies.',
  ],
  why: [
    'Almost every Express app parses JSON and many serve a front end or uploads folder; configuring these correctly sets size limits, rejects malformed input and controls caching.',
  ],
  internals: [
    '`express.json({ limit: \'100kb\' })` parses `application/json` bodies; malformed JSON produces an error with status 400 and type `entity.parse.failed`, oversized bodies 413 with `entity.too.large`.',
    'Parsers only act on matching Content-Type headers; with another type, `req.body` stays undefined in Express 5.',
    '`express.urlencoded()` parses HTML form posts; Express 5 defaults to `extended: false`, which uses the simple querystring parser.',
    '`express.static(root, { maxAge, index, dotfiles })` serves files from a folder, sets Cache-Control, ETag and Last-Modified, ignores dotfiles by default and calls next() when a file is missing.',
    '`express.raw()` gives a Buffer, needed for webhook signature verification, and `express.text()` gives a string.',
  ],
  syntax: [
    {
      title: 'Registering the built-ins',
      level: 'beginner',
      language: 'javascript',
      code: `app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use('/assets', express.static('public', { maxAge: '1y', immutable: true }));`,
    },
  ],
  examples: [
    {
      title: 'JSON parsing and its errors',
      level: 'beginner',
      language: 'javascript',
      filename: 'json-parser.js',
      code: `const express = require('express');

const app = express();
app.use(express.json({ limit: '1kb' }));

app.post('/notes', (req, res) => res.status(201).json({ received: req.body ?? null }));

app.use((err, req, res, next) => {
  res.status(err.status ?? 500).json({ error: err.type ?? 'server_error' });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/notes\`;
  const cases = [
    ['valid JSON', 'application/json', '{"text":"hi"}'],
    ['malformed JSON', 'application/json', '{"text": hi}'],
    ['too large', 'application/json', JSON.stringify({ text: 'x'.repeat(2000) })],
    ['wrong content type', 'text/plain', '{"text":"hi"}'],
  ];
  for (const [label, type, body] of cases) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': type }, body });
    console.log(label.padEnd(18), res.status, await res.text());
  }
  server.close();
});`,
      output: `valid JSON         201 {"received":{"text":"hi"}}
malformed JSON     400 {"error":"entity.parse.failed"}
too large          413 {"error":"entity.too.large"}
wrong content type 201 {"received":null}`,
      runnable: true,
      steps: [
        'Parser failures are ordinary errors passed to error middleware, with `status` and `type` properties you can map to clear messages.',
        'The 1 kb limit rejects the 2 kB body before the handler runs.',
        'With `text/plain` the JSON parser does nothing, so `req.body` is undefined; validate that a body exists instead of assuming it.',
      ],
    },
    {
      title: 'HTML forms with express.urlencoded',
      level: 'intermediate',
      language: 'javascript',
      filename: 'form-parser.js',
      code: `const express = require('express');

const app = express();
app.use(express.urlencoded({ extended: false, limit: '2kb' }));

app.post('/register', (req, res) => {
  const skills = [req.body.skills ?? []].flat();
  res.json({ name: req.body.name, email: req.body.email, skills });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/register\`;
  // what a browser sends for <form method="post"> with checkboxes named "skills"
  const form = new URLSearchParams([['name', 'Asha Patil'], ['email', 'asha@tuc.dev'], ['skills', 'js'], ['skills', 'node']]);
  console.log('body sent:', form.toString());
  const res = await fetch(url, { method: 'POST', body: form });
  console.log('parsed:', await res.text());
  server.close();
});`,
      output: `body sent: name=Asha+Patil&email=asha%40tuc.dev&skills=js&skills=node
parsed: {"name":"Asha Patil","email":"asha@tuc.dev","skills":["js","node"]}`,
      runnable: true,
      steps: [
        'fetch sends URLSearchParams as `application/x-www-form-urlencoded`, exactly like a browser form.',
        '`+` and `%40` are decoded back to a space and `@`.',
        'Repeated fields become an array; normalising with `.flat()` handles one checkbox or many.',
      ],
    },
    {
      title: 'Serving static files with caching',
      level: 'advanced',
      language: 'javascript',
      filename: 'static-files.js',
      code: `const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'public-'));
fs.writeFileSync(path.join(root, 'index.html'), '<h1>TUC</h1>');
fs.writeFileSync(path.join(root, 'site.css'), 'h1 { color: teal; }');
fs.writeFileSync(path.join(root, '.env'), 'JWT_SECRET=never-serve-me');

const app = express();
app.use(express.static(root, { maxAge: '1h' }));
app.use((req, res) => res.status(404).send('custom 404'));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const p of ['/', '/site.css', '/.env', '/missing.js']) {
    const res = await fetch(base + p);
    console.log(p.padEnd(11), res.status, (res.headers.get('content-type') ?? '').padEnd(25), res.headers.get('cache-control') ?? '-', '|', await res.text());
  }
  const first = await fetch(base + '/site.css');
  const again = await fetch(base + '/site.css', { cache: 'no-cache', headers: { 'If-None-Match': first.headers.get('etag') } });
  console.log('revalidation with ETag:', again.status);
  server.close();
  fs.rmSync(root, { recursive: true, force: true });
});`,
      output: `/           200 text/html; charset=utf-8  public, max-age=3600 | <h1>TUC</h1>
/site.css   200 text/css; charset=utf-8   public, max-age=3600 | h1 { color: teal; }
/.env       404 text/html; charset=utf-8  - | custom 404
/missing.js 404 text/html; charset=utf-8  - | custom 404
revalidation with ETag: 304`,
      runnable: true,
      steps: [
        '`/` serves index.html automatically; `maxAge` becomes a Cache-Control header.',
        'Dotfiles such as `.env` are ignored by default, so the request falls through to the custom 404 handler.',
        'express.static sends ETags and answers 304 when the browser already has the current file.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.use(express.json({ limit: \'50mb\' }))', note: 'A huge global limit lets any client make the server buffer 50 MB per request; keep limits small and raise them per route.' },
    { code: 'app.use(express.static(__dirname))', note: 'Serves the whole project folder, including source code; serve only a dedicated public folder.' },
  ],
  realWorld: [
    'TUC\'s backend uses `express.json({ limit: \'100kb\' })` globally, `express.raw({ type: \'application/json\' })` only on the payment webhook route to verify signatures, and serves the built Angular app with `express.static` and a one-year cache for hashed files.',
  ],
  mistakes: [
    { mistake: 'Not handling body parser errors.', fix: 'Map entity.parse.failed and entity.too.large to clear 400 and 413 JSON responses.' },
    { mistake: 'Parsing webhooks with express.json() before verifying signatures.', fix: 'Use express.raw() on that route so the exact bytes can be verified.' },
  ],
  bestPractices: [
    'Set explicit size limits on every body parser.',
    'Turn parser errors into JSON error responses.',
    'Mount parsers only where needed when routes have special needs.',
  ],
  interview: [
    { level: 'beginner', question: 'What built-in middleware does Express provide?', answer: 'express.json, express.urlencoded, express.text and express.raw for parsing bodies, and express.static for serving files from a directory; other features like CORS or cookies need separate packages.' },
    { level: 'beginner', question: 'What happens when express.json() receives malformed JSON?', answer: 'It passes an error with status 400 and type entity.parse.failed to the next error-handling middleware, so the route handler never runs.' },
    { level: 'intermediate', question: 'Why set a limit on body parsers?', answer: 'Without a limit, clients can send very large bodies that consume memory and CPU while being buffered and parsed; a small limit such as 100kb rejects them early with 413.' },
    { level: 'intermediate', question: 'What is the difference between extended true and false in express.urlencoded?', answer: 'false uses the simple querystring parser that produces flat keys and arrays for repeated fields, the Express 5 default; true uses qs, which builds nested objects from bracket syntax.' },
    { level: 'advanced', question: 'What does express.static do when a file does not exist?', answer: 'It calls next(), passing control to the following middleware or routes, so the request can reach an API route, a SPA fallback or a 404 handler.' },
    { level: 'scenario', question: 'A payment provider\'s webhook signature check always fails. The route uses express.json(). Why?', answer: 'The signature is computed over the exact raw bytes, but express.json parsed and discarded them; mount express.raw({ type: \'application/json\' }) on that route and verify the Buffer before parsing it yourself.' },
    { level: 'production', question: 'How would you serve an Angular build with Express efficiently?', answer: 'Serve hashed assets with express.static and long immutable caching, serve index.html with no-cache so new releases load, add a fallback route that returns index.html for client-side routes, and enable compression.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Errors', task: 'Map body parser errors to JSON responses with clear messages for 400 and 413.', expected: 'Tested with curl.' },
    { level: 'intermediate', title: 'Forms', task: 'Build a registration form page and an urlencoded POST handler that validates fields.', expected: 'Form submits and errors show.' },
    { level: 'advanced', title: 'Static', task: 'Serve a public folder with a 1-year cache for /assets and no-cache for index.html.', expected: 'Headers verified in dev tools.' },
  ],
  quiz: [
    { question: 'What status does express.json() produce for a body above its limit?', options: ['400', '413', '500'], answer: 1, explanation: '413 Payload Too Large, with error type entity.too.large.' },
    { question: 'Which parser keeps the exact bytes for signature checks?', options: ['express.json', 'express.text', 'express.raw'], answer: 2, explanation: 'express.raw sets req.body to a Buffer of the original bytes.' },
    { question: 'What does express.static do with /.env by default?', options: ['Serves it', 'Ignores it and falls through', 'Deletes it'], answer: 1, explanation: 'Dotfiles are ignored by default, so the next middleware handles the request.' },
  ],
  diagrams: [],
};
