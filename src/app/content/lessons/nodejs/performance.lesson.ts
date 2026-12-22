import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'performance',
  title: 'Performance',
  level: 'advanced',
  minutes: 16,
  summary: 'Measuring and improving Node.js 24 performance: timing code with performance.now, choosing the right data structures, event loop delay and utilisation with perf_hooks, CPU profiling with --cpu-prof, memory leaks, heap snapshots and bounded caches.',

  definition: [
    'Performance work means measuring where time and memory are spent, finding the bottleneck, changing it and measuring again, rather than guessing which code is slow.',
  ],
  why: [
    'A blocked event loop delays every user at once, and a slow memory leak crashes a server days after a deploy; both are invisible until you measure them.',
  ],
  internals: [
    'Measure first: `performance.now()` for code paths, `--cpu-prof` or Chrome DevTools for CPU profiles, and load testing tools such as autocannon for throughput.',
    '`monitorEventLoopDelay` reports how late timers fire; delays of tens of milliseconds mean synchronous code is blocking the loop.',
    '`performance.eventLoopUtilization()` shows the fraction of time the loop was busy; values near 1 mean the process is CPU-saturated.',
    'Memory leaks usually come from collections that only grow: caches without limits, listeners never removed, or closures held by timers; compare heap snapshots to find them.',
    'Algorithmic fixes (a Set instead of Array.includes, an index in the database, pagination) usually beat micro-optimisations.',
  ],
  syntax: [
    {
      title: 'Profiling a script',
      level: 'beginner',
      language: 'bash',
      code: `# writes a .cpuprofile file you can open in Chrome DevTools > Performance
node --cpu-prof --cpu-prof-dir=./profiles app.js

# heap snapshot on demand: send SIGUSR2 (Linux/macOS) when started with
node --heapsnapshot-signal=SIGUSR2 app.js`,
    },
  ],
  examples: [
    {
      title: 'Measuring an algorithmic improvement',
      level: 'beginner',
      language: 'javascript',
      filename: 'lookup.js',
      code: `const { performance } = require('node:perf_hooks');

const enrolled = Array.from({ length: 5000 }, (_, i) => \`student-\${i * 2}\`);
const queries = Array.from({ length: 5000 }, (_, i) => \`student-\${i}\`);

function time(label, fn) {
  const start = performance.now();
  const result = fn();
  return { label, ms: performance.now() - start, result };
}

const withArray = time('Array.includes', () => queries.filter((q) => enrolled.includes(q)).length);
const enrolledSet = new Set(enrolled);
const withSet = time('Set.has', () => queries.filter((q) => enrolledSet.has(q)).length);

console.log('same answer:', withArray.result === withSet.result, \`(\${withSet.result} matches)\`);
console.log('Set is at least 10x faster:', withArray.ms > withSet.ms * 10);`,
      output: `same answer: true (2500 matches)
Set is at least 10x faster: true`,
      runnable: true,
      steps: [
        '`Array.includes` scans the array on every call, so 5,000 lookups cost about 25 million comparisons; `Set.has` is a hash lookup.',
        'The script prints comparisons rather than raw milliseconds because timings vary between machines.',
        'Always check that the faster version returns the same result before celebrating.',
      ],
    },
    {
      title: 'Detecting a blocked event loop',
      level: 'intermediate',
      language: 'javascript',
      filename: 'loop-delay.js',
      code: `const { monitorEventLoopDelay, performance } = require('node:perf_hooks');

const histogram = monitorEventLoopDelay({ resolution: 10 });
histogram.enable();
const eluStart = performance.eventLoopUtilization();

function blockFor(ms) {               // simulates synchronous CPU work, such as a big JSON.parse
  const end = Date.now() + ms;
  while (Date.now() < end) {}
}

setTimeout(() => {
  blockFor(300);
  setTimeout(() => {
    histogram.disable();
    const maxDelayMs = histogram.max / 1e6;      // histogram values are nanoseconds
    const elu = performance.eventLoopUtilization(eluStart);
    console.log('max event loop delay above 250 ms:', maxDelayMs > 250);
    console.log('loop was busy most of the time:', elu.utilization > 0.5);
  }, 50);
}, 20);`,
      output: `max event loop delay above 250 ms: true
loop was busy most of the time: true`,
      runnable: true,
      steps: [
        'While `blockFor` runs, no timer, request or I/O callback can run; the histogram records how late the loop was.',
        'In production, export the p99 and max delay as metrics and alert when they rise above a threshold such as 100 ms.',
        'Event loop utilisation near 1 means the process is CPU-bound; adding more requests will only increase latency.',
      ],
    },
    {
      title: 'Finding and fixing an unbounded cache',
      level: 'advanced',
      language: 'javascript',
      filename: 'bounded-cache.js',
      code: `class LruCache {
  #map = new Map();
  constructor(limit) { this.limit = limit; }
  get(key) {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key);
    this.#map.delete(key);           // move to the most recently used position
    this.#map.set(key, value);
    return value;
  }
  set(key, value) {
    this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.limit) this.#map.delete(this.#map.keys().next().value);   // evict oldest
  }
  get size() { return this.#map.size; }
  has(key) { return this.#map.has(key); }
}

const leaky = new Map();
const bounded = new LruCache(100);

for (let i = 0; i < 10_000; i++) {      // every request has a unique key, like a per-user query
  const key = \`report:\${i}\`;
  const value = { id: i, rows: new Array(10).fill(i) };
  leaky.set(key, value);
  bounded.set(key, value);
  if (i === 50) bounded.get('report:0');   // report:0 is used again, so it stays fresh
}

console.log('unbounded cache entries:', leaky.size);
console.log('LRU cache entries:', bounded.size);
console.log('oldest key evicted:', !bounded.has('report:1'));
console.log('newest key kept:', bounded.has('report:9999'));`,
      output: `unbounded cache entries: 10000
LRU cache entries: 100
oldest key evicted: true
newest key kept: true`,
      runnable: true,
      steps: [
        'The plain Map grows with every unique key and is never cleared, which is the most common Node memory leak; heap snapshots show it as a large retained Map.',
        'The LRU cache uses Map\'s insertion order: re-inserting on access marks an entry as recent, and the first key is the least recently used.',
        'In production, also give cached entries a time to live and track `process.memoryUsage().heapUsed` over time.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const data = JSON.parse(fs.readFileSync(\'huge.json\')) // per request', note: 'Synchronous read and parse of a large file blocks the loop for every user; cache it or stream it.' },
    { code: 'emitter.on(\'data\', handler) // inside a request handler', note: 'Adds a listener per request that is never removed, leaking memory and producing MaxListenersExceededWarning.' },
  ],
  realWorld: [
    'TUC\'s progress export endpoint took 4 seconds; a CPU profile showed `Array.includes` inside a loop over 20,000 records. Switching to a Set cut it to 40 ms and event loop delay alerts stopped.',
  ],
  mistakes: [
    { mistake: 'Optimising code without profiling.', fix: 'Measure to find the real bottleneck first.' },
    { mistake: 'Reporting averages only.', fix: 'Track p95 and p99 latency; averages hide slow requests.' },
  ],
  bestPractices: [
    'Profile before optimising and measure after.',
    'Monitor event loop delay and heap usage in production.',
    'Put limits on every cache and queue.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you find out why a Node API is slow?', answer: 'Reproduce with a load test, check event loop delay, record a CPU profile with --cpu-prof or the inspector, look at database query times and logs, then fix the biggest bottleneck and measure again.' },
    { level: 'beginner', question: 'What does event loop delay measure and why does it matter?', answer: 'It measures how much later than scheduled timers actually run; high delay means synchronous work is blocking the loop, so every request, including health checks, waits.' },
    { level: 'intermediate', question: 'What is event loop utilisation?', answer: 'The ratio of time the event loop spent running callbacks versus waiting idle for events; close to 1 means the process is CPU-saturated and additional load mainly increases latency.' },
    { level: 'intermediate', question: 'What are common causes of memory leaks in Node?', answer: 'Unbounded caches or arrays, event listeners added repeatedly and never removed, timers or intervals holding closures, global variables collecting request data and unresolved promises keeping references alive.' },
    { level: 'advanced', question: 'How do you investigate a suspected memory leak?', answer: 'Watch heapUsed over time, take heap snapshots before and after a period of load, compare them in Chrome DevTools to find objects that keep growing, and follow their retainer chains to the code holding them.' },
    { level: 'scenario', question: 'A server\'s memory grows 50 MB per hour until it restarts. What do you check first?', answer: 'Look for module-level collections and caches without limits, listeners registered per request and intervals never cleared, then confirm with two heap snapshots an hour apart to see which object types grow.' },
    { level: 'production', question: 'How would you make a CPU-heavy endpoint fast without hurting other users?', answer: 'Profile it, fix the algorithm or add caching and database indexes, move remaining heavy work to worker threads or a background job, paginate or stream large responses and set limits on input size.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Profile', task: 'Record a CPU profile of a slow script and identify the hottest function.', expected: 'Hot function named with its percentage.' },
    { level: 'intermediate', title: 'Monitor', task: 'Add an endpoint that reports event loop delay p99 and heapUsed.', expected: 'Values change under load.' },
    { level: 'advanced', title: 'Leak', task: 'Create a leak with listeners added per request, find it with heap snapshots and fix it.', expected: 'Heap stays flat after the fix.' },
  ],
  quiz: [
    { question: 'What tool reports how late timers fire?', options: ['process.memoryUsage', 'monitorEventLoopDelay', 'os.cpus'], answer: 1, explanation: 'monitorEventLoopDelay records a histogram of event loop delays in nanoseconds.' },
    { question: 'Which is a classic memory leak?', options: ['A const variable', 'A cache Map with no size limit', 'A small array in a function'], answer: 1, explanation: 'A collection that only grows keeps every entry alive for the life of the process.' },
    { question: 'What should you do before optimising?', options: ['Rewrite in another language', 'Measure and profile', 'Add more servers'], answer: 1, explanation: 'Profiling shows where the time actually goes, so effort is spent on the real bottleneck.' },
  ],
  diagrams: [],
};
