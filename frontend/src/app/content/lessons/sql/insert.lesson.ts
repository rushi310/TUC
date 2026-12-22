import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'insert',
  title: 'INSERT',
  level: 'beginner',
  minutes: 15,
  summary: 'Adding rows with INSERT: single and multi-row VALUES, column lists and defaults, INSERT ... SELECT to copy or transform data, RETURNING generated values, and upserts with ON CONFLICT (PostgreSQL, SQLite) or ON DUPLICATE KEY UPDATE (MySQL) that make repeated writes idempotent.',

  definition: [
    'INSERT adds new rows to a table, either from literal VALUES or from the result of a SELECT; an upsert is an INSERT that, when it hits a unique-key conflict, updates the existing row or does nothing instead of failing.',
  ],
  why: [
    'Applications insert constantly, such as registrations, progress events and quiz attempts; batching cuts round trips, upserts let retried requests stay safe, and getting defaults and conflicts right avoids duplicate or half-filled data.',
  ],
  internals: [
    'Always name the columns: INSERT INTO t (a, b) VALUES (...) keeps working when columns are added and makes omitted columns take their DEFAULT.',
    'Multi-row VALUES inserts many rows in one statement and one round trip, which is far faster than one statement per row; very large loads use COPY (PostgreSQL) or LOAD DATA (MySQL).',
    'INSERT ... SELECT copies or transforms rows from a query, such as archiving old rows or building a summary table, without moving data through the application.',
    'Upserts: PostgreSQL and SQLite use ON CONFLICT (key) DO UPDATE SET col = excluded.col or DO NOTHING; MySQL uses ON DUPLICATE KEY UPDATE; all need a unique constraint to detect the conflict atomically.',
    'RETURNING (PostgreSQL, SQLite 3.35+, MariaDB) hands back generated ids and defaults; MySQL offers LAST_INSERT_ID() instead.',
  ],
  syntax: [
    {
      title: 'INSERT forms',
      level: 'beginner',
      language: 'sql',
      code: `INSERT INTO notes (learner_id, lesson, body) VALUES (7, 'joins', 'text');
INSERT INTO notes (learner_id, lesson, body) VALUES (7, 'a', 'x'), (7, 'b', 'y');
INSERT INTO archive_notes (learner_id, lesson, body)
  SELECT learner_id, lesson, body FROM notes WHERE created_at < '2025-01-01';
INSERT INTO lesson_progress (learner_id, lesson) VALUES (7, 'joins')
  ON CONFLICT (learner_id, lesson) DO NOTHING
  RETURNING learner_id;`,
    },
  ],
  examples: [
    {
      title: 'Column lists, defaults and multi-row inserts',
      level: 'beginner',
      language: 'sql',
      filename: 'insert-basics.sql',
      code: `CREATE TABLE notes (
  id INTEGER PRIMARY KEY,
  learner_id INTEGER NOT NULL,
  lesson VARCHAR(60) NOT NULL,
  body VARCHAR(500) NOT NULL,
  pinned INTEGER NOT NULL DEFAULT 0,
  visibility VARCHAR(10) NOT NULL DEFAULT 'private'
);

INSERT INTO notes (id, learner_id, lesson, body) VALUES (1, 7, 'joins', 'LEFT JOIN keeps unmatched rows');

INSERT INTO notes (id, learner_id, lesson, body, pinned) VALUES
  (2, 7, 'ctes', 'WITH names a subquery', 1),
  (3, 7, 'indexes', 'Composite order matters', 0),
  (4, 9, 'joins', 'ON vs WHERE in outer joins', 0);

INSERT INTO notes (id, learner_id, lesson) VALUES (5, 9, 'acid');

SELECT id, learner_id, lesson, pinned, visibility FROM notes ORDER BY id;`,
      output: `Error: NOT NULL constraint failed: notes.body

id  learner_id  lesson   pinned  visibility
--  ----------  -------  ------  ----------
1   7           joins    0       private
2   7           ctes     1       private
3   7           indexes  0       private
4   9           joins    0       private`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. In PostgreSQL declare pinned as BOOLEAN DEFAULT FALSE; the integer flag keeps this script identical in every engine.',
        'Columns left out of the column list receive their DEFAULT, so the first note is private and not pinned without the code saying so.',
        'One statement inserts three rows in one round trip. The last insert omits body, which has no default and is NOT NULL, so it is rejected and nothing from that statement is stored.',
      ],
    },
    {
      title: 'INSERT ... SELECT and RETURNING',
      level: 'intermediate',
      language: 'sql',
      filename: 'insert-select.sql',
      code: `CREATE TABLE quiz_attempts (id INTEGER PRIMARY KEY, learner_id INTEGER NOT NULL, quiz VARCHAR(40) NOT NULL, score INTEGER NOT NULL, taken_on DATE NOT NULL);
CREATE TABLE best_scores (learner_id INTEGER NOT NULL, quiz VARCHAR(40) NOT NULL, best INTEGER NOT NULL, attempts INTEGER NOT NULL, PRIMARY KEY (learner_id, quiz));
CREATE TABLE certificates (id INTEGER PRIMARY KEY, learner_id INTEGER NOT NULL, quiz VARCHAR(40) NOT NULL, issued_on DATE NOT NULL DEFAULT '2026-04-01');

INSERT INTO quiz_attempts (id, learner_id, quiz, score, taken_on) VALUES
  (1, 7, 'joins', 6, '2026-03-01'), (2, 7, 'joins', 9, '2026-03-04'), (3, 7, 'ctes', 8, '2026-03-06'),
  (4, 9, 'joins', 10, '2026-03-02'), (5, 9, 'ctes', 5, '2026-03-03'), (6, 9, 'ctes', 7, '2026-03-08');

INSERT INTO best_scores (learner_id, quiz, best, attempts)
SELECT learner_id, quiz, MAX(score), COUNT(*)
FROM quiz_attempts
GROUP BY learner_id, quiz;

SELECT learner_id, quiz, best, attempts FROM best_scores ORDER BY learner_id, quiz;

INSERT INTO certificates (id, learner_id, quiz)
SELECT 100 + ROW_NUMBER() OVER (ORDER BY learner_id, quiz), learner_id, quiz
FROM best_scores WHERE best >= 8
RETURNING id, learner_id, quiz, issued_on;`,
      output: `learner_id  quiz   best  attempts
----------  -----  ----  --------
7           ctes   8     1
7           joins  9     2
9           ctes   7     2
9           joins  10    1

id   learner_id  quiz   issued_on
---  ----------  -----  ----------
101  7           ctes   2026-04-01
102  7           joins  2026-04-01
103  9           joins  2026-04-01`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53 (RETURNING needs SQLite 3.35 or later). In MySQL, drop RETURNING and query the table afterwards.',
        'INSERT ... SELECT builds the summary table inside the database in one statement: no rows travel to the application and back.',
        'RETURNING shows the rows exactly as stored, including the default issue date, which saves a second query. The ids come from ROW_NUMBER here only to keep the script portable; normally an identity column would generate them.',
      ],
    },
    {
      title: 'Idempotent progress with upserts',
      level: 'advanced',
      language: 'sql',
      filename: 'upsert.sql',
      code: `CREATE TABLE lesson_progress (
  learner_id INTEGER NOT NULL,
  lesson VARCHAR(60) NOT NULL,
  completed_at VARCHAR(20) NOT NULL,
  times_completed INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (learner_id, lesson)
);

-- First completion from the laptop
INSERT INTO lesson_progress (learner_id, lesson, completed_at) VALUES (7, 'joins', '2026-03-01T10:00Z')
ON CONFLICT (learner_id, lesson)
DO UPDATE SET completed_at = excluded.completed_at, times_completed = lesson_progress.times_completed + 1;

-- The phone retries the same request, then the learner redoes the lesson later
INSERT INTO lesson_progress (learner_id, lesson, completed_at) VALUES (7, 'joins', '2026-03-01T10:00Z')
ON CONFLICT (learner_id, lesson) DO NOTHING;
INSERT INTO lesson_progress (learner_id, lesson, completed_at) VALUES (7, 'joins', '2026-03-09T18:30Z')
ON CONFLICT (learner_id, lesson)
DO UPDATE SET completed_at = excluded.completed_at, times_completed = lesson_progress.times_completed + 1;

-- Only move the timestamp forward: an out-of-order old event is ignored
INSERT INTO lesson_progress (learner_id, lesson, completed_at) VALUES (7, 'joins', '2026-03-05T08:00Z')
ON CONFLICT (learner_id, lesson)
DO UPDATE SET completed_at = excluded.completed_at
WHERE excluded.completed_at > lesson_progress.completed_at;

SELECT learner_id, lesson, completed_at, times_completed FROM lesson_progress;`,
      output: `learner_id  lesson  completed_at       times_completed
----------  ------  -----------------  ---------------
7           joins   2026-03-09T18:30Z  2`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53 (upserts need SQLite 3.24 or later, PostgreSQL 9.5 or later). The MySQL equivalent is INSERT ... ON DUPLICATE KEY UPDATE completed_at = VALUES(completed_at), or the row alias form in MySQL 8.0.19 and later.',
        'excluded refers to the row that was proposed for insertion. DO NOTHING turns the retried request into a no-op, so a network retry never creates a second row.',
        'The WHERE on DO UPDATE makes the write conditional: the late-arriving event from 5 March is older than the stored 9 March value, so nothing changes. Timestamps are ISO strings here so they compare correctly in every engine; use timestamptz in PostgreSQL.',
      ],
    },
  ],
  lineByLine: [
    { code: 'INSERT INTO notes (id, learner_id, lesson, body) VALUES (...)', note: 'Omitted columns take their DEFAULT.' },
    { code: 'ON CONFLICT (learner_id, lesson) DO NOTHING', note: 'Makes a retried insert harmless.' },
    { code: 'WHERE excluded.completed_at > lesson_progress.completed_at', note: 'Upserts can be conditional.' },
  ],
  realWorld: [
    'TUC records lesson completion with an upsert keyed on learner and lesson, so a retried request or a second device marking the same lesson updates the timestamp instead of creating a duplicate.',
  ],
  mistakes: [
    { mistake: 'Inserting rows one statement at a time in a loop.', fix: 'Use multi-row VALUES or COPY.' },
    { mistake: 'INSERT without a column list.', fix: 'Name the columns so schema changes do not break it.' },
    { mistake: 'Checking for a row before inserting it.', fix: 'Use a unique key with ON CONFLICT.' },
  ],
  bestPractices: [
    'Name columns in every INSERT.',
    'Batch rows into multi-row inserts.',
    'Use upserts for idempotent writes.',
  ],
  interview: [
    { level: 'beginner', question: 'Why should an INSERT always list its columns?', answer: 'Without a column list values are matched by position, so adding or reordering columns breaks the statement or silently stores data in the wrong column; a list also lets omitted columns take defaults.' },
    { level: 'beginner', question: 'How do you insert many rows efficiently?', answer: 'Batch them into multi-row VALUES statements or driver batch APIs inside one transaction, and for bulk loads use COPY in PostgreSQL or LOAD DATA in MySQL, avoiding one round trip and commit per row.' },
    { level: 'intermediate', question: 'What is INSERT ... SELECT used for?', answer: 'Copying or transforming data inside the database, such as archiving rows, filling a summary table or migrating columns, without fetching rows into application memory.' },
    { level: 'intermediate', question: 'What is an upsert and why is it useful?', answer: 'An insert that updates or ignores the existing row on a unique conflict; it makes writes idempotent, so retries and duplicate events cannot create extra rows, and it avoids racy check-then-insert code.' },
    { level: 'advanced', question: 'What does excluded mean in ON CONFLICT DO UPDATE?', answer: 'It is the row that was proposed for insertion, so excluded.col reads the new value while the table name reads the existing row, letting you merge both, such as adding counts or keeping the latest timestamp.' },
    { level: 'scenario', question: 'A mobile client may send the same progress event several times and out of order. How do you store it safely?', answer: 'Key the table on learner and lesson, insert with ON CONFLICT, and only update when the incoming timestamp is newer, so duplicates are ignored and old events cannot overwrite newer state.' },
    { level: 'production', question: 'How do you get a generated id back after an insert?', answer: 'Use RETURNING in PostgreSQL, SQLite or MariaDB, LAST_INSERT_ID() in MySQL, or the JDBC getGeneratedKeys API, which avoids a separate SELECT that could pick up another session\'s row.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Batch', task: 'Insert ten notes with one multi-row statement.', expected: 'One statement, ten rows.' },
    { level: 'intermediate', title: 'Summary', task: 'Build a best-score table with INSERT ... SELECT.', expected: 'Values match the source data.' },
    { level: 'advanced', title: 'Upsert', task: 'Make progress writes idempotent and ignore older events.', expected: 'Repeated and stale writes change nothing.' },
  ],
  quiz: [
    { question: 'What happens to columns left out of an INSERT column list?', options: ['The insert fails', 'They receive their DEFAULT or NULL', 'They copy the previous row'], answer: 1, explanation: 'Defaults fill omitted columns.' },
    { question: 'Which clause makes an insert ignore a duplicate key in PostgreSQL?', options: ['IGNORE DUPLICATES', 'ON CONFLICT DO NOTHING', 'WHERE NOT EXISTS ONLY'], answer: 1, explanation: 'ON CONFLICT handles unique violations.' },
    { question: 'What does RETURNING give you?', options: ['The previous row', 'Values of the inserted rows', 'The query plan'], answer: 1, explanation: 'Generated keys and defaults come back.' },
  ],
  diagrams: [],
};
