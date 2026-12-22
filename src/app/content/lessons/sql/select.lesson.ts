import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'select',
  title: 'SELECT',
  level: 'beginner',
  minutes: 16,
  summary: 'Reading data with SELECT: choosing columns, filtering with WHERE and its operators, sorting with ORDER BY, removing duplicates with DISTINCT, paging with LIMIT and OFFSET or keyset pagination, and the three-valued logic that makes NULL comparisons surprising.',

  definition: [
    'SELECT retrieves rows from one or more tables: FROM names the source, WHERE keeps rows whose condition is true, the select list picks and computes columns, DISTINCT removes duplicate result rows, ORDER BY sorts, and LIMIT/OFFSET (or FETCH FIRST) restricts how many rows come back.',
  ],
  why: [
    'Every screen in an application, from a course list to a learner dashboard, is backed by a SELECT; knowing how filters, sorting, NULLs and paging really behave prevents missing rows, duplicated pages and slow queries.',
  ],
  internals: [
    'Logical order: FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT; this is why a column alias defined in SELECT can be used in ORDER BY but not in WHERE.',
    'Operators: =, <>, <, >, BETWEEN (inclusive), IN (list), LIKE with % and _ wildcards (ILIKE in PostgreSQL for case-insensitive), AND, OR and NOT; use parentheses when mixing AND and OR.',
    'NULL: any comparison with NULL is unknown rather than true or false, so WHERE city = NULL and WHERE city <> \'Pune\' both skip NULL cities; use IS NULL, IS NOT NULL or COALESCE.',
    'Sorting: ORDER BY accepts several columns with ASC or DESC; NULLs sort last in ascending order in PostgreSQL and first in MySQL and SQLite unless NULLS FIRST or NULLS LAST is given.',
    'Paging: LIMIT n OFFSET m is simple but reads and discards m rows and shifts when rows are inserted; keyset pagination (WHERE (score, id) < (last_score, last_id)) stays fast and stable.',
  ],
  syntax: [
    {
      title: 'SELECT clause order',
      level: 'beginner',
      language: 'sql',
      code: `SELECT DISTINCT level, category          -- columns or expressions
FROM courses                             -- source table(s)
WHERE minutes >= 60 AND category IS NOT NULL
ORDER BY level ASC, category DESC NULLS LAST
LIMIT 10 OFFSET 20;                      -- standard: OFFSET 20 ROWS FETCH FIRST 10 ROWS ONLY`,
    },
  ],
  examples: [
    {
      title: 'Filtering, sorting and DISTINCT',
      level: 'beginner',
      language: 'sql',
      filename: 'select-basics.sql',
      code: `CREATE TABLE courses (
  id INTEGER PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  level VARCHAR(20) NOT NULL,
  minutes INTEGER NOT NULL,
  category VARCHAR(30)
);
INSERT INTO courses (id, title, level, minutes, category) VALUES
  (1, 'HTML Basics', 'beginner', 90, 'frontend'),
  (2, 'CSS Layout', 'beginner', 120, 'frontend'),
  (3, 'Angular Signals', 'advanced', 150, 'frontend'),
  (4, 'SQL Joins', 'intermediate', 110, 'data'),
  (5, 'Spring Security', 'advanced', 200, 'backend'),
  (6, 'SQL Window Functions', 'advanced', 130, 'data'),
  (7, 'Git Essentials', 'beginner', 60, NULL);

SELECT title, minutes
FROM courses
WHERE level = 'advanced' AND minutes BETWEEN 120 AND 180
ORDER BY minutes DESC;

SELECT title FROM courses WHERE title LIKE 'SQL%' ORDER BY title;

SELECT DISTINCT level FROM courses ORDER BY level;

SELECT id, title, minutes / 60 AS whole_hours, minutes % 60 AS extra_minutes
FROM courses WHERE level IN ('beginner') ORDER BY minutes;`,
      output: `title                 minutes
--------------------  -------
Angular Signals       150
SQL Window Functions  130

title
--------------------
SQL Joins
SQL Window Functions

level
------------
advanced
beginner
intermediate

id  title           whole_hours  extra_minutes
--  --------------  -----------  -------------
7   Git Essentials  1            0
1   HTML Basics     1            30
2   CSS Layout      2            0`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53, and psql prints the same rows. LIKE is case-sensitive in PostgreSQL and case-insensitive for ASCII in SQLite and in MySQL\'s default collations, so write the pattern in the stored case.',
        'BETWEEN includes both ends. Spring Security (200 minutes) is advanced but outside the range, so only two rows match.',
        'DISTINCT removes duplicate result rows, which is why seven courses produce three levels. Expressions such as minutes / 60 compute new columns; with two integers it is integer division in PostgreSQL and SQLite, but MySQL\'s / returns a decimal (use DIV there).',
      ],
    },
    {
      title: 'NULL and three-valued logic',
      level: 'intermediate',
      language: 'sql',
      filename: 'null-logic.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(50) NOT NULL, city VARCHAR(50));
INSERT INTO learners (id, name, city) VALUES (1, 'Asha', 'Pune'), (2, 'Ravi', 'Mumbai'), (3, 'Meera', NULL), (4, 'Kiran', 'Pune');

SELECT COUNT(*) AS equals_null FROM learners WHERE city = NULL;
SELECT COUNT(*) AS not_pune FROM learners WHERE city <> 'Pune';
SELECT COUNT(*) AS not_pune_or_unknown FROM learners WHERE city <> 'Pune' OR city IS NULL;
SELECT COUNT(*) AS not_in_list FROM learners WHERE id NOT IN (SELECT 1 UNION ALL SELECT NULL);

SELECT name, COALESCE(city, 'Unknown') AS city
FROM learners
ORDER BY city IS NULL, city, name;`,
      output: `equals_null
-----------
0

not_pune
--------
1

not_pune_or_unknown
-------------------
2

not_in_list
-----------
0

name   city
-----  -------
Ravi   Mumbai
Asha   Pune
Kiran  Pune
Meera  Unknown`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. In PostgreSQL and MySQL the same counts come back.',
        'city = NULL is never true, so it matches nothing. city <> \'Pune\' gives unknown for Meera, so she is excluded as well: only Ravi is counted. Add OR city IS NULL to include unknown values.',
        'NOT IN with a list containing NULL returns no rows at all, because "id <> NULL" is unknown for every id. This is the classic NOT IN bug; prefer NOT EXISTS. The final query sorts NULL cities last explicitly, which works the same in all three databases.',
      ],
    },
    {
      title: 'Keyset pagination versus OFFSET',
      level: 'advanced',
      language: 'sql',
      filename: 'keyset-paging.sql',
      code: `CREATE TABLE courses (id INTEGER PRIMARY KEY, title VARCHAR(60) NOT NULL, enrolled INTEGER NOT NULL);
INSERT INTO courses (id, title, enrolled) VALUES
  (1, 'HTML', 950), (2, 'CSS', 870), (3, 'JavaScript', 1200), (4, 'TypeScript', 870),
  (5, 'Angular', 640), (6, 'Node.js', 870), (7, 'SQL', 1100), (8, 'Docker', 400);
CREATE INDEX courses_popularity_idx ON courses (enrolled DESC, id DESC);

-- Page 1: most popular first, id breaks ties so the order is total
SELECT id, title, enrolled FROM courses ORDER BY enrolled DESC, id DESC LIMIT 3;

-- A new course is inserted while the user reads page 1
INSERT INTO courses (id, title, enrolled) VALUES (9, 'Kubernetes', 990);

-- OFFSET page 2 now repeats a course the user already saw
SELECT id, title, enrolled FROM courses ORDER BY enrolled DESC, id DESC LIMIT 3 OFFSET 3;

-- Keyset page 2 continues after the last row shown (enrolled 950, id 1)
SELECT id, title, enrolled FROM courses
WHERE enrolled < 950 OR (enrolled = 950 AND id < 1)
ORDER BY enrolled DESC, id DESC LIMIT 3;`,
      output: `id  title       enrolled
--  ----------  --------
3   JavaScript  1200
7   SQL         1100
1   HTML        950

id  title       enrolled
--  ----------  --------
1   HTML        950
6   Node.js     870
4   TypeScript  870

id  title       enrolled
--  ----------  --------
6   Node.js     870
4   TypeScript  870
2   CSS         870`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL and SQLite also accept the row-value form WHERE (enrolled, id) < (950, 1), which is shorter and can use the index directly.',
        'Three courses have 870 enrollments, so without id in ORDER BY their order would be undefined and pages could repeat or skip them.',
        'After Kubernetes is inserted, OFFSET 3 shifts and shows HTML a second time. The keyset query asks for rows after the last one shown, so it is not affected by inserts and, with the index, never reads the earlier pages.',
      ],
    },
  ],
  lineByLine: [
    { code: 'WHERE level = \'advanced\' AND minutes BETWEEN 120 AND 180', note: 'BETWEEN includes both ends.' },
    { code: 'WHERE city <> \'Pune\' OR city IS NULL', note: 'NULLs must be handled explicitly.' },
    { code: 'ORDER BY enrolled DESC, id DESC', note: 'A unique tie-breaker makes the order total.' },
  ],
  realWorld: [
    'TUC\'s course catalog lists published courses filtered by level and searched by title, sorted by popularity with id as a tie-breaker, and pages with a keyset cursor so infinite scroll never repeats a course.',
  ],
  mistakes: [
    { mistake: 'Writing WHERE column = NULL.', fix: 'Use IS NULL.' },
    { mistake: 'Paging with ORDER BY on a non-unique column.', fix: 'Add the primary key as a tie-breaker.' },
    { mistake: 'Using SELECT * in application queries.', fix: 'List the columns the code needs.' },
  ],
  bestPractices: [
    'Select only the columns you need.',
    'Always add a unique tie-breaker to ORDER BY when paging.',
    'Test filters with NULL data.',
  ],
  interview: [
    { level: 'beginner', question: 'In what logical order are the clauses of a SELECT evaluated?', answer: 'FROM and joins first, then WHERE, GROUP BY, HAVING, the SELECT list, DISTINCT, ORDER BY and finally LIMIT, which explains why aliases work in ORDER BY but not in WHERE.' },
    { level: 'beginner', question: 'Why does WHERE city <> \'Pune\' not return rows where city is NULL?', answer: 'Comparing NULL with anything yields unknown, and WHERE keeps only rows where the condition is true, so unknown rows are dropped; add OR city IS NULL to include them.' },
    { level: 'intermediate', question: 'What is the danger of NOT IN with a subquery?', answer: 'If the subquery returns any NULL, every NOT IN comparison becomes unknown and the query returns no rows; NOT EXISTS handles NULLs as expected and is the safer choice.' },
    { level: 'intermediate', question: 'What does DISTINCT do and what does it cost?', answer: 'It removes duplicate rows from the result by sorting or hashing all selected columns, which costs memory and time; needing it often signals a join that multiplies rows unexpectedly.' },
    { level: 'advanced', question: 'Why is OFFSET pagination slow and unstable on large tables?', answer: 'The database must produce and discard every skipped row, so deep pages get slower, and inserts or deletes between requests shift rows so users see duplicates or miss items.' },
    { level: 'scenario', question: 'A learner says page two of search results repeats items from page one. What do you check?', answer: 'Whether ORDER BY is total; ties on a non-unique column such as score have no defined order, so add the primary key as a final sort column, or switch to keyset pagination.' },
    { level: 'production', question: 'Why avoid SELECT * in production code?', answer: 'It fetches unneeded columns, defeats covering indexes, changes behaviour silently when columns are added, and can expose sensitive fields such as password hashes to the application layer.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Filter', task: 'Write queries that filter courses by level, length and title pattern.', expected: 'Results match the conditions.' },
    { level: 'intermediate', title: 'NULLs', task: 'Count rows with NULL-aware conditions and compare with naive ones.', expected: 'Differences are explained.' },
    { level: 'advanced', title: 'Paging', task: 'Implement keyset pagination for a popularity-sorted list.', expected: 'Inserts do not repeat items.' },
  ],
  quiz: [
    { question: 'What does WHERE city = NULL return?', options: ['Rows with NULL city', 'No rows', 'All rows'], answer: 1, explanation: 'Comparisons with NULL are unknown; use IS NULL.' },
    { question: 'Which keyword removes duplicate result rows?', options: ['UNIQUE', 'DISTINCT', 'GROUP ONLY'], answer: 1, explanation: 'DISTINCT compares all selected columns.' },
    { question: 'Why add id to ORDER BY when paging?', options: ['To make sorting faster', 'To make the order deterministic', 'To hide duplicates'], answer: 1, explanation: 'Ties otherwise have no defined order.' },
  ],
  diagrams: [],
};
