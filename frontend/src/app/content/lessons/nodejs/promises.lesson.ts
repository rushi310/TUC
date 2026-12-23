import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'promises',
  title: 'Promises',
  level: 'intermediate',
  minutes: 16,
  summary: 'Promises in Node.js: states and chaining, error propagation with catch, combinators (all, allSettled, race, any), converting callback APIs with util.promisify, the fs/promises API, and a practical conversion of callback code into promises.',

  definition: [
    'A Promise is an object representing a value that will be available later; it is pending, then fulfilled with a value or rejected with a reason, and `then`/`catch` register reactions.',
  ],
  why: [
    'Promises replace nested callbacks with chains, propagate errors automatically and are the basis of async/await.',
  ],
  internals: [
    '`then` returns a new promise, so returning a value or promise from it continues the chain.',
    'One `catch` at the end handles a rejection from any earlier step.',
    '`Promise.all` fails fast on the first rejection; `allSettled` waits for all and reports each outcome; `race` settles with the first; `any` fulfils with the first success.',
    '`util.promisify(fn)` converts error-first callback functions; `node:fs/promises` provides promise versions of fs.',
  ],
  syntax: [
    {
      title: 'Basic chain',
      level: 'beginner',
      language: 'javascript',
      code: `readFile('a.json', 'utf8')
  .then((text) => JSON.parse(text))
  .then((data) => console.log(data.length))
  .catch((err) => console.error('failed:', err.message));`,
    },
  ],
  examples: [
    {
      title: 'Chaining and error propagation',
      level: 'beginner',
      language: 'javascript',
      filename: 'chain.js',
      code: `function getStudent(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => (id === 1 ? resolve({ id, name: 'Asha', courseId: 7 }) : reject(new Error(\`student \${id} not found\`))), 10);
  });
}
const getCourse = (id) => Promise.resolve({ id, title: 'Node.js Fundamentals' });

getStudent(1)
  .then((s) => getCourse(s.courseId).then((c) => \`\${s.name} takes \${c.title}\`))
  .then((line) => console.log(line))
  .then(() => getStudent(2))
  .then(() => console.log('not printed'))
  .catch((err) => console.log('caught:', err.message))
  .finally(() => console.log('done'));`,
      output: `Asha takes Node.js Fundamentals
caught: student 2 not found
done`,
      runnable: true,
      steps: [
        'Returning a promise from `then` makes the chain wait for it.',
        'The rejection for student 2 skips the next `then` and lands in `catch`.',
        '`finally` runs either way, which suits cleanup.',
      ],
    },
    {
      title: 'Practical: converting callback code to promises',
      level: 'intermediate',
      language: 'javascript',
      filename: 'convert.js',
      code: `const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const util = require('node:util');

const roster = path.join(os.tmpdir(), 'tuc-roster2.txt');
const report = path.join(os.tmpdir(), 'tuc-report2.txt');

// A legacy callback function we cannot change
function legacyAverage(text, cb) {
  setImmediate(() => {
    const marks = text.trim().split('\\n').map((l) => Number(l.split(',')[1]));
    if (marks.some(Number.isNaN)) return cb(new Error('bad mark'));
    cb(null, marks.reduce((a, b) => a + b, 0) / marks.length);
  });
}
const average = util.promisify(legacyAverage);

fs.writeFile(roster, 'Asha,91\\nRavi,78\\n')
  .then(() => fs.readFile(roster, 'utf8'))
  .then((text) => average(text))
  .then((avg) => fs.writeFile(report, \`average=\${avg}\\n\`))
  .then(() => fs.readFile(report, 'utf8'))
  .then((text) => console.log(text.trim()))
  .then(() => average('Meera,abc'))
  .catch((err) => console.log('error:', err.message))
  .finally(() => Promise.all([fs.rm(roster, { force: true }), fs.rm(report, { force: true })]));`,
      output: `average=84.5
error: bad mark`,
      runnable: true,
      steps: [
        '`fs/promises` removes the need for callbacks for file operations.',
        '`util.promisify` wraps the legacy error-first function without changing it.',
        'The nested flow from the callbacks lesson becomes a flat chain with one `catch`.',
      ],
    },
    {
      title: 'Combinators compared',
      level: 'advanced',
      language: 'javascript',
      filename: 'combinators.js',
      code: `const ok = (v, ms) => new Promise((r) => setTimeout(() => r(v), ms));
const fail = (msg, ms) => new Promise((_, j) => setTimeout(() => j(new Error(msg)), ms));

(async () => {
  try { await Promise.all([ok('a', 20), fail('b failed', 10), ok('c', 30)]); }
  catch (e) { console.log('all:', e.message); }

  const settled = await Promise.allSettled([ok('a', 20), fail('b failed', 10)]);
  console.log('allSettled:', settled.map((s) => s.status).join(','));

  console.log('race:', await Promise.race([ok('slow', 50), ok('fast', 10)]));
  console.log('any:', await Promise.any([fail('x', 5), ok('first success', 20)]));

  try { await Promise.any([fail('x', 5), fail('y', 10)]); }
  catch (e) { console.log('any all failed:', e.constructor.name, e.errors.length); }
})();`,
      output: `all: b failed
allSettled: fulfilled,rejected
race: fast
any: first success
any all failed: AggregateError 2`,
      runnable: true,
      steps: [
        '`all` rejects as soon as one input rejects; the other results are lost.',
        '`allSettled` never rejects and reports each outcome.',
        '`race` is often used for timeouts; `any` ignores failures until all fail with an `AggregateError`.',
      ],
    },
  ],
  lineByLine: [
    { code: '.then((s) => { getCourse(s.courseId); })', note: 'Missing return: the chain does not wait and loses the value.' },
    { code: 'new Promise((resolve) => fs.readFile(\'a\', (e, d) => resolve(d)))', note: 'Errors are swallowed; use promisify or reject(e).' },
  ],
  realWorld: [
    'A grade import reads three CSV files in parallel with `Promise.all`, then saves the merged result, and reports any failure in one place.',
  ],
  mistakes: [
    { mistake: 'Nesting then inside then unnecessarily.', fix: 'Return the inner promise and chain.' },
    { mistake: 'Leaving promises without catch.', fix: 'Unhandled rejections crash Node by default.' },
  ],
  bestPractices: [
    'Always return promises from `then` callbacks.',
    'End chains with `catch` or let the caller handle them.',
    'Use `allSettled` when partial success is acceptable.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the states of a Promise?', answer: 'Pending until it settles, then either fulfilled with a value or rejected with a reason; once settled it never changes state again.' },
    { level: 'beginner', question: 'Why does returning a value from `then` matter?', answer: '`then` creates a new promise resolved with whatever the callback returns, so returning a value or promise passes it to the next step; forgetting to return breaks the chain.' },
    { level: 'intermediate', question: 'What is the difference between `Promise.all` and `Promise.allSettled`?', answer: '`all` fulfils with all values or rejects with the first error; `allSettled` always fulfils with an array describing each promise as fulfilled or rejected.' },
    { level: 'intermediate', question: 'How do `util.promisify` and `fs/promises` help?', answer: '`promisify` converts any error-first callback function into a promise-returning one, and `fs/promises` exposes the file system API with promises directly, removing manual wrappers.' },
    { level: 'advanced', question: 'How would you add a timeout to a promise-based call?', answer: 'Race it against a promise that rejects after a delay, or better pass an `AbortSignal.timeout(ms)` to APIs that accept signals so the underlying operation is cancelled too.' },
    { level: 'scenario', question: 'A batch job that imports 1,000 records with `Promise.all` fails entirely when one record is invalid. How do you change it?', answer: 'Use `Promise.allSettled` or per-item catch handlers, collect failures for a report, limit concurrency, and decide explicitly whether partial success is acceptable.' },
    { level: 'production', question: 'Node crashed in production with an unhandled promise rejection. How do you prevent this class of failure?', answer: 'Ensure every promise chain ends in a handled path, lint for floating promises, handle errors in async route handlers, and add a process-level `unhandledRejection` logger that triggers graceful shutdown.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Chain', task: 'Build a three-step promise chain with one catch.', expected: 'An error in step 2 skips step 3.' },
    { level: 'intermediate', title: 'Convert', task: 'Convert a callback-based file copy to fs/promises.', expected: 'No callbacks remain.' },
    { level: 'advanced', title: 'Combine', task: 'Fetch three resources with allSettled and print a summary.', expected: 'Failures are listed without stopping others.' },
  ],
  quiz: [
    { question: 'What does Promise.all do on the first rejection?', options: ['Waits for all', 'Rejects immediately', 'Ignores it'], answer: 1, explanation: 'Promise.all fails fast: it rejects as soon as any input promise rejects, with that reason.' },
    { question: 'Which helper converts callback APIs?', options: ['Promise.wrap', 'util.promisify', 'fs.promisify'], answer: 1, explanation: '`util.promisify` from `node:util` wraps a callback-style function so it returns a promise.' },
    { question: 'Which combinator never rejects?', options: ['all', 'any', 'allSettled'], answer: 2, explanation: 'It reports every outcome.' },
  ],
  diagrams: [],
};
