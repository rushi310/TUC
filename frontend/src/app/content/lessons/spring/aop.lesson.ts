import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring',
  topicId: 'aop',
  title: 'AOP',
  level: 'advanced',
  minutes: 18,
  summary: 'Aspect-oriented programming in Spring: aspects, advice and pointcuts, the proxy mechanism behind them, how `@Transactional` is implemented and why self-invocation bypasses it.',

  definition: [
    'Aspect-oriented programming moves cross-cutting concerns such as logging, transactions, security and metrics out of business methods into aspects.',
    'An aspect combines a pointcut (which method executions are affected) with advice (what runs before, after or around them); each affected execution is a join point.',
  ],
  why: [
    'Without AOP, every service method would repeat the same timing, transaction and security code, and changing it would mean editing hundreds of methods.',
  ],
  internals: [
    'Spring AOP is proxy-based: the container wraps a bean in a JDK dynamic proxy (when it implements interfaces and proxying by interface is configured) or a CGLIB subclass, and the proxy runs the advice chain before delegating.',
    'Spring Boot uses CGLIB class proxies by default (`spring.aop.proxy-target-class=true`); `final` classes and `final` or `private` methods cannot be advised.',
    '`@Transactional` is an around advice (`TransactionInterceptor`): it gets a transaction from the `PlatformTransactionManager`, calls the method, then commits, or rolls back on runtime exceptions and errors.',
    'A call from one method of the bean to another (`this.other()`) does not pass through the proxy, so no advice runs for the inner call.',
  ],
  syntax: [
    {
      title: 'An around advice',
      level: 'beginner',
      language: 'java',
      code: `@Around("@annotation(com.example.Timed)")
Object time(ProceedingJoinPoint pjp) throws Throwable {
    long start = System.nanoTime();
    try { return pjp.proceed(); } finally { log(pjp, System.nanoTime() - start); }
}`,
    },
    {
      title: 'A named pointcut',
      level: 'intermediate',
      language: 'java',
      code: `@Pointcut("within(com.example.shop.service..*) && execution(public * *(..))")
void serviceLayer() { }`,
    },
    {
      title: 'Rollback rules',
      level: 'advanced',
      language: 'java',
      code: `@Transactional(rollbackFor = IOException.class, noRollbackFor = NotificationFailed.class)`,
    },
  ],
  examples: [
    {
      title: 'A proxy built by hand',
      level: 'beginner',
      language: 'java',
      filename: 'HandProxy.java',
      code: `import java.lang.reflect.*;

public class HandProxy {
    interface Prices { int priceOf(String item); int total(String a, String b); }

    static class SimplePrices implements Prices {
        public int priceOf(String item) { return item.length() * 10; }
        public int total(String a, String b) { return priceOf(a) + priceOf(b); }
    }

    public static void main(String[] args) {
        Prices target = new SimplePrices();
        InvocationHandler logging = (proxy, method, params) -> {
            System.out.println("before " + method.getName());
            Object result = method.invoke(target, params);
            System.out.println("after " + method.getName() + " = " + result);
            return result;
        };
        Prices proxy = (Prices) Proxy.newProxyInstance(
            Prices.class.getClassLoader(), new Class<?>[] {Prices.class}, logging);

        proxy.priceOf("pen");
        proxy.total("pen", "book");
    }
}`,
      output: `before priceOf
after priceOf = 30
before total
after total = 70`,
      runnable: true,
      steps: [
        'Callers hold the proxy; the proxy runs the advice and then calls the real object.',
        'Inside `total`, the call to `priceOf` goes to `this`, the target, so it is not logged: that is self-invocation.',
        'Spring AOP works exactly like this, with CGLIB subclasses when there is no interface.',
      ],
    },
    {
      title: 'A timing aspect with a custom annotation',
      level: 'intermediate',
      language: 'java',
      filename: 'TimingAspect.java',
      code: `import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.stereotype.Component;
import org.springframework.stereotype.Service;
import java.lang.annotation.*;

@Target(ElementType.METHOD) @Retention(RetentionPolicy.RUNTIME)
@interface Timed { }

@Aspect @Component
class TimingAspect {
    @Around("@annotation(timed)")
    Object measure(ProceedingJoinPoint pjp, Timed timed) throws Throwable {
        long start = System.nanoTime();
        try {
            return pjp.proceed();
        } finally {
            long ms = (System.nanoTime() - start) / 1_000_000;
            System.out.println(pjp.getSignature().toShortString() + " took " + ms + " ms");
        }
    }
}

@Service
class ReportService {
    @Timed
    public String monthly() throws InterruptedException { Thread.sleep(120); return "report"; }
}
// Spring Boot with spring-boot-starter-aop; reportService.monthly()`,
      output: `ReportService.monthly() took 121 ms`,
      steps: [
        '`@Aspect` declares the advice; `@Component` makes the aspect itself a bean.',
        'Binding the annotation as a parameter (`@annotation(timed)`) restricts the pointcut and gives access to its attributes.',
        '`finally` ensures the time is logged even when the method throws; the exact number of milliseconds varies.',
      ],
    },
    {
      title: 'Self-invocation and @Transactional',
      level: 'advanced',
      language: 'java',
      filename: 'SelfInvocation.java',
      code: `import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
class ImportService {
    public void importAll(java.util.List<String> rows) {
        for (String row : rows) importOne(row);            // this.importOne: no proxy
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void importOne(String row) {
        System.out.println(row + " in transaction: " + TransactionSynchronizationManager.isActualTransactionActive());
    }
}

@Service
class ImportJob {
    private final RowImporter importer;                    // a separate bean
    ImportJob(RowImporter importer) { this.importer = importer; }
    public void importAll(java.util.List<String> rows) { rows.forEach(importer::importOne); }
}

@Service
class RowImporter {
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void importOne(String row) {
        System.out.println(row + " in transaction: " + TransactionSynchronizationManager.isActualTransactionActive());
    }
}
// importService.importAll(List.of("row1")); importJob.importAll(List.of("row1"));`,
      output: `row1 in transaction: false
row1 in transaction: true`,
      steps: [
        '`ImportService.importAll` calls `importOne` on `this`, the raw object, so the transaction advice never runs.',
        'Moving the method to `RowImporter` makes the call go through that bean\'s proxy, and each row gets its own transaction.',
        'The same rule applies to `@Async`, `@Cacheable`, `@Retryable` and `@PreAuthorize`.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Transactional private void save()', note: 'Private methods cannot be intercepted by a proxy. Make it public and call it from another bean.' },
    { code: '@Around("execution(* com.example..*(..))")', note: 'Matches everything including controllers and configuration. Use a narrow pointcut.' },
  ],
  realWorld: [
    'A timing aspect records the duration of every public method in the service layer, and `@Transactional` gives each service method a database transaction without a line of transaction code.',
  ],
  mistakes: [
    { mistake: 'Catching an exception inside a `@Transactional` method and expecting a rollback.', fix: 'The interceptor only sees exceptions that leave the method.' },
    { mistake: 'Expecting a checked exception to roll back.', fix: 'By default only unchecked exceptions and errors do; use `rollbackFor`.' },
    { mistake: 'Calling `proceed()` twice in an around advice.', fix: 'The method runs twice, including its side effects.' },
  ],
  bestPractices: [
    'Use annotation-based pointcuts (`@annotation(Timed)`) rather than broad package expressions that silently match new methods.',
    'Keep advice small and free of business logic; it runs on every matched call.',
    'Fix self-invocation by moving the advised method into another bean, not by injecting the bean into itself.',
  ],
  interview: [
    { level: 'beginner', question: 'What are aspect, advice, pointcut and join point?', answer: 'An aspect is a module for a cross-cutting concern. Advice is the code it runs. A pointcut is an expression selecting where it applies. A join point is one concrete place, in Spring always a method execution.' },
    { level: 'beginner', question: 'What types of advice does Spring AOP support?', answer: '`@Before`, `@AfterReturning`, `@AfterThrowing`, `@After` (like `finally`) and `@Around`, which wraps the call and decides whether and how to call `proceed()`.' },
    { level: 'intermediate', question: 'How does Spring AOP differ from full AspectJ?', answer: 'Spring AOP uses runtime proxies and can only advise method executions of Spring beans called through the proxy. AspectJ weaves bytecode at compile or load time and can also advise field access, constructors, private methods and self-calls.' },
    { level: 'intermediate', question: 'How is `@Transactional` implemented?', answer: 'A `BeanPostProcessor` wraps the bean in a proxy whose `TransactionInterceptor` starts or joins a transaction through the transaction manager, calls the method, and commits or rolls back depending on the outcome and the rollback rules.' },
    { level: 'advanced', question: 'Why does calling a `@Transactional` method from another method of the same class not start a transaction?', answer: 'The inner call uses `this`, the target object, not the proxy, so the interceptor never runs. The advised method must be called through the proxy, normally from another bean.' },
    { level: 'scenario', question: 'After adding `@Cacheable` to a method, the cache is never used. What do you check?', answer: 'Whether caching is enabled, whether the call comes from the same class (self-invocation), whether the method is public and not final, and whether the bean is a Spring bean created by the container rather than with `new`.' },
    { level: 'production', question: 'A team wants an aspect that logs all method arguments in the service layer for debugging. What are the risks in production?', answer: 'Personal data, passwords and tokens end up in logs, log volume and cost grow, and large arguments slow every call. I would log selectively with annotations, mask sensitive fields and keep it at debug level.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hand-made proxy', task: 'Extend the dynamic proxy example to measure time and to retry once on an exception.', expected: 'Both behaviours work without changing the target class.' },
    { level: 'intermediate', title: 'Audit aspect', task: 'Write an aspect that records the user and method name for methods annotated with `@Audited`.', expected: 'Unannotated methods produce no audit entry.' },
    { level: 'advanced', title: 'Fix self-invocation', task: 'Reproduce the self-invocation problem with `@Transactional` and fix it by extracting a bean.', expected: 'A test shows a transaction is active in the inner call.' },
  ],
  quiz: [
    { question: 'How does Spring apply advice to a bean?', options: ['By changing its source code', 'By wrapping it in a proxy', 'By a JVM agent always'], answer: 1, explanation: 'Spring AOP is proxy-based.' },
    { question: 'Which advice can prevent the target method from running?', options: ['@Before only by returning', '@After', '@Around'], answer: 2, explanation: 'Around advice decides whether to call proceed().' },
    { question: 'Why does `this.importOne()` skip `@Transactional`?', options: ['It is not public', 'The call bypasses the proxy', 'Transactions are disabled'], answer: 1, explanation: 'Only calls through the proxy are intercepted.' },
  ],
  diagrams: [],
};
