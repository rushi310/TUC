import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'es-modules',
  title: 'ES Modules',
  level: 'intermediate',
  minutes: 16,
  summary: 'ES Modules in Node.js 24: import and export syntax, the "type": "module" field and .mjs/.cjs extensions, live bindings, top-level await, dynamic import(), import.meta, and interoperability with CommonJS through default imports, createRequire and require(esm).',

  definition: [
    'ES Modules (ESM) are the standard JavaScript module system: files declare dependencies with static `import` statements and expose values with `export`, and the loader resolves the whole graph before running any code.',
  ],
  why: [
    'ESM is the format browsers, Deno, Bun and modern npm packages share; it enables static analysis, tree shaking and top-level await, and new Node projects and libraries increasingly ship ESM only.',
  ],
  internals: [
    'A file is treated as ESM when it ends in `.mjs`, or ends in `.js` and the nearest package.json has `"type": "module"`; `.cjs` always means CommonJS.',
    'Imports are live, read-only bindings: if the exporting module changes a `let` export, importers see the new value, but they cannot assign to it.',
    'Relative imports need the full file name including the extension (`./grades.js`), unlike `require`, and `__dirname`/`__filename` do not exist; use `import.meta.dirname` and `import.meta.filename` (Node 20.11+).',
    '`await import(specifier)` loads a module at run time and returns a promise for its namespace object; it works in both ESM and CommonJS.',
    'Interop: ESM can import CommonJS (`module.exports` becomes the default export), use `createRequire` for `require`, and since Node 22.12 and 20.19 CommonJS can `require()` synchronous ES modules without a flag.',
  ],
  syntax: [
    {
      title: 'Named and default exports across two files',
      level: 'beginner',
      language: 'javascript',
      code: `// --- grades.js
// package.json has "type": "module"
export const PASS_MARK = 40;
export function grade(mark) { return mark >= PASS_MARK ? 'pass' : 'fail'; }
export default function describe(name, mark) { return \`\${name}: \${grade(mark)}\`; }

// --- app.js
import describe, { PASS_MARK, grade as gradeOf } from './grades.js';
console.log(PASS_MARK, gradeOf(55), describe('Asha', 91));`,
    },
  ],
  examples: [
    {
      title: 'Live bindings and the module cache',
      level: 'beginner',
      language: 'javascript',
      filename: 'live-bindings.mjs',
      code: `// A data: URL lets one file act as a second module for this demo
const source = 'export let count = 0; export function increment() { count++; }';
const url = 'data:text/javascript,' + encodeURIComponent(source);

const counter = await import(url);
console.log('count before:', counter.count);
counter.increment();
console.log('count after:', counter.count);

try {
  counter.count = 99;              // imports are read-only for the importer
} catch (err) {
  console.log('assignment failed with', err.name);
}

const again = await import(url);
console.log('same module instance:', again === counter);`,
      output: `count before: 0
count after: 1
assignment failed with TypeError
same module instance: true`,
      runnable: true,
      steps: [
        '`count` is a live binding: the importer sees the value change after `increment()` runs inside the exporting module.',
        'Only the exporting module may change an export; assigning through the namespace throws because ES modules are always strict mode.',
        'A module is evaluated once per URL, so importing it again returns the same namespace object.',
      ],
    },
    {
      title: 'Interop with CommonJS and import.meta',
      level: 'intermediate',
      language: 'javascript',
      filename: 'interop.mjs',
      code: `import { createRequire } from 'node:module';
import path from 'node:path';          // default import = module.exports of the builtin
import { join } from 'node:path';      // named import of the same function

const require = createRequire(import.meta.url);
const os = require('node:os');           // CommonJS require from inside ESM

console.log('__filename defined:', typeof __filename !== 'undefined');
console.log('import.meta.filename is a string:', typeof import.meta.filename === 'string');
console.log('default and named import match:', path.join === join);
console.log('require works:', typeof os.cpus === 'function');
console.log('joined:', join('data', 'students.json').replace(/\\\\/g, '/'));`,
      output: `__filename defined: false
import.meta.filename is a string: true
default and named import match: true
require works: true
joined: data/students.json`,
      runnable: true,
      steps: [
        'ESM has no `__filename`, `__dirname`, `require` or `module`; `import.meta` replaces the first two.',
        'Importing a CommonJS module gives its `module.exports` as the default export; Node also detects named exports where it can.',
        '`createRequire` is the escape hatch for packages or JSON files that only work with `require`.',
      ],
    },
    {
      title: 'Optional and parallel dynamic imports',
      level: 'advanced',
      language: 'javascript',
      filename: 'dynamic.mjs',
      code: `async function loadOptional(specifier) {
  try {
    return await import(specifier);
  } catch (err) {
    if (err.code === 'ERR_MODULE_NOT_FOUND') return null;   // not installed: fall back
    throw err;                                              // real bugs still surface
  }
}

const fancyLogger = await loadOptional('tuc-fancy-logger-not-installed');
console.log('fancy logger available:', fancyLogger !== null);

const [{ createHash }, { promisify }] = await Promise.all([
  import('node:crypto'),
  import('node:util'),
]);
console.log('loaded in parallel:', typeof createHash, typeof promisify);

const brokenUrl = 'data:text/javascript,' + encodeURIComponent('export const x = ;');
try {
  await loadOptional(brokenUrl);
} catch (err) {
  console.log('syntax error rethrown:', err.name);
}`,
      output: `fancy logger available: false
loaded in parallel: function function
syntax error rethrown: SyntaxError`,
      runnable: true,
      steps: [
        'Dynamic `import()` lets a feature load only when needed, which keeps startup fast and dependencies optional.',
        'Checking `err.code` distinguishes "module missing" from "module broken"; swallowing every error would hide bugs.',
        '`Promise.all` starts several imports at once instead of loading them one after another.',
      ],
    },
  ],
  lineByLine: [
    { code: 'import { grade } from \'./grades\'', note: 'ESM does not add extensions; write \'./grades.js\' or Node throws ERR_MODULE_NOT_FOUND.' },
    { code: 'const dir = __dirname; // in an .mjs file', note: 'ReferenceError in ESM; use import.meta.dirname.' },
  ],
  realWorld: [
    'A TUC backend sets `"type": "module"`, imports Express and Mongoose with `import`, loads its config with top-level await before starting the server, and uses `import.meta.dirname` to locate its static files.',
  ],
  mistakes: [
    { mistake: 'Mixing require and import in the same .js file without a type field.', fix: 'Declare "type" in package.json and use one syntax per file.' },
    { mistake: 'Expecting a default import of a package that only has named exports.', fix: 'Check the package\'s exports and use named imports or import * as ns.' },
  ],
  bestPractices: [
    'Pick one module system per package and declare it with the `type` field.',
    'Always write the file extension in relative import paths.',
    'Use the `node:` prefix for built-in modules so they cannot be confused with npm packages.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Node decide whether a .js file is an ES module or CommonJS?', answer: 'It looks at the nearest package.json: `"type": "module"` makes .js files ESM, while a missing type or `"type": "commonjs"` makes them CommonJS; .mjs and .cjs override the field.' },
    { level: 'beginner', question: 'What is the difference between a named export and a default export?', answer: 'A module can have many named exports imported by their exact names in braces, but only one default export, which the importer can name anything; named exports are easier to refactor and tree-shake.' },
    { level: 'intermediate', question: 'What does "live binding" mean for ES module imports?', answer: 'An import is a read-only view of the exporting module\'s variable, not a copy, so when the exporter reassigns a `let` export every importer sees the updated value.' },
    { level: 'intermediate', question: 'How do you get the current file\'s directory in an ES module?', answer: 'Use `import.meta.dirname` (Node 20.11+), or on older versions `path.dirname(fileURLToPath(import.meta.url))`, because `__dirname` does not exist in ESM.' },
    { level: 'advanced', question: 'Why can static imports be tree-shaken while require calls usually cannot?', answer: 'Static import statements are fixed at the top level and analysable before execution, so bundlers know exactly which exports are used; require can be called conditionally with computed strings.' },
    { level: 'scenario', question: 'A CommonJS service must use a dependency that became ESM-only. What are your options?', answer: 'On Node 22.12+ or 20.19+ `require()` a synchronous ES module directly, otherwise use `await import()` inside an async function, or migrate the service to ESM; pinning the old CommonJS version only delays the problem.' },
    { level: 'production', question: 'How would you migrate a large Express codebase from CommonJS to ESM safely?', answer: 'Add `"type": "module"` on a branch, convert files with a codemod, add extensions to relative imports, replace __dirname and JSON requires, rename tooling configs to .cjs if needed, then run the full test suite and staging smoke tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Convert', task: 'Convert a two-file CommonJS calculator to ES modules with named and default exports.', expected: 'It runs with "type": "module".' },
    { level: 'intermediate', title: 'Paths', task: 'Read a JSON file next to an ES module using import.meta.dirname.', expected: 'Works from any working directory.' },
    { level: 'advanced', title: 'Plugins', task: 'Load every plugin file in a folder with dynamic import and Promise.all.', expected: 'Missing plugins are reported, not fatal.' },
  ],
  quiz: [
    { question: 'Which file extension is always treated as an ES module?', options: ['.js', '.mjs', '.cjs'], answer: 1, explanation: 'The .mjs extension is ESM regardless of package.json, and .cjs is always CommonJS.' },
    { question: 'What replaces __dirname in an ES module?', options: ['process.cwd()', 'import.meta.dirname', 'module.path'], answer: 1, explanation: 'process.cwd() is the launch directory, not the file\'s directory, so it is a different value.' },
    { question: 'What does await import(\'x\') return?', options: ['The default export', 'A promise for the module namespace', 'A require function'], answer: 1, explanation: 'Dynamic import resolves to the namespace object holding every export, including default.' },
  ],
  diagrams: [],
};
