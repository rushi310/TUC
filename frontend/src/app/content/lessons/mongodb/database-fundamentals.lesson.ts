import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'database-fundamentals',
  title: 'Database Fundamentals',
  level: 'beginner',
  minutes: 12,
  summary: 'Database fundamentals for MongoDB 8.0 learners: what a database management system does, the main data models (relational, document, key-value, graph, column-family), transactional (OLTP) versus analytical (OLAP) workloads, and the guarantees such as durability and consistency that a plain file cannot give you.',

  definition: [
    'A database is an organised collection of data managed by a database management system (DBMS), which stores it durably, lets many clients query and change it concurrently, enforces rules on it and recovers it after crashes.',
  ],
  why: [
    'Every backend you build stores users, courses, payments or progress somewhere; understanding what a DBMS guarantees, and which data model fits the access pattern, decides whether the application stays correct and fast as it grows.',
  ],
  internals: [
    'A DBMS provides persistence on disk, a query language, indexes for fast lookup, concurrency control so simultaneous writes do not corrupt data, access control, and crash recovery through a write-ahead log or journal.',
    'Relational databases (PostgreSQL, MySQL) store rows in tables with a fixed schema and join tables with foreign keys.',
    'Document databases (MongoDB) store self-describing JSON-like documents, so data that is read together can be stored together.',
    'Key-value stores (Redis) look up a value by key; graph databases (Neo4j) store nodes and relationships; column-family stores (Cassandra) suit very high write volumes.',
    'OLTP workloads run many small reads and writes for live users, such as placing an order; OLAP workloads scan and aggregate large amounts of historical data, such as monthly revenue reports.',
    'Files written by `fs.writeFile` offer none of this: two requests writing the same JSON file at once can lose an update, and a crash mid-write can leave it half written.',
  ],
  syntax: [
    {
      title: 'Database, collection and document',
      level: 'beginner',
      language: 'javascript',
      code: `// database  →  collection  →  document
db.getName()                         // current database
db.getCollectionNames()              // collections in it
db.students.insertOne({ name: 'Asha', batch: 'B1' })   // creates both on first write
db.students.findOne({ name: 'Asha' })                  // read one document`,
    },
  ],
  examples: [
    {
      title: 'Why a JSON file is not a database: the lost update',
      level: 'beginner',
      language: 'javascript',
      filename: 'lost-update.js',
      code: `const fs = require('node:fs/promises');
const path = require('node:path');
const file = path.join(__dirname, 'counter.json');

async function incrementUnsafely() {
  const data = JSON.parse(await fs.readFile(file, 'utf8'));   // read
  await new Promise((r) => setTimeout(r, 10));                 // another request runs meanwhile
  data.enrolled += 1;                                           // modify
  await fs.writeFile(file, JSON.stringify(data));               // write: overwrites the other update
}

(async () => {
  await fs.writeFile(file, JSON.stringify({ enrolled: 0 }));
  await Promise.all([incrementUnsafely(), incrementUnsafely(), incrementUnsafely()]);
  const { enrolled } = JSON.parse(await fs.readFile(file, 'utf8'));
  console.log('three enrollments, stored count:', enrolled);
  await fs.unlink(file);
})();`,
      output: `three enrollments, stored count: 1`,
      runnable: true,
      steps: [
        'All three requests read `0` before any of them writes, so each writes `1` and two enrollments are lost.',
        'A database avoids this with atomic operations such as MongoDB\'s `{ $inc: { enrolled: 1 } }`, which the server applies one at a time.',
        'The same read-modify-write bug appears with any shared state, which is why concurrency control is a core DBMS feature.',
      ],
    },
    {
      title: 'The same data in three models',
      level: 'intermediate',
      language: 'javascript',
      filename: 'models.js',
      code: `// Relational: two tables linked by a foreign key
const students = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ravi' }];
const enrollments = [
  { studentId: 1, course: 'Node.js' },
  { studentId: 1, course: 'MongoDB' },
  { studentId: 2, course: 'Angular' },
];
const joined = students.map((s) => ({ ...s, courses: enrollments.filter((e) => e.studentId === s.id).map((e) => e.course) }));
console.log('relational (after join):', JSON.stringify(joined[0]));

// Document: the data read together is stored together
const studentDoc = { _id: 1, name: 'Asha', courses: ['Node.js', 'MongoDB'] };
console.log('document (no join):', JSON.stringify(studentDoc));

// Key-value: only lookup by key
const kv = new Map([['session:abc123', JSON.stringify({ userId: 1, role: 'student' })]]);
console.log('key-value lookup:', kv.get('session:abc123'));`,
      output: `relational (after join): {"id":1,"name":"Asha","courses":["Node.js","MongoDB"]}
document (no join): {"_id":1,"name":"Asha","courses":["Node.js","MongoDB"]}
key-value lookup: {"userId":1,"role":"student"}`,
      runnable: true,
      steps: [
        'The relational model stores each fact once and joins at read time; the document model stores the shape the application reads.',
        'The key-value store is fastest for exact-key lookups but cannot answer "which students take MongoDB?" without scanning everything.',
        'None of these is universally better: the right model depends on how the data is queried and updated.',
      ],
    },
    {
      title: 'OLTP versus OLAP queries on the same data',
      level: 'advanced',
      language: 'javascript',
      filename: 'workloads.js',
      code: `const payments = [];
for (let i = 1; i <= 12; i++) {
  payments.push({ id: i, studentId: (i % 4) + 1, month: \`2026-0\${((i - 1) % 3) + 1}\`, amount: 1000 + (i % 3) * 500 });
}

// OLTP: touch one record by key, many times per second
const byId = new Map(payments.map((p) => [p.id, p]));
console.log('OLTP lookup payment 7:', JSON.stringify(byId.get(7)));

// OLAP: scan everything and aggregate for a report
const revenue = {};
for (const p of payments) revenue[p.month] = (revenue[p.month] ?? 0) + p.amount;
console.log('OLAP monthly revenue:', JSON.stringify(revenue));
console.log('records scanned for the report:', payments.length);`,
      output: `OLTP lookup payment 7: {"id":7,"studentId":4,"month":"2026-01","amount":1500}
OLAP monthly revenue: {"2026-01":6000,"2026-02":8000,"2026-03":4000}
records scanned for the report: 12`,
      runnable: true,
      steps: [
        'The OLTP lookup reads one record through a key (an index in a real database), so it stays fast as data grows.',
        'The OLAP report reads every record; on millions of rows it should run on a replica, a warehouse or pre-aggregated data so it does not slow live requests.',
        'Payment amounts follow `1000 + (i % 3) * 500`, so January has 1500+1500+1500+1500 = 6000 for ids 1, 4, 7 and 10.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Storing application data in JSON files', note: 'Lost updates, partial writes and no indexing; use a database.' },
    { code: 'Running heavy reports on the primary database at peak time', note: 'Slows every live request; use replicas or scheduled aggregation.' },
    { code: 'Choosing a database because it is fashionable', note: 'Model mismatch later; choose from access patterns.' },
  ],
  realWorld: [
    'TUC\'s backend stores users, progress, bookmarks, notes and quiz results in MongoDB because each user\'s records are read and written by small, frequent OLTP requests.',
  ],
  mistakes: [
    { mistake: 'Assuming every database guarantees the same consistency.', fix: 'Read what isolation and durability your database and settings actually provide.' },
    { mistake: 'Treating backups as optional for small projects.', fix: 'Every production database needs tested backups.' },
  ],
  bestPractices: [
    'Pick the data model from the access patterns, not from habit.',
    'Keep live transactional data separate from heavy analytics.',
    'Rely on the database for durability and concurrency instead of hand-written file storage.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a database management system responsible for?', answer: 'It stores data durably, executes queries, maintains indexes, controls concurrent access so simultaneous writes stay correct, enforces permissions and recovers data after a crash using its journal.' },
    { level: 'beginner', question: 'Name four database data models and a typical use for each.', answer: 'Relational for structured business records with joins, document for application objects read as a unit, key-value for caches and sessions, and graph for highly connected data such as social networks.' },
    { level: 'intermediate', question: 'What is the difference between OLTP and OLAP?', answer: 'OLTP handles many short transactions that read or write a few records for live users, while OLAP runs long analytical queries that scan and aggregate large historical datasets.' },
    { level: 'intermediate', question: 'Why can writing to a shared JSON file lose updates?', answer: 'Two requests can read the same old content, modify it independently and write it back, so the second write silently overwrites the first; files offer no atomic update or locking by default.' },
    { level: 'advanced', question: 'What does durability mean for a database?', answer: 'Once a write is acknowledged it survives a crash or power loss, which databases achieve by writing to a journal or write-ahead log on disk before confirming.' },
    { level: 'scenario', question: 'A startup stores orders in a spreadsheet exported as CSV each night. What problems will appear as it grows?', answer: 'Concurrent edits conflict, there is no validation or access control, lookups become slow, reports are always a day old and a corrupted file can lose everything; a database with backups fixes these.' },
    { level: 'production', question: 'How would you keep monthly revenue reports from slowing down a live MongoDB application?', answer: 'Run the aggregation on a secondary with a suitable read preference, schedule it off-peak, store pre-computed totals as payments arrive, or move analytics to a separate warehouse.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Classify', task: 'Classify ten application features as OLTP or OLAP.', expected: 'Each with a one-line reason.' },
    { level: 'intermediate', title: 'Model', task: 'Model one feature in relational and document form.', expected: 'Both shapes plus the main query.' },
    { level: 'advanced', title: 'Lost update', task: 'Reproduce the lost update and fix it with a single atomic operation.', expected: 'Count equals number of requests.' },
  ],
  quiz: [
    { question: 'Which workload scans large amounts of data for reports?', options: ['OLTP', 'OLAP', 'Key-value'], answer: 1, explanation: 'OLAP queries aggregate historical data.' },
    { question: 'What protects acknowledged writes after a crash?', options: ['Indexes', 'The journal or write-ahead log', 'Projection'], answer: 1, explanation: 'Journaling gives durability.' },
    { question: 'Which store suits session lookups by key?', options: ['Graph', 'Key-value', 'Column-family'], answer: 1, explanation: 'Key-value stores excel at exact-key lookups.' },
  ],
  diagrams: [],
};
