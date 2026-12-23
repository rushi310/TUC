import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'file-handling',
  title: 'File Handling',
  level: 'intermediate',
  minutes: 16,
  summary: 'Practical file handling in Node.js: choosing between readFile and streams, line-by-line processing with readline, working with JSON and CSV data files, file handles and positional reads, file locking concerns, handling uploads safely and cleaning up temporary files.',

  definition: [
    'File handling covers the patterns applications use around the fs API: reading structured data, processing large files line by line, writing safely, managing file handles and dealing with concurrency and cleanup.',
  ],
  why: [
    'Data imports, report exports, uploads and logs are core backend tasks, and mistakes cause memory exhaustion, corrupted files and leaked file descriptors.',
  ],
  internals: [
    'Small files: `readFile`/`writeFile`. Large files: streams or `readline` over a read stream.',
    '`fs.promises.open` returns a `FileHandle` for positional reads/writes; always close it in `finally` (or with `await using` in newer Node).',
    'JSON files must be parsed with error handling; concurrent writes to the same JSON file need serialisation or a database.',
    'Uploads should be streamed to disk or object storage with size limits, generated names and type checks.',
    'Temporary files should be created in `os.tmpdir()` with unique names and removed in `finally`.',
  ],
  syntax: [
    {
      title: 'Line-by-line reading',
      level: 'beginner',
      language: 'javascript',
      code: `const rl = readline.createInterface({ input: fs.createReadStream('big.csv'), crlfDelay: Infinity });
for await (const line of rl) handle(line);`,
    },
  ],
  examples: [
    {
      title: 'Reading a CSV line by line',
      level: 'beginner',
      language: 'javascript',
      filename: 'csv-lines.js',
      code: `const fs = require('node:fs');
const fsp = require('node:fs/promises');
const readline = require('node:readline');
const path = require('node:path');
const os = require('node:os');

(async () => {
  const file = path.join(os.tmpdir(), \`tuc-attendance-\${process.pid}.csv\`);
  await fsp.writeFile(file, 'student,status\\r\\nAsha,present\\r\\nRavi,absent\\r\\nMeera,present\\r\\n');
  try {
    const rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity });
    const counts = {};
    let header = true;
    for await (const line of rl) {
      if (header) { header = false; continue; }
      const [, status] = line.split(',');
      counts[status] = (counts[status] ?? 0) + 1;
    }
    console.log(counts);
  } finally {
    await fsp.rm(file, { force: true });
  }
})();`,
      output: `{ present: 2, absent: 1 }`,
      runnable: true,
      steps: [
        '`readline` yields one line at a time, so file size does not matter.',
        '`crlfDelay: Infinity` treats `\\r\\n` as a single line break (Windows files).',
        '`finally` removes the temporary file even if parsing fails.',
      ],
    },
    {
      title: 'A JSON file store with serialised writes',
      level: 'intermediate',
      language: 'javascript',
      filename: 'json-store.js',
      code: `const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

class JsonStore {
  #file; #queue = Promise.resolve();
  constructor(file) { this.#file = file; }
  async read() {
    try { return JSON.parse(await fsp.readFile(this.#file, 'utf8')); }
    catch (err) { if (err.code === 'ENOENT') return []; throw err; }
  }
  update(fn) {                                   // queue updates so they never interleave
    const run = this.#queue.then(async () => {
      const data = await this.read();
      const next = fn(data);
      const tmp = this.#file + '.tmp';
      await fsp.writeFile(tmp, JSON.stringify(next));
      await fsp.rename(tmp, this.#file);
      return next;
    });
    this.#queue = run.catch(() => {});
    return run;
  }
}

(async () => {
  const file = path.join(os.tmpdir(), \`tuc-students-\${process.pid}.json\`);
  const store = new JsonStore(file);
  await Promise.all(['Asha', 'Ravi', 'Meera', 'Kiran'].map((name) => store.update((list) => [...list, name])));
  console.log((await store.read()).length, 'students saved');
  await fsp.rm(file, { force: true });
})();`,
      output: `4 students saved`,
      runnable: true,
      steps: [
        'Four concurrent updates would overwrite each other if each read and wrote independently.',
        'The promise queue runs one update at a time, so none is lost.',
        'This only protects a single process; multiple processes or servers need a database.',
      ],
    },
    {
      title: 'FileHandle, positional reads and cleanup',
      level: 'advanced',
      language: 'javascript',
      filename: 'filehandle.js',
      code: `const fsp = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

async function readTail(file, bytes) {
  const fh = await fsp.open(file, 'r');
  try {
    const { size } = await fh.stat();
    const length = Math.min(bytes, size);
    const buf = Buffer.alloc(length);
    await fh.read(buf, 0, length, size - length);   // read from a position, not the start
    return buf.toString('utf8');
  } finally {
    await fh.close();                                 // always release the descriptor
  }
}

(async () => {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tuc-fh-'));
  const log = path.join(dir, 'app.log');
  const lines = Array.from({ length: 1000 }, (_, i) => \`line \${i + 1}\`).join('\\n') + '\\n';
  await fsp.writeFile(log, lines);
  const tail = (await readTail(log, 30)).trim().split('\\n').slice(-2);
  console.log(tail);
  await fsp.rm(dir, { recursive: true });
})();`,
      output: `[ 'line 999', 'line 1000' ]`,
      runnable: true,
      steps: [
        'A `FileHandle` lets you read at any byte position, like `tail` reading only the end of a log.',
        'Only 30 bytes are read, regardless of file size.',
        'Unclosed handles leak file descriptors until the process hits its limit (EMFILE).',
      ],
    },
  ],
  lineByLine: [
    { code: 'const data = JSON.parse(await readFile(\'db.json\')) // in every request, then writeFile', note: 'Concurrent requests overwrite each other\'s changes.' },
    { code: 'fs.createWriteStream(path.join(\'uploads\', file.originalname))', note: 'Attacker controls the path and can overwrite files.' },
  ],
  realWorld: [
    'A nightly job imports a 1 GB CSV of attendance records line by line, validates each row and writes rejected rows to an errors file.',
  ],
  mistakes: [
    { mistake: 'Opening handles without closing them on errors.', fix: 'Use try/finally.' },
    { mistake: 'Ignoring \\r in Windows CSV files.', fix: 'Use readline with crlfDelay or trim lines.' },
  ],
  bestPractices: [
    'Stream anything that may be large.',
    'Close file handles in finally.',
    'Never trust uploaded file names.',
  ],
  interview: [
    { level: 'beginner', question: 'When should you use readFile versus streams?', answer: 'Use readFile for small, bounded files like configuration; use streams or readline for files whose size is large or unknown, so memory use stays constant.' },
    { level: 'beginner', question: 'How do you process a large text file line by line?', answer: 'Create a read stream, wrap it with `readline.createInterface({ crlfDelay: Infinity })` and iterate with `for await`, handling each line as it arrives.' },
    { level: 'intermediate', question: 'What is a FileHandle and why must it be closed?', answer: 'An object from `fs.promises.open` wrapping an operating system file descriptor; descriptors are limited per process, so unclosed handles eventually cause EMFILE errors.' },
    { level: 'intermediate', question: 'Why is a JSON file a poor database for a web API?', answer: 'Concurrent requests read and rewrite the whole file, causing lost updates; it does not scale across processes, has no indexes or transactions, and a crash mid-write can corrupt it.' },
    { level: 'advanced', question: 'How do you handle file uploads safely in Node?', answer: 'Stream them with size limits, generate server-side file names, store outside the web root or in object storage, verify type by content, scan if required, and never use the client\'s file name as a path.' },
    { level: 'scenario', question: 'A nightly import of a 1 GB CSV crashes with heap out of memory. How do you fix it?', answer: 'Replace readFile and split with a read stream and readline or a streaming CSV parser, validate and insert rows in batches, and write rejected rows to a separate file.' },
    { level: 'production', question: 'Your service starts failing with EMFILE: too many open files under load. How do you investigate?', answer: 'Look for handles or streams not closed on error paths, unbounded concurrent file opens and leaked sockets; add finally blocks, pipeline, and concurrency limits, and check the ulimit.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Lines', task: 'Count statuses in a large attendance CSV with readline.', expected: 'Memory stays low.' },
    { level: 'intermediate', title: 'Store', task: 'Build a JsonStore whose concurrent updates never lose data.', expected: '100 parallel updates all persist.' },
    { level: 'advanced', title: 'Tail', task: 'Implement readTail using a FileHandle.', expected: 'Last N lines print.' },
  ],
  quiz: [
    { question: 'What does crlfDelay: Infinity do?', options: ['Skips lines', 'Treats \\r\\n as one line break', 'Delays reading'], answer: 1, explanation: 'Handles Windows endings.' },
    { question: 'Why close a FileHandle in finally?', options: ['Speed', 'To release the descriptor even on errors', 'It is required syntax'], answer: 1, explanation: 'Closing in `finally` releases the file descriptor even when an error occurs, which prevents EMFILE errors.' },
    { question: 'Why is JSON-file storage risky for APIs?', options: ['Too slow to parse', 'Concurrent writes lose updates', 'JSON cannot store arrays'], answer: 1, explanation: 'Read-modify-write races.' },
  ],
  diagrams: [],
};
