import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'week-2-machine-test',
  title: 'Week 2 Machine Test: Employee Management REST API',
  level: 'intermediate',
  minutes: 90,
  summary: 'A timed machine test: build an Employee Management REST API with Express 5 that supports CRUD, search by name, filter by department, sorting, pagination and centralised error handling, following the routes, controllers and services structure, with a grading checklist and a reference solution core.',

  definition: [
    'The week 2 machine test is a practical assessment in which you build a complete Employee Management API from a written specification within a fixed time, demonstrating routing, layering, validation, querying and error handling.',
  ],
  why: [
    'Companies hiring Node developers often give exactly this kind of take-home or on-site test; practising under time pressure builds the habit of shipping a correct, well-structured API rather than a half-finished one.',
  ],
  internals: [
    'Requirements: `POST /api/v1/employees`, `GET /api/v1/employees`, `GET /api/v1/employees/:id`, `PATCH /api/v1/employees/:id`, `DELETE /api/v1/employees/:id`.',
    'The list endpoint supports `?search=` (name, case-insensitive), `?department=`, `?sort=salary` or `-salary` (descending), `?page=` and `?limit=` (max 50) and returns `{ data, meta: { page, limit, total, totalPages } }`.',
    'Validation: name at least 2 characters, a valid unique email (409 on duplicates), department from an allowed list, salary a positive number.',
    'All errors use `{ error: { code, message, details? } }` from one error handler; unknown routes return 404 in the same format.',
    'Structure: `routes/`, `controllers/`, `services/`, `repositories/`, `middleware/`, with `createApp()` separated from `server.js`; an in-memory repository is acceptable unless the test asks for MongoDB.',
  ],
  syntax: [
    {
      title: 'Specification checklist',
      level: 'beginner',
      language: 'text',
      code: `[ ] POST   /api/v1/employees          201 / 422 / 409 duplicate email
[ ] GET    /api/v1/employees          search, department, sort, page, limit (max 50)
[ ] GET    /api/v1/employees/:id      200 / 400 bad id / 404
[ ] PATCH  /api/v1/employees/:id      allowlisted fields, revalidated
[ ] DELETE /api/v1/employees/:id      204 / 404
[ ] Unknown route -> 404 JSON; all errors { error: { code, message, details? } }
[ ] Layers: routes / controllers / services / repositories; createApp separate from server.js
[ ] README with run instructions and curl examples`,
    },
  ],
  examples: [
    {
      title: 'Service and query logic',
      level: 'beginner',
      language: 'javascript',
      filename: 'employee-service.js',
      code: `const DEPARTMENTS = ['engineering', 'sales', 'hr', 'finance'];

class AppError extends Error {
  constructor(status, code, message, details) { super(message); Object.assign(this, { status, code, details }); }
}

function createEmployeeService({ repo }) {
  function validate(input, partial) {
    const d = [];
    const has = (k) => !partial || k in input;
    if (has('name') && !(typeof input.name === 'string' && input.name.trim().length >= 2)) d.push({ field: 'name', message: 'at least 2 characters' });
    if (has('email') && !(typeof input.email === 'string' && /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(input.email))) d.push({ field: 'email', message: 'must be a valid email' });
    if (has('department') && !DEPARTMENTS.includes(input.department)) d.push({ field: 'department', message: \`one of \${DEPARTMENTS.join(', ')}\` });
    if (has('salary') && !(typeof input.salary === 'number' && input.salary > 0)) d.push({ field: 'salary', message: 'positive number' });
    if (d.length) throw new AppError(422, 'VALIDATION_FAILED', 'Invalid employee', d);
  }
  return {
    create(input) {
      validate(input, false);
      if (repo.byEmail(input.email.toLowerCase())) throw new AppError(409, 'DUPLICATE_EMAIL', 'Email already exists');
      return repo.insert({ name: input.name.trim(), email: input.email.toLowerCase(), department: input.department, salary: input.salary });
    },
    list({ search, department, sort, page = 1, limit = 10 }) {
      let rows = repo.all();
      if (search) rows = rows.filter((e) => e.name.toLowerCase().includes(search.toLowerCase()));
      if (department) rows = rows.filter((e) => e.department === department);
      if (sort) {
        const field = sort.replace(/^-/, '');
        if (!['name', 'salary'].includes(field)) throw new AppError(400, 'BAD_SORT', 'sort must be name or salary');
        const dir = sort.startsWith('-') ? -1 : 1;
        rows = [...rows].sort((a, b) => (a[field] > b[field] ? dir : a[field] < b[field] ? -dir : 0));
      }
      const total = rows.length;
      const data = rows.slice((page - 1) * limit, page * limit);
      return { data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    },
  };
}

function createRepo() {
  const rows = [];
  return {
    all: () => rows,
    byEmail: (email) => rows.find((e) => e.email === email),
    insert: (e) => { const saved = { id: rows.length + 1, ...e }; rows.push(saved); return saved; },
  };
}

const service = createEmployeeService({ repo: createRepo() });
[['Asha Patil', 'engineering', 95000], ['Ravi Kumar', 'sales', 60000], ['Meera Shah', 'engineering', 120000], ['Arjun Rao', 'hr', 55000]]
  .forEach(([name, department, salary]) => service.create({ name, email: \`\${name.split(' ')[0].toLowerCase()}@co.in\`, department, salary }));

const show = (label, q) => {
  const r = service.list(q);
  console.log(label.padEnd(26), r.data.map((e) => \`\${e.name}(\${e.salary})\`).join(', '), JSON.stringify(r.meta));
};
show('engineering by -salary', { department: 'engineering', sort: '-salary' });
show('search "ra"', { search: 'ra' });
show('page 2, limit 3, by name', { sort: 'name', page: 2, limit: 3 });
for (const bad of [{ name: 'X', email: 'nope', department: 'ops', salary: -1 }, { name: 'Asha P', email: 'ASHA@co.in', department: 'hr', salary: 1 }]) {
  try { service.create(bad); } catch (e) { console.log(e.status, e.code, e.details ? e.details.map((d) => d.field).join(',') : e.message); }
}`,
      output: `engineering by -salary     Meera Shah(120000), Asha Patil(95000) {"page":1,"limit":10,"total":2,"totalPages":1}
search "ra"                Ravi Kumar(60000), Meera Shah(120000), Arjun Rao(55000) {"page":1,"limit":10,"total":3,"totalPages":1}
page 2, limit 3, by name   Ravi Kumar(60000) {"page":2,"limit":3,"total":4,"totalPages":2}
422 VALIDATION_FAILED name,email,department,salary
409 DUPLICATE_EMAIL Email already exists`,
      runnable: true,
      steps: [
        'The service contains all rules: validation, uniqueness, search, filter, sort and pagination.',
        'Emails are compared in lower case, so "ASHA@co.in" is detected as a duplicate.',
        'Sorting accepts only known fields, which stops clients from sorting by arbitrary or hidden properties.',
      ],
    },
    {
      title: 'HTTP layer with query parsing and errors',
      level: 'intermediate',
      language: 'javascript',
      filename: 'employees-app.js',
      code: `const express = require('express');

class AppError extends Error {
  constructor(status, code, message, details) { super(message); Object.assign(this, { status, code, details }); }
}

// a compact service for this example; use the full one from the previous example in your solution
const rows = [
  { id: 1, name: 'Asha Patil', department: 'engineering', salary: 95000 },
  { id: 2, name: 'Ravi Kumar', department: 'sales', salary: 60000 },
];
const service = {
  list: ({ department, page, limit }) => {
    const data = rows.filter((r) => !department || r.department === department);
    return { data: data.slice((page - 1) * limit, page * limit), meta: { page, limit, total: data.length, totalPages: Math.ceil(data.length / limit) } };
  },
  get: (id) => rows.find((r) => r.id === id) ?? (() => { throw new AppError(404, 'NOT_FOUND', 'Employee not found'); })(),
  remove: (id) => { const i = rows.findIndex((r) => r.id === id); if (i < 0) throw new AppError(404, 'NOT_FOUND', 'Employee not found'); rows.splice(i, 1); },
};

function parseListQuery(q) {
  const page = q.page === undefined ? 1 : Number(q.page);
  const limit = q.limit === undefined ? 10 : Number(q.limit);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1) {
    throw new AppError(400, 'BAD_QUERY', 'page and limit must be positive integers');
  }
  return { department: q.department, page, limit: Math.min(limit, 50) };
}
function parseId(raw) {
  if (!/^\\d+$/.test(raw)) throw new AppError(400, 'BAD_ID', 'id must be numeric');
  return Number(raw);
}

const controller = {
  list: (req, res) => res.json(service.list(parseListQuery(req.query))),
  get: (req, res) => res.json({ data: service.get(parseId(req.params.id)) }),
  remove: (req, res) => { service.remove(parseId(req.params.id)); res.sendStatus(204); },
};

function createApp() {
  const app = express();
  app.use(express.json());
  const r = express.Router();
  r.get('/', controller.list);
  r.get('/:id', controller.get);
  r.delete('/:id', controller.remove);
  app.use('/api/v1/employees', r);
  app.use((req, res, next) => next(new AppError(404, 'ROUTE_NOT_FOUND', \`No route for \${req.method} \${req.path}\`)));
  app.use((err, req, res, next) => {
    const status = err.status ?? 500;
    res.status(status).json({ error: { code: err.code ?? 'INTERNAL', message: status < 500 ? err.message : 'Internal server error', ...(err.details && { details: err.details }) } });
  });
  return app;
}

const server = createApp().listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const calls = [['GET', '/api/v1/employees?department=sales&limit=500'], ['GET', '/api/v1/employees/abc'], ['GET', '/api/v1/employees?page=0'],
    ['DELETE', '/api/v1/employees/2'], ['DELETE', '/api/v1/employees/2'], ['GET', '/api/v1/staff']];
  for (const [m, p] of calls) {
    const res = await fetch(base + p, { method: m });
    console.log(m, p, res.status, await res.text());
  }
  server.close();
});`,
      output: `GET /api/v1/employees?department=sales&limit=500 200 {"data":[{"id":2,"name":"Ravi Kumar","department":"sales","salary":60000}],"meta":{"page":1,"limit":50,"total":1,"totalPages":1}}
GET /api/v1/employees/abc 400 {"error":{"code":"BAD_ID","message":"id must be numeric"}}
GET /api/v1/employees?page=0 400 {"error":{"code":"BAD_QUERY","message":"page and limit must be positive integers"}}
DELETE /api/v1/employees/2 204
DELETE /api/v1/employees/2 404 {"error":{"code":"NOT_FOUND","message":"Employee not found"}}
GET /api/v1/staff 404 {"error":{"code":"ROUTE_NOT_FOUND","message":"No route for GET /api/v1/staff"}}`,
      runnable: true,
      steps: [
        'Query parsing and id validation throw AppErrors, so controllers stay one line each.',
        'The 404 for unknown routes goes through the same error handler, giving one consistent format.',
        '`limit=500` was capped at 50 as the specification requires; this is an easy mark to lose in the test.',
      ],
    },
    {
      title: 'A self-check script for your submission',
      level: 'advanced',
      language: 'javascript',
      filename: 'self-check.mjs',
      code: `// run with: node self-check.mjs http://localhost:3000
const base = process.argv[2] ?? 'http://localhost:3000';
const results = [];
async function check(name, method, path, body, expectStatus, assertBody = () => true) {
  const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  const ok = res.status === expectStatus && assertBody(json);
  results.push(ok);
  console.log(ok ? 'PASS' : 'FAIL', name, \`(got \${res.status})\`);
  return json;
}

const created = await check('create', 'POST', '/api/v1/employees', { name: 'Test User', email: \`t\${Date.now()}@co.in\`, department: 'hr', salary: 50000 }, 201, (j) => j.data?.id ?? j.id);
const id = created?.data?.id ?? created?.id;
await check('duplicate email', 'POST', '/api/v1/employees', { name: 'Test User', email: created?.data?.email ?? created?.email, department: 'hr', salary: 50000 }, 409);
await check('validation', 'POST', '/api/v1/employees', { name: 'X' }, 422, (j) => Array.isArray(j.error?.details));
await check('get by id', 'GET', \`/api/v1/employees/\${id}\`, null, 200);
await check('filter + meta', 'GET', '/api/v1/employees?department=hr&limit=500', null, 200, (j) => j.meta?.limit === 50);
await check('patch', 'PATCH', \`/api/v1/employees/\${id}\`, { salary: 55000 }, 200);
await check('delete', 'DELETE', \`/api/v1/employees/\${id}\`, null, 204);
await check('deleted is gone', 'GET', \`/api/v1/employees/\${id}\`, null, 404);
await check('unknown route', 'GET', '/api/v1/nothing', null, 404, (j) => j.error?.code);
console.log(\`\${results.filter(Boolean).length}/\${results.length} checks passed\`);`,
      output: `PASS create (got 201)
PASS duplicate email (got 409)
PASS validation (got 422)
PASS get by id (got 200)
PASS filter + meta (got 200)
PASS patch (got 200)
PASS delete (got 204)
PASS deleted is gone (got 404)
PASS unknown route (got 404)
9/9 checks passed`,
      steps: [
        'Start your solution with `node server.js`, then run this script against it in a second terminal.',
        'Every FAIL line points at a specification item you have not met yet; fix them in order.',
        'The expected output assumes a complete solution; a partial one shows FAIL lines and a lower total.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const { search } = req.query; rows.filter((e) => e.name.includes(search))', note: 'Fails when search is missing (includes(undefined) matches "undefined") and is case-sensitive; check presence and lower-case both sides.' },
    { code: 'res.json(employees.slice(page * limit, ...))', note: 'Off-by-one: page 1 skips the first page; use (page - 1) * limit.' },
  ],
  realWorld: [
    'TUC\'s mentors grade this test in 90 minutes: correctness of each endpoint (40%), validation and errors (20%), structure (20%), query features (15%) and README with curl examples (5%).',
  ],
  mistakes: [
    { mistake: 'Spending the first hour on folder structure.', fix: 'Get one endpoint working end to end, then expand.' },
    { mistake: 'Not testing error cases before submitting.', fix: 'Run every error path with curl or a script.' },
  ],
  bestPractices: [
    'Read the whole specification before coding.',
    'Build the happy path end to end first, then add validation and queries.',
    'Leave time to test every endpoint with curl or a script.',
  ],
  interview: [
    { level: 'beginner', question: 'How would you structure an Express employee API for a machine test?', answer: 'createApp in app.js with routers per resource, thin controllers, a service holding validation and query logic, a repository for storage, shared AppError classes and a single error handler, plus server.js to listen.' },
    { level: 'beginner', question: 'How do you implement search, filter, sort and pagination together?', answer: 'Parse and validate query values, apply filters and case-insensitive search first, then sort by an allowlisted field and direction, compute total before slicing, then slice by (page - 1) * limit and return data with meta.' },
    { level: 'intermediate', question: 'How do you return a 409 for a duplicate email?', answer: 'Normalise the email to lower case, check for an existing record in the service and throw a conflict error, and in MongoDB also add a unique index and map the duplicate key error 11000 to 409.' },
    { level: 'intermediate', question: 'Why validate sort fields against an allowlist?', answer: 'Unvalidated sort keys let clients sort by internal or sensitive fields, cause errors or slow unindexed queries; an allowlist keeps behaviour predictable and documented.' },
    { level: 'advanced', question: 'What should the pagination metadata include?', answer: 'The current page, the effective limit after capping, the total number of matching records and the total number of pages, so clients can build page controls without extra requests.' },
    { level: 'scenario', question: 'Halfway through a 90-minute test your validation is incomplete and sorting is missing. How do you prioritise?', answer: 'Make sure every required endpoint works with correct status codes first, then add the most visible validation, then sorting and pagination, and finally the README, since breadth of working features usually scores more than polish.' },
    { level: 'production', question: 'How would you extend this API to MongoDB without changing controllers?', answer: 'Implement a Mongo repository with the same methods, translate search to a case-insensitive regex on escaped input, filters to field matches, sort and skip/limit to query options, total to countDocuments, and inject it in createApp.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement the full Employee Management API within 90 minutes using the checklist.', expected: 'All endpoints work.' },
    { level: 'intermediate', title: 'Verify', task: 'Run the self-check script against your solution and fix failures.', expected: '9/9 checks pass.' },
    { level: 'advanced', title: 'Document', task: 'Write a README with setup steps and a curl example for each endpoint.', expected: 'Reviewer can run it in 5 minutes.' },
  ],
  quiz: [
    { question: 'What should page 2 with limit 10 skip?', options: ['20 records', '10 records', '2 records'], answer: 1, explanation: 'Skip is (page - 1) * limit.' },
    { question: 'Which status fits a duplicate email?', options: ['400', '409', '500'], answer: 1, explanation: '409 Conflict signals a clash with existing state.' },
    { question: 'What is the best first step in a machine test?', options: ['Design the perfect folder structure', 'Read the full specification and build one endpoint end to end', 'Write all tests first'], answer: 1, explanation: 'Understanding scope and getting a working path early reduces risk.' },
  ],
  diagrams: [],
};
