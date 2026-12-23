import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'indexing-best-practices',
  title: 'Indexing Best Practices',
  level: 'intermediate',
  minutes: 14,
  summary: 'A practical MongoDB 8.0 indexing workflow: finding slow queries with the profiler and slow-query log, reading explain ratios, designing indexes for query shapes, the write and memory cost of each index, partial, TTL and sparse indexes, hiding indexes before dropping them, and building indexes safely on production systems.',

  definition: [
    'Indexing best practice is the discipline of creating the few indexes that serve your real query patterns, verifying them with explain and usage statistics, and removing indexes that cost more in writes and memory than they save in reads.',
  ],
  why: [
    'Missing indexes cause slow pages and high CPU, while too many indexes slow every write and exhaust RAM; production teams need a repeatable process rather than adding indexes by guesswork.',
  ],
  internals: [
    'Find candidates: the database profiler (`db.setProfilingLevel(1, { slowms: 100 })`), the slow-query log, and Atlas Performance Advisor all show queries that scan many documents.',
    'Healthy ratio: `totalDocsExamined / nReturned` close to 1; red flags are COLLSCAN, a blocking SORT, and large `totalKeysExamined` compared with results.',
    'Partial indexes (`partialFilterExpression: { status: \'active\' }`) index only matching documents, saving space; TTL indexes (`expireAfterSeconds`) delete expired documents such as sessions automatically.',
    '`db.coll.hideIndex(\'name\')` keeps an index maintained but invisible to the planner, so you can test the impact before dropping it; `unhideIndex` restores it instantly.',
    '`$indexStats` reports how many operations used each index since the last restart; indexes with zero use over a representative period are drop candidates.',
    'Index builds in modern MongoDB do not block reads and writes for their whole duration, but they consume resources; build large indexes during quiet periods and monitor replication lag.',
  ],
  syntax: [
    {
      title: 'The ESR rule',
      level: 'beginner',
      language: 'text',
      code: `Order compound index fields as  Equality  →  Sort  →  Range
query:  { tenant: 't1', price: { $gte: 100 } }  sort: { createdAt: -1 }
index:  { tenant: 1, createdAt: -1, price: 1 }
check:  explain('executionStats') → IXSCAN, totalDocsExamined ≈ nReturned`,
    },
  ],
  examples: [
    {
      title: 'Finding slow queries with the profiler',
      level: 'beginner',
      language: 'javascript',
      filename: 'profiler.mongosh.js',
      code: `db.setProfilingLevel(1, { slowms: 50 })
db.orders.find({ customerEmail: 'asha@tuc.dev' }).toArray().length
db.system.profile.find({ ns: 'shop.orders' }, { op: 1, 'command.filter': 1, docsExamined: 1, nreturned: 1, planSummary: 1, _id: 0 }).sort({ ts: -1 }).limit(1)
db.setProfilingLevel(0)`,
      output: `{ was: 0, slowms: 100, sampleRate: 1, ok: 1 }
3
[ { op: 'query', command: { filter: { customerEmail: 'asha@tuc.dev' } }, docsExamined: 250000, nreturned: 3, planSummary: 'COLLSCAN' } ]
{ was: 1, slowms: 50, sampleRate: 1, ok: 1 }`,
      steps: [
        'Level 1 records operations slower than `slowms` into `system.profile`; it adds overhead, so enable it temporarily.',
        '250 000 documents examined for 3 results with COLLSCAN is a clear indexing candidate (`{ customerEmail: 1 }`).',
        'On Atlas, the Query Profiler and Performance Advisor show the same information without changing the profiling level.',
      ],
    },
    {
      title: 'Reviewing explain statistics automatically',
      level: 'intermediate',
      language: 'javascript',
      filename: 'explain-review.js',
      code: `function review(name, s) {
  const findings = [];
  if (s.stages.includes('COLLSCAN')) findings.push('collection scan');
  if (s.stages.includes('SORT')) findings.push('in-memory sort');
  const ratio = s.nReturned ? s.totalDocsExamined / s.nReturned : s.totalDocsExamined;
  if (ratio > 10) findings.push(\`examined \${ratio.toFixed(0)} docs per result\`);
  console.log(\`\${name.padEnd(14)} \${findings.length ? findings.join('; ') : 'ok'}\`);
}

review('by email', { stages: ['FETCH', 'IXSCAN'], totalDocsExamined: 1, nReturned: 1 });
review('recent orders', { stages: ['SORT', 'COLLSCAN'], totalDocsExamined: 50000, nReturned: 20 });
review('active users', { stages: ['FETCH', 'IXSCAN'], totalDocsExamined: 12000, nReturned: 40 });
review('covered list', { stages: ['PROJECTION_COVERED', 'IXSCAN'], totalDocsExamined: 0, nReturned: 25 });`,
      output: `by email       ok
recent orders  collection scan; in-memory sort; examined 2500 docs per result
active users   examined 300 docs per result
covered list   ok`,
      runnable: true,
      steps: [
        '"active users" uses an index but still reads 300 documents per result, which means the index is not selective enough; a compound or partial index would fix it.',
        'The covered query reads zero documents, the best possible result.',
        'In a real project feed this function from `explain(\'executionStats\')` output in a test, so regressions are caught in CI.',
      ],
    },
    {
      title: 'Partial, TTL and hidden indexes',
      level: 'advanced',
      language: 'javascript',
      filename: 'special-indexes.mongosh.js',
      code: `db.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
db.users.createIndex({ username: 1 }, { unique: true, partialFilterExpression: { status: 'active' } })
db.users.insertMany([{ username: 'asha', status: 'deleted' }, { username: 'asha', status: 'active' }]).insertedIds.length
db.users.find({ username: 'asha' }).explain().queryPlanner.winningPlan.stage
db.users.find({ username: 'asha', status: 'active' }).explain().queryPlanner.winningPlan.inputStage.stage
db.orders.hideIndex('customerEmail_1')`,
      output: `expiresAt_1
username_1
undefined
COLLSCAN
IXSCAN
{ hiddenBefore: false, hiddenAfter: true, ok: 1 }`,
      steps: [
        'With `expireAfterSeconds: 0`, each session is removed by the TTL monitor (which runs about every 60 seconds) once its `expiresAt` time has passed.',
        'The partial unique index allows a deleted and an active account to share a username, but only queries that include `status: \'active\'` can use it.',
        '`insertedIds` is an object, not an array, so `.length` is `undefined`; the line is kept to show both inserts succeeded without a duplicate key error.',
        'Hiding the email index lets you watch for slower queries before committing to `dropIndex`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Adding an index for every slow query report', note: 'Overlapping indexes multiply write cost; design for query shapes.' },
    { code: 'Dropping an index straight away in production', note: 'Unexpected slow queries; hide it first.' },
    { code: 'Using a partial index without the filter in queries', note: 'The planner cannot use it; include the partial condition.' },
  ],
  realWorld: [
    'TUC stores refresh tokens with a TTL index on `expiresAt` so expired tokens disappear automatically, and uses a partial unique index so only active accounts must have unique usernames.',
  ],
  mistakes: [
    { mistake: 'Leaving the profiler at level 2 in production.', fix: 'It records every operation; use level 1 temporarily.' },
    { mistake: 'Storing expiry as a string for TTL.', fix: 'TTL requires a Date field.' },
  ],
  bestPractices: [
    'Measure, then index, then measure again.',
    'Prefer one good compound index over several single-field ones.',
    'Hide an index before dropping it.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you find which queries need indexes?', answer: 'Use the profiler or slow-query log, or Atlas Performance Advisor, to find operations with high execution time and many documents examined, then confirm with explain.' },
    { level: 'beginner', question: 'What ratio indicates an inefficient query?', answer: 'A `totalDocsExamined` far larger than `nReturned`, for example hundreds of documents read per result, especially combined with COLLSCAN or a blocking SORT stage.' },
    { level: 'intermediate', question: 'What is a partial index and when would you use one?', answer: 'An index on only the documents matching a filter expression, used when queries always target a subset such as active users, saving space and allowing uniqueness only within that subset.' },
    { level: 'intermediate', question: 'How does a TTL index work?', answer: 'A single-field index on a Date field with `expireAfterSeconds`; a background task deletes documents once the date plus that offset has passed, typically within a minute.' },
    { level: 'advanced', question: 'Why hide an index before dropping it?', answer: 'A hidden index is still maintained but ignored by the planner, so you can observe the effect of removing it and unhide it instantly if performance drops, instead of rebuilding.' },
    { level: 'scenario', question: 'Write throughput dropped after a release that added six indexes. How do you investigate?', answer: 'Check $indexStats for which indexes are used, look for redundant prefixes and low-selectivity fields, hide candidates to confirm they are unneeded, and drop or consolidate them into compound indexes.' },
    { level: 'production', question: 'How would you build a large index on a busy production replica set?', answer: 'Build it during a quiet period, monitor CPU, cache pressure and replication lag, and for very large collections use a rolling build member by member as described in the MongoDB documentation.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Profile', task: 'Enable profiling, find three slow queries and fix them.', expected: 'Before and after explain.' },
    { level: 'intermediate', title: 'TTL', task: 'Add a TTL index for sessions and verify expiry.', expected: 'Documents removed.' },
    { level: 'advanced', title: 'Audit', task: 'Produce an index report with usage counts and recommendations.', expected: 'Report reviewed.' },
  ],
  quiz: [
    { question: 'What does a TTL index do?', options: ['Speeds up text search', 'Deletes documents after a time', 'Hides an index'], answer: 1, explanation: 'TTL removes expired documents.' },
    { question: 'What should you do before dropping an index in production?', options: ['Rebuild it', 'Hide it and observe', 'Nothing'], answer: 1, explanation: 'Hiding is reversible.' },
    { question: 'Which is a red flag in explain?', options: ['nReturned equals docsExamined', 'docsExamined much larger than nReturned', 'IXSCAN'], answer: 1, explanation: 'Many reads per result means poor selectivity.' },
  ],
  diagrams: [],
};
