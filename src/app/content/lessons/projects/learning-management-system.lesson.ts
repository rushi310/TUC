import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'learning-management-system',
  title: 'Learning Management System',
  level: 'advanced',
  minutes: 1800,
  summary: 'Build a learning management system: courses with modules and lessons, enrolment, progress tracking with prerequisites, server-graded quizzes with attempt limits, instructor authoring, certificates, role-based access, and an Angular learner experience that is accessible and works on slow connections.',

  definition: [
    'A learning management system (LMS) delivers structured courses to learners and gives instructors tools to author content and assess progress; it is the kind of platform you are reading now, with enrolment, progress, quizzes and certificates on top of content.',
  ],
  why: [
    'An LMS combines content modelling, user-specific state, assessment integrity and reporting; it is a natural project for a training-institute graduate to explain because you know the domain from the learner\'s side.',
  ],
  internals: [
    'Requirements: catalogue of published courses; enrolment (free or paid); lesson player with text, code and video; progress per lesson; modules that unlock after prerequisites; quizzes with randomised questions and attempt limits; certificates on completion; instructor dashboards for completion and quiz analytics.',
    'Roles: LEARNER sees enrolled courses and their own progress; INSTRUCTOR authors and publishes their own courses and sees their learners\' progress; ADMIN manages users, categories and featured courses; every query is scoped by enrolment or course ownership.',
    'Database schema: courses (slug unique, status DRAFT or PUBLISHED, instructor_id), modules (course_id, position), lessons (module_id, position, type), module_prerequisites, enrolments (user_id, course_id unique pair), lesson_progress (enrolment_id, lesson_id unique pair, completed_at), quizzes, questions, quiz_attempts, certificates (verification code unique).',
    'Content versioning: editing a published course creates a new draft version; learners keep progress keyed by stable lesson IDs, progress for removed lessons is ignored in percentages, and certificates record the version completed.',
    'Assessment integrity: correct answers never leave the server, grading happens server-side, attempts are counted in the database with a unique attempt number, and timed quizzes store a server-side start time rather than trusting a client timer.',
    'Front end: Angular routes for catalogue, course overview, lesson player and quiz; signals for the current lesson and progress; keyboard-accessible player controls, captions for video, and progress saved with retry when the network drops.',
  ],
  syntax: [
    {
      title: 'Course domain model',
      level: 'advanced',
      language: 'text',
      code: `Course (slug, status, version, instructorId)
  Module (position, prerequisites: Module[])
    Lesson (stable id, position, type: TEXT | VIDEO | CODE)
  Quiz (passPercent, maxAttempts, timeLimitMin)
    Question (text, options, correctIndex - server only)
Enrolment (userId, courseId) 1..* LessonProgress (lessonId, completedAt)
Enrolment 1..* QuizAttempt (attemptNo, startedAt, submittedAt, percent)
Enrolment 0..1 Certificate (verificationCode, courseVersion, issuedAt)`,
    },
  ],
  examples: [
    {
      title: 'Course schema and completion report',
      level: 'beginner',
      language: 'sql',
      filename: 'lms.sql',
      code: `-- SQLite here; the same design works in MySQL 8 or PostgreSQL
CREATE TABLE lessons (id TEXT PRIMARY KEY, course TEXT NOT NULL, position INTEGER NOT NULL);
CREATE TABLE enrolments (id INTEGER PRIMARY KEY, learner TEXT NOT NULL, course TEXT NOT NULL, UNIQUE (learner, course));
CREATE TABLE lesson_progress (enrolment_id INTEGER NOT NULL REFERENCES enrolments(id), lesson_id TEXT NOT NULL REFERENCES lessons(id), completed_at TEXT NOT NULL, PRIMARY KEY (enrolment_id, lesson_id));
INSERT INTO lessons VALUES ('ng-setup','angular',1),('ng-components','angular',2),('ng-signals','angular',3),('ng-routing','angular',4),('sql-select','sql',1),('sql-joins','sql',2);
INSERT INTO enrolments VALUES (1,'asha','angular'),(2,'rohan','angular'),(3,'asha','sql');
INSERT INTO lesson_progress VALUES (1,'ng-setup','2026-03-01'),(1,'ng-components','2026-03-02'),(1,'ng-signals','2026-03-04'),(2,'ng-setup','2026-03-03'),(3,'sql-select','2026-03-05'),(3,'sql-joins','2026-03-06');
SELECT e.learner, e.course,
       COUNT(p.lesson_id) AS done,
       (SELECT COUNT(*) FROM lessons l WHERE l.course = e.course) AS total,
       ROUND(100.0 * COUNT(p.lesson_id) / (SELECT COUNT(*) FROM lessons l WHERE l.course = e.course)) AS pct
FROM enrolments e LEFT JOIN lesson_progress p ON p.enrolment_id = e.id
GROUP BY e.id
ORDER BY e.course, pct DESC;`,
      output: `learner  course   done  total  pct
-------  -------  ----  -----  -----
asha     angular  3     4      75.0
rohan    angular  1     4      25.0
asha     sql      2     2      100.0`,
      steps: [
        'Run with sqlite3 or paste into any SQL playground.',
        'The composite primary key on lesson_progress makes "mark complete" idempotent: completing the same lesson twice cannot inflate progress.',
        'LEFT JOIN keeps enrolled learners with no progress in the report, which an instructor needs to see who has not started.',
      ],
    },
    {
      title: 'Progress, prerequisites and the continue button',
      level: 'intermediate',
      language: 'javascript',
      filename: 'progress.js',
      code: `// Node 24, no dependencies: course progress, prerequisite unlocking and the "continue" lesson
const course = {
  id: 'angular-22',
  modules: [
    { id: 'm1', lessons: ['setup', 'components', 'templates'], requires: [] },
    { id: 'm2', lessons: ['signals', 'di'], requires: ['m1'] },
    { id: 'm3', lessons: ['routing', 'forms', 'http'], requires: ['m1', 'm2'] },
  ],
};

function summarise(course, completed) {
  const done = new Set(completed);
  const moduleDone = (m) => m.lessons.every((l) => done.has(l));
  const all = course.modules.flatMap((m) => m.lessons);
  const rows = course.modules.map((m) => {
    const unlocked = m.requires.every((id) => moduleDone(course.modules.find((x) => x.id === id)));
    const count = m.lessons.filter((l) => done.has(l)).length;
    return { id: m.id, unlocked, progress: \`\${count}/\${m.lessons.length}\` };
  });
  const next = course.modules
    .filter((m, i) => rows[i].unlocked)
    .flatMap((m) => m.lessons)
    .find((l) => !done.has(l)) ?? null;
  const known = completed.filter((l) => all.includes(l)); // ignore stale ids from an older course version
  const percent = Math.round((new Set(known).size / all.length) * 100);
  return { percent, next, rows };
}

for (const completed of [[], ['setup', 'components', 'templates', 'signals'], ['setup', 'components', 'templates', 'signals', 'di', 'routing', 'removed-lesson']]) {
  const s = summarise(course, completed);
  console.log(\`\${String(s.percent).padStart(3)}% next=\${s.next} \` + s.rows.map((r) => \`\${r.id}:\${r.progress}\${r.unlocked ? '' : '(locked)'}\`).join(' '));
}`,
      output: `  0% next=setup m1:0/3 m2:0/2(locked) m3:0/3(locked)
 50% next=di m1:3/3 m2:1/2 m3:0/3(locked)
 75% next=forms m1:3/3 m2:2/2 m3:1/3`,
      runnable: true,
      steps: [
        'Save as progress.js and run node progress.js (Node 18 or later; written for Node 24).',
        'A module unlocks only when every lesson in its prerequisite modules is complete, and the continue target is the first unfinished lesson in an unlocked module.',
        'The third run includes a lesson ID that no longer exists in the course; it is ignored in the percentage, which is how content edits avoid corrupting progress.',
      ],
    },
    {
      title: 'Server-graded quiz with attempt limits',
      level: 'advanced',
      language: 'javascript',
      filename: 'quiz-api.js',
      code: `// Node 24 + Express 5: server-side quiz grading - answers never reach the browser, attempts are limited
const express = require('express');

const quiz = {
  id: 'q-signals',
  maxAttempts: 2,
  passPercent: 60,
  questions: [
    { id: 'q1', text: 'Which function creates derived state?', options: ['signal', 'computed', 'effect'], answer: 1 },
    { id: 'q2', text: 'Which API updates a signal from its old value?', options: ['set', 'update', 'mutate'], answer: 1 },
    { id: 'q3', text: 'Where should side effects that sync to storage live?', options: ['computed', 'template', 'effect'], answer: 2 },
  ],
};
const attempts = new Map(); // \`\${userId}:\${quizId}\` -> number; a database collection in the real LMS

const app = express();
app.use(express.json());
app.use((req, res, next) => { req.user = { id: req.get('x-demo-user') }; next(); }); // stands in for JWT auth

app.get('/api/v1/quizzes/:id', (req, res) => {
  // Strip answers before sending
  res.json({ id: quiz.id, questions: quiz.questions.map(({ answer, ...q }) => q) });
});

app.post('/api/v1/quizzes/:id/attempts', (req, res) => {
  const key = \`\${req.user.id}:\${quiz.id}\`;
  const used = attempts.get(key) ?? 0;
  if (used >= quiz.maxAttempts) return res.status(409).json({ error: 'NO_ATTEMPTS_LEFT' });
  const answers = req.body.answers ?? {};
  const unknown = Object.keys(answers).filter((id) => !quiz.questions.some((q) => q.id === id));
  if (unknown.length) return res.status(400).json({ error: 'UNKNOWN_QUESTION', ids: unknown });
  attempts.set(key, used + 1);
  const correct = quiz.questions.filter((q) => answers[q.id] === q.answer).length;
  const percent = Math.round((correct / quiz.questions.length) * 100);
  res.status(201).json({ attempt: used + 1, correct, percent, passed: percent >= quiz.passPercent });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/api/v1/quizzes/q-signals\`;
  const paper = await (await fetch(base)).json();
  console.log('answers sent to client:', paper.questions.some((q) => 'answer' in q));
  const submit = async (user, answers) => {
    const r = await fetch(\`\${base}/attempts\`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-demo-user': user }, body: JSON.stringify({ answers }) });
    console.log(\`\${user} \${r.status} \${await r.text()}\`);
  };
  await submit('u1', { q1: 1, q2: 2, q3: 0 });
  await submit('u1', { q1: 1, q2: 1, q3: 2 });
  await submit('u1', { q1: 1, q2: 1, q3: 2 });
  await submit('u2', { q9: 0 });
  server.close();
});`,
      output: `answers sent to client: false
u1 201 {"attempt":1,"correct":1,"percent":33,"passed":false}
u1 201 {"attempt":2,"correct":3,"percent":100,"passed":true}
u1 409 {"error":"NO_ATTEMPTS_LEFT"}
u2 400 {"error":"UNKNOWN_QUESTION","ids":["q9"]}`,
      runnable: true,
      steps: [
        'Run from a folder where express 5 is installed: npm install express, then node quiz-api.js (Node 24).',
        'The GET response strips the answer field, so inspecting network traffic reveals nothing; grading compares submitted indexes with answers held only on the server.',
        'Unknown question IDs are rejected before an attempt is counted, and the third attempt returns 409 because the limit is a business rule, not a rate limit.',
      ],
    },
  ],
  lineByLine: [
    { code: 'PRIMARY KEY (enrolment_id, lesson_id)', note: 'makes marking a lesson complete idempotent' },
    { code: 'questions.map(({ answer, ...q }) => q)', note: 'removes the correct answer before a question leaves the server' },
    { code: 'UNIQUE (learner, course)', note: 'stops duplicate enrolments created by double clicks or retries' },
  ],
  realWorld: [
    'At TUC this project mirrors the institute\'s own delivery: batches become courses, weekly machine tests become quizzes, and the progress features of this platform are a working reference for the design.',
  ],
  mistakes: [
    { mistake: 'Sending correct answers to the browser and grading in JavaScript on the client', fix: 'Send questions without answers and grade on the server, recording each attempt.' },
    { mistake: 'Keying progress by lesson position, so inserting a lesson shifts everyone\'s progress', fix: 'Key progress by a stable lesson ID and compute positions at read time.' },
    { mistake: 'Letting instructors query any course\'s learners by changing the course ID', fix: 'Check that the course belongs to the instructor in the service before running analytics queries.' },
  ],
  bestPractices: [
    'Grade on the server and never send answers to the browser.',
    'Key progress by stable lesson IDs so content edits do not erase it.',
    'Scope instructor and learner queries by ownership and enrolment.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the core entities of a learning management system?', answer: 'Courses, modules, lessons, enrolments, lesson progress, quizzes with questions and attempts, certificates, and users with learner, instructor and admin roles.' },
    { level: 'beginner', question: 'Why should quiz grading happen on the server?', answer: 'Anything in the browser can be read and modified, so answers sent to the client can be copied and client-computed scores can be forged; the server holds answers and records the result.' },
    { level: 'intermediate', question: 'How do you implement module prerequisites?', answer: 'Store prerequisite relationships between modules and compute unlocked state from the learner\'s completed lessons, enforcing it on the server when a locked lesson is requested.' },
    { level: 'intermediate', question: 'How do you keep learner progress correct when an instructor edits a published course?', answer: 'Key progress by stable lesson IDs, version the course, ignore progress for removed lessons in percentages, and record the version on certificates.' },
    { level: 'advanced', question: 'How would you implement a timed quiz that cannot be extended by changing the device clock?', answer: 'Record startedAt on the server when the attempt begins, compute the deadline there, and reject or auto-submit answers received after the deadline plus a small grace period.' },
    { level: 'scenario', question: 'Learners on mobile data complain that progress is lost when the connection drops. What do you change?', answer: 'Save progress optimistically in the UI, queue failed requests with retry and backoff, make the completion endpoint idempotent and show an unsaved indicator until the server confirms.' },
    { level: 'production', question: 'How would you scale video delivery in the LMS?', answer: 'Store videos in object storage, transcode to adaptive bitrate (HLS), serve through a CDN with signed URLs for paid content, and keep only metadata and captions in the database.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Course authoring', task: 'Build instructor screens and APIs to create courses, modules and lessons, reorder them and publish a version.', expected: 'A draft-to-published flow where learners only ever see published versions.' },
    { level: 'intermediate', title: 'Progress tracking', task: 'Implement idempotent lesson completion, progress percentages, prerequisite unlocking and a continue button in Angular with signals.', expected: 'Completing all lessons in module 1 unlocks module 2 without a page reload.' },
    { level: 'advanced', title: 'Assessments and certificates', task: 'Implement server-graded quizzes with attempt limits and timing, then issue a certificate with a public verification code on course completion.', expected: 'A verification page that confirms a valid code and rejects an invented one.' },
  ],
  quiz: [
    { question: 'Where should the correct answer for each quiz question live?', options: ['In the Angular component', 'In localStorage after the first attempt', 'Only on the server, used during grading', 'In the page HTML as a hidden field'], answer: 2, explanation: 'Any copy in the browser can be read in developer tools; server-side grading keeps assessments honest.' },
    { question: 'What makes marking a lesson complete idempotent?', options: ['A loading spinner', 'A unique key on (enrolment, lesson) so a repeat insert changes nothing', 'Disabling the button forever', 'A setTimeout'], answer: 1, explanation: 'The database constraint guarantees one completion row per learner and lesson even when requests are retried.' },
    { question: 'Why key progress by stable lesson IDs instead of positions?', options: ['IDs are shorter', 'Inserting or reordering lessons would otherwise shift progress onto the wrong lessons', 'Positions cannot be indexed', 'Angular requires string keys'], answer: 1, explanation: 'Positions change when content changes; a stable ID keeps each completion attached to the lesson that was actually finished.' },
  ],
  diagrams: ['fullstack-architecture', 'angular-signals', 'jwt-auth'],
};
