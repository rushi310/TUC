import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'javascript-interview-questions',
  title: 'JavaScript Interview Questions',
  level: 'intermediate',
  minutes: 120,
  summary: 'JavaScript interview question bank from beginner to production level: types and coercion, scope, hoisting and closures, this, prototypes and classes, the event loop with promises and async/await, and implementation questions such as debounce and Promise.all, all with runnable answers.',

  definition: [
    'This bank collects the JavaScript questions that dominate front-end and Node.js interviews: predicting output, explaining language mechanics, and writing small utilities by hand, from fresher screening rounds to experienced-developer discussions.',
  ],
  why: [
    'JavaScript underpins Angular, Node.js and Express, so interviewers test it deeply; output-prediction puzzles and hand-written utilities quickly separate candidates who understand closures and the event loop from those who memorised definitions.',
  ],
  internals: [
    'Language core: primitive and reference types, == versus === and coercion rules, var, let and const scoping with the temporal dead zone, hoisting, closures, this binding rules (default, implicit, explicit, new, arrow) and prototype chains behind class syntax.',
    'Asynchrony: the call stack, the microtask queue (promise reactions, queueMicrotask, code after await) and the task queue (timers, I/O); all microtasks run before the next task, which explains most output puzzles.',
    'Implementation questions: debounce and throttle, Promise.all and Promise.allSettled, deep clone, flattening arrays, memoisation, currying and an event emitter; write them with clear names, handle edge cases like empty input, and state complexity.',
  ],
  syntax: [
    {
      title: 'Event loop order',
      level: 'intermediate',
      language: 'text',
      code: `1. Run all synchronous code on the call stack (including an async function's body up to its first await).
2. Drain the microtask queue completely: promise .then callbacks, queueMicrotask, code after await.
   (Microtasks queued during this step also run now.)
3. Take ONE task: a timer callback, I/O callback or UI event.
4. Go back to step 2.
In Node.js, process.nextTick callbacks run before promise microtasks.`,
    },
  ],
  examples: [
    {
      title: 'Closures, hoisting, coercion and this',
      level: 'beginner',
      language: 'javascript',
      filename: 'basics.js',
      code: `// Node 24, no dependencies: classic JavaScript interview outputs, explained by the comments
// 1. var is function-scoped, so every callback sees the final i; let creates a binding per iteration
const varFns = [];
for (var i = 0; i < 3; i++) varFns.push(() => i);
const letFns = [];
for (let j = 0; j < 3; j++) letFns.push(() => j);
console.log('var:', varFns.map((f) => f()).join(','), '| let:', letFns.map((f) => f()).join(','));

// 2. Hoisting: function declarations are hoisted with their body, var only as undefined
console.log('hoisted:', typeof hoistedFn, typeof hoistedVar);
function hoistedFn() {}
var hoistedVar = 1;

// 3. Equality and coercion
console.log('0 == "":', 0 == '', '| 0 === "":', 0 === '', '| null == undefined:', null == undefined, '| NaN === NaN:', NaN === NaN, '| Object.is(NaN, NaN):', Object.is(NaN, NaN));
console.log('"5" + 1 =', '5' + 1, '| "5" - 1 =', '5' - 1, '| [] + {} =', [] + {}, '| typeof null =', typeof null);

// 4. Closures keep private state
function counter() {
  let count = 0;
  return { inc: () => ++count, value: () => count };
}
const c = counter();
c.inc(); c.inc();
console.log('closure count:', c.value(), '| count is private:', c.count === undefined);

// 5. this depends on how a function is called; arrow functions take this from the enclosing scope
const user = {
  name: 'Asha',
  regular() { return this?.name; },
  arrow: () => typeof this === 'object' && this !== null && 'name' in this,
};
const detached = user.regular;
console.log('method:', user.regular(), '| detached:', detached(), '| bound:', detached.call({ name: 'Rohan' }), '| arrow sees user:', user.arrow());`,
      output: `var: 3,3,3 | let: 0,1,2
hoisted: function undefined
0 == "": true | 0 === "": false | null == undefined: true | NaN === NaN: false | Object.is(NaN, NaN): true
"5" + 1 = 51 | "5" - 1 = 4 | [] + {} = [object Object] | typeof null = object
closure count: 2 | count is private: true
method: Asha | detached: undefined | bound: Rohan | arrow sees user: false`,
      runnable: true,
      steps: [
        'Save as basics.js and run node basics.js (Node 18 or later; written for Node 24). The file runs as CommonJS, which affects the last line.',
        'var gives all three callbacks one shared i, let gives each iteration its own binding; that is the closure question most interviews start with.',
        'A detached method loses its object, so this is the global object in sloppy CommonJS and name is undefined; at module top level in CommonJS, this is module.exports, so the arrow function does not see user.',
      ],
    },
    {
      title: 'Event loop ordering',
      level: 'intermediate',
      language: 'javascript',
      filename: 'event-loop.js',
      code: `// Node 24, no dependencies: predict the order, then run it
let n = 0;
const log = (msg) => console.log(++n, msg);
log('sync start');
setTimeout(() => log('timeout 0'), 0);
Promise.resolve()
  .then(() => log('microtask: then'))
  .then(() => log('microtask: chained then'));
queueMicrotask(() => log('microtask: queueMicrotask'));
(async () => {
  log('async body runs synchronously until await');
  await null;
  log('microtask: code after await');
})();
setTimeout(() => {
  log('second timeout');
  Promise.resolve().then(() => log('microtask queued inside a timer runs before the next timer'));
}, 0);
setTimeout(() => log('third timeout'), 0);
log('sync end');`,
      output: `1 sync start
2 async body runs synchronously until await
3 sync end
4 microtask: then
5 microtask: queueMicrotask
6 microtask: code after await
7 microtask: chained then
8 timeout 0
9 second timeout
10 microtask queued inside a timer runs before the next timer
11 third timeout`,
      runnable: true,
      steps: [
        'Save as event-loop.js, predict the order on paper, then run node event-loop.js (Node 24).',
        'Lines 1 to 3 are synchronous; 4 to 7 are microtasks run in the order they were queued (the chained then is queued only when the first then finishes).',
        'Each timer is a separate task, and the microtask queued inside the second timer runs before the third timer starts.',
      ],
    },
    {
      title: 'Debounce, Promise.all and deep clone by hand',
      level: 'advanced',
      language: 'javascript',
      filename: 'utils.js',
      code: `// Node 24, no dependencies: three implementations interviewers ask for
// 1. debounce: run only after calls stop for \`ms\`
function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}
// 2. Promise.all: resolve in input order, reject on the first failure
function promiseAll(items) {
  return new Promise((resolve, reject) => {
    const results = new Array(items.length);
    let remaining = items.length;
    if (remaining === 0) return resolve(results);
    items.forEach((item, index) => {
      Promise.resolve(item).then((value) => {
        results[index] = value;
        if (--remaining === 0) resolve(results);
      }, reject);
    });
  });
}
// 3. deep clone: structuredClone handles nesting, Dates, Maps and cycles; JSON round-tripping does not
const wait = (ms, value, fail) => new Promise((res, rej) => setTimeout(() => (fail ? rej(new Error(value)) : res(value)), ms));

(async () => {
  const searches = [];
  const search = debounce((q) => searches.push(q), 50);
  search('a'); search('an'); search('ang');
  await wait(80);
  search('angular');
  await wait(80);
  console.log('debounced calls:', searches.join(' | '));

  console.log('all:', (await promiseAll([wait(30, 'slow'), wait(10, 'fast'), 42])).join(','));
  try {
    await promiseAll([wait(30, 'ok'), wait(10, 'payment failed', true)]);
  } catch (e) {
    console.log('all rejected:', e.message);
  }
  console.log('empty:', JSON.stringify(await promiseAll([])));

  const original = { when: new Date('2026-03-01T00:00:00Z'), tags: new Map([['level', 'advanced']]), nested: { n: 1 } };
  original.self = original;
  const copy = structuredClone(original);
  copy.nested.n = 2;
  console.log('structuredClone:', copy.when instanceof Date, copy.tags.get('level'), copy.self === copy, 'original n =', original.nested.n);
  try {
    JSON.parse(JSON.stringify(original));
  } catch (e) {
    console.log('JSON clone fails on cycles:', e.constructor.name);
  }
})();`,
      output: `debounced calls: ang | angular
all: slow,fast,42
all rejected: payment failed
empty: []
structuredClone: true advanced true original n = 1
JSON clone fails on cycles: TypeError`,
      runnable: true,
      steps: [
        'Save as utils.js and run node utils.js (Node 18 or later; written for Node 24).',
        'The debounced search runs only for "ang" and "angular", because each burst of calls resets the timer; results from promiseAll keep input order even though the fast promise settles first.',
        'structuredClone copies Dates, Maps and circular references; the JSON round trip throws a TypeError on the cycle and would also turn the Date into a string.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const fn = (...args) => {}', note: 'rest parameters collect any number of arguments into a real array' },
    { code: 'await Promise.allSettled(requests)', note: 'waits for every promise and reports each result or error' },
    { code: 'Object.freeze(config)', note: 'makes an object shallowly immutable' },
  ],
  realWorld: [
    'At TUC, JavaScript is the core of the front-end and Node.js paths; the weekly JavaScript interview lists and machine tests use exactly these patterns.',
  ],
  mistakes: [
    { mistake: 'Using == and relying on coercion rules', fix: 'Use === and convert explicitly with Number(), String() or Boolean().' },
    { mistake: 'Forgetting that async functions return promises, then using the result without await', fix: 'Await the call or chain .then, and handle rejections with try/catch or .catch.' },
    { mistake: 'Passing an object method as a callback and losing this', fix: 'Use an arrow function wrapper or bind the method to its object.' },
  ],
  bestPractices: [
    'Predict output step by step, naming the queue each line goes to.',
    'Handle edge cases such as empty arrays and rejected promises in hand-written utilities.',
    'Prefer const and let, strict equality and explicit conversions in real code.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between var, let and const?', answer: 'var is function-scoped and hoisted as undefined; let and const are block-scoped and in the temporal dead zone until declared; const prevents reassignment but not mutation of objects.' },
    { level: 'beginner', question: 'What is a closure?', answer: 'A function together with the variables from the scope where it was created, so it can keep using them later, which enables private state, factories and callbacks that remember context.' },
    { level: 'intermediate', question: 'How is this determined in JavaScript?', answer: 'By how a function is called: new binds the new object, call, apply and bind set it explicitly, a method call uses the object before the dot, arrow functions take this from the enclosing scope.' },
    { level: 'intermediate', question: 'Explain the microtask and task queues.', answer: 'After synchronous code finishes, the engine drains all microtasks such as promise callbacks, then runs one task such as a timer, then drains microtasks again, repeating that loop.' },
    { level: 'advanced', question: 'How does prototypal inheritance work?', answer: 'Each object has an internal link to a prototype object; property lookups walk this chain until found or null, and class syntax is a cleaner way to set up the same chain.' },
    { level: 'scenario', question: 'A search box sends a request on every keystroke and overloads the API. What do you do?', answer: 'Debounce input by around 300 ms, cancel or ignore stale requests, cache recent results, set a minimum query length and add server-side rate limiting as a backstop.' },
    { level: 'production', question: 'Memory usage of a long-running single-page app keeps growing. How do you find the leak?', answer: 'Take heap snapshots before and after repeating an action, compare retained objects, and look for detached DOM nodes, listeners never removed, growing caches and uncleared intervals.' },
    { level: 'advanced', question: 'What is the difference between Promise.all, allSettled, race and any?', answer: 'all resolves with every value or rejects on the first failure; allSettled reports every outcome; race settles with the first to settle; any resolves with the first success.' },
    { level: 'scenario', question: 'An API call sometimes shows data for the previous search term. Why and how do you fix it?', answer: 'Responses arrive out of order; cancel earlier requests with AbortController or switchMap in Angular, or check that the response matches the latest query before updating state.' },
    { level: 'production', question: 'How do you handle errors in async JavaScript in production?', answer: 'Await inside try/catch at boundaries, attach catch handlers to every promise chain, log unhandled rejections with context to a monitoring service, and show users recoverable messages.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Output drills', task: 'Write ten output-prediction snippets covering hoisting, closures, this and the event loop, with answers explained line by line.', expected: 'A document a classmate can use, with each prediction verified by running the code.' },
    { level: 'intermediate', title: 'Utilities by hand', task: 'Implement throttle, memoize, Promise.allSettled and an event emitter with on, off and once, plus tests.', expected: 'All tests pass, including edge cases such as empty input and errors thrown by listeners.' },
    { level: 'advanced', title: 'Async refactor', task: 'Convert a callback-based file-processing script to async/await with proper error handling and limited concurrency.', expected: 'The script processes files with at most three in flight and reports every failure.' },
  ],
  quiz: [
    { question: 'What does this log? for (var i = 0; i < 3; i++) setTimeout(() => console.log(i));', options: ['0 1 2', '3 3 3', 'undefined three times', 'An error'], answer: 1, explanation: 'var creates one function-scoped i, and the callbacks run after the loop ends, when i is 3.' },
    { question: 'Which runs first after synchronous code finishes?', options: ['setTimeout(fn, 0)', 'A promise .then callback', 'setInterval', 'A click handler'], answer: 1, explanation: 'Promise reactions are microtasks, which are drained before the next task such as a timer.' },
    { question: 'What does typeof null return?', options: ['"null"', '"undefined"', '"object"', '"number"'], answer: 2, explanation: 'It is a long-standing quirk of the language kept for compatibility, so check for null with === null.' },
  ],
  diagrams: ['js-event-loop'],
};
