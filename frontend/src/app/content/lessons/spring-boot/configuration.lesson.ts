import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'configuration',
  title: 'Configuration',
  level: 'intermediate',
  minutes: 16,
  summary: 'Configuring Spring Boot applications with `application.properties` and YAML, binding settings to typed `@ConfigurationProperties` classes with validation, and the order in which external sources override each other.',

  definition: [
    'Externalised configuration means the same build runs in every environment, with settings supplied from files, environment variables, command-line arguments or a configuration server.',
    '`@ConfigurationProperties` binds a group of properties with a common prefix to a typed object, usually a record.',
  ],
  why: [
    'Hard-coded URLs, limits and credentials force a rebuild per environment and leak secrets into source control.',
  ],
  internals: [
    'Boot builds an `Environment` with ordered property sources; later, more specific sources win: command-line arguments over environment variables over profile files over `application.yml`.',
    'Relaxed binding maps `orders.max-items`, `ORDERS_MAXITEMS` and `orders.maxItems` to the same field.',
    '`@Value("${...}")` injects single values; `@ConfigurationProperties` is preferred for groups because it is typed, validated and documented.',
  ],
  syntax: [
    {
      title: 'Precedence in one line',
      level: 'beginner',
      language: 'text',
      code: `command line > environment variables > application-{profile}.yml > application.yml > @PropertySource > defaults`,
    },
  ],
  examples: [
    {
      title: 'properties versus YAML',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `# Same settings as application.properties:
# server.port=8081
# spring.datasource.url=jdbc:postgresql://localhost:5432/orders
# orders.max-items=50
server:
  port: 8081
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/orders
orders:
  max-items: 50
  payment:
    base-url: https://payments.example.test
    timeout: 3s`,
      output: `Tomcat started on port 8081 (http)`,
      steps: [
        'YAML nests keys; properties repeat the prefix. Both produce the same flat keys.',
        'Durations such as `3s` and data sizes such as `10MB` are converted automatically when bound to `Duration` or `DataSize`.',
        'Indentation in YAML is significant; a wrong level silently creates a different key.',
      ],
    },
    {
      title: 'Typed and validated settings',
      level: 'intermediate',
      language: 'java',
      filename: 'OrdersProperties.java',
      code: `import jakarta.validation.constraints.*;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.validation.annotation.Validated;
import java.net.URI;
import java.time.Duration;

@Validated
@ConfigurationProperties(prefix = "orders")
record OrdersProperties(@Min(1) @Max(500) int maxItems, Payment payment) {
    record Payment(@NotNull URI baseUrl, @NotNull Duration timeout) { }
}

@Configuration
@EnableConfigurationProperties(OrdersProperties.class)
class OrdersConfig { }

// in a service: OrdersService(OrdersProperties props) { ... props.payment().timeout() ... }`,
      output: `With orders.max-items=50: maxItems=50, payment.timeout=PT3S
With orders.max-items=0 the application fails to start:
  Binding to target OrdersProperties failed:
    Property: orders.maxItems  Value: "0"  Reason: must be greater than or equal to 1`,
      steps: [
        'A record binds through its constructor, so the configuration object is immutable.',
        '`@Validated` turns configuration mistakes into a clear startup failure instead of a runtime bug.',
        'Adding `spring-boot-configuration-processor` generates metadata so IDEs autocomplete the keys.',
      ],
    },
    {
      title: 'Overriding from the environment',
      level: 'advanced',
      language: 'text',
      filename: 'terminal',
      code: `$ export ORDERS_MAXITEMS=200
$ export ORDERS_PAYMENT_BASEURL=https://payments.internal
$ java -jar orders.jar --orders.payment.timeout=5s`,
      output: `orders.maxItems = 200                       (from environment variable)
orders.payment.baseUrl = https://payments.internal  (from environment variable)
orders.payment.timeout = PT5S               (from command line)`,
      steps: [
        'Environment variable names are the property name in upper case with dots replaced by underscores and dashes removed.',
        'In containers, environment variables or mounted files (`spring.config.import=configtree:/run/secrets/`) are the usual way to inject settings.',
        'The `/actuator/env` endpoint shows which source supplied each value; it must be secured because it can reveal configuration.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Value("${orders.max-items}") int maxItems; in ten classes', note: 'Scattered and untyped; bind once with @ConfigurationProperties.' },
    { code: 'spring.datasource.password=Secret123 in application.yml', note: 'Committed to Git. Supply it from the environment or a secret store.' },
  ],
  realWorld: [
    'An orders service reads its payment gateway URL, timeout and retry count from properties, overridden by environment variables in Kubernetes.',
  ],
  mistakes: [
    { mistake: 'Wrong YAML indentation.', fix: 'The key ends up under another prefix and the default is used silently.' },
    { mistake: 'Using `@ConfigurationProperties` without enabling it.', fix: 'Add `@EnableConfigurationProperties` or `@ConfigurationPropertiesScan`.' },
  ],
  bestPractices: [
    'Group related settings in a `@ConfigurationProperties` record with `@Validated` constraints so bad configuration fails at startup.',
    'Keep defaults in `application.yml` and supply environment-specific values from the environment.',
    'Never put passwords or API keys in committed files.',
  ],
  interview: [
    { level: 'beginner', question: 'What does externalised configuration mean in Spring Boot?', answer: 'The application reads settings from outside the code, such as files, environment variables and command-line arguments, so the same artifact runs in every environment with different values.' },
    { level: 'beginner', question: 'What is the difference between `@Value` and `@ConfigurationProperties`?', answer: '`@Value` injects one expression at a time with no structure. `@ConfigurationProperties` binds a whole prefix to a typed object with relaxed binding, validation, IDE metadata and constructor binding to immutable records.' },
    { level: 'intermediate', question: 'In what order do the main property sources override each other?', answer: 'Command-line arguments win over Java system properties, which win over OS environment variables, which win over profile-specific files, which win over `application.properties`/`yml`, which win over defaults.' },
    { level: 'intermediate', question: 'What is relaxed binding?', answer: 'Boot matches property names regardless of format: `max-items`, `maxItems`, `max_items` and the environment variable `MAXITEMS` all bind to the field `maxItems`.' },
    { level: 'advanced', question: 'How do you make the application refuse to start with invalid configuration?', answer: 'Annotate the `@ConfigurationProperties` class with `@Validated` and add Bean Validation constraints; binding errors and constraint violations stop startup with a clear message.' },
    { level: 'scenario', question: 'A property set in Kubernetes seems to be ignored. How do you debug it?', answer: 'Check the environment variable name mapping, look at `/actuator/env` or `configprops` in a safe environment to see the winning source, check for a command-line argument or profile file with higher precedence, and verify the pod actually received the variable.' },
    { level: 'production', question: 'How would you handle database passwords and API keys in a Spring Boot deployment?', answer: 'Keep them out of Git and images, inject them at runtime from a secret manager, Kubernetes secrets as environment variables or config trees, rotate them, and make sure they are not printed by logging or exposed by actuator endpoints.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Typed settings', task: 'Move three `@Value` fields into a validated properties record.', expected: 'Invalid values stop startup.' },
    { level: 'intermediate', title: 'Precedence', task: 'Set the same property in YAML, an environment variable and the command line and record which wins.', expected: 'The command line value wins.' },
    { level: 'advanced', title: 'Secret out', task: 'Remove a password from `application.yml` and supply it from the environment.', expected: 'The repository contains no secret.' },
  ],
  quiz: [
    { question: 'Which source has the highest precedence of these?', options: ['application.yml', 'Environment variable', 'Command-line argument'], answer: 2, explanation: 'Command-line arguments override the others.' },
    { question: 'Which annotation makes configuration constraints checked at startup?', options: ['@Valid on the field', '@Validated on the properties class', '@Checked'], answer: 1, explanation: '@Validated triggers validation during binding.' },
    { question: 'Which environment variable binds to `orders.max-items`?', options: ['orders-max-items', 'ORDERS_MAXITEMS', 'ORDERS.MAX.ITEMS'], answer: 1, explanation: 'Upper case, dots to underscores, dashes removed.' },
  ],
  diagrams: [],
};
