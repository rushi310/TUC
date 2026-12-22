import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'keys',
  title: 'Keys',
  level: 'beginner',
  minutes: 15,
  summary: 'How rows are identified and linked: primary keys that are unique and never NULL, foreign keys that reference another table, natural keys versus surrogate keys, composite keys for link tables, and choosing between sequential integers and UUIDs.',

  definition: [
    'A key is a column or set of columns that identifies rows: the primary key uniquely identifies each row in its table, a foreign key holds the primary key value of a related row in another table, and a candidate key is any column set that could serve as the primary key.',
  ],
  why: [
    'Keys are what make tables relational; a missing primary key allows duplicate rows that cannot be updated reliably, and a wrong key choice, such as using an email address that later changes, forces costly updates across every table that references it.',
  ],
  internals: [
    'Primary key: unique and NOT NULL, one per table, and automatically indexed; it can be a single column or a composite of several columns.',
    'Foreign key: a column whose values must match an existing primary or unique key in the referenced table (or be NULL), which the database checks on every insert, update and delete.',
    'Natural versus surrogate: a natural key comes from the data (email, ISBN, country code); a surrogate key is a generated id with no meaning; surrogates never change, so most tables use them and keep natural keys as UNIQUE constraints.',
    'Composite keys: link tables such as enrollments often use (learner_id, course_id) as the primary key, which also prevents duplicate enrollments.',
    'Generating ids: PostgreSQL uses GENERATED ... AS IDENTITY or sequences, MySQL uses AUTO_INCREMENT, and UUIDs (for example gen_random_uuid()) avoid a central counter and hide row counts, at the cost of larger and less index-friendly values.',
  ],
  syntax: [
    {
      title: 'Declaring keys',
      level: 'beginner',
      language: 'sql',
      code: `CREATE TABLE enrollments (
  learner_id BIGINT NOT NULL REFERENCES learners (id),   -- foreign key
  course_id BIGINT NOT NULL REFERENCES courses (id),     -- foreign key
  enrolled_on DATE NOT NULL,
  PRIMARY KEY (learner_id, course_id)                    -- composite primary key
);
CREATE INDEX enrollments_course_id_idx ON enrollments (course_id);`,
    },
  ],
  examples: [
    {
      title: 'Primary keys and composite keys',
      level: 'beginner',
      language: 'sql',
      filename: 'primary-keys.sql',
      code: `CREATE TABLE learners (
  id INTEGER PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE
);
CREATE TABLE enrollments (
  learner_id INTEGER NOT NULL,
  course_id INTEGER NOT NULL,
  enrolled_on DATE NOT NULL,
  PRIMARY KEY (learner_id, course_id)
);

INSERT INTO learners (id, email) VALUES (1, 'asha@example.com'), (2, 'ravi@example.com');
INSERT INTO learners (id, email) VALUES (1, 'meera@example.com');
INSERT INTO learners (id, email) VALUES (3, 'asha@example.com');

INSERT INTO enrollments (learner_id, course_id, enrolled_on) VALUES (1, 10, '2026-03-01'), (1, 11, '2026-03-02'), (2, 10, '2026-03-02');
INSERT INTO enrollments (learner_id, course_id, enrolled_on) VALUES (1, 10, '2026-03-09');

SELECT learner_id, course_id, enrolled_on FROM enrollments ORDER BY learner_id, course_id;`,
      output: `Error: UNIQUE constraint failed: learners.id

Error: UNIQUE constraint failed: learners.email

Error: UNIQUE constraint failed: enrollments.learner_id, enrollments.course_id

learner_id  course_id  enrolled_on
----------  ---------  -----------
1           10         2026-03-01
1           11         2026-03-02
2           10         2026-03-02`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL reports the three errors as: duplicate key value violates unique constraint "learners_pkey", "learners_email_key" and "enrollments_pkey".',
        'The second learners insert reuses id 1 and the third reuses an email: both are rejected because the primary key and the UNIQUE email are candidate keys that must stay unique.',
        'The composite primary key (learner_id, course_id) allows a learner in many courses and a course with many learners, but never the same pair twice, so a double click on Enroll cannot create a duplicate row.',
      ],
    },
    {
      title: 'Surrogate keys survive a change of email',
      level: 'intermediate',
      language: 'sql',
      filename: 'surrogate-keys.sql',
      code: `CREATE TABLE learners (
  id INTEGER PRIMARY KEY,                      -- surrogate key: never changes
  email VARCHAR(254) NOT NULL UNIQUE           -- natural key: kept unique, free to change
);
CREATE TABLE certificates (
  id INTEGER PRIMARY KEY,
  learner_id INTEGER NOT NULL REFERENCES learners (id),
  course VARCHAR(60) NOT NULL
);

INSERT INTO learners (id, email) VALUES (1, 'asha@oldmail.example');
INSERT INTO certificates (id, learner_id, course) VALUES (100, 1, 'SQL'), (101, 1, 'Spring Boot');

UPDATE learners SET email = 'asha@newmail.example' WHERE id = 1;

SELECT c.id, l.email, c.course
FROM certificates c JOIN learners l ON l.id = c.learner_id
ORDER BY c.id;

INSERT INTO certificates (id, learner_id, course) VALUES (102, 7, 'Java');`,
      output: `id   email                 course
---  --------------------  -----------
100  asha@newmail.example  SQL
101  asha@newmail.example  Spring Boot

Error: FOREIGN KEY constraint failed`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53 with PRAGMA foreign_keys = ON.',
        'Certificates store only the learner\'s id, so changing the email is a single-row update and every certificate still joins to the right learner. With email as the primary key, every referencing row in every table would need updating.',
        'The last insert refers to learner 7, which does not exist, so the foreign key rejects it. Foreign keys are not indexed automatically in PostgreSQL; add an index on certificates (learner_id) if you join or delete by it.',
      ],
    },
    {
      title: 'Identity columns, UUIDs and RETURNING in PostgreSQL',
      level: 'advanced',
      language: 'sql',
      filename: 'generated-keys.sql',
      code: `CREATE TABLE courses (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  title VARCHAR(120) NOT NULL
);

CREATE TABLE share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),   -- built in since PostgreSQL 13
  course_id BIGINT NOT NULL REFERENCES courses (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX share_links_course_id_idx ON share_links (course_id);

INSERT INTO courses (slug, title) VALUES ('sql', 'SQL and Databases'), ('jwt', 'JWT in Depth')
RETURNING id, slug;

INSERT INTO share_links (course_id) VALUES (1) RETURNING id;

INSERT INTO courses (id, slug, title) VALUES (5, 'manual', 'Manual id');`,
      output: ` id | slug
----+------
  1 | sql
  2 | jwt
(2 rows)

INSERT 0 2
                  id
--------------------------------------
 3f0c8a52-6c1e-4b8e-9a77-2d3e5b1f9c40
(1 row)

INSERT 0 1
ERROR:  cannot insert a non-DEFAULT value into column "id"
DETAIL:  Column "id" is an identity column defined as GENERATED ALWAYS.
HINT:  Use OVERRIDING SYSTEM VALUE to override.`,
      steps: [
        'PostgreSQL 13 or later; the psql output is illustrative and the UUID differs on every run. MySQL uses BIGINT AUTO_INCREMENT and UUID() instead.',
        'GENERATED ALWAYS AS IDENTITY creates and owns a sequence, and RETURNING hands the generated keys back in the same round trip, which is how JDBC getGeneratedKeys and ORMs learn new ids.',
        'Sequential ids are compact and keep new rows at the end of the index; random UUIDs can be generated anywhere and do not reveal how many rows exist, but scatter inserts across the index. UUIDv7 (time-ordered, uuidv7() in PostgreSQL 18) combines both benefits.',
      ],
    },
  ],
  lineByLine: [
    { code: 'PRIMARY KEY (learner_id, course_id)', note: 'A composite key that blocks duplicate pairs.' },
    { code: 'learner_id INTEGER NOT NULL REFERENCES learners (id)', note: 'A foreign key checked on every write.' },
    { code: 'RETURNING id, slug;', note: 'Returns generated keys without a second query.' },
  ],
  realWorld: [
    'TUC\'s learners have a surrogate id with email as a UNIQUE natural key, so a learner can change their email without touching their enrollments, progress or certificates.',
  ],
  mistakes: [
    { mistake: 'Using email or username as the primary key.', fix: 'Use a surrogate id and a UNIQUE natural key.' },
    { mistake: 'Tables without a primary key.', fix: 'Every table needs one, even link tables.' },
    { mistake: 'Forgetting indexes on foreign keys.', fix: 'Index foreign key columns used in joins and deletes.' },
  ],
  bestPractices: [
    'Give every table a primary key.',
    'Prefer surrogate keys and keep natural keys unique.',
    'Index foreign key columns used in joins.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a primary key?', answer: 'A column or column set whose values are unique and never NULL, used to identify each row; the database enforces it and builds an index on it automatically.' },
    { level: 'beginner', question: 'What does a foreign key guarantee?', answer: 'Every non-null value in the column matches an existing key in the referenced table, so the database rejects references to missing rows and controls what happens when referenced rows are deleted.' },
    { level: 'intermediate', question: 'Compare natural and surrogate keys.', answer: 'Natural keys come from real data and can change or be reused; surrogate keys are meaningless generated ids that stay stable, so most designs use a surrogate primary key plus unique constraints on natural keys.' },
    { level: 'intermediate', question: 'When is a composite primary key appropriate?', answer: 'For link tables and dependent rows where the combination of columns identifies the row, such as learner and course in enrollments, because the key also prevents duplicate combinations.' },
    { level: 'advanced', question: 'What are the trade-offs between sequential ids and UUIDs?', answer: 'Sequential ids are small and insert in order but expose counts and need a central generator; random UUIDs are globally unique and opaque but larger and scatter index inserts, which time-ordered UUIDv7 reduces.' },
    { level: 'scenario', question: 'Users report enrolling twice in a course after double-clicking. How do you fix it at the database level?', answer: 'Add a unique or composite primary key on learner and course, handle the unique-violation error as already enrolled, or use an upsert, so concurrent requests cannot both insert.' },
    { level: 'production', question: 'Why does PostgreSQL not index foreign keys automatically, and when should you add one?', answer: 'Only the referenced key needs an index for the check; add one on the referencing column when you join on it or delete parent rows, otherwise each delete scans the whole child table.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Keys', task: 'Add primary, unique and composite keys to a learners and enrollments schema.', expected: 'Duplicate inserts fail.' },
    { level: 'intermediate', title: 'Surrogate', task: 'Change a learner\'s email and show joins still work.', expected: 'No other table changes.' },
    { level: 'advanced', title: 'Generated ids', task: 'Insert rows with an identity column and RETURNING.', expected: 'The new ids come back in one query.' },
  ],
  quiz: [
    { question: 'What two properties must a primary key have?', options: ['Indexed and text', 'Unique and not NULL', 'Numeric and positive'], answer: 1, explanation: 'Each row must be uniquely identifiable.' },
    { question: 'What does a composite key on (learner_id, course_id) prevent?', options: ['Any learner joining two courses', 'Duplicate enrollments for the same pair', 'NULL course titles'], answer: 1, explanation: 'The pair must be unique.' },
    { question: 'Why prefer a surrogate key over email?', options: ['Emails are too short', 'Surrogate ids never need to change', 'Emails cannot be indexed'], answer: 1, explanation: 'Stable keys avoid cascading updates.' },
  ],
  diagrams: [],
};
