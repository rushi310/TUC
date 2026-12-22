import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'debugging',
  title: 'Debugging',
  level: 'intermediate',
  minutes: 15,
  summary: 'Debugging Node.js 24 applications: reading stack traces and error causes, util.inspect depth, the --inspect flag with Chrome DevTools, the VS Code debugger, breakpoints and conditional breakpoints, structured logging with levels and correlating logs with AsyncLocalStorage request ids.',

  definition: [
    'Debugging is the systematic process of reproducing a failure, observing the program\'s actual state through stack traces, logs and a debugger, forming a hypothesis and confirming the fix.',
  ],
  why: [
    'Most time on a bug is spent finding it, not fixing it; good logs and fluent use of a debugger turn hours of guessing into minutes of observation.',
  ],
  internals: [
    'Read stack traces top-down: the first frame in your own code is usually where to look; `error.cause` chains preserve the original failure.',
    '`node --inspect app.js` opens a debugging port; Chrome\'s chrome://inspect or the VS Code debugger attach to it for breakpoints, stepping and watches; `--inspect-brk` pauses on the first line.',
    '`console.log` shows nested objects only to depth 2; use `util.inspect(obj, { depth: null })` or JSON when you need everything.',
    'Structured logs (JSON with level, message and fields) can be searched and filtered; use levels such as debug, info, warn and error and lower verbosity in production.',
    'A request id stored in AsyncLocalStorage lets every log line from one request be found together, even across awaits.',
  ],
  syntax: [
    {
      title: 'Starting the inspector',
      level: 'beginner',
      language: 'bash',
      code: `node --inspect app.js          # attach later from chrome://inspect or VS Code
node --inspect-brk app.js      # pause on the first line, useful for startup bugs
node --watch --inspect app.js  # restart and re-attach on file changes

# VS Code: Run and Debug > "Node.js: Attach", or create a launch.json "Launch Program" entry`,
    },
  ],
  examples: [
    {
      title: 'Seeing the whole object and the real cause',
      level: 'beginner',
      language: 'javascript',
      filename: 'inspect.js',
      code: `const util = require('node:util');

const order = { id: 7, student: { name: 'Asha', address: { city: { name: 'Pune', pin: '411001' } } } };
console.log(util.inspect(order));
console.log(JSON.stringify(order));

function loadConfig() {
  try {
    JSON.parse('{ "port": 3000, }');
  } catch (err) {
    throw new Error('Could not load config.json', { cause: err });
  }
}

try {
  loadConfig();
} catch (err) {
  console.log('error:', err.message);
  console.log('caused by:', err.cause.name);
}`,
      output: `{ id: 7, student: { name: 'Asha', address: { city: [Object] } } }
{"id":7,"student":{"name":"Asha","address":{"city":{"name":"Pune","pin":"411001"}}}}
error: Could not load config.json
caused by: SyntaxError`,
      runnable: true,
      steps: [
        'Default inspection stops at depth 2 and prints `[Object]`; it is not a missing value, just hidden.',
        '`JSON.stringify` or `util.inspect(obj, { depth: null })` shows the full structure.',
        'Wrapping with `{ cause }` keeps both the high-level message and the original SyntaxError, so the real reason is not lost.',
      ],
    },
    {
      title: 'A small structured logger with levels',
      level: 'intermediate',
      language: 'javascript',
      filename: 'logger.js',
      code: `const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

function createLogger({ level = 'info', now = () => new Date().toISOString(), write = console.log } = {}) {
  const min = LEVELS[level];
  const log = (lvl) => (msg, fields = {}) => {
    if (LEVELS[lvl] < min) return;
    write(JSON.stringify({ time: now(), level: lvl, msg, ...fields }));
  };
  return { debug: log('debug'), info: log('info'), warn: log('warn'), error: log('error') };
}

// fixed clock so the output is reproducible
const logger = createLogger({ level: process.env.LOG_LEVEL ?? 'info', now: () => '2026-01-15T10:00:00.000Z' });

logger.debug('cache lookup', { key: 'course:node' });       // hidden at info level
logger.info('request completed', { method: 'GET', path: '/api/v1/courses', status: 200, ms: 12 });
logger.warn('slow query', { collection: 'progress', ms: 850 });
const err = new Error('connection refused');
logger.error('database unavailable', { err: { name: err.name, message: err.message } });`,
      output: `{"time":"2026-01-15T10:00:00.000Z","level":"info","msg":"request completed","method":"GET","path":"/api/v1/courses","status":200,"ms":12}
{"time":"2026-01-15T10:00:00.000Z","level":"warn","msg":"slow query","collection":"progress","ms":850}
{"time":"2026-01-15T10:00:00.000Z","level":"error","msg":"database unavailable","err":{"name":"Error","message":"connection refused"}}`,
      runnable: true,
      steps: [
        'Each line is one JSON object, so log tools can filter for `level = error` or `status >= 500`.',
        'The debug line is suppressed because the minimum level is info; set `LOG_LEVEL=debug` temporarily to see it.',
        'Error objects are not serialised by `JSON.stringify`, so pick their name and message (and stack, in real logs) explicitly. Production apps use pino or similar, which follow the same idea.',
      ],
    },
    {
      title: 'Tracing one request through async code',
      level: 'advanced',
      language: 'javascript',
      filename: 'request-context.js',
      code: `const { AsyncLocalStorage } = require('node:async_hooks');

const context = new AsyncLocalStorage();
const log = (msg) => console.log(\`[\${context.getStore()?.requestId ?? 'no-request'}] \${msg}\`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function findStudent(id) {
  await sleep(id === 1 ? 30 : 10);      // pretend database latency
  log(\`loaded student \${id}\`);
  return { id };
}

async function handleRequest(requestId, studentId) {
  return context.run({ requestId }, async () => {
    log('request started');
    await findStudent(studentId);
    await sleep(5);
    log('request finished');
  });
}

(async () => {
  await Promise.all([handleRequest('req-A', 1), handleRequest('req-B', 2)]);
  log('both requests done');
})();`,
      output: `[req-A] request started
[req-B] request started
[req-B] loaded student 2
[req-B] request finished
[req-A] loaded student 1
[req-A] request finished
[no-request] both requests done`,
      runnable: true,
      steps: [
        'The two requests interleave, yet every line carries the right id without passing it through function parameters.',
        '`context.run` creates a store that follows all asynchronous work started inside it, across awaits and timers.',
        'In an Express app, a middleware calls `context.run({ requestId })` around `next()`, and the logger reads the id; that is how you find all logs for one failing request.',
      ],
    },
  ],
  lineByLine: [
    { code: 'console.log(\'user: \' + user)', note: 'Prints "user: [object Object]"; log objects as fields or use JSON.' },
    { code: 'catch (err) { throw new Error(\'Failed\') }', note: 'Discards the original error and stack; pass { cause: err }.' },
  ],
  realWorld: [
    'A TUC learner\'s quiz score was saved twice. Filtering logs by request id showed two requests 30 ms apart from a double-clicked button, so the fix was an idempotency key, not a database change.',
  ],
  mistakes: [
    { mistake: 'Debugging with dozens of console.log calls.', fix: 'Use breakpoints and watches in the debugger.' },
    { mistake: 'Leaving --inspect open on a public interface.', fix: 'It allows remote code execution; bind it to 127.0.0.1 and never enable it in production.' },
  ],
  bestPractices: [
    'Reproduce the bug before changing code.',
    'Log structured fields, not string concatenations.',
    'Remove temporary debug logs before committing.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you read a Node.js stack trace?', answer: 'Start at the error message, then scan frames from the top for the first file that belongs to your project rather than node_modules or internals; that line is usually where the bad value was used, and cause chains show the origin.' },
    { level: 'beginner', question: 'How do you debug a Node app with breakpoints?', answer: 'Start it with --inspect or --inspect-brk, attach Chrome DevTools via chrome://inspect or the VS Code debugger, set breakpoints or conditional breakpoints, then step through code and inspect variables and the call stack.' },
    { level: 'intermediate', question: 'Why does console.log sometimes print [Object] for nested data?', answer: 'util.inspect, used by console.log, limits nesting to depth 2 by default; deeper levels are abbreviated, so use util.inspect with depth null or JSON.stringify to see everything.' },
    { level: 'intermediate', question: 'What is structured logging and why is it better than plain text?', answer: 'Each log entry is a machine-readable object with a level, message and named fields such as requestId and status, which makes logs searchable, filterable and aggregatable in log platforms instead of relying on text grep.' },
    { level: 'advanced', question: 'What is AsyncLocalStorage used for in debugging?', answer: 'It stores per-request context, such as a request id or user id, that stays available across asynchronous calls, so loggers can attach it automatically to every line produced while handling that request.' },
    { level: 'scenario', question: 'A bug happens only in production and you cannot attach a debugger. How do you investigate?', answer: 'Gather structured logs filtered by request id, metrics and error reports with stack traces, reproduce with the same inputs and versions locally or in staging, then add targeted temporary logging if needed.' },
    { level: 'production', question: 'Why is exposing the inspector port in production dangerous?', answer: 'Anyone who reaches the inspector can execute arbitrary JavaScript in the process, read memory and secrets and control the server, so it must never be bound to a public interface.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Debugger', task: 'Set a conditional breakpoint that stops only when a student\'s score is negative.', expected: 'Debugger pauses on the bad record.' },
    { level: 'intermediate', title: 'Logger', task: 'Extend the logger to include a requestId from AsyncLocalStorage.', expected: 'All lines from one request share the id.' },
    { level: 'advanced', title: 'Trace', task: 'Reproduce a double-submit bug by filtering logs for one user and two request ids.', expected: 'Root cause documented.' },
  ],
  quiz: [
    { question: 'Which flag pauses on the first line of the script?', options: ['--inspect', '--inspect-brk', '--trace'], answer: 1, explanation: '--inspect-brk waits for a debugger before running any code.' },
    { question: 'What does util.inspect show beyond depth 2 by default?', options: ['Nothing', '[Object] placeholders', 'An error'], answer: 1, explanation: 'Deeper levels are abbreviated, not lost.' },
    { question: 'What keeps a request id available across awaits without passing it?', options: ['A global variable', 'AsyncLocalStorage', 'process.env'], answer: 1, explanation: 'AsyncLocalStorage tracks context through asynchronous operations started in context.run.' },
  ],
  diagrams: [],
};
