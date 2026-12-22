import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'week-1-machine-test',
  title: 'Week 1 Machine Test: Student File Management System',
  level: 'intermediate',
  minutes: 30,
  summary: 'Week 1 machine test with Node.js 24 and core modules only: build a Student File Management System that adds, lists, finds, updates and deletes students stored in a JSON file, validates input, writes atomically and handles file system errors such as missing files, corrupt JSON and concurrent writes.',

  definition: [
    'The machine test is a timed practical exercise that combines the first week\'s topics, fs/promises, path, error handling, modules and async/await, into one small data-management application.',
  ],
  why: [
    'It mirrors real backend work: a data layer, validation, clear errors and safe persistence, and the same shape later becomes an Express API backed by MongoDB.',
  ],
  internals: [
    'Split the code into a store module (read and write the JSON file), a service with the five operations, and a small entry point that calls them.',
    'Treat a missing file (`ENOENT`) as an empty list; treat unparsable JSON as a real error that must not be overwritten silently.',
    'Write atomically: write to a temporary file in the same directory, then `rename` it over the real file, so a crash never leaves a half-written file.',
    'Generate ids on the server, validate name, email and marks, and throw typed errors (validation, not found) that the caller can turn into messages or HTTP status codes.',
    'Serialise writes with a simple promise queue so two operations at once cannot overwrite each other\'s changes.',
  ],
  syntax: [
    {
      title: 'Project layout',
      level: 'beginner',
      language: 'text',
      code: `student-manager/
  package.json          { "type": "commonjs", "scripts": { "start": "node index.js" } }
  index.js              entry point: calls the service and prints results
  src/student-store.js  readAll() and writeAll() on data/students.json
  src/student-service.js add, getAll, getById, update, remove + validation
  data/students.json    created on first write`,
    },
  ],
  examples: [
    {
      title: 'Data layer: read and write the JSON file',
      level: 'beginner',
      language: 'javascript',
      filename: 'student-store.js',
      code: `const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

function createStore(file) {
  async function readAll() {
    try {
      const text = await fs.readFile(file, 'utf8');
      return JSON.parse(text);
    } catch (err) {
      if (err.code === 'ENOENT') return [];      // first run: no file yet
      throw err;
    }
  }
  async function writeAll(students) {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(students, null, 2));
    await fs.rename(tmp, file);                   // atomic replace
  }
  return { readAll, writeAll };
}

(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'students-'));
  try {
    const store = createStore(path.join(dir, 'data', 'students.json'));
    console.log('first read:', await store.readAll());
    await store.writeAll([{ id: 1, name: 'Asha' }]);
    console.log('after write:', await store.readAll());
    const files = await fs.readdir(path.join(dir, 'data'));
    console.log('files on disk:', files);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
})();`,
      output: `first read: []
after write: [ { id: 1, name: 'Asha' } ]
files on disk: [ 'students.json' ]`,
      runnable: true,
      steps: [
        'A missing file is normal on first run, so `ENOENT` becomes an empty list; every other error is re-thrown.',
        '`mkdir` with `recursive: true` creates the data folder if needed and does nothing if it exists.',
        'Writing to `.tmp` and renaming means readers see either the old file or the new one, never a partial file, and no `.tmp` file is left behind.',
      ],
    },
    {
      title: 'Service: add, get all, get by id, update, delete',
      level: 'intermediate',
      language: 'javascript',
      filename: 'student-service.js',
      code: `const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

class ValidationError extends Error { constructor(msg) { super(msg); this.name = 'ValidationError'; } }
class NotFoundError extends Error { constructor(id) { super(\`Student \${id} not found\`); this.name = 'NotFoundError'; } }

function createStudentService(file) {
  const readAll = async () => {
    try { return JSON.parse(await fs.readFile(file, 'utf8')); }
    catch (err) { if (err.code === 'ENOENT') return []; throw err; }
  };
  const writeAll = async (list) => {
    await fs.writeFile(file + '.tmp', JSON.stringify(list, null, 2));
    await fs.rename(file + '.tmp', file);
  };
  function validate(input, partial = false) {
    const { name, email, marks } = input;
    if (!partial || name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) throw new ValidationError('name must be at least 2 characters');
    }
    if (!partial || email !== undefined) {
      if (typeof email !== 'string' || !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(email)) throw new ValidationError('email is invalid');
    }
    if (marks !== undefined && (!Number.isInteger(marks) || marks < 0 || marks > 100)) throw new ValidationError('marks must be an integer from 0 to 100');
  }
  return {
    async add(input) {
      validate(input);
      const list = await readAll();
      if (list.some((s) => s.email === input.email)) throw new ValidationError('email already exists');
      const student = { id: Math.max(0, ...list.map((s) => s.id)) + 1, name: input.name.trim(), email: input.email, marks: input.marks ?? 0 };
      list.push(student);
      await writeAll(list);
      return { ...student };
    },
    async getAll() { return readAll(); },
    async getById(id) {
      const student = (await readAll()).find((s) => s.id === id);
      if (!student) throw new NotFoundError(id);
      return student;
    },
    async update(id, changes) {
      validate(changes, true);
      const list = await readAll();
      const index = list.findIndex((s) => s.id === id);
      if (index === -1) throw new NotFoundError(id);
      const { name, email, marks } = changes;           // ignore unknown fields such as id
      list[index] = { ...list[index], ...(name && { name: name.trim() }), ...(email && { email }), ...(marks !== undefined && { marks }) };
      await writeAll(list);
      return { ...list[index] };
    },
    async remove(id) {
      const list = await readAll();
      const next = list.filter((s) => s.id !== id);
      if (next.length === list.length) throw new NotFoundError(id);
      await writeAll(next);
    },
  };
}

(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'students-'));
  const svc = createStudentService(path.join(dir, 'students.json'));
  const attempt = async (label, fn) => {
    try { console.log(label, await fn()); }
    catch (err) { console.log(label, \`\${err.name}: \${err.message}\`); }
  };
  try {
    await attempt('add:', () => svc.add({ name: 'Asha', email: 'asha@tuc.dev', marks: 91 }));
    await attempt('add:', () => svc.add({ name: 'Ravi', email: 'ravi@tuc.dev' }));
    await attempt('add:', () => svc.add({ name: 'R', email: 'bad' }));
    await attempt('get 2:', () => svc.getById(2));
    await attempt('update 2:', () => svc.update(2, { marks: 78, id: 50 }));
    await attempt('update 9:', () => svc.update(9, { marks: 10 }));
    await attempt('delete 1:', () => svc.remove(1));
    await attempt('delete 1:', () => svc.remove(1));
    await attempt('all:', () => svc.getAll());
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
})();`,
      output: `add: { id: 1, name: 'Asha', email: 'asha@tuc.dev', marks: 91 }
add: { id: 2, name: 'Ravi', email: 'ravi@tuc.dev', marks: 0 }
add: ValidationError: name must be at least 2 characters
get 2: { id: 2, name: 'Ravi', email: 'ravi@tuc.dev', marks: 0 }
update 2: { id: 2, name: 'Ravi', email: 'ravi@tuc.dev', marks: 78 }
update 9: NotFoundError: Student 9 not found
delete 1: undefined
delete 1: NotFoundError: Student 1 not found
all: [ { id: 2, name: 'Ravi', email: 'ravi@tuc.dev', marks: 78 } ]`,
      runnable: true,
      steps: [
        'Each operation reads the file, changes the list and writes it back, so data survives restarts.',
        'Ids come from the highest existing id plus one; the client cannot choose or change an id, which is why `id: 50` in the update is ignored.',
        'Typed errors let the caller decide what to show, and later map cleanly to HTTP 400 and 404 in Express.',
      ],
    },
    {
      title: 'Handling file system errors and concurrent writes',
      level: 'advanced',
      language: 'javascript',
      filename: 'robust-store.js',
      code: `const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

class CorruptDataError extends Error {
  constructor(file, cause) { super(\`Data file \${path.basename(file)} is not valid JSON\`, { cause }); this.name = 'CorruptDataError'; }
}

function createStore(file) {
  let queue = Promise.resolve();
  async function readAll() {
    let text;
    try { text = await fs.readFile(file, 'utf8'); }
    catch (err) { if (err.code === 'ENOENT') return []; throw err; }
    try { return JSON.parse(text); }
    catch (err) { throw new CorruptDataError(file, err); }   // never overwrite data we could not read
  }
  // Run read-modify-write operations one at a time
  function update(change) {
    const run = queue.then(async () => {
      const list = await readAll();
      const result = change(list);
      await fs.writeFile(file + '.tmp', JSON.stringify(list));
      await fs.rename(file + '.tmp', file);
      return result;
    });
    queue = run.catch(() => {});      // keep the queue alive after a failure
    return run;
  }
  return { readAll, update };
}

(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'students-'));
  try {
    const store = createStore(path.join(dir, 'students.json'));
    const names = ['Asha', 'Ravi', 'Meera', 'Kiran', 'Zoya'];
    // five adds started at the same moment
    await Promise.all(names.map((name) => store.update((list) => {
      const id = list.length + 1;
      list.push({ id, name });
      return id;
    })));
    const saved = await store.readAll();
    console.log('saved:', saved.length, 'unique ids:', new Set(saved.map((s) => s.id)).size);

    await fs.writeFile(path.join(dir, 'students.json'), '[{"id": 1, "name": "As');   // simulate a corrupt file
    try {
      await store.update((list) => list.push({ id: 99, name: 'Lost' }));
    } catch (err) {
      console.log(\`\${err.name}: \${err.message}\`);
      console.log('cause:', err.cause.name);
    }
    const still = await fs.readFile(path.join(dir, 'students.json'), 'utf8');
    console.log('corrupt file left untouched:', still.endsWith('"As'));

    const outcome = await store.update((list) => list.length).catch((err) => err.name);
    console.log('queue still usable after failure:', outcome === 'CorruptDataError');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
})();`,
      output: `saved: 5 unique ids: 5
CorruptDataError: Data file students.json is not valid JSON
cause: SyntaxError
corrupt file left untouched: true
queue still usable after failure: true`,
      runnable: true,
      steps: [
        'Without the queue, five simultaneous read-modify-write cycles would all read the same old list and only the last write would survive.',
        'A parse failure becomes a `CorruptDataError` with the original error as `cause`, and the file is not overwritten, so an administrator can repair it.',
        'The queue swallows the failure for its own chain only, so later operations still run, while the caller still receives the rejection.',
      ],
    },
  ],
  lineByLine: [
    { code: 'fs.writeFileSync(\'students.json\', JSON.stringify(list)) // inside every request', note: 'Blocks the event loop and a crash mid-write corrupts the file; use fs/promises and an atomic rename.' },
    { code: 'catch (err) { return []; } // any read error', note: 'Turns a corrupt file into an empty list, and the next write erases every student.' },
  ],
  realWorld: [
    'In the TUC week 1 test, students submit a student-manager.js that passes a checklist: all five operations, data survives restarts, bad input produces readable errors, and deleting a missing id reports "not found" instead of crashing.',
  ],
  mistakes: [
    { mistake: 'Letting the client send the id for a new student.', fix: 'Generate ids on the server.' },
    { mistake: 'Mutating the stored list and returning the same object to callers.', fix: 'Return copies so callers cannot change stored data accidentally.' },
  ],
  bestPractices: [
    'Keep file access in one module so it can be replaced by a database later.',
    'Never overwrite a file you could not parse; report it instead.',
    'Return copies of records, not references to the internal array.',
  ],
  interview: [
    { level: 'beginner', question: 'How would you structure the Student File Management System?', answer: 'Three layers: a store module that only reads and writes the JSON file, a service that validates input and implements add, list, get, update and delete, and an entry point or CLI that calls the service and prints results.' },
    { level: 'beginner', question: 'How should the application behave when the JSON file does not exist yet?', answer: 'Treat the `ENOENT` error code as an empty student list and create the file, and its folder with `mkdir({ recursive: true })`, on the first successful write.' },
    { level: 'intermediate', question: 'Why write to a temporary file and rename it instead of writing directly?', answer: 'rename within the same directory replaces the file in one step, so a crash or power loss leaves either the complete old file or the complete new file, never a truncated JSON document.' },
    { level: 'intermediate', question: 'How do you generate ids for new students and why not use the array length?', answer: 'Use the highest existing id plus one, or a UUID from `crypto.randomUUID()`; array length repeats ids after a deletion, which can make a new student overwrite or alias a deleted one.' },
    { level: 'advanced', question: 'What should happen if the JSON file contains invalid JSON?', answer: 'Stop and report a clear error that includes the cause, without writing anything; returning an empty list would let the next save permanently delete every existing student.' },
    { level: 'scenario', question: 'Two users add a student at the same time and one record disappears. Explain and fix it.', answer: 'Both operations read the same list before either writes, so the second write replaces the first. Serialise read-modify-write operations with a queue or lock, or move to a database with atomic inserts.' },
    { level: 'production', question: 'How would you turn this machine test into a production service?', answer: 'Replace the JSON file with MongoDB behind the same service interface, expose it through Express routes with validation middleware, map typed errors to 400 and 404 responses, add tests and structured logging, and paginate the list endpoint.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement the five operations with validation and JSON persistence, in under 90 minutes.', expected: 'All operations work after a restart.' },
    { level: 'intermediate', title: 'Errors', task: 'Make every operation print a clear message for not found, invalid input and corrupt file.', expected: 'No stack traces reach the user.' },
    { level: 'advanced', title: 'CLI', task: 'Add a command-line interface: node index.js add --name Asha --email asha@tuc.dev.', expected: 'Commands work end to end.' },
  ],
  quiz: [
    { question: 'Which error code means the file does not exist?', options: ['EACCES', 'ENOENT', 'EEXIST'], answer: 1, explanation: 'ENOENT means "no such file or directory", which is expected on the first run.' },
    { question: 'Why rename a temporary file over the data file?', options: ['It is faster', 'The replacement is atomic', 'It compresses data'], answer: 1, explanation: 'Readers never see a half-written file, even if the process crashes during the write.' },
    { question: 'What should happen when the data file is corrupt?', options: ['Return an empty list', 'Report an error and keep the file', 'Delete it'], answer: 1, explanation: 'Silently starting fresh would erase every student on the next write.' },
  ],
  diagrams: [],
};
