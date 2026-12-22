import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'error-handling-strategy',
  title: 'Error Handling Strategy',
  level: 'intermediate',
  minutes: 15,
  summary: 'How to design error handling for a whole backend: an error taxonomy that separates expected domain errors from bugs and dependency failures, one global handler that maps each category to an HTTP status and safe message, error ids that link responses to logs, and retries only for errors that are actually transient.',

  definition: [
    'An error handling strategy is the set of conventions that decide how errors are represented, propagated, logged, retried and translated into responses across every layer of a service.',
  ],
  why: [
    'Without a strategy, each endpoint invents its own messages and status codes, stack traces leak to users, bugs are reported as 400s, and retries hammer dependencies that will never recover; a consistent approach makes failures predictable for clients and diagnosable for operators.',
  ],
  internals: [
    'Taxonomy: expected (operational) errors such as validation, not found, conflict and forbidden are part of the contract; programmer errors such as TypeError are bugs; dependency errors such as timeouts are often transient.',
    'Propagation: throw typed errors from services and let them bubble to one global handler; do not catch and swallow in each layer. Express 5 forwards rejected promises from async handlers automatically; Spring uses @RestControllerAdvice.',
    'Safe responses: expected errors expose a code and message; unexpected ones return a generic message and an error id, while full details and stack traces go only to logs.',
    'Error causes: wrap lower-level errors with new Error(message, { cause }) in Node or exception chaining in Java, so logs keep the root cause while the API stays abstract.',
    'Retries: retry only idempotent operations that failed transiently (timeouts, connection resets, 429, 502, 503, 504), with exponential backoff, jitter and a maximum number of attempts; never retry validation or authorization failures.',
  ],
  syntax: [
    {
      title: '@RestControllerAdvice mapping a domain error hierarchy',
      level: 'intermediate',
      language: 'java',
      code: `public abstract sealed class DomainException extends RuntimeException
    permits NotFoundException, ConflictException, ForbiddenException {
  protected DomainException(String message) { super(message); }
  public abstract HttpStatus status();
  public abstract String code();
}

@RestControllerAdvice
class GlobalErrorHandler {

  private static final Logger log = LoggerFactory.getLogger(GlobalErrorHandler.class);

  @ExceptionHandler(DomainException.class)
  ProblemDetail domain(DomainException ex) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(ex.status(), ex.getMessage());
    problem.setProperty("code", ex.code());
    return problem;
  }

  @ExceptionHandler(Exception.class)
  ProblemDetail unexpected(Exception ex, HttpServletRequest request) {
    String errorId = UUID.randomUUID().toString();
    log.error("errorId={} {} {}", errorId, request.getMethod(), request.getRequestURI(), ex);
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected error");
    problem.setProperty("errorId", errorId);
    return problem;
  }
}`,
    },
  ],
  examples: [
    {
      title: 'An error taxonomy mapped to HTTP',
      level: 'beginner',
      language: 'javascript',
      filename: 'taxonomy.js',
      code: `class AppError extends Error {
  constructor(message, { code, status, expose = true, cause } = {}) {
    super(message, { cause });
    this.name = new.target.name;
    this.code = code;
    this.status = status;
    this.expose = expose;
  }
}
class ValidationError extends AppError {
  constructor(message) { super(message, { code: 'VALIDATION_FAILED', status: 422 }); }
}
class NotFoundError extends AppError {
  constructor(message) { super(message, { code: 'NOT_FOUND', status: 404 }); }
}
class ConflictError extends AppError {
  constructor(message) { super(message, { code: 'CONFLICT', status: 409 }); }
}
class ForbiddenError extends AppError {
  constructor(message) { super(message, { code: 'FORBIDDEN', status: 403 }); }
}
class UpstreamError extends AppError {
  constructor(message, cause) { super(message, { code: 'UPSTREAM_UNAVAILABLE', status: 503, expose: false, cause }); }
}

function toHttp(err) {
  if (err instanceof AppError) {
    return { status: err.status, body: { code: err.code, message: err.expose ? err.message : 'A dependency is unavailable, try again later' } };
  }
  return { status: 500, body: { code: 'INTERNAL', message: 'Unexpected error' } };
}

const samples = [
  new ValidationError('email is invalid'),
  new NotFoundError('lesson jwt-basics not found'),
  new ConflictError('email already registered'),
  new ForbiddenError('only admins can publish lessons'),
  new UpstreamError('payment gateway timed out after 3000 ms', Object.assign(new Error('socket timeout'), { code: 'ETIMEDOUT' })),
  new TypeError("Cannot read properties of undefined (reading 'id')"),
];
for (const err of samples) {
  const { status, body } = toHttp(err);
  console.log(\`\${err.name} -> \${status} \${body.code}: \${body.message}\`);
  if (status >= 500) console.log(\`logged: \${err.name} \${err.message} (cause: \${err.cause?.code ?? 'none'})\`);
}`,
      output: `ValidationError -> 422 VALIDATION_FAILED: email is invalid
NotFoundError -> 404 NOT_FOUND: lesson jwt-basics not found
ConflictError -> 409 CONFLICT: email already registered
ForbiddenError -> 403 FORBIDDEN: only admins can publish lessons
UpstreamError -> 503 UPSTREAM_UNAVAILABLE: A dependency is unavailable, try again later
logged: UpstreamError payment gateway timed out after 3000 ms (cause: ETIMEDOUT)
TypeError -> 500 INTERNAL: Unexpected error
logged: TypeError Cannot read properties of undefined (reading 'id') (cause: none)`,
      runnable: true,
      steps: [
        'Run with `node taxonomy.js`; it uses no packages.',
        'Each expected error class carries its own code and status, so services throw meaning (NotFoundError) and only toHttp knows about HTTP.',
        'The upstream error and the TypeError are logged with full detail and the original cause, while the client receives only a safe, generic message.',
      ],
    },
    {
      title: 'One global handler in Express 5',
      level: 'intermediate',
      language: 'javascript',
      filename: 'global-handler.js',
      code: `const express = require('express');

class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const lessons = new Map([['jwt', { id: 'jwt' }]]);
const app = express();
app.use(express.json());

app.get('/lessons/:id', async (req, res) => {
  const lesson = lessons.get(req.params.id);
  if (!lesson) throw new AppError(404, 'NOT_FOUND', \`lesson \${req.params.id} not found\`);
  res.json(lesson);
});
app.get('/lessons/:id/title-length', async (req, res) => {
  const lesson = lessons.get(req.params.id);
  res.json({ length: lesson.title.length });
});
app.post('/lessons', (req, res) => res.status(201).json(req.body));

app.use((req, res) => res.status(404).json({ code: 'ROUTE_NOT_FOUND', message: \`No route for \${req.method} \${req.path}\` }));

let errorCount = 0;
app.use((err, req, res, next) => {
  if (err instanceof AppError) return res.status(err.status).json({ code: err.code, message: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ code: 'MALFORMED_JSON', message: 'Request body is not valid JSON' });
  const errorId = \`err-\${++errorCount}\`;
  console.log(\`log: \${errorId} \${err.name}: \${err.message} at \${req.method} \${req.originalUrl}\`);
  res.status(500).json({ code: 'INTERNAL', message: 'Unexpected error', errorId });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const calls = [
    ['GET', '/lessons/jwt'],
    ['GET', '/lessons/nope'],
    ['POST', '/lessons', '{"id":'],
    ['GET', '/lessons/jwt/title-length'],
    ['GET', '/nowhere'],
  ];
  for (const [method, path, body] of calls) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body });
    console.log(\`\${method} \${path} -> \${res.status} \${await res.text()}\`);
  }
  server.close();
});`,
      output: `GET /lessons/jwt -> 200 {"id":"jwt"}
GET /lessons/nope -> 404 {"code":"NOT_FOUND","message":"lesson nope not found"}
POST /lessons -> 400 {"code":"MALFORMED_JSON","message":"Request body is not valid JSON"}
log: err-1 TypeError: Cannot read properties of undefined (reading 'length') at GET /lessons/jwt/title-length
GET /lessons/jwt/title-length -> 500 {"code":"INTERNAL","message":"Unexpected error","errorId":"err-1"}
GET /nowhere -> 404 {"code":"ROUTE_NOT_FOUND","message":"No route for GET /nowhere"}`,
      runnable: true,
      steps: [
        'Run with `node global-handler.js` after `npm install express`.',
        'The async handlers throw instead of calling next(err): Express 5 catches the rejected promise and routes it to the four-argument error middleware, which is the only place that builds error responses.',
        'The title-length route contains a real bug (lesson.title is undefined). The client gets a generic 500 with errorId err-1, and the log line with the same id holds the actual TypeError for the developer.',
      ],
    },
    {
      title: 'Retrying only transient failures',
      level: 'advanced',
      language: 'javascript',
      filename: 'retry-policy.js',
      code: `const isTransient = (err) => ['ECONNRESET', 'ETIMEDOUT'].includes(err.code) || [429, 502, 503, 504].includes(err.status);

async function withRetry(operation, { attempts = 4, baseMs = 100, sleep, log }) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation(attempt);
    } catch (err) {
      const reason = err.code ?? err.status;
      if (!isTransient(err) || attempt === attempts) {
        log(\`attempt \${attempt} failed (\${reason}), giving up\`);
        throw err;
      }
      const delay = baseMs * 2 ** (attempt - 1);
      log(\`attempt \${attempt} failed (\${reason}), retrying in \${delay} ms\`);
      await sleep(delay);
    }
  }
}

const failure = (props) => Object.assign(new Error('call failed'), props);
const scripted = (results) => async (attempt) => {
  const result = results[attempt - 1];
  if (result instanceof Error) throw result;
  return result;
};

async function main() {
  const options = { sleep: async () => {}, log: (line) => console.log(line) };
  const cases = [
    ['flaky dependency recovers', [failure({ code: 'ECONNRESET' }), failure({ status: 503 }), 'progress saved']],
    ['client error is not retried', [failure({ status: 422 })]],
    ['outage exhausts the attempts', [503, 503, 503, 503].map((status) => failure({ status }))],
  ];
  for (const [name, results] of cases) {
    console.log(\`case: \${name}\`);
    try {
      console.log(\`result: \${await withRetry(scripted(results), options)}\`);
    } catch (err) {
      console.log(\`result: failed with \${err.code ?? err.status}\`);
    }
  }
}
main();`,
      output: `case: flaky dependency recovers
attempt 1 failed (ECONNRESET), retrying in 100 ms
attempt 2 failed (503), retrying in 200 ms
result: progress saved
case: client error is not retried
attempt 1 failed (422), giving up
result: failed with 422
case: outage exhausts the attempts
attempt 1 failed (503), retrying in 100 ms
attempt 2 failed (503), retrying in 200 ms
attempt 3 failed (503), retrying in 400 ms
attempt 4 failed (503), giving up
result: failed with 503`,
      runnable: true,
      steps: [
        'Run with `node retry-policy.js`; sleep is injected and does nothing here so the demo is instant, while production passes a real timer such as `ms => new Promise(r => setTimeout(r, ms))`.',
        'The policy retries connection resets and 503 with exponential backoff (100, 200, 400 ms) but gives up immediately on 422, because sending the same invalid request again can never succeed.',
        'Production retry policies also add random jitter so many clients do not retry in lockstep, retry only idempotent operations (or ones protected by an idempotency key), and stop early when a circuit breaker reports the dependency is down.',
      ],
    },
  ],
  lineByLine: [
    { code: 'throw new AppError(404, \'NOT_FOUND\', ...)', note: 'Services throw meaning; one handler builds the response.' },
    { code: 'if (err.type === \'entity.parse.failed\')', note: 'Recognizes malformed JSON reported by express.json.' },
    { code: 'if (!isTransient(err) || attempt === attempts)', note: 'Stops retrying permanent failures and after the last attempt.' },
  ],
  realWorld: [
    'The planned TUC API maps validation errors to 422, ownership failures to 404, conflicts to 409 and everything unexpected to 500 with an error id that appears in the structured logs.',
  ],
  mistakes: [
    { mistake: 'Catching errors in every route and inventing messages.', fix: 'Throw typed errors and handle them in one place.' },
    { mistake: 'Sending stack traces to clients.', fix: 'Return an error id and log the details.' },
    { mistake: 'Retrying every failure.', fix: 'Retry only transient errors with backoff and a limit.' },
  ],
  bestPractices: [
    'Classify errors and handle them in one place.',
    'Never leak stack traces or internal messages.',
    'Retry only transient failures, with backoff.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between operational errors and programmer errors?', answer: 'Operational errors are expected conditions such as invalid input, missing records or a timed-out dependency, handled as part of the contract; programmer errors are bugs such as TypeErrors that should be logged, fixed and reported as 500.' },
    { level: 'beginner', question: 'How does Express 5 change asynchronous error handling compared with Express 4?', answer: 'Express 5 catches promises rejected by async route handlers and middleware and forwards them to the error middleware, so explicit try/catch with next(err) or wrapper libraries are no longer required.' },
    { level: 'intermediate', question: 'Why return an error id with 500 responses?', answer: 'It lets support and developers find the matching log entry with the stack trace and request context, while the client sees no internal details.' },
    { level: 'intermediate', question: 'Which errors are safe to retry?', answer: 'Transient failures of idempotent operations, such as connection resets, timeouts, 429, 502, 503 and 504, ideally honouring Retry-After; validation, authentication and authorization errors are permanent and must not be retried.' },
    { level: 'advanced', question: 'What is error wrapping and why is it useful?', answer: 'Wrapping attaches the original error as a cause when throwing a higher-level one, so logs keep the full chain to the root cause while callers and API responses deal with an abstraction that fits their layer.' },
    { level: 'scenario', question: 'After a deploy, monitoring shows many 500 responses on one endpoint. How do you investigate?', answer: 'Group the errors by error id and type in logs and traces, compare with the previous release, reproduce with the failing input, roll back if users are affected, and add a regression test with the fix.' },
    { level: 'production', question: 'How should errors be logged in production?', answer: 'Once, at the boundary that handles them, as structured entries with level, error id, request id, route, user id where allowed and stack trace, never with passwords or tokens, and with alerts on error-rate changes.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Taxonomy', task: 'Define error classes and map them to HTTP responses in one function.', expected: 'Each class maps to exactly one status.' },
    { level: 'intermediate', title: 'Handler', task: 'Add a global Express 5 error handler with error ids.', expected: 'No stack traces reach clients.' },
    { level: 'advanced', title: 'Retry', task: 'Implement a retry policy that skips permanent errors.', expected: '4xx errors other than 429 are not retried.' },
  ],
  quiz: [
    { question: 'Which status suits an unexpected TypeError?', options: ['400', '500', '422'], answer: 1, explanation: 'Bugs are server errors, not client errors.' },
    { question: 'Should a 422 response be retried?', options: ['Yes, three times', 'No', 'Only with backoff'], answer: 1, explanation: 'Invalid input will fail again on every attempt.' },
    { question: 'What does Express 5 do with a rejected promise from a route?', options: ['Crashes the process', 'Forwards it to error middleware', 'Ignores it'], answer: 1, explanation: 'Express 5 forwards async errors to error middleware.' },
  ],
  diagrams: [],
};
