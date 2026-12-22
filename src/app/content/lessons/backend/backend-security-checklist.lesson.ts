import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'backend-security-checklist',
  title: 'Backend Security Checklist',
  level: 'advanced',
  minutes: 18,
  summary: 'A practical review list for a production API: validating input with allowlists, preventing NoSQL and SQL injection, enforcing object-level authorization on every resource, hashing passwords properly, rate limiting authentication, security headers, secrets handling, dependency auditing and safe error responses, mapped to the OWASP API Security Top 10.',

  definition: [
    'A backend security checklist is a repeatable set of controls checked before release and during reviews, so that common, well-understood vulnerabilities such as broken authorization and injection are prevented by default instead of discovered after an incident.',
  ],
  why: [
    'Most real breaches exploit ordinary mistakes: an endpoint that trusts an id from the URL, a query built from user input, a leaked secret or an unpatched dependency; a checklist turns security from heroics into routine engineering.',
  ],
  internals: [
    'Authorization first: OWASP API1:2023 Broken Object Level Authorization is the most common API flaw; every query for a user-owned resource must filter by the authenticated user, never by an id the client controls alone.',
    'Input: validate type, shape, length and allowed values at the boundary; reject unknown fields to prevent mass assignment; never pass request objects directly into database queries, where operators such as $ne or $gt can change their meaning.',
    'Authentication: hash passwords with bcrypt, scrypt or Argon2id; rate limit and log login attempts; keep access tokens short-lived and refresh tokens HttpOnly, rotating and revocable; return the same error for unknown users and wrong passwords.',
    'Transport and headers: HTTPS only with HSTS; Helmet-style headers such as X-Content-Type-Options and a Content-Security-Policy; an explicit CORS allowlist; cookies with Secure, HttpOnly and SameSite.',
    'Operations: secrets in environment variables or a secret manager, never in the repository; npm audit or Dependabot for dependencies; error responses without stack traces; audit logs for sensitive actions; least-privilege database users.',
  ],
  syntax: [
    {
      title: 'A release checklist mapped to OWASP API Security Top 10 2023',
      level: 'beginner',
      language: 'text',
      code: `[ ] API1 Object level authorization: every query filters by the authenticated owner
[ ] API2 Authentication: hashed passwords, rate-limited login, short-lived tokens, revocable refresh
[ ] API3 Property level authorization: response DTOs, allowlisted writable fields
[ ] API4 Resource consumption: body limits, pagination caps, rate limits, timeouts
[ ] API5 Function level authorization: admin routes check roles on the server
[ ] API8 Misconfiguration: HTTPS, HSTS, CORS allowlist, no stack traces, no default credentials
[ ] API9 Inventory: old API versions documented, retired or protected
[ ] Secrets in a secret manager; npm audit clean or risks accepted in writing`,
    },
  ],
  examples: [
    {
      title: 'Object-level authorization: blocking IDOR',
      level: 'beginner',
      language: 'javascript',
      filename: 'idor.js',
      code: `const express = require('express');

const notes = [
  { id: 'n1', ownerId: 'asha', text: 'JWT expiry is 15 minutes' },
  { id: 'n2', ownerId: 'ravi', text: 'My interview prep plan' },
];

const app = express();
app.use((req, res, next) => {
  req.user = { id: req.get('X-Demo-User') }; // stands in for a verified access token
  next();
});

// Vulnerable: trusts the id in the URL
app.get('/unsafe/notes/:id', (req, res) => {
  const note = notes.find((n) => n.id === req.params.id);
  return note ? res.json(note) : res.status(404).end();
});

// Safe: the owner comes from the token, so other users' notes do not exist for this caller
app.get('/api/v1/notes/:id', (req, res) => {
  const note = notes.find((n) => n.id === req.params.id && n.ownerId === req.user.id);
  return note ? res.json(note) : res.status(404).json({ title: 'Note not found' });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const asAsha = { headers: { 'X-Demo-User': 'asha' } };
  for (const path of ['/unsafe/notes/n2', '/api/v1/notes/n1', '/api/v1/notes/n2', '/api/v1/notes/n9']) {
    const res = await fetch(base + path, asAsha);
    const body = res.status === 200 ? (await res.json()).text : res.status === 404 && path.startsWith('/api') ? (await res.json()).title : '';
    console.log(\`asha GET \${path} -> \${res.status} \${body}\`);
  }
  server.close();
});`,
      output: `asha GET /unsafe/notes/n2 -> 200 My interview prep plan
asha GET /api/v1/notes/n1 -> 200 JWT expiry is 15 minutes
asha GET /api/v1/notes/n2 -> 404 Note not found
asha GET /api/v1/notes/n9 -> 404 Note not found`,
      runnable: true,
      steps: [
        'Run with `node idor.js` after `npm install express`. The X-Demo-User header imitates an authenticated user only for the demo; a real API takes the id from a verified token and never from a client header.',
        'The unsafe route leaks Ravi\'s private note to Asha just by changing the id: an insecure direct object reference, listed by OWASP as API1:2023 Broken Object Level Authorization.',
        'The safe route puts the owner into the lookup itself, so another user\'s note and a missing note give the same 404 and an attacker cannot even learn which ids exist. In MongoDB the same rule is findOne({ _id: id, userId: req.user.id }).',
      ],
    },
    {
      title: 'Stopping NoSQL operator injection and mass assignment',
      level: 'intermediate',
      language: 'javascript',
      filename: 'input-allowlist.js',
      code: `const users = [
  { email: 'asha@example.com', password: 'correct-horse', role: 'learner' },
  { email: 'admin@example.com', password: 'S3cure!admin', role: 'admin' },
];

// Imitates how MongoDB interprets a filter document, including the $ne operator
function matches(doc, filter) {
  return Object.entries(filter).every(([key, condition]) =>
    condition !== null && typeof condition === 'object' && '$ne' in condition ? doc[key] !== condition.$ne : doc[key] === condition,
  );
}
const findOne = (filter) => users.find((u) => matches(u, filter));

const attack = JSON.parse('{"email":"admin@example.com","password":{"$ne":"x"}}');
console.log(\`unsafe login: \${findOne(attack) ? \`logged in as \${findOne(attack).role}\` : 'rejected'}\`);

function parseLogin(body) {
  const errors = [];
  if (typeof body.email !== 'string' || !/^[^\\s@]+@[^\\s@]+$/.test(body.email)) errors.push('email must be a string address');
  if (typeof body.password !== 'string' || body.password.length > 128) errors.push('password must be a string');
  return errors.length > 0 ? { errors } : { value: { email: body.email, password: body.password } };
}
const checked = parseLogin(attack);
console.log(\`validated login: \${checked.errors ? \`400 \${checked.errors.join('; ')}\` : 'accepted'}\`);

const PROFILE_FIELDS = ['displayName', 'timeZone'];
function pickAllowed(body, allowed) {
  const unknown = Object.keys(body).filter((key) => !allowed.includes(key));
  if (unknown.length > 0) return { errors: [\`unknown fields: \${unknown.join(', ')}\`] };
  return { value: Object.fromEntries(allowed.filter((k) => k in body).map((k) => [k, body[k]])) };
}
const update = { displayName: 'Asha', role: 'admin' };
const unsafeProfile = { ...users[0], ...update };
console.log(\`unsafe profile update: role is now \${unsafeProfile.role}\`);
const safe = pickAllowed(update, PROFILE_FIELDS);
console.log(\`allowlisted profile update: \${safe.errors ? \`400 \${safe.errors.join('; ')}\` : 'accepted'}\`);`,
      output: `unsafe login: logged in as admin
validated login: 400 password must be a string
unsafe profile update: role is now admin
allowlisted profile update: 400 unknown fields: role`,
      runnable: true,
      steps: [
        'Run with `node input-allowlist.js`; the small matcher behaves like a MongoDB filter for equality and $ne, so no database is needed. The demo compares plain passwords only to keep it short; real code compares bcrypt hashes.',
        'A JSON body can contain objects, so a password of {"$ne":"x"} turns "password equals" into "password is not x" and matches any account. Checking that the password is a string stops it; Mongoose\'s sanitizeFilter option or express-mongo-sanitize add a second layer.',
        'Spreading the whole body into the user document lets a learner make themselves an admin (mass assignment, part of OWASP API3:2023). Allowlisting fields and rejecting unknown ones keeps role changes on an admin-only route.',
      ],
    },
    {
      title: 'A hardened Express setup: headers, rate limits, safe errors',
      level: 'advanced',
      language: 'javascript',
      filename: 'secure-app.js',
      code: `const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const cors = require('cors');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // exactly one reverse proxy in front: makes req.ip the real client

app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], frameAncestors: ["'none'"] } } }));
app.use(cors({ origin: config.allowedOrigins, credentials: true })); // explicit list, never '*' with credentials
app.use(express.json({ limit: '100kb' }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => \`\${req.ip}:\${String(req.body?.email ?? '').toLowerCase()}\`,
});
app.post('/api/v1/auth/login', loginLimiter, authController.login);

app.use('/api/v1', requireAuth, apiRouter);

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  logger.error({ err, requestId: req.id }, 'request failed'); // full details stay in the logs
  res.status(status).type('application/problem+json').json({
    title: status >= 500 ? 'Internal Server Error' : err.message,
    status,
    requestId: req.id, // no stack trace, query or internal path leaks to the client
  });
});`,
      output: `$ curl -si https://api.tuc.example/api/v1/domains | head -8
HTTP/2 200
content-security-policy: default-src 'self';frame-ancestors 'none'
strict-transport-security: max-age=31536000; includeSubDomains
x-content-type-options: nosniff
x-frame-options: SAMEORIGIN
referrer-policy: no-referrer
(the 11th login attempt within 15 minutes)
HTTP/2 429  ratelimit-policy: "default";q=10;w=900`,
      steps: [
        'Uses helmet 8, express-rate-limit 7 or 8, cors 2.8 and Express 5; config, authController, requireAuth, apiRouter and logger are your own code, and the response headers shown are illustrative and abbreviated.',
        'trust proxy must match your real proxy count: too low and every user shares the proxy\'s IP for rate limiting; true trusts spoofed X-Forwarded-For values. Keying the login limit by IP and email slows both password guessing and credential stuffing.',
        'Rate limits stored in memory reset on restart and are per instance; with several instances, use a shared store such as Redis. The error handler logs everything but returns only a safe message and the request id.',
      ],
    },
  ],
  lineByLine: [
    { code: 'n.id === req.params.id && n.ownerId === req.user.id', note: 'Scopes the lookup by the authenticated owner.' },
    { code: 'if (typeof body.password !== \'string\')', note: 'Rejects operator objects before they reach a query.' },
    { code: 'app.set(\'trust proxy\', 1);', note: 'Makes req.ip correct behind exactly one proxy.' },
  ],
  realWorld: [
    'TUC\'s API enforces user scoping in every repository query, validates every body with schemas, rate limits /auth/login, and stores refresh tokens only as hashes, so a leaked database does not grant sessions.',
  ],
  mistakes: [
    { mistake: 'Looking up records by id alone.', fix: 'Always include the owner or tenant in the query.' },
    { mistake: 'Spreading request bodies into database documents.', fix: 'Allowlist writable fields and reject unknown ones.' },
    { mistake: 'Returning stack traces in error responses.', fix: 'Log details and return a safe message with a request id.' },
  ],
  bestPractices: [
    'Scope every query by the authenticated user.',
    'Validate input with allowlists and reject unknown fields.',
    'No secrets in code, logs or error responses.',
  ],
  interview: [
    { level: 'beginner', question: 'What is broken object level authorization and how do you prevent it?', answer: 'It is when an API returns or changes a resource just because the client supplied its id; prevent it by scoping every query with the authenticated user or tenant and testing access with a second account.' },
    { level: 'beginner', question: 'How does NoSQL injection work in a MongoDB API?', answer: 'When a request body object is used as a filter, attackers can send operators such as $ne or $gt instead of values, changing the query\'s meaning; validate types and sanitize or reject keys starting with $.' },
    { level: 'intermediate', question: 'What is mass assignment?', answer: 'Binding all request fields directly onto a model, so attackers can set properties they should not, such as role or isVerified; the fix is explicit allowlists or DTOs for writable fields.' },
    { level: 'intermediate', question: 'Why should login failures return the same message for unknown users and wrong passwords?', answer: 'Different messages or timings let attackers enumerate registered emails; a uniform response, plus rate limiting and comparing against a dummy hash, keeps account existence private.' },
    { level: 'advanced', question: 'Which HTTP security headers matter for an API and its frontend?', answer: 'Strict-Transport-Security forces HTTPS, Content-Security-Policy limits script and frame sources, X-Content-Type-Options stops MIME sniffing, and frame-ancestors or X-Frame-Options prevents clickjacking.' },
    { level: 'scenario', question: 'A security scan finds a critical vulnerability in a transitive dependency. What do you do?', answer: 'Check whether the vulnerable code path is reachable, upgrade the direct dependency or use an override to a fixed version, run tests, deploy, and record any accepted risk with an owner and a review date.' },
    { level: 'production', question: 'How do you handle secrets for a backend in production?', answer: 'Keep them out of the repository and images, inject them as environment variables or from a secret manager, restrict who can read them, rotate them regularly and immediately after exposure, and never log them.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Authorization', task: 'Test every user-owned endpoint with a second user\'s ids.', expected: 'All return 404 or 403.' },
    { level: 'intermediate', title: 'Validation', task: 'Add schema validation that rejects operators and unknown fields.', expected: 'Injection payloads get 400.' },
    { level: 'advanced', title: 'Hardening', task: 'Add headers, rate limits and a safe error handler.', expected: 'Scans show no leaks.' },
  ],
  quiz: [
    { question: 'What is the top risk in the OWASP API Security Top 10 2023?', options: ['Weak cryptography', 'Broken object level authorization', 'Slow pagination'], answer: 1, explanation: 'API1:2023 is broken object level authorization.' },
    { question: 'How do you prevent mass assignment?', options: ['Use longer passwords', 'Allowlist writable fields', 'Enable CORS'], answer: 1, explanation: 'Only explicitly allowed fields are written.' },
    { question: 'What should a 500 response body contain?', options: ['The stack trace', 'A safe message and a request id', 'The SQL query'], answer: 1, explanation: 'Details stay in server logs.' },
  ],
  diagrams: [],
};
