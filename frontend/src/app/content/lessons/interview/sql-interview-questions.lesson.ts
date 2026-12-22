import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'sql-interview-questions',
  title: 'SQL Interview Questions',
  level: 'intermediate',
  minutes: 100,
  summary: 'SQL interview question bank: joins and their differences, GROUP BY with HAVING, subqueries, second-highest salary, window functions such as ROW_NUMBER, RANK and DENSE_RANK, finding and removing duplicates, indexes, normalisation, transactions and isolation levels.',

  definition: [
    'This bank covers the SQL questions asked in service-company tests and product-company rounds alike: writing queries on the spot, explaining why a query is slow, and reasoning about transactions and data integrity.',
  ],
  why: [
    'Almost every back-end interview includes a live SQL exercise, and most production bugs in data-heavy apps come from wrong joins, missing indexes or missing constraints; interviewers check that you write correct queries and also understand how the database runs them.',
  ],
  internals: [
    'Query building blocks: logical processing order is FROM and JOIN, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, then LIMIT; this order explains why WHERE cannot use SELECT aliases and why aggregates are filtered with HAVING.',
    'Window functions: ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD and aggregate OVER (PARTITION BY ... ORDER BY ...) calculate per-row values across related rows without collapsing them, solving top-N per group, running totals and comparisons with previous rows.',
    'Integrity and performance: primary keys, foreign keys, unique and check constraints protect data; B-tree indexes speed up lookups and sorts; transactions provide atomicity and isolation; EXPLAIN shows whether a query uses an index or scans the table.',
  ],
  syntax: [
    {
      title: 'Logical query processing order',
      level: 'beginner',
      language: 'sql',
      code: `SELECT   dept, COUNT(*) AS headcount       -- 5. choose and compute columns
FROM     employees e                       -- 1. pick the tables
JOIN     departments d ON d.id = e.dept_id --    and join them
WHERE    e.active = 1                      -- 2. filter rows
GROUP BY dept                              -- 3. form groups
HAVING   COUNT(*) > 5                      -- 4. filter groups
ORDER BY headcount DESC                    -- 6. sort (aliases are visible here)
LIMIT    10;                               -- 7. keep the first rows`,
    },
  ],
  examples: [
    {
      title: 'Inner join, left join and the anti-join',
      level: 'beginner',
      language: 'sql',
      filename: 'joins.sql',
      code: `-- SQLite 3.53 output; the SQL is standard and runs unchanged on MySQL 8 and PostgreSQL 16
CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE enrollments (student_id INTEGER NOT NULL REFERENCES students(id), course TEXT NOT NULL);
INSERT INTO students VALUES (1, 'Asha'), (2, 'Ravi'), (3, 'Meera');
INSERT INTO enrollments VALUES (1, 'Angular'), (1, 'Java'), (2, 'Java');

-- INNER JOIN keeps only students who have at least one enrollment
SELECT s.name, e.course FROM students s JOIN enrollments e ON e.student_id = s.id ORDER BY s.name, e.course;

-- LEFT JOIN keeps every student; course is NULL where nothing matched
SELECT s.name, e.course FROM students s LEFT JOIN enrollments e ON e.student_id = s.id ORDER BY s.name, e.course;

-- Anti-join: students with no enrollment at all
SELECT s.name FROM students s LEFT JOIN enrollments e ON e.student_id = s.id WHERE e.student_id IS NULL;

-- COUNT(column) ignores NULLs, so students without enrollments get 0 instead of 1
SELECT s.name, COUNT(e.course) AS courses FROM students s LEFT JOIN enrollments e ON e.student_id = s.id GROUP BY s.id, s.name ORDER BY courses DESC, s.name;`,
      output: `name  course
----  -------
Asha  Angular
Asha  Java
Ravi  Java

name   course
-----  -------
Asha   Angular
Asha   Java
Meera  NULL
Ravi   Java

name
-----
Meera

name   courses
-----  -------
Asha   2
Ravi   1
Meera  0`,
      steps: [
        'Paste into the sqlite3 shell, DB Browser for SQLite or any MySQL or PostgreSQL client.',
        'Meera disappears from the INNER JOIN but appears with NULL in the LEFT JOIN; filtering for that NULL gives the classic "customers without orders" query.',
        'COUNT(*) would count Meera\'s NULL row as 1, while COUNT(e.course) counts only matched rows, a detail interviewers often test.',
      ],
    },
    {
      title: 'Second-highest salary and top N per group',
      level: 'intermediate',
      language: 'sql',
      filename: 'ranking.sql',
      code: `-- SQLite 3.25+ (window functions); the same syntax works on MySQL 8 and PostgreSQL
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, dept TEXT NOT NULL, salary INTEGER NOT NULL);
INSERT INTO employees VALUES (1, 'Asha', 'Engineering', 150000), (2, 'Ravi', 'Engineering', 120000), (3, 'Meera', 'Engineering', 150000), (4, 'Kiran', 'Engineering', 90000), (5, 'Divya', 'Sales', 80000), (6, 'Arjun', 'Sales', 95000), (7, 'Neha', 'Sales', 70000);

-- Second-highest distinct salary with a subquery
SELECT MAX(salary) AS second_highest FROM employees WHERE salary < (SELECT MAX(salary) FROM employees);

-- How the three ranking functions treat a tie
SELECT name, salary,
       ROW_NUMBER() OVER (ORDER BY salary DESC, name) AS row_num,
       RANK()       OVER (ORDER BY salary DESC)       AS rnk,
       DENSE_RANK() OVER (ORDER BY salary DESC)       AS dense
FROM employees WHERE dept = 'Engineering' ORDER BY salary DESC, name;

-- Top 2 salary levels in every department
SELECT dept, name, salary FROM (
  SELECT dept, name, salary, DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS r FROM employees
) WHERE r <= 2 ORDER BY dept, salary DESC, name;

-- Compare each salary with the department average without collapsing rows
SELECT name, dept, salary, CAST(AVG(salary) OVER (PARTITION BY dept) AS INTEGER) AS dept_avg FROM employees ORDER BY dept, salary DESC, name;`,
      output: `second_highest
--------------
120000

name   salary  row_num  rnk  dense
-----  ------  -------  ---  -----
Asha   150000  1        1    1
Meera  150000  2        1    1
Ravi   120000  3        3    2
Kiran  90000   4        4    3

dept         name   salary
-----------  -----  ------
Engineering  Asha   150000
Engineering  Meera  150000
Engineering  Ravi   120000
Sales        Arjun  95000
Sales        Divya  80000

name   dept         salary  dept_avg
-----  -----------  ------  --------
Asha   Engineering  150000  127500
Meera  Engineering  150000  127500
Ravi   Engineering  120000  127500
Kiran  Engineering  90000   127500
Arjun  Sales        95000   81666
Divya  Sales        80000   81666
Neha   Sales        70000   81666`,
      steps: [
        'Run in sqlite3 (3.25 or later), MySQL 8 or PostgreSQL; MySQL 5.7 has no window functions, so the subquery form is the fallback there.',
        'With two people on 150000, RANK skips to 3 after the tie while DENSE_RANK continues with 2, so "second-highest salary level" needs DENSE_RANK; ROW_NUMBER needs a tie-breaker column to be deterministic.',
        'PARTITION BY restarts the ranking for each department, which is the standard answer to "top N per group" questions.',
      ],
    },
    {
      title: 'Finding duplicates, removing them and preventing them',
      level: 'advanced',
      language: 'sql',
      filename: 'duplicates.sql',
      code: `-- SQLite 3.9+ (indexes on expressions); MySQL 8.0.13+ needs CREATE UNIQUE INDEX ... ((lower(email)))
CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL, created_at TEXT NOT NULL);
INSERT INTO users VALUES (1, 'asha@example.com', '2026-01-01'), (2, 'Asha@Example.com', '2026-01-03'), (3, 'ravi@example.com', '2026-01-02'), (4, 'ravi@example.com', '2026-01-04'), (5, 'meera@example.com', '2026-01-05');

-- 1. Find duplicate emails, ignoring letter case
SELECT lower(email) AS email, COUNT(*) AS copies, MIN(id) AS keep_id FROM users GROUP BY lower(email) HAVING COUNT(*) > 1 ORDER BY email;

-- 2. Delete every copy except the oldest row per email
DELETE FROM users WHERE id NOT IN (SELECT MIN(id) FROM users GROUP BY lower(email));
SELECT 'rows deleted' AS step, changes() AS n;

-- 3. Prevent new duplicates with a unique index on the normalised value
CREATE UNIQUE INDEX ux_users_email ON users (lower(email));
INSERT INTO users VALUES (6, 'RAVI@example.com', '2026-01-06');
SELECT id, email FROM users ORDER BY id;

-- 4. Confirm that lookups by lower(email) use the new index
EXPLAIN QUERY PLAN SELECT id FROM users WHERE lower(email) = 'ravi@example.com';`,
      output: `email             copies  keep_id
----------------  ------  -------
asha@example.com  2       1
ravi@example.com  2       3

step          n
------------  -
rows deleted  2

Error: UNIQUE constraint failed: index 'ux_users_email'

id  email
--  -----------------
1   asha@example.com
3   ravi@example.com
5   meera@example.com

id  parent  notused  detail
--  ------  -------  --------------------------------------------------
3   0       39       SEARCH users USING INDEX ux_users_email (<expr>=?)`,
      steps: [
        'Output is from SQLite 3.53; the id and notused columns of EXPLAIN QUERY PLAN vary between versions, the detail column is what matters. On a real database, back up first and run steps 1 to 3 inside a transaction during a quiet period.',
        'GROUP BY with HAVING COUNT(*) > 1 is the standard duplicate finder; normalising with lower() catches duplicates that differ only by case.',
        'The unique index makes the database reject the sixth insert, so the rule holds even if two application servers insert at the same moment; EXPLAIN QUERY PLAN shows SEARCH using the index instead of SCAN.',
      ],
    },
  ],
  lineByLine: [
    { code: 'SELECT dept, COUNT(*) FROM employees GROUP BY dept HAVING COUNT(*) > 5;', note: 'HAVING filters groups after aggregation, while WHERE filters rows before it' },
    { code: 'SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC LIMIT 20;', note: 'a query that a composite index on (customer_id, created_at) serves without sorting' },
    { code: 'LAG(amount) OVER (PARTITION BY account_id ORDER BY created_at)', note: 'the previous row\'s value, used for month-over-month change' },
  ],
  realWorld: [
    'At TUC, SQL is used with MySQL and PostgreSQL in the Java Full Stack path and in Spring Data JPA projects; examples here run in SQLite so you can reproduce the output anywhere, and the SQL is standard unless a step says otherwise.',
  ],
  mistakes: [
    { mistake: 'Writing WHERE column = NULL', fix: 'Use IS NULL or IS NOT NULL; any comparison with NULL is unknown, so the row never matches.' },
    { mistake: 'Filtering the right-hand table of a LEFT JOIN in the WHERE clause', fix: 'Move the condition into the ON clause, otherwise the LEFT JOIN silently becomes an INNER JOIN.' },
    { mistake: 'Wrapping an indexed column in a function such as WHERE YEAR(created_at) = 2026', fix: 'Use a range like created_at >= \'2026-01-01\' AND created_at < \'2027-01-01\' so the index can still be used.' },
  ],
  bestPractices: [
    'Write the join condition and the filter separately and check NULL handling.',
    'Use window functions for ranking and running totals instead of correlated subqueries.',
    'Enforce rules with constraints, not only in application code.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between INNER JOIN, LEFT JOIN and FULL OUTER JOIN?', answer: 'INNER returns only matching pairs, LEFT returns every row of the left table with NULLs where the right has no match, and FULL OUTER keeps unmatched rows from both sides.' },
    { level: 'beginner', question: 'What is the difference between WHERE and HAVING?', answer: 'WHERE removes individual rows before grouping and cannot use aggregates; HAVING runs after GROUP BY and filters whole groups using aggregates such as COUNT or SUM.' },
    { level: 'intermediate', question: 'How do you find the second-highest salary?', answer: 'Take MAX(salary) where salary is below the overall MAX, or rank salaries with DENSE_RANK in a subquery and select rank 2, which also handles ties and generalises to the Nth highest.' },
    { level: 'intermediate', question: 'What is the difference between ROW_NUMBER, RANK and DENSE_RANK?', answer: 'On ties ROW_NUMBER still gives unique numbers, RANK gives equal ranks and then skips numbers, and DENSE_RANK gives equal ranks without gaps.' },
    { level: 'advanced', question: 'What is an index and what does it cost?', answer: 'A sorted structure, usually a B-tree, that lets the database find rows without scanning the table; it speeds reads but uses storage and slows inserts, updates and deletes that must maintain it.' },
    { level: 'scenario', question: 'What is normalisation?', answer: 'Organising tables so each fact is stored once, removing repeating groups (1NF), partial dependencies on a composite key (2NF) and dependencies between non-key columns (3NF), which prevents update anomalies.' },
    { level: 'production', question: 'A report query became slow after the table grew to ten million rows. How do you approach it?', answer: 'Run EXPLAIN to see scans and sorts, add or adjust indexes that match the WHERE and ORDER BY columns, select only needed columns, and consider summary tables for heavy aggregation.' },
    { level: 'advanced', question: 'What are the ACID properties?', answer: 'Atomicity means all or nothing, consistency means constraints hold after each transaction, isolation means concurrent transactions do not see partial work, and durability means committed data survives crashes.' },
    { level: 'advanced', question: 'Explain the main transaction isolation levels.', answer: 'Read uncommitted allows dirty reads, read committed prevents them, repeatable read also keeps rows read stable, and serializable makes concurrent transactions behave as if run one after another.' },
    { level: 'scenario', question: 'Two users book the last seat at the same moment. How do you prevent overbooking in SQL?', answer: 'Use one conditional update such as UPDATE seats SET booked_by = ? WHERE id = ? AND booked_by IS NULL and check the affected row count, or lock the row with SELECT ... FOR UPDATE inside a transaction.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Query drill', task: 'Solve twenty queries on an employees, departments and projects schema covering joins, grouping, subqueries and window functions.', expected: 'Every query returns the expected result set, checked against a provided answer table.' },
    { level: 'intermediate', title: 'Index tuning', task: 'Load one million rows into PostgreSQL or MySQL, time three slow queries, add indexes and compare EXPLAIN output.', expected: 'Each query improves measurably and the write-up explains which index each plan uses.' },
    { level: 'advanced', title: 'Data cleanup script', task: 'Write a migration that merges duplicate customers, updates their orders to the surviving id and adds a unique constraint.', expected: 'The script runs in one transaction and a rerun changes nothing.' },
  ],
  quiz: [
    { question: 'Which query lists customers who have never placed an order?', options: ['LEFT JOIN orders and keep rows where the order id IS NULL', 'INNER JOIN orders and keep rows where the order id IS NULL', 'GROUP BY customer HAVING COUNT(*) = 0 without a join', 'SELECT DISTINCT customer FROM orders'], answer: 0, explanation: 'The LEFT JOIN anti-join keeps unmatched customers and the NULL check selects exactly them.' },
    { question: 'Salaries are 150, 150 and 120. What DENSE_RANK does 120 receive when ordered by salary descending?', options: ['3', '2', '1', 'NULL'], answer: 1, explanation: 'DENSE_RANK gives both 150 values rank 1 and continues with 2 without leaving a gap.' },
    { question: 'Why can a WHERE clause not use an alias defined in SELECT?', options: ['Aliases are only allowed in views', 'WHERE is evaluated before SELECT in logical processing order', 'Aliases must be quoted', 'WHERE only accepts constants'], answer: 1, explanation: 'The SELECT list is computed after filtering, so its aliases do not exist yet in WHERE.' },
  ],
  diagrams: [],
};
