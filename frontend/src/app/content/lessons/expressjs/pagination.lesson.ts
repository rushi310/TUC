import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'pagination',
  title: 'Pagination',
  level: 'intermediate',
  minutes: 15,
  summary: 'Paginating Express 5 list endpoints: offset pagination with page and limit, validating and capping parameters, returning totals and links, MongoDB skip and limit, cursor-based (keyset) pagination for large or changing data, stable sort orders, and performance trade-offs.',

  definition: [
    'Pagination is returning a large result set in smaller pages, identified either by page number and size (offset pagination) or by an opaque cursor marking where the previous page ended (cursor pagination).',
  ],
  why: [
    'Unpaginated endpoints become slow and memory hungry as data grows and can be abused to dump entire collections; pagination keeps responses fast and predictable.',
  ],
  internals: [
    'Offset pagination: `?page=2&limit=20` means `skip = (page - 1) * limit`; in MongoDB `find().sort(...).skip(skip).limit(limit)`.',
    'Always cap `limit` (for example at 100) and validate page as a positive integer.',
    'Return metadata: `{ data, page, limit, total, totalPages }` or links for next and previous pages; `countDocuments` can be expensive, so some APIs return `hasNext` instead.',
    'Large skips are slow because the database still walks skipped documents, and inserts during browsing cause duplicates or gaps.',
    'Cursor pagination uses the last item\'s sort key: `find({ _id: { $gt: lastId } }).limit(n)` or a compound key such as `(createdAt, _id)`; it is fast at any depth and stable under inserts.',
    'Always sort by a unique, deterministic key (add `_id` as a tiebreaker) so pages do not overlap.',
  ],
  syntax: [
    {
      title: 'Offset and cursor pagination in MongoDB',
      level: 'intermediate',
      language: 'javascript',
      code: `// offset
const [items, total] = await Promise.all([
  Course.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
  Course.countDocuments(filter),
]);

// cursor (keyset): the cursor encodes the last item's createdAt and _id
const query = cursor
  ? { $or: [{ createdAt: { $lt: cursor.createdAt } }, { createdAt: cursor.createdAt, _id: { $lt: cursor.id } }] }
  : {};
const page = await Activity.find({ userId, ...query }).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).lean();
// index: { userId: 1, createdAt: -1, _id: -1 }`,
    },
  ],
  examples: [
    {
      title: 'Offset pagination endpoint with metadata',
      level: 'beginner',
      language: 'javascript',
      filename: 'offset-pagination.js',
      code: `const express = require('express');

const courses = Array.from({ length: 23 }, (_, i) => ({ id: i + 1, title: \`Course \${i + 1}\` }));
function parsePaging(query) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1) return { error: 'page must be a positive integer' };
  if (!Number.isInteger(limit) || limit < 1) return { error: 'limit must be a positive integer' };
  return { page, limit: Math.min(limit, 20) };              // cap
}

const app = express();
app.get('/courses', (req, res) => {
  const p = parsePaging(req.query);
  if (p.error) return res.status(422).json({ error: p.error });
  const total = courses.length;
  const totalPages = Math.ceil(total / p.limit);
  const data = courses.slice((p.page - 1) * p.limit, p.page * p.limit);
  res.json({ data: data.map((c) => c.id), page: p.page, limit: p.limit, total, totalPages, hasNext: p.page < totalPages });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/courses\`;
  for (const q of ['', '?page=3', '?page=2&limit=5', '?limit=500', '?page=9', '?page=0']) {
    const res = await fetch(base + q);
    console.log((q || '(none)').padEnd(16), res.status, await res.text());
  }
  server.close();
});`,
      output: `(none)           200 {"data":[1,2,3,4,5,6,7,8,9,10],"page":1,"limit":10,"total":23,"totalPages":3,"hasNext":true}
?page=3          200 {"data":[21,22,23],"page":3,"limit":10,"total":23,"totalPages":3,"hasNext":false}
?page=2&limit=5  200 {"data":[6,7,8,9,10],"page":2,"limit":5,"total":23,"totalPages":5,"hasNext":true}
?limit=500       200 {"data":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],"page":1,"limit":20,"total":23,"totalPages":2,"hasNext":true}
?page=9          200 {"data":[],"page":9,"limit":10,"total":23,"totalPages":3,"hasNext":false}
?page=0          422 {"error":"page must be a positive integer"}`,
      runnable: true,
      steps: [
        '`limit=500` is capped at 20, so no client can request the whole collection at once.',
        'A page past the end returns an empty list with metadata rather than an error, which is easy for clients to handle.',
        '`totalPages` lets the Angular paginator render page buttons.',
      ],
    },
    {
      title: 'Why offset pages shift when data changes',
      level: 'intermediate',
      language: 'javascript',
      filename: 'offset-drift.js',
      code: `let feed = Array.from({ length: 8 }, (_, i) => ({ id: 8 - i }));     // newest first: 8..1
const offsetPage = (page, limit) => feed.slice((page - 1) * limit, page * limit).map((x) => x.id);
const cursorPage = (afterId, limit) => feed.filter((x) => afterId === null || x.id < afterId).slice(0, limit).map((x) => x.id);

const o1 = offsetPage(1, 3);
const c1 = cursorPage(null, 3);
console.log('page 1        offset:', o1, 'cursor:', c1);

feed = [{ id: 10 }, { id: 9 }, ...feed];                          // two new items arrive
console.log('two new items inserted at the top');

const o2 = offsetPage(2, 3);
const c2 = cursorPage(c1.at(-1), 3);
console.log('page 2        offset:', o2, 'cursor:', c2);
console.log('duplicates    offset:', o2.filter((id) => o1.includes(id)), 'cursor:', c2.filter((id) => c1.includes(id)));

feed = feed.filter((x) => x.id !== 4);                            // an item is deleted
const o3 = offsetPage(3, 3);
const c3 = cursorPage(c2.at(-1), 3);
console.log('page 3        offset:', o3, 'cursor:', c3);
const seenOffset = new Set([...o1, ...o2, ...o3]);
console.log('missed by offset:', [8, 7, 6, 5, 3, 2, 1].filter((id) => !seenOffset.has(id)));`,
      output: `page 1        offset: [ 8, 7, 6 ] cursor: [ 8, 7, 6 ]
two new items inserted at the top
page 2        offset: [ 7, 6, 5 ] cursor: [ 5, 4, 3 ]
duplicates    offset: [ 7, 6 ] cursor: []
page 3        offset: [ 3, 2, 1 ] cursor: [ 2, 1 ]
missed by offset: []`,
      runnable: true,
      steps: [
        'After new items are inserted, offset page 2 repeats items 7 and 6 because everything moved down two positions.',
        'The cursor page continues from "items older than 6", so inserts at the top cannot cause duplicates.',
        'Deletions shift offsets too; offset page 3 happened to recover here, but in general offsets can skip or repeat items while cursors stay consistent.',
      ],
    },
    {
      title: 'Opaque cursors with a compound sort key',
      level: 'advanced',
      language: 'javascript',
      filename: 'cursor-pagination.js',
      code: `const activities = [
  { id: 'a1', at: '2026-03-01T10:00:00Z' }, { id: 'a2', at: '2026-03-01T10:00:00Z' },
  { id: 'a3', at: '2026-03-01T09:00:00Z' }, { id: 'a4', at: '2026-03-01T09:00:00Z' },
  { id: 'a5', at: '2026-03-01T09:00:00Z' }, { id: 'a6', at: '2026-02-28T18:00:00Z' },
  { id: 'a7', at: '2026-02-28T17:00:00Z' },
];
const encode = (item) => Buffer.from(JSON.stringify({ at: item.at, id: item.id })).toString('base64url');
function decode(cursor) {
  try {
    const c = JSON.parse(Buffer.from(cursor, 'base64url').toString());
    if (typeof c.at !== 'string' || typeof c.id !== 'string') throw new Error();
    return c;
  } catch {
    return null;
  }
}
// sort: newest first, then id descending as a unique tiebreaker
const sorted = [...activities].sort((x, y) => y.at.localeCompare(x.at) || y.id.localeCompare(x.id));
function getPage(cursor, limit) {
  const after = cursor ? decode(cursor) : null;
  if (cursor && !after) return { error: 'invalid cursor' };
  const rest = after ? sorted.filter((x) => x.at < after.at || (x.at === after.at && x.id < after.id)) : sorted;
  const items = rest.slice(0, limit + 1);                  // fetch one extra to know if there is more
  const hasNext = items.length > limit;
  const page = items.slice(0, limit);
  return { items: page.map((x) => x.id), nextCursor: hasNext ? encode(page.at(-1)) : null };
}

let cursor = null;
let n = 1;
do {
  const page = getPage(cursor, 3);
  console.log(\`page \${n++}:\`, JSON.stringify(page.items), 'next:', page.nextCursor ? 'cursor' : null);
  cursor = page.nextCursor;
} while (cursor);
console.log('tampered:', JSON.stringify(getPage('not-a-real-cursor', 3)));`,
      output: `page 1: ["a2","a1","a5"] next: cursor
page 2: ["a4","a3","a6"] next: cursor
page 3: ["a7"] next: null
tampered: {"error":"invalid cursor"}`,
      runnable: true,
      steps: [
        'Several items share timestamps, so sorting by time alone would make page boundaries ambiguous; the id tiebreaker makes the order unique.',
        'Fetching `limit + 1` items reveals whether another page exists without a separate count query.',
        'The cursor is opaque base64url so clients pass it back unchanged; it is validated because clients can send anything.',
        'In MongoDB, the matching index is `{ at: -1, _id: -1 }` and the filter uses `$or` with `$lt` as in the X block.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Course.find().skip(page * limit)', note: 'Off by one page; skip (page - 1) * limit.' },
    { code: '.sort({ createdAt: -1 }) only', note: 'Equal timestamps make order unstable; add _id as a tiebreaker.' },
    { code: '?limit=100000 accepted', note: 'Clients can dump the collection; cap the limit.' },
  ],
  realWorld: [
    'TUC uses offset pagination for admin user tables with page numbers, and cursor pagination for the activity feed, which is long and constantly growing.',
  ],
  mistakes: [
    { mistake: 'Using skip for infinite scroll over millions of documents.', fix: 'Use cursor pagination with an index.' },
    { mistake: 'Counting total documents on every request for huge collections.', fix: 'Return hasNext or cache counts.' },
  ],
  bestPractices: [
    'Cap limit and validate page parameters.',
    'Sort deterministically with a unique tiebreaker.',
    'Prefer cursors for deep or live feeds.',
  ],
  interview: [
    { level: 'beginner', question: 'How does offset pagination work?', answer: 'The client sends page and limit, and the server skips (page - 1) * limit items in a stable sort order and returns the next limit items, usually with total counts for page navigation.' },
    { level: 'beginner', question: 'What are the drawbacks of offset pagination?', answer: 'Deep pages are slow because skipped documents are still scanned, and inserts or deletions between requests shift items so users see duplicates or miss items.' },
    { level: 'intermediate', question: 'How does cursor-based pagination work?', answer: 'The server returns an opaque cursor encoding the last item\'s sort key, and the next request filters for items after that key using an index, giving consistent pages and constant performance at any depth.' },
    { level: 'intermediate', question: 'Why must pagination use a deterministic sort?', answer: 'Without a unique sort key, documents with equal values can be returned in different orders on each query, causing overlaps or gaps between pages; adding _id as a tiebreaker fixes it.' },
    { level: 'advanced', question: 'What metadata should a paginated response include?', answer: 'The data plus page and limit or a next cursor, and either total and totalPages or hasNext, possibly with links, so clients can render navigation without guessing.' },
    { level: 'scenario', question: 'An admin list endpoint becomes slow at page 5000. How do you fix it?', answer: 'Add an index matching the filter and sort, switch to cursor pagination or limit maximum page depth, avoid counting on every request, and offer search or filters instead of deep paging.' },
    { level: 'production', question: 'How would you implement infinite scroll in Angular with an Express API?', answer: 'The API returns items and a nextCursor, Angular keeps the cursor in a signal, requests the next page when the user nears the bottom, appends results, and stops when nextCursor is null.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Offset', task: 'Add page and limit with validation, cap and metadata to the courses endpoint.', expected: 'Metadata correct for all pages.' },
    { level: 'intermediate', title: 'Cursor', task: 'Implement cursor pagination for the activity feed with a compound sort.', expected: 'No duplicates after inserts.' },
    { level: 'advanced', title: 'Angular', task: 'Build infinite scroll with nextCursor.', expected: 'Feed loads incrementally.' },
  ],
  quiz: [
    { question: 'What is skip for page 3 with limit 10?', options: ['30', '20', '10'], answer: 1, explanation: 'Skip is (page - 1) * limit, so page 3 with limit 10 skips (3 - 1) * 10 = 20 documents.' },
    { question: 'Why add _id to the sort?', options: ['To speed up inserts', 'To make the order unique and stable', 'To hide ids'], answer: 1, explanation: 'Ties otherwise produce unstable pages.' },
    { question: 'Which pagination stays consistent when new items arrive?', options: ['Offset', 'Cursor', 'Neither'], answer: 1, explanation: 'Cursors anchor on the last seen key.' },
  ],
  diagrams: [],
};
