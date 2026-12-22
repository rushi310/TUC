import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'modules',
  title: 'Modules',
  level: 'intermediate',
  minutes: 30,
  summary: 'Dividing code into files with import and export, how modules are loaded and run, loading on demand, and the difference from CommonJS.',

  definition: [
    'A module is a file with its own scope. What others may use is marked with `export`. What it needs itself is fetched with `import`.',
    'These are the official ES modules (ESM). Node.js also knows the older system CommonJS with `require` and `module.exports`.',
  ],
  why: [
    'Without modules, all scripts share one global space, and names collide.',
    'Dependencies are visible at the top of each file. Tools can find unused code and split the program into parts that are loaded when needed.',
  ],
  internals: [
    'Loading has three steps. The engine reads all files and follows the imports, then connects the names, and only then runs the code, with dependencies first.',
    'Each module runs only once, however often it is imported. All users share the same instance and its state.',
    'Imports are live connections, not copies. If the module changes an exported variable, importers see the new value. They cannot assign to it themselves.',
    'Modules always use strict mode, `this` is `undefined` at the top level, and `await` is allowed there.',
    'In the browser, `<script type="module">` is executed after the HTML has been parsed, like `defer`. Files from other origins need CORS headers.',
    'Static imports can be analysed without running the code. Bundlers use this to remove unused exports (tree shaking). `import()` with brackets loads at run time and returns a promise.',
  ],
  syntax: [
    {
      title: 'export and import',
      level: 'beginner',
      language: 'javascript',
      code: `// math.js
export const PI = 3.14;
export function area(r) { return PI * r * r; }
export default class Circle {}             // at most one default export
// export { area as circleArea };          // rename

// main.js
import Round, { PI as pi, area as circleArea } from './math.js';   // default: any name
import * as math from './math.js';         // everything as one object
import './setup.js';                       // only run it
import config from './config.json' with { type: 'json' };

// Load on demand
const lazyMath = await import('./math.js');   // lazyMath.area(2)

// index.js: pass on from other files
export { area as surface } from './math.js';
export * from './colors.js';`,
    },
    {
      title: 'In the browser and in Node.js',
      level: 'beginner',
      language: 'html',
      code: `<script type="importmap">
  { "imports": { "utils/": "/js/utils/" } }
</script>
<script type="module" src="/js/main.js"></script>

<!-- Node.js: file name ends with .mjs, or "type": "module" in package.json -->`,
    },
  ],
  examples: [
    {
      title: 'Using built-in modules',
      level: 'beginner',
      language: 'javascript',
      filename: 'builtin.mjs',
      code: `import { basename, extname } from 'node:path';
import * as os from 'node:os';
import assert from 'node:assert/strict';

const file = '/courses/css/grid.pdf';
console.log(basename(file), extname(file));
console.log(typeof os.cpus, os.EOL.length > 0);

assert.equal(basename(file, '.pdf'), 'grid');
console.log('assertion passed');

console.log(typeof this, import.meta.url.startsWith('file:'));`,
      output: `grid.pdf .pdf
function true
assertion passed
undefined true`,
      runnable: true,
      steps: [
        'Curly brackets take single named exports.',
        '`* as os` collects all exports in one object.',
        'Without brackets, you take the default export.',
        'In a module, `this` is `undefined` at the top level. `import.meta.url` gives the address of the file.',
      ],
    },
    {
      title: 'A project of several files',
      level: 'intermediate',
      language: 'javascript',
      filename: 'project.mjs',
      code: `import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// The files of the small project
const files = {
  'counter.mjs': \`
    console.log('counter.mjs is running');
    export let count = 0;
    export function increase() { count++; }\`,
  'a.mjs': \`
    import { count, increase } from './counter.mjs';
    increase();
    export const seen = () => count;\`,
  'main.mjs': \`
    import { count, increase } from './counter.mjs';
    import { seen } from './a.mjs';
    console.log('start:', count);
    increase();
    console.log('main sees', count, '| a sees', seen());
    try { count = 100; } catch (error) { console.log(error.message); }\`,
};

const folder = await mkdtemp(join(tmpdir(), 'modules-'));
for (const [name, code] of Object.entries(files)) await writeFile(join(folder, name), code);
await import(pathToFileURL(join(folder, 'main.mjs')));
await rm(folder, { recursive: true });`,
      output: `counter.mjs is running
start: 1
main sees 2 | a sees 2
Assignment to constant variable.`,
      runnable: true,
      steps: [
        'The program writes three small files and starts `main.mjs`, so that you can try everything at once.',
        '`counter.mjs` is imported twice but runs only once.',
        '`a.mjs` runs before `main.mjs`, because it is a dependency. So the counter already stands at 1.',
        'Both files see the same current value, because imports are live connections.',
        'An importer cannot assign to the variable. Only the module itself can change it.',
      ],
    },
    {
      title: 'Loading on demand, circles and CommonJS',
      level: 'advanced',
      language: 'javascript',
      filename: 'advanced.mjs',
      code: `import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const folder = await mkdtemp(join(tmpdir(), 'modules-'));
const save = (name, code) => writeFile(join(folder, name), code);
const load = (name) => import(pathToFileURL(join(folder, name)));

await save('report.mjs', 'console.log("report loaded"); export default (n) => "report " + n;');
await save('x.mjs', 'import { y } from "./y.mjs"; export const x = "x"; export const both = () => x + y;');
await save('y.mjs', 'import { x } from "./x.mjs"; export const y = "y"; export const later = () => x; export let early; try { early = x; } catch (e) { early = e.name; }');
await save('old.cjs', 'exports.version = 1; exports.next = () => { exports.version++; };');

console.log('before');
const { default: createReport } = await load('report.mjs');
await load('report.mjs');
console.log(createReport(1));

const { both } = await load('x.mjs');
const { early, later } = await load('y.mjs');
console.log(both(), later(), early);

const require = createRequire(import.meta.url);
let { version, next } = require(join(folder, 'old.cjs'));
next();
console.log(version, require(join(folder, 'old.cjs')).version);

try {
  await load('missing.mjs');
} catch (error) {
  console.log(error.code);
}
await rm(folder, { recursive: true });`,
      output: `before
report loaded
report 1
xy x ReferenceError
1 2
ERR_MODULE_NOT_FOUND`,
      runnable: true,
      steps: [
        'With `import()`, the file is loaded only when the line is reached. In a web app, this makes the start faster.',
        'A second load returns the same module without running it again.',
        '`x.mjs` and `y.mjs` import each other. Functions that run later work. Access while loading fails, because `x` has no value yet.',
        'In CommonJS, destructuring copies the value. So `version` stays 1, although the module has changed it.',
        'A failed `import()` rejects the promise. In a web app, this happens after a new release if old files no longer exist.',
      ],
    },
  ],
  lineByLine: [
    { code: "import { area } from './math.js'", note: 'Named import. The name must match the export.' },
    { code: 'export default …', note: 'One per file. The importer chooses the name.' },
    { code: "await import('./report.mjs')", note: 'Loads on demand and returns all exports as an object.' },
    { code: 'import.meta.url', note: 'The address of the current module.' },
  ],
  realWorld: [
    'Angular loads pages on demand with `loadComponent: () => import("./page")`. Each import becomes a separate file in the build.',
    'New npm packages are often published only as ES modules. Since versions 20.19 and 22.12, Node.js can load them with `require` too, unless they use top-level `await`.',
    'Vite serves modules directly to the browser during development, so it starts quickly.',
  ],
  mistakes: [
    { mistake: 'Leaving out the file extension in the browser or in Node.js: `"./math"`.', fix: 'Write `"./math.js"`. Only bundlers add it.' },
    { mistake: 'Opening a page with modules by double-click.', fix: 'Modules need a server, because `file://` is blocked by CORS.' },
    { mistake: 'Mixing `require` and `import` in one file.', fix: 'Choose one system per project, preferably ESM.' },
    { mistake: 'Modules that import each other.', fix: 'Move the shared part into a third module.' },
    { mistake: 'Large index files that export everything.', fix: 'They slow down tools and hinder tree shaking. Import directly.' },
  ],
  bestPractices: [
    'Prefer named exports, since they are easier to rename and find.',
    'Give each module one task.',
    'Avoid effects while loading, such as requests or DOM changes.',
    'Export as little as possible.',
    'Use `import()` for large and rarely used parts.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a named and a default export?', answer: 'A module can have many named exports, which are imported with their names in curly brackets. It can have one default export, which is imported without brackets under any name. Named exports are easier for editors to find and rename.' },
    { level: 'beginner', question: 'Why are modules better than several normal script files?', answer: 'Each module has its own scope, so names do not collide. Dependencies are stated with `import`, so the order is right automatically. Modules run in strict mode and only once. Tools can remove unused code.' },
    { level: 'intermediate', question: 'What are the differences between ES modules and CommonJS?', answer: 'ESM uses `import` and `export`, can be analysed statically, loads asynchronously and gives live connections. CommonJS uses `require` and `module.exports`, loads synchronously at run time, and destructured values are copies. ESM has no `__dirname`, but `import.meta.dirname` in newer Node.js versions. In browsers only ESM exists.' },
    { level: 'intermediate', question: 'What is a dynamic import, and when do you use it?', answer: '`import("./file.js")` is an expression that loads a module at run time and returns a promise for its exports. It is used for pages and dialogs that not everyone opens, for large libraries such as charts, and for conditions, such as loading one language. Bundlers create a separate file for it.' },
    { level: 'advanced', question: 'What is tree shaking, and what prevents it?', answer: 'The bundler removes exports that nobody uses. This works because static imports are known without running the code. It is prevented by CommonJS, by effects while loading, which the bundler must keep, and by accessing exports dynamically. Packages can state `"sideEffects": false` in `package.json`, if this is true.' },
    { level: 'scenario', question: 'After a release, some users get "Failed to fetch dynamically imported module". What is happening?', answer: 'Their page is from the old release and asks for a file with an old hash, which no longer exists. Keep the files of the last releases on the server for some time. Catch the error when changing the page, and reload once, with protection against an endless loop. `index.html` must not be cached for long. Check too whether the server answers missing files with `index.html` instead of 404, since this hides the problem.' },
    { level: 'production', question: 'How do you find and remove circular dependencies in a large code base?', answer: 'Tools such as `madge --circular` or the ESLint rule `import/no-cycle` list them. Often two files share a type or constant, which belongs in a third file, or index files create the circle. Types alone can be imported with `import type`, which disappears in the build. Define layers, for example features may use shared code but not the reverse, and check this in CI, so that no new circles arise.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Split up', task: 'Divide a script of 100 lines into three modules with clear tasks.', expected: 'Only the necessary functions are exported, and the page works through a local server.' },
    { level: 'intermediate', title: 'On demand', task: 'Load a chart library only when a button is pressed.', expected: 'The Network panel shows the file only after the click, and an error is reported to the user.' },
    { level: 'advanced', title: 'Break the circle', task: 'Resolve a circular dependency between `user.js` and `order.js`.', expected: '`madge --circular` reports nothing any more, and the public functions are unchanged.' },
  ],
  quiz: [
    { question: 'How often does a module run that is imported by three files?', options: ['Three times', 'Once', 'Not at all', 'Once per function call'], answer: 1, explanation: 'The result is stored and shared.' },
    { question: 'What does import("./a.js") return?', options: ['The default export', 'A promise for the exports', 'undefined', 'The source text'], answer: 1, explanation: 'Dynamic imports are asynchronous.' },
    { question: 'Can an importer assign a new value to an imported variable?', options: ['Yes', 'No', 'Only with let', 'Only in strict mode'], answer: 1, explanation: 'Imports are read-only connections. Only the exporting module can change them.' },
  ],
  diagrams: [],
};
