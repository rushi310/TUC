import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'rest-api-interview-questions',
  title: 'REST API Interview Questions',
  level: 'intermediate',
  minutes: 90,
  summary: 'REST API interview question bank: resources and URLs, HTTP methods and idempotency, status codes, pagination and filtering, versioning, caching with ETags, error response formats, token authentication, idempotency keys for payments and evolving an API without breaking its clients.',

  definition: [
    'This bank covers the REST design questions asked in every back-end and full-stack round: how to name resources, which method and status code fit a situation, how to page through large collections, how clients cache responses safely and how to make retried requests harmless.',
  ],
  why: [
    'Interviewers use REST questions to see whether you design APIs that other teams can use without reading your code: predictable URLs, correct status codes and safe retries prevent the bugs that appear when a mobile app, a web app and partner systems all call the same API.',
  ],
  internals: [
    'Resources and methods: URLs name nouns such as /api/v1/courses/42; GET reads, POST creates or triggers processing, PUT replaces, PATCH partially updates and DELETE removes; GET, PUT and DELETE are idempotent, POST and PATCH are not guaranteed to be.',
    'Status codes: 200 OK, 201 Created with a Location header, 204 No Content, 400 for malformed input, 401 when not authenticated, 403 when authenticated but not allowed, 404, 409 for conflicts, 422 for semantic validation failures, 429 for rate limits and 5xx for server faults.',
    'Production concerns: pagination with limits, consistent error bodies such as RFC 9457 problem details, ETags for caching and optimistic concurrency, URL or header versioning, rate limiting, idempotency keys on payment-style POSTs and OpenAPI documentation.',
  ],
  syntax: [
    {
      title: 'Status codes interviewers expect you to know',
      level: 'beginner',
      language: 'text',
      code: `200 OK              successful GET, PUT or PATCH that returns a body
201 Created         POST created a resource; send Location: /api/v1/courses/43
204 No Content      successful DELETE or update with nothing to return
304 Not Modified    conditional GET; the client's cached copy (ETag) is still valid
400 Bad Request     malformed JSON or wrong types
401 Unauthorized    missing, expired or invalid credentials (really "unauthenticated")
403 Forbidden       authenticated, but this user may not do this
404 Not Found       no such resource, or one the caller must not know exists
409 Conflict        duplicate email, version conflict, state does not allow the change
422 Unprocessable   well-formed request that fails business validation
429 Too Many        rate limit hit; send Retry-After
500 / 502 / 503     server bug / bad upstream response / temporarily unavailable`,
    },
  ],
  examples: [
    {
      title: 'Reading a create request and its response',
      level: 'beginner',
      language: 'text',
      filename: 'create-course.http',
      code: `POST /api/v1/courses HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
Content-Type: application/json
Accept: application/json

{ "title": "REST API Design", "level": "intermediate", "durationMinutes": 90 }`,
      output: `HTTP/1.1 201 Created
Location: /api/v1/courses/43
Content-Type: application/json

{ "id": 43, "title": "REST API Design", "level": "intermediate", "durationMinutes": 90, "createdAt": "2026-01-05T10:00:00Z" }`,
      steps: [
        'This is an illustrative HTTP/1.1 exchange in the format of an .http file (VS Code REST Client and IntelliJ HTTP Client can send it to a real server).',
        'The URL names the collection and the method says what to do; the server chooses the id and returns 201 with a Location header that points to the new resource.',
        'Sending the same body again would create a second course because POST is not idempotent; the advanced example shows how idempotency keys solve that for payments.',
      ],
    },
    {
      title: 'Pagination, ETag and conditional GET',
      level: 'intermediate',
      language: 'javascript',
      filename: 'rest-cache.js',
      code: `// Express 5: pagination metadata, ETag and conditional GET (304 Not Modified)
const express = require('express');

const courses = Array.from({ length: 7 }, (_, i) => ({ id: i + 1, title: \`Course \${i + 1}\` }));
const app = express();                       // Express generates weak ETags for responses by default

app.get('/api/v1/courses', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 3, 50);   // cap page size
  const page = Math.max(Number(req.query.page) || 1, 1);
  const items = courses.slice((page - 1) * limit, page * limit);
  const totalPages = Math.ceil(courses.length / limit);
  res.set('Cache-Control', 'private, max-age=0, must-revalidate');
  res.json({ items, page, limit, total: courses.length, totalPages, hasNext: page < totalPages });
});

app.patch('/api/v1/courses/:id', express.json(), (req, res) => {
  const course = courses.find((c) => c.id === Number(req.params.id));
  if (!course) return res.status(404).json({ error: 'Not found' });
  course.title = req.body.title;
  res.json(course);
});

const server = app.listen(0, async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1/courses\`;

  const page3 = await (await fetch(\`\${base}?page=3&limit=3\`)).json();
  console.log('page 3:', JSON.stringify(page3));

  const first = await fetch(\`\${base}?page=1\`);
  const etag = first.headers.get('etag');
  console.log('first GET:', first.status, '| ETag is weak:', etag.startsWith('W/'), '| body bytes:', (await first.text()).length);

  // fetch() adds "Cache-Control: no-cache" to conditional requests unless one is set, and Express then skips the 304
  const revalidate = { 'if-none-match': etag, 'cache-control': 'max-age=0' };
  const again = await fetch(\`\${base}?page=1\`, { headers: revalidate });
  console.log('conditional GET:', again.status, '| body bytes:', (await again.text()).length);

  await fetch(\`\${base}/2\`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'REST APIs' }) });
  const changed = await fetch(\`\${base}?page=1\`, { headers: revalidate });
  console.log('after PATCH:', changed.status, '| new ETag differs:', changed.headers.get('etag') !== etag, '|', JSON.stringify((await changed.json()).items[1]));
  server.close();
});`,
      output: `page 3: {"items":[{"id":7,"title":"Course 7"}],"page":3,"limit":3,"total":7,"totalPages":3,"hasNext":false}
first GET: 200 | ETag is weak: true | body bytes: 154
conditional GET: 304 | body bytes: 0
after PATCH: 200 | new ETag differs: true | {"id":2,"title":"REST APIs"}`,
      runnable: true,
      steps: [
        'Save as rest-cache.js, run npm install express@5, then node rest-cache.js (Node 18 or later for the built-in fetch; written for Node 24 and Express 5).',
        'The response carries page, limit, total and hasNext so clients can build pagination controls without guessing; limit is capped at 50 so one request cannot ask for the whole table.',
        'Express computes a weak ETag from the body; when the client sends it back in If-None-Match and nothing changed, the server answers 304 with an empty body, and after the PATCH the ETag changes so the client receives fresh data.',
      ],
    },
    {
      title: 'Idempotency keys for payment requests',
      level: 'advanced',
      language: 'javascript',
      filename: 'idempotency.js',
      code: `// Express 5: an Idempotency-Key makes retried POST /payments safe
const express = require('express');
const { createHash, randomUUID } = require('node:crypto');

const app = express();
app.use(express.json());

const saved = new Map();      // key -> { fingerprint, status, body } (production: Redis or a DB table with a TTL)
const inFlight = new Set();
let charges = 0;

app.post('/api/v1/payments', async (req, res) => {
  const key = req.get('idempotency-key');
  if (!key) return res.status(400).json({ error: 'Idempotency-Key header required' });
  const fingerprint = createHash('sha256').update(JSON.stringify(req.body)).digest('hex');

  const previous = saved.get(key);
  if (previous) {
    if (previous.fingerprint !== fingerprint) return res.status(422).json({ error: 'Key reused with a different body' });
    return res.status(previous.status).set('Idempotent-Replayed', 'true').json(previous.body);
  }
  if (inFlight.has(key)) return res.status(409).json({ error: 'Request with this key is still processing' });

  inFlight.add(key);
  try {
    await new Promise((r) => setTimeout(r, 30));          // call the payment gateway
    charges++;
    const body = { paymentId: \`pay_\${charges}\`, amount: req.body.amount, status: 'captured' };
    saved.set(key, { fingerprint, status: 201, body });
    res.status(201).json(body);
  } finally {
    inFlight.delete(key);
  }
});

const server = app.listen(0, async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/v1/payments\`;
  const pay = (key, amount) => fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(key && { 'idempotency-key': key }) },
    body: JSON.stringify({ orderId: 'ORD-7', amount }),
  });
  const show = async (label, res) =>
    console.log(\`\${label.padEnd(32)} \${res.status} replayed=\${res.headers.get('idempotent-replayed') ?? 'no'} \${await res.text()}\`);

  const key = randomUUID();                               // the client generates one key per payment attempt
  await show('first attempt', await pay(key, 45000));
  await show('retry after timeout (same key)', await pay(key, 45000));
  await show('same key, different amount', await pay(key, 1));
  await show('missing key', await pay(undefined, 45000));

  const key2 = randomUUID();
  const both = await Promise.all([pay(key2, 500), pay(key2, 500)]);   // double click
  console.log('double click statuses:', both.map((r) => r.status).sort().join(', '));
  console.log('gateway charges made:', charges);
  server.close();
});`,
      output: `first attempt                    201 replayed=no {"paymentId":"pay_1","amount":45000,"status":"captured"}
retry after timeout (same key)   201 replayed=true {"paymentId":"pay_1","amount":45000,"status":"captured"}
same key, different amount       422 replayed=no {"error":"Key reused with a different body"}
missing key                      400 replayed=no {"error":"Idempotency-Key header required"}
double click statuses: 201, 409
gateway charges made: 2`,
      runnable: true,
      steps: [
        'Save as idempotency.js, run npm install express@5, then node idempotency.js (Node 18 or later; written for Node 24 and Express 5).',
        'A client that times out cannot know whether the payment happened, so it retries with the same Idempotency-Key and receives the stored response instead of a second charge.',
        'Reusing a key with a different body returns 422, and a concurrent duplicate returns 409; in production store keys in Redis or a database table with a unique constraint and an expiry of about 24 hours.',
      ],
    },
  ],
  lineByLine: [
    { code: 'GET /api/v1/courses?level=beginner&sort=-createdAt&page=2&limit=20', note: 'filtering, sorting and pagination expressed as query parameters on the collection URL' },
    { code: 'res.status(201).location(\'/api/v1/courses/\' + course.id).json(course);', note: 'the Express way to answer a successful create' },
    { code: 'Retry-After: 30', note: 'response header sent with 429 or 503 that tells clients how many seconds to wait' },
  ],
  realWorld: [
    'At TUC the planned API for this platform is versioned under /api/v1 and uses these conventions for progress, bookmarks and notes; these questions match the API design round of MEAN, MERN and Spring Boot interviews.',
  ],
  mistakes: [
    { mistake: 'Using verbs in URLs such as /getCourses or /deleteCourse?id=5', fix: 'Use nouns and methods: GET /courses and DELETE /courses/5.' },
    { mistake: 'Returning 200 with an error message in the body', fix: 'Return the correct 4xx or 5xx status so clients, proxies and monitoring can detect failures.' },
    { mistake: 'Offset pagination over a huge, constantly changing table', fix: 'Use cursor (keyset) pagination such as ?after=lastId, which stays fast and does not skip or repeat rows when new rows arrive.' },
  ],
  bestPractices: [
    'Design URLs around resources and let the method carry the action.',
    'Return the most specific correct status code with a consistent error body.',
    'Make every retried request safe, using idempotent methods or idempotency keys.',
  ],
  interview: [
    { level: 'beginner', question: 'What makes an API RESTful?', answer: 'Resources identified by URLs, a uniform interface through standard HTTP methods and status codes, stateless requests that carry everything needed, cacheable responses and representations such as JSON.' },
    { level: 'beginner', question: 'What is the difference between PUT and POST?', answer: 'POST asks the collection to create a resource whose id the server chooses and is not idempotent; PUT sends the complete representation to a known URL and repeating it leaves the same result.' },
    { level: 'intermediate', question: 'What does idempotent mean in HTTP?', answer: 'Sending the same request once or many times leaves the server in the same state; GET, HEAD, PUT and DELETE are idempotent, which is why clients and proxies may retry them safely.' },
    { level: 'intermediate', question: 'In an interview, how would you explain 401 versus 403?', answer: '401 means the server does not know who you are because credentials are missing or invalid; 403 means it knows who you are but you lack permission for this action.' },
    { level: 'advanced', question: 'How do you design pagination for a list endpoint?', answer: 'Accept page and limit or a cursor, cap the maximum limit, apply a stable sort, and return items with metadata such as total, hasNext or nextCursor so clients can request the following page.' },
    { level: 'scenario', question: 'How do you version a REST API?', answer: 'Put the major version in the URL like /api/v1 or in a header, add fields in backward-compatible ways, and introduce v2 only for breaking changes while giving clients a deprecation period.' },
    { level: 'production', question: 'A mobile client retried a payment request after a timeout and the customer was charged twice. How do you fix it?', answer: 'Require an Idempotency-Key header on the payment endpoint, store the key with the request fingerprint and response, and return the stored response for repeated keys instead of charging again.' },
    { level: 'advanced', question: 'How do ETags help with caching and concurrent updates?', answer: 'For reads the client sends If-None-Match and gets 304 when unchanged, saving bandwidth; for writes it sends If-Match with the version it edited and the server returns 412 if someone else changed it first.' },
    { level: 'advanced', question: 'What should a good error response contain?', answer: 'A stable machine-readable type or code, a human-readable title and detail, the HTTP status, field-level validation errors when relevant and a correlation id for logs, as described by RFC 9457 problem details.' },
    { level: 'production', question: 'How would you protect a public API from abuse?', answer: 'Require authentication, apply rate limits per key or IP with 429 and Retry-After, validate and size-limit input, paginate with maximum limits, use HTTPS everywhere and monitor for unusual traffic.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Design a course API', task: 'Write an OpenAPI 3.1 document for courses and enrollments with CRUD, filtering, pagination, error schemas and security schemes.', expected: 'The spec validates in Swagger Editor and every operation documents success and error responses.' },
    { level: 'intermediate', title: 'Add conditional requests', task: 'Add ETag support to a GET endpoint and If-Match checks to its PATCH endpoint in Express or Spring Boot.', expected: 'Unchanged reads return 304 and stale updates return 412, both covered by tests.' },
    { level: 'advanced', title: 'Idempotent order creation', task: 'Implement Idempotency-Key handling for POST /orders backed by a database table with a unique constraint.', expected: 'Repeated and concurrent requests with the same key create exactly one order, verified by an automated test.' },
  ],
  quiz: [
    { question: 'Which status code fits a request with valid JSON that fails a business rule such as end date before start date?', options: ['400 Bad Request', '422 Unprocessable Content', '500 Internal Server Error', '404 Not Found'], answer: 1, explanation: '422 signals that the syntax was fine but the content failed validation; many APIs use 400 for both, but 422 is the more precise answer.' },
    { question: 'Which method is NOT idempotent by definition?', options: ['PUT', 'DELETE', 'POST', 'GET'], answer: 2, explanation: 'Repeating a POST can create another resource or trigger the action again, which is why payment POSTs need idempotency keys.' },
    { question: 'What does a 304 Not Modified response tell the client?', options: ['The resource was deleted', 'The request needs authentication', 'Its cached copy is still current and can be reused', 'The server is overloaded'], answer: 2, explanation: '304 answers a conditional request whose ETag or date still matches, so no body is sent.' },
  ],
  diagrams: ['rest-request-lifecycle', 'jwt-auth'],
};
