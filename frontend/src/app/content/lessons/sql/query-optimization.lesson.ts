import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'query-optimization',
  title: 'Query Optimization',
  level: 'advanced',
  minutes: 18,
  summary: 'Making slow queries fast with evidence: reading EXPLAIN and EXPLAIN ANALYZE, sargable predicates that can use indexes, avoiding SELECT star and needless sorts, keyset instead of OFFSET pagination, fixing the N+1 query pattern, keeping statistics fresh, and finding slow queries in production.',

  definition: [
    'Query optimisation is the practice of measuring how the database executes a statement, with EXPLAIN and EXPLAIN ANALYZE, and changing the query, indexes or schema so the planner can choose a cheaper plan that reads fewer rows, sorts less and makes fewer round trips.',
  ],
  why: [
    'Most application slowness traced to a database comes from a few patterns: unindexed filters, non-sargable predicates, deep OFFSET pages and N+1 loops; fixing them with evidence instead of guesses keeps the platform fast as data grows.',
  ],
  internals: [
    'EXPLAIN shows the chosen plan with estimated costs and row counts; EXPLAIN (ANALYZE, BUFFERS) in PostgreSQL runs the query and shows actual times, rows and pages, so compare estimates with reality.',
    'Sargable predicates compare a bare indexed column with a value: taken_at >= \'2026-03-01\' can use an index, while date(taken_at) = \'2026-03-01\' or score + 1 > 8 cannot (without an expression index).',
    'Pagination: OFFSET 100000 still reads and discards 100000 rows; keyset pagination (WHERE (taken_at, id) < (last_taken_at, last_id) ORDER BY taken_at DESC, id DESC LIMIT 20) stays fast at any depth.',
    'N+1: fetching a list then running one query per item multiplies round trips; replace it with a join, an IN list or a batched query.',
    'Find slow queries with pg_stat_statements, the slow query log (MySQL) or APM traces; refresh statistics with ANALYZE so the planner\'s row estimates stay accurate.',
  ],
  syntax: [
    {
      title: 'EXPLAIN commands',
      level: 'beginner',
      language: 'sql',
      code: `EXPLAIN SELECT ...;                                  -- PostgreSQL / MySQL: estimated plan
EXPLAIN (ANALYZE, BUFFERS) SELECT ...;               -- PostgreSQL: runs it, actual times
EXPLAIN ANALYZE SELECT ...;                          -- MySQL 8.0.18+
EXPLAIN QUERY PLAN SELECT ...;                       -- SQLite
ANALYZE attempts;                                    -- refresh planner statistics
SELECT query, calls, mean_exec_time FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;`,
    },
  ],
  examples: [
    {
      title: 'Sargable versus non-sargable predicates',
      level: 'beginner',
      language: 'sql',
      filename: 'sargable.sql',
      code: `CREATE TABLE attempts (id INTEGER PRIMARY KEY, learner_id INTEGER NOT NULL, score INTEGER NOT NULL, taken_at VARCHAR(16) NOT NULL);
CREATE INDEX attempts_taken_idx ON attempts (taken_at);
CREATE INDEX attempts_score_idx ON attempts (score);

-- Function on the column: the index cannot be searched
EXPLAIN QUERY PLAN SELECT id FROM attempts WHERE SUBSTR(taken_at, 1, 10) = '2026-03-04';
-- Same meaning written as a range on the bare column
EXPLAIN QUERY PLAN SELECT id FROM attempts WHERE taken_at >= '2026-03-04' AND taken_at < '2026-03-05';

-- Arithmetic on the column versus on the constant
EXPLAIN QUERY PLAN SELECT id FROM attempts WHERE score + 1 > 8;
EXPLAIN QUERY PLAN SELECT id FROM attempts WHERE score > 7;`,
      output: `id  parent  notused  detail
--  ------  -------  -----------------------------------------------------
2   0       214      SCAN attempts USING COVERING INDEX attempts_taken_idx

id  parent  notused  detail
--  ------  -------  -----------------------------------------------------------------------------------
2   0       154      SEARCH attempts USING COVERING INDEX attempts_taken_idx (taken_at>? AND taken_at<?)

id  parent  notused  detail
--  ------  -------  -----------------------------------------------------
2   0       210      SCAN attempts USING COVERING INDEX attempts_score_idx

id  parent  notused  detail
--  ------  -------  -----------------------------------------------------------------
2   0       190      SEARCH attempts USING COVERING INDEX attempts_score_idx (score>?)`,
      steps: [
        'Run in sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL behaves the same way: date(taken_at) = ... or score + 1 > 8 produce a Seq Scan unless an expression index exists.',
        'Wrapping the indexed column in a function or arithmetic hides its value from the index, so the database must compute the expression for every row: SQLite still reads the small index, but as a full SCAN rather than a SEARCH. Moving the work to the constant side keeps the predicate sargable (search-argument-able).',
        'The range form returns the same rows as the SUBSTR form because ISO timestamps sort as text, and it lets SQLite SEARCH the index.',
      ],
    },
    {
      title: 'Keyset pagination instead of OFFSET',
      level: 'intermediate',
      language: 'sql',
      filename: 'keyset.sql',
      code: `CREATE TABLE attempts (id INTEGER PRIMARY KEY, learner_id INTEGER NOT NULL, score INTEGER NOT NULL, taken_at VARCHAR(16) NOT NULL);
CREATE INDEX attempts_learner_taken_id_idx ON attempts (learner_id, taken_at, id);
INSERT INTO attempts (id, learner_id, score, taken_at) VALUES
  (1, 1, 6, '2026-03-01 10:00'), (2, 1, 9, '2026-03-02 10:00'), (3, 1, 7, '2026-03-02 10:00'),
  (4, 1, 8, '2026-03-03 10:00'), (5, 1, 5, '2026-03-04 10:00'), (6, 2, 7, '2026-03-04 11:00');

-- Page 1 (newest first, 2 per page)
SELECT id, taken_at FROM attempts WHERE learner_id = 1
ORDER BY taken_at DESC, id DESC LIMIT 2;

-- Page 2 with OFFSET: the database still walks past page 1's rows
SELECT id, taken_at FROM attempts WHERE learner_id = 1
ORDER BY taken_at DESC, id DESC LIMIT 2 OFFSET 2;

-- Page 2 with a keyset: continue after the last row seen (taken_at '2026-03-03 10:00', id 4)
SELECT id, taken_at FROM attempts
WHERE learner_id = 1 AND (taken_at < '2026-03-03 10:00' OR (taken_at = '2026-03-03 10:00' AND id < 4))
ORDER BY taken_at DESC, id DESC LIMIT 2;

EXPLAIN QUERY PLAN
SELECT id, taken_at FROM attempts
WHERE learner_id = 1 AND (taken_at < '2026-03-03 10:00' OR (taken_at = '2026-03-03 10:00' AND id < 4))
ORDER BY taken_at DESC, id DESC LIMIT 2;`,
      output: `id  taken_at
--  ----------------
5   2026-03-04 10:00
4   2026-03-03 10:00

id  taken_at
--  ----------------
3   2026-03-02 10:00
2   2026-03-02 10:00

id  taken_at
--  ----------------
3   2026-03-02 10:00
2   2026-03-02 10:00

id  parent  notused  detail
--  ------  -------  ------------------------------------------------------------------------------------------------
4   0       48       SEARCH attempts USING COVERING INDEX attempts_learner_taken_id_idx (learner_id=? AND taken_at<?)`,
      steps: [
        'Run in psql or sqlite3; the result rows were produced with SQLite 3.53 and are the same in PostgreSQL. PostgreSQL and SQLite also accept the row-value form (taken_at, id) < (\'2026-03-03 10:00\', 4).',
        'Both page-2 queries return the same rows here, but OFFSET n must read and discard n rows, so page 5000 reads 10000 rows; the keyset query starts directly after the last row seen, whatever the page.',
        'The id column breaks ties between attempts 2 and 3, which share a timestamp; without it rows could repeat or be skipped between pages. The plan\'s COVERING INDEX line shows the composite index serves the filter, order and columns.',
        'Keyset pagination cannot jump to page 37 directly; it suits infinite scroll and next and previous links, which is what learner history needs.',
      ],
    },
    {
      title: 'Fixing N+1 and reading EXPLAIN ANALYZE',
      level: 'advanced',
      language: 'sql',
      filename: 'n-plus-one.sql',
      code: `-- N+1: the application runs one query for the list...
SELECT id, title FROM courses WHERE published ORDER BY id LIMIT 20;
-- ...and then this once per course (20 more round trips)
SELECT count(*) FROM enrollments WHERE course_id = $1;

-- One set-based query instead
EXPLAIN (ANALYZE, BUFFERS, COSTS OFF)
SELECT c.id, c.title, count(e.learner_id) AS enrolled
FROM courses c
LEFT JOIN enrollments e ON e.course_id = c.id
WHERE c.published
GROUP BY c.id, c.title
ORDER BY c.id
LIMIT 20;`,
      output: `                                   QUERY PLAN
--------------------------------------------------------------------------------
 Limit (actual time=4.912..5.140 rows=20 loops=1)
   Buffers: shared hit=412
   ->  GroupAggregate (actual time=4.910..5.135 rows=20 loops=1)
         Group Key: c.id
         ->  Merge Left Join (actual time=0.031..4.512 rows=11873 loops=1)
               Merge Cond: (c.id = e.course_id)
               ->  Index Scan using courses_pkey on courses c (actual time=0.012..0.044 rows=21 loops=1)
                     Filter: published
                     Rows Removed by Filter: 3
               ->  Index Only Scan using enrollments_course_idx on enrollments e (actual time=0.015..2.981 rows=11873 loops=1)
                     Heap Fetches: 0
 Planning Time: 0.302 ms
 Execution Time: 5.201 ms`,
      steps: [
        'Illustrative EXPLAIN ANALYZE output for PostgreSQL 16 on a sample dataset; your plan shape, times and row counts will differ with data, settings and version.',
        'The N+1 version pays network latency 21 times; the joined version makes one round trip. ORMs cause this when lazy-loading relations inside a loop, so use eager loading or a batched IN query.',
        'Read the plan from the innermost nodes outwards. Compare actual rows with estimates (shown without COSTS OFF), look for Seq Scans on large tables, large Rows Removed by Filter, and Sort or Hash nodes spilling to disk. Buffers shared hit means pages came from cache.',
        'Index Only Scan with Heap Fetches: 0 means the enrollments index covered the query; run ANALYZE after bulk loads so the planner\'s estimates stay accurate.',
      ],
    },
  ],
  lineByLine: [
    { code: 'WHERE taken_at >= \'2026-03-04\' AND taken_at < \'2026-03-05\'', note: 'A sargable range instead of a function.' },
    { code: 'AND (taken_at < :t OR (taken_at = :t AND id < :id))', note: 'Keyset pagination with a tie-breaker.' },
    { code: 'EXPLAIN (ANALYZE, BUFFERS) SELECT ...', note: 'Actual rows, times and pages.' },
  ],
  realWorld: [
    'TUC found its learner-history page used OFFSET on quiz_results; switching to keyset pagination and an index on (learner_id, taken_at, id) cut the p95 response from 900 ms to 15 ms in staging.',
  ],
  mistakes: [
    { mistake: 'Optimising without measuring.', fix: 'Start from EXPLAIN ANALYZE and real timings.' },
    { mistake: 'Deep OFFSET pagination.', fix: 'Use keyset pagination.' },
    { mistake: 'Running a query per item in a loop.', fix: 'Join or batch with IN.' },
  ],
  bestPractices: [
    'Measure with EXPLAIN ANALYZE before changing anything.',
    'Keep predicates sargable.',
    'Batch queries instead of looping.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between EXPLAIN and EXPLAIN ANALYZE?', answer: 'EXPLAIN shows the planner\'s chosen plan with estimated costs and rows without running it, while EXPLAIN ANALYZE executes the query and adds actual times and row counts, so you can see where estimates are wrong.' },
    { level: 'beginner', question: 'What is a sargable predicate?', answer: 'A condition that compares a bare indexed column with a value or range, so an index can be searched; wrapping the column in a function or arithmetic usually forces a scan.' },
    { level: 'intermediate', question: 'Why is OFFSET pagination slow for deep pages?', answer: 'The database must produce and discard every skipped row, so the cost grows with the page number; keyset pagination continues from the last seen sort key and stays constant.' },
    { level: 'intermediate', question: 'What is the N+1 query problem?', answer: 'Loading a list with one query and then each item\'s related data with another query per item, causing many round trips; fix it with a join, an IN query, or eager loading in the ORM.' },
    { level: 'advanced', question: 'How do you find slow queries in production?', answer: 'Enable pg_stat_statements or the slow query log, monitor APM traces for database spans, sort by total time to find the worst offenders, and then examine their plans.' },
    { level: 'scenario', question: 'A query was fast last month and is now slow with the same code. What do you check?', answer: 'Compare the current plan with the expected one, check whether statistics are stale after data growth and run ANALYZE, look for bloat, lock waits or a missing index, and verify parameter values did not change selectivity.' },
    { level: 'production', question: 'Why should you avoid SELECT * in application queries?', answer: 'It fetches columns you do not need, increasing I/O and network transfer, prevents index-only scans, and can break code when columns are added; list the columns the code uses.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sargable', task: 'Rewrite non-sargable predicates and compare plans.', expected: 'SCAN becomes SEARCH.' },
    { level: 'intermediate', title: 'Keyset', task: 'Replace OFFSET pagination with keyset pagination.', expected: 'Deep pages stay fast.' },
    { level: 'advanced', title: 'N+1', task: 'Replace a per-item query loop with one join.', expected: 'Round trips drop to one.' },
  ],
  quiz: [
    { question: 'Which predicate can use an index on score?', options: ['score + 1 > 8', 'score > 7', 'ABS(score) > 7'], answer: 1, explanation: 'The column must be bare.' },
    { question: 'What does keyset pagination need?', options: ['OFFSET', 'A unique, ordered key to continue from', 'A temporary table'], answer: 1, explanation: 'It continues after the last row.' },
    { question: 'What fixes the N+1 pattern?', options: ['More connections', 'A join or batched query', 'A longer timeout'], answer: 1, explanation: 'One query replaces many.' },
  ],
  diagrams: [],
};
