import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'arrow-functions',
  title: 'Arrow Functions',
  level: 'intermediate',
  minutes: 25,
  summary: 'The short notation for functions, how an arrow function takes this from its surroundings, and the places where it is the wrong choice.',

  definition: [
    'An arrow function is a short way to write a function expression: `(a, b) => a + b`.',
    'It has no `this`, `arguments`, `super` or `new.target` of its own. It uses those of the surrounding code.',
  ],
  why: [
    'Callbacks become short and readable: `prices.map((p) => p * 2)`.',
    'Before arrow functions, callbacks inside methods lost the right `this`. Programmers had to write `const self = this` or use `bind`.',
  ],
  internals: [
    'Without braces, the expression after the arrow is returned automatically. With braces, it is a normal function body and needs `return`.',
    'To return an object directly, put it in round brackets. Otherwise the braces are read as a function body.',
    '`this` is looked up like a normal variable: in the place where the arrow function was written. `call`, `apply` and `bind` cannot change it.',
    'Arrow functions have no `prototype` property and cannot be called with `new`. They also cannot be generators.',
    'In a class field such as `handle = () => { … }`, each object gets its own copy of the function with `this` fixed to the object.',
  ],
  syntax: [
    {
      title: 'Variations',
      level: 'beginner',
      language: 'javascript',
      code: `const add = (a, b) => a + b;             // returned automatically
const double = (n) => n * 2;             // brackets can be left out: n => n * 2
const now = () => Date.now();            // no parameters

const total = (items) => {               // with braces you need return
  let sum = 0;
  for (const item of items) sum += item;
  return sum;
};

const toUser = (name) => ({ name });     // returns an object
const full = ({ first, last }) => \`\${first} \${last}\`;
const load = async (id) => fetch('/api/users/' + id);`,
    },
  ],
  examples: [
    {
      title: 'Short callbacks',
      level: 'beginner',
      language: 'javascript',
      filename: 'callbacks.js',
      code: `const prices = [100, 250, 75];

console.log(prices.map((p) => p * 2));
console.log(prices.filter((p) => p >= 100));
console.log(prices.map((p, i) => ({ no: i + 1, p })));

const wrong = prices.map((p) => { p * 2; });
const wrongObject = prices.map((p) => { price: p });
console.log(wrong, wrongObject);`,
      output: `[ 200, 500, 150 ]
[ 100, 250 ]
[ { no: 1, p: 100 }, { no: 2, p: 250 }, { no: 3, p: 75 } ]
[ undefined, undefined, undefined ] [ undefined, undefined, undefined ]`,
      runnable: true,
      steps: [
        'The first two callbacks return their expression automatically.',
        'The third returns an object, so it stands in round brackets.',
        'The fourth has braces but no `return`, so every result is `undefined`.',
        'In the fifth, `{ price: p }` is read as a block with a label named `price`. There is no error message, which makes this mistake hard to find.',
      ],
    },
    {
      title: 'this in a timer',
      level: 'intermediate',
      language: 'javascript',
      filename: 'this.js',
      code: `class Timer {
  seconds = 0;

  startWithFunction(done) {
    setTimeout(function () {
      done('function: ' + (this instanceof Timer));
    });
  }
  startWithArrow(done) {
    setTimeout(() => {
      this.seconds++;
      done('arrow: ' + (this instanceof Timer) + ', seconds ' + this.seconds);
    });
  }
}

const timer = new Timer();
timer.startWithFunction(console.log);
timer.startWithArrow(console.log);

const arrow = () => typeof this;
console.log('call cannot change it:', arrow.call({ name: 'x' }) === arrow());`,
      output: `call cannot change it: true
function: false
arrow: true, seconds 1`,
      runnable: true,
      steps: [
        'The timers run after the synchronous code, so the last line is printed first.',
        'The normal function is called by the timer, which sets another `this`.',
        'The arrow function takes `this` from `startWithArrow`, which is the `Timer` object.',
        '`call` with another object has no effect on an arrow function.',
      ],
    },
    {
      title: 'Where arrow functions do not fit',
      level: 'advanced',
      language: 'javascript',
      filename: 'not-suitable.js',
      code: `const user = {
  name: 'Asha',
  arrow: () => typeof this?.name,
  method() { return this.name; },
};
console.log(user.arrow(), user.method());

const Person = (name) => {};
try {
  new Person('Ravi');
} catch (error) {
  console.log(error.message);
}

class Button {
  label = 'Save';
  onClick = () => this.label;       // one function per object
  render() { return this.label; }   // shared on the prototype
}
const a = new Button(), b = new Button();
const detached = a.onClick;
console.log(detached(), a.onClick === b.onClick, a.render === b.render);

function outer() {
  const inner = () => arguments.length;
  return inner('x');
}
console.log(outer(1, 2, 3));`,
      output: `undefined Asha
Person is not a constructor
Save false true
3`,
      runnable: true,
      steps: [
        'An object literal does not create a `this`. The arrow function uses the `this` of the file, which has no name.',
        'The short method form gets the object before the dot as `this`.',
        'Arrow functions cannot be used as constructors.',
        'The class field keeps `this` even when it is passed on alone. Each object has its own copy, which costs a little memory.',
        '`arguments` in the arrow function belongs to `outer`: three arguments. Use `...args` instead.',
      ],
    },
  ],
  lineByLine: [
    { code: '(name) => ({ name })', note: 'The round brackets mark an object, not a block.' },
    { code: 'setTimeout(() => { this.seconds++; })', note: '`this` is that of the surrounding method.' },
    { code: 'method() { return this.name; }', note: 'The right form for methods in objects and classes.' },
    { code: 'onClick = () => this.label;', note: 'A class field, useful for handlers that are passed on.' },
  ],
  realWorld: [
    'Array methods, promises and RxJS operators are nearly always used with arrow functions.',
    'In Angular, `computed(() => …)` and `effect(() => …)` take arrow functions, so `this` refers to the component.',
    'Libraries that set `this` themselves, such as Mongoose methods and hooks, need normal functions.',
  ],
  mistakes: [
    { mistake: 'Braces without `return`.', fix: 'Remove the braces or add `return`. The ESLint rule `array-callback-return` helps.' },
    { mistake: 'An arrow function as an object method.', fix: 'Use the short form `name() {}`.' },
    { mistake: 'An arrow function for Mongoose methods or DOM handlers that use `this`.', fix: 'Use a normal function, or `event.currentTarget`.' },
    { mistake: 'Long chains such as `a => b => c => …`.', fix: 'Give intermediate steps a name.' },
    { mistake: 'A line break before the arrow.', fix: 'It is a syntax error. Keep `=>` on the line of the parameters.' },
  ],
  bestPractices: [
    'Use arrow functions for callbacks and short calculations.',
    'Use declarations for the main functions of a module.',
    'Use the method form in objects and classes.',
    'Keep one-line arrows really short.',
    'Follow one style for brackets with Prettier.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an arrow function?', answer: 'It is a shorter way to write a function expression, such as `(a, b) => a + b`. An expression without braces is returned automatically. It has no `this` of its own, which makes it practical for callbacks.' },
    { level: 'beginner', question: 'How do you return an object from a short arrow function?', answer: 'Put the object in round brackets: `() => ({ id: 1 })`. Without them, the braces are read as the function body, and the result is `undefined` or a syntax error.' },
    { level: 'intermediate', question: 'How does this behave in an arrow function?', answer: 'It is taken from the surrounding code, in the place where the function was written. How it is called has no influence, and `call`, `apply` or `bind` cannot change it. A normal function gets its `this` from the way it is called.' },
    { level: 'intermediate', question: 'When should you not use an arrow function?', answer: 'For object methods that use `this`, for constructors, for generators, and for callbacks in which a library sets `this`, such as Mongoose document methods. They are also unsuitable if you need your own `arguments`.' },
    { level: 'advanced', question: 'What are the trade-offs of arrow functions as class fields?', answer: 'They keep `this`, so they can be passed on as handlers without `bind`. But each object gets its own copy, so memory grows with many objects. They are not on the prototype, so subclasses cannot override them in the usual way or call them with `super`, and tests cannot replace them on the prototype. In Angular templates they are not necessary, because the template calls the method on the component.' },
    { level: 'scenario', question: 'A Mongoose method written as an arrow function says "cannot read properties of undefined". Why?', answer: 'Mongoose calls the method with the document as `this`. An arrow function ignores that and takes `this` from the module, where it is `undefined` in ES modules. Write `schema.methods.fullName = function () { return this.first + this.last; }`. The same applies to hooks such as `pre("save")` and to virtuals.' },
    { level: 'production', question: 'Would you enforce arrow functions everywhere with a lint rule?', answer: 'No, because normal functions have their place. Enforce what prevents errors: `prefer-arrow-callback` for callbacks, `array-callback-return` for missing returns, and `no-invalid-this` or TypeScript\'s `noImplicitThis`. Leave the choice between declarations and arrows for top-level functions to a team agreement, and let Prettier do the formatting. Consistency matters more than the particular choice.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rewrite', task: 'Turn six normal callbacks into arrow functions.', expected: 'The results are the same, and no `return` is missing.' },
    { level: 'intermediate', title: 'Repair a counter', task: 'A class uses `setInterval(function () { this.count++; })`. Repair it in three ways.', expected: 'Arrow function, `bind` and a variable all work.' },
    { level: 'advanced', title: 'Choose', task: 'For ten situations, decide between arrow function, method and declaration, and give reasons.', expected: 'Each decision is confirmed by a short piece of code.' },
  ],
  quiz: [
    { question: 'What does [1, 2].map((n) => { n * 2 }) return?', options: ['[2, 4]', '[undefined, undefined]', '[1, 2]', 'An error'], answer: 1, explanation: 'With braces, the function needs an explicit return.' },
    { question: 'Where does an arrow function get its this from?', options: ['From the caller', 'From bind()', 'From the surrounding code', 'Always from window'], answer: 2, explanation: 'It is found lexically, where the function was written.' },
    { question: 'What happens with "new" and an arrow function?', options: ['It creates an object', 'A TypeError is thrown', 'It returns undefined', 'It creates a class'], answer: 1, explanation: 'Arrow functions cannot be constructors.' },
  ],
  diagrams: [],
};
