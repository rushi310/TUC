import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'constraints',
  title: 'Constraints',
  level: 'beginner',
  minutes: 16,
  summary: 'Rules the database enforces on every write: NOT NULL, UNIQUE, CHECK and DEFAULT, referential actions (CASCADE, RESTRICT, SET NULL) that decide what happens to children when a parent is deleted, and partial unique indexes for rules such as one active subscription per learner.',

  definition: [
    'A constraint is a rule declared on a table that the database checks for every insert, update and delete, rejecting any change that would break it; together with keys, constraints keep the data valid regardless of which application or script writes it.',
  ],
  why: [
    'Validation in application code can be skipped by a script, a second service or a race between two requests; constraints are checked inside the database, atomically, so impossible states such as negative scores, duplicate emails or orphaned rows can never be saved.',
  ],
  internals: [
    'NOT NULL requires a value; UNIQUE allows each value once (several NULLs are allowed in PostgreSQL); CHECK accepts any boolean expression on the row; DEFAULT supplies a value when the insert omits the column.',
    'Naming constraints (CONSTRAINT score_range CHECK ...) produces readable error messages and lets migrations drop or change them by name.',
    'Referential actions decide what deleting or updating a parent does to its children: NO ACTION or RESTRICT block it, CASCADE deletes or updates the children, SET NULL clears the reference, and SET DEFAULT applies the default.',
    'Partial unique indexes enforce uniqueness only for rows matching a condition, such as one active subscription per learner, while allowing many cancelled ones.',
    'Constraint violations are returned as errors with standard SQLSTATE codes (23502 not null, 23505 unique, 23514 check, 23503 foreign key) that applications map to 400 or 409 responses.',
  ],
  syntax: [
    {
      title: 'Declaring constraints',
      level: 'beginner',
      language: 'sql',
      code: `CREATE TABLE quiz_attempts (
  id BIGINT PRIMARY KEY,
  learner_id BIGINT NOT NULL REFERENCES learners (id) ON DELETE CASCADE,
  score INT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT score_range CHECK (score BETWEEN 0 AND 10)
);
ALTER TABLE learners ADD CONSTRAINT learners_email_key UNIQUE (email);`,
    },
  ],
  examples: [
    {
      title: 'NOT NULL, UNIQUE, CHECK and DEFAULT in action',
      level: 'beginner',
      language: 'sql',
      filename: 'basic-constraints.sql',
      code: `CREATE TABLE quiz_attempts (
  id INTEGER PRIMARY KEY,
  learner_email VARCHAR(254) NOT NULL,
  quiz_id VARCHAR(60) NOT NULL,
  score INTEGER NOT NULL CONSTRAINT score_range CHECK (score BETWEEN 0 AND 10),
  status VARCHAR(10) NOT NULL DEFAULT 'submitted' CONSTRAINT status_values CHECK (status IN ('submitted', 'graded')),
  CONSTRAINT one_attempt_per_quiz UNIQUE (learner_email, quiz_id)
);

INSERT INTO quiz_attempts (id, learner_email, quiz_id, score) VALUES (1, 'asha@example.com', 'joins', 8);
INSERT INTO quiz_attempts (id, learner_email, quiz_id, score) VALUES (2, NULL, 'joins', 7);
INSERT INTO quiz_attempts (id, learner_email, quiz_id, score) VALUES (3, 'ravi@example.com', 'joins', 12);
INSERT INTO quiz_attempts (id, learner_email, quiz_id, score, status) VALUES (4, 'ravi@example.com', 'joins', 6, 'lost');
INSERT INTO quiz_attempts (id, learner_email, quiz_id, score) VALUES (5, 'asha@example.com', 'joins', 9);

SELECT id, learner_email, quiz_id, score, status FROM quiz_attempts;`,
      output: `Error: NOT NULL constraint failed: quiz_attempts.learner_email

Error: CHECK constraint failed: score_range

Error: CHECK constraint failed: status_values

Error: UNIQUE constraint failed: quiz_attempts.learner_email, quiz_attempts.quiz_id

id  learner_email     quiz_id  score  status
--  ----------------  -------  -----  ---------
1   asha@example.com  joins    8      submitted`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL names the constraint in each message, for example: new row for relation "quiz_attempts" violates check constraint "score_range".',
        'Four of the five inserts are rejected, each by a different rule, and only the valid attempt is stored with status filled in by the DEFAULT.',
        'Named constraints make errors self-explanatory and let an API turn "one_attempt_per_quiz" into a 409 Conflict response with a helpful message instead of a 500.',
      ],
    },
    {
      title: 'Referential actions: RESTRICT, CASCADE and SET NULL',
      level: 'intermediate',
      language: 'sql',
      filename: 'referential-actions.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(100) NOT NULL);
CREATE TABLE mentors (id INTEGER PRIMARY KEY, name VARCHAR(100) NOT NULL);
CREATE TABLE enrollments (
  learner_id INTEGER NOT NULL REFERENCES learners (id) ON DELETE CASCADE,
  course VARCHAR(60) NOT NULL,
  mentor_id INTEGER REFERENCES mentors (id) ON DELETE SET NULL,
  PRIMARY KEY (learner_id, course)
);
CREATE TABLE invoices (
  id INTEGER PRIMARY KEY,
  learner_id INTEGER NOT NULL REFERENCES learners (id) ON DELETE RESTRICT
);

INSERT INTO learners (id, name) VALUES (1, 'Asha'), (2, 'Ravi');
INSERT INTO mentors (id, name) VALUES (1, 'Kiran');
INSERT INTO enrollments (learner_id, course, mentor_id) VALUES (1, 'SQL', 1), (1, 'JDBC', NULL), (2, 'SQL', 1);
INSERT INTO invoices (id, learner_id) VALUES (500, 2);

DELETE FROM mentors WHERE id = 1;          -- SET NULL: enrollments keep their rows
DELETE FROM learners WHERE id = 1;         -- CASCADE: Asha's enrollments go with her
DELETE FROM learners WHERE id = 2;         -- RESTRICT: Ravi has an invoice

SELECT learner_id, course, COALESCE(CAST(mentor_id AS VARCHAR(10)), 'none') AS mentor FROM enrollments;
SELECT id, name FROM learners;`,
      output: `Error: FOREIGN KEY constraint failed

learner_id  course  mentor
----------  ------  ------
2           SQL     none

id  name
--  ----
2   Ravi`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53 with PRAGMA foreign_keys = ON. PostgreSQL reports the blocked delete as: update or delete on table "learners" violates foreign key constraint "invoices_learner_id_fkey" on table "invoices".',
        'Deleting the mentor sets mentor_id to NULL in Ravi\'s enrollment, because losing a mentor should not delete enrollments. Deleting Asha removes her two enrollments in the same statement.',
        'Ravi cannot be deleted while an invoice references him: financial records must be kept, so RESTRICT forces the application to archive or anonymise him instead. Pick each action from the business meaning, not by habit.',
      ],
    },
    {
      title: 'Partial unique index: one active mentorship per learner',
      level: 'advanced',
      language: 'sql',
      filename: 'partial-unique.sql',
      code: `CREATE TABLE mentorships (
  id INTEGER PRIMARY KEY,
  learner_id INTEGER NOT NULL,
  mentor VARCHAR(60) NOT NULL,
  status VARCHAR(10) NOT NULL CHECK (status IN ('active', 'ended'))
);
CREATE UNIQUE INDEX one_active_mentorship ON mentorships (learner_id) WHERE status = 'active';

INSERT INTO mentorships (id, learner_id, mentor, status) VALUES (1, 7, 'Kiran', 'ended');
INSERT INTO mentorships (id, learner_id, mentor, status) VALUES (2, 7, 'Divya', 'ended');
INSERT INTO mentorships (id, learner_id, mentor, status) VALUES (3, 7, 'Arjun', 'active');
INSERT INTO mentorships (id, learner_id, mentor, status) VALUES (4, 7, 'Neha', 'active');

-- Switching mentors: end the current one first, then start the new one
UPDATE mentorships SET status = 'ended' WHERE learner_id = 7 AND status = 'active';
INSERT INTO mentorships (id, learner_id, mentor, status) VALUES (4, 7, 'Neha', 'active');

SELECT id, mentor, status FROM mentorships WHERE learner_id = 7 ORDER BY id;`,
      output: `Error: UNIQUE constraint failed: mentorships.learner_id

id  mentor  status
--  ------  ------
1   Kiran   ended
2   Divya   ended
3   Arjun   ended
4   Neha    active`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53, which supports partial indexes like PostgreSQL. MySQL has no partial indexes; a common workaround is a unique index on a generated column that is NULL for ended rows.',
        'The index only contains rows where status is \'active\', so any number of ended mentorships are allowed but a second active one is rejected, even if two requests try at the same moment.',
        'Switching mentors works by ending the old row before inserting the new one. In real code run both statements in one transaction so the learner is never left without a mentor if the insert fails.',
      ],
    },
  ],
  lineByLine: [
    { code: 'CONSTRAINT score_range CHECK (score BETWEEN 0 AND 10)', note: 'A named rule checked on every write.' },
    { code: 'ON DELETE SET NULL', note: 'Clears the reference instead of deleting the child.' },
    { code: 'CREATE UNIQUE INDEX ... WHERE status = \'active\';', note: 'Uniqueness only among active rows.' },
  ],
  realWorld: [
    'TUC\'s quiz_attempts table checks that score is between 0 and the question count, enrollments cascade when a learner is deleted, and a partial unique index allows only one active mentorship per learner.',
  ],
  mistakes: [
    { mistake: 'Using CASCADE everywhere.', fix: 'Choose the action from what the data means.' },
    { mistake: 'Leaving constraints unnamed.', fix: 'Name them for clear errors and easy migrations.' },
    { mistake: 'Checking uniqueness with a SELECT before INSERT.', fix: 'Rely on a UNIQUE constraint; the check races.' },
  ],
  bestPractices: [
    'Name your constraints.',
    'Choose referential actions deliberately.',
    'Map constraint errors to clear API responses.',
  ],
  interview: [
    { level: 'beginner', question: 'What constraint types does SQL provide?', answer: 'NOT NULL requires a value, UNIQUE forbids duplicates, PRIMARY KEY combines both, FOREIGN KEY requires a matching parent row, CHECK validates an expression on the row, and DEFAULT fills omitted columns.' },
    { level: 'beginner', question: 'Why is checking for duplicates with SELECT before INSERT not enough?', answer: 'Two concurrent requests can both see no row and both insert; only a UNIQUE constraint or index is checked atomically, so the second insert fails and the application handles the conflict.' },
    { level: 'intermediate', question: 'Explain ON DELETE CASCADE, RESTRICT and SET NULL.', answer: 'CASCADE deletes the child rows with the parent, RESTRICT or NO ACTION refuses the delete while children exist, and SET NULL keeps the children but clears their reference to the deleted parent.' },
    { level: 'intermediate', question: 'What is a partial unique index?', answer: 'A unique index that only includes rows matching a WHERE condition, enforcing rules like one active subscription per user while allowing any number of inactive rows.' },
    { level: 'advanced', question: 'How should an API respond to constraint violations?', answer: 'Map the SQLSTATE or constraint name to a client error, such as 409 Conflict for a unique violation or 422 for a check failure, with a clear message, and log unexpected violations as bugs.' },
    { level: 'scenario', question: 'A table has duplicate emails from before a UNIQUE constraint existed. How do you add the constraint?', answer: 'Find duplicates with GROUP BY email HAVING COUNT(*) > 1, merge or fix them with the business owners, then add the constraint, building the unique index concurrently in PostgreSQL to avoid long locks.' },
    { level: 'production', question: 'Do UNIQUE constraints allow several NULL values?', answer: 'In PostgreSQL and MySQL yes, because NULLs are not equal to each other; PostgreSQL 15 added NULLS NOT DISTINCT to treat NULLs as equal when only one missing value should be allowed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rules', task: 'Add named NOT NULL, UNIQUE and CHECK constraints to a quiz table.', expected: 'Invalid rows are rejected.' },
    { level: 'intermediate', title: 'Deletes', task: 'Choose CASCADE, RESTRICT or SET NULL for three foreign keys and justify each.', expected: 'Deletes behave as designed.' },
    { level: 'advanced', title: 'Partial', task: 'Enforce one active mentorship per learner with a partial unique index.', expected: 'A second active row fails.' },
  ],
  quiz: [
    { question: 'Which constraint validates an expression such as score BETWEEN 0 AND 10?', options: ['UNIQUE', 'CHECK', 'DEFAULT'], answer: 1, explanation: 'CHECK accepts any boolean condition on the row.' },
    { question: 'What does ON DELETE CASCADE do?', options: ['Blocks the delete', 'Deletes the child rows too', 'Sets children to NULL'], answer: 1, explanation: 'Children are removed with the parent.' },
    { question: 'Why is a UNIQUE constraint safer than checking with SELECT first?', options: ['It is shorter', 'It is enforced atomically under concurrency', 'It avoids indexes'], answer: 1, explanation: 'Two requests cannot both pass it.' },
  ],
  diagrams: [],
};
