import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'filtering',
  title: 'Filtering',
  level: 'intermediate',
  minutes: 14,
  summary: 'Implementing safe filtering in Express 5 list endpoints: mapping query parameters such as ?level=beginner&minPrice=100 to database filters through an allowlist, typed parsing of numbers, booleans, dates and lists, range operators, text search with escaped regular expressions, and preventing operator injection and slow queries.',

  definition: [
    'Filtering lets clients narrow a list endpoint\'s results by field values through query parameters, which the server validates and translates into a database query.',
  ],
  why: [
    'Passing req.query straight into MongoDB lets attackers inject operators or filter on secret fields; a deliberate filter layer keeps queries safe, indexed and predictable.',
  ],
  internals: [
    'Define an allowlist of filterable fields with their types: `{ level: enum, price: number range, published: boolean, tags: list }`.',
    'Parse strings into typed values: `\'true\'` to true, `\'100\'` to 100, ISO dates to Date, comma lists to arrays; reject invalid values with 422.',
    'Map ranges to operators: `minPrice` to `{ price: { $gte } }`, `maxPrice` to `{ $lte }`; lists to `$in`.',
    'For text search, escape regular-expression characters in user input and anchor where possible, or use a MongoDB text index or Atlas Search.',
    'Unknown filter keys should be ignored consistently or rejected; never allow filtering on fields like `passwordHash`.',
    'Add indexes that match the common filter combinations, and measure with `explain()`.',
  ],
  syntax: [
    {
      title: 'Building a MongoDB filter from query parameters',
      level: 'intermediate',
      language: 'javascript',
      code: `const filter = {};
if (req.query.level) filter.level = req.query.level;                   // validated enum
if (minPrice !== undefined || maxPrice !== undefined) {
  filter.price = {};
  if (minPrice !== undefined) filter.price.$gte = minPrice;
  if (maxPrice !== undefined) filter.price.$lte = maxPrice;
}
if (tags.length) filter.tags = { $in: tags };
if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };
const courses = await Course.find(filter).sort({ createdAt: -1 }).limit(20).lean();`,
    },
  ],
  examples: [
    {
      title: 'An allowlisted filter builder',
      level: 'beginner',
      language: 'javascript',
      filename: 'filter-builder.js',
      code: `const FILTERS = {
  level: { field: 'level', parse: (v) => (['beginner', 'intermediate', 'advanced'].includes(v) ? v : undefined) },
  published: { field: 'published', parse: (v) => (v === 'true' ? true : v === 'false' ? false : undefined) },
  minPrice: { field: 'price', op: '$gte', parse: (v) => (/^\\d+$/.test(v) ? Number(v) : undefined) },
  maxPrice: { field: 'price', op: '$lte', parse: (v) => (/^\\d+$/.test(v) ? Number(v) : undefined) },
  tags: { field: 'tags', op: '$in', parse: (v) => { const list = v.split(',').map((s) => s.trim()).filter(Boolean); return list.length && list.length <= 10 ? list : undefined; } },
};

function buildFilter(query) {
  const filter = {};
  const errors = [];
  for (const [key, raw] of Object.entries(query)) {
    const def = Object.hasOwn(FILTERS, key) ? FILTERS[key] : null;
    if (!def) continue;                                        // unknown keys are ignored
    const value = typeof raw === 'string' ? def.parse(raw) : undefined;
    if (value === undefined) { errors.push(\`\${key} is invalid\`); continue; }
    if (def.op) filter[def.field] = { ...filter[def.field], [def.op]: value };
    else filter[def.field] = value;
  }
  return errors.length ? { errors } : { filter };
}

const cases = [
  { level: 'beginner', published: 'true' },
  { minPrice: '100', maxPrice: '500', tags: 'node, express' },
  { level: 'expert', minPrice: '-5' },
  { passwordHash: 'x', sort: 'price', level: 'advanced' },
  { minPrice: ['1', '2'] },
];
for (const q of cases) console.log(JSON.stringify(q), '->', JSON.stringify(buildFilter(q)));`,
      output: `{"level":"beginner","published":"true"} -> {"filter":{"level":"beginner","published":true}}
{"minPrice":"100","maxPrice":"500","tags":"node, express"} -> {"filter":{"price":{"$gte":100,"$lte":500},"tags":{"$in":["node","express"]}}}
{"level":"expert","minPrice":"-5"} -> {"errors":["level is invalid","minPrice is invalid"]}
{"passwordHash":"x","sort":"price","level":"advanced"} -> {"filter":{"level":"advanced"}}
{"minPrice":["1","2"]} -> {"errors":["minPrice is invalid"]}`,
      runnable: true,
      steps: [
        'Only the operators the builder creates (`$gte`, `$lte`, `$in`) can ever appear in the query, never ones chosen by the client.',
        '`passwordHash` cannot be used as a filter, so nobody can probe hashes character by character.',
        'Values arrive as strings (or arrays when repeated), so each filter parses and validates its own type.',
      ],
    },
    {
      title: 'Filtering an Express endpoint with search',
      level: 'intermediate',
      language: 'javascript',
      filename: 'filter-endpoint.js',
      code: `const express = require('express');

const courses = [
  { id: 1, title: 'Node.js Fundamentals', level: 'beginner', price: 0 },
  { id: 2, title: 'Express APIs', level: 'intermediate', price: 499 },
  { id: 3, title: 'Advanced Node.js Streams', level: 'advanced', price: 999 },
  { id: 4, title: 'C++ for Java devs', level: 'intermediate', price: 299 },
];
const escapeRegex = (s) => s.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');

const app = express();
app.get('/courses', (req, res) => {
  const { q, level, maxPrice } = req.query;
  if (q !== undefined && (typeof q !== 'string' || q.length > 50)) return res.status(422).json({ error: 'q must be a string up to 50 characters' });
  const max = maxPrice === undefined ? Infinity : Number(maxPrice);
  if (Number.isNaN(max)) return res.status(422).json({ error: 'maxPrice must be a number' });
  const pattern = q ? new RegExp(escapeRegex(q), 'i') : null;
  const result = courses.filter((c) => (!pattern || pattern.test(c.title)) && (!level || c.level === level) && c.price <= max);
  res.json(result.map((c) => c.title));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/courses\`;
  for (const qs of ['?q=node', '?q=node&level=advanced', '?maxPrice=300', '?q=C%2B%2B', '?q=.*', '?q=a&q=b', '?maxPrice=cheap']) {
    const res = await fetch(base + qs);
    console.log(decodeURIComponent(qs).padEnd(24), res.status, await res.text());
  }
  server.close();
});`,
      output: `?q=node                  200 ["Node.js Fundamentals","Advanced Node.js Streams"]
?q=node&level=advanced   200 ["Advanced Node.js Streams"]
?maxPrice=300            200 ["Node.js Fundamentals","C++ for Java devs"]
?q=C++                   200 ["C++ for Java devs"]
?q=.*                    200 []
?q=a&q=b                 422 {"error":"q must be a string up to 50 characters"}
?maxPrice=cheap          422 {"error":"maxPrice must be a number"}`,
      runnable: true,
      steps: [
        'Without escaping, `C++` would throw an invalid-regex error, and `.*` would match everything; escaped, both are treated as literal text.',
        'A repeated `?q=a&q=b` arrives as an array, so the type check returns 422 instead of crashing on `.length` or `new RegExp`.',
        'Case-insensitive unanchored regex cannot use indexes efficiently in MongoDB; large collections need a text index or a search engine.',
      ],
    },
    {
      title: 'Regex denial of service and safe search',
      level: 'advanced',
      language: 'javascript',
      filename: 'regex-safety.js',
      code: `const escapeRegex = (s) => s.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
const title = 'a'.repeat(25) + '!';

// a user-controlled pattern with nested quantifiers backtracks exponentially
const evil = '(a+)+$';
let t = process.hrtime.bigint();
new RegExp(evil).test(title);
const rawMs = Number(process.hrtime.bigint() - t) / 1e6;

t = process.hrtime.bigint();
new RegExp(escapeRegex(evil)).test(title);
const escapedMs = Number(process.hrtime.bigint() - t) / 1e6;

console.log('raw pattern slower than escaped by more than 100x:', rawMs > escapedMs * 100);
console.log('escaped pattern source:', escapeRegex(evil));

// prefix search can use an index; contains search cannot
const prefix = (q) => ({ title: { $regex: \`^\${escapeRegex(q)}\` } });
const contains = (q) => ({ title: { $regex: escapeRegex(q), $options: 'i' } });
console.log('prefix filter:', JSON.stringify(prefix('Node.js')));
console.log('contains filter:', JSON.stringify(contains('streams')));`,
      output: `raw pattern slower than escaped by more than 100x: true
escaped pattern source: \\(a\\+\\)\\+\\$
prefix filter: {"title":{"$regex":"^Node\\\\.js"}}
contains filter: {"title":{"$regex":"streams","$options":"i"}}`,
      runnable: true,
      steps: [
        'Accepting raw patterns from users lets one request occupy the event loop (or database) for seconds; this is ReDoS.',
        'Escaping turns every special character into a literal, so the input can only match text.',
        'A case-sensitive anchored prefix regex can use a MongoDB index; unanchored or case-insensitive searches scan.',
        'The timing comparison is printed as a boolean because exact milliseconds vary between machines.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Course.find(req.query)', note: 'Operator injection and arbitrary fields; build filters from an allowlist.' },
    { code: 'new RegExp(req.query.q)', note: 'Users can supply catastrophic patterns; escape input.' },
    { code: 'filter.price = { $gte: req.query.min }', note: 'The string \'100\' compares as a string; parse numbers.' },
  ],
  realWorld: [
    'TUC\'s lesson search supports `?domain=java&level=beginner&tags=jvm,memory&q=hash`, built through an allowlisted filter builder that only produces `$in`, `$gte`, `$lte` and escaped `$regex` operators.',
  ],
  mistakes: [
    { mistake: 'Filtering in JavaScript after loading all documents.', fix: 'Filter in the database query with indexes.' },
    { mistake: 'Silently returning all items for invalid filter values.', fix: 'Return 422 so clients notice mistakes.' },
  ],
  bestPractices: [
    'Allowlist filterable fields and types.',
    'Escape regex input from users.',
    'Index common filters.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you implement filtering on an Express list endpoint?', answer: 'Define an allowlist of filterable fields with parsers, convert validated query strings into typed values and safe operators such as $in and $gte, pass the built filter to the database, and back common filters with indexes.' },
    { level: 'beginner', question: 'Why not pass req.query directly to MongoDB find?', answer: 'Query parsers can produce objects that become operators like $ne or $where, and clients could filter on private fields, enabling injection, data probing and unindexed slow queries.' },
    { level: 'intermediate', question: 'How do you support price ranges in filters?', answer: 'Accept minPrice and maxPrice, parse them as numbers, validate min is not greater than max, and map them to a single field condition with $gte and $lte.' },
    { level: 'intermediate', question: 'How do you implement safe text search with regex?', answer: 'Escape special characters in the input, limit its length, prefer anchored prefix matches that can use indexes, and use a text index or search engine for full-text search.' },
    { level: 'advanced', question: 'What is ReDoS?', answer: 'Regular expression denial of service happens when a pattern with nested quantifiers backtracks exponentially on certain input, blocking the event loop or database; never run user-supplied patterns and keep your own regexes linear.' },
    { level: 'scenario', question: 'Filtering by level and tags is slow on a large collection. What do you do?', answer: 'Run explain() to see whether a collection scan occurs, add a compound index matching the filter and sort such as level, tags and createdAt, and limit result sizes.' },
    { level: 'production', question: 'Should unknown filter parameters be ignored or rejected?', answer: 'Either is acceptable if consistent and documented; rejecting helps clients catch typos, while ignoring supports forward compatibility, but private fields must never become filters.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Builder', task: 'Write an allowlisted filter builder with typed parsers and 422 errors.', expected: 'Invalid filters rejected.' },
    { level: 'intermediate', title: 'Search', task: 'Add escaped, length-limited search to the courses endpoint.', expected: 'Special characters work literally.' },
    { level: 'advanced', title: 'Index', task: 'Create an index for the most common filter and verify it with explain().', expected: 'IXSCAN shown.' },
  ],
  quiz: [
    { question: 'How should user search text be used in a regex?', options: ['Directly', 'Escaped', 'Base64 encoded'], answer: 1, explanation: 'Escaping prevents ReDoS and wildcard matches.' },
    { question: 'Which query should be avoided?', options: ['find({ level })', 'find(req.query)', 'find({ price: { $gte: 100 } })'], answer: 1, explanation: 'Raw query objects enable injection.' },
    { question: 'What does $in do?', options: ['Inserts values', 'Matches any value in a list', 'Increments a field'], answer: 1, explanation: '$in matches any listed value.' },
  ],
  diagrams: [],
};
