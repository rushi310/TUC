import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'getters-and-setters',
  title: 'Getters and Setters',
  level: 'intermediate',
  minutes: 20,
  summary: 'Functions that look like properties: calculated values, checks while writing, different types for both, and their hidden costs.',

  definition: [
    'A getter is a method that is read like a property: `get total()` is called as `basket.total`.',
    'A setter runs when something is assigned: `set email(value)` with `user.email = "…"`. Together they are called accessors.',
  ],
  why: [
    'A calculated value never gets out of step, since it is calculated anew when read.',
    'A field can later be turned into an accessor with a check, without changing the code that uses it.',
  ],
  internals: [
    'A getter without a setter is automatically `readonly` for the compiler. In strict mode, an assignment throws a TypeError at run time.',
    'Getter and setter may have different types. The setter often accepts more, for example a text, and the getter always returns a `Date`.',
    'Accessors are on the prototype. So they appear neither in `Object.keys` nor in JSON nor in a spread copy.',
    'The getter runs at each access. Expensive calculations should be stored.',
    'TypeScript narrows accessors like fields, although a getter could return something different each time. This is a small gap.',
    'With the standard, `accessor name = "x"` creates a private storage place with getter and setter. It is mainly used with decorators.',
  ],
  syntax: [
    {
      title: 'Getter and setter',
      level: 'beginner',
      language: 'typescript',
      code: `class User {
  #email = '';

  get email(): string { return this.#email; }
  set email(value: string) {
    const email = value.trim().toLowerCase();
    if (!email.includes('@')) throw new TypeError('invalid email');
    this.#email = email;
  }

  #birthday = new Date(0);
  get birthday(): Date { return this.#birthday; }
  set birthday(value: Date | string) { this.#birthday = new Date(value); }   // accepts more

  get initials() { return this.#email.slice(0, 2).toUpperCase(); }           // read-only
}

interface HasTotal { get total(): number; }          // accessors in an interface
const basket = { prices: [1, 2], get total() { return this.prices.reduce((a, b) => a + b, 0); } };`,
    },
  ],
  examples: [
    {
      title: 'Temperature in two units',
      level: 'beginner',
      language: 'typescript',
      filename: 'temperature.ts',
      code: `class Temperature {
  #celsius = 0;

  get celsius(): number { return this.#celsius; }
  set celsius(value: number) {
    if (value < -273.15) throw new RangeError('below absolute zero');
    this.#celsius = value;
  }
  get fahrenheit(): number { return this.#celsius * 1.8 + 32; }
  set fahrenheit(value: number) { this.celsius = (value - 32) / 1.8; }

  get isFreezing(): boolean { return this.#celsius <= 0; }
}

const t = new Temperature();
t.celsius = 25;
console.log(t.fahrenheit, t.isFreezing);
t.fahrenheit = 32;
console.log(t.celsius, t.isFreezing);
try { t.celsius = -300; } catch (error) { console.log((error as Error).message); }
console.log(t.celsius);

// @ts-expect-error  Cannot assign to 'isFreezing' because it is a read-only property
void (() => { t.isFreezing = true; });`,
      output: `77 false
0 true
below absolute zero
0`,
      runnable: true,
      steps: [
        'Only Celsius is stored. Fahrenheit is calculated, so both always agree.',
        'The Fahrenheit setter uses the Celsius setter, and thus also its check.',
        'After a refused assignment, the old value remains.',
        '`isFreezing` has only a getter and is therefore read-only.',
      ],
    },
    {
      title: 'Different types, and what does not appear in JSON',
      level: 'intermediate',
      language: 'typescript',
      filename: 'types.ts',
      code: `class Event2 {
  #start = new Date(0);
  constructor(public title: string) {}

  get start(): Date { return new Date(this.#start); }         // a copy
  set start(value: Date | string | number) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new TypeError('invalid date');
    this.#start = date;
  }
  get year(): number { return this.#start.getUTCFullYear(); }

  toJSON() { return { title: this.title, start: this.start, year: this.year }; }
}

const event = new Event2('Launch');
event.start = '2026-12-25T10:00:00Z';
console.log(event.year, event.start instanceof Date);

event.start.setUTCFullYear(1999);                             // changes only the copy
console.log(event.year);

class Plain { constructor(public title: string) {} get upper() { return this.title.toUpperCase(); } }
const plain = new Plain('a');
console.log(JSON.stringify(plain), Object.keys({ ...plain }), 'upper' in plain);
console.log(JSON.stringify(event));`,
      output: `2026 true
2026
{"title":"a"} [ 'title' ] true
{"title":"Launch","start":"2026-12-25T10:00:00.000Z","year":2026}`,
      runnable: true,
      steps: [
        'The setter accepts texts, numbers and dates. The getter always returns a `Date`.',
        'A `Date` can be changed. Because the getter returns a copy, the internal value is protected.',
        '`upper` is missing in JSON and in the spread copy, since it is on the prototype.',
        'With `toJSON`, you determine what is output.',
      ],
    },
    {
      title: 'Hidden costs and better alternatives',
      level: 'advanced',
      language: 'typescript',
      filename: 'costs.ts',
      code: `class Report {
  calculations = 0;
  constructor(private readonly numbers: readonly number[]) {}

  get slowSum(): number {
    this.calculations++;
    return this.numbers.reduce((a, b) => a + b, 0);
  }

  // Calculated once at first access. Suitable for immutable data
  get sum(): number {
    const value = this.slowSum;
    Object.defineProperty(this, 'sum', { value });
    return value;
  }
}
const report = new Report([1, 2, 3]);
for (let i = 0; i < 3; i++) report.slowSum;
console.log('slow:', report.calculations);
report.calculations = 0;
for (let i = 0; i < 3; i++) report.sum;
console.log('once:', report.calculations);

// Narrowing trusts getters
class Queue {
  #jobs: string[] = ['only one'];
  get next(): string | undefined { return this.#jobs.shift(); }   // a getter with a side effect!
}
const queue = new Queue();
if (queue.next) {
  const job: string = queue.next;                                 // compiles
  console.log(job);
}

// A method makes work and possible failure visible
class Inbox {
  #jobs = ['only one'];
  take(): string | undefined { return this.#jobs.shift(); }
}
const inbox = new Inbox();
const job = inbox.take();
if (job) console.log(job);

// A setter that calls itself
class Loop { set name(value: string) { this.name = value; } }
try { new Loop().name = 'x'; } catch (error) { console.log((error as Error).name); }`,
      output: `slow: 3
once: 1
undefined
only one
RangeError`,
      runnable: true,
      steps: [
        'A getter looks cheap but is calculated each time. In loops and templates this adds up.',
        'After the first access, `sum` is replaced by a fixed value on the object.',
        'The getter `next` changes something when reading. The second access returns `undefined`, although the type says `string`.',
        'As a method with the name `take`, it is clear that something happens.',
        'In the last class, the setter assigns to itself and calls itself endlessly. It needs a separate field.',
      ],
    },
  ],
  lineByLine: [
    { code: 'get fahrenheit(): number', note: 'Read without brackets: `t.fahrenheit`.' },
    { code: 'set start(value: Date | string | number)', note: 'May accept more than the getter returns.' },
    { code: 'return new Date(this.#start)', note: 'Protects the internal date by returning a copy.' },
    { code: 'this.#email = email;', note: 'Uses a field with another name, otherwise the setter calls itself.' },
  ],
  realWorld: [
    'In Angular, `computed()` is the better choice for derived values: it stores the result and calculates only after changes.',
    'Earlier, setters were used with `@Input()` to react to changes. Today `input()` with a `transform` or an `effect` does this.',
    'DOM properties such as `innerHTML` and `value` are accessors. An assignment causes real work.',
  ],
  mistakes: [
    { mistake: 'Getter and setter for every field without logic.', fix: 'Use a simple field. It can be converted later.' },
    { mistake: 'Getters with side effects.', fix: 'Reading should not change anything. Use a method.' },
    { mistake: 'Expensive getters in templates and loops.', fix: 'Store the value or use `computed`.' },
    { mistake: 'Asynchronous work in a getter or setter.', fix: 'Use a method that returns a promise.' },
    { mistake: 'Expecting accessors in JSON or spread copies.', fix: 'Write `toJSON` or choose the fields.' },
  ],
  bestPractices: [
    'Use getters for cheap, derived values.',
    'Use setters only for checking or converting one value.',
    'If several values belong together, use a method: `setRange(min, max)`.',
    'Throw errors with clear messages, or offer a method that returns a result.',
    'Protect changeable internal values by returning copies.',
  ],
  interview: [
    { level: 'beginner', question: 'What are getters and setters?', answer: 'Special methods that are used like properties. `get total()` runs when `basket.total` is read, and `set email(value)` when something is assigned. They are used for calculated values and for checking input.' },
    { level: 'beginner', question: 'How do you create a read-only property with a getter?', answer: 'Write only a getter and no setter. TypeScript then treats the property as `readonly`. The value comes from a private field or is calculated. In strict mode, an assignment at run time also leads to an error.' },
    { level: 'intermediate', question: 'Can a getter and setter have different types in TypeScript?', answer: 'Yes. Since version 5.1 they need not be related, if both types are written explicitly. Typically, the setter accepts more, such as `Date | string`, and the getter returns exactly one type. The DOM is similar: `element.style = "color: red"` accepts a text, but reading gives an object.' },
    { level: 'intermediate', question: 'Why do getters not appear in JSON.stringify output of a class instance?', answer: '`JSON.stringify` takes only own enumerable properties. Accessors of a class are on the prototype. A remedy is a `toJSON()` method that returns the desired fields. In object literals, on the other hand, getters are own properties and are included with their current value.' },
    { level: 'advanced', question: 'What does the accessor keyword do?', answer: '`accessor count = 0` creates a hidden private storage place with getter and setter. Outside, it behaves like a field, but is on the prototype. The purpose is mainly decorators of the standard: they can intercept reading and writing, for example for reactive fields, as used by Lit. Without decorators there is rarely a reason for it.' },
    { level: 'scenario', question: 'An Angular page has become slow. The template uses several getters that filter and sort a list. What do you do?', answer: 'Getters in templates are executed on each check of the component, even if nothing has changed. Move the calculation to `computed()` signals. They store the result and are recalculated only if a signal they depend on changes. Make sure the list is replaced immutably, so that changes are noticed. Measure before and after with the profiler of the Angular DevTools. Getters that only return a field are harmless.' },
    { level: 'production', question: 'When should validation be in a setter, and when elsewhere?', answer: 'A setter suits a rule that concerns only one value and must always hold, such as a percentage between 0 and 100. For rules over several fields, setters force a certain order, so a method or an immutable object checked on creation is better. For user input, several messages must be collected, which belongs to form validation and, in every case, to the server. Throwing setters surprise callers, so document it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rectangle', task: 'Write a class with width and height and read-only `area` and `isSquare`.', expected: 'Negative values are refused, and the area always fits.' },
    { level: 'intermediate', title: 'Duration', task: 'Write a class `Duration` whose setter accepts "1:30", seconds or an object.', expected: 'The getter always returns seconds as a number.' },
    { level: 'advanced', title: 'Cached getter', task: 'Write a class that stores a calculated value and recalculates it only after a change.', expected: 'A counter proves that there are no superfluous calculations.' },
  ],
  quiz: [
    { question: 'How do you read a getter named total?', options: ['basket.total()', 'basket.total', 'basket.getTotal()', 'get basket.total'], answer: 1, explanation: 'It looks like a normal property.' },
    { question: 'What happens if only a getter exists and something is assigned?', options: ['A field is created', 'The compiler reports an error', 'The getter is replaced', 'Nothing, not even in strict mode'], answer: 1, explanation: 'The property counts as readonly. In strict mode there is also an error at run time.' },
    { question: 'How often is a getter executed if it is read three times?', options: ['Once', 'Three times', 'Never', 'Only at creation'], answer: 1, explanation: 'The result is not stored automatically.' },
  ],
  diagrams: [],
};
