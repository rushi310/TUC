import { DomainSyllabus } from '../../core/models/curriculum.models';
import { m, t } from './builder';

export const REST_API: DomainSyllabus = {
  id: 'rest-api',
  intro:
    'REST APIs are the contract between an Angular frontend and a Spring Boot or Express backend. This track teaches HTTP precisely, REST design, authentication and authorization, and the operational concerns — pagination, versioning, rate limiting, caching and documentation — that make APIs production-ready.',
  audience: 'Frontend and backend developers who design or consume APIs.',
  prerequisites: ['JavaScript async/await or Java fundamentals', 'JSON'],
  outcomes: [
    'Design resource-oriented APIs with correct methods and status codes',
    'Explain the full request lifecycle from browser to database and back',
    'Implement authentication with JWT, refresh tokens and OAuth2',
    'Document, test and evolve APIs safely',
  ],
  modules: [
    m(1, 'HTTP Fundamentals', { level: 'beginner', hours: 8, out: ['Read and reason about raw HTTP traffic'], src: ['TUC Backend · Week 2, Day 1', 'TUC Java · Month 6, Week 2'] }, [
      t('HTTP Fundamentals', 'Client-server model|HTTP/1.1, HTTP/2, HTTP/3|Statelessness|DNS and TLS overview'),
      t('HTTP Methods', 'GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS|Safe and idempotent methods|PUT vs PATCH'),
      t('Status Codes', '1xx–5xx classes|200, 201, 204|301, 304|400, 401, 403, 404, 409, 422, 429|500, 502, 503'),
      t('Headers', 'Content-Type and Accept|Authorization|Cache-Control and ETag|CORS headers'),
      t('Request and Response', 'Request line, headers, body|Response anatomy|Inspecting in DevTools and curl'),
      t('REST API Request Lifecycle', 'DNS → TLS → load balancer → server → middleware → controller → service → database → response', { id: 'request-lifecycle', level: 'intermediate' }),
    ]),
    m(2, 'REST Design', { level: 'intermediate', hours: 8, pre: ['HTTP Fundamentals'], out: ['Design consistent, evolvable APIs'] }, [
      t('REST Principles', 'Resources and representations|Uniform interface|Statelessness|HATEOAS (and why it is rare)'),
      t('API Design', 'Resource naming|Nested resources|Consistent response envelopes|Error format (RFC 9457)'),
      t('JSON', 'JSON conventions|Dates and numbers|Null vs absent fields'),
      t('Pagination', 'Offset vs cursor pagination|Page metadata|Link headers'),
      t('Filtering', 'Query parameter filters|Search endpoints'),
      t('Sorting', 'sort parameter conventions|Multi-field sort'),
      t('API Versioning', 'URL, header and media-type versioning|Breaking vs non-breaking changes'),
      t('File Uploads', 'multipart/form-data|Pre-signed URLs|Validating uploads'),
    ]),
    m(3, 'API Security', { level: 'advanced', hours: 10, pre: ['REST Design'], out: ['Secure APIs end to end'], src: ['TUC Backend · Week 5', 'TUC Java · Month 7, Weeks 3–4'] }, [
      t('Authentication', 'Sessions vs tokens|API keys|Basic auth|MFA'),
      t('Authorization', 'RBAC and ABAC|Ownership checks|Least privilege'),
      t('JWT', 'Structure and signing|Validation|Expiry|Where to store tokens in the browser|JWT authentication flow', { level: 'intermediate' }),
      t('Refresh Tokens', 'Short-lived access tokens|Rotation and reuse detection|HttpOnly cookies'),
      t('OAuth2', 'Authorization code + PKCE|Client credentials|OpenID Connect'),
      t('Validation', 'Validating input at the boundary|Schema validation'),
      t('Error Handling', 'Consistent error responses|Not leaking internals'),
      t('API Security', 'OWASP API Security Top 10|Injection|Broken object-level authorization|Mass assignment'),
      t('Rate Limiting', 'Fixed window, sliding window, token bucket|429 and Retry-After'),
    ]),
    m(4, 'Operating APIs', { level: 'intermediate', hours: 8, pre: ['API Security'], out: ['Cache, log, document and test APIs'] }, [
      t('Caching', 'HTTP caching headers|ETag and conditional requests|Server-side caching'),
      t('Logging', 'Access logs|Correlation ids|What not to log'),
      t('API Documentation', 'Why documentation matters|Contract-first vs code-first'),
      t('Swagger/OpenAPI', 'OpenAPI 3 structure|springdoc and swagger-ui-express|Generating clients', { id: 'openapi' }),
      t('Postman', 'Collections and environments|Tests and scripts|Newman in CI'),
      t('API Testing', 'Contract tests|Integration tests|Supertest and MockMvc', { id: 'testing' }),
    ]),
    m(5, 'Real-time APIs', { level: 'advanced', hours: 6, pre: ['Operating APIs'], out: ['Choose between polling, SSE and WebSockets'] }, [
      t('WebSockets', 'Handshake and frames|Socket.IO|Spring WebSocket|Scaling WebSockets'),
      t('Server-Sent Events', 'EventSource|One-way streaming|SSE vs WebSockets'),
    ]),
  ],
};

