import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring',
  topicId: 'beans',
  title: 'Beans',
  level: 'intermediate',
  minutes: 16,
  summary: 'What a Spring bean is, the stereotype annotations, `@Configuration` with `@Bean` methods, and the singleton, prototype and web scopes.',

  definition: [
    'A bean is an object whose creation, wiring and lifecycle are managed by the Spring container, described by a bean definition (class, scope, dependencies, callbacks).',
    'Stereotypes `@Component`, `@Service`, `@Repository` and `@Controller` mark classes for component scanning; `@Bean` methods in a `@Configuration` class create beans in code.',
  ],
  why: [
    'Choosing the right way to declare a bean and the right scope decides whether state is shared, how many objects exist and whether third-party classes can be managed at all.',
  ],
  internals: [
    '`@Service` and `@Controller` are `@Component` with a semantic name; `@Repository` additionally enables translation of persistence exceptions into `DataAccessException`.',
    '`@Configuration` classes are proxied by CGLIB, so calling one `@Bean` method from another returns the existing singleton instead of a new object.',
    'The default scope is singleton (one per container); prototype creates a new instance per lookup; `request` and `session` scopes exist in web applications.',
    'A prototype bean injected into a singleton is created only once, at injection time, unless you use `ObjectProvider` or a scoped proxy.',
  ],
  syntax: [
    {
      title: 'A stereotype',
      level: 'beginner',
      language: 'java',
      code: `@Repository
class JdbcCustomerRepository implements CustomerRepository { }`,
    },
    {
      title: 'A @Bean method',
      level: 'intermediate',
      language: 'java',
      code: `@Bean
ObjectMapper objectMapper() {
    return JsonMapper.builder().findAndAddModules().build();
}`,
    },
    {
      title: 'A prototype scope',
      level: 'advanced',
      language: 'java',
      code: `@Component @Scope(ConfigurableBeanFactory.SCOPE_PROTOTYPE)
class ReportBuilder { }`,
    },
  ],
  examples: [
    {
      title: 'Stereotypes and bean names',
      level: 'beginner',
      language: 'java',
      filename: 'StereotypeApp.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.stereotype.*;
import java.util.Arrays;

@Repository class CustomerRepository { }
@Service class CustomerService { CustomerService(CustomerRepository r) { } }
@Controller class CustomerController { CustomerController(CustomerService s) { } }

@Configuration @ComponentScan
class StereotypeApp {
    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(StereotypeApp.class)) {
            Arrays.stream(ctx.getBeanDefinitionNames())
                  .filter(n -> n.startsWith("customer"))
                  .sorted()
                  .forEach(System.out::println);
        }
    }
}`,
      output: `customerController
customerRepository
customerService`,
      steps: [
        'All three are found by component scanning; the stereotype only documents the layer, except for `@Repository`\'s exception translation.',
        'Bean names default to the simple class name with a lowercase first letter.',
        'The constructor dependencies form a chain that Spring resolves in order: repository, service, controller.',
      ],
    },
    {
      title: '@Configuration proxying',
      level: 'intermediate',
      language: 'java',
      filename: 'ConfigProxy.java',
      code: `import org.springframework.context.annotation.*;

class Database { }
record UserDao(Database db) { }
record OrderDao(Database db) { }

@Configuration
class DataConfig {
    @Bean Database database() { System.out.println("database created"); return new Database(); }
    @Bean UserDao userDao() { return new UserDao(database()); }
    @Bean OrderDao orderDao() { return new OrderDao(database()); }

    public static void main(String[] args) {
        try (var ctx = new AnnotationConfigApplicationContext(DataConfig.class)) {
            System.out.println(ctx.getBean(UserDao.class).db() == ctx.getBean(OrderDao.class).db());
            System.out.println(ctx.getBean(DataConfig.class).getClass().getSimpleName().contains("SpringCGLIB"));
        }
    }
}`,
      output: `database created
true
true`,
      steps: [
        '`database()` is called three times in code, yet "database created" prints once.',
        'The configuration class is a CGLIB subclass that intercepts `@Bean` method calls and returns the cached singleton.',
        'With `@Configuration(proxyBeanMethods = false)` each call would create a new `Database`; then pass it as a method parameter instead.',
      ],
    },
    {
      title: 'Prototype inside a singleton',
      level: 'advanced',
      language: 'java',
      filename: 'ScopeTrap.java',
      code: `import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.*;
import org.springframework.stereotype.Component;
import java.util.ArrayList;
import java.util.List;

@Component @Scope("prototype")
class ShoppingCart { final List<String> items = new ArrayList<>(); }

@Component
class WrongCheckout {
    private final ShoppingCart cart;                 // injected once
    WrongCheckout(ShoppingCart cart) { this.cart = cart; }
    int add(String item) { cart.items.add(item); return cart.items.size(); }
}

