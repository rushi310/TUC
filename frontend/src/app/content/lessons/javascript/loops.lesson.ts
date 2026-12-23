import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'loops',
  title: 'Loops',
  level: 'beginner',
  minutes: 30,
  summary: 'Repeating code with for, while and for...of, going through arrays and objects, and leaving a loop at the right time.',

  definition: [
    'A loop repeats a block of code. `for` is used when you count, `while` when you repeat until something changes, and `for...of` to go through the items of a list.',
    'One round of a loop is called an iteration.',
  ],
  why: [
    'Programs handle lists: products, messages, rows of a table. A loop treats one item or a million with the same few lines.',
    'Choosing the right loop makes the purpose clear and avoids off-by-one mistakes.',
  ],
  internals: [
    'A `for` loop has three parts: the start, the condition before each round, and the step after each round.',
    '`do...while` tests the condition at the end, so the body runs at least once.',
    '`for...of` asks the object for an iterator and calls `next()` until it is done. It works with arrays, strings, Maps, Sets, NodeLists and generators, but not with plain objects.',
    '`for...in` goes through property names as strings, including inherited ones. It is meant for objects, not for arrays.',
    '`break` ends the loop, and `continue` goes to the next round. A label allows both to address an outer loop. `forEach` supports neither.',
    'JavaScript runs on one thread. A long loop blocks clicks and drawing until it has finished.',
  ],
  syntax: [
    {
      title: 'All loops',
      level: 'beginner',
      language: 'javascript',
      code: `for (let i = 0; i < 3; i++) { }                 // 0, 1, 2

let n = 3;
while (n > 0) { n--; }                          // test first

do { n++; } while (n < 3);                      // at least once

for (const item of ['a', 'b']) { }              // values
for (const [index, item] of ['a', 'b'].entries()) { }   // index and value

const user = { name: 'Asha', city: 'Pune' };
for (const [key, value] of Object.entries(user)) { }    // keys and values

for (const item of [1, 2, 3, 4]) {
  if (item === 2) continue;                     // skip this one
  if (item === 4) break;                        // stop
}`,
    },
  ],
  examples: [
    {
      title: 'Counting and adding',
      level: 'beginner',
      language: 'javascript',
      filename: 'sum.js',
      code: `const prices = [100, 250, 75];

let total = 0;
for (const price of prices) {
  total += price;
}
console.log('Total:', total);

for (let i = 0; i < prices.length; i++) {
  console.log(i + 1 + '. item:', prices[i]);
}

let countdown = 3;
while (countdown > 0) {
  console.log(countdown);
  countdown--;
}
console.log('Go!');`,
      output: `Total: 425
1. item: 100
2. item: 250
3. item: 75
3
2
1
Go!`,
      runnable: true,
      steps: [
        '`for...of` gives each price in turn. It is the simplest form if you only need the values.',
        'The counting loop also gives the position. Indexes begin at 0, so 1 is added for people.',
        'The condition is `<`, not `<=`. Otherwise the last round would read `undefined`.',
        '`while` repeats until the countdown reaches 0. Without `countdown--` it would never end.',
      ],
    },
    {
      title: 'for...of and for...in',
      level: 'intermediate',
      language: 'javascript',
      filename: 'of-in.js',
      code: `const list = ['a', 'b'];
list.note = 'extra';

const keys = [];
for (const key in list) keys.push(typeof key + ':' + key);
console.log('in:', keys);

const values = [];
for (const value of list) values.push(value);
console.log('of:', values);

const stock = { pen: 3, book: 0, bag: 7 };
for (const [product, amount] of Object.entries(stock)) {
  if (amount === 0) continue;
  console.log(product, amount);
}

const letters = new Map([['x', 1], ['y', 2]]);
for (const [letter, number] of letters) console.log(letter, number);

try {
  for (const x of stock) console.log(x);
} catch (error) {
  console.log(error.message);
}`,
      output: `in: [ 'string:0', 'string:1', 'string:note' ]
of: [ 'a', 'b' ]
pen 3
bag 7
x 1
y 2
stock is not iterable`,
      runnable: true,
      steps: [
        '`for...in` delivers the indexes as strings and also the extra property. That is why it is unsuitable for arrays.',
        '`for...of` delivers only the items.',
        '`Object.entries()` turns an object into a list of pairs that you can go through.',
        '`continue` skips the product that is sold out.',
        'A plain object has no iterator, so the last loop fails.',
      ],
    },
    {
      title: 'Leaving early, and not blocking the page',
      level: 'advanced',
      language: 'javascript',
      filename: 'early-exit.mjs',
      code: `const grid = [[4, 8, 1], [7, 3, 9], [2, 6, 5]];
let checked = 0;

search: for (const [row, cells] of grid.entries()) {
  for (const [column, value] of cells.entries()) {
    checked++;
    if (value === 3) {
      console.log('found at', row, column, 'after', checked, 'checks');
      break search;
    }
  }
}

// Work through a long list in portions and let others run in between
async function inChunks(items, size, work) {
  for (let start = 0; start < items.length; start += size) {
    for (const item of items.slice(start, start + size)) work(item);
    await new Promise((resolve) => setTimeout(resolve));
  }
}

let sum = 0;
let otherWork = 0;
const timer = setInterval(() => otherWork++, 0);
await inChunks(Array.from({ length: 10_000 }, (_, i) => i), 1000, (n) => (sum += n));
clearInterval(timer);
console.log('sum:', sum, '| other work could run:', otherWork > 0);`,
      output: `found at 1 1 after 5 checks
sum: 49995000 | other work could run: true`,
      runnable: true,
      steps: [
        'The label `search` names the outer loop. `break search` leaves both loops at once.',
        'A function with `return` does the same and is often easier to read.',
        '`inChunks` handles 1000 items and then waits for a timer, so that clicks and drawing can happen.',
        'The interval shows that other code gets its turn in between.',
        'For heavy calculations, a Web Worker is better, because it runs on another thread.',
      ],
    },
  ],
  lineByLine: [
    { code: 'for (let i = 0; i < prices.length; i++)', note: 'Start, condition, step.' },
    { code: 'list.entries()', note: 'Gives pairs of index and value.' },
    { code: 'break search;', note: 'Leaves the loop with the label `search`.' },
    { code: 'Array.from({ length: n }, (_, i) => i)', note: 'Creates the numbers from 0 to n − 1.' },
  ],
  realWorld: [
    '`map`, `filter` and `reduce` replace many loops. `for...of` remains useful with `await`, `break` or several results at once.',
    'Retry logic is a loop: try up to three times, and leave it after success.',
    'Reading all pages of an API is a `while` loop that runs as long as there is a next page.',
  ],
  mistakes: [
    { mistake: 'Off by one: `i <= list.length`.', fix: 'The last index is `length - 1`, so use `<`.' },
    { mistake: 'Using `for...in` on arrays.', fix: 'Use `for...of`.' },
    { mistake: 'Removing items while going forwards through the array.', fix: 'Items are skipped. Use `filter`, or go backwards.' },
    { mistake: 'Using `await` inside `forEach`.', fix: '`forEach` does not wait. Use `for...of` or `Promise.all`.' },
    { mistake: 'An endless loop.', fix: 'Make sure that something in the body changes the condition.' },
  ],
  bestPractices: [
    'Use `for...of` by default.',
    'Use array methods to transform data.',
    'Stop as soon as the result is certain.',
    'Avoid loops within loops over large lists. A `Map` or `Set` is often faster.',
    'Set an upper limit for loops that depend on outside data.',
  ],
  interview: [
    { level: 'beginner', question: 'Which loops does JavaScript have?', answer: '`for` with a counter, `while` with a test before each round, `do...while` with a test after it, `for...of` for the values of iterable objects, and `for...in` for property names. Arrays also have methods such as `forEach` and `map`.' },
    { level: 'beginner', question: 'How do break and continue differ in JavaScript loops?', answer: '`break` ends the whole loop at once. `continue` ends only the current round and goes on with the next. Both refer to the innermost loop unless a label is given.' },
    { level: 'intermediate', question: 'What is the difference between for...of and for...in?', answer: '`for...of` goes through the values of an iterable object, such as an array, string, Map or Set. `for...in` goes through enumerable property names as strings, including inherited ones. Use the first for arrays, and `Object.entries()` with `for...of` for objects.' },
    { level: 'intermediate', question: 'Why can you not use break in forEach?', answer: '`forEach` calls your function once per item, and `break` is allowed only inside a loop. `return` ends only the current call. To stop early, use `for...of`, or `some()`, `every()` and `find()`, which stop by themselves.' },
    { level: 'advanced', question: 'How can a loop block the user interface, and what can you do about it?', answer: 'Script, layout and event handling share the main thread, so a long loop delays all of them. Divide the work into portions and hand control back in between, with `scheduler.yield()` where supported or a timer. Move pure calculations to a Web Worker. Often a better algorithm helps most, for example a `Map` lookup instead of a nested loop.' },
    { level: 'scenario', question: 'A function that compares two lists of 20,000 customers takes a minute. What do you do?', answer: 'It probably uses a loop within a loop, or `find` inside `map`, which means up to 400 million comparisons. Put one list into a `Map` with the customer id as the key, and go through the other once. That is about 40,000 steps. Measure before and after, and consider doing the comparison in the database.' },
    { level: 'production', question: 'What do you consider when a loop calls an external API for each item?', answer: 'One call after another is slow, and all at once can overload the service. Limit the number of parallel requests, and prefer a bulk endpoint. Respect rate limits with `Retry-After`, use timeouts and retry with growing pauses. Record progress so that the job can continue after a crash, and make each step repeatable without damage. Set a maximum number of items and log failures per item.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Multiplication table', task: 'Print the table of 7 from 1 to 10.', expected: 'Ten lines such as "7 x 3 = 21".' },
    { level: 'intermediate', title: 'Word count', task: 'Count how often each word occurs in a text and print the five most frequent ones.', expected: 'Capital letters and punctuation make no difference.' },
    { level: 'advanced', title: 'Faster comparison', task: 'Find the common entries of two lists with 20,000 items, once with nested loops and once with a `Set`.', expected: 'The same result, with the measured times of both.' },
  ],
  quiz: [
    { question: 'How often does the body of do...while run at least?', options: ['0 times', '1 time', '2 times', 'It depends on the condition'], answer: 1, explanation: 'The condition is tested after the first round.' },
    { question: 'Which loop is right for the values of an array?', options: ['for...in', 'for...of', 'switch', 'with'], answer: 1, explanation: 'for...in would give the indexes as strings.' },
    { question: 'Which array method stops as soon as the callback returns true?', options: ['forEach', 'map', 'some', 'filter'], answer: 2, explanation: 'some() only needs one match, so it stops there.' },
  ],
  diagrams: [],
};
