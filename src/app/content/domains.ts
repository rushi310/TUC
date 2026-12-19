import { DomainMeta, DomainSyllabus } from '../core/models/curriculum.models';

const JAVA_REF = { label: 'TUC Java Developer · 9-Month Syllabus', url: 'https://javasyllabustuc.vercel.app/' };
const NODE_REF = {
  label: 'TUC Backend Curriculum · Node.js, Express.js & MongoDB',
  url: 'https://nodejs-expressjs-and-mongodb-backen.vercel.app/',
};

/** Always-loaded domain catalogue. Order defines sidebar order. */
export const DOMAINS: DomainMeta[] = [
  { id: 'html', title: 'HTML', shortTitle: 'HTML', group: 'Frontend', mark: 'H', hue: 18, summary: 'Document structure, semantics, forms, accessibility and how the browser turns markup into a DOM.' },
  { id: 'css', title: 'CSS', shortTitle: 'CSS', group: 'Frontend', mark: 'C', hue: 205, summary: 'The cascade, box model, Flexbox, Grid, responsive design, animation and maintainable CSS architecture.' },
  { id: 'javascript', title: 'JavaScript', shortTitle: 'JavaScript', group: 'Frontend', mark: 'JS', hue: 50, summary: 'The language from fundamentals to closures, prototypes, the event loop, async code and browser APIs.' },
  { id: 'typescript', title: 'TypeScript', shortTitle: 'TypeScript', group: 'Frontend', mark: 'TS', hue: 215, summary: 'Static types for JavaScript: inference, narrowing, generics, utility and mapped types, tsconfig.' },
  { id: 'angular', title: 'Angular 22', shortTitle: 'Angular', group: 'Frontend', mark: 'A', hue: 345, summary: 'Modern Angular: standalone components, signals, DI, router, forms, HttpClient, RxJS, SSR and testing.' },
  { id: 'core-java', title: 'Core Java', shortTitle: 'Core Java', group: 'Java & Spring', mark: 'J', hue: 25, summary: 'Java syntax, OOP, strings, collections, exceptions, generics and Java 8+ functional programming.', reference: JAVA_REF },
  { id: 'advanced-java', title: 'Advanced Java', shortTitle: 'Advanced Java', group: 'Java & Spring', mark: 'AJ', hue: 10, summary: 'JVM internals, memory and GC, concurrency, reflection, I/O, design patterns and SOLID.', reference: JAVA_REF },
  { id: 'jdbc', title: 'JDBC', shortTitle: 'JDBC', group: 'Java & Spring', mark: 'DB', hue: 190, summary: 'Connecting Java to relational databases safely: drivers, PreparedStatement, transactions, pooling.', reference: JAVA_REF },
  { id: 'hibernate-jpa', title: 'Hibernate & JPA', shortTitle: 'Hibernate/JPA', group: 'Java & Spring', mark: 'HB', hue: 160, summary: 'ORM fundamentals, entity lifecycle, relationships, fetching strategies, JPQL and the N+1 problem.', reference: JAVA_REF },
  { id: 'spring', title: 'Spring Framework', shortTitle: 'Spring', group: 'Java & Spring', mark: 'SF', hue: 120, summary: 'IoC container, dependency injection, bean lifecycle, configuration, AOP and Spring MVC.', reference: JAVA_REF },
  { id: 'spring-boot', title: 'Spring Boot', shortTitle: 'Spring Boot', group: 'Java & Spring', mark: 'SB', hue: 100, summary: 'Auto-configuration, REST controllers, layered architecture, Spring Data JPA, validation, testing.', reference: JAVA_REF },
  { id: 'spring-security', title: 'Spring Security', shortTitle: 'Spring Security', group: 'Java & Spring', mark: 'SS', hue: 140, summary: 'Filter chain, authentication, authorization, BCrypt, JWT, method security, OAuth2, CORS and CSRF.', reference: JAVA_REF },
  { id: 'nodejs', title: 'Node.js', shortTitle: 'Node.js', group: 'Node.js Backend', mark: 'N', hue: 105, summary: 'V8, libuv, the event loop, modules, core APIs, streams, async patterns, processes and deployment.', reference: NODE_REF },
  { id: 'expressjs', title: 'Express.js', shortTitle: 'Express.js', group: 'Node.js Backend', mark: 'EX', hue: 0, summary: 'Routing, middleware, layered REST architecture, auth, validation, uploads, security and testing.', reference: NODE_REF },
  { id: 'mongodb', title: 'MongoDB', shortTitle: 'MongoDB', group: 'Node.js Backend', mark: 'M', hue: 135, summary: 'Documents and BSON, CRUD, operators, indexes, aggregation, schema design, Mongoose, transactions.', reference: NODE_REF },
  { id: 'rest-api', title: 'REST APIs', shortTitle: 'REST APIs', group: 'Backend & APIs', mark: 'API', hue: 260, summary: 'HTTP, REST constraints, resource design, status codes, auth, pagination, versioning, OpenAPI.' },
  { id: 'backend', title: 'Backend Development', shortTitle: 'Backend', group: 'Backend & APIs', mark: 'BE', hue: 280, summary: 'Layered architecture, caching, queues, real-time, logging, and connecting Angular to Spring Boot and Express.' },
  { id: 'sql', title: 'SQL & Databases', shortTitle: 'SQL', group: 'Data', mark: 'SQL', hue: 200, summary: 'Relational modelling, queries, joins, CTEs, indexes, normalization, transactions and isolation.' },
  { id: 'git', title: 'Git & GitHub', shortTitle: 'Git/GitHub', group: 'Engineering', mark: 'G', hue: 12, summary: 'Git internals and daily workflow, branching, rebasing, recovery, pull requests and GitHub Actions.' },
  { id: 'system-design', title: 'System Design', shortTitle: 'System Design', group: 'Engineering', mark: 'SD', hue: 230, summary: 'Scaling, caching, data partitioning, consistency, messaging, reliability and complete case studies.' },
  { id: 'microservices', title: 'Microservices', shortTitle: 'Microservices', group: 'Engineering', mark: 'MS', hue: 300, summary: 'Service boundaries, communication, gateways, discovery, sagas, resilience and observability.' },
  { id: 'testing', title: 'Testing', shortTitle: 'Testing', group: 'Engineering', mark: 'T', hue: 170, summary: 'Unit, integration and E2E testing with Vitest/Jest, Jasmine, Supertest, JUnit, Mockito and Playwright.' },
  { id: 'devops', title: 'DevOps & Deployment', shortTitle: 'DevOps', group: 'Engineering', mark: 'DO', hue: 220, summary: 'Linux, CI/CD, Docker, Compose, Kubernetes, AWS fundamentals, Nginx, monitoring and releases.' },
  { id: 'projects', title: 'Full-Stack Projects', shortTitle: 'Projects', group: 'Career', mark: 'P', hue: 40, summary: 'Beginner to advanced projects with requirements, architecture, schemas, APIs, tests and deployment.' },
  { id: 'interview', title: 'Interview Preparation', shortTitle: 'Interview Prep', group: 'Career', mark: 'IQ', hue: 320, summary: 'Question banks by level, scenario and production questions, coding rounds and project storytelling.' },
];

