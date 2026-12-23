import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'logging',
  title: 'Logging',
  level: 'intermediate',
  minutes: 14,
  summary: 'How APIs log usefully and safely: access logs that record method, path, status, size and duration for every request, structured JSON logs with levels, correlation ids propagated through async code and downstream calls, and redaction so passwords, tokens and personal data never reach log storage.',

  definition: [
    'Logging is recording structured, timestamped events about what an application did, so that engineers can debug failures, investigate incidents and measure behaviour after the fact.',
  ],
  why: [
    'When production breaks, logs are often the only evidence; but logs that contain passwords, tokens or personal data become a security and privacy liability of their own (OWASP A09:2021 Security Logging and Monitoring Failures).',
  ],
  internals: [
    'Access logs: one line per request with time, method, path, status, response size, duration and client; morgan and pino-http do this in Express, and Spring Boot has the embedded server\'s access log.',
    'Structured logs: JSON objects with stable field names (level, msg, requestId, userId, durationMs) can be filtered and aggregated by tools such as Loki, Elasticsearch or CloudWatch, unlike free text.',
    'Levels: debug for development detail, info for normal events, warn for recoverable problems, error for failures needing attention; production usually logs info and above.',
    'Correlation ids: accept or generate an X-Request-Id, return it in the response, attach it to every log line (AsyncLocalStorage in Node, MDC in Spring with SLF4J), and forward it on downstream calls; W3C traceparent does the same for distributed tracing.',
    'Never log passwords, tokens, cookies, Authorization headers, full card numbers or one-time codes; mask emails and minimize personal data. Log security events such as failed logins and token reuse.',
  ],
  syntax: [
    {
      title: 'Structured log line',
      level: 'beginner',
      language: 'javascript',
      code: `logger.info({
  requestId: req.id,
  method: req.method,
  path: req.path,
  status: res.statusCode,
  durationMs: 42,
  userId: req.user?.id,          // never passwords, tokens or full card numbers
}, 'request completed')`,
    },
  ],
  examples: [
    {
      title: 'An access log middleware',
      level: 'beginner',
      language: 'javascript',
      filename: 'access-log.js',
      code: `const express = require('express');
const app = express();
let fakeNow = 1000;
const now = () => fakeNow;
const lines = [];

app.use((req, res, next) => {
  const start = now();
  res.on('finish', () => {
    lines.push(\`\${req.ip} "\${req.method} \${req.originalUrl}" \${res.statusCode} \${res.get('Content-Length') ?? 0} \${now() - start}ms\`);
  });
  next();
});
app.use(express.json());
app.get('/courses', (req, res) => res.json([{ id: 'java' }, { id: 'sql' }]));
app.get('/reports/slow', (req, res) => {
  fakeNow += 250;
  res.json({ year: req.query.year, rows: 3 });
});
app.post('/login', (req, res) => res.status(401).json({ title: 'Invalid credentials' }));
app.use((req, res) => res.status(404).json({ title: 'Not Found' }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const [method, path] of [['GET', '/courses'], ['GET', '/reports/slow?year=2026'], ['POST', '/login'], ['GET', '/missing']]) {
    const body = method === 'POST' ? JSON.stringify({ email: 'asha@example.com', password: 'never-log-me' }) : undefined;
    const res = await fetch(base + path, { method, body, headers: body ? { 'Content-Type': 'application/json' } : {} });
    await res.text();
  }
  await new Promise((resolve) => setTimeout(resolve, 50));
  for (const line of lines) console.log(line);
  server.close();
});`,
      output: `127.0.0.1 "GET /courses" 200 28 0ms
127.0.0.1 "GET /reports/slow?year=2026" 200 24 250ms
127.0.0.1 "POST /login" 401 31 0ms
127.0.0.1 "GET /missing" 404 21 0ms`,
      runnable: true,
      steps: [
        'Run with `node access-log.js` after `npm install express`; a fake clock makes durations deterministic, and production code uses performance.now() or process.hrtime.bigint().',
        'The line is written on the response\'s finish event, so the final status and size are known; the lines are printed after a short wait so they appear together.',
        'The login body with its password is never logged: an access log records metadata only. Libraries such as morgan or pino-http provide this middleware ready-made.',
      ],
    },
    {
      title: 'Structured logs with levels and redaction',
      level: 'intermediate',
      language: 'javascript',
      filename: 'redacting-logger.js',
      code: `const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const SENSITIVE = new Set(['password', 'token', 'accesstoken', 'refreshtoken', 'authorization', 'cookie', 'set-cookie', 'otp', 'cardnumber']);

function redact(value, key = '') {
  if (SENSITIVE.has(key.toLowerCase())) return '[REDACTED]';
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redact(v, k)]));
  }
  if (key.toLowerCase() === 'email' && typeof value === 'string') return value.replace(/^(.).*(@.*)$/, '$1***$2');
  return value;
}

function createLogger(minLevel, now) {
  return (level, msg, data = {}) => {
    if (LEVELS[level] < LEVELS[minLevel]) return;
    console.log(JSON.stringify({ time: now(), level, msg, ...redact(data) }));
  };
}

const log = createLogger('info', () => '2026-01-01T09:00:00.000Z');
log('debug', 'cache state', { size: 42 });
log('info', 'login succeeded', { email: 'asha@example.com', password: 'hunter2hunter2', ip: '203.0.113.7' });
log('warn', 'refresh token reuse detected', { userId: 'u1', refreshToken: 'k3J9xQ.secret' });
log('error', 'webhook failed', { headers: { Authorization: 'Bearer abc', 'content-type': 'application/json', Cookie: 'sid=1' }, attempts: [1, 2] });`,
      output: `{"time":"2026-01-01T09:00:00.000Z","level":"info","msg":"login succeeded","email":"a***@example.com","password":"[REDACTED]","ip":"203.0.113.7"}
{"time":"2026-01-01T09:00:00.000Z","level":"warn","msg":"refresh token reuse detected","userId":"u1","refreshToken":"[REDACTED]"}
{"time":"2026-01-01T09:00:00.000Z","level":"error","msg":"webhook failed","headers":{"Authorization":"[REDACTED]","content-type":"application/json","Cookie":"[REDACTED]"},"attempts":[1,2]}`,
      runnable: true,
      steps: [
        'Run with `node redacting-logger.js`; no packages are needed, and the time function is fixed so the output is reproducible.',
        'The debug line is dropped because the minimum level is info, and every line is one JSON object that log tools can filter by level or field.',
        'Redaction runs centrally on every payload, recursively and case-insensitively, so a developer who logs a headers object cannot leak an Authorization header. pino offers the same through its redact option.',
      ],
    },
    {
      title: 'Correlation ids across async code and downstream calls',
      level: 'advanced',
      language: 'javascript',
      filename: 'correlation-id.js',
      code: `const express = require('express');
const { AsyncLocalStorage } = require('node:async_hooks');

const context = new AsyncLocalStorage();
const log = (msg, extra = {}) => console.log(JSON.stringify({ requestId: context.getStore()?.requestId ?? null, msg, ...extra }));
let generated = 0;
let base;

const app = express();
app.use((req, res, next) => {
  const requestId = req.get('X-Request-Id') ?? \`gen-\${++generated}\`;
  res.set('X-Request-Id', requestId);
  context.run({ requestId }, next);
});

async function priceFor(courseId) {
  const res = await fetch(\`\${base}/internal/prices/\${courseId}\`, {
    headers: { 'X-Request-Id': context.getStore().requestId },
  });
  return (await res.json()).price;
}

app.get('/courses/:id', async (req, res) => {
  log('loading course', { courseId: req.params.id });
  const price = await priceFor(req.params.id);
  log('course loaded', { price });
  res.json({ id: req.params.id, price });
});
app.get('/internal/prices/:id', (req, res) => {
  log('price lookup', { courseId: req.params.id });
  res.json({ price: 499 });
});

const server = app.listen(0, '127.0.0.1', async () => {
  base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const headers of [{ 'X-Request-Id': 'abc-123' }, {}]) {
    const res = await fetch(\`\${base}/courses/java\`, { headers });
    await res.text();
    console.log(\`client received X-Request-Id \${res.headers.get('x-request-id')}\`);
  }
  server.close();
});`,
      output: `{"requestId":"abc-123","msg":"loading course","courseId":"java"}
{"requestId":"abc-123","msg":"price lookup","courseId":"java"}
{"requestId":"abc-123","msg":"course loaded","price":499}
client received X-Request-Id abc-123
{"requestId":"gen-1","msg":"loading course","courseId":"java"}
{"requestId":"gen-1","msg":"price lookup","courseId":"java"}
{"requestId":"gen-1","msg":"course loaded","price":499}
client received X-Request-Id gen-1`,
      runnable: true,
      steps: [
        'Run with `node correlation-id.js` after `npm install express`; production code generates ids with crypto.randomUUID() instead of a counter.',
        'AsyncLocalStorage keeps the request id available across await points, so log() never needs a req parameter. Spring achieves the same with SLF4J\'s MDC and Micrometer Tracing.',
        'The id is forwarded to the downstream service, whose logs therefore carry the same id. Searching for one id shows the whole journey of a request, and the client can quote it in a bug report.',
      ],
    },
  ],
  lineByLine: [
    { code: '`res.on(\'finish\', ...)`', note: 'Logs after the final status and size are known.' },
    { code: '`context.run({ requestId }, next)`', note: 'Makes the request id available to all async code in the request.' },
    { code: '`if (SENSITIVE.has(key.toLowerCase())) return \'[REDACTED]\';`', note: 'Masks secrets before they reach log storage.' },
  ],
  realWorld: [
    'TUC\'s backend writes structured JSON logs with a request id on every line, redacts credential fields centrally, and records authentication failures for the security audit.',
  ],
  mistakes: [
    { mistake: 'Logging request bodies with passwords.', fix: 'Log metadata and redact sensitive fields.' },
    { mistake: 'Free-text log messages with values glued in.', fix: 'Use structured JSON with named fields.' },
    { mistake: 'No request id in logs.', fix: 'Generate or accept one and attach it everywhere.' },
  ],
  bestPractices: [
    'Log structured JSON with a request id.',
    'Redact secrets centrally, not per call.',
    'Log security events, never credentials.',
  ],
  interview: [
    { level: 'beginner', question: 'What belongs in an API access log line?', answer: 'Timestamp, method, path, status code, response size, duration, client address or user id and the request id; never bodies with credentials or full tokens.' },
    { level: 'beginner', question: 'Why prefer structured JSON logs over plain text?', answer: 'Named fields can be searched, filtered and aggregated reliably by log platforms, while free text needs fragile regular expressions and loses types.' },
    { level: 'intermediate', question: 'What is a correlation id and how is it propagated?', answer: 'A unique id per request, accepted from X-Request-Id or generated, returned to the client, attached to every log line through AsyncLocalStorage or MDC, and forwarded to downstream services.' },
    { level: 'intermediate', question: 'What must never be written to logs?', answer: 'Passwords, access and refresh tokens, session cookies, Authorization headers, API keys, one-time codes and full payment card numbers; personal data should be masked or minimized.' },
    { level: 'advanced', question: 'How do log levels help in production?', answer: 'They separate routine detail from problems, so production can keep info and above for cost and noise control while debug can be enabled temporarily during investigations.' },
    { level: 'scenario', question: 'An incident review finds bearer tokens in your log archive. What do you do?', answer: 'Revoke and rotate the exposed tokens, purge or restrict the affected logs, add central redaction and tests that assert secrets are masked, and review who accessed the logs.' },
    { level: 'production', question: 'Which security events should an API log?', answer: 'Failed and successful logins, lockouts, refresh token reuse, permission denials, password and email changes, and admin actions, with user id, request id and source address but no secrets.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Access', task: 'Write an access log middleware with status, size and duration.', expected: 'One line per request.' },
    { level: 'intermediate', title: 'Redact', task: 'Build a structured logger with levels and central redaction.', expected: 'Secrets never appear.' },
    { level: 'advanced', title: 'Correlate', task: 'Propagate a request id with AsyncLocalStorage and forward it downstream.', expected: 'All lines share one id.' },
  ],
  quiz: [
    { question: 'Which header commonly carries a correlation id?', options: ['X-Powered-By', 'X-Request-Id', 'Retry-After'], answer: 1, explanation: 'X-Request-Id is the common convention.' },
    { question: 'Which Node API keeps context across await points?', options: ['EventEmitter', 'AsyncLocalStorage', 'Buffer'], answer: 1, explanation: 'AsyncLocalStorage stores per-request context.' },
    { question: 'Should passwords appear in debug logs?', options: ['Yes, only in debug', 'Never', 'Only hashed in production'], answer: 1, explanation: 'Credentials must never reach any log.' },
  ],
  diagrams: [],
};
