import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'typeof',
  title: 'typeof',
  level: 'advanced',
  minutes: 20,
  summary: 'Getting the type of an existing value, so that data is the source and types follow, and how it differs from typeof in JavaScript.',

  definition: [
    'In a type position, `typeof value` gives the type of a variable, function or class: `type Config = typeof config`.',
    'In normal code, `typeof value` is the JavaScript operator that returns a text such as "string" at run time. The place decides which is meant.',
  ],
  why: [
    'If the values exist anyway, you need not write their type a second time.',
    'Together with `as const`, one constant becomes the source for list, type and check.',
  ],
  internals: [
    'Only names and property access are allowed after it: `typeof config.server` is possible, `typeof load()` is not. For results use `ReturnType<typeof load>`.',
    'The type is that which TypeScript has inferred. Without `as const`, literals in objects are widened to `string` or `number`.',
    '`typeof Course` for a class gives the type of the class, not that of an instance.',
    'For a function it gives the complete signature, including overloads. `ReturnType` then uses the last one.',
    'Inside a narrowed block, `typeof x` gives the narrowed type.',
    'It leaves no code. If a variable is imported only for this, `import type` is enough.',
  ],
  syntax: [
    {
      title: 'From value to type',
      level: 'beginner',
      language: 'typescript',
      code: `const config = { url: '/api', retries: 3 };
type Config = typeof config;                    // { url: string; retries: number }

const LEVELS = ['beginner', 'advanced'] as const;
type Level = (typeof LEVELS)[number];           // 'beginner' | 'advanced'

const ROUTES = { home: '/', courses: '/courses' } as const;
type RouteName = keyof typeof ROUTES;           // 'home' | 'courses'
type RoutePath = (typeof ROUTES)[RouteName];    // '/' | '/courses'

async function load(id: number) { return { id, title: 'CSS' }; }
type Loader = typeof load;                      // (id: number) => Promise<…>
type Loaded = Awaited<ReturnType<typeof load>>; // { id: number; title: string }

// JavaScript's typeof, at run time
if (typeof config.url === 'string') config.url.length;`,
    },
  ],
  examples: [
    {
      title: 'A type from default values',
      level: 'beginner',
      language: 'typescript',
      filename: 'defaults.ts',
      code: `const DEFAULTS = {
  pageSize: 20,
  theme: 'light' as 'light' | 'dark',
  columns: ['title', 'price'],
};
type Options = typeof DEFAULTS;

function createTable(options: Partial<Options> = {}): Options {
  return { ...DEFAULTS, ...options };
}
console.log(createTable({ theme: 'dark' }));

// @ts-expect-error  Type 'string' is not assignable to type 'number'
void (() => createTable({ pageSize: '50' }));

// The same word in two places
const value: unknown = createTable().pageSize;
if (typeof value === 'number') {           // JavaScript: check at run time
  const copy: typeof value = 5;            // TypeScript: the narrowed type, number
  console.log(value + copy);
}`,
      output: `{ pageSize: 20, theme: 'dark', columns: [ 'title', 'price' ] }
25`,
      runnable: true,
      steps: [
        'The default values are the source. A new option is added in only one place.',
        'For `theme` the inferred type would be `string`. The assertion gives the permitted values.',
        'The first `typeof` in the `if` runs in JavaScript, and the second only concerns the compiler.',
      ],
    },
    {
      title: 'One source for data, type and check',
      level: 'intermediate',
      language: 'typescript',
      filename: 'source.ts',
      code: `const PLANS = {
  free: { label: 'Free', price: 0, features: ['5 courses'] },
  pro: { label: 'Pro', price: 499, features: ['all courses', 'certificates'] },
} as const satisfies Record<string, { label: string; price: number; features: readonly string[] }>;

type PlanId = keyof typeof PLANS;                             // 'free' | 'pro'
type Plan = (typeof PLANS)[PlanId];
type Feature = Plan['features'][number];                      // '5 courses' | 'all courses' | 'certificates'

const isPlanId = (value: string): value is PlanId => Object.hasOwn(PLANS, value);

function hasFeature(id: PlanId, feature: Feature): boolean {
  return (PLANS[id].features as readonly Feature[]).includes(feature);
}
console.log(hasFeature('pro', 'certificates'), hasFeature('free', 'certificates'));
console.log(isPlanId('pro'), isPlanId('gold'));

// @ts-expect-error  '"certificate"' is not a feature
void (() => hasFeature('pro', 'certificate'));

const price: 0 | 499 = PLANS.free.price;                      // exact literal types
console.log(price);`,
      output: `true false
true false
0`,
      runnable: true,
      steps: [
        '`satisfies` checks the structure, and `as const` keeps the exact values.',
        'Ids, plans and features are derived from the one object.',
        'If someone adds a plan, all types and checks change with it.',
        'In `includes`, the list is treated as a list of all features, since the single lists have narrower types.',
      ],
    },
    {
      title: 'Functions, classes and foreign libraries',
      level: 'advanced',
      language: 'typescript',
      filename: 'library.ts',
      code: `import { createHash } from 'node:crypto';

// The library does not export a name for this type? Derive it
type Hash = ReturnType<typeof createHash>;
const finish = (hash: Hash) => hash.digest('hex').slice(0, 8);
console.log(finish(createHash('sha256').update('abc')));

// A wrapper with exactly the same signature
function slugify(text: string, separator = '-'): string {
  return text.toLowerCase().replaceAll(' ', separator);
}
const calls: string[] = [];
const loggedSlugify: typeof slugify = (text, separator) => {
  calls.push(text);
  return slugify(text, separator);
};
console.log(loggedSlugify('My Course', '_'), calls);

// Class: typeof gives the class, the name alone the instance
class Temperature {
  static fromFahrenheit(f: number) { return new this((f - 32) / 1.8); }
  constructor(readonly celsius: number) {}
}
function createAll(Type: typeof Temperature, values: number[]): Temperature[] {
  return values.map((value) => Type.fromFahrenheit(value));
}
console.log(createAll(Temperature, [32, 212]).map((t) => t.celsius));

// Object of functions: types per entry
const handlers = {
  add: (a: number, b: number) => a + b,
  shout: (text: string) => text.toUpperCase(),
};
type Handlers = typeof handlers;
function call<K extends keyof Handlers>(name: K, ...args: Parameters<Handlers[K]>): ReturnType<Handlers[K]> {
  return (handlers[name] as (...args: unknown[]) => unknown)(...args) as ReturnType<Handlers[K]>;
}
console.log(call('add', 2, 3).toFixed(1), call('shout', 'hi').length);
// @ts-expect-error  Argument of type 'string' is not assignable to parameter of type 'number'
void (() => call('add', 2, '3'));`,
      output: `ba7816bf
my_course [ 'My Course' ]
[ 0, 100 ]
5.0 2`,
      runnable: true,
      steps: [
        '`ReturnType<typeof createHash>` names a type without having to know where it is declared.',
        'With `typeof slugify`, the wrapper has the same parameters and the same result.',
        'The parameter `Type: typeof Temperature` gives access to static methods.',
        '`call` connects the name, arguments and result. Inside, one assertion is necessary, because TypeScript cannot follow this connection. It is limited to one line.',
      ],
    },
  ],
  lineByLine: [
    { code: 'type Options = typeof DEFAULTS;', note: 'The value is the source, and the type follows.' },
    { code: '(typeof LEVELS)[number]', note: 'The brackets are needed, so that `[number]` applies to the type.' },
    { code: 'keyof typeof ROUTES', note: 'First the type of the value, then its keys.' },
    { code: 'typeof Temperature', note: 'The class itself with its static members.' },
  ],
  realWorld: [
    'Redux Toolkit recommends `type RootState = ReturnType<typeof store.getState>`.',
    'Zod uses `z.infer<typeof Schema>`, so a schema that exists at run time supplies the type.',
    'Design tokens and translation files are used as typed constants in this way.',
  ],
  mistakes: [
    { mistake: 'Writing `type R = typeof load()`.', fix: 'Use `ReturnType<typeof load>`.' },
    { mistake: 'Forgetting `as const`.', fix: 'Otherwise texts become `string`.' },
    { mistake: 'Using `Course` where the class is meant.', fix: 'Use `typeof Course`.' },
    { mistake: 'Deriving public types from an implementation.', fix: 'A change inside then changes the interface. Write it explicitly.' },
    { mistake: 'Checking objects with JavaScript\'s `typeof x === "object"` and forgetting `null`.', fix: 'Also check `x !== null`.' },
  ],
  bestPractices: [
    'Use `typeof` if the value is the natural source.',
    'Write explicit types for contracts between parts of the program.',
    'Combine `as const` and `satisfies`.',
    'Give derived types a name.',
    'Use `import type` if only the type is needed.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between typeof in JavaScript and in TypeScript types?', answer: 'In an expression, `typeof x` returns a text such as "number" at run time. In a type position, such as `type T = typeof x`, it gives the static type of a variable for the compiler and leaves no code. The spelling is the same, and the place decides.' },
    { level: 'beginner', question: 'How do you create a type from an existing object?', answer: 'With `type Config = typeof config`. All properties get their inferred types. If the exact values should be kept, the object needs `as const`. This avoids writing the structure twice.' },
    { level: 'intermediate', question: 'How do you derive a union of allowed values from a constant array?', answer: 'Write the array with `as const`, and then access it with `[number]`: `const SIZES = ["s", "m"] as const; type Size = (typeof SIZES)[number]`. Without `as const` the result would only be `string`. The array also serves for selection lists and checks at run time.' },
    { level: 'intermediate', question: 'Why can you not write typeof fn() in a type?', answer: 'A type query accepts only names and property access, not expressions, because nothing is executed in types. For the result of a function there is `ReturnType<typeof fn>`, and for promises additionally `Awaited`. For generic functions, an instantiation expression such as `typeof fn<string>` is possible.' },
    { level: 'advanced', question: 'When is deriving types from values a bad idea?', answer: 'At borders that should be stable: public interfaces, API contracts, shared packages. There, a small change in the implementation would change the type unnoticed. Cyclic dependencies between files can also arise, and messages become harder to read. Explicit types are then better, with `satisfies` to check the value. Deriving is good for constants, schemas and internal helpers.' },
    { level: 'scenario', question: 'Feature flags are used as texts in 40 places, and two contain typing errors. How do you make them safe?', answer: 'Create a constant object with all flags and their default values, with `as const satisfies Record<string, boolean>`. Derive `type Flag = keyof typeof FLAGS`, and let `isEnabled(flag: Flag)` accept only this. The compiler now reports both errors, and the editor suggests names. Values from the server are checked against the list, and unknown ones are ignored. Flags no longer used can be found by searching for the key.' },
    { level: 'production', question: 'Would you generate TypeScript types from values, or values from types?', answer: 'Types disappear at run time, so a list or a check cannot be created from them without a tool. If you need both, the source must exist at run time: a constant, a schema or an external description such as OpenAPI. From that, derive the type with `typeof` or `z.infer`, or generate both. If only the compiler needs the information, write just the type. In a team, define one source per concept and check in CI that generated files are up to date.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Colours', task: 'Derive the type of the names and values from a colour object.', expected: 'A function accepts only defined colour names.' },
    { level: 'intermediate', title: 'Translations', task: 'Use the English texts as the source, and demand the same keys for all other languages.', expected: 'A missing or additional key is reported.' },
    { level: 'advanced', title: 'Typed routes', task: 'Derive the required parameters from a table of routes such as "/courses/:id".', expected: '`link("course", { id: 5 })` is accepted, and without `id` an error is reported.' },
  ],
  quiz: [
    { question: 'What is "type T = typeof x" with "const x = 5"?', options: ['"number"', 'number', '5', 'any'], answer: 2, explanation: 'A constant has its literal type. In JavaScript, typeof x would be the text "number".' },
    { question: 'How do you get the type of what load() returns?', options: ['typeof load()', 'ReturnType<typeof load>', 'typeof load', 'keyof load'], answer: 1, explanation: 'Calls are not allowed in a type query.' },
    { question: 'What does typeof MyClass describe in a type?', options: ['An instance', 'The class with its static members', 'Only the constructor arguments', 'The text "function"'], answer: 1, explanation: 'The instance would be simply MyClass.' },
  ],
  diagrams: [],
};
