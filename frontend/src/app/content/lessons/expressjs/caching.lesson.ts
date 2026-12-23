import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'caching',
  title: 'Caching',
  level: 'intermediate',
  minutes: 16,
  summary: 'Caching in Express 5 APIs: the cache-aside pattern with Redis, time-to-live values, cache keys, invalidation on writes, HTTP caching with Cache-Control and ETags, avoiding cache stampedes, and deciding what must never be cached.',

  definition: [
    'Caching stores the results of expensive operations, such as database queries or computed responses, in fast storage so later requests can be served without repeating the work, at the cost of possibly stale data.',
  ],
  why: [
    'A popular course catalogue might be read thousands of times per minute but change rarely; caching cuts database load and latency dramatically, while incorrect invalidation shows users outdated data.',
  ],
  internals: [
    'Redis is an in-memory key-value store used as a shared cache: `SET key value EX 60`, `GET key`, `DEL key`.',
    'Cache-aside: read from cache; on a miss, load from the database, store with a TTL and return; on writes, update the database then delete the affected keys.',
    'Keys must include everything the result depends on: `courses:list:level=beginner:page=2`; user-specific data needs the user id in the key, or it must not be shared.',
    'TTLs bound staleness; add random jitter so many keys do not expire at the same moment.',
    'HTTP caching: `Cache-Control: public, max-age=300` lets browsers and CDNs cache; Express adds ETags automatically, and clients revalidate with `If-None-Match` to get `304 Not Modified`.',
    'A stampede happens when a hot key expires and many requests rebuild it at once; coalesce concurrent misses into a single load.',
    'Never cache responses containing personal data in shared caches; use `Cache-Control: private, no-store` for them.',
  ],
  syntax: [
    {
      title: 'Cache-aside with Redis (requires npm install redis)',
      level: 'intermediate',
      language: 'javascript',
      code: `const { createClient } = require('redis');
const redis = createClient({ url: process.env.REDIS_URL });
await redis.connect();

async function getCourses(level) {
  const key = \`courses:list:level=\${level}\`;
  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);
  const courses = await Course.find({ level }).lean();
  await redis.set(key, JSON.stringify(courses), { EX: 600 + Math.floor(Math.random() * 60) });
  return courses;
}
async function updateCourse(id, changes) {
  const course = await Course.findByIdAndUpdate(id, changes, { new: true });
  await redis.del([\`courses:list:level=\${course.level}\`, \`courses:item:\${id}\`]);
  return course;
}`,
    },
  ],
  examples: [
    {
      title: 'Cache-aside with TTL and invalidation',
      level: 'beginner',
      language: 'javascript',
      filename: 'cache-aside.js',
      code: `class TtlCache {
  constructor(clock) { this.clock = clock; this.map = new Map(); this.hits = 0; this.misses = 0; }
  get(key) {
    const e = this.map.get(key);
    if (!e || e.expiresAt <= this.clock.now) { this.map.delete(key); this.misses++; return undefined; }
    this.hits++;
    return e.value;
  }
  set(key, value, ttlMs) { this.map.set(key, { value, expiresAt: this.clock.now + ttlMs }); }
  del(key) { this.map.delete(key); }
}

const clock = { now: 0 };
const cache = new TtlCache(clock);
const db = { courses: { c1: { id: 'c1', title: 'Express APIs' } }, queries: 0 };
function getCourse(id) {
  const key = \`course:\${id}\`;
  const hit = cache.get(key);
  if (hit) return \`\${hit.title} (cache)\`;
  db.queries++;
  const course = { ...db.courses[id] };
  cache.set(key, course, 60_000);
  return \`\${course.title} (db)\`;
}
function renameCourse(id, title) {
  db.courses[id].title = title;
  cache.del(\`course:\${id}\`);                         // invalidate after the write
}

console.log('t=0s  ', getCourse('c1'));
console.log('t=0s  ', getCourse('c1'));
clock.now = 30_000;
renameCourse('c1', 'Express 5 APIs');
console.log('t=30s ', getCourse('c1'));
clock.now = 89_000;
console.log('t=89s ', getCourse('c1'));
clock.now = 91_000;
console.log('t=91s ', getCourse('c1'));
console.log(\`db queries: \${db.queries}, hits: \${cache.hits}, misses: \${cache.misses}\`);`,
      output: `t=0s   Express APIs (db)
t=0s   Express APIs (cache)
t=30s  Express 5 APIs (db)
t=89s  Express 5 APIs (cache)
t=91s  Express 5 APIs (db)
db queries: 3, hits: 2, misses: 3`,
      runnable: true,
      steps: [
        'The first read misses and loads from the database; the second is served from memory.',
        'Renaming deletes the key, so the next read sees the new title immediately instead of waiting for the TTL.',
        'The entry written at 30s expires at 90s, so the 91s read reloads it; the TTL bounds staleness if an invalidation is ever missed.',
        'Redis provides the same operations shared across all app instances, which an in-process Map cannot.',
      ],
    },
    {
      title: 'HTTP caching with ETag and Cache-Control',
      level: 'intermediate',
      language: 'javascript',
      filename: 'http-cache.js',
      code: `const express = require('express');

let catalogue = { version: 1, domains: ['html', 'css', 'javascript'] };
const app = express();                                  // Express generates weak ETags by default
app.get('/api/domains', (req, res) => {
  res.set('Cache-Control', 'public, max-age=60');
  res.json(catalogue);
});
app.get('/api/me/progress', (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  res.json({ completed: 12 });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const first = await fetch(\`\${base}/api/domains\`);
  const etag = first.headers.get('etag');
  console.log('first:', first.status, first.headers.get('cache-control'), 'etag is weak:', etag.startsWith('W/"'));
  const again = await fetch(\`\${base}/api/domains\`, { cache: 'no-cache', headers: { 'If-None-Match': etag } });
  console.log('revalidate:', again.status, 'body length:', (await again.text()).length);
  catalogue = { version: 2, domains: ['html', 'css', 'javascript', 'typescript'] };
  const changed = await fetch(\`\${base}/api/domains\`, { cache: 'no-cache', headers: { 'If-None-Match': etag } });
  console.log('after change:', changed.status, (await changed.json()).version, 'new etag differs:', changed.headers.get('etag') !== etag);
  const priv = await fetch(\`\${base}/api/me/progress\`);
  console.log('private:', priv.status, priv.headers.get('cache-control'));
  server.close();
});`,
      output: `first: 200 public, max-age=60 etag is weak: true
revalidate: 304 body length: 0
after change: 200 2 new etag differs: true
private: 200 private, no-store`,
      runnable: true,
      steps: [
        'The ETag is a hash of the body; when the client sends it back unchanged, Express answers 304 with no body, saving bandwidth.',
        'Once the data changes the hash changes, so the client receives a fresh 200 response.',
        '`max-age=60` lets browsers and CDNs reuse the catalogue for a minute without asking at all.',
        'Per-user data is marked `private, no-store` so shared caches never serve one user\'s progress to another.',
      ],
    },
    {
      title: 'Preventing a cache stampede by coalescing misses',
      level: 'advanced',
      language: 'javascript',
      filename: 'stampede.js',
      code: `const cache = new Map();
const inflight = new Map();
let dbCalls = 0;

const slowQuery = (key) => new Promise((resolve) => { dbCalls++; setTimeout(() => resolve(\`report for \${key}\`), 50); });

async function naiveGet(key) {
  if (cache.has(key)) return cache.get(key);
  const value = await slowQuery(key);
  cache.set(key, value);
  return value;
}
async function coalescedGet(key) {
  if (cache.has(key)) return cache.get(key);
  if (inflight.has(key)) return inflight.get(key);   // join the load already running
  const p = slowQuery(key)
    .then((value) => { cache.set(key, value); return value; })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

(async () => {
  await Promise.all(Array.from({ length: 100 }, () => naiveGet('monthly-revenue')));
  console.log('naive: 100 concurrent misses ->', dbCalls, 'database queries');
  cache.clear();
  dbCalls = 0;
  const results = await Promise.all(Array.from({ length: 100 }, () => coalescedGet('monthly-revenue')));
  console.log('coalesced: 100 concurrent misses ->', dbCalls, 'database query');
  console.log('all callers got the same value:', results.every((r) => r === 'report for monthly-revenue'));
  await coalescedGet('monthly-revenue');
  console.log('later call served from cache, queries still', dbCalls);
})();`,
      output: `naive: 100 concurrent misses -> 100 database queries
coalesced: 100 concurrent misses -> 1 database query
all callers got the same value: true
later call served from cache, queries still 1`,
      runnable: true,
      steps: [
        'When a hot key expires under load, the naive version sends every waiting request to the database at once.',
        'Sharing one in-flight promise means only the first miss queries the database; the others await the same result.',
        'Across several servers, the same idea needs a short Redis lock (`SET key NX PX`) or early background refresh.',
      ],
    },
  ],
  lineByLine: [
    { code: 'redis.set(key, value) without EX', note: 'Keys never expire; always set a TTL.' },
    { code: 'key = \'courses\' for every filter', note: 'Different queries overwrite each other; include parameters in the key.' },
    { code: 'Caching /api/me with public, max-age', note: 'Shared caches could serve one user\'s data to another; use private, no-store.' },
  ],
  realWorld: [
    'TUC caches the public syllabus and domain list in Redis for 10 minutes and invalidates them when an admin publishes changes; progress and notes are never cached in shared caches.',
  ],
  mistakes: [
    { mistake: 'Updating the cache before the database write succeeds.', fix: 'Write to the database, then delete the key.' },
    { mistake: 'Caching everything by default.', fix: 'Cache hot, expensive, rarely changing data only.' },
  ],
  bestPractices: [
    'Use cache-aside with TTLs and explicit invalidation.',
    'Put every input of the result into the key.',
    'Mark private responses no-store.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the cache-aside pattern?', answer: 'The application checks the cache first, loads from the database on a miss and stores the result with a TTL, and on writes updates the database and then invalidates the related cache keys.' },
    { level: 'beginner', question: 'Why is cache invalidation hard?', answer: 'One write can affect many cached results, such as lists, counts and detail views, and missing any of them leaves stale data, while race conditions between reads and writes can repopulate old values.' },
    { level: 'intermediate', question: 'How do ETags work in Express?', answer: 'Express hashes the response body into an ETag header; the client sends it back in If-None-Match, and if the body is unchanged Express responds with 304 Not Modified and no body.' },
    { level: 'intermediate', question: 'What is the difference between Cache-Control public, private and no-store?', answer: 'public allows browsers and shared caches such as CDNs to store the response, private allows only the user\'s browser, and no-store forbids storing it anywhere, which suits sensitive data.' },
    { level: 'advanced', question: 'How do you protect an Express cache against a stampede when a hot key expires?', answer: 'When a popular key expires, many simultaneous requests miss and overload the database rebuilding it; prevent it with request coalescing, locks, early refresh before expiry and jittered TTLs.' },
    { level: 'scenario', question: 'After enabling caching, users see old course titles for 10 minutes. What do you fix?', answer: 'The update path is not invalidating the right keys; delete or update all keys that depend on the course after the database write, and add tests that a write followed by a read returns fresh data.' },
    { level: 'production', question: 'When should you not cache?', answer: 'Avoid caching data that changes on almost every request, must be strictly consistent like balances, is cheap to compute, or is user-specific in a shared cache without per-user keys.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Redis', task: 'Add cache-aside for the public domain list with a 10-minute TTL.', expected: 'Database hit only on misses.' },
    { level: 'intermediate', title: 'Invalidate', task: 'Delete affected keys when an admin edits a course.', expected: 'Changes visible immediately.' },
    { level: 'advanced', title: 'HTTP', task: 'Set Cache-Control and verify 304 responses with If-None-Match.', expected: 'Revalidation returns 304.' },
  ],
  quiz: [
    { question: 'What happens on a cache miss in cache-aside?', options: ['Return 404', 'Load from the database and store in the cache', 'Clear the cache'], answer: 1, explanation: 'The miss populates the cache.' },
    { question: 'Which header suits a user\'s private progress?', options: ['public, max-age=600', 'private, no-store', 'immutable'], answer: 1, explanation: 'Personal data must not be stored in shared caches.' },
    { question: 'What does 304 Not Modified mean?', options: ['The resource was deleted', 'The cached copy is still valid', 'The server failed'], answer: 1, explanation: 'The client can reuse its cached body.' },
  ],
  diagrams: [],
};
