import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'http-methods',
  title: 'HTTP Methods',
  level: 'beginner',
  minutes: 14,
  summary: 'The HTTP methods a REST API uses (GET, POST, PUT, PATCH, DELETE, HEAD and OPTIONS), which are safe and which are idempotent and why that matters for retries, and the practical difference between replacing a resource with PUT and partially updating it with PATCH.',

  definition: [
    'An HTTP method is the verb in a request line that states the intended action on the target resource, with defined semantics in RFC 9110 that clients, caches and proxies rely on.',
  ],
  why: [
    'Correct methods let browsers, caches, proxies and retry logic behave safely; a GET that deletes data or a non-idempotent PUT causes bugs that only appear under retries and crawlers.',
  ],
  internals: [
    'GET reads a representation; HEAD is GET without the body; OPTIONS asks which methods are allowed and is used by CORS preflight.',
    'POST submits data to be processed, typically creating a subordinate resource (201 with Location) or running an action; it is neither safe nor idempotent.',
    'PUT replaces the target resource with the request body, creating it if the client chooses the id; PATCH applies a partial change, for example JSON Merge Patch (RFC 7396) or JSON Patch (RFC 6902).',
    'Safe methods (GET, HEAD, OPTIONS) must not change server state. Idempotent methods (safe ones plus PUT and DELETE) have the same effect whether sent once or many times, so clients may retry them automatically.',
    'PATCH is not guaranteed idempotent (for example "increment views"), and POST is not, so they need idempotency keys if retries must be safe.',
  ],
  syntax: [
    {
      title: 'Methods on a resource',
      level: 'beginner',
      language: 'text',
      code: `GET     /students        list                  safe, idempotent
GET     /students/42     read one              safe, idempotent
POST    /students        create                neither
PUT     /students/42     replace whole         idempotent
PATCH   /students/42     change some fields    not guaranteed idempotent
DELETE  /students/42     remove                idempotent`,
    },
  ],
  examples: [
    {
      title: 'Calling methods with curl',
      level: 'beginner',
      language: 'bash',
      filename: 'methods.sh',
      code: `curl -s -X POST localhost:3000/notes -H 'Content-Type: application/json' -d '{"title":"HTTP"}'
curl -s localhost:3000/notes/1
curl -s -X DELETE -o /dev/null -w '%{http_code}\\n' localhost:3000/notes/1
curl -s -o /dev/null -w '%{http_code}\\n' localhost:3000/notes/1`,
      output: `{"id":"1","title":"HTTP"}
{"id":"1","title":"HTTP"}
204
404`,
      steps: [
        'This assumes a small Express notes API on port 3000 like the one in the next example, starting empty.',
        '`-X` sets the method, `-d` sends a body, and `-w \'%{http_code}\'` prints only the status code.',
        'After DELETE the resource is gone, so GET returns 404.',
      ],
    },
    {
      title: 'PUT versus PATCH and idempotency',
      level: 'intermediate',
      language: 'javascript',
      filename: 'methods.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());
const notes = new Map([['1', { id: '1', title: 'HTTP', body: 'methods', pinned: false }]]);
let nextId = 2;

app.post('/notes', (req, res) => {
  const id = String(nextId++);
  notes.set(id, { id, ...req.body });
  res.status(201).location(\`/notes/\${id}\`).json(notes.get(id));
});
app.put('/notes/:id', (req, res) => {
  const note = { id: req.params.id, ...req.body };
  notes.set(req.params.id, note);
  res.json(note);
});
app.patch('/notes/:id', (req, res) => {
  const note = notes.get(req.params.id);
  if (!note) return res.sendStatus(404);
  Object.assign(note, req.body);
  res.json(note);
});
app.delete('/notes/:id', (req, res) => res.sendStatus(notes.delete(req.params.id) ? 204 : 404));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const call = async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    console.log(method, path, res.status, (await res.text()) || '(no body)');
  };
  await call('PATCH', '/notes/1', { pinned: true });
  await call('PUT', '/notes/1', { title: 'HTTP methods' });
  await call('PUT', '/notes/1', { title: 'HTTP methods' });
  await call('POST', '/notes', { title: 'Draft' });
  await call('POST', '/notes', { title: 'Draft' });
  await call('DELETE', '/notes/3');
  await call('DELETE', '/notes/3');
  console.log('notes stored:', notes.size);
  server.close();
});`,
      output: `PATCH /notes/1 200 {"id":"1","title":"HTTP","body":"methods","pinned":true}
PUT /notes/1 200 {"id":"1","title":"HTTP methods"}
PUT /notes/1 200 {"id":"1","title":"HTTP methods"}
POST /notes 201 {"id":"2","title":"Draft"}
POST /notes 201 {"id":"3","title":"Draft"}
DELETE /notes/3 204 (no body)
DELETE /notes/3 404 Not Found
notes stored: 2`,
      runnable: true,
      steps: [
        'PATCH changed one field and kept the rest, while PUT replaced the whole note, so body and pinned disappeared.',
        'Sending the same PUT twice left the same state, and two identical POSTs created two notes: PUT is idempotent, POST is not.',
        'The second DELETE returns 404, but the server state is the same as after the first, which is what idempotent means.',
      ],
    },
    {
      title: 'Safe retries with an idempotency key',
      level: 'advanced',
      language: 'javascript',
      filename: 'idempotent-post.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());
const payments = [];
const seen = new Map();

app.post('/payments', (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key) return res.status(400).json({ error: 'Idempotency-Key header required' });
  if (seen.has(key)) return res.status(200).set('Idempotent-Replay', 'true').json(seen.get(key));
  const payment = { id: payments.length + 1, amount: req.body.amount };
  payments.push(payment);
  seen.set(key, payment);
  res.status(201).json(payment);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/payments\`;
  const pay = async (key) => {
    const headers = { 'Content-Type': 'application/json', ...(key && { 'Idempotency-Key': key }) };
    const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ amount: 5000 }) });
    console.log(res.status, res.headers.get('idempotent-replay') ?? '-', await res.text());
  };
  await pay('a1');
  await pay('a1');
  await pay('b2');
  await pay();
  console.log('stored', payments.length);
  server.close();
});`,
      output: `201 - {"id":1,"amount":5000}
200 true {"id":1,"amount":5000}
201 - {"id":2,"amount":5000}
400 - {"error":"Idempotency-Key header required"}
stored 2`,
      runnable: true,
      steps: [
        'The client generates one key per logical payment and resends it on retry; the server returns the stored result instead of charging again.',
        'A different key is a new payment, so b2 creates a second record.',
        'In production the keys live in a database with a unique index and an expiry, and the stored response is compared with the new body to reject key reuse for a different request.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Deleting or changing data from a GET link', note: 'Crawlers and prefetchers trigger it; use POST or DELETE.' },
    { code: 'Using PATCH bodies with PUT semantics', note: 'Clients lose fields unexpectedly; document which method replaces.' },
    { code: 'Retrying POST automatically', note: 'Duplicates records; add idempotency keys.' },
  ],
  realWorld: [
    'TUC\'s planned API uses PUT /api/v1/progress/:topicId so that saving the same lesson progress twice is harmless after a flaky network.',
  ],
  mistakes: [
    { mistake: 'Using POST for every operation.', fix: 'Choose methods by semantics so caches and clients behave correctly.' },
    { mistake: 'Returning 200 with an empty body for DELETE.', fix: 'Return 204 No Content.' },
  ],
  bestPractices: [
    'Never change state in GET.',
    'Use PUT for full replacement and PATCH for partial updates.',
    'Make retried writes safe.',
  ],
  interview: [
    { level: 'beginner', question: 'Which HTTP methods are safe and which are idempotent?', answer: 'GET, HEAD and OPTIONS are safe and idempotent; PUT and DELETE are idempotent but not safe; POST and usually PATCH are neither, so they need extra care on retry.' },
    { level: 'beginner', question: 'What does a client send with PUT compared with PATCH?', answer: 'PUT sends the complete new representation and replaces the resource, while PATCH sends only the changes to apply, such as a merge patch with the fields to update.' },
    { level: 'intermediate', question: 'Why does idempotency matter for APIs?', answer: 'Networks fail after a request is processed but before the response arrives; idempotent operations let clients and proxies retry without causing duplicate side effects.' },
    { level: 'intermediate', question: 'When should POST be used instead of PUT?', answer: 'When the server assigns the new resource\'s identifier or the request triggers processing or an action, such as creating an order or sending a message.' },
    { level: 'advanced', question: 'What are HEAD and OPTIONS used for?', answer: 'HEAD returns headers without a body to check existence, size or freshness; OPTIONS reports allowed methods and is sent by browsers as the CORS preflight.' },
    { level: 'scenario', question: 'Users report duplicate orders when the checkout button is pressed during slow networks. How do you fix it in the API?', answer: 'Require an Idempotency-Key per checkout attempt, store it with the result under a unique constraint, and replay the first response for repeated keys.' },
    { level: 'production', question: 'A search endpoint needs a large, complex filter. Should it be GET or POST?', answer: 'Prefer GET with query parameters for cacheable, shareable searches; if the filter exceeds URL limits, use POST to a search resource and document that it is safe.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Methods', task: 'Build a notes API using each method correctly.', expected: 'Semantics respected.' },
    { level: 'intermediate', title: 'Patch', task: 'Implement JSON Merge Patch with null removing fields.', expected: 'RFC 7396 behaviour.' },
    { level: 'advanced', title: 'Retry', task: 'Add idempotency keys to a payment endpoint.', expected: 'Retries harmless.' },
  ],
  quiz: [
    { question: 'Which method is idempotent but not safe?', options: ['GET', 'PUT', 'POST'], answer: 1, explanation: 'PUT changes state idempotently.' },
    { question: 'Which method replaces a whole resource?', options: ['PATCH', 'PUT', 'HEAD'], answer: 1, explanation: 'PUT replaces the whole resource with the request body, while PATCH changes only some fields.' },
    { question: 'Which method do CORS preflights use?', options: ['HEAD', 'OPTIONS', 'GET'], answer: 1, explanation: 'A CORS preflight is an OPTIONS request that asks the server whether the real request is allowed.' },
  ],
  diagrams: [],
};
