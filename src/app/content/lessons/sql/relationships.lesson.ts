import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'relationships',
  title: 'Relationships',
  level: 'beginner',
  minutes: 16,
  summary: 'How tables are related: one-to-many with a foreign key on the many side, many-to-many through a junction table that can carry its own data, one-to-one by sharing a key, and self-referencing relationships such as course prerequisites, with queries that follow each kind.',

  definition: [
    'A relationship describes how rows in one table correspond to rows in another: one-to-one (each row matches at most one), one-to-many (one parent, many children) and many-to-many (rows on both sides match many), implemented with foreign keys and junction tables.',
  ],
  why: [
    'Getting the cardinality right decides whether data can be stored at all: put a course_id column on learners and a learner can only ever take one course; model enrollments correctly and the same schema supports progress, certificates and reports.',
  ],
  internals: [
    'One-to-many: the foreign key lives on the "many" side, so lessons have a course_id; a course can have zero or more lessons and each lesson belongs to exactly one course when the column is NOT NULL.',
    'Many-to-many: a junction (link) table holds two foreign keys, usually as a composite primary key, and is the natural home for attributes of the relationship such as enrolled_on or role.',
    'One-to-one: the child table\'s primary key is also its foreign key to the parent (or a UNIQUE foreign key), used to split rarely used or sensitive columns such as profile details into their own table.',
    'Self-reference: a table can reference itself, such as a manager_id on employees or a prerequisites junction between courses, which recursive CTEs can traverse.',
    'Optionality: a NULLable foreign key models "zero or one" parent, and NOT NULL models "exactly one"; ER diagrams show these choices with crow\'s-foot notation.',
  ],
  syntax: [
    {
      title: 'The three relationship shapes',
      level: 'beginner',
      language: 'sql',
      code: `-- one-to-many: the foreign key sits on the many side
CREATE TABLE lessons (id BIGINT PRIMARY KEY, course_id BIGINT NOT NULL REFERENCES courses (id));
-- many-to-many: a junction table with two foreign keys
CREATE TABLE enrollments (
  learner_id BIGINT REFERENCES learners (id),
  course_id BIGINT REFERENCES courses (id),
  PRIMARY KEY (learner_id, course_id)
);
-- one-to-one: the primary key is also the foreign key
CREATE TABLE learner_profiles (learner_id BIGINT PRIMARY KEY REFERENCES learners (id), bio TEXT);`,
    },
  ],
  examples: [
    {
      title: 'One-to-many: courses and lessons',
      level: 'beginner',
      language: 'sql',
      filename: 'one-to-many.sql',
      code: `CREATE TABLE courses (id INTEGER PRIMARY KEY, title VARCHAR(100) NOT NULL);
CREATE TABLE lessons (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses (id),
  title VARCHAR(100) NOT NULL
);

INSERT INTO courses (id, title) VALUES (1, 'SQL'), (2, 'Spring Boot'), (3, 'Docker');
INSERT INTO lessons (id, course_id, title) VALUES
  (1, 1, 'SELECT'), (2, 1, 'Joins'), (3, 1, 'Indexes'),
  (4, 2, 'Auto-configuration'), (5, 2, 'Actuator');

SELECT c.title AS course, COUNT(l.id) AS lesson_count
FROM courses c
LEFT JOIN lessons l ON l.course_id = c.id
GROUP BY c.id, c.title
ORDER BY c.id;

SELECT l.title AS lesson, c.title AS course
FROM lessons l JOIN courses c ON c.id = l.course_id
WHERE l.id = 4;`,
      output: `course       lesson_count
-----------  ------------
SQL          3
Spring Boot  2
Docker       0

lesson              course
------------------  -----------
Auto-configuration  Spring Boot`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'Each lesson stores the id of its course, so going from a lesson to its course is a single join. The course table needs no list of lessons: the relationship is found by looking for lessons with that course_id.',
        'LEFT JOIN with COUNT(l.id) keeps Docker in the result with zero lessons; COUNT(*) would have counted the empty match as one.',
      ],
    },
    {
      title: 'Many-to-many: learners, courses and enrollments',
      level: 'intermediate',
      language: 'sql',
      filename: 'many-to-many.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(100) NOT NULL);
CREATE TABLE courses (id INTEGER PRIMARY KEY, title VARCHAR(100) NOT NULL);
CREATE TABLE enrollments (
  learner_id INTEGER NOT NULL REFERENCES learners (id),
  course_id INTEGER NOT NULL REFERENCES courses (id),
  enrolled_on DATE NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'student',
  PRIMARY KEY (learner_id, course_id)
);

INSERT INTO learners (id, name) VALUES (1, 'Asha'), (2, 'Ravi'), (3, 'Meera');
INSERT INTO courses (id, title) VALUES (1, 'SQL'), (2, 'Spring Boot');
INSERT INTO enrollments (learner_id, course_id, enrolled_on, role) VALUES
  (1, 1, '2026-03-01', 'student'), (1, 2, '2026-03-04', 'mentor'),
  (2, 1, '2026-03-02', 'student'), (3, 2, '2026-03-05', 'student');

-- Courses for one learner
SELECT c.title, e.role, e.enrolled_on
FROM enrollments e JOIN courses c ON c.id = e.course_id
WHERE e.learner_id = 1
ORDER BY e.enrolled_on;

-- Learners for one course
SELECT l.name, e.role
FROM enrollments e JOIN learners l ON l.id = e.learner_id
WHERE e.course_id = 2
ORDER BY l.name;`,
      output: `title        role     enrolled_on
-----------  -------  -----------
SQL          student  2026-03-01
Spring Boot  mentor   2026-03-04

name   role
-----  -------
Asha   mentor
Meera  student`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'Neither learners nor courses holds the other\'s id: the enrollments table holds one row per pair, so a learner can join any number of courses and a course can have any number of learners.',
        'The enrollment date and role describe the relationship itself, not the learner or the course, so they belong on the junction table. Asha is a student in SQL but a mentor in Spring Boot.',
      ],
    },
    {
      title: 'One-to-one profiles and self-referencing prerequisites',
      level: 'advanced',
      language: 'sql',
      filename: 'one-to-one-and-self.sql',
      code: `CREATE TABLE learners (id INTEGER PRIMARY KEY, name VARCHAR(100) NOT NULL);
CREATE TABLE learner_profiles (
  learner_id INTEGER PRIMARY KEY REFERENCES learners (id),  -- the key is also the foreign key: at most one profile
  bio VARCHAR(500),
  github VARCHAR(100)
);
CREATE TABLE courses (id INTEGER PRIMARY KEY, title VARCHAR(100) NOT NULL);
CREATE TABLE course_prerequisites (
  course_id INTEGER NOT NULL REFERENCES courses (id),
  requires_course_id INTEGER NOT NULL REFERENCES courses (id),
  PRIMARY KEY (course_id, requires_course_id),
  CHECK (course_id <> requires_course_id)
);
CREATE TABLE completed_courses (
  learner_id INTEGER NOT NULL REFERENCES learners (id),
  course_id INTEGER NOT NULL REFERENCES courses (id),
  PRIMARY KEY (learner_id, course_id)
);

INSERT INTO learners (id, name) VALUES (1, 'Asha'), (2, 'Ravi');
INSERT INTO learner_profiles (learner_id, bio, github) VALUES (1, 'Backend learner', 'asha-dev');
INSERT INTO learner_profiles (learner_id, bio) VALUES (1, 'A second profile');
INSERT INTO courses (id, title) VALUES (1, 'Core Java'), (2, 'SQL'), (3, 'JDBC'), (4, 'Spring Boot');
INSERT INTO course_prerequisites (course_id, requires_course_id) VALUES (3, 1), (3, 2), (4, 3);
INSERT INTO completed_courses (learner_id, course_id) VALUES (1, 1), (2, 1), (2, 2);

-- Profiles are optional: LEFT JOIN keeps learners without one
SELECT l.name, COALESCE(p.github, '(no profile)') AS github
FROM learners l LEFT JOIN learner_profiles p ON p.learner_id = l.id
ORDER BY l.id;

-- Which prerequisites of JDBC is each learner still missing?
SELECT l.name, req.title AS missing_prerequisite
FROM learners l
JOIN course_prerequisites cp ON cp.course_id = 3
JOIN courses req ON req.id = cp.requires_course_id
LEFT JOIN completed_courses done ON done.learner_id = l.id AND done.course_id = cp.requires_course_id
WHERE done.course_id IS NULL
ORDER BY l.name, req.title;`,
      output: `Error: UNIQUE constraint failed: learner_profiles.learner_id

name  github
----  ------------
Asha  asha-dev
Ravi  (no profile)

name  missing_prerequisite
----  --------------------
Asha  SQL`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. PostgreSQL reports the rejected second profile as: duplicate key value violates unique constraint "learner_profiles_pkey".',
        'Because learner_profiles uses learner_id as its primary key, a learner can have zero or one profile but never two: that is how one-to-one is enforced.',
        'course_prerequisites references courses twice, so it is a many-to-many relationship from the table to itself; the CHECK stops a course requiring itself. The anti-join (LEFT JOIN, then IS NULL) finds prerequisites with no completion row: Asha still needs SQL, while Ravi has both and does not appear.',
      ],
    },
  ],
  lineByLine: [
    { code: 'course_id INTEGER NOT NULL REFERENCES courses (id)', note: 'The many side points to its one parent.' },
    { code: 'PRIMARY KEY (learner_id, course_id)', note: 'The junction row represents one pairing.' },
    { code: 'learner_id INTEGER PRIMARY KEY REFERENCES learners (id)', note: 'Shared key enforces one-to-one.' },
  ],
  realWorld: [
    'TUC links courses to lessons one-to-many, learners to courses many-to-many through enrollments, and courses to their prerequisite courses through a self-referencing junction table.',
  ],
  mistakes: [
    { mistake: 'Storing a list of ids in one column.', fix: 'Use a junction table with one row per pair.' },
    { mistake: 'Putting a course_id column on learners.', fix: 'Model enrollments as many-to-many.' },
    { mistake: 'Placing relationship data on one of the entities.', fix: 'Store it on the junction table.' },
  ],
  bestPractices: [
    'Put the foreign key on the many side.',
    'Use a junction table for many-to-many.',
    'Store relationship attributes on the junction table.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you implement a one-to-many relationship?', answer: 'Add a foreign key column on the many side that references the one side\'s primary key, such as course_id on lessons, and make it NOT NULL when every child must have a parent.' },
    { level: 'beginner', question: 'How do you implement many-to-many in a relational database?', answer: 'Create a junction table with a foreign key to each side, usually with the pair as its primary key, so each row records one association between two entities.' },
    { level: 'intermediate', question: 'Why not store a comma-separated list of course ids in the learners table?', answer: 'The database cannot enforce foreign keys or uniqueness on it, cannot index it for joins, and every query must parse strings, while a junction table is validated, indexed and simple to query.' },
    { level: 'intermediate', question: 'When would you use a one-to-one relationship?', answer: 'To split optional, large or sensitive columns, such as profile details or payment data, into a separate table with its own permissions, while the shared key guarantees at most one row per parent.' },
    { level: 'advanced', question: 'What is a self-referencing relationship?', answer: 'A foreign key that points to the same table, such as an employee\'s manager_id or a prerequisites junction between courses, modelling hierarchies and graphs that recursive queries can traverse.' },
    { level: 'scenario', question: 'A product manager wants a learner to have several roles per course. How does the schema change?', answer: 'Move role out of the enrollment key into a separate learner_course_roles table keyed by learner, course and role, or widen the primary key, so each role is its own row.' },
    { level: 'production', question: 'How do NULLable and NOT NULL foreign keys change a relationship?', answer: 'A NOT NULL foreign key means every child must have a parent; a NULLable one makes the parent optional, such as a lesson that is not yet assigned to a course.' },
  ],
  assignments: [
    { level: 'beginner', title: 'One-to-many', task: 'Model courses and lessons and count lessons per course.', expected: 'Empty courses still appear.' },
    { level: 'intermediate', title: 'Many-to-many', task: 'Model enrollments with a role and query both directions.', expected: 'Each pair appears once.' },
    { level: 'advanced', title: 'Prerequisites', task: 'Model course prerequisites and list missing ones per learner.', expected: 'Learners with all prerequisites are absent.' },
  ],
  quiz: [
    { question: 'Where does the foreign key go in a one-to-many relationship?', options: ['On the one side', 'On the many side', 'In a separate database'], answer: 1, explanation: 'Each child row points to its parent.' },
    { question: 'How is a many-to-many relationship stored?', options: ['With an array column', 'With a junction table', 'With duplicate rows in both tables'], answer: 1, explanation: 'One row per association.' },
    { question: 'How do you enforce at most one profile per learner?', options: ['A CHECK on bio', 'Use learner_id as the profile\'s primary key', 'An index on github'], answer: 1, explanation: 'The shared key is unique.' },
  ],
  diagrams: [],
};
