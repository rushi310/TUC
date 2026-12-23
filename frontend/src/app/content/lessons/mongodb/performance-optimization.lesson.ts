import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'performance-optimization',
  title: 'MongoDB Performance Optimization',
  level: 'advanced',
  minutes: 16,
  summary: 'Making MongoDB 8.0 applications fast: finding slow operations with the database profiler and slow query log, reading explain plans for COLLSCAN and examined-to-returned ratios, fixing index usage, adjusting schemas for read patterns, projections and lean queries in Mongoose, and sizing the Node.js driver\'s connection pool.',

  definition: [
    'MongoDB performance optimization is the measured process of finding slow or resource-heavy operations, determining why they are slow from profiler data and explain plans, and fixing them with indexes, query and schema changes, and configuration.',
  ],
  why: [
    'Most slow MongoDB applications suffer from a few unindexed queries, over-fetching or chatty data access; fixing them based on measurements beats guessing and avoids premature sharding.',
  ],
  internals: [
    'Profiler: `db.setProfilingLevel(1, { slowms: 100 })` records operations slower than 100 ms in `system.profile`; level 0 still logs slow operations to the server log; Atlas offers the Query Profiler and Performance Advisor.',
    'Explain: compare `totalDocsExamined` and `totalKeysExamined` to `nReturned`; a COLLSCAN or a high ratio means a missing or unselective index; a SORT stage means the index does not cover the sort.',
    'Index usage: `db.collection.aggregate([{ $indexStats: {} }])` shows unused indexes to drop; follow the ESR rule (Equality, Sort, Range) for compound indexes.',
    'Schema and queries: project only needed fields, use `.lean()` in Mongoose for read-only queries, avoid unbounded arrays, precompute summaries, and batch queries instead of N+1 loops.',
    'Connection pooling: the Node.js driver keeps a pool per server (maxPoolSize default 100); create one client per process, reuse it, and never connect per request.',
  ],
  syntax: [
    {
      title: 'Diagnosing a slow query',
      level: 'beginner',
      language: 'javascript',
      code: `db.orders.find({ status: 'paid' }).sort({ createdAt: -1 }).explain('executionStats')
//   winningPlan.stage: IXSCAN (good) or COLLSCAN (full scan)
//   totalDocsExamined vs nReturned: should be close
db.setProfilingLevel(1, { slowms: 100 })
db.system.profile.find().sort({ ts: -1 }).limit(5)
await Order.find(filter).select('total status').lean()     // Mongoose: less work per document`,
    },
  ],
  examples: [
    {
      title: 'Profiling slow operations',
      level: 'beginner',
      language: 'javascript',
      filename: 'profiler.mongosh.js',
      code: `db.setProfilingLevel(1, { slowms: 100 })
db.payments.find({ mode: 'upi', amount: { $gt: 1000 } }).toArray().length
db.system.profile.find({}, { op: 1, ns: 1, millis: 1, planSummary: 1, docsExamined: 1, nreturned: 1 }).sort({ ts: -1 }).limit(1)`,
      output: `{ was: 0, slowms: 100, sampleRate: 1, ok: 1 }
3
[ { op: 'query', ns: 'tuc.payments', nreturned: 3, docsExamined: 200006, millis: 137, planSummary: 'COLLSCAN' } ]`,
      steps: [
        'The output assumes the payments collection has grown to about 200,000 documents with no index on mode; timings vary by machine.',
        '`docsExamined: 200006` for three results and `COLLSCAN` show that the query scanned the whole collection.',
        'Turn profiling back to level 0 after the investigation, because profiling every slow operation adds overhead.',
      ],
    },
    {
      title: 'Triage a profiler dump',
      level: 'intermediate',
      language: 'javascript',
      filename: 'triage.js',
      code: `const profile = [
  { ns: 'tuc.payments', millis: 420, docsExamined: 50000, nreturned: 20, planSummary: 'COLLSCAN' },
  { ns: 'tuc.students', millis: 3, docsExamined: 1, nreturned: 1, planSummary: 'IXSCAN { email: 1 }' },
  { ns: 'tuc.payments', millis: 950, docsExamined: 120000, nreturned: 12, planSummary: 'COLLSCAN' },
  { ns: 'tuc.progress', millis: 140, docsExamined: 900, nreturned: 300, planSummary: 'IXSCAN { userId: 1 }' },
];
const slowMs = 100;
const slow = profile.filter((e) => e.millis >= slowMs).toSorted((a, b) => b.millis - a.millis);
for (const p of slow) {
  const ratio = Math.round(p.docsExamined / Math.max(p.nreturned, 1));
  let advice = 'check result size or projection';
  if (p.planSummary === 'COLLSCAN') advice = 'add an index';
  else if (ratio > 10) advice = 'index is not selective';
  console.log(\`\${p.ns.padEnd(13)} \${String(p.millis).padStart(4)}ms ratio \${ratio} -> \${advice}\`);
}
console.log(\`\${profile.length - slow.length} fast operation ignored\`);`,
      output: `tuc.payments   950ms ratio 10000 -> add an index
tuc.payments   420ms ratio 2500 -> add an index
tuc.progress   140ms ratio 3 -> check result size or projection
1 fast operation ignored`,
      runnable: true,
      steps: [
        'Sorting by duration puts the most expensive operations first, which is where fixes pay off most.',
        'A ratio of examined to returned documents far above 1 points to a missing or poor index; progress uses an index and examines only three documents per result, so its time is better spent returning fewer or smaller documents.',
        'In practice, weigh duration by how often a query runs: a 50 ms query called 10,000 times a minute matters more than one nightly report.',
      ],
    },
    {
      title: 'Fixing a slow endpoint in Mongoose',
      level: 'advanced',
      language: 'javascript',
      filename: 'payments.repository.js',
      code: `const mongoose = require('mongoose');
const paymentSchema = new mongoose.Schema({
  studentId: String, batch: String, amount: Number, mode: String, status: String, paidAt: Date, screenshotUrl: String,
});
paymentSchema.index({ batch: 1, status: 1, paidAt: -1 });
const Payment = mongoose.model('Payment', paymentSchema);

async function recentBatchPayments(batch, limit = 20) {
  return Payment.find({ batch, status: 'paid' })
    .sort({ paidAt: -1 })
    .limit(limit)
    .select({ studentId: 1, amount: 1, paidAt: 1 })
    .lean();
}

mongoose.connect(process.env.MONGODB_URI, { maxPoolSize: 20 }).then(async () => {
  await Payment.syncIndexes();
  const plan = await Payment.find({ batch: 'B101', status: 'paid' }).sort({ paidAt: -1 }).limit(20).explain('executionStats');
  console.log(plan.executionStats.totalDocsExamined, plan.executionStats.nReturned);
  console.log((await recentBatchPayments('B101')).length);
});`,
      output: `20 20
20`,
      steps: [
        'This assumes a payments collection with many B101 payments; the explain numbers show the index let MongoDB examine exactly the 20 documents it returned.',
        'The compound index follows ESR: equality fields batch and status first, then the sort field paidAt, so documents come back already in order with no in-memory SORT stage and the limit stops early.',
        '`.select` and `.lean()` skip the large screenshotUrl field and Mongoose document hydration, and the explicit maxPoolSize sizes the single shared connection pool.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Optimising without measurements', note: 'Fix the queries the profiler shows are slow.' },
    { code: 'Adding indexes for every field', note: 'Slows writes and wastes memory; drop unused ones.' },
    { code: 'Connecting to MongoDB inside each request', note: 'Exhausts connections; reuse one pool.' },
  ],
  realWorld: [
    'TUC\'s planned backend indexes { userId: 1, updatedAt: -1 } for progress and notes and uses lean, projected queries, so dashboard requests read only the current learner\'s records through an index.',
  ],
  mistakes: [
    { mistake: 'Ignoring docsExamined in explain.', fix: 'Compare it with nReturned.' },
    { mistake: 'Returning full documents for list views.', fix: 'Project only needed fields.' },
  ],
  bestPractices: [
    'Measure before optimising.',
    'Fix the slowest frequent queries first.',
    'Reuse one connection pool per process.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you find slow queries in MongoDB?', answer: 'Enable the profiler with a slowms threshold or read the slow query log, and on Atlas use the Query Profiler and Performance Advisor, then inspect the worst operations with explain.' },
    { level: 'beginner', question: 'What does a high ratio of docsExamined to nReturned indicate?', answer: 'The query reads many documents it does not return, usually because an index is missing or not selective enough for the filter.' },
    { level: 'intermediate', question: 'How do you find and remove unused indexes?', answer: 'Run the $indexStats aggregation to see access counts per index over time, then drop indexes with no or negligible use after confirming no rare critical query needs them.' },
    { level: 'intermediate', question: 'Why use lean() in Mongoose for read endpoints?', answer: 'It returns plain objects instead of hydrated documents, skipping change tracking, getters and virtuals, which reduces CPU and memory for read-only API responses.' },
    { level: 'advanced', question: 'How should a Node.js application manage MongoDB connections?', answer: 'Create one MongoClient or Mongoose connection per process at startup, reuse its pool for all requests, and tune maxPoolSize to the workload and server limits.' },
    { level: 'scenario', question: 'An endpoint listing a batch\'s latest payments takes 2 seconds and explain shows a SORT stage. How do you fix it?', answer: 'Create a compound index matching the filter and sort, like { batch: 1, status: 1, paidAt: -1 }, so results come in index order and the limit stops early.' },
    { level: 'production', question: 'CPU on the database is high, yet no single query is slow. What would you look for?', answer: 'Very frequent cheap queries such as N+1 loops or per-request connections, unindexed small scans run many times, and missing caching; batch or cache them.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Profile', task: 'Enable profiling, run queries and list the slowest operations.', expected: 'Findings recorded.' },
    { level: 'intermediate', title: 'Fix', task: 'Add an ESR index for a slow list endpoint and compare explain.', expected: 'Docs examined drop.' },
    { level: 'advanced', title: 'Pool', task: 'Refactor code that connects per request to one shared connection.', expected: 'Single pool used.' },
  ],
  quiz: [
    { question: 'What does COLLSCAN indicate?', options: ['Index use', 'A full collection scan', 'A sort'], answer: 1, explanation: 'COLLSCAN means no index was used and MongoDB read every document in the collection.' },
    { question: 'What does .lean() return?', options: ['Documents', 'Plain objects', 'Streams'], answer: 1, explanation: '`.lean()` skips hydration into Mongoose documents and returns plain JavaScript objects, which is faster.' },
    { question: 'How many MongoClients per process?', options: ['One per request', 'One shared', 'One per collection'], answer: 1, explanation: 'A MongoClient manages its own connection pool, so a process should create one and reuse it.' },
  ],
  diagrams: [],
};