export const DOMAIN_GROUPS = [...new Set(DOMAINS.map((d) => d.group))];

/** Lazy syllabus loaders. Each file is code-split into its own chunk. */
export const SYLLABUS_LOADERS: Record<string, () => Promise<DomainSyllabus>> = {
  html: () => import('./syllabus/frontend').then((m) => m.HTML),
  css: () => import('./syllabus/frontend').then((m) => m.CSS),
  javascript: () => import('./syllabus/frontend').then((m) => m.JAVASCRIPT),
  typescript: () => import('./syllabus/frontend').then((m) => m.TYPESCRIPT),
  angular: () => import('./syllabus/angular').then((m) => m.ANGULAR),
  'core-java': () => import('./syllabus/java').then((m) => m.CORE_JAVA),
  'advanced-java': () => import('./syllabus/java').then((m) => m.ADVANCED_JAVA),
  jdbc: () => import('./syllabus/java').then((m) => m.JDBC),
  'hibernate-jpa': () => import('./syllabus/spring').then((m) => m.HIBERNATE_JPA),
  spring: () => import('./syllabus/spring').then((m) => m.SPRING),
  'spring-boot': () => import('./syllabus/spring').then((m) => m.SPRING_BOOT),
  'spring-security': () => import('./syllabus/spring').then((m) => m.SPRING_SECURITY),
  nodejs: () => import('./syllabus/node').then((m) => m.NODEJS),
  expressjs: () => import('./syllabus/node').then((m) => m.EXPRESSJS),
  mongodb: () => import('./syllabus/node').then((m) => m.MONGODB),
  'rest-api': () => import('./syllabus/backend').then((m) => m.REST_API),
  backend: () => import('./syllabus/backend').then((m) => m.BACKEND),
  sql: () => import('./syllabus/backend').then((m) => m.SQL),
  git: () => import('./syllabus/engineering').then((m) => m.GIT),
  'system-design': () => import('./syllabus/engineering').then((m) => m.SYSTEM_DESIGN),
  microservices: () => import('./syllabus/engineering').then((m) => m.MICROSERVICES),
  testing: () => import('./syllabus/engineering').then((m) => m.TESTING),
  devops: () => import('./syllabus/engineering').then((m) => m.DEVOPS),
  projects: () => import('./syllabus/career').then((m) => m.PROJECTS),
  interview: () => import('./syllabus/career').then((m) => m.INTERVIEW),
};
