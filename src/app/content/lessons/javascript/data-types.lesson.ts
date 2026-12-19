import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'data-types',
  title: 'Data Types',
  level: 'beginner',
  minutes: 35,
  summary: 'The seven primitive types and objects, how typeof reports them, number limits, and why copying an object does not copy its content.',

  definition: [
    'A data type describes what kind of value something is and what you can do with it. JavaScript has seven primitive types: string, number, bigint, boolean, undefined, null and symbol.',
    'Everything else is an object: arrays, functions, dates, maps and the objects you create yourself.',
  ],
  why: [
    'The same operator does different things for different types. `1 + 2` is 3, but `"1" + 2` is "12".',
    'Many bugs come from unexpected types, for example a number that arrives from a form as text.',
  ],
  internals: [
    'JavaScript is dynamically typed. The value has a type, not the variable, so one variable can hold different types over time.',
    'Primitives cannot be changed. `text.toUpperCase()` returns a new string and leaves the old one as it is.',
    'A variable that holds an object really holds a reference to it. Assigning it to another variable copies the reference, so both names lead to the same object. `===` compares references for objects.',
    'All numbers are 64-bit floating-point values (IEEE 754). Integers are exact up to 2⁵³ − 1 (`Number.MAX_SAFE_INTEGER`). Decimal fractions such as 0.1 can only be stored approximately.',
    '`NaN` ("not a number") is the result of failed calculations. It is of type number and is not equal to itself.',
    '`typeof null` is "object". This is a mistake from the first version that can no longer be corrected without breaking websites.',
  ],
  syntax: [
    {
      title: 'All types at a glance',
      level: 'beginner',
      language: 'javascript',
      code: `const title = 'CSS';                 // string
const price = 499.5;                 // number (there is no separate integer type)
const big = 9007199254740993n;       // bigint, with n at the end
const active = true;                 // boolean
let later;                           // undefined: no value yet
const nothing = null;                // null: deliberately empty
const id = Symbol('id');             // symbol: a unique key

const user = { name: 'Asha' };       // object
const list = [1, 2, 3];              // array (an object)
const greet = () => 'Hi';            // function (an object that can be called)

typeof title;                        // 'string'
Array.isArray(list);                 // true
Number.isNaN(price);                 // false`,
    },
  ],
  examples: [
    {
      title: 'What typeof returns',
      level: 'beginner',
      language: 'javascript',
      filename: 'typeof.js',
      code: `const values = ['text', 42, 10n, true, undefined, null, Symbol('s'), { a: 1 }, [1, 2], () => {}];

for (const value of values) {
  console.log(typeof value);
}
console.log('array check:', Array.isArray([1, 2]));
console.log('null check:', null === null);`,
      output: `string
number
bigint
boolean
undefined
object
symbol
object
object
function
array check: true
null check: true`,
      runnable: true,
      steps: [
        'The first five and the symbol are reported as expected.',
        '`null` gives "object", the old mistake. Check it with `=== null`.',
        'An array also gives "object". Use `Array.isArray()`.',
        'Functions have their own answer, although they are objects too.',
      ],
    },
    {
      title: 'Copying primitives and objects',
      level: 'intermediate',
      language: 'javascript',
      filename: 'reference.js',
      code: `let a = 5;
let b = a;
b = 10;
console.log(a, b);

const first = { name: 'Asha' };
const second = first;
second.name = 'Ravi';
console.log(first.name);

console.log({ x: 1 } === { x: 1 });
console.log(first === second);

function rename(user) {
  user.name = 'Meera';        // changes the shared object
  user = { name: 'New' };     // only changes the local variable
}
rename(first);
console.log(first.name);`,
      output: `5 10
Ravi
false
true
Meera`,
      runnable: true,
      steps: [
        'Numbers are copied. Changing `b` does not affect `a`.',
        '`second` refers to the same object as `first`, so the change is visible through both names.',
        'Two separate objects are never equal with `===`, even with the same content.',
        'A function receives a copy of the reference. It can change the object, but it cannot make the outer variable point to another one.',
      ],
    },
    {
      title: 'Number limits and money',
      level: 'advanced',
      language: 'javascript',
      filename: 'numbers.js',
      code: `console.log(0.1 + 0.2);
console.log(0.1 + 0.2 === 0.3);
console.log(Math.abs(0.1 + 0.2 - 0.3) < Number.EPSILON);

console.log(Number.MAX_SAFE_INTEGER);
console.log(9007199254740992 + 1);
console.log(9007199254740992n + 1n);

console.log(NaN === NaN, Number.isNaN(NaN), Object.is(NaN, NaN));
console.log(1 / 0, typeof NaN);

// Money: calculate in the smallest unit
const pricesInPaise = [1999, 2999, 5];
const total = pricesInPaise.reduce((sum, p) => sum + p, 0);
console.log((total / 100).toFixed(2));`,
      output: `0.30000000000000004
false
true
9007199254740991
9007199254740992
9007199254740993n
false true true
Infinity number
50.03`,
      runnable: true,
      steps: [
        '0.1 and 0.2 have no exact binary form, so the sum is slightly off.',
        'Compare results of calculations with a small tolerance, chosen to suit the size of the numbers.',
        'Beyond the safe limit, whole numbers are lost: adding 1 changes nothing.',
        '`bigint` is exact for any size, but cannot be mixed with `number` in one calculation.',
        'Amounts of money are stored as whole paise or cents and divided only for display.',
      ],
    },
  ],
  lineByLine: [
    { code: 'typeof value', note: 'Returns a string in lower case.' },
    { code: 'value === null', note: 'The right check for null.' },
    { code: 'Number.isNaN(x)', note: 'True only for NaN. The older global `isNaN()` converts its argument first and misleads.' },
    { code: '10n', note: 'A bigint. `10n + 1` throws a TypeError, and `10n + 1n` works.' },
  ],
  realWorld: [
    'Database ids with 64 bits, such as in some SQL systems, can exceed the safe integer range. APIs therefore send them as strings.',
    'Everything that comes from a form field or a URL is a string and must be converted.',
    'Angular signals and React compare references to notice a change. If you change an object in place, they notice nothing.',
  ],
  mistakes: [
    { mistake: 'Checking for an object with `typeof x === "object"` only.', fix: 'Also exclude null: `x !== null && typeof x === "object"`.' },
    { mistake: 'Comparing with `=== NaN`.', fix: 'Use `Number.isNaN()`.' },
    { mistake: 'Comparing objects or arrays with `===`.', fix: 'Compare the fields, or use a function for deep equality.' },
    { mistake: 'Calculating money with decimal fractions.', fix: 'Use whole numbers in the smallest unit, or a decimal library.' },
    { mistake: 'Using `undefined` as a deliberate "empty" value.', fix: 'Use `null` for that, so the two meanings stay different.' },
  ],
  bestPractices: [
    'Convert outside data to the right type as soon as it arrives.',
    'Do not change the type of a variable.',
    'Use TypeScript in larger projects.',
    'Create copies instead of changing shared objects.',
    'Use `Number.isInteger` and `Number.isSafeInteger` to check numbers.',
  ],
  interview: [
    { level: 'beginner', question: 'Which data types does JavaScript have?', answer: 'Seven primitives: string, number, bigint, boolean, undefined, null and symbol. Everything else is an object, including arrays, functions and dates. Primitives are compared by value, objects by reference.' },
    { level: 'beginner', question: 'What is the difference between null and undefined?', answer: '`undefined` means that no value has been given: a variable without a value, a missing property or argument, or a function without `return`. `null` is set by the programmer to say "deliberately empty". `typeof` returns "undefined" and "object". `null == undefined` is true, and `===` gives false.' },
    { level: 'intermediate', question: 'Does JavaScript pass objects by reference?', answer: 'It always passes by value, but for objects that value is a reference. The function can therefore change the object\'s content, and the caller sees it. If it assigns a new object to the parameter, the caller\'s variable does not change. Some call this "pass by sharing".' },
    { level: 'intermediate', question: 'Why is 0.1 + 0.2 not equal to 0.3?', answer: 'Numbers are stored in binary floating point, where 0.1 and 0.2 are infinite fractions and must be rounded. The sum contains that tiny error. Compare with a tolerance, or calculate with whole numbers, such as cents. This is not special to JavaScript; Java\'s `double` behaves the same way.' },
    { level: 'advanced', question: 'What is the difference between ===, Object.is() and SameValueZero?', answer: '`===` says that NaN is not equal to itself and that 0 equals −0. `Object.is()` treats NaN as equal to itself and distinguishes 0 from −0. SameValueZero, used by `includes`, `Set` and `Map`, treats NaN as equal and 0 and −0 as the same. So `[NaN].includes(NaN)` is true, while `[NaN].indexOf(NaN)` is −1.' },
    { level: 'scenario', question: 'Customers see wrong order numbers: the last digits differ from the database. What could be the reason?', answer: 'The numbers are probably larger than 2⁵³ − 1. When `JSON.parse` turns them into a JavaScript number, they are rounded. Compare the raw response in the Network panel with the parsed value. Send such ids as strings from the API, and treat them as strings in the front end, since you never calculate with them.' },
    { level: 'production', question: 'How do you handle money amounts across front end, API and database?', answer: 'Use whole numbers in the smallest unit together with a currency code, or decimal strings, and define this in the API contract. In the database use an exact type, such as `DECIMAL` or an integer. Calculate taxes and rounding in one place on the server, with a fixed rule. The front end only formats with `Intl.NumberFormat`. Test edge cases such as splitting 100 into three parts.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Type reporter', task: 'Write a function that returns "null", "array" or the result of `typeof`.', expected: 'It is right for at least ten different values.' },
    { level: 'intermediate', title: 'Find the shared object', task: 'Write an example in which two lists share an object by accident, and repair it.', expected: 'After the repair, a change in one list does not affect the other.' },
    { level: 'advanced', title: 'Deep equality', task: 'Write `isEqual(a, b)` for primitives, arrays and plain objects.', expected: 'It handles NaN, null, different key order and nested values.' },
  ],
  quiz: [
    { question: 'What is typeof null?', options: ['"null"', '"undefined"', '"object"', '"boolean"'], answer: 2, explanation: 'It is a historical mistake that was kept for compatibility.' },
    { question: 'What is [1] === [1]?', options: ['true', 'false', 'undefined', 'An error'], answer: 1, explanation: 'They are two different objects, and === compares references.' },
    { question: 'Which value is not a primitive?', options: ['10n', '"a"', 'undefined', '[1]'], answer: 3, explanation: 'Arrays are objects, so variables hold a reference to them.' },
  ],
  diagrams: [],
};
