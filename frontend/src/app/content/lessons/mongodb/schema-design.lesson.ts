import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'schema-design',
  title: 'Schema Design',
  level: 'intermediate',
  minutes: 14,
  summary: 'Designing MongoDB schemas for MongoDB 8.0 and Mongoose 8.x around the application\'s access patterns rather than around entities: listing the queries first, shaping documents so the frequent reads need one query, respecting the 16 MB document limit and array growth, and evolving schemas safely with a schemaVersion field and migrate-on-read or background migrations.',

  definition: [
    'Schema design is the process of deciding which fields, embedded documents, arrays and references each collection holds, so that the application\'s most frequent and most important queries are simple, fast and indexable.',
  ],
  why: [
    'In MongoDB the shape of the document decides how many queries a page needs, which indexes are possible and whether documents grow without bound; a schema copied from relational tables often needs several round trips and joins for every screen.',
  ],
  internals: [
    'Start from access patterns: list each screen or endpoint, its query, how often it runs, and whether it reads or writes; design documents so the hot paths read one document or one indexed range.',
    'Data that is read together is stored together; data that changes or is queried independently is usually kept in its own collection.',
    'Document size: a BSON document cannot exceed 16 MB, and large documents are slower to read, update and send; arrays that grow forever are the usual cause.',
    'Duplication is allowed when it saves joins on hot reads (for example a student\'s name on a payment), as long as you accept and handle the cost of updating copies.',
    'Schema versioning: store `schemaVersion` in each document, teach the code to read old versions and upgrade them on read or with a background migration, so deployments do not require downtime.',
  ],
  syntax: [
    {
      title: 'Design questions',
      level: 'beginner',
      language: 'text',
      code: `1. Which queries run most often, and what do they return?
2. Is the related data read together?           → embed
3. Can the related data grow without bound?     → reference
4. Is the data shared and updated on its own?   → reference
5. Keep each document well below the 16 MB limit.`,
    },
  ],
  examples: [
    {
      title: 'Designing from access patterns',
      level: 'beginner',
      language: 'text',
      filename: 'access-patterns.md',
      code: `Screen / endpoint              Query                                  Frequency   Design decision
Student dashboard              student by id + current batch name     very high   embed batch { _id, code } summary in student
Batch page                     batch + list of student names           high        students reference batchId; index { batchId: 1 }
Payment history                payments by student, newest first       medium      payments collection; index { studentId: 1, paidAt: -1 }
Monthly revenue report         sum of payments by month                low         aggregation on payments; no extra fields needed
Update batch code              change code in one batch                rare        update batch, then updateMany students' batch.code`,
      output: `students: { _id, name, email, batch: { _id, code } }
batches: { _id, code, mentor, startDate }
payments: { _id, studentId, studentName, amountPaise, paidAt }`,
      steps: [
        'The table lists what the application does before deciding the collections; the three documents below it are the outcome.',
        'The batch summary embedded in each student makes the dashboard a single query, at the cost of an updateMany on the rare code change.',
        'Payments live in their own collection because they grow without bound and are queried by date ranges.',
      ],
    },
    {
      title: 'Upgrading old document versions on read',
      level: 'intermediate',
      language: 'javascript',
      filename: 'versioning.js',
      code: `const CURRENT = 3;
const upgrades = {
  1: (d) => {
    const { name, ...others } = d;
    const [firstName, ...rest] = name.split(' ');
    return { ...others, firstName, lastName: rest.join(' '), schemaVersion: 2 };
  },
  2: ({ email, ...d }) => ({ ...d, contact: { email: email ?? null }, schemaVersion: 3 }),
};

function upgrade(doc) {
  let d = { ...doc, schemaVersion: doc.schemaVersion ?? 1 };
  while (d.schemaVersion < CURRENT) d = upgrades[d.schemaVersion](d);
  return d;
}

const stored = [
  { _id: 1, name: 'Asha Rao', email: 'asha@tuc.dev' },
  { _id: 2, firstName: 'Ravi', lastName: 'Kumar', email: 'ravi@tuc.dev', schemaVersion: 2 },
  { _id: 3, firstName: 'Meera', lastName: 'Iyer', contact: { email: 'meera@tuc.dev' }, schemaVersion: 3 },
];
for (const doc of stored) {
  const { _id, schemaVersion, ...rest } = upgrade(doc);
  console.log(JSON.stringify({ _id, schemaVersion, ...rest }));
}`,
      output: `{"_id":1,"schemaVersion":3,"firstName":"Asha","lastName":"Rao","contact":{"email":"asha@tuc.dev"}}
{"_id":2,"schemaVersion":3,"firstName":"Ravi","lastName":"Kumar","contact":{"email":"ravi@tuc.dev"}}
{"_id":3,"schemaVersion":3,"firstName":"Meera","lastName":"Iyer","contact":{"email":"meera@tuc.dev"}}`,
      runnable: true,
      steps: [
        'Documents without `schemaVersion` are treated as version 1, the shape before versioning was introduced.',
        'Each upgrade function moves a document forward by exactly one version, so a version 1 document passes through both steps and all three come out identical in shape.',
        'In production the upgraded document can be written back when it is next saved, while a background job migrates the rest; the code reads every version during the transition.',
      ],
    },
    {
      title: 'Avoiding the unbounded array',
      level: 'advanced',
      language: 'javascript',
      filename: 'unbounded.mongosh.js',
      code: `// Anti-pattern: every comment pushed into the course document
db.courses.updateOne({ _id: 'node' }, { $push: { comments: { user: 'u42', text: 'Great!', at: new Date() } } })
Object.bsonsize(db.courses.findOne({ _id: 'node' }))

// Better: comments in their own collection, latest three embedded as a bounded preview
db.comments.insertOne({ courseId: 'node', user: 'u42', text: 'Great!', at: new Date() })
db.courses.updateOne({ _id: 'node' }, { $push: { recentComments: { $each: [{ user: 'u42', text: 'Great!' }], $slice: -3 } }, $inc: { commentCount: 1 } })
db.comments.createIndex({ courseId: 1, at: -1 })
Object.bsonsize(db.courses.findOne({ _id: 'node' }))`,
      output: `4185312
612`,
      steps: [
        'The first size is from a course that had collected about 40 000 embedded comments: over 4 MB read on every course page and heading for the 16 MB limit.',
        'With `$push`, `$each` and `$slice: -3` the course keeps only a fixed-size preview and a counter, so its size stays constant at a few hundred bytes.',
        'The full comment list is paged from the `comments` collection with the `{ courseId: 1, at: -1 }` index; the byte counts are illustrative values from a sample dataset.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Copying relational tables one-to-one into collections', note: 'Every screen needs several queries; design around access patterns.' },
    { code: 'Embedding arrays that grow forever', note: 'Documents approach 16 MB and updates slow down; move them to a collection.' },
    { code: 'Changing field shapes without a version', note: 'Old documents break readers; add schemaVersion and migrate.' },
  ],
  realWorld: [
    'TUC stores each user\'s progress as one document per (user, topic) pair, because the dashboard queries by user and the lesson page by user and topic, and per-topic documents never grow without bound.',
  ],
  mistakes: [
    { mistake: 'Avoiding all duplication on principle.', fix: 'Duplicate small, rarely changing fields when it removes hot-path joins.' },
    { mistake: 'Designing indexes after the schema is frozen.', fix: 'Design documents and indexes together for each query.' },
  ],
  bestPractices: [
    'List queries before drawing collections.',
    'Keep documents small and bounded.',
    'Version documents that change shape.',
  ],
  interview: [
    { level: 'beginner', question: 'What does it mean to design a MongoDB schema around access patterns?', answer: 'Listing the application\'s queries, their frequency and their read or write mix first, then shaping documents so the most important queries read one document or one indexed range.' },
    { level: 'beginner', question: 'What is the maximum size of a MongoDB document and why does it matter for design?', answer: '16 MB of BSON; long before that limit large documents slow reads, updates and network transfer, so arrays that can grow without bound should live in separate collections.' },
    { level: 'intermediate', question: 'When is duplicating data acceptable in MongoDB?', answer: 'When a small, rarely changing field such as a name is read far more often than it changes, so the copy saves joins on hot reads and the occasional update of copies is acceptable.' },
    { level: 'intermediate', question: 'How do you evolve a schema without downtime?', answer: 'Add a schemaVersion field, make the code read every version and upgrade documents on read or save, and run a background migration until no old versions remain.' },
    { level: 'advanced', question: 'What is the bucket or subset pattern?', answer: 'Keeping a bounded subset, such as the latest few comments or a day\'s readings, in the parent or in bucket documents, while the full data lives elsewhere, to keep documents small and reads fast.' },
    { level: 'scenario', question: 'A course page has become slow and its document is 9 MB. How do you investigate and fix it?', answer: 'Measure with Object.bsonsize and find the growing array, move its items into their own indexed collection, keep a bounded preview and counter in the course, and migrate existing data.' },
    { level: 'production', question: 'Product asks to rename a field used by mobile apps that cannot all be updated at once. How do you handle it?', answer: 'Write both old and new fields for a transition period, version the documents, keep reading both shapes, and remove the old field only after every client has moved.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Patterns', task: 'Write the access-pattern table for a student portal.', expected: 'Collections justified by queries.' },
    { level: 'intermediate', title: 'Version', task: 'Add schemaVersion and an on-read upgrader to one model.', expected: 'Old documents read correctly.' },
    { level: 'advanced', title: 'Bound', task: 'Replace an unbounded array with a collection and a bounded preview.', expected: 'Document size stays constant.' },
  ],
  quiz: [
    { question: 'What should drive MongoDB schema design?', options: ['The ER diagram only', 'The application\'s access patterns', 'Alphabetical field order'], answer: 1, explanation: 'Design for the queries you run.' },
    { question: 'What is the BSON document size limit?', options: ['1 MB', '16 MB', '64 MB'], answer: 1, explanation: 'A single BSON document can be at most 16 MB, so unbounded arrays belong in a separate collection.' },
    { question: 'How do you keep an embedded array bounded?', options: ['$addToSet', '$push with $each and $slice', '$unset'], answer: 1, explanation: '$slice trims the array.' },
  ],
  diagrams: [],
};
