import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'rate-limiting',
  title: 'Rate Limiting',
  level: 'intermediate',
  minutes: 15,
  summary: 'Protecting Express 5 APIs with rate limiting: fixed window, sliding window and token bucket algorithms, keying by IP, user or account, RateLimit and Retry-After headers, 429 responses, trust proxy and client IP accuracy, stricter limits for login and OTP routes, and shared stores such as Redis for multiple instances.',

  definition: [
    'Rate limiting restricts how many requests a client may make in a time window, rejecting excess requests with 429 Too Many Requests to protect the service from abuse, brute force and overload.',
  ],
  why: [
    'Without limits, a single script can brute-force passwords, scrape all data, exhaust database connections or run up costs for paid APIs such as email and SMS.',
  ],
  internals: [
    '`express-rate-limit` provides middleware: `rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: \'draft-8\', legacyHeaders: false })`.',
    'Fixed windows are simple but allow bursts at window boundaries; sliding windows and token buckets smooth traffic.',
    'Choose the key carefully: IP for anonymous traffic, user id for authenticated APIs, and account or email for login to stop distributed guessing.',
    'Behind a proxy, set `app.set(\'trust proxy\', 1)` (the exact number of hops) so `req.ip` is the client, not the proxy; trusting everything lets clients spoof X-Forwarded-For.',
    'In-memory counters work only for one process; multiple instances need a shared store such as Redis.',
    'Respond with 429, a Retry-After header and a clear JSON error so clients can back off.',
  ],
  syntax: [
    {
      title: 'express-rate-limit with a Redis store (requires npm install express-rate-limit rate-limit-redis redis)',
      level: 'intermediate',
      language: 'javascript',
      code: `const { rateLimit } = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');

app.set('trust proxy', 1);                       // exactly one proxy (e.g. Nginx) in front
app.use('/api', rateLimit({ windowMs: 15 * 60_000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  keyGenerator: (req) => \`\${req.ip}:\${String(req.body?.email).toLowerCase()}\`,
  store: new RedisStore({ sendCommand: (...args) => redisClient.sendCommand(args) }),
});
app.post('/api/v1/auth/login', loginLimiter, loginController);`,
    },
  ],
  examples: [
    {
      title: 'A fixed-window limiter middleware',
      level: 'beginner',
      language: 'javascript',
      filename: 'fixed-window.js',
      code: `const express = require('express');

function rateLimit({ windowMs, limit, now = Date.now }) {
  const hits = new Map();                                  // key -> { count, resetAt }
  return (req, res, next) => {
    const t = now();
    let entry = hits.get(req.ip);
    if (!entry || t >= entry.resetAt) {
      entry = { count: 0, resetAt: t + windowMs };
      hits.set(req.ip, entry);
    }
    entry.count += 1;
    const remaining = Math.max(0, limit - entry.count);
    const resetSec = Math.ceil((entry.resetAt - t) / 1000);
    res.set('RateLimit', \`limit=\${limit}, remaining=\${remaining}, reset=\${resetSec}\`);
    if (entry.count > limit) {
      res.set('Retry-After', String(resetSec));
      return res.status(429).json({ error: 'Too many requests, try again later' });
    }
    next();
  };
}

let clock = 0;
const app = express();
app.use(rateLimit({ windowMs: 60_000, limit: 3, now: () => clock }));
app.get('/api/courses', (req, res) => res.json(['Node.js']));

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/api/courses\`;
  const hit = async (label) => {
    const res = await fetch(url);
    console.log(\`\${label}: \${res.status} RateLimit="\${res.headers.get('ratelimit')}" Retry-After=\${res.headers.get('retry-after') ?? '-'}\`);
  };
  for (let i = 1; i <= 4; i++) await hit(\`t=0s request \${i}\`);
  clock = 45_000;
  await hit('t=45s');
  clock = 60_000;
  await hit('t=60s new window');
  server.close();
});`,
      output: `t=0s request 1: 200 RateLimit="limit=3, remaining=2, reset=60" Retry-After=-
t=0s request 2: 200 RateLimit="limit=3, remaining=1, reset=60" Retry-After=-
t=0s request 3: 200 RateLimit="limit=3, remaining=0, reset=60" Retry-After=-
t=0s request 4: 429 RateLimit="limit=3, remaining=0, reset=60" Retry-After=60
t=45s: 429 RateLimit="limit=3, remaining=0, reset=15" Retry-After=15
t=60s new window: 200 RateLimit="limit=3, remaining=2, reset=60" Retry-After=-`,
      runnable: true,
      steps: [
        'The injectable clock makes the window behaviour visible without waiting a minute.',
        'Retry-After tells the client exactly how long to wait; well-behaved clients back off instead of hammering.',
        'Rejected requests still count toward the window, so a client that keeps retrying stays blocked until the reset.',
      ],
    },
    {
      title: 'Token bucket for smoother limits',
      level: 'intermediate',
      language: 'javascript',
      filename: 'token-bucket.js',
      code: `class TokenBucket {
  constructor({ capacity, refillPerSec }) {
    this.capacity = capacity;
    this.refillPerSec = refillPerSec;
    this.buckets = new Map();                       // key -> { tokens, last }
  }
  take(key, nowMs) {
    const b = this.buckets.get(key) ?? { tokens: this.capacity, last: nowMs };
    b.tokens = Math.min(this.capacity, b.tokens + ((nowMs - b.last) / 1000) * this.refillPerSec);
    b.last = nowMs;
    this.buckets.set(key, b);
    if (b.tokens < 1) return { allowed: false, retryAfterMs: Math.ceil(((1 - b.tokens) / this.refillPerSec) * 1000) };
    b.tokens -= 1;
    return { allowed: true, left: Math.floor(b.tokens) };
  }
}

const bucket = new TokenBucket({ capacity: 5, refillPerSec: 1 });   // bursts of 5, then 1 per second
const timeline = [0, 0, 0, 0, 0, 0, 0, 500, 1000, 1000, 3000, 3000, 3000];
const out = [];
for (const t of timeline) {
  const r = bucket.take('user:asha', t);
  out.push(\`t=\${t}ms \${r.allowed ? \`ok (left \${r.left})\` : \`429 retry in \${r.retryAfterMs}ms\`}\`);
}
console.log(out.join('\\n'));
console.log('other user:', JSON.stringify(bucket.take('user:ravi', 0)));`,
      output: `t=0ms ok (left 4)
t=0ms ok (left 3)
t=0ms ok (left 2)
t=0ms ok (left 1)
t=0ms ok (left 0)
t=0ms 429 retry in 1000ms
t=0ms 429 retry in 1000ms
t=500ms 429 retry in 500ms
t=1000ms ok (left 0)
t=1000ms 429 retry in 1000ms
t=3000ms ok (left 1)
t=3000ms ok (left 0)
t=3000ms 429 retry in 1000ms
other user: {"allowed":true,"left":4}`,
      runnable: true,
      steps: [
        'The bucket allows a burst of 5 requests, then refills at one token per second, so traffic is smoothed instead of reset abruptly.',
        'After two idle seconds (1000ms to 3000ms) two tokens have refilled, allowing two more requests.',
        'Buckets are per key, so Ravi is unaffected by Asha\'s burst.',
      ],
    },
    {
      title: 'Client IP, trust proxy and spoofing',
      level: 'advanced',
      language: 'javascript',
      filename: 'trust-proxy.js',
      code: `const express = require('express');

function makeApp(trust) {
  const app = express();
  if (trust !== undefined) app.set('trust proxy', trust);
  app.get('/ip', (req, res) => res.json({ ip: req.ip, ips: req.ips }));
  return app;
}

async function probe(label, trust, forwardedFor) {
  const server = makeApp(trust).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const res = await fetch(\`http://127.0.0.1:\${server.address().port}/ip\`, { headers: forwardedFor ? { 'X-Forwarded-For': forwardedFor } : {} });
  console.log(\`\${label.padEnd(34)} \${await res.text()}\`);
  server.close();
}

(async () => {
  // a client sends a fake X-Forwarded-For; the proxy (here: 127.0.0.1) appends the real client 203.0.113.7
  const header = '6.6.6.6, 203.0.113.7';
  await probe('no trust proxy', undefined, header);
  await probe("trust proxy 'loopback' (1 hop)", 'loopback', header);
  await probe('trust proxy true (DANGEROUS)', true, header);
})();`,
      output: `no trust proxy                     {"ip":"127.0.0.1","ips":[]}
trust proxy 'loopback' (1 hop)     {"ip":"203.0.113.7","ips":["203.0.113.7"]}
trust proxy true (DANGEROUS)       {"ip":"6.6.6.6","ips":["6.6.6.6","203.0.113.7"]}`,
      runnable: true,
      steps: [
        'Without trust proxy, every request appears to come from the proxy, so one limit is shared by all users.',
        'Trusting only the known proxy takes the right-most untrusted address, the one the proxy actually saw.',
        '`trust proxy true` believes the whole header, so an attacker sets any IP and escapes per-IP limits; configure the exact proxy hops or addresses.',
      ],
    },
  ],
  lineByLine: [
    { code: 'app.use(rateLimit(...)) with trust proxy true', note: 'Clients can spoof X-Forwarded-For; trust only your proxy.' },
    { code: 'Login limit keyed only by IP', note: 'Botnets rotate IPs; also key by the target account.' },
    { code: 'In-memory store with 4 PM2 instances', note: 'Each instance counts separately, quadrupling the limit; use Redis.' },
  ],
  realWorld: [
    'TUC applies a global limit of 300 requests per 15 minutes per IP, 10 login attempts per 15 minutes per email and IP, and 3 OTP emails per hour per account, with Redis as the shared store in production.',
  ],
  mistakes: [
    { mistake: 'Returning 200 with an error body when limited.', fix: 'Return 429 with Retry-After.' },
    { mistake: 'Applying the same limit to cheap and expensive endpoints.', fix: 'Use tighter limits for login, OTP, search and exports.' },
  ],
  bestPractices: [
    'Apply strict limits to auth, OTP and expensive endpoints.',
    'Configure trust proxy precisely.',
    'Use a shared store for multiple instances.',
  ],
  interview: [
    { level: 'beginner', question: 'Why do APIs need rate limiting?', answer: 'To protect against brute-force login attempts, scraping, accidental client loops and denial of service, keeping the service available and costs predictable for all users.' },
    { level: 'beginner', question: 'Compare fixed window and token bucket algorithms.', answer: 'A fixed window counts requests per interval and resets abruptly, allowing double bursts at boundaries; a token bucket refills gradually and allows controlled bursts up to its capacity, giving smoother limits.' },
    { level: 'intermediate', question: 'What status code and headers should a rate-limited response use?', answer: '429 Too Many Requests with a Retry-After header and ideally RateLimit headers describing the limit, remaining requests and reset time, plus a JSON error body.' },
    { level: 'intermediate', question: 'Why is trust proxy important for rate limiting?', answer: 'Behind a proxy, req.ip is the proxy address unless trust proxy is set; trusting the correct number of hops gives the real client IP, while trusting everything allows spoofing through X-Forwarded-For.' },
    { level: 'advanced', question: 'How do you rate limit across multiple server instances?', answer: 'Store counters in a shared, fast store such as Redis with atomic increments and expirations, so all instances enforce one limit per key.' },
    { level: 'scenario', question: 'Attackers try one password against thousands of accounts from many IPs. How do you respond?', answer: 'Per-IP and per-account limits miss password spraying, so add global failed-login monitoring, breached-password checks, CAPTCHA or step-up after anomalies, MFA, and alerting on unusual failure rates.' },
    { level: 'production', question: 'Legitimate users behind a company NAT are being rate limited. What would you change?', answer: 'Key authenticated traffic by user id instead of IP, raise IP limits for anonymous endpoints moderately, and keep strict per-account limits on sensitive endpoints like login.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Limiter', task: 'Implement a fixed-window limiter with RateLimit and Retry-After headers.', expected: 'Fourth request gets 429.' },
    { level: 'intermediate', title: 'Login', task: 'Limit login by email and IP with express-rate-limit.', expected: 'Brute force blocked.' },
    { level: 'advanced', title: 'Proxy', task: 'Configure trust proxy for one Nginx hop and verify req.ip.', expected: 'Real IP logged.' },
  ],
  quiz: [
    { question: 'Which status means rate limited?', options: ['403', '429', '503'], answer: 1, explanation: '429 Too Many Requests is the standard response.' },
    { question: 'What is the risk of trust proxy true?', options: ['Slower responses', 'Clients can spoof their IP', 'CORS failures'], answer: 1, explanation: 'All X-Forwarded-For values are believed.' },
    { question: 'Why use Redis for rate limits?', options: ['It is required by Express', 'To share counters between instances', 'To encrypt counters'], answer: 1, explanation: 'Memory counters are per process.' },
  ],
  diagrams: [],
};
