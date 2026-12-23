import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'core-modules',
  title: 'Core Modules',
  level: 'intermediate',
  minutes: 12,
  summary: 'A tour of Node.js built-in modules: what each core module is for, the node: import prefix, how to load them with CommonJS and ES modules, and which global web APIs replace older modules.',

  definition: [
    'Core modules are the libraries shipped inside Node.js itself, such as `fs`, `path`, `http`, `crypto` and `events`, available without installing anything.',
  ],
  why: [
    'Knowing the standard library avoids unnecessary dependencies, which reduces supply-chain risk and install size.',
  ],
  internals: [
    'Files and paths: `fs`, `fs/promises`, `path`, `url`; system: `os`, `process`, `child_process`, `worker_threads`, `cluster`.',
    'Networking: `http`, `https`, `http2`, `net`, `dns`, `tls`; data: `buffer`, `stream`, `zlib`, `crypto`, `string_decoder`.',
    'Utilities: `events`, `util`, `assert`, `timers/promises`, `readline`, `perf_hooks`, `test` (the built-in test runner).',
    'The `node:` prefix (`require(\'node:fs\')`) makes it explicit that the module is built in and cannot be shadowed by an npm package; some newer modules such as `node:test` and `node:sqlite` require it.',
  ],
  syntax: [
    {
      title: 'Importing core modules',
      level: 'beginner',
      language: 'javascript',
      code: `const fs = require('node:fs/promises');      // CommonJS
// import { readFile } from 'node:fs/promises';  // ES module`,
    },
  ],
  examples: [
    {
      title: 'Listing core modules',
      level: 'beginner',
      language: 'javascript',
      filename: 'builtins.js',
      code: `const { builtinModules, isBuiltin } = require('node:module');

const wanted = ['fs', 'path', 'http', 'crypto', 'events', 'stream', 'zlib', 'os'];
console.log('all present:', wanted.every((m) => builtinModules.includes(m)));
console.log('node:test is built in:', isBuiltin('node:test'));
console.log('express is built in:', isBuiltin('express'));`,
      output: `all present: true
node:test is built in: true
express is built in: false`,
      runnable: true,
      steps: [
        '`builtinModules` lists modules shipped with this Node version.',
        '`isBuiltin` checks a specifier, including `node:`-prefixed ones.',
        'Packages like Express must be installed with npm.',
      ],
    },
    {
      title: 'Zero-dependency utility script',
      level: 'intermediate',
      language: 'javascript',
      filename: 'gzip-file.js',
      code: `const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const zlib = require('node:zlib');
const { pipeline } = require('node:stream/promises');

(async () => {
  const src = path.join(os.tmpdir(), 'tuc-app.log');
  const dest = src + '.gz';
  await fsp.writeFile(src, 'GET /api/v1/courses 200\\n'.repeat(1000));
  await pipeline(fs.createReadStream(src), zlib.createGzip(), fs.createWriteStream(dest));
  const [a, b] = await Promise.all([fsp.stat(src), fsp.stat(dest)]);
  console.log('original bytes:', a.size);
  console.log('compressed is smaller:', b.size < a.size / 10);
  const back = zlib.gunzipSync(await fsp.readFile(dest)).toString();
  console.log('round trip ok:', back.length === a.size);
  await Promise.all([fsp.rm(src), fsp.rm(dest)]);
})();`,
      output: `original bytes: 24000
compressed is smaller: true
round trip ok: true`,
      runnable: true,
      steps: [
        '`fs`, `zlib`, `stream`, `path` and `os` together build a useful tool with no npm install.',
        '`pipeline` streams data and handles errors and cleanup.',
        'Repetitive text compresses well, so the gzip file is far smaller.',
      ],
    },
    {
      title: 'Global web APIs replacing modules',
      level: 'advanced',
      language: 'javascript',
      filename: 'web-apis.mjs',
      code: `// No imports needed for these in modern Node
const url = new URL('https://api.college.test/students?page=2&size=20');
console.log(url.searchParams.get('page'));

const id = crypto.randomUUID();
console.log('uuid format ok:', /^[0-9a-f-]{36}$/.test(id));

const bytes = new TextEncoder().encode('Asha');
console.log(bytes.length, new TextDecoder().decode(bytes));

const copy = structuredClone({ when: new Date(0), tags: new Set(['a']) });
console.log(copy.when instanceof Date, copy.tags.has('a'));

const signal = AbortSignal.timeout(1000);
console.log('fetch available:', typeof fetch === 'function', 'signal aborted:', signal.aborted);`,
      output: `2
uuid format ok: true
4 Asha
true true
fetch available: true signal aborted: false`,
      runnable: true,
      steps: [
        '`URL`, `crypto.randomUUID`, `TextEncoder`, `structuredClone`, `AbortSignal` and `fetch` are global.',
        'They replace packages such as `uuid`, `node-fetch` and deep-clone libraries.',
        'Code using them also runs in browsers, which helps shared utilities.',
      ],
    },
  ],
  lineByLine: [
    { code: 'npm install path', note: 'An unrelated npm package, not the core module; use node:path.' },
    { code: 'const uuid = require(\'uuid\'); for simple random ids', note: 'crypto.randomUUID() is built in.' },
  ],
  realWorld: [
    'A CLI that compresses log files uses only `fs`, `zlib`, `stream/promises` and `path`, with zero npm dependencies.',
  ],
  mistakes: [
    { mistake: 'Assuming every core module has a promise API.', fix: 'Check for /promises variants.' },
    { mistake: 'Using deprecated modules like url.parse or domain.', fix: 'Use the WHATWG URL class and proper error handling.' },
  ],
  bestPractices: [
    'Check the standard library before adding a package.',
    'Use the `node:` prefix everywhere.',
    'Prefer promise APIs (`fs/promises`, `timers/promises`, `stream/promises`).',
  ],
  interview: [
    { level: 'beginner', question: 'What are core modules in Node.js?', answer: 'Modules compiled into the Node binary, such as fs, path, http, crypto, events and stream, which are available without npm and are documented with stability levels.' },
    { level: 'beginner', question: 'Why use the `node:` prefix when importing built-in modules?', answer: 'It makes the intent explicit, avoids confusion with npm packages of the same name, works in both CommonJS and ES modules, and is required for some newer modules like `node:test`.' },
    { level: 'intermediate', question: 'Which core modules would you use to build a basic HTTP API without frameworks?', answer: '`http` for the server, `url` or the global URL class for parsing, `fs/promises` for static files, `crypto` for hashing or ids, `events` for internal notifications and `zlib` for compression.' },
    { level: 'intermediate', question: 'Which web-standard APIs are globally available in modern Node?', answer: '`fetch`, `URL`, `URLSearchParams`, `AbortController`, `TextEncoder`, `structuredClone`, `crypto.randomUUID`, `Blob`, Web Streams, `performance` and timers, among others.' },
    { level: 'advanced', question: 'How do you check whether a module name refers to a built-in?', answer: 'Use `isBuiltin` or `builtinModules` from `node:module`, or simply use the `node:` prefix so resolution never falls back to node_modules.' },
    { level: 'scenario', question: 'A security review flags 40 small npm dependencies in a CLI. How do you reduce them?', answer: 'Replace those covered by core modules or web APIs (uuid, node-fetch, mkdirp, rimraf, deep-clone), audit the rest, and keep only well-maintained packages that add clear value.' },
    { level: 'production', question: 'How do you track which core APIs are stable enough for production use?', answer: 'Check the stability index in the Node documentation (deprecated, experimental, stable), watch for experimental warnings at runtime, and pin the Node LTS version that supports the features you use.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Tour', task: 'Write a script that prints whether 10 module names are built in.', expected: 'Express is reported as not built in.' },
    { level: 'intermediate', title: 'Tool', task: 'Build a gzip utility using only core modules.', expected: 'It compresses and verifies a file.' },
    { level: 'advanced', title: 'Replace', task: 'Replace uuid and node-fetch in a small project with built-ins.', expected: 'Tests still pass with fewer dependencies.' },
  ],
  quiz: [
    { question: 'What does the node: prefix guarantee?', options: ['Faster loading', 'The built-in module is used', 'ES module syntax'], answer: 1, explanation: 'It cannot resolve to node_modules.' },
    { question: 'Which is NOT a core module?', options: ['zlib', 'events', 'express'], answer: 2, explanation: 'Express is a third-party package installed from npm; core modules such as `fs` and `http` ship with Node.' },
    { question: 'Which global replaces the uuid package for v4 ids?', options: ['crypto.randomUUID()', 'URL', 'structuredClone'], answer: 0, explanation: '`crypto.randomUUID()` is built into Node and browsers and generates v4 UUIDs without a dependency.' },
  ],
  diagrams: [],
};
