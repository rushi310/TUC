import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'filtering',
  title: 'Filtering',
  level: 'intermediate',
  minutes: 14,
  summary: 'How clients narrow a collection with query parameters: exact-match filters, range operators such as minutes[gte]=30, strict allow-lists and type checks that block NoSQL operator injection, and when a dedicated search endpoint with escaped, length-limited input is the better design.',

  definition: [
    'Filtering lets a client request only the items of a collection that satisfy conditions expressed in the query string, such as /courses?level=beginner&tag=java, without the server returning everything.',
  ],
  why: [
    'Without server-side filtering, clients download whole tables and filter in the browser, which is slow and leaks data; badly implemented filtering passes raw query objects into database queries and creates injection holes.',
  ],
  internals: [
    'Exact filters: one query parameter per field, combined with AND; repeated parameters (?tag=a&tag=b) usually mean OR within one field, and must be handled deliberately because parsers turn them into arrays.',
    'Operators: bracket style (minutes[gte]=30), suffix style (minMinutes=30) or a filter expression language; choose one convention and document it in OpenAPI.',
    'Express 5 uses the "simple" query parser (node:querystring) by default, so minutes[gte] stays a literal key. With the "extended" qs parser, ?level[$ne]=x becomes an object; passed straight to MongoDB it becomes an injected $ne operator.',
    'Always allow-list filterable fields, coerce and validate each value\'s type, and reject unknown parameters with 400 so typos do not silently return everything.',
    'Search endpoints (/search?q=...) handle free text: trim, enforce length limits, escape regular-expression metacharacters, and in production use a text index (MongoDB $text, PostgreSQL full-text search) or a search engine.',
  ],
  syntax: [
    {
      title: 'Filter query parameters',
      level: 'beginner',
      language: 'text',
      code: `GET /courses?level=beginner                      equality
GET /courses?level=beginner,intermediate         any of
GET /courses?fee[gte]=1000&fee[lte]=5000         ranges
GET /courses?q=node                              text search
GET /courses?startsAfter=2026-07-01              dates in ISO 8601`,
    },
  ],
  examples: [
    {
      title: 'Exact-match filters with an allow-list',
      level: 'beginner',
      language: 'javascript',
      filename: 'filter.js',
      code: `const express = require('express');
const app = express();
const courses = [
  { id: 1, title: 'Java Basics', level: 'beginner', tags: ['java'] },
  { id: 2, title: 'Spring Boot', level: 'intermediate', tags: ['java', 'spring'] },
  { id: 3, title: 'Angular Signals', level: 'intermediate', tags: ['angular'] },
  { id: 4, title: 'SQL Joins', level: 'beginner', tags: ['sql'] },
];
const allowed = ['level', 'tag'];

app.get('/courses', (req, res) => {
  const unknown = Object.keys(req.query).filter((k) => !allowed.includes(k));
  if (unknown.length) return res.status(400).json({ title: \`Unknown filter: \${unknown.join(', ')}\` });
  const { level, tag } = req.query;
  const data = courses.filter((c) => (!level || c.level === level) && (!tag || c.tags.includes(tag)));
  res.json(data.map((c) => c.id));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const query of ['', '?level=beginner', '?level=intermediate&tag=java', '?tag=python', '?author=asha']) {
    const res = await fetch(\`\${base}/courses\${query}\`);
    console.log(res.status, query || '(none)', JSON.stringify(await res.json()));
  }
  server.close();
});`,
      output: `200 (none) [1,2,3,4]
200 ?level=beginner [1,4]
200 ?level=intermediate&tag=java [2]
200 ?tag=python []
400 ?author=asha {"title":"Unknown filter: author"}`,
      runnable: true,
      steps: [
        'Run with `node filter.js` after `npm install express`.',
        'Filters combine with AND, and a filter that matches nothing returns an empty list with 200, not 404.',
        'The unknown author parameter is rejected instead of being ignored, so a client typo cannot silently return the full collection.',
      ],
    },
    {
      title: 'Range operators with type checks',
      level: 'intermediate',
      language: 'javascript',
      filename: 'operators.js',
      code: `const express = require('express');
const app = express();
const lessons = [
  { id: 'a', minutes: 15, level: 'beginner' },
  { id: 'b', minutes: 30, level: 'beginner' },
  { id: 'c', minutes: 45, level: 'intermediate' },
  { id: 'd', minutes: 90, level: 'advanced' },
];
const ops = { gte: (a, b) => a >= b, lte: (a, b) => a <= b, ne: (a, b) => a !== b };
const fields = { minutes: Number, level: String };

function parseFilters(query) {
  const filters = [];
  for (const [key, raw] of Object.entries(query)) {
    const m = key.match(/^(\\w+)(?:\\[(gte|lte|ne)\\])?$/);
    if (!m || !Object.hasOwn(fields, m[1])) throw new Error(\`unsupported filter \${key}\`);
    if (typeof raw !== 'string') throw new Error(\`\${key} must appear once\`);
    const value = fields[m[1]](raw);
    if (Number.isNaN(value)) throw new Error(\`\${key} must be a number\`);
    filters.push({ field: m[1], op: m[2] ?? 'eq', value });
  }
  return filters;
}

app.get('/lessons', (req, res) => {
  let filters;
  try {
    filters = parseFilters(req.query);
  } catch (err) {
    return res.status(400).json({ title: err.message });
  }
  const match = (l) => filters.every(({ field, op, value }) => (op === 'eq' ? l[field] === value : ops[op](l[field], value)));
  res.json(lessons.filter(match).map((l) => l.id));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const queries = ['?minutes[gte]=30', '?minutes[gte]=20&minutes[lte]=60', '?level[ne]=beginner',
    '?minutes[gte]=abc', '?level=beginner&level=advanced', '?password[gte]=1'];
  for (const query of queries) {
    const res = await fetch(\`\${base}/lessons\${query}\`);
    console.log(res.status, query, JSON.stringify(await res.json()));
  }
  server.close();
});`,
      output: `200 ?minutes[gte]=30 ["b","c","d"]
200 ?minutes[gte]=20&minutes[lte]=60 ["b","c"]
200 ?level[ne]=beginner ["c","d"]
400 ?minutes[gte]=abc {"title":"minutes[gte] must be a number"}
400 ?level=beginner&level=advanced {"title":"level must appear once"}
400 ?password[gte]=1 {"title":"unsupported filter password[gte]"}`,
      runnable: true,
      steps: [
        'Run with `node operators.js` after `npm install express`; Express 5\'s default simple query parser keeps `minutes[gte]` as a literal key, which the regular expression splits into field and operator.',
        '`Object.hasOwn` rather than `in` stops keys such as `constructor` from passing the allow-list.',
        'Values are coerced to the field\'s type, arrays from repeated parameters are rejected, and only known operators reach the comparison, so nothing user-controlled becomes a database operator.',
      ],
    },
    {
      title: 'A search endpoint with escaped input',
      level: 'advanced',
      language: 'javascript',
      filename: 'search.js',
      code: `const express = require('express');
const app = express();
const topics = ['Angular Signals', 'Signal Forms', 'C++ Pointers', 'Java Streams', 'Spring Security'];
const escapeRegExp = (s) => s.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');

app.get('/search', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2 || q.length > 50) return res.status(400).json({ title: 'q must be 2 to 50 characters' });
  const pattern = new RegExp(escapeRegExp(q), 'i');
  const results = topics
    .filter((t) => pattern.test(t))
    .map((t) => ({ title: t, score: t.toLowerCase().startsWith(q.toLowerCase()) ? 2 : 1 }))
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  res.json({ q, results: results.map((r) => r.title) });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const query of ['?q=signal', '?q=c%2B%2B', '?q=s', '?q=.*']) {
    const res = await fetch(\`\${base}/search\${query}\`);
    console.log(res.status, JSON.stringify(await res.json()));
  }
  server.close();
});`,
      output: `200 {"q":"signal","results":["Signal Forms","Angular Signals"]}
200 {"q":"c++","results":["C++ Pointers"]}
400 {"title":"q must be 2 to 50 characters"}
200 {"q":".*","results":[]}`,
      runnable: true,
      steps: [
        'Run with `node search.js` after `npm install express`.',
        '`c++` must be sent as `c%2B%2B`, because a raw `+` in a query string decodes to a space; unescaped, `new RegExp(\'c++\')` would throw "Nothing to repeat".',
        'Escaping makes `.*` a literal search instead of match-everything, and prefix matches rank first. With MongoDB the same escaped string goes into `$regex`, or a text index replaces the regular expression.',
      ],
    },
  ],
  lineByLine: [
    { code: '`Object.hasOwn(fields, m[1])`', note: 'Allow-lists fields without trusting the prototype chain.' },
    { code: '`typeof raw !== \'string\'`', note: 'Rejects arrays and objects produced by repeated or bracketed parameters.' },
    { code: '`s.replace(/[.*+?^${}()|[\\]\\\\]/g, \'\\\\$&\')`', note: 'Escapes regular-expression metacharacters in user input.' },
  ],
  realWorld: [
    'TUC\'s planned GET /api/v1/topics?domain=angular&level=beginner uses allow-listed exact filters, while GET /api/v1/search?q= serves the command palette search.',
  ],
  mistakes: [
    { mistake: 'Passing req.query directly into a MongoDB find().', fix: 'Build the filter from allow-listed fields and validated values.' },
    { mistake: 'Ignoring unknown filter parameters.', fix: 'Return 400 so mistakes are visible.' },
    { mistake: 'Building a RegExp from raw user text.', fix: 'Escape it and limit its length to avoid errors and ReDoS.' },
  ],
  bestPractices: [
    'Allow-list filter fields and reject unknown ones.',
    'Validate and coerce every filter value.',
    'Escape user text before building regular expressions.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you design filter parameters for a collection endpoint?', answer: 'Use one query parameter per allow-listed field combined with AND, a documented operator convention such as minutes[gte], validated value types, and 400 responses for unknown fields or bad values.' },
    { level: 'beginner', question: 'What is NoSQL operator injection in query strings?', answer: 'With a nested query parser, ?password[$ne]=x becomes an object containing $ne; if that object reaches MongoDB unchanged it changes the query\'s meaning, for example matching any password.' },
    { level: 'intermediate', question: 'When would you add a separate search endpoint instead of more filters?', answer: 'When users type free text across several fields with ranking or typo tolerance; filters suit exact structured conditions, while search needs text indexes or a search engine.' },
    { level: 'intermediate', question: 'How should repeated query parameters such as ?tag=a&tag=b be handled?', answer: 'Decide explicitly: either treat them as OR within that field, or reject them; never let an unexpected array flow into code that assumes a string.' },
    { level: 'advanced', question: 'Why should a filter that matches nothing return 200 with an empty list?', answer: 'The collection resource exists and the query was valid, so an empty result is a successful answer; 404 would wrongly suggest the endpoint or collection is missing.' },
    { level: 'scenario', question: 'A search box sometimes returns 500 when users type brackets or plus signs. What is the cause and fix?', answer: 'The server builds a regular expression from raw input, which throws on unbalanced metacharacters; escape the input, limit its length, and encode + as %2B on the client.' },
    { level: 'production', question: 'How do you keep filtered list endpoints fast on a large table?', answer: 'Index the commonly filtered and sorted columns together, combine filters with pagination and a page-size cap, and check the query plan with EXPLAIN for scans.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Filters', task: 'Add allow-listed level and tag filters to a course list endpoint with tests.', expected: 'Unknown filters return 400.' },
    { level: 'intermediate', title: 'Operators', task: 'Support gte and lte on a numeric field with type validation.', expected: 'Ranges filter correctly.' },
    { level: 'advanced', title: 'Search', task: 'Build a search endpoint with escaping, length limits and prefix ranking.', expected: 'Special characters are safe.' },
  ],
  quiz: [
    { question: 'What should an unknown filter parameter return?', options: ['200 with all items', '400 Bad Request', '404 Not Found'], answer: 1, explanation: 'Rejecting it surfaces client mistakes early.' },
    { question: 'What does + mean in a query string?', options: ['A literal plus', 'A space', 'AND'], answer: 1, explanation: 'Form encoding decodes + to a space, so send %2B.' },
    { question: 'Why escape search input for RegExp?', options: ['To make it faster', 'Metacharacters change or break the pattern', 'JSON requires it'], answer: 1, explanation: 'Unescaped input can throw or match unintended text.' },
  ],
  diagrams: [],
};