export const BACKEND: DomainSyllabus = {
  id: 'backend',
  intro:
    'Backend development is more than endpoints. This track connects the pieces: layered architecture, how Angular talks to both Spring Boot and Express backends, caching, background work, real-time communication, observability and configuration for production.',
  audience: 'Developers who can build a basic API and want to build complete, production-grade backends.',
  prerequisites: ['REST APIs', 'Either Spring Boot or Express.js'],
  outcomes: [
    'Structure backends into controllers, services and repositories',
    'Integrate Angular with Spring Boot and Express backends',
    'Add caching, queues and real-time features responsibly',
    'Run backends observably and securely in production',
  ],
  modules: [
    m(1, 'Backend Architecture', { level: 'intermediate', hours: 8, pre: ['REST APIs'], out: ['Design maintainable layered backends'] }, [
      t('Layered Architecture', 'Controller, service, repository|DTOs at boundaries|Dependency direction'),
      t('Clean and Hexagonal Architecture', 'Ports and adapters|Domain-centric design|When it is worth it'),
      t('Configuration Management', '12-factor config|Environment variables|Secrets managers'),
      t('Error Handling Strategy', 'Error taxonomy|Global handlers|Mapping errors to HTTP'),
    ]),
    m(2, 'Full-Stack Integration', { level: 'intermediate', hours: 10, pre: ['Backend Architecture', 'Angular HTTP'], out: ['Connect Angular to Spring Boot and Express'] }, [
      t('Browser-to-API Communication', 'Same-origin policy|CORS preflight|Cookies vs Authorization header|HttpClient → server → database flow', { level: 'intermediate' }),
      t('Angular with Spring Boot', 'Dev proxy configuration|CORS in Spring|JWT interceptor|Error mapping|Pagination contract'),
      t('Angular with Express', 'Dev proxy|cors middleware|Cookie-based refresh tokens|Uploads with progress'),
      t('Shared API Contracts', 'OpenAPI-generated clients|Versioned DTOs|Backward compatibility'),
    ]),
    m(3, 'Performance and Async Work', { level: 'advanced', hours: 10, pre: ['Full-Stack Integration'], out: ['Speed up and decouple backends'] }, [
      t('Caching Strategies', 'Cache-aside, write-through, write-behind|TTL and invalidation|Redis|Stampede protection'),
      t('Message Queues', 'Why queues|RabbitMQ and Kafka overview|At-least-once delivery|Idempotent consumers'),
      t('Background Jobs and Scheduling', 'Cron jobs|Job queues (BullMQ, Spring @Scheduled)|Retries'),
      t('Real-time Communication', 'Polling vs SSE vs WebSockets|Presence and rooms|Horizontal scaling with pub/sub'),
    ]),
    m(4, 'Production Backends', { level: 'advanced', hours: 8, pre: ['Performance and Async Work'], out: ['Operate backends with confidence'] }, [
      t('Observability', 'Structured logging|Metrics|Distributed tracing with OpenTelemetry|Alerting'),
      t('Backend Security Checklist', 'Input validation|Authn/authz|Secrets|Dependency scanning|Security headers'),
      t('Scalability Basics', 'Stateless services|Connection pooling|Horizontal scaling'),
    ]),
  ],
};

