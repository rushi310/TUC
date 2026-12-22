import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'strict-mode',
  title: 'Strict Mode',
  level: 'advanced',
  minutes: 25,
  summary: 'What the option strict contains, which errors each part finds, the useful checks beyond it, and how to introduce it in old code.',

  definition: [
    '`strict` is a compiler option that switches on a whole family of checks. Since TypeScript 6 it is on by default.',
    'It has nothing to do with `"use strict"` in JavaScript, which changes the behaviour at run time.',
  ],
  why: [
    'Without these checks, `null` fits everywhere and missing types silently become `any`. Then the compiler overlooks exactly the most common errors.',
    'New checks in later versions join the family, so that you profit from them automatically.',
  ],
  internals: [
    '`strictNullChecks`: `null` and `undefined` are types of their own and must be handled.',
    '`noImplicitAny`: parameters without a recognisable type are an error.',
    '`strictFunctionTypes`: parameters of function types are compared correctly. Methods are excepted.',
    '`strictPropertyInitialization`: fields of classes must receive a value.',
    '`useUnknownInCatchVariables`: in `catch (error)`, `error` has the type `unknown`.',
    'Also: `strictBindCallApply`, `noImplicitThis`, `alwaysStrict` and `strictBuiltinIteratorReturn`.',
    'Not included: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch` and `noPropertyAccessFromIndexSignature`.',
  ],
  syntax: [
    {
      title: 'Switching on and deviating',
      level: 'beginner',
      language: 'jsonc',
      code: `{
  "compilerOptions": {
    "strict": true,                          // the whole family

    // Single members can be switched off again, for a transition
    "strictPropertyInitialization": false,

    // Recommended additions
    "noUncheckedIndexedAccess": true,        // list[0] may be undefined
    "exactOptionalPropertyTypes": true,      // "missing" is not the same as "undefined"
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Null and missing types',
      level: 'beginner',
      language: 'typescript',
      filename: 'nulls.ts',
      code: `interface User { name: string; email?: string; }
const users = new Map<number, User>([[1, { name: 'Asha' }]]);

// strictNullChecks
function domain(id: number): string {
  const user = users.get(id);
  // @ts-expect-error  'user' is possibly 'undefined'
  void (() => user.name);
  return user?.email?.split('@').at(1) ?? 'unknown';
}
console.log(domain(1), domain(2));

// noImplicitAny
// @ts-expect-error  Parameter 'b' implicitly has an 'any' type
const add = (a: number, b) => a + b;
console.log(add(1, '1'));                     // "11" instead of 2

// strictPropertyInitialization
class Profile {
  // @ts-expect-error  Property 'city' has no initializer
  city: string;
  country = 'India';
}
console.log(new Profile().city, new Profile().country);`,
      output: `unknown unknown
11
undefined India`,
      runnable: true,
      steps: [
        '`Map.get` may return `undefined`. The compiler demands that you handle it.',
        'A missing type for `b` would lead to `any`, and so to joining texts instead of adding.',
        'The field `city` promises a text but is never set.',
        'All three errors would occur without `strict` only when the program is used.',
      ],
    },
    {
      title: 'Functions, catch and this',
      level: 'intermediate',
      language: 'typescript',
      filename: 'functions.ts',
      code: `class Animal { name = 'animal'; }
class Dog extends Animal { bark() { return 'woof'; } }

// strictFunctionTypes: a function that needs a Dog does not fit all animals
type Visitor = (animal: Animal) => void;
const barkAll = (dog: Dog) => { dog.bark(); };
// @ts-expect-error  Type 'Animal' is not assignable to type 'Dog'
const visitor: Visitor = barkAll;
try { visitor(new Animal()); } catch (error) {
  // useUnknownInCatchVariables
  // @ts-expect-error  'error' is of type 'unknown'
  void (() => error.message);
  console.log(error instanceof TypeError);
}

// strictBindCallApply
const greet = (name: string, times: number) => Array(times).fill('Hi ' + name).join(' ');
console.log(greet.call(undefined, 'Asha', 2));
// @ts-expect-error  Argument of type 'string' is not assignable to parameter of type 'number'
void (() => greet.call(undefined, 'Asha', '2'));

// noImplicitThis
const counter = {
  count: 0,
  start(): number {
    function increase() {
      // @ts-expect-error  'this' implicitly has type 'any'
      void (() => this.count++);
    }
    increase();
    return this.count;
  },
};
console.log(counter.start());`,
      output: `true
Hi Asha Hi Asha
0`,
      runnable: true,
      steps: [
        '`barkAll` needs a dog, but a `Visitor` receives any animal. The call really fails.',
        'In `catch`, anything may arrive, so you must check first.',
        '`call`, `apply` and `bind` are checked with the right parameters.',
        'In a normal inner function, `this` is something else than expected. An arrow function would solve the problem.',
      ],
    },
    {
      title: 'Beyond strict, and gradual introduction',
      level: 'advanced',
      language: 'typescript',
      filename: 'beyond.ts',
      code: `// What noUncheckedIndexedAccess would show: the types are too optimistic
const prices: Record<string, number> = { css: 499 };
const java: number = prices['java'];                     // compiles, value undefined
console.log(java);

const honest: Partial<Record<string, number>> = prices;  // the same effect by hand
// @ts-expect-error  Type 'number | undefined' is not assignable to type 'number'
const checked: number = honest['java'];
console.log((honest['java'] ?? 0) + 1, checked);

// What exactOptionalPropertyTypes distinguishes
interface Change { city?: string; }
const missing: Change = {};
const explicit: Change = { city: undefined };            // an error only with the option
console.log('city' in missing, 'city' in explicit);
console.log({ city: 'Pune', ...missing }, { city: 'Pune', ...explicit });

// Gradual introduction: count known errors, never allow more
const baseline = new Map([['orders.ts', 3], ['users.ts', 1]]);
const current = new Map([['orders.ts', 2], ['users.ts', 1], ['cart.ts', 1]]);
for (const [file, errors] of current) {
  const allowed = baseline.get(file) ?? 0;
  if (errors > allowed) console.log(file + ': ' + errors + ' errors, allowed ' + allowed);
  else if (errors < allowed) console.log(file + ': improved, lower the limit to ' + errors);
}`,
      output: `undefined
1 undefined
false true
{ city: 'Pune' } { city: undefined }
orders.ts: improved, lower the limit to 2
cart.ts: 1 errors, allowed 0`,
      runnable: true,
      steps: [
        'Access by key claims a `number` although there may be none. `noUncheckedIndexedAccess` adds `undefined` everywhere.',
        '"Missing" and "present with undefined" differ: with spread, the second overwrites the city.',
        'For old projects, a list with the number of known errors per file is a proven method.',
        'New files have no exception, so the state can only get better.',
        'Alternatively mark places with `// @ts-expect-error`. As soon as they are corrected, the compiler asks you to remove the comment.',
      ],
    },
  ],
  lineByLine: [
    { code: 'user?.email?.split("@").at(1) ?? "unknown"', note: 'Handles each possible gap.' },
    { code: 'catch (error) { … instanceof … }', note: '`unknown` forces you to check.' },
    { code: 'Partial<Record<string, number>>', note: 'Says honestly that keys may be missing.' },
    { code: '"strict": true', note: 'Includes new checks of later versions.' },
  ],
  realWorld: [
    'Angular adds its own options for templates: `strictTemplates` checks inputs, events and conditions in the HTML. In current versions, strict checking of templates is the default.',
    'Many teams switch on `noUncheckedIndexedAccess` only for new projects, since it requires many changes in existing ones.',
    'Libraries should compile with all strict options, because their users may have them switched on.',
  ],
  mistakes: [
    { mistake: 'Removing messages with `!` and `as any`.', fix: 'Handle the missing value, or correct the type.' },
    { mistake: 'Switching off `strict` for the whole project because of one library.', fix: 'Limit it to that place with a wrapper.' },
    { mistake: '`// @ts-ignore`.', fix: 'Use `// @ts-expect-error` with a reason. It reports when it has become unnecessary.' },
    { mistake: 'Confusing it with `"use strict"`.', fix: 'This is a directive of JavaScript. ES modules always have it.' },
    { mistake: 'Switching on everything on one day in a large project.', fix: 'Proceed option by option or folder by folder.' },
  ],
  bestPractices: [
    'Start new projects with `strict` and the recommended additions.',
    'Never switch options off permanently.',
    'Count the exceptions, and reduce them regularly.',
    'Take messages as hints to unclear design: why may this be missing at all?',
    'Run the type check in CI as a condition for merging.',
  ],
  interview: [
    { level: 'beginner', question: 'What does "strict": true do in TypeScript?', answer: 'It switches on a group of checks, among others `strictNullChecks`, `noImplicitAny` and `strictPropertyInitialization`. So missing values, missing types and forgotten fields are found while writing. Since TypeScript 6 it is on by default.' },
    { level: 'beginner', question: 'How does strictNullChecks influence the code you have to write?', answer: 'Without it, `null` and `undefined` may be assigned to every type, and the compiler does not warn. With it, they are types of their own. If a value can be missing, the type says so, for example `string | undefined`, and you must check before use.' },
    { level: 'intermediate', question: 'Which useful checks are not part of strict?', answer: '`noUncheckedIndexedAccess` adds `undefined` for access by index or key. `exactOptionalPropertyTypes` distinguishes missing from undefined properties. `noImplicitOverride`, `noImplicitReturns` and `noFallthroughCasesInSwitch` find typical slips. They are separate because they cause many messages in existing code.' },
    { level: 'intermediate', question: 'Which comment do you use to suppress a single strict error, and why that one?', answer: '`// @ts-expect-error`. Like `@ts-ignore`, it suppresses the error in the next line, but it itself reports an error if there is nothing to suppress. So superfluous comments are noticed after the correction. It is also suitable for type tests, to prove that a wrong call is refused. Always add a reason.' },
    { level: 'advanced', question: 'What does strictFunctionTypes check, and why are methods excluded?', answer: 'It compares the parameters of function types contravariantly: a function that needs a `Dog` may not be used where one for any `Animal` is expected. Methods in the spelling `handle(x: T): void` are still compared loosely, because otherwise common types such as `Array<Dog>` would not fit `Array<Animal>`. For callbacks in your own interfaces, the property spelling `handle: (x: T) => void` is therefore safer.' },
    { level: 'scenario', question: 'You inherit 100,000 lines without strict. Switching it on gives 6,000 errors. How do you proceed?', answer: 'Do not correct everything at once, and do not cover it with `any`. Switch on options singly, beginning with those that cause few messages, such as `strictBindCallApply`, and `strictNullChecks` at the end. Keep a list of known errors per file in CI, which may only shrink, so that new code is strict immediately. Begin with central modules on which many depend, because their better types solve follow-up errors. Pay attention to real errors found, and record them. They justify the effort.' },
    { level: 'production', question: 'Does strict mode have an effect on the performance or size of the shipped application?', answer: 'No, types are removed, and the checks take place only when compiling. The exception is the output of `"use strict"` for scripts. Indirectly, additional checks for `null` may arise in the code, with hardly measurable effect. The compile time grows slightly. The benefit lies in fewer errors in operation and safer refactoring. Measure it, for example, by the number of TypeErrors in error monitoring before and after the change.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find the option', task: 'Assign eight error messages to the option that causes them.', expected: 'All assigned correctly, each with an example.' },
    { level: 'intermediate', title: 'Make it strict', task: 'Convert a small project to `strict`, without `any` and `!`.', expected: 'At least one real error was found and described.' },
    { level: 'advanced', title: 'Ratchet', task: 'Write a script that compares the number of errors per file with a stored list.', expected: 'CI fails with new errors, and improvements lower the limit.' },
  ],
  quiz: [
    { question: 'Which option is NOT part of strict?', options: ['strictNullChecks', 'noImplicitAny', 'noUncheckedIndexedAccess', 'strictFunctionTypes'], answer: 2, explanation: 'It must be switched on separately.' },
    { question: 'Which type has error in catch with strict?', options: ['any', 'Error', 'unknown', 'never'], answer: 2, explanation: 'Anything can be thrown, so you have to check.' },
    { question: 'What does @ts-expect-error do if the next line is correct?', options: ['Nothing', 'It reports an error', 'It deletes the line', 'It warns at run time'], answer: 1, explanation: 'So superfluous exceptions are noticed.' },
  ],
  diagrams: [],
};
