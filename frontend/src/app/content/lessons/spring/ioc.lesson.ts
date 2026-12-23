import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring',
  topicId: 'ioc',
  title: 'IoC',
  level: 'intermediate',
  minutes: 15,
  summary: 'Inversion of control: why objects in a Spring application no longer create their own collaborators, what the container takes over and how `BeanFactory` and `ApplicationContext` differ.',

  definition: [
    'Inversion of control means that a framework, not your code, controls the creation, wiring and lifecycle of objects; your classes only declare what they need.',
    'The Spring IoC container is the component that reads configuration, creates beans, injects their dependencies and manages their lifecycle.',
  ],
  why: [
    'Classes that build their own dependencies with `new` are hard to test, hard to reconfigure and tie every part of the application to concrete implementations.',
  ],
  internals: [
    'The container first reads bean definitions (from annotations, Java configuration or XML), then instantiates beans in dependency order, injects them and runs lifecycle callbacks.',
    '`BeanFactory` is the basic container interface with lazy bean creation; `ApplicationContext` extends it with eager singleton creation, events, internationalisation, environment and resource loading.',
    'Singleton beans are created once per container and cached; asking the context twice for the same bean returns the same instance.',
  ],
  syntax: [
    {
      title: 'Control in your code',
      level: 'beginner',
      language: 'java',
      code: `class OrderService {
    private final PaymentGateway gateway = new StripeGateway();   // fixed forever
}`,
    },
    {
      title: 'Control in the container',
      level: 'intermediate',
      language: 'java',
      code: `@Service
class OrderService {
    private final PaymentGateway gateway;
    OrderService(PaymentGateway gateway) { this.gateway = gateway; }
}`,
    },
    {
      title: 'Starting a container',
      level: 'advanced',
      language: 'java',
      code: `try (var ctx = new AnnotationConfigApplicationContext(AppConfig.class)) {
    ctx.getBean(OrderService.class).place(order);
}`,
    },
  ],
  examples: [
    {
      title: 'A hand-written mini container',
      level: 'beginner',
      language: 'java',
      filename: 'MiniContainer.java',
      code: `import java.util.*;
import java.util.function.Function;

public class MiniContainer {
    interface Greeter { String greet(String name); }
    static class EnglishGreeter implements Greeter { public String greet(String n) { return "Hello " + n; } }
    static class WelcomeService {
        private final Greeter greeter;
        WelcomeService(Greeter greeter) { this.greeter = greeter; }
        String welcome(String n) { return greeter.greet(n) + "!"; }
    }

    private final Map<Class<?>, Function<MiniContainer, ?>> recipes = new LinkedHashMap<>();
    private final Map<Class<?>, Object> singletons = new HashMap<>();

    <T> void register(Class<T> type, Function<MiniContainer, T> recipe) { recipes.put(type, recipe); }

    <T> T get(Class<T> type) {
        Object bean = singletons.get(type);
        if (bean == null) {
            System.out.println("creating " + type.getSimpleName());
            bean = recipes.get(type).apply(this);
            singletons.put(type, bean);
        }
        return type.cast(bean);
    }

    public static void main(String[] args) {
        MiniContainer c = new MiniContainer();
        c.register(Greeter.class, x -> new EnglishGreeter());
        c.register(WelcomeService.class, x -> new WelcomeService(x.get(Greeter.class)));

        System.out.println(c.get(WelcomeService.class).welcome("Asha"));
        System.out.println(c.get(WelcomeService.class) == c.get(WelcomeService.class));
    }
}`,
      output: `creating WelcomeService
creating Greeter
Hello Asha!
true`,
      runnable: true,
      steps: [
        '`WelcomeService` never calls `new EnglishGreeter()`; the container decides which `Greeter` it gets.',
        'Creating `WelcomeService` triggers creation of its dependency first, as Spring does.',
        'The second request returns the cached instance: the singleton scope.',
      ],
    },
    {
      title: 'The same wiring in Spring',
      level: 'intermediate',
      language: 'java',
      filename: 'WelcomeApp.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;

interface Greeter { String greet(String name); }

@Component
class EnglishGreeter implements Greeter {
    public String greet(String name) { return "Hello " + name; }
}

@Service
class WelcomeService {
    private final Greeter greeter;
    WelcomeService(Greeter greeter) { this.greeter = greeter; }
    String welcome(String name) { return greeter.greet(name) + "!"; }
}

@Configuration
@ComponentScan
class WelcomeApp {
    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(WelcomeApp.class)) {
            System.out.println(ctx.getBean(WelcomeService.class).welcome("Asha"));
            System.out.println(ctx.getBeanDefinitionCount() > 2);
        }
    }
}`,
      output: `Hello Asha!
true`,
      steps: [
        '`@ComponentScan` finds the two annotated classes in the package of `WelcomeApp`.',
        'The constructor parameter of type `Greeter` is resolved to the single bean that implements it.',
        '`getBean` appears only in `main`, the composition root; the services never see the container.',
      ],
    },
    {
      title: 'Swapping an implementation for a test',
      level: 'advanced',
      language: 'java',
      filename: 'WelcomeServiceTest.java',
      code: `import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.*;
import static org.junit.jupiter.api.Assertions.assertEquals;

