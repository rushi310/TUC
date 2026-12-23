import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'crud',
  title: 'CRUD',
  level: 'beginner',
  minutes: 16,
  summary: 'Create, read, update and delete in MongoDB 8.0 with mongosh and the Node.js driver: insertOne and insertMany, find and findOne with cursors, updateOne, updateMany and replaceOne, deleteOne and deleteMany, upserts, write results, and doing all of it safely from an Express API.',

  definition: [
    'CRUD operations are the four basic ways to work with documents: create inserts new documents, read queries them with a filter, update modifies matching documents with update operators or a replacement, and delete removes matching documents.',
  ],
  why: [
    'Every feature of a backend, from registering a user to marking a lesson complete, is a CRUD operation; using the right method and checking its result avoids silent no-ops, accidental mass updates and duplicate records.',
  ],
  internals: [
    'Create: `insertOne(doc)` returns `insertedId`; `insertMany([docs], { ordered: false })` continues after individual failures such as duplicate keys.',
    'Read: `find(filter, projection)` returns a cursor that fetches results in batches; `findOne(filter)` returns the first match or `null`.',
    'Update: `updateOne(filter, update)` changes the first match, `updateMany` changes all matches, and the result reports `matchedCount` and `modifiedCount`; updates must use operators such as `$set`.',
    '`replaceOne(filter, doc)` swaps the whole document except `_id`; fields not in the new document are removed.',
    'Upsert: `{ upsert: true }` inserts a document built from the filter and update when nothing matches, and the result contains `upsertedId`.',
    'Delete: `deleteOne(filter)` and `deleteMany(filter)` return `deletedCount`; `deleteMany({})` empties the collection, so filters must never be empty by accident.',
  ],
  syntax: [
    {
      title: 'CRUD methods',
      level: 'beginner',
      language: 'text',
      code: `db.students.insertOne(doc)               db.students.insertMany([doc1, doc2])
db.students.find(filter, projection)     db.students.findOne(filter)
db.students.updateOne(filter, update)    db.students.updateMany(filter, update)
db.students.replaceOne(filter, doc)
db.students.deleteOne(filter)            db.students.deleteMany(filter)`,
    },
  ],
  examples: [
    {
      title: 'Product CRUD in mongosh',
      level: 'beginner',
      language: 'text',
      filename: 'crud.mongosh.js',
      code: `use shop
db.products.insertMany([
  { _id: 1, name: 'Keyboard', category: 'accessories', price: 1499, stock: 20 },
  { _id: 2, name: 'Mouse', category: 'accessories', price: 699, stock: 0 },
  { _id: 3, name: 'Monitor', category: 'displays', price: 12999, stock: 5 },
])
db.products.findOne({ name: 'Mouse' })
db.products.updateOne({ _id: 2 }, { $set: { stock: 50 } })
db.products.updateMany({ category: 'accessories' }, { $inc: { price: 100 } })
db.products.deleteOne({ _id: 3 })
db.products.find({}, { name: 1, price: 1, stock: 1, _id: 0 })`,
      output: `{ acknowledged: true, insertedIds: { '0': 1, '1': 2, '2': 3 } }
{ _id: 2, name: 'Mouse', category: 'accessories', price: 699, stock: 0 }
{ acknowledged: true, insertedId: null, matchedCount: 1, modifiedCount: 1, upsertedCount: 0 }
{ acknowledged: true, insertedId: null, matchedCount: 2, modifiedCount: 2, upsertedCount: 0 }
{ acknowledged: true, deletedCount: 1 }
[
  { name: 'Keyboard', price: 1599, stock: 20 },
  { name: 'Mouse', price: 799, stock: 50 }
]`,
      steps: [
        '`updateMany` with `$inc` adds 100 to every accessory in one server-side operation.',
        'The write results show how many documents matched and changed; an API should use them to decide between 200 and 404.',
        'Numeric `_id` values are used here only to make the output readable; real collections usually use ObjectIds.',
      ],
    },
    {
      title: 'Upsert, replace and the pitfalls of each',
      level: 'intermediate',
      language: 'javascript',
      filename: 'upsert.mongosh.js',
      code: `db.progress.updateOne(
  { userId: 'u1', topicId: 'crud' },
  { $set: { status: 'completed' }, $setOnInsert: { firstSeenAt: ISODate('2026-02-01T10:00:00Z') } },
  { upsert: true }
)
db.progress.updateOne(
  { userId: 'u1', topicId: 'crud' },
  { $set: { status: 'completed' }, $setOnInsert: { firstSeenAt: ISODate('2026-02-02T10:00:00Z') } },
  { upsert: true }
)
db.progress.replaceOne({ userId: 'u1', topicId: 'crud' }, { status: 'in-progress' })
db.progress.findOne({}, { _id: 0 })`,
      output: `{ acknowledged: true, insertedId: ObjectId('...'), matchedCount: 0, modifiedCount: 0, upsertedCount: 1 }
{ acknowledged: true, insertedId: null, matchedCount: 1, modifiedCount: 0, upsertedCount: 0 }
{ acknowledged: true, insertedId: null, matchedCount: 1, modifiedCount: 1, upsertedCount: 0 }
{ status: 'in-progress' }`,
      steps: [
        'The first upsert inserts a document containing the filter fields, the `$set` fields and `$setOnInsert`.',
        'The second matches but modifies nothing: status was already `completed` and `$setOnInsert` is ignored for existing documents.',
        '`replaceOne` removed `userId`, `topicId` and `firstSeenAt`, so the document can no longer be found by user; this is why updates should use `$set`.',
      ],
    },
    {
      title: 'Safe CRUD from an Express handler with an allowlisted update',
      level: 'advanced',
      language: 'javascript',
      filename: 'safe-update.js',
      code: `const UPDATABLE = ['title', 'body', 'tags'];

function buildNoteUpdate(body) {
  const $set = {};
  for (const key of UPDATABLE) if (key in body) $set[key] = body[key];
  if (Object.keys($set).length === 0) return { error: 'no updatable fields' };
  $set.updatedAt = new Date('2026-02-01T10:00:00Z');
  return { update: { $set } };
}

function isObjectIdHex(id) { return /^[0-9a-f]{24}$/i.test(id); }

const userId = '6970b880a1b2c3d4e5000001';
const requests = [
  { id: '6970b880a1b2c3d4e5000010', body: { title: 'Indexes', userId: 'someone-else', $where: '1' } },
  { id: 'not-an-id', body: { title: 'x' } },
  { id: '6970b880a1b2c3d4e5000011', body: { owner: 'me' } },
];
for (const r of requests) {
  if (!isObjectIdHex(r.id)) { console.log('400 invalid id'); continue; }
  const built = buildNoteUpdate(r.body);
  if (built.error) { console.log('422', built.error); continue; }
  const filter = { _id: r.id, userId };                // the owner is always part of the filter
  console.log('updateOne', JSON.stringify(filter), JSON.stringify(built.update));
}`,
      output: `updateOne {"_id":"6970b880a1b2c3d4e5000010","userId":"6970b880a1b2c3d4e5000001"} {"$set":{"title":"Indexes","updatedAt":"2026-02-01T10:00:00.000Z"}}
400 invalid id
422 no updatable fields`,
      runnable: true,
      steps: [
        'Only allowlisted fields reach `$set`, so a client cannot change `userId` or inject operators such as `$where`.',
        'The filter always includes the authenticated user\'s id, so a note belonging to someone else simply matches nothing and the API returns 404.',
        'In the real handler the id is wrapped with `new ObjectId(r.id)` from the `mongodb` package and the update is run with `updateOne`; this example prints the filter and update instead because no database is assumed.',
      ],
    },
  ],
  lineByLine: [
    { code: 'updateOne({}, ...) or deleteMany({}) by accident', note: 'Changes or deletes everything; validate filters are not empty.' },
    { code: 'Passing req.body directly into $set', note: 'Clients can overwrite protected fields; allowlist fields.' },
    { code: 'Using replaceOne for partial edits', note: 'Silently removes other fields; use $set.' },
  ],
  realWorld: [
    'TUC\'s progress endpoint uses `updateOne({ userId, topicId }, { $set: { status, updatedAt } }, { upsert: true })`, so marking a lesson complete works whether or not a progress document exists.',
  ],
  mistakes: [
    { mistake: 'Ignoring matchedCount.', fix: 'Return 404 when nothing matched instead of 200.' },
    { mistake: 'Expecting find() to return an array in the driver.', fix: 'It returns a cursor; call toArray() or iterate.' },
  ],
  bestPractices: [
    'Always scope updates and deletes with a precise filter.',
    'Check matchedCount and deletedCount to return 404 when nothing matched.',
    'Use update operators instead of replacing whole documents.',
  ],
  interview: [
    { level: 'beginner', question: 'What CRUD methods does MongoDB provide?', answer: 'insertOne and insertMany for create, find and findOne for read, updateOne, updateMany and replaceOne for update, deleteOne and deleteMany for delete, plus findOneAndUpdate style methods that return the document.' },
    { level: 'beginner', question: 'What is the difference between updateOne and replaceOne?', answer: 'updateOne applies update operators such as $set to specific fields, while replaceOne replaces the entire document except _id, removing any fields not present in the replacement.' },
    { level: 'intermediate', question: 'What is an upsert?', answer: 'An update with `upsert: true` that inserts a new document when no document matches the filter, combining filter equality fields with the update, and reporting the new id in upsertedId.' },
    { level: 'intermediate', question: 'What does find() return?', answer: 'A cursor that lazily fetches matching documents in batches from the server, which you iterate, convert with toArray(), or refine with sort, skip, limit and projection.' },
    { level: 'advanced', question: 'What does `ordered: false` change in insertMany?', answer: 'MongoDB continues inserting the remaining documents after an error such as a duplicate key and reports all failures together, instead of stopping at the first failure.' },
    { level: 'scenario', question: 'A PATCH endpoint lets users change their note, but someone changed the note\'s owner. What went wrong?', answer: 'The handler passed the request body straight into the update; it should allowlist editable fields and include the authenticated user\'s id in the filter.' },
    { level: 'production', question: 'An admin script ran `deleteMany({ batch: req.query.batch })` with no batch provided and wiped the collection. How do you prevent it?', answer: 'Validate required filter values before running destructive operations, refuse empty filters, require confirmation for bulk deletes, prefer soft deletes and keep tested backups.' },
  ],
  assignments: [
    { level: 'beginner', title: 'CRUD', task: 'Implement product CRUD in mongosh with 10 documents.', expected: 'Every write result recorded.' },
    { level: 'intermediate', title: 'Upsert', task: 'Implement progress tracking with upsert and $setOnInsert.', expected: 'Repeat calls do not duplicate.' },
    { level: 'advanced', title: 'API', task: 'Build Express CRUD routes with ownership filters.', expected: 'Another user\'s id returns 404.' },
  ],
  quiz: [
    { question: 'What does updateMany return to show how many documents changed?', options: ['insertedCount', 'modifiedCount', 'deletedCount'], answer: 1, explanation: 'modifiedCount reports changed documents.' },
    { question: 'What happens with replaceOne?', options: ['Only listed fields change', 'Fields not in the replacement are removed', 'It always inserts'], answer: 1, explanation: 'The whole document is replaced.' },
    { question: 'What does `upsert: true` do when nothing matches?', options: ['Throws', 'Inserts a new document', 'Updates all documents'], answer: 1, explanation: 'Upsert inserts on no match.' },
  ],
  diagrams: ['mongodb-crud'],
};
