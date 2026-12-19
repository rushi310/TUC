import { DomainSyllabus } from '../../core/models/curriculum.models';
import { m, t } from './builder';

/** Months 5–7 of the TUC Java syllabus plus industry additions. */

export const HIBERNATE_JPA: DomainSyllabus = {
  id: 'hibernate-jpa',
  intro:
    'JPA is the Java standard for object-relational mapping; Hibernate is its most widely used implementation. You will map entities and relationships, understand the persistence context and entity lifecycle, and learn to avoid the performance traps (N+1, eager loading) that appear in every interview.',
  audience: 'Java developers comfortable with JDBC and SQL.',
  prerequisites: ['JDBC', 'SQL joins and transactions'],
  outcomes: [
    'Map entities and relationships with JPA annotations',
    'Explain the entity lifecycle and persistence context',
    'Query with JPQL and Criteria API',
    'Detect and fix N+1 and lazy-loading problems',
  ],
  modules: [
    m(1, 'ORM Fundamentals', { level: 'intermediate', hours: 6, pre: ['JDBC'], out: ['Explain ORM and when to use it'], src: ['TUC Java · Month 5, Week 1'] }, [
      t('ORM Fundamentals', 'Object-relational impedance mismatch|JDBC vs ORM|Hibernate introduction|JPA vs Hibernate'),
      t('Entities', '@Entity, @Table|@Id, @GeneratedValue|@Column|Embeddables'),
      t('Entity Lifecycle', 'Transient, managed, detached, removed|Persistence context|Dirty checking|flush and commit', { level: 'advanced' }),
      t('EntityManager', 'persist, find, merge, remove|Repository concept'),
    ]),
    m(2, 'Relationships', { level: 'intermediate', hours: 8, pre: ['ORM Fundamentals'], out: ['Map all relationship types correctly'], src: ['TUC Java · Month 5, Week 2'] }, [
      t('Entity Relationships', 'Owning vs inverse side|mappedBy|Join columns and join tables'),
      t('One-to-One', '@OneToOne|Shared primary key'),
      t('One-to-Many', '@OneToMany and @ManyToOne|Bidirectional helpers'),
      t('Many-to-Many', '@ManyToMany|Join entity alternative'),
      t('Cascade Types', 'PERSIST, MERGE, REMOVE, ALL|orphanRemoval|Cascade pitfalls'),
    ]),
    m(3, 'Querying and Performance', { level: 'advanced', hours: 10, pre: ['Relationships'], out: ['Write efficient queries and transactions'], src: ['TUC Java · Month 5, Week 3'] }, [
      t('JPQL', 'Entity-based queries|Parameters|Joins and fetch joins|Projections'),
      t('HQL', 'Hibernate Query Language extensions'),
      t('Criteria API', 'Type-safe dynamic queries|Specifications in Spring Data'),
      t('Fetch Types', 'FetchType.LAZY vs EAGER defaults'),
      t('Lazy vs Eager Loading', 'Proxies|LazyInitializationException|Choosing a strategy'),
      t('N+1 Problem', 'How it happens|Detecting it in logs|Fetch joins, entity graphs, batch fetching'),
      t('JPA Transactions', 'Transaction boundaries|Optimistic locking with @Version|Pagination', { id: 'transactions' }),
      t('Practice: Student Records with JPA', 'Map Student and Course|CRUD through EntityManager'),
    ]),
  ],
};

