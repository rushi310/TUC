import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'role-based-access',
  title: 'Role-based Access',
  level: 'advanced',
  minutes: 20,
  summary: 'Role-based access control in practice: designing ADMIN, FACULTY and STUDENT roles, role hierarchies, mapping roles to permissions, and a hands-on exercise securing every endpoint of the Student Management API with tests.',

  definition: [
    'Role-based access control (RBAC) grants permissions to roles and roles to users, so access rules refer to roles or permissions rather than to individual people.',
  ],
  why: [
    'Without a clear role model, checks are scattered and inconsistent, and the Student Management API would let any logged-in user edit any record.',
  ],
  internals: [
    'A `RoleHierarchy` bean such as `ROLE_ADMIN > ROLE_FACULTY > ROLE_STUDENT` lets higher roles inherit lower ones\' access.',
    'Roles can expand into permission authorities (`student:read`, `grade:write`) when the token or `UserDetails` is built.',
    'URL rules give coarse protection; method security and ownership checks (next lesson) cover record-level rules.',
    'Role assignments should be stored server-side and changed only by administrators, with an audit trail.',
  ],
  syntax: [
    {
      title: 'A role hierarchy',
      level: 'beginner',
      language: 'java',
      code: `@Bean
static RoleHierarchy roleHierarchy() {
    return RoleHierarchyImpl.fromHierarchy("ROLE_ADMIN > ROLE_FACULTY\\nROLE_FACULTY > ROLE_STUDENT");
}`,
    },
  ],
  examples: [
    {
      title: 'The access matrix',
      level: 'beginner',
      language: 'text',
      filename: 'access-matrix.md',
      code: `| Endpoint                               | STUDENT          | FACULTY        | ADMIN |
|----------------------------------------|------------------|----------------|-------|
| GET    /api/v1/courses                 | yes              | yes            | yes   |
| GET    /api/v1/students                | no               | yes            | yes   |
| GET    /api/v1/students/{id}           | own record only  | yes            | yes   |
| POST   /api/v1/students                | no               | no             | yes   |
| PUT    /api/v1/students/{id}           | no               | no             | yes   |
| DELETE /api/v1/students/{id}           | no               | no             | yes   |
| POST   /api/v1/courses/{id}/grades     | no               | own courses    | yes   |
| GET    /api/v1/admin/users             | no               | no             | yes   |`,
      output: `Review outcome:
- 8 endpoints, 3 roles, 24 cells; every cell becomes one automated test.
- "own record only" and "own courses" need ownership checks in the service layer, not only URL rules.`,
      steps: [
        'The matrix is the specification that both code and tests follow.',
        'It exposes record-level rules early, before someone forgets them.',
        'Keep it in the repository next to the security configuration.',
      ],
    },
    {
      title: 'Securing the Student Management API',
      level: 'intermediate',
      language: 'java',
      filename: 'StudentApiSecurity.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.access.hierarchicalroles.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import static org.springframework.http.HttpMethod.*;

@Configuration
class StudentApiSecurity {
    @Bean
    static RoleHierarchy roleHierarchy() {
        return RoleHierarchyImpl.withDefaultRolePrefix()
            .role("ADMIN").implies("FACULTY")
            .role("FACULTY").implies("STUDENT")
            .build();
    }

    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(a -> a
                .requestMatchers("/api/v1/auth/**").permitAll()
                .requestMatchers(GET, "/api/v1/courses/**").hasRole("STUDENT")
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .requestMatchers(POST, "/api/v1/students").hasRole("ADMIN")
                .requestMatchers(PUT, "/api/v1/students/*").hasRole("ADMIN")
                .requestMatchers(DELETE, "/api/v1/students/*").hasRole("ADMIN")
                .requestMatchers(GET, "/api/v1/students").hasRole("FACULTY")
                .requestMatchers(GET, "/api/v1/students/*").hasRole("STUDENT")       // ownership checked in service
                .requestMatchers(POST, "/api/v1/courses/*/grades").hasRole("FACULTY")  // own courses checked in service
                .anyRequest().denyAll())
            .oauth2ResourceServer(o -> o.jwt(j -> { }))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(c -> c.disable());
        return http.build();
    }
}`,
      output: `GET    /api/v1/students      STUDENT -> 403   FACULTY -> 200   ADMIN -> 200 (inherits FACULTY)
DELETE /api/v1/students/3    FACULTY -> 403   ADMIN   -> 204
GET    /api/v1/unknown       ADMIN   -> 403 (denyAll default)`,
      steps: [
        'The hierarchy means admin passes `hasRole("FACULTY")` checks without listing both roles everywhere.',
        'Every endpoint of the matrix has an explicit rule; anything else is denied.',
        'Rows marked "own" are completed with `@PreAuthorize` ownership checks in the method security lesson.',
      ],
    },
    {
      title: 'Testing the matrix',
      level: 'advanced',
      language: 'java',
      filename: 'AccessMatrixTest.java',
      code: `import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

@SpringBootTest @AutoConfigureMockMvc
class AccessMatrixTest {
    @Autowired MockMvc mvc;

    @ParameterizedTest(name = "{0} {1} as {2} -> {3}")
    @CsvSource({
        "GET,/api/v1/students,STUDENT,403",
        "GET,/api/v1/students,FACULTY,200",
        "DELETE,/api/v1/students/3,FACULTY,403",
        "DELETE,/api/v1/students/3,ADMIN,204",
        "GET,/api/v1/admin/users,FACULTY,403"
    })
    void matrix(String method, String path, String role, int expected) throws Exception {
        mvc.perform(request(HttpMethod.valueOf(method), path)
                .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_" + role))))
           .andExpect(status().is(expected));
    }
}`,
      output: `AccessMatrixTest > GET /api/v1/students as STUDENT -> 403 PASSED
AccessMatrixTest > GET /api/v1/students as FACULTY -> 200 PASSED
AccessMatrixTest > DELETE /api/v1/students/3 as FACULTY -> 403 PASSED
AccessMatrixTest > DELETE /api/v1/students/3 as ADMIN -> 204 PASSED
AccessMatrixTest > GET /api/v1/admin/users as FACULTY -> 403 PASSED`,
      steps: [
        'Each row of the CSV is one cell of the access matrix; extend it to all 24 cells.',
        '`jwt()` from spring-security-test fakes a validated token with chosen authorities.',
        'Changing a rule by mistake breaks a named test immediately (test data must exist for 200/204 cases).',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (user.getRole().equals("ADMIN") || user.getRole().equals("SUPERADMIN")) in controllers', note: 'Scattered checks; use central rules and a hierarchy.' },
    { code: 'Roles taken from a request header or body at login', note: 'The client can make itself admin.' },
  ],
  realWorld: [
    'In the college API, admins manage users and courses, faculty manage their courses\' students and grades, and students only read their own profile and grades.',
  ],
  mistakes: [
    { mistake: 'One role per feature ("CAN_EDIT_GRADES_ROLE").', fix: 'Role explosion; use permissions.' },
    { mistake: 'Only testing the admin happy path.', fix: 'Forbidden cases are where bugs hide.' },
  ],
  bestPractices: [
    'Write down an access matrix (role × endpoint) before coding.',
    'Keep the number of roles small; use permissions for detail.',
    'Test the matrix automatically for every role.',
  ],
  interview: [
    { level: 'beginner', question: 'What is role-based access control?', answer: 'A model where permissions are attached to roles and users receive roles, so rules say "faculty may post grades" rather than naming individual users, which keeps access manageable as users change.' },
    { level: 'beginner', question: 'What does a `RoleHierarchy` do in Spring Security?', answer: 'It declares that one role implies others, such as ADMIN implying FACULTY, so the authorisation checks treat a user with a higher role as also having the lower roles\' authorities.' },
    { level: 'intermediate', question: 'When are URL-based role rules not enough?', answer: 'When access depends on the specific record, such as a student reading only their own profile or a faculty member grading only their own courses; that needs ownership checks in the service or with method security.' },
    { level: 'intermediate', question: 'How do roles and permissions work together?', answer: 'Roles group permissions; at login or token creation the role is expanded into permission authorities, and endpoints check permissions, so adding a role means choosing permissions instead of changing code.' },
    { level: 'advanced', question: 'How do you test role-based access thoroughly?', answer: 'Maintain an access matrix and generate one test per role and endpoint, including forbidden combinations, using `jwt()` or `@WithMockUser` with MockMvc, and run it in CI.' },
    { level: 'scenario', question: 'The college wants department heads who can see all faculty in their department but not other departments. How do you model it?', answer: 'Add a DEPT_HEAD role with permissions, store the user\'s department, and combine the role check with a data-scoped query or ownership rule that filters by department in the service layer.' },
    { level: 'production', question: 'An audit finds three users with ADMIN who should not have it. What controls do you add?', answer: 'Restrict role changes to an admin-only, audited endpoint, require approval or two-person review for privileged roles, review assignments periodically, alert on changes, and never derive roles from client input.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Matrix', task: 'Write the access matrix for the Student Management API.', expected: 'Every endpoint and role has a decision.' },
    { level: 'intermediate', title: 'Rules', task: 'Implement the matrix with URL rules and a role hierarchy.', expected: 'Unknown endpoints are denied.' },
    { level: 'advanced', title: 'Tests', task: 'Generate a parameterised test for every matrix cell.', expected: 'All cells pass in CI.' },
  ],
  quiz: [
    { question: 'What does ROLE_ADMIN > ROLE_FACULTY mean?', options: ['Faculty includes admin', 'Admin also has faculty access', 'They are equal'], answer: 1, explanation: 'The left role implies the right.' },
    { question: 'Where is "students read only their own record" enforced?', options: ['Only in the URL rules', 'In the Angular app', 'In an ownership check on the server'], answer: 2, explanation: 'URL rules cannot see record owners.' },
    { question: 'Which helper fakes a JWT in MockMvc tests?', options: ['jwt()', 'mockToken()', '@WithJwt only'], answer: 0, explanation: 'It comes from spring-security-test.' },
  ],
  diagrams: [],
};
