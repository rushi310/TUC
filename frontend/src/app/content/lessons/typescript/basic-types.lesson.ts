import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'basic-types',
  title: 'Basic Types',
  level: 'beginner',
  minutes: 30,
  summary: 'string, number, boolean, null and undefined, and the special types any, unknown, never and void that decide how safe your code is.',

  definition: [
    'The basic types are `string`, `number`, `boolean`, `bigint`, `symbol`, `null` and `undefined`. They correspond to the primitive values of JavaScript.',
    'In addition there are types only for the compiler: `any` (no check), `unknown` (something, but check first), `void` (no useful result) and `never` (impossible).',
  ],
  why: [
    'These types are the building blocks for all others.',
    'The choice between `any` and `unknown` often decides whether TypeScript really protects you.',
  ],
  internals: [
    'Write them in lower case. `String` and `Number` are the wrapper objects of JavaScript and hardly ever what you mean.',
    'In strict mode, `null` and `undefined` are separate types. A `string` can then not be `null` unless you write `string | null`.',
    '`any` switches off checking for a value and spreads: everything you read from it is `any` too.',
    '`unknown` accepts every value, but you can do nothing with it until you have checked the type.',
    '`never` has no values. It is the result of functions that always throw an error, and what remains when all cases have been handled.',
    '`object` means everything that is not primitive. `{}` means everything except `null` and `undefined`, even numbers, so it is rarely useful.',
  ],
  syntax: [
    {
      title: 'Overview',
      level: 'beginner',
      language: 'typescript',
      code: `const title: string = 'CSS';
const price: number = 499.5;             // whole and decimal numbers
const active: boolean = true;
const big: bigint = 10n;
const id: symbol = Symbol('id');

let teacher: string | null = null;       // deliberately empty
let email: string | undefined;           // not set yet

let anything: any = 4;                   // no protection
anything.does.not.exist;                 // compiles!

let input: unknown = 4;                  // check first
if (typeof input === 'number') input.toFixed(2);

function log(text: string): void { console.log(text); }
function fail(message: string): never { throw new Error(message); }

const config: object = { a: 1 };         // not primitive
const point: { x: number; y: number } = { x: 1, y: 2 };`,
    },
  ],
  examples: [
    {
      title: 'null and undefined in strict mode',
      level: 'beginner',
      language: 'typescript',
      filename: 'nullable.ts',
      code: `interface Profile {
  name: string;
  city: string | null;     // always present, but may be empty
  phone?: string;          // may be missing
}

function show(profile: Profile): string {
  // @ts-expect-error  'profile.city' is possibly 'null'
  const unsafe = () => profile.city.toUpperCase();

  const city = profile.city?.toUpperCase() ?? 'UNKNOWN';
  const phone = profile.phone ?? 'no phone';
  return profile.name + ', ' + city + ', ' + phone;
}

console.log(show({ name: 'Asha', city: 'Pune', phone: '98' }));
console.log(show({ name: 'Ravi', city: null }));`,
      output: `Asha, PUNE, 98
Ravi, UNKNOWN, no phone`,
      runnable: true,
      steps: [
        'The type says openly that `city` can be `null`.',
        'The compiler refuses direct access, which is the most frequent cause of crashes in JavaScript.',
        '`?.` and `??` deal with the missing value.',
        'Use `null` for "known to be empty" and `?` for "not given", and do the same everywhere in the project.',
      ],
    },
    {
      title: 'any against unknown',
      level: 'intermediate',
      language: 'typescript',
      filename: 'any-unknown.ts',
      code: `function withAny(value: any): number {
  return value.length * 2;                 // compiles for everything
}
console.log(withAny('abc'), withAny(5));

function withUnknown(value: unknown): number {
  // @ts-expect-error  'value' is of type 'unknown'
  const direct = () => value.length;

  if (typeof value === 'string' || Array.isArray(value)) return value.length * 2;
  if (typeof value === 'number') return value;
  return 0;
}
console.log(withUnknown('abc'), withUnknown([1]), withUnknown(5), withUnknown(null));

// any spreads silently
const data: any = JSON.parse('{"user": {"name": "Asha"}}');
const name: number = data.user.name;       // wrong, but no message
console.log(typeof name);

// In catch, the error is unknown in strict mode
try {
  throw 'just text';
} catch (error) {
  console.log(error instanceof Error ? error.message : 'not an Error: ' + String(error));
}`,
      output: `6 NaN
6 2 5 0
string
not an Error: just text`,
      runnable: true,
      steps: [
        'With `any`, the call with 5 compiles and gives `NaN`.',
        'With `unknown`, each case must be checked. Afterwards TypeScript knows the exact type.',
        '`JSON.parse` returns `any`. So the variable `name` has the type `number` but contains a string.',
        'Write `const data: unknown = JSON.parse(text)` to stop the spreading.',
        'Anything can be thrown in JavaScript, so `error` must be checked.',
      ],
    },
    {
      title: 'void and never at work',
      level: 'advanced',
      language: 'typescript',
      filename: 'never.ts',
      code: `type Status = 'open' | 'paid' | 'cancelled';

function assertNever(value: never): never {
  throw new Error('Unhandled case: ' + String(value));
}

function label(status: Status): string {
  switch (status) {
    case 'open': return 'Waiting for payment';
    case 'paid': return 'Thank you';
    case 'cancelled': return 'Cancelled';
    default: return assertNever(status);   // an error as soon as a status is added
  }
}
console.log(label('paid'));

// never disappears in unions
type Cleaned = string | never;
const text: Cleaned = 'never adds nothing';
console.log(text);

// A function that never returns helps the compiler
function required(value: string | undefined, name: string): string {
  if (value === undefined) throw new Error(name + ' is missing');
  return value;                            // type string here
}
try { required(undefined, 'PORT'); } catch (error) { console.log((error as Error).message); }

// void as a callback type: a result is allowed, but ignored
function each(list: number[], callback: (n: number) => void): void {
  for (const n of list) callback(n);
}
const collected: number[] = [];
each([1, 2], (n) => collected.push(n));    // push returns a number, that is fine
console.log(collected);

// Data from outside: the status could still be something else
try { label('refunded' as Status); } catch (error) { console.log((error as Error).message); }`,
      output: `Thank you
never adds nothing
PORT is missing
[ 1, 2 ]
Unhandled case: refunded`,
      runnable: true,
      steps: [
        'After three `case` branches, nothing is left for `status`. Its type is `never`.',
        'If someone adds a fourth status, it no longer fits `never`, and the compiler shows every place that must be extended.',
        '`never` is the neutral element in unions, like 0 in addition.',
        'A callback type with `void` means "I ignore your result", not "you may return nothing".',
        'The check also helps at run time if data from outside is wrong.',
      ],
    },
  ],
  lineByLine: [
    { code: 'city: string | null', note: 'The field exists but may be empty.' },
    { code: 'value: unknown', note: 'The safe counterpart of `any`.' },
    { code: 'function fail(): never', note: 'Never returns normally: throws an error or runs forever.' },
    { code: '(n: number) => void', note: 'The result of the callback is not used.' },
  ],
  realWorld: [
    'Amounts of money are best stored as whole numbers (paise, cents), since `number` has rounding errors.',
    'Ids from databases that exceed 2⁵³ are handled as `string` or `bigint`.',
    'The linter rule `no-explicit-any` from typescript-eslint reports every `any`.',
  ],
  mistakes: [
    { mistake: 'Using `String`, `Number` or `Function` as types.', fix: 'Use `string`, `number` and an exact function type.' },
    { mistake: 'Using `any` because the right type is complicated.', fix: 'Use `unknown`, or describe only the part you need.' },
    { mistake: 'Silencing `null` with `!`.', fix: 'Check it. `value!` is a claim without a test.' },
    { mistake: 'Using `{}` for "any object".', fix: 'Use `object`, `Record<string, unknown>` or a concrete type.' },
    { mistake: 'A result type `undefined` for functions without a result.', fix: 'Use `void`.' },
  ],
  bestPractices: [
    'Use `unknown` for all data from outside.',
    'Choose one meaning each for `null` and `undefined`.',
    'Use `never` to check that all cases are covered.',
    'Type `JSON.parse` results immediately as `unknown`.',
    'Wrap libraries without types in one small typed module.',
  ],
  interview: [
    { level: 'beginner', question: 'Which basic types does TypeScript have?', answer: '`string`, `number`, `boolean`, `bigint`, `symbol`, `null` and `undefined` as in JavaScript. Added to these are `any`, `unknown`, `void`, `never` and `object` for the compiler. Arrays, tuples, enums and object types are built on them.' },
    { level: 'beginner', question: 'Among the basic types, how do any and unknown differ?', answer: 'Both accept every value. With `any`, you may do everything without a check, so errors appear only at run time. With `unknown`, you must first narrow the type, for example with `typeof`. So `unknown` is safe and preferable.' },
    { level: 'intermediate', question: 'When is never used?', answer: 'As the result of functions that never end normally, because they throw an error. As the type of a variable when all possibilities have been excluded, which is used for checking that a `switch` covers all cases. And in conditional types to remove members, since `never` disappears from unions.' },
    { level: 'intermediate', question: 'What does strictNullChecks change?', answer: 'Without it, `null` and `undefined` fit every type, and the compiler says nothing about missing values. With it, they are separate types and must be written explicitly, such as `string | null`. Access is allowed only after a check. It is part of `strict` and prevents the most frequent run-time errors.' },
    { level: 'advanced', question: 'What is the difference between object, {} and Record<string, unknown>?', answer: '`object` accepts everything that is not primitive, including arrays and functions. `{}` accepts everything except `null` and `undefined`, so also numbers and strings. `Record<string, unknown>` describes an object whose properties can be read by any name, with `unknown` as the result. For data such as parsed JSON objects, the last is the most practical.' },
    { level: 'scenario', question: 'A function has the parameter "data: any" and is used in 40 places. How do you make it safe?', answer: 'Look at which properties it really uses, and describe exactly these in an interface. Change the parameter and see which calls report errors; these are the interesting places. If different kinds of data arrive, use a union. If the data comes from outside, change the parameter to `unknown` and check it at the beginning. Proceed in small steps, and add a linter rule against new `any`.' },
    { level: 'production', question: 'How do you handle money and large ids in a TypeScript application?', answer: '`number` is a floating-point number: 0.1 + 0.2 is not exactly 0.3, and whole numbers are exact only up to 2⁵³ − 1. Store amounts as whole units with the currency, or use a decimal library, and round at defined points. Transfer large ids as strings, because `JSON.parse` would damage them. Use branded types such as `Paise` or `OrderId`, so that they are not mixed up, and test border values.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Choose types', task: 'Give ten variables suitable types, including an empty date and an optional note.', expected: 'No `any`, and an explanation for `null` or `?`.' },
    { level: 'intermediate', title: 'Display anything', task: 'Write `format(value: unknown): string` for numbers, dates, lists, null and objects.', expected: 'No assertions with `as`, and circular objects cause no crash.' },
    { level: 'advanced', title: 'Exhaustive', task: 'Write a reducer for five actions with a check through `never`.', expected: 'Adding a sixth action leads to exactly one error per unhandled place.' },
  ],
  quiz: [
    { question: 'Which type accepts everything but allows nothing without a check?', options: ['any', 'unknown', 'void', 'object'], answer: 1, explanation: 'any also accepts everything, but switches off the checks.' },
    { question: 'What is the type string | never?', options: ['never', 'string', 'unknown', 'An error'], answer: 1, explanation: 'never disappears from a union.' },
    { question: 'Can a variable of type string be null in strict mode?', options: ['Yes', 'No', 'Only with let', 'Only in functions'], answer: 1, explanation: 'You would have to write string | null.' },
  ],
  diagrams: [],
};
