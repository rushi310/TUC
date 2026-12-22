import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'ctes',
  title: 'CTEs',
  level: 'intermediate',
  minutes: 16,
  summary: 'Common table expressions: naming intermediate results with WITH to make long queries readable, chaining several CTEs, recursive CTEs that walk hierarchies and graphs such as course prerequisites, generating series, cycle protection, and how PostgreSQL decides whether to materialise a CTE.',

  definition: [
    'A common table expression (CTE) is a named, temporary result defined with WITH name AS (SELECT ...) at the start of a statement and usable like a table in the rest of it; a recursive CTE refers to itself to repeatedly expand rows until no new rows appear.',
  ],
  why: [
    'Real reports have several steps (filter, aggregate, rank, join); CTEs turn a nested, unreadable query into a readable pipeline, and recursive CTEs are the standard way to query trees and graphs such as categories, org charts and prerequisite chains.',
  ],
  internals: [
    'Syntax: WITH a AS (...), b AS (SELECT ... FROM a) SELECT ... FROM b; each CTE can use the ones before it, and the scope ends with the statement.',
    'Recursive CTEs: WITH RECURSIVE name AS (anchor query UNION ALL recursive query that joins to name); the anchor gives the starting rows and each iteration adds rows built from the previous iteration.',
    'Termination: recursion stops when an iteration produces no rows; on cyclic data use UNION instead of UNION ALL, track a path to detect cycles, add a depth limit, or use PostgreSQL 14\'s CYCLE clause.',
    'Materialisation: since PostgreSQL 12, CTEs referenced once are inlined into the main query unless you write AS MATERIALIZED; MySQL 8 and SQLite also support CTEs and recursion.',
    'Data-modifying CTEs in PostgreSQL (WITH moved AS (DELETE ... RETURNING *) INSERT INTO archive SELECT * FROM moved) move rows atomically in one statement.',
  ],
  syntax: [
    {
      title: 'WITH and WITH RECURSIVE',
      level: 'beginner',
      language: 'sql',
      code: `WITH totals AS (
  SELECT learner, SUM(score) AS total FROM attempts GROUP BY learner
)
SELECT learner FROM totals WHERE total > 20;

WITH RECURSIVE chain (id, depth) AS (
  SELECT requires_id, 1 FROM prerequisites WHERE course_id = 5     -- anchor
  UNION ALL
  SELECT p.requires_id, c.depth + 1                                 -- recursive step
  FROM prerequisites p JOIN chain c ON p.course_id = c.id
)
SELECT * FROM chain;`,
    },
  ],
  examples: [
    {
      title: 'A readable pipeline of CTEs',
      level: 'beginner',
      language: 'sql',
      filename: 'cte-pipeline.sql',
      code: `CREATE TABLE attempts (learner VARCHAR(20) NOT NULL, quiz VARCHAR(20) NOT NULL, score INTEGER NOT NULL);
INSERT INTO attempts (learner, quiz, score) VALUES
  ('asha', 'joins', 9), ('asha', 'ctes', 8), ('asha', 'indexes', 7),
  ('ravi', 'joins', 5), ('ravi', 'ctes', 6),
  ('meera', 'joins', 10), ('meera', 'ctes', 9), ('meera', 'indexes', 9),
  ('kiran', 'joins', 4);

WITH per_learner AS (
  SELECT learner, COUNT(*) AS quizzes, SUM(score) AS total
  FROM attempts
  GROUP BY learner
),
qualified AS (
  SELECT learner, quizzes, total FROM per_learner WHERE quizzes >= 2
),
platform AS (
  SELECT ROUND(AVG(total), 1) AS avg_total FROM qualified
)
SELECT q.learner, q.quizzes, q.total, p.avg_total,
       CASE WHEN q.total > p.avg_total THEN 'above' ELSE 'at or below' END AS versus_average
FROM qualified q CROSS JOIN platform p
ORDER BY q.total DESC;`,
      output: `learner  quizzes  total  avg_total  versus_average
-------  -------  -----  ---------  --------------
meera    3        28     21.0       above
asha     3        24     21.0       above
ravi     2        11     21.0       at or below`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53 (MySQL 8 and PostgreSQL support the same syntax).',
        'Each CTE is one named step: totals per learner, then learners with at least two quizzes, then the average of those totals. Kiran is filtered out in the second step.',
        'The same logic as nested subqueries would repeat the qualified filter twice; CTEs let later steps reuse earlier ones by name, and each step can be run on its own while debugging.',
      ],
    },
    {
      title: 'Recursive CTE: prerequisite chains',
      level: 'intermediate',
      language: 'sql',
      filename: 'recursive-prereqs.sql',
      code: `CREATE TABLE courses (id INTEGER PRIMARY KEY, title VARCHAR(30) NOT NULL);
CREATE TABLE prerequisites (course_id INTEGER NOT NULL, requires_id INTEGER NOT NULL, PRIMARY KEY (course_id, requires_id));
INSERT INTO courses (id, title) VALUES (1, 'Core Java'), (2, 'SQL'), (3, 'JDBC'), (4, 'Hibernate/JPA'), (5, 'Spring Boot'), (6, 'HTML');
INSERT INTO prerequisites (course_id, requires_id) VALUES (3, 1), (3, 2), (4, 3), (5, 4), (5, 1);

-- Everything you must finish before Spring Boot, with its distance
WITH RECURSIVE chain (id, depth) AS (
  SELECT requires_id, 1 FROM prerequisites WHERE course_id = 5
  UNION ALL
  SELECT p.requires_id, c.depth + 1
  FROM prerequisites p JOIN chain c ON p.course_id = c.id
)
SELECT co.title, MIN(ch.depth) AS nearest_depth, COUNT(*) AS paths
FROM chain ch JOIN courses co ON co.id = ch.id
GROUP BY co.id, co.title
ORDER BY nearest_depth, co.title;

-- Generate a series without a table: the next 5 weekly checkpoints
WITH RECURSIVE weeks (n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM weeks WHERE n < 5)
SELECT n AS week, n * 7 AS day_offset FROM weeks;`,
      output: `title          nearest_depth  paths
-------------  -------------  -----
Core Java      1              2
Hibernate/JPA  1              1
JDBC           2              1
SQL            3              1

week  day_offset
----  ----------
1     7
2     14
3     21
4     28
5     35`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. MySQL 8 uses the same WITH RECURSIVE syntax; PostgreSQL also has generate_series for the second query.',
        'The anchor returns Spring Boot\'s direct prerequisites (Hibernate/JPA and Core Java). Each iteration finds the prerequisites of the rows added last time, until Core Java and SQL, which have no prerequisites of their own, yield nothing new.',
        'Core Java is reached on two paths (directly and through JDBC), so it appears twice in the raw chain; MIN(depth) and COUNT(*) summarise that. The WHERE n < 5 condition is what stops the series.',
      ],
    },
    {
      title: 'Cycle protection and data-modifying CTEs',
      level: 'advanced',
      language: 'sql',
      filename: 'cycles.sql',
      code: `CREATE TABLE links (from_lesson VARCHAR(20) NOT NULL, to_lesson VARCHAR(20) NOT NULL);
INSERT INTO links (from_lesson, to_lesson) VALUES
  ('select', 'joins'), ('joins', 'subqueries'), ('subqueries', 'ctes'), ('ctes', 'joins'), ('ctes', 'window-functions');

-- "Related lessons" graph contains a cycle: joins -> subqueries -> ctes -> joins
WITH RECURSIVE walk (lesson, path, depth) AS (
  SELECT 'select', '/select/', 0
  UNION ALL
  SELECT l.to_lesson, w.path || l.to_lesson || '/', w.depth + 1
  FROM links l JOIN walk w ON l.from_lesson = w.lesson
  WHERE w.path NOT LIKE '%/' || l.to_lesson || '/%'   -- skip lessons already on this path
    AND w.depth < 10                                    -- hard safety limit
)
SELECT lesson, depth, path FROM walk ORDER BY depth, lesson;

-- Move finished drafts to an archive: portable two-statement form (run both in one transaction)
CREATE TABLE drafts (id INTEGER PRIMARY KEY, title VARCHAR(30) NOT NULL, done INTEGER NOT NULL);
CREATE TABLE archive (id INTEGER PRIMARY KEY, title VARCHAR(30) NOT NULL);
INSERT INTO drafts (id, title, done) VALUES (1, 'Joins notes', 1), (2, 'CTE notes', 0), (3, 'Index notes', 1);
INSERT INTO archive (id, title) SELECT id, title FROM drafts WHERE done = 1;
DELETE FROM drafts WHERE done = 1;
SELECT 'archive' AS tbl, id, title FROM archive UNION ALL SELECT 'drafts', id, title FROM drafts ORDER BY tbl, id;`,
      output: `lesson            depth  path
----------------  -----  -----------------------------------------------
select            0      /select/
joins             1      /select/joins/
subqueries        2      /select/joins/subqueries/
ctes              3      /select/joins/subqueries/ctes/
window-functions  4      /select/joins/subqueries/ctes/window-functions/

tbl      id  title
-------  --  -----------
archive  1   Joins notes
archive  3   Index notes
drafts   2   CTE notes`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL 14 can replace the path check with CYCLE lesson SET is_cycle USING path_array.',
        'Without the path check, the walk would loop joins, subqueries, ctes, joins forever (until the depth limit). Recording the path and refusing to revisit a lesson on it stops at each cycle, so ctes does not lead back to joins.',
        'In PostgreSQL the archive step is one atomic statement: WITH moved AS (DELETE FROM drafts WHERE done RETURNING id, title) INSERT INTO archive SELECT * FROM moved. In other engines, run the INSERT and DELETE shown inside one transaction to get the same effect.',
      ],
    },
  ],
  lineByLine: [
    { code: 'WITH per_learner AS (...), qualified AS (...)', note: 'Later CTEs build on earlier ones.' },
    { code: 'JOIN chain c ON p.course_id = c.id', note: 'The recursive step joins to the CTE itself.' },
    { code: 'WHERE w.path NOT LIKE \'%/\' || l.to_lesson || \'/%\'', note: 'Path tracking prevents infinite cycles.' },
  ],
  realWorld: [
    'TUC computes the full prerequisite chain of a course with a recursive CTE, so the course page can say "finish Core Java and SQL before JDBC", and builds weekly reports as a pipeline of named CTEs.',
  ],
  mistakes: [
    { mistake: 'Recursive CTEs without a termination condition.', fix: 'Add cycle detection and a depth limit.' },
    { mistake: 'Assuming a CTE is always computed once.', fix: 'Check the plan; PostgreSQL 12+ may inline it.' },
    { mistake: 'Nesting subqueries five levels deep.', fix: 'Name each step as a CTE.' },
  ],
  bestPractices: [
    'Name each step of a long query.',
    'Always make recursion terminate.',
    'Check plans when a CTE is referenced several times.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a common table expression?', answer: 'A named result set defined with WITH before the main statement and referenced like a table inside it, used to break complex queries into readable, reusable steps that exist only for that statement.' },
    { level: 'beginner', question: 'How does a recursive CTE work?', answer: 'An anchor query produces the starting rows, then the recursive member joins the CTE to the base table repeatedly, adding rows from each previous iteration until an iteration adds nothing.' },
    { level: 'intermediate', question: 'How do you stop a recursive CTE from looping forever on cyclic data?', answer: 'Track the visited path and skip nodes already on it, use UNION to discard duplicate rows, cap the depth, or in PostgreSQL 14 and later use the CYCLE clause that marks and stops cycles.' },
    { level: 'intermediate', question: 'Is a CTE always materialised?', answer: 'Not since PostgreSQL 12: a non-recursive, side-effect-free CTE referenced once is inlined into the main query, and AS MATERIALIZED or NOT MATERIALIZED override that; other engines decide in their own way.' },
    { level: 'advanced', question: 'What is a data-modifying CTE?', answer: 'A PostgreSQL CTE containing INSERT, UPDATE or DELETE with RETURNING, whose rows feed the rest of the statement, which lets you, for example, delete rows and insert them into an archive atomically.' },
    { level: 'scenario', question: 'You need every category below "Backend" in a nested category table. How?', answer: 'Use a recursive CTE whose anchor selects Backend\'s id and whose recursive step joins categories on parent_id, optionally tracking depth and path to show the tree and guard against bad cyclic data.' },
    { level: 'production', question: 'When would you choose a CTE over a subquery?', answer: 'When a query has several logical steps, when the same intermediate result is used more than once, or when recursion is needed; for a single short filter an inline subquery can be just as clear.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Pipeline', task: 'Rewrite a nested report query as a chain of CTEs.', expected: 'Each step runs on its own.' },
    { level: 'intermediate', title: 'Prerequisites', task: 'List all prerequisites of a course with depth using recursion.', expected: 'Indirect prerequisites appear.' },
    { level: 'advanced', title: 'Cycles', task: 'Walk a cyclic graph safely with path tracking.', expected: 'The query terminates.' },
  ],
  quiz: [
    { question: 'What keyword starts a recursive CTE?', options: ['WITH LOOP', 'WITH RECURSIVE', 'CONNECT BY'], answer: 1, explanation: 'WITH RECURSIVE allows self-reference.' },
    { question: 'When does a recursive CTE stop?', options: ['After 100 rows', 'When an iteration adds no new rows', 'When the anchor is empty only'], answer: 1, explanation: 'Iteration ends when nothing new is produced.' },
    { question: 'What does a CTE\'s scope cover?', options: ['The whole session', 'Only the statement that defines it', 'All future queries'], answer: 1, explanation: 'It disappears after the statement.' },
  ],
  diagrams: [],
};
