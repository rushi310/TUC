import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'system-design-interview-questions',
  title: 'System Design Interview Questions',
  level: 'advanced',
  minutes: 120,
  summary: 'System design interview question bank: requirement gathering, capacity estimation, load balancing, caching strategies, database scaling with replicas and sharding, rate limiting, queues and asynchronous processing, consistency trade-offs and designing services such as a URL shortener or notification system.',

  definition: [
    'This bank covers the system design round for developers with some experience and the lighter design questions now asked of freshers: turning vague requirements into an architecture, estimating load and explaining the trade-offs behind each component.',
  ],
  why: [
    'Design rounds test how you think, not a memorised diagram: interviewers want clear requirements, rough numbers, a simple first design and reasoned improvements for scale, failure and cost, which mirrors how real systems are planned.',
  ],
  internals: [
    'Approach: clarify functional and non-functional requirements, estimate traffic and storage, sketch the API and data model, draw a high-level design, then deep-dive into bottlenecks such as hot keys, slow queries or single points of failure.',
    'Building blocks: load balancers, stateless application servers, caches (cache-aside, write-through, TTL and eviction), relational and NoSQL databases, read replicas, sharding, message queues, object storage, CDNs and rate limiters.',
    'Trade-offs: consistency versus availability during network partitions (CAP), latency versus cost, strong versus eventual consistency, synchronous calls versus queues, and the operational complexity each extra component adds.',
  ],
  syntax: [
    {
      title: 'A 45-minute design round structure',
      level: 'intermediate',
      language: 'text',
      code: `0-5 min    Requirements: features in scope, users, read/write ratio, latency and availability targets
5-10 min   Estimates: requests per second, storage per year, bandwidth, cache size
10-15 min  API and data model: endpoints, main entities, keys and indexes
15-25 min  High-level design: clients, CDN, load balancer, services, cache, database, queue
25-40 min  Deep dives: scaling the hot path, consistency, failure handling, monitoring
40-45 min  Summary: trade-offs made, what you would build next`,
    },
  ],
  examples: [
    {
      title: 'Capacity estimate for a URL shortener',
      level: 'beginner',
      language: 'text',
      filename: 'url-shortener-estimate.txt',
      code: `Assumptions (state them aloud and confirm with the interviewer)
  New short links:        10 million per month
  Read:write ratio:       100:1  (redirects are far more common than creation)
  Record size:            ~500 bytes (short code, long URL, owner, created_at, expiry)
  Retention:              5 years

Writes:   10,000,000 / (30 x 24 x 3,600 s)  = ~4 per second  (plan for a peak of ~40/s)
Reads:    4 x 100                           = ~400 per second (peak ~4,000/s)
Storage:  10M x 12 months x 5 years x 500 B = 600M records x 500 B = ~300 GB
Keyspace: base62 with 7 characters          = 62^7 = ~3.5 trillion codes
Cache:    20% of daily reads are hot links -> 400/s x 86,400 s x 20% x 500 B = ~3.5 GB of RAM`,
      output: `Conclusions
- Write load is small: one primary database handles it; generate codes from a counter or random base62 with a unique constraint.
- Reads dominate: put Redis (cache-aside, about 4 GB) in front of the database and answer redirects with 301 or 302.
- 300 GB over five years fits one well-indexed relational table; add read replicas before considering sharding.
- 7 characters give room for thousands of years at this rate, so code length is not a constraint.`,
      steps: [
        'Rounding numbers is expected in an interview; the goal is the order of magnitude that decides the design.',
        'The estimate shows that reads dominate, which justifies a cache and replicas before anything more complex.',
        'Always connect each number to a decision, as the conclusions do; numbers without decisions earn little credit.',
      ],
    },
    {
      title: 'Token bucket rate limiter',
      level: 'intermediate',
      language: 'javascript',
      filename: 'token-bucket.js',
      code: `// Token bucket rate limiter with an injectable clock (deterministic for testing)
class TokenBucket {
  constructor({ capacity, refillPerSecond, now }) {
    Object.assign(this, { capacity, refillPerSecond, now });
    this.buckets = new Map();                 // clientId -> { tokens, updatedAt } (production: Redis with atomic Lua)
  }
  take(clientId) {
    const t = this.now();
    const b = this.buckets.get(clientId) ?? { tokens: this.capacity, updatedAt: t };
    b.tokens = Math.min(this.capacity, b.tokens + ((t - b.updatedAt) / 1000) * this.refillPerSecond);
    b.updatedAt = t;
    this.buckets.set(clientId, b);
    if (b.tokens >= 1) { b.tokens -= 1; return { allowed: true, remaining: Math.floor(b.tokens) }; }
    const retryAfterMs = Math.ceil(((1 - b.tokens) / this.refillPerSecond) * 1000);
    return { allowed: false, remaining: 0, retryAfterMs };
  }
}

let clock = 0;
const limiter = new TokenBucket({ capacity: 5, refillPerSecond: 2, now: () => clock });
const fmt = (r) => (r.allowed ? \`200 (remaining \${r.remaining})\` : \`429 retry after \${r.retryAfterMs}ms\`);

console.log('burst of 7 requests at t=0ms');
for (let i = 1; i <= 7; i++) console.log(\`  #\${i} \${fmt(limiter.take('ip-1'))}\`);

clock = 500;
console.log(\`t=\${clock}ms: \${fmt(limiter.take('ip-1'))}\`);
console.log(\`t=\${clock}ms: \${fmt(limiter.take('ip-1'))}\`);
clock = 3500;
console.log(\`t=\${clock}ms (bucket refilled to capacity): \${fmt(limiter.take('ip-1'))}\`);
console.log(\`another client is unaffected: \${fmt(limiter.take('ip-2'))}\`);`,
      output: `burst of 7 requests at t=0ms
  #1 200 (remaining 4)
  #2 200 (remaining 3)
  #3 200 (remaining 2)
  #4 200 (remaining 1)
  #5 200 (remaining 0)
  #6 429 retry after 500ms
  #7 429 retry after 500ms
t=500ms: 200 (remaining 0)
t=500ms: 429 retry after 500ms
t=3500ms (bucket refilled to capacity): 200 (remaining 4)
another client is unaffected: 200 (remaining 4)`,
      runnable: true,
      steps: [
        'Save as token-bucket.js and run node token-bucket.js (Node 18 or later; written for Node 24). The clock is injected, so the output is the same on every run.',
        'The bucket allows a burst of 5 and then a steady 2 requests per second; rejected requests get a Retry-After value computed from the refill rate.',
        'Buckets are per client, so one noisy client cannot use up another\'s budget; across several servers, keep the buckets in Redis and update them atomically with a Lua script.',
      ],
    },
    {
      title: 'Cache-aside with LRU eviction and stampede protection',
      level: 'advanced',
      language: 'javascript',
      filename: 'cache.js',
      code: `// Cache-aside with LRU eviction, TTL and single-flight loading (prevents a cache stampede)
class LruCache {
  constructor({ max, ttlMs, now }) { Object.assign(this, { max, ttlMs, now }); this.map = new Map(); this.hits = 0; this.misses = 0; }
  get(key) {
    const entry = this.map.get(key);
    if (!entry || entry.expiresAt <= this.now()) { this.map.delete(key); this.misses++; return undefined; }
    this.map.delete(key); this.map.set(key, entry);      // move to most recently used
    this.hits++;
    return entry.value;
  }
  set(key, value) {
    this.map.delete(key);
    this.map.set(key, { value, expiresAt: this.now() + this.ttlMs });
    if (this.map.size > this.max) {
      const oldest = this.map.keys().next().value;       // Map keeps insertion order
      this.map.delete(oldest);
      console.log(\`  evicted \${oldest}\`);
    }
  }
}

let clock = 0;
let dbQueries = 0;
const cache = new LruCache({ max: 2, ttlMs: 60_000, now: () => clock });
const loading = new Map();

async function getCourse(id) {
  const cached = cache.get(id);
  if (cached) return cached;
  if (loading.has(id)) return loading.get(id);           // join the request already in progress
  const promise = (async () => {
    dbQueries++;
    await new Promise((r) => setTimeout(r, 10));         // slow database query
    const value = { id, title: \`Course \${id}\` };
    cache.set(id, value);
    return value;
  })().finally(() => loading.delete(id));
  loading.set(id, promise);
  return promise;
}

(async () => {
  await Promise.all(Array.from({ length: 100 }, () => getCourse('angular')));
  console.log(\`100 concurrent requests for a cold key -> db queries: \${dbQueries}\`);
  await getCourse('angular');
  await getCourse('java');
  await getCourse('angular');                            // angular becomes most recently used
  await getCourse('node');                               // exceeds max 2: evicts java, not angular
  console.log(\`keys now: \${[...cache.map.keys()].join(', ')}\`);
  clock = 61_000;                                        // past the TTL
  await getCourse('angular');
  console.log(\`after TTL expiry -> db queries: \${dbQueries}\`);
  console.log(\`hits: \${cache.hits}, misses: \${cache.misses}\`);
})();`,
      output: `100 concurrent requests for a cold key -> db queries: 1
  evicted java
keys now: angular, node
after TTL expiry -> db queries: 4
hits: 2, misses: 103`,
      runnable: true,
      steps: [
        'Save as cache.js and run node cache.js (Node 18 or later; written for Node 24).',
        'Cache-aside: read from the cache, on a miss load from the database and store the result; the loading map makes 100 concurrent misses share one database query instead of sending 100.',
        'The LRU policy evicted java, the least recently used key, and the TTL forced a reload after 60 seconds; Redis provides the same behaviour with maxmemory-policy allkeys-lru and key expiry.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Client -> CDN -> Load balancer -> API servers (stateless) -> Cache -> Primary DB + read replicas', note: 'the default starting architecture for a read-heavy web application' },
    { code: 'SET course:42 \'{...}\' EX 300', note: 'Redis command that caches a value with a 300-second expiry' },
    { code: 'hash(userId) % numberOfShards', note: 'simple shard routing that becomes hard to change; consistent hashing reduces data movement' },
  ],
  realWorld: [
    'At TUC this platform itself follows the same steps at small scale: a static prerendered Angular front end on a CDN, a stateless Express API and MongoDB; these questions prepare you for design rounds in product companies and for senior full-stack roles.',
  ],
  mistakes: [
    { mistake: 'Drawing a complex microservice diagram before clarifying requirements', fix: 'Ask about scale, features and constraints first, then design the simplest system that meets them.' },
    { mistake: 'Adding a cache without an invalidation plan', fix: 'Decide TTLs and which writes delete or update cache entries, and accept or avoid stale reads explicitly.' },
    { mistake: 'Ignoring failure of each component', fix: 'For every box, say what happens when it is slow or down: retries, fallbacks, replicas or queues.' },
  ],
  bestPractices: [
    'State assumptions and numbers before drawing boxes.',
    'Start simple and add components only for a stated bottleneck.',
    'Discuss failure modes and how the system degrades.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you start a system design interview?', answer: 'Clarify requirements and scope with the interviewer, agree on scale and non-functional goals such as latency and availability, then estimate load before proposing components.' },
    { level: 'beginner', question: 'What is horizontal versus vertical scaling?', answer: 'Vertical scaling adds CPU or memory to one machine and has a ceiling; horizontal scaling adds more machines behind a load balancer, which needs stateless servers and shared storage.' },
    { level: 'intermediate', question: 'What does a load balancer do?', answer: 'It spreads incoming requests across healthy servers using algorithms such as round robin or least connections, removes failed servers using health checks and often terminates TLS.' },
    { level: 'intermediate', question: 'What are common caching strategies?', answer: 'Cache-aside loads on a miss and is the most common, write-through updates cache and database together, write-behind writes to the database later, and every strategy needs TTLs or invalidation.' },
    { level: 'advanced', question: 'When would you use a message queue?', answer: 'To decouple a slow or unreliable step from the request, such as sending emails or processing videos, to absorb traffic spikes and to retry failed work without making users wait.' },
    { level: 'scenario', question: 'What is database sharding?', answer: 'Splitting data across several databases by a shard key such as user id so each holds a part, which scales writes and storage but complicates joins, transactions and rebalancing.' },
    { level: 'production', question: 'Design the core of a notification service that sends email, SMS and push messages.', answer: 'An API accepts requests and writes them to a queue, channel-specific workers send through providers with retries and rate limits, user preferences decide channels, and a log records delivery status.' },
    { level: 'advanced', question: 'Explain the CAP theorem in practical terms.', answer: 'During a network partition a distributed store must choose between rejecting some requests to stay consistent or answering them with possibly stale data to stay available; without partitions both are possible.' },
    { level: 'advanced', question: 'How do you prevent a cache stampede?', answer: 'Let one request load the missing key while others wait for it, add random jitter to TTLs so keys do not expire together, and refresh popular keys before they expire.' },
    { level: 'production', question: 'How would you make a service highly available?', answer: 'Run several instances across availability zones behind a load balancer, replicate data with automatic failover, remove single points of failure, add health checks, timeouts and circuit breakers, and test failover regularly.' },
  ],
  assignments: [
    { level: 'beginner', title: 'URL shortener design', task: 'Write a one-page design for a URL shortener with requirements, estimates, API, schema, architecture diagram and scaling plan.', expected: 'A reviewer can follow every decision back to a stated requirement or number.' },
    { level: 'intermediate', title: 'Rate limiter in Redis', task: 'Implement a token bucket rate limiter for an Express API using Redis and a Lua script.', expected: 'Load testing shows bursts allowed up to capacity and 429 responses with Retry-After beyond it, consistent across two API instances.' },
    { level: 'advanced', title: 'Failure analysis', task: 'Pick one design you made and list what happens when each component fails, with the mitigation for each.', expected: 'Every component has a failure mode, user impact and mitigation documented.' },
  ],
  quiz: [
    { question: 'A service handles 400 reads and 4 writes per second. Which change helps most first?', options: ['Sharding the database', 'A cache in front of the database', 'Splitting into microservices', 'Moving to a NoSQL database'], answer: 1, explanation: 'At a 100:1 read ratio a cache removes most database load with little complexity.' },
    { question: 'What must application servers be to scale horizontally behind a load balancer?', options: ['Written in the same language', 'Stateless, with sessions and files in shared stores', 'On one physical machine', 'Connected to separate databases'], answer: 1, explanation: 'Any server can then handle any request, so instances can be added or removed freely.' },
    { question: 'Which component best absorbs a sudden spike of video uploads that need slow processing?', options: ['A bigger CDN', 'A message queue with worker processes', 'A read replica', 'A shorter cache TTL'], answer: 1, explanation: 'The queue holds jobs until workers can process them, so the upload API stays fast.' },
  ],
  diagrams: ['fullstack-architecture'],
};
