import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'this-keyword',
  title: 'this Keyword',
  level: 'intermediate',
  minutes: 35,
  summary: 'What this refers to in each kind of call, the order of the rules, and how methods lose their this when you pass them on.',

  definition: [
    '`this` is a special name inside a function. It refers to the object on which the function is working.',
    'For normal functions, it is decided anew at every call, by the way the function is called. For arrow functions, it comes from the surrounding code.',
  ],
  why: [
    'One method can serve many objects. `asha.greet()` and `ravi.greet()` use the same code but different data.',
    'Wrong assumptions about `this` cause the well-known error "Cannot read properties of undefined".',
  ],
  internals: [
    'Four rules, from strongest to weakest: with `new`, it is the new object. With `call`, `apply` or `bind`, it is the given object. With a call as a method, `obj.f()`, it is the object before the dot. In a plain call, `f()`, it is `undefined` in strict mode and the global object otherwise.',
    'Only the last step before the brackets counts. In `a.b.c()`, `this` is `a.b`.',
    'When a method is stored in a variable or passed as a callback, the connection to the object is lost. It is then called as a plain function.',
    'Arrow functions have no `this`. The rules above do not apply to them.',
    'In DOM listeners, `this` in a normal function is the element to which the listener is attached, the same as `event.currentTarget`.',
    'At the top level, `this` is `window` in a classic script, `undefined` in an ES module and `module.exports` in a CommonJS file.',
  ],
  syntax: [
    {
      title: 'The rules',
      level: 'beginner',
      language: 'javascript',
      code: `function show() { return this; }
const user = { name: 'Asha', show };

user.show();                 // user: the object before the dot
show();                      // undefined in strict mode, otherwise globalThis
show.call({ name: 'Ravi' }); // the given object
new show();                  // a new, empty object

const bound = show.bind(user);
bound();                     // always user

class Counter {
  count = 0;
  increment() { this.count++; }          // depends on the call
  safeIncrement = () => { this.count++; };  // always this object
}`,
    },
  ],
  examples: [
    {
      title: 'One method, two objects',
      level: 'beginner',
      language: 'javascript',
      filename: 'method.js',
      code: `function greet() {
  return 'Hello, I am ' + this.name;
}

const asha = { name: 'Asha', greet };
const ravi = { name: 'Ravi', greet };

console.log(asha.greet());
console.log(ravi.greet());

const team = { name: 'Team', leader: asha };
console.log(team.leader.greet());`,
      output: `Hello, I am Asha
Hello, I am Ravi
Hello, I am Asha`,
      runnable: true,
      steps: [
        'The function exists only once. Both objects refer to it.',
        'In each call, the object before the dot becomes `this`.',
        'In the last call, `leader` stands directly before the method, so `team` does not matter.',
      ],
    },
    {
      title: 'How this gets lost',
      level: 'intermediate',
      language: 'javascript',
      filename: 'lost.js',
      code: `'use strict';

class Cart {
  items = ['pen'];
  count() {
    return this.items.length;
  }
}

const cart = new Cart();
console.log('direct:', cart.count());

const count = cart.count;
const run = (callback) => {
  try {
    return callback();
  } catch (error) {
    return error.message;
  }
};

console.log('passed on:', run(count));
console.log('bind:', run(cart.count.bind(cart)));
console.log('arrow:', run(() => cart.count()));

// In array methods the same problem occurs
const shop = {
  tax: 0.5,
  withTax(prices) {
    return prices.map((p) => p * (1 + this.tax));
  },
};
console.log(shop.withTax([100, 200]));`,
      output: `direct: 1
passed on: Cannot read properties of undefined (reading 'items')
bind: 1
arrow: 1
[ 150, 300 ]`,
      runnable: true,
      steps: [
        '`cart.count` without brackets gives only the function. The object is no longer part of it.',
        'In `run` it is called as `callback()`, a plain call. In strict mode, `this` is then `undefined`.',
        '`bind` creates a new function with a fixed `this`.',
        'The arrow function keeps the normal method call and is often the simplest solution.',
        'In `withTax`, the arrow function inside `map` uses the `this` of the method.',
      ],
    },
    {
      title: 'The order of the rules',
      level: 'advanced',
      language: 'javascript',
      filename: 'precedence.js',
      code: `'use strict';

function Point(x) {
  this.x = x;
}
const target = { label: 'target' };
const BoundPoint = Point.bind(target);

BoundPoint(5);
console.log(target);

const point = new BoundPoint(7);
console.log(point.x, target.x, point instanceof Point);

const a = { name: 'a', who() { return this?.name; } };
const b = { name: 'b' };
console.log(a.who(), a.who.call(b), a.who.bind(b).call(a));

console.log((a.who)(), (0, a.who)());
b.who = a.who;
console.log(b.who());

const { who } = a;
console.log(who());`,
      output: `{ label: 'target', x: 5 }
7 5 true
a b b
a undefined
b
undefined`,
      runnable: true,
      steps: [
        'A bound function uses the fixed object in a normal call.',
        '`new` is stronger than `bind`: it creates a new object, and `target.x` stays 5.',
        'After `bind(b)`, a later `call(a)` can change nothing.',
        'Brackets around `a.who` do not matter. The comma expression gives only the function, so `this` is lost.',
        'Destructuring a method out of an object also loses the object.',
      ],
    },
  ],
  lineByLine: [
    { code: 'cart.count()', note: 'A method call: `this` is `cart`.' },
    { code: 'cart.count', note: 'Only the function, without its object.' },
    { code: 'cart.count.bind(cart)', note: 'A new function that always uses `cart`.' },
    { code: '() => cart.count()', note: 'A wrapper that makes the proper method call later.' },
  ],
  realWorld: [
    'In Angular templates, `(click)="save()"` calls the method on the component, so `this` is right. With `someObservable.subscribe(this.save)`, it is lost.',
    'Express controllers written as classes need `bind` or arrow functions: `router.get("/", controller.list)` loses `this`.',
    'Functional code with closures and modules avoids `this` entirely. Both styles are common.',
  ],
  mistakes: [
    { mistake: 'Passing `this.save` as a callback.', fix: 'Write `() => this.save()`.' },
    { mistake: 'A normal `function` inside a method that uses `this`.', fix: 'Use an arrow function.' },
    { mistake: 'Arrow functions as object methods.', fix: 'Use the short method form.' },
    { mistake: 'Believing that `this` refers to the function itself or its scope.', fix: 'Look at how it is called.' },
    { mistake: 'Calling `bind` in `removeEventListener`.', fix: 'Each `bind` creates a new function. Store it once.' },
  ],
  bestPractices: [
    'Use methods with a normal call, and arrow functions for callbacks.',
    'Use TypeScript with `noImplicitThis`.',
    'Use `event.currentTarget` in DOM handlers instead of `this`.',
    'Do not mix objects that use `this` with destructured methods.',
    'If `this` adds nothing, write a plain function with parameters.',
  ],
  interview: [
    { level: 'beginner', question: 'What does this mean in JavaScript?', answer: 'It refers to the object for which a function is running. In a method call such as `user.greet()` it is the object before the dot. For normal functions it depends on the call, not on where the function was defined.' },
    { level: 'beginner', question: 'What is this in a plain function call?', answer: 'In strict mode, which includes ES modules and classes, it is `undefined`. In older sloppy code it is the global object, `window` in the browser. That can hide mistakes, because properties are then created on `window`.' },
    { level: 'intermediate', question: 'In which order are the binding rules of this applied?', answer: 'First `new`, which gives the new object. Then explicit binding with `call`, `apply` or `bind`. Then the method call with the object before the dot. Last comes the default: `undefined` or the global object. Arrow functions are outside these rules and use the `this` around them.' },
    { level: 'intermediate', question: 'Why does a method lose this when it is passed as a callback?', answer: 'You pass only the function, not its object. The receiver calls it as `callback()`, so the default rule applies. Wrap it in an arrow function, use `bind`, or define the method as an arrow function in a class field.' },
    { level: 'advanced', question: 'What is this inside a nested normal function of a method?', answer: 'It follows its own call, so it is not the object of the outer method. In strict mode a plain call gives `undefined`. Older code uses `const self = this` or a `thisArg` parameter, as in `array.map(fn, thisArg)`. An arrow function solves it, as it has no own `this`.' },
    { level: 'scenario', question: 'An Express controller class works in tests, but the route reports "Cannot read properties of undefined (reading \'service\')". Why?', answer: 'The route was registered with `router.get("/", controller.list)`. Express calls the function without the object, so `this` is `undefined`. In the tests it was called as `controller.list()`. Register `(req, res, next) => controller.list(req, res, next)`, bind the methods in the constructor, or use arrow fields. Add a test that goes through the router.' },
    { level: 'production', question: 'Would you use classes with this, or closures, for a shared library?', answer: 'Both work. Classes are familiar, share methods on the prototype, and suit many objects and TypeScript interfaces. But users may pass methods on and lose `this`. Functions that return objects with closures have no such problem and truly private data, at the cost of one set of functions per object. For a small public API that people destructure, closures are more robust. For thousands of objects, classes save memory. Document the choice, and test passing methods on.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Predict this', task: 'State for ten calls what `this` is, then check.', expected: 'For each one you name the rule that applies.' },
    { level: 'intermediate', title: 'Repair the component', task: 'A class passes three methods on as callbacks and fails. Repair each in a different way.', expected: 'Arrow wrapper, `bind` and class field are all used and compared.' },
    { level: 'advanced', title: 'Auto-bind', task: 'Write a helper that binds all methods of an object to it.', expected: 'Destructured methods work, and the constructor is left out.' },
  ],
  quiz: [
    { question: 'What is this in a.b.c()?', options: ['a', 'a.b', 'c', 'undefined'], answer: 1, explanation: 'Only the object directly before the last dot counts.' },
    { question: 'Which rule is the strongest?', options: ['Method call', 'bind', 'new', 'Default'], answer: 2, explanation: 'new even overrides a bound this.' },
    { question: 'What happens to this with "const { save } = service; save();" in strict mode?', options: ['It is service', 'It is undefined', 'It is window', 'It is save'], answer: 1, explanation: 'The function is called without an object.' },
  ],
  diagrams: [],
};
