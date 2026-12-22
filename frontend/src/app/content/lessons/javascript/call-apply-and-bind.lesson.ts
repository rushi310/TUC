import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'call-apply-and-bind',
  title: 'Call, Apply and Bind',
  level: 'intermediate',
  minutes: 25,
  summary: 'Setting this yourself: calling with call and apply, fixing it with bind, borrowing methods and preparing arguments.',

  definition: [
    '`call`, `apply` and `bind` are methods that every function has. With them you decide what `this` is.',
    '`call` and `apply` run the function at once. They differ only in how arguments are given: one by one or as an array. `bind` does not run it, but returns a new function with a fixed `this`.',
  ],
  why: [
    'You can use a function for an object to which it does not belong, without copying it.',
    '`bind` gives you a function that can be passed on safely as a callback.',
  ],
  internals: [
    '`fn.call(obj, a, b)` calls `fn` with `this = obj` and the arguments a and b. `fn.apply(obj, [a, b])` does the same with an array.',
    '`bind` creates a new function that stores the target function, the `this` value and any first arguments. It cannot be bound again to another object.',
    'Arguments given to `bind` are placed in front of the later ones. This is called partial application.',
    'In sloppy mode, `null` and `undefined` as `this` are replaced by the global object, and primitives are wrapped in objects. In strict mode the value is passed unchanged.',
    'Arrow functions ignore the first argument of all three.',
    'The spread syntax has replaced most uses of `apply`: `Math.max(...numbers)`.',
  ],
  syntax: [
    {
      title: 'Compared',
      level: 'beginner',
      language: 'javascript',
      code: `function introduce(greeting, mark) {
  return greeting + ', ' + this.name + mark;
}
const user = { name: 'Asha' };

introduce.call(user, 'Hi', '!');        // call: comma-separated
introduce.apply(user, ['Hi', '!']);     // apply: array
const later = introduce.bind(user, 'Hi');
later('?');                             // bind: call it later

Math.max(...[3, 9, 4]);                 // instead of Math.max.apply(null, [3, 9, 4])`,
    },
  ],
  examples: [
    {
      title: 'The three side by side',
      level: 'beginner',
      language: 'javascript',
      filename: 'compare.js',
      code: `function describe(city, country) {
  return \`\${this.name} lives in \${city}, \${country}\`;
}

const asha = { name: 'Asha' };
const ravi = { name: 'Ravi' };

console.log(describe.call(asha, 'Pune', 'India'));
console.log(describe.apply(ravi, ['Delhi', 'India']));

const describeAsha = describe.bind(asha);
console.log(typeof describeAsha);
console.log(describeAsha('Mumbai', 'India'));`,
      output: `Asha lives in Pune, India
Ravi lives in Delhi, India
function
Asha lives in Mumbai, India`,
      runnable: true,
      steps: [
        '`describe` belongs to no object. `call` lends it one.',
        '`apply` is practical if the arguments are already in an array.',
        '`bind` only returns a function. Nothing is printed until it is called.',
        'A memory aid: a for apply and array, c for call and comma.',
      ],
    },
    {
      title: 'Borrowing methods and partial application',
      level: 'intermediate',
      language: 'javascript',
      filename: 'borrow.js',
      code: `const arrayLike = { 0: 'a', 1: 'b', 2: 'c', length: 3 };
console.log(Array.prototype.join.call(arrayLike, '-'));
console.log(Array.from(arrayLike));

// A reliable type name, independent of the object
const typeOf = (value) => Object.prototype.toString.call(value).slice(8, -1);
console.log([[], null, new Date(0), /x/, 5].map(typeOf));

function log(level, module, message) {
  return \`[\${level}] \${module}: \${message}\`;
}
const orderError = log.bind(null, 'ERROR', 'orders');
console.log(orderError('Payment failed'));
console.log(orderError.name, orderError.length);`,
      output: `a-b-c
[ 'a', 'b', 'c' ]
[ 'Array', 'Null', 'Date', 'RegExp', 'Number' ]
[ERROR] orders: Payment failed
bound log 1`,
      runnable: true,
      steps: [
        '`join` needs only indexes and a `length`, so it also works on an array-like object.',
        '`Array.from` is the modern way to make a real array of it.',
        '`Object.prototype.toString` returns texts such as "[object Array]". `slice` cuts out the name.',
        '`log.bind(null, …)` fixes two arguments in advance. `this` is not used, so it is `null`.',
        'The new function reports that it expects one more argument.',
      ],
    },
    {
      title: 'Writing bind yourself',
      level: 'advanced',
      language: 'javascript',
      filename: 'my-bind.js',
      code: `Function.prototype.myBind = function (thisArg, ...preset) {
  const target = this;
  if (typeof target !== 'function') throw new TypeError('not a function');

  return function bound(...args) {
    const asConstructor = new.target !== undefined;
    return asConstructor
      ? Reflect.construct(target, [...preset, ...args], new.target === bound ? target : new.target)
      : Reflect.apply(target, thisArg, [...preset, ...args]);
  };
};

function Course(title, price) {
  this.title = title;
  this.price = price;
}
function label(prefix) {
  return prefix + this.title;
}

const css = new Course('CSS', 999);
console.log(label.myBind(css)('Course: '));
console.log(label.myBind(css).call({ title: 'other' }, '> '));

const HtmlCourse = Course.myBind(null, 'HTML');
const html = new HtmlCourse(499);
console.log(html.title, html.price, html instanceof Course);

delete Function.prototype.myBind;`,
      output: `Course: CSS
> CSS
HTML 499 true`,
      runnable: true,
      steps: [
        'Inside `myBind`, `this` is the function on which it was called.',
        'The returned function remembers the target, the object and the preset arguments in a closure.',
        'A later `call` cannot change `this`, because `thisArg` is always used.',
        '`new.target` shows whether the function was called with `new`. Then a new object is created, and `thisArg` is ignored.',
        'This is an exercise. In real projects, do not extend built-in prototypes.',
      ],
    },
  ],
  lineByLine: [
    { code: 'fn.call(obj, a, b)', note: 'Runs at once with single arguments.' },
    { code: 'fn.apply(obj, [a, b])', note: 'Runs at once with an array.' },
    { code: 'fn.bind(obj, a)', note: 'Returns a function. `a` is always the first argument.' },
    { code: 'Reflect.apply(target, thisArg, args)', note: 'Like `apply`, but works even if the function has its own property named `apply`.' },
  ],
  realWorld: [
    'React class components and Node.js controllers bind their methods in the constructor.',
    'Testing libraries use `apply` to pass a call on to the original function unchanged.',
    'Framework code that calls your function with a special `this`, such as Mongoose hooks, uses `call` internally.',
  ],
  mistakes: [
    { mistake: 'Writing `element.onclick = save.call(this)`.', fix: 'This runs at once. Use `save.bind(this)` or an arrow function.' },
    { mistake: 'Passing an array to `call`.', fix: 'The array becomes the first argument. Use `apply` or spread.' },
    { mistake: 'Calling `bind` on an arrow function to set `this`.', fix: 'It has no effect. Use a normal function.' },
    { mistake: 'Calling `bind` again for every render or loop.', fix: 'Bind once and keep the function.' },
    { mistake: 'Spreading huge arrays into a call.', fix: 'Very long argument lists can exceed the stack. Use `reduce` for the maximum of 200,000 numbers.' },
  ],
  bestPractices: [
    'Prefer arrow functions to `bind` for callbacks.',
    'Prefer spread to `apply`.',
    'Use `Array.from` instead of borrowing array methods.',
    'Use `null` as the first argument if `this` is not used.',
    'Write a small arrow function if it is clearer than partial application.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between call, apply and bind?', answer: 'All three set `this`. `call` runs the function at once with separate arguments, `apply` runs it at once with an array of arguments, and `bind` returns a new function to be called later, with `this` and possibly some arguments fixed.' },
    { level: 'beginner', question: 'When would you use bind?', answer: 'When you pass a method on as a callback and it needs its object: `setTimeout(user.save.bind(user), 100)`. It is also used to fix the first arguments. An arrow function is often a simple alternative.' },
    { level: 'intermediate', question: 'What is method borrowing?', answer: 'Using a method of one object for another one, such as `Array.prototype.slice.call(arguments)`. It works if the object has the properties the method needs. Today `Array.from` or spread usually replaces it, but `Object.prototype.toString.call(value)` is still used for type checks.' },
    { level: 'intermediate', question: 'What is partial application, and how does bind support it?', answer: 'It means fixing some arguments of a function and getting a new function for the rest. `multiply.bind(null, 2)` gives a doubling function. The fixed arguments always come first. If you want to fix a later one, use an arrow function.' },
    { level: 'advanced', question: 'What happens if you bind a function twice, or use new on a bound function?', answer: 'The second `bind` cannot change `this`, because the first result ignores any given `this`. It can add further arguments. With `new`, the bound `this` is ignored and a new object is created, while the preset arguments are kept. `instanceof` with the original function is then true.' },
    { level: 'scenario', question: 'A button handler runs when the page loads instead of on click. What is wrong?', answer: 'The function is called while it is being registered, for example `addEventListener("click", save())` or `save.call(this)`. The listener then receives the return value. Pass a function: `() => this.save()` or `this.save.bind(this)`. The type check in TypeScript would have reported this, as `undefined` is not a listener.' },
    { level: 'production', question: 'How do you write a generic wrapper for functions that does not break their behaviour?', answer: 'Use a normal function with rest parameters, and pass everything on: `function (...args) { return Reflect.apply(fn, this, args); }`. This keeps `this`, the arguments and the return value, including promises. Let errors through, and log them in `finally` or a `catch` that throws again. Copy `name` with `Object.defineProperty`, which helps in stack traces. Measure the cost if it runs very often, and test it with methods, async functions and errors.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Three ways', task: 'Call one function with `call`, `apply` and `bind` for two objects.', expected: 'The same text appears for the same object each time.' },
    { level: 'intermediate', title: 'Logger', task: 'Create from `log(level, module, message)` ready-made functions for info and error per module.', expected: 'Once with `bind` and once with arrow functions.' },
    { level: 'advanced', title: 'Own call and apply', task: 'Write `myCall` without using `call`, `apply`, `bind` or `Reflect`.', expected: 'It leaves no trace on the object, even if it has a property with the same name.' },
  ],
  quiz: [
    { question: 'Which method returns a new function without running the original?', options: ['call', 'apply', 'bind', 'all of them'], answer: 2, explanation: 'call and apply run the function immediately.' },
    { question: 'What does f.bind(a).call(b) use as this?', options: ['a', 'b', 'undefined', 'the global object'], answer: 0, explanation: 'A bound this cannot be changed by a later call.' },
    { question: 'What is the modern form of Math.max.apply(null, list)?', options: ['Math.max(list)', 'Math.max(...list)', 'Math.max.bind(list)', 'list.max()'], answer: 1, explanation: 'Spread passes the items as separate arguments.' },
  ],
  diagrams: [],
};
