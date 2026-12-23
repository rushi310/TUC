import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'layered-architecture',
  title: 'Layered Architecture',
  level: 'intermediate',
  minutes: 15,
  summary: 'How to split a backend into controller, service and repository layers with one job each, map entities to DTOs at the boundary so internal fields never leak, keep dependencies pointing toward business logic, and test business rules without HTTP or a database.',

  definition: [
    'Layered architecture organizes a backend into horizontal layers, typically presentation (controllers), business (services) and data access (repositories), where each layer only calls the layer below it.',
  ],
  why: [
    'When routing, rules and SQL live in the same function, every change risks breaking something unrelated and nothing can be tested in isolation; layers give each concern one home, so code is easier to read, test, replace and review.',
  ],
  internals: [
    'Controller: parses and validates HTTP input, calls one service method, maps the result to a DTO and a status code. It knows HTTP but no SQL.',
    'Service: enforces business rules and transactions, coordinates repositories and other services, and throws domain errors. It knows neither HTTP nor the database driver.',
    'Repository: hides persistence (SQL, Mongoose, JPA) behind methods such as findById and save, and returns entities or plain objects.',
    'DTOs: request and response shapes that are separate from entities, so password hashes, internal flags and lazy relations never reach the client, and the database can change without changing the API.',
    'Dependency direction: upper layers depend on lower ones through interfaces or injected objects, never the reverse; Spring wires this with constructor injection, and Express apps with factory functions that receive their dependencies.',
  ],
  syntax: [
    {
      title: 'Layers and their direction',
      level: 'beginner',
      language: 'text',
      code: `routes        → map URL + method to a controller
controllers   → parse and validate input, choose the status code
services      → business rules and transactions
repositories  → database queries only
Dependencies point downward; lower layers never import upper ones.`,
    },
  ],
  examples: [
    {
      title: 'Controller, service and repository in Express',
      level: 'beginner',
      language: 'javascript',
      filename: 'layered.js',
      code: `const express = require('express');

class NotFound extends Error {}
class Conflict extends Error {}

// Repository: data access only
function createUserRepository() {
  const rows = new Map([['1', { id: '1', name: 'Asha', email: 'asha@example.com', passwordHash: '$2b$12$abc', role: 'learner' }]]);
  let next = 2;
  return {
    findById: async (id) => rows.get(id) ?? null,
    findByEmail: async (email) => [...rows.values()].find((u) => u.email === email) ?? null,
    insert: async (user) => {
      const row = { ...user, id: String(next++) };
      rows.set(row.id, row);
      return row;
    },
  };
}

// Service: business rules, no HTTP
function createUserService(users) {
  return {
    async getProfile(id) {
      const user = await users.findById(id);
      if (!user) throw new NotFound(\`user \${id} not found\`);
      return user;
    },
    async register({ name, email }) {
      const normalized = email.trim().toLowerCase();
      if (await users.findByEmail(normalized)) throw new Conflict('email already registered');
      return users.insert({ name, email: normalized, passwordHash: '(set by the auth service)', role: 'learner' });
    },
  };
}

// DTO mapper: the only fields that leave the API
const toUserDto = (user) => ({ id: user.id, name: user.name, role: user.role });

// Controller: HTTP only
function createUserController(service) {
  const router = express.Router();
  router.get('/:id', async (req, res) => res.json(toUserDto(await service.getProfile(req.params.id))));
  router.post('/', async (req, res) => res.status(201).json(toUserDto(await service.register(req.body))));
  return router;
}

const app = express();
app.use(express.json());
app.use('/users', createUserController(createUserService(createUserRepository())));
app.use((err, req, res, next) => {
  if (err instanceof NotFound) return res.status(404).json({ error: err.message });
  if (err instanceof Conflict) return res.status(409).json({ error: err.message });
  res.status(500).json({ error: 'internal error' });
});

const server = app.listen(0, '127.0.0.1', async () => {
  const base = \`http://127.0.0.1:\${server.address().port}\`;
  const calls = [
    ['GET', '/users/1'],
    ['POST', '/users', { name: 'Ravi', email: ' Ravi@Example.com ' }],
    ['POST', '/users', { name: 'Asha again', email: 'ASHA@example.com' }],
    ['GET', '/users/9'],
  ];
  for (const [method, path, body] of calls) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    console.log(\`\${method} \${path} -> \${res.status} \${await res.text()}\`);
  }
  server.close();
});`,
      output: `GET /users/1 -> 200 {"id":"1","name":"Asha","role":"learner"}
POST /users -> 201 {"id":"2","name":"Ravi","role":"learner"}
POST /users -> 409 {"error":"email already registered"}
GET /users/9 -> 404 {"error":"user 9 not found"}`,
      runnable: true,
      steps: [
        'Run with `node layered.js` after `npm install express`; Express 5 forwards rejected promises from async handlers to the error middleware.',
        'Follow one request: the controller reads HTTP input, the service normalizes the email and enforces uniqueness, the repository stores the row, and toUserDto decides which fields leave the API.',
        'The stored rows contain email and passwordHash, but no response includes them, because only the DTO mapper shapes the output.',
      ],
    },
    {
      title: 'Testing a service without HTTP or a database',
      level: 'intermediate',
      language: 'javascript',
      filename: 'enrollment-service.test.js',
      code: `const assert = require('node:assert/strict');

function createEnrollmentService({ courses, enrollments, clock }) {
  return {
    async enroll(userId, courseId) {
      const course = await courses.findById(courseId);
      if (!course || course.status !== 'published') throw new Error(\`course \${courseId} is not open for enrollment\`);
      if (await enrollments.exists(userId, courseId)) return { status: 'already-enrolled' };
      await enrollments.save({ userId, courseId, enrolledAt: clock() });
      return { status: 'enrolled' };
    },
  };
}

function fakes() {
  const saved = [];
  const catalog = { java: { id: 'java', status: 'published' }, rust: { id: 'rust', status: 'draft' } };
  const deps = {
    courses: { findById: async (id) => catalog[id] ?? null },
    enrollments: {
      exists: async (userId, courseId) => saved.some((e) => e.userId === userId && e.courseId === courseId),
      save: async (enrollment) => {
        saved.push(enrollment);
      },
    },
    clock: () => '2026-01-01T00:00:00.000Z',
  };
  return { saved, deps };
}

const tests = {
  'enrolls a learner in a published course': async () => {
    const { saved, deps } = fakes();
    assert.deepEqual(await createEnrollmentService(deps).enroll('u1', 'java'), { status: 'enrolled' });
    assert.deepEqual(saved, [{ userId: 'u1', courseId: 'java', enrolledAt: '2026-01-01T00:00:00.000Z' }]);
  },
  'rejects a draft course': async () => {
    const { deps } = fakes();
    await assert.rejects(createEnrollmentService(deps).enroll('u1', 'rust'), /not open for enrollment/);
  },
  'does not enroll twice': async () => {
    const { saved, deps } = fakes();
    const service = createEnrollmentService(deps);
    await service.enroll('u1', 'java');
    assert.deepEqual(await service.enroll('u1', 'java'), { status: 'already-enrolled' });
    assert.equal(saved.length, 1);
  },
};

async function run() {
  let passed = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try {
      await fn();
      passed += 1;
      console.log(\`ok - \${name}\`);
    } catch (err) {
      console.log(\`not ok - \${name}: \${err.message}\`);
    }
  }
  console.log(\`\${passed}/\${Object.keys(tests).length} passed without HTTP or a database\`);
}
run();`,
      output: `ok - enrolls a learner in a published course
ok - rejects a draft course
ok - does not enroll twice
3/3 passed without HTTP or a database`,
      runnable: true,
      steps: [
        'Run with `node enrollment-service.test.js`; it uses only Node built-ins.',
        'The service receives its repositories and clock as arguments, so the tests pass simple fakes instead of starting a server or connecting to MongoDB.',
        'The fixed clock makes enrolledAt deterministic; in production the same factory receives the real repositories and `() => new Date().toISOString()`.',
      ],
    },
    {
      title: 'Layers in Spring Boot with a transactional service',
      level: 'advanced',
      language: 'java',
      filename: 'EnrollmentController.java',
      code: `@RestController
@RequestMapping("/api/v1/enrollments")
class EnrollmentController {

  private final EnrollmentService service;

  EnrollmentController(EnrollmentService service) {
    this.service = service;
  }

  @PostMapping
  ResponseEntity<EnrollmentDto> enroll(@Valid @RequestBody EnrollRequest body, Principal user) {
    EnrollmentDto dto = service.enroll(user.getName(), body.courseId());
    return ResponseEntity.status(HttpStatus.CREATED).body(dto);
  }
}

@Service
class EnrollmentService {

  private final CourseRepository courses;
  private final EnrollmentRepository enrollments;
  private final Clock clock;

  EnrollmentService(CourseRepository courses, EnrollmentRepository enrollments, Clock clock) {
    this.courses = courses;
    this.enrollments = enrollments;
    this.clock = clock;
  }

  @Transactional
  EnrollmentDto enroll(String userId, String courseId) {
    Course course = courses.findById(courseId)
        .filter(Course::isPublished)
        .orElseThrow(() -> new CourseNotOpenException(courseId));
    Enrollment enrollment = enrollments.findByUserIdAndCourseId(userId, courseId)
        .orElseGet(() -> enrollments.save(new Enrollment(userId, course, Instant.now(clock))));
    return EnrollmentDto.from(enrollment);
  }
}

interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
  Optional<Enrollment> findByUserIdAndCourseId(String userId, String courseId);
}

record EnrollRequest(@NotBlank String courseId) {}

record EnrollmentDto(String courseId, Instant enrolledAt) {
  static EnrollmentDto from(Enrollment e) {
    return new EnrollmentDto(e.getCourse().getId(), e.getEnrolledAt());
  }
}`,
      output: `POST /api/v1/enrollments {"courseId":"java"}
201 {"courseId":"java","enrolledAt":"2026-01-01T00:00:00Z"}

POST /api/v1/enrollments {"courseId":"rust"}   (draft course)
CourseNotOpenException -> mapped to 409 by the global exception handler`,
      steps: [
        'Place the classes in controller, service and repository packages of a Spring Boot 3 application with Spring Data JPA; the output is illustrative and the 409 mapping comes from a @RestControllerAdvice you define.',
        'Constructor injection makes dependencies explicit and final, and injecting a Clock lets tests fix the time exactly as the Node fake did.',
        '@Transactional belongs on the service method, because the use case, not the controller or repository, defines what must commit or roll back together.',
      ],
    },
  ],
  lineByLine: [
    { code: 'router.post(\'/\', async (req, res) => res.status(201).json(toUserDto(...)))', note: 'The controller only translates between HTTP and the service.' },
    { code: 'createEnrollmentService({ courses, enrollments, clock })', note: 'Dependencies are injected, so tests can pass fakes.' },
    { code: '@Transactional EnrollmentDto enroll(...)', note: 'The service defines the transaction boundary.' },
  ],
  realWorld: [
    'The planned TUC backend follows routes, controllers, services and repositories, so the same progress service can serve the REST API and the localStorage migration endpoint.',
  ],
  mistakes: [
    { mistake: 'Putting database queries in controllers.', fix: 'Move persistence to repositories and rules to services.' },
    { mistake: 'Returning entities directly from endpoints.', fix: 'Map entities to response DTOs.' },
    { mistake: 'Services that read req and res objects.', fix: 'Pass plain values into services.' },
  ],
  bestPractices: [
    'Keep HTTP types out of services.',
    'Return DTOs, never raw entities.',
    'Inject dependencies so layers can be tested alone.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the responsibilities of the controller, service and repository layers?', answer: 'Controllers handle HTTP parsing, validation and status codes; services hold business rules and transactions; repositories encapsulate queries and persistence details behind simple methods.' },
    { level: 'beginner', question: 'Why use DTOs instead of returning entities from a layered backend?', answer: 'DTOs decide exactly which fields cross the API boundary, which prevents leaking secrets or internal fields, avoids lazy-loading surprises, and lets the database schema evolve independently of the API.' },
    { level: 'intermediate', question: 'Which way should dependencies point in a layered backend?', answer: 'Downward: controllers depend on services and services on repository abstractions, while lower layers never import controllers, request objects or other HTTP types.' },
    { level: 'intermediate', question: 'Where should transactions be defined in a layered application and why?', answer: 'On service methods, because a business use case decides which writes must succeed or fail together; controllers are too high and single repository calls are too narrow.' },
    { level: 'advanced', question: 'How does dependency injection make layers testable in Express and Spring?', answer: 'Factories or constructors receive repositories and clocks as parameters, so tests pass fakes or mocks and exercise business rules without starting a server or a database.' },
    { level: 'scenario', question: 'A controller has grown to 400 lines with queries, validation and email sending. How do you refactor it?', answer: 'Extract persistence into a repository, move rules and orchestration into a service, push email into a notification component, and add service-level tests before and after each step.' },
    { level: 'production', question: 'What problems can strict layering cause in production code bases?', answer: 'Pass-through services that add no logic, duplicated mapping code and slower feature work; keep layers thin where there are no rules, but never let HTTP or SQL leak across them.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Layers', task: 'Split a single-file Express API into controller, service and repository modules.', expected: 'Each file has one responsibility.' },
    { level: 'intermediate', title: 'DTO', task: 'Add response DTOs so internal fields never leave the API.', expected: 'Responses contain only documented fields.' },
    { level: 'advanced', title: 'Test', task: 'Test a service with fake repositories and a fixed clock.', expected: 'Tests run without a database.' },
  ],
  quiz: [
    { question: 'Which layer should enforce business rules?', options: ['Controller', 'Service', 'Repository'], answer: 1, explanation: 'Services own the business rules of a use case.' },
    { question: 'What should endpoints return?', options: ['Entities', 'DTOs', 'Raw query results'], answer: 1, explanation: 'DTOs control which fields leave the API.' },
    { question: 'Where does @Transactional usually belong?', options: ['Controller', 'Service method', 'Entity'], answer: 1, explanation: 'The use case defines the transaction boundary.' },
  ],
  diagrams: [],
};
