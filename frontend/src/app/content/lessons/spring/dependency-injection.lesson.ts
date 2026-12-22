import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring',
  topicId: 'dependency-injection',
  title: 'Dependency Injection',
  level: 'intermediate',
  minutes: 16,
  summary: 'Constructor, setter and field injection in Spring, why constructor injection is the default, and how `@Qualifier` and `@Primary` choose between several candidates.',

  definition: [
    'Dependency injection means passing an object\'s collaborators to it from outside, through its constructor, a setter or a field, instead of letting it create or look them up.',
    'Spring resolves an injection point by type first; if several beans match, it uses `@Primary`, `@Qualifier` or the parameter name to choose one.',
  ],
  why: [
    'Injected dependencies make classes testable, replaceable and explicit about what they need.',
  ],
  internals: [
    'With a single constructor, Spring uses it automatically; `@Autowired` is only needed when there are several constructors.',
    'Field injection works by reflection after construction, so the fields cannot be `final` and the object can exist in an incomplete state.',
    '`Optional<T>`, `ObjectProvider<T>` and `List<T>` injection points express optional, lazy and multiple dependencies.',
  ],
  syntax: [
    {
      title: 'Constructor injection',
      level: 'beginner',
      language: 'java',
      code: `@Service
class InvoiceService {
    private final InvoiceRepository repo;
    InvoiceService(InvoiceRepository repo) { this.repo = repo; }
}`,
    },
    {
      title: 'Choosing one of several beans',
      level: 'intermediate',
      language: 'java',
      code: `InvoiceService(@Qualifier("pdfRenderer") Renderer renderer) { ... }`,
    },
    {
      title: 'Optional and lazy dependencies',
      level: 'advanced',
      language: 'java',
      code: `ReportService(ObjectProvider<AuditLog> audit) { this.audit = audit; }
void run() { audit.ifAvailable(a -> a.record("report")); }`,
    },
  ],
  examples: [
    {
      title: 'Three styles side by side',
      level: 'beginner',
      language: 'java',
      filename: 'InjectionStyles.java',
      code: `import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
class ConstructorStyle {
    private final Clock clock;
    ConstructorStyle(Clock clock) { this.clock = clock; }       // required, final, testable
}

@Service
class SetterStyle {
    private Clock clock = Clock.systemUTC();
    @Autowired(required = false)
    void setClock(Clock clock) { this.clock = clock; }          // optional with default
}

@Service
class FieldStyle {
    @Autowired private Clock clock;                             // hidden, not final
}
// new FieldStyle() in a unit test: clock is null`,
      output: `ConstructorStyle: dependency visible in the constructor, field final
SetterStyle: works without a Clock bean, keeps the default
FieldStyle: needs Spring or reflection to set clock in tests`,
      steps: [
        'Constructor injection makes the object complete from the start and allows `final`.',
        'Setter injection fits a dependency that may be absent; `required = false` leaves the default.',
        'Field injection hides the dependency and fails with a `NullPointerException` when the class is created without Spring.',
      ],
    },
    {
      title: 'Several candidates: @Primary and @Qualifier',
      level: 'intermediate',
      language: 'java',
      filename: 'Notifiers.java',
      code: `import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.*;
import org.springframework.stereotype.Component;
import java.util.List;

interface Notifier { String send(String msg); }

@Component("mail") @Primary
class MailNotifier implements Notifier { public String send(String m) { return "mail: " + m; } }

@Component("sms")
class SmsNotifier implements Notifier { public String send(String m) { return "sms: " + m; } }

@Component
class Alerts {
    private final Notifier standard;
    private final Notifier urgent;
    private final List<Notifier> all;
    Alerts(Notifier standard, @Qualifier("sms") Notifier urgent, List<Notifier> all) {
        this.standard = standard; this.urgent = urgent; this.all = all;
    }
    void demo() {
        System.out.println(standard.send("report ready"));
        System.out.println(urgent.send("server down"));
        System.out.println(all.size() + " notifiers");
    }
}

@Configuration @ComponentScan
class NotifierApp {
    public static void main(String[] a) {
        try (var ctx = new AnnotationConfigApplicationContext(NotifierApp.class)) { ctx.getBean(Alerts.class).demo(); }
    }
}`,
      output: `mail: report ready
sms: server down
2 notifiers`,
      steps: [
        'Two beans implement `Notifier`; without help, Spring would fail with `NoUniqueBeanDefinitionException`.',
        '`@Primary` makes `MailNotifier` the default for unqualified injection points.',
        '`@Qualifier("sms")` overrides the default for one parameter, and `List<Notifier>` receives every implementation.',
      ],
    },
    {
      title: 'A circular dependency and how to break it',
      level: 'advanced',
      language: 'java',
      filename: 'CycleFix.java',
      code: `import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

// Before: OrderService(CustomerService) and CustomerService(OrderService)
// -> BeanCurrentlyInCreationException at startup.

record OrderPlaced(long customerId, long orderId) { }

@Service
class OrderService {
    private final ApplicationEventPublisher events;
    OrderService(ApplicationEventPublisher events) { this.events = events; }
    void place(long customerId, long orderId) {
        // save the order ...
        events.publishEvent(new OrderPlaced(customerId, orderId));
    }
}

@Service
class CustomerService {
    @EventListener
    void onOrderPlaced(OrderPlaced e) {
        System.out.println("customer " + e.customerId() + " gets loyalty points for order " + e.orderId());
    }
}
// orderService.place(7, 1001)`,
      output: `customer 7 gets loyalty points for order 1001`,
      steps: [
        'With constructor injection, a cycle cannot be built and Spring reports it at startup; Spring Boot forbids circular references by default.',
        'The cycle is a design smell: two services that each need the other.',
        'Publishing an event removes the dependency of `OrderService` on `CustomerService` entirely.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Autowired private UserRepository users;', note: 'Field injection hides the dependency and prevents `final`. Inject through the constructor.' },
    { code: 'Alerts(Notifier notifier) // two Notifier beans', note: '`NoUniqueBeanDefinitionException`. Add `@Primary` or `@Qualifier`.' },
  ],
  realWorld: [
    'A notification service receives a list of all `Notifier` beans (mail, SMS, push) and the primary one is chosen for urgent messages.',
  ],
  mistakes: [
    { mistake: 'Adding `@Lazy` everywhere to silence circular dependency errors.', fix: 'Redesign the responsibilities or use events.' },
    { mistake: 'Injecting `ApplicationContext` to fetch beans at runtime.', fix: 'Inject `ObjectProvider<T>` or the bean itself.' },
  ],
  bestPractices: [
    'Use constructor injection with `final` fields for required dependencies.',
    'Use setter injection only for genuinely optional dependencies with a sensible default.',
    'Treat a constructor with many parameters as a sign that the class does too much.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the three types of dependency injection in Spring?', answer: 'Constructor injection, where dependencies are constructor parameters; setter injection, through annotated setter methods; and field injection, where Spring sets annotated fields by reflection.' },
    { level: 'beginner', question: 'Why is constructor injection recommended?', answer: 'Dependencies can be `final`, the object is never half-initialised, required collaborators are visible in one place, unit tests can call the constructor directly and circular dependencies fail fast.' },
    { level: 'intermediate', question: 'When is `@Autowired` needed on a constructor?', answer: 'Only when a class has more than one constructor and Spring must be told which to use. With a single constructor, it is used automatically.' },
    { level: 'intermediate', question: 'What is the difference between `@Primary` and `@Qualifier`?', answer: '`@Primary` marks one bean as the default whenever several candidates match. `@Qualifier` is placed at the injection point and selects a specific bean by name or qualifier, overriding the primary.' },
    { level: 'advanced', question: 'How do you inject a dependency that may not exist or is expensive to create?', answer: 'Use `Optional<T>` for optional ones, `ObjectProvider<T>` for optional or lazy lookup with `getIfAvailable`, or `@Lazy` for a lazy proxy. `ObjectProvider` also handles prototype beans correctly.' },
    { level: 'scenario', question: 'After adding a second `DataSource` for reporting, the application no longer starts. What happened and how do you fix it?', answer: 'Every injection of `DataSource`, including Spring Boot\'s auto-configuration, now sees two candidates. I mark the main one `@Primary`, give the reporting one a qualifier and inject it explicitly where needed.' },
    { level: 'production', question: 'A service class has twelve constructor parameters. What does that tell you and what would you do?', answer: 'The class has too many responsibilities. I would group the methods by the dependencies they use, split the class along those lines and possibly introduce a facade, rather than hide the parameters with field injection.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Refactor injection', task: 'Change a class with four `@Autowired` fields to constructor injection.', expected: 'Fields are `final` and a unit test creates it with `new`.' },
    { level: 'intermediate', title: 'Strategy selection', task: 'Register three `TaxCalculator` beans and inject them as a `Map<String, TaxCalculator>` keyed by bean name.', expected: 'The right calculator is chosen by country code without `if` chains.' },
    { level: 'advanced', title: 'Break a cycle', task: 'Reproduce a circular dependency between two services and remove it with an event.', expected: 'The context starts and both behaviours still work.' },
  ],
  quiz: [
    { question: 'Which injection style allows `final` fields?', options: ['Field', 'Setter', 'Constructor'], answer: 2, explanation: 'Fields are assigned once in the constructor.' },
    { question: 'Two beans implement an interface and neither is marked. What happens on injection?', options: ['The first is used', 'NoUniqueBeanDefinitionException', 'Both are injected'], answer: 1, explanation: 'Spring cannot choose without help.' },
    { question: 'What does `List<Notifier>` inject?', options: ['Only the primary bean', 'All beans of that type', 'Nothing'], answer: 1, explanation: 'Collections receive every matching bean.' },
  ],
  diagrams: [],
};
