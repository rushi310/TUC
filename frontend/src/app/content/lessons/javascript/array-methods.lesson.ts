import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'array-methods',
  title: 'Array Methods',
  level: 'beginner',
  minutes: 40,
  summary: 'Transforming, selecting and summarising lists with map, filter, reduce and their relatives, and knowing when a loop is clearer.',

  definition: [
    'Array methods such as `map`, `filter` and `reduce` take a function and apply it to the items of an array.',
    '`map` changes every item, `filter` keeps some of them, and `reduce` combines all into one result.',
  ],
  why: [
    'The name tells the reader what happens. With a loop, you must read the whole body to find out.',
    'They return new arrays and leave the original alone, so steps can be joined in a chain.',
  ],
  internals: [
    'The callback receives the item, its index and the array. Extra parameters can be left out.',
    '`map` always returns an array of the same length. `filter` returns the same items, not copies.',
    '`reduce` keeps an accumulator. Each call returns the next value. Without a starting value the first item is used, and an empty array then throws an error.',
    '`find`, `findIndex`, `some` and `every` stop as soon as the answer is certain. `map`, `filter`, `reduce` and `forEach` always go through all items.',
    '`every` on an empty array is true, and `some` is false.',
    'Each method in a chain goes through the list once and creates an array. For normal sizes this does not matter. Iterator helpers (`values().filter().map()`) work item by item, without arrays in between.',
  ],
  syntax: [
    {
      title: 'The most important methods',
      level: 'beginner',
      language: 'javascript',
      code: `const n = [1, 2, 3, 4];

n.map((x) => x * 2);                 // [2, 4, 6, 8]
n.filter((x) => x % 2 === 0);        // [2, 4]
n.reduce((sum, x) => sum + x, 0);    // 10

n.find((x) => x > 2);                // 3, or undefined
n.findIndex((x) => x > 2);           // 2, or -1
n.findLast((x) => x < 4);            // 3
n.some((x) => x > 3);                // true: at least one
n.every((x) => x > 0);               // true: all

[[1, 2], [3]].flat();                // [1, 2, 3]
['a b', 'c'].flatMap((s) => s.split(' '));   // ['a', 'b', 'c']

Object.groupBy(n, (x) => (x % 2 ? 'odd' : 'even'));   // { odd: [1, 3], even: [2, 4] }
n.forEach((x) => console.log(x));    // only for side effects`,
    },
  ],
  examples: [
    {
      title: 'map, filter and reduce',
      level: 'beginner',
      language: 'javascript',
      filename: 'cart.js',
      code: `const cart = [
  { name: 'Pen', price: 10, quantity: 5 },
  { name: 'Book', price: 250, quantity: 2 },
  { name: 'Bag', price: 900, quantity: 0 },
];

const names = cart.map((item) => item.name);
console.log(names);

const ordered = cart.filter((item) => item.quantity > 0);
console.log(ordered.length);

const total = ordered.reduce((sum, item) => sum + item.price * item.quantity, 0);
console.log('Total:', total);`,
      output: `[ 'Pen', 'Book', 'Bag' ]
2
Total: 550`,
      runnable: true,
      steps: [
        '`map` takes the name out of each object.',
        '`filter` keeps items for which the function returns a truthy value.',
        '`reduce` starts with 0. After the first item the sum is 50, and after the second it is 550.',
        '`cart` itself has not changed.',
      ],
    },
    {
      title: 'Searching, testing and flattening',
      level: 'intermediate',
      language: 'javascript',
      filename: 'search.js',
      code: `const courses = [
  { id: 1, title: 'HTML', tags: ['web', 'basics'], free: true },
  { id: 2, title: 'CSS', tags: ['web', 'design'], free: false },
  { id: 3, title: 'Java', tags: ['backend'], free: false },
];

let calls = 0;
const found = courses.find((c) => {
  calls++;
  return c.id === 2;
});
console.log(found.title, 'after', calls, 'calls');
console.log(courses.find((c) => c.id === 99));

console.log(courses.some((c) => c.free), courses.every((c) => c.free));
console.log([].some(Boolean), [].every(Boolean));

const tags = [...new Set(courses.flatMap((c) => c.tags))];
console.log(tags);

const titles = courses
  .filter((c) => !c.free)
  .map((c) => c.title.toUpperCase())
  .toSorted();
console.log(titles);`,
      output: `CSS after 2 calls
undefined
true false
false true
[ 'web', 'basics', 'design', 'backend' ]
[ 'CSS', 'JAVA' ]`,
      runnable: true,
      steps: [
        '`find` stops at the first match, so the third course is never tested.',
        'If nothing is found, the result is `undefined`. Handle this case before you use properties.',
        'For an empty list, `every` is true, because there is no counterexample.',
        '`flatMap` collects the tags of all courses in one flat list, and the `Set` removes duplicates.',
        'The chain reads like a sentence: keep paid ones, take the title, sort.',
      ],
    },
    {
      title: 'Grouping and choosing the right tool',
      level: 'advanced',
      language: 'javascript',
      filename: 'group.js',
      code: `const orders = [
  { city: 'Pune', total: 500 },
  { city: 'Delhi', total: 300 },
  { city: 'Pune', total: 200 },
];

const byCity = Object.groupBy(orders, (o) => o.city);
console.log(Object.keys(byCity), byCity.Pune.length);

const totals = orders.reduce((map, { city, total }) => map.set(city, (map.get(city) ?? 0) + total), new Map());
console.log(totals);

// The same with a loop, often easier to read
const stats = {};
for (const { city, total } of orders) {
  stats[city] ??= { count: 0, sum: 0 };
  stats[city].count++;
  stats[city].sum += total;
}
console.log(stats);

// Slow: copies the object for every item
// orders.reduce((acc, o) => ({ ...acc, [o.city]: … }), {})

let visited = 0;
const firstTwo = Iterator.from([5, 12, 8, 20, 30])
  .filter((x) => { visited++; return x > 6; })
  .take(2)
  .toArray();
console.log(firstTwo, 'visited', visited);

console.log(['1', '2', '3'].map(Number), ['1', '2', '3'].map(parseInt));
try {
  [].reduce((a, b) => a + b);
} catch (error) {
  console.log(error.message);
}`,
      output: `[ 'Pune', 'Delhi' ] 2
Map(2) { 'Pune' => 700, 'Delhi' => 300 }
{ Pune: { count: 2, sum: 700 }, Delhi: { count: 1, sum: 300 } }
[ 12, 8 ] visited 3
[ 1, 2, 3 ] [ 1, NaN, NaN ]
Reduce of empty array with no initial value`,
      runnable: true,
      steps: [
        '`Object.groupBy` collects the items under a key.',
        '`reduce` can build any result, here a `Map` with sums.',
        'If several values are calculated at once, a loop is often clearer.',
        'Spreading the accumulator for each item makes the work grow with the square of the length. Avoid it for long lists.',
        'Iterator helpers look at only as many items as needed: three of five.',
        '`map(parseInt)` passes the index as the number base, which gives wrong results.',
        'Always give `reduce` a starting value.',
      ],
    },
  ],
  lineByLine: [
    { code: 'reduce((sum, item) => sum + item.price, 0)', note: 'The 0 at the end is the starting value.' },
    { code: 'courses.flatMap((c) => c.tags)', note: 'Like `map` followed by `flat()` for one level.' },
    { code: '[...new Set(list)]', note: 'Removes duplicate primitives and keeps the order.' },
    { code: 'Iterator.from(list).filter(…).take(2)', note: 'Works step by step and stops early. In all current browsers and Node.js 22.' },
  ],
  realWorld: [
    'Front-end code turns API data into what the page shows, mostly with `filter` and `map`.',
    'For reports over many records, grouping belongs in the database, with `GROUP BY` or an aggregation.',
    'RxJS operators have the same names and work on events over time instead of lists.',
  ],
  mistakes: [
    { mistake: 'Using `map` without using its result.', fix: 'Use `for...of` or `forEach`.' },
    { mistake: 'Forgetting `return` in a callback with braces.', fix: 'The result consists of `undefined`. Check the braces.' },
    { mistake: 'Changing items inside `map`.', fix: 'Return a new object: `({ ...item, done: true })`.' },
    { mistake: 'Using `filter(…)[0]`.', fix: 'Use `find`. It stops at the first match.' },
    { mistake: '`async` callbacks in `map` without waiting.', fix: 'The result is a list of promises. Use `await Promise.all(list.map(…))`.' },
  ],
  bestPractices: [
    'Choose the method whose name says what you want.',
    'Keep callbacks short and without side effects.',
    'Filter before you map.',
    'Write one step of a chain per line.',
    'Use a loop if `reduce` becomes hard to read.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between map and forEach?', answer: '`map` returns a new array with the results of the callback. `forEach` returns `undefined` and is used only for side effects, such as printing. If you need a transformed list, use `map`.' },
    { level: 'beginner', question: 'What is the difference between find and filter?', answer: '`find` returns the first matching item or `undefined` and then stops. `filter` goes through the whole array and returns an array of all matches, which may be empty.' },
    { level: 'intermediate', question: 'How does reduce work?', answer: 'It goes through the array with an accumulator. The callback receives the accumulator and the current item, and returns the next accumulator. The final value is the result: a sum, an object, a Map. A starting value should always be given, because an empty array otherwise throws a TypeError.' },
    { level: 'intermediate', question: 'What do some() and every() return for an empty array?', answer: '`some` returns false, because no item fulfils the condition. `every` returns true, because no item breaks it. This matters in checks such as "all permissions granted": an empty list would pass, so test the length as well.' },
    { level: 'advanced', question: 'Why is spreading the accumulator in reduce a performance problem?', answer: '`{ ...acc, [key]: value }` copies all existing properties for every item. The number of copies grows with the square of the list length, so 10,000 items mean tens of millions of copies. Change the accumulator directly, since it is local to the `reduce` call, or use `Object.groupBy`, a `Map` or a loop.' },
    { level: 'scenario', question: 'await inside forEach seems to be ignored, and the next code runs too early. Why, and how do you repair it?', answer: '`forEach` ignores the promises returned by the callback, so nothing waits for them, and errors become unhandled rejections. If the steps must run one after another, use `for...of` with `await`. If they are independent, use `await Promise.all(items.map(async (item) => …))`. For many items, limit how many run at the same time.' },
    { level: 'production', question: 'When would you replace a chain of array methods with something else?', answer: 'First when it is hard to read, for example a `reduce` that does four things. Then when profiling shows that it matters: large lists, code that runs on each frame, or nested `find` calls, which a `Map` solves. If the data comes from a database, do filtering and grouping there. For very large or endless data, use iterators or streams, which do not need everything in memory.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Class results', task: 'From a list of students, calculate the names of those who passed and the average mark.', expected: 'An empty list does not give NaN but a message.' },
    { level: 'intermediate', title: 'Sales report', task: 'Group sales by month and return the sum and the best product for each.', expected: 'The result is sorted by month.' },
    { level: 'advanced', title: 'Own reduce', task: 'Write `myReduce`, then `map` and `filter` with the help of it.', expected: 'All behave like the originals, including the missing starting value.' },
  ],
  quiz: [
    { question: 'Which method returns exactly as many items as the original has?', options: ['filter', 'map', 'reduce', 'find'], answer: 1, explanation: 'map calls the function for each item and keeps every result.' },
    { question: 'What is [1, 2, 3].reduce((a, b) => a + b, 10)?', options: ['6', '10', '16', '[11, 12, 13]'], answer: 2, explanation: 'The sum 6 is added to the starting value 10.' },
    { question: 'What does [3, 8, 5].find((x) => x > 10) return?', options: ['-1', 'null', 'undefined', '[]'], answer: 2, explanation: 'find returns undefined if there is no match. findIndex would return -1.' },
  ],
  diagrams: [],
};
