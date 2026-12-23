import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'api-security',
  title: 'API Security',
  level: 'advanced',
  minutes: 18,
  summary: 'A practical tour of the OWASP API Security Top 10 (2023): broken object-level authorization, broken authentication, mass assignment and excessive data exposure, unrestricted resource consumption, injection through SQL and NoSQL operators, security misconfiguration and missing security headers, with defensive code for each.',

  definition: [
    'API security is the set of design, coding and operational practices that keep an API\'s data and functions available only to the right callers, in the right amounts, despite deliberately malicious requests.',
  ],
  why: [
    'APIs expose business logic and data directly, so attackers target them more than web pages; the OWASP API Security Top 10 exists because the same mistakes keep causing breaches.',
  ],
  internals: [
    'OWASP API Security Top 10 2023: API1 Broken Object Level Authorization, API2 Broken Authentication, API3 Broken Object Property Level Authorization (mass assignment and excessive data exposure), API4 Unrestricted Resource Consumption, API5 Broken Function Level Authorization, API6 Unrestricted Access to Sensitive Business Flows, API7 Server Side Request Forgery, API8 Security Misconfiguration, API9 Improper Inventory Management, API10 Unsafe Consumption of APIs.',
    'Injection: never build SQL, NoSQL queries or shell commands from strings. Use parameterized queries (PreparedStatement, JPA parameters, pg placeholders) and type-check values so objects such as {"$ne": null} cannot become MongoDB operators.',
    'Mass assignment: copy only allow-listed fields from the request into models, and return explicit response DTOs rather than whole database documents with password hashes or internal flags.',
    'Resource consumption: limit body sizes, page sizes, upload sizes, query complexity and request rates; set timeouts.',
    'Misconfiguration: HTTPS only with HSTS, X-Content-Type-Options: nosniff, a restrictive Content-Security-Policy, no X-Powered-By banner, strict CORS allow-lists, and no debug endpoints in production. Libraries such as helmet set common headers.',
  ],
  syntax: [
    {
      title: 'Baseline middleware (Express)',
      level: 'beginner',
      language: 'javascript',
      code: `app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: ['https://app.example.com'], credentials: true }))
app.use(express.json({ limit: '100kb' }))
app.use('/api/v1/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 }))`,
    },
  ],
  examples: [
    {
      title: 'Security headers and body limits',
      level: 'beginner',
      language: 'javascript',
      filename: 'security-headers.js',
      code: `const express = require('express');
const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  });
  next();
});
app.use(express.json({ limit: '10kb' }));
app.post('/echo', (req, res) => res.json({ keys: Object.keys(req.body) }));
app.use((err, req, res, next) => res.status(err.status ?? 500).json({ title: err.type ?? 'error' }));

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/echo\`;
  const post = (body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const res = await post({ a: 1 });
  console.log(res.status, await res.text());
  const names = ['x-powered-by', 'content-security-policy', 'strict-transport-security', 'x-content-type-options', 'referrer-policy', 'cache-control'];
  for (const name of names) console.log(\`\${name}: \${res.headers.get(name) ?? '(absent)'}\`);
  const big = await post({ data: 'x'.repeat(20000) });
  console.log(big.status, await big.text());
  server.close();
});`,
      output: `200 {"keys":["a"]}
x-powered-by: (absent)
content-security-policy: default-src 'none'; frame-ancestors 'none'
strict-transport-security: max-age=31536000; includeSubDomains
x-content-type-options: nosniff
referrer-policy: no-referrer
cache-control: no-store
413 {"title":"entity.too.large"}`,
      runnable: true,
      steps: [
        'Run with `node security-headers.js` after `npm install express`; in a real project `npm install helmet` sets a similar, maintained set of headers.',
        'Removing X-Powered-By hides the framework banner, and the strict CSP suits a JSON API that never serves HTML.',
        'The 10 KB body limit turns a 20 KB payload into a 413 before any handler runs, a first defence against API4 Unrestricted Resource Consumption.',
      ],
    },
    {
      title: 'Mass assignment, vulnerable and fixed',
      level: 'intermediate',
      language: 'javascript',
      filename: 'mass-assignment.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());
const users = new Map([['u1', { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'student', emailVerified: false }]]);
const current = () => users.get('u1');

app.patch('/vulnerable/me', (req, res) => {
  Object.assign(current(), req.body);
  res.json(current());
});

const editable = ['name'];
app.patch('/me', (req, res) => {
  const rejected = Object.keys(req.body).filter((key) => !editable.includes(key));
  if (rejected.length) return res.status(400).json({ title: \`Fields not allowed: \${rejected.join(', ')}\` });
  if (typeof req.body.name === 'string') current().name = req.body.name.trim();
  res.json(current());
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const steps = [['/me', { name: 'Asha Rao' }], ['/me', { name: 'A', role: 'admin' }], ['/vulnerable/me', { role: 'admin', emailVerified: true }]];
  for (const [path, body] of steps) {
    const res = await fetch(base + path, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    console.log(\`PATCH \${path} \${JSON.stringify(body)} -> \${res.status} \${await res.text()}\`);
  }
  server.close();
});`,
      output: `PATCH /me {"name":"Asha Rao"} -> 200 {"id":"u1","name":"Asha Rao","email":"asha@example.com","role":"student","emailVerified":false}
PATCH /me {"name":"A","role":"admin"} -> 400 {"title":"Fields not allowed: role"}
PATCH /vulnerable/me {"role":"admin","emailVerified":true} -> 200 {"id":"u1","name":"Asha Rao","email":"asha@example.com","role":"admin","emailVerified":true}`,
      runnable: true,
      steps: [
        'Run with `node mass-assignment.js` after `npm install express`; `current()` stands in for loading the authenticated user.',
        'The fixed endpoint allow-lists editable fields and rejects the role field, while the vulnerable one copies the whole body and the user promotes themself to admin with a verified email.',
        '`Object.assign` with a parsed `__proto__` key can also change an object\'s prototype, another reason never to merge request bodies into models. The same bug in Spring appears when entities are bound directly from @RequestBody.',
      ],
    },
    {
      title: 'NoSQL operator injection and the fix',
      level: 'advanced',
      language: 'javascript',
      filename: 'nosql-injection.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());
const users = [{ email: 'admin@example.com', password: 'value-only-the-admin-knows' }];

// A tiny matcher with MongoDB-like semantics for $ne and $gt, to show the attack without a database.
function matches(doc, query) {
  return Object.entries(query).every(([field, cond]) => {
    if (cond !== null && typeof cond === 'object') {
      if ('$ne' in cond) return doc[field] !== cond.$ne;
      if ('$gt' in cond) return doc[field] > cond.$gt;
    }
    return doc[field] === cond;
  });
}
const findOne = (query) => users.find((u) => matches(u, query));

app.post('/vulnerable/login', (req, res) => {
  const user = findOne({ email: req.body.email, password: req.body.password });
  res.status(user ? 200 : 401).json({ loggedIn: Boolean(user) });
});
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ title: 'email and password must be strings' });
  }
  const user = findOne({ email, password });
  res.status(user ? 200 : 401).json({ loggedIn: Boolean(user) });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const attempts = [
    ['/vulnerable/login', { email: 'admin@example.com', password: { $ne: 'x' } }],
    ['/vulnerable/login', { email: { $gt: '' }, password: { $gt: '' } }],
    ['/login', { email: 'admin@example.com', password: { $ne: 'x' } }],
    ['/login', { email: 'admin@example.com', password: 'guess' }],
  ];
  for (const [path, body] of attempts) {
    const res = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    console.log(\`\${path} \${JSON.stringify(body)} -> \${res.status} \${await res.text()}\`);
  }
  server.close();
});`,
      output: `/vulnerable/login {"email":"admin@example.com","password":{"$ne":"x"}} -> 200 {"loggedIn":true}
/vulnerable/login {"email":{"$gt":""},"password":{"$gt":""}} -> 200 {"loggedIn":true}
/login {"email":"admin@example.com","password":{"$ne":"x"}} -> 400 {"title":"email and password must be strings"}
/login {"email":"admin@example.com","password":"guess"} -> 401 {"loggedIn":false}`,
      runnable: true,
      steps: [
        'Run with `node nosql-injection.js` after `npm install express`; `matches` imitates how MongoDB treats `$ne` and `$gt`, so the attack can be shown without a database.',
        'JSON bodies can contain objects, and passing them into a query turns attacker data into query operators: "password not equal to x" matches the real admin.',
        'The fix is a type check at the boundary. Real login code also looks the user up by email only and compares a bcrypt hash; Mongoose\'s `sanitizeFilter` option and SQL parameter binding are the equivalent defences.',
      ],
    },
  ],
  lineByLine: [
    { code: '`app.disable(\'x-powered-by\')`', note: 'Removes the framework banner header.' },
    { code: '`Object.keys(req.body).filter((key) => !editable.includes(key))`', note: 'Finds fields a client may not set.' },
    { code: '`typeof password !== \'string\'`', note: 'Blocks operator objects from reaching the query.' },
  ],
  realWorld: [
    'TUC\'s backend follows this list: owner-scoped queries, response DTOs without password hashes, express.json body limits, rate-limited auth endpoints, a CORS allow-list and security headers, as recorded in docs/COMPLETION/SECURITY-AUDIT.md.',
  ],
  mistakes: [
    { mistake: 'Returning whole user documents.', fix: 'Return DTOs without hashes, roles or internal flags.' },
    { mistake: 'Building queries from request objects or strings.', fix: 'Type-check values and use parameterized queries.' },
    { mistake: 'Unlimited page sizes and body sizes.', fix: 'Cap every size and rate.' },
  ],
  bestPractices: [
    'Scope data by owner and return DTOs, never raw documents.',
    'Type-check input and parameterize every query.',
    'Limit sizes and rates, and set security headers.',
  ],
  interview: [
    { level: 'beginner', question: 'Name the most important risks in the OWASP API Security Top 10 (2023).', answer: 'Broken object level authorization, broken authentication, broken object property level authorization, unrestricted resource consumption and broken function level authorization lead the list, followed by business flows, SSRF, misconfiguration, inventory and unsafe API consumption.' },
    { level: 'beginner', question: 'Why is mass assignment an API security risk, and how do you prevent it?', answer: 'Binding a request body directly onto a model lets clients set fields like role or isVerified; prevent it with allow-listed DTOs and explicit field copying.' },
    { level: 'intermediate', question: 'How does NoSQL injection differ from SQL injection?', answer: 'SQL injection alters query text through string concatenation; NoSQL injection usually smuggles operator objects such as $ne or $where through JSON, so type checks and sanitized filters are the main defence.' },
    { level: 'intermediate', question: 'What is excessive data exposure?', answer: 'The API returns more fields than the client needs, such as password hashes or internal notes, relying on the frontend to hide them; responses should be explicit DTOs.' },
    { level: 'advanced', question: 'Which HTTP security headers matter for a JSON API?', answer: 'Strict-Transport-Security, X-Content-Type-Options: nosniff, a restrictive Content-Security-Policy, Cache-Control: no-store for sensitive data, and no X-Powered-By banner, plus a strict CORS policy.' },
    { level: 'scenario', question: 'A penetration test shows GET /api/users returns password hashes. What do you change?', answer: 'Map documents to response DTOs, exclude secret fields at the query level with projections or select: false, add tests that assert the fields are absent, and rotate any exposed credentials.' },
    { level: 'production', question: 'What is server-side request forgery in an API?', answer: 'The API fetches a URL supplied by the client, so attackers make it call internal services or cloud metadata endpoints; validate URLs against an allow-list and block private address ranges.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Headers', task: 'Add security headers and body limits to an Express API and verify them.', expected: 'Headers present, 413 for large bodies.' },
    { level: 'intermediate', title: 'Mass', task: 'Exploit and then fix a mass assignment bug with an allow-list.', expected: 'Role cannot be changed.' },
    { level: 'advanced', title: 'Injection', task: 'Reproduce operator injection and fix it with type checks.', expected: 'Operator objects return 400.' },
  ],
  quiz: [
    { question: 'Which OWASP API risk covers changing an id to read others\' data?', options: ['API8', 'API1', 'API10'], answer: 1, explanation: 'API1 is Broken Object Level Authorization.' },
    { question: 'What prevents mass assignment?', options: ['HTTPS', 'Allow-listing fields', 'Bigger tokens'], answer: 1, explanation: 'Only explicitly permitted fields may be set.' },
    { question: 'What blocks {"$ne": null} in a login body?', options: ['CORS', 'A string type check', 'Gzip'], answer: 1, explanation: 'Operator objects fail the type check before the query.' },
  ],
  diagrams: [],
};
