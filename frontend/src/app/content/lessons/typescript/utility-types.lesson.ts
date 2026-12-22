import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'utility-types',
  title: 'Utility Types',
  level: 'advanced',
  minutes: 35,
  summary: 'The built-in helpers such as Partial, Pick, Omit, Record and ReturnType, which derive new types from existing ones.',

  definition: [
    'Utility types are generic types that TypeScript supplies. They take a type and make a new one from it, such as `Partial<User>` with all fields optional.',
    'They work without an import and, like all types, leave no code.',
  ],
  why: [
    'For one thing you often need several types: complete, for creating, for changing, for display. Derived types follow automatically if the original changes.',
    'Copied types drift apart sooner or later.',
  ],
  internals: [
    'For objects: `Partial`, `Required`, `Readonly`, `Pick`, `Omit` and `Record`. They work only on the first level.',
    'For unions: `Exclude` removes members, `Extract` keeps them, and `NonNullable` removes `null` and `undefined`.',
    'For functions: `Parameters`, `ReturnType`, `ConstructorParameters` and `InstanceType`. `Awaited` unwraps promises.',
    '`Omit` accepts any names, also misspelled ones. `Pick` accepts only existing ones.',
    'With a union of objects, `Omit` keeps only what all have in common. For discriminated unions, a distributive version is needed.',
    'They are written in TypeScript itself, mostly as mapped or conditional types. Go to the definition in the editor to see them.',
  ],
  syntax: [
    {
      title: 'Overview',
      level: 'beginner',
      language: 'typescript',
      code: `interface User { id: number; name: string; email?: string; }

type A = Partial<User>;                   // all optional
type B = Required<User>;                  // all required
type C = Readonly<User>;                  // no assignments
type D = Pick<User, 'id' | 'name'>;       // only these
type E = Omit<User, 'id'>;                // all but these
type F = Record<'css' | 'java', number>;  // { css: number; java: number }

type Status = 'open' | 'paid' | 'lost' | null;
type G = Exclude<Status, 'lost'>;         // 'open' | 'paid' | null
type H = Extract<Status, string>;         // 'open' | 'paid' | 'lost'
type I = NonNullable<Status>;             // 'open' | 'paid' | 'lost'

declare function load(id: number, force?: boolean): Promise<User[]>;
type J = Parameters<typeof load>;         // [id: number, force?: boolean]
type K = ReturnType<typeof load>;         // Promise<User[]>
type L = Awaited<K>;                      // User[]`,
    },
  ],
  examples: [
    {
      title: 'One type, several views',
      level: 'beginner',
      language: 'typescript',
      filename: 'views.ts',
      code: `interface Course {
  id: number;
  title: string;
  price: number;
  tags: string[];
}
type NewCourse = Omit<Course, 'id'>;
type CourseChange = Partial<NewCourse>;
type CourseLine = Pick<Course, 'id' | 'title'>;

const courses = new Map<number, Course>();

function create(input: NewCourse): Course {
  const course = { id: courses.size + 1, ...input };
  courses.set(course.id, course);
  return course;
}
function change(id: number, changes: CourseChange): Course | undefined {
  const course = courses.get(id);
  return course && Object.assign(course, changes);
}
const lines = (): CourseLine[] => [...courses.values()].map(({ id, title }) => ({ id, title }));

create({ title: 'CSS', price: 499, tags: ['web'] });
console.log(change(1, { price: 399 })?.price);
console.log(lines());

// @ts-expect-error  Property 'price' is missing
void (() => create({ title: 'Java', tags: [] }));
// @ts-expect-error  'id' does not exist in type 'CourseChange'
void (() => change(1, { id: 5 }));`,
      output: `399
[ { id: 1, title: 'CSS' } ]`,
      runnable: true,
      steps: [
        '`NewCourse` is a course without an id, because the store assigns it.',
        '`CourseChange` may contain any part of it, but not the id.',
        '`CourseLine` is for the list and contains two fields.',
        'If `Course` gets a new required field, `create` demands it automatically.',
      ],
    },
    {
      title: 'Record, Exclude and types of functions',
      level: 'intermediate',
      language: 'typescript',
      filename: 'record.ts',
      code: `type Status = 'open' | 'paid' | 'shipped' | 'cancelled';
type ActiveStatus = Exclude<Status, 'cancelled'>;

const LABELS: Record<Status, string> = {
  open: 'Open', paid: 'Paid', shipped: 'Shipped', cancelled: 'Cancelled',
};
// @ts-expect-error  Property 'shipped' is missing
const incomplete: Record<ActiveStatus, string> = { open: 'Open', paid: 'Paid' };
console.log(LABELS.paid, Object.keys(incomplete).length);

// Partial<Record> if not every key has a value
const counts: Partial<Record<Status, number>> = {};
for (const status of ['open', 'paid', 'open'] as const) counts[status] = (counts[status] ?? 0) + 1;
console.log(counts, counts.shipped ?? 0);

// Derive types from a function, for example one from a library
async function loadReport(year: number, options = { draft: false }) {
  return { year, rows: [1, 2, 3], draft: options.draft };
}
type Report = Awaited<ReturnType<typeof loadReport>>;
type Options = NonNullable<Parameters<typeof loadReport>[1]>;

const options: Options = { draft: true };
const report: Report = await loadReport(2026, options);
const sum = (r: Pick<Report, 'rows'>) => r.rows.reduce((a, b) => a + b, 0);
console.log(sum(report), report.draft);`,
      output: `Paid 2
{ open: 2, paid: 1 } 0
6 true`,
      runnable: true,
      steps: [
        '`Record<Status, string>` demands a label for each status.',
        'For counting, not all keys exist. `Partial<Record<…>>` says so honestly.',
        '`Awaited<ReturnType<…>>` gives the content of the promise. This is useful if a library does not export its types.',
        '`Parameters<…>[1]` is the type of the second parameter.',
        '`sum` demands only the field it needs.',
      ],
    },
    {
      title: 'Limits, and your own helpers',
      level: 'advanced',
      language: 'typescript',
      filename: 'own.ts',
      code: `interface Settings { theme: string; layout: { sidebar: boolean; width: number }; }

// Only the first level
const frozen: Readonly<Settings> = { theme: 'dark', layout: { sidebar: true, width: 240 } };
frozen.layout.width = 300;                                        // allowed
console.log(frozen.layout.width);

type DeepReadonly<T> = T extends (...args: never[]) => unknown ? T
  : T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
const deep: DeepReadonly<Settings> = frozen;
// @ts-expect-error  Cannot assign to 'width' because it is a read-only property
void (() => { deep.layout.width = 1; });

// Omit does not notice typing mistakes
type Careless = Omit<Settings, 'thme'>;                           // no error
type StrictOmit<T, K extends keyof T> = Omit<T, K>;
// @ts-expect-error  Type '"thme"' does not satisfy the constraint
type Careful = StrictOmit<Settings, 'thme'>;
const careless: Careless = { theme: 'still there', layout: frozen.layout };
console.log(careless.theme);

// Omit destroys discriminated unions
type Shape = { kind: 'circle'; r: number; id: string } | { kind: 'square'; a: number; id: string };
type Flat = Omit<Shape, 'id'>;                                    // only { kind: … }
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type NewShape = DistributiveOmit<Shape, 'id'>;
// @ts-expect-error  'r' does not exist in type 'Flat'
const flat: Flat = { kind: 'circle', r: 1 };
const shape: NewShape = { kind: 'circle', r: 1 };
console.log(shape.kind, Object.keys(flat).length);

// At least one field must be given
type AtLeastOne<T> = { [K in keyof T]-?: Required<Pick<T, K>> & Partial<Omit<T, K>> }[keyof T];
const search = (filter: AtLeastOne<{ title: string; level: string }>) => Object.keys(filter).join();
console.log(search({ level: 'beginner' }));
// @ts-expect-error  '{}' is not assignable
void (() => search({}));`,
      output: `300
still there
circle 2
level`,
      runnable: true,
      steps: [
        '`Readonly` protects only `theme` and `layout` itself, not the content of `layout`.',
        '`DeepReadonly` goes through all levels. Functions are left as they are.',
        '`StrictOmit` accepts only existing names.',
        'A condition with `T extends unknown` distributes the union, so that each member is treated separately.',
        'Such helpers belong in one file, with an example and a test. Packages such as `type-fest` contain many tested ones.',
      ],
    },
  ],
  lineByLine: [
    { code: "Omit<Course, 'id'>", note: 'All fields except the id.' },
    { code: 'Record<Status, string>', note: 'An object with exactly these keys.' },
    { code: 'Awaited<ReturnType<typeof f>>', note: 'What you get after `await f()`.' },
    { code: 'T extends unknown ? … : never', note: 'Distributes over each member of a union.' },
  ],
  realWorld: [
    'Types for creating and changing in REST clients are typically `Omit` and `Partial` of the main type.',
    '`Record<string, unknown>` is the usual type for "some object".',
    'In tests, `Partial<User>` is used for functions that create test data.',
  ],
  mistakes: [
    { mistake: '`Partial<User>` as a parameter although some fields are required.', fix: 'Combine: `Pick<User, "id"> & Partial<User>`.' },
    { mistake: 'Returning database objects with `Omit<User, "password">` as a type.', fix: 'The field is still in the object. Remove it at run time.' },
    { mistake: 'Believing that `Readonly` is deep.', fix: 'Use your own deep version or design flat data.' },
    { mistake: 'Nesting five utility types in one line.', fix: 'Give intermediate steps names.' },
    { mistake: '`Record<string, T>` for an incomplete table.', fix: 'Use `Partial<Record<…>>` or a `Map`.' },
  ],
  bestPractices: [
    'Define one complete type and derive the others.',
    'Give derived types a name from the subject: `NewCourse`.',
    'Prefer `Pick` to `Omit` for public data, since new fields are then not included automatically.',
    'Use `Record` to enforce completeness.',
    'Do not derive if two types only happen to look alike.',
  ],
  interview: [
    { level: 'beginner', question: 'What do Partial, Pick and Omit do?', answer: '`Partial<T>` makes all properties optional. `Pick<T, "a" | "b">` keeps only the named ones. `Omit<T, "a">` removes the named ones. They are used to derive types for changing, displaying and creating from one main type.' },
    { level: 'beginner', question: 'What is Record<K, V>?', answer: 'An object type with the keys `K` and values `V`. With a union as the key, such as `Record<"open" | "paid", string>`, every key must be present. With `Record<string, number>`, any keys are allowed.' },
    { level: 'intermediate', question: 'What is the difference between Omit and Exclude?', answer: '`Omit` works on object types and removes properties by name. `Exclude` works on unions and removes members. `Omit<User, "id">` is a user without an id, and `Exclude<"a" | "b", "a">` is `"b"`. Internally, `Omit` uses `Exclude` on the keys.' },
    { level: 'intermediate', question: 'How do you get the type that an async function from a library resolves to?', answer: 'With `Awaited<ReturnType<typeof fn>>`. `typeof fn` is the type of the function, `ReturnType` gives its promise, and `Awaited` its content, also with nested promises. For single fields, append `["items"][number]`. If the library exports the type, use that.' },
    { level: 'advanced', question: 'Why does Omit not work well with discriminated unions?', answer: '`keyof` of a union contains only the common keys. `Omit` is not distributive, so it makes a single object from them, and special fields as well as the connection to `kind` are lost. A distributive version solves it: `type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never`. The condition is applied to each member separately.' },
    { level: 'scenario', question: 'An update endpoint takes Partial<User>, and a user has made themselves an administrator. What went wrong?', answer: '`Partial<User>` also contains `role`, and the type does not check anything at run time anyway. Define the permitted fields with `Pick<User, "name" | "city">` as optional, and check the request with a schema that refuses or removes unknown fields. Write only these fields to the database. Role changes get their own endpoint with a permission check. Look in the logs for further cases, and write a test that sends `role`.' },
    { level: 'production', question: 'How far should types be derived from each other in a large code base?', answer: 'Derive if they describe the same thing and must change together, for example "new course" from "course". Keep them separate if they belong to different borders, such as database, API and display, even if they are equal today. Otherwise an internal field changes the public interface. Do not build chains over many files, because messages and go-to-definition become hard to follow. Name the result types, and test public ones with type tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'User views', task: 'Derive types for registration, profile change and public display from `User`.', expected: 'The password occurs only in the registration.' },
    { level: 'intermediate', title: 'Translations', task: 'Type translations so that every language has all texts.', expected: 'A missing text in one language is reported.' },
    { level: 'advanced', title: 'Rebuild', task: 'Write `Partial`, `Pick`, `Exclude` and `ReturnType` yourself.', expected: 'Type tests show that they behave like the originals.' },
  ],
  quiz: [
    { question: 'Which type makes all properties optional?', options: ['Required', 'Partial', 'Readonly', 'Optional'], answer: 1, explanation: 'Required does the opposite.' },
    { question: 'What is Exclude<"a" | "b" | "c", "a">?', options: ['"a"', '"b" | "c"', 'never', 'An error'], answer: 1, explanation: 'Exclude removes members from a union.' },
    { question: 'Does Readonly<T> protect nested objects?', options: ['Yes', 'No', 'Only arrays', 'Only in strict mode'], answer: 1, explanation: 'It affects only the first level.' },
  ],
  diagrams: [],
};
