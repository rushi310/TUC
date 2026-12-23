import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'commonjs',
  title: 'CommonJS',
  level: 'intermediate',
  minutes: 12,
  summary: 'CommonJS in depth: require and module.exports versus exports, the module wrapper function, synchronous loading, resolution of files, folders and packages, require.resolve, JSON loading, circular dependencies and interoperability with ES modules.',

  definition: [
    'CommonJS is Node\'s original module system: files export values by assigning `module.exports` and load other modules synchronously with `require()`.',
  ],
  why: [
    'Most existing npm packages and many production Node codebases still use CommonJS, so reading and maintaining it is essential.',
  ],
  internals: [
    'Node wraps each file in `(function (exports, require, module, __filename, __dirname) { ... })`.',
    '`exports` is a shortcut reference to `module.exports`; reassigning `exports = ...` breaks the link.',
    '`require` resolves: core modules, then relative paths (trying `.js`, `.json`, `.node`, then `index.js` in folders), then node_modules lookup.',
    '`require` is synchronous and returns the exports object; it can be called conditionally anywhere.',
    '`require()` of a JSON file parses it; recent Node can also `require()` ES modules that do not use top-level await.',
  ],
  syntax: [
    {
      title: 'module.exports',
      level: 'beginner',
      language: 'javascript',
      code: `// --- grades.js
function average(m) { return m.reduce((a, b) => a + b, 0) / m.length; }
module.exports = { average };
// --- app.js
const { average } = require('./grades');`,
    },
  ],
  examples: [
    {
      title: 'exports versus module.exports',
      level: 'beginner',
      language: 'javascript',
      filename: 'exports.js',
      code: `const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tuc-cjs-'));

fs.writeFileSync(path.join(dir, 'good.js'), 'exports.add = (a, b) => a + b;');
fs.writeFileSync(path.join(dir, 'also-good.js'), 'module.exports = { add: (a, b) => a + b };');
fs.writeFileSync(path.join(dir, 'broken.js'), 'exports = { add: (a, b) => a + b };');

console.log('exports.add:', require(path.join(dir, 'good.js')).add(2, 3));
console.log('module.exports =:', require(path.join(dir, 'also-good.js')).add(2, 3));
console.log('exports = {...}:', require(path.join(dir, 'broken.js')));
fs.rmSync(dir, { recursive: true });`,
      output: `exports.add: 5
module.exports =: 5
exports = {...}: {}`,
      runnable: true,
      steps: [
        'Adding properties to `exports` works because it points to `module.exports`.',
        'Assigning a new object to `module.exports` works too.',
        'Reassigning `exports` only changes a local variable, so the module exports an empty object.',
      ],
    },
    {
      title: 'Resolution: files, folders, JSON',
      level: 'intermediate',
      language: 'javascript',
      filename: 'resolve.js',
      code: `const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tuc-res-'));

fs.mkdirSync(path.join(dir, 'services'));
fs.writeFileSync(path.join(dir, 'services', 'index.js'), 'module.exports = "services/index.js";');
fs.writeFileSync(path.join(dir, 'config.json'), '{ "port": 4000 }');
fs.writeFileSync(path.join(dir, 'util.js'), 'module.exports = "util.js";');

const rel = (p) => path.relative(dir, p).split(path.sep).join('/');
console.log(require(path.join(dir, 'util')));                 // extension added
console.log(require(path.join(dir, 'services')));             // folder -> index.js
console.log(require(path.join(dir, 'config.json')).port);     // JSON parsed
console.log(rel(require.resolve(path.join(dir, 'services'))));
console.log(require.resolve('node:fs'));
fs.rmSync(dir, { recursive: true });`,
      output: `util.js
services/index.js
4000
services/index.js
node:fs`,
      runnable: true,
      steps: [
        '`require(\'./util\')` tries `util.js`, then `util.json`, then `util.node`.',
        'A folder resolves to its `index.js` (or the `main` field of its package.json).',
        '`require.resolve` returns the resolved file path without loading it.',
      ],
    },
    {
      title: 'Circular dependencies',
      level: 'advanced',
      language: 'javascript',
      filename: 'circular.js',
      code: `const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tuc-circ-'));

fs.writeFileSync(path.join(dir, 'a.js'), \`
  exports.loaded = false;
  const b = require('./b');
  console.log('in a, b.loaded =', b.loaded);
  exports.loaded = true;
\`);
fs.writeFileSync(path.join(dir, 'b.js'), \`
  exports.loaded = false;
  const a = require('./a');
  console.log('in b, a.loaded =', a.loaded);   // a is only partially initialised
  exports.loaded = true;
\`);

require(path.join(dir, 'a.js'));
fs.rmSync(dir, { recursive: true });`,
      output: `in b, a.loaded = false
in a, b.loaded = true`,
      runnable: true,
      steps: [
        'a starts, requires b; b requires a, which is already in the cache but unfinished.',
        'b therefore sees a\'s exports as they were at that moment: `loaded` is still false.',
        'Fix circular dependencies by moving shared code into a third module or requiring lazily inside functions.',
      ],
    },
  ],
  lineByLine: [
    { code: 'exports = function () {}', note: 'Breaks the link; use module.exports = function () {}.' },
    { code: 'const config = require(`./config/${process.env.NODE_ENV}`)', note: 'Dynamic requires hide dependencies from bundlers and can load unexpected files.' },
  ],
  realWorld: [
    'A legacy Express app uses `module.exports = router` in each routes file and `require(\'./routes/students\')` in the app.',
  ],
  mistakes: [
    { mistake: 'Destructuring from a module involved in a cycle.', fix: 'Values may be undefined at load time.' },
    { mistake: 'Requiring a large module in a hot path.', fix: 'It is cached, but the first load blocks.' },
  ],
  bestPractices: [
    'Use `module.exports = { ... }` for a clear API.',
    'Never reassign `exports`.',
    'Keep requires at the top of the file unless lazily loading on purpose.',
  ],
  interview: [
    { level: 'beginner', question: 'How do `require` and `module.exports` work together?', answer: 'A module assigns what it wants to share to `module.exports`, and `require` loads the file once, runs it inside the wrapper function, caches it and returns that exports object.' },
    { level: 'beginner', question: 'What is the difference between `exports` and `module.exports`?', answer: '`exports` is a variable initially pointing to `module.exports`; adding properties to it works, but reassigning it breaks the link and `require` still returns `module.exports`.' },
    { level: 'intermediate', question: 'What is the module wrapper function?', answer: 'Node wraps every CommonJS file in a function taking `exports`, `require`, `module`, `__filename` and `__dirname`, which gives each file its own scope and those local variables.' },
    { level: 'intermediate', question: 'How does require resolve \'./services\'?', answer: 'It tries \'./services.js\', \'.json\' and \'.node\', then treats it as a folder and loads its package.json `main` or `index.js`.' },
    { level: 'advanced', question: 'What happens when two CommonJS modules require each other?', answer: 'The second module receives the first module\'s partially completed exports object from the cache, so values assigned later are missing at that time.' },
    { level: 'scenario', question: 'A legacy app occasionally gets "x is not a function" right after startup and the stack shows two modules requiring each other. How do you fix it?', answer: 'Break the cycle by moving the shared function into its own module, injecting the dependency, or requiring it lazily inside the function that uses it instead of at the top.' },
    { level: 'production', question: 'How can CommonJS code use an ES-module-only package?', answer: 'In recent Node (20.19+/22.12+) `require()` can load synchronous ES modules directly; otherwise use dynamic `await import(\'pkg\')` inside an async function.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Exports', task: 'Show the exports reassignment bug and fix it.', expected: 'The fixed module exports a function.' },
    { level: 'intermediate', title: 'Resolve', task: 'Create a folder module with index.js and load it.', expected: 'require.resolve shows the path.' },
    { level: 'advanced', title: 'Cycle', task: 'Reproduce and fix a circular dependency.', expected: 'Both modules see complete exports.' },
  ],
  quiz: [
    { question: 'What does exports = {...} export?', options: ['The object', 'An empty object', 'An error'], answer: 1, explanation: 'It breaks the reference.' },
    { question: 'Which file does require(\'./lib\') load for a folder?', options: ['lib.mjs', 'lib/index.js', 'lib/main.js always'], answer: 1, explanation: 'Unless package.json main says otherwise.' },
    { question: 'Is require synchronous?', options: ['Yes', 'No', 'Only for JSON'], answer: 0, explanation: 'It blocks until loaded.' },
  ],
  diagrams: [],
};
