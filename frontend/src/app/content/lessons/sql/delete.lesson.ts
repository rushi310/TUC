import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'delete',
  title: 'DELETE',
  level: 'beginner',
  minutes: 14,
  summary: 'Removing rows: DELETE with WHERE, DELETE versus TRUNCATE versus DROP, how foreign keys affect deletes, soft deletes with a deleted_at column and partial indexes, and purging large volumes of old rows in batches.',

  definition: [
    'DELETE removes the rows that match its WHERE condition, row by row and inside a transaction; TRUNCATE removes all rows of a table at once, and a soft delete marks rows as deleted with a column instead of removing them.',
  ],
  why: [
    'Deleting is irreversible once committed; choosing between hard and soft deletes affects privacy laws, undo features, unique constraints and query performance, and deleting millions of rows in one statement can lock tables and stall replication.',
  ],
  internals: [
    'DELETE FROM t WHERE ... is logged per row, fires triggers, respects foreign keys and can be rolled back; without WHERE it empties the table.',
    'TRUNCATE removes all rows quickly by discarding data pages, resets identity sequences when asked (RESTART IDENTITY), does not fire row triggers, and is transactional in PostgreSQL but auto-commits in MySQL.',
    'Foreign keys: deleting a parent is blocked by RESTRICT or NO ACTION, removes children with CASCADE, or nulls references with SET NULL.',
    'Soft delete: a deleted_at timestamp hides rows while keeping them for undo or audit; every query must filter on it (a view helps), and unique constraints become partial unique indexes WHERE deleted_at IS NULL.',
    'Purging: delete old rows in batches of a few thousand per transaction so locks are short and the write-ahead log and replicas keep up; time-partitioned tables can instead drop whole partitions.',
  ],
  syntax: [
    {
      title: 'DELETE forms',
      level: 'beginner',
      language: 'sql',
      code: `DELETE FROM sessions WHERE expires_on < CURRENT_DATE;
DELETE FROM sessions;                         -- every row, row by row
TRUNCATE TABLE sessions RESTART IDENTITY;     -- PostgreSQL: fast, resets identity
UPDATE notes SET deleted_at = now() WHERE id = 10;   -- soft delete`,
    },
  ],
  examples: [
    {
      title: 'DELETE with WHERE, and DELETE versus TRUNCATE',
      level: 'beginner',
      language: 'sql',
      filename: 'delete-basics.sql',
      code: `CREATE TABLE sessions (id INTEGER PRIMARY KEY, learner_id INTEGER NOT NULL, expires_on DATE NOT NULL);
INSERT INTO sessions (id, learner_id, expires_on) VALUES
  (1, 7, '2026-02-01'), (2, 7, '2026-05-01'), (3, 9, '2026-01-15'), (4, 9, '2026-06-30'), (5, 11, '2026-03-01');

SELECT COUNT(*) AS will_delete FROM sessions WHERE expires_on < '2026-03-15';

BEGIN;
DELETE FROM sessions WHERE expires_on < '2026-03-15';
SELECT changes() AS deleted;
SELECT id, learner_id, expires_on FROM sessions ORDER BY id;
ROLLBACK;

SELECT COUNT(*) AS after_rollback FROM sessions;

DELETE FROM sessions WHERE learner_id = 9;
SELECT id, learner_id FROM sessions ORDER BY id;`,
      output: `will_delete
-----------
3

deleted
-------
3

id  learner_id  expires_on
--  ----------  ----------
2   7           2026-05-01
4   9           2026-06-30

after_rollback
--------------
5

id  learner_id
--  ----------
1   7
2   7
5   11`,
      steps: [
        'Run in sqlite3; the output shown was produced with SQLite 3.53. In psql the DELETE prints DELETE 3 instead of the changes() query. To empty a whole table quickly, PostgreSQL and MySQL offer TRUNCATE sessions; SQLite has no TRUNCATE and optimises DELETE FROM sessions without WHERE instead.',
        'Counting with the same WHERE first, then deleting inside a transaction, lets you confirm the number of rows before anything is permanent. ROLLBACK brings all three rows back.',
        'The final DELETE commits immediately because no transaction is open (autocommit), so learner 9\'s sessions are gone for good.',
      ],
    },
    {
      title: 'Soft delete with a partial unique index',
      level: 'intermediate',
      language: 'sql',
      filename: 'soft-delete.sql',
      code: `CREATE TABLE bookmarks (
  id INTEGER PRIMARY KEY,
  learner_id INTEGER NOT NULL,
  lesson VARCHAR(60) NOT NULL,
  deleted_at VARCHAR(20)
);
CREATE UNIQUE INDEX bookmarks_live_unique ON bookmarks (learner_id, lesson) WHERE deleted_at IS NULL;
CREATE VIEW live_bookmarks AS SELECT id, learner_id, lesson FROM bookmarks WHERE deleted_at IS NULL;

INSERT INTO bookmarks (id, learner_id, lesson) VALUES (1, 7, 'joins'), (2, 7, 'ctes'), (3, 7, 'indexes');

-- "Delete" a bookmark: mark it instead of removing it
UPDATE bookmarks SET deleted_at = '2026-03-10T09:00Z' WHERE id = 2;
SELECT lesson FROM live_bookmarks WHERE learner_id = 7 ORDER BY lesson;

-- Bookmarking the same lesson again is allowed because the old row is deleted
INSERT INTO bookmarks (id, learner_id, lesson) VALUES (4, 7, 'ctes');
INSERT INTO bookmarks (id, learner_id, lesson) VALUES (5, 7, 'joins');

SELECT id, lesson, COALESCE(deleted_at, 'live') AS state FROM bookmarks ORDER BY id;`,
      output: `lesson
-------
indexes
joins

Error: UNIQUE constraint failed: bookmarks.learner_id, bookmarks.lesson

id  lesson   state
--  -------  -----------------
1   joins    live
2   ctes     2026-03-10T09:00Z
3   indexes  live
4   ctes     live`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. MySQL has no partial indexes; use a generated column that is NULL for deleted rows and put the unique index on it.',
        'The view hides soft-deleted rows, so application queries cannot forget the filter. Undo is just setting deleted_at back to NULL.',
        'A plain UNIQUE (learner_id, lesson) would block re-bookmarking \'ctes\' forever. The partial index only covers live rows, so the deleted row does not count while a second live \'joins\' bookmark is still rejected.',
      ],
    },
    {
      title: 'Purging old rows in batches',
      level: 'advanced',
      language: 'sql',
      filename: 'batch-purge.sql',
      code: `-- PostgreSQL 16: delete activity events older than 180 days, 5000 rows per transaction
CREATE INDEX CONCURRENTLY IF NOT EXISTS activity_created_at_idx ON learning_activity (created_at);

-- Run repeatedly (from a job or a loop in psql) until it reports DELETE 0
WITH doomed AS (
  SELECT id FROM learning_activity
  WHERE created_at < now() - interval '180 days'
  ORDER BY created_at
  LIMIT 5000
  FOR UPDATE SKIP LOCKED
)
DELETE FROM learning_activity a
USING doomed
WHERE a.id = doomed.id;

-- Alternative for very large tables: partition by month and drop old partitions instantly
-- ALTER TABLE learning_activity DETACH PARTITION learning_activity_2025_06;
-- DROP TABLE learning_activity_2025_06;`,
      output: `CREATE INDEX
DELETE 5000
DELETE 5000
DELETE 5000
DELETE 2317
DELETE 0`,
      steps: [
        'PostgreSQL 12 or later; the output is illustrative of the command tags for a table with 17,317 expired rows. The MySQL equivalent is DELETE FROM learning_activity WHERE created_at < NOW() - INTERVAL 180 DAY ORDER BY created_at LIMIT 5000.',
        'Each batch is its own short transaction, so row locks are released quickly, autovacuum can reclaim space as it goes and replicas do not fall far behind, unlike a single delete of millions of rows.',
        'The index on created_at lets each batch find old rows without scanning the table, and SKIP LOCKED lets two purge workers run without blocking each other. Dropping a monthly partition removes a month of data almost instantly and leaves no dead rows behind.',
      ],
    },
  ],
  lineByLine: [
    { code: 'DELETE FROM sessions WHERE expires_on < \'2026-03-15\';', note: 'Only matching rows are removed.' },
    { code: 'CREATE UNIQUE INDEX ... WHERE deleted_at IS NULL;', note: 'Uniqueness applies to live rows only.' },
    { code: 'LIMIT 5000 FOR UPDATE SKIP LOCKED', note: 'Small batches keep transactions short.' },
  ],
  realWorld: [
    'TUC soft-deletes notes so learners can undo for 30 days, then a nightly job hard-deletes expired notes in batches; when an account is erased under a privacy request, personal rows are hard-deleted at once.',
  ],
  mistakes: [
    { mistake: 'Deleting millions of rows in one transaction.', fix: 'Delete in batches or drop partitions.' },
    { mistake: 'Soft-deleting without filtering every query.', fix: 'Use a view or default scope.' },
    { mistake: 'Keeping a plain unique constraint with soft deletes.', fix: 'Use a partial unique index on live rows.' },
  ],
  bestPractices: [
    'Preview deletes with SELECT and use a transaction.',
    'Use soft deletes when users need undo or audit.',
    'Purge large volumes in batches.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between DELETE, TRUNCATE and DROP?', answer: 'DELETE removes matching rows one by one with triggers and full logging, TRUNCATE quickly removes all rows while keeping the table, and DROP removes the table itself along with its data and indexes.' },
    { level: 'beginner', question: 'What are the pros and cons of soft deletes?', answer: 'They allow undo, audit and recovery, but every query must filter deleted rows, tables keep growing, unique constraints need partial indexes, and personal data may still need a real delete for privacy laws.' },
    { level: 'intermediate', question: 'How do foreign keys affect a DELETE?', answer: 'Deleting a parent row is blocked when children reference it with RESTRICT or NO ACTION, removes the children with CASCADE, or clears their reference with SET NULL, all inside the same statement.' },
    { level: 'intermediate', question: 'Why delete large volumes in batches?', answer: 'A single huge delete holds locks for a long time, bloats the write-ahead log, delays replicas and may need a long rollback on failure, while small batches keep each transaction short and the system responsive.' },
    { level: 'advanced', question: 'How does a soft delete interact with unique constraints?', answer: 'A plain unique constraint still counts deleted rows and blocks recreating the same value, so the constraint becomes a partial unique index that only covers rows where deleted_at is NULL.' },
    { level: 'scenario', question: 'A user asks for their account to be erased under GDPR, but you use soft deletes. What do you do?', answer: 'Hard-delete or irreversibly anonymise their personal rows, including notes and profile data, keep only records required by law such as invoices, and make sure backups expire on a documented schedule.' },
    { level: 'production', question: 'How do you make a dangerous production DELETE reversible?', answer: 'Run it inside a transaction after checking the count with a SELECT, or first copy the rows to an archive table with INSERT ... SELECT, and confirm a recent backup with point-in-time recovery exists.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Delete', task: 'Delete expired sessions inside a transaction after a count check.', expected: 'The count matches before commit.' },
    { level: 'intermediate', title: 'Soft', task: 'Add soft deletes with a view and a partial unique index.', expected: 'Deleted items can be recreated.' },
    { level: 'advanced', title: 'Purge', task: 'Write a batched purge for old activity rows.', expected: 'Each batch is a short transaction.' },
  ],
  quiz: [
    { question: 'Which statement removes all rows but keeps the table?', options: ['DROP TABLE', 'TRUNCATE', 'ALTER TABLE'], answer: 1, explanation: 'TRUNCATE empties the table quickly.' },
    { question: 'How do queries hide soft-deleted rows?', options: ['The database hides them automatically', 'They filter WHERE deleted_at IS NULL', 'They use DISTINCT'], answer: 1, explanation: 'Filtering is the application\'s job, often through a view.' },
    { question: 'Why purge in batches?', options: ['It uses more indexes', 'Short transactions avoid long locks and lag', 'Batches skip foreign keys'], answer: 1, explanation: 'Each batch commits quickly.' },
  ],
  diagrams: [],
};
