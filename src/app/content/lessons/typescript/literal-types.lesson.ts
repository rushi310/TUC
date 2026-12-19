import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'literal-types',
  title: 'Literal Types',
  level: 'intermediate',
  minutes: 20,
  summary: 'Types that consist of exactly one value, unions of them as a closed list, and as const to derive types from data.',

  definition: [
    'A literal type allows exactly one value: the type `"left"` contains only the text "left", and the type `3` only the number 3.',
    'Useful are unions of them: `"left" | "right"` is a closed list of permitted values.',
  ],
  why: [
    'A parameter of type `string` accepts every typing mistake. A literal union accepts only valid values, and the editor suggests them.',
    'They create no code, in contrast to enums.',
  ],
  internals: [
    'Literal types exist for texts, numbers, booleans, `bigint` and enum members. `boolean` is nothing other than `true | false`.',
    'Each literal fits its general type: `"left"` can be passed where `string` is expected, but not the other way round.',
    '`const` variables get a literal type. `let` variables and object properties are widened to the general type.',
    '`as const` prevents widening at all levels and makes everything `readonly`.',
    'A type parameter with `extends string` infers the literal and not `string`. With `<const T>` even objects and lists are inferred exactly.',
    '`"a" | "b" | string` is simplified to `string`, and the suggestions are lost. The trick `string & {}` keeps them.',
  ],
  syntax: [
    {
      title: 'Literals and as const',
      level: 'beginner',
      language: 'typescript',
      code: `type Align = 'left' | 'center' | 'right';
type Dice = 1 | 2 | 3 | 4 | 5 | 6;
type Success = { ok: true };                           // boolean literal

let align: Align = 'left';
// @ts-expect-error  Type '"middle"' is not assignable to type 'Align'
align = 'middle';

const SIZES = ['s', 'm', 'l'] as const;                // readonly ['s', 'm', 'l']
type Size = (typeof SIZES)[number];                    // 's' | 'm' | 'l'

type Color = 'red' | 'green' | (string & {});          // any text, with suggestions

function tuple<const T extends readonly unknown[]>(values: T): T { return values; }
const point = tuple([1, 'a']);                         // readonly [1, 'a']`,
    },
  ],
  examples: [
    {
      title: 'A closed list of values',
      level: 'beginner',
      language: 'typescript',
      filename: 'button.ts',
      code: `type Variant = 'primary' | 'secondary' | 'danger';
type Size = 1 | 2 | 3;

function buttonClass(variant: Variant, size: Size = 2): string {
  return 'btn btn-' + variant + ' btn-' + size;
}
console.log(buttonClass('primary'));
console.log(buttonClass('danger', 3));

// @ts-expect-error  Argument of type '"primry"' is not assignable to parameter of type 'Variant'
void (() => buttonClass('primry'));
// @ts-expect-error  Argument of type '4' is not assignable
void (() => buttonClass('primary', 4));

const fromUser: string = 'danger';
// @ts-expect-error  Argument of type 'string' is not assignable to parameter of type 'Variant'
void (() => buttonClass(fromUser));`,
      output: `btn btn-primary btn-2
btn btn-danger btn-3`,
      runnable: true,
      steps: [
        'Only three texts and three numbers are permitted.',
        'While typing, the editor suggests them after the opening quotation mark.',
        'A variable of type `string` is refused, even if it happens to contain the right text. It must be checked first.',
      ],
    },
    {
      title: 'One list for values and type',
      level: 'intermediate',
      language: 'typescript',
      filename: 'as-const.ts',
      code: `const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
type Level = (typeof LEVELS)[number];

function isLevel(value: string): value is Level {
  return (LEVELS as readonly string[]).includes(value);
}

function fromUrl(url: string): Level {
  const value = new URL(url).searchParams.get('level') ?? '';
  return isLevel(value) ? value : 'beginner';
}
console.log(fromUrl('https://a.example/?level=advanced'));
console.log(fromUrl('https://a.example/?level=hacker'));
console.log(LEVELS.indexOf('advanced'));

// @ts-expect-error  Property 'push' does not exist on type 'readonly […]'
void (() => LEVELS.push('expert'));

// Why "as const" is necessary here
const request = { method: 'POST', url: '/api' };
const send = (options: { method: 'GET' | 'POST'; url: string }) => options.method;
// @ts-expect-error  Type 'string' is not assignable to type '"GET" | "POST"'
void (() => send(request));
console.log(send({ ...request, method: 'POST' }));`,
      output: `advanced
beginner
2
POST`,
      runnable: true,
      steps: [
        'The list exists at run time, and the type is derived from it. Both can never drift apart.',
        '`isLevel` connects the check with the type.',
        '`includes` of a narrow list accepts only its own values, so the list is treated as `readonly string[]` for the check.',
        'The property `method` in `request` was widened to `string`. Written directly in the call, it keeps its exact type.',
      ],
    },
    {
      title: 'Literals in generics and calculated texts',
      level: 'advanced',
      language: 'typescript',
      filename: 'generic-literals.ts',
      code: `// The parameter keeps the exact names
function createForm<const Field extends string>(fields: readonly Field[]) {
  const values = new Map<Field, string>();
  return {
    set: (field: Field, value: string) => { values.set(field, value); },
    missing: (): Field[] => fields.filter((field) => !values.get(field)),
  };
}
const form = createForm(['email', 'city']);
form.set('city', 'Pune');
console.log(form.missing());
// @ts-expect-error  Argument of type '"phone"' is not assignable to parameter of type '"email" | "city"'
void (() => form.set('phone', '98'));

// Literals are combined into new ones
type Size = 'sm' | 'lg';
type Tone = 'info' | 'error';
type ClassName = \`alert-\${Tone}-\${Size}\`;                // four combinations
const className: ClassName = 'alert-error-lg';
console.log(className);
// @ts-expect-error  Type '"alert-warning-sm"' is not assignable
const wrong: ClassName = 'alert-warning-sm';
void wrong;

// Boolean literals connect parameter and result
function load(id: number, options: { raw: true }): string;
function load(id: number, options?: { raw?: false }): { id: number };
function load(id: number, options?: { raw?: boolean }): string | { id: number } {
  return options?.raw ? '{"id":' + id + '}' : { id };
}
console.log(load(1).id, load(1, { raw: true }).length);

// An object as a source: keys and values
const ROUTES = { home: '/', courses: '/courses' } as const;
type Path = (typeof ROUTES)[keyof typeof ROUTES];          // '/' | '/courses'
const navigate = (path: Path) => 'go ' + path;
console.log(navigate(ROUTES.courses));`,
      output: `[ 'email' ]
alert-error-lg
1 8
go /courses`,
      runnable: true,
      steps: [
        'With `const Field extends string`, the names are kept as literals. So `set` accepts only known fields.',
        'Template literal types form all combinations. With many parts, very large unions arise.',
        'The overloads distinguish `raw: true` and `raw: false`. So the result type is exact.',
        'From an object with `as const`, the keys and values can be used as types.',
      ],
    },
  ],
  lineByLine: [
    { code: "type Variant = 'primary' | 'danger'", note: 'A closed list without any code at run time.' },
    { code: '(typeof LEVELS)[number]', note: 'The type of any item of the list.' },
    { code: '<const T>', note: 'Infers as exactly as with `as const`.' },
    { code: 'string & {}', note: 'Keeps suggestions although every text is allowed.' },
  ],
  realWorld: [
    'DOM types use them, for example `input.type` in events or `scrollTo({ behavior: "smooth" })`.',
    'Angular routes, CSS variants of components and names of events are typical uses.',
    'OpenAPI generators turn `enum` in the API description into literal unions.',
  ],
  mistakes: [
    { mistake: 'Storing options in a variable and wondering about `string`.', fix: 'Use `as const`, `satisfies` or an annotation.' },
    { mistake: 'Writing `value as Level` for input from outside.', fix: 'Check with a type guard.' },
    { mistake: 'Maintaining the list of values and the type separately.', fix: 'Derive the type from the list.' },
    { mistake: '`"a" | "b" | string`.', fix: 'This is only `string`. Use `string & {}` if you want suggestions.' },
    { mistake: 'Number literals with an unclear meaning: `type Mode = 0 | 1 | 2`.', fix: 'Use texts. They are readable in logs.' },
  ],
  bestPractices: [
    'Use literal unions where a value comes from a fixed set.',
    'Keep list and type in one place with `as const`.',
    'Check input at the border, and then use only the narrow type.',
    'Avoid combinations with thousands of members.',
    'Prefer clear texts to booleans: `"asc" | "desc"` instead of `true`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a literal type?', answer: 'A type with exactly one permitted value, such as `"left"` or `5`. Several are combined into a union, for example `"left" | "right"`. So the compiler finds typing mistakes, and the editor can suggest the values.' },
    { level: 'beginner', question: 'How is boolean related to literal types?', answer: '`boolean` is the union `true | false`. Both members are literal types. So you can write `{ ok: true; data: string } | { ok: false; error: string }`, and a check of `ok` decides which properties exist.' },
    { level: 'intermediate', question: 'How do you derive a union type from an array?', answer: 'Write the array with `as const`, so that its items keep their literal types: `const LEVELS = ["a", "b"] as const`. Then `type Level = (typeof LEVELS)[number]` is `"a" | "b"`. The list can also be used at run time, for example for a selection field or a check.' },
    { level: 'intermediate', question: 'Why is { method: "GET" } not assignable to a parameter with method: "GET" | "POST" when stored in a variable?', answer: 'Properties of objects can be changed, so TypeScript widens `"GET"` to `string`. Directly in the call, the context is known and the literal is kept. Remedies are `as const` at the property or object, an annotation, or `satisfies`.' },
    { level: 'advanced', question: 'What does a const type parameter do?', answer: 'With `function f<const T>(value: T)`, TypeScript infers the argument as if `as const` stood there: literals are kept, arrays become readonly tuples and properties readonly. So callers need not write it. The constraint must allow readonly types, such as `readonly unknown[]`. It has no effect if a variable with an already widened type is passed.' },
    { level: 'scenario', question: 'The designers add a new button variant each month, and three places must be changed. How do you organise this?', answer: 'Create one object with `as const` as the source, with the variants as keys and their classes or tokens as values. Type, list for the documentation and CSS classes are derived from it. Places that need special behaviour use `Record<Variant, …>`, so that the compiler reports missing entries. Then a new variant is one entry, plus whatever the compiler demands.' },
    { level: 'production', question: 'The build has become slow, and the error message says "Expression produces a union type that is too complex to represent". What do you do?', answer: 'Somewhere literal unions are multiplied, for example in template literal types with several parts; 50 × 50 × 50 already gives 125,000 members. Find the place with `tsc --extendedDiagnostics` and `--generateTrace`. Validate only the important part and use `string` for the rest, or split the type into several parameters. Avoid combinations that nobody uses. A check at run time plus a branded type is an alternative.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Traffic light', task: 'Describe the colours as literals, and write a function for the next colour.', expected: 'The result type is also the literal union.' },
    { level: 'intermediate', title: 'Languages', task: 'Derive type, check and selection list from one array with code and name.', expected: 'A new language needs only one line.' },
    { level: 'advanced', title: 'Typed fields', task: 'Extend `createForm` so that each field has its own type (text, number, boolean).', expected: '`set("age", "x")` is refused if `age` is a number.' },
  ],
  quiz: [
    { question: 'What is the type of x in "const x = 5"?', options: ['number', '5', 'any', 'unknown'], answer: 1, explanation: 'A constant keeps its literal type.' },
    { question: 'What does "a" | string become?', options: ['"a"', 'string', 'never', 'It stays'], answer: 1, explanation: 'string already contains "a".' },
    { question: 'Which expression makes a list readonly and keeps the literals?', options: ['as const', 'as readonly', 'Object.freeze', 'satisfies'], answer: 0, explanation: 'It only influences the type and does nothing at run time.' },
  ],
  diagrams: [],
};
