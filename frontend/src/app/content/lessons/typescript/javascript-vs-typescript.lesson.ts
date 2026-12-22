import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'javascript-vs-typescript',
  title: 'JavaScript vs TypeScript',
  level: 'beginner',
  minutes: 25,
  summary: 'Checking while writing against checking while running, which errors types find and which they do not, and how to change a project over step by step.',

  definition: [
    'JavaScript checks types only when a line is executed (dynamic typing). TypeScript checks them before, for all lines (static typing).',
    'Both behave the same at run time. TypeScript does not change how JavaScript works.',
  ],
  why: [
    'In JavaScript, an error in a rarely used branch may be found only months later by a customer.',
    'In a large project nobody knows all functions. Types are documentation that cannot become outdated, because the compiler checks it.',
  ],
  internals: [
    'TypeScript looks at each path through the code, also those that never run in tests.',
    'It knows nothing about actual values. Division by zero, a wrong formula or a missing record are invisible to it.',
    'TypeScript brings a few additions that create code: enums, namespaces and parameter properties. The option `erasableSyntaxOnly` forbids them, so that tools can simply remove the types.',
    'JavaScript files can take part. `allowJs` accepts them, and `checkJs` or the comment `// @ts-check` also checks them, using types from JSDoc comments.',
    'With `@ts-expect-error` you mark a known error for later. If it is corrected, the comment itself becomes an error. This is better than `@ts-ignore`, which stays unnoticed.',
  ],
  syntax: [
    {
      title: 'The same function in three ways',
      level: 'beginner',
      language: 'typescript',
      code: `// 1. JavaScript
// function area(width, height) { return width * height; }

// 2. JavaScript with JSDoc, checked with // @ts-check
/**
 * @param {number} width
 * @param {number} height
 * @returns {number}
 */
// function area(width, height) { return width * height; }

// 3. TypeScript
function area(width: number, height: number): number {
  return width * height;
}
area(3, 4);`,
    },
  ],
  examples: [
    {
      title: 'The same mistakes in both languages',
      level: 'beginner',
      language: 'javascript',
      filename: 'plain.js',
      code: `function fullPrice(course, quantity) {
  return course.price * quantity;
}
const course = { title: 'CSS', price: 499 };

// All of this runs without an error message:
console.log(fullPrice(course, 2));
console.log(fullPrice(course));
console.log(fullPrice({ title: 'Java', prise: 899 }, 1));
console.log(fullPrice(course, 'two'));
console.log(course.titel);

// With TypeScript, the last four lines would be underlined in the editor:
//   Expected 2 arguments, but got 1.
//   Property 'price' is missing …
//   Argument of type 'string' is not assignable to parameter of type 'number'.
//   Property 'titel' does not exist … Did you mean 'title'?`,
      output: `998
NaN
NaN
NaN
undefined`,
      runnable: true,
      steps: [
        'This is JavaScript. Only the first call makes sense.',
        'A missing argument is `undefined`, and calculating with it gives `NaN`.',
        'JavaScript reports nothing. The wrong value travels on and shows up somewhere else.',
        'TypeScript reports all four places before the program runs, and even suggests the right spelling.',
      ],
    },
    {
      title: 'What types do not find',
      level: 'intermediate',
      language: 'typescript',
      filename: 'limits.ts',
      code: `function average(numbers: number[]): number {
  let sum = 0;
  for (const n of numbers) sum += n;
  return sum / numbers.length;
}
console.log(average([2, 4]), average([]));

// Wrong formula, correct types
const withTax = (price: number) => price * 0.18;
console.log(withTax(100));

// Arguments in the wrong order, but both are strings
const mail = (to: string, subject: string) => to + ' | ' + subject;
console.log(mail('Welcome', 'asha@example.com'));

// Better: named fields make the mix-up visible
const sendMail = ({ to, subject }: { to: string; subject: string }) => to + ' | ' + subject;
console.log(sendMail({ subject: 'Welcome', to: 'asha@example.com' }));

// Array access beyond the end
const tags: string[] = ['css'];
const second = tags[1];          // type string, value undefined
console.log(second);`,
      output: `3 NaN
18
Welcome | asha@example.com
asha@example.com | Welcome
undefined`,
      runnable: true,
      steps: [
        'An empty list gives `NaN`. For TypeScript, that is a normal `number`.',
        'The formula calculates only the tax, not the price including tax. Only a test finds this.',
        'Two parameters of the same type can be swapped without a message.',
        'An object with names solves the problem.',
        'With the option `noUncheckedIndexedAccess`, the type of `tags[1]` would be `string | undefined`.',
      ],
    },
    {
      title: 'Migrating a module',
      level: 'advanced',
      language: 'typescript',
      filename: 'migrate.ts',
      code: `// Before (JavaScript):
// function findUser(users, query) {
//   const user = users.find((u) => u.id === query || u.email === query);
//   return user && user.name;
// }

// Step 1: describe the data and the parameters as they are used
interface User {
  id: number;
  email: string;
  name: string;
}

// Step 2: the types show that the function does two things
function findUser(users: readonly User[], query: number | string): string | undefined {
  return users.find((u) => u.id === query || u.email === query)?.name;
}

// Step 3: make the meaning clear, with types that exclude mistakes
type Query = { id: number } | { email: string };
function findUserBy(users: readonly User[], query: Query): User | undefined {
  return 'id' in query
    ? users.find((u) => u.id === query.id)
    : users.find((u) => u.email === query.email.toLowerCase());
}

const users: User[] = [{ id: 1, email: 'asha@example.com', name: 'Asha' }];
console.log(findUser(users, 1), findUser(users, 'nobody'));
console.log(findUserBy(users, { email: 'Asha@Example.com' })?.name);

// @ts-expect-error  'name' does not exist in type 'Query'
void (() => findUserBy(users, { name: 'Asha' }));

// Not yet migrated parts are marked so that they can be found again
// @ts-expect-error TODO(migration): legacy code passes a string
findUserBy(users, { id: '1' });`,
      output: `Asha undefined
Asha`,
      runnable: true,
      steps: [
        'First only describe what is there, without changing behaviour. Tests must remain green.',
        'The result type `string | undefined` shows callers that nobody may be found.',
        'Later, improve the design: `Query` allows either an id or an email, and nothing else.',
        'Known problems get `@ts-expect-error` with a reason. When they are solved, the compiler reminds you to delete the comment.',
      ],
    },
  ],
  lineByLine: [
    { code: '// @ts-check', note: 'Checks a single JavaScript file, without further configuration in the editor.' },
    { code: "query: number | string", note: 'Describes honestly what the old function accepts.' },
    { code: '// @ts-expect-error reason', note: 'An expected error. If it is missing, the compiler complains.' },
    { code: 'readonly User[]', note: 'The function promises not to change the list.' },
  ],
  realWorld: [
    'Projects such as Svelte use JavaScript with JSDoc types for their own code: checked, but without a build step.',
    'Companies such as Airbnb have published tools (`ts-migrate`) to change over large code bases.',
    'In job advertisements for Angular, TypeScript is always required, and often for React and Node.js as well.',
  ],
  mistakes: [
    { mistake: 'Renaming all files in one day and filling them with `any`.', fix: 'Convert step by step, starting with files that depend on nothing else.' },
    { mistake: 'Changing behaviour and types in one step.', fix: 'Separate both, so that errors can be assigned.' },
    { mistake: 'Fewer tests because of types.', fix: 'Types replace only tests for wrong kinds of values.' },
    { mistake: 'Writing TypeScript as if it were Java.', fix: 'Functions, plain objects and unions are often simpler than classes.' },
    { mistake: 'Using `@ts-ignore`.', fix: 'Use `@ts-expect-error` with a reason.' },
  ],
  bestPractices: [
    'Begin with `allowJs` and `checkJs: false`, and convert the most used modules first.',
    'Activate `strict` early. Later it is more work.',
    'Count `any` and `@ts-expect-error` and let the number only fall.',
    'Type the borders first: API responses, events, storage.',
    'Install `@types` packages for libraries without their own types.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main differences between JavaScript and TypeScript?', answer: 'TypeScript has static types that are checked before running, plus interfaces, generics and other type tools. It must be translated into JavaScript. JavaScript runs directly and checks types only at run time. The behaviour while running is the same.' },
    { level: 'beginner', question: 'Is TypeScript faster than JavaScript at run time?', answer: 'No. The types are removed, and normal JavaScript remains. Indirectly, uniform object shapes can help the engine, but that is also possible in JavaScript. The advantage lies in development, not in speed.' },
    { level: 'intermediate', question: 'Which errors can TypeScript not find?', answer: 'Wrong logic, wrong formulas, data from outside that does not match its type, values outside a sensible range, problems of timing such as races, and everything hidden behind `any` or `as`. Tests, checks at run time and reviews are still needed.' },
    { level: 'intermediate', question: 'What is the difference between @ts-ignore and @ts-expect-error?', answer: 'Both suppress errors in the next line. `@ts-expect-error` itself becomes an error if there is nothing to suppress, so it disappears when the problem is solved. `@ts-ignore` remains silently and can hide new errors later.' },
    { level: 'advanced', question: 'When would you choose JavaScript with JSDoc instead of TypeScript files?', answer: 'For small libraries and scripts that should run without a build step, or where a build is not possible. The compiler checks JSDoc types just as well, and can generate declaration files from them. The disadvantage is a more cumbersome notation, especially for generics and complicated types. For applications with a build anyway, TypeScript files are clearer.' },
    { level: 'scenario', question: 'You are to convert a JavaScript project with 600 files while new features are being developed. How do you proceed?', answer: 'First set up the compiler with `allowJs`, so that both languages work together, and CI with `tsc --noEmit`. New files are written in TypeScript in strict mode. Convert existing ones from the inside outwards: helper functions and data types first, then services, then the interface. Small changes that do not alter behaviour. Watch the number of remaining files and `any`, and do not let the number increase.' },
    { level: 'production', question: 'How do you prevent types and the real API from drifting apart?', answer: 'Use one source for both. Generate the types from an OpenAPI or GraphQL schema, or derive type and check from one schema, for example with Zod. Run the generation in CI and fail if the result differs. At the edge of the app, check responses at least in test environments, and report deviations to monitoring. In a monorepo, share the types directly.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find the errors', task: 'Give a 30-line JavaScript file types and note what the compiler reports.', expected: 'At least two real errors are found and corrected.' },
    { level: 'intermediate', title: 'With JSDoc', task: 'Check a JavaScript file with `// @ts-check` and JSDoc, without renaming it.', expected: 'The editor shows suggestions and errors as in TypeScript.' },
    { level: 'advanced', title: 'Plan for changing over', task: 'Write a plan for a project of your choice with order, rules and measured values.', expected: 'Each step can be released alone, and there is a criterion for being finished.' },
  ],
  quiz: [
    { question: 'When does TypeScript check types?', options: ['While running', 'Before running', 'In the browser', 'Never'], answer: 1, explanation: 'The compiler or editor checks them. At run time the types are gone.' },
    { question: 'Which error does TypeScript find?', options: ['A wrong tax rate', 'A misspelled property', 'A server that is down', 'An endless loop'], answer: 1, explanation: 'The others have correct types.' },
    { question: 'What allows JavaScript files in a TypeScript project?', options: ['strict', 'allowJs', 'noEmit', 'target'], answer: 1, explanation: 'With checkJs they are also checked.' },
  ],
  diagrams: [],
};
