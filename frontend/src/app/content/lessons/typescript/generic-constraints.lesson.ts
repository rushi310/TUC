import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'generic-constraints',
  title: 'Generic Constraints',
  level: 'intermediate',
  minutes: 30,
  summary: 'Saying with extends what a type parameter must be able to do, safe access with keyof, and passing classes as arguments.',

  definition: [
    'A constraint limits which types may be used for a type parameter: `<T extends { id: number }>`.',
    'In return, you may use the guaranteed members inside the function.',
  ],
  why: [
    'Without a constraint, `T` can be anything, even a number. So the compiler does not allow `item.id`.',
    'With it, the function remains general but safe, and the result keeps the exact type of the caller.',
  ],
  internals: [
    '`T extends X` means "T is assignable to X", not inheritance in the sense of classes. Every type with the required members fits.',
    'T keeps its exact type. If you pass a `Course`, `Course` comes back and not only `{ id: number }`. This is the difference from a normal parameter type.',
    '`K extends keyof T` permits only existing property names, and `T[K]` is the type of this property.',
    'A type parameter may refer to another one, as `K` does to `T`.',
    'You cannot return a concrete object as `T`. `T` could be a narrower type with more properties.',
    'Constructors are described with `new (...args) => T`. The abstract form also accepts abstract classes.',
  ],
  syntax: [
    {
      title: 'Typical constraints',
      level: 'beginner',
      language: 'typescript',
      code: `function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}

function pluck<T, K extends keyof T>(items: readonly T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}

function create<T>(Type: new () => T): T {          // a class as an argument
  return new Type();
}

type Named = { name: string };
type Dated = { createdAt: Date };
function label<T extends Named & Dated>(item: T) {} // several conditions

interface Repository<T extends { id: string }, Input = Omit<T, 'id'>> {
  create(input: Input): T;
  find(id: T['id']): T | undefined;
}`,
    },
  ],
  examples: [
    {
      title: 'Why a constraint is needed',
      level: 'beginner',
      language: 'typescript',
      filename: 'by-id.ts',
      code: `function findWrong<T>(items: T[], id: number) {
  // @ts-expect-error  Property 'id' does not exist on type 'T'
  return items.find((item) => item.id === id);
}

function findById<T extends { id: number }>(items: readonly T[], id: number): T | undefined {
  return items.find((item) => item.id === id);
}

const courses = [{ id: 1, title: 'CSS' }, { id: 2, title: 'Java' }];
const users = [{ id: 7, name: 'Asha', email: 'a@example.com' }];

console.log(findById(courses, 2)?.title);
console.log(findById(users, 7)?.email);

// @ts-expect-error  Property 'id' is missing
void (() => findById([{ name: 'x' }], 1));`,
      output: `Java
a@example.com`,
      runnable: true,
      steps: [
        'In the first version, `T` can be anything. An `id` is not certain.',
        'With `T extends { id: number }`, it is guaranteed.',
        'The result keeps its exact type: `title` is known for courses, and `email` for users.',
        'A list without ids is refused at the call.',
      ],
    },
    {
      title: 'Safe property names with keyof',
      level: 'intermediate',
      language: 'typescript',
      filename: 'keyof.ts',
      code: `function groupBy<T, K extends keyof T>(items: readonly T[], key: K): Map<T[K], T[]> {
  const groups = new Map<T[K], T[]>();
  for (const item of items) {
    const group = groups.get(item[key]);
    if (group) group.push(item);
    else groups.set(item[key], [item]);
  }
  return groups;
}

const courses = [
  { title: 'CSS', level: 'beginner', hours: 10 },
  { title: 'HTML', level: 'beginner', hours: 8 },
  { title: 'Generics', level: 'advanced', hours: 4 },
];
for (const [level, group] of groupBy(courses, 'level')) console.log(level, group.length);

// Only names whose value is a number
type KeysWith<T, V> = { [K in keyof T]: T[K] extends V ? K : never }[keyof T];
function sumOf<T extends Record<K, number>, K extends KeysWith<T, number>>(items: readonly T[], key: K): number {
  return items.reduce((sum, item) => sum + item[key], 0);
}
console.log(sumOf(courses, 'hours'));
// @ts-expect-error  Argument of type '"title"' is not assignable to parameter of type '"hours"'
void (() => sumOf(courses, 'title'));
// @ts-expect-error  '"lvl"' is not a property
void (() => groupBy(courses, 'lvl'));`,
      output: `beginner 2
advanced 1
22`,
      runnable: true,
      steps: [
        '`K extends keyof T` allows only "title", "level" and "hours".',
        '`T[K]` is the type of the chosen property, here `string`.',
        '`KeysWith` selects the names with a suitable value. So `sumOf` cannot add texts.',
        'Both functions work with any objects, without `any`.',
      ],
    },
    {
      title: 'Classes as arguments, and typical mistakes',
      level: 'advanced',
      language: 'typescript',
      filename: 'constructors.ts',
      code: `// 1. A class as an argument
type Constructor<T, Args extends unknown[] = []> = new (...args: Args) => T;

class Registry {
  readonly #instances = new Map<Constructor<unknown>, unknown>();
  get<T>(Type: Constructor<T>): T {
    if (!this.#instances.has(Type)) this.#instances.set(Type, new Type());
    return this.#instances.get(Type) as T;
  }
}
class Logger { lines: string[] = []; log(text: string) { this.lines.push(text); } }
const registry = new Registry();
registry.get(Logger).log('hello');
console.log(registry.get(Logger).lines);

// 2. Why a concrete object is not a T
interface Options { size: number; }
// @ts-expect-error  '{ size: number }' is assignable to the constraint, but T could be a different subtype
const wrongDefault = <T extends Options>(): T => ({ size: 1 });
const withDefault = <T extends Partial<Options>>(options: T) => ({ size: 1, ...options });
console.log(withDefault({}).size, withDefault({ size: 5 }).size);

// 3. An unnecessary type parameter: T occurs only once
const lengthGeneric = <T extends { length: number }>(value: T): number => value.length;
const lengthSimple = (value: { length: number }): number => value.length;   // does the same
console.log(lengthGeneric('ab') === lengthSimple([1, 2]));

// 4. Exact inference: prevent one argument from widening the type
const pick = <T extends string>(options: readonly T[], initial: NoInfer<T>): T =>
  options.includes(initial) ? initial : options[0]!;
console.log(pick(['a', 'b'], 'b'));
// @ts-expect-error  Argument of type '"c"' is not assignable to parameter of type '"a" | "b"'
void (() => pick(['a', 'b'], 'c'));`,
      output: `[ 'hello' ]
1 5
true
b`,
      runnable: true,
      steps: [
        '`Constructor<T>` describes a class that can be created without arguments. `get(Logger)` therefore returns a `Logger`. Dependency injection in Angular works in a similar way.',
        'A caller could demand `wrongDefault<{ size: 1; color: string }>()`. The object would not fulfil this, so the compiler refuses.',
        'If a type parameter is used only once, it is superfluous.',
        '`NoInfer` takes the type only from the first argument. Without it, "c" would simply extend the union.',
      ],
    },
  ],
  lineByLine: [
    { code: 'T extends { id: number }', note: 'Must have an `id`, and may have more.' },
    { code: 'K extends keyof T', note: 'One of the property names of T.' },
    { code: 'new (...args: Args) => T', note: 'The type of a class, not of an instance.' },
    { code: 'NoInfer<T>', note: 'This place does not take part in inference. Since TypeScript 5.4.' },
  ],
  realWorld: [
    'Table components have columns of type `keyof T`, so that typing mistakes are noticed.',
    'In Angular, `inject(Type)` and `viewChild(Type)` take classes as arguments.',
    'Form libraries derive the permitted paths of a form from its value type.',
  ],
  mistakes: [
    { mistake: '`T extends any` or `T extends object` without a reason.', fix: 'Leave out the constraint or write what you need.' },
    { mistake: 'Generics although the type is used only once.', fix: 'Use a normal parameter type.' },
    { mistake: 'Returning an object literal as `T`.', fix: 'Return the concrete type or receive the missing part as an argument.' },
    { mistake: '`key: string` for property names.', fix: 'Use `K extends keyof T`.' },
    { mistake: 'Chains of constraints that nobody can read.', fix: 'Give steps a name, or make the function simpler.' },
  ],
  bestPractices: [
    'Demand as little as possible.',
    'Use a type parameter only if it connects at least two places.',
    'Let types be inferred, so that callers do not have to write them.',
    'Use clear names when there are several: `TItem`, `TKey`.',
    'Test with `@ts-expect-error` that wrong calls are refused.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a generic constraint?', answer: 'It limits a type parameter: `<T extends { length: number }>` accepts only types with a `length`. In the function you may then use `length`. Without a constraint, nothing is known about `T`, so no property can be accessed.' },
    { level: 'beginner', question: 'What does "K extends keyof T" mean?', answer: '`keyof T` is the union of all property names of `T`. `K` must be one of them. So `getValue(user, "nmae")` is an error, and the result type `T[K]` is exactly the type of the chosen property.' },
    { level: 'intermediate', question: 'Why use <T extends Animal>(a: T): T instead of (a: Animal): Animal?', answer: 'With the simple form, a `Dog` becomes an `Animal` in the result, and `bark()` is no longer known. With the generic, the exact type is preserved from argument to result. If the function returns nothing or something independent of `T`, the simple form is enough and preferable.' },
    { level: 'intermediate', question: 'How do you type a function that receives a class and creates an instance?', answer: 'The parameter has the type of a constructor: `function create<T>(Type: new () => T): T { return new Type(); }`. `T` is inferred from the class. For arguments, add `Args extends unknown[]` and `new (...args: Args) => T`. For abstract classes there is `abstract new () => T`, but then no instance can be created directly.' },
    { level: 'advanced', question: 'Why does "could be instantiated with a different subtype of constraint" appear, and how do you solve it?', answer: 'You return a concrete value as `T`, but the caller chooses `T`. With `T extends Options`, `T` could be `Options & { color: string }`, and your object has no colour. Solutions: do not use a generic and return `Options`, receive the missing part as a parameter, or return a combination such as `T & Options`. An assertion `as T` only hides the problem.' },
    { level: 'scenario', question: 'A colleague writes sortBy(items, "pirce") and gets an unsorted list without an error. How do you redesign the function?', answer: 'The parameter is a `string`. Change it to `<T, K extends keyof T>(items: readonly T[], key: K)`, so that only existing names are accepted. Limit the values to what can be compared, such as `string | number | Date`, by means of a helper type. The result is a new list `T[]`. Alternatively accept a function `(item: T) => string | number`, which also allows nested values. Correct the places that now report errors; there may be more.' },
    { level: 'production', question: 'When do generic types in shared code do more harm than good?', answer: 'If callers must give types by hand, messages fill the screen, or a parameter serves only a single case. Signs are more than three parameters, nested conditions and assertions inside. Then two concrete functions are often better. Provide important generics with examples, type tests for right and wrong calls and simple named helper types. Watch the checking time with `--extendedDiagnostics`. The measure is whether the call is easy to read.' },
  ],
  assignments: [
    { level: 'beginner', title: 'maxBy', task: 'Write `maxBy(items, key)` that returns the item with the largest number.', expected: 'Only numeric properties are accepted, and an empty list gives `undefined`.' },
    { level: 'intermediate', title: 'Repository', task: 'Write a class `MemoryRepository<T>` with create, find, update and delete.', expected: '`create` does not accept an id, and `update` accepts part of the fields.' },
    { level: 'advanced', title: 'Small container', task: 'Write a container that registers classes and creates them with their dependencies.', expected: '`get(Type)` returns the exact type, and circular dependencies are reported.' },
  ],
  quiz: [
    { question: 'Which types fit <T extends { length: number }>?', options: ['Only arrays', 'Everything with a numeric length', 'Only strings', 'All types'], answer: 1, explanation: 'The structure counts, so strings, arrays and your own objects fit.' },
    { question: 'What is T[K] with K = "price" and price: number?', options: ['"price"', 'number', 'T', 'unknown'], answer: 1, explanation: 'It is the type of this property.' },
    { question: 'What is the type of a class passed as an argument?', options: ['T', 'typeof T', 'new (...args) => T', 'class T'], answer: 2, explanation: 'T alone would be an instance, not the class.' },
  ],
  diagrams: [],
};
