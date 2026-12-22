import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'normalization',
  title: 'Normalization',
  level: 'intermediate',
  minutes: 18,
  summary: 'Designing tables so each fact is stored once: update, insert and delete anomalies, functional dependencies, first, second and third normal form, Boyce-Codd normal form, decomposing a flat spreadsheet into related tables, and when deliberate denormalisation is worth its cost.',

  definition: [
    'Normalisation is the process of organising columns and tables so that every non-key fact depends on the key, the whole key and nothing but the key; each normal form (1NF, 2NF, 3NF, BCNF) removes a kind of redundancy that otherwise causes inconsistent data when rows are changed.',
  ],
  why: [
    'Redundant data drifts: a course title stored in every enrollment row will eventually be spelled two ways. Normalised schemas make updates single-row, keep data consistent and make constraints possible; knowing the rules also tells you when breaking them is a conscious trade-off.',
  ],
  internals: [
    'Anomalies: update (changing a fact in one row but not its copies), insert (cannot record a course until someone enrolls), delete (removing the last enrollment loses the course).',
    '1NF: atomic values, no repeating groups or comma-separated lists in a column, and each row identifiable by a key.',
    '2NF: in addition, no non-key column depends on only part of a composite key (course_title depends on course_id alone, not on (learner_id, course_id)).',
    '3NF: in addition, no non-key column depends on another non-key column (instructor_email depends on instructor_id, not on the course key directly); BCNF requires every determinant to be a candidate key.',
    'Denormalisation copies or precomputes data for read speed (counters, summary tables, JSON snapshots); do it deliberately, keep one source of truth, and maintain the copy with transactions, triggers or jobs.',
  ],
  syntax: [
    {
      title: 'Normal forms at a glance',
      level: 'beginner',
      language: 'text',
      code: `1NF  Atomic values, no repeating groups, rows identified by a key
     BAD: tags = 'sql,joins,ctes'      GOOD: lesson_tags(lesson_id, tag)
2NF  1NF + no column depends on PART of a composite key
     BAD: enrollments(learner_id, course_id, course_title)
3NF  2NF + no column depends on another non-key column
     BAD: courses(id, instructor_id, instructor_email)
BCNF Every determinant is a candidate key`,
    },
  ],
  examples: [
    {
      title: 'Spotting anomalies in a flat table',
      level: 'beginner',
      language: 'sql',
      filename: 'flat.sql',
      code: `CREATE TABLE enrollment_sheet (
  learner_email VARCHAR(40) NOT NULL,
  course_code VARCHAR(10) NOT NULL,
  course_title VARCHAR(30) NOT NULL,
  instructor VARCHAR(20) NOT NULL,
  PRIMARY KEY (learner_email, course_code)
);
INSERT INTO enrollment_sheet VALUES
  ('asha@example.com', 'SQL101', 'SQL Basics', 'Nisha'),
  ('ravi@example.com', 'SQL101', 'SQL Basics', 'Nisha'),
  ('asha@example.com', 'DOC201', 'Docker', 'Vikram');

-- Update anomaly: renaming the course in one row only
UPDATE enrollment_sheet SET course_title = 'SQL Fundamentals'
WHERE learner_email = 'asha@example.com' AND course_code = 'SQL101';
SELECT DISTINCT course_code, course_title FROM enrollment_sheet ORDER BY course_code, course_title;

-- Delete anomaly: Docker's only enrollment goes, and so does all knowledge of the course
DELETE FROM enrollment_sheet WHERE course_code = 'DOC201';
SELECT COUNT(*) AS docker_rows FROM enrollment_sheet WHERE course_code = 'DOC201';`,
      output: `course_code  course_title
-----------  ----------------
DOC201       Docker
SQL101       SQL Basics
SQL101       SQL Fundamentals

docker_rows
-----------
0`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'course_title and instructor depend only on course_code, which is part of the key, so the table violates 2NF and repeats them in every enrollment.',
        'After one partial update, SQL101 has two titles: the database now holds contradictory facts. Deleting Docker\'s only enrollment also deleted the course\'s title and instructor, and a new course cannot even be recorded until someone enrolls (the insert anomaly).',
      ],
    },
    {
      title: 'Decomposing to third normal form',
      level: 'intermediate',
      language: 'sql',
      filename: 'decompose.sql',
      code: `CREATE TABLE instructors (id INTEGER PRIMARY KEY, name VARCHAR(20) NOT NULL, email VARCHAR(40) NOT NULL UNIQUE);
CREATE TABLE courses (code VARCHAR(10) PRIMARY KEY, title VARCHAR(30) NOT NULL, instructor_id INTEGER NOT NULL REFERENCES instructors (id));
CREATE TABLE learners (id INTEGER PRIMARY KEY, email VARCHAR(40) NOT NULL UNIQUE);
CREATE TABLE enrollments (
  learner_id INTEGER NOT NULL REFERENCES learners (id),
  course_code VARCHAR(10) NOT NULL REFERENCES courses (code),
  enrolled_on DATE NOT NULL,
  PRIMARY KEY (learner_id, course_code)
);
INSERT INTO instructors (id, name, email) VALUES (1, 'Nisha', 'nisha@example.com'), (2, 'Vikram', 'vikram@example.com');
INSERT INTO courses (code, title, instructor_id) VALUES ('SQL101', 'SQL Basics', 1), ('DOC201', 'Docker', 2), ('K8S301', 'Kubernetes', 2);
INSERT INTO learners (id, email) VALUES (1, 'asha@example.com'), (2, 'ravi@example.com');
INSERT INTO enrollments (learner_id, course_code, enrolled_on) VALUES (1, 'SQL101', '2026-02-01'), (2, 'SQL101', '2026-02-03'), (1, 'DOC201', '2026-02-10');

-- One update renames the course everywhere
UPDATE courses SET title = 'SQL Fundamentals' WHERE code = 'SQL101';

-- Rebuild the original sheet with joins
SELECT l.email, c.code, c.title, i.name AS instructor
FROM enrollments e
JOIN learners l ON l.id = e.learner_id
JOIN courses c ON c.code = e.course_code
JOIN instructors i ON i.id = c.instructor_id
ORDER BY c.code, l.email;

-- Courses exist without enrollments, so no insert or delete anomaly
SELECT c.code, COUNT(e.learner_id) AS enrolled FROM courses c LEFT JOIN enrollments e ON e.course_code = c.code GROUP BY c.code ORDER BY c.code;`,
      output: `email             code    title             instructor
----------------  ------  ----------------  ----------
asha@example.com  DOC201  Docker            Vikram
asha@example.com  SQL101  SQL Fundamentals  Nisha
ravi@example.com  SQL101  SQL Fundamentals  Nisha

code    enrolled
------  --------
DOC201  1
K8S301  0
SQL101  2`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'Each fact now lives in one table: course titles in courses, instructor details in instructors (separate because instructor email depends on the instructor, not the course, which would break 3NF), and enrollments hold only keys plus enrolled_on, which depends on the whole key.',
        'Renaming SQL101 is a single-row update and every report sees it. Kubernetes exists with zero enrollments, and deleting an enrollment no longer deletes course data.',
      ],
    },
    {
      title: 'Deliberate denormalisation with a maintained counter',
      level: 'advanced',
      language: 'sql',
      filename: 'denormalise.sql',
      code: `CREATE TABLE enrollments (learner_id INTEGER NOT NULL, course_code VARCHAR(10) NOT NULL, completed_count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (learner_id, course_code));
CREATE TABLE completions (learner_id INTEGER NOT NULL, course_code VARCHAR(10) NOT NULL, lesson VARCHAR(20) NOT NULL, PRIMARY KEY (learner_id, course_code, lesson));
INSERT INTO enrollments (learner_id, course_code) VALUES (1, 'SQL101'), (2, 'SQL101');

-- Write path: record the completion and update the copy in the same transaction
BEGIN;
INSERT INTO completions (learner_id, course_code, lesson) VALUES (1, 'SQL101', 'select');
UPDATE enrollments SET completed_count = completed_count + 1 WHERE learner_id = 1 AND course_code = 'SQL101';
COMMIT;
BEGIN;
INSERT INTO completions (learner_id, course_code, lesson) VALUES (1, 'SQL101', 'joins');
UPDATE enrollments SET completed_count = completed_count + 1 WHERE learner_id = 1 AND course_code = 'SQL101';
COMMIT;

-- A buggy writer skips the counter
INSERT INTO completions (learner_id, course_code, lesson) VALUES (2, 'SQL101', 'select');

-- Reconciliation query compares the copy with the source of truth
SELECT e.learner_id, e.completed_count AS stored, COUNT(c.lesson) AS actual
FROM enrollments e LEFT JOIN completions c ON c.learner_id = e.learner_id AND c.course_code = e.course_code
GROUP BY e.learner_id, e.completed_count
HAVING e.completed_count <> COUNT(c.lesson);

-- Repair from the source of truth
UPDATE enrollments SET completed_count = (
  SELECT COUNT(*) FROM completions c WHERE c.learner_id = enrollments.learner_id AND c.course_code = enrollments.course_code
);
SELECT learner_id, completed_count FROM enrollments ORDER BY learner_id;`,
      output: `learner_id  stored  actual
----------  ------  ------
2           0       1

learner_id  completed_count
----------  ---------------
1           2
2           1`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'completed_count duplicates information that completions already holds, so dashboards can read it without counting rows. Completions stay the source of truth and the counter is a derived copy.',
        'Updating both in one transaction keeps them in step, but any writer that bypasses the rule creates drift, as learner 2 shows. A scheduled reconciliation query finds drift and a repair statement rebuilds the copy from the source.',
      ],
    },
  ],
  lineByLine: [
    { code: 'PRIMARY KEY (learner_id, course_code) with course_title', note: 'Partial dependency: violates 2NF.' },
    { code: 'courses(code, title, instructor_id) and instructors(id, email)', note: 'Transitive dependency removed for 3NF.' },
    { code: 'HAVING e.completed_count <> COUNT(c.lesson)', note: 'Detect drift in denormalised data.' },
  ],
  realWorld: [
    'TUC stores courses, lessons, learners and enrollments in separate tables in 3NF, and keeps one denormalised completed_count per enrollment, updated in the same transaction as each completion, for fast dashboards.',
  ],
  mistakes: [
    { mistake: 'Storing comma-separated lists in a column.', fix: 'Use a child table.' },
    { mistake: 'Copying titles and names into every row.', fix: 'Reference them by key.' },
    { mistake: 'Denormalising without a sync and repair plan.', fix: 'Keep one source of truth and reconcile.' },
  ],
  bestPractices: [
    'Store each fact in exactly one place.',
    'Decompose until non-key columns depend only on the key.',
    'Denormalise only with a measured need and a sync plan.',
  ],
  interview: [
    { level: 'beginner', question: 'What is normalisation and why does it matter?', answer: 'Organising tables so every fact is stored once and every non-key column depends only on the key, which prevents update, insert and delete anomalies that leave contradictory data.' },
    { level: 'beginner', question: 'What are update, insert and delete anomalies?', answer: 'Update anomalies leave copies of one fact disagreeing, insert anomalies stop you recording something until unrelated data exists, and delete anomalies lose facts when the last row that happened to hold them is removed.' },
    { level: 'intermediate', question: 'What does first normal form require?', answer: 'Each column holds a single atomic value, there are no repeating groups or delimited lists, and each row can be identified by a key; lists belong in a child table instead.' },
    { level: 'intermediate', question: 'What is the difference between 2NF and 3NF?', answer: '2NF removes columns that depend on only part of a composite key, while 3NF also removes columns that depend on another non-key column, such as an instructor email kept in the courses table.' },
    { level: 'advanced', question: 'What is BCNF?', answer: 'Boyce-Codd normal form strengthens 3NF by requiring that every column or set of columns that determines another column is itself a candidate key, which matters for tables with overlapping candidate keys.' },
    { level: 'scenario', question: 'The dashboard is slow because it counts completions for every enrollment. Should you denormalise?', answer: 'Possibly: first try indexes and query fixes, then if needed store a completed counter updated in the same transaction as each completion, and add a reconciliation job that detects and repairs drift.' },
    { level: 'production', question: 'When is denormalisation appropriate?', answer: 'When measured read performance requires it, such as counters, summary or reporting tables and read models, provided one table stays the source of truth and the copies are kept in sync transactionally or rebuilt regularly.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Anomalies', task: 'Demonstrate update and delete anomalies in a flat table.', expected: 'Contradictions are visible.' },
    { level: 'intermediate', title: 'Decompose', task: 'Split the sheet into 3NF tables and rebuild it with joins.', expected: 'Each fact is stored once.' },
    { level: 'advanced', title: 'Counter', task: 'Add a denormalised counter with reconciliation.', expected: 'Drift is detected and repaired.' },
  ],
  quiz: [
    { question: 'A column depending on part of a composite key violates?', options: ['1NF', '2NF', 'BCNF only'], answer: 1, explanation: '2NF forbids partial dependencies.' },
    { question: 'Storing \'sql,joins\' in one column violates?', options: ['1NF', '3NF only', 'No rule'], answer: 0, explanation: 'Values must be atomic.' },
    { question: 'What must denormalised data always have?', options: ['Its own primary key', 'A source of truth and sync plan', 'A trigger'], answer: 1, explanation: 'Copies drift without a plan.' },
  ],
  diagrams: [],
};
