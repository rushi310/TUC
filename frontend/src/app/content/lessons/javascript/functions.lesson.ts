import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'functions',
  title: 'Functions',
  level: 'intermediate',
  minutes: 35,
  summary: 'Declaring and calling functions, parameters and defaults, return values, and what it means that functions are values.',

  definition: [
    'A function is a named piece of code that you can run as often as you like. It can take input through parameters and give back a result with `return`.',
    'Parameters are the names in the definition. Arguments are the actual values passed in a call.',
  ],
  why: [
    'You write a calculation once and use it everywhere. If it changes, you change one place.',
    'A good name explains what a piece of code does, so readers need not study its details. Small functions are also easy to test.',
  ],
  internals: [
    'Each call creates its own execution context with fresh local variables. It is placed on the call stack and removed at the end.',
    '`return` ends the function immediately. Without it, the result is `undefined`.',
    'JavaScript does not check the number of arguments. Missing ones are `undefined`, and extra ones are ignored.',
    'Default values are calculated at each call, and only if the argument is `undefined`. They may use earlier parameters.',
    'Functions are objects. They can be stored in variables, passed to other functions and returned from them. This is called "first-class functions".',
    'A pure function depends only on its arguments and changes nothing outside. It always gives the same result for the same input, which makes it simple to test and cache.',
  ],
  syntax: [
    {
      title: 'Defining and calling',
      level: 'beginner',
      language: 'javascript',
      code: `function add(a, b) {           // a and b are parameters
  return a + b;
}
add(2, 3);                     // 2 and 3 are arguments → 5

function greet(name = 'guest') {          // default value
  return \`Hello, \${name}\`;
}

function sum(...numbers) {                // any number of arguments, as an array
  return numbers.reduce((total, n) => total + n, 0);
}

function createUser({ name, role = 'student' }) {   // an object as options
  return { name, role };
}

const operation = add;         // a function is a value
operation(1, 1);               // 2`,
    },
  ],
  examples: [
    {
      title: 'Input, calculation, result',
      level: 'beginner',
      language: 'javascript',
      filename: 'price.js',
      code: `function priceWithTax(price, rate = 0.18) {
  return price * (1 + rate);
}

console.log(priceWithTax(100));
console.log(priceWithTax(100, 0.05));
console.log(priceWithTax(100, undefined));
console.log(priceWithTax(100, null));
console.log(priceWithTax());

function log(text) {
  console.log(text);
}
console.log(log('no return value'));`,
      output: `118
105
118
100
NaN
no return value
undefined`,
      runnable: true,
      steps: [
        'Without a second argument the default rate applies.',
        '`undefined` also triggers the default. `null` does not: it becomes 0 in the calculation.',
        'Without any argument, `price` is `undefined`, and the result is NaN.',
        '`log` prints something but returns nothing, so its result is `undefined`. Printing and returning are different things.',
      ],
    },
    {
      title: 'Functions as values',
      level: 'intermediate',
      language: 'javascript',
      filename: 'values.js',
      code: `const operations = {
  add: (a, b) => a + b,
  multiply: (a, b) => a * b,
};

function calculate(name, a, b) {
  const operation = operations[name];
  if (typeof operation !== 'function') throw new Error('Unknown: ' + name);
  return operation(a, b);
}
console.log(calculate('add', 4, 5), calculate('multiply', 4, 5));

function multiplier(factor) {
  return (number) => number * factor;      // returns a new function
}
const double = multiplier(2);
console.log([1, 2, 3].map(double));

console.log(calculate.name, calculate.length);`,
      output: `9 20
[ 2, 4, 6 ]
calculate 3`,
      runnable: true,
      steps: [
        'The object stores functions under names, and `calculate` chooses one at run time.',
        '`multiplier(2)` returns a function that remembers the factor. This is a closure.',
        '`map` calls `double` for each item. Note that there are no brackets after `double`, since the function itself is passed.',
        'As an object, a function has properties: `name`, and `length` for the number of parameters.',
      ],
    },
    {
      title: 'Pure functions and an options object',
      level: 'advanced',
      language: 'javascript',
      filename: 'pure.js',
      code: `// Impure: changes its argument and depends on the clock
function addImpure(cart, item) {
  item.addedAt = Date.now();
  cart.push(item);
  return cart;
}

// Pure: everything comes in as an argument, and the result is new
function addItem(cart, item, { now, max = 3 } = {}) {
  if (cart.length >= max) return cart;
  return [...cart, { ...item, addedAt: now }];
}

const cart = Object.freeze([{ name: 'pen' }]);
const bigger = addItem(cart, { name: 'book' }, { now: 1000 });

console.log(cart.length, bigger.length, bigger[1]);
console.log(addItem(cart, { name: 'bag' }, { now: 1, max: 1 }) === cart);

try {
  addImpure(cart, { name: 'bag' });
} catch (error) {
  console.log(error.name);
}`,
      output: `1 2 { name: 'book', addedAt: 1000 }
true
TypeError`,
      runnable: true,
      steps: [
        'The impure version changes the basket of the caller. With a frozen array this becomes visible as an error.',
        'The pure version returns a new array and leaves the old one as it is.',
        'The time is passed in as `now`, so a test can use a fixed value.',
        'The options object gives names to optional settings. `= {}` makes it possible to leave it out.',
        'If nothing changes, the same array is returned. Comparing with `===` then shows that there is nothing new.',
      ],
    },
  ],
  lineByLine: [
    { code: 'function priceWithTax(price, rate = 0.18)', note: 'Parameters with a default belong at the end.' },
    { code: 'function sum(...numbers)', note: 'The rest parameter collects all remaining arguments in a real array.' },
    { code: '{ now, max = 3 } = {}', note: 'Takes properties from an options object that may be missing.' },
    { code: '[1, 2, 3].map(double)', note: 'Passes the function. `double()` would call it at once.' },
  ],
  realWorld: [
    'Express handlers, Angular event handlers and array callbacks are all functions that you pass to other code.',
    'Business rules are often kept in pure functions, separate from database and network, so that they can be tested in milliseconds.',
    'With more than three parameters, many teams switch to an options object, because `create("x", true, false, 3)` says nothing to a reader.',
  ],
  mistakes: [
    { mistake: 'Forgetting `return`.', fix: 'The result is then `undefined`. Check every path through the function.' },
    { mistake: 'Passing `handleClick()` instead of `handleClick`.', fix: 'The brackets call it immediately. Pass the name.' },
    { mistake: 'Changing arguments that are objects.', fix: 'Return a new object.' },
    { mistake: 'Functions that do several things.', fix: 'Split them. If you need "and" in the name, it is probably two functions.' },
    { mistake: 'Boolean arguments such as `save(user, true)`.', fix: 'Use an options object: `save(user, { notify: true })`.' },
  ],
  bestPractices: [
    'Name functions with a verb: `loadUser`, `isValid`.',
    'Keep them short and at one level of detail.',
    'Return early in special cases.',
    'Keep calculation and side effects apart.',
    'Use at most three parameters.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a parameter and an argument?', answer: 'A parameter is the name in the function definition. An argument is the value passed in a call. In `function add(a, b)` the parameters are `a` and `b`, and in `add(2, 3)` the arguments are 2 and 3.' },
    { level: 'beginner', question: 'What does a JavaScript function return without a return statement?', answer: 'It returns `undefined`. The same happens with `return;` without a value. A constructor called with `new` is an exception: it returns the new object.' },
    { level: 'intermediate', question: 'What does "first-class functions" mean?', answer: 'Functions are treated like any other value. They can be stored in variables and objects, passed as arguments and returned from functions. Callbacks, higher-order functions such as `map`, and closures are based on this.' },
    { level: 'intermediate', question: 'When is a default parameter value used?', answer: 'When the argument is missing or is `undefined`. `null`, 0 and the empty string are kept. The default is evaluated again for each call, so `list = []` creates a new array every time, unlike in Python.' },
    { level: 'advanced', question: 'What is the difference between the arguments object and rest parameters?', answer: '`arguments` is an older, array-like object with all arguments. It lacks methods such as `map`, does not exist in arrow functions, and in sloppy mode it can be linked to the parameters. Rest parameters, `...args`, form a real array of the remaining arguments, are visible in the signature and work everywhere. Use rest parameters.' },
    { level: 'scenario', question: 'A function works alone, but gives wrong results when it is called twice. What do you look for?', answer: 'It probably keeps state or changes something shared: a variable outside the function, an object passed as an argument, or a regular expression with the `g` flag that keeps its position. Call it twice with frozen input to find the place. Move the state inside, or pass it in and return a new value.' },
    { level: 'production', question: 'How do you design the signature of a function that many teams use?', answer: 'Use one or two required parameters and an options object for the rest, so that new options do not break callers. Choose safe defaults, describe types with TypeScript, and return one consistent form, for example always an array. Say clearly whether errors are thrown or returned. Do not change arguments. For breaking changes offer a new function, mark the old one as deprecated and give people time to move.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Temperature', task: 'Write two functions that convert between Celsius and Fahrenheit.', expected: 'Converting there and back gives the original value for 0, 37 and 100.' },
    { level: 'intermediate', title: 'Compose', task: 'Write `pipe(...functions)` that applies functions one after another.', expected: '`pipe(trim, upper, exclaim)(" hi ")` gives "HI!".' },
    { level: 'advanced', title: 'Make it pure', task: 'Take a function that reads the clock, changes its argument and prints, and separate these parts.', expected: 'The calculation can be tested without replacing the clock or console.' },
  ],
  quiz: [
    { question: 'What does f(null) give for "function f(x = 5) { return x; }"?', options: ['5', 'null', 'undefined', 'An error'], answer: 1, explanation: 'Only undefined triggers the default value.' },
    { question: 'What do you pass in "button.addEventListener(\'click\', save)"?', options: ['The result of save', 'The function save itself', 'A string', 'Nothing'], answer: 1, explanation: 'Without brackets, the function is passed and called later.' },
    { question: 'Which function is pure?', options: ['() => Date.now()', '(a, b) => a + b', '(list) => list.push(1)', '() => console.log("x")'], answer: 1, explanation: 'It depends only on its arguments and changes nothing.' },
  ],
  diagrams: ['js-event-loop'],
};
