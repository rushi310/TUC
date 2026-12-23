import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'group',
  title: 'Group',
  level: 'intermediate',
  minutes: 14,
  summary: 'Grouping in MongoDB 8.0 aggregation with $group: compound group keys, the $sum, $avg, $min, $max, $push, $addToSet, $first, $last and $count accumulators, sorting before $first and $last, grouping by date parts with $year, $month and $dateToString, choosing a timezone for monthly reports, and regrouping results.',

  definition: [
    '$group is the aggregation stage that collects documents sharing the same key, the _id expression, into one output document per key and computes accumulator expressions such as totals, averages and lists over each group.',
  ],
  why: [
    'Batch-wise and monthly revenue, attendance per student and question counts per topic are all grouping problems; getting the key, the accumulators and the time zone right decides whether a report is correct.',
  ],
  internals: [
    'The key may be a field (`\'$batch\'`), a compound document (`{ batch: \'$batch\', mode: \'$mode\' }`), an expression, or null for one group over everything.',
    'Accumulators: `$sum`, `$avg`, `$min`, `$max`, `$count: {}` (MongoDB 5.0+), `$push` (all values), `$addToSet` (distinct values, order not guaranteed), `$first` and `$last` (meaningful only after a $sort).',
    'Date parts: `$year`, `$month`, `$dayOfMonth` and `$dateToString` accept a timezone such as \'Asia/Kolkata\'; dates are stored in UTC, so a payment late on 31 January UTC is in February in India.',
    'Output fields are only the _id and the accumulators; every other field must be accumulated explicitly, and $group output order is not defined, so sort afterwards.',
    'Large $push arrays can hit the 100 MB stage memory limit or the 16 MB document limit; prefer counts and totals, or $topN/$firstN accumulators (MongoDB 5.2+) for bounded lists.',
  ],
  syntax: [
    {
      title: '$group accumulators',
      level: 'beginner',
      language: 'text',
      code: `{ $group: {
  _id: '$batch',                       // group key (null = everything)
  students: { $sum: 1 },
  avgScore: { $avg: '$score' },
  top: { $max: '$score' },
  names: { $push: '$name' },
  cities: { $addToSet: '$city' },
  firstJoined: { $min: '$joinedAt' },
} }`,
    },
  ],
  examples: [
    {
      title: 'Per-student accumulators',
      level: 'beginner',
      language: 'javascript',
      filename: 'group.mongosh.js',
      code: `db.payments.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: '$studentId', total: { $sum: '$amount' }, amounts: { $push: '$amount' }, modes: { $addToSet: '$mode' } } },
  { $sort: { total: -1 } },
])`,
      output: `[ { _id: 's1', total: 9000, amounts: [ 5000, 4000 ], modes: [ 'upi' ] }, { _id: 's4', total: 6000, amounts: [ 6000 ], modes: [ 'upi' ] }, { _id: 's3', total: 4000, amounts: [ 4000 ], modes: [ 'card' ] }, { _id: 's2', total: 3000, amounts: [ 3000 ], modes: [ 'cash' ] } ]`,
      steps: [
        'This uses the payments collection created in the Aggregation Pipeline lesson; the result is printed on one line.',
        '`$push` keeps every value, in the order documents reached the stage, while `$addToSet` keeps distinct values with no guaranteed order.',
        's2\'s refunded payment was removed by `$match`, so only the 3000 cash payment counts.',
      ],
    },
    {
      title: 'Monthly revenue and the time zone trap',
      level: 'intermediate',
      language: 'javascript',
      filename: 'monthly.js',
      code: `const payments = [
  { student: 'Asha', amount: 5000, paidAt: new Date('2026-01-05T10:00:00Z') },
  { student: 'Ravi', amount: 3000, paidAt: new Date('2026-01-20T10:00:00Z') },
  { student: 'Asha', amount: 4000, paidAt: new Date('2026-02-03T10:00:00Z') },
  { student: 'Meera', amount: 4000, paidAt: new Date('2026-02-10T10:00:00Z') },
  { student: 'Kiran', amount: 6000, paidAt: new Date('2026-02-25T10:00:00Z') },
  { student: 'Asha', amount: 1000, paidAt: new Date('2026-03-01T10:00:00Z') },
];
const groups = new Map();
for (const p of payments) {
  const key = JSON.stringify({ year: p.paidAt.getUTCFullYear(), month: p.paidAt.getUTCMonth() + 1 });
  const g = groups.get(key) ?? { _id: JSON.parse(key), revenue: 0, payments: 0, students: new Set(), largest: 0 };
  g.revenue += p.amount;
  g.payments += 1;
  g.students.add(p.student);
  g.largest = Math.max(g.largest, p.amount);
  groups.set(key, g);
}
for (const g of groups.values()) {
  const month = \`\${g._id.year}-\${String(g._id.month).padStart(2, '0')}\`;
  console.log(\`\${month} revenue \${g.revenue} payments \${g.payments} students \${[...g.students].join(',')} largest \${g.largest}\`);
}
const late = new Date('2026-01-31T20:00:00Z');
const ist = new Date(late.getTime() + 330 * 60000);
console.log('UTC month', late.getUTCMonth() + 1, '| IST month', ist.getUTCMonth() + 1);`,
      output: `2026-01 revenue 8000 payments 2 students Asha,Ravi largest 5000
2026-02 revenue 14000 payments 3 students Asha,Meera,Kiran largest 6000
2026-03 revenue 1000 payments 1 students Asha largest 1000
UTC month 1 | IST month 2`,
      runnable: true,
      steps: [
        'The compound key `{ year, month }` plays the role of `_id: { y: { $year: \'$paidAt\' }, m: { $month: \'$paidAt\' } }`, and the Set behaves like `$addToSet`.',
        'The last line shows why the timezone matters: 20:00 UTC on 31 January is 01:30 on 1 February in India (UTC+5:30), so the payment belongs to a different month.',
        'Adding 330 minutes is only for the demonstration; in MongoDB pass `timezone: \'Asia/Kolkata\'` to the date operators instead.',
      ],
    },
    {
      title: 'Monthly reports with date operators',
      level: 'advanced',
      language: 'javascript',
      filename: 'monthly.mongosh.js',
      code: `db.payments.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: { y: { $year: '$paidAt' }, m: { $month: '$paidAt' } }, revenue: { $sum: '$amount' }, payments: { $sum: 1 } } },
  { $sort: { '_id.y': 1, '_id.m': 1 } },
])
db.payments.aggregate([
  { $match: { status: 'paid' } },
  { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$paidAt', timezone: 'Asia/Kolkata' } }, revenue: { $sum: '$amount' } } },
  { $sort: { _id: 1 } },
])`,
      output: `[ { _id: { y: 2026, m: 1 }, revenue: 8000, payments: 2 }, { _id: { y: 2026, m: 2 }, revenue: 14000, payments: 3 } ]
[ { _id: '2026-01', revenue: 8000 }, { _id: '2026-02', revenue: 14000 } ]`,
      steps: [
        'Both pipelines run on the payments collection from the Aggregation Pipeline lesson, whose dates are midnight UTC, so they fall in the same month in both time zones.',
        '`$dateToString` produces a sortable string key that is convenient for charts, and the timezone option shifts the month boundary to Indian time.',
        'The explicit `$sort` is needed because `$group` emits groups in no defined order.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Using $first without a $sort', note: 'Returns an arbitrary document\'s value; sort first.' },
    { code: 'Grouping dates without a timezone', note: 'Monthly totals shift for local users; pass timezone.' },
    { code: '$push of every document into one group', note: 'Can exceed memory or 16 MB; aggregate numbers instead.' },
  ],
  realWorld: [
    'TUC\'s planned activity heatmap groups learning activity by day in the learner\'s time zone with $dateToString, then counts events per day.',
  ],
  mistakes: [
    { mistake: 'Expecting non-grouped fields in the output.', fix: 'Only _id and accumulators appear.' },
    { mistake: 'Relying on $addToSet order.', fix: 'Sort the array afterwards if order matters.' },
  ],
  bestPractices: [
    'Sort before using $first or $last.',
    'Pass an explicit timezone for calendar reports.',
    'Keep pushed arrays small.',
  ],
  interview: [
    { level: 'beginner', question: 'What fields does a $group output document contain?', answer: 'Only the _id holding the group key and the accumulator fields you defined; any other field from the input documents must be carried explicitly with an accumulator such as $first.' },
    { level: 'beginner', question: 'What is the difference between $push and $addToSet?', answer: '$push collects every value for the group including duplicates, while $addToSet collects only distinct values and does not guarantee their order.' },
    { level: 'intermediate', question: 'Why must you sort before using $first or $last in $group?', answer: 'They return the value from the first or last document reaching the group, and without a preceding $sort that order is not defined, so results would be arbitrary.' },
    { level: 'intermediate', question: 'How do you group by month in MongoDB?', answer: 'Use a compound key with $year and $month, or $dateToString with format \'%Y-%m\', passing the timezone of the business so month boundaries match local calendars.' },
    { level: 'advanced', question: 'How do you group by several fields?', answer: 'Use a document as the _id, such as { batch: \'$batch\', mode: \'$mode\' }, which creates one group per distinct combination of the values.' },
    { level: 'scenario', question: 'An Indian institute\'s January revenue report misses payments made on the evening of 31 January. Why?', answer: 'Dates are stored in UTC and the grouping used UTC month boundaries; payments after 18:30 UTC on 31 January belong to February in India, so the timezone option must be set.' },
    { level: 'production', question: 'A $group stage with $push fails with a memory error on a large collection. What do you do?', answer: 'Filter more with $match, push only small projected values, replace the list with counts or totals, or use bounded accumulators like $topN instead of collecting everything.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Accumulators', task: 'Compute total, list of amounts and distinct modes per student.', expected: 'Results verified.' },
    { level: 'intermediate', title: 'Monthly', task: 'Build a monthly revenue report in Asia/Kolkata time.', expected: 'Boundary payments land correctly.' },
    { level: 'advanced', title: 'Compound', task: 'Group payments by batch and mode.', expected: 'One row per combination.' },
  ],
  quiz: [
    { question: 'What does $addToSet collect?', options: ['All values', 'Distinct values', 'Sorted values'], answer: 1, explanation: 'Duplicates are removed.' },
    { question: 'What must precede $first for meaningful results?', options: ['$limit', '$sort', '$project'], answer: 1, explanation: 'Order is defined by sort.' },
    { question: 'Which option fixes month boundaries for India?', options: ['locale', 'timezone', 'utcOffsetOnly'], answer: 1, explanation: 'Date operators accept timezone.' },
  ],
  diagrams: [],
};
