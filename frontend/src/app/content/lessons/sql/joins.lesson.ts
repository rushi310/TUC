import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'joins',
  title: 'Joins',
  level: 'beginner',
  minutes: 18,
  summary: 'Combining rows from several tables: INNER JOIN for matches only, LEFT and RIGHT JOIN to keep unmatched rows, FULL OUTER JOIN for both sides, self joins, CROSS JOIN for every combination, the ON versus WHERE trap with outer joins, and how joins multiply rows.',

  definition: [
    'A join combines rows from two tables into wider rows according to a condition: INNER JOIN keeps only pairs that match, outer joins (LEFT, RIGHT, FULL) also keep rows without a match and fill the missing side with NULLs, and CROSS JOIN pairs every row with every row.',
  ],
  why: [
    'Normalised schemas spread data across tables, so nearly every useful query joins them; choosing the wrong join silently drops rows (learners with no progress disappear) or duplicates them (totals counted twice), which are among the most common reporting bugs.',
  ],
  internals: [
    'INNER JOIN returns one row per matching pair; rows with no partner on the other side vanish.',
    'LEFT JOIN keeps every row from the left table; when there is no match, the right side\'s columns are NULL. RIGHT JOIN is the mirror image and is usually rewritten as a LEFT JOIN.',
    'FULL OUTER JOIN keeps unmatched rows from both sides, useful for reconciling two lists (PostgreSQL, SQLite 3.39+; MySQL emulates it with UNION of LEFT and RIGHT joins).',
    'ON versus WHERE: for outer joins, a condition on the right table placed in WHERE removes the NULL-extended rows and turns the LEFT JOIN into an inner join; put such conditions in ON.',
    'Row multiplication: joining a parent to two independent child tables multiplies their rows (fan-out), inflating SUM and COUNT; aggregate each child separately first, then join.',
  ],
  syntax: [
    {
      title: 'Join syntax',
      level: 'beginner',
      language: 'sql',
      code: `SELECT l.name, c.lesson
FROM learners l
INNER JOIN completions c ON c.learner_id = l.id        -- matches only
LEFT JOIN learner_profiles p ON p.learner_id = l.id    -- keep learners without a profile
WHERE l.active;
-- FULL OUTER JOIN a ... ON ...   keeps unmatched rows from both sides
-- CROSS JOIN b                   every combination`,
    },
  ],
  examples: [
    {
      title: 'INNER JOIN versus LEFT JOIN',
      level: 'beginner',
      language: 'sql',
      filename: 'inner-left.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(20) NOT NULL);
CREATE TABLE completions (learner_id INTEGER NOT NULL, lesson VARCHAR(20) NOT NULL, PRIMARY KEY (learner_id, lesson));
INSERT INTO learners (id, name) VALUES (1, 'Asha'), (2, 'Ravi'), (3, 'Meera');
INSERT INTO completions (learner_id, lesson) VALUES (1, 'select'), (1, 'joins'), (3, 'select');

SELECT l.name, c.lesson
FROM learners l
INNER JOIN completions c ON c.learner_id = l.id
ORDER BY l.name, c.lesson;

SELECT l.name, COALESCE(c.lesson, '(none)') AS lesson
FROM learners l
LEFT JOIN completions c ON c.learner_id = l.id
ORDER BY l.name, c.lesson;

SELECT l.name, COUNT(c.lesson) AS completed
FROM learners l
LEFT JOIN completions c ON c.learner_id = l.id
GROUP BY l.id, l.name
ORDER BY l.id;`,
      output: `name   lesson
-----  ------
Asha   joins
Asha   select
Meera  select

name   lesson
-----  ------
Asha   joins
Asha   select
Meera  select
Ravi   (none)

name   completed
-----  ---------
Asha   2
Ravi   0
Meera  1`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'The inner join drops Ravi, who has no completions. The left join keeps him with NULL in the completion columns, shown as (none) through COALESCE.',
        'COUNT(c.lesson) counts only real matches, so Ravi gets 0; COUNT(*) would report 1 for him because the NULL-extended row is still a row.',
      ],
    },
    {
      title: 'The ON versus WHERE trap and FULL OUTER JOIN',
      level: 'intermediate',
      language: 'sql',
      filename: 'outer-traps.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(20) NOT NULL);
CREATE TABLE completions (learner_id INTEGER NOT NULL, lesson VARCHAR(20) NOT NULL, done_on DATE NOT NULL);
INSERT INTO learners (id, name) VALUES (1, 'Asha'), (2, 'Ravi'), (3, 'Meera');
INSERT INTO completions (learner_id, lesson, done_on) VALUES
  (1, 'select', '2026-02-20'), (1, 'joins', '2026-03-04'), (3, 'select', '2026-02-25');

-- Wrong: the WHERE removes learners without a March completion
SELECT l.name, c.lesson
FROM learners l LEFT JOIN completions c ON c.learner_id = l.id
WHERE c.done_on >= '2026-03-01'
ORDER BY l.name;

-- Right: the date condition belongs to the join
SELECT l.name, COALESCE(c.lesson, '-') AS march_lesson
FROM learners l LEFT JOIN completions c ON c.learner_id = l.id AND c.done_on >= '2026-03-01'
ORDER BY l.name;

-- Reconcile two lists: who paid, who enrolled, and the mismatches
CREATE TABLE enrollments (learner VARCHAR(20) PRIMARY KEY);
CREATE TABLE payments (learner VARCHAR(20) PRIMARY KEY);
INSERT INTO enrollments (learner) VALUES ('asha'), ('ravi'), ('meera');
INSERT INTO payments (learner) VALUES ('asha'), ('meera'), ('kiran');

SELECT COALESCE(e.learner, p.learner) AS learner,
       CASE WHEN e.learner IS NULL THEN 'paid, not enrolled'
            WHEN p.learner IS NULL THEN 'enrolled, not paid'
            ELSE 'ok' END AS status
FROM enrollments e FULL OUTER JOIN payments p ON p.learner = e.learner
ORDER BY learner;`,
      output: `name  lesson
----  ------
Asha  joins

name   march_lesson
-----  ------------
Asha   joins
Meera  -
Ravi   -

learner  status
-------  ------------------
asha     ok
kiran    paid, not enrolled
meera    ok
ravi     enrolled, not paid`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53 (FULL OUTER JOIN needs 3.39 or later). In MySQL, emulate it with a LEFT JOIN UNION a RIGHT JOIN.',
        'In the first query Ravi and Meera are NULL-extended or have only February rows, and the WHERE rejects them, so the LEFT JOIN behaves like an inner join. Moving the condition into ON keeps every learner.',
        'The FULL OUTER JOIN keeps unmatched rows from both lists, so one query finds Kiran (paid but not enrolled) and Ravi (enrolled but not paid).',
      ],
    },
    {
      title: 'Self joins, CROSS JOIN and the fan-out trap',
      level: 'advanced',
      language: 'sql',
      filename: 'fanout.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(20) NOT NULL, referred_by INTEGER REFERENCES learners (id));
CREATE TABLE payments (learner_id INTEGER NOT NULL, amount INTEGER NOT NULL);
CREATE TABLE completions (learner_id INTEGER NOT NULL, lesson VARCHAR(20) NOT NULL);
INSERT INTO learners (id, name, referred_by) VALUES (1, 'Asha', NULL), (2, 'Ravi', 1), (3, 'Meera', 1), (4, 'Kiran', 3);
INSERT INTO payments (learner_id, amount) VALUES (1, 500), (1, 300);
INSERT INTO completions (learner_id, lesson) VALUES (1, 'select'), (1, 'joins'), (1, 'ctes');

-- Self join: the same table plays two roles
SELECT l.name AS learner, r.name AS referred_by
FROM learners l LEFT JOIN learners r ON r.id = l.referred_by
ORDER BY l.id;

-- Fan-out: 2 payments x 3 completions = 6 rows, so both numbers are wrong
SELECT l.name, SUM(p.amount) AS paid, COUNT(c.lesson) AS lessons
FROM learners l
JOIN payments p ON p.learner_id = l.id
JOIN completions c ON c.learner_id = l.id
GROUP BY l.id, l.name;

-- Fix: aggregate each child table first, then join one row per learner
SELECT l.name, p.paid, c.lessons
FROM learners l
JOIN (SELECT learner_id, SUM(amount) AS paid FROM payments GROUP BY learner_id) p ON p.learner_id = l.id
JOIN (SELECT learner_id, COUNT(*) AS lessons FROM completions GROUP BY learner_id) c ON c.learner_id = l.id;

-- CROSS JOIN: every combination, for example a learner x month grid to fill gaps
SELECT COUNT(*) AS grid_cells FROM learners CROSS JOIN (SELECT '2026-01' AS m UNION ALL SELECT '2026-02' UNION ALL SELECT '2026-03') months;`,
      output: `learner  referred_by
-------  -----------
Asha     NULL
Ravi     Asha
Meera    Asha
Kiran    Meera

name  paid  lessons
----  ----  -------
Asha  2400  6

name  paid  lessons
----  ----  -------
Asha  800   3

grid_cells
----------
12`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'A self join needs two aliases so each copy of learners can play a role: l is the learner and r the referrer. The LEFT JOIN keeps Asha, who was not referred.',
        'Joining two independent child tables multiplies their rows: each of Asha\'s 2 payments pairs with each of her 3 completions, so each payment is summed three times (2400 instead of 800) and the count becomes 6 instead of 3. Pre-aggregating gives the true 800 and 3.',
        'CROSS JOIN has no condition: 4 learners times 3 months gives 12 cells, a common way to build a complete grid before a LEFT JOIN to the real data.',
      ],
    },
  ],
  lineByLine: [
    { code: 'LEFT JOIN completions c ON c.learner_id = l.id', note: 'Keeps learners with no completions.' },
    { code: '... ON c.learner_id = l.id AND c.done_on >= \'2026-03-01\'', note: 'Optional-side filters go in ON.' },
    { code: 'JOIN (SELECT learner_id, SUM(amount) ... GROUP BY learner_id) p', note: 'Pre-aggregate to avoid fan-out.' },
  ],
  realWorld: [
    'TUC\'s progress report lists every enrolled learner, even those with no completed lessons, with a LEFT JOIN to completions, and reconciles payment records against enrollments with a FULL OUTER JOIN.',
  ],
  mistakes: [
    { mistake: 'Filtering the right table of a LEFT JOIN in WHERE.', fix: 'Move the condition into ON.' },
    { mistake: 'Joining two child tables and summing.', fix: 'Aggregate each child before joining.' },
    { mistake: 'Using COUNT(*) after a LEFT JOIN.', fix: 'Count a column from the optional side.' },
  ],
  bestPractices: [
    'Choose the join by which unmatched rows you need.',
    'Put conditions on the optional table in ON.',
    'Aggregate child tables before joining them together.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between INNER JOIN and LEFT JOIN?', answer: 'INNER JOIN returns only rows with a match in both tables, while LEFT JOIN returns every row of the left table and fills the right side with NULLs when there is no match.' },
    { level: 'beginner', question: 'Why can a WHERE condition turn a LEFT JOIN into an inner join?', answer: 'Rows without a match have NULLs in the right table\'s columns, and a WHERE comparison on those columns is unknown, so those rows are removed; conditions on the optional table belong in the ON clause.' },
    { level: 'intermediate', question: 'When would you use a FULL OUTER JOIN?', answer: 'To compare or reconcile two sets, such as payments and enrollments, where you need matches plus unmatched rows from both sides in one result, with NULLs marking which side is missing.' },
    { level: 'intermediate', question: 'What is a self join?', answer: 'Joining a table to itself under two aliases so rows can be related to other rows of the same table, such as a learner and the learner who referred them, or an employee and their manager.' },
    { level: 'advanced', question: 'What is join fan-out and how do you avoid it?', answer: 'Joining a row to several one-to-many tables multiplies their rows together, inflating sums and counts; aggregate each child table in a subquery or CTE first, or use correlated subqueries, then join one row per parent.' },
    { level: 'scenario', question: 'A report of revenue per course doubled after someone added a join to reviews. What happened?', answer: 'The reviews join created one row per review for every payment, so each payment was summed several times; compute revenue and review stats separately and join the aggregated results.' },
    { level: 'production', question: 'What is a CROSS JOIN used for?', answer: 'It produces every combination of rows, useful for generating grids such as learners by month or sizes by colours, which are then left-joined to real data to show missing combinations as zero.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Joins', task: 'Write inner and left joins between learners and completions.', expected: 'Learners without completions appear only in the left join.' },
    { level: 'intermediate', title: 'Reconcile', task: 'Compare payments and enrollments with a full outer join.', expected: 'Every mismatch is labelled.' },
    { level: 'advanced', title: 'Fan-out', task: 'Reproduce and fix a doubled total caused by two child joins.', expected: 'Totals match the source tables.' },
  ],
  quiz: [
    { question: 'Which join keeps every row of the left table?', options: ['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN'], answer: 1, explanation: 'Unmatched left rows get NULLs on the right.' },
    { question: 'Where should a filter on the optional table of a LEFT JOIN go?', options: ['In WHERE', 'In the ON clause', 'In ORDER BY'], answer: 1, explanation: 'WHERE would drop NULL-extended rows.' },
    { question: '4 rows CROSS JOIN 3 rows gives how many rows?', options: ['7', '12', '4'], answer: 1, explanation: 'Every combination is produced.' },
  ],
  diagrams: [],
};
