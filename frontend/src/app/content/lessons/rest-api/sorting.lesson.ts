import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'sorting',
  title: 'Sorting',
  level: 'beginner',
  minutes: 12,
  summary: 'How clients choose the order of a collection with a sort parameter: the common sort=-minutes convention for descending order, multi-field sorts such as sort=level,-minutes, a unique tie-breaker for stable pages, and safely translating the parameter into SQL ORDER BY or a MongoDB sort document through an allow-list.',

  definition: [
    'Sorting lets a client request a collection ordered by one or more fields, each ascending or descending, typically through a sort query parameter where a leading minus sign means descending.',
  ],
  why: [
    'Sorting in the browser only works for the current page; server-side sorting must cooperate with pagination, and building ORDER BY clauses from raw input is a classic SQL injection path.',
  ],
  internals: [
    'Convention: ?sort=title for ascending, ?sort=-createdAt for descending, comma-separated for multiple fields (JSON:API uses this style). Alternatives include sortBy=title&order=desc.',
    'Multi-field sorts compare by the first field, then use the next field only to break ties.',
    'Always append a unique tie-breaker such as id; without it, rows with equal values can come back in different orders, and cursor or offset pages skip or repeat them.',
    'Column names cannot be bound as SQL parameters, so the server must map allowed names to fixed column expressions; values never come from the user directly.',
    'Indexes should match the common sort order, for example a compound index on (level, minutes DESC, id), so the database avoids an in-memory sort.',
  ],
  syntax: [
    {
      title: 'Sort parameter',
      level: 'beginner',
      language: 'text',
      code: `GET /courses?sort=fee                ascending
GET /courses?sort=-fee               descending
GET /courses?sort=-rating,title      several keys, in priority order
Only allow-listed fields; add a unique tie-breaker such as id.`,
    },
  ],
  examples: [
    {
      title: 'Single-field sort with a minus prefix',
      level: 'beginner',
      language: 'javascript',
      filename: 'sort.js',
      code: `const express = require('express');
const app = express();
const courses = [
  { id: 'java', title: 'Java', minutes: 40 },
  { id: 'sql', title: 'SQL', minutes: 25 },
  { id: 'angular', title: 'Angular', minutes: 60 },
];
const sortable = ['title', 'minutes'];

app.get('/courses', (req, res) => {
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'title';
  const desc = sort.startsWith('-');
  const field = desc ? sort.slice(1) : sort;
  if (!sortable.includes(field)) return res.status(400).json({ title: \`Cannot sort by \${field}\` });
  const sorted = [...courses].sort((a, b) => {
    const cmp = typeof a[field] === 'number' ? a[field] - b[field] : a[field].localeCompare(b[field]);
    return desc ? -cmp : cmp;
  });
  res.json(sorted.map((c) => c.id));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const query of ['', '?sort=minutes', '?sort=-minutes', '?sort=password']) {
    const res = await fetch(\`\${base}/courses\${query}\`);
    console.log(res.status, query || '(default)', JSON.stringify(await res.json()));
  }
  server.close();
});`,
      output: `200 (default) ["angular","java","sql"]
200 ?sort=minutes ["sql","java","angular"]
200 ?sort=-minutes ["angular","java","sql"]
400 ?sort=password {"title":"Cannot sort by password"}`,
      runnable: true,
      steps: [
        'Run with `node sort.js` after `npm install express`.',
        'The default order is by title; a leading minus reverses the comparison.',
        'Fields outside the allow-list are rejected, so clients cannot sort by, and so probe, hidden fields.',
      ],
    },
    {
      title: 'Multi-field sort with a tie-breaker',
      level: 'intermediate',
      language: 'javascript',
      filename: 'multi-sort.js',
      code: `const express = require('express');
const app = express();
const lessons = [
  { id: 1, level: 'intermediate', minutes: 30, title: 'Routing' },
  { id: 2, level: 'beginner', minutes: 20, title: 'Components' },
  { id: 3, level: 'intermediate', minutes: 45, title: 'Signals' },
  { id: 4, level: 'beginner', minutes: 20, title: 'Bindings' },
  { id: 5, level: 'advanced', minutes: 60, title: 'SSR' },
];
const rank = { beginner: 1, intermediate: 2, advanced: 3 };
const keys = { id: (l) => l.id, level: (l) => rank[l.level], minutes: (l) => l.minutes, title: (l) => l.title };

function parseSort(param) {
  return param.split(',').map((part) => {
    const desc = part.startsWith('-');
    const field = desc ? part.slice(1) : part;
    if (!Object.hasOwn(keys, field)) throw new Error(\`Cannot sort by \${field}\`);
    return { field, dir: desc ? -1 : 1 };
  });
}
const comparator = (specs) => (a, b) => {
  for (const { field, dir } of [...specs, { field: 'id', dir: 1 }]) {
    const x = keys[field](a);
    const y = keys[field](b);
    if (x < y) return -dir;
    if (x > y) return dir;
  }
  return 0;
};

app.get('/lessons', (req, res) => {
  try {
    const specs = parseSort(String(req.query.sort ?? 'id'));
    res.json([...lessons].sort(comparator(specs)).map((l) => l.id));
  } catch (err) {
    res.status(400).json({ title: err.message });
  }
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const query of ['?sort=level,-minutes', '?sort=minutes,title', '?sort=-level,title', '?sort=level,salary']) {
    const res = await fetch(\`\${base}/lessons\${query}\`);
    console.log(res.status, query, JSON.stringify(await res.json()));
  }
  server.close();
});`,
      output: `200 ?sort=level,-minutes [2,4,3,1,5]
200 ?sort=minutes,title [4,2,1,3,5]
200 ?sort=-level,title [5,1,3,4,2]
400 ?sort=level,salary {"title":"Cannot sort by salary"}`,
      runnable: true,
      steps: [
        'Run with `node multi-sort.js` after `npm install express`.',
        'Levels sort by rank, not alphabetically, because each sortable field maps to a key function.',
        'In the first query lessons 2 and 4 tie on level and minutes, so the appended id tie-breaker decides; without it their order could change between requests.',
      ],
    },
    {
      title: 'Translating sort into SQL and MongoDB safely',
      level: 'advanced',
      language: 'javascript',
      filename: 'sort-translate.js',
      code: `const fields = {
  title: { sql: 'c.title', mongo: 'title' },
  minutes: { sql: 'c.duration_minutes', mongo: 'durationMinutes' },
  created: { sql: 'c.created_at', mongo: 'createdAt' },
};

function parseSort(param) {
  return param.split(',').map((part) => {
    const desc = part.startsWith('-');
    const name = desc ? part.slice(1) : part;
    if (!Object.hasOwn(fields, name)) throw new Error(\`400 Cannot sort by "\${name}"\`);
    return { ...fields[name], desc };
  });
}
const toSql = (specs) => 'ORDER BY ' + [...specs.map((s) => \`\${s.sql} \${s.desc ? 'DESC' : 'ASC'}\`), 'c.id ASC'].join(', ');
const toMongo = (specs) => ({ ...Object.fromEntries(specs.map((s) => [s.mongo, s.desc ? -1 : 1])), _id: 1 });

for (const param of ['-created', 'minutes,-title', 'title;DROP TABLE courses']) {
  try {
    const specs = parseSort(param);
    console.log(toSql(specs));
    console.log(JSON.stringify(toMongo(specs)));
  } catch (err) {
    console.log(err.message);
  }
}`,
      output: `ORDER BY c.created_at DESC, c.id ASC
{"createdAt":-1,"_id":1}
ORDER BY c.duration_minutes ASC, c.title DESC, c.id ASC
{"durationMinutes":1,"title":-1,"_id":1}
400 Cannot sort by "title;DROP TABLE courses"`,
      runnable: true,
      steps: [
        'Run with `node sort-translate.js`; no packages are needed.',
        'API field names map to fixed column expressions, so user text never becomes SQL, and the injection attempt is rejected as an unknown field.',
        'Both renderers append the primary key as a tie-breaker; the MongoDB object can be passed to `find().sort()` or a `$sort` stage.',
      ],
    },
  ],
  lineByLine: [
    { code: '`sort.startsWith(\'-\')`', note: 'The common convention for descending order.' },
    { code: '`[...specs, { field: \'id\', dir: 1 }]`', note: 'Appends a unique tie-breaker.' },
    { code: '`Object.hasOwn(fields, name)`', note: 'Maps only allowed names to fixed column expressions.' },
  ],
  realWorld: [
    'TUC\'s lesson lists accept sort=title or sort=-minutes, always ending with the topic id so pagination stays stable.',
  ],
  mistakes: [
    { mistake: 'Concatenating the sort parameter into ORDER BY.', fix: 'Map allowed names to fixed columns.' },
    { mistake: 'Sorting by a non-unique field alone.', fix: 'Add the id as a final tie-breaker.' },
    { mistake: 'Sorting the current page in the browser.', fix: 'Sort on the server before paginating.' },
  ],
  bestPractices: [
    'Allow-list sortable fields.',
    'Always add a unique tie-breaker.',
    'Index the common sort orders.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the common convention for a sort query parameter?', answer: 'A comma-separated list of field names where a leading minus means descending, such as sort=level,-createdAt, as used by JSON:API and many public APIs.' },
    { level: 'beginner', question: 'Why is a tie-breaker field needed when sorting?', answer: 'Databases do not guarantee the order of rows with equal sort values, so pages can repeat or skip items; adding a unique column such as id makes the order total and deterministic.' },
    { level: 'intermediate', question: 'Why can\'t you use a prepared statement parameter for ORDER BY columns?', answer: 'Bind parameters substitute values, not identifiers, so a column name must be chosen by server code from an allow-list that maps API names to fixed SQL expressions.' },
    { level: 'intermediate', question: 'How does indexing relate to sorting?', answer: 'If an index matches the filter and sort order, such as (level, minutes DESC, id), the database reads rows already ordered; otherwise it sorts in memory or on disk, which is slow for large results.' },
    { level: 'advanced', question: 'How do you sort by an enum such as beginner, intermediate and advanced?', answer: 'Map each value to a rank and sort by the rank, in code or with a CASE expression or stored numeric column, because alphabetical order would put advanced first.' },
    { level: 'scenario', question: 'A paginated list shows the same item on pages 2 and 3 when sorted by price. Why, and how do you fix it?', answer: 'Many items share a price, and the database returns ties in an unstable order between queries; add the id as a secondary sort key and index it with price.' },
    { level: 'production', question: 'Where should sorting happen when an API is paginated?', answer: 'On the server, before applying the limit, because sorting only the returned page in the browser produces a locally ordered page rather than the globally correct one.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sort', task: 'Add a sort parameter with a minus prefix and an allow-list to a list endpoint.', expected: 'Invalid fields return 400.' },
    { level: 'intermediate', title: 'Multi', task: 'Support multi-field sorting with an id tie-breaker and tests for ties.', expected: 'Ties are deterministic.' },
    { level: 'advanced', title: 'Translate', task: 'Map sort parameters to SQL and MongoDB, with an index matching the default order.', expected: 'EXPLAIN shows index use.' },
  ],
  quiz: [
    { question: 'What does sort=-minutes mean?', options: ['Exclude minutes', 'Minutes descending', 'Minutes ascending'], answer: 1, explanation: 'The minus prefix means descending order.' },
    { question: 'Why add id as the last sort key?', options: ['To hide duplicates', 'To make the order deterministic', 'To speed up JSON'], answer: 1, explanation: 'A unique key removes ambiguous ties.' },
    { question: 'Can a column name be a bind parameter?', options: ['Yes, always', 'No, use an allow-list', 'Only in MySQL'], answer: 1, explanation: 'Bind parameters substitute values, not identifiers.' },
  ],
  diagrams: [],
};
