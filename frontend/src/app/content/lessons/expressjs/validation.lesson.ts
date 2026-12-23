import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'validation',
  title: 'Input Validation and Sanitization',
  level: 'intermediate',
  minutes: 18,
  summary: 'Validating and sanitizing request input in Express 5: why every body, param and query value is untrusted, schema validation with zod, Joi or express-validator, a reusable validate middleware, allowlisting fields to prevent mass assignment, coercing types, consistent 422 error responses, and stopping MongoDB operator injection.',

  definition: [
    'Input validation checks that incoming data has the expected shape, types, lengths and formats and rejects anything else, while sanitization normalizes or removes dangerous parts of otherwise acceptable input.',
  ],
  why: [
    'Most injection, mass-assignment and crash bugs come from trusting request data; validating at the edge turns unpredictable input into typed, known values before business logic sees it.',
  ],
  internals: [
    'Validate body, params, query and headers at the route boundary; services then receive clean data.',
    'Schema libraries describe rules declaratively: zod (`z.object({...}).safeParse(body)`), Joi (`schema.validate`) and express-validator (`body(\'email\').isEmail()`).',
    'Use allowlists: build objects from known fields only, and reject or strip unknown keys, so clients cannot set `role` or `isVerified`.',
    'Query and params are strings; coerce and bound them (`page` as an integer from 1 to 1000).',
    'MongoDB filters accept operators like `{ "$ne": null }`; if a body value that should be a string arrives as an object, `findOne({ email, password })` can be bypassed. Require primitive types or use `express-mongo-sanitize`-style stripping.',
    'Return 422 (or 400) with field-level errors, and never echo raw input back in HTML without encoding.',
  ],
  syntax: [
    {
      title: 'Validation with zod (requires npm install zod)',
      level: 'intermediate',
      language: 'javascript',
      code: `const { z } = require('zod');

const createCourse = z.object({
  title: z.string().trim().min(3).max(120),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  tags: z.array(z.string().max(30)).max(10).default([]),
}).strict();                                         // unknown keys are an error

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return res.status(422).json({ errors: result.error.issues });
  req.body = result.data;
  next();
};
app.post('/courses', validate(createCourse), createCourseController);`,
    },
  ],
  examples: [
    {
      title: 'A small schema validator',
      level: 'beginner',
      language: 'javascript',
      filename: 'mini-schema.js',
      code: `const rules = {
  string: ({ min = 0, max = Infinity, pattern } = {}) => (v) =>
    typeof v !== 'string' ? 'must be a string'
      : v.trim().length < min ? \`must be at least \${min} characters\`
        : v.length > max ? \`must be at most \${max} characters\`
          : pattern && !pattern.test(v) ? 'has an invalid format' : null,
  int: ({ min = -Infinity, max = Infinity } = {}) => (v) =>
    !Number.isInteger(v) ? 'must be an integer' : v < min || v > max ? \`must be between \${min} and \${max}\` : null,
  oneOf: (values) => (v) => (values.includes(v) ? null : \`must be one of \${values.join(', ')}\`),
};

function validate(schema, input) {
  const errors = {};
  const data = {};
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return { errors: { _: 'body must be an object' } };
  for (const key of Object.keys(input)) if (!Object.hasOwn(schema, key)) errors[key] = 'is not allowed';
  for (const [key, check] of Object.entries(schema)) {
    const message = input[key] === undefined ? 'is required' : check(input[key]);
    if (message) errors[key] = message;
    else data[key] = typeof input[key] === 'string' ? input[key].trim() : input[key];
  }
  return Object.keys(errors).length ? { errors } : { data };
}

const studentSchema = {
  name: rules.string({ min: 2, max: 60 }),
  email: rules.string({ max: 254, pattern: /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/ }),
  year: rules.int({ min: 1, max: 4 }),
  track: rules.oneOf(['java', 'mean']),
};

console.log(JSON.stringify(validate(studentSchema, { name: '  Asha  ', email: 'asha@tuc.dev', year: 2, track: 'mean' })));
console.log(JSON.stringify(validate(studentSchema, { name: 'A', email: 'asha@', year: '2', track: 'php' })));
console.log(JSON.stringify(validate(studentSchema, { name: 'Ravi', email: 'ravi@tuc.dev', year: 3, track: 'java', role: 'admin' })));
console.log(JSON.stringify(validate(studentSchema, ['not', 'an', 'object'])));`,
      output: `{"data":{"name":"Asha","email":"asha@tuc.dev","year":2,"track":"mean"}}
{"errors":{"name":"must be at least 2 characters","email":"has an invalid format","year":"must be an integer","track":"must be one of java, mean"}}
{"errors":{"role":"is not allowed"}}
{"errors":{"_":"body must be an object"}}`,
      runnable: true,
      steps: [
        'Every field gets its own message, so the Angular form can show errors next to the right inputs.',
        'The string `\'2\'` is rejected for an integer field; JSON bodies keep their types, so strictness here catches client bugs.',
        'Unknown keys such as `role` are rejected outright, which prevents mass assignment.',
        'In real projects use a maintained library such as zod or Joi; this sketch shows what they do.',
      ],
    },
    {
      title: 'A validate middleware for body, params and query',
      level: 'intermediate',
      language: 'javascript',
      filename: 'validate-middleware.js',
      code: `const express = require('express');

const asInt = (name, min, max, fallback) => (raw) => {
  if (raw === undefined && fallback !== undefined) return { value: fallback };
  if (typeof raw !== 'string' || !/^\\d+$/.test(raw)) return { error: \`\${name} must be a whole number\` };
  const n = Number(raw);
  return n < min || n > max ? { error: \`\${name} must be between \${min} and \${max}\` } : { value: n };
};
const validate = (spec) => (req, res, next) => {
  const errors = [];
  const parsed = {};
  for (const [where, fields] of Object.entries(spec)) {
    parsed[where] = {};
    for (const [field, parse] of Object.entries(fields)) {
      const result = parse(req[where]?.[field]);
      if (result.error) errors.push({ in: where, field, message: result.error });
      else parsed[where][field] = result.value;
    }
  }
  if (errors.length) return res.status(422).json({ error: 'VALIDATION_FAILED', details: errors });
  req.valid = parsed;                       // req.query is read-only in Express 5, so store parsed values separately
  next();
};

const app = express();
app.get('/courses/:courseId/lessons',
  validate({ params: { courseId: asInt('courseId', 1, 1e6) }, query: { page: asInt('page', 1, 1000, 1), limit: asInt('limit', 1, 50, 10) } }),
  (req, res) => res.json(req.valid));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}/courses\`;
  for (const path of ['/12/lessons', '/12/lessons?page=3&limit=20', '/abc/lessons?page=0&limit=500', '/12/lessons?page=2&page=3']) {
    const res = await fetch(base + path);
    console.log(path, res.status, await res.text());
  }
  server.close();
});`,
      output: `/12/lessons 200 {"params":{"courseId":12},"query":{"page":1,"limit":10}}
/12/lessons?page=3&limit=20 200 {"params":{"courseId":12},"query":{"page":3,"limit":20}}
/abc/lessons?page=0&limit=500 422 {"error":"VALIDATION_FAILED","details":[{"in":"params","field":"courseId","message":"courseId must be a whole number"},{"in":"query","field":"page","message":"page must be between 1 and 1000"},{"in":"query","field":"limit","message":"limit must be between 1 and 50"}]}
/12/lessons?page=2&page=3 422 {"error":"VALIDATION_FAILED","details":[{"in":"query","field":"page","message":"page must be a whole number"}]}`,
      runnable: true,
      steps: [
        'Params and query values always arrive as strings (or arrays for repeated keys), so they must be parsed and bounded.',
        'A repeated `page` parameter becomes an array; checking `typeof raw === \'string\'` rejects it instead of crashing later.',
        'In Express 5, `req.query` is a getter, so the parsed values are attached as `req.valid` rather than overwriting it.',
      ],
    },
    {
      title: 'Stopping MongoDB operator injection',
      level: 'advanced',
      language: 'javascript',
      filename: 'operator-injection.js',
      code: `// a tiny matcher that understands the same operators MongoDB filters do
const users = [{ email: 'admin@tuc.dev', password: 'S3cret-Admin!' }, { email: 'asha@tuc.dev', password: 'Asha-Pass-1' }];
const matches = (doc, filter) => Object.entries(filter).every(([key, cond]) => {
  if (cond && typeof cond === 'object') {
    if ('$ne' in cond) return doc[key] !== cond.$ne;
    if ('$gt' in cond) return doc[key] > cond.$gt;
    if ('$regex' in cond) return new RegExp(cond.$regex).test(doc[key]);
  }
  return doc[key] === cond;
});
const findOne = (filter) => users.find((u) => matches(u, filter)) ?? null;

// vulnerable: passes request values straight into the filter
const vulnerableLogin = (body) => findOne({ email: body.email, password: body.password });

// safe: require primitive strings, then compare a hash in real code
function safeLogin(body) {
  if (typeof body.email !== 'string' || typeof body.password !== 'string') return 'rejected: email and password must be strings';
  return findOne({ email: body.email, password: body.password });
}

// sanitizer: strip keys starting with $ or containing dots, recursively
function stripOperators(value) {
  if (Array.isArray(value)) return value.map(stripOperators);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([k]) => !k.startsWith('$') && !k.includes('.')).map(([k, v]) => [k, stripOperators(v)]));
  }
  return value;
}

const attack = JSON.parse('{"email":"admin@tuc.dev","password":{"$ne":"x"}}');
console.log('vulnerable:', JSON.stringify(vulnerableLogin(attack)));
console.log('safe:', JSON.stringify(safeLogin(attack)));
console.log('sanitized body:', JSON.stringify(stripOperators(attack)));
console.log('regex probe:', JSON.stringify(vulnerableLogin({ email: { $regex: '^adm' }, password: { $gt: '' } })));
console.log('normal login:', JSON.stringify(safeLogin({ email: 'asha@tuc.dev', password: 'Asha-Pass-1' })));`,
      output: `vulnerable: {"email":"admin@tuc.dev","password":"S3cret-Admin!"}
safe: "rejected: email and password must be strings"
sanitized body: {"email":"admin@tuc.dev","password":{}}
regex probe: {"email":"admin@tuc.dev","password":"S3cret-Admin!"}
normal login: {"email":"asha@tuc.dev","password":"Asha-Pass-1"}`,
      runnable: true,
      steps: [
        'A JSON body can contain objects where you expect strings; `{"$ne":"x"}` turns "password equals" into "password is not x" and logs in as admin.',
        'Type checks at the boundary (or a schema library) stop the attack completely; stripping `$` keys is an extra safety net.',
        'Real systems also never store or compare plaintext passwords; this demo keeps them only to show the injection.',
        'Mongoose\'s `sanitizeFilter` option and casting provide similar protection when schemas are used.',
      ],
    },
  ],
  lineByLine: [
    { code: 'User.create(req.body)', note: 'Mass assignment; pick validated fields explicitly.' },
    { code: 'const page = req.query.page * 1', note: 'NaN and negative values slip through; parse, check and bound.' },
    { code: 'User.findOne({ email: req.body.email })', note: 'An object email enables operator injection; validate types first.' },
  ],
  realWorld: [
    'Every TUC route declares its schemas next to the route, and a shared `validate({ body, query, params })` middleware replaces `req` values with parsed, typed data.',
  ],
  mistakes: [
    { mistake: 'Validating only on the Angular side.', fix: 'Client validation is UX; the server must validate everything.' },
    { mistake: 'Returning only the first error.', fix: 'Return all field errors so forms can show them together.' },
  ],
  bestPractices: [
    'Validate every input at the boundary.',
    'Allowlist fields and reject unknown keys.',
    'Return field-level errors in one format.',
  ],
  interview: [
    { level: 'beginner', question: 'Why must the server validate input even if Angular validates the form?', answer: 'Requests can be sent by any client, such as curl or a script, bypassing the UI; only server-side validation is enforced, while client validation exists to give users fast feedback.' },
    { level: 'beginner', question: 'What is the difference between validation and sanitization?', answer: 'Validation decides whether input is acceptable and rejects it otherwise, while sanitization transforms input into a safe form, such as trimming whitespace or stripping operator keys; prefer rejecting invalid input to silently changing it.' },
    { level: 'intermediate', question: 'How does validation in Express prevent mass assignment?', answer: 'Copying request bodies directly into models lets clients set fields they should not, such as role or balance; prevent it by allowlisting fields with schemas, rejecting unknown keys and mapping DTOs explicitly.' },
    { level: 'intermediate', question: 'How does NoSQL operator injection work in MongoDB?', answer: 'When a filter value that should be a string is an object from JSON, operators like $ne or $gt change the query\'s meaning, for example matching any password; validating types or stripping $-prefixed keys prevents it.' },
    { level: 'advanced', question: 'Compare zod, Joi and express-validator.', answer: 'zod has TypeScript-first schemas with inferred types, Joi is a mature schema library with rich rules, and express-validator wraps validator.js in chainable middleware per field; all three can produce field errors for a 422 response.' },
    { level: 'scenario', question: 'A search endpoint crashes when someone sends ?q[]=a&q[]=b. Why and how do you fix it?', answer: 'The query parser turns repeated or bracketed keys into arrays or objects, so string methods on q fail; validate q as a bounded string, reject arrays, and return 422 instead of crashing.' },
    { level: 'production', question: 'How would you design consistent validation errors for an API?', answer: 'Use one middleware that returns status 422 with an error code and a list of entries containing location, field and message, documented in OpenAPI, so the frontend maps them to form controls uniformly.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Schemas', task: 'Write zod schemas for create and update course endpoints with strict keys.', expected: 'Unknown keys rejected.' },
    { level: 'intermediate', title: 'Middleware', task: 'Implement validate({ body, params, query }) returning field-level 422 errors.', expected: 'All invalid inputs reported.' },
    { level: 'advanced', title: 'Injection', task: 'Reproduce and fix an operator-injection login bypass.', expected: 'Attack rejected.' },
  ],
  quiz: [
    { question: 'Which response code is commonly used for validation failures?', options: ['401', '422', '500'], answer: 1, explanation: '422 Unprocessable Content signals semantically invalid input.' },
    { question: 'What prevents mass assignment?', options: ['Using POST instead of PUT', 'Allowlisting fields', 'Adding CORS'], answer: 1, explanation: 'Only known fields should be accepted.' },
    { question: 'What value enables a $ne login bypass?', options: ['A long string', 'An object such as {"$ne":"x"}', 'An empty string'], answer: 1, explanation: 'Objects become MongoDB operators.' },
  ],
  diagrams: [],
};
