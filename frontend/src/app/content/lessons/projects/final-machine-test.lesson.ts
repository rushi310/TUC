import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'final-machine-test',
  title: 'Final Machine Test',
  level: 'advanced',
  minutes: 360,
  summary: 'Prepare for and pass the TUC final machine test: a timed, practical assessment where you build working features from a written brief, covering problem solving, a REST endpoint with validation and pagination, SQL or MongoDB queries and a small front-end screen, judged on correctness, code quality and how you explain it.',

  definition: [
    'A machine test is a time-boxed practical exam (typically three hours) in which you receive a brief and must produce running code on a provided machine; examiners run it, read it and ask you to explain or change it, so it measures real working ability rather than recall.',
  ],
  why: [
    'Many service and product companies hiring freshers in India use a machine round after the aptitude test, and the TUC final machine test mirrors that format, so practising here turns the first real interview round into a familiar exercise.',
  ],
  internals: [
    'Rule: you implement one complete module on your own, without copying existing code or earlier projects; suggested modules are Employee, Product, Order, Fee or Attendance management, each with a model, CRUD endpoints, validation, a search or report and a screen.',
    'Format: read the brief (15 minutes), plan data and endpoints (15 minutes), build the core requirement first (about 90 minutes), add validation, error handling and edge cases (40 minutes), and keep 20 minutes to run everything, write the README and tidy up.',
    'Typical tasks: clean and summarise a dataset, build CRUD plus search and pagination for one resource, write grouping and ranking queries, and show the data in a simple Angular or HTML screen with a form; the brief usually hides edge cases such as duplicates, invalid input and ties.',
    'Scoring: does it run from a clean checkout (most weight), are requirements met, is input validated with clear status codes, is the code readable with meaningful names, is there a README with run steps, and can you explain and modify it when the examiner asks.',
    'Strategy: get a thin end-to-end slice working early and commit it, then deepen; never spend thirty minutes on styling while an endpoint is broken; read the brief again at the halfway mark to catch missed requirements.',
    'After the test: the examiner may ask you to add a filter, change a sort order or fix a planted bug live; practise reading your own code aloud and making small changes quickly without breaking what works.',
  ],
  syntax: [
    {
      title: 'Three-hour plan',
      level: 'advanced',
      language: 'text',
      code: `00:00-00:15  Read the brief twice; list entities, endpoints, rules and edge cases
00:15-00:30  Sketch the data model and the API table; create the project and run it once
00:30-02:00  Core: model, endpoints or queries, one screen; commit after each working step
02:00-02:40  Validation, error responses, edge cases from the brief (duplicates, ties, empty)
02:40-03:00  Fresh run from a clean terminal, README with run steps, remove dead code`,
    },
  ],
  examples: [
    {
      title: 'Clean, validate, group and rank a dataset',
      level: 'beginner',
      language: 'javascript',
      filename: 'results.js',
      code: `// Node 24, no dependencies: a typical machine-test task - clean, validate, group and rank results
const raw = [
  { roll: 'FSJ01', name: ' Asha Patil ', batch: 'FSJ-Jan', marks: '82' },
  { roll: 'FSJ02', name: 'Rohan Desai', batch: 'FSJ-Jan', marks: '91' },
  { roll: 'MN01', name: 'Neha Kulkarni', batch: 'MEAN-Feb', marks: '74' },
  { roll: 'FSJ03', name: 'Kiran More', batch: 'FSJ-Jan', marks: 'abc' },
  { roll: 'MN02', name: 'Sameer Joshi', batch: 'MEAN-Feb', marks: '74' },
  { roll: 'FSJ02', name: 'Rohan Desai', batch: 'FSJ-Jan', marks: '91' },
];

function validate(rows) {
  const seen = new Set();
  const valid = [];
  const errors = [];
  for (const r of rows) {
    const marks = Number(r.marks);
    if (seen.has(r.roll)) { errors.push(\`\${r.roll}: duplicate roll number\`); continue; }
    if (!Number.isInteger(marks) || marks < 0 || marks > 100) { errors.push(\`\${r.roll}: marks must be 0-100\`); continue; }
    seen.add(r.roll);
    valid.push({ ...r, name: r.name.trim(), marks });
  }
  return { valid, errors };
}

const grade = (m) => (m >= 85 ? 'A' : m >= 70 ? 'B' : m >= 50 ? 'C' : 'F');

function report(rows) {
  const byBatch = Map.groupBy(rows, (r) => r.batch);
  return [...byBatch.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([batch, list]) => {
      const sorted = list.toSorted((a, b) => b.marks - a.marks || a.name.localeCompare(b.name));
      const avg = list.reduce((s, r) => s + r.marks, 0) / list.length;
      let rank = 0;
      const ranked = sorted.map((r, i) => {
        if (i === 0 || r.marks !== sorted[i - 1].marks) rank = i + 1; // ties share a rank
        return \`  \${rank}. \${r.name} \${r.marks} \${grade(r.marks)}\`;
      });
      return [\`\${batch} (avg \${avg.toFixed(1)})\`, ...ranked].join('\\n');
    })
    .join('\\n');
}

const { valid, errors } = validate(raw);
console.log(report(valid));
console.log('errors:', errors.join('; '));`,
      output: `FSJ-Jan (avg 86.5)
  1. Rohan Desai 91 A
  2. Asha Patil 82 B
MEAN-Feb (avg 74.0)
  1. Neha Kulkarni 74 B
  1. Sameer Joshi 74 B
errors: FSJ03: marks must be 0-100; FSJ02: duplicate roll number`,
      runnable: true,
      steps: [
        'Save as results.js and run node results.js; Map.groupBy and toSorted need Node 21 or later (written for Node 24).',
        'Validation happens before grouping: the non-numeric marks row and the duplicate roll number are rejected with a reason instead of crashing the report.',
        'Ties share a rank (competition ranking), and the secondary sort by name makes the output deterministic, which examiners check by running your code twice.',
      ],
    },
    {
      title: 'Search endpoint with validation and pagination',
      level: 'intermediate',
      language: 'javascript',
      filename: 'search-api.js',
      code: `// Node 24 + Express 5: machine-test endpoint with query validation, filtering, sorting and pagination
const express = require('express');

const students = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1,
  name: \`Student \${String(i + 1).padStart(2, '0')}\`,
  batch: i % 3 === 0 ? 'SB-Mar' : 'FSJ-Jan',
  score: (i * 37) % 101,
}));

function parseQuery(q) {
  const errors = [];
  const page = q.page === undefined ? 1 : Number(q.page);
  const size = q.size === undefined ? 5 : Number(q.size);
  if (!Number.isInteger(page) || page < 1) errors.push('page must be an integer >= 1');
  if (!Number.isInteger(size) || size < 1 || size > 50) errors.push('size must be 1..50');
  const sort = q.sort ?? 'name';
  if (!['name', '-score'].includes(sort)) errors.push('sort must be name or -score');
  return { errors, page, size, sort, batch: q.batch };
}

const app = express();
app.get('/api/v1/students', (req, res) => {
  const { errors, page, size, sort, batch } = parseQuery(req.query);
  if (errors.length) return res.status(400).json({ errors });
  let rows = batch ? students.filter((s) => s.batch === batch) : students;
  rows = rows.toSorted(sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => b.score - a.score || a.id - b.id);
  const items = rows.slice((page - 1) * size, page * size).map((s) => \`\${s.id}:\${s.score}\`);
  res.json({ page, size, total: rows.length, pages: Math.ceil(rows.length / size), items });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1/students\`;
  for (const qs of ['', '?page=5', '?batch=SB-Mar&sort=-score&size=3', '?page=0&size=99', '?sort=age']) {
    const r = await fetch(base + qs);
    console.log(\`GET \${qs || '(no query)'} -> \${r.status} \${await r.text()}\`);
  }
  server.close();
});`,
      output: `GET (no query) -> 200 {"page":1,"size":5,"total":23,"pages":5,"items":["1:0","2:37","3:74","4:10","5:47"]}
GET ?page=5 -> 200 {"page":5,"size":5,"total":23,"pages":5,"items":["21:33","22:70","23:6"]}
GET ?batch=SB-Mar&sort=-score&size=3 -> 200 {"page":1,"size":3,"total":8,"pages":3,"items":["22:70","19:60","16:50"]}
GET ?page=0&size=99 -> 400 {"errors":["page must be an integer >= 1","size must be 1..50"]}
GET ?sort=age -> 400 {"errors":["sort must be name or -score"]}`,
      runnable: true,
      steps: [
        'Run from a folder where express 5 is installed: npm install express, then node search-api.js (Node 24).',
        'Every query parameter is validated and all problems are reported together with 400, instead of silently falling back to defaults the examiner did not ask for.',
        'The response includes total and pages so a front end can render pagination, and the tie-breaker on id keeps the score sort stable across pages.',
      ],
    },
    {
      title: 'Rank students within each batch with SQL window functions',
      level: 'advanced',
      language: 'sql',
      filename: 'ranking.sql',
      code: `-- SQLite 3.25+ or MySQL 8: top performers per batch, with ties sharing a rank
CREATE TABLE results (roll TEXT PRIMARY KEY, name TEXT NOT NULL, batch TEXT NOT NULL, marks INTEGER NOT NULL CHECK (marks BETWEEN 0 AND 100));
INSERT INTO results VALUES
  ('FSJ01', 'Asha Patil', 'FSJ-Jan', 82), ('FSJ02', 'Rohan Desai', 'FSJ-Jan', 91), ('FSJ04', 'Pooja Shah', 'FSJ-Jan', 82),
  ('MN01', 'Neha Kulkarni', 'MEAN-Feb', 74), ('MN02', 'Sameer Joshi', 'MEAN-Feb', 74), ('MN03', 'Vikas Rao', 'MEAN-Feb', 48);
SELECT batch, name, marks, rnk
FROM (
  SELECT batch, name, marks,
         RANK() OVER (PARTITION BY batch ORDER BY marks DESC) AS rnk
  FROM results
) ranked
WHERE rnk <= 2
ORDER BY batch, rnk, name;`,
      output: `batch     name           marks  rnk
--------  -------------  -----  ---
FSJ-Jan   Rohan Desai    91     1
FSJ-Jan   Asha Patil     82     2
FSJ-Jan   Pooja Shah     82     2
MEAN-Feb  Neha Kulkarni  74     1
MEAN-Feb  Sameer Joshi   74     1`,
      steps: [
        'Run with sqlite3 (3.25 or later for window functions) or in MySQL 8.',
        'RANK gives tied rows the same rank and skips the next number, so both 82s in FSJ-Jan are rank 2 and both appear in a "top 2" result.',
        'The window function is computed in a subquery because WHERE runs before window functions are evaluated; filtering on rnk directly in the same SELECT is an error.',
      ],
    },
  ],
  lineByLine: [
    { code: 'RANK() OVER (PARTITION BY batch ORDER BY marks DESC)', note: 'ranks rows within each batch, with ties sharing a rank' },
    { code: 'Map.groupBy(rows, (r) => r.batch)', note: 'groups an array into a Map keyed by batch in one call' },
    { code: 'res.status(400).json({ errors })', note: 'reports every validation problem at once with the right status code' },
  ],
  realWorld: [
    'At TUC the final machine test closes both the Java full-stack and MEAN tracks and feeds placement readiness; past briefs (student results, library loans, fee tracking, inventory) follow the same shape as the examples here.',
  ],
  mistakes: [
    { mistake: 'Building the full UI first and leaving the endpoints broken at the deadline', fix: 'Build one thin end-to-end path first, commit it, then add features and polish.' },
    { mistake: 'Assuming input is clean, so one bad row crashes the whole program during evaluation', fix: 'Validate every record, collect errors with reasons and keep processing the valid ones.' },
    { mistake: 'Submitting code that only runs on your machine because of a hard-coded path or missing install step', fix: 'Use relative paths and do a final clean run following your own README.' },
  ],
  bestPractices: [
    'Make it run end to end first, then improve.',
    'Validate input and handle duplicates, ties and empty results.',
    'Leave time for the README and a final clean run.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a machine test and how is it different from a written test?', answer: 'It is a timed practical round where you build running code from a brief; examiners execute and read your code and ask you to change it, rather than marking answers to theory questions.' },
    { level: 'beginner', question: 'What do examiners usually check first in a machine test submission?', answer: 'Whether it runs from a clean checkout using the README\'s steps, then whether each stated requirement works, then validation, code readability and your explanation.' },
    { level: 'intermediate', question: 'How should you split three hours across a typical machine test brief?', answer: 'About 30 minutes reading and planning, 90 minutes on a working core, 40 minutes on validation and edge cases, and the last 20 minutes on a clean run and the README.' },
    { level: 'intermediate', question: 'Which edge cases do machine test briefs commonly hide?', answer: 'Duplicate records, invalid or missing fields, ties in rankings, empty result sets, pagination past the last page and case or whitespace differences in text input.' },
    { level: 'advanced', question: 'Why does a top-N per group query need a subquery when using RANK()?', answer: 'Window functions are evaluated after WHERE, so the rank must be computed in an inner query and filtered in the outer query, or with a CTE or QUALIFY where supported.' },
    { level: 'scenario', question: 'Forty minutes before the end your endpoint returns 500 for one input. What do you do?', answer: 'Reproduce it with that exact input, read the stack trace, add the missing validation or null check, commit the fix and only then return to unfinished optional features.' },
    { level: 'production', question: 'The examiner asks you to add a batch filter to your API live. How do you approach it?', answer: 'Explain where the change goes, add the parameter with validation, apply it before sorting and pagination, run the existing calls again to show nothing broke, then show the new behaviour.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Dataset task', task: 'Given a CSV of library loans, report overdue loans per member with total fine, rejecting rows with invalid dates and duplicate loan IDs.', expected: 'A deterministic report plus an error list, produced by one command documented in the README.' },
    { level: 'intermediate', title: 'API task', task: 'Build a books API with create, list, search by title, filter by author, sort and pagination, with 400 for invalid queries and 404 for unknown IDs.', expected: 'Curl or test calls in the README that show each requirement and each error code.' },
    { level: 'advanced', title: 'Full mock test', task: 'Attempt a past TUC brief in three hours with a timer, then compare your submission with the scoring checklist.', expected: 'A self-scored checklist naming the two weakest areas to practise before the final test.' },
  ],
  quiz: [
    { question: 'In a three-hour machine test, what should be working by the halfway point?', options: ['Final colours and fonts', 'A thin end-to-end path for the core requirement, committed', 'Every optional feature', 'Only the README'], answer: 1, explanation: 'A working core protects your score; everything after that adds marks rather than risking a non-running submission.' },
    { question: 'Two students both score 82, the second-highest mark in a batch. Using RANK(), what are their ranks?', options: ['2 and 3', 'Both 2, and the next student is rank 4', 'Both 2, and the next student is rank 3', '1 and 2'], answer: 1, explanation: 'RANK shares the rank on ties and leaves a gap; DENSE_RANK would give the next student rank 3.' },
    { question: 'An API receives page=0 when pages start at 1. What is the best response?', options: ['Silently return page 1', '500 Internal Server Error', '400 with a message saying page must be at least 1', 'An empty 200'], answer: 2, explanation: 'A clear 400 tells the client exactly what to fix, which examiners check when they test invalid input.' },
  ],
  diagrams: [],
};
