import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'events',
  title: 'events',
  level: 'intermediate',
  minutes: 12,
  summary: 'The Node.js events module: the EventEmitter class, registering listeners with on and once, emitting with arguments, synchronous listener execution, the special error event, removing listeners, and awaiting events with events.once and events.on.',

  definition: [
    'The `events` module provides `EventEmitter`, an object that lets code register named listeners and emit events to them, which underlies streams, HTTP servers, sockets and many libraries.',
  ],
  why: [
    'Much of Node\'s API is event-based, so understanding emitters explains how servers, streams and child processes report what happens.',
  ],
  internals: [
    '`on(name, fn)` adds a listener; `once` adds one that removes itself after the first call; `off` removes one.',
    '`emit(name, ...args)` calls listeners synchronously, in registration order, and returns whether any listener existed.',
    'An `\'error\'` event without a listener throws; always listen for errors on emitters you create or use.',
    '`events.once(emitter, name)` returns a promise; `events.on(emitter, name)` returns an async iterator.',
    'More than 10 listeners for one event triggers a possible-leak warning; adjust with `setMaxListeners` only when intentional.',
  ],
  syntax: [
    {
      title: 'Basic emitter',
      level: 'beginner',
      language: 'javascript',
      code: `const { EventEmitter } = require('node:events');
const bus = new EventEmitter();
bus.on('enrolled', (name) => console.log(name, 'enrolled'));
bus.emit('enrolled', 'Asha');`,
    },
  ],
  examples: [
    {
      title: 'on, once and emit',
      level: 'beginner',
      language: 'javascript',
      filename: 'emitter.js',
      code: `const { EventEmitter } = require('node:events');
const bus = new EventEmitter();

bus.on('enrolled', (student, course) => console.log(\`\${student} enrolled in \${course}\`));
bus.once('enrolled', () => console.log('first enrolment of the day!'));

console.log('before emit');
bus.emit('enrolled', 'Asha', 'Node.js');
bus.emit('enrolled', 'Ravi', 'Express');
console.log('after emit');
console.log('listeners now:', bus.listenerCount('enrolled'));
console.log('emit without listeners returns:', bus.emit('dropped'));`,
      output: `before emit
Asha enrolled in Node.js
first enrolment of the day!
Ravi enrolled in Express
after emit
listeners now: 1
emit without listeners returns: false`,
      runnable: true,
      steps: [
        'Listeners run synchronously: "after emit" prints after all listeners.',
        'The `once` listener ran a single time and was removed.',
        '`emit` returns false when nobody listened.',
      ],
    },
    {
      title: 'The error event and removing listeners',
      level: 'intermediate',
      language: 'javascript',
      filename: 'errors-events.js',
      code: `const { EventEmitter } = require('node:events');

const a = new EventEmitter();
try { a.emit('error', new Error('no listener')); }
catch (err) { console.log('thrown:', err.message); }

const b = new EventEmitter();
b.on('error', (err) => console.log('handled:', err.message));
b.emit('error', new Error('disk full'));

const c = new EventEmitter();
function onTick(n) { console.log('tick', n); if (n === 2) c.off('tick', onTick); }
c.on('tick', onTick);
[1, 2, 3].forEach((n) => c.emit('tick', n));
console.log('remaining:', c.listenerCount('tick'));`,
      output: `thrown: no listener
handled: disk full
tick 1
tick 2
remaining: 0`,
      runnable: true,
      steps: [
        'Emitting `\'error\'` with no listener throws the error.',
        'With a listener, the error is handled normally.',
        '`off` needs the same function reference used with `on`, so keep named functions.',
      ],
    },
    {
      title: 'Awaiting events with events.once and events.on',
      level: 'advanced',
      language: 'javascript',
      filename: 'await-events.mjs',
      code: `import { EventEmitter, once, on } from 'node:events';

const queue = new EventEmitter();

setTimeout(() => queue.emit('ready', { jobs: 3 }), 10);
const [info] = await once(queue, 'ready');
console.log('ready with', info.jobs, 'jobs');

const ac = new AbortController();
setTimeout(() => {
  queue.emit('job', 'email');
  queue.emit('job', 'report');
  queue.emit('job', 'backup');
}, 10);

let handled = 0;
try {
  for await (const [job] of on(queue, 'job', { signal: ac.signal })) {
    console.log('processing', job);
    if (++handled === 3) ac.abort();
  }
} catch (err) {
  console.log('stopped:', err.name);
}

setTimeout(() => queue.emit('error', new Error('broker down')), 10);
try { await once(queue, 'never'); } catch (err) { console.log('once rejected:', err.message); }`,
      output: `ready with 3 jobs
processing email
processing report
processing backup
stopped: AbortError
once rejected: broker down`,
      runnable: true,
      steps: [
        '`once` turns a single event into a promise you can await.',
        '`on` returns an async iterator that buffers events; an `AbortSignal` ends the loop.',
        '`once` also rejects if the emitter emits `\'error\'` while waiting.',
      ],
    },
  ],
  lineByLine: [
    { code: 'req.on(\'data\', handler) in a loop for each request on a shared emitter', note: 'Listeners accumulate: memory leak warning.' },
    { code: 'emitter.off(\'x\', () => handler())', note: 'A new arrow function is not the registered one; nothing is removed.' },
  ],
  realWorld: [
    'An HTTP server emits `\'request\'` for each request and `\'close\'` on shutdown; the app listens to both.',
  ],
  mistakes: [
    { mistake: 'Doing heavy work inside a listener.', fix: 'emit is synchronous and blocks the emitter.' },
    { mistake: 'Raising setMaxListeners to silence warnings.', fix: 'Find the leak first.' },
  ],
  bestPractices: [
    'Listen for `\'error\'` on every emitter.',
    'Remove listeners you add to long-lived emitters.',
    'Keep listeners fast; they block emit.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an EventEmitter?', answer: 'A class from the `events` module that keeps a map of event names to listener functions, lets you add and remove listeners, and calls them when an event is emitted.' },
    { level: 'beginner', question: 'Are EventEmitter listeners called synchronously or asynchronously?', answer: 'Synchronously, in the order they were registered, during the `emit` call; listeners can defer their own work with `setImmediate` or promises if needed.' },
    { level: 'intermediate', question: 'What is the difference between `on` and `once`?', answer: '`on` keeps the listener until it is removed, while `once` wraps it so it is removed automatically after the first time the event fires.' },
    { level: 'intermediate', question: 'Why is the `\'error\'` event special?', answer: 'If an emitter emits `\'error\'` and no listener is registered, Node throws the error, which usually crashes the process, so every emitter needs an error listener.' },
    { level: 'advanced', question: 'What does the MaxListenersExceededWarning mean?', answer: 'More than ten listeners were added to the same event on one emitter, which often indicates listeners being added repeatedly without removal; investigate before raising the limit.' },
    { level: 'scenario', question: 'Memory grows steadily in a long-running service and logs show MaxListenersExceededWarning on a database client. How do you investigate?', answer: 'Find code that adds listeners per request to a shared client (for example `client.on(\'error\')` inside a handler), move registration to startup or use `once` and remove listeners, and confirm with heap snapshots.' },
    { level: 'production', question: 'How would you consume a stream of events with async/await and support cancellation?', answer: 'Use `events.on(emitter, name, { signal })` in a `for await` loop and abort the controller to end it, or `events.once` with a signal for single events, handling the AbortError.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Bus', task: 'Build an event bus with enrolled and dropped events.', expected: 'Both listeners print.' },
    { level: 'intermediate', title: 'Errors', task: 'Show emit(\'error\') with and without a listener.', expected: 'One throws, one is handled.' },
    { level: 'advanced', title: 'Await', task: 'Wait for a ready event with events.once and a 1 s timeout.', expected: 'Timeout rejects with AbortError.' },
  ],
  quiz: [
    { question: 'In what order do listeners run?', options: ['Random', 'Registration order, synchronously', 'Reverse order'], answer: 1, explanation: 'emit calls them in order.' },
    { question: 'What happens on emit(\'error\') with no listener?', options: ['Ignored', 'The error is thrown', 'A warning'], answer: 1, explanation: 'Always listen for errors.' },
    { question: 'What does events.once return?', options: ['A listener', 'A promise', 'A boolean'], answer: 1, explanation: 'It resolves with the event arguments.' },
  ],
  diagrams: [],
};
