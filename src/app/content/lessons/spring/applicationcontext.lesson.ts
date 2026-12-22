import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring',
  topicId: 'applicationcontext',
  title: 'ApplicationContext',
  level: 'intermediate',
  minutes: 16,
  summary: 'Creating and closing an `ApplicationContext`, reading properties through the `Environment`, and publishing and listening to application events.',

  definition: [
    '`ApplicationContext` is Spring\'s central container interface; implementations such as `AnnotationConfigApplicationContext` or the web contexts Spring Boot creates hold all beans of an application.',
    'The `Environment` combines active profiles and property sources (system properties, environment variables, property files) behind one lookup API.',
  ],
  why: [
    'Most applications never create a context by hand, but understanding it explains startup failures, property precedence and how components communicate through events.',
  ],
  internals: [
    '`refresh()` reads definitions, runs `BeanFactoryPostProcessor`s, registers `BeanPostProcessor`s, initialises the message source and event multicaster, creates singletons and publishes `ContextRefreshedEvent`.',
    'Property sources are searched in order; the first source that defines a key wins, which is how environment variables override file values.',
    'Events published with `ApplicationEventPublisher` are delivered synchronously in the publisher\'s thread by default; `@TransactionalEventListener` waits for the transaction to commit.',
    'Contexts can form a hierarchy: a child sees beans of its parent but not the other way round.',
  ],
  syntax: [
    {
      title: 'Creating and closing',
      level: 'beginner',
      language: 'java',
      code: `try (var ctx = new AnnotationConfigApplicationContext(AppConfig.class)) {
    ctx.getBean(App.class).run();
}`,
    },
    {
      title: 'Reading a property',
      level: 'intermediate',
      language: 'java',
      code: `String url = env.getRequiredProperty("billing.url");`,
    },
    {
      title: 'An event after commit',
      level: 'advanced',
      language: 'java',
      code: `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
void send(OrderPlaced e) { mail.confirm(e.orderId()); }`,
    },
  ],
  examples: [
    {
      title: 'Context with a property source',
      level: 'beginner',
      language: 'java',
      filename: 'EnvApp.java',
      code: `import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component
class Greeting {
    private final String text;
    Greeting(@Value("\${greeting.text:Hello}") String text) { this.text = text; }
    String text() { return text; }
}

@Configuration @ComponentScan
@PropertySource("classpath:app.properties")     // greeting.text=Welcome
class EnvApp {
    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(EnvApp.class)) {
            Environment env = ctx.getEnvironment();
            System.out.println(ctx.getBean(Greeting.class).text());
            System.out.println(env.getProperty("greeting.text"));
            System.out.println(env.getProperty("missing.key", "fallback"));
        }
    }
}
// started with: java -Dgreeting.text=Hi EnvApp`,
      output: `Hi
Hi
fallback`,
      steps: [
        'The system property overrides the value in `app.properties` because system properties are searched first.',
        '`@Value` with `:Hello` supplies a default when no source defines the key.',
        '`env.getProperty` with a default avoids `null` for optional settings.',
      ],
    },
    {
      title: 'Publishing and listening to events',
      level: 'intermediate',
      language: 'java',
      filename: 'EventsApp.java',
      code: `import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.*;
import org.springframework.context.event.ContextRefreshedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

record UserRegistered(String email) { }

@Component
class Registration {
    private final ApplicationEventPublisher events;
    Registration(ApplicationEventPublisher events) { this.events = events; }
    void register(String email) {
        System.out.println("saved " + email);
        events.publishEvent(new UserRegistered(email));
        System.out.println("register() returns");
    }
}

@Component
class WelcomeMail {
    @EventListener void on(UserRegistered e) { System.out.println("welcome mail to " + e.email()); }
}

@Component
class StartupLog {
    @EventListener void on(ContextRefreshedEvent e) { System.out.println("context refreshed"); }
}

@Configuration @ComponentScan
class EventsApp {
    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(EventsApp.class)) {
            ctx.getBean(Registration.class).register("asha@example.org");
        }
    }
}`,
      output: `context refreshed
saved asha@example.org
welcome mail to asha@example.org
register() returns`,
      steps: [
        '`ContextRefreshedEvent` is published by the context itself at the end of `refresh()`.',
        'The listener runs synchronously, before `publishEvent` returns, in the same thread.',
        'A failing listener would therefore propagate its exception into `register`; use `@Async` or after-commit listeners for independent side effects.',
      ],
    },
    {
      title: 'Parent and child contexts',
      level: 'advanced',
      language: 'java',
      filename: 'Hierarchy.java',
      code: `import org.springframework.context.annotation.*;

class SharedClock { }
class WebHandler { }

@Configuration class RootConfig { @Bean SharedClock clock() { return new SharedClock(); } }
@Configuration class WebConfig { @Bean WebHandler handler() { return new WebHandler(); } }

class Hierarchy {
    public static void main(String[] args) {
        try (var parent = new AnnotationConfigApplicationContext(RootConfig.class);
             var child = new AnnotationConfigApplicationContext()) {
            child.setParent(parent);
            child.register(WebConfig.class);
            child.refresh();

            System.out.println("child sees clock: " + (child.getBean(SharedClock.class) != null));
            System.out.println("parent sees handler: " + parent.containsBean("handler"));
        }
    }
}`,
      output: `child sees clock: true
parent sees handler: false`,
      steps: [
        'A child context resolves beans it does not have from its parent.',
        'The parent never sees child beans; this keeps shared services independent of web components.',
        'Classic Spring MVC applications used this split (root context plus `DispatcherServlet` context); Spring Boot normally uses one context.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new AnnotationConfigApplicationContext(Config.class); // never closed', note: '`@PreDestroy` never runs and resources leak. Use try-with-resources.' },
    { code: 'System.getenv("DB_URL") inside a service', note: 'Bypasses profiles, defaults and tests. Inject a property.' },
  ],
  realWorld: [
    'After an order is committed, an event triggers the confirmation email; the order code knows nothing about email.',
  ],
  mistakes: [
    { mistake: 'Sending emails in a plain `@EventListener` before the transaction commits.', fix: 'A rollback still sends the mail; use `@TransactionalEventListener`.' },
    { mistake: 'Expecting event listeners to run in parallel.', fix: 'They are synchronous unless an executor is configured or `@Async` is used.' },
  ],
  bestPractices: [
    'Close contexts you create (`try`-with-resources or `registerShutdownHook`).',
    'Read configuration with `@ConfigurationProperties` or `Environment`, not `System.getenv` scattered through the code.',
    'Use `@TransactionalEventListener(phase = AFTER_COMMIT)` for side effects that must only happen when data is saved.',
  ],
  interview: [
    { level: 'beginner', question: 'What happens during `ApplicationContext.refresh()`?', answer: 'Bean definitions are loaded, bean factory post-processors run (for example property placeholder resolution), bean post-processors are registered, message source and event infrastructure are set up, non-lazy singletons are created and `ContextRefreshedEvent` is published.' },
    { level: 'beginner', question: 'What is the Spring `Environment`?', answer: 'An abstraction over active profiles and an ordered list of property sources, such as system properties, environment variables and files, that the application queries with `getProperty`.' },
    { level: 'intermediate', question: 'How do Spring application events work?', answer: 'A bean publishes an object through `ApplicationEventPublisher`; the multicaster finds all listeners whose parameter type matches and calls them, synchronously in the same thread by default.' },
    { level: 'intermediate', question: 'What is the difference between `@EventListener` and `@TransactionalEventListener`?', answer: '`@EventListener` runs immediately when the event is published. `@TransactionalEventListener` is bound to the surrounding transaction and by default runs after commit, so it does not fire for rolled-back work.' },
    { level: 'advanced', question: 'Why would an application have a context hierarchy?', answer: 'To share infrastructure beans across several child contexts, for example several servlets or modules, while keeping their own beans isolated. Children see parent beans, not siblings or vice versa.' },
    { level: 'scenario', question: 'Customers receive confirmation emails for orders that were never saved. What is the likely cause and fix?', answer: 'The email is sent from a synchronous `@EventListener` or directly in the transaction before commit, and the transaction later rolled back. Moving it to `@TransactionalEventListener(phase = AFTER_COMMIT)`, ideally with an outbox for reliability, fixes it.' },
    { level: 'production', question: 'In production a property has a different value than in `application.properties`, but nobody changed the file. How do you find out why?', answer: 'Another property source with higher precedence defines it, typically an environment variable or command-line argument. The actuator `env` endpoint (secured) or `Environment.getPropertySources()` shows which source wins.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Property precedence', task: 'Define the same key in a file, an environment variable and a system property and print the effective value.', expected: 'You can explain the order observed.' },
    { level: 'intermediate', title: 'Event-driven side effect', task: 'Send a welcome message through an event after a user is saved.', expected: 'The registration code has no reference to the messaging class.' },
    { level: 'advanced', title: 'After-commit test', task: 'Write a test showing that a rolled-back transaction does not trigger a transactional listener.', expected: 'The listener is called only for the committed case.' },
  ],
  quiz: [
    { question: 'How are `@EventListener` methods called by default?', options: ['In a new thread', 'Synchronously in the publisher\'s thread', 'After commit'], answer: 1, explanation: 'Async needs explicit configuration.' },
    { question: 'What does a child context see?', options: ['Nothing outside itself', 'Its own beans and the parent\'s', 'Its siblings\' beans'], answer: 1, explanation: 'Lookup falls back to the parent.' },
    { question: 'Which wins: a system property or a value in a `@PropertySource` file?', options: ['The file', 'The system property', 'Neither, startup fails'], answer: 1, explanation: 'System properties are searched before file sources.' },
  ],
  diagrams: [],
};
