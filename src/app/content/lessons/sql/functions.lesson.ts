import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'functions',
  title: 'SQL Functions',
  level: 'intermediate',
  minutes: 15,
  summary: 'Built-in and user-defined functions: string, numeric, date and NULL-handling functions that work across engines, CASE expressions, writing scalar SQL and PL/pgSQL functions, set-returning (table) functions, and volatility labels that tell the planner what a function may do.',

  definition: [
    'SQL functions take arguments and return a value used inside expressions; every engine ships built-in functions for text, numbers, dates and NULLs, and PostgreSQL lets you write your own scalar or table functions in SQL or PL/pgSQL that can be called from SELECT, WHERE and indexes.',
  ],
  why: [
    'Functions keep data cleaning and calculations in the query instead of looping in application code; knowing which built-ins are portable avoids lock-in, and correctly labelled user-defined functions can be inlined, indexed and safely parallelised.',
  ],
  internals: [
    'Portable built-ins: UPPER, LOWER, TRIM, LENGTH (CHAR_LENGTH in PostgreSQL and MySQL), SUBSTR or SUBSTRING, REPLACE, ROUND, ABS, COALESCE, NULLIF, CAST and CASE; date functions differ the most between engines.',
    'NULL handling: COALESCE returns the first non-NULL argument; NULLIF(a, b) returns NULL when a equals b, often used to avoid division by zero.',
    'User-defined scalar functions: CREATE FUNCTION name(args) RETURNS type LANGUAGE sql AS $$ ... $$; simple SQL functions can be inlined by the planner.',
    'Table functions return a set of rows (RETURNS TABLE (...) or SETOF type) and are used in FROM like a parameterised view.',
    'Volatility: IMMUTABLE (same output for same input forever, allowed in indexes), STABLE (same within one statement, such as now()), VOLATILE (default, may change every call, such as random()); mislabelling breaks indexes or results.',
  ],
  syntax: [
    {
      title: 'Function syntax',
      level: 'beginner',
      language: 'sql',
      code: `SELECT COALESCE(nickname, name), NULLIF(attempts, 0), ROUND(score, 1),
       LOWER(TRIM(email)), CASE WHEN score >= 7 THEN 'pass' ELSE 'fail' END;

CREATE FUNCTION f(x integer) RETURNS integer
LANGUAGE sql IMMUTABLE AS $$ SELECT x * 2 $$;          -- scalar

CREATE FUNCTION g(p integer) RETURNS TABLE (a int, b text)
LANGUAGE sql STABLE AS $$ SELECT ... $$;               -- table function, used in FROM`,
    },
  ],
  examples: [
    {
      title: 'Portable built-in functions',
      level: 'beginner',
      language: 'sql',
      filename: 'builtins.sql',
      code: `CREATE TABLE signups (id INTEGER PRIMARY KEY, email VARCHAR(60), display_name VARCHAR(40), attempts INTEGER, passed INTEGER);
INSERT INTO signups (id, email, display_name, attempts, passed) VALUES
  (1, '  Asha@Example.COM ', 'asha k', 4, 3),
  (2, 'ravi@example.com', NULL, 0, 0),
  (3, 'MEERA@example.com', 'meera', 5, 5);

SELECT id,
       LOWER(TRIM(email)) AS email,
       COALESCE(UPPER(SUBSTR(display_name, 1, 1)) || SUBSTR(display_name, 2), '(no name)') AS name,
       LENGTH(TRIM(email)) AS email_len,
       REPLACE(LOWER(TRIM(email)), '@example.com', '') AS handle,
       ROUND(100.0 * passed / NULLIF(attempts, 0), 1) AS pass_pct,
       CASE WHEN attempts = 0 THEN 'new'
            WHEN passed = attempts THEN 'perfect'
            ELSE 'learning' END AS badge
FROM signups
ORDER BY id;`,
      output: `id  email              name       email_len  handle  pass_pct  badge
--  -----------------  ---------  ---------  ------  --------  --------
1   asha@example.com   Asha k     16         asha    75.0      learning
2   ravi@example.com   (no name)  16         ravi    NULL      new
3   meera@example.com  Meera      17         meera   100.0     perfect`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. In PostgreSQL and MySQL, SUBSTRING and CHAR_LENGTH are the standard spellings; SUBSTR and LENGTH also work there for this text.',
        'TRIM and LOWER normalise the messy email before comparing or storing it. COALESCE replaces the missing display name with a fallback, because UPPER of NULL is still NULL.',
        'NULLIF(attempts, 0) turns the zero into NULL, so Ravi\'s pass rate is NULL instead of a division-by-zero error, and 100.0 forces decimal division before ROUND.',
      ],
    },
    {
      title: 'User-defined scalar and table functions',
      level: 'intermediate',
      language: 'sql',
      filename: 'udf.sql',
      code: `CREATE FUNCTION normalize_email(raw text)
RETURNS text
LANGUAGE sql
IMMUTABLE
RETURNS NULL ON NULL INPUT
AS $$ SELECT lower(trim(raw)) $$;

CREATE UNIQUE INDEX learners_email_norm_idx ON learners (normalize_email(email));

CREATE FUNCTION learner_activity(p_learner integer, p_days integer DEFAULT 7)
RETURNS TABLE (day date, minutes integer)
LANGUAGE sql
STABLE
AS $$
  SELECT studied_on, sum(minutes)::integer
  FROM study_sessions
  WHERE learner_id = p_learner AND studied_on > current_date - p_days
  GROUP BY studied_on
  ORDER BY studied_on
$$;

SELECT normalize_email('  Asha@Example.COM ');
SELECT * FROM learner_activity(1, 3);`,
      output: `CREATE FUNCTION
CREATE INDEX
CREATE FUNCTION
  normalize_email
------------------
 asha@example.com
(1 row)

    day     | minutes
------------+---------
 2026-03-05 |      20
 2026-03-06 |      50
 2026-03-07 |      40
(3 rows)`,
      steps: [
        'Illustrative psql output for PostgreSQL 16, assuming the current date is 2026-03-07 and study_sessions holds those minutes.',
        'normalize_email is IMMUTABLE, so it may be used in an index; the unique index then rejects Asha@Example.com and asha@example.com as duplicates. RETURNS NULL ON NULL INPUT skips the call for NULL emails.',
        'learner_activity is STABLE because it reads current_date and tables; it returns rows, so it is used in FROM like a parameterised view. Marking it IMMUTABLE would be wrong and could cache stale results.',
      ],
    },
    {
      title: 'Volatility, inlining and set-returning pitfalls',
      level: 'advanced',
      language: 'sql',
      filename: 'volatility.sql',
      code: `-- A wrongly labelled function: depends on a table but claims IMMUTABLE
CREATE FUNCTION course_title(p_id integer) RETURNS text
LANGUAGE sql IMMUTABLE
AS $$ SELECT title FROM courses WHERE id = p_id $$;

-- Correct label
CREATE OR REPLACE FUNCTION course_title(p_id integer) RETURNS text
LANGUAGE sql STABLE
AS $$ SELECT title FROM courses WHERE id = p_id $$;

-- Inspect labels
SELECT proname, provolatile FROM pg_proc WHERE proname IN ('course_title', 'normalize_email', 'random', 'now') ORDER BY proname;

-- A per-row function call hides an N+1 inside one statement
EXPLAIN (COSTS OFF)
SELECT e.learner_id, course_title(e.course_id) FROM enrollments e;`,
      output: `CREATE FUNCTION
CREATE FUNCTION
     proname     | provolatile
-----------------+-------------
 course_title    | s
 normalize_email | i
 now             | s
 random          | v
(4 rows)

       QUERY PLAN
--------------------------
 Seq Scan on enrollments e
(1 row)`,
      steps: [
        'Illustrative psql output for PostgreSQL 16. provolatile is i for IMMUTABLE, s for STABLE and v for VOLATILE.',
        'IMMUTABLE promises the result never changes for the same input, so PostgreSQL may evaluate it once at planning time or store it in an index; a function that reads a table breaks that promise when titles change, giving stale results without any error.',
        'The plan hides the cost: course_title runs its own query once per enrollment, an N+1 inside the database. A JOIN to courses is set-based and usually much faster; SQL functions can sometimes be inlined, but only simple ones.',
      ],
    },
  ],
  lineByLine: [
    { code: 'ROUND(100.0 * passed / NULLIF(attempts, 0), 1)', note: 'Safe percentage without division by zero.' },
    { code: 'CREATE UNIQUE INDEX ... ON learners (normalize_email(email))', note: 'Indexes need IMMUTABLE functions.' },
    { code: 'RETURNS TABLE (day date, minutes integer)', note: 'A table function used in FROM.' },
  ],
  realWorld: [
    'TUC normalises emails with LOWER(TRIM(email)) in a unique expression index, computes pass rates with NULLIF to avoid division by zero, and exposes a learner_activity(learner_id) table function to the reporting role.',
  ],
  mistakes: [
    { mistake: 'Labelling a table-reading function IMMUTABLE.', fix: 'Use STABLE.' },
    { mistake: 'Calling a lookup function once per row.', fix: 'Join instead.' },
    { mistake: 'Relying on engine-specific date functions everywhere.', fix: 'Isolate them or document the engine.' },
  ],
  bestPractices: [
    'Prefer portable built-ins where possible.',
    'Label function volatility honestly.',
    'Use NULLIF to guard divisions.',
  ],
  interview: [
    { level: 'beginner', question: 'What does COALESCE do?', answer: 'It returns the first argument that is not NULL, commonly used to supply defaults such as a fallback display name or to turn NULL sums into zero.' },
    { level: 'beginner', question: 'What is NULLIF used for?', answer: 'NULLIF(a, b) returns NULL when a equals b and a otherwise, most often to turn a zero divisor into NULL so a division returns NULL instead of failing.' },
    { level: 'intermediate', question: 'What is the difference between scalar and table functions?', answer: 'A scalar function returns one value per call and is used in expressions, while a table function returns a set of rows and is placed in FROM like a parameterised view.' },
    { level: 'intermediate', question: 'What do IMMUTABLE, STABLE and VOLATILE mean in PostgreSQL?', answer: 'They promise how a result may change: IMMUTABLE never for the same arguments, STABLE not within one statement, and VOLATILE at any call; the planner relies on these labels for indexing and optimisation.' },
    { level: 'advanced', question: 'Why can only IMMUTABLE functions be used in an index?', answer: 'An index stores computed results, so if the function could return something different later, stored entries would no longer match fresh computations and lookups would silently miss rows.' },
    { level: 'scenario', question: 'A report calls a lookup function for every row and is slow. What would you change?', answer: 'Replace the per-row function call with a join or a set-based subquery, because each call runs its own query, creating an N+1 pattern inside a single statement.' },
    { level: 'production', question: 'How portable are SQL built-in functions?', answer: 'String, numeric and NULL functions such as UPPER, ROUND and COALESCE are widely shared, but date arithmetic, string aggregation and regex functions differ between PostgreSQL, MySQL and SQLite.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Clean data', task: 'Normalise emails and names with built-in functions.', expected: 'Output is consistent.' },
    { level: 'intermediate', title: 'Table function', task: 'Write a function returning recent activity rows.', expected: 'It works in FROM.' },
    { level: 'advanced', title: 'Volatility', task: 'Fix a mislabelled function and check pg_proc.', expected: 'Labels match behaviour.' },
  ],
  quiz: [
    { question: 'Which function avoids division by zero?', options: ['COALESCE', 'NULLIF', 'ROUND'], answer: 1, explanation: 'It turns the divisor 0 into NULL.' },
    { question: 'Which volatility allows use in an index?', options: ['VOLATILE', 'STABLE', 'IMMUTABLE'], answer: 2, explanation: 'Indexed results must never change.' },
    { question: 'Where is a table function used?', options: ['In ORDER BY', 'In FROM', 'In GRANT'], answer: 1, explanation: 'It returns rows like a table.' },
  ],
  diagrams: [],
};
