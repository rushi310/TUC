import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'database-configuration',
  title: 'MySQL and PostgreSQL Configuration',
  level: 'intermediate',
  minutes: 16,
  summary: 'Connecting Spring Boot to MySQL and PostgreSQL: data source properties, the HikariCP connection pool, why `ddl-auto` must not manage production schemas, and versioned schema migrations with Flyway.',

  definition: [
    'Boot creates a `DataSource` (HikariCP pool) from `spring.datasource.*` properties and a JDBC driver on the classpath; JPA settings live under `spring.jpa.*`.',
    'Flyway applies versioned SQL scripts (`V1__init.sql`, `V2__add_index.sql`) in order and records them in `flyway_schema_history`.',
  ],
  why: [
    'Schema changes must be reviewed, repeatable and identical in every environment; letting Hibernate alter tables automatically can drop data or diverge between environments.',
  ],
  internals: [
    '`spring.jpa.hibernate.ddl-auto` can be `none`, `validate`, `update`, `create` or `create-drop`; Boot defaults to `create-drop` only for embedded databases.',
    'Flyway runs at startup before JPA initialises, so entities always see the migrated schema.',
    'HikariCP\'s `maximum-pool-size` limits concurrent connections; the database must allow that many connections times the number of instances.',
  ],
  syntax: [
    {
      title: 'Hikari settings',
      level: 'intermediate',
      language: 'yaml',
      code: `spring.datasource.hikari:
  maximum-pool-size: 10
  connection-timeout: 3s`,
    },
  ],
  examples: [
    {
      title: 'PostgreSQL configuration',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: \${DB_USER:shop}
    password: \${DB_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
    properties:
      hibernate.jdbc.time_zone: UTC
# MySQL instead:
#   url: jdbc:mysql://localhost:3306/shop
#   driver: com.mysql:mysql-connector-j (runtime scope)`,
      output: `HikariPool-1 - Starting...
HikariPool-1 - Added connection org.postgresql.jdbc.PgConnection@3f1c...
HikariPool-1 - Start completed.`,
      steps: [
        'The driver class is detected from the URL; only the driver dependency is needed.',
        '`${DB_PASSWORD}` has no default, so a missing secret fails startup instead of using a weak value.',
        '`open-in-view: false` stops lazy loading during view rendering, which hides N+1 problems and holds connections longer.',
      ],
    },
    {
      title: 'Flyway migrations',
      level: 'intermediate',
      language: 'sql',
      filename: 'src/main/resources/db/migration',
      code: `-- V1__create_products.sql
create table products (
    id bigserial primary key,
    name varchar(120) not null,
    price_cents integer not null check (price_cents >= 0)
);

-- V2__add_product_sku.sql
alter table products add column sku varchar(40);
update products set sku = 'LEGACY-' || id where sku is null;
alter table products alter column sku set not null;
create unique index products_sku_uk on products (sku);`,
      output: `Migrating schema "public" to version "1 - create products"
Migrating schema "public" to version "2 - add product sku"
Successfully applied 2 migrations to schema "public", now at version v2`,
      steps: [
        'Adding `org.flywaydb:flyway-core` and `flyway-database-postgresql` is enough; Boot runs migrations at startup.',
        'V2 adds a required column safely: add nullable, backfill, then set not null.',
        'On the next start Flyway sees both versions in `flyway_schema_history` and does nothing.',
      ],
    },
    {
      title: 'Local database with Docker Compose support',
      level: 'advanced',
      language: 'yaml',
      filename: 'compose.yaml',
      code: `services:
  postgres:
    image: postgres:17
    environment:
      POSTGRES_DB: shop
      POSTGRES_USER: shop
      POSTGRES_PASSWORD: local-only-password
    ports:
      - "5432:5432"
# pom.xml: org.springframework.boot:spring-boot-docker-compose (optional, developmentOnly)`,
      output: `$ ./mvnw spring-boot:run
Using Docker Compose file compose.yaml
Container shop-postgres-1 Started
HikariPool-1 - Start completed.
Successfully applied 2 migrations to schema "public"`,
      steps: [
        'Boot\'s Docker Compose support (3.1+) starts the services and creates connection details automatically, so no datasource URL is needed locally.',
        'The password is only for a local throwaway container; real environments supply secrets externally.',
        'The same migrations run locally, in CI with Testcontainers and in production.',
      ],
    },
  ],
  lineByLine: [
    { code: 'spring.jpa.hibernate.ddl-auto=update in production', note: 'Unreviewed schema changes, no rollback, never drops columns. Use migrations and validate.' },
    { code: 'Editing V1__create_products.sql after it ran', note: 'Flyway\'s checksum check fails on startup. Add V3 instead.' },
  ],
  realWorld: [
    'Production runs three instances against PostgreSQL with pools of 10 connections each, Flyway migrations, and `ddl-auto=validate` to detect entity and schema mismatches at startup.',
  ],
  mistakes: [
    { mistake: 'Setting `maximum-pool-size: 200` "for performance".', fix: 'The database is overloaded; queues and timeouts grow.' },
    { mistake: 'Storing timestamps in the server\'s local time zone.', fix: 'Use UTC consistently.' },
  ],
  bestPractices: [
    'Use `ddl-auto=validate` (or `none`) with Flyway or Liquibase in every shared environment.',
    'Never edit an applied migration; add a new one.',
    'Size pools from measurements, not guesses; more connections are not faster.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Spring Boot create a `DataSource`?', answer: 'From `spring.datasource.url`, username and password and a JDBC driver on the classpath; it creates a HikariCP connection pool by default and detects the driver class from the URL.' },
    { level: 'beginner', question: 'What do the `ddl-auto` values mean and which should production use?', answer: '`create` and `create-drop` recreate the schema, `update` alters it, `validate` checks entities against it and `none` does nothing. Production should use `validate` or `none` with migrations managed by Flyway or Liquibase.' },
    { level: 'intermediate', question: 'How does Flyway decide which migrations to run?', answer: 'It scans versioned scripts, compares them with the `flyway_schema_history` table and applies the pending ones in version order, verifying checksums of those already applied.' },
    { level: 'intermediate', question: 'Why should an applied migration never be edited?', answer: 'Other environments have already run the old version; editing it changes the checksum, causes validation failures and leads to different schemas. Corrections go into a new migration.' },
    { level: 'advanced', question: 'How do you choose the connection pool size?', answer: 'Start small, around ten per instance, measure pool wait time and database load, and make sure pool size times instances stays within the database\'s connection limit; more connections often slow the database.' },
    { level: 'scenario', question: 'How do you add a NOT NULL column to a large production table without downtime?', answer: 'Add it nullable, deploy code that writes it, backfill in batches, then add the NOT NULL constraint in a later migration, possibly validating it separately to avoid long locks.' },
    { level: 'production', question: 'After scaling from 2 to 10 instances, the database rejects connections. What happened and what do you do?', answer: 'Each instance has its own pool, so total connections multiplied and exceeded `max_connections`. Reduce pool size per instance, use a server-side pooler such as PgBouncer, and size from measurements.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Configure PostgreSQL', task: 'Connect an application to PostgreSQL with secrets from environment variables.', expected: 'Startup fails without the password variable.' },
    { level: 'intermediate', title: 'Migrations', task: 'Create V1 and V2 migrations including a backfilled required column.', expected: 'Both apply and validate passes.' },
    { level: 'advanced', title: 'Pool sizing', task: 'Load-test with pool sizes 5, 10 and 50 and record latency.', expected: 'A report shows the effect.' },
  ],
  quiz: [
    { question: 'Which ddl-auto value suits production with Flyway?', options: ['update', 'create', 'validate'], answer: 2, explanation: 'Validate checks without changing the schema.' },
    { question: 'Where does Flyway record applied migrations?', options: ['flyway_schema_history', 'application.yml', 'pom.xml'], answer: 0, explanation: 'The history table stores versions and checksums.' },
    { question: 'What happens when you edit an applied migration?', options: ['It reruns', 'Checksum validation fails', 'Nothing'], answer: 1, explanation: 'Flyway detects the change.' },
  ],
  diagrams: [],
};
