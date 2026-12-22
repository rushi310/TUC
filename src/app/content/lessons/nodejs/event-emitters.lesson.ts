import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'event-emitters',
  title: 'Event Emitters',
  level: 'intermediate',
  minutes: 14,
  summary: 'Building your own event-driven classes by extending EventEmitter: designing event names and payloads, emitting progress, errors and completion, typed events in TypeScript, async listeners and captureRejections, and the observer pattern in application design.',

  definition: [
    'Extending `EventEmitter` lets your own classes publish events such as progress, completion and errors, so callers can react without the class knowing who listens.',
  ],
  why: [
    'Custom emitters decouple components, for example an upload processor reporting progress to logging, metrics and websockets without importing any of them.',
  ],
  internals: [
    '`class X extends EventEmitter` and call `super()`; emit events from methods.',
    'Document event names and payload shapes; prefer one payload object for extensibility.',
    'Emit errors as `\'error\'` events; emitting synchronously from the constructor fires before callers can listen.',
    'Async listeners\' rejections are lost unless `captureRejections: true` routes them to `\'error\'`.',
    'In TypeScript, `EventEmitter<{ progress: [number] }>` (Node types) gives typed event names and arguments.',
  ],
  syntax: [
    {
      title: 'Extending EventEmitter',
      level: 'beginner',
      language: 'javascript',
      code: `class Importer extends EventEmitter {
  run(rows) { rows.forEach((r, i) => this.emit('row', r, i)); this.emit('done', rows.length); }
}`,
    },
  ],
  examples: [
    {
      title: 'A progress-reporting importer',
      level: 'beginner',
      language: 'javascript',
      filename: 'importer.js',
      code: `const { EventEmitter } = require('node:events');

class StudentImporter extends EventEmitter {
  import(rows) {
    this.emit('start', { total: rows.length });
    let ok = 0;
    rows.forEach((row, i) => {
      if (!row.name) {
        this.emit('invalid', { line: i + 1, reason: 'name missing' });
      } else {
        ok++;
      }
      this.emit('progress', { done: i + 1, total: rows.length });
    });
    this.emit('done', { imported: ok, failed: rows.length - ok });
  }
}

const importer = new StudentImporter();
importer.on('start', ({ total }) => console.log('importing', total, 'rows'));
importer.on('invalid', ({ line, reason }) => console.log(\`line \${line}: \${reason}\`));
importer.on('progress', ({ done, total }) => { if (done === total) console.log('100%'); });
importer.on('done', (r) => console.log('done', r));
importer.import([{ name: 'Asha' }, {}, { name: 'Ravi' }]);`,
      output: `importing 3 rows
line 2: name missing
100%
done { imported: 2, failed: 1 }`,
      runnable: true,
      steps: [
        'The importer does not know who listens; the caller chooses what to print.',
        'Payload objects can gain fields later without breaking listeners.',
        'Separate events for invalid rows and progress keep listeners focused.',
      ],
    },
    {
      title: 'Constructor events and nextTick',
      level: 'intermediate',
      language: 'javascript',
      filename: 'connect.js',
      code: `const { EventEmitter } = require('node:events');

class BadConnection extends EventEmitter {
  constructor() { super(); this.emit('ready'); }               // fires before anyone listens
}
class GoodConnection extends EventEmitter {
  constructor() { super(); process.nextTick(() => this.emit('ready')); }
}

const bad = new BadConnection();
bad.on('ready', () => console.log('bad ready'));
const good = new GoodConnection();
good.on('ready', () => console.log('good ready'));
console.log('listeners attached');`,
      output: `listeners attached
good ready`,
      runnable: true,
      steps: [
        '`BadConnection` emits during construction, so its listener is attached too late and never runs.',
        'Deferring with `process.nextTick` lets the caller attach listeners first.',
        'Node\'s own streams and servers use the same technique.',
      ],
    },
    {
      title: 'Async listeners, captureRejections and typed events',
      level: 'advanced',
      language: 'typescript',
      filename: 'typed-emitter.ts',
      code: `import { EventEmitter } from 'node:events';

type JobEvents = {
  done: [jobId: string, ms: number];
  error: [err: Error];
};

class JobRunner extends EventEmitter<JobEvents> {
  constructor() { super({ captureRejections: true }); }
  finish(id: string): void { this.emit('done', id, 120); }
}

const runner = new JobRunner();
runner.on('done', async (id) => {
  throw new Error(\`saving result for \${id} failed\`);       // async listener rejects
});
runner.on('error', (err) => console.log('captured:', err.message));
runner.finish('job-7');
// runner.emit('done', 7);   // compile error: number is not assignable to string`,
      output: `captured: saving result for job-7 failed`,
      steps: [
        'Without `captureRejections`, the rejected promise from the async listener would be an unhandled rejection.',
        'With it, the rejection is routed to the `\'error\'` event.',
        'The generic `EventEmitter<JobEvents>` (from `@types/node`) checks event names and arguments at compile time.',
      ],
    },
  ],
  lineByLine: [
    { code: 'emitter.on(\'done\', async () => { await save(); })', note: 'A rejection here is unhandled unless captureRejections is on.' },
    { code: 'class A extends EventEmitter { constructor() { this.x = 1; } }', note: 'Must call super() first.' },
  ],
  realWorld: [
    'An import job emits `start`, `row`, `progress`, `error` and `done`; a CLI shows a progress bar and the API forwards events to a websocket.',
  ],
  mistakes: [
    { mistake: 'Emitting events from constructors synchronously.', fix: 'Defer with process.nextTick.' },
    { mistake: 'Using emitters for request/response.', fix: 'Return promises instead.' },
  ],
  bestPractices: [
    'Emit `\'error\'` for failures and document it.',
    'Defer events from constructors with `process.nextTick`.',
    'Do not use events for request-response; use functions or promises.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you create your own event-emitting class?', answer: 'Extend `EventEmitter`, call `super()` in the constructor, and call `this.emit(name, payload)` from methods; callers subscribe with `on` and `once`.' },
    { level: 'beginner', question: 'Why should events usually carry a single payload object?', answer: 'Objects can gain fields without breaking existing listeners and make arguments self-describing, whereas positional arguments are fragile when the event evolves.' },
    { level: 'intermediate', question: 'Why should a class not emit events synchronously in its constructor?', answer: 'The caller cannot attach listeners until the constructor returns, so those events are lost; deferring with `process.nextTick` gives callers a chance to subscribe.' },
    { level: 'intermediate', question: 'What problem does `captureRejections` solve?', answer: 'Async listeners return promises that EventEmitter ignores, so their rejections become unhandled; with `captureRejections: true` they are forwarded to the `\'error\'` event or a `Symbol.for(\'nodejs.rejection\')` method.' },
    { level: 'advanced', question: 'When is an event emitter the wrong abstraction?', answer: 'When the caller needs a single result or must know about failure, such as fetching data or saving a record; promises express that directly, while events suit repeated notifications to many listeners.' },
    { level: 'scenario', question: 'A file-processing service must report progress to logs, metrics and a websocket. How would you design it with emitters?', answer: 'The processor extends EventEmitter and emits documented progress, error and done events; separate adapters subscribe for logging, metrics and websocket forwarding, so the processor stays independent and testable.' },
    { level: 'production', question: 'How do you type custom events in TypeScript with Node\'s EventEmitter?', answer: 'Pass an event map to the generic, such as `EventEmitter<{ done: [string, number] }>`, so `on` and `emit` check event names and argument tuples at compile time.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Importer', task: 'Build an importer emitting start, row, progress and done.', expected: 'A CLI shows progress.' },
    { level: 'intermediate', title: 'Defer', task: 'Fix a class that emits ready in its constructor.', expected: 'The listener runs.' },
    { level: 'advanced', title: 'Typed', task: 'Type a JobRunner\'s events in TypeScript.', expected: 'Wrong arguments fail to compile.' },
  ],
  quiz: [
    { question: 'What must a subclass constructor call first?', options: ['this.init()', 'super()', 'EventEmitter.call()'], answer: 1, explanation: 'Required for class inheritance.' },
    { question: 'How do you avoid losing constructor events?', options: ['Emit twice', 'Defer with process.nextTick', 'Use once'], answer: 1, explanation: 'Listeners attach after construction.' },
    { question: 'What does captureRejections do?', options: ['Retries listeners', 'Routes async listener rejections to error', 'Ignores errors'], answer: 1, explanation: 'Prevents unhandled rejections.' },
  ],
  diagrams: [],
};
