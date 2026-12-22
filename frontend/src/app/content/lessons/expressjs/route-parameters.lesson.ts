import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'route-parameters',
  title: 'Route Parameters',
  level: 'beginner',
  minutes: 12,
  summary: 'Route parameters in Express 5: reading req.params, multiple parameters in one path, why parameters are always strings, optional parameters with braces, validating and converting ids in middleware, and loading resources once with router.param.',

  definition: [
    'Route parameters are named segments of a URL path, written as `:name` in the route, whose actual values from the request URL are placed in `req.params`.',
  ],
  why: [
    'Nearly every resource URL such as `/students/42` or `/courses/node/lessons/7` carries ids in the path; reading and validating them correctly prevents crashes, wrong lookups and injection attacks.',
  ],
  internals: [
    '`app.get(\'/students/:id\', ...)` puts the matched segment in `req.params.id`; several parameters such as `/courses/:courseId/lessons/:lessonId` are all available.',
    'Parameter values are always strings; convert with `Number()` and validate, because `Number(\'abc\')` is NaN and `Number(\'\')` is 0.',
    'Express 5 removed inline regex like `:id(\\\\d+)`, so validate in a middleware or handler and return 400 for malformed ids.',
    '`router.param(\'id\', callback)` runs once per request before any route that contains `:id`, a good place to load the resource and attach it to `req`.',
    'Values are URL-decoded, so `/tags/node%20js` gives `"node js"`; never insert them directly into file paths or database queries.',
  ],
  syntax: [
    {
      title: 'Reading parameters',
      level: 'beginner',
      language: 'javascript',
      code: `app.get('/courses/:courseId/lessons/:lessonId', (req, res) => {
  const { courseId, lessonId } = req.params;    // both strings
  res.json({ courseId, lessonId });
});`,
    },
  ],
  examples: [
    {
      title: 'Single and multiple parameters',
      level: 'beginner',
      language: 'javascript',
      filename: 'params.js',
      code: `const express = require('express');

const app = express();

app.get('/students/:id', (req, res) => {
  res.json({ id: req.params.id, type: typeof req.params.id });
});

app.get('/courses/:courseId/lessons/:lessonId', (req, res) => {
  res.json(req.params);
});

app.get('/tags/:tag', (req, res) => res.json({ tag: req.params.tag }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/students/42', '/courses/node/lessons/streams', '/tags/node%20js']) {
    const res = await fetch(base + path);
    console.log(path, '->', await res.text());
  }
  server.close();
});`,
      output: `/students/42 -> {"id":"42","type":"string"}
/courses/node/lessons/streams -> {"courseId":"node","lessonId":"streams"}
/tags/node%20js -> {"tag":"node js"}`,
      runnable: true,
      steps: [
        'The id is the string "42", not the number 42; comparing it with `===` to a numeric id fails.',
        '`req.params` holds every named segment, so it can be passed on or destructured.',
        'Percent-encoded characters are decoded before you see them.',
      ],
    },
    {
      title: 'Validating ids in middleware',
      level: 'intermediate',
      language: 'javascript',
      filename: 'validate-id.js',
      code: `const express = require('express');

const students = [{ id: 1, name: 'Asha' }, { id: 2, name: 'Ravi' }];
const app = express();

function numericId(paramName) {
  return (req, res, next) => {
    const raw = req.params[paramName];
    if (!/^[1-9]\\d{0,9}$/.test(raw)) {
      return res.status(400).json({ error: \`\${paramName} must be a positive integer\` });
    }
    req.params[paramName] = raw;          // still a string; convert where it is used
    req.numericId = Number(raw);
    next();
  };
}

app.get('/students/:id', numericId('id'), (req, res) => {
  const student = students.find((s) => s.id === req.numericId);
  if (!student) return res.status(404).json({ error: 'Student not found' });
  res.json(student);
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const id of ['2', '99', 'abc', '0', '1e3']) {
    const res = await fetch(\`\${base}/students/\${id}\`);
    console.log(id.padEnd(4), res.status, await res.text());
  }
  server.close();
});`,
      output: `2    200 {"id":2,"name":"Ravi"}
99   404 {"error":"Student not found"}
abc  400 {"error":"id must be a positive integer"}
0    400 {"error":"id must be a positive integer"}
1e3  400 {"error":"id must be a positive integer"}`,
      runnable: true,
      steps: [
        'The middleware runs before the handler, so the handler only ever sees a valid id.',
        '`Number(\'1e3\')` would be 1000; the regular expression rejects such surprising formats instead of converting them.',
        'Malformed input gets 400, while a well-formed id that does not exist gets 404, so clients can tell the difference.',
      ],
    },
    {
      title: 'Loading the resource once with router.param',
      level: 'advanced',
      language: 'javascript',
      filename: 'router-param.js',
      code: `const express = require('express');

const db = {
  courses: new Map([['node', { id: 'node', title: 'Node.js', lessons: ['events', 'streams'] }]]),
  lookups: 0,
  async findCourse(id) { this.lookups++; return this.courses.get(id) ?? null; },
};

const router = express.Router();

router.param('courseId', async (req, res, next, courseId) => {
  try {
    if (!/^[a-z0-9-]{1,40}$/.test(courseId)) return res.status(400).json({ error: 'Invalid course id' });
    const course = await db.findCourse(courseId);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    req.course = course;                 // available to every route below
    next();
  } catch (err) {
    next(err);
  }
});

router.get('/:courseId', (req, res) => res.json({ title: req.course.title }));
router.get('/:courseId/lessons', (req, res) => res.json(req.course.lessons));

const app = express();
app.use('/courses', router);

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  for (const path of ['/courses/node', '/courses/node/lessons', '/courses/rust', '/courses/DROP%20TABLE']) {
    const res = await fetch(base + path);
    console.log(path, res.status, await res.text());
  }
  console.log('database lookups:', db.lookups);
  server.close();
});`,
      output: `/courses/node 200 {"title":"Node.js"}
/courses/node/lessons 200 ["events","streams"]
/courses/rust 404 {"error":"Course not found"}
/courses/DROP%20TABLE 400 {"error":"Invalid course id"}
database lookups: 3`,
      runnable: true,
      steps: [
        'The param callback runs before any route containing `:courseId`, so each handler can rely on `req.course`.',
        'Validation happens before the database call, which is why the malformed id caused no lookup (three lookups for four requests).',
        'The callback uses try/catch and `next(err)` so a database failure reaches the error handler.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const student = students.find((s) => s.id === req.params.id)', note: 'Compares a number with a string, so it never matches; convert the parameter first.' },
    { code: 'res.sendFile(`/uploads/${req.params.name}`)', note: 'A decoded parameter like ../../etc/passwd escapes the folder; validate names and use the root option.' },
  ],
  realWorld: [
    'TUC\'s lesson URLs are `/learn/:domainId/:topicId`; the API validates both against known slugs with a regular expression and returns 404 for unknown ones instead of querying the database with arbitrary strings.',
  ],
  mistakes: [
    { mistake: 'Treating NaN from Number(\'abc\') as a valid id.', fix: 'Validate the format before converting.' },
    { mistake: 'Repeating the same database lookup in every route.', fix: 'Use router.param or one loader middleware.' },
  ],
  bestPractices: [
    'Validate every parameter before using it.',
    'Return 400 for malformed ids and 404 for unknown ones.',
    'Load the resource once and attach it to the request.',
  ],
  interview: [
    { level: 'beginner', question: 'What are route parameters in Express?', answer: 'Named placeholders in a route path, written with a colon such as :id, whose values from the actual URL are captured and exposed as properties of req.params.' },
    { level: 'beginner', question: 'What type are values in req.params and why does it matter?', answer: 'They are always strings because they come from the URL, so numeric comparisons fail and arithmetic misbehaves unless you validate and convert them explicitly.' },
    { level: 'intermediate', question: 'How do you validate a route parameter in Express 5?', answer: 'Since inline regex patterns were removed, check it in a middleware or handler with a regular expression or a schema library, return 400 when it is malformed and only then convert and use it.' },
    { level: 'intermediate', question: 'What does router.param do?', answer: 'It registers a callback that runs once per request whenever a route with that parameter name matches, before the route handlers, commonly used to validate the value and load the referenced resource.' },
    { level: 'advanced', question: 'When should an invalid id produce 400 and when 404?', answer: 'A malformed value, such as letters where a numeric id is required, is a client error, 400; a well-formed id that refers to no existing resource is 404.' },
    { level: 'scenario', question: 'A route /files/:name serves uploaded files and a tester reads the server\'s .env file. What went wrong?', answer: 'The decoded parameter contained ../ and was joined into a path without checks; validate allowed characters, use res.sendFile with a root option or path.basename, and check the resolved path stays inside the folder.' },
    { level: 'production', question: 'How would you handle MongoDB ObjectId parameters safely?', answer: 'Validate the string with mongoose.isValidObjectId or a 24-hex regex and return 400 if invalid, convert it to an ObjectId, query with it, and return 404 when no document matches.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Params', task: 'Add GET /courses/:courseId/lessons/:lessonId returning both values.', expected: 'Correct JSON for several URLs.' },
    { level: 'intermediate', title: 'Validate', task: 'Write a reusable validateSlug middleware and apply it to three routes.', expected: 'Invalid slugs get 400.' },
    { level: 'advanced', title: 'Loader', task: 'Use router.param to load a lesson and share it between GET, PATCH and DELETE routes.', expected: 'One lookup per request.' },
  ],
  quiz: [
    { question: 'What type is req.params.id?', options: ['number', 'string', 'depends on the route'], answer: 1, explanation: 'Everything taken from the URL path is a string.' },
    { question: 'What replaced inline regex parameters like :id(\\\\d+) in Express 5?', options: ['Nothing is needed', 'Validation in middleware or the handler', 'app.regex()'], answer: 1, explanation: 'Express 5 removed regex in path strings, so validation moves into code.' },
    { question: 'When does a router.param callback run?', options: ['At start-up', 'Before routes that contain that parameter', 'After the response'], answer: 1, explanation: 'It runs once per request, before the matching route handlers.' },
  ],
  diagrams: [],
};
