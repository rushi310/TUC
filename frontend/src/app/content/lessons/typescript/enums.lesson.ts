import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'enums',
  title: 'Enums',
  level: 'beginner',
  minutes: 20,
  summary: 'Named sets of values with enum, the difference between numeric and string enums, and why a union of literals is often the better choice.',

  definition: [
    'An enum is a list of named constants: `enum Status { Open, Paid }`. You use them as `Status.Open`.',
    'It is one of the few TypeScript features that create JavaScript code: an object with the names and values.',
  ],
  why: [
    'A name such as `Status.Paid` says more than the number 1.',
    'The compiler accepts only the listed values, so typing mistakes are found.',
  ],
  internals: [
    'Numeric enums count from 0 unless you give values. If someone later inserts a name at the front, all following numbers change. This is dangerous if they are stored in a database.',
    'Numeric enums also create the way back: `Status[0]` is `"Open"`. So `Object.values` returns names and numbers mixed. String enums have no way back.',
    'Enums are compared by name, not by structure. The text "paid" does not fit a string enum, even if its value is the same.',
    'Since TypeScript 5, only numbers that occur in the enum can be assigned directly. A variable of type `number` still fits a numeric enum.',
    '`const enum` is replaced by its values and leaves no object. With tools that translate file by file this causes problems, so it is better avoided.',
    'Since enums create code, they are not allowed with `erasableSyntaxOnly` or when Node.js runs the file directly.',
  ],
  syntax: [
    {
      title: 'Enum and alternatives',
      level: 'beginner',
      language: 'typescript',
      code: `enum Direction { Up, Down, Left, Right }          // 0, 1, 2, 3
enum HttpStatus { Ok = 200, NotFound = 404 }      // your own numbers
enum Role { Admin = 'admin', User = 'user' }      // texts

const role: Role = Role.Admin;

// Alternative 1: union of literals, creates no code
type Level = 'beginner' | 'advanced';

// Alternative 2: object with "as const", if names and a list are needed
const Size = { Small: 's', Large: 'l' } as const;
type Size = (typeof Size)[keyof typeof Size];     // 's' | 'l'
const size: Size = Size.Large;`,
    },
  ],
  examples: [
    {
      title: 'A string enum for an order',
      level: 'beginner',
      language: 'typescript',
      filename: 'order.ts',
      code: `enum OrderStatus {
  Open = 'open',
  Paid = 'paid',
  Shipped = 'shipped',
}

function message(status: OrderStatus): string {
  switch (status) {
    case OrderStatus.Open: return 'Please pay';
    case OrderStatus.Paid: return 'We are packing';
    case OrderStatus.Shipped: return 'On its way';
  }
}

console.log(message(OrderStatus.Paid));
console.log(OrderStatus.Shipped, Object.values(OrderStatus));

// @ts-expect-error  Argument of type '"paid"' is not assignable to parameter of type 'OrderStatus'
message('paid');`,
      output: `We are packing
shipped [ 'open', 'paid', 'shipped' ]`,
      runnable: true,
      steps: [
        'Each name has a text as its value. In logs and databases it remains readable.',
        'The `switch` covers all cases, so no `default` is necessary. If a status is added, the compiler reports the missing return.',
        '`Object.values` gives the list, for example for a selection field.',
        'The text "paid" is refused, although it would be the same value. This is the strict side of enums.',
      ],
    },
    {
      title: 'Traps of numeric enums',
      level: 'intermediate',
      language: 'typescript',
      filename: 'numeric.ts',
      code: `enum Priority { Low, Medium, High }

console.log(Priority.High, Priority[2]);
console.log(Object.keys(Priority).length, Object.values(Priority));

// 0 is falsy
const priority: Priority | undefined = Priority.Low;
console.log(priority ? 'has priority' : 'no priority?!');
console.log(priority !== undefined ? 'has priority' : 'none');

// Every number variable is accepted
const fromDatabase: number = 99;
const strange: Priority = fromDatabase;
console.log(strange, Priority[strange]);

function toPriority(value: unknown): Priority | undefined {
  return typeof value === 'number' && value in Priority ? value : undefined;
}
console.log(toPriority(1), toPriority(99));

// Flags: several options in one number
enum Permission { None = 0, Read = 1 << 0, Write = 1 << 1, Delete = 1 << 2 }
const editor = Permission.Read | Permission.Write;
console.log(editor, (editor & Permission.Write) !== 0, (editor & Permission.Delete) !== 0);`,
      output: `2 High
6 [ 'Low', 'Medium', 'High', 0, 1, 2 ]
no priority?!
has priority
99 undefined
1 undefined
3 true false`,
      runnable: true,
      steps: [
        'The object contains both directions, so there are six keys and not three.',
        '`Priority.Low` is 0 and counts as false. Check for `undefined`.',
        'A variable of type `number` fits without a check, also 99. Data from outside must be checked.',
        'Flags are a sensible use of numeric enums: each option is one bit, and they can be combined.',
      ],
    },
    {
      title: 'A union of literals instead of an enum',
      level: 'advanced',
      language: 'typescript',
      filename: 'union.ts',
      code: `// One source for values, labels and type
const ORDER_STATUS = {
  open: { label: 'Please pay', final: false },
  paid: { label: 'We are packing', final: false },
  shipped: { label: 'On its way', final: true },
} as const;
type OrderStatus = keyof typeof ORDER_STATUS;             // 'open' | 'paid' | 'shipped'

const statuses = Object.keys(ORDER_STATUS) as OrderStatus[];
const isStatus = (value: unknown): value is OrderStatus =>
  typeof value === 'string' && Object.hasOwn(ORDER_STATUS, value);

// JSON from an API fits directly after the check
const order: { status: unknown } = JSON.parse('{"status": "paid"}');
if (isStatus(order.status)) console.log(ORDER_STATUS[order.status].label);
console.log(isStatus('toString'), statuses);

// Allowed steps, checked completely by the compiler
const NEXT: Record<OrderStatus, readonly OrderStatus[]> = {
  open: ['paid'],
  paid: ['shipped'],
  shipped: [],
};
const canChange = (from: OrderStatus, to: OrderStatus) => NEXT[from].includes(to);
console.log(canChange('open', 'paid'), canChange('shipped', 'open'));

// Texts can be written directly, with suggestions from the editor
// @ts-expect-error  Argument of type '"payed"' is not assignable
canChange('open', 'payed');`,
      output: `We are packing
false [ 'open', 'paid', 'shipped' ]
true false`,
      runnable: true,
      steps: [
        'An object with `as const` holds all information at one place, and the type is derived from it.',
        '`isStatus` checks data from outside. `Object.hasOwn` excludes inherited names such as "toString".',
        '`Record<OrderStatus, …>` demands an entry for each status. If one is added, the compiler shows every incomplete table.',
        'In contrast to an enum, simple texts are accepted, and no additional import is necessary.',
      ],
    },
  ],
  lineByLine: [
    { code: "Open = 'open'", note: 'Texts as values are readable and stable.' },
    { code: 'Priority[2]', note: 'The way back from number to name, only with numeric enums.' },
    { code: '(typeof Size)[keyof typeof Size]', note: 'The union of all values of an object.' },
    { code: 'Record<OrderStatus, …>', note: 'Demands an entry for every member.' },
  ],
  realWorld: [
    'Angular uses enums itself, such as `ChangeDetectionStrategy` and `HttpStatusCode`.',
    'Code generators for GraphQL and Prisma offer both: enums or unions.',
    'Many style guides for new projects recommend unions of literals.',
  ],
  mistakes: [
    { mistake: 'Storing automatic numbers in a database.', fix: 'Give fixed values, preferably texts.' },
    { mistake: 'Inserting a new name in the middle of a numeric enum.', fix: 'Add it at the end or give all numbers explicitly.' },
    { mistake: 'Testing with `if (priority)`.', fix: 'Compare with `undefined`.' },
    { mistake: 'Converting with `value as Role` without a check.', fix: 'Write a type guard.' },
    { mistake: '`const enum` in libraries.', fix: 'Use a normal enum or a union.' },
  ],
  bestPractices: [
    'Use a union of literals by default.',
    'If you use enums, then with texts as values.',
    'Do not mix both in one project without a rule.',
    'Use `Record` for labels, so that none is forgotten.',
    'Check values from outside.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an enum in TypeScript?', answer: 'A named set of constants, for example `enum Role { Admin = "admin", User = "user" }`. It makes code more readable and limits a variable to the listed values. It creates a real object in JavaScript, in contrast to most other TypeScript features.' },
    { level: 'beginner', question: 'What is the difference between numeric and string enums?', answer: 'Numeric enums count from 0 automatically and also allow going from the number to the name. String enums need an explicit text for each member and have no way back, but their values are readable in logs and stay the same when the order changes. So string enums are usually preferable.' },
    { level: 'intermediate', question: 'When would you use a union of literals instead of an enum?', answer: 'In most cases. `"open" | "paid"` creates no code, fits JSON data directly, needs no import and works with tools that only remove types. If you also need the list of values at run time, derive the type from an object or array with `as const`. Enums are useful for flags or if a project already uses them.' },
    { level: 'intermediate', question: 'What does a numeric enum look like in the generated JavaScript?', answer: 'It becomes an object that is filled in both directions: `Status[Status["Open"] = 0] = "Open"`. So it contains the names as keys with numbers, and the numbers as keys with names. `Object.keys` therefore returns twice as many entries as you expect. String enums contain only one direction.' },
    { level: 'advanced', question: 'What are the problems with const enum?', answer: 'The compiler inserts the values directly and creates no object. Tools that translate each file alone, such as esbuild or Babel, cannot look up the values of other files. In libraries, the values are fixed in the code of users, so a later change of the library leads to wrong values without a message. `Object.values` is not possible. The saving is negligible today.' },
    { level: 'scenario', question: 'After a release, old orders suddenly have the wrong status. The enum got a new entry at the beginning. What has happened?', answer: 'The numeric enum counted automatically, and the numbers were stored in the database. The new first entry moved all others by one. Immediately restore the old order and give fixed values. Records written after the release have different numbers and must be corrected with the help of their date. In the long run change to texts with a migration, and write a test that fixes the stored values.' },
    { level: 'production', question: 'An API will return additional status values in the future. How do you prepare the TypeScript client?', answer: 'Do not assume that the list is complete. Check the value when receiving it, and map unknown ones to a defined case such as `"unknown"`, which the interface can display neutrally, instead of crashing. Within the app, the type then stays closed, and the compiler checks that all cases are covered. Report unknown values to monitoring. In the API contract, write down that clients must expect new values.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Days of the week', task: 'Write an enum for the days with texts, and a function `isWeekend`.', expected: 'Passing the text "Sunday" directly is reported.' },
    { level: 'intermediate', title: 'Conversion', task: 'Replace a numeric enum by an object with `as const`.', expected: 'Uses such as `Size.Small` still work, and the stored values stay the same.' },
    { level: 'advanced', title: 'State machine', task: 'Describe a traffic light with allowed transitions as types.', expected: 'A forbidden transition such as red to yellow is already reported by the compiler.' },
  ],
  quiz: [
    { question: 'What value does "Down" have in enum D { Up, Down }?', options: ['"Down"', '0', '1', 'undefined'], answer: 2, explanation: 'Numeric enums count from 0.' },
    { question: 'Which of these creates JavaScript code?', options: ['type', 'interface', 'enum', 'A union'], answer: 2, explanation: 'An enum becomes an object. The others are removed.' },
    { question: 'Does the text "admin" fit the type Role with Admin = "admin"?', options: ['Yes', 'No', 'Only with const enum', 'Only in strict mode'], answer: 1, explanation: 'String enums are compared by name. You must write Role.Admin.' },
  ],
  diagrams: [],
};
