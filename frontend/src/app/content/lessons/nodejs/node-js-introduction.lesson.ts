import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'node-js-introduction',
  title: 'Node.js Introduction',
  level: 'beginner',
  minutes: 14,
  summary: 'What Node.js is and why it runs JavaScript outside the browser: how it differs from browser JavaScript, installing an LTS release, writing and running a first script, and experimenting in the REPL. Targets Node.js 24 LTS.',

  definition: [
    'Node.js is a JavaScript runtime built on Google\'s V8 engine and the libuv library that runs JavaScript on servers and developer machines, with APIs for files, networking, processes and more.',
  ],
  why: [
    'It lets one language serve the browser and the server, and its non-blocking I/O handles many concurrent connections with little memory, which suits APIs, real-time apps and tooling such as the Angular CLI.',
  ],
  internals: [
    'Browser JavaScript has `window`, `document` and the DOM; Node has `process`, `Buffer`, `require`/`import` of built-in modules like `node:fs`, and no DOM.',
    'Both share the language and many web APIs: `fetch`, `URL`, `setTimeout`, `structuredClone`, `AbortController`, `TextEncoder`.',
    'Install an even-numbered LTS release (for example Node 24) from nodejs.org or with a version manager (nvm, fnm, Volta); `node -v` and `npm -v` confirm it.',
    '`node file.js` runs a script; `node` alone opens the REPL; `node --watch file.js` restarts on change.',
  ],
  syntax: [
    {
      title: 'Checking the installation',
      level: 'beginner',
      language: 'bash',
      code: `$ node -v
v24.11.0
$ npm -v
11.6.1`,
    },
  ],
  examples: [
    {
      title: 'First Node.js application',
      level: 'beginner',
      language: 'javascript',
      filename: 'hello.js',
      code: `const os = require('node:os');

const name = 'TUC learner';
console.log(\`Hello, \${name}!\`);
console.log('Running on Node', typeof process.versions.node === 'string' ? 'yes' : 'no');
console.log('Has a DOM:', typeof document !== 'undefined');
console.log('Line separator length:', os.EOL.length > 0);`,
      output: `Hello, TUC learner!
Running on Node yes
Has a DOM: false
Line separator length: true`,
      runnable: true,
      steps: [
        'Save the file and run `node hello.js` in a terminal.',
        '`require(\'node:os\')` loads a built-in module; there is no `<script>` tag.',
        '`document` is undefined because Node has no browser page.',
      ],
    },
    {
      title: 'Browser vs Node globals',
      level: 'intermediate',
      language: 'javascript',
      filename: 'globals.js',
      code: `const names = ['globalThis', 'process', 'Buffer', 'fetch', 'URL', 'setTimeout', 'window', 'document'];
for (const n of names) {
  console.log(n.padEnd(13), typeof globalThis[n] === 'undefined' ? 'missing' : 'available');
}`,
      output: `globalThis    available
process       available
Buffer        available
fetch         available
URL           available
setTimeout    available
window        missing
document      missing`,
      runnable: true,
      steps: [
        'Node 18+ provides `fetch` globally, so HTTP calls work like in the browser.',
        '`process` and `Buffer` are Node-only; `window`, `document` and storage are browser-only.',
        'Code shared between browser and server must use only the common globals.',
      ],
    },
    {
      title: 'Using the REPL',
      level: 'advanced',
      language: 'text',
      filename: 'repl-session.txt',
      code: `$ node
Welcome to Node.js v24.11.0.
Type ".help" for more information.
> const nums = [3, 1, 2]
undefined
> nums.toSorted()
[ 1, 2, 3 ]
> _
[ 1, 2, 3 ]
> await Promise.resolve('top-level await works')
'top-level await works'
> .editor
// Entering editor mode (Ctrl+D to finish, Ctrl+C to cancel)
function square(x) { return x * x; }
square(7)
49
> .exit`,
      output: `Each expression's value is printed immediately.
_ holds the last result; .editor accepts multi-line code; .exit (or Ctrl+D twice) quits.`,
      steps: [
        'The REPL (read-eval-print loop) is ideal for trying APIs quickly.',
        '`const` declarations print `undefined` because a declaration has no value.',
        'Top-level `await` is allowed in the REPL and in ES modules.',
      ],
    },
  ],
  lineByLine: [
    { code: 'document.getElementById(\'app\') in a Node script', note: 'ReferenceError: document is not defined.' },
    { code: 'Installing an odd-numbered "Current" release on a production server', note: 'Short support window; prefer LTS.' },
  ],
  realWorld: [
    'The TUC backend, the Angular build tools and many CLIs (eslint, prettier, vite) are Node programs.',
  ],
  mistakes: [
    { mistake: 'Thinking Node is a language or a framework.', fix: 'It is a runtime; Express is a framework on top.' },
    { mistake: 'Mixing browser-only code into server files.', fix: 'Keep shared code to common APIs.' },
  ],
  bestPractices: [
    'Use an LTS release in production and pin it with `engines` and `.nvmrc`.',
    'Use the `node:` prefix for built-in modules.',
    'Learn the event loop early; it explains most Node behaviour.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Node.js?', answer: 'A JavaScript runtime that combines the V8 engine with libuv and built-in modules so JavaScript can run outside the browser, for servers, scripts and command-line tools.' },
    { level: 'beginner', question: 'How is JavaScript in Node.js different from JavaScript in the browser?', answer: 'The language is the same, but Node has no DOM or `window`; instead it provides `process`, `Buffer`, file system, networking and module APIs, while sharing web APIs like `fetch` and `URL`.' },
    { level: 'intermediate', question: 'Why choose an LTS release of Node.js?', answer: 'Even-numbered LTS releases receive security and bug fixes for about 30 months, so production systems stay supported, while odd releases are short-lived and meant for trying new features.' },
    { level: 'intermediate', question: 'What is the REPL and when is it useful?', answer: 'The read-eval-print loop started by running `node` alone; it evaluates expressions immediately and is useful for exploring APIs, testing snippets and debugging small ideas.' },
    { level: 'advanced', question: 'What kinds of applications is Node.js good and less good at?', answer: 'It excels at I/O-heavy work such as APIs, real-time apps, proxies and tooling; it is weaker at long CPU-heavy computations on the main thread, which need worker threads or other services.' },
    { level: 'scenario', question: 'A teammate\'s script works on their laptop but fails on the server with "fetch is not defined". What do you check?', answer: 'The Node version on the server: global `fetch` exists from Node 18, so an old runtime lacks it. Align versions with `engines` and `.nvmrc` and upgrade to a supported LTS.' },
    { level: 'production', question: 'How do you standardise the Node.js version across a team and CI?', answer: 'Commit `.nvmrc` or a Volta pin, declare `engines` in package.json (optionally with `engine-strict`), use the same version in CI and Docker images, and upgrade deliberately between LTS lines.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Install', task: 'Install Node LTS and print node and npm versions.', expected: 'Both commands print versions.' },
    { level: 'intermediate', title: 'Globals', task: 'Write a script that reports which browser globals exist in Node.', expected: 'The output distinguishes common and browser-only globals.' },
    { level: 'advanced', title: 'REPL', task: 'Use the REPL to explore Array methods and save a session with .save.', expected: 'A file containing the session exists.' },
  ],
  quiz: [
    { question: 'Which is NOT available in Node by default?', options: ['process', 'fetch', 'document'], answer: 2, explanation: 'Node has no browser DOM, so globals such as `document` and `window` do not exist.' },
    { question: 'Which release line suits production?', options: ['Even-numbered LTS', 'Odd-numbered Current', 'Nightly'], answer: 0, explanation: 'LTS is supported longest.' },
    { question: 'What does `node` with no arguments start?', options: ['A web server', 'The REPL', 'npm'], answer: 1, explanation: 'It opens the interactive REPL.' },
  ],
  diagrams: ['fullstack-architecture'],
};
