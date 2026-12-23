import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'async-await',
  title: 'Async/Await',
  level: 'intermediate',
  minutes: 16,
  summary: 'async/await in Node.js: async functions, awaiting promises, error handling with try/catch, running independent work in parallel, loops with await, top-level await in ES modules, and a practical refactor of promise chains into async/await.',

  definition: [
    '`async` functions always return a promise, and `await` pauses the function until a promise settles, returning its value or throwing its rejection, so asynchronous code reads like sequential code.',
  ],
  why: [
    'async/await is the standard style for modern Node code and Express 5 handlers; using it well avoids accidental sequential waits and lost errors.',
  ],
  internals: [
    '`await` pauses only the current async function; the event loop keeps running other work.',
    'Use `try/catch/finally` around awaits for error handling and cleanup.',
    'Start independent operations before awaiting them, or use `Promise.all`.',
    '`for...of` with `await` runs sequentially; `array.map(async ...)` starts all at once and needs `Promise.all`.',
    'Top-level `await` works in ES modules (`.mjs` or `"type": "module"`).',
  ],
  syntax: [
    {
      title: 'Async function',
      level: 'beginner',
      language: 'javascript',
      code: `async function loadStudents() {
  const text = await fs.promises.readFile('students.json', 'utf8');
  return JSON.parse(text);
}`,
    },
  ],
  examples: [
    {
      title: 'Practical: refactoring a promise chain',
      level: 'beginner',
      language: 'javascript',
      filename: 'refactor.js',
      code: `const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const roster = path.join(os.tmpdir(), 'tuc-roster3.txt');

async function averageMark(file) {
  const text = await fs.readFile(file, 'utf8');
  const marks = text.trim().split('\\n').map((l) => Number(l.split(',')[1]));
  if (marks.some(Number.isNaN)) throw new Error('bad mark in ' + path.basename(file));
  return marks.reduce((a, b) => a + b, 0) / marks.length;
}

async function main() {
  try {
    await fs.writeFile(roster, 'Asha,91\\nRavi,78\\n');
    console.log('average:', await averageMark(roster));
    await fs.writeFile(roster, 'Meera,abc\\n');
    await averageMark(roster);
  } catch (err) {
    console.log('error:', err.message);
  } finally {
    await fs.rm(roster, { force: true });
    console.log('cleaned up');
  }
}
main();`,
      output: `average: 84.5
error: bad mark in tuc-roster3.txt
cleaned up`,
      runnable: true,
      steps: [
        'Each `await` reads like a normal statement; errors become exceptions.',
        'One try/catch handles both file errors and the thrown validation error.',
        '`finally` runs cleanup in every case.',
      ],
    },
    {
      title: 'Sequential vs parallel awaits',
      level: 'intermediate',
      language: 'javascript',
      filename: 'parallel.js',
      code: `const { setTimeout: sleep } = require('node:timers/promises');
const load = async (name) => { await sleep(100); return name; };

async function sequential() {
  const a = await load('student');
  const b = await load('course');
  return [a, b];
}
async function parallel() {
  const [a, b] = await Promise.all([load('student'), load('course')]);
  return [a, b];
}

(async () => {
  let t = Date.now();
  await sequential();
  const seq = Date.now() - t;
  t = Date.now();
  await parallel();
  const par = Date.now() - t;
  console.log('sequential >= 200 ms:', seq >= 195);
  console.log('parallel < 180 ms:', par < 180);
})();`,
      output: `sequential >= 200 ms: true
parallel < 180 ms: true`,
      runnable: true,
      steps: [
        'Two awaits in a row wait one after the other.',
        '`Promise.all` starts both first and waits once.',
        'Only parallelise operations that do not depend on each other.',
      ],
    },
    {
      title: 'Loops, concurrency limits and top-level await',
      level: 'advanced',
      language: 'javascript',
      filename: 'loops.mjs',
      code: `import { setTimeout as sleep } from 'node:timers/promises';

const ids = [1, 2, 3, 4, 5, 6];
let running = 0, peak = 0;
async function fetchStudent(id) {
  running++; peak = Math.max(peak, running);
  await sleep(20);
  running--;
  return \`student-\${id}\`;
}

// Limit concurrency to 2 with a simple worker pool
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

const results = await mapLimit(ids, 2, fetchStudent);   // top-level await in an ES module
console.log(results.join(' '));
console.log('peak concurrency:', peak);`,
      output: `student-1 student-2 student-3 student-4 student-5 student-6
peak concurrency: 2`,
      runnable: true,
      steps: [
        'A `.mjs` file is an ES module, so `await` works at the top level.',
        'Two workers pull ids from a shared index, so at most two calls run at once.',
        'Results keep the input order because each is stored at its index.',
      ],
    },
  ],
  lineByLine: [
    { code: 'ids.forEach(async (id) => { await save(id); }); console.log(\'all saved\');', note: 'forEach ignores promises: logs before saving finishes, errors are unhandled.' },
    { code: 'return await inside try is removed by a linter rule', note: 'Inside try/catch, `return await` is needed for the catch to see the rejection.' },
  ],
  realWorld: [
    'An enrolment service awaits a student lookup, then in parallel loads the course and checks capacity, then saves the enrolment, all in one readable function.',
  ],
  mistakes: [
    { mistake: 'Awaiting inside a loop for independent items.', fix: 'Use Promise.all with a limit.' },
    { mistake: 'Wrapping every line in its own try/catch.', fix: 'Catch where you can handle the error.' },
  ],
  bestPractices: [
    'Always await or return promises; do not leave them floating.',
    'Parallelise independent awaits.',
    'Keep try blocks small and specific.',
  ],
  interview: [
    { level: 'beginner', question: 'What does an `async` function return?', answer: 'Always a promise: returning a value fulfils it with that value, and throwing rejects it with the error, even if the function never uses `await`.' },
    { level: 'beginner', question: 'What does `await` actually do?', answer: 'It suspends the current async function until the promise settles, letting the event loop run other work, then resumes with the fulfilled value or throws the rejection reason.' },
    { level: 'intermediate', question: 'How do you handle errors with async/await in Node.js?', answer: 'Wrap awaits in try/catch where you can act on the error, use finally for cleanup, and let other errors propagate to a caller or a central handler.' },
    { level: 'intermediate', question: 'Why is `array.forEach(async ...)` a bug?', answer: 'forEach ignores the returned promises, so the code after it runs before the work completes and rejections become unhandled; use `for...of` for sequence or `Promise.all(array.map(...))` for parallel work.' },
    { level: 'advanced', question: 'When is `return await` necessary?', answer: 'Inside a try block when you want the surrounding catch or finally to handle the promise\'s rejection; without await, the function returns the promise and the catch never sees the error.' },
    { level: 'scenario', question: 'An endpoint makes 200 database calls with `Promise.all` and the database pool starts timing out. What do you change?', answer: 'Limit concurrency to the pool size or less with a worker pool or p-limit, batch queries where possible (for example `$in` or `WHERE id IN`), and add timeouts.' },
    { level: 'production', question: 'How do you make long-running async work cancellable in Node?', answer: 'Pass an `AbortSignal` through the call chain to APIs that support it (fetch, timers/promises, fs streams), check `signal.aborted` in your own loops, and cancel on client disconnect or timeout.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Refactor', task: 'Convert a promise chain to async/await with try/catch/finally.', expected: 'Behaviour is unchanged.' },
    { level: 'intermediate', title: 'Parallel', task: 'Find and fix sequential awaits in a dashboard function.', expected: 'Duration drops to the slowest call.' },
    { level: 'advanced', title: 'Limit', task: 'Implement mapLimit and use it to process 50 items with limit 5.', expected: 'Peak concurrency is 5.' },
  ],
  quiz: [
    { question: 'What does an async function always return?', options: ['A value', 'A promise', 'undefined'], answer: 1, explanation: 'An async function always returns a promise, even if it never uses `await` or returns a plain value.' },
    { question: 'What is wrong with forEach(async ...)?', options: ['Syntax error', 'Promises are not awaited', 'It runs twice'], answer: 1, explanation: 'forEach ignores return values.' },
    { question: 'Where is top-level await allowed?', options: ['CommonJS files', 'ES modules', 'Nowhere'], answer: 1, explanation: 'Use .mjs or type module.' },
  ],
  diagrams: [],
};