export const SPRING: DomainSyllabus = {
  id: 'spring',
  intro:
    'Spring Framework is the foundation under Spring Boot. Understanding the IoC container, dependency injection, bean lifecycle and proxies makes everything in Boot — auto-configuration, @Transactional, security — explainable instead of magical.',
  audience: 'Java developers moving to enterprise development.',
  prerequisites: ['Core Java OOP and interfaces', 'Advanced Java: reflection and annotations'],
  outcomes: [
    'Explain IoC and dependency injection',
    'Configure beans with annotations and Java config',
    'Describe the bean lifecycle and scopes',
    'Use AOP and understand Spring MVC request handling',
  ],
  modules: [
    m(1, 'Spring Core', { level: 'intermediate', hours: 10, pre: ['Core Java'], out: ['Wire applications with the IoC container'], src: ['TUC Java · Month 5, Week 4'] }, [
      t('IoC', 'Inversion of control|Container responsibilities|BeanFactory vs ApplicationContext', { id: 'ioc' }),
      t('Dependency Injection', 'Constructor injection|Setter injection|Field injection and why to avoid it|Resolving ambiguity with @Qualifier and @Primary'),
      t('Beans', '@Component, @Service, @Repository|@Configuration and @Bean|Bean scopes'),
      t('Bean Lifecycle', 'Instantiation|Dependency injection|@PostConstruct and @PreDestroy|BeanPostProcessor'),
      t('ApplicationContext', 'Creating contexts|Environment and properties|Events'),
      t('Spring Configuration', 'Annotation config|Java config|Component scanning|Profiles'),
    ]),
    m(2, 'AOP and Web', { level: 'advanced', hours: 8, pre: ['Spring Core'], out: ['Apply cross-cutting concerns and understand MVC'] }, [
      t('AOP', 'Aspects, advice, pointcuts|Proxy-based AOP|How @Transactional works|Self-invocation pitfall', { id: 'aop' }),
      t('Spring MVC', 'DispatcherServlet|Handler mapping|Controllers|View resolution vs REST|Request lifecycle'),
    ]),
  ],
};

export const SPRING_BOOT: DomainSyllabus = {
  id: 'spring-boot',
  intro:
    'Spring Boot makes production-grade Spring applications fast to build. You will create layered REST APIs backed by MySQL/PostgreSQL, with validation, error handling, pagination, logging, tests and documentation — exactly what Months 6–7 of the TUC syllabus require.',
  audience: 'Java developers who know Spring Core, JPA and REST basics.',
  prerequisites: ['Spring Framework', 'Hibernate & JPA', 'REST API fundamentals'],
  outcomes: [
    'Create database-backed REST APIs with a clean layered structure',
    'Validate input and return consistent error responses',
    'Implement pagination, sorting, filtering and transactions',
    'Test, document and monitor a Spring Boot service',
  ],
  modules: [
    m(1, 'Spring Boot Setup', { level: 'intermediate', hours: 6, pre: ['Spring Framework'], out: ['Create and configure a Boot project'], src: ['TUC Java · Month 6, Week 1'] }, [
      t('Spring Boot Fundamentals', 'What Boot adds|Project creation with Spring Initializr|Project structure|Embedded server|Application startup'),
      t('Auto-configuration', 'Conditional beans|@SpringBootApplication|Debugging auto-config report'),
      t('Starters', 'spring-boot-starter-web, data-jpa, validation, security|Dependency management'),
      t('Configuration', 'application.properties and YAML|@ConfigurationProperties|Externalised config'),
      t('Profiles', 'dev, test, prod profiles|Profile-specific properties'),
    ]),
    m(2, 'REST APIs with Spring Boot', { level: 'intermediate', hours: 10, pre: ['Spring Boot Setup'], out: ['Expose REST endpoints with correct HTTP semantics'], src: ['TUC Java · Month 6, Week 2'] }, [
      t('REST Controllers', '@RestController|@RequestMapping|@GetMapping, @PostMapping, @PutMapping, @PatchMapping, @DeleteMapping|ResponseEntity and status codes'),
      t('Request Mapping', 'Path variables|Request parameters|Request body|Headers'),
      t('Spring Boot Request Lifecycle', 'Filter chain|DispatcherServlet|Argument resolution|Message converters', { id: 'request-lifecycle', level: 'advanced' }),
    ]),
    m(3, 'Database Integration', { level: 'intermediate', hours: 10, pre: ['REST APIs with Spring Boot'], out: ['Persist data through a layered architecture'], src: ['TUC Java · Month 6, Week 3'] }, [
      t('Spring Data JPA', 'JpaRepository|Derived query methods|@Query|Specifications'),
      t('Services', 'Business logic layer|Transaction boundaries'),
      t('Repositories', 'Repository interfaces|Custom repository methods'),
      t('DTOs', 'Entity vs DTO|Mapping with MapStruct or manual mappers|Records as DTOs'),
      t('MySQL and PostgreSQL Configuration', 'Datasource properties|ddl-auto and migrations with Flyway', { id: 'database-configuration' }),
    ]),
    m(4, 'Validation and Error Handling', { level: 'intermediate', hours: 8, pre: ['Database Integration'], out: ['Return consistent, validated API responses'], src: ['TUC Java · Month 6, Week 4'] }, [
      t('Validation', 'Bean Validation: @Valid, @NotBlank, @Email, @Size|Custom constraints|Service-layer validation'),
      t('Exception Handling', 'Custom exceptions|@ControllerAdvice and @ExceptionHandler|ProblemDetail (RFC 9457)|Consistent response structures'),
      t('Project: Student Management REST API', 'Complete CRUD with MySQL|Validation and global errors', { id: 'student-management-api' }),
    ]),
    m(5, 'Advanced API Development', { level: 'advanced', hours: 10, pre: ['Validation and Error Handling'], out: ['Build production-ready APIs'], src: ['TUC Java · Month 7, Week 1', 'TUC Java · Month 9, Week 2'] }, [
      t('Pagination', 'Pageable|Page vs Slice|Page response DTOs'),
      t('Sorting', 'Sort parameters|Whitelisting sortable fields'),
      t('Searching and Filtering', 'Query parameters|Specifications|Dynamic filters'),
      t('Transactions', '@Transactional|Propagation and isolation|Rollback rules|Self-invocation'),
      t('Logging', 'SLF4J and Logback|Log levels|Structured logging|Correlation ids'),
      t('Secrets and Environment Configuration', 'Environment variables|Keeping secrets out of Git', { id: 'secrets' }),
      t('Actuator', 'Health and metrics endpoints|Securing actuator'),
      t('API Documentation', 'springdoc-openapi|Swagger UI|Documenting DTOs'),
    ]),
    m(6, 'Testing Spring Boot', { level: 'advanced', hours: 8, pre: ['Advanced API Development'], out: ['Test each layer appropriately'], src: ['TUC Java · Month 7, Week 2'] }, [
      t('Spring Boot Testing', 'JUnit 5 fundamentals|Mockito: mocks and dependency isolation|Service tests|@WebMvcTest controller tests|@DataJpaTest|@SpringBootTest integration tests|Testcontainers', { id: 'testing' }),
    ]),
  ],
};

