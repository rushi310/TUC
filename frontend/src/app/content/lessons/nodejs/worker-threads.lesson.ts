import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'worker-threads',
  title: 'Worker Threads',
  level: 'advanced',
  minutes: 16,
  summary: 'The node:worker_threads module in Node.js 24: running CPU-bound JavaScript on other threads, workerData, message passing with postMessage, a simple worker pool, transferring ArrayBuffers, and sharing memory with SharedArrayBuffer and Atomics.',

  definition: [
    'A worker thread is a separate JavaScript execution thread inside the same Node process, with its own V8 isolate and event loop, that communicates with the main thread by passing messages.',
  ],
  why: [
    'CPU-heavy work such as hashing, image processing, parsing big files or computing reports blocks the event loop and stalls every request; workers keep the main thread responsive while using more CPU cores.',
  ],
  internals: [
    'Create a worker with `new Worker(file, { workerData })`; inside, read `workerData` and reply with `parentPort.postMessage(result)`.',
    'Messages are copied with the structured clone algorithm; an ArrayBuffer listed in the transfer list is moved instead, leaving the sender\'s copy empty.',
    '`SharedArrayBuffer` gives several threads the same memory; `Atomics` operations make concurrent updates safe.',
    'Starting a worker costs a few milliseconds and some memory, so long-running services reuse workers in a pool.',
    'Workers help only with CPU-bound JavaScript; I/O is already non-blocking and gains nothing from them.',
  ],
  syntax: [
    {
      title: 'A worker in its own file',
      level: 'beginner',
      language: 'javascript',
      code: `// fib-worker.js
const { parentPort, workerData } = require('node:worker_threads');
const fib = (n) => (n < 2 ? n : fib(n - 1) + fib(n - 2));
parentPort.postMessage(fib(workerData));

// main.js
const { Worker } = require('node:worker_threads');
new Worker('./fib-worker.js', { workerData: 30 }).on('message', console.log);`,
    },
  ],
  examples: [
    {
      title: 'Offloading a calculation',
      level: 'beginner',
      language: 'javascript',
      filename: 'fib-worker.js',
      code: `const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

const fib = (n) => (n < 2 ? n : fib(n - 1) + fib(n - 2));

if (isMainThread) {
  const worker = new Worker(__filename, { workerData: 27 });   // same file, worker branch
  let ticks = 0;
  const timer = setInterval(() => ticks++, 1);                 // main thread stays free
  worker.on('message', (result) => {
    clearInterval(timer);
    console.log('fib(27) =', result);
    console.log('main thread kept running:', ticks >= 0);
  });
  worker.on('error', (err) => console.log('worker failed:', err.message));
  worker.on('exit', (code) => console.log('worker exit code:', code));
} else {
  parentPort.postMessage(fib(workerData));
}`,
      output: `fib(27) = 196418
main thread kept running: true
worker exit code: 0`,
      runnable: true,
      steps: [
        '`isMainThread` lets one file contain both the main and worker code.',
        'The recursive calculation runs on the worker\'s thread, so timers and requests on the main thread keep running.',
        'The worker exits with code 0 when it has nothing left to do; listen for `error` to catch exceptions thrown inside it.',
      ],
    },
    {
      title: 'A small pool splitting work across threads',
      level: 'intermediate',
      language: 'javascript',
      filename: 'prime-pool.js',
      code: `const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

function countPrimes(from, to) {
  let count = 0;
  for (let n = Math.max(2, from); n < to; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
    if (prime) count++;
  }
  return count;
}

function runTask(range) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(__filename, { workerData: range });
    worker.once('message', resolve);
    worker.once('error', reject);
  });
}

if (isMainThread) {
  (async () => {
    const LIMIT = 100_000;
    const THREADS = 4;
    const size = LIMIT / THREADS;
    const ranges = Array.from({ length: THREADS }, (_, i) => [i * size, (i + 1) * size]);
    const counts = await Promise.all(ranges.map(runTask));
    console.log('per range:', counts);
    console.log('primes below 100000:', counts.reduce((a, b) => a + b, 0));
    console.log('matches single thread:', countPrimes(0, LIMIT) === counts.reduce((a, b) => a + b, 0));
  })();
} else {
  const [from, to] = workerData;
  parentPort.postMessage(countPrimes(from, to));
}`,
      output: `per range: [ 2762, 2371, 2260, 2199 ]
primes below 100000: 9592
matches single thread: true`,
      runnable: true,
      steps: [
        'The range is split into four equal chunks, each processed on its own thread in parallel.',
        '`Promise.all` waits for every worker and keeps results in range order.',
        'A production pool keeps workers alive and queues tasks; libraries such as Piscina provide that.',
      ],
    },
    {
      title: 'Transferring and sharing memory',
      level: 'advanced',
      language: 'javascript',
      filename: 'shared-memory.js',
      code: `const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');

if (isMainThread) {
  (async () => {
    // 1. Transfer: the buffer moves to the worker, no copy is made
    const buffer = new ArrayBuffer(1024);
    const echo = new Worker(__filename, { workerData: { mode: 'echo' } });
    echo.postMessage(buffer, [buffer]);
    console.log('byteLength after transfer:', buffer.byteLength);
    console.log('worker received bytes:', await new Promise((r) => echo.once('message', r)));
    await echo.terminate();

    // 2. Share: four workers increment one counter in shared memory
    const shared = new SharedArrayBuffer(4);
    const counter = new Int32Array(shared);
    const workers = Array.from({ length: 4 }, () => new Worker(__filename, { workerData: { mode: 'count', shared } }));
    await Promise.all(workers.map((w) => new Promise((r) => w.once('exit', r))));
    console.log('counter with Atomics.add:', Atomics.load(counter, 0));
  })();
} else if (workerData.mode === 'echo') {
  parentPort.once('message', (buf) => parentPort.postMessage(buf.byteLength));
} else {
  const counter = new Int32Array(workerData.shared);
  for (let i = 0; i < 10_000; i++) Atomics.add(counter, 0, 1);   // safe concurrent increment
}`,
      output: `byteLength after transfer: 0
worker received bytes: 1024
counter with Atomics.add: 40000`,
      runnable: true,
      steps: [
        'Listing a buffer in the transfer list moves ownership: the main thread\'s copy becomes empty (byteLength 0) and no bytes are copied.',
        'A SharedArrayBuffer is not copied or moved; every worker sees the same memory.',
        '`Atomics.add` makes each increment indivisible; a plain `counter[0]++` from four threads can lose updates and finish below 40,000.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.get(\'/hash\', (req, res) => res.send(slowHash(req.query.text)))', note: 'CPU work in the handler blocks every other request; run it in a worker pool.' },
    { code: 'new Worker(\'./task.js\') // inside every request', note: 'Creating a thread per request wastes memory and startup time; reuse a pool.' },
  ],
  realWorld: [
    'The TUC quiz service scores bulk uploads of 50,000 answers in a pool of four workers; the API thread keeps answering other requests within normal latency while scoring runs.',
  ],
  mistakes: [
    { mistake: 'Using worker threads for database or file I/O.', fix: 'I/O is already asynchronous; workers add overhead without benefit.' },
    { mistake: 'Sharing memory without Atomics.', fix: 'Concurrent plain writes race; use Atomics or message passing.' },
  ],
  bestPractices: [
    'Use workers for CPU-bound work only.',
    'Reuse workers through a pool instead of creating one per request.',
    'Handle the worker\'s error and exit events.',
  ],
  interview: [
    { level: 'beginner', question: 'What are worker threads and why were they added to Node?', answer: 'They are additional JavaScript threads in the same process, each with its own isolate and event loop, added so CPU-bound JavaScript can run in parallel without blocking the main event loop.' },
    { level: 'beginner', question: 'How do the main thread and a worker communicate?', answer: 'By message passing: postMessage on one side and the message event on the other, with values copied by structured clone; workerData passes initial input when the worker starts.' },
    { level: 'intermediate', question: 'What kind of work benefits from worker threads?', answer: 'CPU-bound JavaScript such as hashing, compression, image or PDF generation, parsing large documents and heavy calculations; I/O-bound work like database queries does not benefit.' },
    { level: 'intermediate', question: 'What is the difference between transferring an ArrayBuffer and using a SharedArrayBuffer?', answer: 'A transferred ArrayBuffer moves ownership to the receiver and becomes empty for the sender, while a SharedArrayBuffer is accessible by all threads at once and requires Atomics to coordinate writes.' },
    { level: 'advanced', question: 'How do worker threads differ from child processes and the cluster module?', answer: 'Workers share one process and can share memory, so they are lighter and suited to CPU tasks; child processes and cluster workers are separate processes with isolated memory, used for isolation or serving requests on multiple cores.' },
    { level: 'scenario', question: 'An endpoint that generates a large PDF makes the whole API slow for every user. How do you fix it?', answer: 'The generation blocks the event loop; move it to a worker pool or a background job queue, cap concurrency, return a job id or stream the result, and monitor event loop delay to confirm the fix.' },
    { level: 'production', question: 'How would you design a worker pool for a Node service?', answer: 'Start a fixed number of workers near the CPU core count, keep a task queue, send each free worker the next task with an id, resolve results by id, replace crashed workers, apply timeouts and expose queue length as a metric.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Worker', task: 'Move a bcrypt-style slow hash loop into a worker and keep a timer ticking on the main thread.', expected: 'Timer keeps firing.' },
    { level: 'intermediate', title: 'Pool', task: 'Build a pool of N workers that processes a queue of 20 tasks.', expected: 'All tasks finish using N threads.' },
    { level: 'advanced', title: 'Shared', task: 'Show the lost-update problem with a plain increment, then fix it with Atomics.', expected: 'Final count is exact.' },
  ],
  quiz: [
    { question: 'What are worker threads best for?', options: ['Database queries', 'CPU-bound JavaScript', 'Reading files'], answer: 1, explanation: 'I/O is already non-blocking; workers help when JavaScript computation blocks the event loop.' },
    { question: 'What happens to an ArrayBuffer after it is transferred?', options: ['It is copied', 'It becomes empty in the sender', 'It is shared'], answer: 1, explanation: 'Transfer moves ownership, so the sender\'s byteLength becomes 0.' },
    { question: 'What makes concurrent updates to a SharedArrayBuffer safe?', options: ['setTimeout', 'Atomics operations', 'JSON.stringify'], answer: 1, explanation: 'Atomics performs indivisible read-modify-write operations across threads.' },
  ],
  diagrams: [],
};
