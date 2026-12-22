import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'synchronization',
  title: 'Synchronization',
  level: 'advanced',
  minutes: 40,
  summary: 'Protecting shared data with synchronized, making changes visible with volatile, and understanding the happens-before rule behind both.',

  definition: [
    '`synchronized` makes sure that only one thread at a time executes a block for the same lock object. Every object can serve as a lock (intrinsic lock, monitor).',
    '`volatile` makes sure that reading a field always delivers the most recently written value. It does not make combined operations indivisible.',
    'Happens-before is the rule of the Java memory model that determines when one thread is guaranteed to see the changes of another.',
  ],
  why: [
    '`count++` consists of reading, adding and writing. Without protection, updates get lost.',
    'Compilers and processors reorder instructions and keep values in registers. Without rules, another thread can see a value late or never.',
    'Errors of this kind appear rarely and preferably under load. They must be excluded by design, not by testing.',
  ],
  internals: [
    'A `synchronized` method of an instance uses `this` as the lock, a static one the `Class` object. Both are different locks.',
    'The lock is reentrant: whoever holds it can enter further blocks with the same lock. It is released even in the case of an exception.',
    'Happens-before exists among others between: releasing and later acquiring the same lock, writing and later reading the same `volatile` field, `start()` and the first action of the thread, the last action of a thread and a successful `join()`.',
    '`final` fields are visible correctly to all threads after the constructor, provided that `this` did not escape from the constructor. Immutable objects therefore need no protection.',
  ],
  syntax: [
    {
      title: 'Method and block',
      level: 'beginner',
      language: 'java',
      code: `public synchronized void deposit(int amount) { balance += amount; }

public void log(String line) {
    synchronized (lines) { lines.add(line); }
}`,
    },
    {
      title: 'Own lock object',
      level: 'intermediate',
      language: 'java',
      code: `private final Object lock = new Object();

public void transfer(int amount) {
    synchronized (lock) { balance -= amount; }
}`,
    },
    {
      title: 'volatile as a signal',
      level: 'advanced',
      language: 'java',
      code: `private volatile boolean running = true;

public void run() { while (running) { poll(); } }
public void stop() { running = false; }`,
    },
  ],
  examples: [
    {
      title: 'Lost updates',
      level: 'beginner',
      language: 'java',
      filename: 'SafeCounter.java',
      code: `public class SafeCounter {
    private int unsafe = 0;
    private int safe = 0;

    synchronized void increment() { safe++; }
    synchronized int get() { return safe; }

    public static void main(String[] args) throws InterruptedException {
        SafeCounter counter = new SafeCounter();
        Runnable task = () -> {
            for (int i = 0; i < 100_000; i++) { counter.unsafe++; counter.increment(); }
        };
        Thread a = new Thread(task), b = new Thread(task);
        a.start(); b.start();
        a.join(); b.join();
        System.out.println("synchronized: " + counter.get());
        System.out.println("unprotected is at most 200000: " + (counter.unsafe <= 200_000));
    }
}`,
      output: `synchronized: 200000
unprotected is at most 200000: true`,
      runnable: true,
      steps: [
        '`unsafe++` reads and writes separately. If both threads read the same value, one increase is lost.',
        'The unprotected number differs from run to run. It can even accidentally be right, so a test proves nothing.',
        'Reading is `synchronized` too. Otherwise, old values could be seen.',
      ],
    },
    {
      title: 'Protecting a rule',
      level: 'intermediate',
      language: 'java',
      filename: 'SeatBooking.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class SeatBooking {
    private final Object lock = new Object();
    private final List<String> booked = new ArrayList<>();
    private final int seats;
    SeatBooking(int seats) { this.seats = seats; }

    boolean book(String name) {
        synchronized (lock) {                       // check and change belong together
            if (booked.size() >= seats) return false;
            booked.add(name);
            return true;
        }
    }

    List<String> snapshot() { synchronized (lock) { return List.copyOf(booked); } }

    public static void main(String[] args) throws InterruptedException {
        SeatBooking course = new SeatBooking(10);
        int[] accepted = new int[50];
        List<Thread> threads = new ArrayList<>();
        for (int i = 0; i < 50; i++) {
            int n = i;
            Thread t = new Thread(() -> accepted[n] = course.book("student " + n) ? 1 : 0);
            threads.add(t);
            t.start();
        }
        for (Thread t : threads) t.join();
        int total = 0;
        for (int a : accepted) total += a;
        System.out.println("accepted " + total + ", booked " + course.snapshot().size());
    }
}`,
      output: `accepted 10, booked 10`,
      runnable: true,
      steps: [
        'The rule "at most 10" concerns checking and adding together. Both therefore lie in the same block.',
        'A synchronised list alone would not be enough: between `size()` and `add()`, another thread could intervene.',
        '`snapshot` returns a copy, so that nobody changes the list without the lock.',
        'Who gets a place depends on the order of the threads and differs.',
      ],
    },
    {
      title: 'Visibility and safe publication',
      level: 'advanced',
      language: 'java',
      filename: 'Visibility.java',
      code: `import java.util.Map;

public class Visibility {
    /** Immutable: all fields final, the map is a copy. */
    record Settings(int version, Map<String, String> values) {
        Settings { values = Map.copyOf(values); }
    }

    private static volatile Settings current = new Settings(1, Map.of("theme", "dark"));
    private static volatile boolean running = true;

    private static volatile Visibility instance;
    static Visibility getInstance() {                  // double-checked locking
        Visibility local = instance;
        if (local == null) {
            synchronized (Visibility.class) {
                local = instance;
                if (local == null) instance = local = new Visibility();
            }
        }
        return local;
    }

    public static void main(String[] args) throws InterruptedException {
        boolean[] consistent = { true };
        Thread reader = new Thread(() -> {
            while (running) {
                Settings s = current;                  // read once, then use only this state
                String expected = s.version() == 1 ? "dark" : "light";
                if (!expected.equals(s.values().get("theme"))) consistent[0] = false;
            }
        });
        reader.start();
        Thread.sleep(20);
        current = new Settings(2, Map.of("theme", "light"));
        Thread.sleep(20);
        running = false;
        reader.join(2_000);
        System.out.println("reader ended: " + !reader.isAlive());
        System.out.println("never a half state: " + consistent[0]);
        System.out.println("one instance: " + (getInstance() == getInstance()));
    }
}`,
      output: `reader ended: true
never a half state: true
one instance: true`,
      runnable: true,
      steps: [
        'Without `volatile`, the JIT may read `running` only once. The loop would then never end.',
        'Instead of changing two fields, one reference to an immutable object is exchanged. Readers see either the old or the new state.',
        'Double-checked locking is only correct with `volatile`. A holder class is simpler.',
      ],
    },
  ],
  lineByLine: [
    { code: 'synchronized (lock) { }', note: 'One thread at a time for this lock.' },
    { code: 'private final Object lock', note: 'Nobody outside can use the lock.' },
    { code: 'volatile', note: 'Visibility and order, no indivisibility for `++`.' },
    { code: 'holdsLock(obj)', note: 'Checks in tests whether the thread holds the lock.' },
  ],
  realWorld: [
    'Counters, caches and connection pools within a server.',
    'A configuration that is replaced during operation, as an immutable object in a `volatile` field.',
    'Flags for stopping background threads.',
  ],
  mistakes: [
    { mistake: 'Protecting only writing but not reading.', fix: 'Readers see old or half states. Use the same lock for both.' },
    { mistake: '`volatile int count; count++`.', fix: 'Not indivisible. Use `AtomicInteger` or a lock.' },
    { mistake: 'Locking on `String` literals, `Integer` or `this` in libraries.', fix: 'Foreign code can use the same lock. Use your own private lock object.' },
    { mistake: 'Two related fields with two different locks.', fix: 'The rule between them is unprotected. One lock for each rule.' },
  ],
  bestPractices: [
    'Prefer immutable objects and avoid sharing.',
    'Keep synchronised blocks short, without network and file access.',
    'Note with `@GuardedBy("lock")` which lock protects which field.',
    'Use ready-made classes from `java.util.concurrent` before writing your own protection.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the keyword synchronized do?', answer: 'It lets only one thread at a time into the block or method for a certain lock object. Others wait. When leaving the block, all changes become visible to the next thread that acquires the same lock.' },
    { level: 'beginner', question: 'Which object is the lock in a synchronized method?', answer: 'With instance methods, the object itself, `this`; with static methods, the `Class` object. Two different objects therefore do not block each other.' },
    { level: 'intermediate', question: 'What is the difference between volatile and synchronized?', answer: '`volatile` applies to one field and guarantees that reads see the latest value; nobody waits. `synchronized` in addition prevents several threads from working at the same time, and so protects combined operations such as check-then-act. A flag needs only `volatile`, a counter needs more.' },
    { level: 'intermediate', question: 'What does reentrant mean for locks?', answer: 'A thread that already holds a lock may acquire it again. The JVM counts the entries and only releases it after the last exit. Without this, a `synchronized` method would block itself when calling another one of the same object, for example with `super`.' },
    { level: 'advanced', question: 'Explain happens-before with an example.', answer: 'If action A happens-before B, B sees everything that A wrote, also in other fields. Example: thread 1 writes `data = load()` and then `ready = true`, where `ready` is `volatile`. If thread 2 reads `ready` as `true`, it is guaranteed to see `data` as well, since the write to the volatile field happens-before the read, and the order within a thread counts. Without `volatile`, there would be no relationship: thread 2 could see `ready` as `true` and `data` as `null`, or never see `ready`. The rule says nothing about time; it only says what must be visible if the value was read.' },
    { level: 'scenario', question: 'A counter in a Spring service occasionally shows too few page views. The method is synchronized. How can that be?', answer: 'I look at four possibilities. The service may exist several times: with several application instances, each has its own counter, and a lock only applies in one JVM. The method that reads or resets may not be `synchronized`. Another method may write to the same field without the lock. Or the lock object is not the same, such as static and non-static methods mixed, or the bean has a narrower scope than singleton. For several instances, the number belongs in the database with `UPDATE … SET views = views + 1`, in Redis, or in a metrics system.' },
    { level: 'production', question: 'In production, response time doubles when a global synchronized cache is introduced. What do you do?', answer: 'I confirm it with the Flight Recorder: events for `Java Monitor Blocked` show lock, duration and stack. Usually the loading from the database happens inside the lock, so that all wait for one. First, I shorten the block to access to memory and load outside. Better is a `ConcurrentHashMap` with `computeIfAbsent`, which locks only the affected entry, or a finished cache such as Caffeine with limit, expiry and asynchronous renewal. If data is read often and rarely changed, an immutable map in a `volatile` field is enough, without any lock. Then I repeat the load test and add a measurement for the waiting time at locks, so that a return of the problem becomes noticeable.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find the lock', task: 'State for six methods which lock object is used and which pairs block each other.', expected: 'The answer distinguishes `this`, the class and an own object.' },
    { level: 'intermediate', title: 'Account', task: 'Write an account with deposit, withdrawal and no negative balance, and test it with 20 threads.', expected: 'The final balance is right and never becomes negative.' },
    { level: 'advanced', title: 'Configuration without a lock', task: 'Replace a synchronised configuration class with an immutable record in a `volatile` field.', expected: 'Readers need no lock and see only complete states.' },
  ],
  quiz: [
    { question: 'What does volatile not guarantee?', options: ['Visibility', 'Indivisibility of count++', 'Order', 'That the latest value is read'], answer: 1, explanation: 'Reading, adding and writing stay three steps.' },
    { question: 'What lock does a static synchronized method use?', options: ['this', 'None', 'The Class object', 'The current thread'], answer: 2, explanation: 'It is independent of instances.' },
    { question: 'How do you publish two related values safely without a lock?', options: ['Two volatile fields', 'One volatile field with an immutable object', 'Two normal fields', 'With Thread.sleep'], answer: 1, explanation: 'Readers always see matching values.' },
  ],
  diagrams: ['java-threads'],
};
