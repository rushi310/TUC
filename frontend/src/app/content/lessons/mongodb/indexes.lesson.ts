import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'indexes',
  title: 'Indexes',
  level: 'intermediate',
  minutes: 16,
  summary: 'Indexes in MongoDB 8.0: what a B-tree index stores, the default unique _id index, single-field and unique indexes, how a collection scan (COLLSCAN) differs from an index scan (IXSCAN), and how to read explain(\'executionStats\') to compare keys examined, documents examined and documents returned.',

  definition: [
    'An index is a separate, ordered data structure (a B-tree in WiredTiger) holding the values of one or more fields with pointers to the documents, so MongoDB can find matching documents without reading the whole collection.',
  ],
  why: [
    'Without an index, every query reads every document; on collections with millions of documents that turns millisecond lookups into seconds, and a unique index is also the only reliable way to stop duplicate emails or usernames.',
  ],
  internals: [
    'Every collection has a unique index on `_id`, created automatically and impossible to drop.',
    '`db.users.createIndex({ email: 1 })` builds a single-field ascending index; for a single field the direction does not matter for lookups or sorts because the B-tree can be walked both ways.',
    '`createIndex({ email: 1 }, { unique: true })` rejects a second document with the same email with error code 11000 (duplicate key), and fails to build if duplicates already exist.',
    '`explain(\'executionStats\')` reports the winning plan\'s stages (COLLSCAN, IXSCAN, FETCH), `totalKeysExamined`, `totalDocsExamined`, `nReturned` and `executionTimeMillis`; a healthy query examines roughly as many keys and documents as it returns.',
    'Indexes are kept in memory when possible; each index costs RAM, disk and extra work on every insert, update and delete of indexed fields.',
    '`db.coll.getIndexes()` lists indexes, `dropIndex(\'email_1\')` removes one, and `$indexStats` shows how often each index is used.',
  ],
  syntax: [
    {
      title: 'Creating and inspecting indexes',
      level: 'beginner',
      language: 'javascript',
      code: `db.students.createIndex({ email: 1 }, { unique: true })
db.students.createIndex({ createdAt: -1 })
db.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })   // TTL
db.students.getIndexes()
db.students.dropIndex('createdAt_-1')
db.students.find({ email: 'a@x.in' }).explain('executionStats')`,
    },
  ],
  examples: [
    {
      title: 'Collection scan versus index scan in explain output',
      level: 'beginner',
      language: 'javascript',
      filename: 'explain.mongosh.js',
      code: `for (let i = 1; i <= 100000; i++) db.users.insertOne({ _id: i, email: \`user\${i}@tuc.dev\`, plan: i % 10 === 0 ? 'pro' : 'free' })
const stats = (q) => { const s = db.users.find(q).explain('executionStats'); return { stage: s.queryPlanner.winningPlan.stage, keys: s.executionStats.totalKeysExamined, docs: s.executionStats.totalDocsExamined, returned: s.executionStats.nReturned } }
stats({ email: 'user77777@tuc.dev' })
db.users.createIndex({ email: 1 })
stats({ email: 'user77777@tuc.dev' })`,
      output: `{ acknowledged: true, insertedId: 100000 }
{ stage: 'COLLSCAN', keys: 0, docs: 100000, returned: 1 }
email_1
{ stage: 'FETCH', keys: 1, docs: 1, returned: 1 }`,
      steps: [
        'Without an index MongoDB reads all 100 000 documents to return one.',
        'After `createIndex`, the plan is FETCH over an IXSCAN: one index key and one document examined.',
        'The loop of single inserts is only for a demo; real seeding uses `insertMany` in batches.',
      ],
    },
    {
      title: 'Simulating a B-tree lookup versus a full scan',
      level: 'intermediate',
      language: 'javascript',
      filename: 'scan-vs-index.js',
      code: `const docs = [];
for (let i = 1; i <= 100000; i++) docs.push({ _id: i, email: \`user\${i}@tuc.dev\` });

function collScan(email) {
  let docsExamined = 0;
  let nReturned = 0;
  for (const d of docs) { docsExamined++; if (d.email === email) nReturned++; }
  return { stage: 'COLLSCAN', docsExamined, nReturned };
}

// an index is a sorted list of [key, pointer] pairs; a B-tree gives the same logarithmic search
const index = docs.map((d) => [d.email, d._id]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

function ixScan(email) {
  let lo = 0;
  let hi = index.length - 1;
  let comparisons = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    comparisons++;
    if (index[mid][0] === email) return { stage: 'IXSCAN', comparisons, docsExamined: 1, nReturned: 1 };
    if (index[mid][0] < email) lo = mid + 1;
    else hi = mid - 1;
  }
  return { stage: 'IXSCAN', comparisons, docsExamined: 0, nReturned: 0 };
}

for (const email of ['user77777@tuc.dev', 'nobody@tuc.dev']) {
  console.log(collScan(email));
  console.log(ixScan(email));
}`,
      output: `{ stage: 'COLLSCAN', docsExamined: 100000, nReturned: 1 }
{ stage: 'IXSCAN', comparisons: 17, docsExamined: 1, nReturned: 1 }
{ stage: 'COLLSCAN', docsExamined: 100000, nReturned: 0 }
{ stage: 'IXSCAN', comparisons: 16, docsExamined: 0, nReturned: 0 }`,
      runnable: true,
      steps: [
        'The scan must look at every document even when nothing matches, while the sorted index needs at most about log2(100 000) ≈ 17 comparisons.',
        'A missing value is also cheap with an index, which is why "does this email exist?" checks should always hit an index.',
        'MongoDB\'s B-tree pages hold many keys each, so real lookups read only a few pages, but the logarithmic growth is the same idea.',
      ],
    },
    {
      title: 'Unique indexes and handling duplicate key errors',
      level: 'advanced',
      language: 'javascript',
      filename: 'unique.mongosh.js',
      code: `db.accounts.insertMany([{ email: 'asha@tuc.dev' }, { email: 'ravi@tuc.dev' }, { email: 'asha@tuc.dev' }])
db.accounts.createIndex({ email: 1 }, { unique: true })
db.accounts.deleteOne({ email: 'asha@tuc.dev' })
db.accounts.createIndex({ email: 1 }, { unique: true })
try { db.accounts.insertOne({ email: 'ravi@tuc.dev' }) } catch (e) { print(e.code, JSON.stringify(e.keyValue)) }
db.accounts.getIndexes().map((i) => i.name)`,
      output: `{ acknowledged: true, insertedIds: { '0': ObjectId('...'), '1': ObjectId('...'), '2': ObjectId('...') } }
MongoServerError: Index build failed: ... E11000 duplicate key error collection: test.accounts index: email_1 dup key: { email: "asha@tuc.dev" }
{ acknowledged: true, deletedCount: 1 }
email_1
11000 {"email":"ravi@tuc.dev"}
[ '_id_', 'email_1' ]`,
      steps: [
        'A unique index cannot be built while duplicates exist, so clean the data first (here one duplicate is deleted).',
        'Once built, the database itself rejects duplicates with code 11000, even when two requests race past an application-level "email exists?" check.',
        'APIs should map code 11000 on the email index to a 409 Conflict response, using `keyValue` to name the field.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Relying on a findOne check to prevent duplicates', note: 'Concurrent requests both pass the check; add a unique index.' },
    { code: 'Indexing every field', note: 'Writes slow down and RAM fills; index fields that real queries filter or sort on.' },
    { code: 'Judging performance by response time alone on a tiny dev dataset', note: 'Everything is fast with 100 rows; read explain keys and docs examined.' },
  ],
  realWorld: [
    'TUC creates a unique index on `users.email` and an index on `progress.userId` so login and "load my progress" each touch one or a few index entries instead of scanning every user\'s records.',
  ],
  mistakes: [
    { mistake: 'Creating an index with the wrong field name.', fix: 'MongoDB creates it happily and nobody uses it; check getIndexes and explain.' },
    { mistake: 'Assuming unique indexes ignore case.', fix: 'Normalise emails to lowercase or use a collation-aware index.' },
  ],
  bestPractices: [
    'Create indexes for the queries you actually run.',
    'Enforce uniqueness with unique indexes, not only with code.',
    'Check explain output before and after adding an index.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an index in MongoDB?', answer: 'A separate ordered B-tree structure holding field values and document locations, which lets queries jump to matching documents instead of scanning the whole collection.' },
    { level: 'beginner', question: 'What is the difference between COLLSCAN and IXSCAN?', answer: 'COLLSCAN reads every document in the collection to evaluate the filter, while IXSCAN walks only the matching range of an index and then fetches just those documents.' },
    { level: 'intermediate', question: 'Which index exists on every collection?', answer: 'A unique ascending index on `_id`, created automatically with the collection; it cannot be dropped and guarantees every document has a distinct identifier.' },
    { level: 'intermediate', question: 'What does a unique index guarantee and what error does it raise?', answer: 'No two documents can store the same value for the indexed fields; inserts or updates that would create a duplicate fail with error code 11000, duplicate key.' },
    { level: 'advanced', question: 'Which explain fields tell you whether a query is efficient?', answer: 'Compare `totalKeysExamined` and `totalDocsExamined` with `nReturned`, and check for COLLSCAN or SORT stages; ideally all three numbers are close and the plan uses IXSCAN.' },
    { level: 'scenario', question: 'Login is slow and explain shows COLLSCAN with 2 million documents examined. What do you do?', answer: 'Create an index, preferably unique, on the normalised email field used in the login filter, then rerun explain to confirm an IXSCAN with one key and one document examined.' },
    { level: 'production', question: 'After adding many indexes, inserts became slow. Why, and how do you decide which to keep?', answer: 'Each insert must update every index, so write cost grows with index count; use $indexStats and query logs to drop unused or redundant indexes and keep those serving real queries.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Explain', task: 'Run explain before and after indexing a 100 000 document collection.', expected: 'Stats table.' },
    { level: 'intermediate', title: 'Unique', task: 'Add a unique email index and map 11000 to 409 in an API.', expected: 'Duplicate test passes.' },
    { level: 'advanced', title: 'Audit', task: 'List indexes and their usage with $indexStats.', expected: 'Unused index identified.' },
  ],
  quiz: [
    { question: 'Which stage means no index was used?', options: ['IXSCAN', 'COLLSCAN', 'FETCH'], answer: 1, explanation: 'COLLSCAN reads every document.' },
    { question: 'What error code does a duplicate key raise?', options: ['404', '11000', '500'], answer: 1, explanation: '11000 is duplicate key.' },
    { question: 'What is the main cost of an index?', options: ['Slower reads', 'Extra work on writes and memory use', 'Loss of data'], answer: 1, explanation: 'Every write maintains each index.' },
  ],
  diagrams: ['mongodb-crud'],
};
