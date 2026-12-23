import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'event-loop',
  title: 'The Node.js Event Loop',
  level: 'advanced',
  minutes: 50,
  summary:
    'How Node.js serves thousands of connections on one JavaScript thread: libuv’s event loop phases, the thread pool, process.nextTick vs promises, setImmediate vs setTimeout, and how to avoid blocking.',

  definition: [
    'The Node.js event loop is the loop, implemented by the libuv library, that waits for I/O events and timers and runs the JavaScript callbacks associated with them. Your JavaScript runs on a single main thread; the event loop decides which callback runs next.',
    'Each loop iteration goes through phases in a fixed order: timers → pending callbacks → idle/prepare → poll → check → close callbacks. Between every callback, Node drains the `process.nextTick` queue and then the promise microtask queue.',
  ],
  why: [
    'A traditional thread-per-request server needs a thread (and its memory) for every concurrent connection, and most of those threads just wait for the database or the network. Node’s model lets one thread start an I/O operation, move on, and handle the result when the operating system reports it is ready. This makes Node very efficient for I/O-heavy APIs, real-time apps and proxies.',
    'The trade-off is that anything CPU-heavy or synchronous on the main thread blocks every request. Knowing the event loop explains why `fs.readFileSync` in a request handler hurts throughput, why `setImmediate` and `setTimeout(…, 0)` order differs, and why recursive `process.nextTick` can starve I/O. It is one of the most frequent Node.js interview topics.',
  ],
  internals: [
    'Node.js = V8 (executes JavaScript) + libuv (event loop, async I/O, thread pool) + C++ bindings + the JavaScript core library. When you call an async API, Node hands the work to libuv and returns immediately.',
    'Network I/O (TCP, HTTP, sockets) uses the operating system’s non-blocking mechanisms — epoll on Linux, kqueue on macOS, IOCP on Windows — so it needs no extra threads. Some operations have no good non-blocking OS API and run on libuv’s thread pool (default 4 threads, configurable with `UV_THREADPOOL_SIZE`): most `fs` operations, `dns.lookup`, `crypto.pbkdf2`/`scrypt`/`randomBytes` callbacks and `zlib`.',
    'Phases. Timers: runs expired `setTimeout`/`setInterval` callbacks. Pending callbacks: certain system callbacks deferred from the previous iteration. Idle/prepare: internal. Poll: retrieves new I/O events and runs their callbacks; if no timers are due and no immediates are queued, the loop waits here for I/O. Check: runs `setImmediate` callbacks. Close callbacks: e.g. `socket.on("close")`.',
    'Microtasks: `process.nextTick` callbacks run first, then promise reactions, and both queues are drained completely after each callback (and after the main script). Because they are drained fully, a callback that keeps scheduling `nextTick` prevents the loop from ever reaching the poll phase — I/O starvation.',
    'Ordering rules that follow: in the main module, `setTimeout(fn, 0)` vs `setImmediate(fn)` order is non-deterministic (it depends on process timing), but inside an I/O callback `setImmediate` always runs first, because check comes right after poll. When there are no more active handles (servers, timers, pending requests), the loop exits and the process ends.',
  ],
  syntax: [
    {
      title: 'Scheduling APIs in Node.js',
      level: 'beginner',
      language: 'javascript',
      code: `setTimeout(callback, ms);        // timers phase, after at least ms
setInterval(callback, ms);       // timers phase, repeatedly
setImmediate(callback);          // check phase, right after poll
process.nextTick(callback);      // before any other async work, after the current operation
Promise.resolve().then(callback);// microtask, after the nextTick queue
queueMicrotask(callback);        // same queue as promise reactions

// Non-blocking I/O (thread pool for fs)
import { readFile } from 'node:fs/promises';
const text = await readFile('data.json', 'utf8');`,
    },
  ],
  examples: [
    {
      title: 'Predict the order',
      level: 'beginner',
      language: 'javascript',
      filename: 'order.js (CommonJS)',
      code: `console.log('1: script start');

setTimeout(() => console.log('6: setTimeout'), 0);
setImmediate(() => console.log('7: setImmediate'));

Promise.resolve().then(() => console.log('4: promise'));
process.nextTick(() => console.log('3: nextTick'));

queueMicrotask(() => console.log('5: queueMicrotask'));

console.log('2: script end');`,
      output: `1: script start
2: script end
3: nextTick
4: promise
5: queueMicrotask
6: setTimeout
7: setImmediate`,
      steps: [
        'Synchronous code runs first: logs 1 and 2.',
        'After the main script, Node drains the nextTick queue (3), then the promise microtask queue in FIFO order (4, 5).',
        'The loop starts. Timeout vs immediate order in the main module is not guaranteed: if the 1 ms minimum has elapsed when the timers phase runs you see 6 then 7, otherwise 7 comes first. Run it several times and you will probably see both.',
        'Gotcha: this order is for CommonJS. In an ES module (`.mjs` or `"type": "module"`), the module body itself runs inside a microtask, so the promise callbacks queued during evaluation run before the nextTick queue: you would see 4, 5 and then 3.',
      ],
    },
    {
      title: 'Inside an I/O callback, setImmediate always wins',
      level: 'intermediate',
      language: 'javascript',
      filename: 'io-order.js',
      code: `const fs = require('node:fs');

fs.readFile(__filename, () => {
  // We are now in the poll phase
  setTimeout(() => console.log('timeout'), 0);
  setImmediate(() => console.log('immediate'));
  process.nextTick(() => console.log('nextTick'));
});`,
      runnable: true,
      output: `nextTick
immediate
timeout`,
      steps: [
        'The file read is performed on the thread pool; its callback runs in the poll phase.',
        '`process.nextTick` runs immediately after the callback finishes, before moving on.',
        'The next phase after poll is check, so `setImmediate` runs.',
        'The timer runs in the timers phase of the next loop iteration.',
      ],
    },
    {
      title: 'Blocking vs non-blocking HTTP handler',
      level: 'advanced',
      language: 'javascript',
      filename: 'server.mjs',
      code: `import { createServer } from 'node:http';
import { pbkdf2, pbkdf2Sync } from 'node:crypto';
import { promisify } from 'node:util';

const pbkdf2Async = promisify(pbkdf2);

createServer(async (req, res) => {
  const start = performance.now();

  if (req.url === '/blocking') {
    // Runs on the main thread: every other request waits until this finishes
    pbkdf2Sync('secret', 'salt', 300_000, 64, 'sha512');
  } else if (req.url === '/non-blocking') {
    // Runs on the libuv thread pool: the event loop keeps serving requests
    await pbkdf2Async('secret', 'salt', 300_000, 64, 'sha512');
  }

  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ path: req.url, ms: Math.round(performance.now() - start) }));
}).listen(3000, () => console.log('Listening on http://localhost:3000'));

// Try: run 5 concurrent requests to each endpoint, e.g.
//   npx autocannon -c 5 -a 5 http://localhost:3000/blocking
//   npx autocannon -c 5 -a 5 http://localhost:3000/non-blocking`,
      output: `Listening on http://localhost:3000
/blocking      → requests are served one after another; latency grows with each queued request
/non-blocking  → up to 4 hashes run in parallel on the thread pool; a health check stays instant`,
      steps: [
        '`pbkdf2Sync` keeps the main thread busy for the whole computation; no other callback, including unrelated requests, can run.',
        'The async `pbkdf2` sends the work to the libuv thread pool and frees the event loop immediately.',
        'Because the pool has 4 threads by default, a fifth concurrent hash waits for a free thread — increase `UV_THREADPOOL_SIZE` or use worker threads for heavy CPU work.',
      ],
    },
  ],
  lineByLine: [
    { code: "process.nextTick(() => console.log('3: nextTick'));", note: 'nextTick callbacks run before promise microtasks and before the loop continues. Use sparingly.' },
    { code: "setImmediate(() => console.log('immediate'));", note: 'Runs in the check phase, immediately after the current poll phase.' },
    { code: "pbkdf2Sync('secret', 'salt', 300_000, 64, 'sha512');", note: 'Any `*Sync` API blocks the event loop; avoid in request handlers.' },
    { code: 'await pbkdf2Async(…)', note: 'Same work moved to the thread pool; the handler resumes as a microtask when it completes.' },
  ],
  realWorld: [
    'Express and NestJS APIs: handlers call databases (MongoDB, PostgreSQL) through async drivers, so one Node process can hold thousands of open connections while waiting on I/O.',
    'Production monitoring tracks event loop lag/utilisation (`perf_hooks.monitorEventLoopDelay`, APM tools). Rising lag means something synchronous is blocking — large `JSON.parse`, synchronous crypto, big regexes or heavy loops.',
    'CPU-heavy work (image processing, PDF generation, password hashing at scale) is moved to `worker_threads`, a job queue (BullMQ) or a separate service, and the app is scaled across cores with clustering or multiple containers behind a load balancer.',
  ],
  mistakes: [
    { mistake: 'Using `fs.readFileSync`, `crypto.*Sync` or `execSync` inside request handlers.', fix: 'Use the async or promise APIs; reserve sync APIs for startup scripts.' },
    { mistake: 'Assuming `setTimeout(fn, 0)` always runs before `setImmediate(fn)`.', fix: 'It is non-deterministic in the main module; inside I/O callbacks `setImmediate` is always first.' },
    { mistake: 'Recursive `process.nextTick` or promise loops.', fix: 'They starve I/O because the queues are drained completely. Use `setImmediate` to yield to the loop.' },
    { mistake: 'Thinking Node is fully single-threaded and therefore cannot run things in parallel.', fix: 'JavaScript runs on one thread, but libuv’s thread pool and the OS handle I/O in parallel; `worker_threads` add more JS threads.' },
    { mistake: 'Not awaiting promises in handlers, causing unhandled rejections.', fix: 'Always `await` or `.catch` and add a central error handler.' },
  ],
  bestPractices: [
    'Keep request handlers asynchronous and short.',
    'Offload CPU-bound work to worker threads, a queue or another service.',
    'Monitor event loop lag in production.',
    'Prefer `setImmediate` over `process.nextTick` unless you specifically need to run before other I/O.',
    'Use streams for large files and payloads instead of loading everything into memory.',
    'Tune `UV_THREADPOOL_SIZE` only after measuring thread-pool-bound workloads.',
  ],
  interview: [
    { level: 'beginner', question: 'Is Node.js single-threaded, given the event loop and libuv?', answer: 'Your JavaScript runs on a single main thread, so only one callback executes at a time. But Node is not single-threaded overall: libuv uses the operating system’s asynchronous I/O for networking and a thread pool (4 threads by default) for operations like file system access, DNS lookup, some crypto and compression. You can also create extra JavaScript threads with `worker_threads`.' },
    { level: 'beginner', question: 'What is the event loop in Node.js?', answer: 'It is libuv’s loop that keeps checking for completed I/O and expired timers and runs their callbacks on the main thread. Each iteration has phases: timers, pending callbacks, idle/prepare, poll (I/O), check (`setImmediate`) and close callbacks. After each callback Node runs the `process.nextTick` queue and then promise microtasks.' },
    { level: 'intermediate', question: 'Difference between process.nextTick() and setImmediate()?', answer: '`process.nextTick` queues a callback to run right after the current operation, before promise microtasks and before the event loop continues to any phase. `setImmediate` queues a callback for the check phase of the event loop, after I/O polling. Despite the names, nextTick fires sooner. Overusing nextTick can starve I/O; setImmediate is the safer way to defer work.' },
    { level: 'intermediate', question: 'Which operations use the libuv thread pool?', answer: 'Most `fs` operations, `dns.lookup`, CPU-heavy `crypto` functions such as `pbkdf2`, `scrypt` and `randomBytes` (async versions), and `zlib` compression. Network sockets do not use the pool — they use OS-level non-blocking I/O (epoll, kqueue, IOCP). The pool size is 4 by default and can be changed with the `UV_THREADPOOL_SIZE` environment variable.' },
    { level: 'advanced', question: 'Why is the order of setTimeout(fn, 0) and setImmediate(fn) unpredictable in the main module but not in an I/O callback?', answer: 'In the main module, the loop starts at the timers phase; whether the 0 ms (actually 1 ms) timer has already expired at that moment depends on process performance, so either can run first. Inside an I/O callback you are in the poll phase, and the next phase is always check, so `setImmediate` runs before the loop wraps around to timers.' },
    { level: 'scenario', question: 'Your Express API’s latency spikes for all endpoints whenever one report endpoint is called. How do you diagnose and fix it?', answer: 'This is the classic sign of a blocked event loop. Measure event loop delay (`monitorEventLoopDelay` or APM) and profile with `--cpu-prof` or Clinic.js to find the synchronous hot spot — often building a huge report in memory, `JSON.stringify` of large data, or synchronous file/crypto calls. Fix by streaming the response, paginating, moving computation into the database (aggregation), offloading to a worker thread or background job, and returning a job id that the client polls.' },
    { level: 'production', question: 'The event loop uses one core. How do you use all CPU cores?', answer: 'Run several Node processes: the `cluster` module or PM2 in cluster mode forks one worker per core sharing the same port, or — more commonly today — run multiple containers/pods behind a load balancer. Keep the app stateless (sessions in Redis, JWTs) so any process can serve any request. For CPU-heavy tasks inside one request, use `worker_threads`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Order prediction', task: 'Write three scripts mixing `setTimeout`, `setImmediate`, `process.nextTick`, promises and `fs.readFile`. Predict and verify the output of each.', expected: 'Correct predictions with explanations referencing the phases and microtask queues.' },
    { level: 'intermediate', title: 'Measure event loop lag', task: 'Create an HTTP server that logs `monitorEventLoopDelay` percentiles every 5 seconds. Add a blocking endpoint and observe p99 under load.', expected: 'A short report showing lag near 0 normally and large spikes when the blocking endpoint is hit.' },
    { level: 'advanced', title: 'Offload with worker threads', task: 'Move an expensive computation (e.g. prime sieve to 10 million) from a request handler into a `worker_threads` pool and compare throughput with autocannon.', expected: 'Health-check latency stays low during heavy requests in the worker version.' },
  ],
  quiz: [
    { question: 'In a CommonJS module, which runs first after the main script completes?', options: ['setImmediate callback', 'setTimeout callback', 'process.nextTick callback', 'I/O callback'], answer: 2, explanation: 'The nextTick queue is drained right after the current operation, before promises and the event loop phases.' },
    { question: 'Inside an fs.readFile callback, which fires first?', options: ['setTimeout(fn, 0)', 'setImmediate(fn)', 'They are random', 'Neither ever fires'], answer: 1, explanation: 'Poll is followed by the check phase.' },
    { question: 'Which operation does NOT use the libuv thread pool?', options: ['fs.readFile', 'crypto.pbkdf2', 'An HTTP server accepting TCP connections', 'zlib.gzip'], answer: 2, explanation: 'Network I/O uses OS non-blocking mechanisms (epoll/kqueue/IOCP).' },
    { question: 'What happens if a callback schedules process.nextTick recursively forever?', options: ['Node switches threads', 'I/O is starved because the loop never advances', 'Node throws immediately', 'Nothing unusual'], answer: 1, explanation: 'The nextTick queue is drained completely before continuing.' },
  ],
  diagrams: ['node-event-loop'],
};
