import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'node-architecture',
  title: 'Node Architecture',
  level: 'beginner',
  minutes: 16,
  summary: 'How Node.js is built: V8 for JavaScript, libuv for the event loop and asynchronous I/O, C++ bindings that connect them, and the JavaScript standard library on top, and what "single-threaded" really means for your code.',

  definition: [
    'Node.js architecture is the layering of the V8 engine, the libuv event loop and thread pool, C++ bindings and the built-in JavaScript modules, which together run one JavaScript thread that delegates I/O to the operating system and helper threads.',
  ],
  why: [
    'This model explains why Node handles many connections cheaply yet freezes when one request runs a long synchronous loop.',
  ],
  internals: [
    'Your JavaScript runs on one main thread with one call stack; only one callback runs at a time.',
    'libuv uses the OS\'s non-blocking networking (epoll, kqueue, IOCP) and a thread pool (default 4 threads) for work that has no non-blocking OS API, such as file system calls and some crypto.',
    'Bindings (C++ and the newer N-API for addons) expose native features such as files, sockets and zlib to JavaScript.',
    'A Node process is therefore multi-threaded internally, but your code is single-threaded unless you use worker threads.',
  ],
  syntax: [
    {
      title: 'Layers',
      level: 'beginner',
      language: 'text',
      code: `Your JavaScript code
Node.js built-in modules (fs, http, crypto ...)   <- JavaScript
Bindings (C++ / Node-API)
V8 (runs JS)  |  libuv (event loop, thread pool, async I/O)
Operating system (epoll / kqueue / IOCP, files, sockets)`,
    },
  ],
  examples: [
    {
      title: 'One thread runs your code',
      level: 'beginner',
      language: 'javascript',
      filename: 'single-thread.js',
      code: `const { threadId, isMainThread } = require('node:worker_threads');

console.log('main thread:', isMainThread, 'threadId:', threadId);
setTimeout(() => console.log('timer callback, threadId:', threadId), 0);
Promise.resolve().then(() => console.log('promise callback, threadId:', threadId));
console.log('end of script');`,
      output: `main thread: true threadId: 0
end of script
promise callback, threadId: 0
timer callback, threadId: 0`,
      runnable: true,
      steps: [
        'All callbacks run on the same thread (id 0) after the current script finishes.',
        'Promise callbacks (microtasks) run before timer callbacks.',
        'No callback interrupts running code; they wait for the stack to empty.',
      ],
    },
    {
      title: 'Seeing the thread pool at work',
      level: 'intermediate',
      language: 'javascript',
      filename: 'pool.js',
      code: `const crypto = require('node:crypto');
const start = Date.now();

for (let i = 1; i <= 6; i++) {
  crypto.pbkdf2('secret', 'salt', 300_000, 64, 'sha512', () => {
    console.log(\`hash \${i} done after \${Date.now() - start} ms\`);
  });
}
// Try: UV_THREADPOOL_SIZE=6 node pool.js`,
      output: `hash 1 done after 412 ms
hash 3 done after 415 ms
hash 2 done after 417 ms
hash 4 done after 420 ms
hash 5 done after 826 ms
hash 6 done after 829 ms
(timings vary by machine; with UV_THREADPOOL_SIZE=6 all six finish around the same time)`,
      steps: [
        '`pbkdf2` runs on libuv\'s thread pool, which has 4 threads by default.',
        'Four hashes run in parallel; the fifth and sixth wait for a free thread.',
        'Increasing `UV_THREADPOOL_SIZE` (max 1024) helps only if the machine has spare cores.',
      ],
    },
    {
      title: 'Blocking the single thread',
      level: 'advanced',
      language: 'javascript',
      filename: 'block.js',
      code: `const start = Date.now();
setTimeout(() => {
  const waited = Date.now() - start;
  console.log('timer wanted 10 ms, waited at least 200 ms:', waited >= 200);
}, 10);

// Simulate a CPU-heavy request handler
const end = Date.now() + 200;
while (Date.now() < end) { /* busy for 200 ms */ }
console.log('busy loop finished');`,
      output: `busy loop finished
timer wanted 10 ms, waited at least 200 ms: true`,
      runnable: true,
      steps: [
        'The timer was ready after 10 ms, but the thread was busy, so its callback waited.',
        'In a server, every other request waits in the same way.',
        'CPU-heavy work belongs in a worker thread, a separate service or a queue.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Thinking `fs.readFileSync` in a request handler is fine because files are fast', note: 'It blocks every other request while the disk responds.' },
    { code: 'Setting UV_THREADPOOL_SIZE=128 on a 2-core container', note: 'More threads than cores adds contention.' },
  ],
  realWorld: [
    'A chat server keeps 10,000 WebSocket connections open on one thread because idle sockets cost almost nothing; CPU-heavy image resizing is moved to worker threads.',
  ],
  mistakes: [
    { mistake: '"Node is single-threaded, so it uses one core and one thread."', fix: 'libuv and V8 use extra threads; your JS uses one.' },
    { mistake: 'Using Node for long numeric computations on the main thread.', fix: 'Use worker threads or another service.' },
  ],
  bestPractices: [
    'Keep the main thread free of long synchronous work.',
    'Understand which APIs use the thread pool.',
    'Scale with multiple processes or workers for CPU-bound tasks.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main components of Node.js architecture?', answer: 'V8 executes JavaScript, libuv provides the event loop, asynchronous I/O and a thread pool, C++ bindings connect them to JavaScript, and the core modules expose these features as APIs.' },
    { level: 'beginner', question: 'In what sense is Node.js single-threaded?', answer: 'Application JavaScript runs on one main thread with one call stack, so only one piece of your code runs at a time, while the runtime uses extra threads internally for I/O, garbage collection and compilation.' },
    { level: 'intermediate', question: 'How does Node handle thousands of connections on one thread?', answer: 'Network sockets are non-blocking; libuv asks the OS (epoll, kqueue, IOCP) to report which sockets are ready, and Node runs only the callbacks for ready ones, so idle connections cost almost no CPU.' },
    { level: 'intermediate', question: 'What is the role of bindings and Node-API?', answer: 'They are the native C/C++ layer that exposes operating-system and library features to JavaScript; Node-API provides a stable ABI so native addons keep working across Node versions.' },
    { level: 'advanced', question: 'What happens to other requests when one handler runs a 2-second synchronous loop?', answer: 'They all wait, because the single JavaScript thread cannot run their callbacks until the loop ends, so latency rises for every user of that process.' },
    { level: 'scenario', question: 'Image resizing in your Node API makes all endpoints slow. How do you redesign it?', answer: 'Move the CPU work off the main thread: a worker-thread pool (for example Piscina), a separate image service, or a job queue with background workers, and keep the API responding quickly.' },
    { level: 'production', question: 'How do you use a multi-core server fully with Node.js?', answer: 'Run one process per core with the cluster module, PM2 cluster mode or container replicas behind a load balancer, and use worker threads for CPU-heavy tasks inside a process.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Layers', task: 'Draw Node\'s architecture and label which layer handles a file read.', expected: 'The path from JS to libuv to the OS is shown.' },
    { level: 'intermediate', title: 'Pool', task: 'Run the pbkdf2 example with pool sizes 2, 4 and 8.', expected: 'You can explain the timing groups.' },
    { level: 'advanced', title: 'Block', task: 'Measure how a busy loop delays a timer.', expected: 'The delay matches the loop length.' },
  ],
  quiz: [
    { question: 'Which component provides the event loop?', options: ['V8', 'libuv', 'npm'], answer: 1, explanation: 'libuv is the C library that provides Node\'s event loop, thread pool and asynchronous I/O.' },
    { question: 'Default size of the libuv thread pool?', options: ['1', '4', 'One per core'], answer: 1, explanation: 'Configurable with UV_THREADPOOL_SIZE.' },
    { question: 'What runs your JavaScript callbacks?', options: ['One main thread', 'One thread per request', 'The thread pool'], answer: 0, explanation: 'Callbacks run on the main thread.' },
  ],
  diagrams: ['node-event-loop'],
};
