import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'memory-management',
  title: 'Memory Management',
  level: 'advanced',
  minutes: 30,
  summary: 'Where values are stored, when memory becomes free again, the four most common leaks, and how to find them with heap snapshots.',

  definition: [
    'Memory management means reserving memory for values and freeing it when they are no longer needed. JavaScript does both automatically.',
    'A memory leak is memory that your program no longer needs but that cannot be freed, because something still refers to it.',
  ],
  why: [
    'Single-page apps and servers run for hours or days. A small leak for each opened page or request adds up until everything becomes slow or crashes.',
    'The engine cannot know what you no longer need. It can only see what is still reachable.',
  ],
  internals: [
    'Memory has two areas. The stack holds the frames of running functions. The heap holds objects, arrays, functions, closures and most strings.',
    'Creating an object reserves memory. It stays occupied as long as a path leads to it from a root, such as global variables, the stack or an active timer.',
    'Four typical leaks: listeners on long-living objects such as `window`, timers that are never stopped, caches without a limit, and closures that hold large data.',
    'A detached DOM node is an element that was removed from the page but is still held by a variable. It also keeps its whole subtree.',
    'In Node.js, `process.memoryUsage()` shows the figures. `rss` is the whole process, `heapUsed` the used part of the JavaScript heap, and `external` and `arrayBuffers` memory outside it, such as Buffers.',
    'The heap has an upper limit that depends on the version and the memory of the machine. If it is reached, the process ends with "JavaScript heap out of memory".',
  ],
  syntax: [
    {
      title: 'Letting go of memory',
      level: 'beginner',
      language: 'javascript',
      code: `let report = { rows: new Array(1_000_000) };
report = null;                          // no reference left: can be freed

const timer = setInterval(() => {}, 1000);
clearInterval(timer);                   // the callback and its data can go

const cache = new Map();
cache.set('key', {});
cache.delete('key');                    // remove entries you no longer need

const controller = new AbortController();
window.addEventListener('resize', () => {}, { signal: controller.signal });
controller.abort();                     // removes the listener`,
    },
  ],
  examples: [
    {
      title: 'References decide',
      level: 'beginner',
      language: 'javascript',
      filename: 'references.js',
      code: `let course = { title: 'CSS' };
const favourites = [course];

course = null;                     // only this reference is gone
console.log(favourites[0].title);  // the object is still reachable

favourites.length = 0;             // now nothing refers to it
console.log(favourites.length);

// A closure also holds what it uses
function makeLogger() {
  const big = new Array(1000).fill('x');
  const size = big.length;
  return () => size;               // uses only the number, not the array
}
console.log(makeLogger()());`,
      output: `CSS
0
1000`,
      runnable: true,
      steps: [
        'The object has two references. Setting one to `null` does not free it.',
        'After emptying the list, no path leads to the object, so the engine may free it at some point.',
        'You cannot see the moment, and you cannot force it.',
        'The returned function needs only `size`, so the large array can be freed. If it used `big.length`, the whole array would stay in memory.',
      ],
    },
    {
      title: 'A cache with a limit',
      level: 'intermediate',
      language: 'javascript',
      filename: 'lru.js',
      code: `class LruCache {
  #map = new Map();
  constructor(limit) { this.limit = limit; }

  get(key) {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key);
    this.#map.delete(key);          // move to the end: just used
    this.#map.set(key, value);
    return value;
  }
  set(key, value) {
    this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.limit) {
      this.#map.delete(this.#map.keys().next().value);   // the oldest entry
    }
  }
  get keys() { return [...this.#map.keys()]; }
}

const unlimited = new Map();
const limited = new LruCache(3);
for (let user = 1; user <= 5; user++) {
  unlimited.set(user, 'profile ' + user);
  limited.set(user, 'profile ' + user);
}
console.log(unlimited.size, limited.keys);

limited.get(3);
limited.set(6, 'profile 6');
console.log(limited.keys, limited.get(4));`,
      output: `5 [ 3, 4, 5 ]
[ 5, 3, 6 ] undefined`,
      runnable: true,
      steps: [
        'A simple Map as a cache grows with every new user. On a server this is a leak.',
        'The LRU cache ("least recently used") throws out the entry that has not been used for the longest time.',
        'A `Map` keeps the order of insertion, so the first key is the oldest.',
        'Reading an entry moves it to the end. So 3 stays, and 4 is removed.',
        'In projects use a tested library such as `lru-cache`, which also supports an expiry time.',
      ],
    },
    {
      title: 'Measuring a leak',
      level: 'advanced',
      language: 'javascript',
      filename: 'leak.js',
      code: `const { execFileSync } = require('node:child_process');

const program = \`
  const { EventEmitter } = require('node:events');
  const bus = new EventEmitter();
  bus.setMaxListeners(0);

  function openPage(cleanUp) {
    const data = new Array(10_000).fill(0).map((_, i) => ({ i }));
    const onMessage = () => data.length;
    bus.on('message', onMessage);
    if (cleanUp) bus.off('message', onMessage);
  }
  function growth(cleanUp) {
    global.gc();
    const before = process.memoryUsage().heapUsed;
    for (let i = 0; i < 100; i++) openPage(cleanUp);
    global.gc();
    return (process.memoryUsage().heapUsed - before) / 1024 / 1024;
  }
  console.log('with clean-up: grows by more than 5 MB?', growth(true) > 5);
  console.log('without: grows by more than 5 MB?', growth(false) > 5);
  console.log('listeners left:', bus.listenerCount('message'));
\`;
// --expose-gc allows calling the garbage collector for measurements
console.log(execFileSync(process.execPath, ['--expose-gc', '-e', program], { encoding: 'utf8' }).trim());`,
      output: `with clean-up: grows by more than 5 MB? false
without: grows by more than 5 MB? true
listeners left: 100`,
      runnable: true,
      steps: [
        'The program simulates a page that is opened 100 times. Each page loads data and listens to a long-living object.',
        'With `bus.off`, nothing refers to the data after leaving, and memory returns to its starting point.',
        'Without it, the bus holds 100 listeners, and each holds its data through the closure.',
        '`global.gc()` exists only with `--expose-gc` and is meant for measurements, not for normal operation.',
        'In the browser, do the same by hand: open and leave a page several times, take heap snapshots and compare them.',
      ],
    },
  ],
  lineByLine: [
    { code: 'course = null;', note: 'Removes one reference, not the object.' },
    { code: 'this.#map.keys().next().value', note: 'The oldest key of the Map.' },
    { code: "bus.off('message', onMessage)", note: 'The counterpart to `on`, with the same function.' },
    { code: 'process.memoryUsage().heapUsed', note: 'Used JavaScript memory in bytes.' },
  ],
  realWorld: [
    'In Angular, `takeUntilDestroyed()` and `DestroyRef` end subscriptions together with the component.',
    'Chrome: in the Memory panel, take a heap snapshot, repeat the action, take another, and choose "Comparison". Search for "Detached" to find removed DOM nodes.',
    'In Node.js, `node --inspect` connects DevTools, and `v8.writeHeapSnapshot()` writes a file. It contains all data in memory, including secrets.',
  ],
  mistakes: [
    { mistake: 'Adding listeners to `window` without removing them.', fix: 'Remove them when the component ends, or use a signal.' },
    { mistake: 'A `Map` as a cache without a limit.', fix: 'Set a maximum size and an expiry time.' },
    { mistake: 'Collecting logs or events in an array.', fix: 'Limit the length or write them out.' },
    { mistake: 'Restarting the server every night instead of looking for the leak.', fix: 'Accept it only as a temporary measure.' },
    { mistake: 'Raising the memory limit at once.', fix: 'First find out whether memory grows without end. A larger limit only delays the crash.' },
  ],
  bestPractices: [
    'For every "start", plan the "stop": timers, listeners, subscriptions, connections.',
    'Process large files as a stream.',
    'Keep only the fields you need from large responses.',
    'Use `WeakMap` for additional data about objects.',
    'Observe memory in operation and set an alarm for steady growth.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a memory leak in JavaScript?', answer: 'It is memory that is no longer needed but is still reachable through a reference, so it cannot be freed. Typical causes are forgotten timers and event listeners, growing caches and global variables. The program uses more and more memory and becomes slower.' },
    { level: 'beginner', question: 'What is the difference between the stack and the heap?', answer: 'The stack holds the calls that are running, with their local values, and is freed automatically when a function ends. The heap holds objects, arrays and functions that may live longer. Variables contain references to them. Heap memory is freed by the garbage collector.' },
    { level: 'intermediate', question: 'What is a detached DOM node?', answer: 'An element that was removed from the page but is still held by JavaScript, for example in a variable, an array or the closure of a listener. With it, its whole subtree stays in memory. Heap snapshots show such nodes under "Detached". Remove the reference or the listener.' },
    { level: 'intermediate', question: 'How can a forgotten setInterval cause a leak?', answer: 'An active timer is a root for the garbage collector. Its callback and everything it uses through its closure, such as a component and its data, stay in memory. The callback also keeps running and costs processor time. Call `clearInterval` when the component ends.' },
    { level: 'advanced', question: 'What do rss, heapTotal, heapUsed and external mean in Node.js?', answer: '`rss` is the memory of the whole process in RAM. `heapTotal` is what V8 has reserved for the JavaScript heap, and `heapUsed` the part in use. `external` is memory of C++ objects bound to JavaScript, including Buffers, which are also given as `arrayBuffers`. If `rss` grows but `heapUsed` does not, the cause lies in Buffers or native modules, or in fragmentation.' },
    { level: 'scenario', question: 'After an hour of use, your web app takes 1.5 GB. How do you proceed?', answer: 'Find an action that can be repeated, such as opening and closing a page. Take a snapshot, repeat it ten times, return to the start, force garbage collection and take another. In the comparison, look for objects whose number has grown by ten or a multiple. The "Retainers" view shows who holds them, often a global listener, a subscription or a service. Fix it and repeat the measurement.' },
    { level: 'production', question: 'A Node.js container is ended regularly by the system with OOMKilled. What do you check?', answer: 'Compare `rss` with the container limit, and look at whether memory grows steadily or in jumps. Set `--max-old-space-size` to about three quarters of the limit, so that Node fails with a useful message or cleans up earlier. In case of steady growth, take heap snapshots in a test environment under load. In case of jumps, look for large uploads, unlimited queries or reports that are kept completely in memory. Run several instances, so that a restart is not noticed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find three leaks', task: 'In a given component with a timer, listener and cache, name what must be cleaned up.', expected: 'A `destroy()` method that releases everything.' },
    { level: 'intermediate', title: 'Cache with expiry', task: 'Extend the LRU cache with a lifetime per entry.', expected: 'Old entries are not returned, and tests do not wait for real time.' },
    { level: 'advanced', title: 'Snapshot comparison', task: 'Build a page with a deliberate leak, prove it with two snapshots and repair it.', expected: 'Screenshots of the retainers before, and of the stable number afterwards.' },
  ],
  quiz: [
    { question: 'When can an object be freed?', options: ['At the end of the function', 'When it is no longer reachable', 'After 60 seconds', 'When it is set to undefined once'], answer: 1, explanation: 'All references must be gone, not only one.' },
    { question: 'Which data structure is a risk as a cache without a limit?', options: ['Map', 'WeakMap', 'Both equally', 'None'], answer: 0, explanation: 'A Map holds its entries strongly. A WeakMap lets go of entries whose key object is gone.' },
    { question: 'What does a heap snapshot show?', options: ['CPU time', 'Objects in memory and what holds them', 'Network requests', 'Layout times'], answer: 1, explanation: 'The retainers view shows the path that prevents freeing.' },
  ],
  diagrams: [],
};
