import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'classes',
  title: 'TypeScript Classes',
  level: 'intermediate',
  minutes: 30,
  summary: 'What TypeScript adds to JavaScript classes: typed fields, checks for initial values, parameter properties, and implements.',

  definition: [
    'TypeScript classes are JavaScript classes with types. Fields must be declared, and the compiler checks that each receives a value.',
    'A class is two things at once: a value that exists at run time, and a type for its instances.',
  ],
  why: [
    'The compiler finds fields that were forgotten in the constructor, the most common cause of "undefined" in classes.',
    'With `implements`, you can ensure that a class fulfils a contract.',
  ],
  internals: [
    '`strictPropertyInitialization` demands that every field has a value after the constructor, unless its type contains `undefined`.',
    '`name!: string` tells the compiler that the field will be set elsewhere. This is a claim without a check.',
    'Parameter properties such as `constructor(private api: Api)` declare a field and assign it. They create code, so they do not work with `erasableSyntaxOnly`.',
    'The class name as a type means the instance. For the class itself, the type is `typeof Course`.',
    'Instances are also compared structurally. Two classes with the same public members are interchangeable. With `private` or `#` members they are not.',
    'For the target ES2022 and newer, fields are created as real class fields. A declaration without a value then sets `undefined`, and in subclasses overwrites the inherited value. `declare name: string` prevents this.',
  ],
  syntax: [
    {
      title: 'Typed classes',
      level: 'beginner',
      language: 'typescript',
      code: `class Course {
  static count = 0;
  readonly id: number;
  title: string;
  tags: string[] = [];                          // type and initial value
  teacher?: string;                             // may be missing

  constructor(id: number, title: string) {
    this.id = id;
    this.title = title;
    Course.count++;
  }
  describe(): string { return this.title + ' (' + this.tags.join(', ') + ')'; }
}

// Parameter properties: the same in short form
class Point {
  constructor(readonly x: number, readonly y: number, private label = '') {}
}

const course: Course = new Course(1, 'CSS');    // the type of an instance
const Type: typeof Course = Course;             // the type of the class
new Type(2, 'Java');`,
    },
  ],
  examples: [
    {
      title: 'Fields must receive a value',
      level: 'beginner',
      language: 'typescript',
      filename: 'fields.ts',
      code: `class Wrong {
  // @ts-expect-error  Property 'title' has no initializer and is not definitely assigned
  title: string;
}
console.log(new Wrong().title);

class Basket {
  readonly #items: { name: string; price: number }[] = [];
  discount = 0;

  add(name: string, price: number): this {
    this.#items.push({ name, price });
    return this;
  }
  get total(): number {
    const sum = this.#items.reduce((s, item) => s + item.price, 0);
    return sum * (1 - this.discount);
  }
}

const basket = new Basket().add('Pen', 10).add('Book', 190);
basket.discount = 0.1;
console.log(basket.total);

// @ts-expect-error  Type 'string' is not assignable to type 'number'
void (() => { basket.discount = '10%'; });
// @ts-expect-error  Property '#items' is not accessible outside class 'Basket'
// basket.#items would also be a SyntaxError in JavaScript
void (() => basket.items);`,
      output: `undefined
180`,
      runnable: true,
      steps: [
        'The first class promises a string but never sets it. In JavaScript this would remain unnoticed.',
        '`discount = 0` gives type and value together.',
        'The result type `this` allows chains, also in subclasses.',
        'A wrong type and access to something that does not exist are reported.',
      ],
    },
    {
      title: 'Parameter properties and implements',
      level: 'intermediate',
      language: 'typescript',
      filename: 'services.ts',
      code: `interface Clock { now(): number; }
interface Repository<T> { save(item: T): void; all(): readonly T[]; }

class FixedClock implements Clock {
  constructor(private readonly time: number) {}
  now() { return this.time; }
}

class MemoryRepository<T> implements Repository<T> {
  readonly #items: T[] = [];
  save(item: T) { this.#items.push(item); }
  all() { return this.#items; }
}

interface Note { text: string; at: number; }

class NoteService {
  constructor(
    private readonly repository: Repository<Note>,
    private readonly clock: Clock,
  ) {}
  write(text: string): Note {
    const note = { text, at: this.clock.now() };
    this.repository.save(note);
    return note;
  }
}

const repository = new MemoryRepository<Note>();
const service = new NoteService(repository, new FixedClock(1000));
service.write('first');
console.log(repository.all());

// A plain object is enough, because the structure counts
const other = new NoteService(repository, { now: () => 2000 });
console.log(other.write('second').at, repository.all().length);

// @ts-expect-error  Property 'all' is missing in type 'Broken'
class Broken implements Repository<Note> { save() {} }
void Broken;`,
      output: `[ { text: 'first', at: 1000 } ]
2000 2`,
      runnable: true,
      steps: [
        '`private readonly clock: Clock` in the constructor declares a field and fills it.',
        '`NoteService` depends only on interfaces. So the test can pass a fixed time.',
        'Because of structural typing, a simple object is enough as a `Clock`.',
        '`implements` finds the missing method at the class itself, not only where it is used.',
      ],
    },
    {
      title: 'Class as a value and as a type',
      level: 'advanced',
      language: 'typescript',
      filename: 'advanced.ts',
      code: `class Meters { constructor(public value: number) {} }
class Feet { constructor(public value: number) {} }
const height: Meters = new Feet(6);                 // allowed: same structure!
console.log(height instanceof Meters);

// A private member makes the classes different
class Rupees { readonly #amount: number; constructor(a: number) { this.#amount = a; } get amount() { return this.#amount; } }
class Dollars { readonly #amount: number; constructor(a: number) { this.#amount = a; } get amount() { return this.#amount; } }
// @ts-expect-error  Property '#amount' in type 'Dollars' refers to a different member
const wrong: Rupees = new Dollars(5);
console.log(wrong.amount);

// Private constructor and static factory: creation may fail
class Email {
  private constructor(readonly value: string) {}
  static parse(text: string): Email | null {
    const value = text.trim().toLowerCase();
    return /^[^@\\s]+@[^@\\s]+$/.test(value) ? new Email(value) : null;
  }
}
console.log(Email.parse(' Asha@Example.com ')?.value, Email.parse('nonsense'));
// @ts-expect-error  Constructor of class 'Email' is private
void (() => new Email('x'));

// InstanceType and typeof
const handlers = { email: Email, meters: Meters };
type Handler = InstanceType<(typeof handlers)['meters']>;
const m: Handler = new handlers.meters(3);
console.log(m.value);

// Field declaration in a subclass overwrites the value
class Base { kind: string; constructor() { this.kind = 'set by Base'; } }
// @ts-expect-error  Property 'kind' will overwrite the base property
class Child extends Base { kind: string; }
class Safe extends Base { declare kind: string; }
console.log(new Child().kind, '|', new Safe().kind);`,
      output: `false
5
asha@example.com null
3
undefined | set by Base`,
      runnable: true,
      steps: [
        'Two classes with equal public members are interchangeable for TypeScript, although `instanceof` distinguishes them.',
        'Private members make a class unique. This is useful for values such as money.',
        'With a private constructor, instances can be created only through `parse`. So every `Email` is valid.',
        '`InstanceType` gives the type of the instances of a class.',
        'The last part is a trap: the repeated field is created again and loses its value. `declare` only tells the compiler the type.',
      ],
    },
  ],
  lineByLine: [
    { code: 'constructor(private readonly clock: Clock) {}', note: 'Declares, assigns and protects a field in one step.' },
    { code: 'add(…): this', note: 'The exact type of the object on which it is called, also in subclasses.' },
    { code: 'typeof Course', note: 'The type of the class itself with its constructor and static members.' },
    { code: 'declare kind: string;', note: 'Only a type, no field in JavaScript.' },
  ],
  realWorld: [
    'Angular services and components are classes. Dependencies are obtained with `inject()` as fields, instead of parameter properties as before.',
    'TypeORM and class-validator use classes because they exist at run time and can carry decorators.',
    'For pure data, interfaces with plain objects are usual.',
  ],
  mistakes: [
    { mistake: 'Silencing the missing initial value with `!`.', fix: 'Set a value, or allow `undefined` in the type.' },
    { mistake: 'Treating JSON data as a class instance: `data as Course`.', fix: 'Methods are missing. Create an instance from the data.' },
    { mistake: 'Expecting `implements` to give parameters their types.', fix: 'Write them down. It only checks.' },
    { mistake: 'Classes for pure data structures.', fix: 'Use an interface.' },
    { mistake: 'Assigning the same field by a parameter property and in the body.', fix: 'Choose one way.' },
  ],
  bestPractices: [
    'Make everything `readonly` that does not change.',
    'Ask for interfaces in the constructor, not concrete classes.',
    'Give initial values at the field.',
    'Use factories if creation may fail.',
    'Prefer `#private` for real protection.',
  ],
  interview: [
    { level: 'beginner', question: 'What does TypeScript add to JavaScript classes?', answer: 'Types for fields, parameters and results, the modifiers `public`, `private`, `protected` and `readonly`, parameter properties, abstract classes, `implements` and a check that all fields are initialised. Most of this is removed when translating, and a normal JavaScript class remains.' },
    { level: 'beginner', question: 'What is a parameter property?', answer: 'A constructor parameter with a modifier, such as `constructor(private name: string)`. TypeScript creates a field with this name and assigns the argument. It replaces the declaration and the line `this.name = name`.' },
    { level: 'intermediate', question: 'What does strictPropertyInitialization check?', answer: 'That each field without `undefined` in its type receives a value at the declaration or in the constructor. Otherwise it would be `undefined` although the type promises something else. If another mechanism sets the value, such as a framework, you can write `name!: string`, but then the responsibility is yours.' },
    { level: 'intermediate', question: 'What is the difference between Course and typeof Course as a type?', answer: '`Course` is the type of an instance, with its fields and methods. `typeof Course` is the type of the class itself, with its constructor and static members. If a function receives a class to create objects from, it needs `typeof Course` or `new (...args) => Course`.' },
    { level: 'advanced', question: 'What changed with useDefineForClassFields?', answer: 'With this option, the default from ES2022 on, fields are created according to the JavaScript standard with "define" instead of assignment. A declaration without a value sets `undefined`. Setters of the base class are not called, and a field repeated in a subclass overwrites the inherited value. In addition, initial values run before parameter properties are assigned, so `x = this.api.url` fails there. Remedies are `declare`, or initialising in the constructor.' },
    { level: 'scenario', question: 'After updating the target to ES2022, "this.http is undefined" appears in a field initialiser of an old Angular service. Why?', answer: 'The service has `constructor(private http: HttpClient)` and a field such as `data$ = this.http.get(…)`. With real class fields, initial values run before the body of the constructor, in which the parameter property is assigned. Use `private readonly http = inject(HttpClient)` as a field above the others, since fields are evaluated from top to bottom. Alternatively move the assignment to the constructor. Angular offers a migration for this.' },
    { level: 'production', question: 'How do you turn API data into domain objects with behaviour, and is it worth it?', answer: 'The response is a plain object. Check it, and then create the instance through a static method such as `Order.fromJson(data)`, which also converts dates and amounts. It pays off if there are rules that belong to the data, such as permitted changes of status. It does not for mere display, where plain objects with functions are easier to copy, compare and store in signals. When sending, an explicit `toJSON` or a conversion is needed. Do not use both ways for the same concept.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Task list', task: 'Write a typed class for a task list with adding, completing and counting.', expected: 'No field remains without a value, and no `any` occurs.' },
    { level: 'intermediate', title: 'Exchangeable parts', task: 'Write a service that receives a random generator and a store through interfaces.', expected: 'The test runs without real randomness and without a file.' },
    { level: 'advanced', title: 'Value object', task: 'Write a class `DateRange` that cannot be created invalidly and is immutable.', expected: 'Methods such as `extend` return new objects, and a similar class is not interchangeable.' },
  ],
  quiz: [
    { question: 'What does "constructor(readonly id: number) {}" do?', options: ['Only declares a parameter', 'Creates and fills the field id', 'Reports an error', 'Makes the class static'], answer: 1, explanation: 'This is a parameter property.' },
    { question: 'Which type describes the class itself?', options: ['Course', 'typeof Course', 'class Course', 'InstanceType'], answer: 1, explanation: 'Course alone stands for instances.' },
    { question: 'When are two classes interchangeable in TypeScript?', options: ['Never', 'With the same public structure and no private members', 'Only with extends', 'With the same name'], answer: 1, explanation: 'Structural typing also applies to classes.' },
  ],
  diagrams: [],
};
