import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'sorting',
  title: 'Sorting',
  level: 'beginner',
  minutes: 10,
  summary: 'Sorting MongoDB 8.0 query results: ascending (1) and descending (-1) order, sorting on several fields, the comparison order across BSON types, collation for language-aware and case-insensitive sorting, using indexes to avoid in-memory sorts and their 100 MB limit, and validating user-supplied sort parameters.',

  definition: [
    'Sorting orders query results by one or more fields with `cursor.sort({ field: 1 | -1 })`, applied on the server before skip and limit, using an index when one matches or an in-memory sort otherwise.',
  ],
  why: [
    'Users expect newest, cheapest or highest-rated items first, and pagination only works if the order is deterministic; an unindexed sort on a large collection is one of the most common causes of slow queries.',
  ],
  internals: [
    '`sort({ price: 1 })` is ascending; `sort({ createdAt: -1 })` newest first; `sort({ category: 1, price: -1 })` sorts by category, then by price within each category.',
    'MongoDB applies sort, then skip, then limit, regardless of the order you chain them in mongosh.',
    'Mixed types compare by BSON type order: MinKey, Null, Numbers, Symbol/String, Object, Array, BinData, ObjectId, Boolean, Date, Timestamp, RegEx, MaxKey.',
    'Strings sort by binary comparison by default, so `Zebra` comes before `apple`; a collation such as `{ locale: \'en\', strength: 2 }` sorts case-insensitively.',
    'An index on the sort fields (in the same or exactly reversed direction) lets MongoDB return documents in order without an in-memory sort; blocking sorts that exceed 100 MB need `allowDiskUse`.',
    'Add a unique tie-breaker such as `_id` to the sort so equal values have a stable order between pages.',
  ],
  syntax: [
    {
      title: 'Sorting',
      level: 'beginner',
      language: 'javascript',
      code: `db.products.find().sort({ price: 1 })                 // ascending
db.products.find().sort({ price: -1 })                // descending
db.products.find().sort({ category: 1, price: -1, _id: 1 })   // priority order, _id breaks ties
db.products.find().collation({ locale: 'en', strength: 2 }).sort({ name: 1 })`,
    },
  ],
  examples: [
    {
      title: 'Single and multi-field sorting',
      level: 'beginner',
      language: 'javascript',
      filename: 'sort.mongosh.js',
      code: `db.products.insertMany([
  { name: 'Mouse', category: 'accessories', price: 699 },
  { name: 'Keyboard', category: 'accessories', price: 1499 },
  { name: 'Monitor', category: 'displays', price: 12999 },
  { name: 'Projector', category: 'displays', price: 24999 },
  { name: 'Cable', category: 'accessories', price: 199 },
])
db.products.find({}, { name: 1, price: 1, _id: 0 }).sort({ price: -1 }).limit(2)
db.products.find({}, { name: 1, category: 1, price: 1, _id: 0 }).sort({ category: 1, price: 1 })`,
      output: `[ { name: 'Projector', price: 24999 }, { name: 'Monitor', price: 12999 } ]
[
  { name: 'Cable', category: 'accessories', price: 199 },
  { name: 'Mouse', category: 'accessories', price: 699 },
  { name: 'Keyboard', category: 'accessories', price: 1499 },
  { name: 'Monitor', category: 'displays', price: 12999 },
  { name: 'Projector', category: 'displays', price: 24999 }
]`,
      steps: [
        'Only the final query results are shown; the acknowledgement documents printed by the insert and update calls are omitted.',
        '`sort({ price: -1 }).limit(2)` returns the two most expensive products: MongoDB sorts first, then limits.',
        'In the multi-field sort, `category` decides first and `price` only orders products within the same category.',
        'The field order in the sort document matters; `{ price: 1, category: 1 }` would give a completely different order.',
      ],
    },
    {
      title: 'Case-insensitive sorting with collation and checking for an in-memory sort',
      level: 'intermediate',
      language: 'javascript',
      filename: 'collation.mongosh.js',
      code: `db.tags.insertMany([{ name: 'zebra' }, { name: 'Apple' }, { name: 'apple' }, { name: 'Banana' }])
db.tags.find({}, { _id: 0 }).sort({ name: 1 })
db.tags.find({}, { _id: 0 }).sort({ name: 1 }).collation({ locale: 'en', strength: 2 })
db.tags.find().sort({ name: 1 }).explain('queryPlanner').queryPlanner.winningPlan.stage
db.tags.createIndex({ name: 1 })
db.tags.find().sort({ name: 1 }).explain('queryPlanner').queryPlanner.winningPlan.stage`,
      output: `[ { name: 'Apple' }, { name: 'Banana' }, { name: 'apple' }, { name: 'zebra' } ]
[ { name: 'Apple' }, { name: 'apple' }, { name: 'Banana' }, { name: 'zebra' } ]
SORT
name_1
FETCH`,
      steps: [
        'Only the final query results are shown; the acknowledgement documents printed by the insert and update calls are omitted.',
        'Binary comparison puts all uppercase letters before lowercase, so `Banana` sorts before `apple`.',
        'The collation with strength 2 ignores case; to use an index for this sort, the index must be created with the same collation.',
        'Before the index the winning plan has a blocking `SORT` stage; after it, a `FETCH` over an index scan returns documents already in order. (Depending on version the top stage may be reported under a nested `queryPlan`.)',
      ],
    },
    {
      title: 'Validating a sort parameter and adding a tie-breaker',
      level: 'advanced',
      language: 'javascript',
      filename: 'sort-param.js',
      code: `const SORTABLE = new Set(['price', 'rating', 'createdAt', 'name']);

function parseSort(param, fallback = '-createdAt') {
  const raw = typeof param === 'string' && param.trim() ? param : fallback;
  const sort = {};
  for (const part of raw.split(',')) {
    const desc = part.startsWith('-');
    const field = desc ? part.slice(1) : part;
    if (!SORTABLE.has(field)) return { error: \`cannot sort by "\${field}"\` };
    if (field in sort) return { error: \`duplicate sort field "\${field}"\` };
    sort[field] = desc ? -1 : 1;
  }
  sort._id = Object.values(sort)[0];          // unique tie-breaker in the primary direction
  return { sort };
}

for (const p of [undefined, 'price', '-rating,price', 'passwordHash', 'price,-price', '']) {
  console.log(JSON.stringify(p) ?? 'undefined', '->', JSON.stringify(parseSort(p)));
}`,
      output: `undefined -> {"sort":{"createdAt":-1,"_id":-1}}
"price" -> {"sort":{"price":1,"_id":1}}
"-rating,price" -> {"sort":{"rating":-1,"price":1,"_id":-1}}
"passwordHash" -> {"error":"cannot sort by \\"passwordHash\\""}
"price,-price" -> {"error":"duplicate sort field \\"price\\""}
"" -> {"sort":{"createdAt":-1,"_id":-1}}`,
      runnable: true,
      steps: [
        'Allowlisting prevents clients from sorting by private or unindexed fields, which could be slow or leak information through ordering.',
        '`_id` is always appended so documents with the same price or rating keep a deterministic order across pages.',
        '`JSON.stringify(undefined)` returns `undefined`, so `?? \'undefined\'` prints a readable label for the missing parameter.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Sorting a large collection on an unindexed field', note: 'Blocking in-memory sort, slow and limited to 100 MB; add an index.' },
    { code: 'No tie-breaker in paginated sorts', note: 'Items repeat or vanish between pages; add _id.' },
    { code: 'Passing ?sort= straight into sort()', note: 'Clients sort by private fields or cause slow queries; allowlist.' },
  ],
  realWorld: [
    'TUC\'s course list sorts by `{ order: 1, _id: 1 }`, and the activity feed by `{ createdAt: -1, _id: -1 }`, both backed by indexes with the same fields.',
  ],
  mistakes: [
    { mistake: 'Assuming .limit().sort() limits before sorting.', fix: 'MongoDB always sorts first.' },
    { mistake: 'Expecting case-insensitive order by default.', fix: 'Use a collation.' },
  ],
  bestPractices: [
    'Sort on indexed fields for large collections.',
    'Always add a unique tie-breaker for paginated lists.',
    'Allowlist the fields users may sort by.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you sort query results in MongoDB?', answer: 'Call `sort()` on the cursor or add a `$sort` stage with a document mapping fields to 1 for ascending or -1 for descending, listed in priority order.' },
    { level: 'beginner', question: 'In what order are sort, skip and limit applied?', answer: 'MongoDB always sorts first, then skips, then limits, no matter in which order the cursor methods are chained.' },
    { level: 'intermediate', question: 'How does an index help sorting?', answer: 'If an index has the sort fields in the same order and matching or fully reversed directions, MongoDB walks the index in order and avoids a blocking in-memory SORT stage.' },
    { level: 'intermediate', question: 'What is a collation?', answer: 'Language-specific rules for comparing strings, such as case and accent sensitivity, applied to queries, sorts and indexes so results match human expectations.' },
    { level: 'advanced', question: 'Why add _id as a tie-breaker in sorts?', answer: 'Documents with equal values in the sort field have no guaranteed relative order, so without a unique final field pages can repeat or skip items.' },
    { level: 'scenario', question: 'A "newest first" endpoint fails with "Sort exceeded memory limit" on a large collection. What do you do?', answer: 'Add an index on `createdAt` (with `_id`), make sure the query filter and sort can use it, add a limit, and only use allowDiskUse for genuine one-off reports.' },
    { level: 'production', question: 'Users complain that product names sorted A–Z show all capitalised names first. How do you fix it?', answer: 'Apply a case-insensitive collation such as `{ locale: \'en\', strength: 2 }` to the query and create the supporting index with the same collation.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sort', task: 'Write five sorts including a multi-field one.', expected: 'Outputs explained.' },
    { level: 'intermediate', title: 'Index', task: 'Compare explain output for a sort before and after adding an index.', expected: 'SORT stage removed.' },
    { level: 'advanced', title: 'Param', task: 'Implement a validated ?sort= parameter.', expected: 'Unknown fields return 400.' },
  ],
  quiz: [
    { question: 'What does sort({ createdAt: -1 }) return first?', options: ['Oldest', 'Newest', 'Random'], answer: 1, explanation: '-1 sorts in descending order, so the newest `createdAt` comes first.' },
    { question: 'Which runs first in MongoDB?', options: ['limit', 'sort', 'skip'], answer: 1, explanation: 'Sorting happens before skip and limit.' },
    { question: 'What avoids an in-memory sort?', options: ['A projection', 'An index on the sort fields', 'A collation alone'], answer: 1, explanation: 'Indexes provide pre-sorted order.' },
  ],
  diagrams: [],
};
