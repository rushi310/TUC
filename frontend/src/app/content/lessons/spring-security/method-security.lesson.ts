import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'method-security',
  title: 'Method Security',
  level: 'advanced',
  minutes: 16,
  summary: 'Securing service methods in Spring Security 6 with @EnableMethodSecurity, @PreAuthorize and @PostAuthorize expressions, ownership checks with custom beans, and the proxy limits that apply to them.',

  definition: [
    'Method security applies authorisation to individual Java methods through proxies, using annotations such as `@PreAuthorize("hasRole(\'ADMIN\')")` evaluated before the call.',
  ],
  why: [
    'URL rules cannot see which record is requested; method security lets you enforce "only the owner or faculty may read this student" next to the business logic.',
  ],
  internals: [
    '`@EnableMethodSecurity` (Spring Security 6) enables `@PreAuthorize`, `@PostAuthorize`, `@PreFilter` and `@PostFilter`; `securedEnabled` and `jsr250Enabled` add `@Secured` and `@RolesAllowed`.',
    'Expressions are SpEL: `authentication`, method arguments by name (`#id`) and bean references (`@ownership.isSelf(#id, authentication)`).',
    'A denied call throws `AccessDeniedException`, translated to 403.',
    'Like `@Transactional`, it works through proxies: self-invocation and private methods are not secured.',
  ],
  syntax: [
    {
      title: 'Enabling method security',
      level: 'beginner',
      language: 'java',
      code: `@Configuration
@EnableMethodSecurity
class MethodSecurityConfig { }`,
    },
  ],
  examples: [
    {
      title: 'Role checks on service methods',
      level: 'beginner',
      language: 'java',
      filename: 'CourseAdminService.java',
      code: `import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

@Service
class CourseAdminService {
    @PreAuthorize("hasRole('ADMIN')")
    public void archiveCourse(long courseId) { /* ... */ }

    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public java.util.List<String> roster(long courseId) { return java.util.List.of("Asha", "Ravi"); }
}`,
      output: `archiveCourse(5) as FACULTY -> AccessDeniedException -> 403
archiveCourse(5) as ADMIN   -> archived
roster(5) as STUDENT        -> 403
roster(5) as FACULTY        -> [Asha, Ravi]`,
      steps: [
        'The check runs before the method body, whatever controller or job calls it.',
        'It complements URL rules; both layers can exist.',
        'Without `@EnableMethodSecurity` the annotations are silently ignored, so test them.',
      ],
    },
    {
      title: 'Ownership checks with a bean',
      level: 'intermediate',
      language: 'java',
      filename: 'StudentAccess.java',
      code: `import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;

@Component("studentAccess")
class StudentAccess {
    private final StudentRepository students;
    StudentAccess(StudentRepository students) { this.students = students; }

    public boolean canRead(long studentId, Authentication auth) {
        if (auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_FACULTY"))) return true;
        return students.findById(studentId)
            .map(s -> s.getEmail().equals(auth.getName()))
            .orElse(false);
    }
}

@Service
class StudentQueryService {
    private final StudentRepository students;
    StudentQueryService(StudentRepository students) { this.students = students; }

    @PreAuthorize("@studentAccess.canRead(#id, authentication)")
    public StudentResponse get(long id) {
        return students.findById(id).map(StudentResponse::of).orElseThrow(() -> new ResourceNotFound("Student", id));
    }
}
// Requires -parameters (default in Spring Boot's Maven/Gradle setup) so #id resolves.`,
      output: `GET /api/v1/students/12 as asha@college.test (student 12 is Asha) -> 200
GET /api/v1/students/13 as asha@college.test                     -> 403
GET /api/v1/students/13 as a faculty member                      -> 200`,
      steps: [
        '`@studentAccess` refers to the bean by name, `#id` to the method argument.',
        'The check is ordinary Java, easy to unit test with a mocked repository.',
        'This closes the IDOR gap: changing the id in the URL no longer exposes other students.',
      ],
    },
    {
      title: 'Filtering results and the proxy limits',
      level: 'advanced',
      language: 'java',
      filename: 'GradeService.java',
      code: `import org.springframework.security.access.prepost.*;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
class GradeService {
    private final GradeRepository grades;
    GradeService(GradeRepository grades) { this.grades = grades; }

    @PostAuthorize("returnObject.studentEmail() == authentication.name or hasRole('FACULTY')")
    public GradeDto find(long gradeId) { return GradeDto.of(grades.findById(gradeId).orElseThrow()); }

    @PostFilter("filterObject.studentEmail() == authentication.name or hasRole('FACULTY')")
    public List<GradeDto> forCourse(long courseId) { return grades.findByCourse(courseId).stream().map(GradeDto::of).toList(); }

    public GradeDto findUnsafe(long gradeId) {
        return find(gradeId);            // self-invocation: @PostAuthorize is NOT applied
    }
}`,
      output: `find(40) as another student             -> 403 (checked after loading)
forCourse(7) as asha                    -> only Asha's grades (others removed from the list)
findUnsafe(40) as another student       -> returns the grade: the check was bypassed by self-invocation`,
      steps: [
        '`@PostAuthorize` checks the returned object; the method has already run, so it must not change data.',
        '`@PostFilter` removes elements in memory; for large data a query that filters by user is far better.',
        'Calls inside the same class skip the proxy; keep secured methods as entry points or move them to another bean.',
      ],
    },
  ],
  lineByLine: [
    { code: '@PreAuthorize("hasRole(\'ADMIN\')") on a private method', note: 'Not proxied; never checked.' },
    { code: '@PreAuthorize without @EnableMethodSecurity', note: 'Silently ignored.' },
  ],
  realWorld: [
    'A student requests `/api/v1/students/12`; the service method allows it only if student 12 belongs to the caller or the caller is faculty.',
  ],
  mistakes: [
    { mistake: 'Using @PostFilter on thousands of rows.', fix: 'Load only the caller\'s rows with a query.' },
    { mistake: 'Long SpEL strings with business rules.', fix: 'Move them into a tested bean.' },
  ],
  bestPractices: [
    'Put method security on service methods, where every path into the logic goes.',
    'Move complex logic into a named bean and test it directly.',
    'Return 404 instead of 403 for other users\' records if existence itself is sensitive.',
  ],
  interview: [
    { level: 'beginner', question: 'What does `@EnableMethodSecurity` enable?', answer: 'Proxy-based authorisation for annotated methods: `@PreAuthorize`, `@PostAuthorize`, `@PreFilter` and `@PostFilter` by default, plus `@Secured` and JSR-250 annotations when their flags are set.' },
    { level: 'beginner', question: 'What is the difference between `@PreAuthorize` and `@PostAuthorize`?', answer: '`@PreAuthorize` evaluates before the method runs, using arguments; `@PostAuthorize` runs after and can inspect the return value via `returnObject`, so the method should be free of side effects.' },
    { level: 'intermediate', question: 'How do you implement an ownership check with method security?', answer: 'Write a bean with a method like `canRead(id, authentication)` that compares the record owner with the caller and reference it in `@PreAuthorize("@bean.canRead(#id, authentication)")`.' },
    { level: 'intermediate', question: 'What is an IDOR vulnerability and how does method security help?', answer: 'Insecure direct object reference: a user changes an id in the request to access someone else\'s data. Ownership checks on every service method that loads by id prevent it.' },
    { level: 'advanced', question: 'Why can method security be bypassed by self-invocation?', answer: 'It is implemented with proxies; a call from one method to another in the same object uses `this`, not the proxy, so the annotation on the called method is not evaluated.' },
    { level: 'scenario', question: 'A penetration tester reads other students\' grades by changing `gradeId`. URL rules require the STUDENT role. How do you fix it?', answer: 'Add an ownership check to the grade lookup (or query by both id and the caller\'s student id), return 403 or 404 for others\' records, and add tests that try foreign ids.' },
    { level: 'production', question: 'A scheduled job calls a `@PreAuthorize` service method and fails with "An Authentication object was not found". What do you do?', answer: 'Jobs have no user in the SecurityContext. Call an internal method without user checks designed for system use, or run the job with an explicit system authentication with minimal authorities.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Roles', task: 'Add @PreAuthorize role checks to admin service methods.', expected: 'Faculty receive 403.' },
    { level: 'intermediate', title: 'Ownership', task: 'Implement and unit-test a studentAccess bean.', expected: 'Students can read only their own record.' },
    { level: 'advanced', title: 'Bypass', task: 'Demonstrate the self-invocation bypass and fix it.', expected: 'The secured method is only reachable through the proxy.' },
  ],
  quiz: [
    { question: 'Which annotation can inspect the return value?', options: ['@PreAuthorize', '@PostAuthorize', '@Secured'], answer: 1, explanation: 'It uses returnObject.' },
    { question: 'How is a bean referenced in a SpEL security expression?', options: ['#bean', '@beanName', '$bean'], answer: 1, explanation: 'In SpEL security expressions, `@beanName` refers to a Spring bean, as in `@auth.isOwner(#id)`.' },
    { question: 'Why is a private @PreAuthorize method unsafe?', options: ['SpEL fails', 'The proxy cannot intercept it', 'It throws at startup'], answer: 1, explanation: 'Only proxied calls are checked.' },
  ],
  diagrams: [],
};
