import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'rate-limiting',
  title: 'Rate Limiting',
  level: 'intermediate',
  minutes: 14,
  summary: 'How APIs protect themselves and their users from excessive requests: fixed window counters, sliding window logs, token buckets that allow controlled bursts, keys per user, API key or IP, and the 429 Too Many Requests response with Retry-After and RateLimit headers.',

  definition: [
    'Rate limiting restricts how many requests a client can make in a period, rejecting or delaying the excess, to protect capacity, control cost and slow down brute-force and scraping attacks.',
  ],
  why: [
    'Without limits, one buggy client or attacker can exhaust database connections, run up cloud bills, brute-force passwords or scrape all data; OWASP lists Unrestricted Resource Consumption as API4:2023.',
  ],
  internals: [
    'Fixed window: count requests per key per clock window (for example per minute). Cheap, but allows up to twice the limit across a window boundary.',
    'Sliding window log: keep timestamps of recent requests and count those inside the last window. Accurate, but memory grows with the limit; the sliding window counter approximates it with two counters.',
    'Token bucket: a bucket holds up to N tokens, refilled at a steady rate; each request takes one. It allows short bursts while enforcing an average rate. Leaky bucket smooths output at a constant rate.',
    'Response: 429 Too Many Requests (RFC 6585) with Retry-After in seconds; RateLimit-Limit and RateLimit-Remaining headers (IETF draft) let clients pace themselves.',
    'Keys: authenticated user or API key where possible; IP addresses are shared behind NAT and must be read correctly behind proxies (Express trust proxy). Multiple instances need a shared store such as Redis.',
    'Apply stricter limits to expensive or sensitive endpoints: login, password reset, OTP verification, search and exports.',
  ],
  syntax: [
    {
      title: 'Limit headers',
      level: 'beginner',
      language: 'text',
      code: `HTTP/1.1 429 Too Many Requests
Retry-After: 30
RateLimit-Limit: 100
RateLimit-Remaining: 0
RateLimit-Reset: 30`,
    },
  ],
  examples: [
    {
      title: 'A fixed window limiter with 429',
      level: 'beginner',
      language: 'javascript',
      filename: 'fixed-window.js',
      code: `const express = require('express');
const app = express();
const LIMIT = 3;
const WINDOW = 60;
let clock = 1767225630;
const counters = new Map();

app.use((req, res, next) => {
  const key = req.get('X-Api-Key') ?? req.ip;
  const windowStart = Math.floor(clock / WINDOW) * WINDOW;
  const id = \`\${key}:\${windowStart}\`;
  const count = (counters.get(id) ?? 0) + 1;
  counters.set(id, count);
  res.set('RateLimit-Limit', String(LIMIT));
  res.set('RateLimit-Remaining', String(Math.max(0, LIMIT - count)));
  if (count > LIMIT) {
    res.set('Retry-After', String(windowStart + WINDOW - clock));
    return res.status(429).json({ title: 'Too Many Requests' });
  }
  next();
});
app.get('/search', (req, res) => res.json({ results: [] }));

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/search\`;
  const call = async (label) => {
    const res = await fetch(url, { headers: { 'X-Api-Key': 'key-1' } });
    await res.text();
    const extra = res.status === 429 ? \`retry-after \${res.headers.get('retry-after')}\` : \`remaining \${res.headers.get('ratelimit-remaining')}\`;
    console.log(\`\${label}: \${res.status} \${extra}\`);
  };
  for (let i = 1; i <= 4; i++) await call(\`request \${i}\`);
  clock += 30;
  await call('after 30s');
  server.close();
});`,
      output: `request 1: 200 remaining 2
request 2: 200 remaining 1
request 3: 200 remaining 0
request 4: 429 retry-after 30
after 30s: 200 remaining 2`,
      runnable: true,
      steps: [
        'Run with `node fixed-window.js` after `npm install express`; the clock is a variable starting 30 seconds into a minute, so the output is deterministic.',
        'The fourth request in the window gets 429 with Retry-After telling the client to wait the 30 seconds left in the window.',
        'Old window counters are never deleted here; production stores use expiring keys, such as Redis INCR with EXPIRE, or a library such as express-rate-limit.',
      ],
    },
    {
      title: 'Fixed window versus sliding log at a boundary',
      level: 'intermediate',
      language: 'javascript',
      filename: 'sliding-window.js',
      code: `function fixedWindow(limit, windowSec) {
  const counts = new Map();
  return (t) => {
    const w = Math.floor(t / windowSec);
    const n = (counts.get(w) ?? 0) + 1;
    counts.set(w, n);
    return n <= limit;
  };
}
function slidingLog(limit, windowSec) {
  const log = [];
  return (t) => {
    while (log.length && log[0] <= t - windowSec) log.shift();
    if (log.length >= limit) return false;
    log.push(t);
    return true;
  };
}

const times = [59, 59, 59, 59, 59, 60, 60, 60, 60, 60];
const fixed = fixedWindow(5, 60);
const sliding = slidingLog(5, 60);
const fixedAllowed = times.filter((t) => fixed(t)).length;
const slidingAllowed = times.filter((t) => sliding(t)).length;
console.log(\`fixed window: \${fixedAllowed} of \${times.length} allowed between t=59 and t=60\`);
console.log(\`sliding log: \${slidingAllowed} of \${times.length} allowed between t=59 and t=60\`);
console.log('sliding log at t=118:', sliding(118));
console.log('sliding log at t=119:', sliding(119));`,
      output: `fixed window: 10 of 10 allowed between t=59 and t=60
sliding log: 5 of 10 allowed between t=59 and t=60
sliding log at t=118: false
sliding log at t=119: true`,
      runnable: true,
      steps: [
        'Run with `node sliding-window.js`; no packages are needed.',
        'With a limit of 5 per minute, the fixed window lets 10 requests through in two seconds because t=59 and t=60 fall into different windows.',
        'The sliding log counts the real last 60 seconds, so it allows only 5 and admits the next request at t=119, when the oldest timestamps leave the window. Rejected requests are not logged.',
      ],
    },
    {
      title: 'Token bucket with per-key bursts',
      level: 'advanced',
      language: 'javascript',
      filename: 'token-bucket.js',
      code: `const express = require('express');
const app = express();
const CAPACITY = 3;
const RATE = 0.5;
let clock = 0;
const buckets = new Map();

function takeToken(key, now) {
  const bucket = buckets.get(key) ?? { tokens: CAPACITY, updated: now };
  bucket.tokens = Math.min(CAPACITY, bucket.tokens + (now - bucket.updated) * RATE);
  bucket.updated = now;
  buckets.set(key, bucket);
  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return { ok: true, remaining: Math.floor(bucket.tokens) };
  }
  return { ok: false, retryAfter: Math.ceil((1 - bucket.tokens) / RATE) };
}

app.use((req, res, next) => {
  const result = takeToken(req.get('X-Api-Key') ?? req.ip, clock);
  if (!result.ok) {
    res.set('Retry-After', String(result.retryAfter));
    return res.status(429).type('application/problem+json').send(JSON.stringify({ title: 'Too Many Requests', status: 429 }));
  }
  res.set('RateLimit-Remaining', String(result.remaining));
  next();
});
app.get('/export', (req, res) => res.json({ ok: true }));

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/export\`;
  const plan = [[0, 'A'], [0, 'A'], [0, 'A'], [0, 'A'], [1, 'A'], [2, 'A'], [2, 'B'], [10, 'A']];
  for (const [time, key] of plan) {
    clock = time;
    const res = await fetch(url, { headers: { 'X-Api-Key': key } });
    await res.text();
    const detail = res.status === 429 ? \`retry-after=\${res.headers.get('retry-after')}\` : \`remaining=\${res.headers.get('ratelimit-remaining')}\`;
    console.log(\`t=\${time} \${key}: \${res.status} \${detail}\`);
  }
  server.close();
});`,
      output: `t=0 A: 200 remaining=2
t=0 A: 200 remaining=1
t=0 A: 200 remaining=0
t=0 A: 429 retry-after=2
t=1 A: 429 retry-after=1
t=2 A: 200 remaining=0
t=2 B: 200 remaining=2
t=10 A: 200 remaining=2`,
      runnable: true,
      steps: [
        'Run with `node token-bucket.js` after `npm install express`; each key\'s bucket holds 3 tokens and refills one token every 2 seconds.',
        'Key A bursts three requests, is told exactly how long to wait, and gets a token back at t=2, while key B has its own full bucket.',
        'By t=10 bucket A has refilled to its capacity of 3, not 4. Across several server instances the bucket state belongs in Redis, updated atomically with a Lua script.',
      ],
    },
  ],
  lineByLine: [
    { code: '`res.set(\'Retry-After\', ...)`', note: 'Tells the client how many seconds to wait.' },
    { code: '`Math.floor(clock / WINDOW) * WINDOW`', note: 'Finds the start of the current fixed window.' },
    { code: '`Math.min(CAPACITY, tokens + elapsed * RATE)`', note: 'Refills a token bucket without exceeding its capacity.' },
  ],
  realWorld: [
    'TUC\'s planned backend rate-limits /api/v1/auth/login and register per IP and per email, and applies a looser general limit to the rest of the API.',
  ],
  mistakes: [
    { mistake: 'Keeping counters in process memory across several instances.', fix: 'Use a shared store such as Redis.' },
    { mistake: 'Limiting only by IP behind a proxy.', fix: 'Configure trust proxy and prefer user or key based limits.' },
    { mistake: 'Returning 429 without Retry-After.', fix: 'Tell clients when to try again.' },
  ],
  bestPractices: [
    'Return 429 with Retry-After.',
    'Use stricter limits on authentication endpoints.',
    'Use a shared store when running several instances.',
  ],
  interview: [
    { level: 'beginner', question: 'What problems does rate limiting solve for a REST API?', answer: 'To keep one client from exhausting shared capacity, to cap infrastructure costs, and to slow brute-force, credential stuffing, scraping and enumeration attacks.' },
    { level: 'beginner', question: 'Compare fixed window, sliding window and token bucket algorithms.', answer: 'Fixed windows are cheap but allow bursts at boundaries; sliding windows track the true recent rate; token buckets allow controlled bursts up to a capacity while enforcing an average refill rate.' },
    { level: 'intermediate', question: 'What should a rate-limited response look like?', answer: 'Status 429 Too Many Requests with a Retry-After header and a consistent error body, and ideally RateLimit headers on every response so clients can slow down before hitting the limit.' },
    { level: 'intermediate', question: 'How do you rate-limit across several API instances?', answer: 'Store counters or buckets in a shared, fast store such as Redis with atomic operations and expiring keys, or enforce limits at an API gateway in front of all instances.' },
    { level: 'advanced', question: 'What key should a rate limiter use?', answer: 'The authenticated user or API key where available, because IPs are shared behind NAT and change on mobile; use IP for anonymous endpoints, read correctly behind trusted proxies.' },
    { level: 'scenario', question: 'Attackers spread a credential stuffing attack across thousands of IPs. Why does per-IP limiting fail, and what helps?', answer: 'Each IP stays under the limit; add per-account limits and lockout delays, breached-password checks, MFA, bot detection and alerts on overall failed-login rates.' },
    { level: 'production', question: 'How should an Angular client react to 429 responses?', answer: 'Stop retrying immediately, wait for the Retry-After duration with backoff and jitter, show a friendly message for user-triggered actions, and avoid duplicate requests from repeated clicks.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Fixed', task: 'Implement a fixed window limiter with 429 and Retry-After.', expected: 'Fourth request is rejected.' },
    { level: 'intermediate', title: 'Compare', task: 'Show the boundary burst of a fixed window against a sliding log.', expected: 'Counts differ.' },
    { level: 'advanced', title: 'Bucket', task: 'Build a per-key token bucket and test bursts and refills.', expected: 'Retry-After is accurate.' },
  ],
  quiz: [
    { question: 'Which status code means too many requests?', options: ['403', '429', '503'], answer: 1, explanation: 'RFC 6585 defines 429 Too Many Requests.' },
    { question: 'Which algorithm allows controlled bursts?', options: ['Fixed window', 'Token bucket', 'Round robin'], answer: 1, explanation: 'Tokens accumulate up to a capacity and allow short bursts.' },
    { question: 'Why is per-IP limiting weak alone?', options: ['IPs are secret', 'Many users share IPs and attackers rotate them', 'IPs are too long'], answer: 1, explanation: 'NAT and botnets make IPs a poor identity.' },
  ],
  diagrams: [],
};
