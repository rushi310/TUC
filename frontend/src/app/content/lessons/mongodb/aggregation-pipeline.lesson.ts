import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'aggregation-pipeline',
  title: 'Aggregation Pipeline',
  level: 'intermediate',
  minutes: 16,
  summary: 'The MongoDB 8.0 aggregation pipeline: documents flowing through an ordered array of stages, filtering with $match, grouping with $group and the $sum, $avg, $min and $max accumulators, reshaping with $project, ordering and paging with $sort, $skip and $limit, counting with $count, and ordering stages so indexes are used and memory stays within limits.',

  definition: [
    'The aggregation pipeline is MongoDB\'s framework for transforming and analysing data on the server: a collection\'s documents pass through a sequence of stages, each taking the previous stage\'s output and producing new documents, such as filtered, grouped or reshaped results.',
  ],
  why: [
    'Reports like revenue per batch, average scores or top students would otherwise need loading every document into Node.js; the pipeline computes them inside the database, close to the data and with indexes.',
  ],
  internals: [
    '`db.collection.aggregate([stage1, stage2, ...])`; each stage is an object with one operator, and the output of the last stage is the result cursor.',
    '`$match` filters (same syntax as find) and should come first so it can use indexes; `$project` includes, excludes, renames or computes fields.',
    '`$group: { _id: <key expression>, field: { $accumulator: <expression> } }` creates one document per distinct key; `_id: null` groups everything; `$sum: 1` counts.',
    '`$sort`, `$skip`, `$limit` order and page results; `$count: \'name\'` returns a single document with the count.',
    'Each stage may use up to 100 MB of memory; since MongoDB 6.0 stages that exceed it spill to disk by default (allowDiskUseByDefault), which is slower, so filter and project early.',
  ],
  syntax: [
    {
      title: 'Pipeline stages',
      level: 'beginner',
      language: 'javascript',
      code: `db.orders.aggregate([
  { $match: { status: 'paid' } },                                 // filter early
  { $group: { _id: '$customerId', total: { $sum: '$amount' } } },
  { $sort: { total: -1 } },
  { $limit: 5 },
  { $project: { _id: 0, customerId: '$_id', total: 1 } },
])`,
    },
  ],
  examples: [
    {
      title: 'First pipelines on a payments collection',
      level: 'beginner',
      language: 'javascript',
      filename: 'pipeline.mongosh.js',
      code: `db.payments.insertMany([
  { _id: 1, studentId: 's1', batch: 'B101', amount: 5000, paidAt: ISODate('2026-01-05'), mode: 'upi', status: 'paid' },
  { _id: 2, studentId: 's2', batch: 'B101', amount: 3000, paidAt: ISODate('2026-01-20'), mode: 'cash', status: 'paid' },
  { _id: 3, studentId: 's1', batch: 'B101', amount: 4000, paidAt: ISODate('2026-02-03'), mode: 'upi', status: 'paid' },
  { _id: 4, studentId: 's3', batch: 'B102', amount: 4000, paidAt: ISODate('2026-02-10'), mode: 'card', status: 'paid' },
  { _id: 5, studentId: 's4', batch: 'B102', amount: 6000, paidAt: ISODate('2026-02-25'), mode: 'upi', status: 'paid' },
  { _id: 6, studentId: 's2', batch: 'B101', amount: 2000, paidAt: ISODate('2026-03-02'), mode: 'upi', status: 'refunded' },
])
db.payments.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: '$batch', total: { $sum: '$amount' }, payments: { $sum: 1 } } },
  { $sort: { total: -1 } },
])
db.payments.aggregate([{ $match: { status: 'paid' } }, { $project: { _id: 0, studentId: 1, rupees: '$amount' } }, { $sort: { rupees: -1 } }, { $limit: 2 }])
db.payments.aggregate([{ $match: { mode: 'upi', status: 'paid' } }, { $count: 'upiPayments' }])`,
      output: `[ { _id: 'B101', total: 12000, payments: 3 }, { _id: 'B102', total: 10000, payments: 2 } ]
[ { studentId: 's4', rupees: 6000 }, { studentId: 's1', rupees: 5000 } ]
[ { upiPayments: 3 } ]`,
      steps: [
        'Only the aggregation results are shown; the acknowledgement printed by insertMany is omitted.',
        'The refunded payment is filtered out by `$match` before grouping, so B101\'s total is 5000 + 3000 + 4000.',
        '`$project` renamed `amount` to `rupees`; this payments collection is reused in the other aggregation lessons.',
      ],
    },
    {
      title: 'A tiny pipeline engine in plain JavaScript',
      level: 'intermediate',
      language: 'javascript',
      filename: 'mini-pipeline.js',
      code: `const payments = [
  { student: 'Asha', batch: 'B101', amount: 5000, month: '2026-01', status: 'paid' },
  { student: 'Ravi', batch: 'B101', amount: 3000, month: '2026-01', status: 'paid' },
  { student: 'Asha', batch: 'B101', amount: 4000, month: '2026-02', status: 'paid' },
  { student: 'Meera', batch: 'B102', amount: 4000, month: '2026-02', status: 'paid' },
  { student: 'Kiran', batch: 'B102', amount: 6000, month: '2026-02', status: 'paid' },
  { student: 'Ravi', batch: 'B101', amount: 2000, month: '2026-03', status: 'refunded' },
];
const val = (doc, expr) => (typeof expr === 'string' && expr.startsWith('$') ? doc[expr.slice(1)] : expr);

const stages = {
  $match: (docs, q) => docs.filter((d) => Object.entries(q).every(([k, v]) => d[k] === v)),
  $group: (docs, { _id, ...acc }) => {
    const groups = new Map();
    for (const d of docs) {
      const key = val(d, _id);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(d);
    }
    return [...groups].map(([key, rows]) => {
      const out = { _id: key };
      for (const [name, op] of Object.entries(acc)) {
        const [opName, expr] = Object.entries(op)[0];
        const values = rows.map((d) => val(d, expr));
        const sum = values.reduce((a, b) => a + b, 0);
        out[name] = { $sum: sum, $avg: sum / values.length, $max: Math.max(...values), $min: Math.min(...values) }[opName];
      }
      return out;
    });
  },
  $sort: (docs, spec) => [...docs].sort((a, b) => {
    for (const [k, dir] of Object.entries(spec)) {
      if (a[k] < b[k]) return -dir;
      if (a[k] > b[k]) return dir;
    }
    return 0;
  }),
  $limit: (docs, n) => docs.slice(0, n),
};
const aggregate = (docs, pipeline) => pipeline.reduce((acc, stage) => {
  const [name, arg] = Object.entries(stage)[0];
  return stages[name](acc, arg);
}, docs);

const byBatch = aggregate(payments, [
  { $match: { status: 'paid' } },
  { $group: { _id: '$batch', total: { $sum: '$amount' }, count: { $sum: 1 }, avg: { $avg: '$amount' }, max: { $max: '$amount' } } },
  { $sort: { total: -1 } },
]);
byBatch.forEach((d) => console.log(JSON.stringify(d)));
const bestMonth = aggregate(payments, [
  { $match: { status: 'paid' } },
  { $group: { _id: '$month', revenue: { $sum: '$amount' } } },
  { $sort: { revenue: -1 } },
  { $limit: 1 },
]);
console.log(JSON.stringify(bestMonth));`,
      output: `{"_id":"B101","total":12000,"count":3,"avg":4000,"max":5000}
{"_id":"B102","total":10000,"count":2,"avg":5000,"max":6000}
[{"_id":"2026-02","revenue":14000}]`,
      runnable: true,
      steps: [
        'Each stage is a function from an array of documents to a new array, and the pipeline is just a reduce over the stages, which is the mental model for MongoDB\'s pipeline.',
        '`$sum: 1` works because `val` returns the literal 1 for each document, so the sum is the count.',
        'MongoDB runs the same ideas in the server with indexes, streaming and memory limits; this engine only supports top-level fields and equality matches.',
      ],
    },
    {
      title: 'Statistics and stage order for performance',
      level: 'advanced',
      language: 'javascript',
      filename: 'stats.mongosh.js',
      code: `db.payments.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: null, avg: { $avg: '$amount' }, min: { $min: '$amount' }, max: { $max: '$amount' }, total: { $sum: '$amount' } } },
  { $project: { _id: 0 } },
])

db.payments.createIndex({ status: 1, paidAt: 1 })
db.payments.explain('executionStats').aggregate([
  { $match: { status: 'paid', paidAt: { $gte: ISODate('2026-02-01') } } },
  { $sort: { paidAt: 1 } },
  { $limit: 2 },
]).executionStats.totalDocsExamined`,
      output: `[ { avg: 4400, min: 3000, max: 6000, total: 22000 } ]
2`,
      steps: [
        'The paid amounts are 5000, 3000, 4000, 4000 and 6000, so the average is 22000 / 5 = 4400.',
        'Because `$match` and `$sort` come first and match the `{ status: 1, paidAt: 1 }` index, MongoDB reads only the two documents it returns instead of scanning the collection.',
        'Because $match, $sort and $limit can all be pushed down into the query layer, explain returns a find-shaped document here; when other stages remain, the stats sit under `stages[0].$cursor` instead.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Putting $group before $match', note: 'Every document is grouped, then most discarded; match first.' },
    { code: 'Sorting a huge result without an index', note: 'Memory spills to disk; sort on indexed fields early.' },
    { code: 'Fetching all documents to compute totals in Node.js', note: 'Slow and memory heavy; aggregate in the database.' },
  ],
  realWorld: [
    'TUC\'s admin progress report uses a pipeline that matches completed progress records, groups them by domain and counts learners, instead of loading every record into the API.',
  ],
  mistakes: [
    { mistake: 'Forgetting the $ prefix on field paths.', fix: '\'$amount\' refers to the field; \'amount\' is the literal string.' },
    { mistake: 'Expecting $group output to be sorted.', fix: 'Add an explicit $sort.' },
  ],
  bestPractices: [
    'Put $match first.',
    'Project away unneeded fields early.',
    'Check heavy pipelines with explain.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the aggregation pipeline?', answer: 'An ordered list of stages that MongoDB applies to a collection\'s documents on the server, each stage transforming the stream, used for reports, analytics and reshaping data.' },
    { level: 'beginner', question: 'What does $group do and what is its _id?', answer: 'It creates one output document per distinct value of the _id expression, such as \'$batch\', computing accumulators like $sum and $avg over each group; _id: null groups everything.' },
    { level: 'intermediate', question: 'Why should $match usually be the first stage?', answer: 'It reduces the number of documents early and, when first, can use indexes, so later stages such as $group and $sort process far less data.' },
    { level: 'intermediate', question: 'How do you count documents with the aggregation pipeline?', answer: 'Use a $count stage with an output field name, or $group with _id: null and $sum: 1, typically after a $match that selects the documents to count.' },
    { level: 'advanced', question: 'What is the memory limit of a pipeline stage?', answer: '100 MB per stage; since MongoDB 6.0 stages exceeding it spill to temporary files by default, which is slower, so filtering and projecting early keeps pipelines fast.' },
    { level: 'scenario', question: 'A revenue report pipeline takes 20 seconds on 5 million payments. How do you speed it up?', answer: 'Run explain, put a selective $match on indexed fields first, project only the needed fields, and consider precomputed monthly summaries for dashboards that run often.' },
    { level: 'production', question: 'A report shows totals of 0 for every batch. What mistake is likely?', answer: 'The accumulator references the field without the $ prefix or with a wrong name, such as $sum: \'amount\' or \'$amt\', so it sums a constant string or missing values.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Report', task: 'Write pipelines for revenue per batch, top payments and UPI counts.', expected: 'Results match the dataset.' },
    { level: 'intermediate', title: 'Engine', task: 'Extend the mini engine with $project and $skip.', expected: 'New stages tested.' },
    { level: 'advanced', title: 'Index', task: 'Index a report\'s $match and $sort and compare explain output.', expected: 'Documents examined reduced.' },
  ],
  quiz: [
    { question: 'Which stage should usually come first?', options: ['$group', '$match', '$project'], answer: 1, explanation: 'Filter early to use indexes.' },
    { question: 'What does _id: null do in $group?', options: ['Errors', 'Groups all documents together', 'Removes _id'], answer: 1, explanation: 'One group for everything.' },
    { question: 'How do you reference a field in an expression?', options: ['amount', '\'$amount\'', '#amount'], answer: 1, explanation: 'Field paths start with $.' },
  ],
  diagrams: [],
};
