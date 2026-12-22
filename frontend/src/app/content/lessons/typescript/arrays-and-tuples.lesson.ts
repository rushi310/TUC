import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'arrays-and-tuples',
  title: 'Arrays and Tuples',
  level: 'beginner',
  minutes: 25,
  summary: 'Lists of one type, protection against changes with readonly, and tuples with a fixed number of places and meanings.',

  definition: [
    'An array type describes a list of any length: `string[]` or `Array<string>`. Both mean the same.',
    'A tuple describes a list with a fixed number of places, each with its own type: `[string, number]`.',
  ],
  why: [
    'With `number[]`, TypeScript prevents a text from getting into a list of prices.',
    'Tuples are suitable for small groups in which the position has a meaning, such as a pair of key and value.',
  ],
  internals: [
    'For mixed lists, brackets are needed: `(string | number)[]`. `string | number[]` means a text or a list of numbers.',
    '`readonly string[]` has no methods that change it, such as `push` or `sort`. A normal array can be passed to it, but not the other way round.',
    'Reading `list[5]` gives the type of the items, even if the place does not exist. Only `noUncheckedIndexedAccess` adds `undefined`.',
    'Without an annotation, `[1, "a"]` becomes an array, not a tuple. `as const` or a tuple type is needed.',
    'Tuples can have names for the places, optional places and a rest: `[name: string, ...marks: number[]]`.',
    'At run time, a tuple is a normal array. `push` on a tuple that is not `readonly` is even allowed by the compiler.',
  ],
  syntax: [
    {
      title: 'Writing types for lists',
      level: 'beginner',
      language: 'typescript',
      code: `const names: string[] = ['Asha'];
const marks: Array<number> = [90, 80];
const mixed: (string | number)[] = ['a', 1];
const table: number[][] = [[1, 2], [3, 4]];
const users: { id: number; name: string }[] = [];

function sum(values: readonly number[]): number {      // promises not to change it
  return values.reduce((a, b) => a + b, 0);
}

const pair: [string, number] = ['age', 21];
const [key, value] = pair;                             // string and number
type Range = [start: number, end: number];             // names for the places
type Row = [name: string, ...marks: number[]];         // one text, then any number of numbers
type Point = [x: number, y: number, z?: number];       // the last is optional
const fixed = ['a', 1] as const;                       // readonly ['a', 1]`,
    },
  ],
  examples: [
    {
      title: 'Typed lists',
      level: 'beginner',
      language: 'typescript',
      filename: 'lists.ts',
      code: `interface Student { name: string; marks: number[]; }

const students: Student[] = [
  { name: 'Asha', marks: [90, 80] },
  { name: 'Ravi', marks: [] },
];

function average(marks: readonly number[]): number | null {
  if (marks.length === 0) return null;
  return marks.reduce((sum, m) => sum + m, 0) / marks.length;
}

for (const { name, marks } of students) {
  console.log(name, average(marks) ?? 'no marks');
}

// @ts-expect-error  Argument of type 'string' is not assignable to parameter of type 'number'
students[0].marks.push('85');
console.log(students[0].marks.length);`,
      output: `Asha 85
Ravi no marks
3`,
      runnable: true,
      steps: [
        '`Student[]` is a list of objects of one kind.',
        '`average` says with `number | null` that an empty list has no average.',
        'The compiler reports the wrong `push`. It is executed here nevertheless, because translation only removes the types. So the length is 3.',
        'This shows why errors must stop the build.',
      ],
    },
    {
      title: 'Tuples as results',
      level: 'intermediate',
      language: 'typescript',
      filename: 'tuples.ts',
      code: `type Range = [min: number, max: number];

function range(values: readonly number[]): Range | undefined {
  if (values.length === 0) return undefined;
  return [Math.min(...values), Math.max(...values)];
}
const result = range([4, 9, 2]);
if (result) {
  const [min, max] = result;
  console.log(min, max);
  // @ts-expect-error  Tuple type of length 2 has no element at index '2'
  result[2];
}

// Entries of an object are tuples
const stock = { pen: 5, book: 0 };
const missing = Object.entries(stock)
  .filter(([, amount]) => amount === 0)
  .map(([name]) => name);
console.log(missing);

// map returns an array, not a tuple. "as const" keeps the pair
const pairs = ['a', 'b'].map((letter, i) => [letter, i] as const);
console.log(new Map(pairs).get('b'));

// A function like useState in React
function toggle(start: boolean): [get: () => boolean, flip: () => void] {
  let value = start;
  return [() => value, () => { value = !value; }];
}
const [isOpen, flip] = toggle(false);
flip();
console.log(isOpen());`,
      output: `2 9
[ 'book' ]
1
true`,
      runnable: true,
      steps: [
        'The names `min` and `max` in the tuple type appear in the editor as help. They have no other effect.',
        'Destructuring gives each place its own type.',
        'Access to a third place is reported.',
        'In `map`, `[letter, i]` would become `(string | number)[]`, which `new Map` does not accept. `as const` makes a tuple of it.',
        'With more than two or three values, an object is more readable.',
      ],
    },
    {
      title: 'readonly, safe access and exact lengths',
      level: 'advanced',
      language: 'typescript',
      filename: 'advanced.ts',
      code: `// readonly protects against accidental changes
function newest(dates: readonly string[]): string | undefined {
  // @ts-expect-error  Property 'sort' does not exist on type 'readonly string[]'
  void (() => dates.sort());
  return dates.toSorted().at(-1);
}
const dates = ['2026-03-01', '2026-01-15'];
console.log(newest(dates), dates[0]);

// A list that contains at least one item
type NonEmpty<T> = readonly [T, ...T[]];
const first = <T>(list: NonEmpty<T>): T => list[0];
console.log(first(['a', 'b']));
// @ts-expect-error  Source has 0 element(s) but target requires 1
void (() => first([]));

const isNonEmpty = <T>(list: readonly T[]): list is NonEmpty<T> => list.length > 0;
const loaded: string[] = JSON.parse('["x"]');
if (isNonEmpty(loaded)) console.log(first(loaded).toUpperCase());

// Arguments of a function as a tuple
const add = (a: number, b: number, label = '') => label + (a + b);
type Args = Parameters<typeof add>;             // [a: number, b: number, label?: string]
const args: Args = [2, 3, 'sum '];
console.log(add(...args));

function logged<A extends unknown[], R>(fn: (...args: A) => R) {
  return (...args: A): R => { console.log('args', args.length); return fn(...args); };
}
const loggedAdd = logged(add);
console.log(loggedAdd(1, 2));
// @ts-expect-error  Argument of type 'string' is not assignable to parameter of type 'number'
void (() => loggedAdd(1, '2'));

// readonly is only a promise of the types
const shared: readonly number[] = [1, 2];
(shared as number[]).push(3);
console.log(shared.length);`,
      output: `2026-03-01 2026-03-01
a
X
sum 5
args 2
3
3`,
      runnable: true,
      steps: [
        '`toSorted` creates a new list, so the parameter remains unchanged.',
        '`[T, ...T[]]` demands at least one item. So `first` needs no `undefined` in its result.',
        '`isNonEmpty` connects the check at run time with the type.',
        'With `A extends unknown[]`, TypeScript takes over all parameters of any function as a tuple. Wrapper functions remain exactly typed in this way.',
        'The last part shows the limit: `readonly` does not exist at run time. `Object.freeze` protects there.',
      ],
    },
  ],
  lineByLine: [
    { code: '(string | number)[]', note: 'A mixed list. The brackets are important.' },
    { code: 'values: readonly number[]', note: 'The function will not change the list.' },
    { code: '[letter, i] as const', note: 'Remains a tuple in `map`.' },
    { code: 'readonly [T, ...T[]]', note: 'At least one item.' },
  ],
  realWorld: [
    '`useState` in React returns a tuple, so that you can choose the names yourself.',
    '`Object.entries`, `Map` and `Promise.all` work with tuples.',
    'In Angular, `computed(() => [...items()])` returns a list that others should not change, so `readonly` types are suitable.',
  ],
  mistakes: [
    { mistake: 'Writing `string | number[]` for a mixed list.', fix: 'Write `(string | number)[]`.' },
    { mistake: 'Declaring an empty list without a type as a class field.', fix: 'Write `items: Item[] = []`. Otherwise it becomes `never[]` or `any[]`.' },
    { mistake: 'Assuming that `list[0]` always exists.', fix: 'Check the length, or switch on `noUncheckedIndexedAccess`.' },
    { mistake: 'Long tuples such as `[string, string, number, boolean]`.', fix: 'Use an object with names.' },
    { mistake: 'Regarding `readonly` as protection at run time.', fix: 'Use `Object.freeze` in addition if it is necessary.' },
  ],
  bestPractices: [
    'Accept `readonly T[]` as a parameter if you do not change the list.',
    'Choose one notation, usually `T[]`, and `Array<…>` for complicated types.',
    'Use names for the places of tuples.',
    'Return new lists instead of changing existing ones.',
    'Use `as const` for fixed lists.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between an array and a tuple in TypeScript?', answer: 'An array has any number of items of one type, such as `number[]`. A tuple has a fixed number of places, each with its own type, such as `[string, number]`. Access to a place that does not exist is an error with tuples. At run time both are normal arrays.' },
    { level: 'beginner', question: 'What is the difference between string[] and Array<string>?', answer: 'None. They are two notations for the same type. `string[]` is shorter and more common. `Array<…>` is easier to read with complicated types such as `Array<string | number>`.' },
    { level: 'intermediate', question: 'What does readonly do with arrays?', answer: '`readonly T[]` removes all methods that change the list and forbids assignments to places. The function thus promises not to change its argument. A normal array may be passed, but a readonly list does not fit a parameter `T[]`. The protection exists only while checking.' },
    { level: 'intermediate', question: 'Why does [key, value] inside map() become an array and not a tuple?', answer: 'TypeScript infers the most general useful type for array literals, here `(string | number)[]`. If the place is to be fixed, use `as const`, an explicit result type such as `(x): [string, number] => …`, or pass it directly where a tuple is expected.' },
    { level: 'advanced', question: 'What are variadic tuple types good for?', answer: 'They allow spreading type parameters in tuples: `[...A, ...B]`. With `A extends unknown[]` you can take over the parameter list of a function and extend it, for example for wrappers, `bind`, or middleware. So `logged(fn)` keeps exactly the parameters of `fn`. Before, many overloads were needed.' },
    { level: 'scenario', question: 'A colleague sorts a list in a helper function, and the order on another page changes. How can types prevent that?', answer: '`sort` changes the original. Declare the parameter as `readonly Item[]`, and the compiler reports `sort`, `push` and `splice` on it. The function then uses `toSorted`. Also declare the shared list in the store as `readonly`. A linter rule can demand this for parameters. Add a test that the input is unchanged.' },
    { level: 'production', question: 'Would you switch on noUncheckedIndexedAccess in an existing large project?', answer: 'It finds real errors, because `list[i]` and `record[key]` can be `undefined`. In an existing project it creates hundreds of messages at once, though. Prefer `for...of`, `at`, destructuring with a check and `Map`, which need no index. Introduce it per package, or switch it on and mark existing places for later. For new projects, switch it on from the beginning. Do not fill the places with `!`, since then nothing is gained.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Timetable', task: 'Describe a timetable as a list of tuples with day, hour and subject.', expected: 'Swapped places are reported by the compiler.' },
    { level: 'intermediate', title: 'zip', task: 'Write `zip(a, b)` that makes a list of pairs from two lists.', expected: 'The result has the type `[A, B][]`, and the shorter list determines the length.' },
    { level: 'advanced', title: 'Curry', task: 'Write `partial(fn, first)` that fixes the first argument and keeps the types of the others.', expected: 'Wrong types and too many arguments are reported.' },
  ],
  quiz: [
    { question: 'Which type is a list of strings and numbers?', options: ['string | number[]', '(string | number)[]', '[string, number]', 'string[] | number[]'], answer: 1, explanation: 'The first means a string or a list of numbers.' },
    { question: 'Which method is missing on readonly string[]?', options: ['map', 'slice', 'push', 'includes'], answer: 2, explanation: 'All methods that change the list are removed.' },
    { question: 'What does [number, ...string[]] describe?', options: ['Exactly two items', 'A number, then any number of strings', 'A list of both types in any order', 'An error'], answer: 1, explanation: 'The rest element can also be empty.' },
  ],
  diagrams: [],
};
