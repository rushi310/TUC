import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'event-loop',
  title: 'The Event Loop',
  level: 'advanced',
  minutes: 45,
  summary:
    'How a single-threaded language handles timers, network requests and user events without freezing — and how to predict the exact order in which asynchronous code runs.',

  definition: [
    'The event loop is the scheduling mechanism that decides what JavaScript runs next. JavaScript executes on a single thread with one call stack, so only one piece of code runs at a time. The event loop repeatedly takes work from queues and runs it on that stack whenever the stack is empty.',
    'Two queues matter most: the task queue (also called the macrotask queue), which holds callbacks from `setTimeout`, `setInterval`, I/O and UI events, and the microtask queue, which holds promise reactions (`.then`, `await` continuations) and `queueMicrotask` callbacks. After every task, the event loop empties the entire microtask queue before doing anything else.',
  ],
  why: [
    'A browser tab has one main thread that runs your JavaScript and also renders the page. If JavaScript waited for a network request to finish, the page could not repaint or respond to clicks — it would freeze. The event loop lets slow operations happen in the background (handled by the browser) while your code keeps running, and delivers the results later as callbacks.',
    'Understanding the event loop solves real bugs: UI that freezes during heavy loops, `setTimeout(fn, 0)` that runs "later than expected", state that is read before an `await` finishes, and infinite promise chains that block rendering. It is also one of the most frequently asked JavaScript interview topics, usually as an "predict the output" question.',
  ],
  internals: [
    'The JavaScript engine (V8, SpiderMonkey, JavaScriptCore) only provides the call stack and the heap. Timers, `fetch`, DOM events and storage are provided by the host environment — the browser’s Web APIs or Node.js’s libuv. When you call `setTimeout`, the engine asks the host to start a timer and immediately continues with the next line.',
    'When the host operation completes, the host queues a task. The event loop algorithm is: (1) if the call stack is empty, take the oldest task from a task queue and run it to completion; (2) run every microtask in the microtask queue, including microtasks queued while draining it; (3) if it is time for a new frame, run `requestAnimationFrame` callbacks, then style, layout and paint; (4) repeat.',
    'Promises use the microtask queue. When a promise settles, its reaction callbacks are queued as microtasks. `await x` pauses the async function and schedules the rest of it as a microtask once `x` settles. Because the microtask queue is drained fully after each task, promise callbacks always run before the next timer, event or render — even a timer with 0 ms delay.',
    'Run-to-completion: once a callback starts, nothing interrupts it. A long-running callback (a "long task", over 50 ms) blocks rendering and input handling for its entire duration. This is why heavy work should be split into chunks, moved to a Web Worker, or scheduled with `scheduler.yield()` or `setTimeout` between chunks.',
  ],
  syntax: [
    {
      title: 'Ways to schedule work',
      level: 'beginner',
      language: 'javascript',
      code: `// Task (macrotask): runs in a later event loop iteration
setTimeout(callback, delayMs);
setInterval(callback, intervalMs);
element.addEventListener('click', callback);

// Microtask: runs right after the current task, before rendering
Promise.resolve().then(callback);
queueMicrotask(callback);
await somePromise; // the rest of the async function becomes a microtask

// Before the next paint
requestAnimationFrame(callback);`,
    },
  ],
  examples: [
    {
      title: 'Predict the output: sync, microtask, task',
      level: 'beginner',
      language: 'javascript',
      filename: 'order.js',
      code: `console.log('A');

setTimeout(() => console.log('B'), 0);

Promise.resolve().then(() => console.log('C'));

console.log('D');`,
      runnable: true,
      output: `A
D
C
B`,
      steps: [
        "The script itself is the first task. `console.log('A')` runs immediately.",
        '`setTimeout` registers a timer with the host and returns. Its callback will become a task.',
        '`Promise.resolve()` is already fulfilled, so `.then` queues its callback as a microtask.',
        "`console.log('D')` runs. The script task ends and the stack is empty.",
        'The event loop drains microtasks first: C is logged.',
        'Only then does the loop pick the next task, the timer callback: B is logged.',
      ],
    },
    {
      title: 'async/await is promise sugar',
      level: 'intermediate',
      language: 'javascript',
      filename: 'async-order.js',
      code: `async function loadUser() {
  console.log('2: inside loadUser, before await');
  await null;
  console.log('5: after await (microtask)');
}

console.log('1: script start');
setTimeout(() => console.log('6: timeout (task)'), 0);
loadUser();
Promise.resolve().then(() => console.log('4: promise then'));
console.log('3: script end');`,
      runnable: true,
      output: `1: script start
2: inside loadUser, before await
3: script end
5: after await (microtask)
4: promise then
6: timeout (task)`,
      steps: [
        'An async function runs synchronously until its first `await`, so log 2 appears right after log 1.',
        '`await null` wraps null in a resolved promise and queues the rest of `loadUser` as microtask #1.',
        'The `.then` callback is queued as microtask #2, then log 3 runs and the script ends.',
        'Microtasks run in FIFO order: the continuation of `loadUser` (log 5), then the `.then` callback (log 4).',
        'Finally the timer task runs (log 6).',
      ],
    },
    {
      title: 'Keeping the UI responsive while processing a large list',
      level: 'advanced',
      language: 'javascript',
      filename: 'chunked-processing.js',
      code: `const yieldToMain = () =>
  'scheduler' in globalThis && 'yield' in scheduler
    ? scheduler.yield()
    : new Promise((resolve) => setTimeout(resolve, 0));

async function processInChunks(items, processItem, chunkMs = 8) {
  let start = performance.now();
  for (const item of items) {
    processItem(item);
    if (performance.now() - start > chunkMs) {
      await yieldToMain(); // let the browser render and handle input
      start = performance.now();
    }
  }
}

const rows = Array.from({ length: 200_000 }, (_, i) => i);
let total = 0;
processInChunks(rows, (n) => { total += n * 2; }).then(() => {
  console.log('Done. Total =', total);
});
console.log('Processing started; the page stays interactive.');`,
      runnable: true,
      output: `Processing started; the page stays interactive.
Done. Total = 39999800000`,
      steps: [
        'A single loop over 200,000 items would be one long task and freeze the page.',
        'After about 8 ms of work, the function awaits `yieldToMain()`, ending the current task.',
        '`scheduler.yield()` (or a `setTimeout` fallback) schedules the continuation as a new task, so the browser can paint and handle clicks in between.',
        "`processInChunks` runs synchronously until its first `await` and then returns a pending promise, so the 'Processing started' log prints first. Even if the work were small enough to finish without yielding, `.then` callbacks are microtasks and would still run after this synchronous log.",
        'When all chunks finish, the returned promise resolves and the total is printed.',
      ],
    },
  ],
  lineByLine: [
    { code: "setTimeout(() => console.log('B'), 0);", note: 'A delay of 0 means "as soon as possible after at least 0 ms", not "now". The callback must wait for the current task and all microtasks to finish.' },
    { code: "Promise.resolve().then(() => console.log('C'));", note: 'Promise reactions are microtasks. They always run before the next task, which is why C prints before B.' },
    { code: 'await null;', note: 'Everything after `await` is scheduled as a microtask, even when the awaited value is not a promise.' },
    { code: 'await yieldToMain();', note: 'Deliberately ending the current task so the event loop can render and process input before continuing.' },
  ],
  realWorld: [
    'Angular and other frameworks rely on the event loop for scheduling. In zoneless Angular 22, a signal change schedules change detection, and Angular coalesces many signal writes in the same task into a single render.',
    'Search-as-you-type uses timers (`debounceTime` in RxJS is built on `setTimeout`) so that rapid keystrokes produce one HTTP request instead of dozens.',
    'Performance work in production apps focuses on long tasks: Chrome DevTools’ Performance panel marks tasks over 50 ms in red, and the Interaction to Next Paint (INP) Core Web Vital directly measures how long the event loop takes to respond to input.',
  ],
  mistakes: [
    { mistake: 'Assuming `setTimeout(fn, 0)` runs immediately or before promise callbacks.', fix: 'It is a task; all microtasks (promise callbacks) run first. Use `queueMicrotask` only when you truly need "right after this task".' },
    { mistake: 'Running heavy synchronous loops on the main thread, freezing the UI.', fix: 'Split work into chunks and yield (`scheduler.yield()`, `setTimeout`), or move CPU work to a Web Worker.' },
    { mistake: 'Creating recursive promise chains or `queueMicrotask` loops.', fix: 'The microtask queue is drained completely before rendering, so an endless microtask loop freezes the page just like `while (true)`.' },
    { mistake: 'Reading a value right after calling an async function without awaiting it.', fix: 'The function returns a pending promise at its first `await`; use `await` or `.then` to read the result.' },
  ],
  bestPractices: [
    'Keep each task short (under 50 ms) so input and rendering stay smooth.',
    'Prefer `async`/`await` for readability, but remember each `await` splits the function across microtasks.',
    'Use `requestAnimationFrame` for visual updates and timers for delayed or periodic work.',
    'Measure with the Performance panel instead of guessing; look for long tasks and forced layouts.',
    'Handle every promise rejection (`try/catch` around `await`, or `.catch`) — unhandled rejections are reported asynchronously and are easy to miss.',
  ],
  interview: [
    { level: 'beginner', question: 'Is JavaScript single-threaded? How can it do things asynchronously?', answer: 'Your JavaScript code runs on a single thread with one call stack, so only one function executes at a time. Asynchronous work such as timers, network requests and events is handled by the host environment (the browser or Node.js) outside that thread. When the work finishes, the host queues a callback, and the event loop runs that callback when the call stack is empty. So the language is single-threaded, but the environment around it is not.' },
    { level: 'beginner', question: 'What is the difference between the call stack and the task queue?', answer: 'The call stack holds the functions that are currently executing; each call pushes a frame and each return pops it. The task queue holds callbacks that are ready to run but are waiting for the stack to become empty. The event loop moves one task from the queue onto the stack at a time.' },
    { level: 'intermediate', question: 'What is the difference between microtasks and macrotasks?', answer: 'Macrotasks (tasks) include the initial script, `setTimeout`/`setInterval` callbacks, I/O and UI events. Microtasks include promise reactions, `await` continuations, `queueMicrotask` and MutationObserver callbacks. The event loop runs one task, then drains the entire microtask queue, then may render, then takes the next task. Therefore microtasks always run before the next macrotask, and a microtask that keeps queueing microtasks can starve rendering.' },
    { level: 'intermediate', question: 'Predict the output: console.log(1); setTimeout(()=>console.log(2)); Promise.resolve().then(()=>console.log(3)); console.log(4);', answer: 'The output is 1, 4, 3, 2. Logs 1 and 4 are synchronous parts of the script task. The promise callback is a microtask, so it runs as soon as the script task finishes (3). The timer callback is a separate task and runs afterwards (2).' },
    { level: 'advanced', question: 'Where does rendering happen in the event loop, and why does it matter?', answer: 'Rendering (requestAnimationFrame callbacks, style recalculation, layout, paint) happens between tasks, after microtasks are drained, when the browser decides a frame is due — typically every ~16.7 ms at 60 Hz. If a task or the microtask chain after it runs for 200 ms, the browser cannot render for 200 ms, which shows up as jank and a poor INP score. This is why long work must be broken up.' },
    { level: 'scenario', question: 'A button click handler sorts 500,000 rows and the page freezes for two seconds. How would you fix it?', answer: 'First measure it in the Performance panel to confirm it is one long task. Options: (1) move the sort to a Web Worker so the main thread stays free; (2) if it must run on the main thread, process in chunks and yield to the event loop between chunks; (3) reduce the work — paginate or virtualise the list so you only sort and render what is needed, or let the server sort. Also show a loading state immediately so the user gets feedback in the next frame.' },
    { level: 'production', question: 'Users report the app becomes unresponsive after being open for hours. Event-loop related causes?', answer: 'Common causes are timers or intervals that are never cleared and keep adding work, subscriptions or event listeners added on every navigation without cleanup (each one adds callbacks to every event), and growing microtask chains such as polling implemented with recursive promises. Diagnose with the Performance panel (long tasks, growing callback counts) and the Memory panel (detached nodes, growing listener counts). Fix by cleaning up in destroy hooks (`DestroyRef`, `takeUntilDestroyed`, `clearInterval`) and by using bounded polling with backoff.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Order detective', task: 'Write five snippets mixing `console.log`, `setTimeout`, `Promise.then` and `queueMicrotask`. Predict each output on paper, then run it in the browser console.', expected: 'Your predictions match the console for all five snippets, and you can explain each line using the words task, microtask and call stack.' },
    { level: 'intermediate', title: 'Async/await trace', task: 'Write an async function with two `await` statements and call it between a `setTimeout` and a `Promise.resolve().then`. Number every log statement in the order you expect them.', expected: 'Correct numbering, with a one-sentence justification per log referencing where each continuation is queued.' },
    { level: 'advanced', title: 'Unfreeze the UI', task: 'Build a page with a button that computes primes up to 5,000,000 and an animated spinner. First do it synchronously and observe the frozen spinner, then implement chunked processing with yielding, then a Web Worker version.', expected: 'The spinner keeps animating in the chunked and worker versions. A Performance recording shows no task longer than ~50 ms in the worker version.' },
  ],
  quiz: [
    { question: 'Which runs first after the current script finishes?', options: ['A setTimeout(fn, 0) callback', 'A Promise.then callback', 'A requestAnimationFrame callback', 'They run in random order'], answer: 1, explanation: 'Promise reactions are microtasks, and the microtask queue is drained immediately after the current task, before timers and rendering.' },
    { question: 'What happens if a microtask keeps scheduling another microtask forever?', options: ['The browser alternates with rendering', 'The page freezes because rendering never gets a turn', 'The engine throws a stack overflow', 'Timers interrupt it'], answer: 1, explanation: 'The event loop drains the entire microtask queue before rendering, so an endless chain blocks rendering and input.' },
    { question: 'Who actually counts down a setTimeout delay?', options: ['The JavaScript engine’s call stack', 'The host environment (browser Web APIs / libuv)', 'The microtask queue', 'The garbage collector'], answer: 1, explanation: 'Timers are provided by the host, which queues the callback as a task when the delay has elapsed.' },
    { question: 'An async function runs until…', options: ['It returns, without pausing', 'Its first await; the rest is scheduled as a microtask', 'The next animation frame', 'All timers have fired'], answer: 1, explanation: 'Code before the first await runs synchronously; each await schedules the continuation as a microtask once the awaited value settles.' },
  ],
  diagrams: ['js-event-loop'],
};
