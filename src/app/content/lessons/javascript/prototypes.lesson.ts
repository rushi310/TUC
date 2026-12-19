import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'prototypes',
  title: 'Prototypes',
  level: 'intermediate',
  minutes: 30,
  summary: 'The hidden link from each object to another one, how a property is looked up along it, and why methods belong on the prototype.',

  definition: [
    'Every object has a hidden link to another object, its prototype. If a property is not found on the object itself, JavaScript looks for it in the prototype.',
    'The prototype has a prototype too. This forms a chain that ends with `null`.',
  ],
  why: [
    'All arrays share the methods `map`, `push` and `sort`. They exist once, on `Array.prototype`, not in every single array.',
    'Classes are built on prototypes. If you know them, you understand what `class` really does.',
  ],
  internals: [
    'The link is called `[[Prototype]]`. You read it with `Object.getPrototypeOf(obj)`. The old form `obj.__proto__` should not be used.',
    'Reading goes up the chain until the property is found or `null` is reached. Writing creates a property on the object itself and hides ("shadows") the one in the prototype. Setters in the chain are an exception and are called.',
    'Each normal function has a property `prototype`. With `new F()`, this object becomes the prototype of the new object. It is not the prototype of the function itself.',
    '`F.prototype.constructor` points back to `F`. So `obj.constructor` usually tells how an object was created.',
    '`this` in a method from the prototype is the object on which the method was called, not the prototype.',
    'Engines remember where a property was found (inline caches). Changing the prototype of existing objects with `Object.setPrototypeOf` makes this useless and is slow.',
  ],
  syntax: [
    {
      title: 'Reading and creating the link',
      level: 'beginner',
      language: 'javascript',
      code: `const animal = { eat() { return 'eats'; } };
const dog = Object.create(animal);        // dog → animal → Object.prototype → null
dog.name = 'Rex';

dog.eat();                                // found in the prototype
Object.getPrototypeOf(dog) === animal;    // true
animal.isPrototypeOf(dog);                // true

Object.hasOwn(dog, 'name');               // true: own property
Object.hasOwn(dog, 'eat');                // false: inherited
'eat' in dog;                             // true: own or inherited

function User(name) { this.name = name; }
User.prototype.greet = function () { return 'Hi, ' + this.name; };
new User('Asha').greet();`,
    },
  ],
  examples: [
    {
      title: 'Following the chain',
      level: 'beginner',
      language: 'javascript',
      filename: 'chain.js',
      code: `const course = {
  currency: 'INR',
  describe() { return this.title + ' in ' + this.currency; },
};
const css = Object.create(course);
css.title = 'CSS';

console.log(css.describe());
console.log(Object.keys(css), Object.hasOwn(css, 'currency'), 'currency' in css);

css.currency = 'EUR';                 // creates an own property
console.log(css.describe(), '|', course.currency);

delete css.currency;                  // the inherited one is visible again
console.log(css.currency);

console.log(Object.getPrototypeOf(css) === course);
console.log(Object.getPrototypeOf([]) === Array.prototype);
console.log(Object.getPrototypeOf(Object.prototype));`,
      output: `CSS in INR
[ 'title' ] false true
CSS in EUR | INR
INR
true
true
null`,
      runnable: true,
      steps: [
        '`css` has only `title` of its own. `describe` and `currency` come from the prototype.',
        'In `describe`, `this` is `css`, because the call was `css.describe()`.',
        'An assignment does not change the prototype. It creates an own property that hides the inherited one.',
        'After `delete`, the inherited value is visible again.',
        'The chain ends at `Object.prototype`, whose prototype is `null`.',
      ],
    },
    {
      title: 'Constructor functions: how it worked before classes',
      level: 'intermediate',
      language: 'javascript',
      filename: 'constructor.js',
      code: `function Student(name) {
  this.name = name;
  this.marks = [];
}
Student.prototype.add = function (mark) {
  this.marks.push(mark);
  return this;
};

const asha = new Student('Asha');
const ravi = new Student('Ravi');
asha.add(90).add(80);
console.log(asha.marks, ravi.marks);
console.log(asha.add === ravi.add, Object.hasOwn(asha, 'add'));

// What "new" does, written by hand
function create(Constructor, ...args) {
  const object = Object.create(Constructor.prototype);
  const result = Constructor.apply(object, args);
  return typeof result === 'object' && result !== null ? result : object;
}
const meera = create(Student, 'Meera');
console.log(meera instanceof Student, meera.constructor.name);

// The trap: an array on the prototype is shared
function Wrong() {}
Wrong.prototype.items = [];
const a = new Wrong(), b = new Wrong();
a.items.push('x');
console.log(b.items);`,
      output: `[ 90, 80 ] []
true false
true Student
[ 'x' ]`,
      runnable: true,
      steps: [
        'Data that belongs to one object is created in the constructor with `this`.',
        'The method exists once on the prototype, and both students use it.',
        '`create` shows the steps of `new`: make an object with the right prototype, run the constructor, return the object.',
        'The last part shows the typical mistake. `push` changes the shared array, so `b` sees it too.',
      ],
    },
    {
      title: 'Built-in prototypes and pollution',
      level: 'advanced',
      language: 'javascript',
      filename: 'builtin.js',
      code: `// Borrowing a method for something similar to an array
const arrayLike = { 0: 'a', 1: 'b', length: 2 };
console.log(Array.prototype.map.call(arrayLike, (x) => x.toUpperCase()));

// An extension that appears in every for...in loop
Array.prototype.last = function () { return this[this.length - 1]; };
for (const key in ['x']) console.log('key', key);
delete Array.prototype.last;

// Prototype pollution through a careless merge function
function merge(target, source) {
  for (const key of Object.keys(source)) {
    if (typeof source[key] === 'object' && source[key] !== null) {
      target[key] ??= {};
      merge(target[key], source[key]);
    } else target[key] = source[key];
  }
  return target;
}
merge({}, JSON.parse('{"__proto__": {"isAdmin": true}}'));
console.log('every object is admin now:', {}.isAdmin);
delete Object.prototype.isAdmin;

function safeMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    const value = source[key];
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      target[key] = safeMerge(Object.hasOwn(target, key) ? target[key] : {}, value);
    } else target[key] = value;
  }
  return target;
}
console.log(safeMerge({ a: { x: 1 } }, JSON.parse('{"a": {"y": 2}, "__proto__": {"isAdmin": true}}')), {}.isAdmin);

const dictionary = Object.create(null);
console.log('toString' in dictionary, 'toString' in {});`,
      output: `[ 'A', 'B' ]
key 0
key last
every object is admin now: true
{ a: { x: 1, y: 2 } } undefined
false true`,
      runnable: true,
      steps: [
        'Methods of `Array.prototype` work with anything that has indexes and a length.',
        'Extending built-in prototypes affects all code on the page, including libraries.',
        'In the bad `merge`, `target["__proto__"]` returns `Object.prototype`, and the attacker writes into it. From then on every object has `isAdmin`.',
        'The safe version skips the dangerous keys and looks only at own properties.',
        'An object without a prototype has no inherited keys and is suitable as a dictionary. A `Map` is even better.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Object.create(animal)', note: 'Creates an empty object with `animal` as its prototype.' },
    { code: 'Student.prototype.add = …', note: 'One function for all students.' },
    { code: 'Object.hasOwn(obj, key)', note: 'Ignores the chain.' },
    { code: "key === '__proto__'", note: 'Protection in functions that copy foreign data.' },
  ],
  realWorld: [
    'In DevTools, `[[Prototype]]` shows the chain of an object, and so all methods it offers.',
    'Polyfills add missing standard methods to built-in prototypes. This is the only accepted case of extending them.',
    'Several popular npm packages had security holes through prototype pollution, for example older versions of lodash and jQuery.',
  ],
  mistakes: [
    { mistake: 'Confusing `F.prototype` with the prototype of `F`.', fix: '`F.prototype` is for objects created with `new F()`. The prototype of `F` itself is `Function.prototype`.' },
    { mistake: 'Arrays and objects as data on the prototype.', fix: 'Create them in the constructor.' },
    { mistake: 'Arrow functions as prototype methods.', fix: 'They have no `this` of their own. Use normal functions.' },
    { mistake: 'Extending `Array.prototype` in your own project.', fix: 'Write a normal function.' },
    { mistake: 'Using `obj.hasOwnProperty(key)` on foreign data.', fix: 'It may be overwritten. Use `Object.hasOwn`.' },
  ],
  bestPractices: [
    'Use `class` for new code and knowledge of prototypes for understanding.',
    'Put methods on the prototype and data on the object.',
    'Set the prototype when creating an object, not later.',
    'Use `Map` for keys from outside.',
    'Keep merge libraries up to date.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a prototype in JavaScript?', answer: 'It is an object to which another object has a hidden link. If a property is missing on the object, it is looked for in the prototype, and then in its prototype. In this way objects share methods, such as all arrays those of `Array.prototype`.' },
    { level: 'beginner', question: 'What is the prototype chain?', answer: 'It is the sequence of objects connected by prototype links. An array, for example, leads to `Array.prototype`, then `Object.prototype`, and then `null`. The search for a property follows this chain. If nothing is found, the result is `undefined`.' },
    { level: 'intermediate', question: 'What is the difference between __proto__ and prototype?', answer: '`prototype` is a property of functions. It becomes the prototype of objects created with `new`. `__proto__` is an old accessor for the hidden link of any object. So `new User().__proto__ === User.prototype`. In new code use `Object.getPrototypeOf`.' },
    { level: 'intermediate', question: 'Why are methods placed on the prototype and not in the constructor?', answer: 'In the constructor, each object would get its own copy of the function, which costs memory and creation time. On the prototype there is one for all, and `this` refers to the object on which it is called. It can also be overridden in subclasses with `super` access.' },
    { level: 'advanced', question: 'What are the steps of the new operator?', answer: 'It creates an object whose prototype is `F.prototype`. It calls `F` with `this` set to this object and the given arguments. If `F` returns an object, that is the result, otherwise the new object. For classes, the base class creates the object, and subclasses receive it through `super()`. `new.target` says which constructor was called.' },
    { level: 'scenario', question: 'After a security scan, your JSON merge function is marked as "prototype pollution". What does it mean, and how do you fix it?', answer: 'With a key such as `__proto__` or `constructor.prototype`, an attacker can write properties into `Object.prototype`, which then appear in all objects, for example `isAdmin`. Skip these keys, check with `Object.hasOwn`, or replace the function by a maintained library. Validate input with a schema that rejects unknown keys. Write a test with the attack data. In Node, `--disable-proto=delete` is an additional protection.' },
    { level: 'production', question: 'A third-party script on your page changes Array.prototype, and loops break. What do you do?', answer: 'Look for the cause with `Object.keys(Array.prototype)`, which is normally empty. Replace `for...in` over arrays with `for...of`, which is not affected. Ask the provider for a corrected version, or load the script in an iframe with `sandbox`, which has its own built-in objects. Freezing the prototypes is possible but may break other libraries. Check foreign scripts before including them, and pin their version.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Print the chain', task: 'Write a function that prints all prototypes of any value.', expected: 'For an array: Array.prototype, Object.prototype, null.' },
    { level: 'intermediate', title: 'Without class', task: 'Write a `Timer` with a constructor function and three methods on the prototype.', expected: 'Two timers are independent, but share their methods.' },
    { level: 'advanced', title: 'Pollution test', task: 'Write a test that examines any merge function for pollution.', expected: 'It finds the hole in the bad example, and cleans up afterwards.' },
  ],
  quiz: [
    { question: 'What happens when you write a property that exists only in the prototype?', options: ['The prototype is changed', 'An own property is created', 'An error is thrown', 'Nothing'], answer: 1, explanation: 'The new own property hides the inherited one.' },
    { question: 'What stands at the end of every normal prototype chain?', options: ['Object', 'window', 'null', 'undefined'], answer: 2, explanation: 'The prototype of Object.prototype is null.' },
    { question: 'What is the prototype of an object created with new User()?', options: ['User', 'User.prototype', 'Function.prototype', 'Object'], answer: 1, explanation: 'The new operator links the object to this property of the function.' },
  ],
  diagrams: [],
};
