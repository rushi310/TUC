import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'spring-boot-interview-questions',
  title: 'Spring Boot Interview Questions',
  level: 'advanced',
  minutes: 120,
  summary: 'Spring Boot interview question bank from beginner to production level: IoC and dependency injection, bean scopes and lifecycle, auto-configuration and starters, REST controllers and validation, Spring Data JPA, transactions and proxies, exception handling, Spring Security with JWT, testing and production readiness.',

  definition: [
    'This bank collects the Spring Boot questions asked for Java back-end and full-stack roles, from how dependency injection works to transactional pitfalls, JPA performance, stateless JWT security, testing slices and running services in production with Actuator.',
  ],
  why: [
    'Spring Boot is the default Java framework for REST APIs in Indian companies; interviewers move quickly from annotations to how they work underneath, such as proxies, auto-configuration conditions and the security filter chain, to see who can debug real problems.',
  ],
  internals: [
    'Core container: the ApplicationContext creates and wires beans; constructor injection is preferred; scopes include singleton (default), prototype, request and session; lifecycle hooks include @PostConstruct and @PreDestroy; @Configuration classes define beans with @Bean methods.',
    'Boot features: starters bring tested dependency sets; auto-configuration creates beans conditionally (@ConditionalOnClass, @ConditionalOnMissingBean) and backs off when you define your own; externalised configuration uses application.yml, profiles and @ConfigurationProperties.',
    'Data, web and security: Spring Data JPA repositories, entity relationships, lazy loading and N+1 queries; @Transactional works through proxies; @RestControllerAdvice centralises errors; Spring Security builds a filter chain where a JWT filter authenticates stateless requests.',
  ],
  syntax: [
    {
      title: 'Request path through a Spring Boot REST API',
      level: 'intermediate',
      language: 'text',
      code: `HTTP request
  -> Servlet filters (Spring Security filter chain: CORS, JWT authentication, authorization)
  -> DispatcherServlet
  -> HandlerMapping finds @RestController method
  -> Argument resolution + @Valid bean validation  (fails -> MethodArgumentNotValidException)
  -> Controller -> @Service (transactional proxy) -> Repository -> database
  -> Return value converted to JSON by Jackson
  -> Exceptions anywhere after DispatcherServlet -> @RestControllerAdvice -> error JSON (e.g. RFC 9457 ProblemDetail)`,
    },
  ],
  examples: [
    {
      title: 'Validated REST endpoint with central error handling',
      level: 'beginner',
      language: 'java',
      filename: 'CourseController.java',
      code: `// Spring Boot 3.5 (illustrative): spring-boot-starter-web + spring-boot-starter-validation
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import java.net.URI;
import java.util.Map;
import java.util.stream.Collectors;

record CreateCourseRequest(@NotBlank String title, @Min(0) int fee) {}
record CourseResponse(Long id, String title, int fee) {}

@RestController
@RequestMapping("/api/v1/courses")
class CourseController {
    private final CourseService service;               // constructor injection, no @Autowired needed

    CourseController(CourseService service) { this.service = service; }

    @PostMapping
    ResponseEntity<CourseResponse> create(@Valid @RequestBody CreateCourseRequest request) {
        CourseResponse saved = service.create(request);
        return ResponseEntity.created(URI.create("/api/v1/courses/" + saved.id())).body(saved);
    }

    @GetMapping("/{id}")
    CourseResponse get(@PathVariable Long id) { return service.findById(id); } // throws CourseNotFoundException
}

class CourseNotFoundException extends RuntimeException {
    CourseNotFoundException(Long id) { super("Course " + id + " not found"); }
}

@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(CourseNotFoundException.class)
    ProblemDetail notFound(CourseNotFoundException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalid(MethodArgumentNotValidException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Validation failed");
        Map<String, String> errors = ex.getBindingResult().getFieldErrors().stream()
            .collect(Collectors.toMap(e -> e.getField(), e -> e.getDefaultMessage(), (a, b) -> a));
        problem.setProperty("errors", errors);
        return problem;
    }
}`,
      output: `Responses (illustrative):
POST /api/v1/courses {"title":"Spring Boot","fee":30000}
  -> 201 Created, Location: /api/v1/courses/1, {"id":1,"title":"Spring Boot","fee":30000}
POST /api/v1/courses {"title":"","fee":-5}
  -> 400 {"title":"Bad Request","status":400,"detail":"Validation failed",
          "errors":{"title":"must not be blank","fee":"must be greater than or equal to 0"}}
GET /api/v1/courses/99
  -> 404 {"title":"Not Found","status":404,"detail":"Course 99 not found"}`,
      steps: [
        'Illustrative; place in a Spring Boot 3.5 project from start.spring.io with the Web and Validation starters, and add a CourseService bean.',
        '@Valid triggers bean validation before the controller body runs, and the advice turns failures into consistent ProblemDetail JSON instead of stack traces.',
        'Returning 201 with a Location header follows REST conventions, and the records keep request and response DTOs separate from JPA entities.',
      ],
    },
    {
      title: 'Why @Transactional is ignored on self-invocation',
      level: 'intermediate',
      language: 'java',
      filename: 'ProxyPitfall.java',
      code: `import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.List;

// How Spring applies @Transactional: callers get a proxy that wraps each call.
// A call from inside the object (this.method()) skips the proxy, so no transaction starts.
public class ProxyPitfall {
    interface EnrolmentService {
        void enrol(String student);       // imagine @Transactional on this one only
        void enrolBatch(List<String> students);
    }

    static class EnrolmentServiceImpl implements EnrolmentService {
        final List<String> log;
        EnrolmentServiceImpl(List<String> log) { this.log = log; }
        public void enrol(String student) { log.add("  insert enrolment for " + student); }
        public void enrolBatch(List<String> students) {
            for (String s : students) this.enrol(s);   // self-invocation: bypasses the proxy
        }
    }

    public static void main(String[] args) {
        List<String> log = new ArrayList<>();
        EnrolmentService target = new EnrolmentServiceImpl(log);

        InvocationHandler tx = (proxy, method, methodArgs) -> {
            boolean transactional = method.getName().equals("enrol");
            if (transactional) log.add("BEGIN transaction (" + method.getName() + ")");
            Object result = method.invoke(target, methodArgs);
            if (transactional) log.add("COMMIT");
            return result;
        };
        EnrolmentService proxy = (EnrolmentService) Proxy.newProxyInstance(
            EnrolmentService.class.getClassLoader(), new Class<?>[] {EnrolmentService.class}, tx);

        log.add("-- controller calls proxy.enrol directly");
        proxy.enrol("Asha");
        log.add("-- controller calls proxy.enrolBatch (enrol is called via this)");
        proxy.enrolBatch(List.of("Rohan", "Meera"));
        log.forEach(System.out::println);
        System.out.println("proxy class is a JDK proxy: " + Proxy.isProxyClass(proxy.getClass()));
    }
}`,
      output: `-- controller calls proxy.enrol directly
BEGIN transaction (enrol)
  insert enrolment for Asha
COMMIT
-- controller calls proxy.enrolBatch (enrol is called via this)
  insert enrolment for Rohan
  insert enrolment for Meera
proxy class is a JDK proxy: true`,
      runnable: true,
      steps: [
        'Save as ProxyPitfall.java, then run javac ProxyPitfall.java and java ProxyPitfall (Java 21). Plain JDK, no Spring needed.',
        'Spring wraps beans that use @Transactional in a proxy (JDK or CGLIB); only calls that go through the proxy start a transaction.',
        'enrolBatch calls this.enrol, which reaches the real object directly, so no BEGIN and COMMIT appear; fix it by annotating the outer method, moving enrol to another bean, or using TransactionTemplate.',
      ],
    },
    {
      title: 'Stateless JWT security configuration',
      level: 'advanced',
      language: 'java',
      filename: 'SecurityConfig.java',
      code: `// Spring Boot 3.5 / Spring Security 6.5 (illustrative): stateless API secured by a JWT filter
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableMethodSecurity                       // enables @PreAuthorize on service methods
class SecurityConfig {
    private final JwtAuthenticationFilter jwtFilter; // validates "Authorization: Bearer <token>" and sets the SecurityContext

    SecurityConfig(JwtAuthenticationFilter jwtFilter) { this.jwtFilter = jwtFilter; }

    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable())   // no cookie-based session auth on these endpoints
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/login", "/api/v1/auth/register").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/courses/**").permitAll()
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder(); // bcrypt by default, upgradeable later
    }
}

// In a service: object-level checks so users cannot read others' data by changing an id
// @PreAuthorize("hasRole('ADMIN') or #userId == authentication.name")
// public List<NoteResponse> notesFor(String userId) { ... }`,
      output: `Behaviour (illustrative):
GET  /api/v1/courses               no token        -> 200
GET  /api/v1/progress              no token        -> 401
GET  /api/v1/progress              valid token     -> 200
GET  /api/v1/admin/users           student token   -> 403
POST /api/v1/auth/login            correct password -> 200 with a signed access token`,
      steps: [
        'Illustrative; requires spring-boot-starter-security and a JwtAuthenticationFilter that verifies signature, expiry, issuer and audience before setting the authentication.',
        'STATELESS means no HTTP session; every request carries its own token, and CSRF protection is disabled only because these endpoints do not use cookie authentication.',
        'Role rules protect URLs, but ownership checks such as the commented @PreAuthorize are still needed so a user cannot fetch another user\'s data by changing an id.',
      ],
    },
  ],
  lineByLine: [
    { code: '@ConfigurationProperties(prefix = "app.jwt") record JwtProperties(String issuer, Duration ttl) {}', note: 'type-safe, immutable configuration bound from application.yml' },
    { code: '@Transactional(readOnly = true)', note: 'a read-only transaction that lets Hibernate skip dirty checking' },
    { code: '@Query("select c from Course c join fetch c.modules where c.id = :id")', note: 'fetches the association in one query to avoid N+1' },
  ],
  realWorld: [
    'At TUC, Spring Boot is the back-end framework of the Java full-stack path; these questions cover the second technical round for Java developer roles and connect to the JDBC, Hibernate and Spring Security modules.',
  ],
  mistakes: [
    { mistake: 'Using field injection with @Autowired on private fields', fix: 'Use constructor injection so dependencies are explicit, final and easy to mock in tests.' },
    { mistake: 'Returning JPA entities directly from controllers', fix: 'Map to response DTOs to avoid lazy-loading errors, infinite JSON recursion and leaking internal fields.' },
    { mistake: 'Calling a @Transactional method from the same class and expecting a transaction', fix: 'Put the annotation on the public entry method or move the method to another bean so the call goes through the proxy.' },
  ],
  bestPractices: [
    'Prefer constructor injection and immutable configuration properties.',
    'Explain annotations by the mechanism behind them, such as proxies or conditions.',
    'Mention testing and monitoring for every production answer.',
  ],
  interview: [
    { level: 'beginner', question: 'What is dependency injection and inversion of control?', answer: 'Inversion of control means the framework creates and manages objects; dependency injection is how it supplies each object\'s dependencies, usually through constructors, instead of objects creating them.' },
    { level: 'beginner', question: 'What does @SpringBootApplication do?', answer: 'It combines @Configuration, @EnableAutoConfiguration and @ComponentScan, so the class defines beans, turns on auto-configuration and scans its package and sub-packages for components.' },
    { level: 'intermediate', question: 'How does auto-configuration work?', answer: 'Boot loads auto-configuration classes listed in its imports file, and each creates beans only when conditions match, such as a class on the classpath or no user-defined bean of that type.' },
    { level: 'intermediate', question: 'What is the difference between @Component, @Service, @Repository and @Controller?', answer: 'All register beans through component scanning; @Service marks business logic, @Repository adds persistence exception translation, and @Controller handles web requests.' },
    { level: 'advanced', question: 'What are bean scopes in Spring?', answer: 'singleton creates one instance per context and is the default, prototype creates a new instance per injection, and request, session and application scopes exist in web applications.' },
    { level: 'scenario', question: 'An endpoint that lists orders runs hundreds of SQL queries. How do you find and fix it?', answer: 'Enable SQL logging or Hibernate statistics to confirm an N+1 pattern, then use join fetch, an entity graph or a DTO projection, and add a test that asserts the query count.' },
    { level: 'production', question: 'How would you handle exceptions consistently across a REST API?', answer: 'Throw specific exceptions from services, map them in a @RestControllerAdvice to status codes and ProblemDetail bodies, log unexpected errors with a correlation id and never expose stack traces.' },
    { level: 'advanced', question: 'How does @Transactional work and when does it not apply?', answer: 'Spring wraps the bean in a proxy that starts and commits or rolls back a transaction; it does not apply to self-invocation, private methods or checked exceptions unless rollbackFor is set.' },
    { level: 'scenario', question: 'Users can see other users\' orders by changing the id in the URL. How do you fix it in Spring Boot?', answer: 'Load the order with both id and the authenticated user\'s id, or check ownership with @PreAuthorize, return 404 for others\' data, and add integration tests for cross-user access.' },
    { level: 'production', question: 'How do you make a Spring Boot service production ready?', answer: 'Add Actuator health and metrics endpoints secured appropriately, structured logs with correlation ids, externalised configuration and secrets, connection pool tuning, graceful shutdown and alerting.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Layered CRUD API', task: 'Build a course API with controller, service, repository and DTO layers, validation, ProblemDetail errors and pagination.', expected: 'Integration tests with MockMvc and an embedded or Testcontainers database pass for success and error cases.' },
    { level: 'intermediate', title: 'JWT security', task: 'Add registration, login with bcrypt hashing, a JWT filter, role-based URL rules and ownership checks on user data.', expected: 'Tests show 401 without a token, 403 for the wrong role and no access to another user\'s records.' },
    { level: 'advanced', title: 'Performance investigation', task: 'Seed a database with 10,000 orders, reproduce an N+1 problem, fix it and compare query counts and response times.', expected: 'A before-and-after report with Hibernate statistics showing the reduced query count.' },
  ],
  quiz: [
    { question: 'Why does @Transactional on a method called through this.method() not start a transaction?', options: ['Transactions need public classes', 'The call bypasses the Spring proxy', 'The method must be static', 'Spring only supports class-level annotations'], answer: 1, explanation: 'Spring applies transactions in a proxy, and calls inside the same object never pass through it.' },
    { question: 'Which injection style is recommended in Spring Boot?', options: ['Field injection with @Autowired', 'Setter injection for all dependencies', 'Constructor injection', 'Static factory lookup'], answer: 2, explanation: 'Constructor injection makes dependencies explicit and final and allows testing without the container.' },
    { question: 'What does SessionCreationPolicy.STATELESS mean for a JWT-secured API?', options: ['Users must log in every request with a password', 'Spring Security does not create or use an HTTP session', 'Tokens are stored in the session', 'CSRF is always required'], answer: 1, explanation: 'Each request is authenticated from its own token, so no server-side session is created or consulted.' },
  ],
  diagrams: ['rest-request-lifecycle', 'jwt-auth'],
};
