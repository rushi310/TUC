import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'fs',
  title: 'fs',
  level: 'intermediate',
  minutes: 16,
  summary: 'The Node.js file system module in depth: synchronous, callback and promise APIs, reading and writing files with encodings and flags, appending, working with directories recursively, file metadata, safe atomic writes, and watching files for changes.',

  definition: [
    'The `fs` module provides access to the file system: reading, writing, appending, deleting and renaming files, creating and listing directories, inspecting metadata and watching for changes.',
  ],
  why: [
    'Configuration, uploads, logs, exports and caches all touch files, and mistakes there cause data loss, blocking and security holes such as path traversal.',
  ],
  internals: [
    'Three styles: `fs.readFileSync`, `fs.readFile(cb)` and `fs/promises` (`await readFile`); prefer promises in application code.',
    '`writeFile` replaces content; `appendFile` adds; flags like `\'wx\'` fail if the file exists.',
    '`mkdir(dir, { recursive: true })`, `readdir(dir, { withFileTypes: true, recursive: true })`, `rm(path, { recursive: true, force: true })` manage directories.',
    '`stat` returns size, timestamps and type; `access`/`constants` check permissions, though trying the operation and handling the error avoids race conditions.',
    '`fs.watch` reports changes using OS notifications; behaviour differs between platforms.',
  ],
  syntax: [
    {
      title: 'Read and write with promises',
      level: 'beginner',
      language: 'javascript',
      code: `const { readFile, writeFile } = require('node:fs/promises');
const text = await readFile('in.txt', 'utf8');
await writeFile('out.txt', text.toUpperCase());`,
    },
  ],
  examples: [
    {
      title: 'Reading, writing and appending',
      level: 'beginner',
      language: 'javascript',
      filename: 'files.js',
      code: `const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tuc-fs-'));
  const file = path.join(dir, 'attendance.txt');

  await fs.writeFile(file, 'Asha present\\n');
  await fs.appendFile(file, 'Ravi absent\\n');
  console.log((await fs.readFile(file, 'utf8')).trim().split('\\n'));

  try { await fs.writeFile(file, 'x', { flag: 'wx' }); }
  catch (err) { console.log('wx on existing file:', err.code); }

  const info = await fs.stat(file);
  console.log('size:', info.size, 'isFile:', info.isFile());
  await fs.rm(dir, { recursive: true });
})();`,
      output: `[ 'Asha present', 'Ravi absent' ]
wx on existing file: EEXIST
size: 25 isFile: true`,
      runnable: true,
      steps: [
        '`writeFile` creates or replaces; `appendFile` adds to the end.',
        'The `wx` flag refuses to overwrite and reports `EEXIST`.',
        '`mkdtemp` creates a unique temporary directory for safe experiments.',
      ],
    },
    {
      title: 'Directories',
      level: 'intermediate',
      language: 'javascript',
      filename: 'dirs.js',
      code: `const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

(async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'tuc-dirs-'));
  await fs.mkdir(path.join(root, 'courses', 'node', 'week1'), { recursive: true });
  await fs.writeFile(path.join(root, 'courses', 'node', 'week1', 'notes.md'), '# Week 1');
  await fs.writeFile(path.join(root, 'courses', 'readme.md'), '# Courses');

  const entries = await fs.readdir(root, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((e) => e.isFile())
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .sort();
  console.log(files);

  await fs.rm(root, { recursive: true, force: true });
  console.log('removed:', await fs.access(root).then(() => false, () => true));
})();`,
      output: `[ 'courses/node/week1/notes.md', 'courses/readme.md' ]
removed: true`,
      runnable: true,
      steps: [
        '`recursive: true` creates all missing parent directories.',
        '`readdir` with `recursive` and `withFileTypes` walks the tree (Node 20+); `parentPath` gives each entry\'s folder.',
        '`rm` with `recursive` deletes the tree; `force` ignores a missing path.',
      ],
    },
    {
      title: 'Atomic writes and watching',
      level: 'advanced',
      language: 'javascript',
      filename: 'atomic.js',
      code: `const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

async function writeJsonAtomic(file, data) {
  const tmp = \`\${file}.\${crypto.randomUUID()}.tmp\`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, file);           // atomic on the same file system: readers see old or new, never half
}

(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tuc-atomic-'));
  const file = path.join(dir, 'progress.json');
  await writeJsonAtomic(file, { lessons: 1 });
  await writeJsonAtomic(file, { lessons: 2 });
  console.log(JSON.parse(await fs.readFile(file, 'utf8')));
  console.log('temp files left:', (await fs.readdir(dir)).filter((n) => n.endsWith('.tmp')).length);
  await fs.rm(dir, { recursive: true });
})();
// Watching (not run here): for await (const e of fs.watch(dir)) console.log(e.eventType, e.filename);`,
      output: `{ lessons: 2 }
temp files left: 0`,
      runnable: true,
      steps: [
        'Writing directly to the target can leave a half-written file if the process crashes mid-write.',
        'Writing a temporary file in the same directory and renaming it replaces the file in one step.',
        '`fs.watch` (promise form returns an async iterator) suits development tools; platform differences make it unsuitable for critical logic.',
      ],
    },
  ],
  lineByLine: [
    { code: 'fs.readFile(path.join(\'uploads\', req.query.name))', note: 'name=../../etc/passwd escapes the folder (path traversal).' },
    { code: 'if (fs.existsSync(f)) fs.unlinkSync(f)', note: 'Race between check and use; call rm with force or handle ENOENT.' },
  ],
  realWorld: [
    'An upload service writes files under a fixed uploads root with generated names, writes atomically via a temporary file and rename, and streams large files.',
  ],
  mistakes: [
    { mistake: 'Reading a 2 GB file with readFile.', fix: 'Use streams.' },
    { mistake: 'Forgetting the encoding and printing a Buffer.', fix: 'Pass \'utf8\' to get a string.' },
  ],
  bestPractices: [
    'Use `fs/promises` and streams for large files.',
    'Write atomically: temp file then `rename`.',
    'Never build paths directly from user input.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the three API styles in the fs module?', answer: 'Synchronous functions ending in Sync that block, callback functions with error-first callbacks, and promise functions from `fs/promises` that work with async/await.' },
    { level: 'beginner', question: 'What is the difference between `writeFile` and `appendFile`?', answer: '`writeFile` creates the file or replaces its entire content, while `appendFile` creates it if needed and adds data to the end of existing content.' },
    { level: 'intermediate', question: 'How do you create nested directories and walk a directory tree?', answer: 'Use `mkdir` with `{ recursive: true }` to create missing parents, and `readdir` with `{ recursive: true, withFileTypes: true }` (or a manual recursive walk) to list the tree.' },
    { level: 'intermediate', question: 'Why is checking `existsSync` before opening a file a poor pattern?', answer: 'The file can change between the check and the use (a time-of-check to time-of-use race); performing the operation and handling errors like ENOENT is both safer and simpler.' },
    { level: 'advanced', question: 'How do you write a file atomically in Node?', answer: 'Write the new content to a temporary file in the same directory, optionally fsync it, then `rename` it over the target, which replaces the file in one step on the same file system.' },
    { level: 'scenario', question: 'A download endpoint takes a file name from the query string and a pentester reads /etc/passwd. How do you fix it?', answer: 'Resolve the path against a fixed root, verify the resolved path still starts with that root, reject separators and `..`, or better map ids to stored file names server-side.' },
    { level: 'production', question: 'A service writes uploaded files to local disk in a container that is replaced on deploy. What problems arise and how do you fix them?', answer: 'Files vanish with the container and are not shared between replicas. Store uploads in object storage such as S3 or a mounted persistent volume, and keep only temporary files locally.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Basics', task: 'Write, append and read an attendance file with fs/promises.', expected: 'The final content has both lines.' },
    { level: 'intermediate', title: 'Tree', task: 'List all .md files in a directory tree with their sizes.', expected: 'Output is sorted and relative.' },
    { level: 'advanced', title: 'Atomic', task: 'Implement writeJsonAtomic and kill the process mid-write in a test.', expected: 'The file is never half-written.' },
  ],
  quiz: [
    { question: 'Which flag makes writeFile fail if the file exists?', options: ['a', 'w', 'wx'], answer: 2, explanation: 'The `x` in the `wx` flag means exclusive: the write fails with EEXIST if the file already exists.' },
    { question: 'Which option creates parent directories?', options: ['force', 'recursive', 'parents'], answer: 1, explanation: 'mkdir(dir, { recursive: true }).' },
    { question: 'How do you replace a file atomically?', options: ['appendFile', 'Write a temp file then rename', 'truncate then write'], answer: 1, explanation: 'rename swaps in one step.' },
  ],
  diagrams: [],
};
