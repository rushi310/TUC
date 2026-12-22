import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'libuv',
  title: 'Libuv',
  level: 'intermediate',
  minutes: 16,
  summary: 'libuv, the C library behind Node\'s asynchronous I/O: event demultiplexing with epoll, kqueue and IOCP, the phases of its event loop, the thread pool and exactly which Node operations use it, and how pool saturation shows up in production.',

  definition: [
    'libuv is a cross-platform C library that provides Node.js with its event loop, non-blocking network I/O through the operating system, a thread pool for blocking operations, timers, child processes and signals.',
  ],
  why: [
    'When file reads, DNS lookups or password hashing are slow under load, the cause is often a saturated libuv thread pool rather than the code itself.',
  ],
  internals: [
    'Event demultiplexing: libuv registers many sockets with the OS and waits once for any of them to become ready, instead of one thread per socket.',
    'Loop phases: timers, pending callbacks, poll (I/O), check (`setImmediate`), close callbacks; microtasks run between callbacks.',
    'Thread pool users: most `fs` functions, `dns.lookup` (used by `http.get` with hostnames), `crypto.pbkdf2`, `scrypt`, `randomBytes` (async), and `zlib` async functions.',
    'Network sockets (TCP, UDP, HTTP), pipes, timers and `dns.resolve*` do not use the pool.',
  ],
  syntax: [
    {
      title: 'Loop phases',
      level: 'intermediate',
      language: 'text',
      code: `   ┌───────────────────────────┐
┌─>│ timers (setTimeout)       │
│  ├───────────────────────────┤
│  │ pending callbacks         │
│  ├───────────────────────────┤
│  │ poll (I/O events)         │
│  ├───────────────────────────┤
│  │ check (setImmediate)      │
│  ├───────────────────────────┤
└──┤ close callbacks           │
   └───────────────────────────┘`,
    },
  ],
  examples: [
    {
      title: 'Phases in order inside an I/O callback',
      level: 'beginner',
      language: 'javascript',
      filename: 'phases.js',
      code: `const fs = require('node:fs');

fs.readFile(__filename, () => {
  setTimeout(() => console.log('timers phase: setTimeout'), 0);
  setImmediate(() => console.log('check phase: setImmediate'));
  process.nextTick(() => console.log('nextTick: before leaving the current callback'));
});`,
      output: `nextTick: before leaving the current callback
check phase: setImmediate
timers phase: setTimeout`,
      runnable: true,
      steps: [
        'The `readFile` callback runs in the poll phase.',
        'The next phase is check, so `setImmediate` runs before the timer of the next loop iteration.',
        '`process.nextTick` runs as soon as the current callback ends.',
      ],
    },
    {
      title: 'Pool vs OS-level async',
      level: 'intermediate',
      language: 'javascript',
      filename: 'dns.js',
      code: `const dns = require('node:dns');
const start = Date.now();

// dns.lookup uses getaddrinfo on the thread pool (same as http.get('http://host'))
for (let i = 0; i < 8; i++) dns.lookup('example.com', () => console.log('lookup', i, Date.now() - start, 'ms'));

// dns.resolve4 talks to DNS servers over the network with c-ares: no thread pool
for (let i = 0; i < 8; i++) dns.resolve4('example.com', () => console.log('resolve4', i, Date.now() - start, 'ms'));`,
      output: `resolve4 0 21 ms
resolve4 1 21 ms
... all eight resolve4 calls finish together
lookup 0 24 ms
lookup 1 24 ms
lookup 2 25 ms
lookup 3 25 ms
lookup 4 47 ms   <- waited for a pool thread
...
(requires network access; timings vary)`,
      steps: [
        '`dns.lookup` honours /etc/hosts but occupies pool threads; with many outbound requests it competes with `fs` and crypto.',
        '`dns.resolve4` uses non-blocking sockets and never touches the pool.',
        'HTTP agents with keep-alive reduce repeated lookups.',
      ],
    },
    {
      title: 'Diagnosing pool saturation',
      level: 'advanced',
      language: 'javascript',
      filename: 'saturation.js',
      code: `const crypto = require('node:crypto');
const fs = require('node:fs/promises');

async function readConfig() {
  const t = Date.now();
  await fs.readFile(__filename);
  return Date.now() - t;
}

(async () => {
  console.log('file read alone:', await readConfig(), 'ms');
  for (let i = 0; i < 4; i++) crypto.scrypt('pw' + i, 'salt', 64, { N: 2 ** 17, maxmem: 256 * 1024 * 1024 }, () => {});
  console.log('file read while 4 scrypt hashes run:', await readConfig(), 'ms');
})();`,
      output: `file read alone: 1 ms
file read while 4 scrypt hashes run: 312 ms
(numbers vary; the second read waits for a free pool thread)`,
      steps: [
        'A tiny file read became slow because all four pool threads were busy hashing.',
        'In production this shows as unrelated endpoints slowing down during login bursts.',
        'Fixes: increase `UV_THREADPOOL_SIZE` within core limits, lower hashing cost where acceptable, or move hashing to worker threads or a separate service.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Calling fs.readFile on a template for every HTTP request', note: 'Consumes pool threads; cache it at startup.' },
    { code: 'Assuming fetch() to many hosts never touches the pool', note: 'Hostname resolution uses dns.lookup on the pool.' },
  ],
  realWorld: [
    'An API that hashes passwords with scrypt and reads templates from disk on each request shares four pool threads; under load logins become slow.',
  ],
  mistakes: [
    { mistake: 'Thinking all async functions use the thread pool.', fix: 'Sockets and timers use OS mechanisms.' },
    { mistake: 'Raising UV_THREADPOOL_SIZE after the loop has started.', fix: 'Set it before the first pool use, ideally in the environment.' },
  ],
  bestPractices: [
    'Cache file contents instead of reading per request.',
    'Use bcrypt/scrypt cost levels sized for your traffic.',
    'Measure pool pressure with timing logs or APM before tuning.',
  ],
  interview: [
    { level: 'beginner', question: 'What is libuv?', answer: 'A C library providing Node\'s event loop, non-blocking networking through OS facilities, a worker thread pool for blocking calls, timers, signals and child process handling, across Linux, macOS and Windows.' },
    { level: 'beginner', question: 'What is event demultiplexing?', answer: 'Waiting on many I/O sources at once with a single system call such as epoll_wait, kqueue or GetQueuedCompletionStatus, and then dispatching callbacks only for the sources that are ready.' },
    { level: 'intermediate', question: 'Name the main phases of the libuv event loop.', answer: 'Timers, pending callbacks, idle/prepare, poll for I/O, check for `setImmediate`, and close callbacks, repeated while there are active handles or requests.' },
    { level: 'intermediate', question: 'Which Node operations use the libuv thread pool?', answer: 'Asynchronous file system calls, `dns.lookup`, `crypto.pbkdf2`, `crypto.scrypt`, async `crypto.randomBytes` and `randomFill`, and asynchronous `zlib` compression.' },
    { level: 'advanced', question: 'How can thread-pool saturation hurt an API, and how do you detect it?', answer: 'Slow pool tasks such as hashing make unrelated file reads and DNS lookups wait; detect it by timing those operations, using APM traces or async hooks, and correlating slowdowns with hashing bursts.' },
    { level: 'scenario', question: 'Outbound HTTP calls to a partner become slow only during password-reset campaigns. What is a likely cause?', answer: 'Password hashing and `dns.lookup` share the pool, so hostname resolution for outbound requests waits behind hashes. Use keep-alive agents, cache DNS, size the pool, or move hashing elsewhere.' },
    { level: 'production', question: 'How would you size UV_THREADPOOL_SIZE for a service?', answer: 'Start from the default, measure pool-bound latency under realistic load, raise it modestly up to the number of available cores, set it in the environment before startup, and confirm the improvement with benchmarks.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Phases', task: 'Predict and run the phases example.', expected: 'Your prediction matches the output.' },
    { level: 'intermediate', title: 'Pool', task: 'Compare dns.lookup and dns.resolve4 timings.', expected: 'You can explain the difference.' },
    { level: 'advanced', title: 'Saturation', task: 'Reproduce pool saturation and fix it with a larger pool.', expected: 'The file read becomes fast again.' },
  ],
  quiz: [
    { question: 'Which does NOT use the thread pool?', options: ['fs.readFile', 'crypto.scrypt', 'A TCP socket read'], answer: 2, explanation: 'Sockets use OS notifications.' },
    { question: 'In which phase do setImmediate callbacks run?', options: ['Timers', 'Poll', 'Check'], answer: 2, explanation: 'Check runs right after poll.' },
    { question: 'Which DNS function uses the pool?', options: ['dns.lookup', 'dns.resolve4', 'dns.resolveMx'], answer: 0, explanation: 'lookup calls getaddrinfo.' },
  ],
  diagrams: ['node-event-loop'],
};
