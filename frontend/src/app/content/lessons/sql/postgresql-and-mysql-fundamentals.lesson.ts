import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'postgresql-and-mysql-fundamentals',
  title: 'PostgreSQL and MySQL Fundamentals',
  level: 'intermediate',
  minutes: 18,
  summary: 'Working with the two most used open-source databases: connecting with psql and mysql, roles and users, the most important syntax and behaviour differences, JSON columns in JSONB and MySQL JSON, auto-increment and identity keys, and logical backups with pg_dump and mysqldump.',

  definition: [
    'PostgreSQL and MySQL are open-source relational databases that both speak SQL but differ in features, defaults and tools: PostgreSQL emphasises standards, extensibility and rich types such as JSONB and arrays, while MySQL with InnoDB is widely hosted and simple to operate.',
  ],
  why: [
    'Most backend jobs use one of these two databases; knowing their clients, key differences and backup tools lets you move between them, read existing schemas, avoid portability traps and restore data when it matters.',
  ],
  internals: [
    'Clients: psql (\\l databases, \\dt tables, \\d table, \\x expanded output, \\q quit) and mysql (SHOW DATABASES, SHOW TABLES, DESCRIBE table); both accept connection strings or host, port, user and database flags.',
    'Differences: PostgreSQL uses GENERATED AS IDENTITY or serial, MySQL AUTO_INCREMENT; strings concatenate with || in PostgreSQL and CONCAT in MySQL; PostgreSQL has RETURNING, transactional DDL, arrays and partial indexes; MySQL identifiers use backticks.',
    'Case and collation: PostgreSQL text comparison is case-sensitive by default; MySQL\'s default utf8mb4 collation is case-insensitive, which changes how UNIQUE and WHERE behave.',
    'JSON: PostgreSQL JSONB stores parsed binary JSON with operators -> and ->> and GIN indexes; MySQL\'s JSON type uses JSON_EXTRACT or ->> and indexes generated columns or functional indexes.',
    'Backups: pg_dump and pg_restore (custom format), mysqldump with --single-transaction for consistent InnoDB dumps; test restores regularly, and use physical backups with WAL or binlog archiving for point-in-time recovery.',
  ],
  syntax: [
    {
      title: 'psql and mysql quick reference',
      level: 'beginner',
      language: 'text',
      code: `psql                              mysql
\\l          list databases        SHOW DATABASES;
\\c db       connect               USE db;
\\dt         list tables           SHOW TABLES;
\\d table    describe              DESCRIBE table;
\\x          expanded output       \\G at end of a query
\\timing     show query time       (shown by default)
\\q          quit                  exit`,
    },
  ],
  examples: [
    {
      title: 'Exploring a database with psql and mysql',
      level: 'beginner',
      language: 'bash',
      filename: 'clients.sh',
      code: `# PostgreSQL 16
psql "postgresql://tuc_app@localhost:5432/tuc" -c '\\dt'
psql "postgresql://tuc_app@localhost:5432/tuc" -c '\\d courses'

# MySQL 8.4
mysql -h 127.0.0.1 -u tuc_app -p tuc -e 'SHOW TABLES; DESCRIBE courses;'`,
      output: `           List of relations
 Schema |    Name     | Type  |  Owner
--------+-------------+-------+---------
 public | courses     | table | tuc_app
 public | enrollments | table | tuc_app
 public | learners    | table | tuc_app
(3 rows)

                                 Table "public.courses"
 Column |         Type          | Collation | Nullable |             Default
--------+-----------------------+-----------+----------+----------------------------------
 id     | integer               |           | not null | generated always as identity
 title  | character varying(60) |           | not null |
 seats  | integer               |           | not null | 0
Indexes:
    "courses_pkey" PRIMARY KEY, btree (id)

Enter password:
+---------------+
| Tables_in_tuc |
+---------------+
| courses       |
| enrollments   |
| learners      |
+---------------+
+-------+-------------+------+-----+---------+----------------+
| Field | Type        | Null | Key | Default | Extra          |
+-------+-------------+------+-----+---------+----------------+
| id    | int         | NO   | PRI | NULL    | auto_increment |
| title | varchar(60) | NO   |     | NULL    |                |
| seats | int         | NO   |     | 0       |                |
+-------+-------------+------+-----+---------+----------------+`,
      steps: [
        'Illustrative output for PostgreSQL 16 and MySQL 8.4 with a small tuc database; column widths depend on your data, and the mysql client prints boxed tables only in interactive mode or with -t.',
        'psql backslash commands are client shortcuts that query the system catalog: \\dt lists tables and \\d shows a table\'s columns, defaults and indexes. Inside psql, \\x toggles expanded output and \\? lists all commands.',
        'MySQL uses SQL statements instead. The same logical table shows the differences: generated always as identity versus auto_increment, and integer versus int. Avoid putting passwords on the command line; use -p to be prompted, or a .pgpass or option file.',
      ],
    },
    {
      title: 'Portability differences side by side',
      level: 'intermediate',
      language: 'sql',
      filename: 'portability.sql',
      code: `-- PostgreSQL 16
CREATE TABLE notes (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  learner_email text NOT NULL,
  body text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  meta jsonb NOT NULL DEFAULT '{}'
);
INSERT INTO notes (learner_email, body, tags, meta)
VALUES ('Asha@Example.com', 'Joins recap', '{sql,joins}', '{"lesson": "joins", "pinned": true}')
RETURNING id;
SELECT 'asha@example.com' = 'Asha@Example.com' AS equal_strings;
SELECT body || ' (' || (meta ->> 'lesson') || ')' AS label FROM notes WHERE meta @> '{"pinned": true}';
CREATE INDEX notes_meta_gin ON notes USING gin (meta);

-- MySQL 8.4 equivalent
-- CREATE TABLE notes (
--   id INT AUTO_INCREMENT PRIMARY KEY,
--   learner_email VARCHAR(255) NOT NULL,
--   body TEXT NOT NULL,
--   meta JSON NOT NULL
-- );
-- INSERT ...; SELECT LAST_INSERT_ID();
-- SELECT 'asha@example.com' = 'Asha@Example.com';               -- 1 with the default collation
-- SELECT CONCAT(body, ' (', meta ->> '$.lesson', ')') FROM notes WHERE JSON_EXTRACT(meta, '$.pinned') = true;
-- ALTER TABLE notes ADD lesson VARCHAR(40) AS (meta ->> '$.lesson') STORED, ADD INDEX (lesson);`,
      output: `CREATE TABLE
 id
----
  1
(1 row)

INSERT 0 1
 equal_strings
---------------
 f
(1 row)

        label
---------------------
 Joins recap (joins)
(1 row)

CREATE INDEX`,
      steps: [
        'Illustrative psql output for PostgreSQL 16; the MySQL lines are comments describing MySQL 8.4 behaviour for comparison.',
        'PostgreSQL returns the generated id with RETURNING; MySQL uses LAST_INSERT_ID(). PostgreSQL concatenates with || while MySQL treats || as logical OR by default and needs CONCAT.',
        'String comparison differs: PostgreSQL says false for different case, while MySQL\'s default utf8mb4_0900_ai_ci collation says they are equal, which also changes UNIQUE behaviour on emails.',
        'JSONB supports containment (@>) and a GIN index over the whole document; MySQL indexes JSON by extracting a value into a generated column or a functional index.',
      ],
    },
    {
      title: 'Logical backups and restores',
      level: 'advanced',
      language: 'bash',
      filename: 'backups.sh',
      code: `# PostgreSQL 16: custom-format dump, then restore into a fresh database
pg_dump --format=custom --file=tuc-2026-03-07.dump "postgresql://tuc_admin@localhost:5432/tuc"
createdb -h localhost -U tuc_admin tuc_restore_test
pg_restore --dbname="postgresql://tuc_admin@localhost:5432/tuc_restore_test" --no-owner tuc-2026-03-07.dump
psql "postgresql://tuc_admin@localhost:5432/tuc_restore_test" -tAc 'SELECT count(*) FROM learners'

# MySQL 8.4: consistent InnoDB dump without locking tables, then restore
mysqldump --single-transaction --routines --triggers -h 127.0.0.1 -u tuc_admin -p tuc > tuc-2026-03-07.sql
mysql -h 127.0.0.1 -u tuc_admin -p -e 'CREATE DATABASE tuc_restore_test'
mysql -h 127.0.0.1 -u tuc_admin -p tuc_restore_test < tuc-2026-03-07.sql`,
      output: `1284`,
      steps: [
        'Illustrative output, assuming the learners table holds 1284 rows; only the count query prints anything, and each mysql command prompts for a password.',
        'pg_dump takes a consistent snapshot without blocking writers, and the custom format lets pg_restore restore selected tables or run in parallel with --jobs. mysqldump needs --single-transaction for a consistent InnoDB dump, and --routines and --triggers to include them.',
        'A backup is only proven by a restore: restoring into a scratch database and checking row counts should be automated. Logical dumps restore to the moment of the dump only; for point-in-time recovery use physical backups plus WAL archiving (pgBackRest, Barman) or MySQL binlogs.',
      ],
    },
  ],
  lineByLine: [
    { code: 'GENERATED ALWAYS AS IDENTITY versus AUTO_INCREMENT', note: 'Each engine\'s auto-generated keys.' },
    { code: 'meta @> \'{"pinned": true}\'', note: 'JSONB containment, indexable with GIN.' },
    { code: 'mysqldump --single-transaction', note: 'A consistent InnoDB dump without table locks.' },
  ],
  realWorld: [
    'TUC\'s architecture targets PostgreSQL 16 for relational data in its SQL lessons and MongoDB for the app; the SQL examples avoid engine-specific syntax wherever possible and label the rest.',
  ],
  mistakes: [
    { mistake: 'Assuming string comparison works the same in both engines.', fix: 'Check collations.' },
    { mistake: 'Using || for concatenation in MySQL.', fix: 'Use CONCAT.' },
    { mistake: 'Never testing restores.', fix: 'Restore regularly into a scratch database.' },
  ],
  bestPractices: [
    'Know which engine and version you are targeting.',
    'Test restores, not just backups.',
    'Index JSON fields you query.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main differences between PostgreSQL and MySQL?', answer: 'PostgreSQL offers richer types such as JSONB and arrays, transactional DDL, RETURNING and partial indexes, while MySQL InnoDB is simpler to operate and widely hosted; defaults such as isolation level and collation also differ.' },
    { level: 'beginner', question: 'How do auto-generated primary keys differ between them?', answer: 'PostgreSQL uses GENERATED AS IDENTITY columns (or the older serial) and returns ids with RETURNING, while MySQL uses AUTO_INCREMENT and LAST_INSERT_ID() to read the generated value.' },
    { level: 'intermediate', question: 'How do you inspect a schema in psql and in mysql?', answer: 'In psql use \\dt to list tables and \\d name to describe one, while in mysql run SHOW TABLES and DESCRIBE name or SHOW CREATE TABLE for the full definition.' },
    { level: 'intermediate', question: 'What is the difference between JSON and JSONB in PostgreSQL?', answer: 'JSON stores the original text and re-parses it on each access, while JSONB stores a parsed binary form that drops duplicate keys and whitespace, supports containment operators and can be indexed with GIN.' },
    { level: 'advanced', question: 'How do you back up PostgreSQL and MySQL?', answer: 'Use pg_dump or mysqldump with --single-transaction for logical, consistent dumps, plus physical backups with WAL or binlog archiving for point-in-time recovery, and regularly test restoring them.' },
    { level: 'scenario', question: 'Two emails that differ only in case were both accepted in PostgreSQL but rejected in MySQL. Why?', answer: 'PostgreSQL compares text case-sensitively by default, while MySQL\'s default collation is case-insensitive; normalise emails to lowercase or use a LOWER expression index or citext in PostgreSQL.' },
    { level: 'production', question: 'Which of the two would you choose for a new project?', answer: 'It depends on team skills, hosting and features: PostgreSQL for rich types, strict standards and complex queries, MySQL where the platform or team is already built around it; both are reliable for typical web workloads.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Explore', task: 'Describe the same table with psql and mysql.', expected: 'Differences are noted.' },
    { level: 'intermediate', title: 'Port', task: 'Translate a PostgreSQL table with JSONB to MySQL.', expected: 'Queries return the same data.' },
    { level: 'advanced', title: 'Restore', task: 'Back up and restore a database into a scratch copy.', expected: 'Row counts match.' },
  ],
  quiz: [
    { question: 'Which PostgreSQL command describes a table?', options: ['SHOW TABLE', '\\d table', 'DESCRIBE ONLY'], answer: 1, explanation: 'It is a psql meta-command.' },
    { question: 'How does MySQL concatenate strings by default?', options: ['With ||', 'With CONCAT', 'With +'], answer: 1, explanation: '|| means OR in MySQL by default.' },
    { question: 'Which mysqldump flag gives a consistent InnoDB dump?', options: ['--lock-all', '--single-transaction', '--quick-only'], answer: 1, explanation: 'It dumps from one snapshot.' },
  ],
  diagrams: [],
};
