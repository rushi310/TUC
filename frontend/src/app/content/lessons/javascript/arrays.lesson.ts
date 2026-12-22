import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'arrays',
  title: 'Arrays',
  level: 'beginner',
  minutes: 30,
  summary: 'Ordered lists: creating, reading, adding and removing items, which methods change the array, and sorting numbers and names correctly.',

  definition: [
    'An array is an ordered list of values. Each value has an index, starting from 0.',
    'An array can grow and shrink, and it can hold values of different types, although one type per array is easier to work with.',
  ],
  why: [
    'Products in a basket, messages in a chat and rows in a table are all lists.',
    'Arrays come with many ready-made methods for searching, sorting and changing.',
  ],
  internals: [
    'An array is a special object. Its keys are indexes, and `length` is always one more than the highest index.',
    'Setting `length` to a smaller number removes items from the end. Writing to a far index creates holes, which many methods skip.',
    '`push` and `pop` at the end are fast. `unshift` and `shift` at the beginning must move all other items, which costs time in long arrays.',
    'Some methods change the array itself: `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse` and `fill`. Others return a new array: `slice`, `concat`, `map`, `filter`, `toSorted`, `toReversed`, `toSpliced` and `with`.',
    '`sort` without a function compares items as text. 10 therefore comes before 9.',
    'Engines store arrays with equal types and without holes in a compact form, which makes them fast.',
  ],
  syntax: [
    {
      title: 'Everyday operations',
      level: 'beginner',
      language: 'javascript',
      code: `const list = ['a', 'b', 'c'];
list[0];                     // 'a'
list.at(-1);                 // 'c', the last item
list.length;                 // 3

list.push('d');              // add at the end
list.pop();                  // remove from the end
list.unshift('z');           // add at the start
list.shift();                // remove from the start
list.splice(1, 1);           // remove one item at index 1
list.splice(1, 0, 'new');    // insert at index 1

list.includes('a');          // true
list.indexOf('c');           // 2, or -1 if missing
list.slice(0, 2);            // a copy of items 0 and 1
list.join(', ');             // text

Array.from({ length: 3 }, (_, i) => i * 2);   // [0, 2, 4]
Array(3).fill(0);                             // [0, 0, 0]`,
    },
  ],
  examples: [
    {
      title: 'A shopping list',
      level: 'beginner',
      language: 'javascript',
      filename: 'shopping.js',
      code: `const list = ['milk', 'bread'];

list.push('eggs');
list.unshift('tea');
console.log(list, list.length);

const last = list.pop();
console.log('removed:', last);

const position = list.indexOf('milk');
list.splice(position, 1);
console.log(list);

console.log(list[5], list.at(-1), list.includes('tea'));`,
      output: `[ 'tea', 'milk', 'bread', 'eggs' ] 4
removed: eggs
[ 'tea', 'bread' ]
undefined bread true`,
      runnable: true,
      steps: [
        '`push` adds at the end and `unshift` at the beginning.',
        '`pop` removes the last item and returns it.',
        '`splice(position, 1)` removes one item at that position. If `indexOf` returned −1, it would remove the last item, so check first in real code.',
        'An index that does not exist gives `undefined` without an error.',
      ],
    },
    {
      title: 'Sorting correctly',
      level: 'intermediate',
      language: 'javascript',
      filename: 'sorting.js',
      code: `const numbers = [10, 9, 1, 100];
console.log('default:', numbers.toSorted());
console.log('numbers:', numbers.toSorted((a, b) => a - b));

const names = ['Zoya', 'ámir', 'Bela', 'asha'];
console.log('default:', names.toSorted());
console.log('locale: ', names.toSorted((a, b) => a.localeCompare(b, 'en')));

const files = ['lesson10', 'lesson2', 'lesson1'];
console.log(files.toSorted(new Intl.Collator('en', { numeric: true }).compare));

const students = [
  { name: 'Ravi', mark: 80 },
  { name: 'Asha', mark: 95 },
  { name: 'Meera', mark: 80 },
];
const ranking = students.toSorted((a, b) => b.mark - a.mark || a.name.localeCompare(b.name));
console.log(ranking.map((s) => s.name));
console.log('original:', numbers);`,
      output: `default: [ 1, 10, 100, 9 ]
numbers: [ 1, 9, 10, 100 ]
default: [ 'Bela', 'Zoya', 'asha', 'ámir' ]
locale:  [ 'ámir', 'asha', 'Bela', 'Zoya' ]
[ 'lesson1', 'lesson2', 'lesson10' ]
[ 'Asha', 'Meera', 'Ravi' ]
original: [ 10, 9, 1, 100 ]`,
      runnable: true,
      steps: [
        'Without a comparison function, numbers are sorted as text.',
        '`a - b` sorts numbers in ascending order.',
        'For names, the default puts capitals first and letters with accents last. `localeCompare` follows the rules of a language.',
        'With `numeric: true`, digits inside text are compared as numbers.',
        'For equal marks the first part is 0, which is falsy, so the name decides.',
        '`toSorted` returns a new array and leaves the original alone. `sort` would change it.',
      ],
    },
    {
      title: 'Traps with mutation, holes and fill',
      level: 'advanced',
      language: 'javascript',
      filename: 'traps.js',
      code: `const original = [3, 1, 2];
const sorted = original.sort();
console.log(sorted === original, original);

const grid = Array(2).fill([]);
grid[0].push('x');
console.log(grid);
const rightGrid = Array.from({ length: 2 }, () => []);
rightGrid[0].push('x');
console.log(rightGrid);

const numbers = [1, 2, 2, 3];
for (let i = 0; i < numbers.length; i++) {
  if (numbers[i] === 2) numbers.splice(i, 1);
}
console.log(numbers, [1, 2, 2, 3].filter((n) => n !== 2));

const holes = [1, , 3];
console.log(holes.length, 1 in holes, holes.map((x) => x * 2));

const before = ['a', 'b', 'c'];
console.log(before.with(1, 'B'), before.toSpliced(0, 1), before);`,
      output: `true [ 1, 2, 3 ]
[ [ 'x' ], [ 'x' ] ]
[ [ 'x' ], [] ]
[ 1, 2, 3 ] [ 1, 3 ]
3 false [ 2, <1 empty item>, 6 ]
[ 'a', 'B', 'c' ] [ 'b', 'c' ] [ 'a', 'b', 'c' ]`,
      runnable: true,
      steps: [
        '`sort` returns the same array, so "both" are sorted.',
        '`fill([])` puts one and the same array into every place. `Array.from` with a function creates a new one each time.',
        'When an item is removed in a forward loop, the next one moves up and is skipped. One 2 remains. `filter` is right and simpler.',
        'An array with a hole has a length of 3, but nothing at index 1. Avoid holes.',
        '`with` and `toSpliced` are the non-changing partners of assignment and `splice`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'list.at(-1)', note: 'Counts from the end. `list[-1]` gives `undefined`.' },
    { code: 'list.splice(start, count, ...items)', note: 'Removes and inserts in one step. It changes the array.' },
    { code: 'list.slice(start, end)', note: 'Copies a part. `end` is not included. Do not confuse it with `splice`.' },
    { code: 'b.mark - a.mark || a.name.localeCompare(b.name)', note: 'First by mark in descending order, then by name.' },
  ],
  realWorld: [
    'APIs return lists as JSON arrays, usually page by page.',
    'A stack uses `push` and `pop`, for example for undo. A queue uses `push` and `shift`, and for long queues a special structure is better.',
    'In Angular signals you write `items.update((list) => [...list, item])` so that the change is noticed.',
  ],
  mistakes: [
    { mistake: 'Sorting numbers with `sort()` alone.', fix: 'Give a comparison: `(a, b) => a - b`.' },
    { mistake: 'Changing an array that came in as an argument.', fix: 'Use `toSorted`, `toSpliced` or a copy.' },
    { mistake: 'Confusing `slice` and `splice`.', fix: '`slice` copies, `splice` changes.' },
    { mistake: 'Searching for objects with `includes({ id: 1 })`.', fix: 'It compares references. Use `some((x) => x.id === 1)`.' },
    { mistake: 'Checking with `typeof list === "array"`.', fix: 'Use `Array.isArray(list)`.' },
  ],
  bestPractices: [
    'Prefer methods that return a new array.',
    'Give arrays plural names: `courses`.',
    'Use a `Set` for frequent membership tests.',
    'Use `localeCompare` or `Intl.Collator` for text that people read.',
    'Avoid holes and mixed types.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you add and remove items at both ends of an array?', answer: '`push` adds and `pop` removes at the end. `unshift` adds and `shift` removes at the beginning. All four change the array. Operations at the beginning are slower for long arrays, because all other items must move.' },
    { level: 'beginner', question: 'What is the difference between slice and splice?', answer: '`slice(start, end)` returns a copy of a part and leaves the array unchanged. `splice(start, count, …items)` removes and inserts items in the array itself and returns the removed ones. `toSpliced` does the same as `splice` on a copy.' },
    { level: 'intermediate', question: 'Why does [10, 9, 1].sort() give [1, 10, 9]?', answer: 'Without a comparison function, `sort` converts items to strings and compares their code units. "10" comes before "9" because "1" is smaller than "9". Use `sort((a, b) => a - b)` for numbers.' },
    { level: 'intermediate', question: 'Which array methods change the original array?', answer: '`push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill` and `copyWithin`. ES2023 added versions that return a copy: `toSorted`, `toReversed`, `toSpliced` and `with`. `map`, `filter`, `slice` and `concat` have always returned new arrays.' },
    { level: 'advanced', question: 'What does it mean that Array.prototype.sort is stable, and why does it matter?', answer: 'Equal items keep their previous order. This has been guaranteed since ES2019. You can therefore sort by name first and then by mark, and students with equal marks remain in order of name. Without stability, rows in a table could change places at random when the user sorts by another column.' },
    { level: 'scenario', question: 'A table is sorted, and suddenly other parts of the page also show a different order. What happened?', answer: 'The table called `sort` on a shared array, which changes it for everyone who uses it. Replace it with `toSorted` or `[...rows].sort(…)`. In Angular, calculate the sorted view in a `computed` signal and never change the source. Freezing shared data during development helps to find such places.' },
    { level: 'production', question: 'An admin page loads 100,000 rows into an array and becomes slow. What do you change?', answer: 'Do not send them all. Let the database filter, sort and divide into pages, with suitable indexes, and use a cursor for deep pages. If many rows must be on the client, draw only the visible ones with virtual scrolling, look items up through a `Map`, and move heavy calculations to a worker. Set a maximum page size on the server, so nobody can request everything.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Playlist', task: 'Write functions to add, remove and move songs in a list.', expected: 'Removing a song that does not exist changes nothing.' },
    { level: 'intermediate', title: 'Sortable table', task: 'Write a function that sorts objects by any key, ascending or descending.', expected: 'It works for numbers and names and does not change the input.' },
    { level: 'advanced', title: 'Remove duplicates', task: 'Remove duplicate objects by id and keep the last version, in one pass.', expected: '100,000 items take well under a second.' },
  ],
  quiz: [
    { question: 'What does [1, 2, 3].at(-1) return?', options: ['undefined', '1', '3', 'An error'], answer: 2, explanation: 'Negative values count from the end.' },
    { question: 'Which method returns a new sorted array?', options: ['sort', 'toSorted', 'order', 'reverse'], answer: 1, explanation: 'sort changes the array itself.' },
    { question: 'What does Array(3).fill({}) contain?', options: ['Three different objects', 'Three references to the same object', 'Nothing', 'Three empty arrays'], answer: 1, explanation: 'The value is created once and used three times.' },
  ],
  diagrams: [],
};
