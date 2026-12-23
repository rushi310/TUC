import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'lookup',
  title: 'Lookup',
  level: 'advanced',
  minutes: 16,
  summary: 'Joining collections in MongoDB 8.0 aggregation with $lookup: the equality form with localField and foreignField, the pipeline form with let, $expr and sub-pipelines for filtered or aggregated joins, unwrapping one-element arrays, building multi-collection reports such as pending fees, and indexing the foreign field so lookups stay fast.',

  definition: [
    '$lookup is the aggregation stage that performs a left outer join: for each input document it finds matching documents in another collection of the same database and adds them as an array field.',
  ],
  why: [
    'Fee, attendance and enrollment reports combine students, batches and payments; $lookup produces these in one database round trip, with filtering and sorting on joined values, which populate cannot do.',
  ],
  internals: [
    'Equality form: `{ $lookup: { from: \'students\', localField: \'_id\', foreignField: \'batch\', as: \'students\' } }`; documents without matches get an empty array (left outer join).',
    'Pipeline form: `{ $lookup: { from, let: { sid: \'$_id\' }, pipeline: [{ $match: { $expr: { $eq: [\'$studentId\', \'$$sid\'] } } }, ...], as } }` lets you filter, group or project the joined documents; since MongoDB 5.0 localField and foreignField can be combined with pipeline.',
    'Unwrap single matches with `$arrayElemAt: [\'$batch\', 0]`, `$first`, or `$unwind`; use `$ifNull` for defaults when nothing matched.',
    'Performance: index the foreignField (or the fields used in the sub-pipeline\'s $expr equality), $match before $lookup, and limit joined fields with a projection in the sub-pipeline.',
    'The `from` collection must be in the same database; joining into sharded collections is supported since MongoDB 5.1.',
  ],
  syntax: [
    {
      title: '$lookup forms',
      level: 'beginner',
      language: 'text',
      code: `{ $lookup: { from: 'courses', localField: 'courseId', foreignField: '_id', as: 'course' } }
{ $lookup: {
  from: 'payments',
  let: { sid: '$_id' },
  pipeline: [{ $match: { $expr: { $eq: ['$studentId', '$sid'] } } }, { $limit: 5 }],
  as: 'recentPayments',
} }`,
    },
  ],
  examples: [
    {
      title: 'Batches with their students',
      level: 'beginner',
      language: 'javascript',
      filename: 'lookup.mongosh.js',
      code: `db.students.insertMany([
  { _id: 's1', name: 'Asha', batch: 'B101' }, { _id: 's2', name: 'Ravi', batch: 'B101' },
  { _id: 's3', name: 'Meera', batch: 'B102' }, { _id: 's4', name: 'Kiran', batch: 'B102' }, { _id: 's5', name: 'Dev', batch: 'B103' },
])
db.batches.insertMany([{ _id: 'B101', fee: 12000 }, { _id: 'B102', fee: 10000 }, { _id: 'B103', fee: 9000 }])
db.students.createIndex({ batch: 1 })
db.batches.aggregate([
  { $lookup: { from: 'students', localField: '_id', foreignField: 'batch', as: 'students' } },
  { $project: { students: '$students.name' } },
  { $sort: { _id: 1 } },
])`,
      output: `[ { _id: 'B101', students: [ 'Asha', 'Ravi' ] }, { _id: 'B102', students: [ 'Meera', 'Kiran' ] }, { _id: 'B103', students: [ 'Dev' ] } ]`,
      steps: [
        'Only the aggregation result is shown; the acknowledgements of the inserts and the index name are omitted.',
        '`$lookup` adds an array of full student documents; `\'$students.name\'` turns it into an array of names.',
        'The `{ batch: 1 }` index lets MongoDB find each batch\'s students without scanning the students collection.',
      ],
    },
    {
      title: 'What $lookup does, step by step',
      level: 'intermediate',
      language: 'javascript',
      filename: 'pending-fees.js',
      code: `const students = [
  { _id: 's1', name: 'Asha', batch: 'B101' }, { _id: 's2', name: 'Ravi', batch: 'B101' },
  { _id: 's3', name: 'Meera', batch: 'B102' }, { _id: 's4', name: 'Kiran', batch: 'B102' }, { _id: 's5', name: 'Dev', batch: 'B103' },
];
const batches = [{ _id: 'B101', fee: 12000 }, { _id: 'B102', fee: 10000 }, { _id: 'B103', fee: 9000 }];
const payments = [
  { studentId: 's1', amount: 5000, status: 'paid' }, { studentId: 's2', amount: 3000, status: 'paid' },
  { studentId: 's1', amount: 4000, status: 'paid' }, { studentId: 's3', amount: 4000, status: 'paid' },
  { studentId: 's4', amount: 6000, status: 'paid' }, { studentId: 's2', amount: 2000, status: 'refunded' },
];

const lookup = (docs, from, localField, foreignField, as) =>
  docs.map((d) => ({ ...d, [as]: from.filter((f) => f[foreignField] === d[localField]) }));

const joined = lookup(lookup(students, batches, 'batch', '_id', 'batchDocs'), payments, '_id', 'studentId', 'payments');
const report = joined.map((s) => {
  const fee = s.batchDocs[0]?.fee ?? 0;
  const paid = s.payments.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  return { name: s.name, fee, paid, pending: fee - paid };
});
report.sort((a, b) => b.pending - a.pending);
for (const r of report) console.log(\`\${r.name.padEnd(6)} fee \${r.fee}  paid \${String(r.paid).padStart(4)}  pending \${r.pending}\`);`,
      output: `Ravi   fee 12000  paid 3000  pending 9000
Dev    fee 9000  paid    0  pending 9000
Meera  fee 10000  paid 4000  pending 6000
Kiran  fee 10000  paid 6000  pending 4000
Asha   fee 12000  paid 9000  pending 3000`,
      runnable: true,
      steps: [
        '`lookup` mirrors the equality form: every document gets an array of matches, which is empty for Dev\'s payments, as in a left outer join.',
        'The refunded payment is filtered out after the join; in MongoDB that filter belongs inside a pipeline lookup so unneeded documents are never joined.',
        '`Array.prototype.sort` is stable, so Ravi and Dev, who tie on 9000, stay in their original order.',
      ],
    },
    {
      title: 'Pending fees with pipeline lookups',
      level: 'advanced',
      language: 'javascript',
      filename: 'pending.mongosh.js',
      code: `db.payments.createIndex({ studentId: 1, status: 1 })
db.students.aggregate([
  { $lookup: { from: 'batches', localField: 'batch', foreignField: '_id', as: 'b' } },
  { $lookup: {
      from: 'payments', let: { sid: '$_id' },
      pipeline: [
        { $match: { $expr: { $and: [{ $eq: ['$studentId', '$$sid'] }, { $eq: ['$status', 'paid'] }] } } },
        { $group: { _id: null, paid: { $sum: '$amount' } } },
      ],
      as: 'p',
  } },
  { $project: { _id: 0, name: 1, fee: { $arrayElemAt: ['$b.fee', 0] }, paid: { $ifNull: [{ $arrayElemAt: ['$p.paid', 0] }, 0] } } },
  { $addFields: { pending: { $subtract: ['$fee', '$paid'] } } },
  { $match: { pending: { $gt: 5000 } } },
  { $sort: { pending: -1, name: 1 } },
])`,
      output: `[ { name: 'Dev', fee: 9000, paid: 0, pending: 9000 }, { name: 'Ravi', fee: 12000, paid: 3000, pending: 9000 }, { name: 'Meera', fee: 10000, paid: 4000, pending: 6000 } ]`,
      steps: [
        'The sub-pipeline filters to paid payments and sums them inside the lookup, so each student receives one small document instead of every payment.',
        '`$ifNull` turns "no payments" into 0, and `$arrayElemAt` unwraps the single batch and total.',
        'Filtering and sorting by the computed `pending` field is something populate cannot do; the `{ studentId: 1, status: 1 }` index serves the `$expr` equality match.',
      ],
    },
  ],
  lineByLine: [
    { code: '$lookup on an unindexed foreignField', note: 'Each input document scans the other collection; index it.' },
    { code: 'Joining entire documents and projecting later', note: 'Memory heavy; project inside the sub-pipeline.' },
    { code: 'Running $lookup before $match', note: 'Joins documents that are then discarded; match first.' },
  ],
  realWorld: [
    'TUC\'s planned admin report joins progress records with users to list learners who completed a domain, using a pipeline lookup that returns only the user\'s display name.',
  ],
  mistakes: [
    { mistake: 'Expecting $lookup to return a single object.', fix: 'It always returns an array; unwrap it.' },
    { mistake: 'Using $lookup across databases.', fix: 'from must be in the same database.' },
  ],
  bestPractices: [
    'Index the joined field.',
    'Filter before and inside the lookup.',
    'Return only needed fields from the joined collection.',
  ],
  interview: [
    { level: 'beginner', question: 'What does $lookup do?', answer: 'It performs a left outer join in an aggregation, adding to each input document an array of matching documents from another collection in the same database.' },
    { level: 'beginner', question: 'What is the difference between the equality form and the pipeline form of $lookup?', answer: 'The equality form matches localField to foreignField; the pipeline form uses let variables and a sub-pipeline to filter, group or project joined documents before they are added.' },
    { level: 'intermediate', question: 'What happens to documents with no matches in $lookup?', answer: 'They are kept with an empty array in the as field, so the stage behaves like a left outer join; $match or $unwind without preserve can drop them if needed.' },
    { level: 'intermediate', question: 'How do you make $lookup fast?', answer: 'Index the foreignField or the fields used in the sub-pipeline\'s equality match, run $match before the lookup, and project only required fields inside the sub-pipeline.' },
    { level: 'advanced', question: 'When would you choose $lookup over Mongoose populate?', answer: 'When building reports, filtering or sorting on joined fields, aggregating joined data, or when a single database round trip is needed for large result sets.' },
    { level: 'scenario', question: 'A pending-fees report shows every student as fully pending although payments exist. What would you check?', answer: 'That localField and foreignField types match, such as ObjectId versus string ids, that the from collection name is correct, and that the $expr uses $$ for let variables.' },
    { level: 'production', question: 'A $lookup report became slow after the payments collection grew to millions of documents. How do you fix it?', answer: 'Confirm with explain that the joined field is indexed, move filters into the sub-pipeline, add a selective $match first, and consider maintaining precomputed totals.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Join', task: 'Produce batches with student names using $lookup.', expected: 'All batches listed, including empty ones.' },
    { level: 'intermediate', title: 'Pending', task: 'Build the pending-fees report with a pipeline lookup.', expected: 'Matches the expected values.' },
    { level: 'advanced', title: 'Tune', task: 'Compare explain output with and without the foreign field index.', expected: 'Difference documented.' },
  ],
  quiz: [
    { question: 'What does $lookup add to each document?', options: ['One object', 'An array of matches', 'A count'], answer: 1, explanation: '$lookup always adds an array field with all matching documents, which is empty when nothing matches.' },
    { question: 'What kind of join is $lookup?', options: ['Inner join', 'Left outer join', 'Cross join'], answer: 1, explanation: 'Unmatched documents get [].' },
    { question: 'Which field should be indexed for an equality $lookup?', options: ['localField', 'foreignField', 'as'], answer: 1, explanation: 'The joined collection is searched by foreignField.' },
  ],
  diagrams: [],
};
