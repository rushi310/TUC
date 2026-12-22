import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'week-3-machine-test',
  title: 'Week 3 Machine Test: Product Search and Filtering',
  level: 'intermediate',
  minutes: 90,
  summary: 'A timed MongoDB machine test: seed a products collection and write at least 15 queries covering comparison and logical operators, nested and array fields, projection, sorting, pagination and safe regex search, then create indexes and prove with explain that the key queries use them, with a grading checklist and reference solutions.',

  definition: [
    'The week 3 machine test is a practical assessment in which you answer product-search requirements with MongoDB queries in mongosh and a small query-building function, demonstrating that you can query, shape and index data correctly within a fixed time.',
  ],
  why: [
    'Data-access questions are a standard part of backend interviews and on-site tests; practising them against a realistic catalogue builds speed and shows you know both the query language and its performance consequences.',
  ],
  internals: [
    'Dataset: a `products` collection with `name`, `category`, `brand`, `price`, `stock`, `rating`, `tags` (array), `specs` (embedded document) and `createdAt`; at least 30 documents.',
    'Required queries (minimum 15): equality, `$gt`/`$lte` ranges, `$in`/`$nin`, `$and`/`$or`, `$exists`, nested `specs.*` fields, array `$all`/`$size`/`$elemMatch`, projection, sorting, skip/limit pagination, prefix regex and a count.',
    'Indexes: create indexes for the three most important queries (for example category+price, name prefix search and tags), and show explain output with IXSCAN and low documents examined.',
    'Bonus: a function that converts HTTP query parameters into a safe filter, sort and pagination object, rejecting operator injection and escaping regex input.',
    'Grading: correct results (50%), appropriate operators and projections (20%), indexes with explain evidence (20%), code quality and safety (10%).',
  ],
  syntax: [
    {
      title: 'Seeding and the fifteen required queries',
      level: 'beginner',
      language: 'javascript',
      code: `db.products.insertMany([
  { name: 'USB-C Cable (2m)', category: 'cables', brand: 'Volt', price: 299, stock: 120, rating: 4.4, tags: ['usb', 'charging'], specs: { lengthM: 2, watts: 60 }, createdAt: ISODate('2026-01-05') },
  { name: 'Wireless Mouse', category: 'accessories', brand: 'Clik', price: 899, stock: 0, rating: 4.1, tags: ['wireless', 'usb'], specs: { dpi: 1600 }, createdAt: ISODate('2026-02-11') },
  // ... at least 30 products across 5 categories
])
db.products.find({ category: 'cables' })                                        // 1 equality
db.products.find({ price: { $gte: 500, $lte: 2000 } })                          // 2 range
db.products.find({ category: { $in: ['cables', 'audio'] } })                    // 3 $in
db.products.find({ brand: { $nin: ['Volt'] } })                                 // 4 $nin
db.products.find({ $or: [{ stock: 0 }, { rating: { $lt: 3 } }] })              // 5 $or
db.products.find({ category: 'audio', price: { $lt: 3000 } })                   // 6 implicit $and
db.products.find({ 'specs.watts': { $gte: 45 } })                               // 7 nested field
db.products.find({ 'specs.dpi': { $exists: true } })                            // 8 $exists
db.products.find({ tags: { $all: ['wireless', 'usb'] } })                       // 9 array $all
db.products.find({ tags: { $size: 3 } })                                        // 10 array $size
db.products.find({}, { name: 1, price: 1, _id: 0 })                             // 11 projection
db.products.find().sort({ rating: -1, price: 1, _id: 1 }).limit(5)              // 12 multi-field sort
db.products.find().sort({ _id: 1 }).skip(10).limit(10)                          // 13 pagination
db.products.find({ name: { $regex: '^Wire', $options: 'i' } })                  // 14 prefix regex
db.products.countDocuments({ stock: { $gt: 0 } })                               // 15 count in stock`,
    },
  ],
  examples: [
    {
      title: 'Checking results on a small seed',
      level: 'beginner',
      language: 'javascript',
      filename: 'check.mongosh.js',
      code: `db.products.insertMany([
  { _id: 1, name: 'USB-C Cable (2m)', category: 'cables', price: 299, stock: 120, rating: 4.4, tags: ['usb', 'charging'], specs: { watts: 60 } },
  { _id: 2, name: 'Wireless Mouse', category: 'accessories', price: 899, stock: 0, rating: 4.1, tags: ['wireless', 'usb'], specs: { dpi: 1600 } },
  { _id: 3, name: 'Wireless Earbuds', category: 'audio', price: 2499, stock: 35, rating: 4.6, tags: ['wireless', 'bluetooth', 'audio'], specs: { hours: 30 } },
  { _id: 4, name: 'HDMI Cable', category: 'cables', price: 449, stock: 60, rating: 2.9, tags: ['video'], specs: {} },
])
db.products.find({ $or: [{ stock: 0 }, { rating: { $lt: 3 } }] }, { _id: 1 }).toArray().map((d) => d._id)
db.products.find({ tags: { $all: ['wireless', 'usb'] } }, { name: 1, _id: 0 })
db.products.find({ name: { $regex: '^wire', $options: 'i' } }).sort({ price: -1 }).toArray().map((d) => d.name)
db.products.countDocuments({ stock: { $gt: 0 }, 'specs.watts': { $exists: false } })`,
      output: `{ acknowledged: true, insertedIds: { '0': 1, '1': 2, '2': 3, '3': 4 } }
[ 2, 4 ]
[ { name: 'Wireless Mouse' } ]
[ 'Wireless Earbuds', 'Wireless Mouse' ]
2`,
      steps: [
        'Product 2 is out of stock and product 4 has a rating below 3, so both match the `$or`.',
        'Only the mouse has both `wireless` and `usb` tags; `$all` ignores tag order.',
        'The final count is the earbuds and the HDMI cable: in stock and without a `specs.watts` field.',
      ],
    },
    {
      title: 'A safe query builder for the search endpoint',
      level: 'intermediate',
      language: 'javascript',
      filename: 'product-query.js',
      code: `const SORTS = new Set(['price', 'rating', 'createdAt']);
const escapeRegex = (s) => s.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
const isText = (v) => typeof v === 'string' && v.trim() !== '';

function buildProductQuery(q) {
  const filter = {};
  if (isText(q.search)) filter.name = { $regex: '^' + escapeRegex(q.search.trim()), $options: 'i' };
  if (isText(q.category)) filter.category = q.category;
  const price = {};
  if (isText(q.minPrice) && Number.isFinite(Number(q.minPrice))) price.$gte = Number(q.minPrice);
  if (isText(q.maxPrice) && Number.isFinite(Number(q.maxPrice))) price.$lte = Number(q.maxPrice);
  if (Object.keys(price).length) filter.price = price;
  if (isText(q.tags)) filter.tags = { $all: q.tags.split(',').map((t) => t.trim()).filter(Boolean) };
  if (q.inStock === 'true') filter.stock = { $gt: 0 };

  const desc = isText(q.sort) && q.sort.startsWith('-');
  const field = isText(q.sort) ? q.sort.replace(/^-/, '') : '';
  const sort = SORTS.has(field) ? { [field]: desc ? -1 : 1, _id: desc ? -1 : 1 } : { createdAt: -1, _id: -1 };

  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(q.limit, 10) || 10));
  return { filter, sort, skip: (page - 1) * limit, limit };
}

console.log(JSON.stringify(buildProductQuery({ search: 'usb-c (2m)', category: 'cables', minPrice: '100', maxPrice: '500', inStock: 'true', sort: '-price', page: '2', limit: '5' })));
console.log(JSON.stringify(buildProductQuery({ category: { $ne: null }, tags: 'wireless, usb', limit: '500', sort: 'passwordHash' })));`,
      output: `{"filter":{"name":{"$regex":"^usb-c \\\\(2m\\\\)","$options":"i"},"category":"cables","price":{"$gte":100,"$lte":500},"stock":{"$gt":0}},"sort":{"price":-1,"_id":-1},"skip":5,"limit":5}
{"filter":{"tags":{"$all":["wireless","usb"]}},"sort":{"createdAt":-1,"_id":-1},"skip":0,"limit":50}`,
      runnable: true,
      steps: [
        'The parentheses in the search text are escaped, so `usb-c (2m)` matches literally instead of being treated as a regex group; the `^` anchor lets an index on `name` be used.',
        '`category: { $ne: null }` (operator injection from a JSON body or an extended query parser) is not a string, so it is ignored instead of matching every product.',
        'The unknown sort field falls back to the default, and `limit=500` is capped at 50.',
      ],
    },
    {
      title: 'Proving the key queries use indexes',
      level: 'advanced',
      language: 'javascript',
      filename: 'indexes.mongosh.js',
      code: `db.products.createIndex({ category: 1, price: 1 })
db.products.createIndex({ name: 1 })
db.products.createIndex({ tags: 1 })
const s = (cursor) => { const e = cursor.explain('executionStats'); return [e.executionStats.totalKeysExamined, e.executionStats.totalDocsExamined, e.executionStats.nReturned].join('/') }
s(db.products.find({ category: 'cables', price: { $lte: 500 } }))
s(db.products.find({ name: { $regex: '^Wire' } }))
s(db.products.find({ tags: 'wireless' }))
s(db.products.find({ name: { $regex: 'mouse', $options: 'i' } }))`,
      output: `category_1_price_1
name_1
tags_1
2/2/2
2/2/2
2/2/2
4/1/1`,
      steps: [
        'Results are keys/docs/returned on the four-product seed; the first three queries examine only matching entries.',
        'The anchored prefix regex is converted into index bounds from "Wire" up to "Wirf", so it reads only the two matching keys; exact counts can differ by one between server versions.',
        'The unanchored, case-insensitive regex has to check every key in the name index (4 of 4) to find one match, so it is reported as a weakness in the submission with a text index or Atlas Search suggested.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Building regex directly from the search box', note: 'ReDoS and wrong matches; escape input and anchor with ^.' },
    { code: 'Spreading req.query into find()', note: 'Operator injection; build the filter field by field.' },
    { code: 'Creating indexes without explain evidence', note: 'No proof they are used; include explain output.' },
  ],
  realWorld: [
    'TUC\'s search page uses the same pattern: a validated query builder producing a filter, an allowlisted sort and capped pagination, backed by a compound index on category and price.',
  ],
  mistakes: [
    { mistake: 'Paginating without a sort.', fix: 'Pages are inconsistent; sort on a unique combination.' },
    { mistake: 'Using $size for "at least n tags".', fix: '$size matches exact length only; use an index position check such as \'tags.2\': { $exists: true }.' },
  ],
  bestPractices: [
    'Write each query, then check its result count.',
    'Use explain on the queries you index.',
    'Never build regex from raw user input.',
  ],
  interview: [
    { level: 'beginner', question: 'How would you find products with both the wireless and usb tags?', answer: 'Use `{ tags: { $all: [\'wireless\', \'usb\'] } }`, which matches arrays containing every listed value regardless of order or other elements.' },
    { level: 'beginner', question: 'How do you query a field inside an embedded specs document?', answer: 'Use dot notation in quotes, for example `{ \'specs.watts\': { $gte: 45 } }`, which also works with indexes on the nested path.' },
    { level: 'intermediate', question: 'Why must user search input be escaped before using it in $regex?', answer: 'Characters like parentheses, dots and plus signs have regex meaning, so unescaped input can match the wrong things, throw errors or cause catastrophic backtracking.' },
    { level: 'intermediate', question: 'Which index would you create for "category equals X, price between A and B, sorted by price"?', answer: 'A compound index `{ category: 1, price: 1 }`, which seeks the category, scans only the price range and returns results already sorted by price.' },
    { level: 'advanced', question: 'How do you count in-stock products without loading them?', answer: 'Call `countDocuments({ stock: { $gt: 0 } })`, which counts on the server, ideally using an index on stock, instead of fetching documents and counting in Node.' },
    { level: 'scenario', question: 'Your search endpoint is slow for contains-style queries like "mouse". What do you propose?', answer: 'Explain that unanchored case-insensitive regex cannot seek an index, then propose a text index sorted by textScore or Atlas Search with autocomplete, keeping prefix regex for simple cases.' },
    { level: 'production', question: 'In the test you notice `?category[$ne]=x` style input. How do you defend the endpoint?', answer: 'Accept only string values for each filter field, build the filter explicitly from validated fields, reject unknown parameters, and never pass the raw query object to MongoDB.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Queries', task: 'Write all 15 required queries with expected counts.', expected: 'Counts match the seed.' },
    { level: 'intermediate', title: 'Indexes', task: 'Create three indexes and attach explain output.', expected: 'IXSCAN evidence.' },
    { level: 'advanced', title: 'Builder', task: 'Implement and unit-test the product query builder.', expected: 'Injection and regex cases covered.' },
  ],
  quiz: [
    { question: 'Which matches arrays containing both values?', options: ['$in', '$all', '$elemMatch with one value'], answer: 1, explanation: '$all requires every value.' },
    { question: 'Which regex can use a normal index efficiently?', options: ['/mouse/i', 'Anchored prefix /^Wire/', '/.*cable/'], answer: 1, explanation: 'Anchored, case-sensitive prefixes seek the index.' },
    { question: 'What does countDocuments do?', options: ['Loads all documents', 'Counts matches on the server', 'Estimates collection size'], answer: 1, explanation: 'It counts with the filter on the server.' },
  ],
  diagrams: [],
};
