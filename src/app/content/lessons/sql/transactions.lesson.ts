import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'transactions',
  title: 'Transactions',
  level: 'advanced',
  minutes: 16,
  summary: 'Grouping statements into all-or-nothing units: BEGIN, COMMIT and ROLLBACK, autocommit mode, savepoints for partial rollback, how PostgreSQL and SQLite differ after an error inside a transaction, keeping transactions short, and handling transactions from application code.',

  definition: [
    'A transaction is a sequence of SQL statements executed as a single unit: either all of its changes become permanent with COMMIT, or none of them do with ROLLBACK (or on failure), and other sessions never see its uncommitted work under the default isolation levels.',
  ],
  why: [
    'Real operations touch several rows or tables, such as taking a seat and creating an enrollment; without a transaction a crash or error halfway leaves inconsistent data, and long-running transactions cause lock waits, bloat and outages.',
  ],
  internals: [
    'Autocommit: by default each statement is its own transaction; BEGIN (or START TRANSACTION) opens an explicit one that lasts until COMMIT or ROLLBACK.',
    'SAVEPOINT name marks a point inside a transaction; ROLLBACK TO SAVEPOINT name undoes work after it while keeping earlier work, and RELEASE SAVEPOINT forgets it.',
    'Errors: in PostgreSQL any error aborts the whole transaction, and every later statement fails until ROLLBACK (or ROLLBACK TO a savepoint); SQLite and MySQL roll back only the failing statement and let the transaction continue.',
    'Keep transactions short: never wait for user input or slow HTTP calls inside one, because it holds locks and, in PostgreSQL, prevents vacuum from cleaning old row versions.',
    'Application code should use the driver\'s transaction API on a single connection (node-postgres client, JDBC setAutoCommit(false), Spring @Transactional) and always commit or roll back in a finally path.',
  ],
  syntax: [
    {
      title: 'Transaction syntax',
      level: 'beginner',
      language: 'sql',
      code: `BEGIN;                         -- or START TRANSACTION
  UPDATE ...;
  SAVEPOINT before_optional;
    INSERT ...;
  ROLLBACK TO SAVEPOINT before_optional;   -- undo only the optional part
  RELEASE SAVEPOINT before_optional;
COMMIT;                        -- or ROLLBACK to undo everything`,
    },
  ],
  examples: [
    {
      title: 'BEGIN, COMMIT and ROLLBACK',
      level: 'beginner',
      language: 'sql',
      filename: 'begin-commit.sql',
      code: `CREATE TABLE courses (id INTEGER PRIMARY KEY, title VARCHAR(30) NOT NULL, seats INTEGER NOT NULL CHECK (seats >= 0));
CREATE TABLE enrollments (learner_id INTEGER NOT NULL, course_id INTEGER NOT NULL REFERENCES courses (id), PRIMARY KEY (learner_id, course_id));
INSERT INTO courses (id, title, seats) VALUES (1, 'SQL', 2);

BEGIN;
UPDATE courses SET seats = seats - 1 WHERE id = 1;
INSERT INTO enrollments (learner_id, course_id) VALUES (10, 1);
COMMIT;

BEGIN;
UPDATE courses SET seats = seats - 1 WHERE id = 1;
INSERT INTO enrollments (learner_id, course_id) VALUES (11, 1);
ROLLBACK;   -- for example, the payment failed

SELECT c.seats, (SELECT COUNT(*) FROM enrollments) AS enrollments FROM courses c WHERE c.id = 1;`,
      output: `seats  enrollments
-----  -----------
1      1`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. MySQL accepts START TRANSACTION as well as BEGIN.',
        'The first transaction committed both changes together. The second was rolled back, so its seat decrement and enrollment were both undone: one seat left, one enrollment.',
        'Outside BEGIN, each statement commits on its own (autocommit), so a failure between the UPDATE and the INSERT would leave a seat taken with no enrollment.',
      ],
    },
    {
      title: 'Savepoints and error behaviour',
      level: 'intermediate',
      language: 'sql',
      filename: 'savepoints.sql',
      code: `CREATE TABLE questions (id INTEGER PRIMARY KEY, quiz VARCHAR(20) NOT NULL, prompt VARCHAR(60) NOT NULL UNIQUE);

BEGIN;
INSERT INTO questions (id, quiz, prompt) VALUES (1, 'joins', 'Which join keeps all left rows?');

SAVEPOINT q2;
INSERT INTO questions (id, quiz, prompt) VALUES (2, 'joins', 'Which join keeps all left rows?');
ROLLBACK TO SAVEPOINT q2;   -- duplicate prompt: skip only this question

SAVEPOINT q3;
INSERT INTO questions (id, quiz, prompt) VALUES (3, 'joins', 'What does CROSS JOIN produce?');
RELEASE SAVEPOINT q3;
COMMIT;

SELECT id, prompt FROM questions ORDER BY id;`,
      output: `Error: UNIQUE constraint failed: questions.prompt

id  prompt
--  -------------------------------
1   Which join keeps all left rows?
3   What does CROSS JOIN produce?`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. In psql the failed INSERT is followed by its own ERROR line before ROLLBACK TO SAVEPOINT recovers.',
        'Each question gets a savepoint, so the duplicate is undone on its own and questions 1 and 3 commit together. RELEASE SAVEPOINT keeps the work and removes the marker.',
        'The engines differ after an error. In PostgreSQL the duplicate key error aborts the transaction, and without the ROLLBACK TO every later statement fails with: current transaction is aborted, commands ignored until end of transaction block. SQLite and MySQL undo only the failing statement, so code that ignores errors can still commit half the work there.',
      ],
    },
    {
      title: 'Transactions from application code',
      level: 'advanced',
      language: 'javascript',
      filename: 'enroll-tx.js',
      code: `// Node.js 24 with node-postgres (pg 8); requires a running PostgreSQL 16 database
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function enroll(learnerId, courseId) {
  const client = await pool.connect();          // one connection for the whole transaction
  try {
    await client.query('BEGIN');
    const seat = await client.query(
      'UPDATE courses SET seats = seats - 1 WHERE id = $1 AND seats > 0 RETURNING seats',
      [courseId],
    );
    if (seat.rowCount === 0) {
      throw new Error('course is full');
    }
    await client.query('INSERT INTO enrollments (learner_id, course_id) VALUES ($1, $2)', [learnerId, courseId]);
    await client.query('COMMIT');
    return seat.rows[0].seats;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();                           // always return the connection to the pool
  }
}

enroll(10, 1)
  .then((left) => console.log('enrolled, seats left:', left))
  .catch((err) => console.error('enrollment failed:', err.message))
  .finally(() => pool.end());`,
      output: `enrolled, seats left: 1`,
      steps: [
        'Illustrative output, assuming course 1 had 2 seats; running it needs npm install pg and a DATABASE_URL pointing at a PostgreSQL database with these tables.',
        'All statements run on the same client. pool.query would pick a possibly different connection for each call, so BEGIN and COMMIT could land on different connections and the transaction would not cover the work.',
        'Every path ends the transaction: COMMIT on success, ROLLBACK in catch, and release in finally. A second run for the same learner fails with a duplicate key error and the seat decrement is rolled back with it.',
      ],
    },
  ],
  lineByLine: [
    { code: 'BEGIN; ... COMMIT;', note: 'Both changes become visible together.' },
    { code: 'ROLLBACK TO SAVEPOINT q2', note: 'Undo part of a transaction and continue.' },
    { code: 'const client = await pool.connect()', note: 'One connection per transaction.' },
  ],
  realWorld: [
    'TUC wraps enrollment (decrement seats, insert enrollment, write an activity row) in one transaction, and the quiz importer uses a savepoint per question so one bad question is skipped instead of failing the whole import.',
  ],
  mistakes: [
    { mistake: 'Running BEGIN and COMMIT through a pool\'s query method.', fix: 'Check out one client.' },
    { mistake: 'Calling external APIs inside a transaction.', fix: 'Do slow work before or after.' },
    { mistake: 'Ignoring errors and committing anyway.', fix: 'Roll back on any error.' },
  ],
  bestPractices: [
    'Group related writes in one transaction.',
    'Keep transactions short and free of external calls.',
    'Always end a transaction with COMMIT or ROLLBACK.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a database transaction?', answer: 'A group of statements treated as one unit that either commits all its changes together or rolls them all back, so other sessions never observe a half-finished operation.' },
    { level: 'beginner', question: 'What is autocommit?', answer: 'The default mode in which every statement runs as its own transaction and is committed immediately; an explicit BEGIN suspends it until COMMIT or ROLLBACK.' },
    { level: 'intermediate', question: 'What are savepoints for?', answer: 'They mark positions inside a transaction so you can roll back only the work done after a point, such as one failed row in an import, while keeping earlier work and continuing.' },
    { level: 'intermediate', question: 'How does PostgreSQL behave after an error inside a transaction?', answer: 'The transaction enters an aborted state, and every following statement is rejected until you issue ROLLBACK or roll back to a savepoint created before the error.' },
    { level: 'advanced', question: 'Why should transactions be short?', answer: 'Open transactions hold locks that block other writers, keep old row versions alive so vacuum cannot reclaim them, and tie up a pooled connection, so long ones cause waits, bloat and outages.' },
    { level: 'scenario', question: 'An endpoint calls a payment API between BEGIN and COMMIT and the database shows many idle in transaction sessions. What do you change?', answer: 'Move the external call outside the transaction, for example reserve within a short transaction, call the API, then commit the result in another, and set idle_in_transaction_session_timeout.' },
    { level: 'production', question: 'How do you use transactions correctly with a connection pool?', answer: 'Check out a single connection, run BEGIN, the statements and COMMIT on it, roll back on any error, and release the connection in a finally block, or use a framework helper that does this.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Enroll', task: 'Wrap a seat decrement and enrollment in one transaction.', expected: 'Rollback undoes both.' },
    { level: 'intermediate', title: 'Savepoints', task: 'Import questions with a savepoint per row.', expected: 'Bad rows are skipped.' },
    { level: 'advanced', title: 'Code', task: 'Implement a transaction with node-postgres that always releases its client.', expected: 'Every path commits or rolls back.' },
  ],
  quiz: [
    { question: 'What does ROLLBACK do?', options: ['Commits changes', 'Undoes all uncommitted changes in the transaction', 'Releases a savepoint'], answer: 1, explanation: 'Nothing from the transaction persists.' },
    { question: 'What happens in PostgreSQL after an error inside a transaction?', options: ['The statement is skipped', 'Further statements fail until rollback', 'It commits automatically'], answer: 1, explanation: 'The transaction is aborted.' },
    { question: 'What does ROLLBACK TO SAVEPOINT keep?', options: ['Nothing', 'Work done before the savepoint', 'Only the failed statement'], answer: 1, explanation: 'Only later work is undone.' },
  ],
  diagrams: ['db-transactions'],
};
