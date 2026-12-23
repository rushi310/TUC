import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'profiles',
  title: 'Profiles',
  level: 'intermediate',
  minutes: 14,
  summary: 'Spring profiles for dev, test and prod: activating profiles, profile-specific property files and documents, profile-conditional beans, and what should and should not differ between environments.',

  definition: [
    'A profile is a named set of configuration and beans that is only active when the profile is activated, for example with `spring.profiles.active=prod`.',
  ],
  why: [
    'Environments differ in databases, logging and integrations; profiles keep those differences explicit while sharing one codebase and one artifact.',
  ],
  internals: [
    'Boot loads `application.yml` first and then `application-{profile}.yml` for each active profile, with later profiles overriding earlier ones.',
    'A single YAML file can contain several documents separated by `---` with `spring.config.activate.on-profile`.',
    '`@Profile("dev")` on a `@Component` or `@Bean` registers it only when that profile is active; `!prod` negates.',
  ],
  syntax: [
    {
      title: 'Activating profiles',
      level: 'beginner',
      language: 'text',
      code: `java -jar app.jar --spring.profiles.active=prod
SPRING_PROFILES_ACTIVE=prod java -jar app.jar`,
    },
  ],
  examples: [
    {
      title: 'Profile-specific files',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `# --- application.yml (shared defaults)
spring:
  application:
    name: orders
logging:
  level:
    root: INFO

# --- application-dev.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/orders_dev
logging:
  level:
    com.example: DEBUG

# --- application-prod.yml
spring:
  datasource:
    url: \${DB_URL}
    username: \${DB_USER}
    password: \${DB_PASSWORD}`,
      output: `$ ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
The following 1 profile is active: "dev"`,
      steps: [
        'Shared values stay in `application.yml`; each profile file only contains the differences.',
        '`${DB_URL}` placeholders take the values from the environment, so the prod file contains no secrets.',
        'The startup log always states the active profiles; check it first when behaviour surprises you.',
      ],
    },
    {
      title: 'Profile-specific beans',
      level: 'intermediate',
      language: 'java',
      filename: 'MailConfig.java',
      code: `import org.springframework.context.annotation.*;

interface MailSender { void send(String to, String text); }

class SmtpMailSender implements MailSender {
    public void send(String to, String text) { /* real SMTP call */ }
}

class LoggingMailSender implements MailSender {
    public void send(String to, String text) { System.out.println("[dev mail] to=" + to + " text=" + text); }
}

@Configuration
class MailConfig {
    @Bean @Profile("prod")
    MailSender smtp() { return new SmtpMailSender(); }

    @Bean @Profile("!prod")
    MailSender logging() { return new LoggingMailSender(); }
}
// with profile dev: mailSender.send("asha@example.test", "Order 17 shipped")`,
      output: `[dev mail] to=asha@example.test text=Order 17 shipped`,
      steps: [
        'Exactly one `MailSender` exists in every environment, so injection never fails.',
        '`!prod` covers dev, test and no profile at all, so developers never send real email by accident.',
        'Prefer a property (`mail.mode=smtp|log`) when the choice is a feature switch rather than an environment.',
      ],
    },
    {
      title: 'Multi-document YAML and profile groups',
      level: 'advanced',
      language: 'yaml',
      filename: 'application.yml',
      code: `spring:
  profiles:
    group:
      prod: "prod-db,prod-observability"
---
spring:
  config:
    activate:
      on-profile: prod-db
  datasource:
    hikari:
      maximum-pool-size: 20
---
spring:
  config:
    activate:
      on-profile: prod-observability
management:
  endpoints:
    web:
      exposure:
        include: health,info,prometheus`,
      output: `$ SPRING_PROFILES_ACTIVE=prod java -jar orders.jar
The following 3 profiles are active: "prod", "prod-db", "prod-observability"`,
      steps: [
        'A profile group activates several profiles with one name.',
        'Each `---` document applies only when its `on-profile` condition matches.',
        'Small, focused profiles composed by groups are easier to reason about than one huge prod file.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Profile("dev") on the only DataSource bean', note: 'No data source in other environments; startup fails.' },
    { code: 'spring.profiles.active=dev in application.yml', note: 'Every environment, including production, starts with dev unless overridden.' },
  ],
  realWorld: [
    'Developers run with `dev` (local PostgreSQL in Docker, debug logging), CI with `test` (Testcontainers), and production with `prod` (values from the environment).',
  ],
  mistakes: [
    { mistake: 'Different code paths for each environment.', fix: 'Tests in one environment no longer prove behaviour in another; keep differences to configuration.' },
    { mistake: 'Copying the full configuration into each profile file.', fix: 'Put only differences there.' },
  ],
  bestPractices: [
    'Keep profiles few and about environments; feature switches belong in properties.',
    'Never make production behaviour depend on a profile being absent; set it explicitly.',
    'Production secrets do not belong in `application-prod.yml`; that file only references environment variables.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a Spring profile?', answer: 'A named group of beans and properties that is only active when the profile is activated, used to adapt configuration to environments such as dev, test and prod without changing code.' },
    { level: 'beginner', question: 'How can you activate a profile?', answer: 'With `spring.profiles.active` as a command-line argument, system property or environment variable `SPRING_PROFILES_ACTIVE`, with `@ActiveProfiles` in tests, or programmatically on `SpringApplication`.' },
    { level: 'intermediate', question: 'How do profile-specific property files work?', answer: 'Boot reads `application.yml` and then `application-{profile}.yml` for each active profile; values in profile files override the defaults, and later active profiles override earlier ones.' },
    { level: 'intermediate', question: 'What does `@Profile("!prod")` mean?', answer: 'The bean is registered whenever the `prod` profile is not active, including when no profile is active.' },
    { level: 'advanced', question: 'What are profile groups for?', answer: 'They let one profile name activate several smaller profiles, such as `prod` activating `prod-db` and `prod-observability`, which keeps configuration modular.' },
    { level: 'scenario', question: 'Production accidentally used the dev database. How could that happen and how do you prevent it?', answer: 'The dev profile or a dev default was active because no profile was set or `spring.profiles.active=dev` was committed. Prevent it by never defaulting to dev in shared files, setting the profile explicitly in deployment, having no real defaults for connection settings, and logging active profiles.' },
    { level: 'production', question: 'How much should environments differ, and what belongs in profiles?', answer: 'As little as possible: endpoints, credentials references, pool sizes and logging levels. Business behaviour should be identical, otherwise tests in staging prove nothing about production.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Three profiles', task: 'Create dev, test and prod configuration for the data source and logging.', expected: 'Each profile connects to its own database.' },
    { level: 'intermediate', title: 'Safe mail', task: 'Provide a logging mail sender for every non-prod profile.', expected: 'Running with dev never contacts SMTP.' },
    { level: 'advanced', title: 'Group', task: 'Split prod settings into two profiles combined by a group.', expected: 'The startup log lists three profiles.' },
  ],
  quiz: [
    { question: 'Which file is loaded when the `dev` profile is active?', options: ['Only application-dev.yml', 'application.yml and application-dev.yml', 'dev.properties'], answer: 1, explanation: 'Profile files add to the defaults.' },
    { question: 'When is a `@Profile("!prod")` bean created?', options: ['Only with dev', 'Never', 'Whenever prod is not active'], answer: 2, explanation: 'The `!` negates the profile, so the bean is created whenever the `prod` profile is not active.' },
    { question: 'Where should production passwords come from?', options: ['application-prod.yml in Git', 'The environment or a secret store', 'A test profile'], answer: 1, explanation: 'Profile files reference secrets, not contain them.' },
  ],
  diagrams: [],
};
