import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'keyof',
  title: 'keyof',
  level: 'advanced',
  minutes: 25,
  summary: 'Property names as a union type, indexed access with T[K], and functions that know exactly which property they work with.',

  definition: [
    '`keyof T` is the union of all property names of a type. For `{ id: number; title: string }` it is `"id" | "title"`.',
    'With indexed access `T["title"]` you get the type of a property. Together they connect a name with its value.',
  ],
  why: [
    'Many functions receive a property name: sorting, grouping, form fields. With `string`, typing mistakes remain unnoticed.',
    'If a property is renamed, the compiler finds all places that name it.',
  ],
  internals: [
    '`keyof` works only on types. For a value, write `keyof typeof value`.',
    'With an index signature, the result is general: `keyof { [k: string]: number }` is `string | number`, because number keys are also permitted.',
    'For a union, only the common names result. For an intersection, all names of both.',
    '`T[K]` with a union of names gives the union of the value types. `T[keyof T]` is the union of all values, and `T[number]` the item type of an array.',
    'If a function assigns to `obj[key]`, TypeScript demands a value that fits all possible keys. A generic `K` avoids this.',
    '`Object.keys` returns `string[]`, not `(keyof T)[]`, because an object may have more properties at run time than its type says.',
  ],
  syntax: [
    {
      title: 'Names and value types',
      level: 'beginner',
      language: 'typescript',
      code: `interface Course { id: number; title: string; tags: string[]; }

type Key = keyof Course;                  // 'id' | 'title' | 'tags'
type Title = Course['title'];             // string
type IdOrTitle = Course['id' | 'title'];  // number | string
type AnyValue = Course[keyof Course];     // number | string | string[]
type Tag = Course['tags'][number];        // string

function get<T, K extends keyof T>(object: T, key: K): T[K] {
  return object[key];
}
function set<T, K extends keyof T>(object: T, key: K, value: T[K]): void {
  object[key] = value;
}

const PRICES = { css: 499, java: 1999 };
type CourseId = keyof typeof PRICES;      // 'css' | 'java'`,
    },
  ],
  examples: [
    {
      title: 'Sorting by a property',
      level: 'beginner',
      language: 'typescript',
      filename: 'sort.ts',
      code: `interface Course { title: string; hours: number; free: boolean; }
const courses: Course[] = [
  { title: 'Java', hours: 40, free: false },
  { title: 'CSS', hours: 10, free: true },
  { title: 'Git', hours: 4, free: true },
];

function sortBy<T>(items: readonly T[], key: keyof T): T[] {
  return items.toSorted((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0));
}

console.log(sortBy(courses, 'hours').map((c) => c.title));
console.log(sortBy(courses, 'title').map((c) => c.title));

// @ts-expect-error  Argument of type '"hour"' is not assignable to parameter of type 'keyof Course'
void (() => sortBy(courses, 'hour'));`,
      output: `[ 'Git', 'CSS', 'Java' ]
[ 'CSS', 'Git', 'Java' ]`,
      runnable: true,
      steps: [
        '`keyof T` allows only "title", "hours" and "free" for courses.',
        'The editor suggests these names.',
        'The typing mistake "hour" would give an unsorted list in JavaScript.',
      ],
    },
    {
      title: 'Name and value belong together',
      level: 'intermediate',
      language: 'typescript',
      filename: 'set.ts',
      code: `interface Settings { theme: 'light' | 'dark'; fontSize: number; beta: boolean; }
const settings: Settings = { theme: 'light', fontSize: 16, beta: false };

// Without a generic, the value could be any of the types
function setLoose(key: keyof Settings, value: Settings[keyof Settings]) {
  // @ts-expect-error  Type 'string | number | boolean' is not assignable to type 'never'
  settings[key] = value;
}
void setLoose;

function set<K extends keyof Settings>(key: K, value: Settings[K]): void {
  settings[key] = value;
}
set('fontSize', 18);
set('theme', 'dark');
console.log(settings);
// @ts-expect-error  Argument of type 'string' is not assignable to parameter of type 'number'
void (() => set('fontSize', 'dark'));

// Object.keys returns string[]
for (const key of Object.keys(settings)) {
  // @ts-expect-error  Element implicitly has an 'any' type: string cannot be used as an index
  const unsafe = () => settings[key];
  void unsafe;
}
const KEYS = ['theme', 'fontSize', 'beta'] as const satisfies readonly (keyof Settings)[];
console.log(KEYS.map((key) => key + '=' + settings[key]).join(', '));`,
      output: `{ theme: 'dark', fontSize: 18, beta: false }
theme=dark, fontSize=18, beta=false`,
      runnable: true,
      steps: [
        'In `setLoose`, the connection between name and value is missing. The compiler refuses the assignment.',
        'With `K`, TypeScript remembers which name is meant, and `Settings[K]` is exactly its type.',
        '`Object.keys` is cautious, because an object could contain additional properties.',
        'A fixed list of keys, checked with `satisfies`, is safe and determines the order as well.',
      ],
    },
    {
      title: 'Selecting keys by their value type, and paths',
      level: 'advanced',
      language: 'typescript',
      filename: 'paths.ts',
      code: `interface Course {
  id: number; title: string; hours: number;
  teacher: { name: string; address: { city: string } };
}

type KeysOfType<T, V> = { [K in keyof T]-?: T[K] extends V ? K : never }[keyof T];
type NumberKey = KeysOfType<Course, number>;                       // 'id' | 'hours'
const total = (items: Course[], key: NumberKey) => items.reduce((sum, item) => sum + item[key], 0);

const course: Course = { id: 1, title: 'CSS', hours: 10, teacher: { name: 'Asha', address: { city: 'Pune' } } };
console.log(total([course, course], 'hours'));
// @ts-expect-error  Argument of type '"title"' is not assignable
void (() => total([course], 'title'));

// Paths with dots
type Path<T> = T extends object
  ? { [K in keyof T & string]: T[K] extends object ? K | \`\${K}.\${Path<T[K]>}\` : K }[keyof T & string]
  : never;
type PathValue<T, P extends string> = P extends \`\${infer K}.\${infer Rest}\`
  ? K extends keyof T ? PathValue<T[K], Rest> : never
  : P extends keyof T ? T[P] : never;

function read<T extends object, P extends Path<T>>(object: T, path: P): PathValue<T, P> {
  return path.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown>)[key], object) as PathValue<T, P>;
}
const city = read(course, 'teacher.address.city');                 // type string
console.log(city.toUpperCase(), read(course, 'hours').toFixed(1));
// @ts-expect-error  '"teacher.adress.city"' is not a path
void (() => read(course, 'teacher.adress.city'));

// Union and intersection
type A = { id: number; a: string }; type B = { id: number; b: string };
const common: keyof (A | B) = 'id';                                // only 'id'
const all: (keyof (A & B))[] = ['id', 'a', 'b'];
console.log(common, all.length);`,
      output: `20
PUNE 10.0
id 3`,
      runnable: true,
      steps: [
        '`KeysOfType` goes through all keys and keeps only those with a suitable value type. The others become `never` and disappear.',
        '`Path` builds all permitted paths, such as "teacher.name".',
        '`PathValue` splits the path at the dot and follows it to the type of the value.',
        'Form libraries use such types. In your own code they are rarely worthwhile: `(c) => c.teacher.address.city` is simpler and just as safe.',
        'For deep or recursive types, `Path` can become very large and slow.',
      ],
    },
  ],
  lineByLine: [
    { code: 'K extends keyof T', note: 'One certain property name.' },
    { code: 'value: T[K]', note: 'The type that belongs to exactly this name.' },
    { code: 'keyof typeof PRICES', note: 'From the value to its type, then to its keys.' },
    { code: "Course['tags'][number]", note: 'The type of the items of a list.' },
  ],
  realWorld: [
    'Columns of a table component: `columns: (keyof Row)[]`.',
    'Angular Signal Forms derive the fields of a form from the type of the model.',
    'Typed translations: `translate(key: keyof typeof en)`.',
  ],
  mistakes: [
    { mistake: 'Writing `keyof settings` for a value.', fix: 'Write `keyof typeof settings`.' },
    { mistake: 'Casting `Object.keys(x) as (keyof T)[]` everywhere.', fix: 'It is acceptable for objects you created yourself. With foreign data use a fixed list.' },
    { mistake: 'Using `T[keyof T]` as the type of a value for a certain key.', fix: 'Use a generic `K`.' },
    { mistake: 'Expecting `keyof (A | B)` to give all names.', fix: 'It gives only the common ones. Distribute the union if necessary.' },
    { mistake: 'Calculating deep paths as types without need.', fix: 'Pass a function that reads the value.' },
  ],
  bestPractices: [
    'Use `keyof` for each parameter that names a property.',
    'Use a generic if name and value belong together.',
    'Use `T["field"]` instead of repeating a type.',
    'Prefer selector functions to long paths.',
    'Name complicated helper types and test them.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the keyof operator return?', answer: 'The union of the property names of a type as literals. `keyof { id: number; name: string }` is `"id" | "name"`. With it, a parameter accepts only existing names, and the compiler finds typing mistakes and forgotten places after renaming.' },
    { level: 'beginner', question: 'How do you get the type of a single property?', answer: 'With indexed access: `User["email"]`. It also works with nested properties such as `User["address"]["city"]` and with list items: `User["orders"][number]`. So the type follows automatically if the original changes.' },
    { level: 'intermediate', question: 'Why does a setter function need a generic key instead of just keyof T?', answer: 'With `set(key: keyof T, value: T[keyof T])`, name and value are independent, so a text could be assigned to a number field. With `<K extends keyof T>(key: K, value: T[K])`, the type of the value follows from the name. The compiler can then check both the call and the assignment inside.' },
    { level: 'intermediate', question: 'Why does Object.keys() return string[] and not (keyof T)[]?', answer: 'Types are open: an object of type `Course` may have additional properties at run time, for example if a larger object was passed. The keys would then not be in `keyof Course`. TypeScript therefore returns the safe type. For objects that you created yourself, an assertion is justifiable. Otherwise use a fixed list or `Object.entries`.' },
    { level: 'advanced', question: 'How do you extract only those keys of a type whose values are functions?', answer: 'With a mapped type and indexed access: `type FnKeys<T> = { [K in keyof T]-?: T[K] extends (...args: never[]) => unknown ? K : never }[keyof T]`. The mapped type replaces each value by its own name or `never`. Access with `[keyof T]` forms the union, in which `never` disappears. `-?` prevents `undefined` from remaining for optional properties.' },
    { level: 'scenario', question: 'After renaming a field from "price" to "amount", the table shows empty cells, but everything compiled. How do you prevent this?', answer: 'The columns are probably described with `string` or `any`. Type them as `{ key: keyof Row; title: string }`, so that "price" is reported immediately. For formatted or nested values, a function `(row: Row) => string` is better, as renaming in the editor also covers it. If the data comes from an API, it must also be checked at run time, since the type alone does not notice the change of the server.' },
    { level: 'production', question: 'A form library of yours uses types for nested paths, and the editor has become sluggish. What do you do?', answer: 'Measure with `tsc --extendedDiagnostics` and `--generateTrace` to see whether the path types are the cause. Limit the depth, for example to four levels with a counter, and stop at lists, dates and class instances. Avoid that the complete union of all paths is formed, by checking only the path given. Often it is better to offer an API with nested objects or functions, as signal forms do, with `form.address.city` instead of texts. Keep type tests for the important cases.' },
  ],
  assignments: [
    { level: 'beginner', title: 'pluck', task: 'Write `pluck(items, key)` that returns all values of a property.', expected: 'The result has the exact type, such as `number[]` for "price".' },
    { level: 'intermediate', title: 'Typed table', task: 'Describe the columns of a table so that the format function receives the right type.', expected: 'For a date column, `format` gets a `Date`.' },
    { level: 'advanced', title: 'Changed fields', task: 'Write `changedKeys(a, b)` with the type `(keyof T)[]`.', expected: 'Works for flat objects and uses `Object.is`.' },
  ],
  quiz: [
    { question: 'What is keyof { a: 1; b: 2 }?', options: ['1 | 2', '"a" | "b"', 'string', '["a", "b"]'], answer: 1, explanation: 'keyof gives the names, not the values.' },
    { question: 'What is string[][number]?', options: ['number', 'string', 'string[]', 'undefined'], answer: 1, explanation: 'Access with number gives the type of the items.' },
    { question: 'How do you get the keys of a constant object as a type?', options: ['keyof obj', 'typeof keyof obj', 'keyof typeof obj', 'Object.keys(obj)'], answer: 2, explanation: 'First typeof makes a type of the value, and then keyof gives its names.' },
  ],
  diagrams: [],
};
