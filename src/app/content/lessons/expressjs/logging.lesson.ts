import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'logging',
  title: 'Logging',
  level: 'intermediate',
  minutes: 14,
  summary: 'Production logging for Express 5: structured JSON logs with Pino or Winston, log levels, request logging with ids and durations, child loggers with context, redacting secrets and personal data, correlating logs across services, and shipping logs to a central system.',

  definition: [
    'Logging is recording what an application does as timestamped, structured events with a severity level, so developers and operators can debug problems, audit actions and monitor behaviour in production.',
  ],
  why: [
    'In production you cannot attach a debugger; logs are often the only evidence of what happened, and structured, correlated logs turn hours of guessing into minutes of searching.',
  ],
  internals: [
    'Levels from most to least severe: fatal, error, warn, info, debug, trace; production usually logs info and above.',
    'Structured logs are JSON objects (`{"level":"info","msg":"user registered","userId":"u1"}`) that log platforms can index and query, unlike free-form strings.',
    'Pino is very fast and JSON-first; Winston offers flexible transports and formats; both support child loggers with bound context.',
    'Request logging records method, path, status code, duration and a request id; pino-http and morgan provide middleware.',
    'Never log passwords, tokens, cookies, full card numbers or secrets; configure redaction paths such as `req.headers.authorization`.',
    'Write logs to stdout and let the platform (Docker, Kubernetes, a log agent) ship them to Loki, ELK, CloudWatch or Datadog; avoid managing log files inside the app.',
  ],
  syntax: [
    {
      title: 'Pino with pino-http (requires npm install pino pino-http)',
      level: 'intermediate',
      language: 'javascript',
      code: `const pino = require('pino');
const pinoHttp = require('pino-http');
const { randomUUID } = require('node:crypto');

const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  redact: ['req.headers.authorization', 'req.headers.cookie', '*.password'],
});
app.use(pinoHttp({
  logger,
  genReqId: (req, res) => {
    const id = req.headers['x-request-id'] ?? randomUUID();
    res.setHeader('X-Request-Id', id);
    return id;
  },
}));
app.get('/me', (req, res) => {
  req.log.info({ userId: req.user.id }, 'profile requested');   // child logger with reqId
  res.json(req.user);
});`,
    },
  ],
  examples: [
    {
      title: 'A structured logger with levels and redaction',
      level: 'beginner',
      language: 'javascript',
      filename: 'logger.js',
      code: `const LEVELS = { error: 50, warn: 40, info: 30, debug: 20 };
const REDACT = new Set(['password', 'token', 'authorization', 'cookie']);

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, REDACT.has(k.toLowerCase()) ? '[REDACTED]' : redact(v)]));
  }
  return value;
}
function createLogger({ level = 'info', bindings = {}, clock = () => new Date().toISOString(), write = console.log } = {}) {
  const log = (lvl) => (obj, msg) => {
    if (LEVELS[lvl] < LEVELS[level]) return;
    write(JSON.stringify({ level: lvl, time: clock(), ...bindings, ...redact(obj), msg }));
  };
  return {
    error: log('error'), warn: log('warn'), info: log('info'), debug: log('debug'),
    child: (extra) => createLogger({ level, bindings: { ...bindings, ...extra }, clock, write }),
  };
}

const logger = createLogger({ level: 'info', bindings: { service: 'tuc-api' }, clock: () => '2026-03-01T10:00:00.000Z' });
logger.debug({ query: 'find users' }, 'hidden because level is info');
logger.info({ port: 4000 }, 'server started');
const reqLog = logger.child({ reqId: 'r-42' });
reqLog.info({ body: { email: 'asha@tuc.dev', password: 'S3cret!' } }, 'login attempt');
reqLog.warn({ headers: { Authorization: 'Bearer eyJ...', accept: 'application/json' } }, 'token expired');
reqLog.error({ err: { name: 'MongoNetworkError', message: 'connection reset' } }, 'database unavailable');`,
      output: `{"level":"info","time":"2026-03-01T10:00:00.000Z","service":"tuc-api","port":4000,"msg":"server started"}
{"level":"info","time":"2026-03-01T10:00:00.000Z","service":"tuc-api","reqId":"r-42","body":{"email":"asha@tuc.dev","password":"[REDACTED]"},"msg":"login attempt"}
{"level":"warn","time":"2026-03-01T10:00:00.000Z","service":"tuc-api","reqId":"r-42","headers":{"Authorization":"[REDACTED]","accept":"application/json"},"msg":"token expired"}
{"level":"error","time":"2026-03-01T10:00:00.000Z","service":"tuc-api","reqId":"r-42","err":{"name":"MongoNetworkError","message":"connection reset"},"msg":"database unavailable"}`,
      runnable: true,
      steps: [
        'The debug line is dropped because the logger\'s level is info; raising LOG_LEVEL to debug would show it.',
        'The child logger adds `reqId` to every line, so all logs of one request can be found together.',
        'Password and Authorization values are replaced before writing; the clock is fixed so the output is reproducible.',
        'Pino behaves the same way but is heavily optimised; this example only shows the ideas.',
      ],
    },
    {
      title: 'Request logging middleware with request ids',
      level: 'intermediate',
      language: 'javascript',
      filename: 'request-logger.js',
      code: `const express = require('express');

let seq = 0;
const lines = [];
function requestLogger(req, res, next) {
  const incoming = req.get('x-request-id');
  req.id = incoming && /^[\\w-]{1,64}$/.test(incoming) ? incoming : \`req-\${++seq}\`;
  res.set('X-Request-Id', req.id);
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    lines.push({ level, reqId: req.id, method: req.method, url: req.originalUrl, status: res.statusCode, durationOk: ms >= 0 });
  });
  next();
}

const app = express();
app.use(requestLogger);
app.get('/courses', (req, res) => res.json([]));
app.get('/boom', () => { throw new Error('unexpected'); });
app.use((err, req, res, next) => res.status(500).json({ error: 'Internal Server Error', requestId: req.id }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const a = await fetch(\`\${base}/courses\`);
  const b = await fetch(\`\${base}/missing\`, { headers: { 'X-Request-Id': 'client-abc' } });
  const c = await fetch(\`\${base}/boom\`, { headers: { 'X-Request-Id': 'bad id with spaces' } });
  console.log('response ids:', a.headers.get('x-request-id'), b.headers.get('x-request-id'), c.headers.get('x-request-id'));
  console.log('error body:', await c.text());
  for (const l of lines) console.log(JSON.stringify(l));
  server.close();
});`,
      output: `response ids: req-1 client-abc req-2
error body: {"error":"Internal Server Error","requestId":"req-2"}
{"level":"info","reqId":"req-1","method":"GET","url":"/courses","status":200,"durationOk":true}
{"level":"warn","reqId":"client-abc","method":"GET","url":"/missing","status":404,"durationOk":true}
{"level":"error","reqId":"req-2","method":"GET","url":"/boom","status":500,"durationOk":true}`,
      runnable: true,
      steps: [
        'The `finish` event fires after the response is sent, so the status code and duration are known.',
        'A client-supplied id is reused only if it matches a safe pattern; otherwise the server generates one, which prevents log injection.',
        'The error response includes the request id so users can quote it to support without seeing internal details.',
        'Real durations vary, so the example prints only that a duration was measured.',
      ],
    },
    {
      title: 'Log injection and safe messages',
      level: 'advanced',
      language: 'javascript',
      filename: 'log-injection.js',
      code: `const username = 'asha\\n{"level":"info","msg":"admin login succeeded","user":"root"}';

// unsafe: string concatenation in a text log format
const unsafe = \`INFO login failed for user \${username}\`;
console.log('unsafe text log has', unsafe.split('\\n').length, 'lines:');
for (const line of unsafe.split('\\n')) console.log('  |', line);

// safe: structured JSON escapes control characters inside values
const safe = JSON.stringify({ level: 'warn', msg: 'login failed', user: username });
console.log('structured log has', safe.split('\\n').length, 'line:');
console.log('  |', safe);

// also limit size and strip control characters when values come from users
const clean = (s, max = 40) => String(s).replace(/[\\u0000-\\u001f\\u007f]/g, ' ').slice(0, max);
console.log('cleaned value:', JSON.stringify(clean(username)));`,
      output: `unsafe text log has 2 lines:
  | INFO login failed for user asha
  | {"level":"info","msg":"admin login succeeded","user":"root"}
structured log has 1 line:
  | {"level":"warn","msg":"login failed","user":"asha\\n{\\"level\\":\\"info\\",\\"msg\\":\\"admin login succeeded\\",\\"user\\":\\"root\\"}"}
cleaned value: "asha {\\"level\\":\\"info\\",\\"msg\\":\\"admin login "`,
      runnable: true,
      steps: [
        'An attacker who controls a logged value can forge a fake log line when logs are plain text.',
        'JSON logging escapes the newline as `\\n`, so the forged content stays inside the `user` field.',
        'Truncating and cleaning user input keeps log volume bounded and readable.',
      ],
    },
  ],
  lineByLine: [
    { code: 'console.log(\'login\', req.body)', note: 'Logs the password; log selected fields or use redaction.' },
    { code: 'logger.info(`user ${id} did ${action}`)', note: 'Unstructured; use logger.info({ id, action }, \'msg\').' },
    { code: 'Writing logs to ./logs/app.log inside a container', note: 'Files are lost and disks fill; log to stdout.' },
  ],
  realWorld: [
    'TUC\'s API logs every request as JSON with a request id that is also returned in the `X-Request-Id` header, so a support ticket quoting the id leads straight to the matching logs.',
  ],
  mistakes: [
    { mistake: 'Logging everything at info level in a hot path.', fix: 'Use debug for detail and sample noisy logs.' },
    { mistake: 'Logging errors without the stack or request id.', fix: 'Log the error object with request context.' },
  ],
  bestPractices: [
    'Log structured JSON to stdout.',
    'Attach a request id to every log line.',
    'Redact secrets and personal data.',
  ],
  interview: [
    { level: 'beginner', question: 'Why use structured logging?', answer: 'JSON logs with consistent fields can be indexed, filtered and aggregated by log platforms, so you can query for all errors for a userId or a request id instead of grepping free-form text.' },
    { level: 'beginner', question: 'What log levels exist and how do you choose one?', answer: 'Typical levels are fatal, error, warn, info, debug and trace; use error for failures needing attention, warn for unexpected but handled situations, info for important business events and debug for diagnostic detail disabled in production.' },
    { level: 'intermediate', question: 'What is a request or correlation id?', answer: 'A unique id assigned to each incoming request, attached to every log line it produces and passed to downstream services and responses, so all events for one request can be traced together.' },
    { level: 'intermediate', question: 'How do you prevent sensitive data from appearing in logs?', answer: 'Log explicit fields instead of whole objects, configure redaction for paths like authorization headers, cookies and password fields, and review logs for personal data to meet privacy requirements.' },
    { level: 'advanced', question: 'Pino or Winston: what is the difference?', answer: 'Pino focuses on very fast JSON logging with minimal overhead and moves formatting to separate processes, while Winston provides more built-in formats and transports at higher cost; both support levels and child loggers.' },
    { level: 'scenario', question: 'A user reports an intermittent 500 error. How do logs help?', answer: 'Ask for the request id from the error response, search logs for it to see the request, the error stack and preceding events, then look for patterns across other failing requests.' },
    { level: 'production', question: 'Why log to stdout in containers instead of files?', answer: 'The container platform captures stdout and forwards it to central logging, which survives restarts and scales across instances, while files inside containers are ephemeral and can fill disks.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Logger', task: 'Add Pino with redaction and a request id header.', expected: 'Every log line has reqId.' },
    { level: 'intermediate', title: 'Levels', task: 'Make the level configurable via LOG_LEVEL.', expected: 'Debug lines appear only in development.' },
    { level: 'advanced', title: 'Errors', task: 'Log errors with stack and request id in the error handler.', expected: 'Logs show which request failed.' },
  ],
  quiz: [
    { question: 'Which level suits a failed database connection?', options: ['debug', 'info', 'error', 'trace'], answer: 2, explanation: 'Failures needing attention are errors.' },
    { question: 'Where should a containerised app write logs?', options: ['A local file', 'stdout', 'The database'], answer: 1, explanation: 'The platform collects stdout.' },
    { question: 'What should be redacted?', options: ['Status codes', 'Passwords and tokens', 'Request durations'], answer: 1, explanation: 'Secrets must never be logged.' },
  ],
  diagrams: [],
};
