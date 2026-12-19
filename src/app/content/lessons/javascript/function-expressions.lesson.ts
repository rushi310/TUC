import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'function-expressions',
  title: 'Function Expressions',
  level: 'intermediate',
  minutes: 30,
  summary: 'Creating functions as values: anonymous and named expressions, callbacks, higher-order functions and the IIFE pattern.',

  definition: [
    'A function expression creates a function as part of a larger expression, for example on the right side of an assignment: `const add = function (a, b) { … };`.',
    'A callback is a function you pass to other code, which calls it later. A higher-order function takes a function as an argument or returns one.',
  ],
  why: [
    'Often a function is needed in only one place, such as the rule for sorting a list. You can write it exactly there.',
    'Passing functions makes code flexible. `sort` knows how to sort, and you only say what "smaller" means.',
  ],
  internals: [
    'The engine decides by position. If a statement begins with `function`, it is a declaration. Everywhere else it is an expression.',
    'A declaration is available in its whole scope. An expression exists only when its line runs, and the variable follows the rules of `const`, `let` or `var`.',
    'A named expression, `const f = function inner() {}`, can refer to itself by `inner`. That name is visible only inside the function and appears in error messages.',
    'An anonymous function that is assigned directly to a variable receives the variable\'s name automatically.',
    'An IIFE (immediately invoked function expression) is called right after it is created. The brackets around it turn the declaration into an expression. Before modules existed, it was the way to keep variables private.',
    'The called function decides when and how often a callback runs, and with which arguments and `this`.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'javascript',
      code: `const add = function (a, b) {            // anonymous
  return a + b;
};

const factorial = function fact(n) {     // named: can call itself
  return n <= 1 ? 1 : n * fact(n - 1);
};

[3, 1, 2].sort(function (a, b) {         // callback
  return a - b;
});

(function () {                           // IIFE
  const secret = 'private';
})();

(async () => {                           // IIFE with await, in CommonJS files
  await Promise.resolve();
})();`,
    },
  ],
  examples: [
    {
      title: 'Callbacks for sorting',
      level: 'beginner',
      language: 'javascript',
      filename: 'sort.js',
      code: `const courses = [
  { title: 'CSS', price: 999 },
  { title: 'HTML', price: 499 },
  { title: 'Java', price: 1999 },
];

const byPrice = function (a, b) {
  return a.price - b.price;
};

courses.sort(byPrice);
console.log(courses.map((c) => c.title));

courses.sort(function (a, b) {
  return b.price - a.price;
});
console.log(courses.map((c) => c.title));`,
      output: `[ 'HTML', 'CSS', 'Java' ]
[ 'Java', 'CSS', 'HTML' ]`,
      runnable: true,
      steps: [
        '`sort` calls the callback many times, each time with two items.',
        'A negative result means "a first", a positive one "b first", and 0 means equal.',
        'The first comparison has a name and can be used again.',
        'The second is written directly where it is needed and turns the order round.',
      ],
    },
    {
      title: 'Writing your own higher-order functions',
      level: 'intermediate',
      language: 'javascript',
      filename: 'higher-order.js',
      code: `function repeat(times, action) {
  for (let i = 1; i <= times; i++) action(i);
}
repeat(3, (n) => console.log('Round', n));

// Takes a function and returns an improved one
function withLogging(fn) {
  return function (...args) {
    const result = fn(...args);
    console.log(\`\${fn.name}(\${args.join(', ')}) = \${result}\`);
    return result;
  };
}

const area = function (width, height) {
  return width * height;
};
const loggedArea = withLogging(area);

const total = loggedArea(3, 4) + loggedArea(2, 5);
console.log('Total:', total);`,
      output: `Round 1
Round 2
Round 3
area(3, 4) = 12
area(2, 5) = 10
Total: 22`,
      runnable: true,
      steps: [
        '`repeat` contains the loop, and the caller decides what happens in each round.',
        '`withLogging` does not change the original function. It wraps it in a new one.',
        '`...args` accepts any number of arguments and passes them on.',
        'The function received the name "area" from the variable.',
        'Express middleware, decorators and caching helpers work on the same principle.',
      ],
    },
    {
      title: 'IIFE, names and availability',
      level: 'advanced',
      language: 'javascript',
      filename: 'iife.js',
      code: `const counter = (function () {
  let count = 0;                        // reachable only from inside
  return {
    increment() { return ++count; },
    reset() { count = 0; },
  };
})();

counter.increment();
console.log(counter.increment(), counter.count);

console.log(typeof declared, typeof expressed);
function declared() {}
var expressed = function () {};

const run = function inner(n) {
  return n === 0 ? typeof inner : inner(n - 1);
};
console.log(run(2), typeof inner, run.name);

const config = (() => {
  if (process.env.NO_SUCH_VARIABLE) return 'special';
  return 'standard';
})();
console.log(config);`,
      output: `2 undefined
function undefined
function undefined inner
standard`,
      runnable: true,
      steps: [
        'The outer function runs once and returns an object. `count` stays private.',
        'The declaration can be used before its line. The variable `expressed` exists, but is still `undefined`.',
        '`inner` is known only inside the function. Outside, `typeof inner` gives "undefined".',
        'The last IIFE calculates a constant with several steps, without a helper variable that could be changed.',
        'For privacy between files, use ES modules today. Inside classes, use `#private` fields.',
      ],
    },
  ],
  lineByLine: [
    { code: 'a.price - b.price', note: 'Sorts ascending. Turn the order round for descending.' },
    { code: '(function () { … })();', note: 'The last brackets call the function.' },
    { code: 'return function (...args) { … }', note: 'A function that returns a function.' },
    { code: 'fn.name', note: 'The name of the function, as shown in stack traces.' },
  ],
  realWorld: [
    '`addEventListener`, `setTimeout`, array methods and all of Express are based on callbacks.',
    'Old jQuery plugins and many analytics scripts are wrapped in an IIFE, so that they do not add global variables.',
    'Named callbacks make production error reports easier to read than a list of "anonymous".',
  ],
  mistakes: [
    { mistake: 'Calling a function expression before its line.', fix: 'Define it earlier, or use a declaration.' },
    { mistake: 'Returning `true` or `false` from a sort callback.', fix: 'Return a negative number, zero or a positive number.' },
    { mistake: 'An IIFE after a line without a semicolon.', fix: 'The bracket is read as a call of the line before. Use semicolons or a formatter.' },
    { mistake: 'Creating a new anonymous function for `removeEventListener`.', fix: 'It must be the same function. Keep it in a variable.' },
    { mistake: 'Nesting callbacks deeply.', fix: 'Give them names and define them separately, or use promises.' },
  ],
  bestPractices: [
    'Write short callbacks in place, and give longer ones a name.',
    'Use declarations for the main functions of a file.',
    'Document with which arguments your function calls a callback.',
    'Use modules rather than IIFEs to separate code.',
    'Use `toSorted` if the original order should be kept.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a function declaration and a function expression?', answer: 'A declaration is a statement of its own, `function add() {}`, and can be called anywhere in its scope, even above its line. An expression creates a function as a value, `const add = function () {}`, and can be used only after that line has run.' },
    { level: 'beginner', question: 'What is a callback function?', answer: 'It is a function that you pass to another function, which calls it at the right time. Examples are the comparison function of `sort` and the handler of `addEventListener`. A callback can run at once, as in `map`, or later, as in `setTimeout`.' },
    { level: 'intermediate', question: 'What is a higher-order function?', answer: 'It is a function that takes one or more functions as arguments or returns a function. `map`, `filter` and `sort` are examples, and so are helpers such as `debounce`. They separate the general procedure from the special rule.' },
    { level: 'intermediate', question: 'What is an IIFE, and is it still needed?', answer: 'It is a function expression that is called immediately: `(function () { … })()`. It was used to avoid global variables. ES modules and block scope have largely replaced it. It is still useful to calculate a constant in several steps, or to use `await` in a file without top-level await.' },
    { level: 'advanced', question: 'What is the advantage of a named function expression?', answer: 'The name is visible inside the function, so it can call itself, even if the outer variable is later changed. Stack traces and profilers show it. Functions assigned directly to a variable get its name automatically, so the benefit today is mainly for recursion and for functions passed directly as arguments.' },
    { level: 'scenario', question: 'removeEventListener does not work in your component. What is the likely cause?', answer: 'A different function object was passed. `addEventListener("click", () => save())` followed by `removeEventListener("click", () => save())` uses two separate functions, and `fn.bind(this)` creates a new one each time too. Store the function and use it for both calls, or pass an `AbortController` signal and call `abort()`. The `capture` option must also be the same.' },
    { level: 'production', question: 'Third-party code calls your callback twice, and customers are charged twice. How do you protect yourself?', answer: 'Do not rely on others calling a callback exactly once. Wrap it in a `once` function that ignores further calls and logs them, or convert it to a promise, which can be settled only once. The real protection belongs on the server: use an idempotency key per payment, so that a repeated request has no effect. Add a test that calls the callback twice.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sort a list', task: 'Sort students by mark in descending order, and by name if the marks are equal.', expected: 'Students with equal marks appear in alphabetical order.' },
    { level: 'intermediate', title: 'Own map and filter', task: 'Write `myMap` and `myFilter` without using the built-in methods.', expected: 'They pass the item, the index and the array to the callback.' },
    { level: 'advanced', title: 'Cache wrapper', task: 'Write `memoize(fn)` that stores results per argument.', expected: 'An expensive function runs once per value, and a limit prevents endless growth.' },
  ],
  quiz: [
    { question: 'Which of these is a function expression?', options: ['function add() {}', 'const add = function () {};', 'class Add {}', 'add();'], answer: 1, explanation: 'The function is created as a value on the right side of an assignment.' },
    { question: 'What must a sort callback return to place a before b?', options: ['true', 'A negative number', 'A positive number', '"a"'], answer: 1, explanation: 'Negative means a first, positive means b first.' },
    { question: 'Where is the name "inner" visible in "const f = function inner() {}"?', options: ['Everywhere', 'Only inside the function', 'Only outside', 'Nowhere'], answer: 1, explanation: 'The name of a function expression belongs to its own inner scope.' },
  ],
  diagrams: [],
};
