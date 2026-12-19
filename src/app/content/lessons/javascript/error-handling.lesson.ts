import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'error-handling',
  title: 'Error Handling',
  level: 'intermediate',
  minutes: 35,
  summary: 'Throwing and catching errors, your own error types, finally, asynchronous errors, and deciding where an error should be handled.',

  definition: [
    'An error (exception) interrupts the normal course of a program. `throw` triggers it, and `try`/`catch` handles it.',
    'If nobody catches it, the running function chain ends, and the error appears in the console.',
  ],
  why: [
    'Networks fail, users make unexpected entries, files are missing. A good program reacts sensibly instead of stopping in a half-finished state.',
    'Clear errors with context save hours when searching for a cause.',
  ],
  internals: [
    'When an error is thrown, the engine leaves one function after another until it finds a `catch`. The frames in between are removed, and their `finally` blocks run.',
    'An `Error` object has `name`, `message`, `stack` and optionally `cause`. You can throw any value, but only errors have a stack trace.',
    'Built-in types: `TypeError` (wrong type), `ReferenceError` (unknown name), `RangeError` (outside the allowed range), `SyntaxError` (cannot be read), `AggregateError` (several errors).',
    '`finally` always runs, even after `return`. A `return` inside `finally` replaces the original result and swallows errors.',
    '`try`/`catch` covers only code that runs inside it at that moment, including `await`. Callbacks that run later are not covered.',
    'Uncaught errors trigger `error` on `window`, and rejected promises `unhandledrejection`. In Node.js both end the process by default.',
  ],
  syntax: [
    {
      title: 'Throwing and catching',
      level: 'beginner',
      language: 'javascript',
      code: `try {
  JSON.parse('{');
} catch (error) {
  if (error instanceof SyntaxError) console.log('invalid data');
  else throw error;                                // pass on what you do not know
} finally {
  // always: close files, hide the loading sign
}

throw new RangeError('age must be between 0 and 150');

class NotFoundError extends Error {
  constructor(what, options) {
    super(what + ' not found', options);
    this.name = 'NotFoundError';
  }
}
throw new NotFoundError('course 7', { cause: new Error('original error') });`,
    },
  ],
  examples: [
    {
      title: 'try, catch and finally',
      level: 'beginner',
      language: 'javascript',
      filename: 'basic.js',
      code: `function readAge(text) {
  const age = Number(text);
  if (Number.isNaN(age)) throw new TypeError('"' + text + '" is not a number');
  if (age < 0 || age > 150) throw new RangeError(age + ' is not a possible age');
  return age;
}

for (const input of ['21', 'abc', '200']) {
  try {
    console.log('age:', readAge(input));
  } catch (error) {
    console.log(error.name + ':', error.message);
  } finally {
    console.log('checked', input);
  }
}
console.log('the program continues');`,
      output: `age: 21
checked 21
TypeError: "abc" is not a number
checked abc
RangeError: 200 is not a possible age
checked 200
the program continues`,
      runnable: true,
      steps: [
        '`throw` ends the function at once and jumps to the next `catch`.',
        'In `catch`, you get the error object with name and message.',
        '`finally` runs in every case.',
        'Because the errors were caught, the loop and the program continue.',
      ],
    },
    {
      title: 'Own error types and the original cause',
      level: 'intermediate',
      language: 'javascript',
      filename: 'types.mjs',
      code: `class AppError extends Error {
  constructor(message, { code, status = 500, ...options } = {}) {
    super(message, options);
    this.name = this.constructor.name;
    this.code = code;
    this.status = status;
  }
}
class NotFoundError extends AppError {
  constructor(what, options) { super(what + ' not found', { code: 'NOT_FOUND', status: 404, ...options }); }
}

const database = { async find(id) {
  if (id === 13) throw new Error('connection lost');
  return id === 1 ? { title: 'CSS' } : undefined;
} };

async function getCourse(id) {
  let course;
  try {
    course = await database.find(id);
  } catch (cause) {
    throw new AppError('course could not be loaded', { code: 'DB_ERROR', cause });
  }
  if (!course) throw new NotFoundError('course ' + id);
  return course;
}

function toResponse(error) {
  if (error instanceof AppError && error.status < 500) return { status: error.status, message: error.message };
  console.log('  log:', error.message, '←', error.cause?.message);
  return { status: 500, message: 'Something went wrong' };
}

for (const id of [1, 2, 13]) {
  try {
    console.log(await getCourse(id));
  } catch (error) {
    console.log(toResponse(error));
  }
}`,
      output: `{ title: 'CSS' }
{ status: 404, message: 'course 2 not found' }
  log: course could not be loaded ← connection lost
{ status: 500, message: 'Something went wrong' }`,
      runnable: true,
      steps: [
        'Own classes add information, here a code and an HTTP status.',
        'The database error is wrapped in a meaningful one, and the original is kept in `cause`.',
        'In `toResponse`, expected errors are shown to the user.',
        'For unexpected errors, details go only into the log. The user receives a neutral text, because internals help attackers.',
      ],
    },
    {
      title: 'Traps with finally, promises and foreign values',
      level: 'advanced',
      language: 'javascript',
      filename: 'traps.mjs',
      code: `function swallowed() {
  try {
    throw new Error('important');
  } finally {
    return 'looks fine';          // the error disappears
  }
}
console.log(swallowed());

const order = [];
async function withFile() {
  order.push('open');
  try {
    order.push('work');
    return 'result';
  } finally {
    order.push('close');
  }
}
console.log(await withFile(), order.join(' > '));

async function lateError() {
  try {
    setTimeout(() => { /* throw here: not caught below */ }, 0);
    return 'the try block is over before the timer runs';
  } catch { return 'never'; }
}
console.log(await lateError());

// Anything can be thrown, so normalise it
const toError = (value) => (value instanceof Error ? value : new Error(String(value)));
for (const value of ['text', null, new RangeError('real')]) {
  try { throw value; } catch (caught) { console.log(toError(caught).name, '-', toError(caught).message); }
}

// Collect all validation errors instead of stopping at the first
function validate(user) {
  const errors = [];
  if (!user.name) errors.push(new Error('name is missing'));
  if (!user.email?.includes('@')) errors.push(new Error('email is invalid'));
  if (errors.length) throw new AggregateError(errors, errors.length + ' problems');
}
try {
  validate({ email: 'x' });
} catch (error) {
  console.log(error.message, error.errors.map((e) => e.message));
}`,
      output: `looks fine
result open > work > close
the try block is over before the timer runs
Error - text
Error - null
RangeError - real
2 problems [ 'name is missing', 'email is invalid' ]`,
      runnable: true,
      steps: [
        'Never write `return` in `finally`. The linter rule `no-unsafe-finally` warns about it.',
        '`finally` runs before the result reaches the caller, so resources are closed reliably.',
        'Callbacks that run later are outside the `try`. Put a separate one into the callback.',
        'Foreign code sometimes throws strings. `toError` makes a proper error out of them.',
        'For forms, users want to see all problems at once. `AggregateError` or a simple list is suitable for this.',
      ],
    },
  ],
  lineByLine: [
    { code: 'catch (error) { if (…) …; else throw error; }', note: 'Handle only what you know, and pass the rest on.' },
    { code: 'new Error(message, { cause })', note: 'Keeps the original error.' },
    { code: 'this.name = this.constructor.name;', note: 'So that the type appears in logs. After minifying, the name may be short, so `code` is safer for decisions.' },
    { code: 'finally { … }', note: 'For tidying up, not for results.' },
  ],
  realWorld: [
    'Express has a central error handler with four parameters. Angular has `ErrorHandler` and HTTP interceptors.',
    'Services such as Sentry collect errors from browsers with the release, the browser and the last steps of the user.',
    'TypeScript treats the variable in `catch` as `unknown`, so you must check its type.',
  ],
  mistakes: [
    { mistake: 'An empty `catch`.', fix: 'Handle it, report it or leave the `try` out. If ignoring is intended, explain it in a comment.' },
    { mistake: 'Catching an error at each level and logging it.', fix: 'It appears five times in the log. Log once, where it is handled.' },
    { mistake: 'Throwing strings.', fix: 'Throw `Error` objects.' },
    { mistake: 'Deciding by message text.', fix: 'Texts change. Use a type or `code`.' },
    { mistake: 'Showing users the stack trace or SQL text.', fix: 'Show a friendly message and an error number.' },
  ],
  bestPractices: [
    'Check input early, and fail with a clear message.',
    'Distinguish expected errors, such as invalid input, from programming errors.',
    'Write what was attempted, with which id, but without secret data.',
    'Offer users a way forward: try again, change the entry, contact support.',
    'Test error paths just like success paths.',
  ],
  interview: [
    { level: 'beginner', question: 'How does try/catch/finally work?', answer: 'The code in `try` is executed. If an error occurs, the rest is skipped and `catch` runs with the error object. `finally` runs in both cases, for example to close a connection. Afterwards the program continues after the block.' },
    { level: 'beginner', question: 'Which built-in error types do you know?', answer: '`TypeError` for operations on the wrong type, `ReferenceError` for unknown names, `SyntaxError` for code or JSON that cannot be read, `RangeError` for values outside the allowed range, and `AggregateError` for several errors. All inherit from `Error`.' },
    { level: 'intermediate', question: 'How do you create your own error class, and why?', answer: 'Write `class NotFoundError extends Error`, call `super(message, options)` and set `name`. Add fields such as `code` or `status`. Callers can then distinguish with `instanceof` or `code`, without comparing texts. With `cause`, the original error is kept.' },
    { level: 'intermediate', question: 'How do you catch errors in asynchronous code?', answer: 'With `await`, use a normal `try`/`catch`. In promise chains, use `.catch()`. In callbacks, check the error argument. A `try` around `setTimeout` or around a promise without `await` catches nothing. As a last safety net there are `unhandledrejection` and `error` events, only for reporting.' },
    { level: 'advanced', question: 'What is the difference between operational and programmer errors, and how do you treat them?', answer: 'Operational errors are expected in normal operation: invalid input, a missing record, a timeout. They are handled: message, retry, replacement. Programmer errors are defects, such as access to `undefined`. After them, the state is uncertain, so they should not be hidden. Log them, answer with 500, and for a server, in serious cases, end the process in an orderly way and restart.' },
    { level: 'scenario', question: 'Users report "Something went wrong", but your logs contain nothing. What do you improve?', answer: 'Search for places that catch errors and do not report them. Introduce one central handler in the front end and one in the back end. Each error receives an id, which the user sees and which is in the log together with the request, the release and the cause. Connect front-end errors with an error service. Check with a deliberately triggered error that the chain works, and set an alarm for the error rate.' },
    { level: 'production', question: 'How would you design error responses for a REST API?', answer: 'Use the right status code and a uniform body, for example the Problem Details format of RFC 9457 with `type`, `title`, `status`, `detail` and a request id. For validation, list the errors per field. Messages must not contain stack traces, SQL or information on whether an account exists. A central error handler translates internal types into this format. Document the codes, keep them stable, and test that unexpected errors give only a neutral 500.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Safe calculator', task: 'Write `divide(a, b)` with checks for types and division by zero.', expected: 'Each wrong input gives a suitable error type and message.' },
    { level: 'intermediate', title: 'Form errors', task: 'Check a registration form and collect all errors per field.', expected: 'All problems appear at once, next to their fields.' },
    { level: 'advanced', title: 'Central handler', task: 'Write a handler for a page that reports uncaught errors and rejections once each and groups equal ones.', expected: 'An error in the handler itself does not cause an endless loop.' },
  ],
  quiz: [
    { question: 'When does finally run?', options: ['Only after an error', 'Only on success', 'Always', 'Only without return'], answer: 2, explanation: 'It runs after try or catch, even if these contain return.' },
    { question: 'What does null.name throw?', options: ['ReferenceError', 'TypeError', 'RangeError', 'SyntaxError'], answer: 1, explanation: 'The value has the wrong type for a property access.' },
    { question: 'What is error.cause for?', options: ['The line number', 'Keeping the original error', 'The error code', 'The user message'], answer: 1, explanation: 'So the first reason is not lost when a new error is thrown.' },
  ],
  diagrams: [],
};
