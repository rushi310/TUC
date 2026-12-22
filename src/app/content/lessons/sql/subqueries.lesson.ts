import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'subqueries',
  title: 'Subqueries',
  level: 'intermediate',
  minutes: 16,
  summary: 'Queries inside queries: scalar subqueries that return one value, row and table subqueries used in FROM, correlated subqueries that run per outer row, EXISTS versus IN and the NOT IN NULL trap, and when a join or a window function is the better tool.',

  definition: [
    'A subquery is a SELECT nested inside another statement; it can return a single value (scalar), a single row, or a whole table, and a correlated subquery refers to columns of the outer query so it is logically evaluated once for each outer row.',
  ],
  why: [
    'Subqueries let you express "above average", "has at least one" or "has none" questions directly; knowing how EXISTS, IN and correlated subqueries behave, especially with NULLs, avoids wrong answers and lets the planner run them efficiently.',
  ],
  internals: [
    'Scalar subqueries return exactly one value and can appear wherever a value can, such as WHERE score > (SELECT AVG(score) FROM ...); more than one row is an error, no rows gives NULL.',
    'Table subqueries (derived tables) appear in FROM and must have an alias; they are often clearer as CTEs.',
    'Correlated subqueries reference the outer row, such as each learner\'s own best score; modern planners often turn them into joins, but some forms still run per row.',
    'EXISTS returns true as soon as one matching row is found and is unaffected by NULLs; IN compares against a list; NOT IN returns nothing if the list contains a NULL, so prefer NOT EXISTS.',
    'Many subqueries can be rewritten as joins (semi-joins and anti-joins) or window functions; choose the clearest form, then check the plan with EXPLAIN.',
  ],
  syntax: [
    {
      title: 'Subquery forms',
      level: 'beginner',
      language: 'sql',
      code: `SELECT title FROM courses WHERE minutes > (SELECT AVG(minutes) FROM courses);   -- scalar
SELECT * FROM (SELECT learner, COUNT(*) AS n FROM attempts GROUP BY learner) t; -- derived table
SELECT name FROM learners l
WHERE EXISTS (SELECT 1 FROM attempts a WHERE a.learner_id = l.id);              -- correlated EXISTS
SELECT name FROM learners WHERE id IN (SELECT learner_id FROM attempts);         -- IN list`,
    },
  ],
  examples: [
    {
      title: 'Scalar subqueries and IN',
      level: 'beginner',
      language: 'sql',
      filename: 'scalar-in.sql',
      code: `CREATE TABLE courses (id INTEGER PRIMARY KEY, title VARCHAR(30) NOT NULL, minutes INTEGER NOT NULL, category VARCHAR(20) NOT NULL);
CREATE TABLE enrollments (learner VARCHAR(20) NOT NULL, course_id INTEGER NOT NULL);
INSERT INTO courses (id, title, minutes, category) VALUES
  (1, 'HTML', 90, 'frontend'), (2, 'Angular', 150, 'frontend'), (3, 'SQL', 110, 'data'),
  (4, 'Spring Boot', 200, 'backend'), (5, 'Docker', 80, 'devops');
INSERT INTO enrollments (learner, course_id) VALUES ('asha', 2), ('asha', 3), ('ravi', 3), ('meera', 4);

-- Courses longer than the average course (the average is 126)
SELECT title, minutes FROM courses
WHERE minutes > (SELECT AVG(minutes) FROM courses)
ORDER BY minutes;

-- Courses that have at least one enrollment
SELECT title FROM courses WHERE id IN (SELECT course_id FROM enrollments) ORDER BY id;

-- A scalar subquery as a column
SELECT title, minutes, minutes - (SELECT MIN(minutes) FROM courses) AS above_shortest
FROM courses ORDER BY id;`,
      output: `title        minutes
-----------  -------
Angular      150
Spring Boot  200

title
-----------
Angular
SQL
Spring Boot

title        minutes  above_shortest
-----------  -------  --------------
HTML         90       10
Angular      150      70
SQL          110      30
Spring Boot  200      120
Docker       80       0`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'The scalar subquery is computed once and compared with every row. If it returned more than one row, PostgreSQL would fail with: more than one row returned by a subquery used as an expression.',
        'IN treats the subquery as a list of values; SQL appears in it twice but is returned once, because IN only tests membership and never duplicates outer rows the way a join can.',
      ],
    },
    {
      title: 'Correlated subqueries, EXISTS and NOT EXISTS',
      level: 'intermediate',
      language: 'sql',
      filename: 'exists.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(20) NOT NULL);
CREATE TABLE attempts (id INTEGER PRIMARY KEY, learner_id INTEGER, quiz VARCHAR(20) NOT NULL, score INTEGER NOT NULL);
INSERT INTO learners (id, name) VALUES (1, 'Asha'), (2, 'Ravi'), (3, 'Meera'), (4, 'Kiran');
INSERT INTO attempts (id, learner_id, quiz, score) VALUES
  (1, 1, 'joins', 6), (2, 1, 'joins', 9), (3, 2, 'joins', 7), (4, 3, 'ctes', 4), (5, NULL, 'joins', 5);

-- Each learner's best joins score (correlated: refers to l.id)
SELECT l.name,
       (SELECT MAX(a.score) FROM attempts a WHERE a.learner_id = l.id AND a.quiz = 'joins') AS best_joins
FROM learners l ORDER BY l.id;

-- Learners who attempted any quiz
SELECT name FROM learners l
WHERE EXISTS (SELECT 1 FROM attempts a WHERE a.learner_id = l.id)
ORDER BY id;

-- Learners who never attempted: NOT IN fails because of the NULL learner_id
SELECT COUNT(*) AS not_in_result FROM learners WHERE id NOT IN (SELECT learner_id FROM attempts);
SELECT name AS never_attempted FROM learners l
WHERE NOT EXISTS (SELECT 1 FROM attempts a WHERE a.learner_id = l.id);`,
      output: `name   best_joins
-----  ----------
Asha   9
Ravi   7
Meera  NULL
Kiran  NULL

name
-----
Asha
Ravi
Meera

not_in_result
-------------
0

never_attempted
---------------
Kiran`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. The NULL learner_id stands for an anonymous practice attempt.',
        'The correlated subquery runs conceptually once per learner; Meera and Kiran have no joins attempts, so MAX over no rows gives NULL.',
        'NOT IN returns 0 rows because the subquery contains a NULL, making every comparison unknown. NOT EXISTS correctly finds Kiran. EXISTS stops at the first matching row, which is why SELECT 1 is the convention.',
      ],
    },
    {
      title: 'Latest row per group: subquery, join and window function',
      level: 'advanced',
      language: 'sql',
      filename: 'latest-per-group.sql',
      code: `CREATE TABLE attempts (id INTEGER PRIMARY KEY, learner VARCHAR(20) NOT NULL, score INTEGER NOT NULL, taken_at VARCHAR(16) NOT NULL);
INSERT INTO attempts (id, learner, score, taken_at) VALUES
  (1, 'asha', 6, '2026-03-01 10:00'), (2, 'asha', 9, '2026-03-04 18:30'), (3, 'ravi', 7, '2026-03-02 09:15'),
  (4, 'ravi', 5, '2026-03-06 20:00'), (5, 'meera', 8, '2026-03-03 11:45');
CREATE INDEX attempts_learner_taken_idx ON attempts (learner, taken_at);

-- 1. Correlated subquery
SELECT learner, score, taken_at FROM attempts a
WHERE taken_at = (SELECT MAX(taken_at) FROM attempts b WHERE b.learner = a.learner)
ORDER BY learner;

-- 2. Join to a grouped derived table
SELECT a.learner, a.score, a.taken_at
FROM attempts a
JOIN (SELECT learner, MAX(taken_at) AS latest FROM attempts GROUP BY learner) m
  ON m.learner = a.learner AND m.latest = a.taken_at
ORDER BY a.learner;

-- 3. Window function
SELECT learner, score, taken_at FROM (
  SELECT learner, score, taken_at, ROW_NUMBER() OVER (PARTITION BY learner ORDER BY taken_at DESC, id DESC) AS rn
  FROM attempts
) ranked
WHERE rn = 1
ORDER BY learner;`,
      output: `learner  score  taken_at
-------  -----  ----------------
asha     9      2026-03-04 18:30
meera    8      2026-03-03 11:45
ravi     5      2026-03-06 20:00

learner  score  taken_at
-------  -----  ----------------
asha     9      2026-03-04 18:30
meera    8      2026-03-03 11:45
ravi     5      2026-03-06 20:00

learner  score  taken_at
-------  -----  ----------------
asha     9      2026-03-04 18:30
meera    8      2026-03-03 11:45
ravi     5      2026-03-06 20:00`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL also offers SELECT DISTINCT ON (learner) ... ORDER BY learner, taken_at DESC as a fourth form.',
        'All three give the same answer here. The first two return two rows for a learner whose two latest attempts share a timestamp, while ROW_NUMBER with id as a tie-breaker always returns exactly one.',
        'The derived table in form 2 must have an alias (m). With the (learner, taken_at) index, the correlated form can look up each maximum directly; compare plans with EXPLAIN on realistic data before choosing.',
      ],
    },
  ],
  lineByLine: [
    { code: 'WHERE minutes > (SELECT AVG(minutes) FROM courses)', note: 'A scalar subquery yields one value.' },
    { code: 'WHERE NOT EXISTS (SELECT 1 FROM attempts a WHERE a.learner_id = l.id)', note: 'A NULL-safe anti-join.' },
    { code: 'ROW_NUMBER() OVER (PARTITION BY learner ORDER BY taken_at DESC, id DESC)', note: 'Exactly one latest row per group.' },
  ],
  realWorld: [
    'TUC finds learners who are inactive (NOT EXISTS any activity in 14 days), lessons scored above the platform average, and each learner\'s latest quiz attempt with correlated subqueries.',
  ],
  mistakes: [
    { mistake: 'Using NOT IN with a nullable subquery column.', fix: 'Use NOT EXISTS.' },
    { mistake: 'A scalar subquery that can return several rows.', fix: 'Aggregate or add a unique condition.' },
    { mistake: 'Forgetting the alias on a derived table.', fix: 'Every subquery in FROM needs a name.' },
  ],
  bestPractices: [
    'Prefer EXISTS and NOT EXISTS for presence checks.',
    'Make sure scalar subqueries return one row.',
    'Compare subquery and join plans with EXPLAIN.',
  ],
  interview: [
    { level: 'beginner', question: 'What kinds of subqueries are there?', answer: 'Scalar subqueries return one value, row subqueries return one row, table subqueries return a set used in FROM or with IN, and correlated subqueries reference the outer query\'s current row.' },
    { level: 'beginner', question: 'What is a correlated subquery?', answer: 'A subquery that uses columns from the outer query, so its result depends on each outer row, such as a learner\'s own maximum score; planners may run it per row or decorrelate it into a join.' },
    { level: 'intermediate', question: 'When is EXISTS preferable to IN?', answer: 'EXISTS stops at the first match, expresses presence checks directly and is not affected by NULLs, while IN builds a value list; for NOT conditions NOT EXISTS is the safe choice.' },
    { level: 'intermediate', question: 'Why does NOT IN sometimes return no rows at all?', answer: 'If the subquery yields a NULL, each test becomes value <> NULL, which is unknown, so no outer row can pass; filter NULLs out or use NOT EXISTS.' },
    { level: 'advanced', question: 'How do you fetch the latest row per group?', answer: 'Compare with a correlated MAX subquery, join to a grouped derived table, or rank with ROW_NUMBER over a partition and keep rank one, which also resolves ties deterministically.' },
    { level: 'scenario', question: 'A query using a correlated subquery takes minutes on a large table. What do you try?', answer: 'Read its EXPLAIN plan, add an index matching the correlation columns, or rewrite it as a join to a pre-aggregated derived table or a window function so the table is read once.' },
    { level: 'production', question: 'Can a subquery be replaced by a join?', answer: 'Often yes: IN and EXISTS become semi-joins and NOT EXISTS an anti-join, but a plain join can duplicate outer rows when there are several matches, so use DISTINCT or keep the subquery.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Above average', task: 'List courses longer than average with a scalar subquery.', expected: 'Only longer courses appear.' },
    { level: 'intermediate', title: 'Anti-join', task: 'Find learners who never attempted a quiz using NOT EXISTS.', expected: 'NULL rows do not break the query.' },
    { level: 'advanced', title: 'Latest', task: 'Fetch each learner\'s latest attempt in three ways.', expected: 'All forms agree.' },
  ],
  quiz: [
    { question: 'What does NOT IN return when the subquery contains NULL?', options: ['All rows', 'No rows', 'Only NULL rows'], answer: 1, explanation: 'Comparisons with NULL are unknown.' },
    { question: 'What must a subquery in FROM have?', options: ['An index', 'An alias', 'A GROUP BY'], answer: 1, explanation: 'Derived tables must be named.' },
    { question: 'What makes a subquery correlated?', options: ['It uses GROUP BY', 'It references a column of the outer query', 'It returns one value'], answer: 1, explanation: 'It depends on the outer row.' },
  ],
  diagrams: [],
};
