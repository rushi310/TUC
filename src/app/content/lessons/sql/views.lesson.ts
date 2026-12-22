import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'views',
  title: 'Views',
  level: 'intermediate',
  minutes: 15,
  summary: 'Saved queries that behave like tables: creating simple views to hide joins and columns, updatable views and WITH CHECK OPTION, materialized views that store results and must be refreshed, and using views as a security boundary so applications see only what they need.',

  definition: [
    'A view is a named SELECT stored in the database and queried like a table; a simple view runs its query each time it is used, while a materialized view (PostgreSQL, Oracle; not MySQL or SQLite) stores the result physically and shows stale data until it is refreshed.',
  ],
  why: [
    'Views give reports and applications a stable, simple interface over a changing schema, hide sensitive columns such as password hashes, and let you grant access to exactly the rows and columns a role should see; materialized views make expensive dashboards cheap.',
  ],
  internals: [
    'CREATE VIEW name AS SELECT ...; the view stores the query, not the data, so it always reflects current rows and adds no storage, but it also adds no speed by itself.',
    'Simple views over one table, without aggregates or DISTINCT, are automatically updatable in PostgreSQL and MySQL; WITH CHECK OPTION rejects inserts or updates that would produce rows the view cannot see.',
    'Materialized views: CREATE MATERIALIZED VIEW stores the result; REFRESH MATERIALIZED VIEW recomputes it, and CONCURRENTLY (which needs a unique index) lets readers keep querying during the refresh.',
    'Security: grant SELECT on a view instead of the base table to expose only safe columns; in PostgreSQL 15+, security_invoker views apply the caller\'s permissions and row-level security, and security_barrier views stop leaky functions from seeing hidden rows.',
    'Changing a base table can break or alter dependent views; PostgreSQL refuses to drop a column a view uses unless you drop the view too (CASCADE), which protects you from silent breakage.',
  ],
  syntax: [
    {
      title: 'View syntax',
      level: 'beginner',
      language: 'sql',
      code: `CREATE VIEW public_profiles AS
  SELECT id, display_name, joined_on FROM learners;       -- no email, no hash

CREATE OR REPLACE VIEW public_profiles AS ...;            -- change the query

CREATE MATERIALIZED VIEW course_stats AS SELECT ...;     -- PostgreSQL: stored result
REFRESH MATERIALIZED VIEW CONCURRENTLY course_stats;

GRANT SELECT ON public_profiles TO reporting;`,
    },
  ],
  examples: [
    {
      title: 'A view that hides joins and sensitive columns',
      level: 'beginner',
      language: 'sql',
      filename: 'views.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(20) NOT NULL, email VARCHAR(40) NOT NULL, password_hash VARCHAR(60) NOT NULL);
CREATE TABLE completions (learner_id INTEGER NOT NULL REFERENCES learners (id), lesson VARCHAR(20) NOT NULL, PRIMARY KEY (learner_id, lesson));
INSERT INTO learners (id, name, email, password_hash) VALUES
  (1, 'Asha', 'asha@example.com', '$2b$12$abc'), (2, 'Ravi', 'ravi@example.com', '$2b$12$def');
INSERT INTO completions (learner_id, lesson) VALUES (1, 'select'), (1, 'joins');

CREATE VIEW learner_progress AS
SELECT l.id, l.name, COUNT(c.lesson) AS completed
FROM learners l LEFT JOIN completions c ON c.learner_id = l.id
GROUP BY l.id, l.name;

SELECT * FROM learner_progress ORDER BY id;

-- The view always reflects current data: no refresh needed
INSERT INTO completions (learner_id, lesson) VALUES (2, 'select');
SELECT * FROM learner_progress WHERE completed > 0 ORDER BY id;`,
      output: `id  name  completed
--  ----  ---------
1   Asha  2
2   Ravi  0

id  name  completed
--  ----  ---------
1   Asha  2
2   Ravi  1`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'The view stores only its SELECT. Readers query learner_progress like a table without knowing about the join, and the email and password_hash columns are never exposed.',
        'After the new completion is inserted, the view shows it immediately because the query runs again each time. In PostgreSQL, GRANT SELECT ON learner_progress TO reporting lets a role read the view without any access to the learners table.',
      ],
    },
    {
      title: 'Updatable views and WITH CHECK OPTION',
      level: 'intermediate',
      language: 'sql',
      filename: 'check-option.sql',
      code: `CREATE TABLE courses (id integer PRIMARY KEY, title varchar(30) NOT NULL, published boolean NOT NULL DEFAULT false);
INSERT INTO courses VALUES (1, 'SQL', true), (2, 'Docker', false);

CREATE VIEW published_courses AS
  SELECT id, title, published FROM courses WHERE published
  WITH CHECK OPTION;

UPDATE published_courses SET title = 'SQL Fundamentals' WHERE id = 1;
INSERT INTO published_courses (id, title, published) VALUES (3, 'Kafka', false);
SELECT id, title FROM published_courses ORDER BY id;`,
      output: `UPDATE 1
ERROR:  new row violates check option for view "published_courses"
DETAIL:  Failing row contains (3, Kafka, f).
 id |      title
----+------------------
  1 | SQL Fundamentals
(1 row)`,
      steps: [
        'Illustrative psql output for PostgreSQL 16. SQLite views are read-only unless you add INSTEAD OF triggers, so this example uses PostgreSQL.',
        'A view over one table without aggregates, DISTINCT or joins is automatically updatable: the UPDATE through the view changes the base table.',
        'Without WITH CHECK OPTION, the insert would succeed and the new row would vanish from the view because it is unpublished. The check option rejects writes that the view itself could not see.',
      ],
    },
    {
      title: 'Materialized views and refreshing',
      level: 'advanced',
      language: 'sql',
      filename: 'materialized.sql',
      code: `CREATE MATERIALIZED VIEW course_stats AS
  SELECT course_id, count(*) AS learners, round(avg(score), 1) AS avg_score
  FROM quiz_results
  GROUP BY course_id
WITH DATA;

CREATE UNIQUE INDEX course_stats_course_idx ON course_stats (course_id);

SELECT * FROM course_stats ORDER BY course_id;

INSERT INTO quiz_results (course_id, learner_id, score) VALUES (1, 99, 10);
SELECT learners FROM course_stats WHERE course_id = 1;   -- still the old value

REFRESH MATERIALIZED VIEW CONCURRENTLY course_stats;
SELECT learners FROM course_stats WHERE course_id = 1;`,
      output: ` course_id | learners | avg_score
-----------+----------+-----------
         1 |        3 |       7.3
         2 |        2 |       8.5
(2 rows)

INSERT 0 1
 learners
----------
        3
(1 row)

REFRESH MATERIALIZED VIEW
 learners
----------
        4
(1 row)`,
      steps: [
        'Illustrative psql output for PostgreSQL 16, assuming quiz_results already holds three results for course 1 and two for course 2. MySQL and SQLite have no materialized views; emulate them with a summary table refreshed by a job.',
        'The materialized view stores its result, so reading it is as cheap as reading a small table, but it does not see the new row until it is refreshed.',
        'CONCURRENTLY needs a unique index on the view and lets readers keep using the old data while the new result is built. Schedule refreshes (for example with pg_cron or an application job) and show users how fresh the numbers are.',
      ],
    },
  ],
  lineByLine: [
    { code: 'CREATE VIEW learner_progress AS SELECT ...', note: 'Stores the query, not the rows.' },
    { code: 'WITH CHECK OPTION', note: 'Rejects writes the view could not see.' },
    { code: 'REFRESH MATERIALIZED VIEW CONCURRENTLY course_stats', note: 'Readers keep working during refresh.' },
  ],
  realWorld: [
    'TUC exposes a public_profiles view without email or password columns to the reporting role, and refreshes a materialized course_stats view every ten minutes for the dashboard.',
  ],
  mistakes: [
    { mistake: 'Expecting a plain view to speed up a query.', fix: 'Index the base tables or materialize.' },
    { mistake: 'Forgetting to refresh a materialized view.', fix: 'Schedule refreshes and show freshness.' },
    { mistake: 'Granting base-table access for reports.', fix: 'Grant SELECT on a restricted view.' },
  ],
  bestPractices: [
    'Use views to give stable, minimal interfaces.',
    'Grant access to views, not base tables.',
    'Know how stale a materialized view may be.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a view?', answer: 'A named, stored SELECT statement that can be queried like a table; it holds no data itself, so each query against it runs the underlying SELECT against the current base tables.' },
    { level: 'beginner', question: 'What is the difference between a view and a materialized view?', answer: 'A plain view recomputes its query every time and is always current, while a materialized view stores the result physically, reads fast and stays stale until REFRESH MATERIALIZED VIEW runs.' },
    { level: 'intermediate', question: 'When is a view updatable?', answer: 'In PostgreSQL and MySQL a view over a single table without aggregates, DISTINCT, GROUP BY, set operations or window functions can accept INSERT, UPDATE and DELETE, which are applied to the base table.' },
    { level: 'intermediate', question: 'What does WITH CHECK OPTION do?', answer: 'It makes the database reject inserts and updates through the view that would create rows not matching the view\'s WHERE condition, so writes cannot disappear from the view that made them.' },
    { level: 'advanced', question: 'How do views help with security?', answer: 'You grant roles access to a view that exposes only safe columns and rows instead of the base tables, hiding data such as password hashes, and in PostgreSQL security_invoker views apply the caller\'s own row-level security.' },
    { level: 'scenario', question: 'The dashboard query takes eight seconds and the data only needs to be ten minutes fresh. What do you do?', answer: 'Turn it into a materialized view with a unique index, refresh it CONCURRENTLY on a ten-minute schedule, and have the dashboard read the stored result and display when it was last refreshed.' },
    { level: 'production', question: 'What happens to views when you change a base table?', answer: 'Dependent views may break or change meaning; PostgreSQL blocks dropping or retyping columns a view uses unless you drop the view or use CASCADE, so plan view changes together with migrations.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Public view', task: 'Create a view that hides sensitive learner columns.', expected: 'Reports read only the view.' },
    { level: 'intermediate', title: 'Check option', task: 'Add WITH CHECK OPTION to a filtered updatable view.', expected: 'Invalid writes are rejected.' },
    { level: 'advanced', title: 'Materialize', task: 'Build and refresh a materialized statistics view.', expected: 'Freshness is visible.' },
  ],
  quiz: [
    { question: 'What does a plain view store?', options: ['Its rows', 'Its query', 'An index'], answer: 1, explanation: 'It runs the query on each use.' },
    { question: 'Which view needs refreshing?', options: ['A simple view', 'A materialized view', 'An updatable view'], answer: 1, explanation: 'It stores a snapshot of results.' },
    { question: 'What does WITH CHECK OPTION prevent?', options: ['Reads of hidden rows', 'Writes that the view could not see', 'Dropping the view'], answer: 1, explanation: 'Rows must match the view condition.' },
  ],
  diagrams: [],
};
