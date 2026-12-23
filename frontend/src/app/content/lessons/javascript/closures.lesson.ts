import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'closures',
  title: 'Closures',
  level: 'intermediate',
  minutes: 40,
  summary:
    'A function remembers the variables of the scope where it was created. Closures give JavaScript private state, function factories, memoisation and every callback-based API.',

  definition: [
    'A closure is a function together with a reference to the lexical environment in which it was created. In practice: an inner function can keep using the variables of its outer function even after the outer function has returned.',
    'Every JavaScript function creates a closure. The term usually matters when a function outlives the scope it was defined in — returned from another function, stored as an event handler, or passed as a callback.',
  ],
  why: [
    'Without closures, a function could only use its own parameters and global variables. Global variables are shared by everything, so any code could overwrite them by accident. Closures let you keep state private to a group of functions without classes and without globals.',
    'Closures are what make callbacks useful. When you pass `() => console.log(user.name)` to `setTimeout` or `addEventListener`, the callback runs much later, after the surrounding function has finished — yet it still sees `user`. Event handlers, promise callbacks, React hooks, Angular `computed()` functions and RxJS operators all depend on this.',
  ],
  internals: [
    'When the engine creates a function object, it stores a hidden internal slot ([[Environment]]) pointing to the current lexical environment — the record of variables in the surrounding scope, which itself points to its parent environment, forming the scope chain.',
    'When the function is later called, a new environment is created for its parameters and local variables, and its outer reference is set to that saved [[Environment]]. Variable lookups walk this chain outward until the name is found. That is why the function sees the variables where it was written (lexical scope), not where it is called.',
    'Closures capture variables, not values. If the outer variable changes later, the closure sees the new value. Normally a function’s local environment is garbage collected when the function returns; if a closure still references it, the environment stays alive on the heap for as long as the closure is reachable.',
    'With `let` and `const` in a `for` loop, each iteration gets a fresh binding, so closures created in different iterations capture different variables. With `var` there is a single function-scoped variable shared by all iterations — the source of the classic loop bug.',
  ],
  syntax: [
    {
      title: 'The shape of a closure',
      level: 'beginner',
      language: 'javascript',
      code: `function outer() {
  const captured = 'I live in outer’s scope';

  function inner() {
    return captured; // inner closes over "captured"
  }

  return inner; // inner outlives outer
}

const fn = outer();   // outer has returned…
console.log(fn());    // …but captured is still reachable`,
      runnable: true,
      output: 'I live in outer’s scope',
    },
  ],
  examples: [
    {
      title: 'A counter with private state',
      level: 'beginner',
      language: 'javascript',
      filename: 'counter.js',
      code: `function createCounter(start = 0) {
  let count = start; // private: no code outside can reach it directly

  return {
    increment() {
      count += 1;
      return count;
    },
    reset() {
      count = start;
    },
    get value() {
      return count;
    },
  };
}

const clicks = createCounter();
clicks.increment();
clicks.increment();
console.log(clicks.value);   // 2
console.log(clicks.count);   // undefined — count is not a property

const other = createCounter(10);
console.log(other.increment()); // 11 — separate closure, separate count`,
      runnable: true,
      output: `2
undefined
11`,
      steps: [
        '`createCounter()` creates a new environment containing `count` and returns an object whose methods close over it.',
        'Each call to `increment` reads and updates the same captured `count`.',
        '`count` is not a property of the returned object, so `clicks.count` is undefined: the state is truly private.',
        'Calling `createCounter(10)` creates a brand-new environment, so `other` has its own independent `count`.',
      ],
    },
    {
      title: 'The classic loop bug and two fixes',
      level: 'intermediate',
      language: 'javascript',
      filename: 'loop.js',
      code: `// Bug: var is function-scoped — one shared i
for (var i = 1; i <= 3; i++) {
  setTimeout(() => console.log('var:', i), 0);
}

// Fix 1: let creates a new binding per iteration
for (let j = 1; j <= 3; j++) {
  setTimeout(() => console.log('let:', j), 0);
}

// Fix 2 (pre-ES2015 style): an IIFE captures the current value
for (var k = 1; k <= 3; k++) {
  ((captured) => setTimeout(() => console.log('iife:', captured), 0))(k);
}`,
      runnable: true,
      output: `var: 4
var: 4
var: 4
let: 1
let: 2
let: 3
iife: 1
iife: 2
iife: 3`,
      steps: [
        'All three `var` callbacks close over the same `i`. By the time the timers fire, the loop has finished and `i` is 4.',
        'With `let`, the engine creates a fresh `j` for each iteration, so each callback captures a different variable.',
        'The IIFE receives `k` as a parameter, creating a new scope per iteration that holds the value at that moment.',
      ],
    },
    {
      title: 'Memoisation with a closure-held cache',
      level: 'advanced',
      language: 'typescript',
      filename: 'memoize.ts',
      code: `function memoize<Args extends unknown[], R>(fn: (...args: Args) => R) {
  const cache = new Map<string, R>(); // lives as long as the returned function

  return (...args: Args): R => {
    const key = JSON.stringify(args);
    if (cache.has(key)) {
      return cache.get(key)!;
    }
    const result = fn(...args);
    cache.set(key, result);
    return result;
  };
}

let calls = 0;
const slowSquare = (n: number) => {
  calls++;
  return n * n;
};

const fastSquare = memoize(slowSquare);
console.log(fastSquare(12), fastSquare(12), fastSquare(5));
console.log('real computations:', calls);`,
      runnable: true,
      output: `144 144 25
real computations: 2`,
      steps: [
        '`memoize` creates a `cache` Map and returns a new function that closes over both `cache` and `fn`.',
        'The first `fastSquare(12)` misses the cache, calls `slowSquare` and stores 144 under the key "[12]".',
        'The second call finds the key and returns the cached value without calling `slowSquare`.',
        '`fastSquare(5)` is a miss, so `calls` ends at 2. The cache persists between calls because the closure keeps it alive.',
      ],
    },
  ],
  lineByLine: [
    { code: 'let count = start;', note: 'A local variable of `createCounter`. Normally it would disappear when the function returns; the returned methods keep its environment alive.' },
    { code: 'increment() { count += 1; return count; }', note: 'Looks up `count` through the scope chain and finds it in the captured environment of `createCounter`.' },
    { code: "for (var i = 1; i <= 3; i++)", note: '`var` creates one binding for the whole function, so every closure in the loop shares it.' },
    { code: 'const cache = new Map<string, R>();', note: 'Created once per `memoize` call; every invocation of the returned function shares it.' },
  ],
  realWorld: [
    'Angular: `computed(() => this.price() * this.quantity())` is a closure over the component instance; Angular stores the function and re-runs it whenever its signal dependencies change.',
    'Event handlers and RxJS: `fromEvent(input, "input").pipe(debounceTime(300), map(() => input.value))` — each operator callback is a closure over variables from the component.',
    'Module pattern and libraries: before ES modules, libraries such as jQuery used an IIFE so internal helpers stayed private and only a public API was exported. Debounce and throttle helpers keep their timer id in a closure.',
  ],
  mistakes: [
    { mistake: 'Using `var` in loops that create callbacks, so every callback sees the final value.', fix: 'Use `let`/`const` in loops; they create a new binding per iteration.' },
    { mistake: 'Expecting a closure to capture a snapshot of a value.', fix: 'Closures capture variables, not values. Copy the value into a new `const` if you need a snapshot.' },
    { mistake: 'Accidentally keeping large objects alive through long-lived closures (e.g. a listener that references a big data array).', fix: 'Remove listeners and clear timers when no longer needed, and avoid capturing large structures you do not use.' },
    { mistake: 'Creating new closures inside hot render paths and then comparing them by reference.', fix: 'Create handlers once (class fields, `computed`) instead of inline in loops that run every frame.' },
  ],
  bestPractices: [
    'Use closures to hide implementation details; expose a small public API.',
    'Prefer `const` and `let`; avoid `var`.',
    'Keep captured state minimal and clean up long-lived callbacks (listeners, intervals, subscriptions).',
    'Name returned inner functions where it helps stack traces.',
    'For object-oriented state, classes with `#private` fields are an equally valid alternative; choose the style your codebase uses consistently.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a closure in JavaScript, and what does it keep alive?', answer: 'A closure is a function bundled with the variables from the scope where it was defined. Because of it, an inner function can read and update its outer function’s variables even after the outer function has returned. Every function in JavaScript forms a closure; it becomes visible when the function is used outside that scope, for example when it is returned or used as a callback.' },
    { level: 'beginner', question: 'Give a practical use of closures.', answer: 'Data privacy: a `createCounter` function can declare `let count` and return `increment` and `value` functions. Code outside can only change `count` through those functions. Other uses are function factories (`makeMultiplier(2)`), memoisation caches, debounce/throttle helpers that remember a timer id, and callbacks that need context from where they were created.' },
    { level: 'intermediate', question: 'Why does `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` print 3 three times?', answer: '`var` is function-scoped, so there is only one `i` shared by all three callbacks. The callbacks run after the loop finishes, when `i` is 3. Using `let` fixes it because `let` creates a new binding of `i` for each iteration, so each callback closes over its own variable.' },
    { level: 'intermediate', question: 'Do closures capture variables or values?', answer: 'Variables (bindings). If the variable changes after the closure is created, the closure sees the new value. If you need the value at a particular moment, copy it into a new `const` inside a block, or pass it as a parameter.' },
    { level: 'advanced', question: 'How do closures relate to memory leaks?', answer: 'A closure keeps its outer environment reachable. If a long-lived object such as a DOM event listener, a global cache or an interval callback holds a closure, everything that closure references stays in memory too — including large arrays or detached DOM nodes. Leaks happen when such callbacks are never removed. The fix is to unregister listeners, clear intervals and unsubscribe when the owner is destroyed, and to avoid capturing more than needed.' },
    { level: 'scenario', question: 'Implement a `once(fn)` helper that lets `fn` run only the first time.', answer: 'Use a closure to remember whether it ran and the result:\n`function once(fn) { let done = false; let result; return function (...args) { if (!done) { done = true; result = fn.apply(this, args); } return result; }; }`\nThe `done` and `result` variables are private to each wrapper returned by `once`.' },
    { level: 'production', question: 'In an Angular component, a subscription callback still runs after navigating away and updates stale state. What is happening?', answer: 'The callback is a closure over the component instance. The observable (for example an interval or a shared service subject) still holds the subscription, so the closure — and the whole destroyed component — stays alive and keeps running. Fix it with `takeUntilDestroyed()`, the async pipe, or by converting to a signal with `toSignal`, all of which unsubscribe when the component is destroyed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Function factory', task: 'Write `makeMultiplier(factor)` that returns a function multiplying its argument by `factor`. Create `double` and `triple` and log `double(5)` and `triple(5)`.', expected: 'Logs 10 and 15; you can explain that each returned function has its own captured `factor`.' },
    { level: 'intermediate', title: 'Debounce from scratch', task: 'Implement `debounce(fn, ms)` that delays calling `fn` until `ms` milliseconds have passed since the last call. Use it on an input’s `input` event.', expected: 'Typing quickly logs only once, ~300 ms after you stop. The timer id lives in the closure, not in a global.' },
    { level: 'advanced', title: 'Rate-limited API client', task: 'Build `createApiClient(baseUrl, maxPerSecond)` returning `get(path)`. Keep a private queue and timestamps in the closure so no more than `maxPerSecond` requests start per second.', expected: 'Firing 20 `get` calls at once results in requests spread over time, with no exported mutable state.' },
  ],
  quiz: [
    { question: 'After `const f = outer();` returns, where is outer’s local variable stored if f references it?', options: ['Nowhere; it is deleted', 'On the heap, kept alive by f’s closure', 'In the global object', 'Copied into f as a property'], answer: 1, explanation: 'The environment record stays on the heap as long as a closure that references it is reachable.' },
    { question: 'What does a closure capture?', options: ['A copy of each value at creation time', 'The variables (bindings) of its lexical scope', 'Only global variables', 'Only function parameters'], answer: 1, explanation: 'Closures hold references to bindings, so later changes are visible.' },
    { question: 'Which change fixes the var-in-loop setTimeout bug?', options: ['Use setInterval', 'Declare the loop variable with let', 'Use a while loop', 'Increase the timeout'], answer: 1, explanation: '`let` creates a new binding per iteration.' },
  ],
  diagrams: ['js-execution-context'],
};
