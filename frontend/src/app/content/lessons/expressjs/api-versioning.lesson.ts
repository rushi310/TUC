import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'api-versioning',
  title: 'API Versioning',
  level: 'intermediate',
  minutes: 13,
  summary: 'Versioning an Express REST API: when a change is breaking, URL path versions like /api/v1 versus header or media-type versions, mounting v1 and v2 routers that share services, deprecation and Sunset headers, and running two versions during a migration window.',

  definition: [
    'API versioning is the practice of exposing distinct, stable versions of an API contract so that breaking changes can be introduced in a new version without breaking existing clients.',
  ],
  why: [
    'Mobile apps and third-party clients cannot all update at once; versioning lets the API evolve while older clients keep working until they migrate.',
  ],
  internals: [
    'Breaking changes include removing or renaming fields, changing types or meanings, adding required inputs and changing status codes; adding optional fields or new endpoints is not breaking.',
    'URL versioning (`/api/v1`, `/api/v2`) is the most visible and easiest to route, cache and test; header versioning (`Accept-Version: 2` or a vendor media type) keeps URLs stable.',
    'In Express, mount version routers separately and reuse services; only controllers or mappers that differ get a v2 implementation.',
    'Announce deprecation with documentation plus `Deprecation` and `Sunset` response headers and a `Link` to the migration guide, and monitor usage before removing a version.',
    'Prefer evolving within a version by only adding fields; create a new major version rarely.',
  ],
  syntax: [
    {
      title: 'Mounting versions',
      level: 'beginner',
      language: 'javascript',
      code: `app.use('/api/v1', v1Router);
app.use('/api/v2', v2Router);
// both routers call the same services; only response mapping differs`,
    },
  ],
  examples: [
    {
      title: 'URL versioning with shared services',
      level: 'beginner',
      language: 'javascript',
      filename: 'url-versions.js',
      code: `const express = require('express');

// one service, one data shape
const progressService = {
  async get(userId) { return { userId, topicId: 'routing', status: 'done', updatedAt: '2026-02-01' }; },
};

const v1 = express.Router();
v1.get('/progress', async (req, res) => {
  const p = await progressService.get('u1');
  res.json({ topicId: p.topicId, completed: p.status === 'done' });      // old contract
});

const v2 = express.Router();
v2.get('/progress', async (req, res) => {
  const p = await progressService.get('u1');
  res.json({ topicId: p.topicId, status: p.status, updatedAt: p.updatedAt });   // new contract
});

const app = express();
app.use('/api/v1', v1);
app.use('/api/v2', v2);

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const v of ['v1', 'v2', 'v3']) {
    const res = await fetch(\`\${base}/api/\${v}/progress\`);
    console.log(v, res.status, res.status === 404 ? '(no such version)' : await res.text());
  }
  server.close();
});`,
      output: `v1 200 {"topicId":"routing","completed":true}
v2 200 {"topicId":"routing","status":"done","updatedAt":"2026-02-01"}
v3 404 (no such version)`,
      runnable: true,
      steps: [
        'Both versions call the same service, so business rules are not duplicated.',
        'v1 maps the new data back to the old contract; old clients notice nothing.',
        'An unknown version simply has no router and returns 404.',
      ],
    },
    {
      title: 'Header-based versioning',
      level: 'intermediate',
      language: 'javascript',
      filename: 'header-versions.js',
      code: `const express = require('express');

function byVersion(handlers, defaultVersion) {
  return (req, res, next) => {
    const requested = req.get('Accept-Version') ?? defaultVersion;
    const handler = handlers[requested];
    if (!handler) {
      return res.status(400).json({ error: \`Unsupported version \${requested}\`, supported: Object.keys(handlers) });
    }
    res.set('Content-Version', requested);
    res.vary('Accept-Version');                       // caches must key on this header
    handler(req, res, next);
  };
}

const app = express();
app.get('/api/courses', byVersion({
  1: (req, res) => res.json([{ name: 'Node.js' }]),
  2: (req, res) => res.json([{ title: 'Node.js', slug: 'node' }]),
}, '1'));

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/courses\`;
  for (const v of [undefined, '2', '7']) {
    const res = await fetch(url, { headers: v ? { 'Accept-Version': v } : {} });
    console.log(\`Accept-Version: \${v ?? '(none)'}\`.padEnd(24), res.status, res.headers.get('content-version') ?? '-', res.headers.get('vary') ?? '-', await res.text());
  }
  server.close();
});`,
      output: `Accept-Version: (none)   200 1 Accept-Version [{"name":"Node.js"}]
Accept-Version: 2        200 2 Accept-Version [{"title":"Node.js","slug":"node"}]
Accept-Version: 7        400 - - {"error":"Unsupported version 7","supported":["1","2"]}`,
      runnable: true,
      steps: [
        'The URL stays the same; the client chooses the contract with a header.',
        '`Vary: Accept-Version` tells caches and CDNs that responses differ by this header, otherwise one version could be served to everyone.',
        'Header versioning is harder to test in a browser address bar, which is one reason URL versioning is more common.',
      ],
    },
    {
      title: 'Deprecation headers and usage tracking',
      level: 'advanced',
      language: 'javascript',
      filename: 'deprecation.js',
      code: `const express = require('express');

const usage = new Map();
function deprecated({ sunset, link }) {
  return (req, res, next) => {
    res.set('Deprecation', 'true');
    res.set('Sunset', new Date(sunset).toUTCString());
    res.set('Link', \`<\${link}>; rel="deprecation"\`);
    const client = req.get('X-Client') ?? 'unknown';
    usage.set(client, (usage.get(client) ?? 0) + 1);
    next();
  };
}

const v1 = express.Router();
v1.use(deprecated({ sunset: '2026-12-31T00:00:00Z', link: 'https://docs.tuc.dev/migrate-v2' }));
v1.get('/courses', (req, res) => res.json(['Node.js']));

const app = express();
app.use('/api/v1', v1);

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/v1/courses\`;
  const res = await fetch(url, { headers: { 'X-Client': 'android-3.2' } });
  for (const h of ['deprecation', 'sunset', 'link']) console.log(\`\${h}: \${res.headers.get(h)}\`);
  await fetch(url, { headers: { 'X-Client': 'android-3.2' } });
  await fetch(url, { headers: { 'X-Client': 'web-9.0' } });
  console.log('v1 usage by client:', JSON.stringify(Object.fromEntries(usage)));
  server.close();
});`,
      output: `deprecation: true
sunset: Thu, 31 Dec 2026 00:00:00 GMT
link: <https://docs.tuc.dev/migrate-v2>; rel="deprecation"
v1 usage by client: {"android-3.2":2,"web-9.0":1}`,
      runnable: true,
      steps: [
        '`Sunset` (RFC 8594) announces when the version will stop working; `Deprecation` and `Link` point clients to the migration guide.',
        'Counting v1 calls per client shows who still needs to migrate before the sunset date.',
        'Only remove a version once its traffic has dropped to an agreed level and clients have been contacted.',
      ],
    },
  ],
  lineByLine: [
    { code: 'res.json({ fullName }) // renamed from name in v1', note: 'Renaming a field in place breaks every existing client; add the new field or introduce v2.' },
    { code: 'app.use(\'/api/v2\', copyOfEveryV1File)', note: 'Copying all v1 code doubles maintenance; reuse services and change only differing controllers.' },
  ],
  realWorld: [
    'TUC launched with /api/v1; when progress records changed from a boolean `completed` to a `status` field, v2 returned the new shape while v1 mapped `status === \'done\'` back to `completed: true` for old clients.',
  ],
  mistakes: [
    { mistake: 'Versioning every small additive change.', fix: 'Adding optional fields is backward compatible; keep the same version.' },
    { mistake: 'Removing an old version without warning.', fix: 'Publish a sunset date, send headers and monitor traffic first.' },
  ],
  bestPractices: [
    'Avoid breaking changes; add fields instead.',
    'Share services between versions; vary only mapping.',
    'Announce sunset dates and measure old-version traffic.',
  ],
  interview: [
    { level: 'beginner', question: 'Why version a REST API?', answer: 'So breaking changes to the contract can be introduced in a new version while existing clients, such as installed mobile apps, keep using the old one until they migrate.' },
    { level: 'beginner', question: 'Which changes are breaking and which are not?', answer: 'Removing or renaming fields, changing types or meanings, new required inputs and different status codes are breaking; adding optional fields, new endpoints or new optional parameters usually are not.' },
    { level: 'intermediate', question: 'Compare URL and header versioning.', answer: 'URL versions like /api/v2 are explicit, easy to route, cache, test and document; header or media-type versions keep URLs stable and are purer REST but are less visible and require Vary for caching.' },
    { level: 'intermediate', question: 'How do you implement two API versions in Express without duplicating logic?', answer: 'Mount separate v1 and v2 routers that call the same services, and keep the differences in version-specific controllers or response mappers that convert the shared data into each contract.' },
    { level: 'advanced', question: 'How do you deprecate an API version responsibly?', answer: 'Announce it in docs and changelogs, add Deprecation, Sunset and Link headers, track usage per client, contact remaining consumers and remove it only after the sunset date when traffic is negligible.' },
    { level: 'scenario', question: 'A v2 change accidentally broke v1 clients. How could this have been prevented?', answer: 'Contract tests per version asserting response shapes, an OpenAPI spec per version checked in CI, and shared services with separate mappers so v2 changes cannot alter v1 output silently.' },
    { level: 'production', question: 'How long should you support an old API version?', answer: 'Long enough for clients to upgrade, often six to twelve months for public or mobile APIs, based on usage metrics and contractual commitments, with dates announced in advance.' },
  ],
  assignments: [
    { level: 'beginner', title: 'V2', task: 'Add a v2 courses endpoint that renames name to title, keeping v1 unchanged.', expected: 'Both versions tested.' },
    { level: 'intermediate', title: 'Header', task: 'Implement Accept-Version routing with Vary for one endpoint.', expected: 'Headers verified.' },
    { level: 'advanced', title: 'Sunset', task: 'Add deprecation headers to v1 and log usage per client.', expected: 'Usage report printed.' },
  ],
  quiz: [
    { question: 'Which change is NOT breaking?', options: ['Renaming a field', 'Adding an optional field', 'Changing a type'], answer: 1, explanation: 'Clients ignore fields they do not know.' },
    { question: 'What does the Sunset header communicate?', options: ['Cache expiry', 'When the API version will stop working', 'Server time zone'], answer: 1, explanation: 'RFC 8594 defines Sunset for planned retirement.' },
    { question: 'Why add Vary: Accept-Version?', options: ['For CORS', 'So caches store responses per version', 'For compression'], answer: 1, explanation: 'Vary tells caches the response depends on that header.' },
  ],
  diagrams: [],
};
