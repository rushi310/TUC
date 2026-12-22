import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'caching-strategies',
  title: 'Caching Strategies',
  level: 'advanced',
  minutes: 17,
  summary: 'Where to cache in a backend and how to keep caches correct: cache-aside with TTLs and invalidation on write, HTTP caching headers for public data, stampede protection with single-flight loading, versioned keys and jittered TTLs in Redis, and why per-user data needs private or no-store.',

  definition: [
    'Caching stores the result of expensive work (a query, a computation, a remote call) closer to where it is needed so later requests are faster; a caching strategy decides what is cached, where, for how long and how stale data is removed.',
  ],
  why: [
    'Caching is the cheapest way to cut latency and database load, and the easiest way to serve wrong data: stale progress, one user\'s data leaked to another through a shared cache, or a database knocked over when a popular key expires.',
  ],
  internals: [
    'Layers: browser and CDN caches controlled by Cache-Control and ETag; an in-process memory cache (fastest, per instance); a shared cache such as Redis (consistent across instances, one network hop); and the database\'s own buffer cache.',
    'Patterns: cache-aside (the application reads the cache, loads from the database on a miss and stores the result) is the most common; read-through and write-through move that logic into a caching layer; write-behind writes to the cache first and persists later, trading durability for speed.',
    'Invalidation: expire entries with a TTL, delete keys when the underlying data changes, or bump a version number embedded in keys so a whole group of entries is abandoned at once.',
    'Stampede: when a hot key expires, many concurrent requests miss together and all hit the database; single-flight loading, jittered TTLs and stale-while-revalidate spread or collapse that load.',
    'Safety: never put per-user responses in a shared cache keyed only by URL; mark them Cache-Control: private or no-store, and include the user or tenant in server-side cache keys.',
  ],
  syntax: [
    {
      title: 'HTTP caching headers for public and private data',
      level: 'beginner',
      language: 'javascript',
      code: `app.get('/api/v1/domains', (req, res) => {
  // Same for every visitor: browsers and CDNs may cache, and serve stale briefly while revalidating
  res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.json(domains);
});

app.get('/api/v1/progress', requireAuth, async (req, res) => {
  // Per user: never stored by shared caches or the browser cache
  res.set('Cache-Control', 'private, no-store');
  res.json(await progressService.forUser(req.user.id));
});`,
    },
  ],
  examples: [
    {
      title: 'Cache-aside with a TTL and invalidation on write',
      level: 'beginner',
      language: 'javascript',
      filename: 'cache-aside.js',
      code: `class TtlCache {
  constructor(now) {
    this.now = now;
    this.entries = new Map();
    this.stats = { hits: 0, misses: 0 };
  }
  get(key) {
    const entry = this.entries.get(key);
    if (!entry || entry.expiresAt <= this.now()) {
      this.entries.delete(key);
      this.stats.misses += 1;
      return undefined;
    }
    this.stats.hits += 1;
    return entry.value;
  }
  set(key, value, ttlMs) {
    this.entries.set(key, { value, expiresAt: this.now() + ttlMs });
  }
  delete(key) {
    this.entries.delete(key);
  }
}

let clock = 0; // a fake clock in milliseconds keeps the demo deterministic
const cache = new TtlCache(() => clock);
const database = { jwt: { title: 'JWT' } };
let databaseReads = 0;

function getLesson(id) {
  const cached = cache.get(\`lesson:\${id}\`);
  if (cached) return { ...cached, source: 'cache' };
  databaseReads += 1;
  const row = { ...database[id] };
  cache.set(\`lesson:\${id}\`, row, 60_000);
  return { ...row, source: 'database' };
}

function renameLesson(id, title) {
  database[id].title = title; // write to the source of truth first
  cache.delete(\`lesson:\${id}\`); // then drop the cached copy
}

for (const [at, action] of [[0, 'read'], [10, 'read'], [30, 'rename'], [31, 'read'], [50, 'read'], [95, 'read']]) {
  clock = at * 1000;
  if (action === 'rename') {
    renameLesson('jwt', 'JSON Web Tokens');
    console.log(\`t=\${at}s renamed the lesson and deleted lesson:jwt from the cache\`);
  } else {
    const lesson = getLesson('jwt');
    console.log(\`t=\${at}s \${lesson.title} from \${lesson.source}\`);
  }
}
console.log(\`hits \${cache.stats.hits}, misses \${cache.stats.misses}, database reads \${databaseReads}\`);`,
      output: `t=0s JWT from database
t=10s JWT from cache
t=30s renamed the lesson and deleted lesson:jwt from the cache
t=31s JSON Web Tokens from database
t=50s JSON Web Tokens from cache
t=95s JSON Web Tokens from database
hits 2, misses 3, database reads 3`,
      runnable: true,
      steps: [
        'Run with `node cache-aside.js`; the clock is a variable so the TTL behaviour is the same on every run.',
        'The rename writes the database first and then deletes the key, so the next read reloads fresh data. Deleting instead of updating the cache avoids racing writers storing an older value last.',
        'The entry stored at 31 s expires at 91 s, so the read at 95 s is a miss even though nothing changed: the TTL is the safety net that limits how long any missed invalidation can serve stale data.',
      ],
    },
    {
      title: 'Collapsing a cache stampede with single-flight loading',
      level: 'intermediate',
      language: 'javascript',
      filename: 'single-flight.js',
      code: `const { setTimeout: sleep } = require('node:timers/promises');

const cache = new Map();
const inFlight = new Map();
let loads = 0;

async function loadLeaderboard() {
  loads += 1;
  await sleep(50); // a slow aggregation query
  return ['asha', 'ravi', 'meera'];
}

async function naive(key, loader) {
  if (cache.has(key)) return cache.get(key);
  const value = await loader();
  cache.set(key, value);
  return value;
}

function singleFlight(key, loader) {
  if (cache.has(key)) return Promise.resolve(cache.get(key));
  if (inFlight.has(key)) return inFlight.get(key);
  const promise = loader()
    .then((value) => {
      cache.set(key, value);
      return value;
    })
    .finally(() => inFlight.delete(key));
  inFlight.set(key, promise);
  return promise;
}

async function main() {
  await Promise.all(Array.from({ length: 20 }, () => naive('leaderboard', loadLeaderboard)));
  console.log(\`naive: 20 concurrent misses -> \${loads} database loads\`);

  cache.clear();
  loads = 0;
  const results = await Promise.all(Array.from({ length: 20 }, () => singleFlight('leaderboard', loadLeaderboard)));
  console.log(\`single flight: 20 concurrent misses -> \${loads} database load, same result for all: \${results.every((r) => r === results[0])}\`);

  loads = 0;
  const failing = async () => {
    loads += 1;
    await sleep(20);
    throw new Error('db timeout');
  };
  const settled = await Promise.allSettled(Array.from({ length: 5 }, () => singleFlight('streaks', failing)));
  const rejected = settled.filter((s) => s.status === 'rejected');
  console.log(\`failing load: \${loads} attempt, \${rejected.length} callers rejected with "\${rejected[0].reason.message}", cached: \${cache.has('streaks')}, in flight: \${inFlight.size}\`);

  const streaks = await singleFlight('streaks', async () => {
    loads += 1;
    return { asha: 12 };
  });
  console.log(\`retry after the failure -> \${loads} attempts in total, cached: \${cache.has('streaks')}, asha streak \${streaks.asha}\`);
}

main();`,
      output: `naive: 20 concurrent misses -> 20 database loads
single flight: 20 concurrent misses -> 1 database load, same result for all: true
failing load: 1 attempt, 5 callers rejected with "db timeout", cached: false, in flight: 0
retry after the failure -> 2 attempts in total, cached: true, asha streak 12`,
      runnable: true,
      steps: [
        'Run with `node single-flight.js`; no packages are needed.',
        'All twenty naive callers check the cache before the first query finishes, so each starts its own query. Single flight stores the pending promise, so later callers wait for the same load.',
        'Failures are not cached: finally removes the in-flight entry, every waiting caller sees the error, and the next request tries again. Single flight works per process; across many instances combine it with jittered TTLs, a short Redis lock or stale-while-revalidate.',
      ],
    },
    {
      title: 'Redis cache-aside with versioned keys and jittered TTLs',
      level: 'advanced',
      language: 'javascript',
      filename: 'catalog-cache.mjs',
      code: `import { createClient } from 'redis';

const redis = createClient({ url: process.env.REDIS_URL });
redis.on('error', (err) => logger.warn({ err }, 'redis connection error'));
await redis.connect();

const VERSION_KEY = 'catalog:version';
const BASE_TTL_SECONDS = 300;
// Up to 10% random extra so keys written together do not all expire together
const ttlWithJitter = () => BASE_TTL_SECONDS + Math.floor(Math.random() * BASE_TTL_SECONDS * 0.1);

async function catalogKey(domain) {
  const version = (await redis.get(VERSION_KEY)) ?? '1';
  return \`catalog:v\${version}:\${domain}\`;
}

export async function getDomainCatalog(domain, loadFromDatabase) {
  let key;
  try {
    key = await catalogKey(domain);
    const hit = await redis.get(key);
    if (hit) return JSON.parse(hit);
  } catch (err) {
    logger.warn({ err }, 'cache unavailable, reading the database'); // the cache must never be a hard dependency
  }
  const catalog = await loadFromDatabase(domain);
  if (key) {
    redis.set(key, JSON.stringify(catalog), { EX: ttlWithJitter() }).catch((err) => logger.warn({ err }, 'cache write failed'));
  }
  return catalog;
}

// Called after an admin publishes lesson changes: every old key is abandoned and expires on its own
export async function invalidateAllCatalogs() {
  await redis.incr(VERSION_KEY);
}`,
      output: `GET  /api/v1/domains/sql/catalog   cache miss, MongoDB 38 ms, SET catalog:v1:sql EX 317
GET  /api/v1/domains/sql/catalog   cache hit, 1 ms
POST /api/v1/admin/publish         INCR catalog:version -> 2
GET  /api/v1/domains/sql/catalog   cache miss (catalog:v2:sql), MongoDB 35 ms
$ redis-cli TTL catalog:v2:sql
(integer) 312`,
      steps: [
        'Uses the redis (node-redis) 4.x client as an ES module with top-level await; logger is your application logger, and the log lines and TTL values are illustrative because the jitter is random.',
        'Version numbers turn "delete every catalog key" into a single INCR: readers build keys with the new version, and the old entries simply expire, which avoids scanning Redis for keys to delete.',
        'Redis failures fall back to the database instead of failing the request, and the write is not awaited so a slow cache never slows the response. Watch database capacity: if Redis is down, every request becomes a miss.',
      ],
    },
  ],
  lineByLine: [
    { code: 'cache.delete(`lesson:${id}`);', note: 'Invalidates on write so the next read reloads fresh data.' },
    { code: 'if (inFlight.has(key)) return inFlight.get(key);', note: 'Concurrent callers share one pending load.' },
    { code: 'redis.incr(VERSION_KEY)', note: 'Abandons a whole group of keys with one command.' },
  ],
  realWorld: [
    'TUC\'s syllabus and domain catalog are the same for everyone and change only on deploy, so they can be cached aggressively; progress, notes and bookmarks are per user and are never cached in shared layers.',
  ],
  mistakes: [
    { mistake: 'Caching per-user responses with Cache-Control public.', fix: 'Use private or no-store and include the user in server keys.' },
    { mistake: 'Updating the cache before the database.', fix: 'Write the database first, then delete the cache key.' },
    { mistake: 'Giving every key the same TTL.', fix: 'Add jitter so hot keys do not expire together.' },
  ],
  bestPractices: [
    'Cache data that is read often and changes rarely.',
    'Invalidate on write and keep a TTL as a safety net.',
    'Never share caches across users without the user in the key.',
  ],
  interview: [
    { level: 'beginner', question: 'What is cache-aside and when would you use it?', answer: 'The application checks the cache, loads from the database on a miss and stores the result itself; it suits read-heavy data where the code controls what is cached and a cache outage can fall back to the database.' },
    { level: 'beginner', question: 'Why delete a cache entry on write rather than update it?', answer: 'Two concurrent writers can update the cache in the opposite order to the database, leaving an old value cached; deleting lets the next reader load the committed value, and the TTL limits any remaining race.' },
    { level: 'intermediate', question: 'Compare an in-process cache with Redis.', answer: 'In-process memory is fastest and needs no network but is duplicated and inconsistent across instances and lost on restart; Redis is shared, survives app restarts and supports TTLs and atomic operations at the cost of a network hop.' },
    { level: 'intermediate', question: 'What is a cache stampede and how do you prevent it?', answer: 'Many requests miss the same expired hot key at once and overload the source; prevent it with single-flight loading, short locks, jittered expirations, early refresh or serving stale data while one request revalidates.' },
    { level: 'advanced', question: 'How do Cache-Control public, private and no-store differ?', answer: 'Public lets shared caches such as CDNs store the response, private limits storage to the user\'s own browser, and no-store forbids storing it anywhere, which suits sensitive per-user API responses.' },
    { level: 'scenario', question: 'After a deploy, users see an old course outline for ten minutes. How do you fix it?', answer: 'Find which layer holds it (CDN, browser, Redis or memory), invalidate on publish with versioned keys or explicit purges, shorten TTLs for content that changes on deploy, and use hashed URLs for static assets.' },
    { level: 'production', question: 'How do you decide whether data should be cached at all?', answer: 'Measure read frequency, cost to compute, tolerance for staleness and how per-user it is; cache hot, expensive, shareable data with a clear invalidation trigger, and skip data that changes constantly or must always be exact.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Cache-aside', task: 'Add cache-aside with TTL and invalidation to a lesson endpoint.', expected: 'Reads after writes return new data.' },
    { level: 'intermediate', title: 'Stampede', task: 'Add single-flight loading to a slow endpoint and load test it.', expected: 'One query per expiry.' },
    { level: 'advanced', title: 'Headers', task: 'Set correct Cache-Control on public and per-user routes.', expected: 'No per-user response is public.' },
  ],
  quiz: [
    { question: 'What happens to a cached entry in cache-aside when the record is updated?', options: ['It is updated before the database', 'It is deleted after the database write', 'Nothing until restart'], answer: 1, explanation: 'Deleting after the write avoids stale overwrites.' },
    { question: 'Which header keeps a per-user response out of every cache?', options: ['public, max-age=60', 'no-store', 'immutable'], answer: 1, explanation: 'no-store forbids storing the response anywhere.' },
    { question: 'Why add jitter to TTLs?', options: ['To make keys shorter', 'To stop many keys expiring at the same moment', 'To encrypt values'], answer: 1, explanation: 'Spread expirations reduce stampedes.' },
  ],
  diagrams: [],
};
