import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'stored-procedures',
  title: 'Stored Procedures',
  level: 'intermediate',
  minutes: 16,
  summary: 'Code that runs inside the database: PostgreSQL procedures and functions in PL/pgSQL, IN, OUT and INOUT parameters, calling with CALL, transaction control inside procedures, MySQL\'s syntax, error handling, and the trade-offs of moving business logic into the database.',

  definition: [
    'A stored procedure is a named routine saved in the database and run with CALL; it can take parameters, run several statements with variables, loops and conditions, and (in PostgreSQL 11+ and MySQL) commit or roll back transactions itself, unlike a function, which returns a value inside a query.',
  ],
  why: [
    'Procedures cut network round trips for multi-statement operations, keep data-heavy batch jobs close to the data and can enforce rules for every client; but they are harder to version, test and debug than application code, so teams should use them deliberately.',
  ],
  internals: [
    'PostgreSQL: CREATE PROCEDURE name(params) LANGUAGE plpgsql AS $$ BEGIN ... END $$; and CALL name(args). Functions (CREATE FUNCTION ... RETURNS) are called inside SELECT; procedures are not.',
    'Parameters: IN (default) passes a value in, OUT returns a value, INOUT does both; PostgreSQL 14 added OUT parameters to procedures, and CALL then returns them as a row.',
    'Transaction control: a procedure called outside an explicit transaction block may COMMIT or ROLLBACK between steps, which suits batch jobs; a function always runs inside the caller\'s transaction.',
    'Errors: RAISE EXCEPTION aborts with a message and SQLSTATE; BEGIN ... EXCEPTION WHEN ... THEN ... END catches errors using an internal savepoint.',
    'MySQL uses DELIMITER and CREATE PROCEDURE with DECLARE, IF and LOOP syntax; the logic is not portable between engines, which ties the application to one database.',
  ],
  syntax: [
    {
      title: 'Procedure syntax (PostgreSQL)',
      level: 'beginner',
      language: 'sql',
      code: `CREATE OR REPLACE PROCEDURE name(p_in integer, INOUT p_io integer, OUT p_out text)
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
BEGIN
  -- statements, IF ... THEN ... END IF, LOOP ... END LOOP
  RAISE EXCEPTION 'message %', p_in;   -- abort with an error
END;
$$;
CALL name(1, 2, NULL);`,
    },
  ],
  examples: [
    {
      title: 'Creating and calling a procedure',
      level: 'beginner',
      language: 'sql',
      filename: 'enroll.sql',
      code: `CREATE TABLE courses (id integer PRIMARY KEY, title text NOT NULL, seats integer NOT NULL CHECK (seats >= 0));
CREATE TABLE enrollments (learner_id integer NOT NULL, course_id integer NOT NULL REFERENCES courses (id), PRIMARY KEY (learner_id, course_id));
INSERT INTO courses VALUES (1, 'SQL', 1);

CREATE PROCEDURE enroll(p_learner integer, p_course integer)
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE courses SET seats = seats - 1 WHERE id = p_course AND seats > 0;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'course % is full or does not exist', p_course USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO enrollments (learner_id, course_id) VALUES (p_learner, p_course);
END;
$$;

CALL enroll(10, 1);
CALL enroll(11, 1);
SELECT c.seats, count(e.*) AS enrolled FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id GROUP BY c.seats;`,
      output: `CREATE PROCEDURE
CALL
ERROR:  course 1 is full or does not exist
 seats | enrolled
-------+----------
     0 |        1
(1 row)`,
      steps: [
        'Illustrative psql output for PostgreSQL 16. SQLite has no stored procedures; MySQL 8 uses its own syntax (see the advanced example).',
        'FOUND is set by the UPDATE: it is false when no row had a free seat, and RAISE EXCEPTION aborts the call, so the second learner is neither counted nor enrolled.',
        'Both statements run in the caller\'s transaction, so a failure after the UPDATE would roll back the seat change as well; the conditional UPDATE also avoids a race between checking and taking a seat.',
      ],
    },
    {
      title: 'OUT parameters and error handling',
      level: 'intermediate',
      language: 'sql',
      filename: 'out-params.sql',
      code: `CREATE PROCEDURE transfer_xp(p_from integer, p_to integer, p_amount integer, OUT new_balance integer)
LANGUAGE plpgsql
AS $$
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'amount must be positive' USING ERRCODE = '22023';
  END IF;
  UPDATE wallets SET xp = xp - p_amount WHERE learner_id = p_from AND xp >= p_amount
  RETURNING xp INTO new_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'insufficient xp for learner %', p_from USING ERRCODE = 'P0002';
  END IF;
  UPDATE wallets SET xp = xp + p_amount WHERE learner_id = p_to;
EXCEPTION
  WHEN check_violation THEN
    RAISE NOTICE 'rule broken: %', SQLERRM;
    RAISE;
END;
$$;

CALL transfer_xp(1, 2, 50, NULL);
CALL transfer_xp(1, 2, 5000, NULL);`,
      output: ` new_balance
-------------
         150
(1 row)

ERROR:  insufficient xp for learner 1`,
      steps: [
        'Illustrative psql output for PostgreSQL 16, assuming learner 1 starts with 200 XP. OUT parameters in procedures need PostgreSQL 14 or later; pass NULL as a placeholder for each OUT argument in CALL.',
        'RETURNING ... INTO stores the updated value in the OUT parameter, and CALL returns OUT parameters as a one-row result.',
        'The EXCEPTION block catches only check_violation, logs it and re-raises it with RAISE. Other errors, such as the custom P0002, pass straight to the caller. A block with an EXCEPTION clause uses a savepoint internally, so use one only when you really handle the error.',
      ],
    },
    {
      title: 'Batch purge with COMMIT inside, and the MySQL version',
      level: 'advanced',
      language: 'sql',
      filename: 'purge.sql',
      code: `-- PostgreSQL 16
CREATE PROCEDURE purge_sessions(batch_size integer DEFAULT 1000)
LANGUAGE plpgsql
AS $$
DECLARE
  removed integer;
BEGIN
  LOOP
    DELETE FROM sessions
    WHERE id IN (SELECT id FROM sessions WHERE expires_at < now() LIMIT batch_size);
    GET DIAGNOSTICS removed = ROW_COUNT;
    RAISE NOTICE 'removed % sessions', removed;
    EXIT WHEN removed = 0;
    COMMIT;                         -- releases locks and lets autovacuum keep up
  END LOOP;
END;
$$;

CALL purge_sessions(2500);

-- MySQL 8 equivalent of a simple procedure (run in the mysql client)
-- DELIMITER //
-- CREATE PROCEDURE count_enrollments(IN p_course INT, OUT p_total INT)
-- BEGIN
--   SELECT COUNT(*) INTO p_total FROM enrollments WHERE course_id = p_course;
-- END //
-- DELIMITER ;
-- CALL count_enrollments(1, @total); SELECT @total;`,
      output: `CREATE PROCEDURE
NOTICE:  removed 2500 sessions
NOTICE:  removed 2500 sessions
NOTICE:  removed 1210 sessions
NOTICE:  removed 0 sessions
CALL`,
      steps: [
        'Illustrative psql output for PostgreSQL 16, assuming 6210 sessions have expired. COMMIT inside a procedure works only when CALL is not inside an explicit BEGIN block; otherwise PostgreSQL reports invalid transaction termination.',
        'Deleting in batches with a commit after each keeps every transaction short, so locks are held briefly and the purge never holds one huge transaction.',
        'The MySQL version shows the differences: DELIMITER changes the statement terminator so the body\'s semicolons are not sent early, OUT values go into session variables such as @total, and the syntax is not portable to PostgreSQL.',
      ],
    },
  ],
  lineByLine: [
    { code: 'IF NOT FOUND THEN RAISE EXCEPTION ...', note: 'Fail loudly when the update hit nothing.' },
    { code: 'UPDATE ... RETURNING xp INTO new_balance', note: 'Capture a value into a variable or OUT parameter.' },
    { code: 'COMMIT; -- inside a procedure loop', note: 'Allowed only when CALL is outside a transaction block.' },
  ],
  realWorld: [
    'TUC keeps business rules in the Node API, but uses one PostgreSQL procedure for the nightly purge that deletes expired sessions in batches and commits after each batch.',
  ],
  mistakes: [
    { mistake: 'Putting all business logic in procedures by default.', fix: 'Keep logic where it can be tested and versioned.' },
    { mistake: 'Editing procedures by hand in production.', fix: 'Change them through migrations.' },
    { mistake: 'Catching every error and continuing.', fix: 'Handle specific conditions and re-raise.' },
  ],
  bestPractices: [
    'Keep business logic where it is easiest to test.',
    'Version procedures in migrations.',
    'Use procedures for batch, data-heavy work.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a stored procedure?', answer: 'A named routine stored in the database and run with CALL that can execute several statements with variables, conditions, loops and error handling, and in PostgreSQL 11+ and MySQL can control transactions.' },
    { level: 'beginner', question: 'What is the difference between a procedure and a function in PostgreSQL?', answer: 'A function returns a value and is used inside queries within the caller\'s transaction, while a procedure is invoked with CALL, returns only OUT parameters and may COMMIT or ROLLBACK when called outside a transaction block.' },
    { level: 'intermediate', question: 'What are IN, OUT and INOUT parameters?', answer: 'IN passes a value into the routine, OUT sends a value back to the caller, and INOUT does both; in PostgreSQL procedures OUT values come back as a one-row result from CALL.' },
    { level: 'intermediate', question: 'What are the advantages of stored procedures?', answer: 'They reduce network round trips for multi-step operations, run data-heavy work next to the data, can enforce rules for every client, and allow granting execute rights without table access.' },
    { level: 'advanced', question: 'What are the disadvantages?', answer: 'Database code is harder to unit test, debug, review and deploy than application code, ties you to one engine\'s dialect, and spreads business rules across two places that can drift apart.' },
    { level: 'scenario', question: 'A nightly job deletes millions of expired rows and blocks the table. How could a procedure help?', answer: 'Write a procedure that deletes in fixed-size batches and commits after each batch, keeping each transaction short so locks are released and vacuum keeps up, and schedule it outside peak hours.' },
    { level: 'production', question: 'How do you handle errors inside PL/pgSQL?', answer: 'Use RAISE EXCEPTION with a message and SQLSTATE to abort, and wrap risky statements in BEGIN ... EXCEPTION WHEN condition THEN ... END to handle specific errors, re-raising anything you cannot recover from.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Enroll', task: 'Write a procedure that takes a seat and enrolls a learner.', expected: 'A full course raises an error.' },
    { level: 'intermediate', title: 'Transfer', task: 'Add OUT parameters and specific error handling.', expected: 'Balances stay consistent.' },
    { level: 'advanced', title: 'Purge', task: 'Build a batch-delete procedure that commits per batch.', expected: 'Each batch is a short transaction.' },
  ],
  quiz: [
    { question: 'How is a PostgreSQL procedure invoked?', options: ['SELECT name()', 'CALL name()', 'EXEC name'], answer: 1, explanation: 'Procedures run with CALL.' },
    { question: 'Which routine may COMMIT inside its body?', options: ['A function', 'A procedure called outside a transaction block', 'A view'], answer: 1, explanation: 'Only procedures can control transactions.' },
    { question: 'What does RAISE EXCEPTION do?', options: ['Logs a warning', 'Aborts with an error', 'Commits the transaction'], answer: 1, explanation: 'The statement and transaction fail.' },
  ],
  diagrams: [],
};
