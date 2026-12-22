import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'api-documentation',
  title: 'API Documentation',
  level: 'advanced',
  minutes: 12,
  summary: 'Documenting Spring Boot REST APIs with springdoc-openapi: generated OpenAPI 3 specifications, Swagger UI, annotations for operations, responses and DTO schemas, security schemes, and keeping documentation accurate.',

  definition: [
    'springdoc-openapi inspects Spring MVC controllers, DTOs and validation annotations at runtime and generates an OpenAPI 3 document at `/v3/api-docs` with Swagger UI at `/swagger-ui.html`.',
  ],
  why: [
    'Frontend developers, testers and partners need an accurate contract; generated documentation stays closer to the code than hand-written pages.',
  ],
  internals: [
    '`org.springdoc:springdoc-openapi-starter-webmvc-ui` (2.x for Spring Boot 3) auto-configures the endpoints.',
    'Bean Validation annotations become schema constraints (`@Size(max = 100)` becomes `maxLength: 100`, `@NotBlank` makes the field required).',
    '`@Operation`, `@ApiResponse`, `@Schema` and `@Parameter` (from `io.swagger.v3.oas.annotations`) refine descriptions and examples.',
    '`@SecurityScheme` declares bearer JWT so Swagger UI can send tokens.',
  ],
  syntax: [
    {
      title: 'Adding springdoc',
      level: 'beginner',
      language: 'xml',
      code: `<dependency>
  <groupId>org.springdoc</groupId>
  <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
  <version>2.8.9</version>
</dependency>`,
    },
  ],
  examples: [
    {
      title: 'Generated documentation',
      level: 'beginner',
      language: 'text',
      filename: 'terminal',
      code: `$ ./mvnw spring-boot:run
$ curl -s localhost:8080/v3/api-docs | jq '.paths | keys'
$ curl -s localhost:8080/v3/api-docs | jq '.components.schemas.CreateStudent'`,
      output: `["/api/v1/students", "/api/v1/students/{id}", "/api/v1/students/{id}/enrolments"]
{
  "required": ["email", "name", "rollNumber"],
  "type": "object",
  "properties": {
    "rollNumber": {"type": "string", "pattern": "\\\\d{4}-[A-Z]{2,4}-\\\\d{3}"},
    "name": {"maxLength": 100, "minLength": 0, "type": "string"},
    "email": {"type": "string", "format": "email"}
  }
}`,
      steps: [
        'Without any annotation, paths, methods and DTO schemas are generated from the code.',
        'Validation annotations become `required`, `pattern`, `maxLength` and `format`.',
        'Open `http://localhost:8080/swagger-ui.html` to try requests in the browser.',
      ],
    },
    {
      title: 'Annotating operations and DTOs',
      level: 'intermediate',
      language: 'java',
      filename: 'StudentApi.java',
      code: `import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.*;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.*;

@Schema(description = "Data needed to register a student")
record CreateStudent(
    @Schema(example = "2026-CS-014", description = "Year, department and number") String rollNumber,
    @Schema(example = "Asha Rao") String name,
    @Schema(example = "asha@example.test") String email) { }

@Tag(name = "Students")
@RestController @RequestMapping("/api/v1/students")
class StudentApi {
    @Operation(summary = "Register a student")
    @ApiResponse(responseCode = "201", description = "Created")
    @ApiResponse(responseCode = "409", description = "Email or roll number already registered",
        content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping
    StudentResponse create(@RequestBody CreateStudent body) { /* ... */ return null; }
}`,
      output: `Swagger UI: "Students" group
  POST /api/v1/students  Register a student
  Example body: {"rollNumber":"2026-CS-014","name":"Asha Rao","email":"asha@example.test"}
  Responses: 201 Created | 409 Email or roll number already registered (application/problem+json)`,
      steps: [
        'Tags group endpoints; `summary` appears in the list of operations.',
        'Error responses are part of the contract and are documented with the ProblemDetail schema.',
        'Examples make the "Try it out" button useful immediately.',
      ],
    },
    {
      title: 'Bearer JWT and production settings',
      level: 'advanced',
      language: 'java',
      filename: 'OpenApiConfig.java',
      code: `import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.*;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(info = @Info(title = "Students API", version = "v1"),
                   security = @SecurityRequirement(name = "bearerAuth"))
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
class OpenApiConfig { }

// application-prod.yml
// springdoc:
//   swagger-ui:
//     enabled: false
//   api-docs:
//     enabled: true   # kept for internal client generation, protected by security rules`,
      output: `Dev: Swagger UI shows an "Authorize" button; after pasting a token, requests send
     Authorization: Bearer eyJhbGciOi...
Prod: GET /swagger-ui.html -> 404
      GET /v3/api-docs     -> 401 unless authenticated as an internal client`,
      steps: [
        'The security scheme tells clients and Swagger UI how to authenticate.',
        'Production hides the interactive UI; the spec stays available to internal tooling only.',
        'If you permit `/swagger-ui/**` and `/v3/api-docs/**` in Spring Security for dev, do it only in the dev profile.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Hand-written API docs in a wiki', note: 'They drift from the code within weeks.' },
    { code: '@ApiResponse only for 200', note: 'Clients cannot handle errors they do not know about.' },
  ],
  realWorld: [
    'The Angular team generates a typed TypeScript client from `/v3/api-docs` in CI, so a breaking backend change fails their build.',
  ],
  mistakes: [
    { mistake: 'Exposing internal admin endpoints in public documentation.', fix: 'Use groups or `@Hidden`, and secure the endpoints anyway.' },
    { mistake: 'Documenting entities instead of DTOs.', fix: 'The spec exposes database structure.' },
  ],
  bestPractices: [
    'Document error responses (400, 401, 403, 404, 409) as problem details, not only the happy path.',
    'Add examples to DTOs.',
    'Disable or protect Swagger UI in production if the API is not public.',
  ],
  interview: [
    { level: 'beginner', question: 'What is OpenAPI and how does springdoc help?', answer: 'OpenAPI is a standard, machine-readable description of HTTP APIs. springdoc generates it from Spring MVC controllers and DTOs at runtime and serves Swagger UI to explore it.' },
    { level: 'beginner', question: 'How do validation annotations appear in the generated documentation?', answer: 'springdoc maps Bean Validation to schema constraints: `@NotNull`/`@NotBlank` to required, `@Size` to min/max length, `@Pattern` to pattern, `@Email` to the email format.' },
    { level: 'intermediate', question: 'How do you document error responses?', answer: 'Add `@ApiResponse` entries for each status with a `ProblemDetail` (or error DTO) schema and the `application/problem+json` media type, or define them globally with an `OpenApiCustomizer`.' },
    { level: 'intermediate', question: 'How can the frontend benefit from the OpenAPI specification?', answer: 'Generate typed clients and models (for example with openapi-generator) in CI, validate contracts in tests and detect breaking changes by diffing specifications.' },
    { level: 'advanced', question: 'Should Swagger UI be enabled in production?', answer: 'Usually not for internal APIs; disable it or restrict it to authenticated internal users. Public APIs may expose documentation, but the endpoints still need full security.' },
    { level: 'scenario', question: 'The Angular team complains that the documented response does not match the real JSON. How do you prevent this?', answer: 'Generate docs from the code, return DTOs not entities, add contract tests that compare responses with the spec, and diff the spec in CI to flag unintended changes.' },
    { level: 'production', question: 'How do you document versioned APIs v1 and v2 side by side?', answer: 'Use springdoc `GroupedOpenApi` beans matching `/api/v1/**` and `/api/v2/**`, each producing its own spec, and mark deprecated operations with `@Deprecated` or `deprecated = true`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Generate', task: 'Add springdoc and inspect the generated schema of your DTOs.', expected: 'Constraints appear in the spec.' },
    { level: 'intermediate', title: 'Errors', task: 'Document 400, 404 and 409 problem responses for student endpoints.', expected: 'Swagger UI shows each error.' },
    { level: 'advanced', title: 'Secure', task: 'Add a bearer scheme and disable Swagger UI in the prod profile.', expected: 'The UI returns 404 in prod.' },
  ],
  quiz: [
    { question: 'Where is the generated spec served by default?', options: ['/swagger.json', 'Under /v3/api-docs', '/openapi'], answer: 1, explanation: 'springdoc uses /v3/api-docs.' },
    { question: 'What does @Size(max = 100) become?', options: ['maxLength: 100', 'maxItems', 'Nothing'], answer: 0, explanation: 'Validation maps to constraints.' },
    { question: 'How should Swagger UI be handled in production for an internal API?', options: ['Public', 'Disabled or restricted', 'Moved to port 80'], answer: 1, explanation: 'The endpoints and UI reveal the API surface.' },
  ],
  diagrams: [],
};
