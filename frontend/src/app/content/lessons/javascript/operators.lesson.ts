import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'operators',
  title: 'Operators',
  level: 'beginner',
  minutes: 30,
  summary: 'Calculating, comparing and combining values, what && and || really return, and the order in which operators are evaluated.',

  definition: [
    'An operator takes one or more values, called operands, and produces a result. In `a + b`, the plus is the operator.',
    'Operators are grouped by purpose: arithmetic, assignment, comparison and logic.',
  ],
  why: [
    'Every calculation and every decision uses operators.',
    'Some behave differently from what you learned in mathematics. `%` keeps the sign, `&&` returns one of its operands, and `++` has two forms.',
  ],
  internals: [
    'Precedence decides which operator binds more tightly: `2 + 3 * 4` is 14. With equal precedence, associativity decides. Most operators work from left to right, while assignment and `**` work from right to left.',
    'Precedence only groups. Operands are always evaluated from left to right.',
    '`&&` returns the first falsy operand, or else the last one. `||` returns the first truthy operand, or else the last one. The right side is not evaluated if the result is already certain. This is called short-circuit evaluation.',
    '`%` is the remainder of a division and takes the sign of the left operand: `-7 % 3` is -1.',
    'Strings are compared character by character using their code units. So "10" < "9" is true, and capital letters come before small ones.',
    'Bitwise operators (`&`, `|`, `^`, `~`, `<<`, `>>`) convert numbers to 32-bit integers.',
  ],
  syntax: [
    {
      title: 'Overview',
      level: 'beginner',
      language: 'javascript',
      code: `7 + 2;  7 - 2;  7 * 2;  7 / 2;    // 9, 5, 14, 3.5
7 % 2;                             // 1, the remainder
2 ** 10;                           // 1024, power

let n = 5;
n += 3;                            // n = n + 3
n++;                               // add 1

5 > 3;  5 >= 5;  5 === 5;  5 !== 4;   // all true

true && false;                     // and
true || false;                     // or
!true;                             // not

const label = n > 5 ? 'many' : 'few';   // conditional operator
const size = null ?? 'M';               // default for null and undefined`,
    },
  ],
  examples: [
    {
      title: 'Minutes into hours, and even numbers',
      level: 'beginner',
      language: 'javascript',
      filename: 'time.js',
      code: `const minutes = 135;
const hours = Math.floor(minutes / 60);
const rest = minutes % 60;
console.log(hours + ' h ' + rest + ' min');

console.log('8 is even:', 8 % 2 === 0);

let count = 5;
console.log(count++, count);
console.log(++count, count);`,
      output: `2 h 15 min
8 is even: true
5 6
7 7`,
      runnable: true,
      steps: [
        '135 / 60 is 2.25, and `Math.floor` rounds down to 2.',
        '`%` gives what is left over: 135 − 120 = 15.',
        'A number is even if dividing by 2 leaves nothing.',
        '`count++` returns the old value and then adds 1. `++count` adds first and returns the new value.',
        'Use `count += 1` on a line of its own to avoid confusion.',
      ],
    },
    {
      title: 'What && and || return',
      level: 'intermediate',
      language: 'javascript',
      filename: 'logic.js',
      code: `const log = (text, result) => {
  console.log('  evaluated:', text);
  return result;
};

console.log(log('a', 0) && log('b', 'yes'));
console.log(log('c', '') || log('d', 'default'));
console.log('x' && 'y', '|', null || undefined || 'z');

const user = { name: 'Asha', isAdmin: false };
console.log(user && user.name);

// Mixed logic needs brackets
const age = 16, hasTicket = true, isStaff = true;
console.log(age >= 18 && hasTicket || isStaff);
console.log(age >= 18 && (hasTicket || isStaff));`,
      output: `  evaluated: a
0
  evaluated: c
  evaluated: d
default
y | z
Asha
true
false`,
      runnable: true,
      steps: [
        '`a` returns 0, which is falsy. `&&` stops there and returns 0. `b` is never evaluated.',
        '`c` returns an empty string, so `||` continues and returns the value of `d`.',
        'The results are the operands themselves, not `true` or `false`.',
        '`user && user.name` protected against a missing user before `user?.name` existed.',
        '`&&` binds more tightly than `||`, so the last two lines have different results. Always write brackets.',
      ],
    },
    {
      title: 'Remainders, rounding and bit flags',
      level: 'advanced',
      language: 'javascript',
      filename: 'advanced.js',
      code: `const mod = (a, n) => ((a % n) + n) % n;      // never negative for n > 0
const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

console.log(-1 % 7, '→', days[-1 % 7]);
console.log(mod(-1, 7), '→', days[mod(-1, 7)]);

console.log(2 ** 3 ** 2, (2 ** 3) ** 2);
console.log('10' < '9', 10 < 9, 'Zoe' < 'asha');

// Permissions as bits
const READ = 1 << 0, WRITE = 1 << 1, DELETE = 1 << 2;
let rights = READ | WRITE;
console.log('rights:', rights, '| may delete:', (rights & DELETE) !== 0);
rights |= DELETE;
rights &= ~WRITE;
console.log('rights:', rights.toString(2).padStart(3, '0'));

console.log(3 > 2 > 1);`,
      output: `-1 → undefined
6 → Sat
512 64
true false true
rights: 3 | may delete: false
rights: 101
false`,
      runnable: true,
      steps: [
        'The remainder of −1 is −1, and no day has that index. `mod` always returns 0 to 6.',
        '`**` works from right to left: 2 to the power of 9 is 512.',
        'Text is compared character by character: "1" comes before "9", and "Z" before "a". For names use `localeCompare`.',
        'Each permission is one bit. `|` adds, `&` tests, and `& ~` removes.',
        '`3 > 2 > 1` is evaluated as `true > 1`, which is `1 > 1` and therefore false. Write `3 > 2 && 2 > 1`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'minutes % 60', note: 'The remainder. Useful for cycles, even numbers and time.' },
    { code: 'age >= 18 && (hasTicket || isStaff)', note: 'The brackets make the meaning clear.' },
    { code: 'n ??= 10', note: 'Assigns only if `n` is null or undefined. `||=` and `&&=` exist too.' },
    { code: '((a % n) + n) % n', note: 'The mathematical modulo for negative numbers.' },
  ],
  realWorld: [
    'Short-circuit evaluation protects expensive calls: `isCached || await load()`.',
    'Unix file rights such as 755 and many game or graphics programs use bit flags.',
    'Carousels use modulo to move from the last picture to the first.',
  ],
  mistakes: [
    { mistake: 'Using `=` instead of `===` in a condition.', fix: '`if (x = 5)` assigns and is always true. ESLint reports it.' },
    { mistake: 'Mixing `&&` and `||` without brackets.', fix: 'Add them. With `??`, mixing without brackets is even a syntax error.' },
    { mistake: 'Writing `if (status === "a" || "b")`.', fix: 'The second part is always truthy. Write `["a", "b"].includes(status)`.' },
    { mistake: 'Expecting `%` to be positive.', fix: 'Use a `mod` function for negative numbers.' },
    { mistake: 'Chaining comparisons as in mathematics.', fix: 'Write `0 < x && x < 10`.' },
  ],
  bestPractices: [
    'Use brackets wherever a reader might hesitate.',
    'Give long conditions a name: `const canBuy = …`.',
    'Do not nest conditional operators.',
    'Avoid `++` inside larger expressions.',
    'Use bit operations only if they bring a clear benefit.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the % operator do?', answer: 'It returns the remainder of a division. `7 % 3` is 1. It is used to test for even numbers, to split units such as minutes and hours, and for cycles. With a negative left operand the result is negative.' },
    { level: 'beginner', question: 'How do i++ and ++i differ in JavaScript expressions?', answer: 'Both increase the variable by 1. `i++` returns the value before the increase, and `++i` the value after it. On a line of its own there is no difference.' },
    { level: 'intermediate', question: 'What do && and || return?', answer: 'One of their operands, not necessarily a boolean. `&&` returns the first falsy operand or the last one. `||` returns the first truthy operand or the last one. Evaluation stops as soon as the result is certain, so the right side may never run.' },
    { level: 'intermediate', question: 'What is the difference between || and ?? for default values?', answer: '`||` uses the default for every falsy value, including 0, "" and false. `??` uses it only for null and undefined. For settings where 0 or an empty string is valid, `??` is right. The two cannot be mixed without brackets.' },
    { level: 'advanced', question: 'Why is 2 ** 3 ** 2 equal to 512 and not 64?', answer: 'The power operator is right-associative, so it is read as `2 ** (3 ** 2)`, which is 2⁹ = 512. Most other arithmetic operators are left-associative. A negative base also needs brackets: `-2 ** 2` is a syntax error, because the meaning would be unclear.' },
    { level: 'scenario', question: 'The condition if (role === "admin" || "editor") lets everyone in. Why?', answer: 'It is read as `(role === "admin") || "editor"`. The string "editor" is truthy, so the condition is always true. Write `role === "admin" || role === "editor"` or `["admin", "editor"].includes(role)`. TypeScript and ESLint can report constant conditions. Because this is an access check, add a test for a normal user as well.' },
    { level: 'production', question: 'How do you keep complex business conditions readable and correct?', answer: 'Give each part a name, or move the rule into a small pure function such as `canRefund(order, today)`. Use early returns instead of one long expression. Test every rule with a table of cases, including the limits. If rules change often, describe them as data or use one place for them on the server. Log the reason for a refusal, so that support can explain it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Seconds', task: 'Convert 98765 seconds into days, hours, minutes and seconds.', expected: '1 day, 3 hours, 26 minutes and 5 seconds.' },
    { level: 'intermediate', title: 'Entry rules', task: 'Write a function for a cinema: age, ticket and accompanying adult decide about entry.', expected: 'A table with at least eight tested cases.' },
    { level: 'advanced', title: 'Permission set', task: 'Create functions to add, remove, test and list rights stored in one number.', expected: 'Tests cover several rights at once and an empty set.' },
  ],
  quiz: [
    { question: 'What is "a" && 0 && "b"?', options: ['"a"', '0', '"b"', 'false'], answer: 1, explanation: '&& returns the first falsy operand.' },
    { question: 'What is 5 + 3 * 2 ** 2?', options: ['17', '32', '64', '41'], answer: 0, explanation: 'Power first (4), then multiplication (12), then addition.' },
    { question: 'What is -5 % 3?', options: ['1', '2', '-2', '-1'], answer: 2, explanation: 'The remainder takes the sign of the left operand: -5 = -1 × 3 + -2.' },
  ],
  diagrams: [],
};
