import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'full-stack-scenario-based-questions',
  title: 'Full Stack Scenario-Based Questions',
  level: 'advanced',
  minutes: 110,
  summary: 'Scenario-based full-stack interview question bank: debugging problems that cross the browser, API and database, such as CORS failures, expired sessions, slow pages, duplicate payments, race conditions, memory leaks, failing deployments and flaky third-party services, with the reasoning interviewers expect.',

  definition: [
    'This bank collects the "what would you do if" questions used in full-stack interviews: each scenario describes a production symptom, and a strong answer narrows down the layer, gathers evidence, fixes the cause and prevents it from returning.',
  ],
  why: [
    'Scenario questions show whether you can work on a real product: interviewers want to hear a calm, ordered investigation that uses browser tools, logs and metrics, not a guess, and they value answers that mention prevention through tests, monitoring and constraints.',
  ],
  internals: [
    'Method: reproduce or find evidence, locate the layer (browser, network, API, database, third party), form a hypothesis, test it with logs, metrics or a minimal reproduction, fix the cause, then prevent recurrence with tests, alerts or constraints.',
    'Tools: the browser Network and Performance panels, server logs with correlation ids, APM traces, database EXPLAIN and slow query logs, error trackers such as Sentry, feature flags for safe rollout and load testing tools for capacity questions.',
    'Recurring causes: missing CORS or cookie settings, expired tokens without refresh handling, N+1 queries, missing indexes, race conditions without constraints or conditional updates, unbounded caches, missing timeouts and environment differences between development and production.',
  ],
  syntax: [
    {
      title: 'Debugging checklist for "it works locally but not in production"',
      level: 'intermediate',
      language: 'text',
      code: `1. Browser DevTools > Network: status code, response body, CORS errors, blocked mixed content
2. Configuration: environment variables, API base URL, allowed origins, cookie Secure and SameSite flags
3. Server logs: search by correlation id or timestamp for the failing request
4. Versions: Node or Java version, dependency lock file, database schema migrations applied
5. Infrastructure: reverse proxy paths, HTTPS termination, health checks, memory limits
6. Data: production data shapes (nulls, large lists, Unicode) that test data never had`,
    },
  ],
  examples: [
    {
      title: 'Tracing an expired session end to end',
      level: 'beginner',
      language: 'text',
      filename: 'session-expiry-trace.txt',
      code: `Symptom: "Users are logged out while typing a long note and lose their text."

09:00:00  POST /api/v1/auth/login            200  access token (15 min, kept in memory) + HttpOnly refresh cookie
09:14:59  GET  /api/v1/notes                 200
09:16:10  PUT  /api/v1/notes/81              401  {"type":"token-expired"}
09:16:10  Angular interceptor: no refresh attempt -> redirects to /login, unsaved text is discarded`,
      output: `Root cause: the interceptor treats every 401 as "logged out" and never uses the refresh cookie.
Fix:
  1. On a 401 with token-expired, call POST /api/v1/auth/refresh once (shared by all waiting requests).
  2. Retry the original PUT with the new access token.
  3. Only if refresh fails, keep the draft (for example in sessionStorage) and ask the user to sign in again.
Prevention: a test that advances the clock past expiry and asserts the PUT succeeds after one refresh.`,
      steps: [
        'Read the timeline from top to bottom: the request log, the status codes and the token lifetime explain the symptom without touching code.',
        'The interceptor must refresh once and replay the queued requests, otherwise several parallel 401s start several refresh calls and rotation invalidates all but one.',
        'Mentioning how the user\'s draft is preserved and which test prevents a regression is what turns a fix into a strong interview answer.',
      ],
    },
    {
      title: 'Duplicate payment webhooks and concurrent status changes',
      level: 'intermediate',
      language: 'sql',
      filename: 'payments.sql',
      code: `-- SQLite 3.35+ (ON CONFLICT DO NOTHING); PostgreSQL uses the same syntax, MySQL 8 uses INSERT IGNORE
CREATE TABLE orders (id INTEGER PRIMARY KEY, status TEXT NOT NULL CHECK (status IN ('PENDING', 'PAID', 'CANCELLED')), total_paise INTEGER NOT NULL);
CREATE TABLE payment_events (provider_event_id TEXT PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id), amount_paise INTEGER NOT NULL);
INSERT INTO orders VALUES (1, 'PENDING', 49900), (2, 'CANCELLED', 99900);

-- The payment provider delivers the same webhook twice; the primary key stores it only once
INSERT INTO payment_events VALUES ('evt_123', 1, 49900) ON CONFLICT (provider_event_id) DO NOTHING;
SELECT 'first delivery stored' AS step, changes() AS n;
INSERT INTO payment_events VALUES ('evt_123', 1, 49900) ON CONFLICT (provider_event_id) DO NOTHING;
SELECT 'duplicate delivery stored' AS step, changes() AS n;

-- Only a PENDING order may become PAID, so a retry or a racing request changes nothing
UPDATE orders SET status = 'PAID' WHERE id = 1 AND status = 'PENDING';
SELECT 'order 1 marked paid' AS step, changes() AS n;
UPDATE orders SET status = 'PAID' WHERE id = 1 AND status = 'PENDING';
SELECT 'second attempt on order 1' AS step, changes() AS n;

-- A late payment must not revive a cancelled order; the application refunds it instead
UPDATE orders SET status = 'PAID' WHERE id = 2 AND status = 'PENDING';
SELECT 'late payment for order 2' AS step, changes() AS n;

-- An invalid status is rejected by the CHECK constraint
UPDATE orders SET status = 'SHIPPED' WHERE id = 1;
SELECT id, status FROM orders ORDER BY id;`,
      output: `step                   n
---------------------  -
first delivery stored  1

step                       n
-------------------------  -
duplicate delivery stored  0

step                 n
-------------------  -
order 1 marked paid  1

step                       n
-------------------------  -
second attempt on order 1  0

step                      n
------------------------  -
late payment for order 2  0

Error: CHECK constraint failed: status IN ('PENDING', 'PAID', 'CANCELLED')

id  status
--  ---------
1   PAID
2   CANCELLED`,
      steps: [
        'Run in sqlite3 3.35 or later, or in PostgreSQL with the same statements.',
        'The webhook handler inserts the provider\'s event id first and stops when zero rows were inserted, so duplicate deliveries are harmless even when two arrive at the same time.',
        'The conditional UPDATE is atomic: checking the affected row count tells the application whether it won the race, without reading the status first and writing later.',
      ],
    },
    {
      title: 'Retry with backoff and a circuit breaker',
      level: 'advanced',
      language: 'javascript',
      filename: 'resilience.js',
      code: `// Retry with exponential backoff and jitter, plus a circuit breaker (fake clock, seeded randomness)
let clock = 0;
const sleep = async (ms) => { clock += ms; };            // fake sleep advances the clock instantly
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

async function retry(fn, { attempts = 4, baseMs = 200, maxMs = 2000 } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (!err.retryable || attempt === attempts) throw err;
      const cap = Math.min(maxMs, baseMs * 2 ** (attempt - 1));
      const delay = Math.round(random() * cap);          // "full jitter" spreads retries from many clients
      console.log(\`  attempt \${attempt} failed (\${err.message}); waiting \${delay}ms of max \${cap}ms\`);
      await sleep(delay);
    }
  }
}

class CircuitBreaker {
  constructor({ failureThreshold, openMs }) { Object.assign(this, { failureThreshold, openMs, failures: 0, state: 'CLOSED', openedAt: 0 }); }
  async call(fn) {
    if (this.state === 'OPEN') {
      if (clock - this.openedAt < this.openMs) throw Object.assign(new Error('circuit open: failing fast'), { retryable: false });
      this.state = 'HALF_OPEN';                          // let one trial request through
    }
    try {
      const result = await fn();
      this.failures = 0; this.state = 'CLOSED';
      return result;
    } catch (err) {
      this.failures++;
      if (this.state === 'HALF_OPEN' || this.failures >= this.failureThreshold) { this.state = 'OPEN'; this.openedAt = clock; }
      throw err;
    }
  }
}

const gatewayError = (msg) => Object.assign(new Error(msg), { retryable: true });

(async () => {
  console.log('1. flaky gateway: fails twice, then succeeds');
  const result = await retry(async (attempt) => {
    if (attempt <= 2) throw gatewayError('503 from gateway');
    return 'payment captured';
  });
  console.log(\`  result: \${result} at t=\${clock}ms\`);

  console.log('2. gateway down: breaker opens after 3 failures');
  const breaker = new CircuitBreaker({ failureThreshold: 3, openMs: 30_000 });
  let gatewayUp = false;
  const charge = () => breaker.call(async () => { if (!gatewayUp) throw gatewayError('timeout'); return 'ok'; });
  for (let i = 1; i <= 5; i++) {
    try { await charge(); } catch (err) { console.log(\`  call \${i}: \${err.message} | state \${breaker.state}\`); }
  }
  clock += 30_000; gatewayUp = true;
  console.log(\`  after 30s cool-down: \${await charge()} | state \${breaker.state}\`);
})();`,
      output: `1. flaky gateway: fails twice, then succeeds
  attempt 1 failed (503 from gateway); waiting 0ms of max 200ms
  attempt 2 failed (503 from gateway); waiting 368ms of max 400ms
  result: payment captured at t=368ms
2. gateway down: breaker opens after 3 failures
  call 1: timeout | state CLOSED
  call 2: timeout | state CLOSED
  call 3: timeout | state OPEN
  call 4: circuit open: failing fast | state OPEN
  call 5: circuit open: failing fast | state OPEN
  after 30s cool-down: ok | state CLOSED`,
      runnable: true,
      steps: [
        'Save as resilience.js and run node resilience.js (Node 18 or later; written for Node 24). The fake clock and seeded random numbers make the output identical on every run.',
        'Retries use exponential backoff with full jitter so thousands of clients do not retry in lockstep; only errors marked retryable are retried, and a payment retry must also carry an idempotency key.',
        'After three failures the breaker opens and fails fast instead of piling up slow calls; after the cool-down one trial call succeeds and the breaker closes again. Libraries such as opossum (Node) and Resilience4j (Java) implement this pattern.',
      ],
    },
  ],
  lineByLine: [
    { code: 'X-Request-Id: 3f2c9a1e', note: 'correlation id passed from the front end through every service so one request can be traced in all logs' },
    { code: 'await fetch(url, { signal: AbortSignal.timeout(3000) });', note: 'a timeout on every outgoing call so a slow dependency cannot hang requests' },
    { code: 'EXPLAIN ANALYZE SELECT ...', note: 'PostgreSQL command that runs the query and shows the real plan, row counts and timings' },
  ],
  realWorld: [
    'At TUC these scenarios come from the issues learners meet when they deploy their Angular, Express and Spring Boot capstone projects; this platform\'s own design, such as the refresh cookie and ownership checks, answers several of them.',
  ],
  mistakes: [
    { mistake: 'Guessing and changing several things at once', fix: 'Change one thing at a time based on evidence, so you know which change fixed the problem.' },
    { mistake: 'Retrying every failure immediately and forever', fix: 'Retry only transient errors, with backoff, jitter, a maximum attempt count and idempotency for writes.' },
    { mistake: 'Checking a condition in code and then writing in a separate query', fix: 'Use a constraint, a conditional update or a transaction with a row lock so two requests cannot both pass the check.' },
  ],
  bestPractices: [
    'Find the failing layer before changing code.',
    'Prove the cause with evidence such as logs, traces or a reproduction.',
    'Finish every fix with a test, constraint or alert that prevents a repeat.',
  ],
  interview: [
    { level: 'beginner', question: 'The Angular app shows a CORS error when calling the API in production only. How do you fix it?', answer: 'Check the failing request in DevTools, then configure the API to allow the exact production origin, methods and headers, and to allow credentials if cookies are sent; never use a wildcard origin with credentials.' },
    { level: 'beginner', question: 'A page that lists orders takes eight seconds to load. How do you investigate?', answer: 'Check the Network panel to see whether time is spent in the API or the browser, trace the API request to find slow queries or N+1 calls, then add indexes, pagination or caching where the time goes.' },
    { level: 'intermediate', question: 'Users report being logged out randomly. What could cause it?', answer: 'Short-lived access tokens without a working refresh flow, refresh tokens rotated by parallel requests, cookies missing Secure or SameSite settings for the domain, or clock skew between servers.' },
    { level: 'intermediate', question: 'After a deployment, the API returns 502 errors. What do you check first?', answer: 'Whether the new instances started and pass health checks, the application logs for startup errors such as missing environment variables, the proxy\'s upstream address and port, then roll back if needed.' },
    { level: 'advanced', question: 'A customer was charged twice for one order. How do you find the cause and prevent it?', answer: 'Trace both charges through logs to find whether a client retry, a double click or a duplicate webhook caused them, then add idempotency keys, unique constraints on provider ids and conditional status updates.' },
    { level: 'scenario', question: 'Memory usage of the Node API grows until it restarts every few hours. What do you do?', answer: 'Compare heap snapshots taken over time to find growing objects, such as an unbounded in-memory cache or event listeners added per request, then bound or remove them and add a memory alert.' },
    { level: 'production', question: 'A third-party SMS provider is slow and makes signup take 30 seconds. How do you fix it?', answer: 'Move the SMS send to a background queue so signup responds immediately, add timeouts and retries with backoff to the worker, and consider a fallback provider.' },
    { level: 'advanced', question: 'Two admins edit the same course at the same time and one loses their changes. How do you prevent it?', answer: 'Add optimistic locking with a version field or ETag; each update includes the version it started from, the server rejects stale versions with 409 or 412, and the UI shows the conflict.' },
    { level: 'advanced', question: 'How do you roll out a risky change safely?', answer: 'Put it behind a feature flag, release it to a small percentage of users, watch error rates and latency on dashboards, and keep a fast rollback path through the flag or the previous build.' },
    { level: 'production', question: 'A user can see another user\'s notes by changing the id in the URL. What went wrong and how do you fix it?', answer: 'The API looked up notes by id without checking ownership; every query must filter by the authenticated user\'s id, returning 404 for other users\' records, with tests that try to access another account.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Incident write-up', task: 'Pick a bug you fixed and write a blameless post-mortem with timeline, root cause, fix and prevention.', expected: 'The document lets another developer understand and prevent the same issue.' },
    { level: 'intermediate', title: 'Ownership tests', task: 'Write API tests that log in as two users and try to read, update and delete each other\'s resources.', expected: 'Every cross-user attempt returns 404 and the tests run in CI.' },
    { level: 'advanced', title: 'Resilient integration', task: 'Wrap a third-party API call with timeouts, retries with backoff and a circuit breaker, and simulate outages with a mock server.', expected: 'The service stays responsive and recovers automatically when the mock comes back.' },
  ],
  quiz: [
    { question: 'An API works in Postman but the browser shows a CORS error. Where is the fix?', options: ['In the Angular component', 'In the API\'s CORS response headers for the browser\'s origin', 'In Postman settings', 'In the database'], answer: 1, explanation: 'CORS is enforced by browsers based on headers the server sends; Postman does not apply it.' },
    { question: 'Which approach safely prevents two requests from both marking an order as paid?', options: ['Read the status, then update in a separate query', 'UPDATE ... WHERE id = ? AND status = \'PENDING\' and check affected rows', 'Add a delay before updating', 'Retry the update three times'], answer: 1, explanation: 'The single conditional update is atomic, so only one request can change the row.' },
    { question: 'What does an open circuit breaker do with new calls?', options: ['Retries them forever', 'Queues them for later', 'Fails them immediately until the cool-down ends', 'Sends them to the database'], answer: 2, explanation: 'Failing fast protects the caller and gives the failing dependency time to recover.' },
  ],
  diagrams: ['fullstack-architecture', 'jwt-auth'],
};
