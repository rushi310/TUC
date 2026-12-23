import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'caching',
  title: 'Caching',
  level: 'intermediate',
  minutes: 14,
  summary: 'How APIs use caching safely: Cache-Control directives for browsers, CDNs and proxies, ETag validators with If-None-Match for 304 responses and If-Match for safe concurrent updates, and server-side cache-aside with TTLs, invalidation and protection against cache stampedes.',

  definition: [
    'Caching stores a copy of a response or computed value so later requests can be served faster and cheaper, while validators and expiry rules decide when the copy may still be used.',
  ],
  why: [
    'The fastest request is the one never made: caching cuts latency, database load and bandwidth, but a wrong header can leak one user\'s private data to another through a shared cache.',
  ],
  internals: [
    'HTTP caching (RFC 9111): Cache-Control: max-age sets freshness; public allows shared caches, private allows only the browser, no-cache means revalidate before each use, no-store means never store. immutable suits fingerprinted assets, and stale-while-revalidate serves a stale copy while refreshing in the background.',
    'Validators: ETag identifies a representation version. A client sends If-None-Match and gets 304 Not Modified with no body when unchanged. Last-Modified with If-Modified-Since is the older, second-resolution alternative.',
    'Optimistic concurrency: PUT or PATCH with If-Match returns 412 Precondition Failed when the ETag changed, preventing lost updates; 428 Precondition Required can force clients to send it.',
    'Vary lists request headers that change the response (Accept-Encoding, Authorization, Accept-Language) so caches keep separate copies.',
    'Server-side caching: cache-aside (read cache, on miss load and store with a TTL), invalidation on writes, and in-flight request coalescing so many concurrent misses trigger one database load. Redis is the usual shared store across instances.',
  ],
  syntax: [
    {
      title: 'Cache headers',
      level: 'beginner',
      language: 'text',
      code: `Cache-Control: public, max-age=300            shared caches may store for 5 min
Cache-Control: private, no-cache              browser only, revalidate each time
Cache-Control: no-store                       never store (personal data)
ETag: "v42"  →  If-None-Match: "v42"  →  304 Not Modified
Last-Modified: …  →  If-Modified-Since: …`,
    },
  ],
  examples: [
    {
      title: 'Cache-Control per kind of resource',
      level: 'beginner',
      language: 'javascript',
      filename: 'cache-headers.js',
      code: `const express = require('express');
const app = express();

app.get('/assets/main.3f9a1c.js', (req, res) => {
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type('application/javascript').send('console.log("app");');
});
app.get('/api/courses', (req, res) => {
  res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.json([{ id: 'java' }, { id: 'sql' }]);
});
app.get('/api/me/progress', (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  res.json({ completed: 12 });
});
app.get('/api/courses/search', (req, res) => {
  res.set({ 'Cache-Control': 'public, max-age=30', Vary: 'Accept-Language' });
  res.json({ q: req.query.q });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/assets/main.3f9a1c.js', '/api/courses', '/api/me/progress', '/api/courses/search?q=jwt']) {
    const res = await fetch(base + path);
    await res.text();
    const vary = res.headers.get('vary');
    console.log(\`\${path} -> \${res.headers.get('cache-control')}\${vary ? \` (Vary: \${vary})\` : ''}\`);
  }
  server.close();
});`,
      output: `/assets/main.3f9a1c.js -> public, max-age=31536000, immutable
/api/courses -> public, max-age=60, stale-while-revalidate=300
/api/me/progress -> private, no-store
/api/courses/search?q=jwt -> public, max-age=30 (Vary: Accept-Language)`,
      runnable: true,
      steps: [
        'Run with `node cache-headers.js` after `npm install express`.',
        'The fingerprinted asset can be cached for a year because a new build produces a new file name; the public course list may be shared by CDNs for a minute and served stale while it refreshes.',
        'Per-user progress is private and never stored, so a shared cache can never hand one learner\'s data to another; Vary tells caches to keep one copy per language.',
      ],
    },
    {
      title: 'ETags, 304 Not Modified and 412 Precondition Failed',
      level: 'intermediate',
      language: 'javascript',
      filename: 'etag-conditional.js',
      code: `const express = require('express');
const app = express();
app.set('etag', false);
app.use(express.json());

const course = { id: 'java', title: 'Java', version: 1 };
const etagOf = (c) => \`"v\${c.version}"\`;

app.get('/courses/java', (req, res) => {
  const etag = etagOf(course);
  res.set({ ETag: etag, 'Cache-Control': 'no-cache' });
  if (req.get('If-None-Match') === etag) return res.status(304).end();
  res.json(course);
});
app.put('/courses/java', (req, res) => {
  const ifMatch = req.get('If-Match');
  if (!ifMatch) return res.status(428).json({ title: 'If-Match header required' });
  if (ifMatch !== etagOf(course)) return res.status(412).json({ title: 'Course was changed by someone else' });
  course.title = req.body.title;
  course.version += 1;
  res.set('ETag', etagOf(course)).json(course);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/courses/java\`;
  const put = (headers) => fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify({ title: 'Java 21' }) });

  const first = await fetch(url);
  const etag = first.headers.get('etag');
  console.log(\`GET -> \${first.status} \${etag} \${await first.text()}\`);
  const again = await fetch(url, { headers: { 'If-None-Match': etag } });
  console.log(\`GET If-None-Match \${etag} -> \${again.status}, body bytes \${(await again.text()).length}\`);
  const stale = await put({ 'If-Match': '"v0"' });
  console.log(\`PUT If-Match "v0" -> \${stale.status} \${await stale.text()}\`);
  const blind = await put({});
  console.log(\`PUT without If-Match -> \${blind.status} \${await blind.text()}\`);
  const ok = await put({ 'If-Match': etag });
  console.log(\`PUT If-Match \${etag} -> \${ok.status} \${ok.headers.get('etag')} \${await ok.text()}\`);
  const changed = await fetch(url, { headers: { 'If-None-Match': etag } });
  await changed.text();
  console.log(\`GET If-None-Match \${etag} -> \${changed.status} \${changed.headers.get('etag')}\`);
  server.close();
});`,
      output: `GET -> 200 "v1" {"id":"java","title":"Java","version":1}
GET If-None-Match "v1" -> 304, body bytes 0
PUT If-Match "v0" -> 412 {"title":"Course was changed by someone else"}
PUT without If-Match -> 428 {"title":"If-Match header required"}
PUT If-Match "v1" -> 200 "v2" {"id":"java","title":"Java 21","version":2}
GET If-None-Match "v1" -> 200 "v2"`,
      runnable: true,
      steps: [
        'Run with `node etag-conditional.js` after `npm install express`; Express\'s automatic weak ETags are turned off so the version-based ETag is easy to read.',
        'Revalidation with If-None-Match returns 304 with no body when nothing changed, saving bandwidth; after the update the same request returns the new version.',
        'If-Match turns PUT into a compare-and-swap: an editor holding an old version gets 412 instead of silently overwriting someone else\'s change, and 428 forces clients to send the header.',
      ],
    },
    {
      title: 'Cache-aside with TTL, invalidation and request coalescing',
      level: 'advanced',
      language: 'javascript',
      filename: 'cache-aside.js',
      code: `let clock = 0;
let loads = 0;
const db = { java: { id: 'java', title: 'Java' } };
async function loadCourse(id) {
  loads += 1;
  await new Promise((resolve) => setTimeout(resolve, 20));
  return { ...db[id] };
}

function cacheAside(loader, ttlSeconds) {
  const store = new Map();
  const inFlight = new Map();
  return {
    async get(key) {
      const hit = store.get(key);
      if (hit && hit.expiresAt > clock) return { value: hit.value, source: 'hit' };
      if (inFlight.has(key)) return { value: await inFlight.get(key), source: 'shared' };
      const promise = loader(key)
        .then((value) => {
          store.set(key, { value, expiresAt: clock + ttlSeconds });
          return value;
        })
        .finally(() => inFlight.delete(key));
      inFlight.set(key, promise);
      return { value: await promise, source: 'miss' };
    },
    invalidate(key) {
      store.delete(key);
    },
  };
}

async function main() {
  const courses = cacheAside(loadCourse, 60);
  const burst = await Promise.all([courses.get('java'), courses.get('java'), courses.get('java')]);
  console.log(\`t=0 burst: \${burst.map((r) => r.source).join(' ')} (loads=\${loads})\`);
  clock = 30;
  console.log(\`t=30: \${(await courses.get('java')).source} (loads=\${loads})\`);
  clock = 61;
  console.log(\`t=61: \${(await courses.get('java')).source} (loads=\${loads})\`);
  db.java.title = 'Java 21';
  courses.invalidate('java');
  const fresh = await courses.get('java');
  console.log(\`after update: \${fresh.source} "\${fresh.value.title}" (loads=\${loads})\`);
}
main();`,
      output: `t=0 burst: miss shared shared (loads=1)
t=30: hit (loads=1)
t=61: miss (loads=2)
after update: miss "Java 21" (loads=3)`,
      runnable: true,
      steps: [
        'Run with `node cache-aside.js`; no packages are needed, and the clock is a variable so expiry is deterministic.',
        'Three concurrent requests for a cold key share one in-flight load instead of stampeding the database, a technique often called request coalescing.',
        'Entries expire after the 60-second TTL, and the write path invalidates the key so readers see the update immediately. With several instances, the store and invalidation move to Redis.',
      ],
    },
  ],
  lineByLine: [
    { code: '`Cache-Control: private, no-store`', note: 'Keeps per-user responses out of every cache.' },
    { code: '`if (req.get(\'If-None-Match\') === etag) return res.status(304).end();`', note: 'Answers revalidation without a body.' },
    { code: '`if (inFlight.has(key)) return ...`', note: 'Coalesces concurrent misses into one load.' },
  ],
  realWorld: [
    'TUC caches static lesson bundles with long immutable lifetimes thanks to Angular\'s hashed file names, while user endpoints such as /api/v1/progress use private, no-store responses.',
  ],
  mistakes: [
    { mistake: 'Public caching of authenticated responses.', fix: 'Use private or no-store for user-specific data.' },
    { mistake: 'Caching without invalidation or TTL.', fix: 'Set TTLs and invalidate on writes.' },
    { mistake: 'Updating without If-Match.', fix: 'Use ETags to prevent lost updates.' },
  ],
  bestPractices: [
    'Use private or no-store for user-specific data.',
    'Use ETags for revalidation and If-Match for updates.',
    'Invalidate server caches on writes and set TTLs.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between no-cache and no-store?', answer: 'no-cache allows storing a response but requires revalidation with the origin before each reuse, while no-store forbids storing it anywhere, which is what sensitive data needs.' },
    { level: 'beginner', question: 'How do ETags and If-None-Match save bandwidth?', answer: 'The server tags each representation version; the client sends the tag back, and if it still matches the server returns 304 Not Modified with no body, so the client reuses its copy.' },
    { level: 'intermediate', question: 'How do ETags prevent lost updates?', answer: 'Clients send If-Match with the version they edited; if someone else changed the resource the ETag differs and the server rejects the write with 412 Precondition Failed.' },
    { level: 'intermediate', question: 'Explain the cache-aside pattern.', answer: 'The application checks the cache first; on a miss it loads from the database, stores the value with a TTL and returns it, and on writes it updates the database and invalidates the cached key.' },
    { level: 'advanced', question: 'What is a cache stampede in REST API caching, and how do you prevent it?', answer: 'When a popular key expires, many requests miss at once and all hit the database; coalescing in-flight loads, locks, early refresh and jittered TTLs prevent it.' },
    { level: 'scenario', question: 'A user sees another user\'s dashboard after a CDN was added. What happened?', answer: 'A personalized response was cached by the shared CDN because it lacked private or no-store, or the cache key ignored the Authorization header; fix the headers and purge the CDN.' },
    { level: 'production', question: 'When should you use the Vary header?', answer: 'When a response depends on request headers such as Accept-Encoding, Accept-Language or Authorization, so caches store separate variants instead of serving the wrong one.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Headers', task: 'Choose Cache-Control headers for assets, public lists and per-user data.', expected: 'Private data is no-store.' },
    { level: 'intermediate', title: 'ETag', task: 'Implement If-None-Match and If-Match on a resource.', expected: '304 and 412 work.' },
    { level: 'advanced', title: 'Server', task: 'Build a cache-aside helper with TTL, invalidation and coalescing.', expected: 'One load per burst.' },
  ],
  quiz: [
    { question: 'What status answers a matching If-None-Match?', options: ['200', '304', '412'], answer: 1, explanation: '304 Not Modified tells the client to reuse its copy.' },
    { question: 'Which directive forbids storing a response?', options: ['no-cache', 'no-store', 'max-age=0'], answer: 1, explanation: 'no-store forbids any cache from keeping it.' },
    { question: 'What does a mismatched If-Match return?', options: ['304', '409', '412'], answer: 2, explanation: '412 Precondition Failed rejects the stale update.' },
  ],
  diagrams: [],
};