class WelcomeServiceTest {

    @Test
    void withoutSpring() {
        WelcomeService service = new WelcomeService(name -> "Hi " + name);
        assertEquals("Hi Ben!", service.welcome("Ben"));
    }

    @Configuration
    static class TestConfig {
        @Bean Greeter greeter() { return name -> "Hallo " + name; }
        @Bean WelcomeService welcomeService(Greeter g) { return new WelcomeService(g); }
    }

    @Test
    void withATestContext() {
        try (var ctx = new AnnotationConfigApplicationContext(TestConfig.class)) {
            assertEquals("Hallo Ben!", ctx.getBean(WelcomeService.class).welcome("Ben"));
        }
    }
}`,
      output: `Tests run: 2, Failures: 0, Errors: 0, Skipped: 0`,
      steps: [
        'Because `WelcomeService` receives its dependency, a plain unit test needs no container at all.',
        'A small test configuration replaces only the greeter; the production class is unchanged.',
        'This is the practical payoff of inversion of control: the decision about collaborators moves out of the class.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private final Repo repo = new JdbcRepo();', note: 'The class decides its own dependency and cannot be tested without a database.' },
    { code: 'ApplicationContextHolder.get().getBean(Repo.class)', note: 'A static lookup hides dependencies; use constructor injection.' },
  ],
  realWorld: [
    'An order service needs a payment gateway: in tests a fake gateway is wired in, in production the real one, and the order service code does not change.',
  ],
  mistakes: [
    { mistake: 'Treating IoC and DI as unrelated.', fix: 'DI is the main technique Spring uses to implement IoC.' },
    { mistake: 'Using `BeanFactory` directly in an application.', fix: '`ApplicationContext` adds events, environment and eager validation.' },
  ],
  bestPractices: [
    'Depend on interfaces and let the container choose the implementation.',
    'Use `ApplicationContext` (in practice: let Spring Boot create it); a plain `BeanFactory` is only for very constrained environments.',
    'Never call `context.getBean(...)` from business code; that is service location, not inversion of control.',
  ],
  interview: [
    { level: 'beginner', question: 'What does "inversion of control" invert?', answer: 'Who creates and connects objects. Instead of a class constructing its collaborators, an outside party, the container, creates them and hands them in; the class only declares what it needs.' },
    { level: 'beginner', question: 'What are the responsibilities of the Spring IoC container?', answer: 'Reading bean definitions, creating bean instances in the right order, injecting dependencies, applying post-processors such as proxies, managing scopes and calling initialisation and destruction callbacks.' },
    { level: 'intermediate', question: 'What does `ApplicationContext` add to `BeanFactory`?', answer: 'Eager creation of singletons at startup, event publishing, message sources for internationalisation, an `Environment` with profiles and properties, resource loading and automatic registration of post-processors.' },
    { level: 'intermediate', question: 'Why does `ApplicationContext` create singletons eagerly at startup?', answer: 'So configuration errors such as a missing bean or a failing constructor appear when the application starts, not on the first user request hours later.' },
    { level: 'advanced', question: 'How is the service locator pattern different from dependency injection?', answer: 'With a locator, the class actively asks a registry for its dependencies, so it depends on the registry and hides what it needs. With injection, dependencies are passed in and visible in the constructor.' },
    { level: 'scenario', question: 'A legacy class creates its database repository with `new` and cannot be unit tested. How do you introduce IoC step by step?', answer: 'Extract an interface for the repository, add a constructor that accepts it, keep a temporary default constructor for old callers, register the class as a bean, then remove the default constructor once all callers use the container.' },
    { level: 'production', question: 'At startup a production service fails with "No qualifying bean of type PaymentGateway". What do you check?', answer: 'Whether the implementation is annotated and inside the scanned packages, whether a profile or `@Conditional` excluded it, and whether the dependency is on the classpath. The startup condition report (`--debug`) shows why auto-configuration skipped it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Mini container', task: 'Extend the hand-written container with a prototype registration that creates a new instance on each request.', expected: '`get` returns different objects for prototype types.' },
    { level: 'intermediate', title: 'Remove a `new`', task: 'Refactor a class that constructs its own mail sender to receive it through the constructor.', expected: 'A unit test passes with a fake sender.' },
    { level: 'advanced', title: 'Context comparison', task: 'Start the same configuration with a `DefaultListableBeanFactory` and with an `ApplicationContext` and log when beans are created.', expected: 'The factory creates beans on first request; the context at startup.' },
  ],
  quiz: [
    { question: 'Who creates beans in a Spring application?', options: ['The classes themselves', 'The IoC container', 'The JVM class loader'], answer: 1, explanation: 'Classes declare dependencies; the container builds them.' },
    { question: 'Which statement about `ApplicationContext` is right?', options: ['It is unrelated to BeanFactory', 'It creates singletons lazily', 'It extends BeanFactory with events and environment'], answer: 2, explanation: 'It is the full-featured container.' },
    { question: 'Why avoid `getBean` in business code?', options: ['It is slow', 'It hides dependencies and couples code to the container', 'It is deprecated'], answer: 1, explanation: 'Calling `getBean` hides dependencies and ties code to the container; constructor injection makes them explicit.' },
  ],
  diagrams: [],
};
