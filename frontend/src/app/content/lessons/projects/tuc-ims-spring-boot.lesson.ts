import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'tuc-ims-spring-boot',
  title: 'TUC Institute Management System (Spring Boot + MySQL)',
  level: 'advanced',
  minutes: 1200,
  summary: 'Build the TUC Institute Management System capstone on Spring Boot and MySQL: roles, an ER schema for students, batches, machine tests and fees with EMI, layered REST APIs with validation and pagination, JWT security with role-based access, OpenAPI documentation, tests, configuration without committed secrets, and an Angular front end.',

  definition: [
    'The TUC Institute Management System (IMS) is the Java-track capstone: an institute\'s admin, counsellors, trainers and students use one application to manage admissions, batches, machine tests and fee instalments, built as a Spring Boot 3 REST API over MySQL 8 with an Angular client.',
  ],
  why: [
    'A capstone proves that you can design a database, secure an API, enforce business rules and ship a working product end to end; it is the project you will be asked about in every Java full-stack interview, so its design decisions must be yours and defensible.',
  ],
  internals: [
    'Roles and permissions: ADMIN manages users, courses, batches and fee plans; COUNSELLOR creates admissions and records payments; TRAINER sees only their own batches, schedules machine tests and enters marks; STUDENT sees only their own profile, batch, results and fee schedule.',
    'ER schema: users (id, email unique, password_hash, role, status), students (id, user_id, name, phone), courses, batches (course_id, trainer_id, start_date), enrolments (student_id, batch_id, unique pair), machine_tests (batch_id, title, held_on, max_marks), results (test_id, student_id, marks, unique pair), fee_plans (enrolment_id, total_paise), instalments (plan_id, no, due_on, amount_paise, paid_paise).',
    'Layered design: controller (HTTP, DTO validation with jakarta.validation), service (transactions and business rules such as "a trainer may enter marks only for their batch"), repository (Spring Data JPA), and a global @RestControllerAdvice that maps exceptions to RFC 9457 problem details.',
    'Student CRUD and pagination: GET /api/v1/students?search=&batchId=&page=&size=&sort= returns a Page of DTOs, never entities; create and update use request records with @NotBlank, @Email and @Pattern; delete is a soft delete (status INACTIVE) so fee history stays intact.',
    'Fees and EMI: an enrolment gets one fee plan split into 1 to 12 monthly instalments stored as integer paise; a payment is allocated oldest instalment first inside one @Transactional method; overdue status is computed from due_on and paid_paise rather than stored, so it can never go stale.',
    'Security: stateless Spring Security with a short-lived access JWT and a rotating refresh token in an HttpOnly cookie, BCrypt password hashing, @PreAuthorize on service methods for roles, and ownership checks in the service layer for trainer and student data.',
    'Delivery: Flyway migrations for the schema, springdoc-openapi for /swagger-ui, Testcontainers MySQL for repository and integration tests, application.yml reading secrets from environment variables, a README with setup steps, and a 5-minute demo script that walks each role.',
  ],
  syntax: [
    {
      title: 'Project structure',
      level: 'advanced',
      language: 'text',
      code: `tuc-ims/
  src/main/java/in/tuc/ims/
    auth/         AuthController, JwtService, RefreshTokenService, SecurityConfig
    student/      StudentController, StudentService, StudentRepository, dto/
    batch/        BatchController, BatchService, BatchRepository
    test/         MachineTestController, ResultService
    fee/          FeePlanService, InstalmentRepository, PaymentController
    common/       ProblemDetailsAdvice, PageResponse, AuditFields
  src/main/resources/
    application.yml            reads DB_URL, DB_USER, DB_PASSWORD, JWT_SECRET from env
    db/migration/V1__schema.sql, V2__seed_roles.sql
  src/test/java/...            slice tests, Testcontainers integration tests
  README.md  .env.example  docker-compose.yml (MySQL 8 for local dev)`,
    },
  ],
  examples: [
    {
      title: 'Fee schema and outstanding-dues report',
      level: 'beginner',
      language: 'sql',
      filename: 'V1__fees.sql',
      code: `-- Portable subset of the IMS schema: runs in SQLite here; in MySQL 8 add AUTO_INCREMENT and use DATE columns.
CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'ACTIVE');
CREATE TABLE fee_plans (id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id), total_paise INTEGER NOT NULL CHECK (total_paise > 0));
CREATE TABLE instalments (
  id INTEGER PRIMARY KEY,
  plan_id INTEGER NOT NULL REFERENCES fee_plans(id),
  no INTEGER NOT NULL,
  due_on TEXT NOT NULL,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  paid_paise INTEGER NOT NULL DEFAULT 0 CHECK (paid_paise >= 0 AND paid_paise <= amount_paise),
  UNIQUE (plan_id, no)
);
INSERT INTO students VALUES (1, 'Asha Patil', 'ACTIVE'), (2, 'Rohan Desai', 'ACTIVE'), (3, 'Neha Kulkarni', 'ACTIVE');
INSERT INTO fee_plans VALUES (10, 1, 3500000), (11, 2, 3000000), (12, 3, 2400000);
INSERT INTO instalments VALUES
  (1, 10, 1, '2026-01-10', 1166666, 1166666), (2, 10, 2, '2026-02-10', 1166666, 333334), (3, 10, 3, '2026-03-10', 1166668, 0),
  (4, 11, 1, '2026-01-05', 1500000, 1500000), (5, 11, 2, '2026-02-05', 1500000, 1500000),
  (6, 12, 1, '2026-01-20', 1200000, 0), (7, 12, 2, '2026-02-20', 1200000, 0);
-- Outstanding and overdue per student as of 2026-02-15 (overdue is computed, not stored)
SELECT s.name,
       SUM(i.amount_paise - i.paid_paise) / 100.0 AS outstanding_rupees,
       SUM(CASE WHEN i.due_on < '2026-02-15' THEN i.amount_paise - i.paid_paise ELSE 0 END) / 100.0 AS overdue_rupees
FROM students s JOIN fee_plans p ON p.student_id = s.id JOIN instalments i ON i.plan_id = p.id
GROUP BY s.id, s.name
HAVING SUM(i.amount_paise - i.paid_paise) > 0
ORDER BY overdue_rupees DESC;`,
      output: `name           outstanding_rupees  overdue_rupees
-------------  ------------------  --------------
Neha Kulkarni  24000.0             12000.0
Asha Patil     20000.0             8333.32`,
      steps: [
        'Run with sqlite3 or paste into any SQL playground; the same statements work in MySQL 8.0.16+ once AUTO_INCREMENT and DATE types are added.',
        'Money is stored as integer paise, so 35,000 rupees split three ways is exact: two instalments of 11,666.66 and a last one of 11,666.68 absorbs the remainder.',
        'The CHECK constraints stop a payment from exceeding its instalment at the database level, and HAVING hides fully paid students such as Rohan from the dues report.',
      ],
    },
    {
      title: 'Transactional payment allocation in the service layer',
      level: 'intermediate',
      language: 'java',
      filename: 'FeePaymentService.java',
      code: `// Spring Boot 3.x, Java 21, Spring Data JPA (illustrative)
@Service
@RequiredArgsConstructor
public class FeePaymentService {
    private final FeePlanRepository plans;
    private final InstalmentRepository instalments;
    private final PaymentRepository payments;
    private final CurrentUser currentUser;

    @Transactional
    @PreAuthorize("hasAnyRole('ADMIN','COUNSELLOR')")
    public PaymentReceipt record(long planId, RecordPaymentRequest req) {
        FeePlan plan = plans.findByIdForUpdate(planId)                 // SELECT ... FOR UPDATE: no double allocation
            .orElseThrow(() -> new NotFoundException("Fee plan " + planId));
        long left = req.amountPaise();
        if (left <= 0) throw new ValidationException("amountPaise must be positive");

        for (Instalment i : instalments.findByPlanIdOrderByNoAsc(planId)) {
            long open = i.getAmountPaise() - i.getPaidPaise();
            long take = Math.min(open, left);
            i.setPaidPaise(i.getPaidPaise() + take);
            left -= take;
            if (left == 0) break;
        }
        if (left > 0) throw new ValidationException("Payment exceeds outstanding balance by " + left + " paise");

        Payment saved = payments.save(new Payment(plan, req.amountPaise(), req.mode(), req.reference(), currentUser.id()));
        return PaymentReceipt.from(saved, plan);                        // DTO, not the entity
    }
}`,
      output: `Behaviour (illustrative): POST /api/v1/fee-plans/10/payments {"amountPaise":1500000,"mode":"UPI","reference":"UTR123"}
-> 201 {"receiptNo":"R-000041","allocated":[{"no":2,"paidPaise":833332},{"no":3,"paidPaise":666668}],"outstandingPaise":500000}
A payment larger than the balance -> 422 application/problem+json, and nothing is written.`,
      steps: [
        'Illustrative; needs the entities, repositories and a MySQL database from the project structure above.',
        'The whole allocation runs in one transaction: if any step throws, every instalment update and the payment row roll back together.',
        'findByIdForUpdate uses a pessimistic lock (@Lock(PESSIMISTIC_WRITE)) so two counsellors recording payments at the same moment cannot both allocate against the same open balance.',
      ],
    },
    {
      title: 'Stateless security with roles and ownership',
      level: 'advanced',
      language: 'java',
      filename: 'SecurityConfig.java',
      code: `// Spring Boot 3.x, Spring Security 6 (illustrative)
@Configuration
@EnableMethodSecurity
public class SecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http, JwtAuthFilter jwtFilter) throws Exception {
        return http
            .csrf(csrf -> csrf.ignoringRequestMatchers("/api/v1/**"))      // bearer tokens; the refresh cookie is SameSite=Strict
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/login", "/api/v1/auth/refresh").permitAll()
                .requestMatchers("/v3/api-docs/**", "/swagger-ui/**").hasRole("ADMIN")
                .requestMatchers("/api/v1/**").authenticated()
                .anyRequest().denyAll())
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .build();
    }

    @Bean
    PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(12); }
}

@Service
@RequiredArgsConstructor
class ResultService {
    private final BatchRepository batches;
    private final ResultRepository results;

    @PreAuthorize("hasRole('TRAINER')")
    @Transactional
    public void enterMarks(long batchId, long testId, List<MarkEntry> marks, long trainerId) {
        // Ownership: role alone is not enough; the batch must belong to this trainer.
        Batch batch = batches.findByIdAndTrainerId(batchId, trainerId)
            .orElseThrow(() -> new NotFoundException("Batch " + batchId));   // 404 hides other trainers' batches
        marks.forEach(m -> results.upsert(testId, m.studentId(), m.marks(), batch.getId()));
    }
}`,
      output: `Behaviour (illustrative):
POST /api/v1/batches/7/tests/3/marks as TRAINER who owns batch 7 -> 204
POST /api/v1/batches/8/tests/3/marks as the same TRAINER (batch 8 is not theirs) -> 404
POST /api/v1/batches/7/tests/3/marks as STUDENT -> 403
Any /api/v1 call without a valid access token -> 401`,
      steps: [
        'Illustrative; JwtAuthFilter validates the access token\'s signature, expiry, issuer and audience before setting the SecurityContext.',
        'URL rules give coarse protection and @PreAuthorize gives role checks per method, but ownership needs data, so the repository query includes trainerId.',
        'Answering 404 instead of 403 for another trainer\'s batch avoids confirming that the ID exists; test both paths with @WithMockUser or a real token in an integration test.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Transactional on a public service method', note: 'wraps every write in one database transaction that commits or rolls back together' },
    { code: 'Page<StudentDto> findAll(spec, PageRequest.of(page, size, Sort.by("name")))', note: 'server-side pagination with a stable sort' },
    { code: 'spring.datasource.password: ${DB_PASSWORD}', note: 'secrets come from the environment, never from the repository' },
  ],
  realWorld: [
    'At TUC this is the Java full-stack capstone after the Spring Boot, Spring Security, JDBC and Hibernate modules; the Angular screens (login, student list, batch detail, marks entry, fee schedule) reuse the patterns from the Angular product management project.',
  ],
  mistakes: [
    { mistake: 'Storing fees as double, so 35000 / 3 produces rounding drift in receipts', fix: 'Store integer paise (BIGINT) and let the last instalment absorb the remainder.' },
    { mistake: 'Checking only the role, so any trainer can edit any batch\'s marks by changing the batch ID', fix: 'Add an ownership condition to the query (findByIdAndTrainerId) and test it.' },
    { mistake: 'Returning JPA entities from controllers, which leaks password_hash and triggers lazy-loading errors', fix: 'Map to DTO records in the service layer and return only those.' },
  ],
  bestPractices: [
    'Store money as integer paise and compute overdue status, never store it.',
    'Put ownership rules in the service layer and test them.',
    'Return DTOs, version the schema with migrations and keep secrets in the environment.',
  ],
  interview: [
    { level: 'beginner', question: 'Why is the TUC IMS split into controller, service and repository layers?', answer: 'Controllers handle HTTP and validation, services own transactions and business rules, and repositories handle persistence, so each rule lives in exactly one testable place.' },
    { level: 'beginner', question: 'How are the four IMS roles different in what they can see?', answer: 'ADMIN sees everything, COUNSELLOR handles admissions and payments, a TRAINER sees only batches assigned to them, and a STUDENT sees only their own profile, results and fee schedule.' },
    { level: 'intermediate', question: 'How do you model a fee plan with EMI instalments in MySQL?', answer: 'A fee_plans row per enrolment with total_paise, and an instalments table keyed by (plan_id, no) with due_on, amount_paise and paid_paise, with CHECK constraints keeping paid within amount.' },
    { level: 'intermediate', question: 'Why compute overdue status in a query instead of storing a status column?', answer: 'Overdue depends on today\'s date and the paid amount; a stored flag needs a scheduled job to stay correct and silently goes stale when that job fails, while a computed value is always right.' },
    { level: 'advanced', question: 'How do you stop two simultaneous payments from over-allocating one instalment?', answer: 'Run the allocation in one transaction and lock the fee plan row with SELECT ... FOR UPDATE (a pessimistic write lock), or use an @Version column and retry on optimistic lock failure.' },
    { level: 'scenario', question: 'A trainer reports seeing another trainer\'s students after a refactor. How do you investigate and fix it?', answer: 'Reproduce with an integration test using two trainer tokens, find the query that lost its trainerId condition, restore the ownership filter in the service query and keep the test as a regression guard.' },
    { level: 'production', question: 'What would you change before running the IMS in production for a real institute?', answer: 'Flyway-managed schema, secrets from a vault or environment, HTTPS only, rate-limited login, audit logs for payments, nightly MySQL backups with a tested restore, and monitoring on error rates.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Design the schema', task: 'Draw the ER diagram for users, students, batches, enrolments, machine tests, results, fee plans and instalments, then write V1__schema.sql with keys, unique pairs and CHECK constraints.', expected: 'A Flyway migration that creates every table on an empty MySQL 8 database and rejects a duplicate enrolment.' },
    { level: 'intermediate', title: 'Secure the batch APIs', task: 'Implement login, refresh and logout with JWT and BCrypt, then protect batch and marks endpoints with @PreAuthorize plus ownership queries.', expected: 'Integration tests proving 401 without a token, 403 for a student writing marks and 404 for a trainer reading another trainer\'s batch.' },
    { level: 'advanced', title: 'Ship the fee module end to end', task: 'Build the fee plan creation, payment allocation and dues report APIs, document them with springdoc-openapi and build the Angular fee schedule screen.', expected: 'A demo where a counsellor records a part payment and the student sees updated paid and overdue amounts.' },
  ],
  quiz: [
    { question: 'Where should the rule "a trainer may enter marks only for their own batch" be enforced?', options: ['In the Angular route guard', 'In the service layer, with an ownership condition in the query', 'In a CSS class that hides the button', 'In the README'], answer: 1, explanation: 'Front-end checks are bypassable; the server must check ownership on every request using the stored batch-to-trainer relation.' },
    { question: 'Why store fee amounts as integer paise?', options: ['Integers use less disk than decimals', 'Binary floating point cannot represent most rupee fractions exactly, so sums drift', 'MySQL has no decimal type', 'JSON cannot carry decimals'], answer: 1, explanation: 'Integer minor units make every addition and split exact; DECIMAL(12,2) is the other correct choice, double never is.' },
    { question: 'What should GET /api/v1/batches/8 return to a trainer who does not own batch 8?', options: ['200 with an empty body', '500', '404, so the response does not confirm the batch exists', '302 to the login page'], answer: 2, explanation: 'Returning 404 for records outside the caller\'s scope prevents ID probing; 403 is acceptable but reveals existence.' },
  ],
  diagrams: ['fullstack-architecture', 'jwt-auth', 'rest-request-lifecycle'],
};
