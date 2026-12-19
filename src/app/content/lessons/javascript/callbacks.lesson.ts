import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'callbacks',
  title: 'Callbacks',
  level: 'intermediate',
  minutes: 25,
  summary: 'Passing a function to be called later, synchronous and asynchronous callbacks, the error-first convention, and why promises followed.',

  definition: [
    'A callback is a function that you pass to another function, which calls it at the right time.',
    'It can be synchronous, as with `array.map(fn)`, where it runs at once. Or it can be asynchronous, as with `setTimeout(fn)`, where it runs later.',
  ],
  why: [
    'JavaScript has one thread and cannot wait without freezing the page. So you say what should be done when the result is there.',
    'Callbacks also make functions flexible: `sort` does not know how to compare your data, so you tell it.',
  ],
  internals: [
    'A function is a value. Passing it means handing over a reference. The receiver decides when, how often and with which arguments it is called.',
    'Asynchronous callbacks are placed in a queue by the browser or Node.js and run only when the call stack is empty.',
    'Node.js uses the error-first convention: `callback(error, result)`. On success, `error` is `null`.',
    'An exception in an asynchronous callback cannot be caught by a `try` around the starting call, because that call ended long ago.',
    'A function should call its callback either always synchronously or always asynchronously. Mixing both leads to errors that are hard to find.',
    'With callbacks you give up control: the other function could call yours twice, never, or too early. Promises remove exactly these uncertainties.',
  ],
  syntax: [
    {
      title: 'Forms of callbacks',
      level: 'beginner',
      language: 'javascript',
      code: `function repeat(times, callback) {
  for (let i = 0; i < times; i++) callback(i);
}
repeat(3, (i) => console.log(i));           // synchronous

setTimeout(() => console.log('later'), 100);   // asynchronous

const show = (text) => console.log(text);
setTimeout(show, 100, 'with argument');     // pass the function, do not call it

// Node.js style: the error comes first
// fs.readFile('a.txt', 'utf8', (error, text) => {
//   if (error) return handle(error);
//   use(text);
// });`,
    },
  ],
  examples: [
    {
      title: 'Synchronous and asynchronous',
      level: 'beginner',
      language: 'javascript',
      filename: 'order.js',
      code: `function greet(name, format) {
  return format('Hello ' + name);
}
console.log(greet('Asha', (text) => text.toUpperCase()));
console.log(greet('Ravi', (text) => text + '!'));

console.log('1: start');
['a', 'b'].forEach((item) => console.log('2: forEach', item));
setTimeout(() => console.log('4: timer'), 0);
console.log('3: end');`,
      output: `HELLO ASHA
Hello Ravi!
1: start
2: forEach a
2: forEach b
3: end
4: timer`,
      runnable: true,
      steps: [
        '`greet` does not know what `format` does. The caller decides.',
        'The callback of `forEach` runs immediately, before the next line.',
        'The callback of the timer waits until the running program has finished, even with 0 milliseconds.',
      ],
    },
    {
      title: 'The error-first convention and nested callbacks',
      level: 'intermediate',
      language: 'javascript',
      filename: 'nested.js',
      code: `const users = { 1: { name: 'Asha', courseId: 7 } };
const courses = { 7: { title: 'CSS' } };

function findUser(id, callback) {
  setTimeout(() => {
    if (!users[id]) return callback(new Error('user ' + id + ' not found'));
    callback(null, users[id]);
  }, 5);
}
function findCourse(id, callback) {
  setTimeout(() => callback(null, courses[id]), 5);
}

// Each step is nested one level deeper
function showCourse(userId, done) {
  findUser(userId, (error, user) => {
    if (error) return done(error);
    findCourse(user.courseId, (error, course) => {
      if (error) return done(error);
      done(null, user.name + ' takes ' + course.title);
    });
  });
}

showCourse(1, (error, text) => {
  console.log(error?.message ?? text);
  showCourse(2, (error, text) => console.log(error?.message ?? text));
});

try {
  findUser(1, () => { /* an error thrown here cannot be caught below */ });
} catch {
  console.log('never reached');
}`,
      output: `Asha takes CSS
user 2 not found`,
      runnable: true,
      steps: [
        'The first argument is the error or `null`, and the second the result.',
        'Each step begins with a check of the error. Forgetting it once is enough to lose the error.',
        '`return` is important, so that the rest does not run after an error.',
        'With five steps, the code moves far to the right. This is called "callback hell".',
        'The `try` at the end is useless for callbacks that run later.',
      ],
    },
    {
      title: 'Typical weaknesses, and the way to promises',
      level: 'advanced',
      language: 'javascript',
      filename: 'problems.mjs',
      code: `import { promisify } from 'node:util';

// 1. Sometimes synchronous, sometimes not: the order changes
const cache = new Map();
function load(id, callback) {
  if (cache.has(id)) return callback(cache.get(id));          // at once!
  setTimeout(() => { cache.set(id, 'data ' + id); callback(cache.get(id)); }, 5);
}
const log = [];
const run = (round) => new Promise((resolve) => {
  load(1, () => { log.push('callback ' + round); resolve(); });
  log.push('after load ' + round);
});
await run(1);
await run(2);
console.log(log);

// 2. A foreign function calls twice
const pay = (callback) => { callback('paid'); callback('paid'); };
let orders = 0;
pay(() => orders++);
const once = (fn) => { let called = false; return (...args) => { if (!called) { called = true; return fn(...args); } }; };
pay(once(() => orders++));
console.log('orders:', orders);

// 3. From callback to promise
function divide(a, b, callback) {
  setTimeout(() => (b === 0 ? callback(new RangeError('division by zero')) : callback(null, a / b)), 1);
}
const divideAsync = promisify(divide);
console.log(await divideAsync(10, 4));
try {
  await divideAsync(1, 0);
} catch (error) {
  console.log('caught:', error.message);
}

const byHand = (a, b) => new Promise((resolve, reject) =>
  divide(a, b, (error, result) => (error ? reject(error) : resolve(result))));
console.log(await byHand(9, 3));`,
      output: `[ 'after load 1', 'callback 1', 'callback 2', 'after load 2' ]
orders: 3
2.5
caught: division by zero
3`,
      runnable: true,
      steps: [
        'In the first round the callback comes last, and in the second, from the cache, first. Code that relies on one order breaks.',
        'The foreign function calls the callback twice, and two orders are created. `once` protects against it, so the total is 3 and not 4.',
        '`promisify` turns functions with the error-first convention into functions that return a promise.',
        'Now errors can be caught with `try`, and no nesting is needed.',
        'By hand it is done with `new Promise`. A promise can settle only once and always reports asynchronously.',
      ],
    },
  ],
  lineByLine: [
    { code: 'callback(null, result)', note: 'Success: no error, then the result.' },
    { code: 'if (error) return done(error);', note: 'Pass the error on and stop.' },
    { code: 'setTimeout(show, 100)', note: '`show` without brackets. With brackets it would run at once.' },
    { code: 'promisify(divide)', note: 'From `node:util`, for functions with the error-first convention.' },
  ],
  realWorld: [
    'Event listeners, array methods and Express middleware are callbacks, and they remain so.',
    'Older Node.js functions use callbacks. For most there is a promise version, such as `node:fs/promises`.',
    'In Angular, `effect(() => …)` and `computed(() => …)` receive callbacks.',
  ],
  mistakes: [
    { mistake: 'Calling instead of passing: `setTimeout(save(), 100)`.', fix: 'Write `setTimeout(save, 100)` or `() => save(data)`.' },
    { mistake: 'Trying to return a value from an asynchronous callback.', fix: 'The outer function has already ended. Return a promise.' },
    { mistake: 'Ignoring the error argument.', fix: 'Check it in the first line.' },
    { mistake: 'Passing methods that use `this`.', fix: 'Use `() => object.method()`.' },
    { mistake: 'Deep nesting.', fix: 'Give functions names, or switch to `async`/`await`.' },
  ],
  bestPractices: [
    'Use promises and `async`/`await` for asynchronous work that gives one result.',
    'Use callbacks for events and for customising functions.',
    'Put the callback last in the parameter list.',
    'Always call it exactly once per result.',
    'Never mix callbacks and promises in one function.',
  ],
  interview: [
    { level: 'beginner', question: 'How does a callback let you customise a function?', answer: 'The outer function does the general work and calls your function for the special part. `map` goes through the list, and your callback says what happens to each item. `sort` orders the list, and your callback says which of two items comes first. So one function serves many purposes.' },
    { level: 'beginner', question: 'What is callback hell?', answer: 'Deeply nested callbacks that arise when asynchronous steps depend on each other. The code moves to the right, errors must be handled on each level, and changes are difficult. Named functions help a little, and promises with `async`/`await` solve it.' },
    { level: 'intermediate', question: 'What is the error-first callback convention?', answer: 'In Node.js the first argument of a callback is the error, or `null` on success, and the results follow. So it is hard to overlook the error. `util.promisify` relies on this convention to turn functions into promise versions.' },
    { level: 'intermediate', question: 'Why does a try/catch not catch errors in an asynchronous callback?', answer: 'The `try` protects only code that runs while it is active. The starting function returns at once, and the `try` block ends. The callback runs later on an empty call stack. Errors must be handled inside the callback or passed on as an argument. With `await`, `try` works again.' },
    { level: 'advanced', question: 'What is meant by "inversion of control" with callbacks?', answer: 'You hand your code to another function and must trust that it is called exactly once, at the right time and with the right arguments, and that errors are reported. A promise turns this around: you receive an object, decide yourself what to do with it, and have guarantees: it settles only once, reports asynchronously and passes on errors.' },
    { level: 'scenario', question: 'A function "let data; load((d) => { data = d; }); return data;" always returns undefined. Explain this and repair it.', answer: '`load` works asynchronously. The function returns before the callback has run, so `data` is still `undefined`. Let the function return a promise: `return new Promise((resolve) => load(resolve))`, and use `await` when calling it. If `load` has an error argument, also connect `reject`.' },
    { level: 'production', question: 'How would you convert a large Node.js code base from callbacks to async/await?', answer: 'Go step by step from the outside inwards or from the lowest functions up, with tests before each change. Offer promise versions with `promisify` next to the old ones, and for a while support both with `callbackify`. Look for hidden meanings, such as callbacks that are called several times, which need events or async iterators. Check parallel work, because `await` in a loop makes it sequential. Add a handler for unhandled rejections and watch the error rate after each release.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Own filter', task: 'Write `myFilter(list, callback)` without using `filter`.', expected: 'The callback receives the item, index and array.' },
    { level: 'intermediate', title: 'Promisify', task: 'Write your own `promisify` for functions with the error-first convention.', expected: '`this` is preserved, and errors reject the promise.' },
    { level: 'advanced', title: 'Parallel with a limit', task: 'Run ten asynchronous callback tasks with at most three at a time.', expected: 'The results have the right order, and the first error is reported exactly once.' },
  ],
  quiz: [
    { question: 'What is the first argument of a Node.js callback?', options: ['The result', 'The error or null', 'The file name', 'this'], answer: 1, explanation: 'This is called the error-first convention.' },
    { question: 'Which call runs the function at once?', options: ['setTimeout(f, 0)', 'setTimeout(f(), 0)', 'element.addEventListener("click", f)', 'promise.then(f)'], answer: 1, explanation: 'f() is called immediately, and only its result is passed on.' },
    { question: 'Is the callback of forEach synchronous?', options: ['Yes', 'No', 'Only for small arrays', 'Only in Node.js'], answer: 0, explanation: 'It runs for all items before the next line is executed.' },
  ],
  diagrams: ['js-event-loop'],
};
