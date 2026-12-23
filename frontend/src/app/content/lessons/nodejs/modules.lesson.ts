import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'modules',
  title: 'Modules',
  level: 'beginner',
  minutes: 12,
  summary: 'Modules in Node.js: why code is split into modules, the two module systems (CommonJS and ES modules), how Node decides which one a file uses, module scope, caching, resolution of relative paths, packages and built-ins, and organising a project into modules.',

  definition: [
    'A module is a file whose variables are private by default and which explicitly exports what other files may use; Node supports CommonJS (`require`) and ECMAScript modules (`import`).',
  ],
  why: [
    'Modules keep code organised, testable and reusable, and the module system determines how dependencies load, which matters for tooling, tree-shaking and interoperability.',
  ],
  internals: [
    '`.cjs` files are CommonJS, `.mjs` files are ES modules, and `.js` follows the nearest package.json `"type"` field (`"commonjs"` by default).',
    'Each module has its own scope; top-level variables are not globals.',
    'Modules are cached after the first load, so they run once and share state.',
    'Specifiers: relative (`./util.js`), bare (`express`, resolved from node_modules) and built-in (`node:fs`).',
    'Modern Node (22.12+, 20.19+) can `require()` synchronous ES modules, easing migration.',
  ],
  syntax: [
    {
      title: 'Exporting and importing',
      level: 'beginner',
      language: 'javascript',
      code: `// --- grades.mjs
export function average(marks) { return marks.reduce((a, b) => a + b, 0) / marks.length; }
// --- main.mjs
import { average } from './grades.mjs';`,
    },
  ],
  examples: [
    {
      title: 'Module scope',
      level: 'beginner',
      language: 'javascript',
      filename: 'scope.js',
      code: `// In a CommonJS module, top-level declarations are private to the file
const secret = 'module-private';
var alsoPrivate = 42;

console.log('secret on globalThis:', 'secret' in globalThis);
console.log('var on globalThis:', 'alsoPrivate' in globalThis);
console.log('module wrapper values exist:', typeof module, typeof exports, typeof require);
console.log('__filename ends with scope.js or main.cjs:', /(scope\\.js|main\\.cjs)$/.test(__filename));`,
      output: `secret on globalThis: false
var on globalThis: false
module wrapper values exist: object object function
__filename ends with scope.js or main.cjs: true`,
      runnable: true,
      steps: [
        'Unlike a browser script, even `var` at the top of a module stays local.',
        'Node wraps CommonJS files in a function that provides `module`, `exports`, `require`, `__filename` and `__dirname`.',
        'Sharing values between files requires explicit exports.',
      ],
    },
    {
      title: 'How Node picks the module system',
      level: 'intermediate',
      language: 'bash',
      filename: 'detect.sh',
      code: `mkdir demo && cd demo
echo 'export const x = 1; console.log(typeof require)' > a.mjs
echo 'module.exports = 1; console.log(typeof require)' > b.cjs
echo 'console.log(typeof require)' > c.js

node a.mjs        # ES module because of .mjs
node b.cjs        # CommonJS because of .cjs
node c.js         # no package.json: CommonJS

echo '{ "type": "module" }' > package.json
node c.js         # now an ES module`,
      output: `undefined
function
function
undefined`,
      steps: [
        '`require` does not exist in ES modules, which makes a quick check.',
        '`.mjs` and `.cjs` always win; `.js` depends on the nearest package.json.',
        'Setting `"type": "module"` changes every `.js` file in that package.',
      ],
    },
    {
      title: 'Module caching and shared state',
      level: 'advanced',
      language: 'javascript',
      filename: 'cache.js',
      code: `const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tuc-mod-'));
const counterFile = path.join(dir, 'counter.js');
fs.writeFileSync(counterFile, \`
  console.log('counter module evaluated');
  let count = 0;
  module.exports = { next: () => ++count };
\`);

const a = require(counterFile);
const b = require(counterFile);
console.log('same object:', a === b);
console.log(a.next(), b.next(), a.next());

delete require.cache[require.resolve(counterFile)];
const c = require(counterFile);
console.log('after cache delete:', c.next());
fs.rmSync(dir, { recursive: true });`,
      output: `counter module evaluated
same object: true
1 2 3
counter module evaluated
after cache delete: 1`,
      runnable: true,
      steps: [
        'The module body runs once; later `require` calls return the cached exports.',
        'Because the object is shared, modules can act as singletons (configuration, connection pools).',
        'Deleting from `require.cache` forces re-evaluation, which is mainly useful in tests.',
      ],
    },
  ],
  lineByLine: [
    { code: 'import { x } from \'./util\' // in an ES module', note: 'ES modules need the full file extension: \'./util.js\'.' },
    { code: 'const fs = require(\'fs\') in a .mjs file', note: 'require is not defined in ES modules; use import.' },
  ],
  realWorld: [
    'The TUC backend is organised into config, models, services, controllers and routes modules, each exporting a focused API.',
  ],
  mistakes: [
    { mistake: 'Relying on module-level mutable state across tests.', fix: 'Reset or inject state.' },
    { mistake: 'Mixing "type": "module" with CommonJS syntax in .js files.', fix: 'Rename to .cjs or convert.' },
  ],
  bestPractices: [
    'One responsibility per module.',
    'Export a small, explicit API.',
    'Avoid circular dependencies.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a module in Node.js?', answer: 'A file with its own scope that exposes a chosen API through exports and loads other modules explicitly, keeping code encapsulated and reusable.' },
    { level: 'beginner', question: 'What two module systems does Node support?', answer: 'CommonJS, with `require` and `module.exports`, loaded synchronously; and ECMAScript modules, with `import` and `export`, loaded asynchronously with static structure.' },
    { level: 'intermediate', question: 'How does Node decide whether a .js file is CommonJS or an ES module?', answer: 'It looks at the nearest package.json: `"type": "module"` makes .js files ES modules, otherwise they are CommonJS; .mjs and .cjs extensions override this.' },
    { level: 'intermediate', question: 'What does module caching mean?', answer: 'After the first load, Node stores the module\'s exports in a cache keyed by resolved path, so later imports return the same object without re-running the code.' },
    { level: 'advanced', question: 'What is a circular dependency and why is it a problem?', answer: 'Two modules that import each other; one sees the other\'s exports before they are fully initialised, causing undefined values, so restructure by extracting shared code into a third module.' },
    { level: 'scenario', question: 'A team wants to convert a large CommonJS codebase to ES modules. How would you approach it?', answer: 'Convert leaf modules first, use .mjs or "type": "module" per package, add file extensions, replace __dirname with import.meta.dirname, rely on require(esm) support in recent Node during transition, and test continuously.' },
    { level: 'production', question: 'How do bare specifiers like \'express\' get resolved?', answer: 'Node looks for a node_modules folder starting at the importing file\'s directory and walking up, then uses the package\'s `exports` (or `main`) field in package.json to find the entry file.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Scope', task: 'Show that top-level variables do not leak between two modules.', expected: 'Values stay private.' },
    { level: 'intermediate', title: 'Detect', task: 'Create .mjs, .cjs and .js files and predict which system each uses.', expected: 'Predictions match.' },
    { level: 'advanced', title: 'Cache', task: 'Demonstrate module caching with a counter.', expected: 'The body runs once.' },
  ],
  quiz: [
    { question: 'What is the default type for .js files without a type field?', options: ['ES module', 'CommonJS', 'Detected randomly'], answer: 1, explanation: 'commonjs is the default.' },
    { question: 'What happens on the second require of the same module?', options: ['It reruns', 'Cached exports are returned', 'An error'], answer: 1, explanation: 'Node caches a module after the first `require`, so later calls return the same exports object.' },
    { question: 'Which extension is always an ES module?', options: ['.js', '.cjs', '.mjs'], answer: 2, explanation: 'Files ending in `.mjs` are always treated as ES modules, whatever `package.json` says.' },
  ],
  diagrams: [],
};
