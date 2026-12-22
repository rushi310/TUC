import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'prototype-inheritance',
  title: 'Prototype Inheritance',
  level: 'intermediate',
  minutes: 30,
  summary: 'Building one kind of object on another, overriding methods and calling the original, and when composition is the better choice.',

  definition: [
    'Prototype inheritance means that an object takes over properties and methods from another object through the prototype chain.',
    'Nothing is copied. The methods stay in one place and are found by following the links.',
  ],
  why: [
    'Several kinds of objects often share behaviour. A student and a teacher are both users who can log in.',
    'The shared part is written once and can be extended or replaced for each kind.',
  ],
  internals: [
    'To let `Student` inherit from `User`, the prototype of `Student.prototype` must be `User.prototype`. `class Student extends User` does exactly that.',
    '`extends` also links the constructors themselves, so static methods are inherited too.',
    'Overriding means placing a method with the same name further down the chain. The search finds it first.',
    '`super.method()` looks in the prototype of the object in which the method was defined, and calls the method found there with the current `this`.',
    '`instanceof` checks whether `F.prototype` is somewhere in the chain. Objects from another frame or realm therefore fail, which is why `Array.isArray` exists.',
    'JavaScript has single inheritance: one prototype per object. Several sources are combined by mixins, which copy methods.',
  ],
  syntax: [
    {
      title: 'Three ways to inherit',
      level: 'beginner',
      language: 'javascript',
      code: `// 1. Object from object
const base = { hello() { return 'Hi ' + this.name; } };
const asha = Object.create(base, { name: { value: 'Asha', enumerable: true } });

// 2. Constructor functions (older code)
function User(name) { this.name = name; }
User.prototype.hello = function () { return 'Hi ' + this.name; };
function Student(name, course) {
  User.call(this, name);                                   // set the fields of User
  this.course = course;
}
Object.setPrototypeOf(Student.prototype, User.prototype);  // link the prototypes

// 3. Classes (today)
class Person { constructor(name) { this.name = name; } }
class Teacher extends Person {
  constructor(name, subject) { super(name); this.subject = subject; }
}`,
    },
  ],
  examples: [
    {
      title: 'Inheriting and overriding',
      level: 'beginner',
      language: 'javascript',
      filename: 'override.js',
      code: `const user = {
  name: 'User',
  role() { return 'can read'; },
  describe() { return this.name + ' ' + this.role(); },
};

const editor = Object.create(user);
editor.name = 'Asha';
editor.role = function () { return 'can read and write'; };

console.log(user.describe());
console.log(editor.describe());

user.role = () => 'can only look';
console.log(user.describe());
console.log(editor.describe());

const guest = Object.create(user);
console.log(guest.describe());`,
      output: `User can read
Asha can read and write
User can only look
Asha can read and write
User can only look`,
      runnable: true,
      steps: [
        '`editor` takes `describe` from `user`.',
        'In `describe`, `this.role()` is looked up starting from `editor`, so its own version is found.',
        'A later change in `user` is visible for all objects that inherit from it and have no version of their own.',
        '`guest` has nothing of its own and sees everything from `user`.',
      ],
    },
    {
      title: 'The old and the new notation compared',
      level: 'intermediate',
      language: 'javascript',
      filename: 'compare.js',
      code: `function User(name) { this.name = name; }
User.prototype.hello = function () { return 'Hi, ' + this.name; };

function Student(name, course) {
  User.call(this, name);
  this.course = course;
}
Student.prototype = Object.create(User.prototype, {
  constructor: { value: Student, writable: true, configurable: true },
});
Student.prototype.hello = function () {
  return User.prototype.hello.call(this) + ' from ' + this.course;
};

class Person {
  static count = 0;
  static create(...args) { this.count++; return new this(...args); }
  constructor(name) { this.name = name; }
  hello() { return 'Hi, ' + this.name; }
}
class Learner extends Person {
  constructor(name, course) { super(name); this.course = course; }
  hello() { return super.hello() + ' from ' + this.course; }
}

const a = new Student('Asha', 'CSS');
const b = Learner.create('Ravi', 'Java');
console.log(a.hello(), '|', b.hello());
console.log(a instanceof User, b instanceof Person, b.constructor.name);

const chain = (object) => {
  const names = [];
  for (let p = Object.getPrototypeOf(object); p; p = Object.getPrototypeOf(p)) names.push(p.constructor.name);
  return names.join(' → ');
};
console.log(chain(a));
console.log(chain(b));
console.log(Object.getPrototypeOf(Learner) === Person, Object.getPrototypeOf(Student) === User);`,
      output: `Hi, Asha from CSS | Hi, Ravi from Java
true true Learner
Student → User → Object
Learner → Person → Object
true false`,
      runnable: true,
      steps: [
        'The old way needs three steps: call the parent constructor, link the prototypes, restore `constructor`.',
        'Classes do the same with `extends` and `super`.',
        'The chains of both objects have the same form.',
        'The last line shows a difference: only with `extends` is the class itself linked, so `Learner.create` is inherited.',
      ],
    },
    {
      title: 'Composition and mixins',
      level: 'advanced',
      language: 'javascript',
      filename: 'composition.js',
      code: `// Inheritance gets stuck: who inherits what?
// Video: playable, downloadable. Live stream: only playable. PDF: only downloadable.

const playable = (state) => ({
  play: () => { state.playing = true; return state.title + ' is playing'; },
});
const downloadable = (state) => ({
  download: () => 'downloading ' + state.title,
});

const createVideo = (title) => {
  const state = { title, playing: false };
  return { ...playable(state), ...downloadable(state), get playing() { return state.playing; } };
};
const createPdf = (title) => downloadable({ title });

const video = createVideo('CSS Grid');
console.log(video.play(), '|', video.download(), '|', video.playing);
console.log(Object.keys(createPdf('Notes')));

// Mixin: a function that extends any class
const Timestamped = (Base) => class extends Base {
  created = new Date(0).toISOString().slice(0, 10);
};
const Serializable = (Base) => class extends Base {
  serialize() { return JSON.stringify(this); }
};
class Note { constructor(text) { this.text = text; } }
class StoredNote extends Serializable(Timestamped(Note)) {}

const note = new StoredNote('Learn prototypes');
console.log(note.serialize());
console.log(note instanceof Note);

// Why "extends" can be fragile
class List extends Array {
  sum() { return this.reduce((a, b) => a + b, 0); }
}
const list = List.from([1, 2, 3]);
console.log(list.sum(), list.filter((x) => x > 1) instanceof List);`,
      output: `CSS Grid is playing | downloading CSS Grid | true
[ 'download' ]
{"text":"Learn prototypes","created":"1970-01-01"}
true
6 true`,
      runnable: true,
      steps: [
        'With composition, an object consists of abilities: it has what it needs, and nothing else.',
        'A mixin is a function that receives a class and returns an extended one. Several can be connected.',
        'A base class for "playable and downloadable" would force the PDF to have `play`.',
        'Inheriting from `Array` works, but the result of `filter` is again a `List`, which surprises many. A class with an internal array is easier to control.',
      ],
    },
  ],
  lineByLine: [
    { code: 'User.call(this, name)', note: 'Runs the parent constructor for the same object.' },
    { code: 'Object.create(User.prototype)', note: 'Not `new User()`, which would run the constructor unnecessarily.' },
    { code: 'super.hello()', note: 'Calls the method of the parent with the current `this`.' },
    { code: '(Base) => class extends Base { … }', note: 'The form of a mixin.' },
  ],
  realWorld: [
    'DOM elements form a long chain: HTMLButtonElement → HTMLElement → Element → Node → EventTarget.',
    'Your own errors inherit from `Error`, and web components from `HTMLElement`.',
    'Angular and React prefer composition: services, directives and hooks instead of component base classes.',
  ],
  mistakes: [
    { mistake: 'Writing `Student.prototype = User.prototype`.', fix: 'Then both share the same object, and changes affect `User`. Use `Object.create`.' },
    { mistake: 'Forgetting the parent constructor.', fix: 'Call `super(…)` or `User.call(this, …)`.' },
    { mistake: 'Inheriting only to reuse two functions.', fix: 'Use a normal function or composition.' },
    { mistake: 'Hierarchies with four or more levels.', fix: 'Make them flatter. Two levels are usually enough.' },
    { mistake: 'Overriding a method with a different meaning.', fix: 'A subclass must be usable wherever the parent is expected.' },
  ],
  bestPractices: [
    'Ask: "Is it a …?" for inheritance and "Does it have a …?" for composition.',
    'Prefer composition.',
    'Use `class` and `extends` instead of the old notation.',
    'Document which methods may be overridden.',
    'Inherit from built-in classes only for `Error` and `HTMLElement`.',
  ],
  interview: [
    { level: 'beginner', question: 'How does inheritance work in JavaScript?', answer: 'Through the prototype chain. An object is linked to another object and can use its properties and methods as if they were its own. Classes with `extends` create such links. Nothing is copied.' },
    { level: 'beginner', question: 'What does Object.create() do?', answer: 'It creates a new object whose prototype is the object you pass. `Object.create(animal)` gives an empty object that inherits from `animal`. `Object.create(null)` gives an object with no prototype at all.' },
    { level: 'intermediate', question: 'What is the difference between classical and prototypal inheritance?', answer: 'In languages such as Java, classes are blueprints and objects are created from them with a fixed structure. In JavaScript, objects inherit directly from other objects, and the links exist at run time and can even be changed. `class` in JavaScript looks like the first but works like the second.' },
    { level: 'intermediate', question: 'How does instanceof work, and where does it fail?', answer: '`obj instanceof F` checks whether `F.prototype` occurs in the prototype chain of `obj`. It fails for objects from other iframes, or if a package is installed in two versions, because the classes are then different objects. Primitives always give false. `Symbol.hasInstance` can change the behaviour.' },
    { level: 'advanced', question: 'How does super find the right method?', answer: 'Each method in a class or object literal remembers the object in which it was defined, its home object. `super.x` starts the search in the prototype of this home object, not in that of `this`. So it works over several levels without endless loops. If you copy a method to another object, `super` still refers to the old place.' },
    { level: 'scenario', question: 'A base component class has grown to 1500 lines, and each change breaks some subclass. How do you resolve this?', answer: 'This is the fragile base class problem. Group the functions by task: loading data, form state, logging. Move each into a service or a function that components use by composition. Start with the part that has the fewest dependencies, keep the base class working as a thin shell, and convert the subclasses one at a time, with tests. At the end, delete the class.' },
    { level: 'production', question: 'instanceof checks for your own error class suddenly fail in production, but not locally. What can be the reason?', answer: 'The class probably exists twice: two versions of the package in `node_modules`, or once as ESM and once as CommonJS, or in two bundles. Check with `npm ls`. The error may also have lost its class when it was sent as JSON or through a worker. Use a stable property such as `error.code` or `error.name` for decisions, and make the package a peer dependency so that only one copy exists.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Shapes', task: 'Create a base object `shape` and let a circle and a square inherit from it.', expected: 'Both use the same `describe()`, which calls their own `area()`.' },
    { level: 'intermediate', title: 'Old to new', task: 'Convert a three-level hierarchy of constructor functions to classes.', expected: 'All tests pass before and after, including `instanceof`.' },
    { level: 'advanced', title: 'From inheritance to composition', task: 'Replace a class hierarchy for notifications (mail, SMS, with and without retry) by composition.', expected: 'Each combination is possible without a new class.' },
  ],
  quiz: [
    { question: 'What happens to inherited methods when an object is created?', options: ['They are copied', 'They are found through the prototype', 'They are compiled again', 'They are private'], answer: 1, explanation: 'There is one function, and the chain leads to it.' },
    { question: 'Which prototype does Student.prototype have after "class Student extends User"?', options: ['User', 'User.prototype', 'Object.prototype', 'null'], answer: 1, explanation: 'The class itself is linked to User, and its prototype object to User.prototype.' },
    { question: 'Which question suggests composition?', options: ['Is a student a user?', 'Does a car have an engine?', 'Is a circle a shape?', 'Is a dog an animal?'], answer: 1, explanation: '"Has a" means that one object contains another.' },
  ],
  diagrams: [],
};
