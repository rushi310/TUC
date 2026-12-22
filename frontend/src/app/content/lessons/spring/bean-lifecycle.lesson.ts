import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring',
  topicId: 'bean-lifecycle',
  title: 'Bean Lifecycle',
  level: 'intermediate',
  minutes: 16,
  summary: 'The steps from bean definition to destruction: instantiation, dependency injection, aware callbacks, `BeanPostProcessor`, `@PostConstruct`, use and `@PreDestroy`.',

  definition: [
    'The bean lifecycle is the fixed sequence of steps the container performs for each bean: create the instance, inject dependencies, initialise, hand it out and finally destroy it.',
    'A `BeanPostProcessor` is a special bean that can inspect or replace every other bean before and after its initialisation; Spring uses it for proxies, `@Async`, `@Transactional` and more.',
  ],
  why: [
    'Knowing the order explains why a dependency is `null` in a constructor, why `this` is not the proxy, and where startup and shutdown code belongs.',
  ],
  internals: [
    'Order: constructor; field and setter injection; `BeanNameAware`, `ApplicationContextAware` and similar; `postProcessBeforeInitialization` (which calls `@PostConstruct`); `afterPropertiesSet`; custom `initMethod`; `postProcessAfterInitialization` (proxies are created here).',
    'On close, the container calls `@PreDestroy`, then `DisposableBean.destroy`, then a custom `destroyMethod`, in reverse dependency order.',
    'Prototype beans are initialised but never destroyed by the container; whoever requested them must clean up.',
  ],
  syntax: [
    {
      title: 'Init and destroy',
      level: 'beginner',
      language: 'java',
      code: `@PostConstruct void warmUp() { cache.loadAll(); }
@PreDestroy void stop() { consumer.close(); }`,
    },
    {
      title: 'Callbacks for third-party beans',
      level: 'intermediate',
      language: 'java',
      code: `@Bean(initMethod = "start", destroyMethod = "shutdown")
Scheduler scheduler() { return new Scheduler(); }`,
    },
    {
      title: 'Running after startup',
      level: 'advanced',
      language: 'java',
      code: `@EventListener(ApplicationReadyEvent.class)
void afterStartup() { reindex(); }`,
    },
  ],
  examples: [
    {
      title: 'The full order printed',
      level: 'beginner',
      language: 'java',
      filename: 'LifecycleOrder.java',
      code: `import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.*;

class Dependency { }

class Tracked implements BeanNameAware, InitializingBean, DisposableBean {
    Tracked() { System.out.println("1 constructor"); }
    @Autowired void setDependency(Dependency d) { System.out.println("2 setter injection"); }
    public void setBeanName(String name) { System.out.println("3 BeanNameAware: " + name); }
    @PostConstruct void postConstruct() { System.out.println("5 @PostConstruct"); }
    public void afterPropertiesSet() { System.out.println("6 afterPropertiesSet"); }
    void customInit() { System.out.println("7 initMethod"); }
    @PreDestroy void preDestroy() { System.out.println("9 @PreDestroy"); }
    public void destroy() { System.out.println("10 DisposableBean.destroy"); }
    void customDestroy() { System.out.println("11 destroyMethod"); }
}

@Configuration
class LifecycleOrder {
    @Bean static BeanPostProcessor logger() {
        return new BeanPostProcessor() {
            public Object postProcessBeforeInitialization(Object b, String n) {
                if (b instanceof Tracked) System.out.println("4 before initialization"); return b; }
            public Object postProcessAfterInitialization(Object b, String n) {
                if (b instanceof Tracked) System.out.println("8 after initialization"); return b; }
        };
    }
    @Bean Dependency dependency() { return new Dependency(); }
    @Bean(initMethod = "customInit", destroyMethod = "customDestroy") Tracked tracked() { return new Tracked(); }

    public static void main(String[] args) {
        new AnnotationConfigApplicationContext(LifecycleOrder.class).close();
    }
}`,
      output: `1 constructor
2 setter injection
3 BeanNameAware: tracked
4 before initialization
5 @PostConstruct
6 afterPropertiesSet
7 initMethod
8 after initialization
9 @PreDestroy
10 DisposableBean.destroy
11 destroyMethod`,
      steps: [
        'Dependencies are not available in the constructor when they arrive by setter; with constructor injection they would be.',
        '`@PostConstruct` is called by a built-in post-processor in step 4\'s phase, before `afterPropertiesSet`.',
        'Proxies (for `@Transactional`, `@Async`) are created in step 8, so `this` inside `@PostConstruct` is still the raw object.',
      ],
    },
    {
      title: 'Warming a cache at startup',
      level: 'intermediate',
      language: 'java',
      filename: 'CountryCache.java',
      code: `import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Component;
import java.util.Map;

@Component
class CountryCache {
    private final CountryRepository repo;
    private volatile Map<String, String> namesByCode = Map.of();

    CountryCache(CountryRepository repo) { this.repo = repo; }

    @PostConstruct
    void load() {
        namesByCode = Map.copyOf(repo.findAllAsMap());
        System.out.println("country cache loaded: " + namesByCode.size() + " entries");
    }

    String name(String code) { return namesByCode.getOrDefault(code, code); }
}`,
      output: `country cache loaded: 249 entries`,
      steps: [
        'The repository is already injected when `@PostConstruct` runs, unlike inside a field initialiser.',
        'If loading fails, the context fails to start, which is right for data the application cannot work without.',
        '`volatile` and an immutable map make a later reload safe for concurrent readers.',
      ],
    },
    {
      title: 'Graceful shutdown of a background worker',
      level: 'advanced',
      language: 'java',
      filename: 'QueueWorker.java',
      code: `import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Component;
import java.util.concurrent.*;

@Component
class QueueWorker {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile boolean running;

    @PostConstruct
    void start() {
        running = true;
        executor.submit(() -> {
            while (running) { /* poll a message, process it, acknowledge it */ }
            System.out.println("worker loop finished");
        });
        System.out.println("worker started");
    }

    @PreDestroy
    void stop() throws InterruptedException {
        running = false;
        executor.shutdown();
        if (!executor.awaitTermination(20, TimeUnit.SECONDS)) executor.shutdownNow();
        System.out.println("worker stopped");
    }
}`,
      output: `worker started
worker loop finished
worker stopped`,
      steps: [
        'On `SIGTERM`, Spring closes the context and calls `@PreDestroy`, letting the current message finish.',
        'The worker acknowledges only after processing, so a message interrupted by `shutdownNow` is redelivered.',
        'Keep the wait shorter than the platform\'s grace period (for example Kubernetes `terminationGracePeriodSeconds`).',
      ],
    },
  ],
  lineByLine: [
    { code: '@Transactional @PostConstruct void init()', note: 'The proxy does not exist yet; no transaction is started. Use `ApplicationReadyEvent` or a `TransactionTemplate`.' },
    { code: '@Bean BeanPostProcessor myBpp(SomeService s)', note: 'Non-static BPP with dependencies forces early creation of other beans, which then miss post-processing.' },
  ],
  realWorld: [
    'A cache warms itself in `@PostConstruct` and a message consumer stops polling in `@PreDestroy` so that a rolling deployment does not lose messages.',
  ],
  mistakes: [
    { mistake: 'Expecting `@PreDestroy` on prototype beans.', fix: 'The container does not manage their destruction.' },
    { mistake: 'Doing remote calls that take minutes in `@PostConstruct`.', fix: 'Startup and readiness probes time out; run it after startup.' },
  ],
  bestPractices: [
    'Prefer `@PostConstruct` and `@PreDestroy` over the Spring-specific `InitializingBean` and `DisposableBean` interfaces.',
    'Keep `@PostConstruct` fast; long work delays startup and health checks. Use `ApplicationReadyEvent` for work that may run after startup.',
    'Write your own `BeanPostProcessor` only for cross-cutting infrastructure, and declare it in a `static` `@Bean` method.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the main phases of the Spring bean lifecycle?', answer: 'Instantiation, population of dependencies, aware callbacks, before-initialisation post-processing, initialisation callbacks, after-initialisation post-processing (where proxies are created), use, and on shutdown the destruction callbacks.' },
    { level: 'beginner', question: 'In what order are `@PostConstruct`, `afterPropertiesSet` and a custom init method called?', answer: '`@PostConstruct` first, then `InitializingBean.afterPropertiesSet`, then the `initMethod` declared on `@Bean`.' },
    { level: 'intermediate', question: 'What is a `BeanPostProcessor` and what does Spring use it for?', answer: 'A hook that receives every bean before and after initialisation and may wrap or replace it. Spring uses it to process `@Autowired`, `@PostConstruct`, `@Async`, `@Scheduled` and to create AOP proxies for `@Transactional`.' },
    { level: 'intermediate', question: 'Why is `@Transactional` ineffective on a `@PostConstruct` method?', answer: 'The method runs on the raw bean before the after-initialisation phase creates the proxy, so no transaction interceptor is involved.' },
    { level: 'advanced', question: 'What happens to prototype beans when the context closes?', answer: 'Nothing: the container hands them out and forgets them, so destruction callbacks are not called. The code that obtained them must release their resources.' },
    { level: 'scenario', question: 'During rolling deployments, some messages are processed twice and some are lost. Which lifecycle aspects do you check?', answer: 'Whether consumers stop accepting new work in `@PreDestroy`, whether in-flight work completes within the grace period, whether acknowledgement happens after processing, and whether graceful shutdown is enabled in Spring Boot.' },
    { level: 'production', question: 'A bean\'s `@PostConstruct` sometimes fails with a `NullPointerException` on an injected field. What could be the reason?', answer: 'A circular or early reference, for example a `BeanPostProcessor` or `@Configuration` that requests the bean before its injection finished, or the field is set by a setter that another lifecycle hook bypasses. Constructor injection removes the ambiguity.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Lifecycle log', task: 'Implement all callbacks in one bean and print the order.', expected: 'The output matches the documented sequence.' },
    { level: 'intermediate', title: 'Startup report', task: 'Move a slow initialisation from `@PostConstruct` to an `ApplicationReadyEvent` listener and measure startup.', expected: 'The application reports ready sooner.' },
    { level: 'advanced', title: 'Graceful worker', task: 'Build a worker that finishes its current job on shutdown.', expected: 'No job is lost when the context closes during processing.' },
  ],
  quiz: [
    { question: 'When are AOP proxies created?', options: ['In the constructor', 'Before injection', 'After initialization'], answer: 2, explanation: 'The after-initialisation post-processing step wraps the bean.' },
    { question: 'Which callback runs first?', options: ['afterPropertiesSet', '@PostConstruct', 'initMethod'], answer: 1, explanation: 'JSR-250 annotations come first.' },
    { question: 'Are prototype beans destroyed by the container?', options: ['Yes', 'No', 'Only with @PreDestroy'], answer: 1, explanation: 'Their destruction is the caller\'s job.' },
  ],
  diagrams: [],
};
