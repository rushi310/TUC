import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'acid',
  title: 'ACID',
  level: 'advanced',
  minutes: 15,
  summary: 'The four guarantees of database transactions: atomicity through undo or rollback, consistency through constraints, isolation between concurrent transactions, and durability through write-ahead logging and fsync, plus the settings that trade durability for speed and how replication affects guarantees.',

  definition: [
    'ACID names the four properties a transactional database promises: Atomicity (all or nothing), Consistency (every commit moves the database from one valid state to another under its constraints), Isolation (concurrent transactions do not interfere beyond the chosen level) and Durability (committed data survives crashes).',
  ],
  why: [
    'Choosing a database, configuring it and designing writes all depend on which guarantees you actually get; knowing how durability is implemented, and which settings weaken it, prevents lost payments or progress after a crash.',
  ],
  internals: [
    'Atomicity: the engine can undo a partial transaction, using rollback information in PostgreSQL\'s row versions, MySQL InnoDB\'s undo log or SQLite\'s journal, so a crash mid-transaction leaves no trace.',
    'Consistency: the database enforces declared rules (keys, foreign keys, CHECK, NOT NULL, triggers); business rules not declared in the schema are the application\'s job.',
    'Isolation: concurrent transactions behave as if separated to the degree of the isolation level; PostgreSQL defaults to READ COMMITTED, MySQL InnoDB to REPEATABLE READ, SQLite is effectively SERIALIZABLE.',
    'Durability: a commit is acknowledged only after its write-ahead log (WAL) record is flushed to disk with fsync; data pages are written later, and after a crash the log is replayed.',
    'Trade-offs: PostgreSQL synchronous_commit = off and MySQL innodb_flush_log_at_trx_commit = 2 make commits faster but can lose the last moments of acknowledged transactions on a crash; asynchronous replicas can lag and lose data on failover.',
  ],
  syntax: [
    {
      title: 'ACID at a glance',
      level: 'beginner',
      language: 'text',
      code: `Atomicity    all statements commit or none do         (undo / rollback information)
Consistency  constraints hold after every commit       (PK, FK, CHECK, NOT NULL)
Isolation    concurrent transactions do not interfere  (isolation levels, MVCC, locks)
Durability   committed data survives a crash           (write-ahead log + fsync)`,
    },
  ],
  examples: [
    {
      title: 'Atomicity and consistency in one transaction',
      level: 'beginner',
      language: 'sql',
      filename: 'acid.sql',
      code: `CREATE TABLE wallets (learner_id INTEGER PRIMARY KEY, xp INTEGER NOT NULL CHECK (xp >= 0));
INSERT INTO wallets (learner_id, xp) VALUES (1, 100), (2, 20);

-- Transfer 150 XP: the debit would break the CHECK rule
BEGIN;
UPDATE wallets SET xp = xp + 150 WHERE learner_id = 2;
UPDATE wallets SET xp = xp - 150 WHERE learner_id = 1;
ROLLBACK;   -- the application rolls back after the error

SELECT learner_id, xp FROM wallets ORDER BY learner_id;

-- A valid transfer of 60 XP
BEGIN;
UPDATE wallets SET xp = xp - 60 WHERE learner_id = 1;
UPDATE wallets SET xp = xp + 60 WHERE learner_id = 2;
COMMIT;

SELECT learner_id, xp, (SELECT SUM(xp) FROM wallets) AS total FROM wallets ORDER BY learner_id;`,
      output: `Error: CHECK constraint failed: xp >= 0

learner_id  xp
----------  ---
1           100
2           20

learner_id  xp  total
----------  --  -----
1           40  120
2           80  120`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'Consistency: the CHECK constraint rejects a negative balance. Atomicity: rolling back also removes the credit that had already succeeded, so no XP is created from nothing.',
        'The valid transfer commits both updates together, and the total of 120 XP is the same before and after, which is the invariant the transaction protects.',
      ],
    },
    {
      title: 'Durability: WAL and commit settings',
      level: 'intermediate',
      language: 'sql',
      filename: 'durability.sql',
      code: `SHOW wal_level;
SHOW synchronous_commit;
SHOW fsync;
SELECT pg_current_wal_lsn();

BEGIN;
INSERT INTO page_views (learner_id, path) VALUES (1, '/sql/acid');
COMMIT;
SELECT pg_current_wal_lsn();

-- Only for data you can afford to lose: faster commits, possible loss of the last moments after a crash
BEGIN;
SET LOCAL synchronous_commit = off;
INSERT INTO page_views (learner_id, path) VALUES (1, '/sql/transactions');
COMMIT;`,
      output: ` wal_level
-----------
 replica
(1 row)

 synchronous_commit
--------------------
 on
(1 row)

 fsync
-------
 on
(1 row)

 pg_current_wal_lsn
--------------------
 0/1A2B3C48
(1 row)

BEGIN
INSERT 0 1
COMMIT
 pg_current_wal_lsn
--------------------
 0/1A2B3D10
(1 row)

BEGIN
SET
INSERT 0 1
COMMIT`,
      steps: [
        'Illustrative psql output for PostgreSQL 16 with default settings; your WAL positions (LSNs) will differ.',
        'The insert advanced the write-ahead log position: the change was recorded in the log first, and with synchronous_commit on, COMMIT returned only after that record was flushed to disk. After a crash, PostgreSQL replays the log from the last checkpoint.',
        'SET LOCAL changes the setting for this transaction only. Its commit returns before the flush, so a crash in the next fraction of a second could lose it, but it can never corrupt the database. Never turn fsync off on real data.',
      ],
    },
    {
      title: 'Isolation and durability across replicas',
      level: 'advanced',
      language: 'sql',
      filename: 'replicas.sql',
      code: `-- On the primary
SELECT application_name, state, sync_state,
       write_lag, flush_lag, replay_lag
FROM pg_stat_replication;

SHOW synchronous_standby_names;

-- On a replica: how far behind is it?
SELECT pg_is_in_recovery(), now() - pg_last_xact_replay_timestamp() AS replay_delay;`,
      output: ` application_name |   state   | sync_state |    write_lag    |    flush_lag    |   replay_lag
------------------+-----------+------------+-----------------+-----------------+-----------------
 replica_a        | streaming | async      | 00:00:00.000812 | 00:00:00.001544 | 00:00:00.002103
(1 row)

 synchronous_standby_names
---------------------------

(1 row)

 pg_is_in_recovery |  replay_delay
-------------------+-----------------
 t                 | 00:00:00.084113
(1 row)`,
      steps: [
        'Illustrative psql output for PostgreSQL 16 with one asynchronous streaming replica; lag values depend on load and network.',
        'With an empty synchronous_standby_names, commits wait only for the primary\'s own disk. If the primary fails, transactions committed in the last moments may never reach replica_a, so failover can lose acknowledged data.',
        'Setting synchronous_standby_names (for example \'FIRST 1 (replica_a)\') makes commits also wait for the replica, trading latency for durability across machines. Reads from an asynchronous replica may also be slightly stale, which weakens read-your-own-writes guarantees.',
      ],
    },
  ],
  lineByLine: [
    { code: 'CHECK (xp >= 0)', note: 'The database enforces a consistency rule.' },
    { code: 'ROLLBACK;', note: 'Atomicity undoes the partial transfer.' },
    { code: 'SET LOCAL synchronous_commit = off', note: 'Trade durability for speed in one transaction.' },
  ],
  realWorld: [
    'TUC keeps synchronous_commit on for accounts and progress, and only uses synchronous_commit = off for the low-value page-view activity table, where losing a few rows in a crash is acceptable.',
  ],
  mistakes: [
    { mistake: 'Treating application-only rules as database consistency.', fix: 'Declare rules as constraints.' },
    { mistake: 'Disabling fsync for speed.', fix: 'Never on real data.' },
    { mistake: 'Assuming async replicas hold every commit.', fix: 'Use synchronous replication where needed.' },
  ],
  bestPractices: [
    'Declare consistency rules as constraints.',
    'Keep durability settings on for important data.',
    'Know your default isolation level.',
  ],
  interview: [
    { level: 'beginner', question: 'What does ACID stand for?', answer: 'Atomicity, Consistency, Isolation and Durability, the four guarantees that make a transaction either fully applied or not at all, valid, separated from concurrent work and permanent once committed.' },
    { level: 'beginner', question: 'How is atomicity implemented?', answer: 'The engine keeps enough information to undo uncommitted changes, such as old row versions in PostgreSQL or the undo log in InnoDB, and discards a transaction\'s changes if it aborts or the server crashes first.' },
    { level: 'intermediate', question: 'What does consistency mean in ACID?', answer: 'Every committed transaction leaves the data satisfying all declared rules such as keys, foreign keys and CHECK constraints; rules the schema does not declare must be enforced by the application.' },
    { level: 'intermediate', question: 'How does a database guarantee durability?', answer: 'It writes changes to a write-ahead log and flushes that log to stable storage with fsync before acknowledging COMMIT, then replays the log after a crash to restore committed work.' },
    { level: 'advanced', question: 'What is a write-ahead log?', answer: 'A sequential, append-only record of every change written before the data pages themselves, enabling fast commits, crash recovery, point-in-time recovery and streaming replication.' },
    { level: 'scenario', question: 'Learners lost progress saved just before a crash even though the API returned success. What might be configured wrongly?', answer: 'Check whether synchronous_commit or innodb_flush_log_at_trx_commit was relaxed, whether fsync or disk write caching was disabled, and whether a failover promoted an asynchronous replica that lacked the latest commits.' },
    { level: 'production', question: 'Do NoSQL databases provide ACID?', answer: 'Many now do within limits: MongoDB has multi-document transactions since 4.0 and single-document atomicity always, but guarantees, defaults and performance differ, so read each engine\'s documentation.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Transfer', task: 'Implement an XP transfer protected by a CHECK constraint.', expected: 'Failed transfers change nothing.' },
    { level: 'intermediate', title: 'WAL', task: 'Observe the WAL position before and after a commit.', expected: 'The position advances.' },
    { level: 'advanced', title: 'Replicas', task: 'Inspect replication lag and synchronous settings.', expected: 'Data-loss exposure is known.' },
  ],
  quiz: [
    { question: 'Which ACID property ensures all or nothing?', options: ['Consistency', 'Atomicity', 'Durability'], answer: 1, explanation: 'Partial transactions are undone.' },
    { question: 'What guarantees durability in PostgreSQL?', options: ['Indexes', 'The write-ahead log flushed at commit', 'Views'], answer: 1, explanation: 'The log is replayed after a crash.' },
    { question: 'What can synchronous_commit = off lose after a crash?', options: ['The whole database', 'The most recent acknowledged commits', 'Indexes only'], answer: 1, explanation: 'It never corrupts data.' },
  ],
  diagrams: [],
};
