import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'sql',
  topicId: 'window-functions',
  title: 'Window Functions',
  level: 'advanced',
  minutes: 18,
  summary: 'Calculations across related rows without collapsing them: OVER with PARTITION BY and ORDER BY, ROW_NUMBER, RANK and DENSE_RANK for rankings, running totals and moving averages with frames, LAG and LEAD for row-to-row changes, and top-N per group.',

  definition: [
    'A window function computes a value for each row from a set of related rows (its window) defined by OVER (PARTITION BY ... ORDER BY ... frame); unlike GROUP BY it keeps every row, adding columns such as rank, running total or previous value.',
  ],
  why: [
    'Leaderboards, streaks, running revenue, period-over-period change and "top 3 per category" are window-function problems; without them you write slow self joins or move data into application code.',
  ],
  internals: [
    'PARTITION BY splits rows into independent groups (like GROUP BY without collapsing); ORDER BY inside OVER sets the order within each partition; without PARTITION BY the whole result is one window.',
    'Ranking: ROW_NUMBER gives unique numbers (ties broken arbitrarily unless ordered fully), RANK leaves gaps after ties (1, 1, 3) and DENSE_RANK does not (1, 1, 2); NTILE(n) splits into n buckets.',
    'Aggregates as windows: SUM(x) OVER (ORDER BY d) is a running total; the default frame with ORDER BY is RANGE UNBOUNDED PRECEDING to CURRENT ROW, which includes all peers with equal ORDER BY values, so use ROWS for row-by-row behaviour.',
    'Offsets: LAG(x) and LEAD(x) read the previous or next row\'s value in the partition, with an optional offset and default; FIRST_VALUE and LAST_VALUE read the frame\'s ends.',
    'Window functions run after WHERE, GROUP BY and HAVING, so to filter on them (rank = 1) wrap the query in a subquery or CTE; PostgreSQL 16 and MySQL 8 support the full syntax, SQLite since 3.25.',
  ],
  syntax: [
    {
      title: 'Window function syntax',
      level: 'beginner',
      language: 'sql',
      code: `SELECT learner, points,
       RANK() OVER (PARTITION BY track ORDER BY points DESC)                 AS rank_in_track,
       SUM(points) OVER (ORDER BY joined_on ROWS UNBOUNDED PRECEDING)        AS running_total,
       AVG(points) OVER (ORDER BY week ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS moving_avg,
       LAG(points) OVER (PARTITION BY learner ORDER BY week)                 AS previous
FROM xp;`,
    },
  ],
  examples: [
    {
      title: 'Ranking with ROW_NUMBER, RANK and DENSE_RANK',
      level: 'beginner',
      language: 'sql',
      filename: 'ranking.sql',
      code: `CREATE TABLE xp (learner VARCHAR(20) PRIMARY KEY, track VARCHAR(10) NOT NULL, points INTEGER NOT NULL);
INSERT INTO xp (learner, track, points) VALUES
  ('asha', 'java', 950), ('ravi', 'java', 870), ('meera', 'java', 950), ('kiran', 'java', 700),
  ('divya', 'mean', 990), ('arjun', 'mean', 640), ('neha', 'mean', 640);

SELECT track, learner, points,
       ROW_NUMBER() OVER (PARTITION BY track ORDER BY points DESC, learner) AS row_num,
       RANK()       OVER (PARTITION BY track ORDER BY points DESC) AS rnk,
       DENSE_RANK() OVER (PARTITION BY track ORDER BY points DESC) AS dense
FROM xp
ORDER BY track, points DESC, learner;

-- Top 2 per track: filter in an outer query
SELECT track, learner, points FROM (
  SELECT track, learner, points, DENSE_RANK() OVER (PARTITION BY track ORDER BY points DESC) AS dense
  FROM xp
) ranked
WHERE dense <= 2
ORDER BY track, points DESC, learner;`,
      output: `track  learner  points  row_num  rnk  dense
-----  -------  ------  -------  ---  -----
java   asha     950     1        1    1
java   meera    950     2        1    1
java   ravi     870     3        3    2
java   kiran    700     4        4    3
mean   divya    990     1        1    1
mean   arjun    640     2        2    2
mean   neha     640     3        2    2

track  learner  points
-----  -------  ------
java   asha     950
java   meera    950
java   ravi     870
mean   divya    990
mean   arjun    640
mean   neha     640`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53 (window functions need 3.25 or later; MySQL 8 and PostgreSQL support them too).',
        'PARTITION BY track restarts the numbering for each track. Asha and Meera tie at 950: ROW_NUMBER still gives them 1 and 2 (the learner name breaks the tie), RANK gives both 1 and skips to 3, and DENSE_RANK gives both 1 and continues with 2.',
        'Window results cannot be filtered in the same query\'s WHERE because WHERE runs first. DENSE_RANK <= 2 returns three Java learners because of the tie, while ROW_NUMBER <= 2 would return exactly two.',
      ],
    },
    {
      title: 'Running totals, moving averages and frames',
      level: 'intermediate',
      language: 'sql',
      filename: 'running-totals.sql',
      code: `CREATE TABLE study (day VARCHAR(10) PRIMARY KEY, minutes INTEGER NOT NULL);
INSERT INTO study (day, minutes) VALUES
  ('2026-03-01', 30), ('2026-03-02', 45), ('2026-03-03', 0), ('2026-03-04', 60),
  ('2026-03-05', 20), ('2026-03-06', 50), ('2026-03-07', 40);

SELECT day, minutes,
       SUM(minutes) OVER (ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       ROUND(AVG(minutes) OVER (ORDER BY day ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) AS avg_3_days,
       minutes - LAG(minutes, 1, 0) OVER (ORDER BY day) AS change_from_yesterday,
       SUM(minutes) OVER () AS week_total
FROM study
ORDER BY day;

-- RANGE versus ROWS when ORDER BY values tie
CREATE TABLE sales (sold_on VARCHAR(10) NOT NULL, amount INTEGER NOT NULL);
INSERT INTO sales (sold_on, amount) VALUES ('2026-03-01', 100), ('2026-03-01', 200), ('2026-03-02', 50);
SELECT sold_on, amount,
       SUM(amount) OVER (ORDER BY sold_on) AS default_range,
       SUM(amount) OVER (ORDER BY sold_on, amount ROWS UNBOUNDED PRECEDING) AS by_rows
FROM sales ORDER BY sold_on, amount;`,
      output: `day         minutes  running_total  avg_3_days  change_from_yesterday  week_total
----------  -------  -------------  ----------  ---------------------  ----------
2026-03-01  30       30             30.0        30                     245
2026-03-02  45       75             37.5        15                     245
2026-03-03  0        75             25.0        -45                    245
2026-03-04  60       135            35.0        60                     245
2026-03-05  20       155            26.7        -40                    245
2026-03-06  50       205            43.3        30                     245
2026-03-07  40       245            36.7        -10                    245

sold_on     amount  default_range  by_rows
----------  ------  -------------  -------
2026-03-01  100     300            100
2026-03-01  200     300            300
2026-03-02  50      350            350`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53.',
        'The frame defines which rows feed each calculation: from the start to the current row for the running total, the current and two previous rows for the moving average. The first two averages cover fewer than three days because there are no earlier rows.',
        'LAG(minutes, 1, 0) reads the previous day\'s value with 0 as the default for the first row. OVER () with nothing inside makes the whole result one window, so every row shows the week total.',
        'With the default RANGE frame both 1 March sales are peers and get the same running total (300). A ROWS frame with a complete ORDER BY adds them one row at a time (100, then 300).',
      ],
    },
    {
      title: 'Streaks and week-over-week change',
      level: 'advanced',
      language: 'sql',
      filename: 'streaks.sql',
      code: `CREATE TABLE activity (learner VARCHAR(20) NOT NULL, day_no INTEGER NOT NULL, PRIMARY KEY (learner, day_no));
-- day_no counts days since the platform launched, so consecutive days differ by 1
INSERT INTO activity (learner, day_no) VALUES
  ('asha', 1), ('asha', 2), ('asha', 3), ('asha', 5), ('asha', 6),
  ('ravi', 2), ('ravi', 4), ('ravi', 5), ('ravi', 6), ('ravi', 7);

-- Gaps and islands: consecutive days share the same (day_no - row_number) value
WITH numbered AS (
  SELECT learner, day_no, day_no - ROW_NUMBER() OVER (PARTITION BY learner ORDER BY day_no) AS island
  FROM activity
),
streaks AS (
  SELECT learner, MIN(day_no) AS first_day, MAX(day_no) AS last_day, COUNT(*) AS length
  FROM numbered GROUP BY learner, island
)
SELECT learner, first_day, last_day, length,
       RANK() OVER (PARTITION BY learner ORDER BY length DESC) AS streak_rank
FROM streaks ORDER BY learner, first_day;

CREATE TABLE weekly_xp (learner VARCHAR(20) NOT NULL, week INTEGER NOT NULL, xp INTEGER NOT NULL);
INSERT INTO weekly_xp (learner, week, xp) VALUES
  ('asha', 1, 300), ('asha', 2, 450), ('asha', 3, 420), ('ravi', 1, 200), ('ravi', 2, 200), ('ravi', 3, 500);

SELECT learner, week, xp,
       xp - LAG(xp) OVER w AS change,
       ROUND(100.0 * (xp - LAG(xp) OVER w) / LAG(xp) OVER w, 1) AS pct_change,
       FIRST_VALUE(xp) OVER w AS week1_xp
FROM weekly_xp
WINDOW w AS (PARTITION BY learner ORDER BY week)
ORDER BY learner, week;`,
      output: `learner  first_day  last_day  length  streak_rank
-------  ---------  --------  ------  -----------
asha     1          3         3       1
asha     5          6         2       2
ravi     2          2         1       2
ravi     4          7         4       1

learner  week  xp   change  pct_change  week1_xp
-------  ----  ---  ------  ----------  --------
asha     1     300  NULL    NULL        300
asha     2     450  150     50.0        300
asha     3     420  -30     -6.7        300
ravi     1     200  NULL    NULL        200
ravi     2     200  0       0.0         200
ravi     3     500  300     150.0       200`,
      steps: [
        'Run in psql or sqlite3; the output shown was produced with SQLite 3.53. With real dates in PostgreSQL, subtract ROW_NUMBER() days from the date instead: day - (ROW_NUMBER() OVER (...))::int.',
        'Within one streak both day_no and ROW_NUMBER go up by one, so their difference stays the same; a gap changes it. Grouping by that difference turns each run of consecutive days into one row (the gaps-and-islands technique).',
        'The WINDOW clause names a window definition once and reuses it. LAG returns NULL for each learner\'s first week, so change and pct_change are NULL there, and integer xp is multiplied by 100.0 to get a decimal percentage.',
      ],
    },
  ],
  lineByLine: [
    { code: 'RANK() OVER (PARTITION BY track ORDER BY points DESC)', note: 'Ranking restarts for each track.' },
    { code: 'ROWS BETWEEN 2 PRECEDING AND CURRENT ROW', note: 'A frame of the current and two previous rows.' },
    { code: 'day_no - ROW_NUMBER() OVER (...) AS island', note: 'Consecutive rows share one island value.' },
  ],
  realWorld: [
    'TUC\'s weekly leaderboard ranks learners by XP within each track with DENSE_RANK, shows each learner\'s change since last week with LAG, and displays a 7-day moving average of study minutes.',
  ],
  mistakes: [
    { mistake: 'Filtering on a window function in WHERE.', fix: 'Wrap the query and filter outside.' },
    { mistake: 'Relying on the default RANGE frame with ties.', fix: 'Use ROWS and a complete ORDER BY.' },
    { mistake: 'Using ROW_NUMBER for ties that should share a rank.', fix: 'Use RANK or DENSE_RANK.' },
  ],
  bestPractices: [
    'Always give ranking functions a complete ORDER BY.',
    'Use ROWS frames for running totals over duplicates.',
    'Filter window results in an outer query.',
  ],
  interview: [
    { level: 'beginner', question: 'How does a window function differ from GROUP BY?', answer: 'GROUP BY collapses each group into one output row, while a window function keeps every input row and adds a value computed over its related rows, such as a rank or running total.' },
    { level: 'beginner', question: 'How do the window functions ROW_NUMBER, RANK and DENSE_RANK handle ties?', answer: 'ROW_NUMBER gives every row a distinct number, RANK gives tied rows the same rank and leaves gaps after them, and DENSE_RANK gives ties the same rank without gaps.' },
    { level: 'intermediate', question: 'What does PARTITION BY do in a window?', answer: 'It divides rows into independent groups so the function restarts for each one, like ranking learners separately per track, without collapsing rows as GROUP BY would.' },
    { level: 'intermediate', question: 'What is a window frame and why does it matter?', answer: 'The frame chooses which rows around the current one feed an aggregate, such as all preceding rows for a running total or six preceding rows for a moving average; the default RANGE frame groups ties together.' },
    { level: 'advanced', question: 'How do LAG and LEAD work?', answer: 'They return a value from a previous or following row in the partition order, with an optional offset and default, making period-over-period changes possible without a self join.' },
    { level: 'scenario', question: 'How do you get the top three courses per category including ties?', answer: 'Compute DENSE_RANK or RANK over a partition by category ordered by the metric in a subquery or CTE, then filter rank <= 3 in the outer query.' },
    { level: 'production', question: 'How do you find consecutive-day streaks in SQL?', answer: 'Number each learner\'s activity days with ROW_NUMBER and subtract it from the day value; consecutive days share the same difference, so grouping by it yields each streak\'s start, end and length.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Leaderboard', task: 'Rank learners per track with all three ranking functions.', expected: 'Ties behave as expected.' },
    { level: 'intermediate', title: 'Trends', task: 'Add running totals, moving averages and day-over-day change.', expected: 'Frames are explicit.' },
    { level: 'advanced', title: 'Streaks', task: 'Find each learner\'s study streaks with gaps and islands.', expected: 'Each streak appears once.' },
  ],
  quiz: [
    { question: 'Which function leaves gaps after ties?', options: ['ROW_NUMBER', 'RANK', 'DENSE_RANK'], answer: 1, explanation: 'RANK skips numbers after tied rows.' },
    { question: 'Where can you filter on a window function\'s result?', options: ['In WHERE of the same query', 'In an outer query or CTE', 'In GROUP BY'], answer: 1, explanation: 'Windows are computed after WHERE.' },
    { question: 'What does LAG(xp) return for the first row of a partition?', options: ['0', 'NULL unless a default is given', 'The last row'], answer: 1, explanation: 'There is no previous row.' },
  ],
  diagrams: [],
};
