import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'deadlocks',
  title: 'Deadlocks',
  level: 'advanced',
  minutes: 15,
  summary: 'When transactions wait on each other forever: how row locks create deadlock cycles, how PostgreSQL and MySQL detect them and pick a victim, reading deadlock errors and logs, preventing them with consistent lock ordering and short transactions, and lock timeouts and NOWAIT.',

  definition: [
    'A deadlock occurs when two or more transactions each hold a lock the other needs, forming a cycle in which none can proceed; databases detect the cycle and abort one transaction (the victim) with an error so the others can continue.',
  ],
  why: [
    'Deadlocks appear as random failed requests under load, often in transfer, booking and batch-update code; understanding them lets you prevent most with consistent ordering and handle the rest with retries instead of guessing at timeouts.',
  ],
  internals: [
    'Formation: transaction A locks row 1 then wants row 2, while B locks row 2 then wants row 1; neither can continue.',
    'Detection: PostgreSQL checks for cycles after deadlock_timeout (1 second by default) and aborts one transaction with SQLSTATE 40P01; MySQL InnoDB detects immediately and rolls back the transaction with fewer changes (error 1213).',
    'Prevention: lock rows in a consistent order (for example by ascending id), keep transactions short, touch fewer rows, and use indexes so updates lock only needed rows (InnoDB locks index ranges).',
    'Waiting limits: lock_timeout (PostgreSQL) or innodb_lock_wait_timeout (MySQL) cap waits; SELECT ... FOR UPDATE NOWAIT fails immediately and SKIP LOCKED skips locked rows, which suits job queues.',
    'Diagnosis: log_lock_waits and the server log show the queries involved; pg_locks with pg_blocking_pids shows who blocks whom; MySQL\'s SHOW ENGINE INNODB STATUS prints the latest deadlock.',
  ],
  syntax: [
    {
      title: 'Lock ordering pattern',
      level: 'beginner',
      language: 'sql',
      code: `BEGIN;
-- Always lock in the same order, e.g. ascending primary key
SELECT * FROM wallets WHERE learner_id IN (1, 2) ORDER BY learner_id FOR UPDATE;
UPDATE wallets SET xp = xp - 10 WHERE learner_id = 2;
UPDATE wallets SET xp = xp + 10 WHERE learner_id = 1;
COMMIT;
SET lock_timeout = '2s';          -- cap waits (PostgreSQL)`,
    },
  ],
  examples: [
    {
      title: 'A deadlock between two transfers',
      level: 'beginner',
      language: 'sql',
      filename: 'deadlock.sql',
      code: `-- Session A: Asha gifts Ravi 10 XP     Session B: Ravi gifts Asha 10 XP
-- A: BEGIN;
-- A: UPDATE wallets SET xp = xp - 10 WHERE learner_id = 1;   -- locks row 1
-- B: BEGIN;
-- B: UPDATE wallets SET xp = xp - 10 WHERE learner_id = 2;   -- locks row 2
-- A: UPDATE wallets SET xp = xp + 10 WHERE learner_id = 2;   -- waits for B
-- B: UPDATE wallets SET xp = xp + 10 WHERE learner_id = 1;   -- waits for A: cycle`,
      output: `-- Session B, after about one second (deadlock_timeout)
ERROR:  deadlock detected
DETAIL:  Process 4243 waits for ShareLock on transaction 771; blocked by process 4242.
Process 4242 waits for ShareLock on transaction 772; blocked by process 4243.
HINT:  See server log for query details.

-- Session A: its waiting UPDATE now completes
UPDATE 1`,
      steps: [
        'Illustrative psql output for PostgreSQL 16; process ids, transaction ids and which session becomes the victim will differ. Reproduce it in two terminals in the order shown.',
        'Each transaction holds one row lock and waits for the other\'s, a cycle that cannot resolve itself. PostgreSQL\'s deadlock detector aborts one transaction (SQLSTATE 40P01), releasing its locks so the other proceeds.',
        'B\'s whole transaction is rolled back, including its first debit, so no XP is lost; the application should retry B. MySQL reports the same situation as ERROR 1213 (40001): Deadlock found when trying to get lock.',
      ],
    },
    {
      title: 'Preventing deadlocks with consistent ordering',
      level: 'intermediate',
      language: 'javascript',
      filename: 'ordered-transfer.js',
      code: `// Node.js 24 with node-postgres (pg 8); requires a running PostgreSQL 16 database
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function transferXp(fromId, toId, amount, attempt = 1) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Lock both wallets in ascending id order, whichever direction the transfer goes
    const ids = [fromId, toId].sort((a, b) => a - b);
    await client.query('SELECT learner_id FROM wallets WHERE learner_id = ANY($1) ORDER BY learner_id FOR UPDATE', [ids]);
    await client.query('UPDATE wallets SET xp = xp - $2 WHERE learner_id = $1', [fromId, amount]);
    await client.query('UPDATE wallets SET xp = xp + $2 WHERE learner_id = $1', [toId, amount]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    if ((err.code === '40P01' || err.code === '40001') && attempt < 3) {
      await new Promise((r) => setTimeout(r, 20 * attempt + Math.floor(Math.random() * 20)));
      return transferXp(fromId, toId, amount, attempt + 1);
    }
    throw err;
  } finally {
    client.release();
  }
}

Promise.all([transferXp(1, 2, 10), transferXp(2, 1, 10)])
  .then(() => pool.query('SELECT learner_id, xp FROM wallets WHERE learner_id IN (1, 2) ORDER BY learner_id'))
  .then((r) => console.log(r.rows))
  .finally(() => pool.end());`,
      output: `[ { learner_id: 1, xp: 100 }, { learner_id: 2, xp: 100 } ]`,
      steps: [
        'Illustrative output, assuming both wallets start at 100 XP; running it needs npm install pg and a DATABASE_URL.',
        'Both transfers lock wallet 1 before wallet 2, so the second simply waits for the first to commit instead of forming a cycle. The ordered SELECT ... FOR UPDATE takes the locks up front.',
        'The retry handles any remaining deadlock (40P01) or serialization failure (40001) by rerunning the whole transaction with a short random backoff and a limit of three attempts. Note that the client is released in finally before a retry checks out a new one.',
      ],
    },
    {
      title: 'Lock timeouts, NOWAIT and SKIP LOCKED',
      level: 'advanced',
      language: 'sql',
      filename: 'lock-waits.sql',
      code: `-- Session A holds a lock:  BEGIN; SELECT * FROM jobs WHERE id = 1 FOR UPDATE;

-- Session B:
SET lock_timeout = '2s';
UPDATE jobs SET attempts = attempts + 1 WHERE id = 1;

SELECT * FROM jobs WHERE id = 1 FOR UPDATE NOWAIT;

-- A queue worker takes the next unlocked job instead of waiting
SELECT id, kind FROM jobs WHERE status = 'pending' ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED;

-- Who is blocking whom?
SELECT pid, pg_blocking_pids(pid) AS blocked_by, wait_event_type, left(query, 40) AS query
FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid)) > 0;`,
      output: `SET
ERROR:  canceling statement due to lock timeout
ERROR:  could not obtain lock on row in relation "jobs"
 id |    kind
----+-------------
  2 | send-digest
(1 row)

 pid | blocked_by | wait_event_type | query
-----+------------+-----------------+-------
(0 rows)`,
      steps: [
        'Illustrative psql output for PostgreSQL 16, assuming job 1 is pending and locked by session A and job 2 is pending. The final query, run from a third session, shows no rows here because B\'s statements have already given up; while B was waiting during the 2 seconds it would list B\'s pid blocked by A\'s pid.',
        'lock_timeout makes a statement give up after the given wait instead of waiting forever, which protects request latency and migrations.',
        'NOWAIT fails immediately if the row is locked, and SKIP LOCKED silently skips locked rows, so several workers can pull different jobs from the same queue table without blocking or deadlocking each other.',
      ],
    },
  ],
  lineByLine: [
    { code: 'ORDER BY learner_id FOR UPDATE', note: 'Locks are taken in a consistent order.' },
    { code: 'err.code === \'40P01\'', note: 'PostgreSQL\'s deadlock SQLSTATE: retry.' },
    { code: 'FOR UPDATE SKIP LOCKED', note: 'Workers take different rows without waiting.' },
  ],
  realWorld: [
    'TUC\'s XP transfer once deadlocked when two learners gifted each other XP at the same time; sorting the two wallet ids before updating removed the deadlocks, and the remaining rare ones are retried.',
  ],
  mistakes: [
    { mistake: 'Updating rows in request-dependent order.', fix: 'Sort keys before locking.' },
    { mistake: 'Holding locks during slow work.', fix: 'Keep transactions short.' },
    { mistake: 'Treating deadlock errors as fatal bugs.', fix: 'Retry the victim transaction.' },
  ],
  bestPractices: [
    'Lock rows in one consistent order.',
    'Keep lock-holding transactions short.',
    'Retry deadlock victims automatically.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a deadlock between database transactions?', answer: 'A cycle of transactions in which each holds a lock another one needs, so none can ever proceed until the database breaks the cycle by aborting one of them.' },
    { level: 'beginner', question: 'How do databases handle deadlocks?', answer: 'They detect cycles in the lock wait graph, PostgreSQL after deadlock_timeout and InnoDB immediately, then roll back one victim transaction with an error so the others can finish.' },
    { level: 'intermediate', question: 'How can you prevent deadlocks?', answer: 'Acquire locks in a consistent order such as ascending ids, keep transactions short, lock fewer rows with good indexes, and take needed locks up front with SELECT FOR UPDATE.' },
    { level: 'intermediate', question: 'What should an application do when it receives a deadlock error?', answer: 'Treat it as transient: roll back, wait a short random interval and rerun the whole transaction a limited number of times, logging occurrences so frequent deadlocks get investigated.' },
    { level: 'advanced', question: 'What do NOWAIT and SKIP LOCKED do?', answer: 'NOWAIT makes a locking read fail immediately when a row is already locked, while SKIP LOCKED leaves locked rows out of the result, which lets several queue workers claim different jobs concurrently.' },
    { level: 'scenario', question: 'Deadlock errors appear in logs every few minutes after a new bulk-update feature. How do you investigate?', answer: 'Enable log_lock_waits and read the deadlock details in the server log, identify the competing statements, then make the bulk job lock rows in the same order as the other code or process smaller batches.' },
    { level: 'production', question: 'What is the difference between a deadlock and a long lock wait?', answer: 'A lock wait ends when the blocker commits or rolls back, while a deadlock never resolves by itself; lock_timeout limits ordinary waits, and the deadlock detector breaks cycles.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Reproduce', task: 'Create a deadlock between two transfers in two sessions.', expected: 'One session is aborted.' },
    { level: 'intermediate', title: 'Ordering', task: 'Rewrite the transfer to lock in id order with retries.', expected: 'No deadlocks under concurrency.' },
    { level: 'advanced', title: 'Queue', task: 'Build a job claim query with SKIP LOCKED.', expected: 'Workers never wait on each other.' },
  ],
  quiz: [
    { question: 'What causes a deadlock?', options: ['A slow query', 'A cycle of transactions waiting for each other\'s locks', 'A missing index only'], answer: 1, explanation: 'No transaction can proceed.' },
    { question: 'What is PostgreSQL\'s deadlock SQLSTATE?', options: ['23505', '40P01', '42P01'], answer: 1, explanation: 'Retry the victim transaction.' },
    { question: 'What does SKIP LOCKED do?', options: ['Waits for locks', 'Ignores rows locked by others', 'Deletes locked rows'], answer: 1, explanation: 'Useful for job queues.' },
  ],
  diagrams: [],
};
