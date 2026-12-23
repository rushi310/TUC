import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'streams',
  title: 'Streams',
  level: 'advanced',
  minutes: 18,
  summary: 'Node.js streams: Readable, Writable, Duplex and Transform streams, processing data in chunks, backpressure and highWaterMark, piping with stream.pipeline for error handling and cleanup, object mode, async iteration and building custom transforms.',

  definition: [
    'A stream processes data piece by piece as it becomes available instead of loading everything into memory, connecting sources (Readable) to destinations (Writable) through optional Transform steps.',
  ],
  why: [
    'Streams let a 512 MB server handle multi-gigabyte files and many concurrent uploads, and they are behind HTTP requests and responses, file I/O, sockets, compression and child process pipes.',
  ],
  internals: [
    'Readable produces chunks; Writable consumes them; Duplex does both independently (sockets); Transform modifies data passing through (gzip, encryption).',
    'Backpressure: `write()` returns false when the destination\'s buffer exceeds `highWaterMark`; the source should pause until `\'drain\'`.',
    '`stream.pipeline(...)` (or `stream/promises`) connects streams, propagates errors and destroys all streams on failure; plain `.pipe()` does not.',
    'Readable streams are async iterable: `for await (const chunk of readable)`.',
    '`objectMode: true` streams pass JavaScript objects instead of bytes.',
  ],
  syntax: [
    {
      title: 'Copy a file with streams',
      level: 'beginner',
      language: 'javascript',
      code: `const { pipeline } = require('node:stream/promises');
await pipeline(fs.createReadStream('big.log'), fs.createWriteStream('copy.log'));`,
    },
  ],
  examples: [
    {
      title: 'Reading in chunks',
      level: 'beginner',
      language: 'javascript',
      filename: 'chunks.js',
      code: `const { Readable } = require('node:stream');

const source = Readable.from(['Asha,91\\n', 'Ravi,78\\n', 'Meera,85\\n']);

(async () => {
  let chunks = 0;
  let text = '';
  for await (const chunk of source) {
    chunks++;
    text += chunk;
  }
  console.log('chunks:', chunks);
  console.log('rows:', text.trim().split('\\n').length);
})();`,
      output: `chunks: 3
rows: 3`,
      runnable: true,
      steps: [
        '`Readable.from` turns an iterable into a readable stream; files and sockets work the same way.',
        '`for await` consumes chunks one at a time, pausing the source while the loop body runs.',
        'Real file streams emit 64 KiB chunks by default.',
      ],
    },
    {
      title: 'Custom Transform with pipeline',
      level: 'intermediate',
      language: 'javascript',
      filename: 'transform.js',
      code: `const { Readable, Transform, Writable } = require('node:stream');
const { pipeline } = require('node:stream/promises');

// Split incoming text into lines, then turn lines into objects
function lines() {
  let rest = '';
  return new Transform({
    readableObjectMode: true,
    transform(chunk, _enc, done) {
      const parts = (rest + chunk).split('\\n');
      rest = parts.pop();
      for (const p of parts) if (p) this.push(p);
      done();
    },
    flush(done) { if (rest) this.push(rest); done(); },
  });
}
const parse = () => new Transform({
  objectMode: true,
  transform(line, _enc, done) {
    const [name, mark] = line.split(',');
    if (Number.isNaN(Number(mark))) return done(new Error(\`bad mark for \${name}\`));
    done(null, { name, mark: Number(mark) });
  },
});
const results = [];
const collect = new Writable({ objectMode: true, write(obj, _e, done) { results.push(obj); done(); } });

(async () => {
  // chunk boundaries deliberately split a line in half
  await pipeline(Readable.from(['Asha,91\\nRa', 'vi,78\\nMeera,8', '5']), lines(), parse(), collect);
  console.log(results);
  try {
    await pipeline(Readable.from(['Kiran,abc\\n']), lines(), parse(), new Writable({ objectMode: true, write(_o, _e, d) { d(); } }));
  } catch (err) {
    console.log('pipeline failed:', err.message);
  }
})();`,
      output: `[
  { name: 'Asha', mark: 91 },
  { name: 'Ravi', mark: 78 },
  { name: 'Meera', mark: 85 }
]
pipeline failed: bad mark for Kiran`,
      runnable: true,
      steps: [
        'The line splitter keeps a partial line until the next chunk completes it.',
        'Object mode lets later stages work with objects instead of bytes.',
        'An error in any stage rejects `pipeline` and destroys every stream in it.',
      ],
    },
    {
      title: 'Backpressure',
      level: 'advanced',
      language: 'javascript',
      filename: 'backpressure.js',
      code: `const { Writable } = require('node:stream');

// A slow destination with a small buffer
const slow = new Writable({
  highWaterMark: 4,              // bytes
  write(chunk, _enc, done) { setTimeout(done, 5); },
});

let falseReturns = 0;
let drains = 0;
slow.on('drain', () => drains++);

async function produce() {
  for (let i = 0; i < 10; i++) {
    const ok = slow.write('row\\n');
    if (!ok) {
      falseReturns++;
      await new Promise((resolve) => slow.once('drain', resolve));   // respect backpressure
    }
  }
  slow.end(() => {
    console.log('write() returned false:', falseReturns > 0);
    console.log('waited for drain each time:', drains === falseReturns);
    console.log('buffered at end:', slow.writableLength);
  });
}
produce();`,
      output: `write() returned false: true
waited for drain each time: true
buffered at end: 0`,
      runnable: true,
      steps: [
        'When the buffer reaches `highWaterMark`, `write` returns false: a signal to stop.',
        'The producer waits for `\'drain\'` before writing more, so memory stays bounded.',
        '`pipeline` and `for await` handle this automatically; manual writers must do it themselves.',
      ],
    },
  ],
  lineByLine: [
    { code: 'readable.pipe(transform).pipe(res)', note: 'An error in readable does not close res; the request hangs and leaks. Use pipeline.' },
    { code: 'while (more) stream.write(data) // ignore return value', note: 'Ignoring backpressure buffers everything in memory.' },
  ],
  realWorld: [
    'A CSV export of 2 million enrolments streams rows from the database cursor through a CSV transform and gzip directly into the HTTP response with constant memory.',
  ],
  mistakes: [
    { mistake: 'Calling done() twice in a transform.', fix: 'Call it exactly once per chunk.' },
    { mistake: 'Using readFile for large exports.', fix: 'Stream from source to response.' },
  ],
  bestPractices: [
    'Use `pipeline` from `node:stream/promises`, not chained `.pipe()`.',
    'Respect backpressure in custom writers.',
    'Prefer async iteration for simple consumers.',
  ],
  interview: [
    { level: 'beginner', question: 'What problem do streams solve?', answer: 'They process data incrementally in chunks, so memory use stays constant regardless of data size and work can start before all data has arrived.' },
    { level: 'beginner', question: 'What are the four types of streams?', answer: 'Readable streams produce data, Writable streams consume it, Duplex streams do both independently like sockets, and Transform streams are duplex streams whose output is computed from their input, like gzip.' },
    { level: 'intermediate', question: 'What is backpressure in Node streams?', answer: 'The mechanism that slows a fast producer when the consumer cannot keep up: `write()` returns false once the buffer reaches `highWaterMark`, and the producer should wait for `\'drain\'`.' },
    { level: 'intermediate', question: 'Why use `stream.pipeline` instead of `.pipe()`?', answer: '`pipeline` forwards errors from any stage, destroys all streams on failure to release file descriptors and sockets, and reports completion through a callback or promise; `.pipe()` does none of that.' },
    { level: 'advanced', question: 'What does object mode change?', answer: 'The stream passes arbitrary JavaScript values instead of Buffers or strings, and `highWaterMark` counts objects rather than bytes, which suits record-processing pipelines.' },
    { level: 'scenario', question: 'An export endpoint crashes with out-of-memory errors for large customers. How do you redesign it?', answer: 'Stream rows from a database cursor through a transform that formats CSV, optionally gzip, into the response with `pipeline`, so memory stays bounded and the client receives data immediately.' },
    { level: 'production', question: 'How do you handle a client disconnecting halfway through a streamed download?', answer: 'With `pipeline`, the response stream closing causes the pipeline to error and destroy the source, closing the file or database cursor; also listen for `close` on the request to stop upstream work.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read', task: 'Count lines in a large file with a read stream.', expected: 'Memory stays flat.' },
    { level: 'intermediate', title: 'Transform', task: 'Write a transform that uppercases text, used with pipeline.', expected: 'Output file is uppercased.' },
    { level: 'advanced', title: 'Export', task: 'Stream 100,000 generated rows as CSV to an HTTP response.', expected: 'Memory stays bounded.' },
  ],
  quiz: [
    { question: 'What does write() returning false mean?', options: ['Write failed', 'The buffer is full, wait for drain', 'Stream closed'], answer: 1, explanation: '`false` signals backpressure: stop writing until the stream emits `drain`.' },
    { question: 'Which stream type is gzip?', options: ['Readable', 'Writable', 'Transform'], answer: 2, explanation: 'It modifies passing data.' },
    { question: 'Why prefer pipeline over pipe?', options: ['Speed', 'It propagates errors and cleans up', 'Shorter syntax'], answer: 1, explanation: 'pipe leaks on errors.' },
  ],
  diagrams: [],
};
