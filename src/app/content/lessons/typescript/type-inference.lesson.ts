import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'type-inference',
  title: 'Type Inference',
  level: 'beginner',
  minutes: 25,
  summary: 'How TypeScript works out types by itself, why let and const differ, what widening is, and how as const and satisfies help.',

  definition: [
    'Type inference means that TypeScript works out a type from the code, without you writing it. `const price = 499` has the type `499`, and `let price = 499` the type `number`.',
    'It also works for results of functions, callbacks, generics and destructuring.',
  ],
  why: [
    'You write less, and the types still remain exact.',
    'If you know how inference works, you know when an annotation is necessary and when it only gets in the way.',
  ],
  internals: [
    'A `const` with a primitive value gets the exact literal type. A `let` is widened to the general type, because it can change. This is called widening.',
    'Properties of an object are widened even with `const`, because they can be changed. `as const` prevents this and makes everything `readonly`.',
    'If several values are possible, as in an array or with several `return` statements, the result is a union of the types.',
    'Contextual typing: for a callback, TypeScript knows from its surroundings which parameters it receives. So `(user) => …` needs no annotation.',
    'Type arguments of generic functions are inferred from the arguments: `first([1, 2])` gives `number`.',
    '`satisfies` checks a value against a type without losing the more exact inferred type. An annotation with a colon replaces it.',
  ],
  syntax: [
    {
      title: 'What is inferred?',
      level: 'beginner',
      language: 'typescript',
      code: `const a = 5;                          // 5
let b = 5;                            // number
const list = [1, 'two', null];        // (string | number | null)[]
const user = { name: 'Asha', age: 21 };   // { name: string; age: number }

const sum = (x: number, y: number) => x + y;   // result: number
['a', 'b'].map((text) => text.length);         // text: string, result: number[]

const fixed = { level: 'beginner' } as const;  // { readonly level: 'beginner' }

type Color = 'red' | 'green';
const theme = { title: 'red', text: 'green' } satisfies Record<string, Color>;
theme.title;                          // known, because the exact type is kept`,
    },
  ],
  examples: [
    {
      title: 'let, const and objects',
      level: 'beginner',
      language: 'typescript',
      filename: 'widening.ts',
      code: `type Level = 'beginner' | 'advanced';
const open = (level: Level) => 'opening ' + level;

const fixed = 'beginner';
console.log(open(fixed));

let changeable = 'beginner';
// @ts-expect-error  Argument of type 'string' is not assignable to parameter of type 'Level'
open(changeable);

const course = { title: 'CSS', level: 'beginner' };
// @ts-expect-error  'level' was widened to string
open(course.level);

const exact = { title: 'CSS', level: 'beginner' } as const;
console.log(open(exact.level));

const annotated: { title: string; level: Level } = { title: 'Java', level: 'advanced' };
console.log(open(annotated.level));`,
      output: `opening beginner
opening beginner
opening advanced`,
      runnable: true,
      steps: [
        '`fixed` can never change, so its type is exactly `"beginner"`.',
        '`changeable` could later be any string, so its type is `string`.',
        'The same applies to `course.level`: properties of a `const` object can be changed.',
        '`as const` freezes the literal types. It has no effect at run time.',
        'Alternatively, an annotation gives the property the right type.',
      ],
    },
    {
      title: 'Inference in functions and callbacks',
      level: 'intermediate',
      language: 'typescript',
      filename: 'functions.ts',
      code: `// The result type is a union of all return values
function parse(text: string) {
  if (text === '') return null;
  const value = Number(text);
  return Number.isNaN(value) ? text : value;
}
const result = parse('42');            // string | number | null
console.log(typeof result === 'number' ? result + 1 : result);

// Contextual typing: no annotations needed
const courses = [
  { title: 'CSS', hours: 10 },
  { title: 'Java', hours: 40 },
];
const long = courses.filter((c) => c.hours > 20).map(({ title }) => title.toUpperCase());
console.log(long);

// Without context, the parameter has no type
// @ts-expect-error  Parameter 'c' implicitly has an 'any' type
const isLong = (c) => c.hours > 20;

// filter narrows the type automatically
const mixed = [1, null, 2, undefined];
const numbers = mixed.filter((n) => n != null);
const total: number = numbers.reduce((a, b) => a + b, 0);
console.log(total);

// An empty array gets its type from later use
const found = [];
found.push('a');
const first: string | undefined = found[0];
console.log(first);`,
      output: `43
[ 'JAVA' ]
3
a`,
      runnable: true,
      steps: [
        'The function has three kinds of results, and TypeScript combines them.',
        'In `filter` and `map`, the array tells TypeScript what `c` is.',
        'A function that stands alone has no such context, so its parameter needs an annotation.',
        'Since version 5.5, TypeScript recognises that `n != null` removes the empty values.',
        'For an empty array, TypeScript watches what is added. For arrays that leave the function, write the type yourself.',
      ],
    },
    {
      title: 'as const, satisfies and an annotation compared',
      level: 'advanced',
      language: 'typescript',
      filename: 'satisfies.ts',
      code: `interface Route { path: string; title: string; guard?: boolean; }

// 1. Annotation: checked, but the exact keys are lost
const routesA: Record<string, Route> = { home: { path: '/', title: 'Home' } };
const missing: Route = routesA['hoem']!;              // typing error not noticed
console.log(missing);

// 2. as const: exact, but not checked
const routesB = { home: { path: '/', titel: 'Home' } } as const;
console.log(routesB.home.path);

// 3. satisfies: checked and exact
const routes = {
  home: { path: '/', title: 'Home' },
  profile: { path: '/profile', title: 'Profile', guard: true },
} satisfies Record<string, Route>;
// @ts-expect-error  Property 'hoem' does not exist
routes.hoem;

type RouteName = keyof typeof routes;                 // 'home' | 'profile'
const go = (name: RouteName) => routes[name].path;
console.log(go('profile'));
// @ts-expect-error  not a known route
void (() => go('settings'));

// Both together: exact, checked and read-only
const LEVELS = ['beginner', 'advanced'] as const satisfies readonly string[];
type Level = (typeof LEVELS)[number];                 // 'beginner' | 'advanced'
const isLevel = (value: string): value is Level => (LEVELS as readonly string[]).includes(value);
console.log(isLevel('beginner'), isLevel('expert'));`,
      output: `undefined
/
/profile
true false`,
      runnable: true,
      steps: [
        'With the annotation, every name is considered valid, so the typing error remains unnoticed.',
        'With `as const`, the misspelled property `titel` is not reported, since nobody says what is expected.',
        '`satisfies` reports both, and the names of the routes remain known.',
        '`keyof typeof routes` derives the permitted names. There is only one source.',
        'With `as const` and `satisfies` together, a list of values becomes a type and stays checked.',
      ],
    },
  ],
  lineByLine: [
    { code: "const fixed = 'beginner';", note: 'Type `"beginner"`, not `string`.' },
    { code: '{ … } as const', note: 'All properties become readonly with exact literal types.' },
    { code: '{ … } satisfies Type', note: 'Checks, but keeps the inferred type.' },
    { code: '(typeof LEVELS)[number]', note: 'The union of all items of the list.' },
  ],
  realWorld: [
    'In Angular, `signal(0)` is inferred as `WritableSignal<number>`. For `signal(null)` you need `signal<User | null>(null)`.',
    'Move the mouse over a name in the editor to see the inferred type. This is the best way to learn it.',
    'Configuration objects for routes, themes and translations are often written with `satisfies`.',
  ],
  mistakes: [
    { mistake: 'Annotating everything: `const name: string = "Asha"`.', fix: 'Leave it out. The exact type would even be lost.' },
    { mistake: 'Starting with `null` or `[]` and expecting the right type.', fix: 'Give the type: `let user: User | null = null`.' },
    { mistake: 'Confusing `as const` with `Object.freeze`.', fix: '`as const` only affects types. At run time the object can still be changed.' },
    { mistake: 'Solving widening problems with `as Level`.', fix: 'Use `as const`, `satisfies` or an annotation.' },
    { mistake: 'Leaving the result types of public functions open.', fix: 'A change inside would silently change the interface. Write them down.' },
  ],
  bestPractices: [
    'Let local variables and callbacks be inferred.',
    'Annotate parameters and public results.',
    'Derive types from values with `typeof` and `as const` if the values are needed anyway.',
    'Check inferred types in the editor when something is surprising.',
    'Prefer `satisfies` to an annotation for configuration objects.',
  ],
  interview: [
    { level: 'beginner', question: 'What is type inference?', answer: 'TypeScript works out types from values and use. For `let count = 0` it recognises `number`, and for functions the result type. Therefore you need annotations mainly for parameters and where nothing can be inferred, such as an initial `null`.' },
    { level: 'beginner', question: 'Which type does const x = "a" have, and which let x = "a"?', answer: 'With `const` the type is the literal `"a"`, as the value can never change. With `let` it is `string`, since another text could follow. This is called widening and matters when a function accepts only certain texts.' },
    { level: 'intermediate', question: 'What does as const do?', answer: 'It gives an expression the most exact type: literals are not widened, properties and arrays become `readonly`, and arrays become tuples. It is used to derive a union from a list of values: `(typeof LEVELS)[number]`. It changes nothing at run time.' },
    { level: 'intermediate', question: 'What is contextual typing?', answer: 'The type of an expression is determined by the place where it stands. In `users.map((u) => u.name)` the parameter `u` gets its type from the array. Likewise with event listeners: `addEventListener("click", (e) => …)` gives `e` the type `PointerEvent` or `MouseEvent`. If the function is first stored in a variable, the context is missing.' },
    { level: 'advanced', question: 'What is the difference between a type annotation and satisfies?', answer: 'With `const x: T = value`, `x` has the type `T` afterwards, and more exact information such as concrete keys or literals is lost. `value satisfies T` only checks whether the value fits, and keeps the inferred type. So errors in a configuration are found, and access to its keys is still checked exactly.' },
    { level: 'scenario', question: 'fetch(url, options) reports that "string" is not assignable to "RequestCredentials". The object looks right. What is the cause?', answer: 'The options are stored in a variable first: `const options = { credentials: "include" }`. The property was widened to `string`. Write `const options: RequestInit = …` or `… satisfies RequestInit`, or `as const` at the property. Passing the object directly also works, since the context is known there. An assertion with `as any` would hide real errors.' },
    { level: 'production', question: 'Which rules would you set in a team for annotations and inference?', answer: 'Parameters always have a type. Exported functions and public methods have an explicit result type, since this fixes the interface, makes errors appear at the right place and speeds up checking. Everything local is inferred. Configuration uses `satisfies`. No `as` without a reason. The rules `no-inferrable-types` and `explicit-module-boundary-types` check this, and for libraries `isolatedDeclarations` enforces explicit types.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Guess the type', task: 'Note the types of 15 expressions, then compare them in the editor.', expected: 'Every wrong guess is explained in one sentence.' },
    { level: 'intermediate', title: 'From list to type', task: 'Derive a union type from a list of languages, and write a type guard for it.', expected: 'A new language needs a change in only one place.' },
    { level: 'advanced', title: 'Typed theme', task: 'Build a theme object with `satisfies` in which colours may only refer to a palette.', expected: 'A wrong colour name is reported, and the keys of the theme are known.' },
  ],
  quiz: [
    { question: 'Which type does "const list = [1, \'a\']" have?', options: ['any[]', '(string | number)[]', '[number, string]', 'unknown[]'], answer: 1, explanation: 'Without as const, a general array of the union is inferred.' },
    { question: 'What does as const change at run time?', options: ['It freezes the object', 'Nothing', 'It copies the object', 'It removes methods'], answer: 1, explanation: 'It exists only for the type checker.' },
    { question: 'Where is an annotation usually necessary?', options: ['Loop variables', 'Callback parameters in map', 'Parameters of your own functions', 'const with a number'], answer: 2, explanation: 'There is no context from which the type could be inferred.' },
  ],
  diagrams: [],
};
