import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'query-parameters',
  title: 'Query Parameters',
  level: 'beginner',
  minutes: 13,
  summary: 'Query parameters in Express 5: reading req.query, search and filter parameters, pagination with page and limit, defaults and maximum values, handling repeated keys that become arrays, and the difference between the simple and extended query parsers.',

  definition: [
    'Query parameters are the key-value pairs after the `?` in a URL, such as `/courses?level=beginner&page=2`, which Express parses into the `req.query` object.',
  ],
  why: [
    'Lists in every API are searched, filtered, sorted and paginated through query parameters; parsing them carelessly causes crashes, huge responses and injection bugs.',
  ],
  internals: [
    '`req.query` values are strings, or arrays of strings when a key repeats (`?tag=a&tag=b`); missing keys are undefined.',
    'Apply defaults and limits: `page` defaults to 1, `limit` to a sensible number and is capped, for example at 50.',
    'Express 5 uses the simple query parser by default, so `?filter[city]=Pune` becomes a key literally named `filter[city]`; the extended parser (`app.set(\'query parser\', \'extended\')`) builds nested objects, which increases the attack surface.',
    'In Express 5 `req.query` is a getter and cannot be reassigned; store validated values on another property such as `req.validatedQuery`.',
    'Use query parameters for optional modifiers of a collection (search, filter, sort, page); use path parameters for identifying a single resource.',
  ],
  syntax: [
    {
      title: 'Reading query values',
      level: 'beginner',
      language: 'javascript',
      code: `// GET /courses?level=beginner&page=2
app.get('/courses', (req, res) => {
  const level = req.query.level;              // 'beginner'
  const page = Number(req.query.page ?? 1);   // 2
  res.json({ level, page });
});`,
    },
  ],
  examples: [
    {
      title: 'Searching and filtering a list',
      level: 'beginner',
      language: 'javascript',
      filename: 'search.js',
      code: `const express = require('express');

const courses = [
  { title: 'HTML Basics', level: 'beginner', domain: 'web' },
  { title: 'Express Routing', level: 'beginner', domain: 'backend' },
  { title: 'Node Streams', level: 'advanced', domain: 'backend' },
  { title: 'CSS Grid', level: 'intermediate', domain: 'web' },
];

const app = express();
app.get('/courses', (req, res) => {
  const { q, level, domain } = req.query;
  const result = courses.filter((c) =>
    (!q || c.title.toLowerCase().includes(String(q).toLowerCase())) &&
    (!level || c.level === level) &&
    (!domain || c.domain === domain));
  res.json(result.map((c) => c.title));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const qs of ['', '?domain=backend', '?domain=backend&level=beginner', '?q=css', '?q=java']) {
    const res = await fetch(\`\${base}/courses\${qs}\`);
    console.log((qs || '(none)').padEnd(31), await res.text());
  }
  server.close();
});`,
      output: `(none)                          ["HTML Basics","Express Routing","Node Streams","CSS Grid"]
?domain=backend                 ["Express Routing","Node Streams"]
?domain=backend&level=beginner  ["Express Routing"]
?q=css                          ["CSS Grid"]
?q=java                         []`,
      runnable: true,
      steps: [
        'Every filter is optional: a missing parameter is undefined and simply does not restrict the list.',
        'Search is case-insensitive because both sides are lower-cased.',
        'No match is an empty array with status 200, not a 404, because the collection exists.',
      ],
    },
    {
      title: 'Validated pagination with limits',
      level: 'intermediate',
      language: 'javascript',
      filename: 'pagination.js',
      code: `const express = require('express');

const items = Array.from({ length: 23 }, (_, i) => \`lesson-\${i + 1}\`);
const app = express();

function parsePagination(query) {
  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 10 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1) return { error: 'page must be a positive integer' };
  if (!Number.isInteger(limit) || limit < 1) return { error: 'limit must be a positive integer' };
  return { page, limit: Math.min(limit, 20) };          // cap protects the server
}

app.get('/lessons', (req, res) => {
  const p = parsePagination(req.query);
  if (p.error) return res.status(400).json({ error: p.error });
  const start = (p.page - 1) * p.limit;
  res.json({
    page: p.page,
    limit: p.limit,
    total: items.length,
    totalPages: Math.ceil(items.length / p.limit),
    data: items.slice(start, start + p.limit),
  });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const qs of ['?page=3', '?page=2&limit=5', '?limit=1000', '?page=abc']) {
    const res = await fetch(\`\${base}/lessons\${qs}\`);
    const body = await res.json();
    console.log(qs.padEnd(16), res.status, body.error ?? \`page \${body.page}/\${body.totalPages}, limit \${body.limit}, first \${body.data[0]}, count \${body.data.length}\`);
  }
  server.close();
});`,
      output: `?page=3          200 page 3/3, limit 10, first lesson-21, count 3
?page=2&limit=5  200 page 2/5, limit 5, first lesson-6, count 5
?limit=1000      200 page 1/2, limit 20, first lesson-1, count 20
?page=abc        400 page must be a positive integer`,
      runnable: true,
      steps: [
        'Defaults apply when a parameter is missing, but invalid values are rejected rather than silently replaced.',
        '`limit=1000` is capped at 20, so a client cannot request the whole table in one call.',
        'Returning `total` and `totalPages` lets the front end draw page controls.',
      ],
    },
    {
      title: 'Repeated keys and query parser modes',
      level: 'advanced',
      language: 'javascript',
      filename: 'query-parsers.js',
      code: `const express = require('express');

function build(mode) {
  const app = express();
  if (mode) app.set('query parser', mode);
  app.get('/search', (req, res) => {
    const tags = [req.query.tag ?? []].flat();          // normalise: undefined, string or array -> array
    res.json({ query: req.query, tags });
  });
  return app;
}

async function show(label, app, qs) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/search\${qs}\`);
  console.log(label.padEnd(9), qs.padEnd(30), await res.text());
  server.close();
}

(async () => {
  const simple = build();                // Express 5 default
  const extended = build('extended');
  await show('simple', simple, '?tag=node');
  await show('simple', simple, '?tag=node&tag=express');
  await show('simple', simple, '?filter[city]=Pune');
  await show('extended', extended, '?filter[city]=Pune');
})();`,
      output: `simple    ?tag=node                      {"query":{"tag":"node"},"tags":["node"]}
simple    ?tag=node&tag=express          {"query":{"tag":["node","express"]},"tags":["node","express"]}
simple    ?filter[city]=Pune             {"query":{"filter[city]":"Pune"},"tags":[]}
extended  ?filter[city]=Pune             {"query":{"filter":{"city":"Pune"}},"tags":[]}`,
      runnable: true,
      steps: [
        'The same key can arrive as a string or an array; `[value ?? []].flat()` always produces an array, so `.map` never crashes on a string.',
        'The default simple parser keeps bracket syntax as a plain key; the extended parser builds nested objects.',
        'Nested objects from the extended parser can carry operators such as `?age[$gt]=0` into MongoDB queries, so keep the simple parser unless you need nesting, and validate either way.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const limit = req.query.limit // passed to .limit(limit)', note: 'A string or a huge number reaches the database; convert, validate and cap it.' },
    { code: 'req.query.tags.map(...)', note: 'Crashes with "map is not a function" when only one tag is sent, because it is a string.' },
  ],
  realWorld: [
    'TUC\'s lesson search uses `?q=&domain=&level=&page=&limit=`; invalid levels return 400, limit is capped at 50, and the response includes total and page metadata.',
  ],
  mistakes: [
    { mistake: 'Returning every record when no limit is given.', fix: 'Default to a page size and cap it.' },
    { mistake: 'Passing req.query straight into a MongoDB find().', fix: 'Build the filter from allowlisted fields only.' },
  ],
  bestPractices: [
    'Validate and convert every query value.',
    'Cap page sizes on the server.',
    'Normalise single values and arrays to one shape.',
  ],
  interview: [
    { level: 'beginner', question: 'What is req.query in Express?', answer: 'An object parsed from the URL query string, mapping each key to a string value, or an array of strings when the key appears several times, with missing keys left undefined.' },
    { level: 'beginner', question: 'When should you use query parameters instead of path parameters?', answer: 'Path parameters identify a specific resource such as /students/42, while query parameters modify a collection request with optional search, filters, sorting and pagination such as /students?city=Pune&page=2.' },
    { level: 'intermediate', question: 'How do you implement safe pagination with query parameters?', answer: 'Parse page and limit as integers with defaults, reject invalid values with 400, cap limit at a server maximum, compute skip from them and return metadata such as total and totalPages.' },
    { level: 'intermediate', question: 'What is the difference between the simple and extended query parsers?', answer: 'The simple parser, Express 5\'s default, uses node:querystring and produces flat keys; the extended parser uses qs and builds nested objects and arrays from bracket syntax like filter[city]=Pune.' },
    { level: 'advanced', question: 'Why is req.query not writable in Express 5?', answer: 'It is defined as a getter that parses the URL each time, so assigning to req.query has no effect; store sanitised values on a separate property such as req.validatedQuery.' },
    { level: 'scenario', question: 'A search endpoint crashes with "tags.map is not a function" for some users. What is the cause and fix?', answer: 'When the key appears once, req.query.tags is a string, not an array; normalise with [value ?? []].flat() or a schema that coerces to an array before using it.' },
    { level: 'production', question: 'How can query parameters lead to NoSQL injection, and how do you prevent it?', answer: 'With nested parsing, a parameter like password[$ne]= becomes an object containing a MongoDB operator; prevent it by keeping the simple parser, validating types with a schema and building queries only from allowlisted string fields.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Filter', task: 'Add level and domain filters with validation of allowed values.', expected: 'Unknown level returns 400.' },
    { level: 'intermediate', title: 'Paginate', task: 'Add page, limit and total metadata to a lessons list endpoint.', expected: 'limit is capped.' },
    { level: 'advanced', title: 'Arrays', task: 'Support ?tag=a&tag=b filtering that also works with a single tag.', expected: 'Both forms return correct results.' },
  ],
  quiz: [
    { question: 'What is req.query.tag for ?tag=a&tag=b?', options: ['\'a\'', '[\'a\', \'b\']', '\'a,b\''], answer: 1, explanation: 'Repeated keys become an array of strings.' },
    { question: 'Why cap the limit parameter?', options: ['To make URLs shorter', 'To stop clients requesting huge result sets', 'Express requires it'], answer: 1, explanation: 'A server-side maximum protects the database and response size.' },
    { question: 'What is Express 5\'s default query parser?', options: ['extended', 'simple', 'none'], answer: 1, explanation: 'Express 5 defaults to the simple parser, which does not build nested objects.' },
  ],
  diagrams: [],
};
