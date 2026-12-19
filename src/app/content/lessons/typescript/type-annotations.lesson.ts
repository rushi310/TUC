import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'type-annotations',
  title: 'Type Annotations',
  level: 'beginner',
  minutes: 20,
  summary: 'Writing types yourself at variables, parameters, results and destructuring, and knowing where they are worth it.',

  definition: [
    'A type annotation is a type that you write with a colon after a name: `let price: number`.',
    'It is a rule. The compiler reports everything that breaks it, at the assignment and at every later use.',
  ],
  why: [
    'Parameters need annotations, because TypeScript cannot know what callers will pass.',
    'For public functions, an annotation is a fixed promise to others. It also makes errors appear where they were made.',
  ],
  internals: [
    'The annotated type replaces the inferred one. `const x: unknown = 5` makes the number unusable without a check.',
    'In unions, TypeScript narrows after the assignment: after `let id: string | number = 5`, `id` is treated as `number` until something else is assigned.',
    'In destructuring, the annotation stands after the whole pattern: `({ name }: User)`. `{ name: string }` inside the pattern would mean renaming.',
    'An annotation is checked. An assertion `as T` is hardly checked and can be wrong.',
    '`async` functions are annotated with `Promise<T>`, and generators with `Generator<T>`.',
    'A result type stops a mistake inside a function from silently changing the type for all callers.',
  ],
  syntax: [
    {
      title: 'Where annotations can stand',
      level: 'beginner',
      language: 'typescript',
      code: `let total: number;                                        // variable without a value
const names: string[] = [];                               // empty list
const onClick: (event: MouseEvent) => void = () => {};    // function type

function add(a: number, b: number): number { return a + b; }
const double = (n: number): number => n * 2;

async function load(id: number): Promise<string> { return 'user ' + id; }

// Destructuring: the type follows the pattern
function greet({ name, age = 18 }: { name: string; age?: number }): string {
  return name + ' ' + age;
}
const [first, second]: [string, number] = ['a', 1];

class Course {
  title: string;
  readonly hours: number = 10;
  constructor(title: string) { this.title = title; }
}

for (const item of names) { item.length; }                // no annotation possible or needed`,
    },
  ],
  examples: [
    {
      title: 'Parameters and results',
      level: 'beginner',
      language: 'typescript',
      filename: 'invoice.ts',
      code: `interface Item { name: string; price: number; quantity: number; }

function lineTotal(item: Item): number {
  return item.price * item.quantity;
}

function invoiceTotal(items: Item[], discount: number = 0): number {
  const sum = items.reduce((total, item) => total + lineTotal(item), 0);
  return sum * (1 - discount);
}

const items: Item[] = [
  { name: 'Pen', price: 10, quantity: 5 },
  { name: 'Book', price: 250, quantity: 2 },
];
console.log(invoiceTotal(items), invoiceTotal(items, 0.1));

// @ts-expect-error  Argument of type 'string' is not assignable to parameter of type 'number'
void (() => invoiceTotal(items, '10%'));`,
      output: '550 495',
      runnable: true,
      steps: [
        'Parameters have types, and so does the result.',
        '`sum`, `total` and `item` need none, because they are clear from the context.',
        'The last line shows what happens with a wrong call. It is inside a function that is never executed.',
      ],
    },
    {
      title: 'What a result type prevents',
      level: 'intermediate',
      language: 'typescript',
      filename: 'returns.ts',
      code: `interface User { id: number; name: string; email: string; }
const users: User[] = [{ id: 1, name: 'Asha', email: 'a@example.com' }];

// Without a result type, a mistake moves on to the callers
function findInferred(id: number) {
  const user = users.find((u) => u.id === id);
  if (user) user.name;                 // "return" forgotten
}
const a = findInferred(1);             // void: the message appears only at the place of use
console.log(a);

// With a result type, the compiler reports it here
// @ts-expect-error  A function whose declared type is neither 'undefined', 'void', nor 'any' must return a value
function findWrong(id: number): string {
  const user = users.find((u) => u.id === id);
  if (user) user.name;
}

function findName(id: number): string | undefined {
  return users.find((u) => u.id === id)?.name;
}
console.log(findName(1), findName(2));

// A result type hides fields that do not concern callers, but only for the compiler
function publicUser(id: number): Pick<User, 'id' | 'name'> | undefined {
  return users.find((u) => u.id === id);
}
console.log(Object.keys(publicUser(1) ?? {}));`,
      output: `undefined
Asha undefined
[ 'id', 'name', 'email' ]`,
      runnable: true,
      steps: [
        'In the first function, `return` is missing. TypeScript infers `void` and says nothing at this point.',
        'With `: string`, the error appears in the function in which it was made.',
        '`string | undefined` tells callers that they must handle the missing case.',
        'Attention in the last part: the type promises only `id` and `name`, but the object still contains the email. For responses, really create a new object.',
      ],
    },
    {
      title: 'Annotation, assertion and a check',
      level: 'advanced',
      language: 'typescript',
      filename: 'assertion.ts',
      code: `interface Settings { theme: 'light' | 'dark'; fontSize: number; }

// Annotation: everything must fit
const good: Settings = { theme: 'dark', fontSize: 16 };
// @ts-expect-error  Property 'fontSize' is missing
const incomplete: Settings = { theme: 'dark' };

// Assertion: the compiler believes you
const claimed = { theme: 'dark' } as Settings;
console.log(claimed.fontSize);                       // type number, value undefined

// Even an assertion refuses what is completely impossible
// @ts-expect-error  Conversion of type 'string' to type 'number' may be a mistake
const nonsense = 'text' as number;

// A justified assertion: the DOM or a library knows less than you
const makeRecord = <K extends string, V>(keys: readonly K[], value: V) =>
  Object.fromEntries(keys.map((key) => [key, value])) as Record<K, V>;
const seats = makeRecord(['css', 'java'], 20);
console.log(seats.css, good.theme);

// The non-null assertion "!" is also only a claim
const map = new Map([['a', 1]]);
const value = map.get('b')!;                         // type number
console.log(value);

function must<T>(value: T | undefined, message: string): T {
  if (value === undefined) throw new Error(message);
  return value;
}
try { must(map.get('b'), 'key b is missing'); } catch (error) { console.log((error as Error).message); }`,
      output: `undefined
20 dark
undefined
key b is missing`,
      runnable: true,
      steps: [
        'An annotation finds the missing property, and an assertion accepts it.',
        '`Object.fromEntries` returns a general type. Here you really know more than the compiler, so the assertion is justified, at one single place.',
        '`!` removes `undefined` from the type, not from the value.',
        'A small function such as `must` checks at run time and gives a clear message.',
      ],
    },
  ],
  lineByLine: [
    { code: '({ name, age = 18 }: { name: string; age?: number })', note: 'First the pattern, then the type of the whole object.' },
    { code: ': Promise<string>', note: 'The result of an async function.' },
    { code: 'value as Settings', note: 'A claim. Prefer annotation, `satisfies` or a check.' },
    { code: "map.get('b')!", note: 'Claims that the value exists.' },
  ],
  realWorld: [
    'In Angular, `input.required<string>()` and `signal<User | null>(null)` take the type in angle brackets instead of after a colon.',
    'Libraries write every public result type explicitly, so that updates do not change the interface by accident.',
    'Reviewers look at each `as` and each `!` especially carefully.',
  ],
  mistakes: [
    { mistake: 'Writing `{ name: string }` as a pattern in the parameter list.', fix: 'This renames. Write `({ name }: { name: string })`.' },
    { mistake: 'Solving errors with `as`.', fix: 'Find out why the type does not fit.' },
    { mistake: 'Result type `any` for async functions.', fix: 'Write `Promise<T>`.' },
    { mistake: 'Annotating obvious local variables.', fix: 'Leave them to inference.' },
    { mistake: 'Too wide types such as `string` for a level.', fix: 'Use `"beginner" | "advanced"`.' },
  ],
  bestPractices: [
    'Annotate parameters, public results and empty initial values.',
    'Name repeated object types with an interface.',
    'Use the narrowest type that is right.',
    'Write down a reason for each assertion.',
    'Let functions accept general types and return exact ones.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you write a type annotation for a function?', answer: 'Each parameter gets a colon and its type, and the result type follows the brackets: `function add(a: number, b: number): number`. For arrow functions it is the same: `(a: number): number => a * 2`. Functions without a result use `void`.' },
    { level: 'beginner', question: 'When do you need a type annotation?', answer: 'For parameters of your own functions, for variables without an initial value or with `null` or an empty list, and for results of exported functions. For everything else TypeScript mostly infers the right type.' },
    { level: 'intermediate', question: 'What is the difference between "const x: T = v" and "const x = v as T"?', answer: 'With the annotation, the compiler checks whether `v` really fits `T`, and reports missing or wrong properties. With `as`, it only checks whether both types are related at all and otherwise trusts you. So an assertion can hide errors. `as` creates no conversion at run time.' },
    { level: 'intermediate', question: 'How do you annotate destructured parameters?', answer: 'The type follows the entire pattern: `function f({ a, b = 1 }: { a: string; b?: number })`. Inside the pattern, a colon means a new name. For larger objects, an interface is clearer. Default values and optional properties must match.' },
    { level: 'advanced', question: 'Why are explicit return types recommended for exported functions?', answer: 'They fix the contract, so a change inside is reported in the function rather than at distant callers. They prevent internal types from getting outside by accident. The compiler must not analyse the body to know the type, which speeds up large projects, and with `isolatedDeclarations` tools can create declaration files per file. For local helpers they are unnecessary.' },
    { level: 'scenario', question: 'A code review finds 60 uses of "as" in one service. What do you suggest?', answer: 'Group them. Those on API data belong to one checking function at the edge, for example with a schema. Those after `find` or `Map.get` need a real check. Those for texts disappear with `as const` or better parameter types. Some remain because of incomplete library types; these get into one wrapper with a comment. Then switch on linter rules such as `no-unsafe-type-assertion` so that no new ones appear.' },
    { level: 'production', question: 'How exact should the types of a public library function be?', answer: 'Accept as much as possible: `readonly string[]` or `Iterable<string>` instead of `string[]`, and interfaces instead of classes. Return exact, concrete types, with missing values shown openly. Use options objects so that later additions do not break anything. Hide internal types. Write type tests, and compare the generated declaration files for each release, since a narrower parameter type is a breaking change.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Add types', task: 'Give five given functions annotations for parameters and results.', expected: 'No `any`, and a function with a missing `return` is discovered.' },
    { level: 'intermediate', title: 'Remove the excess', task: 'Delete all annotations from a file that TypeScript can infer itself.', expected: 'The inferred types are identical or more exact.' },
    { level: 'advanced', title: 'Without assertions', task: 'Rewrite a module with ten assertions so that at most one remains.', expected: 'The remaining one has a comment that explains why it is safe.' },
  ],
  quiz: [
    { question: 'Where does the type of a destructured parameter stand?', options: ['Inside the pattern', 'After the pattern', 'Before the function', 'It is not possible'], answer: 1, explanation: 'Inside the pattern, a colon means a new name.' },
    { question: 'What does "as" do at run time?', options: ['Converts the value', 'Checks the value', 'Nothing', 'Throws an error'], answer: 2, explanation: 'It is removed during translation like all types.' },
    { question: 'Which result type fits an async function that gives a number?', options: ['number', 'Promise<number>', 'async number', 'void'], answer: 1, explanation: 'Async functions always return a promise.' },
  ],
  diagrams: [],
};