@Component
class RightCheckout {
    private final ObjectProvider<ShoppingCart> carts;
    RightCheckout(ObjectProvider<ShoppingCart> carts) { this.carts = carts; }
    int addToNew(String item) { ShoppingCart c = carts.getObject(); c.items.add(item); return c.items.size(); }
}

@Configuration @ComponentScan
class ScopeTrap {
    public static void main(String[] a) {
        try (var ctx = new AnnotationConfigApplicationContext(ScopeTrap.class)) {
            var wrong = ctx.getBean(WrongCheckout.class);
            System.out.println("wrong: " + wrong.add("pen") + ", " + wrong.add("ink"));
            var right = ctx.getBean(RightCheckout.class);
            System.out.println("right: " + right.addToNew("pen") + ", " + right.addToNew("ink"));
        }
    }
}`,
      output: `wrong: 1, 2
right: 1, 1`,
      steps: [
        'The singleton `WrongCheckout` received one cart at startup and every caller shares it.',
        '`ObjectProvider.getObject()` asks the container each time, so each call gets a new prototype.',
        'In a web application the right answer for a cart is usually `@SessionScope` or storing it outside the server.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Service class Counter { int count; void hit() { count++; } }', note: 'A singleton shared by all threads; `count++` is a race. Use `AtomicInteger` or no state.' },
    { code: '@Bean ObjectMapper mapper() in a class without @Configuration', note: 'In "lite mode" bean methods are not proxied; inter-bean calls create new objects.' },
  ],
  realWorld: [
    'Your own classes are annotated with stereotypes, while a third-party `ObjectMapper` or HTTP client is configured in a `@Bean` method.',
  ],
  mistakes: [
    { mistake: 'Expecting a new prototype instance on every method call of a singleton.', fix: 'Inject `ObjectProvider` or use a scoped proxy.' },
    { mistake: 'Annotating a third-party class by subclassing it just to add `@Component`.', fix: 'Use a `@Bean` method.' },
  ],
  bestPractices: [
    'Use stereotypes for your own classes and `@Bean` methods for classes you cannot annotate or that need configuration logic.',
    'Keep singleton beans stateless or thread-safe; they are shared by all requests.',
    'Name beans only when you need to select them; the default name is the class name with a lowercase first letter.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a Spring bean?', answer: 'An object created, configured and managed by the Spring IoC container according to a bean definition that describes its class, scope, dependencies and lifecycle callbacks.' },
    { level: 'beginner', question: 'What is the difference between `@Component`, `@Service` and `@Repository`?', answer: 'All mark classes for component scanning. `@Service` and `@Component` behave the same; `@Repository` also activates translation of database exceptions into Spring\'s `DataAccessException` hierarchy.' },
    { level: 'intermediate', question: 'When do you use `@Bean` instead of `@Component`?', answer: 'For classes you cannot annotate, such as library types, when creation needs logic or parameters, or when you want several configured instances of the same class.' },
    { level: 'intermediate', question: 'What bean scopes does Spring support?', answer: 'Singleton (default, one per container), prototype (new per request to the container), and in web contexts request, session, application and websocket. Custom scopes can be registered.' },
    { level: 'advanced', question: 'Why does calling one `@Bean` method from another return the same instance?', answer: '`@Configuration` classes are subclassed with CGLIB and the bean methods are intercepted, so a call returns the existing bean from the container instead of running the method again.' },
    { level: 'scenario', question: 'A singleton service caches the current user in a field, and users report seeing other people\'s data. What is wrong?', answer: 'The singleton is shared by all requests and threads, so the field is overwritten concurrently. Request data must be passed as parameters or stored in request scope; the service must stay stateless.' },
    { level: 'production', question: 'Startup time grew to 40 seconds as the application gained 2,000 beans. How do you investigate?', answer: 'Use startup tracking (`BufferingApplicationStartup` and the actuator startup endpoint) to find slow bean creation, check expensive `@PostConstruct` work and scanning of large packages, and consider lazy initialisation only for beans not needed at startup.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Bean inventory', task: 'Print all bean names and their scopes of a small application.', expected: 'You can explain where every one of your own beans comes from.' },
    { level: 'intermediate', title: 'Library bean', task: 'Configure a `RestClient` with a base URL and timeout in a `@Bean` method.', expected: 'Services receive it through constructor injection.' },
    { level: 'advanced', title: 'Scope experiment', task: 'Show the difference between singleton, prototype and `ObjectProvider` access in a test.', expected: 'Assertions prove which instances are shared.' },
  ],
  quiz: [
    { question: 'What is the default bean scope?', options: ['prototype', 'request', 'singleton'], answer: 2, explanation: 'One instance per container.' },
    { question: 'What extra does `@Repository` provide?', options: ['Transactions', 'Exception translation', 'Lazy loading'], answer: 1, explanation: 'Persistence exceptions become DataAccessException.' },
    { question: 'A prototype bean is injected into a singleton\'s constructor. How many instances does the singleton use?', options: ['One', 'One per call', 'None'], answer: 0, explanation: 'Injection happens once.' },
  ],
  diagrams: [],
};
