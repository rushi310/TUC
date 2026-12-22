import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'sorting',
  title: 'Sorting',
  level: 'beginner',
  minutes: 12,
  summary: 'Adding sorting to Express 5 list endpoints: a ?sort=-price,title parameter, allowlisting sortable fields, mapping to MongoDB sort objects, default and tiebreaker sorts, case-insensitive sorting with collation, sorting combined with pagination, and indexing for sort performance.',

  definition: [
    'Sorting lets clients choose the order of list results by one or more allowed fields and directions, which the server translates into the database\'s sort specification.',
  ],
  why: [
    'Users expect to sort tables by price, date or name; unvalidated sort parameters can sort on hidden fields or trigger slow in-memory sorts that fail on large collections.',
  ],
  internals: [
    'A common convention: `?sort=price` ascending, `?sort=-price` descending, `?sort=-createdAt,title` for multiple keys.',
    'Allowlist sortable fields and map them to `{ price: -1, title: 1 }`; ignore or reject others.',
    'Always append a unique tiebreaker such as `_id` so paging is stable.',
    'Sorting text with default binary order puts "Zebra" before "apple"; use `collation({ locale: \'en\', strength: 2 })` for case-insensitive order.',
    'MongoDB can use an index for sort when the index matches the sort keys and directions; otherwise it sorts in memory with a 100 MB limit unless disk use is allowed.',
  ],
  syntax: [
    {
      title: 'Sorting with collation in MongoDB',
      level: 'intermediate',
      language: 'javascript',
      code: `const courses = await Course.find(filter)
  .sort({ title: 1, _id: 1 })
  .collation({ locale: 'en', strength: 2 })      // case-insensitive ordering
  .skip(skip)
  .limit(limit)
  .lean();
// index supporting it: { title: 1, _id: 1 } with the same collation`,
    },
  ],
  examples: [
    {
      title: 'Parsing a sort parameter',
      level: 'beginner',
      language: 'javascript',
      filename: 'parse-sort.js',
      code: `const SORTABLE = new Set(['title', 'price', 'createdAt', 'enrolled']);

function parseSort(raw, fallback = '-createdAt') {
  const spec = typeof raw === 'string' && raw.trim() ? raw : fallback;
  const sort = {};
  const errors = [];
  for (const part of spec.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 3)) {
    const desc = part.startsWith('-');
    const field = desc ? part.slice(1) : part;
    if (!SORTABLE.has(field)) errors.push(\`cannot sort by \${field}\`);
    else if (!(field in sort)) sort[field] = desc ? -1 : 1;
  }
  sort._id = sort[Object.keys(sort)[0]] ?? 1;                      // tiebreaker in the primary direction
  return errors.length ? { errors } : { sort };
}

for (const raw of [undefined, 'price', '-price,title', 'title,-title', 'passwordHash', '-enrolled, createdAt']) {
  console.log(String(raw).padEnd(20), JSON.stringify(parseSort(raw)));
}`,
      output: `undefined            {"sort":{"createdAt":-1,"_id":-1}}
price                {"sort":{"price":1,"_id":1}}
-price,title         {"sort":{"price":-1,"title":1,"_id":-1}}
title,-title         {"sort":{"title":1,"_id":1}}
passwordHash         {"errors":["cannot sort by passwordHash"]}
-enrolled, createdAt {"sort":{"enrolled":-1,"createdAt":1,"_id":-1}}`,
      runnable: true,
      steps: [
        'The minus prefix means descending, and several keys are applied in order.',
        'Duplicates are ignored, at most three keys are accepted, and fields outside the allowlist are rejected.',
        '`_id` is always added last so items with equal values keep a stable order across pages.',
      ],
    },
    {
      title: 'Multi-key sorting with a comparator',
      level: 'intermediate',
      language: 'javascript',
      filename: 'multi-sort.js',
      code: `const courses = [
  { _id: 1, title: 'express APIs', price: 499 },
  { _id: 2, title: 'Angular Signals', price: 499 },
  { _id: 3, title: 'Zod Validation', price: 0 },
  { _id: 4, title: 'angular Routing', price: 299 },
  { _id: 5, title: 'Node Streams', price: 499 },
];

function comparator(sort, { caseInsensitive = false } = {}) {
  const collator = new Intl.Collator('en', { sensitivity: 'base' });
  return (a, b) => {
    for (const [field, dir] of Object.entries(sort)) {
      const x = a[field];
      const y = b[field];
      let c;
      if (typeof x === 'string') c = caseInsensitive ? collator.compare(x, y) : x < y ? -1 : x > y ? 1 : 0;
      else c = x - y;
      if (c !== 0) return c * dir;
    }
    return 0;
  };
}
const titles = (arr) => arr.map((c) => \`\${c.title}(\${c.price})\`).join(', ');
console.log('title binary:   ', titles([...courses].sort(comparator({ title: 1, _id: 1 }))));
console.log('title collation:', titles([...courses].sort(comparator({ title: 1, _id: 1 }, { caseInsensitive: true }))));
console.log('-price,title:   ', titles([...courses].sort(comparator({ price: -1, title: 1, _id: 1 }, { caseInsensitive: true }))));`,
      output: `title binary:    Angular Signals(499), Node Streams(499), Zod Validation(0), angular Routing(299), express APIs(499)
title collation: angular Routing(299), Angular Signals(499), express APIs(499), Node Streams(499), Zod Validation(0)
-price,title:    Angular Signals(499), express APIs(499), Node Streams(499), angular Routing(299), Zod Validation(0)`,
      runnable: true,
      steps: [
        'Binary order puts all uppercase letters before lowercase, which surprises users; collation sorts the way people expect.',
        'With `-price,title`, courses with the same price are ordered by title, which is how multi-key sorts work in MongoDB too.',
        'In MongoDB, pass the same collation to the query and the index so the index can be used.',
      ],
    },
    {
      title: 'Sorting combined with filtering and pagination',
      level: 'advanced',
      language: 'javascript',
      filename: 'list-query.js',
      code: `const express = require('express');

const courses = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, price: [0, 299, 499][i % 3], level: i % 2 ? 'beginner' : 'advanced' }));
const SORTABLE = { price: 'price', id: 'id' };

const app = express();
app.get('/courses', (req, res) => {
  const sortRaw = typeof req.query.sort === 'string' ? req.query.sort : 'id';
  const desc = sortRaw.startsWith('-');
  const field = SORTABLE[desc ? sortRaw.slice(1) : sortRaw];
  if (!field) return res.status(422).json({ error: \`cannot sort by \${sortRaw}\` });
  const limit = Math.min(Number(req.query.limit) || 4, 10);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const level = req.query.level;
  // order matters: filter -> sort (with tiebreaker) -> paginate
  const rows = courses
    .filter((c) => !level || c.level === level)
    .sort((a, b) => (a[field] - b[field]) * (desc ? -1 : 1) || a.id - b.id)
    .slice((page - 1) * limit, page * limit);
  res.json(rows.map((c) => \`\${c.id}:\${c.price}\`));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/courses\`;
  for (const qs of ['?sort=-price', '?sort=-price&page=2', '?sort=price&level=beginner', '?sort=secret']) {
    const res = await fetch(base + qs);
    console.log(qs.padEnd(28), res.status, await res.text());
  }
  server.close();
});`,
      output: `?sort=-price                 200 ["3:499","6:499","9:499","12:499"]
?sort=-price&page=2          200 ["2:299","5:299","8:299","11:299"]
?sort=price&level=beginner   200 ["4:0","10:0","2:299","8:299"]
?sort=secret                 422 {"error":"cannot sort by secret"}`,
      runnable: true,
      steps: [
        'Sorting must happen before pagination; slicing first and then sorting would only sort within one page.',
        'The id tiebreaker guarantees that page 2 continues exactly where page 1 stopped.',
        '`level=beginner` keeps ids 2, 4, 6, 8, 10 and 12; sorted by price ascending with the id tiebreaker, the first page is the two free courses and then the two 299 courses.',
      ],
    },
  ],
  lineByLine: [
    { code: '.sort(req.query.sort)', note: 'Allows sorting by any field, including private ones; allowlist and map.' },
    { code: 'Sorting after slicing the page', note: 'Produces wrong global order; sort in the query before skip and limit.' },
    { code: '.sort({ price: -1 }) with many equal prices', note: 'Unstable pages; add _id.' },
  ],
  realWorld: [
    'TUC\'s admin course table sorts by title, createdAt, price and enrollment count; the default is `-createdAt`, and `_id` is always appended.',
  ],
  mistakes: [
    { mistake: 'Ignoring case in user-facing name sorts.', fix: 'Use collation.' },
    { mistake: 'Sorting large collections without an index.', fix: 'Create indexes that match the sort.' },
  ],
  bestPractices: [
    'Allowlist sort fields.',
    'Append a unique tiebreaker.',
    'Index frequently used sorts.',
  ],
  interview: [
    { level: 'beginner', question: 'How would you design a sort query parameter?', answer: 'Accept a comma-separated list of field names with a minus prefix for descending, validate against an allowlist, limit the number of keys, apply a default sort, and append a unique tiebreaker.' },
    { level: 'beginner', question: 'Why append _id to every sort?', answer: 'Documents with equal sort values have no guaranteed order, so pages may repeat or skip items; adding the unique _id makes the order deterministic.' },
    { level: 'intermediate', question: 'What is collation in MongoDB sorting?', answer: 'Collation defines language-aware string comparison rules, such as case-insensitive ordering with strength 2, so names sort the way users expect instead of by raw byte values.' },
    { level: 'intermediate', question: 'How does MongoDB use indexes for sorting?', answer: 'If an index matches the sort keys and directions, or their exact reverse, after equality filters, MongoDB reads documents in index order and avoids an in-memory sort, which is faster and avoids the 100 MB sort memory limit.' },
    { level: 'advanced', question: 'Why must sorting happen before pagination?', answer: 'Pagination selects a slice of an ordered result, so the database must sort the full filtered set first; sorting after slicing only orders the items within one page.' },
    { level: 'scenario', question: 'Sorting by enrolled count is slow on the courses list. How do you improve it?', answer: 'Check the query plan, add an index such as enrolled descending with _id, combine it with the filter fields in a compound index, or precompute and cache popular orderings.' },
    { level: 'production', question: 'How do you combine sorting with cursor pagination?', answer: 'Encode the values of all sort keys plus _id of the last item in the cursor, then filter with a compound comparison that matches the sort directions, using an index on the same keys.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Parser', task: 'Implement ?sort with allowlist, multiple keys and tiebreaker.', expected: 'Invalid fields rejected.' },
    { level: 'intermediate', title: 'Collation', task: 'Sort course titles case-insensitively in MongoDB.', expected: 'Mixed-case titles ordered naturally.' },
    { level: 'advanced', title: 'Combine', task: 'Support filter, sort and pagination together with correct order of operations.', expected: 'Pages continue correctly.' },
  ],
  quiz: [
    { question: 'What does ?sort=-price mean by convention?', options: ['Ascending price', 'Descending price', 'Exclude price'], answer: 1, explanation: 'The minus prefix means descending.' },
    { question: 'Which step comes first?', options: ['Pagination', 'Sorting', 'Neither'], answer: 1, explanation: 'Sort first, then skip and limit.' },
    { question: 'What helps case-insensitive sorting?', options: ['toUpperCase on every save', 'Collation', 'A random index'], answer: 1, explanation: 'Collation applies locale-aware comparison rules.' },
  ],
  diagrams: [],
};
