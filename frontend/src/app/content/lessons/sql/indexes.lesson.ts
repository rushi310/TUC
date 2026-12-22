import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'indexes',
  title: 'Indexes',
  level: 'intermediate',
  minutes: 18,
  summary: 'How indexes make lookups fast: B-tree structure, which queries an index can serve, composite index column order and the leftmost-prefix rule, unique and partial indexes, covering indexes and index-only scans, reading query plans, and the write and storage cost that makes too many indexes harmful.',

  definition: [
    'An index is a separate, sorted data structure (usually a B-tree) that maps column values to the rows holding them, letting the database find matching rows in logarithmic time instead of scanning the whole table, at the price of extra storage and slower writes.',
  ],
  why: [
    'Missing indexes are the most common cause of slow queries, and wrong indexes waste memory and slow every insert; understanding column order, selectivity and plans lets you add the one index that turns a ten-second query into a millisecond one.',
  ],
  internals: [
    'B-tree indexes support equality, range (<, >, BETWEEN), prefix LIKE \'abc%\' and ORDER BY on the indexed columns; PostgreSQL also offers hash, GIN (arrays, JSONB, full text), GiST and BRIN indexes.',
    'Composite indexes are sorted by the first column, then the second: an index on (learner_id, taken_at) serves WHERE learner_id = ? and WHERE learner_id = ? ORDER BY taken_at, but not WHERE taken_at > ? alone (leftmost-prefix rule).',
    'Covering indexes contain every column a query needs (PostgreSQL INCLUDE, or extra key columns), allowing an index-only scan that never reads the table.',
    'Partial indexes index only rows matching a WHERE (for example active sessions), and unique indexes enforce uniqueness; expression indexes index LOWER(email).',
    'Costs: every index must be updated on INSERT, UPDATE of its columns and DELETE, uses disk and cache, and low-selectivity columns (a boolean) rarely help; find unused indexes with pg_stat_user_indexes.',
  ],
  syntax: [
    {
      title: 'Index syntax',
      level: 'beginner',
      language: 'sql',
      code: `CREATE INDEX attempts_learner_taken_idx ON attempts (learner_id, taken_at DESC);
CREATE UNIQUE INDEX learners_email_idx ON learners (LOWER(email));
CREATE INDEX sessions_active_idx ON sessions (learner_id) WHERE revoked = false;   -- partial
CREATE INDEX results_cover_idx ON quiz_results (learner_id) INCLUDE (score);       -- PostgreSQL covering
CREATE INDEX CONCURRENTLY ...;   -- PostgreSQL: build without blocking writes
DROP INDEX attempts_old_idx;`,
    },
  ],
  examples: [
    {
      title: 'Before and after an index',
      level: 'beginner',
      language: 'sql',
      filename: 'plan.sql',
      code: `CREATE TABLE attempts (id INTEGER PRIMARY KEY, learner_id INTEGER NOT NULL, quiz VARCHAR(20) NOT NULL, score INTEGER NOT NULL, taken_at VARCHAR(16) NOT NULL);
INSERT INTO attempts (id, learner_id, quiz, score, taken_at) VALUES
  (1, 1, 'joins', 6, '2026-03-01 10:00'), (2, 2, 'joins', 7, '2026-03-02 09:15'), (3, 1, 'ctes', 9, '2026-03-04 18:30');

EXPLAIN QUERY PLAN SELECT score FROM attempts WHERE learner_id = 1;

CREATE INDEX attempts_learner_idx ON attempts (learner_id);

EXPLAIN QUERY PLAN SELECT score FROM attempts WHERE learner_id = 1;
EXPLAIN QUERY PLAN SELECT score FROM attempts WHERE id = 2;`,
      output: `id  parent  notused  detail
--  ------  -------  -------------
2   0       216      SCAN attempts

id  parent  notused  detail
--  ------  -------  ---------------------------------------------------------------
3   0       61       SEARCH attempts USING INDEX attempts_learner_idx (learner_id=?)

id  parent  notused  detail
--  ------  -------  ---------------------------------------------------
2   0       33       SEARCH attempts USING INTEGER PRIMARY KEY (rowid=?)`,
      steps: [
        'Run in sqlite3; the output shown was produced with SQLite 3.53. In PostgreSQL use EXPLAIN SELECT ...; it prints Seq Scan, Index Scan or Bitmap Index Scan nodes instead, and on a tiny table it may choose a sequential scan anyway because that is cheaper.',
        'Before the index, SQLite must SCAN the whole table and test every row. After CREATE INDEX, it SEARCHes the index for learner_id = 1 and then fetches only the matching rows.',
        'The primary key is already indexed: in SQLite it is the table\'s own rowid, shown as INTEGER PRIMARY KEY. The detail column is the useful part; id and parent link the nodes of the plan tree, and notused is internal to SQLite and varies between versions.',
      ],
    },
    {
      title: 'Composite order and covering indexes',
      level: 'intermediate',
      language: 'sql',
      filename: 'composite.sql',
      code: `CREATE TABLE attempts (id INTEGER PRIMARY KEY, learner_id INTEGER NOT NULL, quiz VARCHAR(20) NOT NULL, score INTEGER NOT NULL, taken_at VARCHAR(16) NOT NULL);
CREATE INDEX attempts_learner_taken_idx ON attempts (learner_id, taken_at);

-- Uses both columns: equality on the first, range and order on the second
EXPLAIN QUERY PLAN
SELECT taken_at FROM attempts WHERE learner_id = 1 AND taken_at >= '2026-03-01' ORDER BY taken_at;

-- Skips the leading column: the index cannot be searched
EXPLAIN QUERY PLAN
SELECT learner_id FROM attempts WHERE taken_at >= '2026-03-01';

-- Needs score, which is not in the index, so the table is visited
EXPLAIN QUERY PLAN
SELECT score FROM attempts WHERE learner_id = 1;

-- A covering index includes every column the query reads
CREATE INDEX attempts_learner_score_idx ON attempts (learner_id, score);
EXPLAIN QUERY PLAN
SELECT score FROM attempts WHERE learner_id = 1;`,
      output: `id  parent  notused  detail
--  ------  -------  ---------------------------------------------------------------------------------------------
3   0       47       SEARCH attempts USING COVERING INDEX attempts_learner_taken_idx (learner_id=? AND taken_at>?)

id  parent  notused  detail
--  ------  -------  -------------------------------------------------------------
2   0       213      SCAN attempts USING COVERING INDEX attempts_learner_taken_idx

id  parent  notused  detail
--  ------  -------  ---------------------------------------------------------------------
3   0       62       SEARCH attempts USING INDEX attempts_learner_taken_idx (learner_id=?)

id  parent  notused  detail
--  ------  -------  ------------------------------------------------------------------------------
2   0       53       SEARCH attempts USING COVERING INDEX attempts_learner_score_idx (learner_id=?)`,
      steps: [
        'Run in sqlite3; the output shown was produced with SQLite 3.53. In PostgreSQL the equivalents are Index Scan, Index Only Scan, and CREATE INDEX ... (learner_id) INCLUDE (score) for covering columns.',
        'The composite index is sorted by learner_id and then taken_at, so it serves equality on the first column plus a range and ORDER BY on the second, without a separate sort step.',
        'A query on taken_at alone cannot search by the second column; SQLite can only scan the whole index, which is cheaper than scanning the table but still reads every entry. This is the leftmost-prefix rule.',
        'When the index holds every column the query needs, SQLite reports a COVERING INDEX and never reads the table rows.',
      ],
    },
    {
      title: 'Partial, expression and unique indexes, and their write cost',
      level: 'advanced',
      language: 'sql',
      filename: 'partial.sql',
      code: `CREATE TABLE sessions (id INTEGER PRIMARY KEY, learner_id INTEGER NOT NULL, token_hash VARCHAR(64) NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
CREATE TABLE learners (id INTEGER PRIMARY KEY, email VARCHAR(60) NOT NULL);

-- Only one active session per learner; revoked rows are not indexed
CREATE UNIQUE INDEX sessions_one_active_idx ON sessions (learner_id) WHERE revoked = 0;
INSERT INTO sessions (id, learner_id, token_hash, revoked) VALUES (1, 7, 'h1', 1), (2, 7, 'h2', 1), (3, 7, 'h3', 0);
INSERT INTO sessions (id, learner_id, token_hash, revoked) VALUES (4, 7, 'h4', 0);

-- Case-insensitive uniqueness with an expression index
CREATE UNIQUE INDEX learners_email_lower_idx ON learners (LOWER(email));
INSERT INTO learners (id, email) VALUES (1, 'Asha@Example.com');
INSERT INTO learners (id, email) VALUES (2, 'asha@example.com');

EXPLAIN QUERY PLAN SELECT id FROM learners WHERE LOWER(email) = 'asha@example.com';
EXPLAIN QUERY PLAN SELECT id FROM learners WHERE email = 'asha@example.com';

-- Every index is another structure to maintain on each write
SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'sessions' ORDER BY name;`,
      output: `Error: UNIQUE constraint failed: sessions.learner_id

Error: UNIQUE constraint failed: index 'learners_email_lower_idx'

id  parent  notused  detail
--  ------  -------  ---------------------------------------------------------------
3   0       39       SEARCH learners USING INDEX learners_email_lower_idx (<expr>=?)

id  parent  notused  detail
--  ------  -------  -------------
2   0       216      SCAN learners

name
-----------------------
sessions_one_active_idx`,
      steps: [
        'Run in sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL accepts the same CREATE UNIQUE INDEX ... WHERE and expression index syntax.',
        'The partial unique index covers only rows with revoked = 0, so many revoked sessions are allowed but a second active session for learner 7 fails. It is also smaller than a full index.',
        'The expression index enforces case-insensitive uniqueness, and it is used only when the query repeats the same expression: LOWER(email) = ... searches it, while email = ... scans the table.',
        'Every index listed must be updated on each insert and delete. In PostgreSQL, SELECT indexrelname, idx_scan FROM pg_stat_user_indexes shows indexes with zero scans that only cost writes.',
      ],
    },
  ],
  lineByLine: [
    { code: 'CREATE INDEX ... ON attempts (learner_id, taken_at)', note: 'Equality column first, then range or sort column.' },
    { code: 'CREATE UNIQUE INDEX ... (learner_id) WHERE revoked = 0', note: 'Uniqueness for active rows only.' },
    { code: 'ON learners (LOWER(email))', note: 'Queries must use the same expression.' },
  ],
  realWorld: [
    'TUC indexes quiz_results on (learner_id, taken_at DESC) for the history page, keeps a partial unique index on active sessions, and removed two unused indexes that slowed progress writes.',
  ],
  mistakes: [
    { mistake: 'Indexing every column just in case.', fix: 'Index for real query patterns and measure.' },
    { mistake: 'Putting the range column first in a composite index.', fix: 'Equality columns first.' },
    { mistake: 'Wrapping indexed columns in functions in WHERE.', fix: 'Use an expression index or rewrite the predicate.' },
  ],
  bestPractices: [
    'Index columns used in WHERE, JOIN and ORDER BY.',
    'Order composite columns by equality first, then range.',
    'Remove indexes that are never used.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a database index?', answer: 'A separate sorted structure, usually a B-tree, mapping column values to row locations so the database can find matching rows in logarithmic time instead of reading the whole table.' },
    { level: 'beginner', question: 'Why does column order matter in a composite index?', answer: 'The index is sorted by the first column, then the next, so it can be searched only using a leftmost prefix of its columns; put equality columns first and the range or sort column last.' },
    { level: 'intermediate', question: 'What is a covering index?', answer: 'An index containing every column a query reads, either as keys or INCLUDE columns, so the database answers from the index alone with an index-only scan and never visits the table.' },
    { level: 'intermediate', question: 'What are partial and expression indexes?', answer: 'A partial index stores only rows matching a WHERE condition, keeping it small and enabling conditional uniqueness, while an expression index stores a computed value such as LOWER(email) that queries must repeat.' },
    { level: 'advanced', question: 'When can indexes hurt?', answer: 'Each index slows inserts, deletes and updates of its columns, consumes disk and cache, and may be ignored for low-selectivity columns, so unused or redundant indexes are pure cost.' },
    { level: 'scenario', question: 'A query filtering on created_at alone does not use the index on (user_id, created_at). Why, and what do you do?', answer: 'The index is ordered by user_id first, so created_at values are scattered across it; if the query matters, add an index whose leading column is created_at.' },
    { level: 'production', question: 'How do you find out whether a query uses an index?', answer: 'Run EXPLAIN, or EXPLAIN ANALYZE in PostgreSQL, and look for Index Scan, Index Only Scan or Bitmap Index Scan instead of Seq Scan; in SQLite, EXPLAIN QUERY PLAN shows SEARCH versus SCAN.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Before and after', task: 'Compare query plans before and after adding an index.', expected: 'SCAN becomes SEARCH.' },
    { level: 'intermediate', title: 'Composite', task: 'Design one composite index for a filter plus sort.', expected: 'No separate sort step.' },
    { level: 'advanced', title: 'Partial', task: 'Enforce one active session per learner with a partial unique index.', expected: 'A second active row fails.' },
  ],
  quiz: [
    { question: 'An index on (a, b) can be searched by?', options: ['b alone', 'a, or a and b', 'Neither'], answer: 1, explanation: 'Only a leftmost prefix.' },
    { question: 'What is an index-only scan?', options: ['A scan without WHERE', 'Answering from the index without reading the table', 'A sequential scan'], answer: 1, explanation: 'The index covers all needed columns.' },
    { question: 'What is a cost of every extra index?', options: ['Slower reads', 'Slower writes and more storage', 'Lost constraints'], answer: 1, explanation: 'Each write updates each index.' },
  ],
  diagrams: [],
};
