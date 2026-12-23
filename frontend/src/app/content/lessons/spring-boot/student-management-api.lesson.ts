import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'student-management-api',
  title: 'Project: Student Management REST API',
  level: 'intermediate',
  minutes: 40,
  summary: 'A complete project that builds a Student Management REST API with Spring Boot, MySQL, Flyway, DTOs, validation and global error handling, plus tests and a clear definition of done.',

  definition: [
    'The project is a layered CRUD service for students and their course enrolments: controller, service, repository, entity, DTOs, migrations and an exception handler.',
  ],
  why: [
    'It brings together every previous lesson in one realistic codebase that you can run, test and show in an interview.',
  ],
  internals: [
    'Layers: `StudentController` (HTTP) → `StudentService` (rules, transactions) → `StudentRepository` (Spring Data JPA) → MySQL schema managed by Flyway.',
    'Rules: email is unique (unique index plus 409), roll number format `YYYY-DEPT-NNN`, a student cannot enrol in more than six courses.',
    'Tests: unit tests for the service rules, `@WebMvcTest` for status codes and JSON, `@DataJpaTest` with Testcontainers MySQL for queries.',
  ],
  syntax: [
    {
      title: 'Endpoints',
      level: 'beginner',
      language: 'text',
      code: `GET    /api/v1/students?page=0&size=20     list (paged)
GET    /api/v1/students/{id}               read
POST   /api/v1/students                    create  -> 201 + Location
PUT    /api/v1/students/{id}               update
DELETE /api/v1/students/{id}               delete  -> 204
POST   /api/v1/students/{id}/enrolments    enrol in a course`,
    },
  ],
  examples: [
    {
      title: 'Schema and entity',
      level: 'beginner',
      language: 'java',
      filename: 'Student.java',
      code: `-- src/main/resources/db/migration/V1__students.sql
-- create table students (
--   id bigint auto_increment primary key,
--   roll_number varchar(20) not null unique,
--   name varchar(100) not null,
--   email varchar(254) not null,
--   created_at timestamp(6) not null,
--   constraint students_email_uk unique (email)
-- );

package com.example.students.student;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "students")
public class Student {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "roll_number", nullable = false, unique = true) private String rollNumber;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private String email;
    @Column(name = "created_at", nullable = false) private Instant createdAt = Instant.now();

    protected Student() { }
    public Student(String rollNumber, String name, String email) {
        this.rollNumber = rollNumber; this.name = name; this.email = email.toLowerCase();
    }
    public Long getId() { return id; }
    public String getRollNumber() { return rollNumber; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public void rename(String name) { this.name = name; }
}`,
      output: `$ ./mvnw spring-boot:run
Migrating schema \`students_db\` to version "1 - students"
Started StudentsApplication in 2.1 seconds`,
      steps: [
        'Flyway creates the table; `ddl-auto=validate` checks that the entity matches it.',
        'The email is stored in lower case so the unique index also catches case variants.',
        'Only intention-revealing methods such as `rename` change state; there are no blind setters.',
      ],
    },
    {
      title: 'DTOs, service and controller',
      level: 'intermediate',
      language: 'java',
      filename: 'StudentService.java',
      code: `// --- StudentDtos.java
record CreateStudent(@NotBlank @Pattern(regexp = "\\\\d{4}-[A-Z]{2,4}-\\\\d{3}") String rollNumber,
                     @NotBlank @Size(max = 100) String name,
                     @NotBlank @Email String email) { }
record StudentResponse(long id, String rollNumber, String name, String email) {
    static StudentResponse of(Student s) { return new StudentResponse(s.getId(), s.getRollNumber(), s.getName(), s.getEmail()); }
}

// --- StudentService.java
@Service
class StudentService {
    private final StudentRepository students;
    StudentService(StudentRepository students) { this.students = students; }

    @Transactional
    public StudentResponse create(CreateStudent cmd) {
        if (students.existsByEmail(cmd.email().toLowerCase()))
            throw new BusinessConflict("EMAIL_TAKEN", "Email is already registered");
        try {
            return StudentResponse.of(students.saveAndFlush(new Student(cmd.rollNumber(), cmd.name(), cmd.email())));
        } catch (DataIntegrityViolationException race) {
            throw new BusinessConflict("DUPLICATE_STUDENT", "Email or roll number is already registered");
        }
    }

    @Transactional(readOnly = true)
    public StudentResponse get(long id) {
        return students.findById(id).map(StudentResponse::of)
            .orElseThrow(() -> new ResourceNotFound("Student", id));
    }
}

// --- StudentController.java
@RestController @RequestMapping("/api/v1/students")
class StudentController {
    private final StudentService service;
    StudentController(StudentService service) { this.service = service; }

    @PostMapping
    ResponseEntity<StudentResponse> create(@Valid @RequestBody CreateStudent body) {
        StudentResponse s = service.create(body);
        return ResponseEntity.created(URI.create("/api/v1/students/" + s.id())).body(s);
    }

    @GetMapping("/{id}") StudentResponse get(@PathVariable long id) { return service.get(id); }
}`,
      output: `POST {"rollNumber":"2026-CS-014","name":"Asha Rao","email":"Asha@Example.test"}
201 {"id":1,"rollNumber":"2026-CS-014","name":"Asha Rao","email":"asha@example.test"}
POST the same email again
409 {"title":"Conflict","status":409,"detail":"Email is already registered","code":"EMAIL_TAKEN",...}
POST {"rollNumber":"CS14","name":"","email":"x"}
400/422 with field errors for rollNumber, name and email
GET /api/v1/students/999
404 {"detail":"Student 999 was not found","code":"NOT_FOUND",...}`,
      steps: [
        'Imports are omitted for space; they are the same as in the validation and exception-handling lessons.',
        '`saveAndFlush` forces the insert inside the try block so a race on the unique index becomes a 409, not a 500.',
        '`ResourceNotFound` and `BusinessConflict` are mapped by the global handler from the exception-handling lesson.',
      ],
    },
    {
      title: 'Tests that prove the rules',
      level: 'advanced',
      language: 'java',
      filename: 'StudentControllerTest.java',
      code: `import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(StudentController.class)
class StudentControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean StudentService service;

    @Test
    void createReturns201WithLocation() throws Exception {
        when(service.create(any())).thenReturn(new StudentResponse(1, "2026-CS-014", "Asha Rao", "asha@example.test"));
        mvc.perform(post("/api/v1/students").contentType(MediaType.APPLICATION_JSON)
                .content("{\\"rollNumber\\":\\"2026-CS-014\\",\\"name\\":\\"Asha Rao\\",\\"email\\":\\"asha@example.test\\"}"))
           .andExpect(status().isCreated())
           .andExpect(header().string("Location", "/api/v1/students/1"))
           .andExpect(jsonPath("$.email").value("asha@example.test"));
    }

    @Test
    void invalidRollNumberIsRejected() throws Exception {
        mvc.perform(post("/api/v1/students").contentType(MediaType.APPLICATION_JSON)
                .content("{\\"rollNumber\\":\\"CS14\\",\\"name\\":\\"Asha\\",\\"email\\":\\"asha@example.test\\"}"))
           .andExpect(status().is4xxClientError());
    }
}`,
      output: `StudentControllerTest > createReturns201WithLocation() PASSED
StudentControllerTest > invalidRollNumberIsRejected() PASSED`,
      steps: [
        '`@WebMvcTest` starts only the web layer; the service is a Mockito bean (`@MockitoBean` replaces the deprecated `@MockBean` in Boot 3.4+).',
        'The tests pin down the contract: status, header and JSON.',
        'Add a `@DataJpaTest` with Testcontainers MySQL for the unique index race, and a service unit test for the six-course limit.',
      ],
    },
  ],
  lineByLine: [
    { code: 'GET /api/v1/students returning List<Student>', note: 'Unpaged and exposes the entity. Return Page of StudentResponse.' },
    { code: 'catch (Exception e) in the controller', note: 'Error mapping belongs in the global handler.' },
  ],
  realWorld: [
    'This is the shape of most internal business services: a resource, a few rules and a database.',
  ],
  mistakes: [
    { mistake: 'Trusting `existsByEmail` alone for uniqueness.', fix: 'Keep the unique index and handle its violation.' },
    { mistake: 'Skipping migrations and using `ddl-auto=update`.', fix: 'The schema drifts between machines.' },
  ],
  bestPractices: [
    'Start with the API contract (endpoints, DTOs, error codes), then implement layer by layer.',
    'Commit the migrations with the code that needs them.',
    'Write one test per rule before calling the feature done.',
  ],
  interview: [
    { level: 'beginner', question: 'Walk through the layers of your Student Management API.', answer: 'The controller maps HTTP to DTOs and status codes, the service applies rules and transactions, the repository uses Spring Data JPA, Flyway manages the MySQL schema, and a global advice maps domain exceptions to problem details.' },
    { level: 'beginner', question: 'How did you make sure two students cannot share an email?', answer: 'The service checks first for a friendly error, a unique index enforces it, emails are normalised to lower case, and a constraint violation on insert is translated to 409.' },
    { level: 'intermediate', question: 'Which tests did you write and why those?', answer: 'Unit tests for business rules, `@WebMvcTest` for the HTTP contract and validation, and `@DataJpaTest` with Testcontainers for queries and constraints, because each layer can fail in different ways.' },
    { level: 'intermediate', question: 'Why did you use DTOs instead of returning the `Student` entity?', answer: 'To control the JSON contract, keep internal fields private, prevent over-posting and decouple the API from schema changes.' },
    { level: 'advanced', question: 'How would you add enrolments with a maximum of six courses?', answer: 'An `Enrolment` entity linking student and course with a unique pair, a service method that counts current enrolments inside a transaction and rejects the seventh, and ideally a pessimistic lock or version check to prevent races.' },
    { level: 'scenario', question: 'The registrar\'s office wants to import 5,000 students from a CSV file. How would you extend the API?', answer: 'Add an asynchronous import endpoint that validates each row, reports per-row errors, saves in batches inside transactions, avoids one HTTP call per student and returns a job id whose status can be polled.' },
    { level: 'production', question: 'What would you change before deploying this project for a real college?', answer: 'Authentication and role-based authorisation, pagination and search, audit fields, rate limiting, secrets from the environment, Actuator health checks, structured logging, backups and a CI pipeline running the tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build it', task: 'Implement all six endpoints with DTOs, validation and global errors.', expected: 'Every endpoint returns the documented status codes.' },
    { level: 'intermediate', title: 'Prove it', task: 'Write unit, web and repository tests covering each rule.', expected: 'All tests pass in CI with Testcontainers.' },
    { level: 'advanced', title: 'Extend it', task: 'Add enrolments with the six-course limit.', expected: 'The seventh enrolment returns 409.' },
  ],
  quiz: [
    { question: 'Where is "email must be unique" finally guaranteed?', options: ['In the controller', 'By a unique index', 'In the DTO'], answer: 1, explanation: 'Only the database prevents concurrent duplicates.' },
    { question: 'What does @WebMvcTest load?', options: ['The whole application', 'Only the web layer for the chosen controller', 'Only repositories'], answer: 1, explanation: '`@WebMvcTest` is a test slice that loads only the MVC layer for the chosen controller, not services or repositories.' },
    { question: 'Why call saveAndFlush in create?', options: ['It is faster', 'To surface constraint violations inside the try block', 'It skips validation'], answer: 1, explanation: 'The insert happens immediately.' },
  ],
  diagrams: [],
};
