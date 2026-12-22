import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'type-coercion',
  title: 'Type Coercion',
  level: 'beginner',
  minutes: 30,
  summary: 'How JavaScript converts between types, which values count as false, and why === and explicit conversion save you from surprises.',

  definition: [
    'Type coercion is the conversion of a value from one type to another. It is explicit when you ask for it, as with `Number("5")`, and implicit when JavaScript does it by itself, as in `"5" * 2`.',
    'A value is falsy if it becomes `false` in a condition. All other values are truthy.',
  ],
  why: [
    'Input from forms, URLs and files is text. Before calculating you must convert it.',
    'Implicit conversion is convenient but follows rules that are easy to forget. Knowing them helps you read existing code and avoid mistakes.',
  ],
  internals: [
    'There are only nine falsy values: `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, `NaN` and, for historical reasons, `document.all`. Empty arrays and objects are truthy, and so is the string `"0"`.',
    'With `+`, if one side is a string after conversion to a primitive, both are joined as text. All other arithmetic operators convert to numbers.',
    '`==` converts if the types differ. `null` and `undefined` are equal to each other and to nothing else. Otherwise both sides usually become numbers. `===` never converts.',
    'Objects are converted to primitives first through `Symbol.toPrimitive`, `valueOf()` or `toString()`. An array becomes its elements joined with commas, so `[1, 2] + ""` is "1,2", and a plain object becomes "[object Object]".',
    '`Number()` converts the whole text, and the empty string becomes 0. `parseInt()` reads from the start until the first unsuitable character.',
  ],
  syntax: [
    {
      title: 'Explicit conversion',
      level: 'beginner',
      language: 'javascript',
      code: `Number('42');            // 42
Number('42px');          // NaN
Number('');              // 0 (careful)
parseInt('42px', 10);    // 42
parseFloat('3.7kg');     // 3.7
+'42';                   // 42, a short form of Number()

String(42);              // '42'
(255).toString(16);      // 'ff'

Boolean('');             // false
!!'text';                // true, a short form of Boolean()

value === null || value === undefined;
value == null;           // the same check in short`,
    },
  ],
  examples: [
    {
      title: 'Form values are text',
      level: 'beginner',
      language: 'javascript',
      filename: 'form.js',
      code: `const price = '100';      // as read from an input field
const shipping = '40';

console.log(price + shipping);
console.log(Number(price) + Number(shipping));
console.log(price - shipping);
console.log('5' * '2', '5' + 2, 5 + +'2');`,
      output: `10040
140
60
10 52 7`,
      runnable: true,
      steps: [
        'Both values are strings, so `+` joins them.',
        'After conversion, the sum is right.',
        'Minus has no meaning for text, so JavaScript converts both to numbers. This hides the mistake in the first line.',
        'Convert once, as soon as you read the value.',
      ],
    },
    {
      title: 'Truthy and falsy values',
      level: 'intermediate',
      language: 'javascript',
      filename: 'truthy.js',
      code: `const values = [0, '', '0', ' ', null, undefined, NaN, [], {}, 'false', -1];

for (const value of values) {
  const shown = typeof value === 'string' ? JSON.stringify(value) : String(JSON.stringify(value) ?? value);
  console.log((Number.isNaN(value) ? 'NaN' : shown).padEnd(10), value ? 'truthy' : 'falsy');
}

function discount(percent) {
  return percent || 10;             // mistake: 0 is falsy
}
console.log(discount(0), discount(undefined));

const fixed = (percent) => percent ?? 10;
console.log(fixed(0), fixed(undefined));`,
      output: `0          falsy
""         falsy
"0"        truthy
" "        truthy
null       falsy
undefined  falsy
NaN        falsy
[]         truthy
{}         truthy
"false"    truthy
-1         truthy
10 10
0 10`,
      runnable: true,
      steps: [
        'The string "0" and a string with one space are not empty, so they are truthy.',
        'An empty array is an object, so it is truthy. Check `list.length > 0` instead.',
        'In `discount`, the valid value 0 is replaced by 10, because `||` reacts to every falsy value.',
        '`??` replaces only `null` and `undefined`, so 0 is kept.',
      ],
    },
    {
      title: 'The rules of == and a strict converter',
      level: 'advanced',
      language: 'javascript',
      filename: 'equality.js',
      code: `const pairs = [[0, ''], [0, '0'], ['', '0'], [null, undefined], [null, 0], [[], ''], [[2], 2], [NaN, NaN]];
for (const [a, b] of pairs) {
  console.log(JSON.stringify(a) ?? 'undefined', '==', JSON.stringify(b) ?? 'undefined', '→', a == b);
}

function toNumber(text) {
  const value = typeof text === 'string' ? text.trim() : text;
  if (value === '' || value === null || typeof value === 'boolean') return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}
console.log(['42', ' 3.5 ', '', '12px', null, '1e3', 'Infinity'].map(toNumber).map(String).join(', '));`,
      output: `0 == "" → true
0 == "0" → true
"" == "0" → false
null == undefined → true
null == 0 → false
[] == "" → true
[2] == 2 → true
null == null → false
42, 3.5, undefined, undefined, undefined, 1000, undefined`,
      runnable: true,
      steps: [
        '0 equals both `""` and `"0"`, but these two are not equal to each other. So `==` is not even consistent.',
        '`null` equals only `undefined`, not 0.',
        'Arrays are first turned into text: `[2]` becomes "2" and then 2.',
        'The eighth line is NaN compared with NaN. `JSON.stringify` writes NaN as `null`, which is a conversion trap of its own.',
        '`toNumber` accepts only real, finite numbers and returns `undefined` for everything else. The caller can then show a message.',
      ],
    },
  ],
  lineByLine: [
    { code: "parseInt('42px', 10)", note: 'The second argument is the number base. Always give it.' },
    { code: '!!value', note: 'The first `!` converts and negates, and the second negates again.' },
    { code: 'value == null', note: 'The one use of `==` that many style guides allow. It covers null and undefined.' },
    { code: 'percent ?? 10', note: 'Uses the default only for null and undefined.' },
  ],
  realWorld: [
    'In Express, `req.query.page` is a string. `page + 1` gives "21" for page 2 and breaks pagination.',
    'Validation libraries such as Zod offer conversion with clear rules, for example `z.coerce.number()`.',
    'Form libraries differ: Angular gives a number for `type="number"`, while the plain DOM property `value` is always a string.',
  ],
  mistakes: [
    { mistake: 'Using `==` by habit.', fix: 'Use `===`. The ESLint rule `eqeqeq` helps.' },
    { mistake: 'Checking an empty array with `if (!list)`.', fix: 'Use `list.length === 0`.' },
    { mistake: 'Setting defaults with `||` where 0 or "" is allowed.', fix: 'Use `??`.' },
    { mistake: 'Treating `Number("")` as an error value.', fix: 'It is 0. Check for an empty string first.' },
    { mistake: '`["1", "2", "3"].map(parseInt)`.', fix: 'The index is passed as the base, giving 1, NaN, NaN. Use `.map(Number)`.' },
  ],
  bestPractices: [
    'Convert at the edge of your program, and work with correct types inside.',
    'Prefer `Number()` and `String()` to short tricks.',
    'Check the result with `Number.isFinite`.',
    'Write conditions that say what you mean: `count > 0`.',
    'Let TypeScript with strict settings warn you.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between == and ===?', answer: '`===` is true only if type and value are equal. `==` converts the values if the types differ, with rules that are hard to remember, so `0 == ""` is true. Use `===`. A common exception is `x == null`, which checks for null and undefined together.' },
    { level: 'beginner', question: 'Which values are falsy?', answer: '`false`, `0`, `-0`, `0n`, the empty string, `null`, `undefined` and `NaN`. Everything else is truthy, including `"0"`, `"false"`, empty arrays and empty objects.' },
    { level: 'intermediate', question: 'Why is "5" + 3 equal to "53", but "5" - 3 equal to 2?', answer: 'The plus operator has two meanings. If one operand is a string, it joins text. Minus exists only for numbers, so both operands are converted. Convert input explicitly with `Number()` before calculating.' },
    { level: 'intermediate', question: 'What is the difference between Number() and parseInt()?', answer: '`Number()` converts the complete value and returns NaN if something does not fit, and 0 for an empty string. `parseInt()` reads as many digits as possible from the start and ignores the rest, so "42px" gives 42. It also cuts off decimals and takes a number base.' },
    { level: 'advanced', question: 'Why is [] == ![] true?', answer: '`![]` is evaluated first. An array is truthy, so the result is `false`. Then `[] == false` is compared: the boolean becomes 0, and the array becomes the empty string and then 0. 0 equals 0, so the result is true. It shows why you should avoid `==` with mixed types.' },
    { level: 'scenario', question: 'A shop accepts a quantity of 0, but the order always contains 1. Where do you look?', answer: 'Look for a default with `||`, such as `const quantity = input || 1`. Because 0 is falsy, it is replaced. Use `??` or check the value explicitly. Also check whether an empty field was turned into 0 by `Number("")`. Add tests for 0, an empty field and text.' },
    { level: 'production', question: 'How do you make sure an API never works with wrongly typed input?', answer: 'Validate body, query and path parameters at the boundary with a schema, before any business logic. Decide for each field whether conversion is allowed: yes for numbers in the query, usually no for JSON bodies. Reject unknown or repeated fields, because `?id=1&id=2` becomes an array in Express. Return 400 with clear details, derive the TypeScript types from the schema, and test with strings, arrays and null.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Safe sum', task: 'Write a function that adds two values from text fields and reports invalid input.', expected: '"12" and " 3 " give 15, and "" or "abc" give a message.' },
    { level: 'intermediate', title: 'Coercion quiz', task: 'Write ten expressions with mixed types, predict the results and check them.', expected: 'You can give the rule for each result.' },
    { level: 'advanced', title: 'Query parser', task: 'Convert query parameters to the types given in a small schema (number, boolean, list).', expected: 'Invalid values are collected in an error list and are never passed on.' },
  ],
  quiz: [
    { question: 'Which value is truthy?', options: ['0', '""', '"0"', 'NaN'], answer: 2, explanation: 'It is a string with one character, so it is not empty.' },
    { question: 'What is "3" * "4"?', options: ['"34"', '12', 'NaN', 'An error'], answer: 1, explanation: 'Multiplication converts both strings to numbers.' },
    { question: 'Which operator replaces only null and undefined by a default?', options: ['||', '&&', '??', '=='], answer: 2, explanation: '|| reacts to every falsy value, including 0 and "".' },
  ],
  diagrams: [],
};
