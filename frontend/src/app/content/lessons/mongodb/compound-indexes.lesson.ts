import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'compound-indexes',
  title: 'Compound Indexes',
  level: 'intermediate',
  minutes: 14,
  summary: 'Compound indexes in MongoDB 8.0: indexes on several fields, why key order matters, the index prefix rule, choosing order with the Equality–Sort–Range (ESR) guideline, sort direction rules, and covered queries that are answered from the index alone.',

  definition: [
    'A compound index stores keys made of several fields in a fixed order, for example `{ status: 1, createdAt: -1 }`, sorted first by the first field and then by each following field within equal values.',
  ],
  why: [
    'Real queries filter on several fields and sort at the same time; the right compound index serves them all with one index scan, while the wrong field order still scans many keys or sorts in memory.',
  ],
  internals: [
    'Prefix rule: an index on `{ a: 1, b: 1, c: 1 }` supports queries on `a`, on `a` and `b`, and on `a`, `b` and `c`, but not efficiently on `b` or `c` alone.',
    'The order of fields inside the query filter does not matter; the order of fields in the index does.',
    'ESR: put fields tested for Equality first, then fields used to Sort, then fields used in Range conditions such as `$gt`, `$lt` or `$in` with many values.',
    'Sort direction: `{ a: 1, b: -1 }` supports sorts `{ a: 1, b: -1 }` and its exact reverse `{ a: -1, b: 1 }`, but not `{ a: 1, b: 1 }`.',
    'A covered query filters and projects only indexed fields and excludes `_id`, so explain shows PROJECTION_COVERED with `totalDocsExamined: 0`.',
    'One compound index often replaces several single-field indexes; an index on `{ a: 1 }` is redundant if `{ a: 1, b: 1 }` exists.',
  ],
  syntax: [
    {
      title: 'Compound indexes',
      level: 'beginner',
      language: 'javascript',
      code: `db.orders.createIndex({ status: 1, createdAt: -1 })
// usable prefixes: { status }  and  { status, createdAt }
db.orders.find({ status: 'paid' }).sort({ createdAt: -1 })     // uses the index
db.orders.find({ createdAt: { $gt: d } })                       // not a prefix: cannot seek`,
    },
  ],
  examples: [
    {
      title: 'Prefix rule in explain output',
      level: 'beginner',
      language: 'javascript',
      filename: 'prefix.mongosh.js',
      code: `db.orders.createIndex({ status: 1, createdAt: -1, amount: 1 })
const plan = (q) => db.orders.find(q).explain().queryPlanner.winningPlan
plan({ status: 'paid' }).inputStage.stage
plan({ createdAt: { $gte: ISODate('2026-01-01') }, status: 'paid' }).inputStage.stage
plan({ amount: { $gt: 1000 } }).stage`,
      output: `status_1_createdAt_-1_amount_1
IXSCAN
IXSCAN
COLLSCAN`,
      steps: [
        '`status` alone is a prefix of the index, so it is used.',
        'The second filter lists `createdAt` first, but the filter\'s field order is irrelevant: it contains `status` and `createdAt`, a prefix.',
        '`amount` alone is not a prefix, so the planner falls back to a collection scan (unless another index fits).',
      ],
    },
    {
      title: 'Applying ESR and checking which queries can seek an index',
      level: 'intermediate',
      language: 'javascript',
      filename: 'esr.js',
      code: `function esrIndex({ equality = [], sort = {}, range = [] }) {
  const key = {};
  for (const f of equality) key[f] = 1;
  for (const [f, dir] of Object.entries(sort)) if (!(f in key)) key[f] = dir;
  for (const f of range) if (!(f in key)) key[f] = 1;
  return key;
}

// query: { status: 'paid', amount: { $gte: 500 } } sorted by { createdAt: -1 }
console.log(esrIndex({ equality: ['status'], sort: { createdAt: -1 }, range: ['amount'] }));

function canSeek(indexFields, queryFields) {
  const prefix = indexFields.slice(0, queryFields.length);
  return queryFields.every((f) => prefix.includes(f));
}

const idx = ['status', 'createdAt', 'amount'];
for (const q of [['status'], ['status', 'createdAt'], ['createdAt', 'status'], ['createdAt'], ['amount']]) {
  console.log(q.join('+').padEnd(18), canSeek(idx, q) ? 'prefix: index usable' : 'not a prefix: cannot seek');
}`,
      output: `{ status: 1, createdAt: -1, amount: 1 }
status             prefix: index usable
status+createdAt   prefix: index usable
createdAt+status   prefix: index usable
createdAt          not a prefix: cannot seek
amount             not a prefix: cannot seek`,
      runnable: true,
      steps: [
        'With the equality field first, all `paid` orders are adjacent in the index and already ordered by `createdAt`, so no in-memory sort is needed; the range on `amount` is then checked on those keys.',
        'Putting `amount` before `createdAt` would make MongoDB collect every matching amount and sort them in memory.',
        '`canSeek` is a simplified model of the prefix rule; the real planner can sometimes still scan a full index, which explain will show.',
      ],
    },
    {
      title: 'Sort direction and a covered query',
      level: 'advanced',
      language: 'javascript',
      filename: 'covered.mongosh.js',
      code: `db.orders.createIndex({ status: 1, createdAt: -1 })
const top = (s) => db.orders.find({ status: 'paid' }).sort(s).explain().queryPlanner.winningPlan
top({ createdAt: -1 }).stage
top({ createdAt: 1 }).stage
top({ status: 1, createdAt: 1 }).stage
const c = db.orders.find({ status: 'paid' }, { _id: 0, status: 1, createdAt: 1 }).explain('executionStats')
c.queryPlanner.winningPlan.stage + ' docsExamined=' + c.executionStats.totalDocsExamined`,
      output: `status_1_createdAt_-1
FETCH
FETCH
SORT
PROJECTION_COVERED docsExamined=0`,
      steps: [
        'With `status` fixed by equality, both `createdAt: -1` and `createdAt: 1` are served by walking the index forwards or backwards.',
        'An explicit `{ status: 1, createdAt: 1 }` sort is neither the index order nor its exact reverse, so a blocking SORT stage appears.',
        'The covered query projects only indexed fields and excludes `_id`, so MongoDB never reads the documents.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Indexing { createdAt: 1, status: 1 } for status-filtered, date-sorted queries', note: 'Status matches are scattered; put the equality field first.' },
    { code: 'Keeping { a: 1 } next to { a: 1, b: 1 }', note: 'Redundant index costs writes; drop the prefix index.' },
    { code: 'Forgetting _id: 0 in a supposed covered query', note: 'Documents are fetched; exclude _id or include it in the index.' },
  ],
  realWorld: [
    'TUC\'s progress collection uses `{ userId: 1, domainId: 1, updatedAt: -1 }`, which serves "all my progress", "my progress in one domain" and "most recently updated first" with one index.',
  ],
  mistakes: [
    { mistake: 'Thinking filter field order must match index order.', fix: 'Only the index order matters.' },
    { mistake: 'Expecting { a: 1, b: -1 } to serve sort { a: 1, b: 1 }.', fix: 'Only the same or exactly reversed directions work.' },
  ],
  bestPractices: [
    'Design compound indexes from real query shapes.',
    'Follow ESR and verify with explain.',
    'Drop indexes that are prefixes of other indexes.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a compound index?', answer: 'An index on several fields in a defined order, where keys are sorted by the first field and then by each later field within equal values of the earlier ones.' },
    { level: 'beginner', question: 'What is the index prefix rule?', answer: 'A compound index can serve queries on its leading fields: an index on a, b, c supports a, a+b and a+b+c, but not b or c on their own.' },
    { level: 'intermediate', question: 'Explain the ESR rule.', answer: 'When ordering compound index fields, put equality-matched fields first, then the fields used for sorting, then fields used in range filters, so results come out sorted and ranges scan few keys.' },
    { level: 'intermediate', question: 'When does sort direction matter in a compound index?', answer: 'When sorting on several fields: the sort must match the index directions or their exact inverse, so `{ a: 1, b: -1 }` cannot serve `{ a: 1, b: 1 }`.' },
    { level: 'advanced', question: 'What is a covered query and how do you see one in explain?', answer: 'A query whose filter and projection use only indexed fields, excluding `_id`, so the index answers it alone; explain shows PROJECTION_COVERED and zero documents examined.' },
    { level: 'scenario', question: 'A dashboard query filters by tenantId, a date range and sorts by score. Which index would you create?', answer: 'Following ESR, `{ tenantId: 1, score: -1, createdAt: 1 }`, then confirm with explain that there is no SORT stage and keys examined stay close to the results returned.' },
    { level: 'production', question: 'A collection has indexes on { userId: 1 }, { userId: 1, createdAt: -1 } and { createdAt: -1 }. Which would you review?', answer: 'The `{ userId: 1 }` index is a prefix of the compound one and is redundant; keep `{ createdAt: -1 }` only if queries sort by date without a userId filter.' },
  ],
  assignments: [
    { level: 'beginner', title: 'ESR', task: 'Design indexes for five query shapes using ESR.', expected: 'Explain confirms no SORT stages.' },
    { level: 'intermediate', title: 'Covered', task: 'Turn a list query into a covered query.', expected: 'docsExamined is 0.' },
    { level: 'advanced', title: 'Cleanup', task: 'Find redundant prefix indexes in a sample schema.', expected: 'Drop list justified.' },
  ],
  quiz: [
    { question: 'Which query can use { a: 1, b: 1, c: 1 }?', options: ['{ b: 1 }', '{ a: 1, b: 2 }', '{ c: 3 }'], answer: 1, explanation: 'A compound index serves queries on a prefix of its fields, and `{ a, b }` is a prefix of `{ a, b, c }`.' },
    { question: 'In ESR, which fields come first?', options: ['Range', 'Equality', 'Sort'], answer: 1, explanation: 'Equality fields lead.' },
    { question: 'What shows a covered query in explain?', options: ['COLLSCAN', 'PROJECTION_COVERED with 0 docs examined', 'SORT'], answer: 1, explanation: 'The index answers alone.' },
  ],
  diagrams: [],
};
