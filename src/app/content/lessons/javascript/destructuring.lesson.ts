import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'destructuring',
  title: 'Destructuring',
  level: 'beginner',
  minutes: 25,
  summary: 'Taking values out of objects and arrays into variables, with defaults, new names, nested patterns and function parameters.',

  definition: [
    'Destructuring takes values out of an object or array and stores them in variables in one step: `const { name, age } = user;`.',
    'The left side is a pattern that looks like the data. For objects the names count, and for arrays the positions.',
  ],
  why: [
    'Without it, you write `const name = user.name; const age = user.age;` again and again.',
    'In function parameters, it shows at first glance which fields of an object are needed.',
  ],
  internals: [
    'Object patterns read properties by name, so the order does not matter. Missing ones give `undefined`.',
    'Array patterns work with every iterable, such as strings, Maps and Sets, not only arrays.',
    'A default value is used only if the value is `undefined`. `null` stays `null`.',
    'In `{ name: userName }`, the left part is the property and the right part the new variable.',
    'Destructuring `null` or `undefined` throws a TypeError. Nested patterns have the same problem when a level is missing.',
    'The values are copied as in an assignment. Nested objects are still shared with the original.',
  ],
  syntax: [
    {
      title: 'Patterns',
      level: 'beginner',
      language: 'javascript',
      code: `const user = { name: 'Asha', age: 21, address: { city: 'Pune' } };

const { name, age } = user;
const { name: userName } = user;              // new name
const { role = 'student' } = user;            // default
const { role: r = 'student' } = user;         // both
const { address: { city } } = user;           // nested
const { age: _, ...withoutAge } = user;       // the rest as an object

const [first, second] = [10, 20, 30];
const [, , third] = [10, 20, 30];             // skip positions
const [head, ...tail] = [1, 2, 3];

let a = 1, b = 2;
[a, b] = [b, a];                              // swap

function greet({ name, role = 'guest' } = {}) { }   // in parameters`,
    },
  ],
  examples: [
    {
      title: 'Objects and arrays',
      level: 'beginner',
      language: 'javascript',
      filename: 'basic.js',
      code: `const course = { title: 'CSS', price: 999, level: 'beginner' };
const { price, title } = course;
console.log(title, price);

const [day, month, year] = '25-12-2026'.split('-');
console.log(year + '/' + month + '/' + day);

const scores = new Map([['Asha', 95], ['Ravi', 80]]);
for (const [student, score] of scores) {
  console.log(student, score);
}

const { teacher } = course;
console.log(teacher);`,
      output: `CSS 999
2026/12/25
Asha 95
Ravi 80
undefined`,
      runnable: true,
      steps: [
        'For objects, the name decides. The order on the left may differ.',
        'For the array from `split`, the position decides.',
        'Each entry of a Map is a pair, which the loop takes apart.',
        'A property that does not exist gives `undefined`, without an error.',
      ],
    },
    {
      title: 'Defaults and new names for an API response',
      level: 'intermediate',
      language: 'javascript',
      filename: 'response.js',
      code: `const response = {
  user_name: 'asha',
  settings: { theme: null },
  roles: ['editor'],
};

const {
  user_name: userName,
  settings: { theme = 'light', language = 'en' } = {},
  roles: [mainRole = 'reader', secondRole = 'none'] = [],
  lastLogin: { date = 'never' } = {},
} = response;

console.log(userName);
console.log(theme, language);
console.log(mainRole, secondRole);
console.log(date);

try {
  const { address: { city } } = response;
} catch (error) {
  console.log(error.name);
}`,
      output: `asha
null en
editor none
never
TypeError`,
      runnable: true,
      steps: [
        '`user_name` becomes `userName`, which fits the style of your code.',
        '`theme` is `null`, so the default is not used. Only `undefined` triggers it.',
        '`= {}` after a nested pattern catches the case that the whole object is missing.',
        'Without this protection, the last pattern fails, because `address` is `undefined`.',
        'More than two levels become hard to read. Then use several steps.',
      ],
    },
    {
      title: 'Parameters, rest and returning several values',
      level: 'advanced',
      language: 'javascript',
      filename: 'parameters.js',
      code: `function createCourse({ title, price = 0, ...rest } = {}) {
  if (!title) throw new TypeError('title is required');
  return { title, price, extra: Object.keys(rest) };
}
console.log(createCourse({ title: 'HTML', level: 'beginner', hours: 12 }));
try {
  createCourse();
} catch (error) {
  console.log(error.message);
}

// Remove a field without changing the original
const account = { id: 7, email: 'a@example.com', passwordHash: 'x9' };
const { passwordHash, ...publicAccount } = account;
console.log(publicAccount, 'passwordHash' in account);

// Several results
function minMax(numbers) {
  return { min: Math.min(...numbers), max: Math.max(...numbers) };
}
const { min, max } = minMax([4, 9, 2]);
console.log(min, max);

const key = 'title';
const { [key]: value } = { title: 'dynamic' };
console.log(value);

let x = 1, y = 2, z = 3;
[x, y, z] = [z, x, y];
({ length: x } = 'four');
console.log(x, y, z);`,
      output: `{ title: 'HTML', price: 0, extra: [ 'level', 'hours' ] }
title is required
{ id: 7, email: 'a@example.com' } true
2 9
dynamic
4 1 2`,
      runnable: true,
      steps: [
        'The parameter pattern documents the fields. `= {}` makes a call without an argument possible.',
        'The rest object contains everything that was not named.',
        '`publicAccount` is a new object without the hash. The original still has it. For responses, choosing allowed fields is safer than removing forbidden ones.',
        'Returning an object gives each result a name.',
        'A variable in square brackets gives a dynamic key.',
        'An assignment that begins with a brace needs round brackets around it. Otherwise it is read as a block.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const { name: userName } = user;', note: 'Reads `user.name` and stores it in `userName`.' },
    { code: '{ theme = "light" } = {}', note: 'Default for the field, and default for the whole object.' },
    { code: 'const { passwordHash, ...rest } = account;', note: '`rest` holds all other own properties.' },
    { code: '[a, b] = [b, a];', note: 'Swaps without a helper variable. The line before needs a semicolon.' },
  ],
  realWorld: [
    'Imports look similar: `import { Component } from "@angular/core"`. But that is its own syntax, with `as` for new names.',
    'In Express you often see `const { id } = req.params;`.',
    'Promise.all combines well with it: `const [user, orders] = await Promise.all([…])`.',
  ],
  mistakes: [
    { mistake: 'Destructuring something that may be `null`.', fix: 'Use `const { name } = user ?? {}`.' },
    { mistake: 'Reading `{ a: b }` the wrong way round.', fix: 'Property on the left, variable on the right.' },
    { mistake: 'Expecting a default for `null`.', fix: 'Use `??` after destructuring.' },
    { mistake: 'Patterns over three levels.', fix: 'Take it apart in two steps.' },
    { mistake: 'Taking methods that use `this` out of an object.', fix: 'They lose their object. Call them with the dot.' },
  ],
  bestPractices: [
    'Use it when you need two or more fields.',
    'Use an object for several return values, and an array only for obvious pairs.',
    'Give optional parameters defaults in the pattern.',
    'Rename fields at the edge of your program, where data comes in.',
    'Do not take out variables you do not use.',
  ],
  interview: [
    { level: 'beginner', question: 'What is destructuring?', answer: 'It is a syntax for taking values out of objects or arrays into variables. `const { name } = user` reads by property name, and `const [first] = list` reads by position. The source is not changed.' },
    { level: 'beginner', question: 'How do you swap two variables without a third one?', answer: 'With array destructuring: `[a, b] = [b, a]`. The right side is evaluated completely first and creates an array with the old values. Then they are assigned.' },
    { level: 'intermediate', question: 'When does a default value apply in destructuring?', answer: 'Only if the value is `undefined`, which includes missing properties. For `null`, 0 or an empty string the existing value is used. The default expression is evaluated only when it is needed.' },
    { level: 'intermediate', question: 'What does "function f({ a = 1 } = {})" mean?', answer: 'The function expects an object and uses its property `a`, with 1 as the default. The `= {}` at the end is the default for the whole argument. Without it, calling `f()` would try to destructure `undefined` and throw a TypeError.' },
    { level: 'advanced', question: 'Why does array destructuring work with Maps and Sets?', answer: 'It uses the iteration protocol and calls `next()` as often as needed, so any iterable works. If the pattern does not use up the iterator, its `return()` method is called to clean up, which matters for generators. Object destructuring does not use iteration, but normal property access, including inherited properties and getters.' },
    { level: 'scenario', question: 'The code "const { data: { items } } = response" crashes for some users. How do you make it robust?', answer: '`data` is sometimes missing or null, for example in an error response. A default `= {}` helps only for `undefined`, not for `null`. Check the status of the response first, then read in steps: `const items = response.data?.items ?? []`. Better still, validate the response against a schema, and show an error message rather than an empty list if it is wrong.' },
    { level: 'production', question: 'Is removing a password field with rest destructuring a good way to build an API response?', answer: 'It works, but it is fragile: a new sensitive field such as `resetToken` would be sent automatically. Build the response from a list of allowed fields, with a function or a DTO, and select only those fields in the database query. Add a test that compares the exact keys of the response. Rest destructuring is fine for internal objects.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Address label', task: 'Take name, street and city out of a nested object and print a label.', expected: 'A missing street gives "unknown" and no error.' },
    { level: 'intermediate', title: 'Options', task: 'Write a function `connect` with five optional settings in one parameter.', expected: 'It can be called without arguments, and each default can be replaced alone.' },
    { level: 'advanced', title: 'Converter', task: 'Write a function that renames snake_case fields of an API to camelCase, also in nested objects.', expected: 'Arrays and null values are handled, and the input is unchanged.' },
  ],
  quiz: [
    { question: 'What is b after "const { a: b = 5 } = { a: null }"?', options: ['5', 'null', 'undefined', 'An error'], answer: 1, explanation: 'Defaults apply only to undefined.' },
    { question: 'What does "const [, x] = [1, 2, 3]" store in x?', options: ['1', '2', '3', '[2, 3]'], answer: 1, explanation: 'The comma skips the first position.' },
    { question: 'What happens with "const { x } = undefined"?', options: ['x is undefined', 'x is null', 'A TypeError is thrown', 'Nothing'], answer: 2, explanation: 'undefined and null cannot be destructured.' },
  ],
  diagrams: [],
};
