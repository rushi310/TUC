import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'aggregate-functions',
  title: 'Aggregate Functions',
  level: 'beginner',
  minutes: 16,
  summary: 'Summarising data: COUNT, SUM, AVG, MIN and MAX, how they treat NULL, grouping rows with GROUP BY, filtering groups with HAVING versus filtering rows with WHERE, conditional aggregation with CASE or FILTER, and totals with ROLLUP.',

  definition: [
    'Aggregate functions collapse many rows into one value per group: COUNT counts rows or non-null values, SUM and AVG add and average numbers, MIN and MAX find extremes; GROUP BY defines the groups and HAVING filters them after aggregation.',
  ],
  why: [
    'Dashboards, reports and leaderboards are aggregates; computing them in SQL is faster and more accurate than fetching every row into the application, but NULL handling, integer averages and WHERE versus HAVING mistakes quietly produce wrong numbers.',
  ],
  internals: [
    'COUNT(*) counts rows, COUNT(col) counts non-null values, COUNT(DISTINCT col) counts different values; SUM, AVG, MIN and MAX ignore NULLs, and SUM of no rows is NULL, so wrap it in COALESCE.',
    'GROUP BY: every selected column must be grouped or aggregated (PostgreSQL allows columns functionally dependent on a grouped primary key); each distinct combination of grouping values produces one output row.',
    'WHERE filters rows before grouping and cannot use aggregates; HAVING filters groups after aggregation, such as HAVING COUNT(*) >= 3.',
    'Conditional aggregation counts subsets in one pass: SUM(CASE WHEN passed THEN 1 ELSE 0 END), or in PostgreSQL COUNT(*) FILTER (WHERE passed).',
    'Averages of integers are integers in some databases (SQL Server; PostgreSQL returns numeric), so cast or multiply by 1.0 when you need decimals and round with ROUND(x, 1).',
  ],
  syntax: [
    {
      title: 'Aggregate query shape',
      level: 'beginner',
      language: 'sql',
      code: `SELECT quiz,
       COUNT(*)                     AS attempts,
       COUNT(*) FILTER (WHERE score >= 6) AS passed,   -- PostgreSQL
       ROUND(AVG(score), 1)         AS avg_score
FROM quiz_attempts
WHERE taken_on >= DATE '2026-03-01'   -- filters rows
GROUP BY quiz
HAVING COUNT(*) >= 3                  -- filters groups
ORDER BY avg_score DESC;`,
    },
  ],
  examples: [
    {
      title: 'COUNT, SUM, AVG and NULL',
      level: 'beginner',
      language: 'sql',
      filename: 'aggregates.sql',
      code: `CREATE TABLE quiz_attempts (id INTEGER PRIMARY KEY, learner VARCHAR(20) NOT NULL, quiz VARCHAR(20) NOT NULL, score INTEGER);
INSERT INTO quiz_attempts (id, learner, quiz, score) VALUES
  (1, 'asha', 'joins', 8), (2, 'ravi', 'joins', 5), (3, 'meera', 'joins', NULL),
  (4, 'asha', 'ctes', 9), (5, 'asha', 'joins', 10), (6, 'kiran', 'ctes', 6);

SELECT COUNT(*) AS attempts,
       COUNT(score) AS graded,
       COUNT(DISTINCT learner) AS learners,
       SUM(score) AS total,
       ROUND(AVG(score), 1) AS average,
       MIN(score) AS lowest,
       MAX(score) AS highest
FROM quiz_attempts;

SELECT SUM(score) AS raw_sum, COALESCE(SUM(score), 0) AS safe_sum
FROM quiz_attempts WHERE quiz = 'indexes';`,
      output: `attempts  graded  learners  total  average  lowest  highest
--------  ------  --------  -----  -------  ------  -------
6         5       4         38     7.6      5       10

raw_sum  safe_sum
-------  --------
NULL     0`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. In PostgreSQL the empty raw_sum is shown as a blank cell rather than NULL.',
        'Six attempts exist but only five have a score: COUNT(score) and AVG skip the NULL, so the average is 38 / 5 = 7.6, not 38 / 6. Decide whether an ungraded attempt should count as zero and use COALESCE(score, 0) if so.',
        'With no matching rows SUM returns NULL, not 0, which breaks arithmetic and JSON consumers; COALESCE turns it into 0.',
      ],
    },
    {
      title: 'GROUP BY, WHERE and HAVING',
      level: 'intermediate',
      language: 'sql',
      filename: 'group-having.sql',
      code: `CREATE TABLE quiz_attempts (id INTEGER PRIMARY KEY, learner VARCHAR(20) NOT NULL, quiz VARCHAR(20) NOT NULL, score INTEGER NOT NULL, taken_on DATE NOT NULL);
INSERT INTO quiz_attempts (id, learner, quiz, score, taken_on) VALUES
  (1, 'asha', 'joins', 8, '2026-03-01'), (2, 'ravi', 'joins', 5, '2026-03-02'), (3, 'meera', 'joins', 9, '2026-03-02'),
  (4, 'kiran', 'joins', 4, '2026-03-05'), (5, 'asha', 'ctes', 9, '2026-03-03'), (6, 'ravi', 'ctes', 7, '2026-03-04'),
  (7, 'asha', 'indexes', 6, '2026-03-06'), (8, 'meera', 'indexes', 8, '2026-03-07'), (9, 'kiran', 'indexes', 3, '2026-03-07'),
  (10, 'ravi', 'indexes', 5, '2026-02-20');

SELECT quiz,
       COUNT(*) AS attempts,
       SUM(CASE WHEN score >= 6 THEN 1 ELSE 0 END) AS passed,
       ROUND(100.0 * SUM(CASE WHEN score >= 6 THEN 1 ELSE 0 END) / COUNT(*), 1) AS pass_rate,
       ROUND(AVG(score), 1) AS avg_score
FROM quiz_attempts
WHERE taken_on >= '2026-03-01'
GROUP BY quiz
HAVING COUNT(*) >= 3
ORDER BY pass_rate DESC;`,
      output: `quiz     attempts  passed  pass_rate  avg_score
-------  --------  ------  ---------  ---------
indexes  3         2       66.7       5.7
joins    4         2       50.0       6.5`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. In PostgreSQL you can write COUNT(*) FILTER (WHERE score >= 6) instead of the SUM(CASE ...) form.',
        'WHERE removes Ravi\'s February attempt before grouping, so indexes has three March attempts. HAVING then drops ctes, which has only two; a WHERE cannot do that because the count does not exist until rows are grouped.',
        'Multiplying by 100.0 forces decimal division. With integers only, the indexes rate would be 100 * 2 / 3 = 66 instead of 66.7, and 2 / 3 * 100 would be 0.',
      ],
    },
    {
      title: 'Totals with ROLLUP and a GROUP BY trap',
      level: 'advanced',
      language: 'sql',
      filename: 'rollup.sql',
      code: `CREATE TABLE payments (id INTEGER PRIMARY KEY, course VARCHAR(20) NOT NULL, month VARCHAR(7) NOT NULL, amount_paise INTEGER NOT NULL);
INSERT INTO payments VALUES
  (1, 'SQL', '2026-01', 49900), (2, 'SQL', '2026-01', 49900), (3, 'Java', '2026-01', 79900),
  (4, 'SQL', '2026-02', 49900), (5, 'Java', '2026-02', 79900), (6, 'Java', '2026-02', 79900);

-- PostgreSQL and MySQL 8: subtotal per month and a grand total
SELECT month, course, SUM(amount_paise) / 100 AS rupees
FROM payments
GROUP BY ROLLUP (month, course)
ORDER BY month NULLS LAST, course NULLS LAST;

-- Invalid in PostgreSQL: course is neither grouped nor aggregated
SELECT month, course, SUM(amount_paise) FROM payments GROUP BY month;`,
      output: `  month  | course | rupees
---------+--------+--------
 2026-01 | Java   |    799
 2026-01 | SQL    |    998
 2026-01 |        |   1797
 2026-02 | Java   |   1598
 2026-02 | SQL    |    499
 2026-02 |        |   2097
         |        |   3894
(7 rows)

ERROR:  column "payments.course" must appear in the GROUP BY clause or be used in an aggregate function
LINE 1: SELECT month, course, SUM(amount_paise) FROM payments GROUP ...
                      ^`,
      steps: [
        'PostgreSQL 16; the psql output is illustrative. MySQL 8 writes GROUP BY month, course WITH ROLLUP and does not support NULLS LAST; SQLite has no ROLLUP, so you would UNION ALL the grouped queries instead.',
        'ROLLUP adds a subtotal row per month, with course shown empty (NULL), and one grand total row; in PostgreSQL GROUPING(course) tells subtotal NULLs apart from real NULL values.',
        'The second query is rejected because each month has several courses and the database cannot pick one. MySQL without ONLY_FULL_GROUP_BY and SQLite silently return an arbitrary course, which is a source of subtle reporting bugs.',
      ],
    },
  ],
  lineByLine: [
    { code: 'COUNT(score) AS graded', note: 'Counts non-null values only.' },
    { code: 'HAVING COUNT(*) >= 3', note: 'Filters groups after aggregation.' },
    { code: 'COALESCE(SUM(score), 0)', note: 'SUM of no rows is NULL.' },
  ],
  realWorld: [
    'TUC\'s mentor dashboard shows attempts, pass rate and average score per quiz, only for quizzes with at least three attempts, and a grand total row computed with ROLLUP.',
  ],
  mistakes: [
    { mistake: 'Using WHERE COUNT(*) > 1.', fix: 'Aggregates belong in HAVING.' },
    { mistake: 'Averaging with NULLs and expecting them as zero.', fix: 'Decide and use COALESCE explicitly.' },
    { mistake: 'Selecting ungrouped columns.', fix: 'Group or aggregate every selected column.' },
  ],
  bestPractices: [
    'Use COUNT(*) for rows and COUNT(col) for values.',
    'Filter rows in WHERE and groups in HAVING.',
    'Wrap SUM in COALESCE when no rows may match.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between COUNT(*), COUNT(col) and COUNT(DISTINCT col)?', answer: 'COUNT(*) counts all rows in the group, COUNT(col) counts rows where col is not NULL, and COUNT(DISTINCT col) counts different non-null values, so they diverge whenever NULLs or duplicates exist.' },
    { level: 'beginner', question: 'With aggregate functions, when do you filter with WHERE and when with HAVING?', answer: 'WHERE filters individual rows before grouping and cannot reference aggregates; HAVING filters whole groups after aggregation, so conditions such as at least three attempts belong in HAVING.' },
    { level: 'intermediate', question: 'How do aggregate functions treat NULL?', answer: 'SUM, AVG, MIN, MAX and COUNT(col) skip NULL values, AVG divides by the number of non-null values, and SUM over zero rows returns NULL rather than zero.' },
    { level: 'intermediate', question: 'Why must selected columns be grouped or aggregated?', answer: 'Each output row represents a whole group, so a non-grouped column could have several values; PostgreSQL rejects the query, while permissive modes pick an arbitrary value and produce misleading reports.' },
    { level: 'advanced', question: 'How do you count several conditions in one pass?', answer: 'Use conditional aggregation, such as SUM(CASE WHEN score >= 6 THEN 1 ELSE 0 END) or PostgreSQL\'s COUNT(*) FILTER (WHERE ...), which reads the table once instead of running a query per condition.' },
    { level: 'scenario', question: 'A dashboard shows an average score of 7 while the expected value is 7.6. What could cause it?', answer: 'Integer division or an integer average, as in SQL Server, or rounding too early; cast to numeric or multiply by 1.0 before dividing and round only the final result.' },
    { level: 'production', question: 'What does GROUP BY ROLLUP produce?', answer: 'Normal grouped rows plus subtotal rows for each prefix of the grouping columns and a grand total, with NULL in the rolled-up columns, which GROUPING() distinguishes from real NULL values.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Summary', task: 'Compute count, sum, average, min and max for quiz scores.', expected: 'NULL handling is explained.' },
    { level: 'intermediate', title: 'Groups', task: 'Report pass rates per quiz with WHERE and HAVING.', expected: 'Small groups are excluded.' },
    { level: 'advanced', title: 'Totals', task: 'Produce monthly revenue with subtotals.', expected: 'Totals add up.' },
  ],
  quiz: [
    { question: 'Which clause filters groups after aggregation?', options: ['WHERE', 'HAVING', 'ORDER BY'], answer: 1, explanation: 'HAVING sees aggregate results.' },
    { question: 'What does AVG do with NULL values?', options: ['Treats them as zero', 'Ignores them', 'Fails'], answer: 1, explanation: 'Only non-null values are averaged.' },
    { question: 'What does SUM return when no rows match?', options: ['0', 'NULL', 'An error'], answer: 1, explanation: 'Use COALESCE to get zero.' },
  ],
  diagrams: [],
};
