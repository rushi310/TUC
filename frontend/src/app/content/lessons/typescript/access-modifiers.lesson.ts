import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'access-modifiers',
  title: 'Access Modifiers',
  level: 'intermediate',
  minutes: 25,
  summary: 'public, protected, private and readonly, why they hold only for the compiler, and how #private really protects.',

  definition: [
    'Access modifiers say from where a member of a class may be used. `public`: from everywhere. `protected`: in the class and its subclasses. `private`: only in the class itself.',
    '`readonly` is a separate modifier. It forbids changing a field after creation.',
  ],
  why: [
    'A class should decide itself how its state changes. If others change fields directly, its rules are bypassed.',
    'What is private can be changed later without breaking foreign code.',
  ],
  internals: [
    'Without a modifier, everything is `public`.',
    'These modifiers exist only for the compiler. In JavaScript, a `private` field is a normal property, visible in JSON and with `Object.keys`.',
    '`#name` is part of JavaScript and is enforced at run time. It cannot be combined with `private`, and there is no equivalent for `protected`.',
    '`private` applies per class and not per object. A method may read the private fields of another instance of the same class.',
    'With brackets, `obj["secret"]` gets past `private`. This is a deliberate way out, for example for tests.',
    '`readonly` fields may be set in the constructor. It protects the reference, not the content: a `readonly` array can still be filled.',
  ],
  syntax: [
    {
      title: 'All modifiers',
      level: 'beginner',
      language: 'typescript',
      code: `class Account {
  public owner: string;               // "public" can be left out
  protected limit = 1000;             // also for subclasses
  private pin = '1234';               // only here, only for the compiler
  #balance = 0;                       // only here, also at run time
  readonly createdAt = new Date();    // not changeable
  static readonly CURRENCY = 'INR';

  constructor(owner: string, private readonly log: string[] = []) {
    this.owner = owner;
  }
  get balance() { return this.#balance; }

  private check(amount: number) { return amount <= this.limit; }
  #record(text: string) { this.log.push(text); }

  withdraw(amount: number) {
    if (!this.check(amount)) return false;
    this.#balance -= amount;
    this.#record('withdraw ' + amount);
    return true;
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Who may do what?',
      level: 'beginner',
      language: 'typescript',
      filename: 'access.ts',
      code: `class Person {
  constructor(public name: string, protected age: number, private secret: string) {}
  tell(friend: Person): string {
    return friend.secret;                 // the same class: allowed
  }
}
class Student extends Person {
  birthday(): number {
    this.age++;                           // protected: allowed in the subclass
    // @ts-expect-error  Property 'secret' is private
    void (() => this.secret);
    return this.age;
  }
}

const asha = new Student('Asha', 20, 'likes tea');
console.log(asha.name, asha.birthday());
console.log(asha.tell(new Person('Ravi', 30, 'likes coffee')));

// @ts-expect-error  Property 'age' is protected
void (() => asha.age);
// @ts-expect-error  Property 'secret' is private
void (() => asha.secret);`,
      output: `Asha 21
likes coffee`,
      runnable: true,
      steps: [
        '`name` is visible everywhere.',
        '`age` can be used in `Student`, but not from outside.',
        '`secret` is only for code inside `Person`. But there it can also be read from another object.',
        'Each violation is reported by the compiler.',
      ],
    },
    {
      title: 'private against #private at run time',
      level: 'intermediate',
      language: 'typescript',
      filename: 'runtime.ts',
      code: `class Soft { private token = 'abc'; show() { return this.token.length; } }
class Hard { #token = 'abc'; show() { return this.#token.length; } }

const soft = new Soft(), hard = new Hard();
console.log(JSON.stringify(soft), JSON.stringify(hard));
console.log(Object.keys(soft), Object.keys(hard));
console.log(soft['token'], 'token' in hard);

// @ts-expect-error  Property 'token' is private, but it works at run time
console.log(soft.token);

// Subclasses: private names collide, # names do not
class SoftChild extends Soft {
  // private token = 'x' would be an error: types have separate declarations of a private property
}
class HardChild extends Hard { #token = 'own'; own() { return this.#token; } }
const child = new HardChild();
console.log(child.own(), child.show(), new SoftChild().show());

// # fields do not work through a Proxy
const proxy = new Proxy(hard, {});
try { proxy.show(); } catch (error) { console.log((error as Error).name); }`,
      output: `{"token":"abc"} {}
[ 'token' ] []
abc false
abc
own 3 3
TypeError`,
      runnable: true,
      steps: [
        'The `private` field appears in JSON. If such an object lands in a log or a response, the token is visible.',
        'The `#token` field is completely hidden.',
        'With brackets or after removal of the types, `private` has no effect.',
        'Two `#token` fields in base class and subclass are independent.',
        'A disadvantage: `#` fields do not work with a `Proxy`, which some libraries use.',
      ],
    },
    {
      title: 'readonly, and a safe public interface',
      level: 'advanced',
      language: 'typescript',
      filename: 'readonly.ts',
      code: `class LeakyList {
  readonly items: string[] = [];
}
const leaky = new LeakyList();
// @ts-expect-error  Cannot assign to 'items' because it is a read-only property
void (() => { leaky.items = []; });
leaky.items.push('from outside');                // allowed!
console.log(leaky.items.length);

class TaskList {
  readonly #tasks: string[] = [];
  static readonly MAX = 2;

  get tasks(): readonly string[] { return this.#tasks; }
  get snapshot(): string[] { return [...this.#tasks]; }

  add(task: string): void {
    if (this.#tasks.length >= TaskList.MAX) throw new RangeError('at most ' + TaskList.MAX);
    this.#tasks.push(task);
  }
}
const list = new TaskList();
list.add('read');
// @ts-expect-error  Property 'push' does not exist on type 'readonly string[]'
list.tasks.push('bypass');
console.log(list.tasks.length);                  // the compiler protested, but at run time it worked

list.snapshot.push('only in the copy');
console.log(list.tasks.length);
try { list.add('too much'); } catch (error) { console.log((error as Error).message); }

// readonly is lost when assigning to another type
interface Mutable { id: number; }
interface Fixed { readonly id: number; }
const fixed: Fixed = { id: 1 };
const mutable: Mutable = fixed;                  // no error
mutable.id = 2;
console.log(fixed.id);`,
      output: `1
2
2
at most 2
2`,
      runnable: true,
      steps: [
        '`readonly` protects the variable, not the array inside it.',
        'The type `readonly string[]` in the getter forbids `push` for callers, at least while checking.',
        'A copy protects at run time as well, but costs time with large lists.',
        'The last part shows a gap: an object with `readonly` fits a type without it, and can be changed through this.',
        'For real protection use `#` fields, copies or `Object.freeze`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'protected limit = 1000;', note: 'For the class and everything that extends it.' },
    { code: '#balance = 0;', note: 'Private according to the JavaScript standard.' },
    { code: 'get tasks(): readonly string[]', note: 'Reading allowed, changing refused by the compiler.' },
    { code: "soft['token']", note: 'The deliberate way around `private`.' },
  ],
  realWorld: [
    'In Angular, members used in the template should be `protected` if nobody else needs them, and injected services `private` or `#`.',
    'A widespread pattern is a private writable signal with a public `asReadonly()`.',
    'Java enforces `private` at run time, so developers coming from there easily overestimate the TypeScript version.',
  ],
  mistakes: [
    { mistake: 'Regarding `private` as protection for secrets.', fix: 'It is only a note for the compiler. Do not send secrets to the browser at all.' },
    { mistake: 'Returning objects with private fields directly as JSON.', fix: 'Choose the fields explicitly.' },
    { mistake: 'Making everything `protected`, just in case.', fix: 'Start with `private`. Subclasses otherwise become dependent on details.' },
    { mistake: 'Believing that `readonly` freezes the content.', fix: 'Use `readonly T[]`, `Readonly<T>` or copies.' },
    { mistake: 'Testing private methods with brackets.', fix: 'Test the public behaviour, or move the logic into its own function.' },
  ],
  bestPractices: [
    'As little public as possible.',
    'Use one style of privacy per project.',
    'Mark fields as `readonly` unless they must change.',
    'Offer methods that do something instead of setters for everything.',
    'Use `#` if the protection must also hold at run time.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between public, protected and private in TypeScript?', answer: '`public` is the default and allows access from everywhere. `protected` allows it in the class and in subclasses. `private` allows it only within the class. The compiler reports violations, but at run time there is no protection.' },
    { level: 'beginner', question: 'What does readonly do on a class field?', answer: 'The field can be set only at the declaration or in the constructor. Later assignments are reported. The content of an object or array in it can still be changed. The rule exists only while checking.' },
    { level: 'intermediate', question: 'How do TypeScript private fields and #private fields differ?', answer: '`private` is checked only by the compiler. In JavaScript the field is visible, for example in JSON, and accessible with brackets. `#field` is a JavaScript feature with real protection: access from outside is an error, and the field does not appear anywhere. `#` does not work through a Proxy, and methods of subclasses with the same name do not collide.' },
    { level: 'intermediate', question: 'Can a method access private members of another instance of the same class?', answer: 'Yes. Both `private` and `#` apply per class and not per object. Thus `equals(other: Money)` can compare `this.#amount` with `other.#amount`. In other languages, such as Java, it is the same.' },
    { level: 'advanced', question: 'Why does a private member make a class nominally typed?', answer: 'TypeScript normally compares the structure. Private and protected members, however, are compatible only if they come from the same declaration. An object literal or another class with equal public members therefore does not fit. This can be used to prevent mix-ups. It can also disturb: if a package is installed in two versions, its types do not fit together.' },
    { level: 'scenario', question: 'An API response contains the password hash although the field is "private" in the User class. How did that happen, and what do you change?', answer: '`private` disappears when translating, and `JSON.stringify` outputs all properties. Remove the hash immediately: build the response from a list of permitted fields, in a separate type and function. Change the affected passwords if responses were stored or logged. Do not load the field from the database by default. A test should compare the exact keys of the response. `#` or `toJSON` would be an additional protection, but not a substitute for explicit selection.' },
    { level: 'production', question: 'How would you design the public surface of a shared service class?', answer: 'Public are only a few methods that express intentions, such as `enrol(courseId)`, and read-only views of the state, such as a signal with `asReadonly()`. Writable state and helper functions are private. Nothing is `protected` unless extension is intended and documented. Return new objects or readonly types. Record the interface in a file, for example with API Extractor, so that unplanned additions are noticed in reviews. Remove things only after a phase with `@deprecated`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Choose modifiers', task: 'Give all members of a class with ten members the narrowest suitable modifier.', expected: 'The program still compiles, and each `public` is justified.' },
    { level: 'intermediate', title: 'Seal a leak', task: 'Repair a class that hands out its internal list.', expected: 'Nobody can change the list without a method, also at run time.' },
    { level: 'advanced', title: 'From private to #', task: 'Convert a class and its tests from `private` to `#`.', expected: 'The tests use only public methods, and JSON contains no internal fields.' },
  ],
  quiz: [
    { question: 'Which fields appear in JSON.stringify?', options: ['Only public', 'public, protected and private', 'Also # fields', 'None'], answer: 1, explanation: 'The TypeScript modifiers do not exist at run time. Only # fields are hidden.' },
    { question: 'From where can you use a protected member?', options: ['Everywhere', 'Class and subclasses', 'Only the class', 'Only the same file'], answer: 1, explanation: 'private would be limited to the class itself.' },
    { question: 'Is "readonly items: string[]" protected against items.push()?', options: ['Yes', 'No', 'Only in strict mode', 'Only with private'], answer: 1, explanation: 'Only the assignment to items is forbidden. The type readonly string[] would forbid push.' },
  ],
  diagrams: [],
};
