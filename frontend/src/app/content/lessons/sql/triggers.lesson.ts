import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'triggers',
  title: 'Triggers',
  level: 'advanced',
  minutes: 16,
  summary: 'Code the database runs automatically on data changes: BEFORE and AFTER triggers, row-level and statement-level triggers, NEW and OLD rows, keeping timestamps and audit tables, SQLite and PostgreSQL syntax, and the pitfalls of hidden logic, recursion and performance.',

  definition: [
    'A trigger is a database object that automatically runs a routine when an INSERT, UPDATE or DELETE happens on a table; BEFORE triggers can inspect or change the row before it is written, AFTER triggers react once the change has happened, for example by writing an audit row.',
  ],
  why: [
    'Triggers guarantee that certain side effects happen for every writer, including manual fixes and other services, which suits audit trails and derived columns; but they hide logic from application developers and can slow down writes, so they need care.',
  ],
  internals: [
    'Timing: BEFORE row triggers can modify NEW or skip the row; AFTER triggers see the final row and are used for audit logs and cascades; INSTEAD OF triggers make views writable.',
    'Granularity: FOR EACH ROW runs once per affected row; FOR EACH STATEMENT runs once per statement, even if it affects no rows.',
    'Row variables: NEW holds the row being inserted or the new version in an update; OLD holds the deleted row or the old version.',
    'Syntax differs: SQLite and MySQL put the statements in the trigger body; PostgreSQL triggers call a separate trigger function (RETURNS trigger) with EXECUTE FUNCTION.',
    'Pitfalls: hidden side effects surprise developers, triggers that update their own table can recurse, row triggers multiply the cost of bulk loads, and logic split between triggers and code is hard to test.',
  ],
  syntax: [
    {
      title: 'Trigger syntax',
      level: 'beginner',
      language: 'sql',
      code: `-- SQLite / MySQL style: body inside the trigger
CREATE TRIGGER t AFTER INSERT ON lessons FOR EACH ROW
BEGIN
  UPDATE courses SET lessons = lessons + 1 WHERE id = NEW.course_id;
END;

-- PostgreSQL: trigger function + trigger
CREATE FUNCTION touch() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
CREATE TRIGGER notes_touch BEFORE UPDATE ON notes
FOR EACH ROW EXECUTE FUNCTION touch();`,
    },
  ],
  examples: [
    {
      title: 'Keeping updated_at with a trigger (SQLite syntax)',
      level: 'beginner',
      language: 'sql',
      filename: 'updated-at.sql',
      code: `CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT '2026-03-01T09:00');
CREATE TABLE clock (now_value TEXT NOT NULL);
INSERT INTO clock (now_value) VALUES ('2026-03-07T18:30');

CREATE TRIGGER notes_touch
AFTER UPDATE OF body ON notes
FOR EACH ROW
BEGIN
  UPDATE notes SET updated_at = (SELECT now_value FROM clock) WHERE id = NEW.id;
END;

INSERT INTO notes (id, body) VALUES (1, 'JOIN keeps matches'), (2, 'CTEs name steps');
UPDATE notes SET body = 'INNER JOIN keeps matches only' WHERE id = 1;
SELECT id, body, updated_at FROM notes ORDER BY id;`,
      output: `id  body                           updated_at
--  -----------------------------  ----------------
1   INNER JOIN keeps matches only  2026-03-07T18:30
2   CTEs name steps                2026-03-01T09:00`,
      steps: [
        'Run in sqlite3; the output shown was produced with SQLite 3.53. The clock table stands in for the current time so the output is reproducible; a real trigger would use strftime(\'%Y-%m-%dT%H:%M\', \'now\').',
        'SQLite cannot assign to NEW, so the trigger runs a second UPDATE. Because it fires only on UPDATE OF body, its own update of updated_at does not fire it again.',
        'Only note 1 changed, so only its timestamp moved. In PostgreSQL the same rule is a BEFORE UPDATE trigger that sets NEW.updated_at := now() and returns NEW (see the next example).',
      ],
    },
    {
      title: 'Audit table with an AFTER trigger in PostgreSQL',
      level: 'intermediate',
      language: 'sql',
      filename: 'audit.sql',
      code: `CREATE TABLE role_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  learner_id integer NOT NULL,
  old_role text,
  new_role text NOT NULL,
  changed_by text NOT NULL DEFAULT current_user,
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE FUNCTION log_role_change() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO role_audit (learner_id, old_role, new_role) VALUES (NEW.id, OLD.role, NEW.role);
  RETURN NULL;   -- the return value of an AFTER trigger is ignored
END;
$$;

CREATE TRIGGER learners_role_audit
AFTER UPDATE OF role ON learners
FOR EACH ROW
WHEN (OLD.role IS DISTINCT FROM NEW.role)
EXECUTE FUNCTION log_role_change();

UPDATE learners SET role = 'admin' WHERE id = 1;
UPDATE learners SET role = 'admin' WHERE id = 1;   -- no change, no audit row
SELECT learner_id, old_role, new_role, changed_by FROM role_audit;`,
      output: `CREATE TABLE
CREATE FUNCTION
CREATE TRIGGER
UPDATE 1
UPDATE 1
 learner_id | old_role | new_role | changed_by
------------+----------+----------+------------
          1 | learner  | admin    | tuc_app
(1 row)`,
      steps: [
        'Illustrative psql output for PostgreSQL 16, connected as the role tuc_app and assuming learner 1 had the role learner.',
        'PostgreSQL triggers call a trigger function. OLD and NEW hold both versions of the row, so the audit records what changed, and the WHEN condition skips updates that set the same value.',
        'The audit row is written in the same transaction as the change: if the update rolls back, the audit row disappears too. Revoke UPDATE and DELETE on role_audit from the application role so the log stays append-only.',
      ],
    },
    {
      title: 'Trigger pitfalls: validation, recursion and bulk cost (SQLite)',
      level: 'advanced',
      language: 'sql',
      filename: 'pitfalls.sql',
      code: `CREATE TABLE courses (id INTEGER PRIMARY KEY, title TEXT NOT NULL, lessons INTEGER NOT NULL DEFAULT 0);
CREATE TABLE lessons (id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL REFERENCES courses (id), minutes INTEGER NOT NULL);
CREATE TABLE trigger_calls (n INTEGER NOT NULL);
INSERT INTO trigger_calls (n) VALUES (0);
INSERT INTO courses (id, title) VALUES (1, 'SQL');

-- BEFORE trigger used for validation
CREATE TRIGGER lessons_validate BEFORE INSERT ON lessons
FOR EACH ROW WHEN NEW.minutes > 120
BEGIN
  SELECT RAISE(ABORT, 'lessons must be 120 minutes or shorter');
END;

-- AFTER trigger keeping a derived counter, counting its own calls
CREATE TRIGGER lessons_count AFTER INSERT ON lessons
FOR EACH ROW
BEGIN
  UPDATE courses SET lessons = lessons + 1 WHERE id = NEW.course_id;
  UPDATE trigger_calls SET n = n + 1;
END;

INSERT INTO lessons (id, course_id, minutes) VALUES (1, 1, 30), (2, 1, 45), (3, 1, 25);
INSERT INTO lessons (id, course_id, minutes) VALUES (4, 1, 200);
SELECT c.title, c.lessons, (SELECT COUNT(*) FROM lessons) AS actual, t.n AS trigger_calls
FROM courses c CROSS JOIN trigger_calls t;`,
      output: `Error: lessons must be 120 minutes or shorter

title  lessons  actual  trigger_calls
-----  -------  ------  -------------
SQL    3        3       3`,
      steps: [
        'Run in sqlite3; the output shown was produced with SQLite 3.53. In PostgreSQL, validation like this is usually a CHECK constraint, and RAISE EXCEPTION in a BEFORE trigger function replaces RAISE(ABORT).',
        'The BEFORE trigger rejects the 200-minute lesson and aborts the whole statement, so lesson 4 is not stored and the counter is untouched. A CHECK (minutes <= 120) constraint would be simpler and visible in the schema.',
        'The row-level AFTER trigger ran once per inserted row: three rows meant three extra UPDATEs, so loading a million rows means a million extra writes. For bulk loads, compute derived values in one set-based statement or use a statement-level trigger.',
        'Recursion: SQLite\'s recursive_triggers setting is off by default and PostgreSQL limits stack depth, but a trigger that updates its own table can still fire itself repeatedly; restrict triggers with UPDATE OF column or WHEN conditions.',
      ],
    },
  ],
  lineByLine: [
    { code: 'AFTER UPDATE OF body ON notes', note: 'Fires only when that column is updated.' },
    { code: 'WHEN (OLD.role IS DISTINCT FROM NEW.role)', note: 'Skip updates that change nothing.' },
    { code: 'SELECT RAISE(ABORT, \'...\')', note: 'SQLite\'s way to reject a row in a trigger.' },
  ],
  realWorld: [
    'TUC uses a BEFORE UPDATE trigger to maintain updated_at on notes and an AFTER trigger to write every change of a learner\'s role to an append-only audit table.',
  ],
  mistakes: [
    { mistake: 'Putting business workflows in triggers.', fix: 'Keep workflows in application code.' },
    { mistake: 'Validating with triggers when a CHECK works.', fix: 'Prefer declarative constraints.' },
    { mistake: 'Row triggers on huge bulk loads.', fix: 'Use set-based updates or statement triggers.' },
  ],
  bestPractices: [
    'Use triggers for audit and integrity, not business workflows.',
    'Keep trigger bodies short and documented.',
    'Test bulk operations with triggers enabled.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a database trigger?', answer: 'A routine the database runs automatically when an INSERT, UPDATE or DELETE happens on a table, so the side effect occurs for every writer, including scripts and other services.' },
    { level: 'beginner', question: 'What is the difference between BEFORE and AFTER triggers?', answer: 'BEFORE triggers run before the row is written and can change or reject it, while AFTER triggers run once the change is done and are used to react, such as writing audit records or updating other tables.' },
    { level: 'intermediate', question: 'What are NEW and OLD in a trigger?', answer: 'NEW is the row being inserted or the new version of an updated row, and OLD is the deleted row or the previous version, letting the trigger compare or record both.' },
    { level: 'intermediate', question: 'What is the difference between row-level and statement-level triggers?', answer: 'A FOR EACH ROW trigger runs once per affected row, while a FOR EACH STATEMENT trigger runs once per statement regardless of how many rows changed, which is cheaper for bulk work.' },
    { level: 'advanced', question: 'How do PostgreSQL triggers differ from SQLite or MySQL triggers?', answer: 'PostgreSQL triggers call a separate function declared RETURNS trigger through EXECUTE FUNCTION, while SQLite and MySQL place the statements directly in the trigger body.' },
    { level: 'scenario', question: 'Writes became slow after someone added a trigger, and bulk imports take hours. What do you check?', answer: 'Check for row-level triggers doing extra queries per row, consider statement-level triggers or set-based maintenance, disable or batch derived updates during imports, and measure again.' },
    { level: 'production', question: 'What are common trigger pitfalls?', answer: 'Hidden side effects developers do not expect, accidental recursion when a trigger updates its own table, per-row overhead on bulk operations, and rules duplicated between triggers and code.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Timestamps', task: 'Maintain updated_at with a trigger.', expected: 'Only changed rows move.' },
    { level: 'intermediate', title: 'Audit', task: 'Record role changes in an append-only audit table.', expected: 'Unchanged updates log nothing.' },
    { level: 'advanced', title: 'Pitfalls', task: 'Measure trigger calls during a bulk insert.', expected: 'Cost per row is visible.' },
  ],
  quiz: [
    { question: 'Which trigger can modify the incoming row?', options: ['AFTER', 'BEFORE', 'FOR EACH STATEMENT'], answer: 1, explanation: 'It runs before the write.' },
    { question: 'What does OLD hold in an UPDATE trigger?', options: ['The new values', 'The previous version of the row', 'The statement text'], answer: 1, explanation: 'NEW holds the updated version.' },
    { question: 'How does PostgreSQL attach logic to a trigger?', options: ['Inline BEGIN body', 'EXECUTE FUNCTION with a trigger function', 'A view'], answer: 1, explanation: 'The body lives in a function.' },
  ],
  diagrams: [],
};
