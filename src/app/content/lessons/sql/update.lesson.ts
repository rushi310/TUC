import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'update',
  title: 'UPDATE',
  level: 'beginner',
  minutes: 15,
  summary: 'Changing existing rows with UPDATE: SET with expressions, why a WHERE clause is essential, conditional updates with CASE, updating from another table with UPDATE ... FROM (PostgreSQL, SQLite) or a multi-table UPDATE (MySQL), and optimistic locking with a version column.',

  definition: [
    'UPDATE changes column values in the rows that match its WHERE condition; the new values can be constants, expressions over the current row, CASE expressions or values from other tables, and the statement reports how many rows it changed.',
  ],
  why: [
    'Updates are where data is most often destroyed: a missing WHERE rewrites every row, and two users editing at once can overwrite each other; safe patterns such as previewing with SELECT, checking affected counts and version columns prevent both.',
  ],
  internals: [
    'SET can reference the current values, so UPDATE accounts SET balance = balance - 100 is computed in the database, atomically, without a read-modify-write race in the application.',
    'WHERE decides which rows change; without it every row is updated, so run the same WHERE as a SELECT first, or inside a transaction you can roll back.',
    'CASE in SET applies different changes to different rows in one pass, such as setting a level from a score range.',
    'Updating from another table: PostgreSQL and SQLite (3.33+) use UPDATE t SET ... FROM s WHERE t.id = s.id; MySQL uses UPDATE t JOIN s ON ... SET ...; a correlated subquery works everywhere.',
    'Optimistic locking: add a version column, update WHERE id = ? AND version = ?, and increment version; if zero rows change, someone else saved first and the client must reload.',
  ],
  syntax: [
    {
      title: 'UPDATE forms',
      level: 'beginner',
      language: 'sql',
      code: `UPDATE learners SET xp = xp + 50 WHERE id = 7;
UPDATE learners SET grade = CASE WHEN score >= 50 THEN 'pass' ELSE 'retry' END;
-- PostgreSQL / SQLite
UPDATE enrollments e SET score = f.exam_score FROM final_exam f WHERE f.learner_id = e.learner_id;
-- MySQL
UPDATE enrollments e JOIN final_exam f ON f.learner_id = e.learner_id SET e.score = f.exam_score;`,
    },
  ],
  examples: [
    {
      title: 'SET, WHERE and expressions',
      level: 'beginner',
      language: 'sql',
      filename: 'update-basics.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(50) NOT NULL, xp INTEGER NOT NULL, streak INTEGER NOT NULL, plan VARCHAR(10) NOT NULL);
INSERT INTO learners (id, name, xp, streak, plan) VALUES
  (1, 'Asha', 1200, 5, 'free'), (2, 'Ravi', 300, 0, 'free'), (3, 'Meera', 2500, 12, 'pro'), (4, 'Kiran', 800, 2, 'free');

-- Preview which rows the update will touch
SELECT id, name, xp FROM learners WHERE streak > 0 AND plan = 'free';

UPDATE learners SET xp = xp + 50, streak = streak + 1 WHERE streak > 0 AND plan = 'free';
SELECT changes() AS rows_changed;

UPDATE learners SET plan = 'pro' WHERE id = 42;
SELECT changes() AS rows_changed;

SELECT id, name, xp, streak, plan FROM learners ORDER BY id;`,
      output: `id  name   xp
--  -----  ----
1   Asha   1200
4   Kiran  800

rows_changed
------------
2

rows_changed
------------
0

id  name   xp    streak  plan
--  -----  ----  ------  ----
1   Asha   1250  6       free
2   Ravi   300   0       free
3   Meera  2500  12      pro
4   Kiran  850   3       free`,
      steps: [
        'Run in sqlite3; the output shown was produced with SQLite 3.53. changes() is SQLite\'s way to read the affected-row count; psql prints UPDATE 2 and UPDATE 0 after each statement, MySQL reports "Rows matched", and drivers return the count from executeUpdate or rowCount.',
        'The SELECT with the same WHERE shows exactly which rows will change before you change them. xp = xp + 50 is calculated in the database from the current value, so two concurrent bonuses both apply.',
        'Updating id 42 matches no rows and is not an error: zero affected rows is how an API learns that the resource did not exist and should answer 404.',
      ],
    },
    {
      title: 'CASE and updating from another table',
      level: 'intermediate',
      language: 'sql',
      filename: 'update-from.sql',
      code: `CREATE TABLE enrollments (learner_id INTEGER NOT NULL, course VARCHAR(30) NOT NULL, score INTEGER, grade VARCHAR(12), PRIMARY KEY (learner_id, course));
CREATE TABLE final_exam (learner_id INTEGER NOT NULL, course VARCHAR(30) NOT NULL, exam_score INTEGER NOT NULL);

INSERT INTO enrollments (learner_id, course, score) VALUES
  (1, 'SQL', NULL), (2, 'SQL', NULL), (3, 'SQL', NULL), (4, 'SQL', NULL), (1, 'Java', NULL);
INSERT INTO final_exam (learner_id, course, exam_score) VALUES (1, 'SQL', 91), (2, 'SQL', 64), (3, 'SQL', 38), (1, 'Java', 77);

UPDATE enrollments
SET score = f.exam_score
FROM final_exam f
WHERE f.learner_id = enrollments.learner_id AND f.course = enrollments.course;

UPDATE enrollments
SET grade = CASE
  WHEN score IS NULL THEN 'pending'
  WHEN score >= 85 THEN 'distinction'
  WHEN score >= 50 THEN 'pass'
  ELSE 'retry'
END;

SELECT learner_id, course, COALESCE(CAST(score AS VARCHAR(5)), '-') AS score, grade
FROM enrollments ORDER BY course, learner_id;`,
      output: `learner_id  course  score  grade
----------  ------  -----  -----------
1           Java    77     pass
1           SQL     91     distinction
2           SQL     64     pass
3           SQL     38     retry
4           SQL     -      pending`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53 (UPDATE ... FROM needs SQLite 3.33 or later). In MySQL write UPDATE enrollments e JOIN final_exam f ON f.learner_id = e.learner_id AND f.course = e.course SET e.score = f.exam_score.',
        'Only enrollments with a matching exam row are changed; learner 4 has no exam yet and keeps a NULL score.',
        'The CASE update has no WHERE on purpose: it recalculates every grade in one pass, and the first matching WHEN wins, so the order of the conditions matters.',
      ],
    },
    {
      title: 'Optimistic locking with a version column',
      level: 'advanced',
      language: 'sql',
      filename: 'optimistic-lock.sql',
      code: `CREATE TABLE notes (id INTEGER PRIMARY KEY, body VARCHAR(500) NOT NULL, version INTEGER NOT NULL DEFAULT 1);
INSERT INTO notes (id, body) VALUES (10, 'Joins: inner keeps matches');

-- Laptop and phone both load the note at version 1
SELECT id, body, version FROM notes WHERE id = 10;

-- Laptop saves first
UPDATE notes SET body = 'Joins: inner keeps only matching rows', version = version + 1
WHERE id = 10 AND version = 1;
SELECT changes() AS laptop_rows;

-- Phone saves its stale copy
UPDATE notes SET body = 'Joins: remember LEFT JOIN', version = version + 1
WHERE id = 10 AND version = 1;
SELECT changes() AS phone_rows;

-- The phone reloads, merges and saves against the new version
UPDATE notes SET body = 'Joins: inner keeps only matching rows; LEFT keeps all left rows', version = version + 1
WHERE id = 10 AND version = 2;
SELECT changes() AS phone_retry_rows;

SELECT id, body, version FROM notes WHERE id = 10;`,
      output: `id  body                        version
--  --------------------------  -------
10  Joins: inner keeps matches  1

laptop_rows
-----------
1

phone_rows
----------
0

phone_retry_rows
----------------
1

id  body                                                             version
--  ---------------------------------------------------------------  -------
10  Joins: inner keeps only matching rows; LEFT keeps all left rows  3`,
      steps: [
        'Run in sqlite3; the output shown was produced with SQLite 3.53. In psql the counts appear as UPDATE 1, UPDATE 0 and UPDATE 1. JPA\'s @Version annotation and Mongoose\'s versionKey implement the same pattern.',
        'The phone\'s first save matches no row because the version has moved on; the API maps zero affected rows to 409 Conflict and the client reloads instead of overwriting the laptop\'s change (a lost update).',
        'Optimistic locking takes no locks while the user is editing, which suits web apps where edits can take minutes; pessimistic SELECT ... FOR UPDATE suits short transactions instead.',
      ],
    },
  ],
  lineByLine: [
    { code: 'UPDATE learners SET xp = xp + 50 WHERE ...', note: 'The increment is computed atomically in SQL.' },
    { code: 'WHERE id = 10 AND version = 1', note: 'The update only wins if nobody saved first.' },
    { code: 'SELECT changes() AS rows_changed;', note: 'Zero rows means nothing matched.' },
  ],
  realWorld: [
    'When TUC learners edit a note on two devices, the second save includes the version it loaded; if the first save already bumped the version, the API returns 409 Conflict instead of silently losing the first edit.',
  ],
  mistakes: [
    { mistake: 'Running UPDATE without WHERE by accident.', fix: 'Preview with SELECT and use a transaction.' },
    { mistake: 'Read-modify-write in application code.', fix: 'Compute the new value in the UPDATE.' },
    { mistake: 'Ignoring the affected-row count.', fix: 'Treat zero rows as not found or conflict.' },
  ],
  bestPractices: [
    'Preview the WHERE clause with a SELECT.',
    'Compute new values in SQL to avoid races.',
    'Check the number of affected rows.',
  ],
  interview: [
    { level: 'beginner', question: 'Why is UPDATE ... SET x = x + 1 safer than reading the value and writing it back?', answer: 'The database computes the new value from the current row while holding its lock, so concurrent increments all apply; reading in the application and writing back loses updates made in between.' },
    { level: 'beginner', question: 'How do you protect yourself from an UPDATE without a WHERE clause?', answer: 'Run the same WHERE as a SELECT first, execute inside a transaction and check the affected-row count before COMMIT, and enable safeguards such as MySQL\'s sql_safe_updates for interactive sessions.' },
    { level: 'intermediate', question: 'How do you update rows using values from another table?', answer: 'PostgreSQL and SQLite use UPDATE ... FROM with a join condition in WHERE, MySQL uses UPDATE with JOIN, and a correlated subquery in SET works everywhere but must handle rows with no match.' },
    { level: 'intermediate', question: 'What is optimistic locking?', answer: 'Each row carries a version number; an update includes the version it read in the WHERE clause and increments it, so if another writer saved first zero rows match and the application reports a conflict.' },
    { level: 'advanced', question: 'When would you prefer pessimistic locking with SELECT ... FOR UPDATE?', answer: 'For short server-side transactions with high contention, such as reserving the last seat, where waiting for a lock is cheaper than repeatedly retrying failed optimistic updates.' },
    { level: 'scenario', question: 'Two admins edit the same course description and one change disappears. How do you fix it?', answer: 'Add a version column, send it with the edit form, update with WHERE id and version, and return 409 Conflict when no row changes so the second admin reloads and merges.' },
    { level: 'production', question: 'What does an affected-row count of zero tell an API?', answer: 'Either no row matched the key, so respond 404, or a condition such as a version or state check failed, so respond 409; it must not be treated as success.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Bonus', task: 'Give XP to active free learners and verify the affected count.', expected: 'Only matching rows change.' },
    { level: 'intermediate', title: 'Grades', task: 'Copy exam scores from another table and assign grades with CASE.', expected: 'Learners without exams stay pending.' },
    { level: 'advanced', title: 'Versions', task: 'Implement optimistic locking for note edits.', expected: 'Stale saves change zero rows.' },
  ],
  quiz: [
    { question: 'What does an UPDATE without WHERE do?', options: ['Updates the first row', 'Updates every row in the table', 'Fails with an error'], answer: 1, explanation: 'WHERE limits which rows change.' },
    { question: 'How does optimistic locking detect a conflict?', options: ['A table lock times out', 'The update matches zero rows because the version changed', 'The database sends an email'], answer: 1, explanation: 'The version check fails.' },
    { question: 'Which is safest for incrementing a counter?', options: ['Read, add in code, write back', 'SET count = count + 1 in the UPDATE', 'DELETE and reinsert'], answer: 1, explanation: 'The database applies it atomically.' },
  ],
  diagrams: [],
};
