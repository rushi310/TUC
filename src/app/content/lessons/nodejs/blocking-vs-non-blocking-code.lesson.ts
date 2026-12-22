import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'blocking-vs-non-blocking-code',
  title: 'Blocking vs Non-blocking Code',
  level: 'intermediate',
  minutes: 14,
  summary: 'Writing code that keeps the event loop free: synchronous versus asynchronous Node APIs, recognising code that blocks the loop, splitting long work into chunks, and measuring event loop lag and utilisation with perf_hooks.',

  definition: [
    'Blocking code keeps the JavaScript thread busy until it finishes, so no other callback can run; non-blocking code returns quickly and lets the event loop continue while work happens elsewhere.',
  ],
  why: [
    'A single blocking call in a hot request path raises latency for every user of the process, and it often only shows under load.',
  ],
  internals: [
    'Most Node APIs come in pairs: `fs.readFileSync` (blocking) and `fs.readFile`/`fs.promises.readFile` (non-blocking).',
    'Sync APIs are fine at startup (loading config) and in CLI scripts, not in request handlers.',
    'Hidden blocking: `JSON.parse`/`stringify` of huge data, complex regular expressions (ReDoS), `crypto.*Sync`, large array sorts.',
    '`perf_hooks.monitorEventLoopDelay()` measures how late timers fire; `performance.eventLoopUtilization()` reports how busy the loop is.',
  ],
  syntax: [
    {
      title: 'Sync vs async read',
      level: 'beginner',
      language: 'javascript',
      code: `const cfg = JSON.parse(fs.readFileSync('config.json', 'utf8')); // OK at startup
app.get('/x', async (req, res) => res.send(await fs.promises.readFile('x.html', 'utf8'))); // OK per request`,
    },
  ],
  examples: [
    {
      title: 'Sync and async ordering',
      level: 'beginner',
      language: 'javascript',
      filename: 'order.js',
      code: `const fs = require('node:fs');

console.log('1. before sync read');
fs.readFileSync(__filename);
console.log('2. after sync read (waited)');

fs.readFile(__filename, () => console.log('4. async read finished'));
console.log('3. after starting async read (did not wait)');`,
      output: `1. before sync read
2. after sync read (waited)
3. after starting async read (did not wait)
4. async read finished`,
      runnable: true,
      steps: [
        'The sync call returns only when the data is ready.',
        'The async call returns immediately; its callback runs later from the event loop.',
        'In a server, the time between 3 and 4 is free for other requests.',
      ],
    },
    {
      title: 'Measuring event loop lag',
      level: 'intermediate',
      language: 'javascript',
      filename: 'lag.js',
      code: `const { monitorEventLoopDelay } = require('node:perf_hooks');

const h = monitorEventLoopDelay({ resolution: 10 });
h.enable();

setTimeout(() => {
  const end = Date.now() + 300;
  while (Date.now() < end) {}          // a blocking 300 ms task
}, 50);

setTimeout(() => {
  h.disable();
  const maxMs = h.max / 1e6;
  console.log('max delay above 250 ms:', maxMs > 250);
}, 600);`,
      output: `max delay above 250 ms: true`,
      runnable: true,
      steps: [
        'The histogram records how late its internal timer fires; values are in nanoseconds.',
        'The 300 ms busy loop shows up as a large maximum delay.',
        'In production export p50, p99 and max to your metrics system.',
      ],
    },
    {
      title: 'Chunking long work',
      level: 'advanced',
      language: 'javascript',
      filename: 'chunk.js',
      code: `const { setImmediate: yieldToLoop } = require('node:timers/promises');

async function sumInChunks(n, chunk = 1_000_000) {
  let total = 0;
  for (let i = 0; i < n; i += chunk) {
    const end = Math.min(n, i + chunk);
    for (let j = i; j < end; j++) total += j;
    await yieldToLoop();              // let timers and I/O run between chunks
  }
  return total;
}

let ticks = 0;
const timer = setInterval(() => ticks++, 1);
sumInChunks(20_000_000).then((total) => {
  clearInterval(timer);
  console.log('total:', total);
  console.log('other callbacks ran meanwhile:', ticks > 0);
});`,
      output: `total: 199999990000000
other callbacks ran meanwhile: true`,
      runnable: true,
      steps: [
        'Awaiting `setImmediate` between chunks gives the event loop a turn.',
        'The interval keeps firing during the computation, so the loop is responsive.',
        'Chunking still uses the main thread\'s CPU; for heavy work prefer worker threads.',
      ],
    },
  ],
  lineByLine: [
    { code: '/^(a+)+$/.test(userInput)', note: 'Catastrophic backtracking on inputs like "aaaa...!" freezes the loop (ReDoS).' },
    { code: 'crypto.pbkdf2Sync in a login route', note: 'Blocks all requests for the hash duration.' },
  ],
  realWorld: [
    'A service exports a lag histogram to monitoring and alerts when p99 event loop delay exceeds 100 ms.',
  ],
  mistakes: [
    { mistake: 'Wrapping sync code in a Promise to make it non-blocking.', fix: 'It still runs on the main thread.' },
    { mistake: 'Ignoring event loop lag in monitoring.', fix: 'It is the earliest sign of blocking.' },
  ],
  bestPractices: [
    'No `*Sync` calls inside request handlers.',
    'Validate regex inputs\' length and avoid catastrophic patterns.',
    'Chunk long loops with `setImmediate` or move them to workers.',
  ],
  interview: [
    { level: 'beginner', question: 'What makes code blocking in Node.js?', answer: 'It keeps the main JavaScript thread busy until it finishes, either by synchronous I/O APIs or long CPU work, so no other callback, timer or request can be processed meanwhile.' },
    { level: 'beginner', question: 'When is it acceptable to use synchronous APIs like `fs.readFileSync`?', answer: 'At startup before the server accepts traffic, in command-line scripts and build tools, and in tests, where nothing else is waiting on the event loop.' },
    { level: 'intermediate', question: 'Does wrapping synchronous code in a Promise make it non-blocking?', answer: 'No. The executor runs immediately on the main thread, so the work still blocks; only moving it to the thread pool, a worker or another process frees the loop.' },
    { level: 'intermediate', question: 'How do you measure event loop lag in Node.js?', answer: 'Use `perf_hooks.monitorEventLoopDelay()` to collect a histogram of timer delays, or `performance.eventLoopUtilization()`, and export percentiles to monitoring with alerts.' },
    { level: 'advanced', question: 'What is ReDoS and why does it threaten Node servers especially?', answer: 'Regular expression denial of service: crafted input makes a backtracking regex run for seconds; because Node runs one thread, one such request stalls every user. Use safe patterns and input limits.' },
    { level: 'scenario', question: 'Your p99 latency spikes every few minutes, and logs show a nightly-style report computation now runs on demand. How do you confirm and fix it?', answer: 'Correlate spikes with event loop delay metrics and CPU profiles, confirm the report loop, then move it to a worker or background job and return results asynchronously.' },
    { level: 'production', question: 'What would you include in a code review checklist to prevent blocking code?', answer: 'No `*Sync` calls in handlers, bounded input sizes for parsing and regex, no unbounded loops over request data, streaming for large payloads, and event loop lag monitoring with alerts.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Order', task: 'Predict and run the sync/async ordering example.', expected: 'Your prediction matches.' },
    { level: 'intermediate', title: 'Lag', task: 'Add a lag monitor to an HTTP server and block it on purpose.', expected: 'The metric spikes.' },
    { level: 'advanced', title: 'Chunk', task: 'Convert a long loop to chunks and show timers still fire.', expected: 'The interval counter increases.' },
  ],
  quiz: [
    { question: 'Which call blocks the event loop?', options: ['fs.readFile', 'fs.readFileSync', 'fs.promises.readFile'], answer: 1, explanation: 'Sync APIs wait on the main thread.' },
    { question: 'Which module measures event loop delay?', options: ['os', 'perf_hooks', 'events'], answer: 1, explanation: 'monitorEventLoopDelay lives there.' },
    { question: 'What is ReDoS?', options: ['A regex that takes extremely long on crafted input', 'A DNS attack', 'A memory leak'], answer: 0, explanation: 'Backtracking blocks the thread.' },
  ],
  diagrams: ['node-event-loop'],
};
