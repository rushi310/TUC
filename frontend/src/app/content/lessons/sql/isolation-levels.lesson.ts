import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'isolation-levels',
  title: 'Isolation Levels',
  level: 'advanced',
  minutes: 18,
  summary: 'How concurrent transactions see each other: dirty reads, non-repeatable reads, phantoms, lost updates and write skew, the four SQL isolation levels, PostgreSQL\'s MVCC implementation and defaults, MySQL InnoDB differences, and retrying serialization failures safely.',

  definition: [
    'An isolation level defines which effects of concurrent transactions a transaction may observe; the SQL standard defines READ UNCOMMITTED, READ COMMITTED, REPEATABLE READ and SERIALIZABLE by the anomalies each forbids, and engines implement them with locks or multi-version concurrency control (MVCC).',
  ],
  why: [
    'Concurrency bugs only appear under load: two learners take the last seat, a balance goes negative, a report mixes before and after values; choosing the right isolation level, or explicit locking, prevents them without slowing everything down.',
  ],
  internals: [
    'Anomalies: dirty read (seeing uncommitted data), non-repeatable read (the same row reads differently twice), phantom read (a repeated query returns new rows), lost update (two read-modify-write cycles overwrite each other) and write skew (two transactions each check a rule and together break it).',
    'PostgreSQL uses MVCC: readers see a snapshot and never block writers; READ COMMITTED (default) takes a new snapshot per statement, REPEATABLE READ one per transaction, and SERIALIZABLE adds detection of dangerous dependencies; READ UNCOMMITTED behaves as READ COMMITTED.',
    'MySQL InnoDB defaults to REPEATABLE READ with consistent snapshots for plain SELECTs, but locking reads and updates see the latest committed data and use gap locks to prevent phantoms.',
    'Under REPEATABLE READ and SERIALIZABLE in PostgreSQL, conflicts raise serialization failures (SQLSTATE 40001); the application must retry the whole transaction.',
    'Alternatives to stronger levels: atomic updates (seats = seats - 1 WHERE seats > 0), SELECT ... FOR UPDATE row locks, unique constraints, and optimistic version columns.',
  ],
  syntax: [
    {
      title: 'Isolation levels and anomalies',
      level: 'beginner',
      language: 'text',
      code: `Level              Dirty read  Non-repeatable  Phantom  (PostgreSQL)
READ UNCOMMITTED   possible*   possible        possible  *acts as READ COMMITTED
READ COMMITTED     no          possible        possible  default
REPEATABLE READ    no          no              possible* *no phantoms in PostgreSQL
SERIALIZABLE       no          no              no        also prevents write skew
MySQL InnoDB default: REPEATABLE READ.  SQLite: effectively SERIALIZABLE.`,
    },
  ],
  examples: [
    {
      title: 'Choosing a level and the lost update',
      level: 'beginner',
      language: 'sql',
      filename: 'lost-update.sql',
      code: `-- Two psql sessions, A and B, both READ COMMITTED (the PostgreSQL default)
-- wallets: learner 1 has 100 xp

-- A: BEGIN;
-- A: SELECT xp FROM wallets WHERE learner_id = 1;          -- reads 100
-- B: BEGIN;
-- B: SELECT xp FROM wallets WHERE learner_id = 1;          -- reads 100
-- A: UPDATE wallets SET xp = 110 WHERE learner_id = 1;     -- app computed 100 + 10
-- A: COMMIT;
-- B: UPDATE wallets SET xp = 120 WHERE learner_id = 1;     -- app computed 100 + 20
-- B: COMMIT;
SELECT xp FROM wallets WHERE learner_id = 1;

-- Fix 1: let the database do the arithmetic atomically
UPDATE wallets SET xp = xp + 10 WHERE learner_id = 1;

-- Fix 2: lock the row while reading it
-- BEGIN; SELECT xp FROM wallets WHERE learner_id = 1 FOR UPDATE; ... UPDATE ...; COMMIT;

SHOW transaction_isolation;
BEGIN ISOLATION LEVEL REPEATABLE READ;
SHOW transaction_isolation;
COMMIT;`,
      output: ` xp
-----
 120
(1 row)

UPDATE 1
 transaction_isolation
-----------------------
 read committed
(1 row)

BEGIN
 transaction_isolation
-----------------------
 repeatable read
(1 row)

COMMIT`,
      steps: [
        'Illustrative psql output for PostgreSQL 16; reproduce it by running sessions A and B in two terminals in the order shown.',
        'Both sessions read 100 and wrote a value computed in the application, so A\'s +10 was lost: the final balance is 120 instead of 130. READ COMMITTED does not prevent this read-modify-write race.',
        'Writing xp = xp + 10 makes the database re-read the latest committed row while holding its lock, so concurrent increments add up. FOR UPDATE makes B wait for A to finish before reading.',
        'The isolation level can be chosen per transaction with BEGIN ISOLATION LEVEL or SET TRANSACTION, or per session with SET SESSION CHARACTERISTICS AS TRANSACTION ISOLATION LEVEL.',
      ],
    },
    {
      title: 'Snapshots under READ COMMITTED and REPEATABLE READ',
      level: 'intermediate',
      language: 'sql',
      filename: 'snapshots.sql',
      code: `-- Session A (REPEATABLE READ) and session B; courses: SQL has 10 seats
-- A: BEGIN ISOLATION LEVEL REPEATABLE READ;
-- A: SELECT seats FROM courses WHERE id = 1;                  -- 10
-- B: UPDATE courses SET seats = 9 WHERE id = 1;               -- autocommits
-- A: SELECT seats FROM courses WHERE id = 1;                  -- still 10: same snapshot
-- A: UPDATE courses SET seats = seats - 1 WHERE id = 1;
-- A: ROLLBACK;

-- The same steps with A at READ COMMITTED: the second SELECT sees 9, and the UPDATE succeeds`,
      output: `-- Session A, REPEATABLE READ
BEGIN
 seats
-------
    10
(1 row)

 seats
-------
    10
(1 row)

ERROR:  could not serialize access due to concurrent update
ROLLBACK

-- Session A, READ COMMITTED
BEGIN
 seats
-------
    10
(1 row)

 seats
-------
     9
(1 row)

UPDATE 1
ROLLBACK`,
      steps: [
        'Illustrative psql output for PostgreSQL 16; run sessions A and B in two terminals.',
        'REPEATABLE READ takes one snapshot at the first query, so A keeps seeing 10 even after B commits; this prevents non-repeatable reads and, in PostgreSQL, phantoms too.',
        'When A then tries to update a row changed since its snapshot, PostgreSQL refuses with SQLSTATE 40001 instead of overwriting B\'s change; the application must retry the whole transaction.',
        'READ COMMITTED takes a fresh snapshot per statement, so A sees 9 and its UPDATE applies to the latest version. This is the default in PostgreSQL. MySQL InnoDB defaults to REPEATABLE READ but lets the UPDATE apply to the latest row instead of failing.',
      ],
    },
    {
      title: 'Write skew and SERIALIZABLE with retries',
      level: 'advanced',
      language: 'sql',
      filename: 'write-skew.sql',
      code: `-- Rule: at least one instructor must stay on call. Alice and Bob are both on call.
-- Each session runs:
--   BEGIN ISOLATION LEVEL SERIALIZABLE;
--   SELECT count(*) FROM instructors WHERE on_call;           -- both see 2
--   UPDATE instructors SET on_call = false WHERE name = 'alice';   -- B uses 'bob'
--   COMMIT;
-- Session A commits first; then session B commits:`,
      output: `-- Session A
BEGIN
 count
-------
     2
(1 row)

UPDATE 1
COMMIT

-- Session B
BEGIN
 count
-------
     2
(1 row)

UPDATE 1
ERROR:  could not serialize access due to read/write dependencies among transactions
HINT:  The transaction might succeed if retried.`,
      steps: [
        'Illustrative psql output for PostgreSQL 16; depending on timing the error may appear on B\'s UPDATE instead of its COMMIT, and a DETAIL line gives the internal reason code.',
        'At REPEATABLE READ both transactions would commit, because they update different rows, leaving nobody on call. This is write skew, which only SERIALIZABLE (or an explicit lock such as SELECT ... FOR UPDATE on the rows checked) prevents.',
        'PostgreSQL\'s serializable snapshot isolation tracks what each transaction read and aborts one when the combination could not happen in any serial order. Retrying B\'s whole transaction then sees count 1 and refuses to leave nobody on call.',
        'Wrap serializable work in a retry loop with a small random backoff and a retry limit, and retry only on SQLSTATE 40001 (and 40P01 for deadlocks).',
      ],
    },
  ],
  lineByLine: [
    { code: 'UPDATE wallets SET xp = xp + 10 WHERE learner_id = 1', note: 'Atomic update prevents lost updates.' },
    { code: 'BEGIN ISOLATION LEVEL REPEATABLE READ', note: 'One snapshot for the whole transaction.' },
    { code: 'SQLSTATE 40001', note: 'Serialization failure: retry the whole transaction.' },
  ],
  realWorld: [
    'TUC enrollment uses an atomic conditional UPDATE under READ COMMITTED, while the instructor scheduling rule (at least one instructor on call) runs at SERIALIZABLE with a retry loop to prevent write skew.',
  ],
  mistakes: [
    { mistake: 'Assuming the default level prevents all races.', fix: 'Know which anomalies it allows.' },
    { mistake: 'Retrying only the failed statement.', fix: 'Retry the entire transaction.' },
    { mistake: 'Using SERIALIZABLE everywhere without retries.', fix: 'Add a retry loop or use simpler fixes.' },
  ],
  bestPractices: [
    'Know your engine\'s default level.',
    'Prefer atomic updates and constraints for simple races.',
    'Retry serialization failures as whole transactions.',
  ],
  interview: [
    { level: 'beginner', question: 'What anomalies do isolation levels address?', answer: 'Dirty reads of uncommitted data, non-repeatable reads where a row changes between reads, phantoms where new rows appear in a repeated query, plus lost updates and write skew between concurrent writers.' },
    { level: 'beginner', question: 'What is the default isolation level in PostgreSQL and MySQL?', answer: 'PostgreSQL uses READ COMMITTED with a fresh snapshot per statement, while MySQL InnoDB uses REPEATABLE READ with a snapshot for plain reads taken at the first read in the transaction.' },
    { level: 'intermediate', question: 'What is MVCC?', answer: 'Multi-version concurrency control keeps several versions of a row so each transaction reads a consistent snapshot; readers never block writers and writers never block readers, and old versions are cleaned up later by vacuum or purge.' },
    { level: 'intermediate', question: 'What is a lost update and how do you prevent it?', answer: 'Two transactions read the same value, compute new values in the application and write them, so one overwrites the other; use atomic UPDATE expressions, SELECT FOR UPDATE, optimistic version checks or a stricter isolation level.' },
    { level: 'advanced', question: 'What is write skew?', answer: 'Two transactions read an overlapping condition, each update different rows based on it, and together violate a rule neither broke alone; SERIALIZABLE isolation or locking the rows that were checked prevents it.' },
    { level: 'scenario', question: 'Your service now gets could not serialize access errors after switching to REPEATABLE READ. What should the code do?', answer: 'Catch SQLSTATE 40001, roll back and rerun the entire transaction from the start with a short random backoff and a retry limit, because the failure means a concurrent change invalidated its snapshot.' },
    { level: 'production', question: 'When would you choose SERIALIZABLE?', answer: 'When correctness depends on rules spanning several rows, such as scheduling or quota invariants, and simpler tools like constraints or atomic updates cannot express them, accepting occasional retries.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Lost update', task: 'Reproduce a lost update in two sessions and fix it.', expected: 'Increments are not lost.' },
    { level: 'intermediate', title: 'Snapshots', task: 'Compare READ COMMITTED and REPEATABLE READ reads.', expected: 'The difference is explained.' },
    { level: 'advanced', title: 'Write skew', task: 'Prevent write skew with SERIALIZABLE and retries.', expected: 'The on-call rule holds.' },
  ],
  quiz: [
    { question: 'What is PostgreSQL\'s default isolation level?', options: ['SERIALIZABLE', 'READ COMMITTED', 'REPEATABLE READ'], answer: 1, explanation: 'Each statement takes a new snapshot.' },
    { question: 'What should code do on SQLSTATE 40001?', options: ['Ignore it', 'Retry the whole transaction', 'Retry only the last statement'], answer: 1, explanation: 'The snapshot was invalid.' },
    { question: 'Which anomaly needs SERIALIZABLE or explicit locks?', options: ['Dirty read', 'Write skew', 'Syntax error'], answer: 1, explanation: 'Each transaction alone looks valid.' },
  ],
  diagrams: [],
};
