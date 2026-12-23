import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'mongoose-aggregation',
  title: 'Mongoose Aggregation',
  level: 'advanced',
  minutes: 14,
  summary: 'Running aggregation pipelines from Mongoose 8.x: Model.aggregate with an array or the fluent Aggregate builder, why aggregate does not apply schema casting, defaults or getters, casting string ids with new mongoose.Types.ObjectId, validating ids first, aggregate middleware for soft-delete filters, and returning plain objects from services.',

  definition: [
    'Model.aggregate is the Mongoose method that sends an aggregation pipeline to the model\'s collection and returns plain JavaScript objects, without applying the schema\'s casting, defaults, getters or virtuals.',
  ],
  why: [
    'Express services build reports with Mongoose, and the most common bug is a $match on an id that silently returns nothing because the string from the URL was never cast to an ObjectId.',
  ],
  internals: [
    '`await Model.aggregate([...stages])` or the builder `Model.aggregate().match({...}).group({...}).sort({...})`; both return an Aggregate that executes when awaited or with `.exec()`.',
    'Unlike find, aggregate does not cast the pipeline against the schema; a string never matches an ObjectId field, so convert with `new mongoose.Types.ObjectId(id)` after checking it with `mongoose.isObjectIdOrHexString(id)`.',
    'Results are plain objects, not documents: no save, virtuals or getters; use `Model.hydrate(obj)` if a document is really needed.',
    '`schema.pre(\'aggregate\', function () { this.pipeline().unshift({ $match: { deleted: { $ne: true } } }); })` adds a filter to every aggregation of that model.',
    'Options: `.allowDiskUse(true)`, `.option({ maxTimeMS: 5000 })` and `.read(\'secondaryPreferred\')` for heavy reports.',
  ],
  syntax: [
    {
      title: 'Model.aggregate',
      level: 'beginner',
      language: 'javascript',
      code: `const rows = await Order.aggregate([
  { $match: { customer: new mongoose.Types.ObjectId(customerId) } },   // cast by hand
  { $group: { _id: '$status', total: { $sum: '$amount' } } },
])
// rows are plain objects, not Mongoose documents`,
    },
  ],
  examples: [
    {
      title: 'Model.aggregate returns plain objects',
      level: 'beginner',
      language: 'javascript',
      filename: 'revenue.service.js',
      code: `const mongoose = require('mongoose');
const Payment = mongoose.model('Payment', new mongoose.Schema({
  studentId: mongoose.Schema.Types.ObjectId, batch: String, amount: Number, status: String, paidAt: Date,
}));

async function revenueByBatch() {
  return Payment.aggregate([
    { $match: { status: 'paid' } },
    { $group: { _id: '$batch', total: { $sum: '$amount' } } },
    { $sort: { total: -1 } },
  ]);
}

revenueByBatch().then((rows) => {
  console.log(rows);
  console.log(rows[0] instanceof mongoose.Document);
});`,
      output: `[ { _id: 'B101', total: 12000 }, { _id: 'B102', total: 10000 } ]
false`,
      steps: [
        'This assumes a connected Mongoose 8 application whose payments collection holds the data from the Aggregation Pipeline lesson.',
        'Mongoose maps the model name Payment to the payments collection, the same one used in mongosh.',
        '`false` confirms the rows are plain objects, not Mongoose documents, so they have no save method or virtuals.',
      ],
    },
    {
      title: 'Why aggregate does not cast ids',
      level: 'intermediate',
      language: 'javascript',
      filename: 'casting.js',
      code: `class ObjectId {
  constructor(hex) {
    if (!/^[0-9a-f]{24}$/i.test(hex)) throw new Error(\`invalid ObjectId: \${hex}\`);
    this.hex = hex.toLowerCase();
  }
  equals(other) {
    return other instanceof ObjectId && other.hex === this.hex;
  }
}
const id = '6650a1b2c3d4e5f601234567';
const payments = [
  { studentId: new ObjectId(id), amount: 5000 },
  { studentId: new ObjectId(id), amount: 4000 },
  { studentId: new ObjectId('6650a1b2c3d4e5f60123456a'), amount: 3000 },
];
// aggregate() sends the string as-is: a string never equals an ObjectId
const matchRaw = payments.filter((p) => p.studentId === id);
// casting first, as find() would do from the schema
const wanted = new ObjectId(id);
const matchCast = payments.filter((p) => p.studentId.equals(wanted));
console.log('raw string match:', matchRaw.length);
console.log('cast match:', matchCast.length, 'total', matchCast.reduce((s, p) => s + p.amount, 0));
try {
  new ObjectId('abc');
} catch (err) {
  console.log(err.message);
}`,
      output: `raw string match: 0
cast match: 2 total 9000
invalid ObjectId: abc`,
      runnable: true,
      steps: [
        'The tiny ObjectId class stands in for BSON\'s: equality between ids is by value, and a string is never equal to an ObjectId.',
        'find casts `{ studentId: \'6650…\' }` using the schema, but aggregate sends the pipeline unchanged, so the uncast match finds nothing.',
        'The real driver also rejects malformed hex, which is why ids from URLs should be checked before casting.',
      ],
    },
    {
      title: 'A safe student ledger service',
      level: 'advanced',
      language: 'javascript',
      filename: 'ledger.service.js',
      code: `const mongoose = require('mongoose');
const Payment = mongoose.model('Payment');

async function studentLedger(studentIdParam) {
  if (!mongoose.isObjectIdOrHexString(studentIdParam)) {
    const err = new Error('Invalid student id');
    err.status = 400;
    throw err;
  }
  const studentId = new mongoose.Types.ObjectId(studentIdParam);
  const [ledger] = await Payment.aggregate()
    .match({ studentId, status: 'paid' })
    .group({ _id: '$studentId', paid: { $sum: '$amount' }, count: { $sum: 1 } })
    .project({ _id: 0, paid: 1, count: 1 })
    .option({ maxTimeMS: 5000 });
  return ledger ?? { paid: 0, count: 0 };
}

studentLedger('6650a1b2c3d4e5f601234567').then(console.log);
studentLedger('6650a1b2c3d4e5f6012345ff').then(console.log);
studentLedger('abc').catch((err) => console.log(err.status, err.message));`,
      output: `400 Invalid student id
{ paid: 9000, count: 2 }
{ paid: 0, count: 0 }`,
      steps: [
        'This assumes the Payment model from the first example is registered and the collection holds two paid payments of 5000 and 4000 for the first id and none for the second.',
        'The invalid id is rejected synchronously before any query, so its message prints first; the two database results follow.',
        'Destructuring the first element and falling back to zeros handles students with no payments, because $group emits nothing for an empty input.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Passing req.params.id straight into $match', note: 'Matches nothing; cast to ObjectId.' },
    { code: 'Expecting virtuals or getters in aggregate results', note: 'They are plain objects; compute fields in the pipeline.' },
    { code: 'Unbounded report queries in request handlers', note: 'Set maxTimeMS and indexes.' },
  ],
  realWorld: [
    'TUC\'s planned progress API would use Progress.aggregate with the authenticated user\'s id cast to ObjectId, so a learner\'s statistics never include another user\'s records.',
  ],
  mistakes: [
    { mistake: 'Calling new ObjectId on unvalidated input.', fix: 'Validate first and return 400.' },
    { mistake: 'Using aggregate where find with populate suffices.', fix: 'Use aggregate for reports and computed data.' },
  ],
  bestPractices: [
    'Validate and cast ids before $match.',
    'Set maxTimeMS on report queries.',
    'Keep pipelines in service functions with tests.',
  ],
  interview: [
    { level: 'beginner', question: 'Does Mongoose cast values in Model.aggregate pipelines?', answer: 'No; aggregate sends the pipeline unchanged, so strings are not converted to ObjectIds or Dates and you must cast values like ids yourself before $match.' },
    { level: 'beginner', question: 'What does Model.aggregate return?', answer: 'An Aggregate object that runs when awaited or exec is called, resolving to plain JavaScript objects rather than Mongoose documents.' },
    { level: 'intermediate', question: 'How do you safely cast an id from a URL for an aggregation?', answer: 'Check it with mongoose.isObjectIdOrHexString, return 400 if invalid, then create new mongoose.Types.ObjectId(id) and use it in $match.' },
    { level: 'intermediate', question: 'What is aggregate middleware used for in Mongoose?', answer: 'A pre(\'aggregate\') hook can modify this.pipeline(), for example unshifting a $match that excludes soft-deleted documents from every aggregation on the model.' },
    { level: 'advanced', question: 'When should you use aggregate instead of find in Mongoose?', answer: 'For grouped totals, computed fields, joins with filtering on joined data, and reports; for loading documents to modify or simple listings, find is simpler and casts automatically.' },
    { level: 'scenario', question: 'A Mongoose report returns an empty array, yet the same pipeline in mongosh with ObjectId(...) works. What is wrong?', answer: 'The service passes the id as a string; Mongoose does not cast aggregate pipelines, so the $match compares a string to an ObjectId field and must use new mongoose.Types.ObjectId.' },
    { level: 'production', question: 'How would you stop a heavy report endpoint from overloading the database?', answer: 'Add supporting indexes, set maxTimeMS on the aggregation, paginate or limit results, read from a secondary if staleness is acceptable, and cache or precompute results.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Service', task: 'Write revenueByBatch with Model.aggregate and test it.', expected: 'Plain rows returned.' },
    { level: 'intermediate', title: 'Ledger', task: 'Build the student ledger service with id validation and casting.', expected: '400 for bad ids, correct totals.' },
    { level: 'advanced', title: 'Hook', task: 'Add a pre(\'aggregate\') soft-delete filter and verify it.', expected: 'Deleted payments excluded.' },
  ],
  quiz: [
    { question: 'Does aggregate apply schema casting?', options: ['Yes', 'No', 'Only for dates'], answer: 1, explanation: 'Cast values yourself.' },
    { question: 'What do aggregate results contain?', options: ['Documents', 'Plain objects', 'Models'], answer: 1, explanation: 'Aggregation returns plain objects, not Mongoose documents, so there are no document methods or virtuals.' },
    { question: 'How do you cast a valid id string?', options: ['String(id)', 'new mongoose.Types.ObjectId(id)', 'Number(id)'], answer: 1, explanation: 'Aggregation pipelines are not cast by Mongoose, so you must convert the id string with `new mongoose.Types.ObjectId(id)`.' },
  ],
  diagrams: [],
};
