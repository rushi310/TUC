import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'error-handling',
  title: 'Error Handling',
  level: 'intermediate',
  minutes: 16,
  summary: 'Handling errors in Node.js applications: operational versus programmer errors, custom error classes with codes and causes, handling errors from callbacks, promises and events, process-level uncaughtException and unhandledRejection, and graceful shutdown on SIGTERM.',

  definition: [
    'Error handling is deciding, for every failure, whether to recover, retry, report to the caller or stop the process, and doing it consistently so failures are visible but do not corrupt state.',
  ],
  why: [
    'Unhandled errors crash Node processes and drop in-flight requests; swallowed errors hide bugs and corrupt data. Both are common in production incidents.',
  ],
  internals: [
    'Operational errors are expected failures (file missing, network timeout, invalid input): handle them. Programmer errors are bugs (undefined property, wrong type): fix the code, and let the process restart.',
    'Since Node 15, an unhandled promise rejection terminates the process by default.',
    '`process.on(\'uncaughtException\')` is for logging and exiting, not for continuing: state may be inconsistent.',
    'Errors can carry `code`, `cause` (`new Error(msg, { cause })`) and extra fields; `EventEmitter`s emit `\'error\'` events that crash if unlistened.',
    'Graceful shutdown: on SIGTERM stop accepting connections, finish in-flight work, close database pools, then exit.',
  ],
  syntax: [
    {
      title: 'Error with cause',
      level: 'beginner',
      language: 'javascript',
      code: `try { await db.save(student); }
catch (err) { throw new Error(\`saving student \${student.id} failed\`, { cause: err }); }`,
    },
  ],
  examples: [
    {
      title: 'Custom error classes',
      level: 'beginner',
      language: 'javascript',
      filename: 'errors.js',
      code: `class AppError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL', cause } = {}) {
    super(message, { cause });
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
  }
}
class NotFoundError extends AppError {
  constructor(resource, id) { super(\`\${resource} \${id} not found\`, { status: 404, code: 'NOT_FOUND' }); }
}

function findStudent(id) {
  if (id !== 1) throw new NotFoundError('Student', id);
  return { id, name: 'Asha' };
}

try { findStudent(9); }
catch (err) {
  console.log(err.name, err.status, err.code);
  console.log(err.message);
  console.log('is AppError:', err instanceof AppError);
}
const wrapped = new AppError('import failed', { cause: new Error('ECONNRESET') });
console.log(wrapped.message, '<- caused by', wrapped.cause.message);`,
      output: `NotFoundError 404 NOT_FOUND
Student 9 not found
is AppError: true
import failed <- caused by ECONNRESET`,
      runnable: true,
      steps: [
        'Classes let handlers decide by type and status instead of parsing messages.',
        '`cause` keeps the original error for logs while adding context.',
        '`this.name = this.constructor.name` makes stack traces show the subclass name.',
      ],
    },
    {
      title: 'Errors from callbacks, promises and emitters',
      level: 'intermediate',
      language: 'javascript',
      filename: 'sources.js',
      code: `const fs = require('node:fs');
const { EventEmitter } = require('node:events');

fs.readFile('/definitely/missing.txt', (err) => {
  console.log('callback error:', err.code);
  // started after the callback so the output order is fixed
  fs.promises.readFile('/definitely/missing.txt').catch((err) => {
    console.log('promise error:', err.code);
  });
});

const emitter = new EventEmitter();
emitter.on('error', (err) => console.log('emitter error:', err.message));
emitter.emit('error', new Error('queue disconnected'));

try { JSON.parse('{bad json'); }
catch (err) { console.log('sync error:', err.name); }`,
      output: `emitter error: queue disconnected
sync error: SyntaxError
callback error: ENOENT
promise error: ENOENT`,
      runnable: true,
      steps: [
        'Synchronous code uses try/catch; callbacks receive `err`; promises use catch; emitters use an `\'error\'` listener.',
        'The emitter and sync errors print first because they happen immediately; the file errors arrive later.',
        'Without the `\'error\'` listener, `emit(\'error\')` would throw and crash the process.',
      ],
    },
    {
      title: 'Process-level handlers and graceful shutdown',
      level: 'advanced',
      language: 'javascript',
      filename: 'shutdown.js',
      code: `const http = require('node:http');

const server = http.createServer(async (req, res) => {
  await new Promise((r) => setTimeout(r, 2000));       // a slow request
  res.end('done\\n');
});
server.listen(3000, () => console.log('listening'));

let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(\`\${signal} received: closing server\`);
  server.close(() => {                                  // waits for in-flight requests
    console.log('in-flight requests finished, closing DB pool');
    // await db.close();
    process.exit(0);
  });
  server.closeIdleConnections();
  setTimeout(() => { console.error('forced exit'); process.exit(1); }, 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  console.error('unhandledRejection:', reason);
  shutdown('unhandledRejection');
});
process.on('uncaughtException', (err) => {
  console.error('uncaughtException:', err);
  process.exit(1);                                       // state may be corrupt: do not continue
});`,
      output: `listening
(curl localhost:3000 started, then Ctrl+C)
SIGINT received: closing server
in-flight requests finished, closing DB pool
(curl prints "done": the slow request completed)`,
      steps: [
        '`server.close` stops new connections and calls back when existing requests finish.',
        'A forced-exit timer prevents hanging forever; `unref` keeps it from holding the process open.',
        'Process handlers log and exit; a supervisor (PM2, Docker, Kubernetes) restarts the process.',
      ],
    },
  ],
  lineByLine: [
    { code: 'process.on(\'uncaughtException\', () => {})', note: 'Silently continues with possibly corrupt state.' },
    { code: 'throw \'not found\'', note: 'Strings have no stack trace or type; throw Error objects.' },
  ],
  realWorld: [
    'In Kubernetes, pods receive SIGTERM before replacement; a graceful shutdown handler lets in-flight enrolment requests finish.',
  ],
  mistakes: [
    { mistake: 'Catching every error and returning 500 without logging.', fix: 'Log with context and request id.' },
    { mistake: 'Retrying programmer errors.', fix: 'Retries only help transient operational failures.' },
  ],
  bestPractices: [
    'Throw `Error` objects, never strings.',
    'Wrap low-level errors with context using `cause`.',
    'Crash on programmer errors and let a supervisor restart the process.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between operational and programmer errors?', answer: 'Operational errors are expected runtime failures like timeouts, missing files or invalid input that the program should handle; programmer errors are bugs like reading a property of undefined that should be fixed, not handled.' },
    { level: 'beginner', question: 'Why create custom error classes in Node?', answer: 'They carry structured information such as HTTP status and error codes, let handlers branch with `instanceof` instead of message text, and keep consistent responses and logs.' },
    { level: 'intermediate', question: 'What does the `cause` option of Error provide?', answer: 'It attaches the underlying error to a new, more descriptive error, so logs show both the high-level context and the original failure with its stack.' },
    { level: 'intermediate', question: 'What happens when a promise rejection is not handled in modern Node?', answer: 'Since Node 15 the default mode is `throw`, so the unhandled rejection is raised as an uncaught exception and the process exits with a non-zero code.' },
    { level: 'advanced', question: 'Why should a process exit after an uncaughtException?', answer: 'The exception may have interrupted code midway, leaving locks, transactions or in-memory state inconsistent; logging and restarting through a supervisor is safer than continuing.' },
    { level: 'scenario', question: 'Deployments cause a burst of failed requests every time pods are replaced. What do you implement?', answer: 'Graceful shutdown: handle SIGTERM by failing readiness checks, stopping new connections with `server.close`, finishing in-flight requests, closing database pools and exiting before the grace period ends.' },
    { level: 'production', question: 'How do you design error handling across layers of a Node API?', answer: 'Low layers throw typed errors with causes; services translate domain failures; one central handler maps errors to status codes and safe messages, logs with request ids, and hides internal details from clients.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Classes', task: 'Create AppError, NotFoundError and ValidationError with status and code.', expected: 'Handlers can branch on type.' },
    { level: 'intermediate', title: 'Sources', task: 'Handle errors from a callback, a promise and an emitter.', expected: 'No error crashes the process.' },
    { level: 'advanced', title: 'Shutdown', task: 'Add graceful shutdown to an HTTP server and test it with a slow request.', expected: 'The request completes before exit.' },
  ],
  quiz: [
    { question: 'Which is a programmer error?', options: ['Network timeout', 'Reading a property of undefined', 'File not found'], answer: 1, explanation: 'Reading a property of undefined is a bug in the code; operational errors are expected failures like a lost network.' },
    { question: 'What happens on emit(\'error\') with no listener?', options: ['Nothing', 'It throws', 'It logs a warning'], answer: 1, explanation: 'Unlistened error events throw.' },
    { question: 'What does server.close() do?', options: ['Kills connections', 'Stops new connections and waits for active ones', 'Restarts the server'], answer: 1, explanation: 'It enables graceful shutdown.' },
  ],
  diagrams: [],
};
