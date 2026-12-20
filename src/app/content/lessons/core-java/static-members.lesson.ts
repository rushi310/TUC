import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'static-members',
  title: 'static Members',
  level: 'intermediate',
  minutes: 20,
  summary: 'What belongs to the class and not to the object: static variables, methods and blocks, with their uses and dangers.',

  definition: [
    '`static` means: belongs to the class. It exists once, regardless of how many objects there are.',
  ],
  why: [
    'Constants, helper functions and counters do not need an object. Changeable static data, however, is one of the most frequent causes of hard-to-find errors.',
  ],
  internals: [
    'Static variable: one value shared by all objects. Access with `ClassName.name`.',
    'Static method: called without an object. It has no `this` and can use only static members directly.',
    'Static block: runs once, when the class is initialised.',
    'A class is initialised at the first real use: creating an object, calling a static method or reading a non-constant static field.',
    'Static nested classes have no hidden reference to an outer object.',
    'Static methods are not overridden but hidden.',
    'Changeable static variables are shared by all threads and exist as long as the class is loaded.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'intermediate',
      language: 'java',
      code: `class Circle {
    static final double PI = 3.14159;              // constant
    static int created;                            // shared counter
    final double radius;
    Circle(double radius) { this.radius = radius; created++; }
    static double areaOf(double r) { return PI * r * r; }       // needs no object
    double area() { return areaOf(radius); }
}
Circle.areaOf(2);`,
    },
  ],
  examples: [
    {
      title: 'Class and object',
      level: 'beginner',
      language: 'java',
      filename: 'StaticBasics.java',
      code: `public class StaticBasics {
    static class Ticket {
        private static int nextNumber = 1;             // one for all
        private final int number;                      // one per object
        Ticket() { number = nextNumber++; }
        int number() { return number; }
        static int issued() { return nextNumber - 1; }
    }

    static double toMiles(double km) { return km * 0.621371; }

    public static void main(String[] args) {
        System.out.println("issued " + Ticket.issued());
        Ticket a = new Ticket(), b = new Ticket();
        System.out.println(a.number() + " " + b.number() + " issued " + Ticket.issued());
        System.out.println(toMiles(10));
    }
}`,
      output: `issued 0
1 2 issued 2
6.21371`,
      runnable: true,
      steps: [
        '`issued()` can be called before there is any object.',
        '`number` in a static method would not be possible: of which ticket?',
        '`toMiles` depends only on its parameter. This is a typical static method.',
      ],
    },
    {
      title: 'Initialisation',
      level: 'intermediate',
      language: 'java',
      filename: 'StaticInit.java',
      code: `import java.util.Map;

public class StaticInit {
    static class Config {
        static final int LIMIT = 10;                                  // compile-time constant
        static final Map<String, Integer> RATES;
        static {
            System.out.println("loading Config");
            RATES = Map.of("DE", 19, "IN", 18);
        }
        static int rate(String country) { return RATES.getOrDefault(country, 0); }
    }

    static class Lazy {                                                // thread-safe, created only when needed
        private Lazy() { System.out.println("creating Lazy"); }
        private static class Holder { static final Lazy INSTANCE = new Lazy(); }
        static Lazy get() { return Holder.INSTANCE; }
    }

    public static void main(String[] args) {
        System.out.println(Config.LIMIT);                              // does not initialise the class
        System.out.println(Config.rate("DE"));
        System.out.println(Config.rate("XX"));
        System.out.println(Lazy.get() == Lazy.get());
    }
}`,
      output: `10
loading Config
19
0
creating Lazy
true`,
      runnable: true,
      steps: [
        '`LIMIT` was inserted by the compiler. The class is not needed for it.',
        'The block runs before the first call of `rate`, and only once.',
        'The JVM initialises a class exactly once, even with several threads. The holder pattern uses this.',
      ],
    },
    {
      title: 'Dangers of shared state',
      level: 'advanced',
      language: 'java',
      filename: 'StaticDanger.java',
      code: `import java.util.concurrent.atomic.AtomicInteger;

public class StaticDanger {
    static int unsafe = 0;
    static final AtomicInteger safe = new AtomicInteger();

    /** Bad: the result depends on who called before. */
    static class Formatter { static String separator = ";"; static String join(String a, String b) { return a + separator + b; } }

    /** Better: the setting belongs to an object. */
    record Joiner(String separator) { String join(String a, String b) { return a + separator + b; } }

    static class Broken {
        static final int VALUE;
        static { VALUE = Integer.parseInt("x"); }
    }

    public static void main(String[] args) throws InterruptedException {
        Thread[] threads = new Thread[4];
        for (int t = 0; t < 4; t++) {
            threads[t] = new Thread(() -> { for (int i = 0; i < 50_000; i++) { unsafe++; safe.incrementAndGet(); } });
            threads[t].start();
        }
        for (Thread t : threads) t.join();
        System.out.println("safe " + safe.get() + ", unsafe at most as many: " + (unsafe <= 200_000));

        Formatter.separator = "|";                                  // someone changes it for themselves
        System.out.println(Formatter.join("a", "b") + " " + new Joiner(";").join("a", "b"));

        for (int i = 0; i < 2; i++) {
            try { System.out.println(Broken.VALUE); }
            catch (ExceptionInInitializerError e) { System.out.println("first: " + e.getCause().getClass().getSimpleName()); }
            catch (NoClassDefFoundError e) { System.out.println("then: NoClassDefFoundError"); }
        }
    }
}`,
      output: `safe 200000, unsafe at most as many: true
a|b a;b
first: NumberFormatException
then: NoClassDefFoundError`,
      runnable: true,
      steps: [
        '`unsafe++` consists of reading, calculating and writing. With several threads, increases are usually lost.',
        'Changing `Formatter.separator` affects every part of the program. With `Joiner`, each has its own setting.',
        'If a static block fails, the class remains unusable. The second error hides the real cause, so look for the first in the log.',
      ],
    },
  ],
  lineByLine: [
    { code: 'static int count', note: 'One per class.' },
    { code: 'static double f(double x)', note: 'Without an object, without `this`.' },
    { code: 'static { ... }', note: 'Once when initialising the class.' },
    { code: 'private static class Holder', note: 'Created only at the first access.' },
  ],
  realWorld: [
    'Constants and utility classes such as `Math` and `Collections`.',
    'Factory methods such as `List.of`.',
    'Loggers: `private static final Logger LOG = ...`.',
  ],
  mistakes: [
    { mistake: 'Accessing an instance field from a static method.', fix: '"non-static variable cannot be referenced from a static context". Create an object or pass it.' },
    { mistake: 'Changeable static variables for user data.', fix: 'Shared by all requests. Use parameters or objects.' },
    { mistake: 'Static collections that only grow.', fix: 'Memory leak. Limit them or use a cache.' },
    { mistake: 'Calling static methods through an object: `ticket.issued()`.', fix: 'Misleading. Use the class.' },
  ],
  bestPractices: [
    'Use `static` for constants and pure functions.',
    'Make static fields `final` and their content unchangeable.',
    'Write utility classes with a private constructor.',
    'Make nested classes `static` if they do not need the outer object.',
    'Pass dependencies in instead of fetching them statically.',
  ],
  interview: [
    { level: 'beginner', question: 'What does static mean?', answer: 'The member belongs to the class and not to a single object. A static variable exists once for all, and a static method is called with the class name without creating an object.' },
    { level: 'beginner', question: 'Why can a static method not access instance variables directly?', answer: 'It is called without an object. It would be unclear which object\'s variable is meant. It can, however, receive an object as a parameter and access its fields.' },
    { level: 'intermediate', question: 'When is a static block executed?', answer: 'Once, when the class is initialised, that is at the first real use, such as creating an object or calling a static method. It is suitable for initialising that needs several steps.' },
    { level: 'intermediate', question: 'Why is the main method static?', answer: 'The JVM starts the program before any object exists. A static method can be called without first creating an object of the class.' },
    { level: 'advanced', question: 'Why do many static methods and fields make testing difficult?', answer: 'Static state survives from one test to the next, so that the order influences the results and tests cannot run in parallel. Static calls such as `Database.save()` are firmly built in and cannot be replaced by a simulation, except with special tools. Dependencies are also invisible, as they do not appear in the constructor. Pure static functions without state, such as `Math.max`, are not a problem. Solution: services as objects whose dependencies are passed in, and one instance created at the start of the program instead of a static access.' },
    { level: 'scenario', question: 'You see NoClassDefFoundError: Could not initialize class Config in the log, although the class is in the JAR. What do you do?', answer: 'The class is there, but its static initialisation failed earlier. The message is a consequence. I search further up in the log for the first occurrence, an `ExceptionInInitializerError` with the real cause, for example a missing file, an unset environment variable or a number that cannot be read. Since Java 17, the cause is often attached. I correct the cause, and move risky work such as reading files from the static block into a method that is called at the start and reports an understandable error.' },
    { level: 'production', question: 'A memory analysis shows a static HashMap with 3 million entries in a service that has been running for weeks. What happened, and what do you do?', answer: 'Someone introduced a cache that is never emptied. Since it is static, it lives as long as the class. Short term, restart and increase the memory, so that operation continues. Then clarify what it is for: how many entries are really needed, how old may they be? Replace it with a cache that has a size limit and expiry, for example Caffeine, as an object with a name and metrics. If keys contain user ids, the retention of personal data must also be checked. Observe hit rate, size and memory. Find further static collections with a search, and add a load test that runs for several hours and checks that the memory remains stable.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Counter', task: 'Write a class that counts how many objects have been created.', expected: 'The number is right before, during and after creating.' },
    { level: 'intermediate', title: 'Utility class', task: 'Write `Texts` with three static functions and a private constructor.', expected: 'Nobody can create an object of it.' },
    { level: 'advanced', title: 'Removing static', task: 'Convert a class with static state to objects that are passed in.', expected: 'Two tests with different settings can run in parallel.' },
  ],
  quiz: [
    { question: 'What can a static method not use directly?', options: ['Parameters', 'Static variables', 'this', 'Other static methods'], answer: 2, explanation: 'It belongs to no object.' },
    { question: 'When does a static block run?', options: ['For each object', 'Once at the initialisation of the class', 'At the end of the program', 'At each access'], answer: 1, explanation: 'The JVM also ensures this with several threads.' },
    { question: 'What is the danger of changeable static variables on a server?', options: ['They are slow', 'All requests share them', 'They are private', 'They are deleted'], answer: 1, explanation: 'Data of users can be mixed.' },
  ],
  diagrams: [],
};
