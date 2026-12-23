import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'pagination',
  title: 'Pagination',
  level: 'intermediate',
  minutes: 16,
  summary: 'How to return large collections in pages: offset and limit with page metadata, cursor pagination that stays correct while data changes, and RFC 8288 Link headers that tell a client where the next, previous, first and last pages are, plus the safety limits every list endpoint needs.',

  definition: [
    'Pagination splits a collection response into bounded pages that the client requests one at a time, using either an offset (skip N items) or an opaque cursor that marks the position after the last item returned.',
  ],
  why: [
    'Unbounded list endpoints are a performance and security risk (OWASP API4: unrestricted resource consumption), and the pagination style decides whether infinite scroll shows duplicates or skips items when new data arrives.',
  ],
  internals: [
    'Offset pagination: ?page=3&pageSize=20 or ?offset=40&limit=20. Easy to jump to any page and show totals, but the database still scans skipped rows, and inserts or deletes shift items between pages.',
    'Cursor (keyset) pagination: the server returns nextCursor encoding the sort key of the last item, and the next query uses WHERE id < :lastId ORDER BY id DESC LIMIT n. It uses an index, stays stable under inserts, but cannot jump to page 50.',
    'Cursors should be opaque (for example base64url-encoded JSON) so clients do not build them, and must be validated when decoded.',
    'Page metadata: page, pageSize, total and totalPages for offset style; nextCursor or hasMore for cursor style. Counting totals can be expensive on large tables, so some APIs omit them.',
    'Link header (RFC 8288): Link: <https://api.example/users?page=3>; rel="next", ... with rel values first, prev, next and last, as used by the GitHub API.',
    'Always clamp the page size to a maximum and default to a sensible value.',
  ],
  syntax: [
    {
      title: 'Pagination styles',
      level: 'beginner',
      language: 'text',
      code: `offset:  GET /students?page=3&limit=20      → { items, page, limit, total }
cursor:  GET /students?limit=20&after=eyJpZCI6NDJ9
         → { items, nextCursor: "eyJpZCI6NjJ9" }
headers: Link: </students?page=4&limit=20>; rel="next"`,
    },
  ],
  examples: [
    {
      title: 'Offset pagination with metadata',
      level: 'beginner',
      language: 'javascript',
      filename: 'offset.js',
      code: `const express = require('express');
const app = express();
const topics = Array.from({ length: 23 }, (_, i) => ({ id: i + 1, title: \`Topic \${i + 1}\` }));

app.get('/topics', (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page ?? '1', 10) || 1);
  const pageSize = Math.min(50, Math.max(1, Number.parseInt(req.query.pageSize ?? '10', 10) || 10));
  const start = (page - 1) * pageSize;
  const data = topics.slice(start, start + pageSize);
  res.json({ data: data.map((t) => t.id), meta: { page, pageSize, total: topics.length, totalPages: Math.ceil(topics.length / pageSize) } });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const query of ['', '?page=3', '?page=2&pageSize=5', '?page=9&pageSize=500']) {
    const body = await (await fetch(\`\${base}/topics\${query}\`)).json();
    console.log(query || '(none)', JSON.stringify(body.data), JSON.stringify(body.meta));
  }
  server.close();
});`,
      output: `(none) [1,2,3,4,5,6,7,8,9,10] {"page":1,"pageSize":10,"total":23,"totalPages":3}
?page=3 [21,22,23] {"page":3,"pageSize":10,"total":23,"totalPages":3}
?page=2&pageSize=5 [6,7,8,9,10] {"page":2,"pageSize":5,"total":23,"totalPages":5}
?page=9&pageSize=500 [] {"page":9,"pageSize":50,"total":23,"totalPages":1}`,
      runnable: true,
      steps: [
        'Run with `node offset.js` after `npm install express`.',
        'Invalid or missing values fall back to defaults, and a pageSize of 500 is clamped to 50, so a client cannot request the whole table.',
        'A page past the end returns an empty list with metadata rather than an error.',
      ],
    },
    {
      title: 'Cursor pagination that survives inserts',
      level: 'intermediate',
      language: 'javascript',
      filename: 'cursor.js',
      code: `const express = require('express');
const app = express();
const posts = [1, 2, 3, 4, 5, 6, 7, 8].map((id) => ({ id, title: \`Post \${id}\` }));
const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const decode = (cursor) => JSON.parse(Buffer.from(cursor, 'base64url').toString());

app.get('/posts', (req, res) => {
  const limit = 3;
  const after = req.query.cursor ? decode(req.query.cursor).id : Infinity;
  const sorted = [...posts].sort((a, b) => b.id - a.id).filter((p) => p.id < after);
  const data = sorted.slice(0, limit);
  const hasMore = sorted.length > limit;
  res.json({ data: data.map((p) => p.id), nextCursor: hasMore ? encode({ id: data.at(-1).id }) : null });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/posts\`;
  const first = await (await fetch(base)).json();
  console.log('page 1', JSON.stringify(first));
  posts.push({ id: 9, title: 'Post 9' });
  let cursor = first.nextCursor;
  for (let n = 2; cursor; n++) {
    const page = await (await fetch(\`\${base}?cursor=\${cursor}\`)).json();
    console.log(\`page \${n}\`, JSON.stringify(page));
    cursor = page.nextCursor;
  }
  const offsetPage2 = [...posts].sort((a, b) => b.id - a.id).slice(3, 6).map((p) => p.id);
  console.log('offset page 2 after insert', JSON.stringify(offsetPage2));
  server.close();
});`,
      output: `page 1 {"data":[8,7,6],"nextCursor":"eyJpZCI6Nn0"}
page 2 {"data":[5,4,3],"nextCursor":"eyJpZCI6M30"}
page 3 {"data":[2,1],"nextCursor":null}
offset page 2 after insert [6,5,4]`,
      runnable: true,
      steps: [
        'Run with `node cursor.js` after `npm install express`.',
        'The cursor is base64url-encoded JSON for the last id seen, so post 9 inserted after page 1 does not shift later pages.',
        'The last line shows the offset problem: after the insert, an offset-based page 2 repeats post 6. In a database the filter becomes `WHERE id < ? ORDER BY id DESC LIMIT 3` on an index; a production server would also reject a cursor that fails to decode with 400.',
      ],
    },
    {
      title: 'Link headers for page navigation',
      level: 'advanced',
      language: 'javascript',
      filename: 'link-header.js',
      code: `const express = require('express');
const app = express();
const total = 47;
const perPage = 20;

app.get('/users', (req, res) => {
  const page = Number(req.query.page ?? 1);
  const last = Math.ceil(total / perPage);
  const url = (p) => \`<https://api.tuc.example/users?page=\${p}&per_page=\${perPage}>\`;
  const rels = [];
  if (page > 1) rels.push(\`\${url(1)}; rel="first"\`, \`\${url(page - 1)}; rel="prev"\`);
  if (page < last) rels.push(\`\${url(page + 1)}; rel="next"\`, \`\${url(last)}; rel="last"\`);
  res.set('Link', rels.join(', ')).set('X-Total-Count', String(total)).json([]);
});

function parseLink(header) {
  return Object.fromEntries(header.split(', ').map((part) => {
    const [, href, rel] = part.match(/<([^>]+)>; rel="(\\w+)"/);
    return [rel, new URL(href).searchParams.get('page')];
  }));
}

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const page of [1, 2, 3]) {
    const res = await fetch(\`\${base}/users?page=\${page}\`);
    const link = res.headers.get('link');
    console.log(\`page \${page} total \${res.headers.get('x-total-count')}\`, JSON.stringify(parseLink(link)));
    if (page === 3) console.log(link);
  }
  server.close();
});`,
      output: `page 1 total 47 {"next":"2","last":"3"}
page 2 total 47 {"first":"1","prev":"1","next":"3","last":"3"}
page 3 total 47 {"first":"1","prev":"2"}
<https://api.tuc.example/users?page=1&per_page=20>; rel="first", <https://api.tuc.example/users?page=2&per_page=20>; rel="prev"`,
      runnable: true,
      steps: [
        'Run with `node link-header.js` after `npm install express`; the body is empty because the example is about headers.',
        'The server only emits relations that exist: page 1 has no prev, the last page has no next.',
        'Clients follow the URLs instead of building them; browsers need `Access-Control-Expose-Headers: Link, X-Total-Count` to read these headers cross-origin.',
      ],
    },
  ],
  lineByLine: [
    { code: '`Math.min(50, ...)`', note: 'Caps the page size to protect the database.' },
    { code: '`Buffer.from(...).toString(\'base64url\')`', note: 'Makes an opaque, URL-safe cursor.' },
    { code: '`rel="next"`', note: 'An RFC 8288 link relation the client can follow.' },
  ],
  realWorld: [
    'TUC\'s activity feed is a good fit for cursor pagination because new events arrive constantly, while the admin user table can use page numbers.',
  ],
  mistakes: [
    { mistake: 'Returning every row when no limit is given.', fix: 'Default to a small page and enforce a maximum.' },
    { mistake: 'Using offset pagination for a live feed.', fix: 'Use a cursor on a stable, indexed sort key.' },
    { mistake: 'Letting clients build or edit cursors.', fix: 'Keep cursors opaque and validate them on decode.' },
  ],
  bestPractices: [
    'Always enforce a maximum page size.',
    'Prefer cursors for feeds and infinite scroll.',
    'Keep cursors opaque and validate them.',
  ],
  interview: [
    { level: 'beginner', question: 'Compare offset and cursor pagination.', answer: 'Offset allows jumping to any page and showing totals but slows down on deep pages and shifts under inserts; cursor pagination is fast via an index and stable under change but only moves forward or back.' },
    { level: 'beginner', question: 'Why do deep offsets become slow in SQL and MongoDB?', answer: 'OFFSET and skip still read and discard every skipped row or document, so page 10,000 costs far more than page 1, whereas a keyset filter seeks directly through the index.' },
    { level: 'intermediate', question: 'What must a cursor encode and why should it be opaque?', answer: 'It encodes the sort key values of the last returned item, plus a tie-breaker such as the id; opacity lets the server change the format and prevents clients from forging positions.' },
    { level: 'intermediate', question: 'How does the Link header help API clients?', answer: 'RFC 8288 Link headers give ready-made URLs with rel values such as next and last, so clients navigate without constructing URLs and the server can change parameters freely.' },
    { level: 'advanced', question: 'Why must a list endpoint enforce a maximum page size?', answer: 'Without a cap, one request can ask for millions of rows, exhausting memory and database time; OWASP lists unrestricted resource consumption as a top API risk.' },
    { level: 'scenario', question: 'Users report duplicate items while scrolling a feed that loads page=2, page=3 and so on. What is happening and how do you fix it?', answer: 'New items inserted at the top push older ones onto the next offset page, so they appear twice; switch the feed to cursor pagination keyed on created time plus id.' },
    { level: 'production', question: 'How do you paginate when the sort key is not unique, such as createdAt?', answer: 'Add a unique tie-breaker such as the id to the order and the cursor, and filter with (createdAt, id) < (lastCreatedAt, lastId) so rows with equal timestamps are neither skipped nor repeated.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Offset', task: 'Add page and pageSize with clamping and metadata to a list endpoint.', expected: 'Totals are correct.' },
    { level: 'intermediate', title: 'Cursor', task: 'Convert a feed endpoint to base64url cursors keyed on createdAt and id.', expected: 'No duplicates after inserts.' },
    { level: 'advanced', title: 'Links', task: 'Emit Link and X-Total-Count headers and expose them through CORS.', expected: 'The Angular client reads next.' },
  ],
  quiz: [
    { question: 'Which pagination stays stable under inserts?', options: ['Offset', 'Cursor', 'Random'], answer: 1, explanation: 'Cursors resume after a fixed sort key value.' },
    { question: 'Which RFC defines the Link header?', options: ['RFC 7396', 'RFC 8288', 'RFC 9457'], answer: 1, explanation: 'RFC 8288 defines web linking and link relations.' },
    { question: 'Why clamp pageSize?', options: ['For prettier JSON', 'To bound resource use', 'To enable caching'], answer: 1, explanation: 'Unbounded pages can exhaust memory and the database.' },
  ],
  diagrams: [],
};
