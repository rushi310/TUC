import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'email-and-background-jobs',
  title: 'Email, OTP and Background Jobs',
  level: 'intermediate',
  minutes: 18,
  summary: 'Sending email and running background work from Express 5: Nodemailer transports and templates, generating and verifying one-time passwords securely, moving slow work out of the request with job queues, retries with backoff, idempotent jobs, and scheduled tasks with cron expressions.',

  definition: [
    'Background jobs are units of work, such as sending email or generating reports, that are queued by a request and executed later by a worker, so the HTTP response does not wait for slow or unreliable operations.',
  ],
  why: [
    'Sending email inside a request makes users wait seconds and fails the request when the mail server hiccups; queues with retries give fast responses and reliable delivery.',
  ],
  internals: [
    'Nodemailer sends mail through SMTP or provider APIs: `transporter.sendMail({ from, to, subject, text, html })`; credentials come from configuration.',
    'OTPs should be random (`crypto.randomInt`), short-lived (5–10 minutes), stored hashed, limited in attempts, and invalidated after use.',
    'A queue such as BullMQ (Redis) stores jobs; the API adds a job and returns 202 or 201 immediately; workers process jobs with concurrency limits.',
    'Failed jobs retry with exponential backoff; after the last attempt they move to a failed list for inspection.',
    'Jobs may run more than once, so make them idempotent with a job id or a "sent" flag.',
    'Scheduled jobs use cron syntax (`0 2 * * *` = 02:00 daily) via node-cron or the queue\'s repeatable jobs; with several instances, ensure only one runs each schedule.',
  ],
  syntax: [
    {
      title: 'Nodemailer and BullMQ (requires npm install nodemailer bullmq)',
      level: 'intermediate',
      language: 'javascript',
      code: `const nodemailer = require('nodemailer');
const { Queue, Worker } = require('bullmq');

const connection = { url: process.env.REDIS_URL };
const emailQueue = new Queue('email', { connection });
const transporter = nodemailer.createTransport(process.env.SMTP_URL);   // smtps://user:pass@host:465

// in the route: enqueue and respond immediately
await emailQueue.add('welcome', { to: user.email, name: user.name },
  { jobId: \`welcome:\${user.id}\`, attempts: 5, backoff: { type: 'exponential', delay: 2000 } });

// in a separate worker process
new Worker('email', async (job) => {
  await transporter.sendMail({ from: 'TUC <no-reply@tuc.dev>', to: job.data.to, subject: 'Welcome to TUC', text: \`Hi \${job.data.name}, welcome!\` });
}, { connection, concurrency: 5 });`,
    },
  ],
  examples: [
    {
      title: 'Secure OTP generation and verification',
      level: 'beginner',
      language: 'javascript',
      filename: 'otp.js',
      code: `const { randomInt, createHash, timingSafeEqual } = require('node:crypto');

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const store = new Map();                                // email -> { hash, expiresAt, attempts }
const hash = (code) => createHash('sha256').update(code).digest();

function issueOtp(email, now) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  store.set(email, { hash: hash(code), expiresAt: now + OTP_TTL_MS, attempts: 0 });
  return code;                                          // sent by email, never returned by the API
}
function verifyOtp(email, code, now) {
  const entry = store.get(email);
  if (!entry) return 'no active code';
  if (now > entry.expiresAt) { store.delete(email); return 'expired'; }
  if (entry.attempts >= MAX_ATTEMPTS) return 'too many attempts';
  entry.attempts += 1;
  const ok = timingSafeEqual(entry.hash, hash(String(code)));
  if (ok) store.delete(email);                          // single use
  return ok ? 'verified' : \`wrong code (\${MAX_ATTEMPTS - entry.attempts} attempts left)\`;
}

const code = issueOtp('asha@tuc.dev', 0);
console.log('code format ok:', /^\\d{6}$/.test(code));
const wrong = code === '000000' ? '111111' : '000000';
console.log(verifyOtp('asha@tuc.dev', wrong, 60_000));
console.log(verifyOtp('asha@tuc.dev', code, 120_000));
console.log('reuse:', verifyOtp('asha@tuc.dev', code, 130_000));

issueOtp('ravi@tuc.dev', 0);
console.log('late:', verifyOtp('ravi@tuc.dev', '123456', OTP_TTL_MS + 1));

const c3 = issueOtp('meera@tuc.dev', 0);
const bad = c3 === '999999' ? '888888' : '999999';
for (let i = 0; i < 5; i++) verifyOtp('meera@tuc.dev', bad, 1000);
console.log('after 5 wrong tries, correct code:', verifyOtp('meera@tuc.dev', c3, 2000));`,
      output: `code format ok: true
wrong code (4 attempts left)
verified
reuse: no active code
late: expired
after 5 wrong tries, correct code: too many attempts`,
      runnable: true,
      steps: [
        '`crypto.randomInt` is cryptographically secure; `Math.random` must not be used for OTPs.',
        'Only a hash is stored, the code works once, it expires after 10 minutes, and five wrong guesses lock it.',
        'The demo passes the time explicitly so expiry can be shown instantly; real code uses `Date.now()`.',
      ],
    },
    {
      title: 'A job queue with retries and exponential backoff',
      level: 'intermediate',
      language: 'javascript',
      filename: 'job-queue.js',
      code: `class JobQueue {
  constructor({ handler, attempts = 3, baseDelayMs = 100 }) {
    Object.assign(this, { handler, attempts, baseDelayMs, jobs: [], log: [] });
  }
  add(name, data) {
    const job = { id: this.jobs.length + 1, name, data, attempt: 0, status: 'waiting' };
    this.jobs.push(job);
    return job.id;
  }
  async runAll(clock) {                      // simulated clock instead of real timers
    const pending = this.jobs.filter((j) => j.status === 'waiting').map((j) => ({ job: j, runAt: 0 }));
    while (pending.length) {
      pending.sort((a, b) => a.runAt - b.runAt || a.job.id - b.job.id);
      const { job, runAt } = pending.shift();
      clock.now = Math.max(clock.now, runAt);
      job.attempt += 1;
      try {
        await this.handler(job);
        job.status = 'completed';
        this.log.push(\`t=\${clock.now}ms job \${job.id} \${job.name} attempt \${job.attempt}: completed\`);
      } catch (err) {
        if (job.attempt >= this.attempts) {
          job.status = 'failed';
          this.log.push(\`t=\${clock.now}ms job \${job.id} \${job.name} attempt \${job.attempt}: \${err.message} -> moved to failed\`);
        } else {
          const delay = this.baseDelayMs * 2 ** (job.attempt - 1);
          this.log.push(\`t=\${clock.now}ms job \${job.id} \${job.name} attempt \${job.attempt}: \${err.message} -> retry in \${delay}ms\`);
          pending.push({ job, runAt: clock.now + delay });
        }
      }
    }
  }
}

const smtpFailures = { 'ravi@tuc.dev': 2, 'bounce@invalid': Infinity };
const queue = new JobQueue({
  attempts: 4,
  handler: async (job) => {
    const left = smtpFailures[job.data.to] ?? 0;
    if (left > 0) { smtpFailures[job.data.to] = left - 1; throw new Error('SMTP timeout'); }
  },
});
queue.add('welcome', { to: 'asha@tuc.dev' });
queue.add('welcome', { to: 'ravi@tuc.dev' });
queue.add('reset', { to: 'bounce@invalid' });
console.log('request returned immediately with job ids 1-3');
const clock = { now: 0 };
queue.runAll(clock).then(() => {
  console.log(queue.log.join('\\n'));
  console.log('statuses:', queue.jobs.map((j) => \`\${j.id}:\${j.status}\`).join(' '));
});`,
      output: `request returned immediately with job ids 1-3
t=0ms job 1 welcome attempt 1: completed
t=0ms job 2 welcome attempt 1: SMTP timeout -> retry in 100ms
t=0ms job 3 reset attempt 1: SMTP timeout -> retry in 100ms
t=100ms job 2 welcome attempt 2: SMTP timeout -> retry in 200ms
t=100ms job 3 reset attempt 2: SMTP timeout -> retry in 200ms
t=300ms job 2 welcome attempt 3: completed
t=300ms job 3 reset attempt 3: SMTP timeout -> retry in 400ms
t=700ms job 3 reset attempt 4: SMTP timeout -> moved to failed
statuses: 1:completed 2:completed 3:failed`,
      runnable: true,
      steps: [
        'The API only enqueues jobs, so the user gets a response at once regardless of the mail server.',
        'Delays double after each failure (100, 200, 400 ms), giving a struggling service time to recover.',
        'Job 3 never succeeds and ends in the failed list for a human to inspect, instead of retrying forever.',
        'BullMQ provides the same behaviour with Redis persistence, so jobs survive restarts.',
      ],
    },
    {
      title: 'Cron schedules and idempotent jobs',
      level: 'advanced',
      language: 'javascript',
      filename: 'cron-idempotent.js',
      code: `// minimal cron matcher for "minute hour day-of-month month day-of-week" with *, numbers, lists and */n
function fieldMatches(expr, value) {
  return expr.split(',').some((part) => {
    if (part === '*') return true;
    const step = part.match(/^\\*\\/(\\d+)$/);
    if (step) return value % Number(step[1]) === 0;
    return Number(part) === value;
  });
}
function cronMatches(expr, date) {
  const [min, hour, dom, mon, dow] = expr.split(' ');
  return fieldMatches(min, date.getUTCMinutes()) && fieldMatches(hour, date.getUTCHours())
    && fieldMatches(dom, date.getUTCDate()) && fieldMatches(mon, date.getUTCMonth() + 1) && fieldMatches(dow, date.getUTCDay());
}

const schedules = { 'nightly-summary': '0 2 * * *', 'cleanup-otps': '*/15 * * * *', 'monday-report': '30 9 * * 1' };
const start = Date.UTC(2026, 0, 4, 23, 0);           // Sunday 2026-01-04 23:00 UTC
const fired = [];
for (let m = 0; m <= 11 * 60; m++) {
  const d = new Date(start + m * 60_000);
  for (const [name, expr] of Object.entries(schedules)) if (cronMatches(expr, d) && name !== 'cleanup-otps') fired.push(\`\${d.toISOString().slice(0, 16)} \${name}\`);
}
console.log(fired.join('\\n'));
const cleanupRuns = Array.from({ length: 60 }, (_, m) => new Date(start + m * 60_000)).filter((d) => cronMatches('*/15 * * * *', d)).length;
console.log('cleanup-otps runs in the first hour:', cleanupRuns);

// idempotency: a job may run twice (retry after a crash, or two instances firing)
const sent = new Set();
function sendSummary(userId, weekKey) {
  const key = \`summary:\${userId}:\${weekKey}\`;
  if (sent.has(key)) return \`skip \${key} (already sent)\`;
  sent.add(key);                                       // in production: a unique index or atomic SET NX
  return \`send \${key}\`;
}
console.log(sendSummary('u1', '2026-W02'));
console.log(sendSummary('u1', '2026-W02'));
console.log(sendSummary('u2', '2026-W02'));`,
      output: `2026-01-05T02:00 nightly-summary
2026-01-05T09:30 monday-report
cleanup-otps runs in the first hour: 4
send summary:u1:2026-W02
skip summary:u1:2026-W02 (already sent)
send summary:u2:2026-W02`,
      runnable: true,
      steps: [
        '`0 2 * * *` fires at 02:00 every day and `30 9 * * 1` at 09:30 on Mondays; `*/15` means every 15 minutes.',
        'Real cron libraries also support ranges and named days; this matcher covers the common forms only.',
        'The idempotency key makes a repeated run harmless; with several app instances, also use a distributed lock or a single scheduler.',
        'The times are UTC here; real schedulers need an explicit time zone so jobs do not shift with daylight saving time.',
      ],
    },
  ],
  lineByLine: [
    { code: 'await transporter.sendMail(...) inside POST /register', note: 'The request waits and fails with SMTP; enqueue a job instead.' },
    { code: 'const otp = Math.floor(Math.random() * 1e6)', note: 'Math.random is predictable; use crypto.randomInt.' },
    { code: 'cron.schedule(\'0 2 * * *\', job) on every instance', note: 'Runs N times with N instances; use one scheduler or a lock.' },
  ],
  realWorld: [
    'TUC queues welcome and password-reset emails, retries them 5 times with exponential backoff, and runs a nightly job at 02:00 that compiles weekly learning-streak summaries.',
  ],
  mistakes: [
    { mistake: 'Storing OTPs in plain text.', fix: 'Store a hash with expiry and attempt counters.' },
    { mistake: 'Retrying failed jobs immediately in a tight loop.', fix: 'Use exponential backoff and a maximum attempt count.' },
  ],
  bestPractices: [
    'Never send email synchronously in the request path.',
    'Hash OTPs and limit attempts.',
    'Make jobs idempotent and retry with backoff.',
  ],
  interview: [
    { level: 'beginner', question: 'Why move email sending to a background job?', answer: 'Sending email is slow and depends on an external service, so doing it in the request delays responses and makes them fail on mail errors; queuing lets the API respond immediately while a worker delivers mail with retries.' },
    { level: 'beginner', question: 'How should OTPs be generated and stored?', answer: 'Generate them with a cryptographically secure source like crypto.randomInt, store only a hash with an expiry time and attempt count, invalidate after successful use, and rate limit both issuing and verifying.' },
    { level: 'intermediate', question: 'What is exponential backoff?', answer: 'A retry strategy where the wait before each retry grows multiplicatively, such as 1s, 2s, 4s and 8s, often with random jitter, so failing services are not overwhelmed and transient errors have time to clear.' },
    { level: 'intermediate', question: 'Why must background jobs be idempotent?', answer: 'Queues guarantee at-least-once delivery, so retries after crashes or timeouts can run a job twice; idempotency keys or state checks ensure duplicates do not send two emails or charge twice.' },
    { level: 'advanced', question: 'What does the cron expression 0 2 * * * mean?', answer: 'It runs at minute 0 of hour 2 every day of every month on every weekday, so once daily at 02:00 in the scheduler\'s time zone.' },
    { level: 'scenario', question: 'Users receive password-reset emails twice. How do you investigate?', answer: 'Check whether the job was enqueued twice by double submissions or whether a retry ran after a successful send that timed out, then add a jobId or idempotency key and disable the button during submission.' },
    { level: 'production', question: 'How do you run scheduled jobs reliably with several Express instances?', answer: 'Use a single dedicated scheduler or worker process, the queue\'s repeatable jobs with unique ids, or a distributed lock in Redis so only one instance executes each scheduled run.' },
  ],
  assignments: [
    { level: 'beginner', title: 'OTP', task: 'Implement email OTP verification with hashing, expiry and attempt limits.', expected: 'Wrong, expired and reused codes rejected.' },
    { level: 'intermediate', title: 'Queue', task: 'Queue welcome emails with BullMQ and retry with backoff.', expected: 'Register responds without waiting for SMTP.' },
    { level: 'advanced', title: 'Cron', task: 'Schedule a nightly cleanup of expired OTPs.', expected: 'Runs once per night.' },
  ],
  quiz: [
    { question: 'Which function should generate OTP codes?', options: ['Math.random', 'crypto.randomInt', 'Date.now', 'uuid v1'], answer: 1, explanation: 'randomInt is cryptographically secure.' },
    { question: 'What should the API return after queuing an email?', options: ['Wait for SMTP then 200', 'Respond immediately, e.g. 201 or 202', '500 until sent'], answer: 1, explanation: 'The worker sends it later.' },
    { question: 'Why are job ids or idempotency keys used?', options: ['To speed up Redis', 'To make repeated runs harmless', 'To encrypt jobs'], answer: 1, explanation: 'At-least-once delivery may repeat jobs.' },
  ],
  diagrams: [],
};
