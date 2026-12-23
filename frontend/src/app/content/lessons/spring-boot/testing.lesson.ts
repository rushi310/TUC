import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'testing',
  title: 'Spring Boot Testing',
  level: 'advanced',
  minutes: 24,
  summary: 'Testing Spring Boot applications: JUnit 5 fundamentals, Mockito for isolating dependencies, fast service tests, controller tests with @WebMvcTest, repository tests with @DataJpaTest, full @SpringBootTest integration tests and Testcontainers for real databases.',

  definition: [
    'Spring Boot testing combines plain unit tests (no Spring), test slices that load one layer, and full-context integration tests, all through `spring-boot-starter-test` (JUnit Jupiter, AssertJ, Mockito, MockMvc, JsonPath).',
  ],
  why: [
    'Tests let you change code with confidence; the right mix keeps the suite fast while still catching wiring, SQL and serialisation bugs.',
  ],
  internals: [
    'JUnit 5: `@Test`, `@BeforeEach`, `@ParameterizedTest`, `assertThrows`; AssertJ adds fluent `assertThat`.',
    'Mockito: `mock`, `when(...).thenReturn`, `verify`; `@MockitoBean` (Boot 3.4+) replaces a bean in the Spring context.',
    'Slices: `@WebMvcTest` loads MVC components only; `@DataJpaTest` loads JPA with a rolled-back transaction per test.',
    '`@SpringBootTest(webEnvironment = RANDOM_PORT)` starts the whole app; `@ServiceConnection` with a Testcontainers container wires the datasource automatically.',
  ],
  syntax: [
    {
      title: 'A minimal JUnit 5 test',
      level: 'beginner',
      language: 'java',
      code: `@Test
void addsVat() { assertThat(Prices.withVat(100)).isEqualTo(118); }`,
    },
  ],
  examples: [
    {
      title: 'Unit-testing a service with Mockito',
      level: 'beginner',
      language: 'java',
      filename: 'EnrolmentServiceTest.java',
      code: `import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.Optional;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EnrolmentServiceTest {
    @Mock StudentRepository students;
    @Mock EnrolmentRepository enrolments;
    @InjectMocks EnrolmentService service;

    @Test
    void rejectsSeventhCourse() {
        when(students.findById(7L)).thenReturn(Optional.of(new Student("2026-CS-014", "Asha", "a@x.test")));
        when(enrolments.countByStudentId(7L)).thenReturn(6L);

        assertThatThrownBy(() -> service.enrol(7L, 99L))
            .isInstanceOf(BusinessConflict.class)
            .hasMessageContaining("six courses");
        verify(enrolments, never()).save(any());
    }

    @Test
    void enrolsWhenBelowLimit() {
        when(students.findById(7L)).thenReturn(Optional.of(new Student("2026-CS-014", "Asha", "a@x.test")));
        when(enrolments.countByStudentId(7L)).thenReturn(2L);
        service.enrol(7L, 99L);
        verify(enrolments).save(any(Enrolment.class));
    }
}`,
      output: `EnrolmentServiceTest > rejectsSeventhCourse() PASSED
EnrolmentServiceTest > enrolsWhenBelowLimit() PASSED
Tests run: 2, Failures: 0 (0.3 s, no Spring context)`,
      steps: [
        'No Spring context starts, so these tests run in milliseconds.',
        '`@InjectMocks` builds the service with the mocks through its constructor.',
        '`verify(..., never()).save` is the behaviour under test: nothing is stored when the rule fails.',
      ],
    },
    {
      title: 'Repository test with Testcontainers',
      level: 'intermediate',
      language: 'java',
      filename: 'StudentRepositoryTest.java',
      code: `import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.*;
import static org.assertj.core.api.Assertions.*;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers
class StudentRepositoryTest {
    @Container @ServiceConnection
    static MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.4");

    @Autowired StudentRepository students;

    @Test
    void emailIsUnique() {
        students.saveAndFlush(new Student("2026-CS-001", "Asha", "asha@example.test"));
        assertThatThrownBy(() -> students.saveAndFlush(new Student("2026-CS-002", "Asha R", "asha@example.test")))
            .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void findsByDepartmentPrefix() {
        students.saveAndFlush(new Student("2026-CS-003", "Ravi", "ravi@example.test"));
        assertThat(students.findByRollNumberStartingWith("2026-CS")).extracting(Student::getName).contains("Ravi");
    }
}`,
      output: `Creating container for image: mysql:8.4 ... Container started in 9.8s
Flyway: Successfully applied 3 migrations
StudentRepositoryTest > emailIsUnique() PASSED
StudentRepositoryTest > findsByDepartmentPrefix() PASSED`,
      steps: [
        '`@ServiceConnection` points the datasource at the container; no URL properties are needed.',
        'The test proves the real MySQL unique index works, which H2 might model differently.',
        'Each test runs in a transaction that is rolled back, so tests do not affect each other. Docker must be running.',
      ],
    },
    {
      title: 'Full integration test',
      level: 'advanced',
      language: 'java',
      filename: 'StudentApiIT.java',
      code: `import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.*;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.*;
import java.util.Map;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class StudentApiIT {
    @Container @ServiceConnection
    static MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.4");

    @Autowired TestRestTemplate http;

    @Test
    void createThenReadThenDuplicate() {
        var body = Map.of("rollNumber", "2026-ME-010", "name", "Kiran", "email", "kiran@example.test");

        ResponseEntity<Map> created = http.postForEntity("/api/v1/students", body, Map.class);
        assertThat(created.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        ResponseEntity<Map> read = http.getForEntity(created.getHeaders().getLocation(), Map.class);
        assertThat(read.getBody()).containsEntry("email", "kiran@example.test");

        ResponseEntity<Map> dup = http.postForEntity("/api/v1/students", body, Map.class);
        assertThat(dup.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    }
}`,
      output: `Tomcat started on port 54317
StudentApiIT > createThenReadThenDuplicate() PASSED`,
      steps: [
        'The whole stack runs: HTTP, filters, validation, service, JPA, MySQL and the exception handler.',
        '`RANDOM_PORT` avoids port clashes in CI; `TestRestTemplate` already knows the base URL.',
        'These tests are slower, so keep them for the key journeys and use slices for detail.',
      ],
    },
  ],
  lineByLine: [
    { code: '@SpringBootTest for every test class', note: 'Slow suite; most tests need no Spring at all.' },
    { code: 'Thread.sleep(2000) to wait for async work', note: 'Flaky; use Awaitility with a timeout.' },
  ],
  realWorld: [
    'A team runs 600 unit tests in 10 seconds, 80 slice tests in a minute and 15 Testcontainers integration tests in CI on every pull request.',
  ],
  mistakes: [
    { mistake: 'Testing with H2 while production uses MySQL.', fix: 'Dialect and constraint differences slip through.' },
    { mistake: 'Mocking the class under test.', fix: 'You test the mock, not the code.' },
  ],
  bestPractices: [
    'Test business rules with plain unit tests first; they are the fastest.',
    'Use Testcontainers with the real database instead of H2 for repository tests.',
    'Assert behaviour and outputs, not internal calls, unless the call is the behaviour.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a unit test, a slice test and `@SpringBootTest`?', answer: 'A unit test runs plain Java with mocks and no Spring; a slice such as `@WebMvcTest` or `@DataJpaTest` loads one layer of the context; `@SpringBootTest` loads the whole application context, optionally with a real server.' },
    { level: 'beginner', question: 'What does Mockito do in Spring Boot tests?', answer: 'It creates mocks of dependencies so a class can be tested in isolation: you stub return values with `when`, and check interactions with `verify`. `@MockitoBean` places such a mock into the Spring context.' },
    { level: 'intermediate', question: 'What does `@WebMvcTest` load and when do you use it?', answer: 'Controllers, advice, filters, converters and MockMvc, but no services or repositories (they are mocked). Use it to test request mapping, validation, status codes and JSON.' },
    { level: 'intermediate', question: 'Why use Testcontainers instead of an in-memory database?', answer: 'It runs the same database engine and version as production, so SQL dialect, constraints, migrations and native queries are tested realistically, and `@ServiceConnection` makes setup simple.' },
    { level: 'advanced', question: 'How does `@DataJpaTest` isolate tests from each other?', answer: 'Each test method runs in a transaction that is rolled back at the end, so data from one test does not leak into the next (unless the code commits separately).' },
    { level: 'scenario', question: 'A test passes locally but fails randomly in CI. How do you investigate?', answer: 'Look for order dependence and shared state, time zones and clocks, async waits with sleeps, random ports or data, and parallel execution; reproduce with the CI seed and order, then remove the shared state or use Awaitility.' },
    { level: 'production', question: 'The full test suite takes 25 minutes and developers skip it. How do you speed it up?', answer: 'Move rule tests to plain unit tests, use slices instead of full contexts, reuse contexts by keeping configuration identical, reuse containers, run tests in parallel and keep only key journeys as full integration tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Unit', task: 'Write Mockito tests for every rule in the enrolment service.', expected: 'They run without Spring in under a second.' },
    { level: 'intermediate', title: 'Slice', task: 'Write @WebMvcTest tests for validation and error statuses.', expected: 'Each status code is asserted.' },
    { level: 'advanced', title: 'Integration', task: 'Write a Testcontainers @SpringBootTest for the create-read-duplicate journey.', expected: 'It passes against real MySQL.' },
  ],
  quiz: [
    { question: 'Which annotation loads only the MVC layer?', options: ['@SpringBootTest', '@WebMvcTest', '@DataJpaTest'], answer: 1, explanation: '`@WebMvcTest` loads only the web layer, such as controllers, filters and advice, so tests start fast.' },
    { question: 'What does @ServiceConnection do?', options: ['Starts Docker', 'Wires the datasource to the container', 'Mocks the database'], answer: 1, explanation: 'Boot reads the container\'s connection details.' },
    { question: 'Which test type should cover most business rules?', options: ['Full integration tests', 'Plain unit tests', 'Manual tests'], answer: 1, explanation: 'They are fast and focused.' },
  ],
  diagrams: [],
};