export const SQL: DomainSyllabus = {
  id: 'sql',
  intro:
    'Relational databases still run most business systems. You will design normalised schemas, write correct and fast queries, and understand transactions, isolation levels and indexes well enough to debug production issues. Examples use PostgreSQL and MySQL. Includes Month 4, Week 2 of the TUC Java syllabus.',
  audience: 'Every full-stack developer; required before JDBC and JPA.',
  prerequisites: ['Basic programming knowledge'],
  outcomes: [
    'Model data with keys, relationships and constraints',
    'Write joins, subqueries, CTEs and aggregates',
    'Use indexes and EXPLAIN to optimise queries',
    'Explain ACID, isolation levels and deadlocks',
  ],
  modules: [
    m(1, 'Relational Fundamentals', { level: 'beginner', hours: 6, out: ['Design tables with keys and constraints'], src: ['TUC Java · Month 4, Week 2'] }, [
      t('Relational Databases', 'Tables, rows, columns|RDBMS examples|SQL sublanguages: DDL, DML, DCL, TCL'),
      t('Tables', 'CREATE TABLE|SQL data types|ALTER and DROP'),
      t('Keys', 'Primary keys|Foreign keys|Natural vs surrogate keys|Composite keys'),
      t('Relationships', 'One-to-one|One-to-many|Many-to-many with junction tables'),
      t('Constraints', 'NOT NULL, UNIQUE, CHECK, DEFAULT|Referential actions'),
    ]),
    m(2, 'Querying', { level: 'beginner', hours: 12, pre: ['Relational Fundamentals'], out: ['Write correct queries for reports'], src: ['TUC Java · Month 4, Week 2'] }, [
      t('SELECT', 'WHERE and ORDER BY|DISTINCT|LIMIT/OFFSET|NULL handling'),
      t('INSERT', 'Single and multi-row inserts|INSERT ... SELECT|Upserts'),
      t('UPDATE', 'Conditional updates|UPDATE with joins'),
      t('DELETE', 'DELETE vs TRUNCATE|Soft deletes'),
      t('Aggregate Functions', 'COUNT, SUM, AVG, MIN, MAX|GROUP BY|HAVING'),
      t('Joins', 'INNER JOIN|LEFT and RIGHT JOIN|FULL OUTER JOIN|Self joins|Cross joins'),
      t('Subqueries', 'Scalar, row and table subqueries|Correlated subqueries|EXISTS vs IN'),
      t('CTEs', 'WITH clauses|Recursive CTEs'),
      t('Window Functions', 'ROW_NUMBER, RANK, DENSE_RANK|PARTITION BY|Running totals'),
    ]),
    m(3, 'Database Objects', { level: 'intermediate', hours: 6, pre: ['Querying'], out: ['Use views, procedures and functions appropriately'] }, [
      t('Views', 'Simple and materialized views|Security through views'),
      t('Stored Procedures', 'Creating procedures|Parameters|Pros and cons'),
      t('Functions', 'Scalar and table functions|Built-in functions'),
      t('Triggers', 'BEFORE/AFTER triggers|Audit tables|Pitfalls'),
    ]),
    m(4, 'Design and Performance', { level: 'intermediate', hours: 8, pre: ['Querying'], out: ['Normalise schemas and tune queries'], src: ['TUC Java · Month 4, Week 2 (indexes)'] }, [
      t('Normalization', '1NF, 2NF, 3NF, BCNF|Denormalization trade-offs'),
      t('Indexes', 'B-tree indexes|Composite index column order|Covering indexes|When indexes hurt'),
      t('Query Optimization', 'EXPLAIN and EXPLAIN ANALYZE|Sargable predicates|N+1 queries from ORMs'),
    ]),
    m(5, 'Transactions and Concurrency', { level: 'advanced', hours: 8, pre: ['Design and Performance'], out: ['Reason about concurrent data access'], src: ['TUC Java · Month 4, Week 2 (transactions, commit, rollback)'] }, [
      t('Transactions', 'BEGIN, COMMIT, ROLLBACK|Savepoints|Autocommit'),
      t('ACID', 'Atomicity|Consistency|Isolation|Durability and the WAL'),
      t('Isolation Levels', 'Read uncommitted, read committed, repeatable read, serializable|Dirty, non-repeatable and phantom reads|MVCC'),
      t('Deadlocks', 'How deadlocks form|Detection|Lock ordering'),
      t('PostgreSQL and MySQL Fundamentals', 'Installation and clients|Differences that matter|JSON columns|Backups'),
    ]),
  ],
};
