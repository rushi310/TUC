import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'validation',
  title: 'Validation',
  level: 'intermediate',
  minutes: 14,
  summary: 'How APIs validate input at the boundary: checking presence, type, length, format and allowed values of every field, distinguishing malformed JSON (400) from well-formed but invalid data (422), stripping unknown fields, and using schema libraries such as Zod or Jakarta Bean Validation so the rules are declared once and enforced everywhere.',

  definition: [
    'Input validation is the check, at the point where data enters the system, that every value has the expected type, shape, size and meaning before business logic or a database ever sees it.',
  ],
  why: [
    'Unvalidated input causes injection, crashes on unexpected types, mass assignment and corrupt data. Frontend validation helps users but is trivially bypassed with curl, so the server must always validate.',
  ],
  internals: [
    'Validate syntax first (is it JSON, is it within the size limit?), then structure and types (is email a string?), then semantics (is the date in the future, does the slug already exist?).',
    'Allow-list, do not deny-list: define what is accepted and reject or strip everything else, including unknown fields.',
    'Status codes: 400 Bad Request for malformed syntax, 422 Unprocessable Content (RFC 9110) for well-formed input that fails validation; many APIs use 400 for both, so document the choice. Return every field error at once so forms can show them together.',
    'Schema validation: Zod or Valibot (TypeScript), Joi or AJV with JSON Schema (Node), and Jakarta Bean Validation annotations such as @NotBlank and @Email with @Valid in Spring Boot. Validating against the same schema as the OpenAPI document keeps docs and behavior aligned.',
    'Normalize carefully (trim, lowercase emails) after validation, and validate path and query parameters as well as bodies, coercing strings to numbers explicitly.',
  ],
  syntax: [
    {
      title: 'Validating a body (zod)',
      level: 'beginner',
      language: 'javascript',
      code: `const CreateStudent = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().email(),
  age: z.number().int().min(16).optional(),
}).strict()                                         // unknown fields rejected
app.post('/students', (req, res) => {
  const result = CreateStudent.safeParse(req.body)
  if (!result.success) return res.status(422).json({ errors: result.error.issues })
  res.status(201).json(result.data)
})`,
    },
  ],
  examples: [
    {
      title: 'Hand-written validation with typed checks',
      level: 'beginner',
      language: 'javascript',
      filename: 'validate-basic.js',
      code: `const express = require('express');
const app = express();
app.use(express.json());

app.post('/signup', (req, res) => {
  const { email, password, name } = req.body ?? {};
  const errors = {};
  if (typeof email !== 'string' || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) errors.email = 'Enter a valid email address';
  if (typeof password !== 'string' || password.length < 12) errors.password = 'Use at least 12 characters';
  if (typeof name !== 'string' || name.trim().length === 0) errors.name = 'Name is required';
  if (Object.keys(errors).length) return res.status(422).json({ errors });
  res.status(201).json({ email: email.toLowerCase(), name: name.trim() });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const url = \`http://127.0.0.1:\${server.address().port}/signup\`;
  const bodies = [
    ['valid', { email: 'Asha@Example.com', password: 'correct horse battery', name: '  Asha ' }],
    ['bad values', { email: 'asha', password: 'short', name: '' }],
    ['wrong types', { email: { $gt: '' }, password: ['a'], name: 42 }],
  ];
  for (const [label, body] of bodies) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    console.log(label, res.status, await res.text());
  }
  server.close();
});`,
      output: `valid 201 {"email":"asha@example.com","name":"Asha"}
bad values 422 {"errors":{"email":"Enter a valid email address","password":"Use at least 12 characters","name":"Name is required"}}
wrong types 422 {"errors":{"email":"Enter a valid email address","password":"Use at least 12 characters","name":"Name is required"}}`,
      runnable: true,
      steps: [
        'Run with `node validate-basic.js` after `npm install express`.',
        'Every check starts with a typeof test, so an object such as `{ "$gt": "" }` or an array never reaches string methods or a database query.',
        'All errors are collected and returned together with 422, and the valid input is normalized (trimmed, lowercased) only after it passes.',
      ],
    },
    {
      title: 'Declaring the rules once with Zod',
      level: 'intermediate',
      language: 'typescript',
      filename: 'signup-schema.ts',
      code: `import { z } from 'zod';

export const SignupSchema = z.object({
  email: z.email(),
  name: z.string().trim().min(2).max(50),
  age: z.number().int().min(13).optional(),
});
export type Signup = z.infer<typeof SignupSchema>;

const bad = SignupSchema.safeParse({ email: 'asha', name: 'A', age: 'abc' });
if (!bad.success) {
  for (const issue of bad.error.issues) console.log(\`\${issue.path.join('.')}: \${issue.code}\`);
}

const good = SignupSchema.parse({ email: 'asha@example.com', name: ' Asha ', age: 21, role: 'admin' });
console.log(JSON.stringify(good));`,
      output: `email: invalid_format
name: too_small
age: invalid_type
{"email":"asha@example.com","name":"Asha","age":21}`,
      steps: [
        'Install with `npm install zod` (Zod 4) and run with `npx tsx signup-schema.ts`; the output is illustrative and shows the Zod 4 issue codes.',
        '`z.infer` derives the TypeScript type from the schema, so the validator and the type can never drift apart; the same idea in Spring Boot is a record with @Email and @Size checked by @Valid.',
        '`z.object` strips unknown keys by default, so the injected role field disappears; use `z.strictObject` to reject unknown keys instead.',
      ],
    },
    {
      title: 'A reusable validation middleware',
      level: 'advanced',
      language: 'javascript',
      filename: 'validate-middleware.js',
      code: `const express = require('express');
const app = express();
app.use(express.json({ limit: '10kb' }));

const rules = {
  string: ({ min = 0, max = Infinity, pattern }) => (v) =>
    typeof v !== 'string' ? 'must be a string'
      : v.length < min || v.length > max ? \`must be \${min}-\${max} characters\`
        : pattern && !pattern.test(v) ? 'has an invalid format' : null,
  int: ({ min = -Infinity, max = Infinity }) => (v) =>
    !Number.isInteger(v) ? 'must be an integer' : v < min || v > max ? \`must be between \${min} and \${max}\` : null,
  oneOf: (values) => (v) => (values.includes(v) ? null : \`must be one of \${values.join(', ')}\`),
};

function validate(location, schema) {
  return (req, res, next) => {
    const input = req[location] ?? {};
    const errors = [];
    const clean = {};
    for (const [field, { check, optional, coerce }] of Object.entries(schema)) {
      let value = input[field];
      if (value === undefined) {
        if (!optional) errors.push({ pointer: \`/\${field}\`, detail: 'is required' });
        continue;
      }
      if (coerce) value = coerce(value);
      const problem = check(value);
      if (problem) errors.push({ pointer: \`/\${field}\`, detail: problem });
      else clean[field] = value;
    }
    if (errors.length) {
      return res.status(422).type('application/problem+json').send(JSON.stringify({ title: 'Validation failed', status: 422, errors }));
    }
    req.valid = { ...req.valid, [location]: clean };
    next();
  };
}

const createCourse = {
  title: { check: rules.string({ min: 3, max: 80 }) },
  slug: { check: rules.string({ min: 3, max: 40, pattern: /^[a-z0-9-]+$/ }) },
  level: { check: rules.oneOf(['beginner', 'intermediate', 'advanced']) },
  minutes: { check: rules.int({ min: 5, max: 600 }), optional: true },
};
const listQuery = { limit: { check: rules.int({ min: 1, max: 100 }), optional: true, coerce: Number } };

app.post('/courses', validate('body', createCourse), (req, res) => res.status(201).json(req.valid.body));
app.get('/courses', validate('query', listQuery), (req, res) => res.json({ limit: req.valid.query.limit ?? 20 }));
app.use((err, req, res, next) => res.status(err.status ?? 500).json({ title: err.type === 'entity.parse.failed' ? 'Malformed JSON' : 'Error' }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const post = (body) => fetch(\`\${base}/courses\`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
  const responses = [
    await post(JSON.stringify({ title: 'Signals in Depth', slug: 'signals-in-depth', level: 'advanced', minutes: 45, role: 'admin' })),
    await post(JSON.stringify({ title: 'JS', slug: 'Bad Slug!', level: 'expert', minutes: 4.5 })),
    await post('{"title":'),
    await fetch(\`\${base}/courses?limit=500\`),
    await fetch(\`\${base}/courses?limit=25\`),
  ];
  for (const res of responses) console.log(res.status, await res.text());
  server.close();
});`,
      output: `201 {"title":"Signals in Depth","slug":"signals-in-depth","level":"advanced","minutes":45}
422 {"title":"Validation failed","status":422,"errors":[{"pointer":"/title","detail":"must be 3-80 characters"},{"pointer":"/slug","detail":"has an invalid format"},{"pointer":"/level","detail":"must be one of beginner, intermediate, advanced"},{"pointer":"/minutes","detail":"must be an integer"}]}
400 {"title":"Malformed JSON"}
422 {"title":"Validation failed","status":422,"errors":[{"pointer":"/limit","detail":"must be between 1 and 100"}]}
200 {"limit":25}`,
      runnable: true,
      steps: [
        'Run with `node validate-middleware.js` after `npm install express`.',
        'One middleware validates bodies and query strings from declarative schemas, copies only declared fields into `req.valid`, and silently drops the injected role field.',
        'Malformed JSON never reaches the validator: the JSON parser fails first and the error handler answers 400, while well-formed but invalid data gets 422 with every error as a JSON pointer.',
      ],
    },
  ],
  lineByLine: [
    { code: '`typeof email !== \'string\'`', note: 'Rejects objects and arrays before string checks run.' },
    { code: '`z.infer<typeof SignupSchema>`', note: 'Derives the TypeScript type from the validation schema.' },
    { code: '`req.valid = { ...req.valid, [location]: clean }`', note: 'Passes only validated, declared fields to handlers.' },
  ],
  realWorld: [
    'TUC\'s backend validates every request body and query against a schema in middleware, and the Angular forms mirror the same rules so users see errors before submitting.',
  ],
  mistakes: [
    { mistake: 'Validating only in the Angular form.', fix: 'Validate again on the server for every request.' },
    { mistake: 'Returning only the first error.', fix: 'Collect and return all field errors at once.' },
    { mistake: 'Passing req.body straight to the database.', fix: 'Copy only validated, allow-listed fields.' },
  ],
  bestPractices: [
    'Validate every input on the server.',
    'Allow-list fields and strip or reject unknown ones.',
    'Return all field errors in one consistent response.',
  ],
  interview: [
    { level: 'beginner', question: 'Why must an API validate input even if the frontend already does?', answer: 'Anyone can call the API directly with curl or a script, bypassing the UI, so frontend checks only improve usability while server checks provide the actual protection.' },
    { level: 'beginner', question: 'When would you return 400 and when 422 for bad input?', answer: '400 when the request cannot be parsed at all, such as malformed JSON; 422 when it parses but the values break validation rules. Many APIs use 400 for both, which is acceptable if documented.' },
    { level: 'intermediate', question: 'What is the difference between allow-listing and deny-listing input?', answer: 'Allow-listing defines exactly which fields, types and values are accepted and rejects everything else; deny-listing tries to block known bad values and inevitably misses new ones.' },
    { level: 'intermediate', question: 'How does schema validation work in Spring Boot?', answer: 'Annotate DTO fields with Jakarta Bean Validation constraints such as @NotBlank, @Email and @Size, mark the controller parameter @Valid, and handle MethodArgumentNotValidException globally.' },
    { level: 'advanced', question: 'Why validate query and path parameters too?', answer: 'They arrive as strings that may be missing, repeated, oversized or of the wrong type, and they often flow into queries, sorting and pagination where bad values cause errors or injection.' },
    { level: 'scenario', question: 'Users report a 500 error when they send a number where a name is expected. What is wrong?', answer: 'The handler calls string methods such as trim on an unchecked value; add type checks or a schema at the boundary so wrong types produce a 422 with a field error instead of a crash.' },
    { level: 'production', question: 'How do you keep validation rules consistent between the Angular client and the API?', answer: 'Share a schema package in a monorepo, generate client types and validators from the OpenAPI document, or at minimum test both against the same documented constraints.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Basic', task: 'Validate a signup body by hand with typed checks and collected errors.', expected: 'Wrong types return 422.' },
    { level: 'intermediate', title: 'Zod', task: 'Rewrite the signup validation with a Zod schema and derived types.', expected: 'One schema, one type.' },
    { level: 'advanced', title: 'Middleware', task: 'Build a validate(location, schema) middleware for bodies and queries.', expected: 'Unknown fields are dropped.' },
  ],
  quiz: [
    { question: 'Which status fits well-formed but invalid input?', options: ['401', '422', '500'], answer: 1, explanation: 'RFC 9110 defines 422 Unprocessable Content for this case.' },
    { question: 'Is frontend validation enough?', options: ['Yes', 'No', 'Only with HTTPS'], answer: 1, explanation: 'Clients can bypass the UI and call the API directly.' },
    { question: 'What should happen to unknown body fields?', options: ['Save them', 'Strip or reject them', 'Log them only'], answer: 1, explanation: 'Allow-listing prevents mass assignment.' },
  ],
  diagrams: [],
};
