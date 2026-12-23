import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'embedding-vs-referencing',
  title: 'Embedding vs Referencing',
  level: 'intermediate',
  minutes: 14,
  summary: 'Choosing between embedding related data inside a document and referencing it by ObjectId in MongoDB 8.0 and Mongoose 8.x: the trade-offs in reads, writes, atomicity and consistency, the unbounded-array problem, which side of a relationship should hold the reference, and hybrid designs that embed a summary while keeping the full data elsewhere.',

  definition: [
    'Embedding stores related data inside the parent document, while referencing stores the related document\'s _id and keeps the data in its own collection; the hybrid approach embeds a small, stable subset and references the rest.',
  ],
  why: [
    'This is the most important MongoDB modelling decision: embedding gives single-query reads and atomic updates, referencing keeps documents small and data in one place, and getting it wrong produces either slow joins everywhere or giant documents.',
  ],
  internals: [
    'Embed when the child belongs to one parent, is read with it, is bounded in number and is rarely queried on its own (addresses, order line items, settings).',
    'Reference when the child is shared by many parents, grows without bound, changes often, or is queried independently (reviews, payments, users referenced by many documents).',
    'Updates to a single document, including its embedded data, are atomic; data spread over collections needs multi-document transactions or careful ordering for consistency.',
    'Which side holds the reference: for one-to-many with many children, store the parent\'s id in each child (`payment.studentId`), not an ever-growing array of child ids in the parent.',
    'Hybrid: embed a summary (`author: { _id, name }`, `recentComments`) for fast reads and keep the full document elsewhere; accept that summaries must be updated when the source changes.',
  ],
  syntax: [
    {
      title: 'Embedded and referenced shapes',
      level: 'beginner',
      language: 'text',
      code: `// embedded: read together, bounded
{ _id: 1, name: 'Asha', address: { city: 'Pune', pin: '411001' } }
// referenced: shared or unbounded
{ _id: 1, name: 'Asha', courseIds: [ObjectId('...'), ObjectId('...')] }
{ _id: ObjectId('...'), title: 'Node.js Basics' }`,
    },
  ],
  examples: [
    {
      title: 'The same order modelled both ways',
      level: 'beginner',
      language: 'javascript',
      filename: 'order-shapes.mongosh.js',
      code: `// Embedded: line items live inside the order
db.orders.insertOne({ _id: 1, customer: 'Asha', items: [{ sku: 'A1', qty: 2, pricePaise: 19990 }, { sku: 'B2', qty: 1, pricePaise: 4950 }] })
db.orders.findOne({ _id: 1 }).items.length

// Referenced: line items in their own collection
db.orders2.insertOne({ _id: 1, customer: 'Asha' })
db.orderItems.insertMany([{ orderId: 1, sku: 'A1', qty: 2, pricePaise: 19990 }, { orderId: 1, sku: 'B2', qty: 1, pricePaise: 4950 }])
db.orderItems.countDocuments({ orderId: 1 })`,
      output: `2
2`,
      steps: [
        'Only the final query results are shown; the acknowledgement documents printed by the insert calls are omitted.',
        'The embedded order is read, and changed atomically, as one document with one query.',
        'The referenced version needs a second query (or a `$lookup`) to show the order, which is unnecessary here because an order\'s items are bounded and always read with it.',
      ],
    },
    {
      title: 'A decision helper for relationships',
      level: 'intermediate',
      language: 'javascript',
      filename: 'choose-strategy.js',
      code: `function choose({ cardinality, maxChildren, readTogether, childQueriedAlone }) {
  if (cardinality === 'many-to-many') return 'reference (array of ids or a join collection)';
  if (maxChildren === Infinity) return 'reference from the child (child stores parent id)';
  if (childQueriedAlone) return 'reference, optionally embed a summary (hybrid)';
  if (readTogether && maxChildren <= 100) return 'embed';
  return 'reference';
}

const cases = [
  ['student -> address', { cardinality: 'one-to-one', maxChildren: 1, readTogether: true, childQueriedAlone: false }],
  ['order -> line items', { cardinality: 'one-to-few', maxChildren: 50, readTogether: true, childQueriedAlone: false }],
  ['course -> reviews', { cardinality: 'one-to-many', maxChildren: Infinity, readTogether: false, childQueriedAlone: true }],
  ['batch -> mentor', { cardinality: 'many-to-one', maxChildren: 1, readTogether: true, childQueriedAlone: true }],
  ['students <-> courses', { cardinality: 'many-to-many', maxChildren: 40, readTogether: false, childQueriedAlone: true }],
];
for (const [name, c] of cases) console.log(\`\${name.padEnd(22)}\${choose(c)}\`);`,
      output: `student -> address    embed
order -> line items   embed
course -> reviews     reference from the child (child stores parent id)
batch -> mentor       reference, optionally embed a summary (hybrid)
students <-> courses  reference (array of ids or a join collection)`,
      runnable: true,
      steps: [
        'The rules are checked in order of importance: sharing (many-to-many) and unbounded growth rule out embedding before convenience is considered.',
        'A mentor is queried on their own and shared by many batches, so the batch references the mentor and may embed `{ _id, name }` for display.',
        'Real decisions also weigh how often the child changes and whether atomic updates across parent and child are needed; the helper encodes only the main rules.',
      ],
    },
    {
      title: 'Hybrid design and keeping summaries in sync',
      level: 'advanced',
      language: 'javascript',
      filename: 'hybrid.mongosh.js',
      code: `// Batches embed a mentor summary for list pages; the full mentor lives in mentors
db.mentors.insertOne({ _id: 'm1', name: 'Kiran Rao', email: 'kiran@tuc.dev', bio: '...', skills: ['node', 'mongodb'] })
db.batches.insertMany([
  { _id: 'B101', mentor: { _id: 'm1', name: 'Kiran Rao' } },
  { _id: 'B102', mentor: { _id: 'm1', name: 'Kiran Rao' } },
])
db.batches.find({}, { _id: 1, 'mentor.name': 1 })

// The mentor changes name: update the source, then every summary
db.mentors.updateOne({ _id: 'm1' }, { $set: { name: 'Kiran R. Rao' } })
db.batches.updateMany({ 'mentor._id': 'm1' }, { $set: { 'mentor.name': 'Kiran R. Rao' } })`,
      output: `[ { _id: 'B101', mentor: { name: 'Kiran Rao' } }, { _id: 'B102', mentor: { name: 'Kiran Rao' } } ]
{ acknowledged: true, insertedId: null, matchedCount: 1, modifiedCount: 1, upsertedCount: 0 }
{ acknowledged: true, insertedId: null, matchedCount: 2, modifiedCount: 2, upsertedCount: 0 }`,
      steps: [
        'The batch list needs no join because the mentor\'s name is embedded; the mentor\'s profile page reads `mentors`.',
        'A name change updates the source and then all copies with `updateMany` on the indexed `mentor._id`; run both in a transaction or with a retrying job if the copies must never disagree.',
        'Only fields that rarely change and are needed on hot reads belong in the summary; the acknowledgement of the inserts is omitted.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Embedding payments inside the student document', note: 'Unbounded growth; store studentId in each payment.' },
    { code: 'Referencing an address used by only one student', note: 'Needless extra query; embed it.' },
    { code: 'Embedding a full copy of a frequently changing document', note: 'Many copies go stale; embed only stable summary fields.' },
  ],
  realWorld: [
    'TUC embeds each lesson\'s quiz questions inside the lesson content but stores each user\'s quiz results in their own collection referencing userId and topicId, because results grow per attempt and are queried by user.',
  ],
  mistakes: [
    { mistake: 'Storing an array of all child ids in the parent for one-to-many.', fix: 'The array grows without bound; store the parent id in the children.' },
    { mistake: 'Assuming references are enforced like foreign keys.', fix: 'MongoDB does not check them; validate ids and handle missing documents.' },
  ],
  bestPractices: [
    'Embed bounded data that is read together.',
    'Reference from the many side.',
    'Use hybrids for hot read summaries.',
  ],
  interview: [
    { level: 'beginner', question: 'When should you embed related data in MongoDB?', answer: 'When the child belongs to one parent, is read with it, has a small bounded count and is rarely queried on its own, such as order line items or addresses.' },
    { level: 'beginner', question: 'When should you reference instead of embedding?', answer: 'When the related data is shared by many documents, grows without bound, changes frequently or is queried independently, such as payments, reviews or users.' },
    { level: 'intermediate', question: 'In a one-to-many relationship with thousands of children, which side should store the reference?', answer: 'The children should each store the parent\'s _id, indexed, because an array of child ids in the parent would grow without bound and need constant rewrites.' },
    { level: 'intermediate', question: 'What is a hybrid or extended reference design?', answer: 'Referencing the full related document while embedding a few stable fields, such as an author\'s _id and name, so common reads need no join while the source stays in one place.' },
    { level: 'advanced', question: 'How does embedding affect atomicity?', answer: 'Changes to one document, including all of its embedded data, are atomic, whereas data split across documents needs a transaction or compensating logic to stay consistent.' },
    { level: 'scenario', question: 'A teammate embedded each user\'s full profile inside every forum post. What problems will appear and what would you change?', answer: 'Profile updates must rewrite every post and posts grow large; reference the user and embed only stable display fields such as the name and avatar URL.' },
    { level: 'production', question: 'Reports of a student\'s batch show an old mentor name. How would you fix the cause rather than the symptom?', answer: 'Find where the embedded summary is written, update all copies when the source changes using updateMany on the indexed reference, or in a transaction, and backfill stale copies.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Model', task: 'Model student, batch, mentor and payment with justified embed or reference choices.', expected: 'Each decision explained.' },
    { level: 'intermediate', title: 'Compare', task: 'Implement an order both embedded and referenced and compare queries.', expected: 'Query counts recorded.' },
    { level: 'advanced', title: 'Sync', task: 'Implement summary synchronisation for a renamed mentor.', expected: 'All copies updated.' },
  ],
  quiz: [
    { question: 'Which data suits embedding?', options: ['Unbounded comments', 'An order\'s line items', 'Users shared by many posts'], answer: 1, explanation: 'Bounded data read together.' },
    { question: 'In one-to-many with many children, where is the reference stored?', options: ['In a growing array in the parent', 'In each child', 'Nowhere'], answer: 1, explanation: 'Children store the parent id.' },
    { question: 'What does MongoDB guarantee for a single document update?', options: ['Nothing', 'Atomicity', 'Foreign key checks'], answer: 1, explanation: 'Single-document writes are atomic.' },
  ],
  diagrams: [],
};
