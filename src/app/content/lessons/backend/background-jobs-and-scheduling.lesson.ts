import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'background-jobs-and-scheduling',
  title: 'Background Jobs and Scheduling',
  level: 'advanced',
  minutes: 16,
  summary: 'How to move slow work out of the request path: job queues with bounded concurrency, retries with exponential backoff, idempotent job handlers, scheduling recurring work correctly across time zones and daylight saving time, and running BullMQ workers that shut down gracefully.',

  definition: [
    'A background job is work that runs outside the HTTP request that triggered it, such as sending email, generating PDFs or recalculating statistics; scheduling runs jobs at set times or intervals, from cron expressions to delayed one-off jobs.',
  ],
  why: [
    'Requests that send email or render PDFs inline are slow and fail when a dependency hiccups; background jobs keep responses fast, retry failures safely, and spread heavy work so the API stays responsive.',
  ],
  internals: [
    'Job lifecycle: a producer enqueues a job with data and options; a worker picks it up, processes it, and marks it completed or failed; failed jobs are retried with backoff and eventually kept as failed for inspection.',
    'Concurrency: workers process a limited number of jobs at once so a burst of jobs does not exhaust memory, connections or a third-party rate limit.',
    'Backoff: retry delays grow exponentially (for example 1 s, 2 s, 4 s) with a cap and random jitter, giving dependencies time to recover without synchronised retry waves.',
    'Scheduling: cron expressions describe recurring times; schedules must state their time zone, because a fixed UTC schedule shifts by an hour in local time when daylight saving time starts or ends.',
    'Single execution: with several instances running, a scheduled job must be created once (a job scheduler in the queue, ShedLock in Spring, or a leader) and handlers must be idempotent in case it runs twice.',
  ],
  syntax: [
    {
      title: 'A scheduled task in Spring with an explicit time zone',
      level: 'intermediate',
      language: 'java',
      code: `@Component
class LeaderboardJob {
  private final LeaderboardService leaderboards;

  LeaderboardJob(LeaderboardService leaderboards) {
    this.leaderboards = leaderboards;
  }

  // second minute hour day month weekday; requires @EnableScheduling on a configuration class
  @Scheduled(cron = "0 0 2 * * *", zone = "Asia/Kolkata")
  @SchedulerLock(name = "leaderboard-rebuild", lockAtMostFor = "PT30M") // ShedLock: one instance only
  void rebuild() {
    leaderboards.rebuildAll();
  }
}`,
    },
  ],
  examples: [
    {
      title: 'A job runner with bounded concurrency',
      level: 'beginner',
      language: 'javascript',
      filename: 'job-runner.js',
      code: `const { setTimeout: sleep } = require('node:timers/promises');

async function runJobs(jobs, concurrency) {
  const queue = [...jobs];
  let running = 0;
  let maxRunning = 0;

  async function worker() {
    while (queue.length > 0) {
      const job = queue.shift();
      running += 1;
      maxRunning = Math.max(maxRunning, running);
      console.log(\`start \${job.name}\`);
      await sleep(job.ms);
      running -= 1;
      console.log(\`done  \${job.name}\`);
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return maxRunning;
}

const jobs = [
  { name: 'welcome-email', ms: 30 },
  { name: 'certificate-pdf', ms: 200 },
  { name: 'reset-email', ms: 30 },
  { name: 'avatar-thumbnail', ms: 30 },
  { name: 'weekly-report', ms: 40 },
];

runJobs(jobs, 2).then((maxRunning) => console.log(\`all \${jobs.length} jobs finished, at most \${maxRunning} ran at once\`));`,
      output: `start welcome-email
start certificate-pdf
done  welcome-email
start reset-email
done  reset-email
start avatar-thumbnail
done  avatar-thumbnail
start weekly-report
done  weekly-report
done  certificate-pdf
all 5 jobs finished, at most 2 ran at once`,
      runnable: true,
      steps: [
        'Run with `node job-runner.js`; timers stand in for real work, and the durations are far enough apart that the order is stable.',
        'Two workers pull from one shared list, so no more than two jobs ever run together however many are queued. Queue libraries such as BullMQ expose the same idea as a concurrency option.',
        'The slow PDF job does not block the others: while one worker is busy for 200 ms, the second worker finishes three short jobs and then the report.',
      ],
    },
    {
      title: 'Scheduling 08:00 in a user\'s time zone across daylight saving time',
      level: 'intermediate',
      language: 'javascript',
      filename: 'next-run.js',
      code: `function zonedParts(timeZone, utcMs) {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  return Object.fromEntries(format.formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]));
}

function offsetMinutes(timeZone, utcMs) {
  const p = zonedParts(timeZone, utcMs);
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - utcMs) / 60000);
}

// Local wall-clock time -> UTC instant; the second pass corrects for an offset change between guess and result
function zonedTimeToUtc(timeZone, year, month, day, hour) {
  const guess = Date.UTC(year, month - 1, day, hour);
  const first = guess - offsetMinutes(timeZone, guess) * 60000;
  return guess - offsetMinutes(timeZone, first) * 60000;
}

function nextRuns(timeZone, hour, fromMs, count) {
  const start = zonedParts(timeZone, fromMs);
  let cursor = Date.UTC(+start.year, +start.month - 1, +start.day);
  const runs = [];
  while (runs.length < count) {
    const d = new Date(cursor);
    const at = zonedTimeToUtc(timeZone, d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), hour);
    if (at > fromMs) runs.push(at);
    cursor += 86_400_000;
  }
  return runs;
}

const now = Date.parse('2026-03-06T20:00:00Z'); // US daylight saving time starts on 8 March 2026
for (const zone of ['America/New_York', 'Asia/Kolkata']) {
  console.log(\`\${zone} 08:00 -> \${nextRuns(zone, 8, now, 3).map((ms) => new Date(ms).toISOString()).join(', ')}\`);
}
const fixedUtc = ['2026-03-07T13:00:00Z', '2026-03-08T13:00:00Z', '2026-03-09T13:00:00Z'];
console.log(\`fixed UTC cron "0 13 * * *" in New York local time -> \${fixedUtc.map((iso) => \`\${zonedParts('America/New_York', Date.parse(iso)).hour}:00\`).join(', ')}\`);`,
      output: `America/New_York 08:00 -> 2026-03-07T13:00:00.000Z, 2026-03-08T12:00:00.000Z, 2026-03-09T12:00:00.000Z
Asia/Kolkata 08:00 -> 2026-03-07T02:30:00.000Z, 2026-03-08T02:30:00.000Z, 2026-03-09T02:30:00.000Z
fixed UTC cron "0 13 * * *" in New York local time -> 08:00, 09:00, 09:00`,
      runnable: true,
      steps: [
        'Run with `node next-run.js`; it uses only Intl.DateTimeFormat, which ships with full time-zone data in official Node builds.',
        'In New York, 08:00 local is 13:00 UTC before the switch and 12:00 UTC after it, so the correct UTC time changes while the local time stays fixed. India has no daylight saving time, so its runs stay at 02:30 UTC.',
        'The last line shows the classic bug: a schedule stored as a fixed UTC time drifts to 09:00 for New York learners after the switch. Store the user\'s IANA time zone and let the scheduler compute in that zone. Wall-clock times that do not exist (02:30 on the switch day) need an explicit rule.',
      ],
    },
    {
      title: 'A BullMQ job scheduler and worker with retries and graceful shutdown',
      level: 'advanced',
      language: 'javascript',
      filename: 'digest-worker.js',
      code: `const { Queue, Worker } = require('bullmq');

const connection = { host: process.env.REDIS_HOST, port: Number(process.env.REDIS_PORT ?? 6379), maxRetriesPerRequest: null };
const digests = new Queue('digests', { connection });

async function scheduleDigests() {
  // Upsert is safe to call on every boot: one scheduler per id, however many instances start
  await digests.upsertJobScheduler(
    'daily-digest-india',
    { pattern: '0 8 * * *', tz: 'Asia/Kolkata' },
    {
      name: 'send-digest',
      data: { timeZone: 'Asia/Kolkata' },
      opts: { attempts: 5, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 1000, removeOnFail: 5000 },
    },
  );
}

const worker = new Worker(
  'digests',
  async (job) => {
    const learners = await findLearnersForDigest(job.data.timeZone);
    for (const [index, learner] of learners.entries()) {
      // the email provider deduplicates on this key if the job is retried
      await sendDigestEmail(learner, { idempotencyKey: \`\${job.id}:\${learner.id}\` });
      await job.updateProgress(Math.round(((index + 1) / learners.length) * 100));
    }
    return { sent: learners.length };
  },
  { connection, concurrency: 2 },
);

worker.on('failed', (job, err) => logger.warn({ jobId: job?.id, attemptsMade: job?.attemptsMade, err }, 'digest job failed'));

process.on('SIGTERM', async () => {
  await worker.close(); // stops taking new jobs and waits for active ones to finish
  await digests.close();
  process.exit(0);
});

scheduleDigests();`,
      output: `[02:30:00Z] job repeat:daily-digest-india:... active (attempt 1)
[02:30:04Z] job failed: SMTP 421 try again later (attempt 1 of 5, retry in 2 s)
[02:30:06Z] job active (attempt 2)
[02:30:19Z] job completed {"sent":1240}`,
      steps: [
        'Uses BullMQ 5.x with Redis 7 (job schedulers replaced the older repeatable-job API in 5.16); findLearnersForDigest, sendDigestEmail and logger are your own code, and the log lines are illustrative.',
        'maxRetriesPerRequest: null is required by BullMQ workers so blocking Redis commands are not cut short. The schedule states its time zone, and the exponential backoff waits 2 s, 4 s, 8 s and so on between attempts.',
        'A retry re-runs the whole job, so learners who already got the email must not get it twice: the per-learner idempotency key makes the send safe to repeat. worker.close() lets a deploy finish active jobs instead of abandoning them.',
      ],
    },
  ],
  lineByLine: [
    { code: 'maxRunning = Math.max(maxRunning, running);', note: 'Tracks the peak to prove the concurrency limit holds.' },
    { code: '{ pattern: \'0 8 * * *\', tz: \'Asia/Kolkata\' }', note: 'A cron schedule that states its time zone.' },
    { code: 'idempotencyKey: `${job.id}:${learner.id}`', note: 'Makes retried sends safe to repeat.' },
  ],
  realWorld: [
    'TUC can send a daily study digest at 08:00 in each learner\'s time zone and regenerate leaderboards nightly as scheduled jobs, while certificate PDFs are queued when a course is completed.',
  ],
  mistakes: [
    { mistake: 'Doing slow work inside the HTTP request.', fix: 'Enqueue a job and return 202 Accepted or the saved record.' },
    { mistake: 'Scheduling local times as fixed UTC cron entries.', fix: 'Store the IANA time zone and schedule in that zone.' },
    { mistake: 'Running the same cron on every instance.', fix: 'Use a queue scheduler or a distributed lock.' },
  ],
  bestPractices: [
    'Keep job payloads small and pass ids, not documents.',
    'Make handlers idempotent and retries bounded.',
    'Always state the time zone of a schedule.',
  ],
  interview: [
    { level: 'beginner', question: 'When should work move to a background job?', answer: 'When it is slow, can fail and be retried independently, is not needed for the response, or must run on a schedule, such as emails, PDFs, image processing and report generation.' },
    { level: 'beginner', question: 'Why limit worker concurrency?', answer: 'Unbounded parallel jobs can exhaust memory, database connections and third-party rate limits; a fixed concurrency keeps resource use predictable and lets you scale by adding workers deliberately.' },
    { level: 'intermediate', question: 'What is exponential backoff with jitter?', answer: 'Each retry waits longer than the last, such as doubling up to a cap, and a random component spreads retries from many clients so they do not hit a recovering dependency at the same instant.' },
    { level: 'intermediate', question: 'Why must scheduled jobs state their time zone?', answer: 'Cron expressions are wall-clock times; without an explicit zone they use the server\'s zone or UTC, so users in regions with daylight saving time see jobs move by an hour twice a year.' },
    { level: 'advanced', question: 'How do you stop a scheduled job running on every instance?', answer: 'Register the schedule once in a shared queue such as BullMQ job schedulers, use a distributed lock like ShedLock, or run schedulers on one elected instance, and still keep the handler idempotent.' },
    { level: 'scenario', question: 'A nightly report job sometimes runs twice after deploys. What could cause it and how do you fix it?', answer: 'Overlapping old and new instances each firing an in-process cron, or a job retried after a timeout; move scheduling to a shared scheduler or lock and make the job idempotent by keying output on the run date.' },
    { level: 'production', question: 'How should a worker handle deployment and shutdown?', answer: 'On SIGTERM it stops accepting jobs, lets active jobs finish within a timeout, closes connections and exits; jobs interrupted anyway are retried by the queue, which is safe only if handlers are idempotent.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Concurrency', task: 'Build a job runner with a configurable concurrency limit.', expected: 'Peak running jobs never exceed the limit.' },
    { level: 'intermediate', title: 'Time zones', task: 'Compute the next three 08:00 runs for two time zones across a DST change.', expected: 'UTC times shift, local times do not.' },
    { level: 'advanced', title: 'Worker', task: 'Run a BullMQ worker with retries, idempotent handlers and graceful shutdown.', expected: 'Deploys do not lose jobs.' },
  ],
  quiz: [
    { question: 'What should a job payload usually contain?', options: ['The full user document', 'Ids and small parameters', 'The HTTP request object'], answer: 1, explanation: 'Workers load fresh data by id.' },
    { question: 'What happens to a fixed UTC schedule when DST starts?', options: ['Nothing for anyone', 'Its local time shifts by an hour', 'It stops running'], answer: 1, explanation: 'Local wall-clock time moves while UTC stays fixed.' },
    { question: 'What should a worker do on SIGTERM?', options: ['Exit immediately', 'Finish active jobs, then close', 'Delete the queue'], answer: 1, explanation: 'Graceful shutdown avoids lost or half-done work.' },
  ],
  diagrams: [],
};
