import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'interfaces',
  title: 'Interfaces',
  level: 'intermediate',
  minutes: 30,
  summary: 'Describing the shape of objects: optional and readonly properties, index signatures, extending, and declaration merging.',

  definition: [
    'An interface gives a name to the shape of an object: which properties and methods it has, and with which types.',
    'It is a contract. Everything that has this shape fits, whether it is a literal, a class instance or data from an API.',
  ],
  why: [
    'Without a name, you would have to repeat `{ id: number; title: string }` in every function.',
    'A change at one place then shows every place in the project that must be adapted.',
  ],
  internals: [
    'Interfaces exist only for the compiler. Nothing remains in JavaScript.',
    '`readonly` forbids assigning to the property, only for this type and only on the first level.',
    'An index signature `[key: string]: number` describes objects with any keys. All named properties must then fit it.',
    '`extends` takes over all members of one or more other interfaces. Members may be made narrower, but not changed into something incompatible.',
    'Two interfaces with the same name in the same scope are merged into one. This is called declaration merging. It is used to extend types of libraries.',
    'Methods can be written as `save(): void` or as a property `save: () => void`. With the second form, parameters are checked more strictly.',
  ],
  syntax: [
    {
      title: 'All forms',
      level: 'beginner',
      language: 'typescript',
      code: `interface Course {
  readonly id: number;                    // cannot be assigned
  title: string;
  teacher?: string;                       // may be missing
  tags: readonly string[];
  price(discount: number): number;        // method
}

interface VideoCourse extends Course {    // everything from Course and more
  minutes: number;
}

interface Translations {                  // any keys
  [key: string]: string;
}

interface Compare {                       // a function
  (a: number, b: number): number;
}

interface Page<T> { items: T[]; total: number; }   // generic

class CssCourse implements Course {       // the class must fulfil the contract
  readonly id = 1;
  title = 'CSS';
  tags = ['web'];
  price(discount: number) { return 499 * (1 - discount); }
}`,
    },
  ],
  examples: [
    {
      title: 'A shape for products',
      level: 'beginner',
      language: 'typescript',
      filename: 'product.ts',
      code: `interface Product {
  readonly id: number;
  name: string;
  price: number;
  description?: string;
}

function line(product: Product): string {
  const text = product.description ?? 'no description';
  return product.name + ' ₹' + product.price + ' (' + text + ')';
}

const pen: Product = { id: 1, name: 'Pen', price: 10 };
pen.price = 12;
// @ts-expect-error  Cannot assign to 'id' because it is a read-only property
const change = () => { pen.id = 2; };

const book = { id: 2, name: 'Book', price: 250, description: 'CSS', pages: 300 };
console.log(line(pen));
console.log(line(book));`,
      output: `Pen ₹12 (no description)
Book ₹250 (CSS)`,
      runnable: true,
      steps: [
        '`Product` names what every product has.',
        '`description?` may be missing, so a replacement is necessary.',
        '`readonly id` can be set only when creating the object.',
        '`book` has an additional property. As a variable it still fits. Only a literal passed directly would be reported.',
      ],
    },
    {
      title: 'Extending and index signatures',
      level: 'intermediate',
      language: 'typescript',
      filename: 'extend.ts',
      code: `interface Entity { readonly id: string; createdAt: Date; }
interface Publishable { status: 'draft' | 'published'; }

interface Article extends Entity, Publishable {
  title: string;
}
// Narrower is allowed, incompatible is not
interface PublishedArticle extends Article { status: 'published'; }
// @ts-expect-error  Types of property 'id' are incompatible
interface Broken extends Entity { id: number; }

const article: PublishedArticle = { id: 'a1', createdAt: new Date(0), status: 'published', title: 'Grid' };
const show = (item: Entity) => item.id + ' ' + item.createdAt.getUTCFullYear();
console.log(show(article));

// Index signature: the keys are not known in advance
interface Votes { [candidate: string]: number; }
const votes: Votes = {};
for (const name of ['Asha', 'Ravi', 'Asha']) votes[name] = (votes[name] ?? 0) + 1;
console.log(votes);

const nobody = votes['Meera'];            // type number, value undefined
console.log(nobody);

// More honest: Map, or Partial with known keys
const counted = new Map(Object.entries(votes));
console.log(counted.get('Meera') ?? 0);`,
      output: `a1 1970
{ Asha: 2, Ravi: 1 }
undefined
0`,
      runnable: true,
      steps: [
        '`Article` has all members of both base interfaces and its own.',
        'In `PublishedArticle`, the status is made narrower. A `number` for a `string` id would break the contract.',
        'An index signature claims that every key exists. The compiler does not notice missing ones unless `noUncheckedIndexedAccess` is on.',
        '`Map.get` returns `number | undefined` and so forces you to handle the missing case.',
      ],
    },
    {
      title: 'Declaration merging and contracts for classes',
      level: 'advanced',
      language: 'typescript',
      filename: 'merging.ts',
      code: `// Two declarations with the same name become one
interface AppConfig { apiUrl: string; }
interface AppConfig { retries: number; }
const config: AppConfig = { apiUrl: '/api', retries: 3 };
console.log(Object.keys(config));

// Extending a global type: here a new method for all arrays
declare global {
  interface Array<T> { second(): T | undefined; }
}
Object.defineProperty(Array.prototype, 'second', {
  value(this: unknown[]) { return this[1]; },
  configurable: true,
});
console.log(['a', 'b'].second());
Reflect.deleteProperty(Array.prototype, 'second');     // clean up

// An interface as a contract with exchangeable implementations
interface Storage { read(key: string): string | undefined; write(key: string, value: string): void; }

class MemoryStorage implements Storage {
  readonly #data = new Map<string, string>();
  read(key: string) { return this.#data.get(key); }
  write(key: string, value: string) { this.#data.set(key, value); }
}
class LoggingStorage implements Storage {
  constructor(private readonly inner: Storage, private readonly log: string[]) {}
  read(key: string) { this.log.push('read ' + key); return this.inner.read(key); }
  write(key: string, value: string) { this.log.push('write ' + key); this.inner.write(key, value); }
}

const log: string[] = [];
const storage: Storage = new LoggingStorage(new MemoryStorage(), log);
storage.write('theme', 'dark');
console.log(storage.read('theme'), log);

// "implements" checks, but does not give types to parameters
class Wrong implements Storage {
  read() { return undefined; }
  // @ts-expect-error  Parameter 'key' implicitly has an 'any' type
  write(key) {}
}
void Wrong;`,
      output: `[ 'apiUrl', 'retries' ]
b
dark [ 'write theme', 'read theme' ]`,
      runnable: true,
      steps: [
        'Both declarations of `AppConfig` are combined. This can also happen by accident.',
        '`declare global` adds to existing types. The type alone creates no function, so it must also be implemented. Extending built-in objects is shown only for demonstration.',
        'A sensible use is extending library types, for example `Request` in Express by `user`.',
        'Code that expects a `Storage` works with both classes. In tests, a simple replacement is enough.',
        '`implements` only checks afterwards. Parameters of methods still need their annotations.',
      ],
    },
  ],
  lineByLine: [
    { code: 'readonly id: number;', note: 'Protection while checking, not at run time.' },
    { code: '[candidate: string]: number', note: 'Any text as a key. The name `candidate` is only documentation.' },
    { code: 'interface Article extends Entity, Publishable', note: 'Several base interfaces are possible.' },
    { code: 'class X implements Storage', note: 'The compiler checks whether the class fulfils the contract.' },
  ],
  realWorld: [
    'Angular uses interfaces for life cycle methods, such as `OnInit` and `OnDestroy`.',
    'Express projects extend `Request` by declaration merging, so that `req.user` is known.',
    'API responses are usually described as interfaces, often generated from an OpenAPI file.',
  ],
  mistakes: [
    { mistake: 'Believing that an interface checks data at run time.', fix: 'Check responses with a type guard or schema.' },
    { mistake: 'Using the same name by accident, such as `Event` or `Storage`.', fix: 'In a module your own type applies, but readers are confused. Choose a more precise name.' },
    { mistake: 'Index signature although the keys are known.', fix: 'Use `Record<"a" | "b", number>` or single properties.' },
    { mistake: 'Making everything optional.', fix: 'Separate input and stored data into two types.' },
    { mistake: 'A prefix `I`, as in `IUser`.', fix: 'This is not usual in TypeScript. Simply write `User`.' },
  ],
  bestPractices: [
    'Keep interfaces small and combine them.',
    'Mark what should not change as `readonly`.',
    'Describe what a function needs, not everything the object has.',
    'Put types next to the code that uses them.',
    'Use interfaces for objects and type aliases for unions.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an interface in TypeScript?', answer: 'It describes the shape of an object: names and types of properties and methods. Every object with this shape fits. Interfaces are removed during translation, so they cost nothing at run time but also check nothing there.' },
    { level: 'beginner', question: 'What do "?" and "readonly" mean in an interface?', answer: '`name?: string` means that the property may be missing, so its type on access is `string | undefined`. `readonly id` means that it can be set when creating the object but not changed later through this type.' },
    { level: 'intermediate', question: 'What is an index signature, and what is its danger?', answer: '`[key: string]: number` describes an object with any text keys. The danger is that TypeScript assumes that every key exists: `votes["x"]` has the type `number`, although the value may be `undefined`. `noUncheckedIndexedAccess`, a `Map` or `Partial<Record<…>>` makes the gap visible.' },
    { level: 'intermediate', question: 'What does "implements" do in a TypeScript class?', answer: 'It lets the compiler check whether the class has all members of the interface with suitable types. It does not add anything: no code, no types for parameters and no default values. Because of structural typing, the class would fit without `implements` as well, but the error would then appear only at the place of use.' },
    { level: 'advanced', question: 'What is declaration merging, and when is it useful?', answer: 'Interfaces with the same name in the same scope are combined into one. Likewise, a namespace can be merged with a class or function. It is useful for extending the types of libraries, such as `declare module "express-serve-static-core" { interface Request { user?: User } }` or `declare global { interface Window { … } }`. Type aliases cannot be merged, which prevents accidents.' },
    { level: 'scenario', question: 'A User interface has 30 fields, and tests must always create all of them. How do you improve this?', answer: 'Functions demand too much. Let each state only what it needs, for example `Pick<User, "id" | "email">` or a small interface such as `HasEmail`. Split the large one into parts such as `Account`, `Profile` and `Preferences`. For tests that need a whole user, write a function `createUser(overrides: Partial<User>)` with sensible values. So a new field changes only one place.' },
    { level: 'production', question: 'Should the same interface be used for the database, the API and the user interface?', answer: 'Rarely. The three change for different reasons: the database has internal fields such as the password hash, the API must remain stable for others, and the interface needs formatted values. Use separate types and small conversion functions at the borders. They also prevent secret fields from getting out. For small applications, deriving with `Pick` and `Omit` may suffice, but allow fields explicitly rather than excluding them.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Library', task: 'Describe books, members and loans with interfaces.', expected: 'A loan without a return date is possible, and ids cannot be changed.' },
    { level: 'intermediate', title: 'Exchangeable', task: 'Write an interface `Mailer` with a real and a test implementation.', expected: 'The code that sends mails knows only the interface.' },
    { level: 'advanced', title: 'Extend Request', task: 'Extend the Express type `Request` by `user` and `requestId`.', expected: 'Both are known in handlers, and `user` is possibly `undefined`.' },
  ],
  quiz: [
    { question: 'What remains of an interface in JavaScript?', options: ['A class', 'An empty object', 'Nothing', 'A function'], answer: 2, explanation: 'Interfaces are only for the type checker.' },
    { question: 'What happens with two interfaces of the same name in one module?', options: ['Error', 'The second wins', 'They are merged', 'The first wins'], answer: 2, explanation: 'This is declaration merging. With type aliases it would be an error.' },
    { question: 'What may an extending interface do with a property?', options: ['Change it to any type', 'Make its type narrower', 'Remove it', 'Rename it'], answer: 1, explanation: 'It must remain usable wherever the base interface is expected.' },
  ],
  diagrams: [],
};
