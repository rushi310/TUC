import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'api-documentation',
  title: 'API Documentation',
  level: 'beginner',
  minutes: 14,
  summary: 'Documenting Express 5 APIs with OpenAPI 3.1: paths, operations, parameters, request bodies, responses and reusable schemas in components, security schemes for bearer tokens, serving interactive docs with swagger-ui-express, and keeping documentation accurate by generating or validating it.',

  definition: [
    'API documentation describes every endpoint of an API, its inputs, outputs, errors and authentication, so client developers can use it correctly; OpenAPI is the standard machine-readable format for HTTP API descriptions, and Swagger UI renders it as interactive documentation.',
  ],
  why: [
    'Front-end developers, testers and partner teams need to know exactly what to send and what they will receive; an OpenAPI document also powers client generation, mock servers and contract tests.',
  ],
  internals: [
    'An OpenAPI document has `openapi`, `info`, `servers`, `paths`, `components` (schemas, securitySchemes) and `security`.',
    'Each path operation lists `parameters`, `requestBody`, `responses` keyed by status code, `tags` and an `operationId`.',
    'Reusable definitions live under `components.schemas` and are referenced with `$ref: \'#/components/schemas/Course\'`.',
    'Bearer JWT authentication: `securitySchemes: { bearerAuth: { type: \'http\', scheme: \'bearer\', bearerFormat: \'JWT\' } }`.',
    'swagger-ui-express serves interactive docs: `app.use(\'/api-docs\', swaggerUi.serve, swaggerUi.setup(spec))`; swagger-jsdoc builds specs from JSDoc comments.',
    'Documentation drifts unless it is generated from code or validated by tests; check that every route is documented and that responses match schemas.',
  ],
  syntax: [
    {
      title: 'Serving Swagger UI (requires npm install swagger-ui-express)',
      level: 'beginner',
      language: 'javascript',
      code: `const swaggerUi = require('swagger-ui-express');
const openapi = require('./openapi.json');

if (process.env.NODE_ENV !== 'production') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));
}
app.get('/api/v1/openapi.json', (req, res) => res.json(openapi));`,
    },
  ],
  examples: [
    {
      title: 'A minimal OpenAPI 3.1 document',
      level: 'beginner',
      language: 'yaml',
      filename: 'openapi.yaml',
      code: `openapi: 3.1.0
info:
  title: TUC API
  version: 1.0.0
servers:
  - url: https://api.tuc.dev/api/v1
paths:
  /courses/{id}:
    get:
      tags: [Courses]
      operationId: getCourse
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: string }
      responses:
        '200':
          description: The course
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Course' }
        '404':
          description: Course not found
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Error' }
  /notes:
    post:
      tags: [Notes]
      operationId: createNote
      security: [{ bearerAuth: [] }]
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [topicId, text]
              properties:
                topicId: { type: string }
                text: { type: string, maxLength: 5000 }
      responses:
        '201': { description: Note created }
        '401': { description: Missing or invalid token }
        '422': { description: Validation failed }
components:
  securitySchemes:
    bearerAuth: { type: http, scheme: bearer, bearerFormat: JWT }
  schemas:
    Course:
      type: object
      required: [id, title, level]
      properties:
        id: { type: string }
        title: { type: string }
        level: { type: string, enum: [beginner, intermediate, advanced] }
    Error:
      type: object
      required: [error]
      properties:
        error: { type: string }`,
      output: `Swagger UI lists two operations: GET /courses/{id} (responses 200 and 404) and POST /notes (responses 201, 401 and 422, with a bearer token required).`,
      steps: [
        'Paste the document into editor.swagger.io or load it with swagger-ui-express to see interactive documentation.',
        'The 404, 401 and 422 responses are documented as well, so clients know which errors to handle.',
        '`security` on the notes operation tells Swagger UI to send the bearer token entered through its Authorize button.',
      ],
    },
    {
      title: 'Checking that every route is documented',
      level: 'intermediate',
      language: 'javascript',
      filename: 'docs-coverage.js',
      code: `const express = require('express');

const router = express.Router();
router.get('/courses', (req, res) => res.json([]));
router.get('/courses/:id', (req, res) => res.json({}));
router.post('/notes', (req, res) => res.status(201).json({}));
router.delete('/notes/:id', (req, res) => res.status(204).end());
router.get('/progress', (req, res) => res.json({}));

const openapi = {
  openapi: '3.1.0',
  paths: {
    '/courses': { get: {} },
    '/courses/{id}': { get: {} },
    '/notes': { post: {} },
    '/notes/{id}': { patch: {} },
  },
};

const toOpenApiPath = (p) => p.replace(/:(\\w+)/g, '{$1}');
const routes = router.stack
  .filter((layer) => layer.route)
  .flatMap((layer) => Object.keys(layer.route.methods).map((m) => \`\${m.toUpperCase()} \${toOpenApiPath(layer.route.path)}\`));
const documented = Object.entries(openapi.paths).flatMap(([p, ops]) => Object.keys(ops).map((m) => \`\${m.toUpperCase()} \${p}\`));

console.log('routes:', routes.join(', '));
console.log('undocumented:', routes.filter((r) => !documented.includes(r)));
console.log('documented but missing in code:', documented.filter((d) => !routes.includes(d)));`,
      output: `routes: GET /courses, GET /courses/{id}, POST /notes, DELETE /notes/{id}, GET /progress
undocumented: [ 'DELETE /notes/{id}', 'GET /progress' ]
documented but missing in code: [ 'PATCH /notes/{id}' ]`,
      runnable: true,
      steps: [
        'Express 5 keeps route definitions on `router.stack`, so a test can compare them with the OpenAPI paths.',
        'Express `:id` parameters are converted to OpenAPI `{id}` style before comparing.',
        'Failing the build when either list is non-empty keeps documentation and code in sync; `router.stack` is an internal detail, so pin the Express version or use a route registry of your own.',
      ],
    },
    {
      title: 'Validating responses against documented schemas',
      level: 'advanced',
      language: 'javascript',
      filename: 'contract-check.js',
      code: `// a tiny subset of JSON Schema: type, required, properties, enum, items
function validate(schema, value, path = '$') {
  const errors = [];
  const typeOf = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v === 'number' && Number.isInteger(v) ? 'integer' : typeof v);
  const actual = typeOf(value);
  const okType = schema.type === actual || (schema.type === 'number' && actual === 'integer');
  if (schema.type && !okType) return [\`\${path}: expected \${schema.type}, got \${actual}\`];
  if (schema.enum && !schema.enum.includes(value)) errors.push(\`\${path}: \${JSON.stringify(value)} is not one of \${schema.enum.join('|')}\`);
  for (const key of schema.required ?? []) if (!(key in value)) errors.push(\`\${path}.\${key}: is required\`);
  for (const [key, sub] of Object.entries(schema.properties ?? {})) if (key in value) errors.push(...validate(sub, value[key], \`\${path}.\${key}\`));
  if (schema.items) value.forEach((item, i) => errors.push(...validate(schema.items, item, \`\${path}[\${i}]\`)));
  return errors;
}

const Course = {
  type: 'object',
  required: ['id', 'title', 'level'],
  properties: { id: { type: 'string' }, title: { type: 'string' }, level: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] }, price: { type: 'number' } },
};
const CourseList = { type: 'array', items: Course };

const responses = {
  'correct response': [{ id: 'c1', title: 'Express APIs', level: 'beginner', price: 499 }],
  'renamed field after refactor': [{ id: 'c1', name: 'Express APIs', level: 'beginner' }],
  'wrong types and enum': [{ id: 1, title: 'Node', level: 'expert', price: '499' }],
};
for (const [label, body] of Object.entries(responses)) {
  const errors = validate(CourseList, body);
  console.log(\`\${label}: \${errors.length ? errors.join('; ') : 'matches the contract'}\`);
}`,
      output: `correct response: matches the contract
renamed field after refactor: $[0].title: is required
wrong types and enum: $[0].id: expected string, got integer; $[0].level: "expert" is not one of beginner|intermediate|advanced; $[0].price: expected number, got string`,
      runnable: true,
      steps: [
        'Running integration-test responses through the documented schema catches the moment code and documentation disagree.',
        'The renamed field is exactly the kind of change that silently breaks the Angular client; the contract check fails instead.',
        'In real projects use a full validator such as Ajv with the schemas from the OpenAPI document; this subset only shows the idea.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Documenting only 200 responses', note: 'Clients cannot handle errors; document 400, 401, 403, 404, 409 and 422.' },
    { code: 'Hand-written docs never updated', note: 'They drift; generate or test them.' },
    { code: 'Exposing Swagger UI with real admin credentials prefilled', note: 'Leaks access; never prefill secrets.' },
  ],
  realWorld: [
    'TUC\'s API serves its OpenAPI document at `/api/v1/openapi.json`, and a test fails if any Express route is missing from the document; Swagger UI is enabled only outside production.',
  ],
  mistakes: [
    { mistake: 'Duplicating the same schema in every path.', fix: 'Define it in components.schemas and use $ref.' },
    { mistake: 'Leaving undocumented query parameters.', fix: 'Document pagination, filtering and sorting parameters with types and limits.' },
  ],
  bestPractices: [
    'Document errors and authentication, not only success.',
    'Reuse schemas via components.',
    'Keep docs in sync with automated checks.',
  ],
  interview: [
    { level: 'beginner', question: 'What is OpenAPI?', answer: 'A standard, language-neutral format in JSON or YAML that describes an HTTP API\'s endpoints, parameters, request bodies, responses, schemas and security, readable by humans and tools.' },
    { level: 'beginner', question: 'What is the difference between Swagger and OpenAPI?', answer: 'OpenAPI is the specification, formerly called the Swagger specification, while Swagger is a set of tools such as Swagger UI and Swagger Editor that work with OpenAPI documents.' },
    { level: 'intermediate', question: 'How do you document JWT authentication in OpenAPI?', answer: 'Define a securityScheme of type http with scheme bearer and bearerFormat JWT under components, then apply it globally or per operation with a security requirement.' },
    { level: 'intermediate', question: 'What are components and $ref used for?', answer: 'components holds reusable schemas, parameters, responses and security schemes, and $ref points to them so definitions are written once and stay consistent across endpoints.' },
    { level: 'advanced', question: 'How do you keep API documentation in sync with code?', answer: 'Generate the document from code or annotations, or write it first and validate requests and responses against it in tests, and add a check that every route appears in the document.' },
    { level: 'scenario', question: 'A front-end developer says the docs are wrong for an endpoint. What do you do?', answer: 'Reproduce the request, compare the real response with the document, fix whichever is wrong, and add a contract test so that endpoint\'s response is validated against the schema from now on.' },
    { level: 'production', question: 'Should Swagger UI be public in production?', answer: 'Only if the API is meant to be public; for internal APIs restrict it by authentication or disable it in production, and never embed real credentials, while the OpenAPI JSON itself can still be shared with consumers.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Spec', task: 'Write an OpenAPI document for the auth and notes endpoints.', expected: 'Errors and security documented.' },
    { level: 'intermediate', title: 'UI', task: 'Serve Swagger UI in development only.', expected: '/api-docs works locally.' },
    { level: 'advanced', title: 'Coverage', task: 'Add a test that fails when a route is undocumented.', expected: 'Test catches a new undocumented route.' },
  ],
  quiz: [
    { question: 'Where should reusable schemas be defined?', options: ['In every path', 'components.schemas', 'info'], answer: 1, explanation: 'components holds reusable definitions.' },
    { question: 'How is a path parameter written in OpenAPI?', options: [':id', '{id}', '<id>'], answer: 1, explanation: 'OpenAPI writes path parameters in curly braces, such as `/students/{id}`, and describes them under `parameters`.' },
    { question: 'Which package serves interactive docs in Express?', options: ['helmet', 'swagger-ui-express', 'morgan'], answer: 1, explanation: 'swagger-ui-express renders OpenAPI.' },
  ],
  diagrams: [],
};
