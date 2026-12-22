import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'type-narrowing',
  title: 'Type Narrowing',
  level: 'intermediate',
  minutes: 30,
  summary: 'How TypeScript follows your checks with typeof, instanceof, in and comparisons, and where the narrowing is lost again.',

  definition: [
    'Narrowing means that TypeScript concludes a more exact type from a check. After `if (typeof x === "string")`, `x` is a `string` in this block.',
    'The compiler follows the flow of the program: conditions, `return`, `throw`, loops and assignments. This is called control-flow analysis.',
  ],
  why: [
    'Unions and optional values are only useful if you can get safely to the concrete type.',
    'You write normal JavaScript checks. Assertions with `as` become unnecessary.',
  ],
  internals: [
    '`typeof` distinguishes primitives and functions. Note that `typeof null` is `"object"`. TypeScript knows this and keeps `null` in the type.',
    '`instanceof` narrows to classes, and `"key" in object` to members that have the property.',
    '`===` and `!==` narrow as well. `value != null` with two characters excludes both `null` and `undefined`.',
    'A check for truthiness also excludes "", 0 and NaN. This is often an error in the logic, even if the type is right.',
    'The narrowing ends with a new assignment. In callbacks that run later, it is lost for `let` variables that change, and for properties.',
    'Narrowing of properties such as `user.name` applies until the next assignment to `user` or `user.name`. TypeScript does not notice that a called function may change it.',
  ],
  syntax: [
    {
      title: 'All ways of narrowing',
      level: 'beginner',
      language: 'typescript',
      code: `function examples(
  value: string | number | null,
  error: unknown,
  shape: { radius: number } | { width: number },
  name?: string,
) {
  if (typeof value === 'string') value.toUpperCase();
  else if (value !== null) value.toFixed(2);

  if (error instanceof Error) error.message;
  if ('radius' in shape) shape.radius;
  if (name != null) name.length;                  // neither null nor undefined
  if (Array.isArray(error)) error.length;

  if (name === undefined) return;                 // from here on: string
  name.trim();

  const isText = typeof value === 'string';       // a stored condition also works
  if (isText) value.length;

  switch (typeof value) {
    case 'number': value.toFixed(); break;
  }
}`,
    },
  ],
  examples: [
    {
      title: 'typeof and early return',
      level: 'beginner',
      language: 'typescript',
      filename: 'format.ts',
      code: `function format(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '–';
  // string | number | boolean
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  // string | number
  if (typeof value === 'number') return value.toFixed(2);
  // string
  return value.trim();
}
console.log([format(null), format(true), format(3.14159), format('  text ')].join(' | '));

// typeof null is "object"
function keys(value: object | null): string[] {
  if (typeof value === 'object') {
    // @ts-expect-error  Argument of type 'object | null' is not assignable
    const unsafe = () => Object.keys(value satisfies object);
  }
  return value === null ? [] : Object.keys(value);
}
console.log(keys({ a: 1 }), keys(null));`,
      output: `– | yes | 3.14 | text
[ 'a' ] []`,
      runnable: true,
      steps: [
        'Each `return` removes one possibility. The comments show what is left.',
        'Move the mouse over `value` in the editor in each line to see the type.',
        'The check `typeof value === "object"` does not exclude `null`, and TypeScript knows that.',
        'Early returns keep the code flat and easy to read.',
      ],
    },
    {
      title: 'Objects: instanceof, in and truthiness',
      level: 'intermediate',
      language: 'typescript',
      filename: 'objects.ts',
      code: `class HttpError extends Error { constructor(readonly status: number) { super('HTTP ' + status); } }

function explain(error: unknown): string {
  if (error instanceof HttpError) return 'server answered ' + error.status;
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string') {
    return 'code ' + error.code;
  }
  return String(error);
}
console.log([explain(new HttpError(404)), explain(new TypeError('wrong')), explain({ code: 'E1' }), explain('text')].join(' | '));

// Truthiness excludes too much
interface Item { name: string; discount?: number; note?: string; }
const careless = (item: Item) => (item.discount ? item.discount + '%' : 'no information');
const exact = (item: Item) => (item.discount !== undefined ? item.discount + '%' : 'no information');
console.log(careless({ name: 'Pen', discount: 0 }), '|', exact({ name: 'Pen', discount: 0 }));

// Objects from outside: check step by step
function cityOf(data: unknown): string | undefined {
  if (typeof data !== 'object' || data === null || !('address' in data)) return undefined;
  const { address } = data;
  if (typeof address !== 'object' || address === null || !('city' in address)) return undefined;
  return typeof address.city === 'string' ? address.city : undefined;
}
console.log(cityOf({ address: { city: 'Pune' } }), cityOf({ address: null }), cityOf(5));`,
      output: `server answered 404 | wrong | code E1 | text
no information | 0%
Pune undefined undefined`,
      runnable: true,
      steps: [
        'The more special class must be checked first, since an `HttpError` is also an `Error`.',
        'After `"code" in error`, TypeScript knows that the property exists, with the type `unknown`. A second check determines its type.',
        'A discount of 0 is falsy. The types are right, but the output is wrong.',
        'For nested data, such checks quickly become long. Then a schema library is worthwhile.',
      ],
    },
    {
      title: 'Where narrowing is lost',
      level: 'advanced',
      language: 'typescript',
      filename: 'lost.ts',
      code: `interface Session { user: { name: string } | null; }
const session: Session = { user: { name: 'Asha' } };

// 1. Properties in callbacks
function later(session: Session): () => string {
  if (session.user === null) return () => 'nobody';
  // @ts-expect-error  'session.user' is possibly 'null'
  const unsafe = () => session.user.name;
  const { user } = session;                         // a constant keeps its type
  void unsafe;
  return () => user.name;
}
console.log(later(session)());

// 2. A called function changes the object, and TypeScript does not notice it
function logout(session: Session) { session.user = null; }
function risky(session: Session): string {
  if (!session.user) return 'nobody';
  logout(session);
  return session.user.name;                         // compiles!
}
try { risky(session); } catch (error) { console.log((error as Error).name); }

// 3. A union is not connected after taking it apart with let
type Result = { ok: true; value: number } | { ok: false; error: string };
function read(result: Result): string {
  const { ok } = result;
  return ok ? 'value ' + result.value : result.error;   // works with const
}
console.log(read({ ok: true, value: 5 }), read({ ok: false, error: 'failed' }));

// 4. Map: has() does not narrow get()
const stock = new Map([['pen', 3]]);
if (stock.has('pen')) {
  // @ts-expect-error  Object is possibly 'undefined'
  const unsafe = () => stock.get('pen').toFixed();
  void unsafe;
}
const amount = stock.get('pen');
if (amount !== undefined) console.log(amount.toFixed(1));

// 5. filter narrows automatically if the condition is clear
const mixed: (string | null)[] = ['a', null, 'b'];
const texts: string[] = mixed.filter((x) => x !== null);
console.log(texts);`,
      output: `Asha
TypeError
value 5 failed
3.0
[ 'a', 'b' ]`,
      runnable: true,
      steps: [
        'A callback may run later, when `session.user` is already `null` again. A constant cannot change.',
        'TypeScript assumes that called functions do not change properties. Otherwise every call would destroy all narrowing. Here this is a real gap.',
        'Stored conditions work if they are `const` and the object is not reassigned.',
        'Between `has` and `get` there is no connection for the compiler. Fetch the value once and check it.',
        'Since version 5.5, `filter` with a simple comparison returns the narrowed type.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (name != null)', note: 'Excludes `null` and `undefined`, but not "".' },
    { code: "'code' in error", note: 'Afterwards `error.code` exists with the type `unknown`.' },
    { code: 'const { user } = session;', note: 'Secures the value against later changes.' },
    { code: 'if (value === null) return …;', note: 'Early return: the rest has the narrower type.' },
  ],
  realWorld: [
    'In Angular templates, `@if (user(); as user)` creates a narrowed variable.',
    'A signal call such as `user()` is a function call. So store it: `const user = this.user(); if (user) …`.',
    'In `catch (error)`, narrowing from `unknown` is part of everyday work.',
  ],
  mistakes: [
    { mistake: 'Checking numbers and texts for truthiness.', fix: 'Compare with `undefined` or `null`.' },
    { mistake: 'Checking a signal and then calling it again: `if (user()) user().name`.', fix: 'Store the value first in a constant.' },
    { mistake: 'Using `!` because the narrowing was lost.', fix: 'Store the value in a `const`.' },
    { mistake: '`typeof list === "array"`.', fix: 'This does not exist. Use `Array.isArray`.' },
    { mistake: '`instanceof` with interfaces or JSON data.', fix: 'Interfaces do not exist at run time. Check properties.' },
  ],
  bestPractices: [
    'Check early and return early.',
    'Prefer `const`.',
    'Use discriminated unions so that one comparison is enough.',
    'Fetch values once and then check the variable.',
    'Let the compiler do the narrowing before you think of `as`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is type narrowing?', answer: 'TypeScript concludes a more exact type from your checks. For a value of type `string | number`, inside `if (typeof value === "string")` it is treated as a `string`, and in the `else` part as a `number`. So no assertion is necessary.' },
    { level: 'beginner', question: 'Which checks can TypeScript use for narrowing?', answer: '`typeof` for primitives, `instanceof` for classes, `in` for properties, comparisons with `===`, truthiness, `Array.isArray`, the distinguishing field of a union, and your own type guards. Early `return` and `throw` also narrow the code that follows.' },
    { level: 'intermediate', question: 'Why is narrowing by truthiness risky?', answer: '`if (value)` excludes not only `null` and `undefined` but also 0, "", NaN and false. The type in the block is right, but valid values land in the wrong branch, such as a discount of 0. Compare explicitly with `undefined`, or use `!= null`.' },
    { level: 'intermediate', question: 'Why does narrowing of an object property get lost inside a callback?', answer: 'The callback may run later, and until then the property may have changed. TypeScript therefore uses the declared type again there. Copy the value into a constant before the callback, as it cannot change. For `const` variables and parameters that are never reassigned, the narrowing is kept.' },
    { level: 'advanced', question: 'What is control-flow analysis, and where is it unsound?', answer: 'The compiler calculates the type of each variable at each point from all the ways that lead there. It follows branches, loops, `return`, `throw`, assignments and functions with the result `never`. It is unsound with changes by called functions: after `if (s.user)`, `s.user` remains narrowed even if `logout(s)` sets it to `null`. This is deliberate, because otherwise hardly any narrowing would survive. Immutable data avoids the problem.' },
    { level: 'scenario', question: 'In an Angular component, "if (this.user()) return this.user().name" reports "possibly null". Why, and what do you write?', answer: 'Each `this.user()` is a new function call, and for the compiler the second one could return something else. Store it: `const user = this.user(); if (user) return user.name`. In the template `@if (user(); as user)` does the same. An exclamation mark would silence the message but remove the protection. Often `this.user()?.name ?? "Guest"` is the shortest.' },
    { level: 'production', question: 'How do you treat data of type unknown from several external partners in a maintainable way?', answer: 'Do not narrow by hand in many places. Define a schema per partner that is checked at the border and gives a typed internal object. Differences between partners are translated there. Errors contain the path of the wrong field but no personal data, and are counted per partner. Inside, only narrow types occur. Keep real example messages as tests, and decide deliberately whether unknown fields are ignored or reported.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Describe', task: 'Write `describe(value: unknown)` that distinguishes eight kinds of values.', expected: '`null`, arrays, dates and functions are recognised correctly.' },
    { level: 'intermediate', title: 'Without assertions', task: 'Remove all `as` and `!` from a given file through narrowing.', expected: 'The behaviour is the same, and at least one real error was found.' },
    { level: 'advanced', title: 'Find the gap', task: 'Write three programs in which narrowing is wrong at run time, and repair them.', expected: 'Each repair works without a check at run time, for example through `const` or `readonly`.' },
  ],
  quiz: [
    { question: 'Which type does x have after "if (x != null)" with x: string | null | undefined?', options: ['string | undefined', 'string', 'string | null', 'unchanged'], answer: 1, explanation: 'The loose comparison excludes both empty values.' },
    { question: 'Which check suits interfaces?', options: ['instanceof', 'in or a distinguishing field', 'typeof', 'None'], answer: 1, explanation: 'Interfaces do not exist at run time, but properties do.' },
    { question: 'What is typeof null?', options: ['"null"', '"undefined"', '"object"', '"never"'], answer: 2, explanation: 'So null must be checked separately.' },
  ],
  diagrams: [],
};
