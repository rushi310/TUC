import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'type-guards',
  title: 'Type Guards',
  level: 'intermediate',
  minutes: 30,
  summary: 'Your own functions that check a type at run time and tell the compiler about it, with "is" and "asserts", and their dangers.',

  definition: [
    'A type guard is a function that checks a value and tells the compiler the result. Its result type is written `value is User`.',
    'An assertion function throws an error if the check fails. Its result type is `asserts value is User`.',
  ],
  why: [
    'Built-in checks such as `typeof` recognise only simple types. For your own shapes, you need your own check.',
    'The check is written once and can be used everywhere, also in `filter`.',
  ],
  internals: [
    'If the guard returns `true`, the type in the `if` branch is narrowed. If it returns `false`, the type is excluded in the `else` branch.',
    'The compiler does not check whether your test is right. `return true` would be accepted. A wrong guard is as dangerous as `as`.',
    'The type after `is` must fit the type of the parameter.',
    'Since TypeScript 5.5, simple guards are inferred: `(x) => x !== null` automatically gets `x is …`. This works only if the function has no explicit result type and exactly describes the type.',
    'Assertion functions must be declared with an explicit type, otherwise the compiler reports an error.',
    'A condition without a type is also possible: `asserts condition`. After it, the condition counts as true, as with `assert` in Node.js.',
  ],
  syntax: [
    {
      title: 'Both forms',
      level: 'beginner',
      language: 'typescript',
      code: `interface User { name: string; age: number; }

function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' && value !== null &&
    'name' in value && typeof value.name === 'string' &&
    'age' in value && typeof value.age === 'number'
  );
}

function assertUser(value: unknown): asserts value is User {
  if (!isUser(value)) throw new TypeError('not a user');
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function use(data: unknown, id?: string) {
  if (isUser(data)) data.name;
  assertUser(data);
  data.age;                          // from here on: User
  assert(id, 'id is missing');
  id.trim();                         // from here on: string
}`,
    },
  ],
  examples: [
    {
      title: 'A guard for data from outside',
      level: 'beginner',
      language: 'typescript',
      filename: 'is-course.ts',
      code: `interface Course { title: string; hours: number; }

function isCourse(value: unknown): value is Course {
  return (
    typeof value === 'object' && value !== null &&
    'title' in value && typeof value.title === 'string' &&
    'hours' in value && typeof value.hours === 'number'
  );
}

const data: unknown = JSON.parse('[{"title":"CSS","hours":10},{"title":"Java"},null]');
const list = Array.isArray(data) ? data : [];
const courses = list.filter(isCourse);

console.log(courses.length, 'of', list.length, 'are valid');
for (const course of courses) console.log(course.title, course.hours.toFixed(1));`,
      output: `1 of 3 are valid
CSS 10.0`,
      runnable: true,
      steps: [
        '`unknown` makes sure that nobody forgets the check.',
        'The function tests each property and its type.',
        '`filter(isCourse)` returns `Course[]`, because `filter` understands guards.',
        'The second entry has no hours, and the third is `null`. Both are sorted out.',
      ],
    },
    {
      title: 'Assertion functions',
      level: 'intermediate',
      language: 'typescript',
      filename: 'asserts.ts',
      code: `function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function assertDefined<T>(value: T, name: string): asserts value is NonNullable<T> {
  if (value === null || value === undefined) throw new Error(name + ' is missing');
}

interface Config { port?: string; secret?: string; }

function start(config: Config): string {
  assertDefined(config.secret, 'secret');
  const { secret } = config;                     // string
  const port = Number(config.port ?? 3000);
  assert(Number.isInteger(port) && port > 0, 'port is invalid');
  return 'port ' + port + ', secret with ' + secret.length + ' characters';
}

const attempts: Config[] = [{ secret: 'abc123' }, {}, { secret: 'x', port: 'abc' }];
for (const config of attempts) {
  try {
    console.log(start(config));
  } catch (error) {
    console.log('cannot start:', (error as Error).message);
  }
}

// The same with a return value: often clearer
function required<T>(value: T | null | undefined, name: string): T {
  if (value == null) throw new Error(name + ' is missing');
  return value;
}
console.log(required('ok', 'x').toUpperCase());`,
      output: `port 3000, secret with 6 characters
cannot start: secret is missing
cannot start: port is invalid
OK`,
      runnable: true,
      steps: [
        'After `assertDefined`, the compiler treats `config.secret` as existing.',
        '`asserts condition` adopts any condition.',
        'For the start of a program this is ideal: it is better to stop with a clear message than to run with wrong settings.',
        '`required` returns the checked value. This form is shorter and needs no special result type.',
      ],
    },
    {
      title: 'Building guards from parts, and wrong guards',
      level: 'advanced',
      language: 'typescript',
      filename: 'combine.ts',
      code: `type Guard<T> = (value: unknown) => value is T;
type TypeOf<G> = G extends Guard<infer T> ? T : never;

const isString: Guard<string> = (v): v is string => typeof v === 'string';
const isNumber: Guard<number> = (v): v is number => Number.isFinite(v);
const isArrayOf = <T>(item: Guard<T>): Guard<T[]> =>
  (v): v is T[] => Array.isArray(v) && v.every(item);
const isOneOf = <const T extends string>(...allowed: T[]): Guard<T> =>
  (v): v is T => (allowed as unknown[]).includes(v);
const optional = <T>(inner: Guard<T>): Guard<T | undefined> =>
  (v): v is T | undefined => v === undefined || inner(v);
const isShape = <S extends Record<string, Guard<unknown>>>(shape: S): Guard<{ [K in keyof S]: TypeOf<S[K]> }> =>
  (v): v is { [K in keyof S]: TypeOf<S[K]> } =>
    typeof v === 'object' && v !== null &&
    Object.entries(shape).every(([key, guard]) => guard((v as Record<string, unknown>)[key]));

const isCourse = isShape({
  title: isString,
  hours: isNumber,
  level: isOneOf('beginner', 'advanced'),
  tags: optional(isArrayOf(isString)),
});
type Course = TypeOf<typeof isCourse>;                 // derived from the check

const good: unknown = { title: 'CSS', hours: 10, level: 'beginner', tags: ['web'] };
const bad: unknown = { title: 'CSS', hours: NaN, level: 'expert' };
if (isCourse(good)) {
  const course: Course = good;
  console.log(course.level, course.tags?.length);
}
console.log(isCourse(bad));

// The compiler believes a wrong guard
const isWrong = (v: unknown): v is string => true;
const value: unknown = 5;
try {
  if (isWrong(value)) value.toUpperCase();
} catch (error) {
  console.log((error as Error).name);
}

// A guard that is too strict makes the else branch wrong
const isShort = (v: string | number): v is string => typeof v === 'string' && v.length < 3;
const text: string | number = JSON.parse('"long text"') as string | number;
if (!isShort(text)) {
  const claimed: number = text;                       // the compiler concludes: number
  console.log(typeof claimed);
}`,
      output: `beginner 1
false
TypeError
string`,
      runnable: true,
      steps: [
        'Small guards are combined into larger ones. The type is derived from the check, so both always agree.',
        'Libraries such as Zod and Valibot follow this principle and in addition give exact error messages.',
        '`isWrong` shows that the responsibility is yours. Test guards like other functions.',
        'In the `else` branch, TypeScript excludes the type completely. So a guard may return `false` only if the value really does not have the type. For additional conditions, use a normal `boolean`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'value is Course', note: 'The result is a boolean at run time and a type statement for the compiler.' },
    { code: 'asserts value is NonNullable<T>', note: 'Applies after the call, if no error was thrown.' },
    { code: 'list.filter(isCourse)', note: 'The result is `Course[]`.' },
    { code: 'TypeOf<typeof isCourse>', note: 'Derives the type from the guard.' },
  ],
  realWorld: [
    'Node.js `assert` is declared with `asserts`, so that it narrows types.',
    'Angular offers `isSignal(value)` and RxJS `isObservable(value)` as type guards.',
    'At borders such as `fetch`, `postMessage` and `localStorage` guards or schemas belong.',
  ],
  mistakes: [
    { mistake: 'A guard that tests only one property.', fix: 'Test everything that the type promises.' },
    { mistake: 'Result type `boolean` instead of `value is T`.', fix: 'Then nothing is narrowed.' },
    { mistake: 'Additional conditions in a guard.', fix: 'The `else` branch becomes wrong. Separate both.' },
    { mistake: 'Forgetting the guard when the type is extended.', fix: 'Derive the type from the check or use a schema.' },
    { mistake: 'Parameter type `any` in guards.', fix: 'Use `unknown`, so that the body is checked as well.' },
  ],
  bestPractices: [
    'Write guards for borders, and discriminated unions for the inside.',
    'Use a schema library for larger structures.',
    'Test guards with wrong data as well.',
    'Name them `isX` and `assertX`.',
    'Let simple guards be inferred.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a user-defined type guard?', answer: 'A function with the result type `value is T`. At run time it returns `true` or `false`. If it returns `true`, the compiler treats the value as `T` in this branch. It is used to check data whose type is not known, for example API responses.' },
    { level: 'beginner', question: 'Why is a boolean return type not enough for a type guard?', answer: 'With `boolean`, the compiler knows only that the function answers yes or no, but not what this says about the type. Only `value is User` connects the answer with the type. Without it, the value remains `unknown` even after a positive check.' },
    { level: 'intermediate', question: 'What is an assertion function?', answer: 'A function with the result type `asserts value is T` or `asserts condition`. It returns nothing but throws an error if the check fails. After the call, the compiler assumes that the type is right. It suits conditions without which the program cannot sensibly go on, such as settings at the start.' },
    { level: 'intermediate', question: 'Does TypeScript verify that a type guard is implemented correctly?', answer: 'No. It only checks that the function returns a boolean and that the type suits the parameter. A guard with `return true` is accepted and leads to errors at run time. Therefore keep guards small, test them with valid and invalid data, or derive type and check from one source.' },
    { level: 'advanced', question: 'What are inferred type predicates?', answer: 'Since TypeScript 5.5, the compiler recognises for functions without a result type whether they act as a guard: `(x) => x !== null` gets `x is NonNullable`. So `filter` gives the right type without further effort. The condition is that `true` means exactly the type and `false` exactly its absence. `(x) => !!x` for numbers is therefore not recognised, since 0 is also excluded.' },
    { level: 'scenario', question: 'A guard isOrder checks only whether "id" exists. Sometimes the total calculation fails with NaN. How do you proceed?', answer: 'The guard promises more than it checks: orders without prices count as valid. Add the missing checks, including the items of the list, or replace it by a schema from which the type is derived. Look at which data was let through and whether the sender has changed something. Log rejected orders with the reason, so that nothing disappears silently. Add the faulty data as a test.' },
    { level: 'production', question: 'When do you use hand-written guards, and when a schema library such as Zod?', answer: 'Hand-written ones suit small, stable shapes and code in which every kilobyte counts, such as a library. For forms, APIs and configuration, a schema is better: one source for type and check, messages per field, conversion of dates, and reuse on client and server. Costs are size and time for large data. Valibot or Zod Mini are smaller. With many messages per second, measure, or generate checks in advance from JSON Schema. In both cases check only at the border.' },
  ],
  assignments: [
    { level: 'beginner', title: 'isAddress', task: 'Write a guard for an address with street, city and optional postcode.', expected: 'Six test cases, including null and wrong types.' },
    { level: 'intermediate', title: 'Read storage', task: 'Write `readStored(key, guard, fallback)` for `localStorage`.', expected: 'Damaged JSON and wrong data give the replacement value.' },
    { level: 'advanced', title: 'With reasons', task: 'Extend the building blocks so that they return the path of the first error.', expected: 'The result is for example "tags[2]: string expected".' },
  ],
  quiz: [
    { question: 'Which result type makes a function a type guard?', options: ['boolean', 'value is T', 'T', 'typeof T'], answer: 1, explanation: 'Only this connects the answer with the type.' },
    { question: 'What does an assertion function do if the check fails?', options: ['Returns false', 'Throws an error', 'Returns null', 'Nothing'], answer: 1, explanation: 'So everything after the call can rely on the type.' },
    { question: 'Does the compiler check the logic inside a guard?', options: ['Yes, completely', 'No', 'Only in strict mode', 'Only for classes'], answer: 1, explanation: 'You are responsible that the test is right.' },
  ],
  diagrams: [],
};
