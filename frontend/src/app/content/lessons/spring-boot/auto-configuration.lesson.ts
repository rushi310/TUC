import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'auto-configuration',
  title: 'Auto-configuration',
  level: 'intermediate',
  minutes: 16,
  summary: 'How Spring Boot configures beans automatically with conditional configuration classes, how your own beans take precedence, and how to read the conditions report to see why something was or was not configured.',

  definition: [
    'Auto-configuration is a set of `@AutoConfiguration` classes that Boot applies after your configuration, each guarded by conditions on the classpath, existing beans and properties.',
  ],
  why: [
    'It gives sensible defaults, such as a `DataSource`, `ObjectMapper` and `DispatcherServlet`, while letting you replace any of them by defining your own bean.',
  ],
  internals: [
    'Boot lists auto-configuration classes in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`; `@EnableAutoConfiguration` imports them.',
    'Conditions such as `@ConditionalOnClass`, `@ConditionalOnMissingBean` and `@ConditionalOnProperty` decide whether each class or bean method applies.',
    'User configuration is processed first, so `@ConditionalOnMissingBean` sees your beans and backs off.',
  ],
  syntax: [
    {
      title: 'Excluding an auto-configuration',
      level: 'beginner',
      language: 'java',
      code: `@SpringBootApplication(exclude = DataSourceAutoConfiguration.class)`,
    },
  ],
  examples: [
    {
      title: 'Overriding a default bean',
      level: 'beginner',
      language: 'java',
      filename: 'JsonConfig.java',
      code: `import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.boot.autoconfigure.jackson.Jackson2ObjectMapperBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class JsonConfig {
    @Bean
    Jackson2ObjectMapperBuilderCustomizer isoDates() {
        return builder -> builder.featuresToDisable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    }
}
// GET /api/v1/orders/1 returning a record with LocalDate created`,
      output: `{"id":1,"created":"2026-03-14"}`,
      steps: [
        'Boot\'s Jackson auto-configuration still builds the `ObjectMapper`, applying every customizer bean.',
        'A customizer keeps Boot\'s other defaults, such as module registration; defining your own `ObjectMapper` bean would drop them.',
        'The same result is available with the property `spring.jackson.serialization.write-dates-as-timestamps=false`.',
      ],
    },
    {
      title: 'Writing a conditional auto-configuration',
      level: 'intermediate',
      language: 'java',
      filename: 'AuditAutoConfiguration.java',
      code: `// --- AuditAutoConfiguration.java (library module)
package com.example.audit;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.*;
import org.springframework.context.annotation.Bean;

@AutoConfiguration
@ConditionalOnClass(AuditLog.class)
@ConditionalOnProperty(prefix = "audit", name = "enabled", havingValue = "true", matchIfMissing = true)
public class AuditAutoConfiguration {
    @Bean
    @ConditionalOnMissingBean
    AuditLog auditLog() { return new ConsoleAuditLog(); }
}

// --- src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
com.example.audit.AuditAutoConfiguration`,
      output: `audit.enabled not set, no AuditLog bean in the app -> ConsoleAuditLog created
application defines its own AuditLog bean         -> the auto-configured one backs off
audit.enabled=false                               -> no AuditLog bean at all`,
      steps: [
        'The imports file is how Boot 3 discovers auto-configuration classes (the old `spring.factories` key is no longer used for this).',
        '`@ConditionalOnMissingBean` makes the library\'s bean a default that applications can replace.',
        '`matchIfMissing = true` enables the feature unless someone turns it off.',
      ],
    },
    {
      title: 'Reading the conditions report',
      level: 'advanced',
      language: 'text',
      filename: 'terminal',
      code: `$ java -jar app.jar --debug`,
      output: `============================
CONDITIONS EVALUATION REPORT
============================
Positive matches:
   DataSourceAutoConfiguration matched:
      - @ConditionalOnClass found required classes 'javax.sql.DataSource', 'org.springframework.jdbc.datasource.embedded.EmbeddedDatabaseType'
Negative matches:
   MongoAutoConfiguration:
      Did not match:
         - @ConditionalOnClass did not find required class 'com.mongodb.client.MongoClient'`,
      steps: [
        '`--debug` prints which auto-configurations applied (positive) and which did not and why (negative).',
        'A missing bean usually appears in the negative list with the failed condition, such as a missing class or property.',
        'With Actuator, the same data is available at `/actuator/conditions` (secure it).',
      ],
    },
  ],
  lineByLine: [
    { code: '@Bean ObjectMapper objectMapper() { return new ObjectMapper(); }', note: 'Replaces Boot\'s configured mapper and loses its modules and settings. Use a customizer.' },
    { code: '@ConditionalOnBean(DataSource.class) on a user configuration class', note: 'Ordering is not guaranteed for user configuration; use such conditions only in auto-configuration classes.' },
  ],
  realWorld: [
    'Adding the PostgreSQL driver and `spring.datasource.url` is enough for Boot to create a HikariCP pool, JPA `EntityManagerFactory` and transaction manager.',
  ],
  mistakes: [
    { mistake: 'Assuming auto-configuration is magic that cannot be inspected.', fix: 'Read the conditions report.' },
    { mistake: 'Adding a starter "just in case".', fix: 'Every starter on the classpath may activate more auto-configuration.' },
  ],
  bestPractices: [
    'Customise defaults through properties or customizer beans before replacing whole beans.',
    'Use `--debug` or the `conditions` actuator endpoint when something is unexpectedly configured or missing.',
    'Exclude an auto-configuration explicitly rather than fighting it with workarounds.',
  ],
  interview: [
    { level: 'beginner', question: 'What is auto-configuration in Spring Boot?', answer: 'Configuration classes that Boot applies automatically, each guarded by conditions, to create beans that the application probably needs based on its classpath, existing beans and properties.' },
    { level: 'beginner', question: 'How does Boot know which auto-configuration classes exist?', answer: 'They are listed in `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` files in the jars on the classpath, which `@EnableAutoConfiguration` loads.' },
    { level: 'intermediate', question: 'What does `@ConditionalOnMissingBean` achieve?', answer: 'The auto-configured bean is only created when the application has not defined a bean of that type, so applications can replace defaults simply by declaring their own bean.' },
    { level: 'intermediate', question: 'How can you turn off a specific auto-configuration?', answer: 'With `exclude` on `@SpringBootApplication` or `@EnableAutoConfiguration`, or with the `spring.autoconfigure.exclude` property, which also works per profile.' },
    { level: 'advanced', question: 'Why are user configuration classes processed before auto-configuration?', answer: 'So that conditions like `@ConditionalOnMissingBean` in auto-configuration can see the user\'s beans and back off, which makes the defaults predictable and overridable.' },
    { level: 'scenario', question: 'The application unexpectedly tries to connect to a database at startup. How do you find out why?', answer: 'Run with `--debug` and check the conditions report: a JDBC driver or JPA starter on the classpath triggers `DataSourceAutoConfiguration`. Remove the dependency or exclude the auto-configuration.' },
    { level: 'production', question: 'Your team ships an internal library used by twenty services. How do you package its default configuration?', answer: 'As an auto-configuration module with conditional beans and `@ConfigurationProperties`, listed in the imports file, ideally with a starter that pulls it in, so services get defaults and can override them.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Conditions report', task: 'Start an application with `--debug` and explain three positive and three negative matches.', expected: 'Each explanation names the condition.' },
    { level: 'intermediate', title: 'Customizer', task: 'Change Jackson date output with a customizer and with a property.', expected: 'Both produce ISO dates.' },
    { level: 'advanced', title: 'Own auto-configuration', task: 'Write an auto-configuration that registers a greeting bean unless the app defines one.', expected: 'A test shows both cases.' },
  ],
  quiz: [
    { question: 'When does a bean marked `@ConditionalOnMissingBean` get created?', options: ['Always', 'When no bean of that type exists yet', 'Only in tests'], answer: 1, explanation: 'It backs off when the application defines one.' },
    { question: 'Which flag prints the conditions evaluation report?', options: ['--trace-beans', '--debug', '--verbose'], answer: 1, explanation: '--debug enables the report.' },
    { question: 'Where does Boot 3 list auto-configuration classes?', options: ['web.xml', 'AutoConfiguration.imports', 'application.yml'], answer: 1, explanation: 'The imports file in META-INF/spring.' },
  ],
  diagrams: ['spring-boot-lifecycle'],
};