export const SPRING_SECURITY: DomainSyllabus = {
  id: 'spring-security',
  intro:
    'Spring Security protects Spring applications through a chain of servlet filters. You will configure authentication and authorization, store passwords safely, issue and validate JWTs, and secure a real Student Management API with Admin and Faculty roles.',
  audience: 'Spring Boot developers building authenticated APIs.',
  prerequisites: ['Spring Boot', 'REST APIs: authentication concepts'],
  outcomes: [
    'Explain the security filter chain',
    'Implement stateless JWT authentication',
    'Enforce role-based and method-level authorization',
    'Configure CORS and CSRF correctly for SPAs',
  ],
  modules: [
    m(1, 'Security Fundamentals', { level: 'advanced', hours: 8, pre: ['Spring Boot'], out: ['Configure authentication and protect endpoints'], src: ['TUC Java · Month 7, Week 3'] }, [
      t('Authentication', 'Authentication vs authorization|AuthenticationManager|UserDetailsService|Authentication providers'),
      t('Security Filters', 'SecurityFilterChain|Filter order|Custom filters'),
      t('Password Encoding', 'BCrypt|PasswordEncoder|Why never to store plain passwords'),
      t('Authorization', 'Roles and authorities|requestMatchers rules|Endpoint protection'),
    ]),
    m(2, 'Token-based Security', { level: 'advanced', hours: 10, pre: ['Security Fundamentals'], out: ['Secure APIs with JWT and RBAC'], src: ['TUC Java · Month 7, Week 4'] }, [
      t('JWT', 'JWT structure|Login API|Token generation and validation|Authentication filter|Token expiration'),
      t('Role-based Access', 'Admin and Faculty roles|Practical: secure the Student Management API'),
      t('Method Security', '@EnableMethodSecurity|@PreAuthorize|Ownership checks'),
    ]),
    m(3, 'Web Security', { level: 'advanced', hours: 8, pre: ['Token-based Security'], out: ['Integrate securely with browser clients'] }, [
      t('OAuth2', 'OAuth2 roles and flows|Resource server|Login with an identity provider'),
      t('CORS', 'Same-origin policy|CorsConfigurationSource|Angular dev proxy'),
      t('CSRF', 'When CSRF applies|Cookie vs header tokens|Stateless APIs'),
      t('Secure API Development', 'OWASP API Top 10|Rate limiting|Security review checklist'),
    ]),
  ],
};
