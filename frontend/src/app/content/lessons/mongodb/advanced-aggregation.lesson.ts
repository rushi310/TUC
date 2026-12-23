import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'advanced-aggregation',
  title: 'Advanced Aggregation',
  level: 'advanced',
  minutes: 18,
  summary: 'Advanced MongoDB 8.0 aggregation: computing fields with $addFields and $set, picking array elements with $arrayElemAt, branching with $switch and $cond, running several sub-reports at once with $facet, rankings and running totals with $setWindowFields, and keeping complex pipelines fast with early filtering, indexes and explain.',

  definition: [
    'Advanced aggregation combines expression operators and multi-output stages such as $facet and $setWindowFields to compute derived values, multiple summaries and window calculations in a single pipeline on the server.',
  ],
  why: [
    'Dashboards need several numbers at once, leaderboards need ranks, and finance needs running totals; doing these in one pipeline avoids many round trips and complex Node.js loops.',
  ],
  internals: [
    '`$addFields` (alias `$set`) adds or overwrites fields while keeping the rest; `$arrayElemAt: [\'$scores\', 0]` picks an element (negative indexes count from the end).',
    '`$switch: { branches: [{ case, then }], default }` is a multi-way if; `$cond: [if, then, else]` is the two-way form.',
    '`$facet: { name: [subPipeline], ... }` runs several sub-pipelines on the same input and returns one document with an array per facet; the result must fit in 16 MB and facets cannot use indexes themselves, so match first.',
    '`$setWindowFields` (MongoDB 5.0+) computes values over a window of related documents with partitionBy, sortBy and output operators such as $rank, $denseRank, $sum and $avg with a documents or range window.',
    'Performance: $match and $sort on indexed fields first, $project early, check `explain(\'executionStats\')`, and precompute heavy dashboards on a schedule with $merge into a summary collection.',
  ],
  syntax: [
    {
      title: 'Facets, buckets and windows',
      level: 'beginner',
      language: 'text',
      code: `{ $facet: { byLevel: [{ $sortByCount: '$level' }], total: [{ $count: 'n' }] } }
{ $bucket: { groupBy: '$fee', boundaries: [0, 5000, 10000, 50000], default: 'other' } }
{ $setWindowFields: { partitionBy: '$batch', sortBy: { score: -1 }, output: { rank: { $rank: {} } } } }
{ $merge: { into: 'monthlyRevenue', whenMatched: 'replace' } }`,
    },
  ],
  examples: [
    {
      title: 'Computed fields and grading with $switch',
      level: 'beginner',
      language: 'javascript',
      filename: 'grading.mongosh.js',
      code: `db.results.insertMany([
  { name: 'Asha', batch: 'B101', scores: [88, 94] }, { name: 'Ravi', batch: 'B101', scores: [60, 68] },
  { name: 'Meera', batch: 'B102', scores: [80, 76] }, { name: 'Kiran', batch: 'B102', scores: [40, 50] },
])
db.results.aggregate([
  { $addFields: { avg: { $avg: '$scores' }, first: { $arrayElemAt: ['$scores', 0] } } },
  { $addFields: { grade: { $switch: {
      branches: [
        { case: { $gte: ['$avg', 85] }, then: 'A' },
        { case: { $gte: ['$avg', 70] }, then: 'B' },
        { case: { $gte: ['$avg', 50] }, then: 'C' },
      ],
      default: 'F',
  } } } },
  { $project: { _id: 0, name: 1, avg: 1, first: 1, grade: 1 } },
  { $sort: { avg: -1 } },
])`,
      output: `[ { name: 'Asha', avg: 91, first: 88, grade: 'A' }, { name: 'Meera', avg: 78, first: 80, grade: 'B' }, { name: 'Ravi', avg: 64, first: 60, grade: 'C' }, { name: 'Kiran', avg: 45, first: 40, grade: 'F' } ]`,
      steps: [
        'Only the aggregation result is shown, on one line; the insert acknowledgement is omitted.',
        '`$avg` on an array field averages its elements, and `$arrayElemAt` with index 0 picks the first test score.',
        '`$switch` checks the branches in order and uses the first that matches, so 78 becomes B, not C.',
      ],
    },
    {
      title: 'Facets and windows in plain JavaScript',
      level: 'intermediate',
      language: 'javascript',
      filename: 'facets-windows.js',
      code: `const scores = [
  { name: 'Asha', batch: 'B101', score: 91 }, { name: 'Ravi', batch: 'B101', score: 64 },
  { name: 'Meera', batch: 'B102', score: 78 }, { name: 'Kiran', batch: 'B102', score: 45 },
  { name: 'Dev', batch: 'B101', score: 82 },
];
const grade = (s) => (s >= 85 ? 'A' : s >= 70 ? 'B' : s >= 50 ? 'C' : 'F');
const withGrade = scores.map((d) => ({ ...d, grade: grade(d.score) }));

const facet = {
  byGrade: Object.entries(withGrade.reduce((acc, d) => ({ ...acc, [d.grade]: (acc[d.grade] ?? 0) + 1 }), {})),
  top: withGrade.toSorted((a, b) => b.score - a.score).slice(0, 2).map((d) => d.name),
  stats: { count: withGrade.length, avg: withGrade.reduce((s, d) => s + d.score, 0) / withGrade.length },
};
console.log(JSON.stringify(facet));

for (const batch of ['B101', 'B102']) {
  const rows = withGrade.filter((d) => d.batch === batch).toSorted((a, b) => b.score - a.score);
  let running = 0;
  rows.forEach((d, i) => {
    running += d.score;
    console.log(\`\${batch} #\${i + 1} \${d.name} \${d.score} running \${running}\`);
  });
}`,
      output: `{"byGrade":[["A",1],["C",1],["B",2],["F",1]],"top":["Asha","Dev"],"stats":{"count":5,"avg":72}}
B101 #1 Asha 91 running 91
B101 #2 Dev 82 running 173
B101 #3 Ravi 64 running 237
B102 #1 Meera 78 running 78
B102 #2 Kiran 45 running 123`,
      runnable: true,
      steps: [
        '`grade` plays the role of `$switch`, and the spread in `map` is `$addFields`.',
        'The `facet` object holds three independent computations over the same input, which is what `$facet` returns as one document.',
        'The loop is a window: partition by batch, sort by score, then a rank and a running sum, like `$setWindowFields` with `$rank` and `$sum` over `[\'unbounded\', \'current\']`. `toSorted` needs Node.js 20 or later.',
      ],
    },
    {
      title: '$facet dashboard and running totals',
      level: 'advanced',
      language: 'javascript',
      filename: 'dashboard.mongosh.js',
      code: `db.payments.aggregate([
  { $match: { status: 'paid' } },
  { $facet: {
      byMode: [{ $group: { _id: '$mode', total: { $sum: '$amount' } } }, { $sort: { _id: 1 } }],
      summary: [{ $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }, { $project: { _id: 0 } }],
  } },
])
db.payments.aggregate([
  { $match: { status: 'paid' } },
  { $setWindowFields: {
      partitionBy: '$batch', sortBy: { paidAt: 1 },
      output: { running: { $sum: '$amount', window: { documents: ['unbounded', 'current'] } } },
  } },
  { $sort: { batch: 1, paidAt: 1 } },
  { $project: { batch: 1, amount: 1, running: 1 } },
])`,
      output: `[ { byMode: [ { _id: 'card', total: 4000 }, { _id: 'cash', total: 3000 }, { _id: 'upi', total: 15000 } ], summary: [ { total: 22000, count: 5 } ] } ]
[ { _id: 1, batch: 'B101', amount: 5000, running: 5000 }, { _id: 2, batch: 'B101', amount: 3000, running: 8000 }, { _id: 3, batch: 'B101', amount: 4000, running: 12000 }, { _id: 4, batch: 'B102', amount: 4000, running: 4000 }, { _id: 5, batch: 'B102', amount: 6000, running: 10000 } ]`,
      steps: [
        'Both pipelines use the payments collection from the Aggregation Pipeline lesson; each result is printed on one line.',
        '`$facet` returns a single document whose fields are the outputs of the sub-pipelines, so a dashboard needs one query instead of two.',
        'The window restarts for each batch: B101\'s running total reaches 12000 and B102\'s starts again at 4000.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Putting $facet before $match', note: 'Every facet processes the whole collection; match first.' },
    { code: 'Window functions without sortBy', note: 'Running totals and ranks become meaningless; always sort.' },
    { code: 'Recomputing a heavy dashboard on every page view', note: 'Precompute with $merge on a schedule.' },
  ],
  realWorld: [
    'TUC\'s planned admin dashboard would use one $facet pipeline to return learners per domain, quiz score averages and recent activity in a single request.',
  ],
  mistakes: [
    { mistake: 'Expecting $facet sub-pipelines to use indexes.', fix: 'Only stages before $facet can.' },
    { mistake: 'Confusing $rank and $denseRank.', fix: '$rank leaves gaps after ties; $denseRank does not.' },
  ],
  bestPractices: [
    'Filter before $facet.',
    'Give $setWindowFields an explicit sortBy.',
    'Precompute expensive dashboards with $merge.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between $addFields and $project?', answer: '$addFields adds or overwrites fields while keeping all others, whereas $project outputs only the fields you include or compute, removing the rest.' },
    { level: 'beginner', question: 'What does $facet do and what are its limits?', answer: 'It runs several sub-pipelines on the same input and returns one document with an array per facet; the output must fit in 16 MB and sub-pipelines cannot use indexes.' },
    { level: 'intermediate', question: 'What is $setWindowFields used for?', answer: 'Computing values across related documents without collapsing them, such as ranks, running totals and moving averages, using partitionBy, sortBy and a window definition.' },
    { level: 'intermediate', question: 'When would you use $switch instead of $cond?', answer: 'When there are more than two outcomes, such as converting a score into several grades; $switch evaluates case branches in order and falls back to default.' },
    { level: 'advanced', question: 'How do you return the last element of an array in an aggregation?', answer: 'Use $arrayElemAt with index -1, or the $last array operator, which avoids unwinding and works directly on the array field.' },
    { level: 'scenario', question: 'An admin dashboard runs five aggregations per page load and is slow. How would you improve it?', answer: 'Combine them into one $facet after a shared indexed $match, or precompute the figures periodically with $merge into a summary collection and read that instead.' },
    { level: 'production', question: 'A leaderboard shows rank 3 after two students tie for rank 1, and product wants 2. What do you change?', answer: 'Replace $rank with $denseRank in $setWindowFields, because $rank leaves gaps after ties while $denseRank assigns consecutive ranks.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Grades', task: 'Add averages, first scores and letter grades with $switch.', expected: 'Grades correct at boundaries.' },
    { level: 'intermediate', title: 'Dashboard', task: 'Return payment totals by mode and overall summary using $facet.', expected: 'One query result.' },
    { level: 'advanced', title: 'Window', task: 'Compute running totals per batch with $setWindowFields.', expected: 'Running totals verified.' },
  ],
  quiz: [
    { question: 'Which stage keeps all existing fields?', options: ['$project', '$addFields', '$group'], answer: 1, explanation: '$addFields only adds.' },
    { question: 'What does $facet return?', options: ['Many documents', 'One document with an array per facet', 'A cursor per facet'], answer: 1, explanation: 'One combined document.' },
    { question: 'Which ranking leaves no gaps after ties?', options: ['$rank', '$denseRank', '$documentNumber'], answer: 1, explanation: 'Dense rank is consecutive.' },
  ],
  diagrams: [],
};
