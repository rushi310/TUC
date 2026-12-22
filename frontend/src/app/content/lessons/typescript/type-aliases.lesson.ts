import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'type-aliases',
  title: 'Type Aliases',
  level: 'intermediate',
  minutes: 25,
  summary: 'Giving any type a name with type, from unions and functions to calculated types, and choosing between type and interface.',

  definition: [
    'A type alias gives a type a name: `type Id = string | number`. Afterwards you use the name instead of the whole type.',
    'It can name anything: primitives, unions, tuples, functions, objects and types that are calculated from others.',
  ],
  why: [
    'Complicated types get a meaning. `Status` says more than a row of texts.',
    'Interfaces can describe only object shapes. Unions and calculated types need `type`.',
  ],
  internals: [
    'An alias creates no new type, only another name. `type Rupees = number` is completely interchangeable with `number`.',
    'An alias cannot be declared twice and is never merged.',
    'It can have parameters: `type Result<T> = …`. These are types that are calculated from others.',
    'Aliases may refer to themselves, for example for JSON or trees. The reference must stand inside an object, array or union.',
    '`&` combines object types like `extends`. With contradictions, `extends` reports an error, while `&` silently creates an impossible type.',
    'In messages and hints, the editor often shows the resolved content of an alias, but the name of an interface.',
  ],
  syntax: [
    {
      title: 'What can be named',
      level: 'beginner',
      language: 'typescript',
      code: `type UserId = string;
type Status = 'open' | 'paid' | 'cancelled';
type Point = { x: number; y: number };
type Pair = [key: string, value: number];
type Callback = (error: Error | null, data?: string) => void;

type Nullable<T> = T | null;                       // with a parameter
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

type Point3D = Point & { z: number };              // combining
type StatusLabels = Record<Status, string>;        // calculated from another type

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };   // recursive`,
    },
  ],
  examples: [
    {
      title: 'Readable names for unions and functions',
      level: 'beginner',
      language: 'typescript',
      filename: 'names.ts',
      code: `type Level = 'beginner' | 'intermediate' | 'advanced';
type Course = { title: string; level: Level };
type Matcher = (course: Course) => boolean;

const byLevel = (level: Level): Matcher => (course) => course.level === level;

const courses: Course[] = [
  { title: 'HTML', level: 'beginner' },
  { title: 'Generics', level: 'advanced' },
];
console.log(courses.filter(byLevel('advanced')).map((c) => c.title));

// @ts-expect-error  Argument of type '"expert"' is not assignable to parameter of type 'Level'
byLevel('expert');`,
      output: `[ 'Generics' ]`,
      runnable: true,
      steps: [
        '`Level` is used in three places, but defined only once.',
        '`Matcher` gives the function type a meaning, so the signature of `byLevel` is easy to read.',
        'A new level needs only one change. The compiler then shows where something is missing.',
      ],
    },
    {
      title: 'type and interface compared',
      level: 'intermediate',
      language: 'typescript',
      filename: 'compare.ts',
      code: `interface UserI { name: string; }
type UserT = { name: string };

// For objects, both are interchangeable
const a: UserI = { name: 'Asha' };
const b: UserT = a;
console.log(b.name);

// Extending
interface AdminI extends UserT { rights: string[]; }
type AdminT = UserI & { rights: string[] };
const admin: AdminI = { name: 'Ravi', rights: ['all'] };
const same: AdminT = admin;
console.log(same.rights.length);

// Contradiction: extends reports it, & stays silent
type Broken = { id: number } & { id: string };        // id: never
// @ts-expect-error  Type 'number' is not assignable to type 'never'
const impossible: Broken = { id: 1 };
console.log(typeof impossible.id);

// A class can implement both, except for a union
class Person implements UserT { constructor(public name: string) {} }
console.log(new Person('Meera').name);

// Difference: an index signature
const take = (record: Record<string, unknown>) => Object.keys(record).length;
console.log(take({ name: 'x' } as UserT));
// @ts-expect-error  Index signature for type 'string' is missing in type 'UserI'
void (() => take(a));`,
      output: `Asha
1
number
Meera
1`,
      runnable: true,
      steps: [
        'For simple object shapes there is no difference in use.',
        '`extends` and `&` can also be mixed.',
        'With `&`, the contradiction shows only later, when no value fits.',
        'An interface could be extended by others at any time. So it does not fit an index signature automatically, but a type alias does.',
        'Rule of thumb: `interface` for objects that others should extend, `type` for everything else. Above all, be consistent.',
      ],
    },
    {
      title: 'Calculated and recursive types',
      level: 'advanced',
      language: 'typescript',
      filename: 'calculated.ts',
      code: `type Result<T, E extends string = string> = { ok: true; value: T } | { ok: false; error: E };

const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
const fail = <E extends string>(error: E): Result<never, E> => ({ ok: false, error });

type ParseError = 'empty' | 'not a number';
function parsePrice(text: string): Result<number, ParseError> {
  if (text.trim() === '') return fail('empty');
  const value = Number(text);
  return Number.isNaN(value) ? fail('not a number') : ok(value);
}

const MESSAGES: Record<ParseError, string> = {
  empty: 'Please enter a price',
  'not a number': 'Digits only, please',
};
for (const text of ['49.5', '', 'abc']) {
  const result = parsePrice(text);
  console.log(result.ok ? result.value * 2 : MESSAGES[result.error]);
}

// Recursive: everything that can be written as JSON
type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
function count(value: Json): number {
  if (Array.isArray(value)) return value.reduce<number>((n, v) => n + count(v), 1);
  if (typeof value === 'object' && value !== null) return Object.values(value).reduce<number>((n, v) => n + count(v), 1);
  return 1;
}
console.log(count({ a: [1, 2], b: null }));
// @ts-expect-error  Type 'Date' is not assignable to type 'Json'
void (() => count({ created: new Date() }));

// A tree
type Tree<T> = { value: T; children?: Tree<T>[] };
const menu: Tree<string> = { value: 'Home', children: [{ value: 'Courses', children: [{ value: 'CSS' }] }] };
const depth = <T>(node: Tree<T>): number => 1 + Math.max(0, ...(node.children ?? []).map(depth));
console.log(depth(menu));`,
      output: `99
Please enter a price
Digits only, please
5
3`,
      runnable: true,
      steps: [
        '`Result` is either a success with a value or a failure with a reason. In contrast to exceptions, the possible errors are part of the type.',
        '`Record<ParseError, string>` demands a message for each error.',
        '`Json` refers to itself. So the compiler reports values that would be lost or changed as JSON.',
        '`Tree<T>` is a recursive type with a parameter. The function for it is recursive as well.',
      ],
    },
  ],
  lineByLine: [
    { code: "type Level = 'beginner' | …", note: 'A name for a union. This is not possible with an interface.' },
    { code: 'type Result<T, E extends string = string>', note: 'Parameters with a constraint and a default.' },
    { code: 'UserI & { rights: string[] }', note: 'An intersection: has the properties of both.' },
    { code: 'Json[] | { [key: string]: Json }', note: 'A reference to itself inside an array and an object.' },
  ],
  realWorld: [
    'State in Redux and NgRx is typically described with unions of action types.',
    'Types from Zod are aliases: `type User = z.infer<typeof UserSchema>`.',
    'The Angular style guide allows both. Angular\'s own code uses interfaces for objects and aliases for unions and functions.',
  ],
  mistakes: [
    { mistake: 'Expecting `type Rupees = number` to prevent mix-ups.', fix: 'It is only another name. Use a branded type.' },
    { mistake: 'Aliases for everything: `type Name = string`.', fix: 'Use them only if they carry meaning or save repetition.' },
    { mistake: 'Long chains of `&`.', fix: 'Use `interface … extends`. It reports contradictions and is checked faster.' },
    { mistake: 'Copying types by hand.', fix: 'Derive them with `Pick`, `Omit` or `typeof`.' },
    { mistake: 'Nested conditions nobody understands.', fix: 'Split them into named steps.' },
  ],
  bestPractices: [
    'Use `type` for unions, tuples, functions and calculated types.',
    'Use `interface` for object shapes, especially in public interfaces.',
    'Choose names from the subject: `OrderStatus`, not `StringUnion`.',
    'Define each type in one place.',
    'Write names with a capital letter, without a prefix or suffix such as `Type`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a type alias?', answer: 'A name for a type, written as `type Status = "open" | "paid"`. It can name any type: unions, tuples, functions, objects and calculated types. It does not create a new, separate type, and nothing of it remains at run time.' },
    { level: 'beginner', question: 'Give an example that is possible with type but not with interface.', answer: 'A union: `type Id = string | number`. Likewise tuples such as `type Pair = [string, number]`, names for primitive types, and calculated types such as mapped or conditional ones. An interface describes only object shapes and functions.' },
    { level: 'intermediate', question: 'What are the differences between an interface and a type alias?', answer: 'For object shapes they are nearly equal. Interfaces can be merged and extended with `extends`, which reports contradictions. Aliases can also describe unions, tuples and calculated types, and are combined with `&`. Classes can implement both, unless the alias is a union. A clear rule in the team is more important than the choice.' },
    { level: 'intermediate', question: 'What is a recursive type alias?', answer: 'A type that refers to itself, for example for trees, menus or JSON: `type Tree = { value: string; children?: Tree[] }`. The reference must be inside an object, array or similar, so that the compiler can evaluate it step by step. Direct self-reference such as `type A = A | string` is an error.' },
    { level: 'advanced', question: 'Why does the TypeScript team recommend extends over intersections for performance?', answer: 'An interface with `extends` creates one flat type that is checked once and stored by name. Intersections are combined again recursively, and comparisons have to consider each part. With many and large types, the difference can be felt. In addition, `extends` reports incompatible properties at the declaration, whereas `&` turns them into `never`.' },
    { level: 'scenario', question: 'A function returns null for "not found", for "no permission" and for "server error". How would you improve it with types?', answer: 'Define a result type as a discriminated union: `{ ok: true; value: T } | { ok: false; reason: "not-found" | "forbidden" | "failed" }`. Callers must check `ok` before they access the value, and can react to each reason. A `Record` with all reasons ensures that each has a message. Real programming errors are still thrown as exceptions. Change callers step by step, beginning with those that show messages.' },
    { level: 'production', question: 'Which conventions for types would you lay down in a large project?', answer: '`interface` for object shapes, `type` for everything else, checked by the linter rule `consistent-type-definitions`. Types are next to their code, and shared ones are in one package without dependencies. One source per concept, with others derived. No prefixes. `import type` for pure types. Calculated types need a name, a comment with an example and a type test. Types for API data are generated and not edited by hand.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Give names', task: 'Find five repeated types in a file and replace them with aliases.', expected: 'The names come from the subject, and the file has become shorter.' },
    { level: 'intermediate', title: 'Result instead of exceptions', task: 'Rewrite a checking function with `Result`.', expected: 'Every caller handles the failure, which the compiler demands.' },
    { level: 'advanced', title: 'Typed settings tree', task: 'Describe nested settings with groups and values as a recursive type.', expected: 'A function finds a value by its path and returns `undefined` for unknown ones.' },
  ],
  quiz: [
    { question: 'Does "type Rupees = number" create a new type?', options: ['Yes', 'No, only a name', 'Only in strict mode', 'Only for constants'], answer: 1, explanation: 'Both are interchangeable everywhere.' },
    { question: 'Which can only be written with type?', options: ['An object shape', 'A union', 'A method', 'An optional property'], answer: 1, explanation: 'Interfaces cannot describe unions.' },
    { question: 'What is { id: number } & { id: string }?', options: ['An error', '{ id: number | string }', '{ id: never }', '{ id: any }'], answer: 2, explanation: 'No value is a number and a string at the same time.' },
  ],
  diagrams: [],
};
