import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'openapi',
  title: 'Swagger/OpenAPI',
  level: 'intermediate',
  minutes: 16,
  summary: 'How the OpenAPI Specification describes HTTP APIs: the structure of an OpenAPI 3.1 document (info, servers, paths, operations, parameters, request bodies, responses, components and security schemes), serving interactive docs with swagger-ui-express or springdoc-openapi, validating requests from the spec, and generating typed clients.',

  definition: [
    'OpenAPI is a vendor-neutral, machine-readable format (YAML or JSON) for describing HTTP APIs; Swagger is the older name of the specification and today the name of SmartBear\'s tooling around it.',
  ],
  why: [
    'A single OpenAPI document can drive interactive documentation, request validation, mock servers, contract tests and generated client SDKs, so the API\'s shape is defined once instead of in many hand-written places.',
  ],
  internals: [
    'Versions: Swagger 2.0 (2014), OpenAPI 3.0 (2017) and 3.1 (2021), which aligns schemas with JSON Schema 2020-12; 3.2 was published in 2025, but tool support for 3.1 is the safest choice today.',
    'Top level: openapi, info (title, version), servers, paths, components (schemas, parameters, responses, securitySchemes) and security. Each path holds operations keyed by HTTP method, each with an operationId, parameters, requestBody and responses.',
    'Reuse: $ref points to components such as #/components/schemas/Note, so shared shapes and error responses are defined once.',
    'Tooling: swagger-ui-express serves Swagger UI in Express; springdoc-openapi (version 2.x for Spring Boot 3) generates the document at /v3/api-docs and the UI at /swagger-ui.html from controllers and annotations such as @Operation and @Schema.',
    'Clients: OpenAPI Generator (typescript-angular, java and many more) and openapi-typescript generate typed SDKs or types, so frontend code breaks at compile time when the contract changes.',
  ],
  syntax: [
    {
      title: 'OpenAPI path entry',
      level: 'beginner',
      language: 'yaml',
      code: `openapi: 3.1.0
info: { title: Students API, version: 1.0.0 }
paths:
  /students/{id}:
    get:
      parameters:
        - { name: id, in: path, required: true, schema: { type: string } }
      responses:
        '200': { description: Found }
        '404': { description: Not found }`,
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
  title: TUC Notes API
  version: 1.0.0
servers:
  - url: https://tuc.example.com/api/v1
paths:
  /notes:
    get:
      operationId: listNotes
      summary: List the signed-in learner's notes
      parameters:
        - name: topicId
          in: query
          schema: { type: string }
      responses:
        '200':
          description: Notes for the learner
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/Note' }
        '401': { $ref: '#/components/responses/Unauthorized' }
components:
  schemas:
    Note:
      type: object
      required: [id, topicId, text]
      properties:
        id: { type: string }
        topicId: { type: string }
        text: { type: string, maxLength: 2000 }
  responses:
    Unauthorized:
      description: Missing or expired access token
      content:
        application/problem+json:
          schema: { type: object }
  securitySchemes:
    bearerAuth: { type: http, scheme: bearer, bearerFormat: JWT }
security:
  - bearerAuth: []`,
      output: `$ npx @redocly/cli lint openapi.yaml
validating openapi.yaml...
openapi.yaml: validated

Woohoo! Your API description is valid.`,
      steps: [
        'Save the file and lint it with `npx @redocly/cli lint openapi.yaml`; the output shown is illustrative and warnings depend on the configured ruleset.',
        'Read it top-down: info and servers describe the API, paths hold operations by method, and $ref reuses the Note schema and the shared 401 response from components.',
        'The global security block requires a bearer token for every operation unless an operation overrides it with `security: []`.',
      ],
    },
    {
      title: 'Serving the spec and validating requests from it',
      level: 'intermediate',
      language: 'javascript',
      filename: 'spec-validation.js',
      code: `const express = require('express');

const spec = {
  openapi: '3.1.0',
  info: { title: 'TUC Notes API', version: '1.0.0' },
  paths: {
    '/notes': {
      post: {
        operationId: 'createNote',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/NewNote' } } } },
        responses: { 201: { description: 'Created' }, 422: { description: 'Validation failed' } },
      },
    },
  },
  components: {
    schemas: {
      NewNote: {
        type: 'object',
        required: ['topicId', 'text'],
        additionalProperties: false,
        properties: {
          topicId: { type: 'string', pattern: '^[a-z0-9-]+$' },
          text: { type: 'string', minLength: 1, maxLength: 500 },
          pinned: { type: 'boolean' },
        },
      },
    },
  },
};

const resolve = (schema) => (schema.$ref ? spec.components.schemas[schema.$ref.split('/').pop()] : schema);
function check(rawSchema, value, path = '') {
  const schema = resolve(rawSchema);
  const type = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;
  if (schema.type && schema.type !== type) return [\`\${path || '/'} must be \${schema.type}\`];
  const errors = [];
  if (type === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(\`\${path} is shorter than \${schema.minLength}\`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) errors.push(\`\${path} is longer than \${schema.maxLength}\`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(\`\${path} does not match \${schema.pattern}\`);
  }
  if (type === 'object') {
    for (const key of schema.required ?? []) if (!(key in value)) errors.push(\`\${path}/\${key} is required\`);
    for (const [key, child] of Object.entries(value)) {
      if (schema.properties?.[key]) errors.push(...check(schema.properties[key], child, \`\${path}/\${key}\`));
      else if (schema.additionalProperties === false) errors.push(\`\${path}/\${key} is not allowed\`);
    }
  }
  return errors;
}
const validateBody = (operation) => (req, res, next) => {
  const errors = check(operation.requestBody.content['application/json'].schema, req.body);
  if (errors.length) return res.status(422).json({ errors });
  next();
};

const app = express();
app.use(express.json());
app.get('/openapi.json', (req, res) => res.json(spec));
app.post('/notes', validateBody(spec.paths['/notes'].post), (req, res) => res.status(201).json({ id: 'n1', ...req.body }));

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const doc = await (await fetch(\`\${base}/openapi.json\`)).json();
  console.log(\`OpenAPI \${doc.openapi}: \${doc.info.title} \${doc.info.version}\`);
  for (const [path, operations] of Object.entries(doc.paths)) {
    for (const [method, op] of Object.entries(operations)) console.log(\`\${method.toUpperCase()} \${path} (\${op.operationId})\`);
  }
  const bodies = [{ topicId: 'jwt', text: 'Remember exp is seconds' }, { topicId: 'JWT!', text: '', color: 'red' }, []];
  for (const body of bodies) {
    const res = await fetch(\`\${base}/notes\`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    console.log(res.status, await res.text());
  }
  server.close();
});`,
      output: `OpenAPI 3.1.0: TUC Notes API 1.0.0
POST /notes (createNote)
201 {"id":"n1","topicId":"jwt","text":"Remember exp is seconds"}
422 {"errors":["/topicId does not match ^[a-z0-9-]+$","/text is shorter than 1","/color is not allowed"]}
422 {"errors":["/ must be object"]}`,
      runnable: true,
      steps: [
        'Run with `node spec-validation.js` after `npm install express`.',
        'The same document is served at /openapi.json for documentation tools and used by the middleware to validate request bodies, so docs and behaviour cannot disagree about the NewNote shape.',
        'The checker supports only a few JSON Schema keywords to stay readable; production APIs use express-openapi-validator or AJV, and `npm install swagger-ui-express` adds `app.use(\'/docs\', swaggerUi.serve, swaggerUi.setup(spec))` for an interactive UI.',
      ],
    },
    {
      title: 'springdoc-openapi in Spring Boot and a generated Angular client',
      level: 'advanced',
      language: 'java',
      filename: 'NoteController.java',
      code: `@RestController
@RequestMapping("/api/v1/notes")
@Tag(name = "Notes")
@SecurityRequirement(name = "bearerAuth")
class NoteController {

  private final NoteService notes;

  NoteController(NoteService notes) {
    this.notes = notes;
  }

  @Operation(operationId = "createNote", summary = "Create a note on a lesson")
  @ApiResponse(responseCode = "201", description = "Created")
  @ApiResponse(responseCode = "422", description = "Validation failed",
      content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
  @PostMapping
  ResponseEntity<NoteDto> create(@Valid @RequestBody NewNote body, Principal user) {
    NoteDto created = notes.create(user.getName(), body);
    return ResponseEntity.created(URI.create("/api/v1/notes/" + created.id())).body(created);
  }
}

record NewNote(
    @Schema(example = "jwt") @NotBlank @Pattern(regexp = "^[a-z0-9-]+$") String topicId,
    @NotBlank @Size(max = 2000) String text) {}

// pom.xml: org.springdoc:springdoc-openapi-starter-webmvc-ui (2.x for Spring Boot 3)
// Then generate an Angular client from the running document:
// npx @openapitools/openapi-generator-cli generate -i http://localhost:8080/v3/api-docs -g typescript-angular -o src/app/api`,
      output: `GET http://localhost:8080/v3/api-docs
{"openapi":"3.1.0","info":{"title":"OpenAPI definition","version":"v0"},
 "paths":{"/api/v1/notes":{"post":{"tags":["Notes"],"summary":"Create a note on a lesson","operationId":"createNote", ...}}},
 "components":{"schemas":{"NewNote":{"required":["text","topicId"],"type":"object",
   "properties":{"topicId":{"pattern":"^[a-z0-9-]+$","type":"string","example":"jwt"},"text":{"maxLength":2000,"minLength":0,"type":"string"}}}}}}

Generated Angular client (excerpt): NotesService.createNote(newNote: NewNote): Observable<NoteDto>`,
      steps: [
        'Add the springdoc starter dependency and annotate the controller; springdoc reads the mappings, the Bean Validation constraints and the annotations, then serves JSON at /v3/api-docs and Swagger UI at /swagger-ui.html.',
        'The output is an abridged, illustrative excerpt: exact titles, ordering and the OpenAPI version depend on the springdoc version and its configuration.',
        'The generator command produces a typed Angular service and models; regenerating after every API change makes the Angular build fail wherever the contract changed, instead of failing at runtime.',
      ],
    },
  ],
  lineByLine: [
    { code: '`$ref: \'#/components/schemas/Note\'`', note: 'Reuses one schema definition across operations.' },
    { code: '`operationId: createNote`', note: 'Names the operation for generated client methods.' },
    { code: '`@Operation(operationId = "createNote")`', note: 'Sets the operation metadata in springdoc.' },
  ],
  realWorld: [
    'TUC\'s /api/v1 contract can be published as one OpenAPI 3.1 document so the Angular services and backend controllers share the same request and response shapes.',
  ],
  mistakes: [
    { mistake: 'Leaving error responses out of the spec.', fix: 'Document every status with its schema.' },
    { mistake: 'Hand-writing client models that duplicate the spec.', fix: 'Generate types or clients from the document.' },
    { mistake: 'Letting the spec and server validation diverge.', fix: 'Validate requests from the spec or generate it from code.' },
  ],
  bestPractices: [
    'Give every operation a unique operationId.',
    'Define shared schemas and errors in components.',
    'Generate clients and validate requests from the same document.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main sections of an OpenAPI 3 document?', answer: 'openapi and info, servers, paths with operations per HTTP method, components for reusable schemas, parameters, responses and security schemes, plus top-level security requirements.' },
    { level: 'beginner', question: 'How are the names Swagger and OpenAPI related today?', answer: 'OpenAPI is the specification, donated by SmartBear to the OpenAPI Initiative in 2015; Swagger was its original name and now refers to tools such as Swagger UI and Swagger Editor.' },
    { level: 'intermediate', question: 'How do you add OpenAPI documentation to Express and to Spring Boot?', answer: 'In Express, write or generate the document and serve it with swagger-ui-express; in Spring Boot, add springdoc-openapi, which generates /v3/api-docs and Swagger UI from controllers and annotations.' },
    { level: 'intermediate', question: 'Why is operationId important?', answer: 'It uniquely names each operation, and generators use it as the method name in client SDKs, so stable, meaningful ids give stable client code.' },
    { level: 'advanced', question: 'How does a generated client help an Angular app?', answer: 'It provides typed services and models matching the contract, removes hand-written HTTP boilerplate, and makes breaking API changes show up as TypeScript compile errors.' },
    { level: 'scenario', question: 'Your Swagger UI shows endpoints that return 500 when called. How can OpenAPI help catch this earlier?', answer: 'Run spec-based tests such as Schemathesis or Dredd in CI, validate requests and responses against the document, and lint and diff the spec to detect breaking changes.' },
    { level: 'production', question: 'What changed in OpenAPI 3.1 compared with 3.0?', answer: 'Schemas became fully compatible with JSON Schema 2020-12, nullable was replaced by type arrays including null, and webhooks became a top-level section.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Write', task: 'Describe two endpoints with shared schemas and a security scheme in OpenAPI 3.1.', expected: 'The linter reports no errors.' },
    { level: 'intermediate', title: 'Validate', task: 'Validate request bodies against schemas from the spec.', expected: 'Invalid bodies get 422.' },
    { level: 'advanced', title: 'Generate', task: 'Generate an Angular client from a springdoc document.', expected: 'Typed service methods exist.' },
  ],
  quiz: [
    { question: 'Which keyword reuses a component?', options: ['$use', '$ref', 'include'], answer: 1, explanation: '$ref points to a definition in components.' },
    { question: 'Where does springdoc serve the JSON document by default?', options: ['/swagger.json', '/v3/api-docs', '/openapi'], answer: 1, explanation: 'springdoc uses /v3/api-docs by default.' },
    { question: 'What do generators use for method names?', options: ['summary', 'operationId', 'tags'], answer: 1, explanation: 'operationId names client methods.' },
  ],
  diagrams: [],
};
