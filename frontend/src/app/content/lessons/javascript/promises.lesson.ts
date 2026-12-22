import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'promises',
  title: 'Promises',
  level: 'intermediate',
  minutes: 35,
  summary: 'Objects for results that arrive later: states, chains, error handling, and running several tasks with all, allSettled, race and any.',

  definition: [
    'A promise is an object that stands for a result that will exist later. It is first pending, and then either fulfilled with a value or rejected with an error.',
    'You attach functions with `then` for the value, `catch` for the error, and `finally` for both.',
  ],
  why: [
    'Callbacks must be nested. Promises can be joined in a chain, and one `catch` at the end handles the errors of all steps.',
    'A promise is a value. You can return it, store it and combine several of them.',
  ],
  internals: [
    'A promise settles at most once. Later calls of `resolve` or `reject` are ignored.',
    '`then` always returns a new promise. Its value is what the function returns. If it returns a promise, the chain waits for it.',
    'An error thrown in `then` rejects the new promise. It travels along the chain until a `catch` follows.',
    'The functions always run as microtasks: after the current code, but before timers and drawing. This is also true if the promise has already been fulfilled.',
    'The function in `new Promise(executor)` runs at once, synchronously. A promise is not started by `then`. It represents work that is already under way.',
    'A rejected promise without a handler is reported as "unhandled rejection". Node.js ends the process by default.',
  ],
  syntax: [
    {
      title: 'Creating, chaining, combining',
      level: 'beginner',
      language: 'javascript',
      code: `const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

wait(100)
  .then(() => 5)                       // a value becomes the next result
  .then((n) => wait(50).then(() => n * 2))   // a promise is waited for
  .catch((error) => 0)                 // handles errors of all steps above
  .finally(() => { });                 // always, receives no value

Promise.resolve(1);                    // already fulfilled
Promise.reject(new Error('no'));       // already rejected

const a = wait(1), b = wait(2);
Promise.all([a, b]);                   // all values, or the first error
Promise.allSettled([a, b]);            // waits for all, never rejects
Promise.race([a, b]);                  // the first to settle, value or error
Promise.any([a, b]);                   // the first to succeed`,
    },
  ],
  examples: [
    {
      title: 'A chain with one error handler',
      level: 'beginner',
      language: 'javascript',
      filename: 'chain.js',
      code: `function findUser(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id === 1) resolve({ name: 'Asha', courseId: 7 });
      else reject(new Error('user ' + id + ' not found'));
    }, 5);
  });
}
const findCourse = (id) => Promise.resolve({ id, title: 'CSS' });

function show(id) {
  return findUser(id)
    .then((user) => findCourse(user.courseId))
    .then((course) => console.log('Course:', course.title))
    .catch((error) => console.log('Error:', error.message))
    .finally(() => console.log('done'));
}

console.log('start');
show(1).then(() => show(2));
console.log('end of main program');`,
      output: `start
end of main program
Course: CSS
done
Error: user 2 not found
done`,
      runnable: true,
      steps: [
        '`findUser` returns a promise at once. The result follows later.',
        'The first `then` returns another promise. The chain waits for it and passes on the course.',
        'If `findUser` fails, both `then` functions are skipped, and `catch` runs.',
        '`finally` runs in both cases, for example to hide a loading sign.',
      ],
    },
    {
      title: 'Several tasks at the same time',
      level: 'intermediate',
      language: 'javascript',
      filename: 'combine.js',
      code: `const task = (name, ms, fails = false) =>
  new Promise((resolve, reject) =>
    setTimeout(() => (fails ? reject(new Error(name + ' failed')) : resolve(name)), ms));

async function main() {
  console.log(await Promise.all([task('slow', 30), task('fast', 10)]));

  await Promise.all([task('a', 10), task('b', 5, true)]).catch((e) => console.log('all:', e.message));

  const settled = await Promise.allSettled([task('a', 10), task('b', 5, true)]);
  console.log(settled.map((r) => (r.status === 'fulfilled' ? r.value : r.reason.message)));

  console.log('race:', await Promise.race([task('slow', 40), task('fast', 5)]));
  console.log('any:', await Promise.any([task('x', 5, true), task('y', 20)]));
  await Promise.any([task('x', 5, true), task('z', 5, true)]).catch((e) => console.log(e.name, e.errors.length));
}
main();`,
      output: `[ 'slow', 'fast' ]
all: b failed
[ 'a', 'b failed' ]
race: fast
any: y
AggregateError 2`,
      runnable: true,
      steps: [
        '`Promise.all` keeps the order of the input, not that of finishing.',
        'With one error, `all` is rejected immediately. The other tasks continue, but their results are lost.',
        '`allSettled` gives a report for each task. It is right if partial success is useful.',
        '`race` takes the first that settles, whether success or error. It is used for time limits.',
        '`any` takes the first success. If all fail, it gives an `AggregateError` with all the errors.',
      ],
    },
    {
      title: 'Order, recovery and lost errors',
      level: 'advanced',
      language: 'javascript',
      filename: 'details.js',
      code: `const log = [];
new Promise((resolve) => {
  log.push('executor');
  resolve('first');
  resolve('second');
  log.push('after resolve');
}).then((v) => log.push(v));
log.push('main');

Promise.reject(new Error('offline'))
  .catch((error) => 'cached data')            // recovery: the chain goes on normally
  .then((value) => log.push(value))
  .then(() => { throw new TypeError('bug'); })
  .then(() => log.push('skipped'))
  .catch((error) => log.push(error.name));

// Forgotten return: the next step does not wait
const save = () => new Promise((resolve) => setTimeout(() => { log.push('saved'); resolve(); }, 5));
Promise.resolve()
  .then(() => { save(); })
  .then(() => log.push('too early'));

// Retry with growing pauses
async function retry(task, attempts, pause = 2) {
  for (let i = 1; ; i++) {
    try {
      return await task(i);
    } catch (error) {
      if (i === attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, pause * 2 ** i));
    }
  }
}
const unreliable = async (attempt) => {
  if (attempt < 3) throw new Error('busy');
  return 'success after ' + attempt;
};

setTimeout(async () => {
  console.log(log.join('\\n'));
  console.log(await retry(unreliable, 5));
  console.log(await retry(unreliable, 2).catch((e) => e.message));
}, 30);`,
      output: `executor
after resolve
main
first
cached data
too early
TypeError
saved
success after 3
busy`,
      runnable: true,
      steps: [
        'The executor runs immediately, and code after `resolve` too. The second `resolve` has no effect.',
        'After a `catch` that returns a value, the chain continues as a success.',
        'A new error skips all steps up to the next `catch`.',
        'Without `return save()`, the chain does not know the promise. "too early" comes before "saved", and errors would be lost.',
        '`retry` repeats a task with longer and longer pauses. Use it only for tasks that may be executed several times.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new Promise((resolve, reject) => …)', note: 'Only needed to wrap functions that work with callbacks.' },
    { code: '.then((user) => findCourse(user.courseId))', note: 'The returned promise becomes part of the chain.' },
    { code: 'Promise.allSettled(tasks)', note: 'Each result has `status` and `value` or `reason`.' },
    { code: '.finally(() => hideSpinner())', note: 'Passes the value or error on unchanged.' },
  ],
  realWorld: [
    '`fetch`, `import()`, `navigator.clipboard` and database drivers return promises.',
    'A page loads user, orders and settings with `Promise.all` at the same time instead of one after another.',
    'In Angular, Observables are often used as well. `firstValueFrom` turns one into a promise.',
  ],
  mistakes: [
    { mistake: 'Forgetting `return` in a `then` with braces.', fix: 'Return the promise, or write the short form without braces.' },
    { mistake: 'Nesting `then` inside `then`.', fix: 'Return the promise and continue the chain.' },
    { mistake: 'Wrapping a promise in `new Promise`.', fix: 'Return the existing promise directly.' },
    { mistake: 'No `catch` at the end.', fix: 'Each chain needs a handler, or must be returned to someone who has one.' },
    { mistake: 'Using `Promise.all` for thousands of requests.', fix: 'Limit the number that run at once.' },
  ],
  bestPractices: [
    'Prefer `async`/`await` for longer processes.',
    'Reject only with `Error` objects.',
    'Start independent tasks together.',
    'Choose deliberately between `all` and `allSettled`.',
    'Set a time limit for anything that goes over the network.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a promise, and which states does it have?', answer: 'It is an object for a result that will be available later. At first it is pending. Then it becomes fulfilled with a value or rejected with a reason. After that it never changes again. The results are used with `then`, `catch` and `finally`, or with `await`.' },
    { level: 'beginner', question: 'What is the difference between then, catch and finally?', answer: '`then` runs on success and receives the value. `catch` runs on an error from any step before it. `finally` runs in both cases, receives nothing and is meant for tidying up. All three return a new promise.' },
    { level: 'intermediate', question: 'What is the difference between Promise.all, allSettled, race and any?', answer: '`all` waits for all and rejects at the first error. `allSettled` waits for all and reports each result. `race` gives the first that settles, also an error. `any` gives the first success and rejects only if all fail. None of them cancels the other tasks.' },
    { level: 'intermediate', question: 'In which order do "setTimeout(f, 0)" and "Promise.resolve().then(g)" run?', answer: '`g` runs first. Promise callbacks are microtasks, which are all processed after the current code, before the next task. The timer callback is a task and comes later, even with 0 milliseconds.' },
    { level: 'advanced', question: 'What is the difference between .then(a, b) and .then(a).catch(b)?', answer: 'In `then(a, b)`, `b` handles only errors from before, not those thrown in `a`. In `then(a).catch(b)`, `b` also handles errors from `a`. The first form is useful if the success and error paths should be strictly separate. In most cases the second is meant.' },
    { level: 'scenario', question: 'A dashboard shows nothing at all if one of its six services fails. How do you improve it?', answer: 'The code uses `Promise.all`, which rejects at the first error. Use `Promise.allSettled`, show the successful parts, and for the failed ones a message with a retry button. Give each request a time limit, so one slow service does not delay everything. Even better, load and show each part independently. Report failures to monitoring.' },
    { level: 'production', question: 'How should a Node.js server treat unhandled promise rejections?', answer: 'They are programming errors, because an error was not handled where it belongs. Log them with full details in `process.on("unhandledRejection")`, stop accepting new requests, finish running ones and end the process, so that a process manager starts a fresh one. Do not simply ignore them, since the state may be damaged. Find them earlier with the ESLint rule `no-floating-promises`. Express 5 passes rejected promises from handlers to the error handler by itself.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Traffic light', task: 'Build a traffic light with a `wait` promise and a chain.', expected: 'The colours change in the right order, without nested functions.' },
    { level: 'intermediate', title: 'Time limit', task: 'Write `withTimeout(promise, ms)`.', expected: 'It rejects with its own error type, and the timer is cleared on success.' },
    { level: 'advanced', title: 'Own Promise.all', task: 'Write `all` and `allSettled` yourself.', expected: 'Order, empty lists and normal values in the list are right.' },
  ],
  quiz: [
    { question: 'How often can a promise change its state?', options: ['Any number of times', 'Once', 'Twice', 'Never'], answer: 1, explanation: 'From pending to fulfilled or rejected, and then it stays.' },
    { question: 'What does Promise.all do if one promise is rejected?', options: ['It waits for the others', 'It rejects immediately', 'It returns undefined for it', 'It cancels the others'], answer: 1, explanation: 'The others keep running, but their results are ignored.' },
    { question: 'What does then return?', options: ['The value', 'The same promise', 'A new promise', 'undefined'], answer: 2, explanation: 'This is why calls can be chained.' },
  ],
  diagrams: ['js-event-loop', 'promise-flow'],
};
