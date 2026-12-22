import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'typescript-introduction',
  title: 'TypeScript Introduction',
  level: 'beginner',
  minutes: 25,
  summary: 'What TypeScript adds to JavaScript, how it compares shapes instead of names, and why nothing of the types remains at run time.',

  definition: [
    'TypeScript is JavaScript with types. You write down which kind of value a variable, parameter or result has, and a program checks that everything fits together.',
    'The compiler, called `tsc`, reports errors and translates the code into normal JavaScript. Browsers run only this JavaScript.',
  ],
  why: [
    'Many mistakes, such as a misspelled property or a missing argument, are found while writing, not by a user later.',
    'The editor knows the types. It can suggest properties, show documentation and rename things safely in the whole project.',
  ],
  internals: [
    'Every JavaScript program is also valid TypeScript syntax. The types are an addition, so you can begin step by step.',
    'TypeScript compares structure, not names. An object fits a type if it has the required properties, no matter how it was created. This is called structural typing.',
    'When a literal object is passed directly, TypeScript is stricter and also reports unknown properties. This finds typing mistakes.',
    'Type erasure: types, interfaces and annotations are removed when translating. So you cannot ask for an interface at run time, and data from outside is not checked automatically.',
    'Checking and translating are two separate steps. By default, `tsc` writes JavaScript even if there are type errors. The option `noEmitOnError` prevents this. Tools such as esbuild only remove the types and check nothing.',
  ],
  syntax: [
    {
      title: 'The first annotations',
      level: 'beginner',
      language: 'typescript',
      code: `let title: string = 'CSS';
let price = 499;                        // type number, recognised automatically

function total(price: number, quantity: number): number {
  return price * quantity;
}

interface Course {
  title: string;
  price: number;
  teacher?: string;                     // optional
}
const css: Course = { title: 'CSS', price: 499 };

// @ts-expect-error  Type 'string' is not assignable to type 'number'
price = 'expensive';`,
    },
  ],
  examples: [
    {
      title: 'Errors found before running',
      level: 'beginner',
      language: 'typescript',
      filename: 'first.ts',
      code: `interface Course {
  title: string;
  price: number;
}

function describe(course: Course): string {
  return course.title.toUpperCase() + ': ₹' + course.price;
}
console.log(describe({ title: 'CSS', price: 499 }));

function examplesOfMistakes(course: Course) {
  // @ts-expect-error  Property 'titel' does not exist on type 'Course'
  course.titel;
  // @ts-expect-error  Property 'price' is missing
  describe({ title: 'CSS' });
  // @ts-expect-error  Type 'string' is not assignable to type 'number'
  describe({ title: 'CSS', price: '499' });
}`,
      output: 'CSS: ₹499',
      runnable: true,
      steps: [
        '`Course` describes the shape of an object.',
        '`course: Course` says what the function expects, and `: string` what it returns.',
        'The three mistakes would only show up in JavaScript when the line is executed, perhaps as "undefined" on the page.',
        'The comment `@ts-expect-error` says that the next line must contain an error. It is used here to show mistakes. In real code, correct them instead.',
      ],
    },
    {
      title: 'Structure counts, not the name',
      level: 'intermediate',
      language: 'typescript',
      filename: 'structure.ts',
      code: `interface Named { name: string; }
const greet = (who: Named) => 'Hello ' + who.name;

class Student { constructor(public name: string, public mark: number) {} }
const city = { name: 'Pune', population: 3_100_000 };

console.log(greet(new Student('Asha', 90)));
console.log(greet(city));

// A literal written directly is checked more strictly
// @ts-expect-error  Object literal may only specify known properties
greet({ name: 'Ravi', age: 20 });

// Two types with the same structure are interchangeable, which is sometimes not wanted
type Rupees = number;
type Dollars = number;
const pay = (amount: Rupees) => 'paid ₹' + amount;
const bill: Dollars = 10;
console.log(pay(bill));`,
      output: `Hello Asha
Hello Pune
paid ₹10`,
      runnable: true,
      steps: [
        'Neither `Student` nor `city` mentions `Named`. They fit because they have a `name` of type string.',
        'In Java, you would have to write `implements Named`.',
        'With a literal, an unknown property is usually a mistake, so it is reported.',
        '`Rupees` and `Dollars` are only other names for `number`. TypeScript does not notice the mix-up. "Branded types" solve this.',
      ],
    },
    {
      title: 'Types disappear: checking data from outside',
      level: 'advanced',
      language: 'typescript',
      filename: 'erasure.ts',
      code: `interface User { name: string; age: number; }

// "as" is a promise to the compiler, not a check
const trusted = JSON.parse('{"name": "Asha", "age": "21"}') as User;
console.log(trusted.age + 1);

// A real check at run time
function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' && value !== null &&
    'name' in value && typeof value.name === 'string' &&
    'age' in value && typeof value.age === 'number'
  );
}
for (const text of ['{"name":"Asha","age":21}', '{"name":"Asha","age":"21"}', 'null']) {
  const data: unknown = JSON.parse(text);
  console.log(isUser(data) ? data.age + 1 : 'invalid data');
}

// Interfaces do not exist at run time, classes do
class Course { title = 'CSS'; }
const value: unknown = new Course();
console.log(value instanceof Course);
// "value instanceof User" would be an error: 'User' only refers to a type`,
      output: `211
22
invalid data
invalid data
true`,
      runnable: true,
      steps: [
        'The text contains the age as a string. `as User` silences the compiler, and the calculation gives "211".',
        '`unknown` forces you to check before you use the value.',
        '`value is User` tells the compiler that the type is certain after a positive check.',
        'In projects, libraries such as Zod create the check and the type from one description.',
        'A class remains in the JavaScript code, so `instanceof` works with it.',
      ],
    },
  ],
  lineByLine: [
    { code: 'price: number', note: 'The type stands after the name, with a colon.' },
    { code: 'teacher?: string', note: 'May be missing. The type is then `string | undefined`.' },
    { code: 'JSON.parse(text) as User', note: 'A claim without a check. Use it only if you are sure.' },
    { code: 'value is User', note: 'A type guard: connects a check at run time with the type.' },
  ],
  realWorld: [
    'Angular is written in TypeScript, and Angular projects use it by default.',
    'Most npm packages deliver type descriptions, or they exist in `@types/…`.',
    'Many large JavaScript projects have been changed over gradually, file by file.',
  ],
  mistakes: [
    { mistake: 'Believing that types check the data of an API.', fix: 'Check at the edge of your program at run time.' },
    { mistake: 'Silencing errors with `any` or `as`.', fix: 'Correct the type. An error message is a hint, not an obstacle.' },
    { mistake: 'Writing a type for each variable.', fix: 'Let TypeScript recognise what is obvious.' },
    { mistake: 'Testing only with a tool that removes types.', fix: 'Run `tsc --noEmit` in the build or CI as well.' },
    { mistake: 'Regarding types as a replacement for tests.', fix: 'They find wrong kinds of values, not wrong results.' },
  ],
  bestPractices: [
    'Work in strict mode from the beginning.',
    'Describe parameters and the results of public functions.',
    'Prefer `unknown` to `any`.',
    'Read error messages from the last line: the precise cause is usually there.',
    'Let types describe what is possible, so that invalid states cannot be written.',
  ],
  interview: [
    { level: 'beginner', question: 'What is TypeScript?', answer: 'It is a language based on JavaScript with static types, developed by Microsoft. A compiler checks the types and translates the code into JavaScript. The goal is to find errors early and to give editors better support. All JavaScript features are available.' },
    { level: 'beginner', question: 'Can a browser run TypeScript directly?', answer: 'No. Browsers run JavaScript, so the types must be removed first with `tsc`, esbuild or a framework build. Node.js can remove simple types itself since version 22.18, but it does not check them.' },
    { level: 'intermediate', question: 'What does structural typing mean?', answer: 'A value fits a type if it has the required members with suitable types. Names and origin do not matter. So an object of class `Student` can be passed where `{ name: string }` is expected, without `implements`. Java and C# use nominal typing, where the declared name counts.' },
    { level: 'intermediate', question: 'What is type erasure, and which consequences does it have?', answer: 'All types are removed when translating. Interfaces and type aliases therefore do not exist at run time, `instanceof` works only with classes, and generics know nothing of their type argument. Data from outside must be checked with your own code. The advantage is that types cost nothing at run time.' },
    { level: 'advanced', question: 'Is the type system of TypeScript sound?', answer: 'No, and deliberately so. `any`, assertions with `as`, access to arrays beyond the end and method parameters that are compared loosely can lead to values that do not match their type. The goal is a balance between safety and usefulness for existing JavaScript. Strict options such as `noUncheckedIndexedAccess` and linter rules against `any` reduce the gaps.' },
    { level: 'scenario', question: 'The code compiles without errors, but at run time "cannot read properties of undefined" appears. How can that be?', answer: 'Somewhere, the type does not correspond to reality: an API response was declared with `as`, `any` switched off the check, an index was beyond the end of the array, or `strict` is off. Follow the value back to where it enters the program. Check it there, correct the type, and enable strict options so that the next such place is reported.' },
    { level: 'production', question: 'How would you convince a team to introduce TypeScript, and what does it cost?', answer: 'Show errors from the bug list that types would have prevented, and compare refactoring in both versions. Costs: learning time, a build step, effort for types in existing code, and more complicated configuration. Begin with `checkJs` or new files only, in strict mode, and convert the rest step by step. Measure after a few months. For a tiny script, plain JavaScript with JSDoc may be enough.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Typed shopping list', task: 'Write an interface for a product and a function that adds up the prices.', expected: 'Passing a product without a price is reported by the compiler.' },
    { level: 'intermediate', title: 'Safe settings', task: 'Read settings from JSON text and check them without `as` and `any`.', expected: 'Damaged text and wrong types lead to default values.' },
    { level: 'advanced', title: 'Where types lie', task: 'Find four ways in which a program compiles without errors although a value has the wrong type.', expected: 'For each, a short example and the option or rule that would prevent it.' },
  ],
  quiz: [
    { question: 'What happens to interfaces when the code is compiled?', options: ['They become classes', 'They are removed', 'They become objects', 'They become comments'], answer: 1, explanation: 'Types exist only while checking.' },
    { question: 'When does an object fit an interface?', options: ['If it has the right name', 'If it implements it', 'If it has the required properties', 'If it was created with new'], answer: 2, explanation: 'TypeScript compares the structure.' },
    { question: 'Does "JSON.parse(text) as User" check the data?', options: ['Yes', 'No', 'Only in strict mode', 'Only the names'], answer: 1, explanation: 'It is only a claim to the compiler and leaves no trace in the JavaScript.' },
  ],
  diagrams: ['ts-compilation'],
};
