import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'v8-engine',
  title: 'V8 Engine',
  level: 'beginner',
  minutes: 14,
  summary: 'How Google\'s V8 engine runs JavaScript inside Node.js: parsing to bytecode, the Ignition interpreter, JIT compilation with optimising tiers, hidden classes and inline caches, deoptimisation, and the generational garbage-collected heap.',

  definition: [
    'V8 is the open-source JavaScript and WebAssembly engine from Google, used by Chrome and Node.js, that parses, compiles and executes JavaScript and manages its memory.',
  ],
  why: [
    'Knowing how V8 optimises code explains why consistent object shapes are faster, why memory grows, and what `--max-old-space-size` changes.',
  ],
  internals: [
    'Pipeline: source is parsed to an AST, compiled to bytecode and run by the Ignition interpreter; hot functions are compiled to machine code by faster tiers (Sparkplug, Maglev) and the optimising compiler TurboFan.',
    'Optimised code relies on assumptions (types, object shapes); when they break, V8 deoptimises back to bytecode.',
    'Hidden classes (maps) describe object shapes; objects created the same way share them, enabling fast property access through inline caches.',
    'The heap has a young generation (scavenged often) and an old generation (mark-sweep-compact); `process.memoryUsage()` and `v8.getHeapStatistics()` report sizes.',
  ],
  syntax: [
    {
      title: 'Engine version',
      level: 'beginner',
      language: 'bash',
      code: `$ node -p process.versions.v8
13.6.233.10-node.29`,
    },
  ],
  examples: [
    {
      title: 'Inspecting the heap',
      level: 'beginner',
      language: 'javascript',
      filename: 'heap.js',
      code: `const v8 = require('node:v8');

const stats = v8.getHeapStatistics();
const before = process.memoryUsage().heapUsed;
const big = Array.from({ length: 200_000 }, (_, i) => ({ id: i, name: 'student' + i }));
const after = process.memoryUsage().heapUsed;

console.log('heap limit is set:', stats.heap_size_limit > 0);
console.log('allocated objects:', big.length);
console.log('heap grew:', after > before);`,
      output: `heap limit is set: true
allocated objects: 200000
heap grew: true`,
      runnable: true,
      steps: [
        '`heap_size_limit` is the maximum the old generation can reach before "JavaScript heap out of memory".',
        'Allocating many objects increases `heapUsed`; the exact numbers vary by machine, so only comparisons are printed.',
        'Run with `node --max-old-space-size=4096 heap.js` to raise the limit (in MB).',
      ],
    },
    {
      title: 'Hidden classes and object shapes',
      level: 'intermediate',
      language: 'javascript',
      filename: 'shapes.js',
      code: `function makeStudentGood(id, name) {
  return { id, name, grade: null };          // same properties, same order every time
}
function makeStudentBad(id, name, hasGrade) {
  const s = {};
  if (hasGrade) s.grade = 'A';                // properties added in different orders
  s.name = name;
  s.id = id;
  return s;
}

const good = [makeStudentGood(1, 'Asha'), makeStudentGood(2, 'Ravi')];
const bad = [makeStudentBad(1, 'Asha', true), makeStudentBad(2, 'Ravi', false)];
console.log(Object.keys(good[0]).join(','), '|', Object.keys(good[1]).join(','));
console.log(Object.keys(bad[0]).join(','), '|', Object.keys(bad[1]).join(','));`,
      output: `id,name,grade | id,name,grade
grade,name,id | name,id`,
      runnable: true,
      steps: [
        'The "good" objects share one shape, so V8 caches property locations at each access site (monomorphic).',
        'The "bad" objects have different shapes, so access sites become polymorphic and slower in hot loops.',
        'Run with `node --allow-natives-syntax` and `%HaveSameMap(a, b)` to see shapes directly (debug-only flag).',
      ],
    },
    {
      title: 'Watching optimisation and deoptimisation',
      level: 'advanced',
      language: 'javascript',
      filename: 'deopt.js',
      code: `function add(a, b) { return a + b; }

for (let i = 0; i < 200_000; i++) add(i, 1);      // hot with numbers: optimised
add('x', 'y');                                      // new type: assumption broken

// Run: node --trace-opt --trace-deopt deopt.js | grep add`,
      output: `[marking 0x... <JSFunction add ...> for optimization to TURBOFAN, ConcurrencyMode::kConcurrent, reason: hot and stable]
[completed optimizing 0x... <JSFunction add ...> (target TURBOFAN)]
[bailout (kind: deopt-eager, reason: not a Smi): begin. deoptimizing 0x... <JSFunction add ...>]`,
      steps: [
        'V8 optimised `add` for small integers (Smis) after many calls.',
        'Passing strings broke the assumption, so V8 threw the optimised code away (deoptimised).',
        'Exact log text and addresses vary between V8 versions; the pattern of optimise then bailout is what matters.',
      ],
    },
  ],
  lineByLine: [
    { code: 'delete student.grade in a hot object', note: 'Changes the shape and can drop objects into slow dictionary mode; set to null instead.' },
    { code: 'node --max-old-space-size=64000 to hide a leak', note: 'The process grows until the host runs out of memory.' },
  ],
  realWorld: [
    'A Node API process using too much memory is diagnosed by watching heap growth and taking heap snapshots; the heap limit can be raised for large batch jobs.',
  ],
  mistakes: [
    { mistake: 'Believing JavaScript is only interpreted.', fix: 'V8 JIT-compiles hot code to machine code.' },
    { mistake: 'Micro-optimising without profiling.', fix: 'Most time is usually in I/O or algorithms.' },
  ],
  bestPractices: [
    'Create objects with the same properties in the same order.',
    'Avoid changing a variable\'s type in hot code.',
    'Measure with a profiler before micro-optimising.',
  ],
  interview: [
    { level: 'beginner', question: 'What is V8?', answer: 'Google\'s open-source engine that compiles and runs JavaScript and WebAssembly, used by Chrome and Node.js, including the garbage collector that manages the heap.' },
    { level: 'beginner', question: 'What does JIT compilation mean in V8?', answer: 'Code first runs as bytecode in the interpreter; functions that run often are compiled at runtime into optimised machine code using type feedback gathered while running.' },
    { level: 'intermediate', question: 'What are hidden classes and why do they matter?', answer: 'V8 assigns internal shapes to objects based on their properties and order; objects with the same shape share fast property lookups, while inconsistent shapes slow down hot code.' },
    { level: 'intermediate', question: 'What is deoptimisation?', answer: 'When optimised machine code\'s assumptions about types or shapes become false, V8 discards it and falls back to bytecode, which costs time and may lead to re-optimisation later.' },
    { level: 'advanced', question: 'How is V8\'s heap organised and collected?', answer: 'It has a young generation for new objects collected quickly by scavenging, and an old generation for long-lived objects collected by mark-sweep-compact, with much of the work done incrementally and concurrently.' },
    { level: 'scenario', question: 'A batch job crashes with "JavaScript heap out of memory" while processing a large CSV. How do you approach it?', answer: 'Check whether it loads the whole file into memory; switch to streaming and processing rows incrementally. Raise `--max-old-space-size` only if the working set is legitimately large, and check for leaks.' },
    { level: 'production', question: 'How do you investigate memory growth in a production Node service?', answer: 'Track `heapUsed` and RSS over time, take heap snapshots at intervals (via `--inspect`, `v8.writeHeapSnapshot` or `--heapsnapshot-signal`), compare retained objects in DevTools, and fix references held by caches, listeners or closures.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Heap', task: 'Print heap statistics before and after allocating a large array.', expected: 'The growth is visible.' },
    { level: 'intermediate', title: 'Shapes', task: 'Rewrite a function that builds objects inconsistently.', expected: 'All objects have the same keys in the same order.' },
    { level: 'advanced', title: 'Trace', task: 'Use --trace-opt and --trace-deopt on a small function.', expected: 'You can explain one deoptimisation.' },
  ],
  quiz: [
    { question: 'Which V8 component interprets bytecode?', options: ['TurboFan', 'Ignition', 'libuv'], answer: 1, explanation: 'Ignition is the interpreter.' },
    { question: 'What causes deoptimisation?', options: ['Broken type or shape assumptions', 'Too many files', 'Using const'], answer: 0, explanation: 'Optimised code relies on assumptions.' },
    { question: 'Which flag raises the old-generation heap limit?', options: ['--heap', '--max-old-space-size', '--memory'], answer: 1, explanation: '`--max-old-space-size` sets the old-generation heap limit in megabytes.' },
  ],
  diagrams: [],
};
