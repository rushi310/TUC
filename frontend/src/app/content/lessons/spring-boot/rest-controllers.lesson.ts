import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'rest-controllers',
  title: 'REST Controllers',
  level: 'intermediate',
  minutes: 16,
  summary: 'Building REST endpoints in Spring Boot: `@RestController`, class-level `@RequestMapping`, the mapping shortcuts for each HTTP method, and choosing status codes and headers with `ResponseEntity`.',

  definition: [
    'A REST controller is a class annotated `@RestController` whose handler methods map HTTP requests to resource operations and return objects that are serialised to JSON.',
  ],
  why: [
    'The controller is the public contract of the service; correct methods, status codes and headers let clients, caches and proxies behave correctly.',
  ],
  internals: [
    '`@GetMapping`, `@PostMapping`, `@PutMapping`, `@PatchMapping` and `@DeleteMapping` are `@RequestMapping` with a fixed HTTP method.',
    'A returned object becomes a `200 OK` body; `ResponseEntity` sets any status and headers; `@ResponseStatus` sets a fixed status for a method.',
    'A `void` method or `ResponseEntity<Void>` produces an empty body, suitable for `204 No Content`.',
  ],
  syntax: [
    {
      title: 'Status with an annotation',
      level: 'beginner',
      language: 'java',
      code: `@DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
void delete(@PathVariable long id) { service.delete(id); }`,
    },
  ],
  examples: [
    {
      title: 'A full CRUD controller',
      level: 'beginner',
      language: 'java',
      filename: 'TaskController.java',
      code: `import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import java.util.List;

record TaskDto(long id, String title, boolean done) { }
record TaskRequest(String title, boolean done) { }

@RestController
@RequestMapping("/api/v1/tasks")
class TaskController {
    private final TaskService service;
    TaskController(TaskService service) { this.service = service; }

    @GetMapping List<TaskDto> list() { return service.findAll(); }

    @GetMapping("/{id}") TaskDto get(@PathVariable long id) { return service.find(id); }

    @PostMapping
    ResponseEntity<TaskDto> create(@RequestBody TaskRequest req) {
        TaskDto created = service.create(req);
        var location = ServletUriComponentsBuilder.fromCurrentRequest()
            .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}") TaskDto replace(@PathVariable long id, @RequestBody TaskRequest req) { return service.replace(id, req); }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@PathVariable long id) { service.delete(id); return ResponseEntity.noContent().build(); }
}`,
      output: `POST /api/v1/tasks {"title":"Write report","done":false}
201 Created  Location: http://localhost:8080/api/v1/tasks/1  {"id":1,"title":"Write report","done":false}
PUT /api/v1/tasks/1 {"title":"Write report","done":true}
200 OK  {"id":1,"title":"Write report","done":true}
DELETE /api/v1/tasks/1
204 No Content`,
      steps: [
        'The class-level mapping gives every method the same base path.',
        '`ServletUriComponentsBuilder` builds the `Location` from the current request, so the host and port are right behind proxies that set forwarded headers (with `server.forward-headers-strategy` configured).',
        'The service, not the controller, decides what happens when an id does not exist.',
      ],
    },
    {
      title: 'Partial updates with PATCH',
      level: 'intermediate',
      language: 'java',
      filename: 'TaskPatch.java',
      code: `import org.springframework.web.bind.annotation.*;
import java.util.Optional;

record TaskPatch(Optional<String> title, Optional<Boolean> done) { }

@RestController
@RequestMapping("/api/v1/tasks")
class TaskPatchController {
    private final TaskService service;
    TaskPatchController(TaskService service) { this.service = service; }

    @PatchMapping("/{id}")
    TaskDto patch(@PathVariable long id, @RequestBody TaskPatch patch) {
        TaskDto current = service.find(id);
        TaskRequest merged = new TaskRequest(
            patch.title() == null ? current.title() : patch.title().orElse(current.title()),
            patch.done() == null ? current.done() : patch.done().orElse(current.done()));
        return service.replace(id, merged);
    }
}`,
      output: `Before: {"id":1,"title":"Write report","done":false}
PATCH /api/v1/tasks/1 {"done":true}
200 OK  {"id":1,"title":"Write report","done":true}`,
      steps: [
        'PUT replaces the whole resource; PATCH changes only the fields that were sent.',
        'With Jackson\'s `Jdk8Module` (registered by Boot), an absent field stays `null` while a field sent as `null` becomes `Optional.empty()`, which lets the code tell "not sent" from "cleared".',
        'For complex documents, JSON Merge Patch (RFC 7396) is a standard alternative.',
      ],
    },
    {
      title: 'Content negotiation and conditional requests',
      level: 'advanced',
      language: 'java',
      filename: 'ReportController.java',
      code: `import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.request.WebRequest;

@RestController
@RequestMapping("/api/v1/reports")
class ReportController {
    private final ReportService reports;
    ReportController(ReportService reports) { this.reports = reports; }

    @GetMapping(value = "/{id}", produces = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<ReportDto> json(@PathVariable long id, WebRequest request) {
        ReportDto report = reports.find(id);
        String etag = "\\"" + report.version() + "\\"";
        if (request.checkNotModified(etag)) return null;   // Spring sends 304
        return ResponseEntity.ok().eTag(etag).body(report);
    }

    @GetMapping(value = "/{id}", produces = "text/csv")
    String csv(@PathVariable long id) { return reports.find(id).toCsv(); }
}`,
      output: `GET /api/v1/reports/7  Accept: application/json  -> 200, ETag: "3", JSON body
GET /api/v1/reports/7  Accept: text/csv          -> 200, CSV body
GET /api/v1/reports/7  If-None-Match: "3"        -> 304 Not Modified, no body`,
      steps: [
        'Two methods share a path; the `Accept` header selects one through `produces`.',
        'The ETag lets clients and caches skip downloading unchanged data.',
        'Returning `null` after `checkNotModified` is the documented way to let Spring finish the 304 response.',
      ],
    },
  ],
  lineByLine: [
    { code: '@PostMapping TaskDto create(...)', note: 'Returns 200 instead of 201 and no Location header. Use ResponseEntity.created.' },
    { code: '@GetMapping("/getAllTasks")', note: 'Verbs in URLs; the HTTP method already says "get". Use GET /tasks.' },
  ],
  realWorld: [
    'A task API exposes `/api/v1/tasks` with list, read, create, full update, partial update and delete operations.',
  ],
  mistakes: [
    { mistake: 'Returning entities directly from controllers.', fix: 'Return DTOs to control the contract and avoid lazy-loading errors.' },
    { mistake: 'Using POST for every operation.', fix: 'Use the method that matches the semantics; caches and retries depend on it.' },
  ],
  bestPractices: [
    'Version the base path (`/api/v1`) and name resources with plural nouns.',
    'Return `201 Created` with a `Location` header for creation and `204` for successful deletes.',
    'Keep controllers thin and delegate to a service.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between `@Controller` returning a value and `@RestController` returning a value?', answer: 'In a `@RestController` the value is written to the response body by a message converter, usually as JSON. In a plain `@Controller` it is treated as a view name unless the method has `@ResponseBody`.' },
    { level: 'beginner', question: 'When would you return `ResponseEntity` instead of the object itself?', answer: 'When the status or headers depend on the outcome, for example `201` with `Location`, `204` without body, `304` with ETags, or custom headers such as rate-limit information.' },
    { level: 'intermediate', question: 'How do PUT and PATCH mappings differ in a Spring REST controller?', answer: 'PUT replaces the entire resource with the representation sent and is idempotent; PATCH applies a partial change to some fields, and its idempotency depends on the patch format.' },
    { level: 'intermediate', question: 'Which status codes should create, read, update and delete operations return?', answer: 'Create returns 201 with Location, read returns 200 or 404, update returns 200 with the body or 204, delete returns 204, and invalid input returns 400 or 422 depending on the API\'s convention.' },
    { level: 'advanced', question: 'How does `produces` on a mapping work?', answer: 'It restricts the mapping to requests whose `Accept` header is compatible with the given media types, allowing different methods or representations for the same path and producing 406 when nothing matches.' },
    { level: 'scenario', question: 'A mobile client reports duplicate orders after network timeouts. How do you design the create endpoint to prevent it?', answer: 'Accept an `Idempotency-Key` header, store the key with the result of the first request, and return the stored result for repeated keys instead of creating a new order.' },
    { level: 'production', question: 'How do you evolve a public REST API without breaking existing clients?', answer: 'Add fields rather than rename or remove them, keep old endpoints until clients migrate, version breaking changes under a new path such as `/api/v2`, document deprecations and monitor usage before removal.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Notes API', task: 'Implement CRUD for notes with correct status codes.', expected: 'Tests check 201 with Location, 204 on delete and 404 for unknown ids.' },
    { level: 'intermediate', title: 'PATCH', task: 'Add a PATCH endpoint that distinguishes absent fields from null.', expected: 'Sending only `done` keeps the title.' },
    { level: 'advanced', title: 'ETag', task: 'Add ETag support to a read endpoint.', expected: 'A repeated request with If-None-Match returns 304.' },
  ],
  quiz: [
    { question: 'Which status fits a successful create?', options: ['200', '201 with Location', '204'], answer: 1, explanation: '201 Created and the new resource\'s URL.' },
    { question: 'Which method replaces a resource completely?', options: ['PATCH', 'POST', 'PUT'], answer: 2, explanation: 'PUT sends the full representation.' },
    { question: 'What does `produces` match against?', options: ['Content-Type', 'Accept', 'User-Agent'], answer: 1, explanation: 'It is negotiated with the Accept header.' },
  ],
  diagrams: [],
};
