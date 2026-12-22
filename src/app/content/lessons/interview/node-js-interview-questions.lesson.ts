import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'node-js-interview-questions',
  title: 'Node.js Interview Questions',
  level: 'intermediate',
  minutes: 100,
  summary: 'Node.js interview question bank from beginner to production level: whether Node is single-threaded, the event loop phases, process.nextTick versus setImmediate, CommonJS versus ES modules, streams, buffers and backpressure, blocking work and worker threads, error handling and running Node in production.',

  definition: [
    'This bank collects the Node.js questions asked for MEAN, MERN and Node back-end roles: how the runtime executes JavaScript, how it handles thousands of connections, how to process large data with streams, and how to keep a Node service healthy in production.',
  ],
  why: [
    'Node interviews go beyond Express syntax: interviewers ask why Node scales for I/O but not CPU work, what runs first in event loop puzzles and how to avoid blocking, because these explain most real performance incidents in Node services.',
  ],
  internals: [
    'Runtime model: JavaScript runs on one main thread with V8; libuv provides the event loop and a thread pool (default 4 threads) for file system, DNS, crypto and compression; network I/O uses the operating system\'s non-blocking mechanisms.',
    'Event loop phases: timers, pending callbacks, poll (I/O), check (setImmediate) and close callbacks; between every callback Node drains the process.nextTick queue and then the promise microtask queue.',
    'Production topics: streams with pipeline and backpressure, Buffers for binary data, worker_threads for CPU-heavy tasks, cluster or multiple containers for using all cores, graceful shutdown on SIGTERM, unhandled rejection policies, environment configuration and memory diagnostics.',
  ],
  syntax: [
    {
      title: 'What runs on which thread',
      level: 'intermediate',
      language: 'text',
      code: `Main thread (V8 + event loop): your JavaScript, callbacks, promise reactions, JSON.parse, sorting, template rendering
libuv thread pool (UV_THREADPOOL_SIZE, default 4): fs.*, dns.lookup, crypto.pbkdf2/scrypt, zlib
Operating system async I/O: TCP/HTTP sockets (epoll, kqueue, IOCP)
worker_threads: extra JavaScript threads you create for CPU-heavy work
So: "Node is single-threaded" is true for your JavaScript, not for the whole process.`,
    },
  ],
  examples: [
    {
      title: 'nextTick, promises, timers and setImmediate',
      level: 'beginner',
      language: 'javascript',
      filename: 'node-order.js',
      code: `// Node.js 24: process.nextTick, promises, timers and setImmediate
const fs = require('node:fs');

let n = 0;
const log = (msg) => console.log(\`\${++n}. \${msg}\`);

log('sync: start');
setTimeout(() => log('timers phase: setTimeout 0'), 0);
Promise.resolve().then(() => log('microtask: promise then'));
process.nextTick(() => log('nextTick queue (before promises)'));
log('sync: end');

// Inside an I/O callback, setImmediate always runs before a new setTimeout 0,
// because the check phase comes right after the poll phase.
fs.readFile(__filename, () => {
  setTimeout(() => {
    log('after I/O: setTimeout 0');
    console.log('note: at top level, setTimeout 0 vs setImmediate order is not guaranteed');
  }, 0);
  setImmediate(() => log('after I/O: setImmediate'));
});`,
      output: `1. sync: start
2. sync: end
3. nextTick queue (before promises)
4. microtask: promise then
5. timers phase: setTimeout 0
6. after I/O: setImmediate
7. after I/O: setTimeout 0
note: at top level, setTimeout 0 vs setImmediate order is not guaranteed`,
      runnable: true,
      steps: [
        'Save as node-order.js and run node node-order.js (Node 24; the order is the same on Node 18 and later).',
        'Synchronous code runs first, then the nextTick queue, then promise microtasks, then the timers phase.',
        'Inside an I/O callback the loop is in the poll phase, so the check phase (setImmediate) always comes before the next timers phase; at top level the order of setTimeout 0 and setImmediate depends on process timing, so this example does not rely on it.',
      ],
    },
    {
      title: 'Streams, pipeline and backpressure',
      level: 'intermediate',
      language: 'javascript',
      filename: 'streams.js',
      code: `// Node.js 24: process data as a stream instead of loading it all into memory
const { Readable, Transform, Writable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

const csvLines = ['name,course,fee', 'Asha,angular,45000', 'Rohan,java,50000', 'bad line', 'Meera,node,40000'];

// Source: emits one line at a time (a real app would use fs.createReadStream + readline)
const source = Readable.from(csvLines);

let skipped = 0;
const parse = new Transform({
  objectMode: true,
  transform(line, _enc, done) {
    if (line.startsWith('name,')) return done();          // header
    const [name, course, fee] = line.split(',');
    if (!fee) { skipped++; return done(); }             // skip malformed rows
    done(null, { name, course, fee: Number(fee) });
  },
});

let total = 0;
const sink = new Writable({
  objectMode: true,
  highWaterMark: 2,                                     // small buffer shows backpressure working
  write(row, _enc, done) {
    total += row.fee;
    console.log(\`saved \${row.name.padEnd(6)} \${row.course.padEnd(8)} \${row.fee}\`);
    setImmediate(done);                                 // pretend each write is async I/O
  },
});

pipeline(source, parse, sink)
  .then(() => {
    console.log(\`total fees: \${total}, skipped rows: \${skipped}\`);
    const buf = Buffer.from('नमस्ते');
    console.log(\`Buffer: \${buf.length} bytes for \${'नमस्ते'.length} UTF-16 code units, hex starts \${buf.toString('hex', 0, 3)}\`);
  })
  .catch((err) => console.error('pipeline failed:', err.message));`,
      output: `saved Asha   angular  45000
saved Rohan  java     50000
saved Meera  node     40000
total fees: 135000, skipped rows: 1
Buffer: 18 bytes for 6 UTF-16 code units, hex starts e0a4a8`,
      runnable: true,
      steps: [
        'Save as streams.js and run node streams.js (Node 18 or later; written for Node 24).',
        'Rows flow one at a time from source to transform to sink, so memory stays flat even for a multi-gigabyte file; pipeline forwards errors and cleans up every stream.',
        'highWaterMark limits how many rows wait in the writable buffer, which makes the source pause instead of flooding memory; the Buffer line shows that Hindi text takes 3 bytes per character in UTF-8.',
      ],
    },
    {
      title: 'Blocking the event loop and worker threads',
      level: 'advanced',
      language: 'javascript',
      filename: 'blocking.js',
      code: `// Node.js 24: CPU work blocks the event loop; worker threads move it off the main thread
const { Worker } = require('node:worker_threads');

function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }

// 1. Blocking: a 10 ms timer cannot fire while synchronous work runs
const scheduled = Date.now();
setTimeout(() => {
  const late = Date.now() - scheduled;
  console.log(\`10ms timer fired after >= 150ms: \${late >= 150}\`);
  runInWorker();
}, 10);
const until = Date.now() + 150;
while (Date.now() < until) { /* simulate CPU-heavy request handling */ }
console.log('sync work finished, event loop free again');

// 2. Offloading: the main thread keeps handling ticks while a worker computes
function runInWorker() {
  let ticks = 0;
  const timer = setInterval(() => { ticks++; }, 1);
  const worker = new Worker(
    \`const { parentPort, workerData } = require('node:worker_threads');
     function fib(n) { return n < 2 ? n : fib(n - 1) + fib(n - 2); }
     parentPort.postMessage(fib(workerData));\`,
    { eval: true, workerData: 30 },
  );
  worker.once('message', (result) => {
    clearInterval(timer);
    console.log(\`worker fib(30) = \${result}, matches main thread: \${result === fib(30)}\`);
    console.log(\`main thread handled timer ticks meanwhile: \${ticks > 0}\`);
  });
  worker.once('error', (err) => { clearInterval(timer); console.error(err); });
}`,
      output: `sync work finished, event loop free again
10ms timer fired after >= 150ms: true
worker fib(30) = 832040, matches main thread: true
main thread handled timer ticks meanwhile: true`,
      runnable: true,
      steps: [
        'Save as blocking.js and run node blocking.js (Node 18 or later; written for Node 24). Timings vary by machine, so the script prints true or false checks instead of milliseconds.',
        'The 150 ms busy loop delays the 10 ms timer, which is exactly what happens to every request when one handler does heavy synchronous work.',
        'The worker computes fib(30) on another thread while the main thread keeps running timer callbacks; for production use a worker pool such as piscina instead of starting one worker per request.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const { pipeline } = require(\'node:stream/promises\');', note: 'the promise version of pipeline, which handles errors and cleanup' },
    { code: 'process.on(\'SIGTERM\', () => server.close(() => process.exit(0)));', note: 'stops accepting connections and exits after in-flight requests finish' },
    { code: 'node --watch --env-file=.env server.js', note: 'built-in file watching and .env loading in Node 20.6 and later' },
  ],
  realWorld: [
    'At TUC, Node.js is the runtime for the MEAN path and for this platform\'s planned Express API; these questions match the Node round in MEAN and full-stack JavaScript interviews.',
  ],
  mistakes: [
    { mistake: 'Reading large files with fs.readFileSync inside request handlers', fix: 'Use streams or async fs/promises so one request does not block every other request.' },
    { mistake: 'Ignoring rejected promises', fix: 'Await or catch every promise and log unhandled rejections; Node 15 and later crashes the process on them by default.' },
    { mistake: 'Running bcrypt or image processing on the main thread at high volume', fix: 'Use the async APIs that use the thread pool, or move CPU-heavy work to worker threads or a separate service.' },
  ],
  bestPractices: [
    'Name the queue or phase when explaining output order.',
    'Use streams for large files and network data.',
    'Keep CPU-heavy work off the main thread.',
  ],
  interview: [
    { level: 'beginner', question: 'Is Node.js single-threaded?', answer: 'Your JavaScript runs on one main thread, but Node uses libuv\'s thread pool for file system, DNS, crypto and compression work, and the operating system for network I/O, so the process uses several threads.' },
    { level: 'beginner', question: 'What is the event loop?', answer: 'The loop that takes completed operations and runs their callbacks in phases: timers, pending callbacks, poll for I/O, check for setImmediate and close callbacks, draining microtasks between callbacks.' },
    { level: 'intermediate', question: 'What is the difference between process.nextTick and setImmediate?', answer: 'nextTick callbacks run immediately after the current operation, before promises and before the loop continues; setImmediate callbacks run in the check phase of the next loop iteration.' },
    { level: 'intermediate', question: 'What is the difference between require and import?', answer: 'require is CommonJS, loads modules synchronously and can be called anywhere; import is the ES module standard, static, hoisted, asynchronous and supports top-level await and tree shaking.' },
    { level: 'advanced', question: 'What are streams and why use them?', answer: 'Streams process data in chunks as it arrives, so memory use stays small and work starts early; Node offers readable, writable, duplex and transform streams with backpressure.' },
    { level: 'scenario', question: 'An API\'s response times jump for all users whenever one report endpoint is called. What is the likely cause?', answer: 'The report handler does heavy synchronous work such as large JSON processing or sorting, blocking the event loop; measure event loop delay, then stream, paginate or move the work to a worker.' },
    { level: 'production', question: 'Memory usage of a Node service grows until the container is killed. How do you investigate?', answer: 'Watch heap usage over time, take heap snapshots with --inspect or heapdump, compare them to find growing objects such as caches, listeners or closures, and set limits with --max-old-space-size.' },
    { level: 'advanced', question: 'What is backpressure?', answer: 'The signal that a writable destination cannot keep up; write returns false and the producer should pause until the drain event, which pipeline and pipe handle automatically.' },
    { level: 'advanced', question: 'When would you use worker threads versus the cluster module?', answer: 'Worker threads share one process and suit CPU-heavy tasks with message passing; cluster or several containers run separate processes to use all CPU cores for handling more requests.' },
    { level: 'production', question: 'How do you shut down a Node.js server gracefully?', answer: 'On SIGTERM stop accepting new connections with server.close, let in-flight requests finish, close database pools and queues, then exit, with a timeout that forces exit if something hangs.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Event loop quiz', task: 'Write ten snippets mixing timers, setImmediate, nextTick, promises and I/O callbacks, predict their output and verify by running them.', expected: 'Predictions match actual output, with each explained by phase and queue.' },
    { level: 'intermediate', title: 'CSV import with streams', task: 'Import a 1 GB CSV into a database using streams, batching inserts of 1,000 rows and reporting bad rows.', expected: 'Memory stays under 150 MB throughout, measured with process.memoryUsage.' },
    { level: 'advanced', title: 'Protect the event loop', task: 'Add event loop delay monitoring with perf_hooks.monitorEventLoopDelay to an API, find a blocking endpoint and fix it.', expected: 'p99 event loop delay drops below 50 ms under the same load test.' },
  ],
  quiz: [
    { question: 'Which runs first after synchronous code in Node.js?', options: ['A promise then callback', 'A process.nextTick callback', 'setImmediate', 'setTimeout 0'], answer: 1, explanation: 'Node drains the nextTick queue before the promise microtask queue.' },
    { question: 'Which work uses libuv\'s thread pool?', options: ['Accepting HTTP connections', 'Promise callbacks', 'crypto.pbkdf2 and fs.readFile', 'console.log'], answer: 2, explanation: 'File system, DNS lookup, some crypto and zlib work run on the thread pool; network sockets use OS async I/O.' },
    { question: 'What does stream backpressure prevent?', options: ['Data corruption in TCP', 'A fast producer filling memory faster than the consumer can process', 'Slow DNS lookups', 'Errors in transform streams'], answer: 1, explanation: 'When the writable buffer is full the producer pauses until drain, keeping memory bounded.' },
  ],
  diagrams: ['node-event-loop'],
};
