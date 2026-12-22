import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'relational-databases',
  title: 'Relational Databases',
  level: 'beginner',
  minutes: 14,
  summary: 'What a relational database is and how it organises data: tables of rows and columns, relational database systems such as PostgreSQL, MySQL, SQL Server and SQLite, and the four groups of SQL statements (DDL, DML, DCL and TCL) that define, change, secure and commit data.',

  definition: [
    'A relational database stores data in tables (relations) made of rows and typed columns, links tables through key values, and is queried with SQL, a declarative language in which you describe the result you want and the database management system (RDBMS) decides how to compute it.',
  ],
  why: [
    'Almost every business system, including user accounts, orders, payments and course progress, keeps its core data in a relational database, and the backend frameworks in this course (JDBC, JPA, Spring Data, Express drivers) all sit on top of SQL.',
  ],
  internals: [
    'Structure: a table has a fixed set of named, typed columns; each row is one record; a primary key identifies each row, and foreign keys store references to rows in other tables instead of copying their data.',
    'RDBMS: PostgreSQL and MySQL are the most common open-source servers, SQL Server and Oracle are common commercial ones, and SQLite is an embedded database stored in a single file; all speak SQL with dialect differences.',
    'Sublanguages: DDL (CREATE, ALTER, DROP) defines structure, DML (SELECT, INSERT, UPDATE, DELETE) reads and changes data, DCL (GRANT, REVOKE) controls permissions, and TCL (BEGIN, COMMIT, ROLLBACK) groups changes into transactions.',
    'Declarative queries: SQL states what rows are wanted; the query planner chooses indexes, join algorithms and order, which is why the same query can become fast after adding an index without changing its text.',
    'Guarantees: relational databases enforce constraints and run changes inside ACID transactions, so invalid or half-finished data is rejected instead of silently stored.',
  ],
  syntax: [
    {
      title: 'SQL statement groups',
      level: 'beginner',
      language: 'sql',
      code: `-- DDL: define structure
CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT NOT NULL);
-- DML: read and change data
INSERT INTO notes (id, body) VALUES (1, 'Joins combine tables');
SELECT body FROM notes WHERE id = 1;
-- DCL: permissions (PostgreSQL, MySQL, SQL Server)
GRANT SELECT, INSERT ON notes TO tuc_app;
-- TCL: transactions
BEGIN;
UPDATE notes SET body = 'Joins combine rows from tables' WHERE id = 1;
COMMIT;`,
    },
  ],
  examples: [
    {
      title: 'Tables, rows and a first query',
      level: 'beginner',
      language: 'sql',
      filename: 'first-table.sql',
      code: `CREATE TABLE learners (
  id INTEGER PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  city VARCHAR(60),
  joined_on DATE NOT NULL
);

INSERT INTO learners (id, name, city, joined_on) VALUES
  (1, 'Asha', 'Pune', '2026-01-05'),
  (2, 'Ravi', 'Mumbai', '2026-01-09'),
  (3, 'Meera', NULL, '2026-02-01');

SELECT id, name, city, joined_on FROM learners ORDER BY id;

SELECT name FROM learners WHERE city = 'Pune';`,
      output: `id  name   city    joined_on
--  -----  ------  ----------
1   Asha   Pune    2026-01-05
2   Ravi   Mumbai  2026-01-09
3   Meera  NULL    2026-02-01

name
----
Asha`,
      steps: [
        'Run the script in psql (PostgreSQL 16 or later), the mysql client or sqlite3. The output shown was produced by running it in SQLite 3.53; psql prints the same rows with a slightly different table border.',
        'CREATE TABLE fixes the columns and their types; every INSERTed row must provide a value for each NOT NULL column. Meera\'s city is NULL, which means unknown, not an empty string.',
        'The second query returns a set of rows that match a condition. Without ORDER BY a database may return rows in any order, so always sort when order matters.',
      ],
    },
    {
      title: 'DDL, DML and TCL in one script',
      level: 'intermediate',
      language: 'sql',
      filename: 'sublanguages.sql',
      code: `CREATE TABLE courses (id INTEGER PRIMARY KEY, title VARCHAR(100) NOT NULL);  -- DDL
INSERT INTO courses (id, title) VALUES (1, 'SQL Basics');                     -- DML

BEGIN;                                                                        -- TCL
INSERT INTO courses (id, title) VALUES (2, 'Spring Boot');
SELECT COUNT(*) AS courses_inside_transaction FROM courses;
ROLLBACK;

SELECT COUNT(*) AS courses_after_rollback FROM courses;

ALTER TABLE courses ADD COLUMN level VARCHAR(20) DEFAULT 'beginner';          -- DDL again
SELECT id, title, level FROM courses;`,
      output: `courses_inside_transaction
--------------------------
2

courses_after_rollback
----------------------
1

id  title       level
--  ----------  --------
1   SQL Basics  beginner`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. In MySQL use START TRANSACTION or BEGIN with the InnoDB engine.',
        'Inside the transaction the second course is visible to this session, but ROLLBACK discards it, so the count afterwards is back to one. Without BEGIN, each statement commits on its own (autocommit).',
        'ALTER TABLE changes the structure of a table that already has data; the existing row receives the column\'s DEFAULT. DCL statements such as GRANT are shown in the syntax block because SQLite has no users or permissions.',
      ],
    },
    {
      title: 'Asking a question across related tables',
      level: 'advanced',
      language: 'sql',
      filename: 'across-tables.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(100) NOT NULL);
CREATE TABLE lesson_completions (
  learner_id INTEGER NOT NULL REFERENCES learners (id),
  lesson_id VARCHAR(60) NOT NULL,
  completed_on DATE NOT NULL,
  PRIMARY KEY (learner_id, lesson_id)
);

INSERT INTO learners (id, name) VALUES (1, 'Asha'), (2, 'Ravi'), (3, 'Meera');
INSERT INTO lesson_completions (learner_id, lesson_id, completed_on) VALUES
  (1, 'select', '2026-03-02'), (1, 'joins', '2026-03-04'), (1, 'ctes', '2026-03-09'),
  (2, 'select', '2026-03-03'),
  (3, 'select', '2026-03-01'), (3, 'joins', '2026-03-05');

-- Which learners completed at least two lessons, and when did they last study?
SELECT l.name, COUNT(*) AS lessons_done, MAX(c.completed_on) AS last_studied
FROM learners l
JOIN lesson_completions c ON c.learner_id = l.id
GROUP BY l.id, l.name
HAVING COUNT(*) >= 2
ORDER BY lessons_done DESC, l.name;

-- The database refuses a completion for a learner who does not exist
INSERT INTO lesson_completions (learner_id, lesson_id, completed_on) VALUES (99, 'joins', '2026-03-10');`,
      output: `name   lessons_done  last_studied
-----  ------------  ------------
Asha   3             2026-03-09
Meera  2             2026-03-05

Error: FOREIGN KEY constraint failed`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53 with foreign keys enabled (PRAGMA foreign_keys = ON, which SQLite needs and PostgreSQL does not). PostgreSQL reports the last error as: insert or update on table "lesson_completions" violates foreign key constraint.',
        'One declarative statement joins, groups, filters and sorts; you never write the loop. The database chooses how to execute it, for example by using the primary key index on lesson_completions.',
        'The foreign key turns a data rule ("completions belong to real learners") into something the database enforces for every application that writes to it, not just for well-behaved code.',
      ],
    },
  ],
  lineByLine: [
    { code: 'CREATE TABLE learners ( ... );', note: 'DDL that defines columns and their types.' },
    { code: 'SELECT name FROM learners WHERE city = \'Pune\';', note: 'A declarative query that returns a set of rows.' },
    { code: 'ROLLBACK;', note: 'Undoes every change made since BEGIN.' },
  ],
  realWorld: [
    'TUC\'s learning data maps naturally onto tables: learners, courses, lessons, enrollments and lesson completions, linked by keys so that one query can answer "which learners finished the SQL course this month?".',
  ],
  mistakes: [
    { mistake: 'Relying on the order rows come back in.', fix: 'Add ORDER BY whenever order matters.' },
    { mistake: 'Copying related data into every row.', fix: 'Store a key and join to the related table.' },
    { mistake: 'Enforcing rules only in application code.', fix: 'Add constraints so the database rejects bad data.' },
  ],
  bestPractices: [
    'Think in sets of rows, not loops.',
    'Let the database enforce rules with constraints.',
    'Learn standard SQL first, then your dialect\'s extras.',
  ],
  interview: [
    { level: 'beginner', question: 'What makes a database relational?', answer: 'Data lives in tables of typed columns and rows, relationships are expressed by storing key values that refer to rows in other tables, and SQL queries combine tables declaratively.' },
    { level: 'beginner', question: 'What are DDL, DML, DCL and TCL?', answer: 'DDL defines structure with CREATE, ALTER and DROP; DML reads and changes rows with SELECT, INSERT, UPDATE and DELETE; DCL grants and revokes permissions; TCL controls transactions with BEGIN, COMMIT and ROLLBACK.' },
    { level: 'intermediate', question: 'What does it mean that SQL is declarative?', answer: 'A query describes the rows you want rather than the steps to find them, and the database\'s planner picks indexes, join methods and ordering, so performance can change without rewriting the query.' },
    { level: 'intermediate', question: 'What does NULL mean in a relational table?', answer: 'NULL marks a missing or unknown value; it is not zero or an empty string, comparisons with it yield unknown, and you test for it with IS NULL or IS NOT NULL.' },
    { level: 'advanced', question: 'How do PostgreSQL, MySQL and SQLite differ in practice?', answer: 'PostgreSQL and MySQL are client-server systems for multi-user applications with rich types and replication; SQLite is an embedded single-file engine ideal for tests, mobile and local tools, with looser typing.' },
    { level: 'scenario', question: 'A teammate wants to store all course data as JSON blobs in one table. How do you respond?', answer: 'Ask how the data will be queried and validated; relational tables with keys and constraints suit structured, related data that is filtered and joined, while JSON columns can hold optional, rarely queried attributes.' },
    { level: 'production', question: 'Why let the database enforce rules that the application already checks?', answer: 'Several services, scripts and admin tools write to the same database, and application checks can race; constraints are enforced atomically for every writer, so invalid rows can never be stored.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Model', task: 'Create learners and courses tables and insert sample rows.', expected: 'Queries return the expected rows.' },
    { level: 'intermediate', title: 'Transactions', task: 'Insert inside BEGIN and ROLLBACK and confirm nothing changed.', expected: 'Counts match before and after.' },
    { level: 'advanced', title: 'Question', task: 'Write one query that answers a question across two tables.', expected: 'No application loop is needed.' },
  ],
  quiz: [
    { question: 'Which statement group does GRANT belong to?', options: ['DDL', 'DML', 'DCL', 'TCL'], answer: 2, explanation: 'GRANT and REVOKE control permissions.' },
    { question: 'What does ROLLBACK do?', options: ['Deletes the table', 'Undoes changes since the transaction began', 'Restores a backup'], answer: 1, explanation: 'It discards uncommitted work.' },
    { question: 'What does NULL represent?', options: ['Zero', 'An empty string', 'A missing or unknown value'], answer: 2, explanation: 'NULL is the absence of a known value.' },
  ],
  diagrams: [],
};
