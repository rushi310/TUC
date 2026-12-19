import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'classes',
  title: 'Classes',
  level: 'intermediate',
  minutes: 35,
  summary: 'Creating objects from a common plan: constructor, fields, private members, getters, static members, inheritance and the typical problem with this.',

  definition: [
    'A class is a plan for objects. It describes which data they have and what they can do. With `new` you create an object, called an instance.',
    'Classes are a clearer notation for prototypes: methods are placed on the prototype, and data on the instance.',
  ],
  why: [
    'If many objects have the same structure and behaviour, the plan is written once.',
    'Private fields protect the internal state, so it can only be changed by methods that check the rules.',
  ],
  internals: [
    'A class is a function that can be called only with `new`. Its body always runs in strict mode. Declarations have a temporal dead zone, like `let`.',
    'Fields such as `count = 0` are set on each instance before the body of the constructor runs. In subclasses this happens directly after `super()`.',
    'In a subclass, `this` does not exist until `super()` has been called.',
    'Names with `#` are really private. Access from outside is a SyntaxError or TypeError, not only a convention. `#x in obj` checks whether an object has the field.',
    'A static member belongs to the class itself: `User.create()`. Static blocks run once when the class is defined.',
    'Methods are not enumerable, so they do not appear in `Object.keys` or JSON. Getters are not included in JSON either.',
  ],
  syntax: [
    {
      title: 'All parts of a class',
      level: 'beginner',
      language: 'javascript',
      code: `class Account {
  static #count = 0;                       // private, belongs to the class
  static get count() { return Account.#count; }

  currency = 'INR';                        // public field
  #balance = 0;                            // private field

  constructor(owner) {
    this.owner = owner;
    Account.#count++;
  }
  get balance() { return this.#balance; }  // read like a property
  deposit(amount) {                        // method
    this.#check(amount);
    this.#balance += amount;
    return this;                           // allows chains
  }
  #check(amount) {                         // private method
    if (!(amount > 0)) throw new RangeError('amount must be positive');
  }
}

class SavingsAccount extends Account {
  constructor(owner, rate) {
    super(owner);                          // before using this
    this.rate = rate;
  }
}`,
    },
  ],
  examples: [
    {
      title: 'A class for courses',
      level: 'beginner',
      language: 'javascript',
      filename: 'course.js',
      code: `class Course {
  students = [];

  constructor(title, seats) {
    this.title = title;
    this.seats = seats;
  }
  get free() {
    return this.seats - this.students.length;
  }
  enrol(name) {
    if (this.free === 0) return false;
    this.students.push(name);
    return true;
  }
}

const css = new Course('CSS', 2);
const java = new Course('Java', 30);

console.log(css.enrol('Asha'), css.enrol('Ravi'), css.enrol('Meera'));
console.log(css.title, css.free, css.students);
console.log(java.free, java instanceof Course, typeof Course);

try {
  Course('HTML', 1);
} catch (error) {
  console.log(error.message);
}`,
      output: `true true false
CSS 0 [ 'Asha', 'Ravi' ]
30 true function
Class constructor Course cannot be invoked without 'new'`,
      runnable: true,
      steps: [
        '`new Course(…)` creates an object and runs the constructor.',
        'The field `students = []` creates a new array for each instance, so the courses do not share it.',
        '`free` is a getter. It is read without brackets and always calculates the current value.',
        'The third student does not get a seat, because the method checks the rule.',
        'A class must be called with `new`.',
      ],
    },
    {
      title: 'Private state and inheritance',
      level: 'intermediate',
      language: 'javascript',
      filename: 'account.js',
      code: `class Account {
  #balance = 0;
  constructor(owner) { this.owner = owner; }
  get balance() { return this.#balance; }

  deposit(amount) {
    if (!Number.isFinite(amount) || amount <= 0) throw new RangeError('invalid amount');
    this.#balance += amount;
    return this;
  }
  withdraw(amount) {
    if (amount > this.limit()) throw new Error('not enough money');
    this.#balance -= amount;
    return this;
  }
  limit() { return this.#balance; }
}

class CreditAccount extends Account {
  constructor(owner, credit) {
    super(owner);
    this.credit = credit;
  }
  limit() { return super.limit() + this.credit; }
}

const simple = new Account('Asha').deposit(500);
const credit = new CreditAccount('Ravi', 1000).deposit(500);

for (const account of [simple, credit]) {
  try {
    console.log(account.owner, account.withdraw(800).balance);
  } catch (error) {
    console.log(account.owner, error.message);
  }
}

simple.balance = 1_000_000;                  // no setter: ignored here
console.log(simple.balance, JSON.stringify(simple));`,
      output: `Asha not enough money
Ravi -300
500 {"owner":"Asha"}`,
      runnable: true,
      steps: [
        'The balance can be changed only by `deposit` and `withdraw`.',
        '`CreditAccount` takes over everything and overrides only `limit`.',
        '`withdraw` calls `this.limit()` and reaches the version of the subclass. That is polymorphism.',
        'Assigning to a getter without a setter is ignored here. In strict mode it throws a TypeError.',
        'Private fields do not appear in JSON.',
      ],
    },
    {
      title: 'Losing this, static factories and iteration',
      level: 'advanced',
      language: 'javascript',
      filename: 'advanced.js',
      code: `class Timer {
  ticks = 0;
  tick() { this.ticks++; }
  tickBound = () => { this.ticks++; };
}
const timer = new Timer();
const { tick, tickBound } = timer;
try { tick(); } catch (error) { console.log(error.constructor.name); }
tickBound();
console.log('ticks:', timer.ticks, '| own function per instance:', Object.hasOwn(timer, 'tickBound'), Object.hasOwn(timer, 'tick'));

class Money {
  #cents;
  constructor(cents) {
    if (!Number.isInteger(cents)) throw new TypeError('cents must be an integer');
    this.#cents = cents;
    Object.freeze(this);
  }
  static fromRupees(value) { return new Money(Math.round(value * 100)); }
  plus(other) { return new Money(this.#cents + other.#cents); }
  equals(other) { return #cents in other && this.#cents === other.#cents; }
  toJSON() { return this.#cents / 100; }
  [Symbol.toPrimitive](hint) { return hint === 'string' ? '₹' + (this.#cents / 100).toFixed(2) : this.#cents; }
}
const sum = Money.fromRupees(0.1).plus(Money.fromRupees(0.2));
console.log(\`\${sum}\`, sum.equals(Money.fromRupees(0.3)), sum.equals({}), JSON.stringify({ sum }));

class Playlist {
  #songs = ['A', 'B', 'C'];
  *[Symbol.iterator]() { yield* this.#songs; }
}
console.log([...new Playlist()]);

class Base { constructor() { this.init(); } init() {} }
class Child extends Base { value = 'set'; init() { console.log('in init:', this.value); } }
console.log('after:', new Child().value);`,
      output: `TypeError
ticks: 1 | own function per instance: true false
₹0.30 true false {"sum":0.3}
[ 'A', 'B', 'C' ]
in init: undefined
after: set`,
      runnable: true,
      steps: [
        'A method taken out of its object loses `this`. A field with an arrow function keeps it, but exists once per instance.',
        '`Money` is unchangeable. `plus` returns a new object, and the amounts are whole paise, so 0.1 + 0.2 is correct.',
        'A static method such as `fromRupees` is a constructor with a name.',
        '`#cents in other` checks safely whether the other object is a `Money`.',
        'With `Symbol.iterator`, instances can be used in `for...of` and with spread.',
        'Last, a trap: the base constructor calls an overridden method before the fields of the subclass exist.',
      ],
    },
  ],
  lineByLine: [
    { code: '#balance = 0;', note: 'A private field. It must be declared in the class.' },
    { code: 'get balance()', note: 'Read as `account.balance`, without brackets.' },
    { code: 'super(owner)', note: 'Runs the constructor of the parent class. Compulsory before `this`.' },
    { code: 'static fromRupees(value)', note: 'Called on the class: `Money.fromRupees(5)`.' },
  ],
  realWorld: [
    'Components and services in Angular are classes. Dependency injection creates the instances.',
    'Your own error types are small classes that extend `Error`.',
    'TypeScript adds `private`, `protected` and `readonly`. They exist only while compiling, whereas `#` also holds at run time.',
  ],
  mistakes: [
    { mistake: 'Passing a method as a callback: `button.addEventListener("click", this.save)`.', fix: 'Write `() => this.save()`.' },
    { mistake: 'Using `this` before `super()`.', fix: 'Call `super()` first.' },
    { mistake: 'Marking private data with `_` only.', fix: 'Use `#`.' },
    { mistake: 'A class with only static methods.', fix: 'Use a module with functions.' },
    { mistake: 'Calling overridable methods in the constructor.', fix: 'Fields of the subclass are missing at this time. Use a separate step.' },
  ],
  bestPractices: [
    'Give a class one task.',
    'Keep fields private, and offer methods.',
    'Keep constructors simple, without network requests.',
    'Use plain objects for pure data.',
    'Inherit rarely and over few levels.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a class, and what is an instance?', answer: 'A class is the plan that describes data and methods. An instance is a concrete object created from it with `new`. Each instance has its own data, but all share the methods of the class.' },
    { level: 'beginner', question: 'What is the constructor for?', answer: 'It is a special method that runs when an object is created with `new`. It receives the arguments and sets the initial values on `this`. A class can have only one. If it is missing, an empty one is used.' },
    { level: 'intermediate', question: 'Are JavaScript classes only syntactic sugar for prototypes?', answer: 'For the most part. Methods are placed on the prototype, and `extends` links prototypes. But there are differences: classes cannot be called without `new`, always use strict mode, have a temporal dead zone, offer real private `#` fields, and can extend built-in types such as `Error` and `Array` properly.' },
    { level: 'intermediate', question: 'What is the difference between #private and TypeScript\'s private?', answer: '`#name` is part of JavaScript and is enforced at run time. `private name` is only checked by the TypeScript compiler; in the finished program it is a normal property that appears in JSON and can be read with `obj["name"]`. `protected` exists only in TypeScript.' },
    { level: 'advanced', question: 'In which order do fields and constructors run in a subclass?', answer: 'The subclass constructor starts and calls `super()`. There the fields of the base class are set, and then its constructor body runs. After returning, the fields of the subclass are set, and then the rest of its constructor runs. So a method called in the base constructor and overridden in the subclass still sees `undefined` for subclass fields.' },
    { level: 'scenario', question: 'A class instance is saved in localStorage and loaded again. Afterwards its methods are missing. Why, and what do you do?', answer: 'JSON contains only data. After `JSON.parse` you have a plain object without the prototype, and private fields were never stored. Give the class `toJSON()` and a static method such as `fromJSON(data)`, which checks the data and calls the constructor. Also store a version number, so that old formats can be converted.' },
    { level: 'production', question: 'When do you use classes, and when plain functions and objects?', answer: 'Classes suit objects that combine state with rules and live for some time: connections, services, money values. For data from an API, plain objects with types are better, since they can be copied, compared and sent easily. Functions suit calculations without state. Mixing both is normal. Follow the framework: Angular expects classes for components and services, and React functions.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Book and library', task: 'Write classes for books and a library with adding, lending and returning.', expected: 'A lent book cannot be lent again.' },
    { level: 'intermediate', title: 'Temperature', task: 'Write a class with getters and setters for Celsius and Fahrenheit and one private field.', expected: 'Values below absolute zero throw a RangeError.' },
    { level: 'advanced', title: 'Observable store', task: 'Write a `Store` class with private state, `update(fn)` and `subscribe(fn)`.', expected: 'The state cannot be changed from outside, and unsubscribing during a notification is safe.' },
  ],
  quiz: [
    { question: 'What must a subclass constructor do before using this?', options: ['Return an object', 'Call super()', 'Call new', 'Nothing'], answer: 1, explanation: 'The base class creates the object.' },
    { question: 'Where are the methods of a class stored?', options: ['On each instance', 'On the prototype', 'In a Map', 'On window'], answer: 1, explanation: 'All instances share them through the prototype chain.' },
    { question: 'How do you call "static create()" of a class User?', options: ['new User().create()', 'User.create()', 'User.prototype.create()', 'create()'], answer: 1, explanation: 'Static members belong to the class itself.' },
  ],
  diagrams: [],
};
