import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'tables',
  title: 'Tables',
  level: 'beginner',
  minutes: 15,
  summary: 'Creating and changing tables: CREATE TABLE with suitable data types, why money needs exact numbers rather than floating point, ALTER TABLE to add, rename and drop columns, DROP TABLE, and changing a live table in PostgreSQL without breaking running code.',

  definition: [
    'A table is a named set of rows with a fixed list of columns, each with a data type and optional constraints; CREATE TABLE defines it, ALTER TABLE changes its structure, and DROP TABLE deletes it together with all its data.',
  ],
  why: [
    'Column types decide what can be stored, how much space it takes, how values compare and sort, and whether arithmetic is exact; a wrong choice, such as floating point for prices or text for dates, causes bugs that are hard to fix once data exists.',
  ],
  internals: [
    'Common types: INTEGER and BIGINT for whole numbers, NUMERIC(p, s) or DECIMAL for exact amounts, VARCHAR(n) and TEXT for strings, BOOLEAN, DATE, TIMESTAMP WITH TIME ZONE (timestamptz in PostgreSQL), and JSON or JSONB for documents.',
    'Exactness: REAL and DOUBLE PRECISION are binary floating point and cannot represent 0.1 exactly; money is stored as NUMERIC or as an integer count of the smallest unit, such as paise.',
    'ALTER TABLE: add a column (with a default for existing rows), rename columns or tables, change types with a conversion, add or drop constraints; some changes rewrite the whole table and lock it.',
    'DROP and TRUNCATE: DROP TABLE removes the definition and data, DROP TABLE IF EXISTS avoids an error when it is missing, and foreign keys from other tables block the drop unless CASCADE is given.',
    'Dialects: PostgreSQL has transactional DDL (a failed migration rolls back entirely), MySQL commits DDL implicitly, and SQLite uses flexible type affinity unless a table is declared STRICT.',
  ],
  syntax: [
    {
      title: 'Common column types',
      level: 'beginner',
      language: 'sql',
      code: `CREATE TABLE certificates (
  id BIGINT PRIMARY KEY,
  learner_id BIGINT NOT NULL,
  course_title VARCHAR(120) NOT NULL,
  fee NUMERIC(10, 2) NOT NULL,             -- exact money
  issued_at TIMESTAMP WITH TIME ZONE NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB                           -- PostgreSQL; JSON in MySQL
);`,
    },
  ],
  examples: [
    {
      title: 'Creating, altering and dropping a table',
      level: 'beginner',
      language: 'sql',
      filename: 'table-lifecycle.sql',
      code: `CREATE TABLE lessons (
  id INTEGER PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  minutes INTEGER NOT NULL
);

INSERT INTO lessons (id, title, minutes) VALUES (1, 'SELECT', 14), (2, 'Joins', 18);

ALTER TABLE lessons ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE lessons RENAME COLUMN minutes TO duration_minutes;
UPDATE lessons SET published = TRUE WHERE id = 1;

SELECT id, title, duration_minutes, CASE WHEN published THEN 'yes' ELSE 'no' END AS published
FROM lessons ORDER BY id;

DROP TABLE lessons;
SELECT COUNT(*) FROM lessons;`,
      output: `id  title   duration_minutes  published
--  ------  ----------------  ---------
1   SELECT  14                yes
2   Joins   18                no

Error: no such table: lessons`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL reports the last error as: relation "lessons" does not exist.',
        'ADD COLUMN with NOT NULL needs a DEFAULT so the existing rows get a value; RENAME COLUMN keeps the data and only changes the name, which still breaks any query using the old name.',
        'The CASE expression prints yes or no because SQLite displays booleans as 1 and 0 while psql shows t and f. After DROP TABLE the table and all its rows are gone, so the final SELECT fails.',
      ],
    },
    {
      title: 'Floating point versus exact amounts',
      level: 'intermediate',
      language: 'sql',
      filename: 'money-types.sql',
      code: `CREATE TABLE payments_float (amount DOUBLE PRECISION NOT NULL);
CREATE TABLE payments_paise (amount_paise INTEGER NOT NULL);

INSERT INTO payments_float (amount) VALUES (0.1), (0.1), (0.1);
INSERT INTO payments_paise (amount_paise) VALUES (10), (10), (10);

SELECT SUM(amount) AS float_total, SUM(amount) = 0.3 AS equals_point_three FROM payments_float;

SELECT SUM(amount_paise) AS total_paise, SUM(amount_paise) / 100 AS rupees, SUM(amount_paise) % 100 AS paise
FROM payments_paise;`,
      output: `float_total          equals_point_three
-------------------  ------------------
0.30000000000000004  0

total_paise  rupees  paise
-----------  ------  -----
30           0       30`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL prints the same float total and shows the comparison as f instead of 0.',
        'Three payments of 0.1 do not add up to exactly 0.3 in binary floating point, so totals and equality checks go wrong. Never store prices or balances in REAL, FLOAT or DOUBLE PRECISION.',
        'Integer paise are exact, and integer division and the remainder give rupees and paise. In PostgreSQL and MySQL, NUMERIC(10,2) is also exact; SQLite has no true decimal type, which is why the demo uses integers.',
      ],
    },
    {
      title: 'Changing a live table without downtime in PostgreSQL',
      level: 'advanced',
      language: 'sql',
      filename: 'expand-contract.sql',
      code: `-- Step 1 (expand): add a nullable column; this is a fast catalog-only change
ALTER TABLE learners ADD COLUMN display_name VARCHAR(100);

-- Step 2: deploy code that writes both name and display_name, then backfill in batches
UPDATE learners SET display_name = name
WHERE id IN (SELECT id FROM learners WHERE display_name IS NULL LIMIT 5000);
-- repeat until it reports UPDATE 0

-- Step 3: enforce NOT NULL without a long exclusive lock
ALTER TABLE learners ADD CONSTRAINT display_name_not_null CHECK (display_name IS NOT NULL) NOT VALID;
ALTER TABLE learners VALIDATE CONSTRAINT display_name_not_null;
ALTER TABLE learners ALTER COLUMN display_name SET NOT NULL;  -- uses the validated check, no full scan
ALTER TABLE learners DROP CONSTRAINT display_name_not_null;

-- Step 4 (contract): after all code reads display_name, remove the old column
ALTER TABLE learners DROP COLUMN name;`,
      output: `ALTER TABLE
UPDATE 5000
UPDATE 5000
UPDATE 1874
UPDATE 0
ALTER TABLE
ALTER TABLE
ALTER TABLE
ALTER TABLE
ALTER TABLE`,
      steps: [
        'PostgreSQL 12 or later; the output is illustrative of psql command tags for a table with 11,874 learners. Run each step as a separate migration, with an application deploy between steps 2 and 4.',
        'Adding a nullable column without a volatile default only changes the catalog. Backfilling in batches keeps each transaction short, so row locks and replication lag stay small.',
        'NOT VALID adds the check for new rows immediately; VALIDATE scans existing rows with a lighter lock, and since PostgreSQL 12 SET NOT NULL can use that validated check instead of scanning the table again under an exclusive lock.',
      ],
    },
  ],
  lineByLine: [
    { code: 'ALTER TABLE lessons ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE;', note: 'Existing rows receive the default.' },
    { code: 'SUM(amount_paise) % 100 AS paise', note: 'Integer arithmetic keeps money exact.' },
    { code: 'ALTER TABLE learners VALIDATE CONSTRAINT display_name_not_null;', note: 'Checks existing rows with a lighter lock.' },
  ],
  realWorld: [
    'TUC stores lesson durations as integer minutes, timestamps as timestamptz in UTC and certificate fees as integer paise, so no rounding errors appear in invoices.',
  ],
  mistakes: [
    { mistake: 'Storing money as FLOAT or DOUBLE.', fix: 'Use NUMERIC or integer minor units.' },
    { mistake: 'Storing dates as VARCHAR.', fix: 'Use DATE or TIMESTAMP WITH TIME ZONE.' },
    { mistake: 'Renaming or dropping a column in the same deploy that changes the code.', fix: 'Expand first, migrate code, then contract.' },
  ],
  bestPractices: [
    'Choose the narrowest type that fits the data.',
    'Use exact types for money.',
    'Change live tables in small, reversible steps.',
  ],
  interview: [
    { level: 'beginner', question: 'Why should money not be stored as a floating-point type?', answer: 'Binary floating point cannot represent most decimal fractions exactly, so sums and comparisons drift; NUMERIC or integer minor units give exact results for prices, balances and invoices.' },
    { level: 'beginner', question: 'What is the difference between VARCHAR(n) and TEXT?', answer: 'VARCHAR(n) enforces a maximum length while TEXT has none; in PostgreSQL both are stored the same way, so the choice is about validation, whereas older MySQL versions treat TEXT differently for indexing.' },
    { level: 'intermediate', question: 'Why use TIMESTAMP WITH TIME ZONE for events?', answer: 'It stores an absolute instant, normalised to UTC in PostgreSQL, so events from users in different zones compare and sort correctly, while a plain timestamp loses which zone the value was meant in.' },
    { level: 'intermediate', question: 'What happens to existing rows when you add a column?', answer: 'They get the column\'s DEFAULT, or NULL if there is none; adding NOT NULL without a default fails on a non-empty table, and in older engines some defaults force a full table rewrite.' },
    { level: 'advanced', question: 'What is the difference between DROP TABLE and TRUNCATE?', answer: 'DROP TABLE removes the table definition, its indexes and all data; TRUNCATE quickly removes all rows but keeps the table, its columns and constraints ready for new data.' },
    { level: 'scenario', question: 'You must rename a column used by a running application with no downtime. How?', answer: 'Add the new column, write to both, backfill old rows, switch reads to the new column in a deploy, and only then drop the old column, so every running version always finds the column it uses.' },
    { level: 'production', question: 'How does SQLite\'s typing differ from PostgreSQL\'s?', answer: 'SQLite uses type affinity, so a column declared INTEGER can still hold text unless the table is STRICT, while PostgreSQL rejects values that cannot be converted to the declared type.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Create', task: 'Create a lessons table with suitable types and alter it twice.', expected: 'Data survives the changes.' },
    { level: 'intermediate', title: 'Money', task: 'Store payments as integer paise and print rupee totals.', expected: 'Totals are exact.' },
    { level: 'advanced', title: 'Migration', task: 'Plan an expand-contract rename of a column.', expected: 'No step breaks running code.' },
  ],
  quiz: [
    { question: 'Which type is exact for prices?', options: ['DOUBLE PRECISION', 'REAL', 'NUMERIC(10, 2)'], answer: 2, explanation: 'NUMERIC stores decimal digits exactly.' },
    { question: 'What does DROP TABLE remove?', options: ['Only the rows', 'The table definition and all its data', 'Only the indexes'], answer: 1, explanation: 'The whole table is deleted.' },
    { question: 'What must ADD COLUMN ... NOT NULL have on a table with rows?', options: ['An index', 'A DEFAULT value', 'A foreign key'], answer: 1, explanation: 'Existing rows need a value.' },
  ],
  diagrams: [],
};
