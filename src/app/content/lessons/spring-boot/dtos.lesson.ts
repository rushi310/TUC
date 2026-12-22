import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'dtos',
  title: 'DTOs',
  level: 'intermediate',
  minutes: 14,
  summary: 'Data transfer objects in Spring Boot: why entities should not be exposed in APIs, records as request and response DTOs, manual mappers and MapStruct, and protecting against over-posting.',

  definition: [
    'A DTO is a simple object that defines exactly what crosses a boundary, such as a JSON request or response, independent of the persistence model.',
  ],
  why: [
    'Exposing entities leaks internal fields such as password hashes, couples the API to the database schema, triggers lazy loading during serialisation and allows clients to set fields they should not.',
  ],
  internals: [
    'Jackson serialises records through their accessor methods and deserialises them through the canonical constructor.',
    'Separate request and response DTOs: requests contain only what clients may set; responses contain what clients may see.',
    'MapStruct generates mapping code at compile time from annotated interfaces, so mapping errors appear as compiler warnings.',
  ],
  syntax: [
    {
      title: 'A request and a response record',
      level: 'beginner',
      language: 'java',
      code: `record CreateUserRequest(String name, String email, String password) { }
record UserResponse(long id, String name, String email) { }`,
    },
  ],
  examples: [
    {
      title: 'Over-posting with an entity',
      level: 'beginner',
      language: 'java',
      filename: 'UserController.java',
      code: `// Vulnerable: binds directly to the entity
@PostMapping("/api/v1/users")
User createUnsafe(@RequestBody User user) { return users.save(user); }

// Safe: binds only allowed fields
record CreateUserRequest(String name, String email, String password) { }
record UserResponse(Long id, String name, String email) { }

@PostMapping("/api/v2/users")
UserResponse create(@RequestBody CreateUserRequest req) {
    User u = new User(req.name(), req.email(), encoder.encode(req.password()), Role.USER);
    User saved = users.save(u);
    return new UserResponse(saved.getId(), saved.getName(), saved.getEmail());
}`,
      output: `POST /api/v1/users {"name":"Eve","email":"eve@example.test","password":"x","role":"ADMIN"}
-> user created with role ADMIN, response contains "passwordHash"
POST /api/v2/users {"name":"Eve","email":"eve@example.test","password":"longpass1","role":"ADMIN"}
-> 200 {"id":8,"name":"Eve","email":"eve@example.test"}  role ignored, stored as USER`,
      steps: [
        'Binding to the entity lets an attacker set any field Jackson can write, here the role.',
        'The request DTO has no `role` field, so the extra JSON property is ignored (Boot\'s default `FAIL_ON_UNKNOWN_PROPERTIES=false`).',
        'The response DTO controls exactly what is returned; the hash never leaves the server.',
      ],
    },
    {
      title: 'A manual mapper',
      level: 'intermediate',
      language: 'java',
      filename: 'OrderMapper.java',
      code: `import java.math.BigDecimal;
import java.util.List;

record OrderLineResponse(String sku, int quantity, BigDecimal lineTotal) { }
record OrderResponse(long id, String status, List<OrderLineResponse> lines, BigDecimal total) { }

final class OrderMapper {
    private OrderMapper() { }

    static OrderResponse toResponse(Order o) {
        List<OrderLineResponse> lines = o.getLines().stream()
            .map(l -> new OrderLineResponse(l.getSku(), l.getQuantity(),
                     l.getUnitPrice().multiply(BigDecimal.valueOf(l.getQuantity()))))
            .toList();
        BigDecimal total = lines.stream().map(OrderLineResponse::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new OrderResponse(o.getId(), o.getStatus().name(), lines, total);
    }
}
// order 5 with 2 x PEN at 1.50 and 1 x BOOK at 12.00`,
      output: `{"id":5,"status":"PAID","lines":[{"sku":"PEN","quantity":2,"lineTotal":3.00},{"sku":"BOOK","quantity":1,"lineTotal":12.00}],"total":15.00}`,
      steps: [
        'A plain static method is explicit, easy to debug and needs no library.',
        'The mapper computes derived values (`lineTotal`, `total`) for the client.',
        'Mapping runs inside the service transaction so lazy `lines` can be loaded safely.',
      ],
    },
    {
      title: 'MapStruct with strict checking',
      level: 'advanced',
      language: 'java',
      filename: 'UserMapper.java',
      code: `import org.mapstruct.*;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
interface UserMapper {
    UserResponse toResponse(User user);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "passwordHash", ignore = true)
    @Mapping(target = "role", constant = "USER")
    @Mapping(target = "failedLogins", ignore = true)
    User toEntity(CreateUserRequest request);
}`,
      output: `If a new field \`phone\` is added to User and not handled:
error: Unmapped target property: "phone".`,
      steps: [
        '`componentModel = "spring"` makes the generated mapper an injectable bean.',
        '`ReportingPolicy.ERROR` turns forgotten fields into build failures instead of silent nulls.',
        'Security-relevant fields (`passwordHash`, `role`) are set explicitly, never copied from input.',
      ],
    },
  ],
  lineByLine: [
    { code: 'record UserResponse(Long id, String email, String passwordHash)', note: 'Never return hashes or secrets in a response.' },
    { code: '@JsonIgnore on entity fields to hide them', note: 'Hides the symptom; the API is still tied to the entity. Use DTOs.' },
  ],
  realWorld: [
    'A user API accepts `CreateUserRequest(name, email, password)` and returns `UserResponse(id, name, email, createdAt)`; the entity also has `passwordHash`, `role` and `failedLogins`, which never appear in JSON.',
  ],
  mistakes: [
    { mistake: 'One DTO for create, update and response.', fix: 'Clients see fields they cannot set and can set fields they should not.' },
    { mistake: 'Mapping outside the transaction.', fix: 'Lazy associations throw `LazyInitializationException`.' },
  ],
  bestPractices: [
    'Use records for DTOs; they are immutable and concise.',
    'Map at the boundary (controller or service), never pass entities to the view layer.',
    'Fail the build on unmapped target properties in MapStruct.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a DTO and why use one in a REST API?', answer: 'A simple object defining the data that crosses an API boundary. It decouples the API from the database model, controls what clients see and may change, and avoids serialisation problems with lazy entities.' },
    { level: 'beginner', question: 'What is over-posting or mass assignment?', answer: 'When a client sends extra fields that the server binds to an object, for example `role` or `balance`, changing data it should not be able to change. Request DTOs with only allowed fields prevent it.' },
    { level: 'intermediate', question: 'Why are records a good fit for DTOs?', answer: 'They are immutable, concise, have value-based equality and Jackson supports them through their canonical constructor and accessors.' },
    { level: 'intermediate', question: 'Manual mapping or MapStruct: how do you choose?', answer: 'Manual mapping is explicit and fine for few, simple mappings. MapStruct generates type-safe code for many mappings and can fail the build on unmapped fields; both avoid reflection-based runtime mappers.' },
    { level: 'advanced', question: 'Where should mapping between entities and DTOs happen?', answer: 'At the boundary of the service, inside the transaction, so lazy data can be loaded and controllers receive only DTOs.' },
    { level: 'scenario', question: 'A security review finds password hashes in an API response. What caused it and how do you fix it for good?', answer: 'The entity was serialised directly. Return response DTOs that contain only intended fields, add tests asserting the JSON does not contain sensitive keys, and rotate if hashes were exposed.' },
    { level: 'production', question: 'An API response must stay stable while the database schema changes. How do DTOs help?', answer: 'The DTO is the contract; the mapper absorbs schema changes such as renamed columns or split tables, so clients see the same JSON while the persistence model evolves.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Request and response', task: 'Create request and response DTOs for a product API.', expected: 'Extra fields like `id` in the request are ignored.' },
    { level: 'intermediate', title: 'Over-posting test', task: 'Write a test that posts `role: ADMIN` and checks the stored role.', expected: 'The stored role is USER.' },
    { level: 'advanced', title: 'Strict mapper', task: 'Configure MapStruct to fail on unmapped targets.', expected: 'Adding an entity field breaks the build until handled.' },
  ],
  quiz: [
    { question: 'What problem does a request DTO prevent?', options: ['Slow JSON', 'Clients setting fields they must not', 'Database deadlocks'], answer: 1, explanation: 'Only allowed fields can be bound.' },
    { question: 'Why can returning entities cause LazyInitializationException?', options: ['Jackson is broken', 'Serialisation touches lazy associations after the session closed', 'Records are lazy'], answer: 1, explanation: 'Lazy data loads outside the transaction.' },
    { question: 'What does unmappedTargetPolicy = ERROR do?', options: ['Ignores nulls', 'Fails compilation for unmapped fields', 'Logs at runtime'], answer: 1, explanation: 'Forgotten fields become build errors.' },
  ],
  diagrams: [],
};
