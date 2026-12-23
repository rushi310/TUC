import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'authorization',
  title: 'Authorization',
  level: 'advanced',
  minutes: 16,
  summary: 'Authorising HTTP requests in Spring Security 6: roles versus authorities, `authorizeHttpRequests` with `requestMatchers`, rule ordering, deny-by-default, and handling 401 versus 403 responses.',

  definition: [
    'Authorisation decides whether an authenticated (or anonymous) caller may perform a request, based on authorities in the `Authentication`; `authorizeHttpRequests` defines URL rules evaluated by the `AuthorizationFilter`.',
  ],
  why: [
    'Most data breaches in APIs involve broken access control: endpoints that forget a check or allow the wrong role.',
  ],
  internals: [
    'An authority is a string such as `SCOPE_read` or `ROLE_ADMIN`; `hasRole("ADMIN")` checks the authority `ROLE_ADMIN`, `hasAuthority` checks the exact string.',
    'Rules are checked in declaration order and the first match wins, so specific rules must come before general ones.',
    '`anyRequest().authenticated()` or `denyAll()` at the end makes protection the default for new endpoints.',
    'Unauthenticated callers receive 401 from the entry point; authenticated callers lacking permission receive 403.',
  ],
  syntax: [
    {
      title: 'Role vs authority',
      level: 'beginner',
      language: 'java',
      code: `.requestMatchers("/admin/**").hasRole("ADMIN")          // checks ROLE_ADMIN
.requestMatchers("/reports/**").hasAuthority("report:read")`,
    },
  ],
  examples: [
    {
      title: 'URL rules for a college API',
      level: 'beginner',
      language: 'java',
      filename: 'CollegeSecurity.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class CollegeSecurity {
    @Bean
    SecurityFilterChain chain(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(a -> a
                .requestMatchers(HttpMethod.GET, "/api/v1/courses/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/courses/*/grades").hasRole("FACULTY")
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .httpBasic(Customizer.withDefaults());
        return http.build();
    }
}`,
      output: `GET  /api/v1/courses               anonymous           -> 200
POST /api/v1/courses/7/grades      anonymous           -> 401
POST /api/v1/courses/7/grades      student (ROLE_STUDENT) -> 403
POST /api/v1/courses/7/grades      faculty             -> 201
GET  /api/v1/admin/users           faculty             -> 403
GET  /api/v1/profile               student             -> 200 (authenticated)`,
      steps: [
        'HTTP method plus path makes the read endpoint public while writes stay protected.',
        '`anyRequest().authenticated()` protects every endpoint that has no explicit rule.',
        '401 means "log in"; 403 means "logged in, but not allowed".',
      ],
    },
    {
      title: 'Rule ordering mistake',
      level: 'intermediate',
      language: 'java',
      filename: 'OrderingBug.java',
      code: `// WRONG: the broad rule comes first
http.authorizeHttpRequests(a -> a
    .requestMatchers("/api/v1/**").authenticated()
    .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")      // never reached
    .anyRequest().denyAll());

// RIGHT: specific before general
http.authorizeHttpRequests(a -> a
    .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
    .requestMatchers("/api/v1/**").authenticated()
    .anyRequest().denyAll());`,
      output: `WRONG: GET /api/v1/admin/users as ROLE_STUDENT -> 200  (privilege escalation)
RIGHT: GET /api/v1/admin/users as ROLE_STUDENT -> 403
RIGHT: GET /actuator/env (no rule)             -> 403 for everyone (denyAll default)`,
      steps: [
        'The first matching rule decides, so the admin rule in the wrong version is dead code.',
        '`denyAll()` at the end turns forgotten paths into errors rather than open doors.',
        'A test for "student cannot reach admin" would have caught the bug immediately.',
      ],
    },
    {
      title: 'Custom authorisation decisions and tests',
      level: 'advanced',
      language: 'java',
      filename: 'OfficeHoursAuthorization.java',
      code: `import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import java.time.*;

// Allow grade changes only by FACULTY and only during the grading window.
final class GradingWindow {
    static AuthorizationManager<RequestAuthorizationContext> open(Clock clock, LocalDate closes) {
        return (authentication, ctx) -> {
            boolean faculty = authentication.get().getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_FACULTY"));
            boolean inWindow = !LocalDate.now(clock).isAfter(closes);
            return new AuthorizationDecision(faculty && inWindow);
        };
    }
}
// .requestMatchers(HttpMethod.PUT, "/api/v1/grades/**").access(GradingWindow.open(clock, LocalDate.of(2026, 6, 30)))

// Test
// @Test @WithMockUser(roles = "FACULTY")
// void facultyCanEditBeforeDeadline() throws Exception {
//     mvc.perform(put("/api/v1/grades/5").with(csrf()).contentType(JSON).content("{\\"grade\\":\\"A\\"}"))
//        .andExpect(status().isOk());
// }`,
      output: `PUT /api/v1/grades/5 as FACULTY on 2026-06-20 -> 200
PUT /api/v1/grades/5 as FACULTY on 2026-07-02 -> 403
PUT /api/v1/grades/5 as STUDENT on 2026-06-20 -> 403`,
      steps: [
        '`AuthorizationManager` (Spring Security 6) replaces the older voter-based access decisions.',
        'Injecting a `Clock` makes the rule testable with fixed dates.',
        '`@WithMockUser` creates a fake authenticated user for MockMvc tests; `csrf()` adds a token where CSRF is enabled.',
      ],
    },
  ],
  lineByLine: [
    { code: '.requestMatchers("/**").permitAll() first', note: 'Every later rule is ignored; everything is public.' },
    { code: 'hasRole("ROLE_ADMIN")', note: 'hasRole adds the prefix itself and checks ROLE_ROLE_ADMIN.' },
  ],
  realWorld: [
    'In a college API, everyone may read the course catalogue, faculty may post grades, and only administrators may manage users.',
  ],
  mistakes: [
    { mistake: 'Relying on the frontend to hide admin buttons.', fix: 'The API must enforce every rule itself.' },
    { mistake: 'Returning 404 vs 403 inconsistently for hidden resources.', fix: 'Choose a policy; 404 can hide existence of other users\' data.' },
  ],
  bestPractices: [
    'End with a default rule that requires authentication or denies.',
    'Prefer fine-grained authorities for permissions and roles for groups of them.',
    'Test each rule with an anonymous, a wrong-role and a right-role request.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a role and an authority in Spring Security?', answer: 'Both are `GrantedAuthority` strings; a role is simply an authority with the `ROLE_` prefix. `hasRole("X")` checks `ROLE_X`, while `hasAuthority` checks the exact string, often used for fine-grained permissions.' },
    { level: 'beginner', question: 'How are `requestMatchers` rules evaluated?', answer: 'In declaration order; the first rule whose matcher fits the request decides, so specific paths must be declared before broader patterns.' },
    { level: 'intermediate', question: 'Why should the last rule be `authenticated()` or `denyAll()`?', answer: 'So that every new endpoint is protected by default; forgetting a rule then causes an error during testing instead of an open endpoint in production.' },
    { level: 'intermediate', question: 'When does Spring Security return 401 and when 403?', answer: '401 when the caller is not authenticated (the entry point asks for credentials); 403 when the caller is authenticated but lacks the required authority.' },
    { level: 'advanced', question: 'What is `AuthorizationManager` used for?', answer: 'It is the Spring Security 6 API for authorisation decisions; you can write custom managers for rules like time windows or IP ranges and attach them with `access(...)` on matchers.' },
    { level: 'scenario', question: 'A penetration tester reaches admin endpoints with a student token. What do you look for?', answer: 'Rule order where a broad matcher precedes the admin rule, path variations (trailing slash, encoding, different HTTP method) not covered by the matcher, missing method-level checks, and roles issued incorrectly in tokens; then add regression tests.' },
    { level: 'production', question: 'Product wants a "teaching assistant" who can grade but not create courses. How do you model it?', answer: 'Introduce permissions such as `grade:write` and `course:write` as authorities, map roles to sets of permissions, and secure endpoints by permission rather than adding role checks everywhere.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rules', task: 'Secure a college API with public reads, faculty writes and admin-only management.', expected: 'Tests cover anonymous, wrong-role and right-role requests.' },
    { level: 'intermediate', title: 'Order bug', task: 'Reproduce and fix a rule ordering mistake.', expected: 'A student gets 403 for admin paths.' },
    { level: 'advanced', title: 'Custom', task: 'Add a grading-window rule using `AuthorizationManager` and a Clock.', expected: 'Requests after the deadline get 403.' },
  ],
  quiz: [
    { question: 'Which authority does hasRole("ADMIN") check?', options: ['ADMIN', 'ROLE_ADMIN', 'ROLE_ROLE_ADMIN'], answer: 1, explanation: 'hasRole adds the prefix.' },
    { question: 'Which status means authenticated but not allowed?', options: ['401', '403', '404'], answer: 1, explanation: '403 Forbidden means the user is authenticated but lacks permission; 401 means not authenticated.' },
    { question: 'Which rule wins when several match?', options: ['The most specific', 'The first declared', 'The last declared'], answer: 1, explanation: 'Rules are evaluated in order.' },
  ],
  diagrams: [],
};
