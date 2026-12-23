import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'mongodb',
  topicId: 'pagination',
  title: 'Pagination with skip and limit',
  level: 'intermediate',
  minutes: 14,
  summary: 'Paginating MongoDB 8.0 results: offset pagination with skip() and limit(), counting totals with countDocuments, why large skips get slower and drift when data changes, and range-based (keyset) pagination using the last seen sort values, including an opaque cursor token for APIs.',

  definition: [
    'Pagination splits a large result set into pages; offset pagination skips a number of documents, while range-based pagination asks for documents after the last one the client has already seen.',
  ],
  why: [
    'Returning all documents at once overwhelms the server, network and client; choosing between offset and range-based pagination decides whether deep pages stay fast and whether users see duplicates or miss items.',
  ],
  internals: [
    'Offset: `find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)`.',
    '`skip(n)` still walks past n documents or index keys, so page 10 000 costs much more than page 1.',
    'Totals: `countDocuments(filter)` is accurate but scans; `estimatedDocumentCount()` is instant but ignores filters.',
    'Range-based (keyset): sort by a unique combination such as `{ createdAt: -1, _id: -1 }` and ask for `{ $or: [{ createdAt: { $lt: last.createdAt } }, { createdAt: last.createdAt, _id: { $lt: last._id } }] }`.',
    'Keyset pages cost the same at any depth when the sort fields are indexed, and inserts at the top do not shift later pages.',
    'APIs usually return an opaque `nextCursor` (for example base64url-encoded last values) and `hasMore`, fetching `limit + 1` documents to know whether another page exists.',
  ],
  syntax: [
    {
      title: 'skip and limit',
      level: 'beginner',
      language: 'javascript',
      code: `const page = 3, limit = 10
db.students.find(filter).sort({ _id: 1 }).skip((page - 1) * limit).limit(limit)
db.students.countDocuments(filter)                    // total for page count
db.students.find({ _id: { $gt: lastSeenId } }).sort({ _id: 1 }).limit(limit)   // range-based`,
    },
  ],
  examples: [
    {
      title: 'Offset pagination with totals',
      level: 'beginner',
      language: 'javascript',
      filename: 'offset.mongosh.js',
      code: `for (let i = 1; i <= 25; i++) db.posts.insertOne({ _id: i, title: \`Post \${i}\` })
const page = 3, limit = 10
db.posts.find({}, { title: 1 }).sort({ _id: 1 }).skip((page - 1) * limit).limit(limit)
db.posts.countDocuments()
Math.ceil(db.posts.countDocuments() / limit)`,
      output: `{ acknowledged: true, insertedId: 25 }
[
  { _id: 21, title: 'Post 21' },
  { _id: 22, title: 'Post 22' },
  { _id: 23, title: 'Post 23' },
  { _id: 24, title: 'Post 24' },
  { _id: 25, title: 'Post 25' }
]
25
3`,
      steps: [
        'Page 3 skips 20 documents and returns the remaining 5.',
        'The total count lets the UI show "Page 3 of 3"; it is a second query, so cache it or omit it for very large collections.',
        'Sorting on `_id` makes the order deterministic.',
      ],
    },
    {
      title: 'Keyset pagination with an opaque cursor',
      level: 'intermediate',
      language: 'javascript',
      filename: 'keyset.js',
      code: `const posts = [];
for (let i = 1; i <= 7; i++) posts.push({ _id: i, createdAt: Date.UTC(2026, 0, Math.ceil(i / 2)) });
posts.sort((a, b) => b.createdAt - a.createdAt || b._id - a._id);     // sort { createdAt: -1, _id: -1 }

const encode = (doc) => Buffer.from(JSON.stringify([doc.createdAt, doc._id])).toString('base64url');
const decode = (cursor) => JSON.parse(Buffer.from(cursor, 'base64url').toString());

function filterFor(cursor) {
  if (!cursor) return () => true;
  const [createdAt, id] = decode(cursor);
  // the MongoDB filter: { $or: [{ createdAt: { $lt: createdAt } }, { createdAt, _id: { $lt: id } }] }
  return (d) => d.createdAt < createdAt || (d.createdAt === createdAt && d._id < id);
}

function page(cursor, limit = 3) {
  const rows = posts.filter(filterFor(cursor)).slice(0, limit + 1);
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  return { ids: items.map((d) => d._id), hasMore, nextCursor: hasMore ? encode(items.at(-1)) : null };
}

let cursor = null;
do {
  const p = page(cursor);
  console.log(JSON.stringify(p.ids), 'hasMore:', p.hasMore);
  cursor = p.nextCursor;
} while (cursor);`,
      output: `[7,6,5] hasMore: true
[4,3,2] hasMore: true
[1] hasMore: false`,
      runnable: true,
      steps: [
        'Posts 5 and 6 share a date, as do 3 and 4; the `_id` tie-breaker in both the sort and the filter keeps them in a stable order.',
        'Fetching `limit + 1` rows answers "is there another page?" without a count query.',
        'The cursor is base64url JSON so clients treat it as opaque; in production also validate its shape after decoding, because clients can send anything.',
      ],
    },
    {
      title: 'Why offset pages drift when new items arrive',
      level: 'advanced',
      language: 'javascript',
      filename: 'drift.js',
      code: `let feed = [5, 4, 3, 2, 1].map((id) => ({ _id: id }));     // newest first
const offsetPage = (page, limit) => feed.slice((page - 1) * limit, page * limit).map((d) => d._id);
const keysetPage = (afterId, limit) => feed.filter((d) => afterId === null || d._id < afterId).slice(0, limit).map((d) => d._id);

const firstOffset = offsetPage(1, 2);
const firstKeyset = keysetPage(null, 2);
console.log('page 1:', firstOffset);

feed = [{ _id: 7 }, { _id: 6 }, ...feed];                 // two new posts arrive before the user loads page 2

const secondOffset = offsetPage(2, 2);
const secondKeyset = keysetPage(firstKeyset.at(-1), 2);
console.log('offset page 2:', secondOffset, 'repeats:', secondOffset.filter((id) => firstOffset.includes(id)));
console.log('keyset page 2:', secondKeyset, 'repeats:', secondKeyset.filter((id) => firstKeyset.includes(id)));`,
      output: `page 1: [ 5, 4 ]
offset page 2: [ 5, 4 ] repeats: [ 5, 4 ]
keyset page 2: [ 3, 2 ] repeats: []`,
      runnable: true,
      steps: [
        'With offset pagination, the two new posts push items down, so page 2 shows exactly what the user already saw.',
        'Keyset pagination asks for "older than id 4", which is unaffected by inserts at the top.',
        'Deletes cause the opposite problem with offsets: items shift up and one is skipped.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Allowing ?limit=100000', note: 'Huge responses; clamp limit on the server.' },
    { code: 'Deep pages with skip on millions of documents', note: 'Each page scans all skipped keys; use keyset pagination.' },
    { code: 'Paginating without a deterministic sort', note: 'Duplicates and gaps across pages; sort on a unique combination.' },
  ],
  realWorld: [
    'TUC uses offset pagination for small, stable lists such as search results, and cursor pagination for the activity feed, which grows constantly.',
  ],
  mistakes: [
    { mistake: 'Counting the whole collection on every page request.', fix: 'Cache counts or return hasMore instead.' },
    { mistake: 'Exposing raw sort values as the cursor format contract.', fix: 'Use an opaque, validated token.' },
  ],
  bestPractices: [
    'Cap the page size on the server.',
    'Sort on a unique combination that is indexed.',
    'Prefer keyset pagination for feeds and large collections.',
  ],
  interview: [
    { level: 'beginner', question: 'How does skip and limit pagination work?', answer: 'The query is sorted, `skip((page - 1) * size)` discards earlier documents and `limit(size)` returns one page, with an optional count query to compute the total number of pages.' },
    { level: 'beginner', question: 'Why does skip get slower for deep pages?', answer: 'MongoDB must still walk through every skipped document or index entry before returning results, so the cost grows linearly with the offset.' },
    { level: 'intermediate', question: 'What is range-based or keyset pagination?', answer: 'Instead of an offset, the client sends the sort values of the last item it received and the query asks for documents strictly after them, which an index can seek to directly.' },
    { level: 'intermediate', question: 'How do you know whether there is a next page without counting?', answer: 'Request one more document than the page size; if it comes back there is another page, and it is dropped from the response.' },
    { level: 'advanced', question: 'What is the difference between countDocuments and estimatedDocumentCount?', answer: 'countDocuments runs the filter and returns an exact count, while estimatedDocumentCount reads collection metadata quickly but cannot apply a filter and may be approximate after unclean shutdowns.' },
    { level: 'scenario', question: 'Users scrolling the activity feed see the same items twice. What is happening and how do you fix it?', answer: 'New items inserted at the top shift offset pages, so the next skip returns already-seen documents; switch to keyset pagination on createdAt and _id.' },
    { level: 'production', question: 'How would you design pagination for an admin table that needs page numbers and a feed that needs infinite scroll?', answer: 'Use offset pagination with a capped page size and cached totals for the admin table, and cursor-based pagination with hasMore and an opaque cursor for the feed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Offset', task: 'Implement ?page and ?limit with clamping and totals.', expected: 'Out-of-range pages return empty.' },
    { level: 'intermediate', title: 'Keyset', task: 'Implement cursor pagination for a feed.', expected: 'No duplicates when items are inserted.' },
    { level: 'advanced', title: 'Measure', task: 'Compare explain stats for page 1 and page 500 with skip.', expected: 'totalKeysExamined grows.' },
  ],
  quiz: [
    { question: 'What problem does keyset pagination solve?', options: ['Sorting', 'Slow deep pages and drift from inserts', 'Projection'], answer: 1, explanation: 'It seeks directly after the last item.' },
    { question: 'Why fetch limit + 1 documents?', options: ['For caching', 'To know if another page exists', 'To include the cursor'], answer: 1, explanation: 'The extra row signals hasMore.' },
    { question: 'What must a paginated sort include?', options: ['A text index', 'A unique tie-breaker such as _id', 'A collation'], answer: 1, explanation: 'Unique order prevents gaps and repeats.' },
  ],
  diagrams: [],
};
