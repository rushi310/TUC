import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'api-versioning',
  title: 'API Versioning',
  level: 'intermediate',
  minutes: 16,
  summary: 'How to change an API without breaking existing clients: the difference between breaking and non-breaking changes, the three common versioning styles (URL path, custom header and media type), and how to retire an old version with the Deprecation, Sunset and successor-version Link headers.',

  definition: [
    'API versioning is the practice of identifying incompatible revisions of an API contract so that existing clients keep working on the version they were built for while new clients adopt the next one.',
  ],
  why: [
    'Mobile apps and partner integrations cannot all be updated on the day an API changes; one breaking change released without a version can take down every client in production.',
  ],
  internals: [
    'Non-breaking (additive) changes: new endpoints, new optional request fields, new response fields, new enum values only if clients were told to tolerate unknown values. These ship within the current version.',
    'Breaking changes: removing or renaming fields, changing a field\'s type or meaning, making an optional input required, changing status codes or error formats, and tightening validation. These need a new version.',
    'URL versioning (/api/v1, /api/v2) is visible, easy to route and cache, and the most common. Header versioning (X-API-Version: 2) keeps URLs stable. Media-type versioning (Accept: application/vnd.tuc.v2+json) follows content negotiation. Header-based styles must send Vary so caches keep versions apart.',
    'Retiring a version: announce it, send Deprecation (RFC 9745, e.g. @1767225600) and Sunset (RFC 8594, an HTTP date) headers, link to the successor with rel="successor-version", monitor remaining traffic, then remove it.',
    'Clients should be tolerant readers: ignore unknown fields so additive changes never break them.',
  ],
  syntax: [
    {
      title: 'Versioning styles',
      level: 'beginner',
      language: 'text',
      code: `URL path:     GET /api/v2/students
Header:       Accept: application/vnd.tuc.v2+json
Query:        GET /api/students?version=2
Deprecation:  Deprecation: true
              Sunset: Wed, 31 Dec 2026 23:59:59 GMT`,
    },
  ],
  examples: [
    {
      title: 'URL versioning with deprecation headers',
      level: 'beginner',
      language: 'javascript',
      filename: 'url-versioning.js',
      code: `const express = require('express');
const app = express();
const user = { id: 'u1', firstName: 'Asha', lastName: 'Rao' };

const v1 = express.Router();
v1.use((req, res, next) => {
  res.set('Deprecation', '@1767225600');
  res.set('Sunset', 'Wed, 30 Jun 2027 00:00:00 GMT');
  res.set('Link', '</api/v2/users>; rel="successor-version"');
  next();
});
v1.get('/users/:id', (req, res) => res.json({ id: user.id, name: \`\${user.firstName} \${user.lastName}\` }));

const v2 = express.Router();
v2.get('/users/:id', (req, res) => res.json({ id: user.id, firstName: user.firstName, lastName: user.lastName }));

app.use('/api/v1', v1);
app.use('/api/v2', v2);

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const version of ['v1', 'v2']) {
    const res = await fetch(\`\${base}/api/\${version}/users/u1\`);
    console.log(version, JSON.stringify(await res.json()));
    console.log(\`\${version} deprecation: \${res.headers.get('deprecation') ?? 'none'} sunset: \${res.headers.get('sunset') ?? 'none'}\`);
  }
  server.close();
});`,
      output: `v1 {"id":"u1","name":"Asha Rao"}
v1 deprecation: @1767225600 sunset: Wed, 30 Jun 2027 00:00:00 GMT
v2 {"id":"u1","firstName":"Asha","lastName":"Rao"}
v2 deprecation: none sunset: none`,
      runnable: true,
      steps: [
        'Run with `node url-versioning.js` after `npm install express`.',
        'Splitting the name field is a breaking change, so it ships as v2 while v1 keeps its old shape.',
        'The v1 router adds Deprecation (deprecated since 1 January 2026, as a Unix timestamp), Sunset (when it stops working) and a link to the successor version.',
      ],
    },
    {
      title: 'Header and media-type versioning',
      level: 'intermediate',
      language: 'javascript',
      filename: 'header-versioning.js',
      code: `const express = require('express');
const app = express();
const course = { id: 'sql', title: 'SQL', durationMinutes: 300 };
const versions = {
  1: (c) => ({ id: c.id, title: c.title, hours: c.durationMinutes / 60 }),
  2: (c) => ({ id: c.id, title: c.title, duration: { minutes: c.durationMinutes } }),
};
function pickVersion(req) {
  const media = /application\\/vnd\\.tuc\\.v(\\d+)\\+json/.exec(req.get('Accept') ?? '');
  return Number(media?.[1] ?? req.get('X-API-Version') ?? 1);
}

app.get('/courses/:id', (req, res) => {
  const version = pickVersion(req);
  res.vary('Accept').vary('X-API-Version');
  if (!versions[version]) return res.status(406).json({ title: \`Unsupported version \${version}\` });
  res.type(\`application/vnd.tuc.v\${version}+json\`).send(JSON.stringify(versions[version](course)));
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/courses/sql\`;
  const cases = [
    ['default', {}],
    ['accept v2', { Accept: 'application/vnd.tuc.v2+json' }],
    ['header v2', { 'X-API-Version': '2' }],
    ['accept v3', { Accept: 'application/vnd.tuc.v3+json' }],
  ];
  let vary;
  for (const [label, headers] of cases) {
    const res = await fetch(url, { headers });
    vary = res.headers.get('vary');
    console.log(label, res.status, res.headers.get('content-type'), await res.text());
  }
  console.log('vary:', vary);
  server.close();
});`,
      output: `default 200 application/vnd.tuc.v1+json; charset=utf-8 {"id":"sql","title":"SQL","hours":5}
accept v2 200 application/vnd.tuc.v2+json; charset=utf-8 {"id":"sql","title":"SQL","duration":{"minutes":300}}
header v2 200 application/vnd.tuc.v2+json; charset=utf-8 {"id":"sql","title":"SQL","duration":{"minutes":300}}
accept v3 406 application/json; charset=utf-8 {"title":"Unsupported version 3"}
vary: Accept, X-API-Version`,
      runnable: true,
      steps: [
        'Run with `node header-versioning.js` after `npm install express`.',
        'One URL serves both versions: the vendor media type in Accept wins, then the X-API-Version header, then the default version 1.',
        'The response\'s Content-Type names the version it contains, and Vary tells caches that the body depends on these request headers.',
      ],
    },
    {
      title: 'Detecting breaking changes between contracts',
      level: 'advanced',
      language: 'javascript',
      filename: 'breaking-changes.js',
      code: `const before = {
  response: { id: 'string', title: 'string', hours: 'number', tags: 'string[]' },
  requiredInput: ['title'],
  optionalInput: ['tags'],
};
const after = {
  response: { id: 'string', title: 'string', hours: 'string', level: 'string' },
  requiredInput: ['title', 'level'],
  optionalInput: ['tags', 'slug'],
};

function classify(oldApi, newApi) {
  const changes = [];
  for (const [field, type] of Object.entries(oldApi.response)) {
    if (!Object.hasOwn(newApi.response, field)) changes.push(['breaking', \`response field "\${field}" removed\`]);
    else if (newApi.response[field] !== type) changes.push(['breaking', \`response field "\${field}" changed \${type} -> \${newApi.response[field]}\`]);
  }
  for (const field of Object.keys(newApi.response)) {
    if (!Object.hasOwn(oldApi.response, field)) changes.push(['safe', \`response field "\${field}" added\`]);
  }
  for (const field of newApi.requiredInput) {
    if (!oldApi.requiredInput.includes(field)) changes.push(['breaking', \`input "\${field}" is now required\`]);
  }
  for (const field of newApi.optionalInput) {
    if (!oldApi.optionalInput.includes(field) && !oldApi.requiredInput.includes(field)) changes.push(['safe', \`optional input "\${field}" added\`]);
  }
  return changes;
}

const changes = classify(before, after);
for (const [kind, text] of changes) console.log(\`\${kind}: \${text}\`);
const breaking = changes.filter(([kind]) => kind === 'breaking').length;
console.log(breaking ? \`\${breaking} breaking changes: publish /api/v2\` : 'no breaking changes: ship in v1');`,
      output: `breaking: response field "hours" changed number -> string
breaking: response field "tags" removed
safe: response field "level" added
breaking: input "level" is now required
safe: optional input "slug" added
3 breaking changes: publish /api/v2`,
      runnable: true,
      steps: [
        'Run with `node breaking-changes.js`; no packages are needed.',
        'The rules mirror what OpenAPI diff tools such as oasdiff check in CI: removals, type changes and new required inputs break clients, additions do not.',
        'If only the two safe changes were made, they could ship inside v1 without a new version.',
      ],
    },
  ],
  lineByLine: [
    { code: '`app.use(\'/api/v1\', v1)`', note: 'Mounts each version\'s router under its own prefix.' },
    { code: '`res.vary(\'Accept\')`', note: 'Tells caches that the response depends on this header.' },
    { code: '`Deprecation: @1767225600`', note: 'An RFC 9745 date as seconds since the Unix epoch.' },
  ],
  realWorld: [
    'TUC\'s API lives under /api/v1 as documented in docs/ARCHITECTURE.md; the Angular client\'s base URL includes the version, so a future v2 can run alongside it.',
  ],
  mistakes: [
    { mistake: 'Releasing a renamed field without a new version.', fix: 'Add the new field alongside the old one or publish v2.' },
    { mistake: 'Creating a new version for every additive change.', fix: 'Ship additive changes in the current version.' },
    { mistake: 'Removing an old version without warning.', fix: 'Announce it with Deprecation and Sunset headers and watch traffic.' },
  ],
  bestPractices: [
    'Prefer additive changes over new versions.',
    'Version only for breaking changes.',
    'Announce deprecations with headers and dates.',
  ],
  interview: [
    { level: 'beginner', question: 'What makes a change breaking for API clients?', answer: 'Anything an existing correct client could fail on: removing or renaming fields, changing types or meanings, new required inputs, stricter validation, or different status codes and error shapes.' },
    { level: 'beginner', question: 'Compare URL, header and media-type versioning.', answer: 'URL versions are explicit and easy to route, cache and test in a browser; header and media-type versions keep URLs stable but are less visible and need Vary headers for correct caching.' },
    { level: 'intermediate', question: 'How do you retire an old API version responsibly?', answer: 'Publish a timeline, send Deprecation and Sunset headers with a successor-version link, contact the consumers seen in the logs, monitor remaining traffic, and remove the version only after the sunset date.' },
    { level: 'intermediate', question: 'What is the tolerant reader principle?', answer: 'Clients should read only the fields they need and ignore unknown ones, so servers can add fields and enum values without breaking them.' },
    { level: 'advanced', question: 'How can you rename a field without a new major version?', answer: 'Add the new field next to the old one, mark the old one deprecated in OpenAPI, migrate clients, and remove the old field only in the next major version.' },
    { level: 'scenario', question: 'A mobile app from two years ago still calls v1, which you want to delete. What do you do?', answer: 'Measure its traffic, add deprecation headers and an in-app upgrade prompt, possibly keep a thin v1 adapter on top of v2 logic, and remove it only after the agreed sunset.' },
    { level: 'production', question: 'How can CI stop accidental breaking changes?', answer: 'Generate or maintain an OpenAPI document, diff it against the released version with a tool such as oasdiff, and fail the build on breaking changes unless the version is bumped.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Routers', task: 'Serve v1 and v2 of a users endpoint from separate Express routers.', expected: 'Both versions respond.' },
    { level: 'intermediate', title: 'Headers', task: 'Add Deprecation, Sunset and successor-version Link headers to every v1 response.', expected: 'Headers visible in DevTools.' },
    { level: 'advanced', title: 'Diff', task: 'Compare two OpenAPI files with oasdiff and classify the changes.', expected: 'Breaking changes listed.' },
  ],
  quiz: [
    { question: 'Which change is breaking?', options: ['Adding a response field', 'Removing a response field', 'Adding an endpoint'], answer: 1, explanation: 'Clients may still read the removed field.' },
    { question: 'Which header gives the date a version stops working?', options: ['Deprecation', 'Sunset', 'Expires'], answer: 1, explanation: 'RFC 8594 defines the Sunset header.' },
    { question: 'Header-based versioning needs which response header for caches?', options: ['ETag', 'Vary', 'Location'], answer: 1, explanation: 'Vary keys the cache on the version header.' },
  ],
  diagrams: [],
};
