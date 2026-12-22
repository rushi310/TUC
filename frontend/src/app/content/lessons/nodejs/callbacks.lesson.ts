import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'callbacks',
  title: 'Callbacks',
  level: 'intermediate',
  minutes: 14,
  summary: 'Callbacks in Node.js: the error-first convention, writing and consuming callback APIs correctly, why "callback hell" happens and how to flatten it, and a practical file-reading exercise with fs callbacks.',

  definition: [
    'A callback is a function passed to another function to be called later with the result; Node\'s convention is error-first: `callback(err, result)`, where `err` is `null` on success.',
  ],
  why: [
    'Core Node APIs and many older libraries use callbacks, and understanding them is the foundation for promises and async/await.',
  ],
  internals: [
    'Always check `err` first and `return` after handling it, so the success path does not run.',
    'A callback API must call its callback exactly once, either always asynchronously or always synchronously (never mix: "Zalgo").',
    'Nested callbacks for sequential steps create the "pyramid of doom"; named functions, promises or async/await flatten it.',
    'Errors thrown inside an async callback cannot be caught by a surrounding `try/catch`.',
  ],
  syntax: [
    {
      title: 'Error-first callback',
      level: 'beginner',
      language: 'javascript',
      code: `fs.readFile('students.json', 'utf8', (err, text) => {
  if (err) return console.error('read failed:', err.message);
  console.log(JSON.parse(text).length, 'students');
});`,
    },
  ],
  examples: [
    {
      title: 'Practical: reading a file with callbacks',
      level: 'beginner',
      language: 'javascript',
      filename: 'read-callback.js',
      code: `const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const file = path.join(os.tmpdir(), 'tuc-students.txt');

fs.writeFile(file, 'Asha\\nRavi\\nMeera\\n', (err) => {
  if (err) return console.error('write failed:', err.message);
  fs.readFile(file, 'utf8', (err, text) => {
    if (err) return console.error('read failed:', err.message);
    const names = text.trim().split('\\n');
    console.log('students:', names.length);
    console.log('first:', names[0]);
    fs.readFile(file + '.missing', 'utf8', (err) => {
      console.log('missing file error code:', err ? err.code : 'none');
      fs.unlink(file, () => console.log('cleaned up'));
    });
  });
});`,
      output: `students: 3
first: Asha
missing file error code: ENOENT
cleaned up`,
      runnable: true,
      steps: [
        'Each step runs only after the previous one\'s callback.',
        'The first argument is the error; `ENOENT` means "no such file".',
        'Notice how each step nests deeper: the start of callback hell.',
      ],
    },
    {
      title: 'Writing a callback API correctly',
      level: 'intermediate',
      language: 'javascript',
      filename: 'find-student.js',
      code: `const students = new Map([[1, 'Asha'], [2, 'Ravi']]);

function findStudent(id, callback) {
  if (!Number.isInteger(id)) {
    // still asynchronous, so callers see consistent ordering
    return process.nextTick(callback, new TypeError('id must be an integer'));
  }
  setTimeout(() => {
    const name = students.get(id);
    if (!name) return callback(new Error(\`student \${id} not found\`));
    callback(null, { id, name });
  }, 10);
}

findStudent(1, (err, s) => console.log(err ? err.message : \`found \${s.name}\`));
findStudent(9, (err, s) => console.log(err ? err.message : \`found \${s.name}\`));
findStudent('x', (err) => console.log(err.name + ': ' + err.message));
console.log('calls started');`,
      output: `calls started
TypeError: id must be an integer
found Asha
student 9 not found`,
      runnable: true,
      steps: [
        'The callback is called exactly once in every path.',
        'Validation errors are delivered asynchronously with `process.nextTick`, never thrown or returned synchronously.',
        '"calls started" prints first because every callback is asynchronous.',
      ],
    },
    {
      title: 'Flattening callback hell',
      level: 'advanced',
      language: 'javascript',
      filename: 'flatten.js',
      code: `const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const dir = os.tmpdir();
const roster = path.join(dir, 'tuc-roster.txt');
const report = path.join(dir, 'tuc-report.txt');

// Named steps instead of nesting
function start() { fs.writeFile(roster, 'Asha,91\\nRavi,78\\n', readRoster); }
function readRoster(err) { if (err) return fail(err); fs.readFile(roster, 'utf8', buildReport); }
function buildReport(err, text) {
  if (err) return fail(err);
  const rows = text.trim().split('\\n').map((l) => l.split(','));
  const avg = rows.reduce((s, r) => s + Number(r[1]), 0) / rows.length;
  fs.writeFile(report, \`average=\${avg}\\n\`, showReport);
}
function showReport(err) { if (err) return fail(err); fs.readFile(report, 'utf8', done); }
function done(err, text) { if (err) return fail(err); console.log(text.trim()); fs.unlink(roster, () => fs.unlink(report, () => {})); }
function fail(err) { console.error('failed:', err.message); }

start();`,
      output: `average=84.5`,
      runnable: true,
      steps: [
        'Each step is a named function at the top level, so the code reads like a list.',
        'Errors are funnelled into one `fail` function.',
        'The promise and async/await lessons rewrite this same flow more simply.',
      ],
    },
  ],
  lineByLine: [
    { code: 'try { fs.readFile(\'x\', (err, d) => { throw err; }); } catch (e) { }', note: 'The throw happens later, outside the try: the process crashes.' },
    { code: 'if (err) console.error(err); console.log(data.length);', note: 'Missing return: success code runs with undefined data.' },
  ],
  realWorld: [
    'A legacy script reads a roster, then a grade file, then writes a report, each with a callback; it is refactored step by step to promises.',
  ],
  mistakes: [
    { mistake: 'Calling the callback twice (on error and again after).', fix: 'Always return after calling it.' },
    { mistake: 'Mixing sync and async callback timing.', fix: 'Use process.nextTick for early returns.' },
  ],
  bestPractices: [
    'Use the error-first signature in your own callback APIs.',
    'Return early on errors.',
    'Prefer promises for new code; use `util.promisify` for old APIs.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an error-first callback?', answer: 'A Node convention where the callback\'s first parameter is an error object or `null`, and subsequent parameters carry the result, so every caller checks for failure first.' },
    { level: 'beginner', question: 'What is callback hell and how do you avoid it?', answer: 'Deeply nested callbacks for sequential steps that become hard to read and handle errors in; avoid it with named functions, promises, `util.promisify` and async/await.' },
    { level: 'intermediate', question: 'Why can\'t try/catch catch errors thrown inside an asynchronous callback?', answer: 'The callback runs later from the event loop, after the try block has finished, so the exception propagates from a different call stack and becomes an uncaught exception.' },
    { level: 'intermediate', question: 'Why should a callback API never call its callback sometimes synchronously and sometimes asynchronously?', answer: 'Callers cannot predict ordering, which leads to subtle bugs; delivering every result asynchronously (for example with `process.nextTick`) gives consistent behaviour.' },
    { level: 'advanced', question: 'What rules must a well-behaved callback API follow?', answer: 'Use error-first arguments, call the callback exactly once, always asynchronously, pass Error objects rather than strings, and never throw for operational failures.' },
    { level: 'scenario', question: 'A legacy endpoint sometimes sends two responses and logs "Cannot set headers after they are sent". What callback bug is likely?', answer: 'A callback runs twice or code continues after an error branch without `return`, so both the error and success responses are sent. Add returns and guard against double calls.' },
    { level: 'production', question: 'How would you migrate a large callback-based codebase to async/await safely?', answer: 'Wrap callback APIs with `util.promisify` or use the promise versions of core modules, convert one module at a time from the leaves upward, keep tests passing at each step, and remove wrappers last.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read', task: 'Read a file with callbacks and handle ENOENT.', expected: 'Missing files print a friendly message.' },
    { level: 'intermediate', title: 'API', task: 'Write an error-first findCourse(id, cb) that is always asynchronous.', expected: 'All paths call back once.' },
    { level: 'advanced', title: 'Flatten', task: 'Refactor a 4-level nested callback chain into named functions.', expected: 'No function nests more than one level.' },
  ],
  quiz: [
    { question: 'What is the first argument of a Node callback?', options: ['The result', 'The error or null', 'The callback'], answer: 1, explanation: 'Error-first convention.' },
    { question: 'Why return after handling an error?', options: ['To stop the success path from running', 'To free memory', 'It is required syntax'], answer: 0, explanation: 'Otherwise both paths run.' },
    { question: 'How do you deliver an early error asynchronously?', options: ['throw', 'process.nextTick(callback, err)', 'return err'], answer: 1, explanation: 'nextTick defers the call.' },
  ],
  diagrams: [],
};
