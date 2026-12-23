import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'query-operators',
  title: 'Query Operators',
  level: 'beginner',
  minutes: 18,
  summary: 'MongoDB 8.0 query operators for filtering documents: comparison ($eq, $ne, $gt, $gte, $lt, $lte, $in, $nin), logical ($and, $or, $not, $nor), element ($exists, $type), evaluation ($regex), array operators ($all, $size, $elemMatch), dot notation for nested fields, the difference between null and missing fields, and blocking operator injection.',

  definition: [
    'Query operators are `$`-prefixed keywords used inside a filter document to express conditions beyond simple equality, such as ranges, membership, logical combinations, field existence, pattern matching and conditions on array elements.',
  ],
  why: [
    'Product search, filtering by price or rating, finding incomplete lessons and reporting on nested data all depend on writing correct filters; a misunderstood operator returns wrong results that look plausible.',
  ],
  internals: [
    'Comparison: `{ price: { $gte: 500, $lte: 2000 } }`, `{ category: { $in: [\'laptops\', \'tablets\'] } }`, `{ status: { $ne: \'archived\' } }`.',
    'Multiple fields in one filter are implicitly AND; use `$or: [{...}, {...}]` for alternatives and `$and` when the same field needs two separate expressions.',
    'Dot notation reaches nested fields and array elements: `{ \'specs.ram\': 16 }`, `{ \'ratings.score\': { $gte: 4 } }`.',
    'Arrays: `{ tags: \'sale\' }` matches if any element equals `\'sale\'`; `$all` requires every listed value; `$size` matches exact length; `$elemMatch` requires one element to satisfy all conditions together.',
    '`{ field: null }` matches documents where the field is null or missing; `{ field: { $exists: false } }` matches only missing; `{ field: { $type: \'null\' } }` matches only explicit null.',
    '`$regex` with a leading anchor (`/^lap/`) can use an index; case-insensitive or unanchored patterns scan many index keys. Escape user input before building a regex.',
    'Never pass request objects directly as filters: `{ password: { $ne: null } }` from a JSON body turns an equality check into an operator (operator injection).',
  ],
  syntax: [
    {
      title: 'Query operators',
      level: 'beginner',
      language: 'text',
      code: `{ age: { $gt: 18, $lte: 30 } }            // comparison: $eq $ne $gt $gte $lt $lte
{ city: { $in: ['Pune', 'Mumbai'] } }     // $in / $nin
{ $or: [{ fee: 0 }, { scholarship: true }] }   // $and $or $nor $not
{ phone: { $exists: true } }              // element: $exists $type
{ tags: { $all: ['node', 'mongo'] } }     // array: $all $size $elemMatch
{ name: { $regex: '^as', $options: 'i' } }`,
    },
  ],
  examples: [
    {
      title: 'Comparison and logical operators on products',
      level: 'beginner',
      language: 'javascript',
      filename: 'operators.mongosh.js',
      code: `db.products.insertMany([
  { name: 'Laptop A', category: 'laptops', price: 55000, rating: 4.5, stock: 3 },
  { name: 'Laptop B', category: 'laptops', price: 82000, rating: 4.1, stock: 0 },
  { name: 'Tablet C', category: 'tablets', price: 25000, rating: 3.9, stock: 12 },
  { name: 'Phone D', category: 'phones', price: 30000, rating: 4.7, stock: 8 },
])
db.products.find({ price: { $gte: 25000, $lte: 60000 } }, { name: 1, _id: 0 })
db.products.find({ category: { $in: ['laptops', 'tablets'] }, stock: { $gt: 0 } }, { name: 1, _id: 0 })
db.products.find({ $or: [{ rating: { $gte: 4.6 } }, { price: { $lt: 26000 } }] }, { name: 1, _id: 0 })
db.products.find({ category: { $nin: ['laptops'] }, rating: { $not: { $lt: 4 } } }, { name: 1, _id: 0 })`,
      output: `[ { name: 'Laptop A' }, { name: 'Tablet C' }, { name: 'Phone D' } ]
[ { name: 'Laptop A' }, { name: 'Tablet C' } ]
[ { name: 'Tablet C' }, { name: 'Phone D' } ]
[ { name: 'Phone D' } ]`,
      steps: [
        'The price range includes both bounds, so 25000 and 55000 and 30000 match.',
        'The second filter combines `$in` with a stock condition; Laptop B is excluded because it is out of stock.',
        '`$not: { $lt: 4 }` keeps Phone D (4.7) and drops Tablet C (3.9); unlike `$gte: 4`, `$not` would also match documents with no rating field.',
      ],
    },
    {
      title: 'Nested fields, arrays and $elemMatch',
      level: 'intermediate',
      language: 'javascript',
      filename: 'arrays.mongosh.js',
      code: `db.courses.insertMany([
  { title: 'Node', tags: ['backend', 'js'], reviews: [{ user: 'a', score: 5, verified: false }, { user: 'b', score: 2, verified: true }] },
  { title: 'Angular', tags: ['frontend', 'js', 'ts'], reviews: [{ user: 'c', score: 5, verified: true }] },
  { title: 'Mongo', tags: ['backend', 'db'], reviews: [] },
])
db.courses.find({ tags: { $all: ['backend', 'js'] } }, { title: 1, _id: 0 })
db.courses.find({ 'reviews.score': 5, 'reviews.verified': true }, { title: 1, _id: 0 })
db.courses.find({ reviews: { $elemMatch: { score: 5, verified: true } } }, { title: 1, _id: 0 })
db.courses.find({ reviews: { $size: 0 } }, { title: 1, _id: 0 })`,
      output: `[ { title: 'Node' } ]
[ { title: 'Node' }, { title: 'Angular' } ]
[ { title: 'Angular' } ]
[ { title: 'Mongo' } ]`,
      steps: [
        'Without `$elemMatch`, the two conditions can be satisfied by different reviews: Node has a 5 from an unverified user and a verified 2, so it matches.',
        '`$elemMatch` requires a single review that is both a 5 and verified, which only Angular has.',
        '`$size` only matches an exact length; to find "at least one review" use `{ \'reviews.0\': { $exists: true } }`.',
      ],
    },
    {
      title: 'Blocking operator injection and escaping regex input',
      level: 'advanced',
      language: 'javascript',
      filename: 'sanitize.js',
      code: `function hasOperatorKeys(value) {
  if (value === null || typeof value !== 'object') return false;
  return Object.entries(value).some(([k, v]) => k.startsWith('$') || k.includes('.') || hasOperatorKeys(v));
}

function escapeRegex(text) {
  return text.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
}

const loginBodies = [
  { email: 'asha@tuc.dev', password: 'secret' },
  { email: 'asha@tuc.dev', password: { $ne: null } },
  { email: { $gt: '' }, password: 'x' },
];
for (const body of loginBodies) {
  const ok = typeof body.email === 'string' && typeof body.password === 'string' && !hasOperatorKeys(body);
  console.log(ok ? 'accepted' : 'rejected', JSON.stringify(body));
}

const search = 'c++ (advanced)';
const filter = { title: { $regex: '^' + escapeRegex(search), $options: 'i' } };
console.log('search filter:', JSON.stringify(filter));
console.log('matches "C++ (Advanced) Patterns":', new RegExp(filter.title.$regex, 'i').test('C++ (Advanced) Patterns'));`,
      output: `accepted {"email":"asha@tuc.dev","password":"secret"}
rejected {"email":"asha@tuc.dev","password":{"$ne":null}}
rejected {"email":{"$gt":""},"password":"x"}
search filter: {"title":{"$regex":"^c\\\\+\\\\+ \\\\(advanced\\\\)","$options":"i"}}
matches "C++ (Advanced) Patterns": true`,
      runnable: true,
      steps: [
        '`{ password: { $ne: null } }` would match any user with a password, so checking that values are strings blocks the classic login bypass.',
        'Escaping turns `+`, `(` and `)` into literal characters; unescaped, `c++` is an invalid or catastrophic pattern.',
        'The leading `^` anchor lets MongoDB use an index on `title` for a case-sensitive search; with the `i` option it still has to examine more index keys.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Using raw req.query or req.body as a filter', note: 'Operator injection; validate types and build filters yourself.' },
    { code: 'Two conditions on array fields without $elemMatch', note: 'Matches across different elements; use $elemMatch.' },
    { code: 'Unescaped user input in $regex', note: 'Errors, ReDoS and wrong matches; escape it.' },
  ],
  realWorld: [
    'TUC\'s search endpoint builds filters only from validated strings, escapes the search term before using `$regex`, and uses `$in` for multi-select domain filters.',
  ],
  mistakes: [
    { mistake: 'Expecting { field: null } to match only explicit nulls.', fix: 'It also matches missing fields; use $type or $exists.' },
    { mistake: 'Writing { price: { $gt: 10 }, price: { $lt: 20 } }.', fix: 'Duplicate keys overwrite; put both in one object.' },
  ],
  bestPractices: [
    'Build filters from validated primitives, never raw request objects.',
    'Use $elemMatch when several conditions apply to the same array element.',
    'Anchor regex searches and escape user input.',
  ],
  interview: [
    { level: 'beginner', question: 'What are MongoDB comparison operators?', answer: '$eq, $ne, $gt, $gte, $lt, $lte, $in and $nin, used inside a field\'s condition to match equality, inequality, ranges and set membership.' },
    { level: 'beginner', question: 'How do $and and $or differ from listing fields in one filter?', answer: 'Listing fields is an implicit AND; $or matches if any clause matches, and an explicit $and is needed when combining several expressions on the same field or several $or groups.' },
    { level: 'intermediate', question: 'What does $elemMatch do?', answer: 'It matches documents where at least one array element satisfies all the given conditions together, unlike dot-notation conditions which can be satisfied by different elements.' },
    { level: 'intermediate', question: 'How do null, missing and $exists differ in queries?', answer: '`{ f: null }` matches documents where f is null or absent, `{ f: { $exists: false } }` matches only absent fields, and `{ f: { $type: \'null\' } }` matches only explicit null values.' },
    { level: 'advanced', question: 'How do you query nested documents?', answer: 'With dot notation such as `{ \'address.city\': \'Pune\' }`, which matches a field inside an embedded document or inside objects within an array.' },
    { level: 'scenario', question: 'A login endpoint is bypassed with `{"email":"admin@x.com","password":{"$ne":null}}`. Explain and fix it.', answer: 'The handler passed the parsed JSON into the query, so the operator matched any password; validate that both values are strings, compare hashed passwords in code and never query by password.' },
    { level: 'production', question: 'Product search with `$regex` and the `i` option is slow on a large collection. What do you do?', answer: 'Anchor patterns where possible, add a collation-based case-insensitive index or a lowercase search field, or use a text index or Atlas Search for full-text needs.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Filters', task: 'Write 15 product queries using comparison, logical, nested and array operators.', expected: 'Each with expected results.' },
    { level: 'intermediate', title: 'Elem', task: 'Show a case where $elemMatch changes the result.', expected: 'Both queries and outputs.' },
    { level: 'advanced', title: 'Secure', task: 'Add type validation that blocks operator injection to a login route.', expected: 'Injection attempts rejected.' },
  ],
  quiz: [
    { question: 'Which operator matches any of several values?', options: ['$all', '$in', '$or'], answer: 1, explanation: '$in checks membership.' },
    { question: 'Which query matches only documents where the field is missing?', options: ['{ f: null }', '{ f: { $exists: false } }', '{ f: { $ne: null } }'], answer: 1, explanation: '$exists: false excludes explicit nulls.' },
    { question: 'Why use $elemMatch?', options: ['To sort arrays', 'To require one element to satisfy all conditions', 'To count elements'], answer: 1, explanation: '$elemMatch scopes conditions to one element.' },
  ],
  diagrams: [],
};
