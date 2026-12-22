import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring',
  topicId: 'spring-configuration',
  title: 'Spring Configuration',
  level: 'intermediate',
  minutes: 16,
  summary: 'Configuring a Spring application with annotations, Java configuration, component scanning and profiles, and keeping environment-specific values out of code.',

  definition: [
    'Annotation configuration places metadata on the classes themselves (`@Component`, `@Autowired`); Java configuration declares beans in `@Configuration` classes with `@Bean` methods.',
    'Component scanning searches packages for stereotype-annotated classes; profiles activate beans and property files only for specific environments.',
  ],
  why: [
    'Configuration decides which implementation runs where: an in-memory store in tests, a real database in production, a fake payment gateway in development.',
  ],
  internals: [
    '`@ComponentScan` without arguments scans the package of the annotated class and all sub-packages; that is why the main class of a Boot application sits in the root package.',
    '`@Profile("dev")` on a class or `@Bean` method registers it only when the profile is active; `!prod` negates; profiles are activated with `spring.profiles.active`.',
    '`@Import` pulls other configuration classes in explicitly; `@Conditional` variants decide registration based on classes, beans or properties.',
    'XML configuration is still supported but rarely used in new projects.',
  ],
  syntax: [
    {
      title: 'Scanning a package',
      level: 'beginner',
      language: 'java',
      code: `@Configuration
@ComponentScan("com.example.shop")
class AppConfig { }`,
    },
    {
      title: 'A profile-specific bean',
      level: 'intermediate',
      language: 'java',
      code: `@Bean @Profile("dev")
MailSender mailSender() { return new LoggingMailSender(); }`,
    },
    {
      title: 'Activating a profile',
      level: 'advanced',
      language: 'bash',
      code: `java -Dspring.profiles.active=prod -jar shop.jar`,
    },
  ],
  examples: [
    {
      title: 'Annotation-based configuration',
      level: 'beginner',
      language: 'java',
      filename: 'ShopApp.java',
      code: `package com.example.shop;

import org.springframework.context.annotation.*;
import org.springframework.stereotype.*;

@Repository class ProductRepository { String find(long id) { return "Pen"; } }
@Service class ProductService {
    private final ProductRepository repo;
    ProductService(ProductRepository repo) { this.repo = repo; }
    String name(long id) { return repo.find(id); }
}

@Configuration
@ComponentScan       // scans com.example.shop and sub-packages
public class ShopApp {
    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(ShopApp.class)) {
            System.out.println(ctx.getBean(ProductService.class).name(1));
        }
    }
}`,
      output: `Pen`,
      steps: [
        'The configuration class itself contains no bean definitions; scanning finds them.',
        'A class in `com.example.other` would not be found unless that package is added to the scan.',
        'Annotation configuration keeps wiring close to the classes; Java configuration keeps it in one place.',
      ],
    },
    {
      title: 'Java configuration with profiles',
      level: 'intermediate',
      language: 'java',
      filename: 'MailConfig.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;

interface MailSender { String send(String to, String text); }
record LoggingMailSender() implements MailSender {
    public String send(String to, String text) { return "[log] to " + to + ": " + text; }
}
record SmtpMailSender(String host) implements MailSender {
    public String send(String to, String text) { return "[smtp " + host + "] to " + to; }
}

@Configuration
class MailConfig {
    @Bean @Profile("!prod")
    MailSender devMail() { return new LoggingMailSender(); }

    @Bean @Profile("prod")
    MailSender prodMail(Environment env) { return new SmtpMailSender(env.getRequiredProperty("SMTP_HOST")); }

    public static void main(String[] args) {
        for (String profile : new String[] {"dev", "prod"}) {
            try (var ctx = new AnnotationConfigApplicationContext()) {
                ctx.getEnvironment().setActiveProfiles(profile);
                ctx.register(MailConfig.class);
                ctx.refresh();
                System.out.println(profile + " -> " + ctx.getBean(MailSender.class).send("asha@example.org", "hi"));
            }
        }
    }
}
// SMTP_HOST=smtp.internal set as an environment variable`,
      output: `dev -> [log] to asha@example.org: hi
prod -> [smtp smtp.internal] to asha@example.org`,
      steps: [
        'Exactly one `MailSender` exists per profile, so injection points stay unqualified.',
        '`!prod` covers development, test and any other profile; only production uses SMTP.',
        '`getRequiredProperty` fails at startup if the host is missing, instead of sending mail to `null`.',
      ],
    },
    {
      title: 'Conditional and imported configuration',
      level: 'advanced',
      language: 'java',
      filename: 'ModularConfig.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.context.annotation.Conditional;
import org.springframework.context.annotation.ConditionContext;
import org.springframework.core.type.AnnotatedTypeMetadata;

class CacheEnabled implements Condition {
    public boolean matches(ConditionContext ctx, AnnotatedTypeMetadata md) {
        return ctx.getEnvironment().getProperty("cache.enabled", Boolean.class, false);
    }
}

interface PriceCache { String kind(); }

@Configuration
class CacheConfig {
    @Bean @Conditional(CacheEnabled.class)
    PriceCache memoryCache() { return () -> "in-memory cache"; }
}

@Configuration
@Import(CacheConfig.class)
class ModularConfig {
    public static void main(String[] args) {
        for (String flag : new String[] {"false", "true"}) {
            System.setProperty("cache.enabled", flag);
            try (var ctx = new AnnotationConfigApplicationContext(ModularConfig.class)) {
                System.out.println("cache.enabled=" + flag + " -> " +
                    ctx.getBeanProvider(PriceCache.class).getIfAvailable(() -> () -> "no cache").kind());
            }
        }
    }
}`,
      output: `cache.enabled=false -> no cache
cache.enabled=true -> in-memory cache`,
      steps: [
        '`@Import` pulls in `CacheConfig` explicitly, without scanning.',
        'The custom `Condition` decides at startup whether the bean is registered at all.',
        'Spring Boot\'s auto-configuration is built from exactly these pieces: imported configuration classes guarded by conditions.',
      ],
    },
  ],
  lineByLine: [
    { code: '@ComponentScan("com")', note: 'Scans every library under `com` and slows startup. Scan your own root package only.' },
    { code: 'spring.datasource.password=Secret123 (committed)', note: 'Secrets leak through the repository. Use environment variables or a vault.' },
  ],
  realWorld: [
    'A notification bean is a logging fake in `dev`, an SMTP sender in `prod`, and the SMTP host comes from an environment variable.',
  ],
  mistakes: [
    { mistake: 'Putting the main class in a sub-package.', fix: 'Beans in sibling packages are not found.' },
    { mistake: 'Activating several overlapping profiles that each define the same bean.', fix: 'Model differences with properties and keep profiles few.' },
  ],
  bestPractices: [
    'Place the main configuration class in the root package and avoid scanning huge third-party packages.',
    'Keep secrets out of property files in the repository; provide them through environment variables or a secret store.',
    'Use profiles for real environment differences only; too many profile combinations make configurations untestable.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between annotation-based and Java-based configuration?', answer: 'Annotation-based configuration puts stereotypes and injection annotations on the classes and relies on scanning. Java-based configuration declares beans in `@Configuration` classes with `@Bean` methods, useful for library classes and explicit wiring.' },
    { level: 'beginner', question: 'How does component scanning decide which classes become beans?', answer: 'It scans the given base packages (by default the package of the configuration class) for classes annotated with `@Component` or a stereotype derived from it, applying include and exclude filters.' },
    { level: 'intermediate', question: 'What are Spring profiles and how are they activated?', answer: 'Named groups of beans and properties that are only active in certain environments. They are activated with `spring.profiles.active` as a property, environment variable or programmatically through the `Environment`.' },
    { level: 'intermediate', question: 'What does `@Conditional` do?', answer: 'It registers a bean or configuration only if a `Condition` matches at startup, for example a property value, a class on the classpath or the absence of another bean. Spring Boot\'s `@ConditionalOn...` annotations build on it.' },
    { level: 'advanced', question: 'When would you use `@Import` instead of component scanning?', answer: 'When configuration classes live outside the scanned packages or should be included deliberately, such as optional modules, test configurations or library configuration that must not be picked up by accident.' },
    { level: 'scenario', question: 'A bean exists in tests but is missing in production. How do you debug it?', answer: 'Compare the active profiles and properties of both environments, check `@Profile` and conditions on the bean, and start production with `--debug` to see the conditions report, which lists every configuration that did or did not match and why.' },
    { level: 'production', question: 'Your team must deploy the same artefact to dev, staging and production with different databases and credentials. How do you configure it?', answer: 'One build artefact, configuration through profile-specific property files for non-secret values, environment variables or a secret manager for credentials, and no environment logic in code. Startup validates required properties.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Profile switch', task: 'Create dev and prod beans for a payment gateway and switch them with a property.', expected: 'Each profile starts with exactly one gateway.' },
    { level: 'intermediate', title: 'Conditional feature', task: 'Register a caching bean only when a property is true.', expected: 'The application starts in both cases and uses a fallback without the bean.' },
    { level: 'advanced', title: 'Externalise secrets', task: 'Move a database password from a property file to an environment variable.', expected: 'The repository contains no secret and the application still starts.' },
  ],
  quiz: [
    { question: 'What does `@ComponentScan` without arguments scan?', options: ['The whole classpath', 'The package of the annotated class and below', 'Nothing'], answer: 1, explanation: 'It starts at the declaring class\'s package.' },
    { question: 'What does `@Profile("!prod")` mean?', options: ['Only prod', 'Every profile except prod', 'No profile'], answer: 1, explanation: '`!` negates a profile expression.' },
    { question: 'How are environment-specific secrets best provided?', options: ['In a committed properties file', 'In Java constants', 'Environment variables or a secret store'], answer: 2, explanation: 'Secrets stay out of the repository.' },
  ],
  diagrams: [],
};
