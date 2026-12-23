import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'interview',
  topicId: 'java-interview-questions',
  title: 'Java Interview Questions',
  level: 'intermediate',
  minutes: 120,
  summary: 'Java interview question bank from beginner to production level: OOP principles, strings and immutability, the collections framework and HashMap internals, the equals and hashCode contract, exceptions, Java 8+ streams, the JVM and memory, multithreading and common coding problems, with runnable answers on Java 21.',

  definition: [
    'This bank collects the Core Java questions asked in fresher and experienced Java developer interviews in India, from OOP and String questions in the first round to HashMap internals, streams, JVM memory and concurrency in technical rounds.',
  ],
  why: [
    'Java remains the most common back-end language in service and product companies; almost every Java interview starts with Core Java, and weak answers on String, HashMap or equals and hashCode end interviews before Spring Boot is even discussed.',
  ],
  internals: [
    'OOP and language: encapsulation, inheritance, polymorphism and abstraction with real examples; overloading versus overriding; abstract classes versus interfaces with default methods; final, static, records and sealed classes; pass-by-value of references.',
    'Collections: List, Set, Map and Queue implementations and their complexity; HashMap buckets, hashing, collisions, treeification after 8 entries per bucket and resizing at a 0.75 load factor; ConcurrentHashMap; fail-fast iterators; Comparable versus Comparator.',
    'JVM and concurrency: class loading, heap and stack, garbage collection generations and G1, memory leaks; threads, ExecutorService, synchronized, volatile, atomic classes, locks, CompletableFuture, deadlocks and virtual threads in Java 21.',
  ],
  syntax: [
    {
      title: 'HashMap put in short',
      level: 'intermediate',
      language: 'text',
      code: `1. hash = key.hashCode() ^ (hashCode >>> 16)        spread high bits
2. index = hash & (capacity - 1)                    capacity is a power of two (default 16)
3. Empty bucket -> store the node
   Occupied     -> compare hash, then equals(); same key replaces the value, else add to the bucket
4. Bucket longer than 8 (and capacity >= 64) -> becomes a red-black tree: O(log n) lookups
5. size > capacity * 0.75 -> resize to double capacity and redistribute nodes
get() follows the same path, so a broken hashCode() sends lookups to the wrong bucket.`,
    },
  ],
  examples: [
    {
      title: 'Strings, equality and pass-by-value',
      level: 'beginner',
      language: 'java',
      filename: 'StringBasics.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class StringBasics {
    public static void main(String[] args) {
        // 1. == compares references, equals() compares characters
        String a = "java";
        String b = "java";                 // same literal -> same pooled object
        String c = new String("java");     // a new object on the heap
        System.out.println("a == b: " + (a == b));
        System.out.println("a == c: " + (a == c));
        System.out.println("a.equals(c): " + a.equals(c));
        System.out.println("a == c.intern(): " + (a == c.intern()));

        // 2. Strings are immutable: methods return new strings
        String name = "asha";
        name.toUpperCase();                // result ignored, name is unchanged
        System.out.println("after ignored toUpperCase: " + name);
        name = name.toUpperCase();
        System.out.println("after reassignment: " + name);

        // 3. StringBuilder for building strings in a loop
        StringBuilder sb = new StringBuilder();
        for (int i = 1; i <= 5; i++) {
            sb.append(i);
            if (i < 5) sb.append(',');
        }
        System.out.println("built: " + sb);

        // 4. Pass-by-value: the reference is copied, the object is shared
        List<String> list = new ArrayList<>();
        addItem(list);
        reassign(list);
        System.out.println("list after calls: " + list);

        // 5. Integer cache: == works for -128..127 only by accident
        Integer x = 127, y = 127, p = 128, q = 128;
        System.out.println("127 == 127: " + (x == y) + ", 128 == 128: " + (p == q) + ", equals: " + p.equals(q));
    }

    static void addItem(List<String> items) {
        items.add("added");                // mutates the shared object
    }

    static void reassign(List<String> items) {
        items = new ArrayList<>();         // only the local copy of the reference changes
        items.add("lost");
    }
}`,
      output: `a == b: true
a == c: false
a.equals(c): true
a == c.intern(): true
after ignored toUpperCase: asha
after reassignment: ASHA
built: 1,2,3,4,5
list after calls: [added]
127 == 127: true, 128 == 128: false, equals: true`,
      runnable: true,
      steps: [
        'Save as StringBasics.java, then run javac StringBasics.java and java StringBasics (Java 21; Java 17 also works).',
        'String literals are pooled, so a == b is true, while new String creates a separate object; equals compares content and is what real code should use.',
        'Java passes copies of references: addItem changes the shared list, reassign only changes its local variable; the Integer cache explains why == on 128 is false.',
      ],
    },
    {
      title: 'The equals and hashCode contract in HashMap',
      level: 'intermediate',
      language: 'java',
      filename: 'HashMapContract.java',
      code: `import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

public class HashMapContract {
    // Overrides equals() but NOT hashCode(): breaks the contract
    static class BadKey {
        final String email;
        BadKey(String email) { this.email = email; }
        @Override public boolean equals(Object o) {
            return o instanceof BadKey other && email.equals(other.email);
        }
    }

    // Correct: equal objects produce equal hash codes; a record would generate both
    static final class GoodKey {
        final String email;
        GoodKey(String email) { this.email = email; }
        @Override public boolean equals(Object o) {
            return o instanceof GoodKey other && email.equals(other.email);
        }
        @Override public int hashCode() { return Objects.hash(email); }
    }

    record StudentId(String batch, int roll) {}

    public static void main(String[] args) {
        Map<BadKey, String> bad = new HashMap<>();
        bad.put(new BadKey("asha@tuc.in"), "Asha");
        System.out.println("bad equals: " + new BadKey("asha@tuc.in").equals(new BadKey("asha@tuc.in")));
        System.out.println("bad lookup: " + bad.get(new BadKey("asha@tuc.in")));

        Map<GoodKey, String> good = new HashMap<>();
        good.put(new GoodKey("asha@tuc.in"), "Asha");
        System.out.println("good lookup: " + good.get(new GoodKey("asha@tuc.in")));

        Set<StudentId> ids = new HashSet<>();
        ids.add(new StudentId("FS-12", 7));
        ids.add(new StudentId("FS-12", 7));
        System.out.println("record set size: " + ids.size());

        // Same bucket, different keys: "Aa" and "BB" share a hash code
        System.out.println("hash Aa=" + "Aa".hashCode() + " BB=" + "BB".hashCode());
        Map<String, Integer> collide = new HashMap<>();
        collide.put("Aa", 1);
        collide.put("BB", 2);
        System.out.println("collision lookups: " + collide.get("Aa") + ", " + collide.get("BB"));

        // Never mutate a field used in hashCode while the object is a key
        class MutableKey {
            String code;
            MutableKey(String code) { this.code = code; }
            @Override public boolean equals(Object o) { return o instanceof MutableKey m && code.equals(m.code); }
            @Override public int hashCode() { return code.hashCode(); }
        }
        Map<MutableKey, String> courses = new HashMap<>();
        MutableKey key = new MutableKey("JAVA");
        courses.put(key, "Core Java");
        key.code = "SPRING";
        System.out.println("after mutation get(key): " + courses.get(key) + ", size: " + courses.size());
    }
}`,
      output: `bad equals: true
bad lookup: null
good lookup: Asha
record set size: 1
hash Aa=2112 BB=2112
collision lookups: 1, 2
after mutation get(key): null, size: 1`,
      runnable: true,
      steps: [
        'Save as HashMapContract.java, then run javac HashMapContract.java and java HashMapContract (Java 21, which supports pattern matching in instanceof and records).',
        'BadKey objects are equal but have different identity hash codes, so the lookup searches another bucket and returns null; GoodKey and the record work because equal objects return equal hash codes.',
        '"Aa" and "BB" collide in the same bucket but equals() separates them; mutating a key after insertion strands the entry, so keys should be immutable.',
      ],
    },
    {
      title: 'Streams and safe concurrency',
      level: 'advanced',
      language: 'java',
      filename: 'StreamsConcurrency.java',
      code: `import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

public class StreamsConcurrency {
    record Employee(String name, String dept, double salary, int years) {}

    public static void main(String[] args) throws Exception {
        List<Employee> staff = List.of(
            new Employee("Asha", "ENG", 120000, 5),
            new Employee("Rohan", "ENG", 95000, 2),
            new Employee("Meera", "HR", 70000, 7),
            new Employee("Kiran", "ENG", 150000, 9),
            new Employee("Neha", "SALES", 65000, 1));

        // Classic stream questions
        Map<String, Long> countByDept = staff.stream()
            .collect(Collectors.groupingBy(Employee::dept, TreeMap::new, Collectors.counting()));
        System.out.println("count by dept: " + countByDept);

        Map<String, Double> avgByDept = staff.stream()
            .collect(Collectors.groupingBy(Employee::dept, TreeMap::new, Collectors.averagingDouble(Employee::salary)));
        System.out.println("average salary: " + avgByDept);

        Optional<Employee> second = staff.stream()
            .sorted((e1, e2) -> Double.compare(e2.salary(), e1.salary()))
            .skip(1).findFirst();
        System.out.println("second highest: " + second.map(Employee::name).orElse("none"));

        String seniors = staff.stream().filter(e -> e.years() >= 5)
            .map(Employee::name).sorted().collect(Collectors.joining(", "));
        System.out.println("5+ years: " + seniors);

        Map<Boolean, List<String>> split = staff.stream().collect(Collectors.partitioningBy(
            e -> e.salary() >= 100000, Collectors.mapping(Employee::name, Collectors.toList())));
        System.out.println("100k+ partition: " + split);

        // Concurrency: 4 threads x 10,000 increments
        ExecutorService pool = Executors.newFixedThreadPool(4);
        AtomicInteger atomic = new AtomicInteger();
        Counter locked = new Counter();
        List<CompletableFuture<Void>> jobs = new java.util.ArrayList<>();
        for (int t = 0; t < 4; t++) {
            jobs.add(CompletableFuture.runAsync(() -> {
                for (int i = 0; i < 10_000; i++) {
                    atomic.incrementAndGet();
                    locked.increment();
                }
            }, pool));
        }
        CompletableFuture.allOf(jobs.toArray(new CompletableFuture[0])).join();
        System.out.println("atomic: " + atomic.get() + ", synchronized: " + locked.value());

        // Combine two async calls, then recover from a failure
        CompletableFuture<Integer> fee = CompletableFuture.supplyAsync(() -> 45000, pool);
        CompletableFuture<Integer> discount = CompletableFuture.supplyAsync(() -> 5000, pool);
        System.out.println("payable: " + fee.thenCombine(discount, (f, d) -> f - d).get());
        String recovered = CompletableFuture.<String>supplyAsync(() -> { throw new IllegalStateException("gateway down"); }, pool)
            .exceptionally(ex -> "fallback after " + ex.getCause().getMessage())
            .get();
        System.out.println(recovered);
        pool.shutdown();
    }

    static class Counter {
        private int count;
        synchronized void increment() { count++; }
        synchronized int value() { return count; }
    }
}`,
      output: `count by dept: {ENG=3, HR=1, SALES=1}
average salary: {ENG=121666.66666666667, HR=70000.0, SALES=65000.0}
second highest: Asha
5+ years: Asha, Kiran, Meera
100k+ partition: {false=[Rohan, Meera, Neha], true=[Asha, Kiran]}
atomic: 40000, synchronized: 40000
payable: 40000
fallback after gateway down`,
      runnable: true,
      steps: [
        'Save as StreamsConcurrency.java, then run javac StreamsConcurrency.java and java StreamsConcurrency (Java 21).',
        'groupingBy with TreeMap gives sorted, repeatable output; sorted, skip(1) and findFirst answer the classic second-highest-salary question.',
        'Four threads doing 40,000 increments get exactly 40,000 with AtomicInteger or synchronized methods; a plain int++ would lose updates because increment is read, add and write.',
      ],
    },
  ],
  lineByLine: [
    { code: 'record Course(String code, int fee) {}', note: 'an immutable data class with equals, hashCode and toString generated' },
    { code: 'Map<String, List<Employee>> byDept = list.stream().collect(Collectors.groupingBy(Employee::dept));', note: 'groups a list into a map of lists' },
    { code: 'try (var reader = Files.newBufferedReader(path)) { }', note: 'try-with-resources closes the reader even when an exception is thrown' },
  ],
  realWorld: [
    'At TUC, Core Java is the foundation of the Java full-stack path; these questions mirror the Core Java round used by most companies that hire Java developers, and the coding problems match common machine tests.',
  ],
  mistakes: [
    { mistake: 'Comparing strings with ==', fix: 'Use equals or equalsIgnoreCase, since == compares references, not content.' },
    { mistake: 'Overriding equals without hashCode', fix: 'Override both using the same fields, or use a record, so hash-based collections work.' },
    { mistake: 'Modifying a list while iterating it with a for-each loop', fix: 'Use Iterator.remove, removeIf, or collect into a new list to avoid ConcurrentModificationException.' },
  ],
  bestPractices: [
    'Answer with the rule, the reason, and a short code example.',
    'Know the complexity of each collection operation you mention.',
    'Use Java 21 features such as records where they simplify an answer.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the four pillars of OOP?', answer: 'Encapsulation hides state behind methods, inheritance reuses behaviour from a parent, polymorphism lets one call behave differently by type, and abstraction exposes only what callers need.' },
    { level: 'beginner', question: 'Why is String immutable in Java?', answer: 'Immutability makes strings safe to share in the string pool, safe as HashMap keys because their hash never changes, thread-safe without locks, and secure for values like file paths.' },
    { level: 'intermediate', question: 'What is the difference between an abstract class and an interface?', answer: 'An abstract class can hold state and constructors and supports single inheritance; an interface defines a contract with default and static methods, and a class can implement many.' },
    { level: 'intermediate', question: 'In an interview, how would you summarise how HashMap works internally?', answer: 'It hashes the key to choose a bucket in an array, stores entries in a list or tree per bucket, uses equals to find the exact key, and resizes when entries exceed 75 percent of capacity.' },
    { level: 'advanced', question: 'In an interview, how would you compare checked and unchecked exceptions?', answer: 'Checked exceptions such as IOException must be caught or declared and represent recoverable conditions; unchecked exceptions extend RuntimeException and usually indicate programming errors.' },
    { level: 'scenario', question: 'A production service slows down and then fails with OutOfMemoryError. How do you investigate?', answer: 'Capture a heap dump with -XX:+HeapDumpOnOutOfMemoryError, analyse it in Eclipse MAT for the largest retained objects, look for growing caches or static collections, and check GC logs.' },
    { level: 'production', question: 'Two threads update a shared balance and the total is wrong. What is happening and how do you fix it?', answer: 'balance += amount is not atomic, so updates race and overwrite each other; protect it with synchronized, a lock or AtomicLong, or keep the balance in the database with a transaction.' },
    { level: 'advanced', question: 'What is the difference between synchronized and volatile?', answer: 'volatile guarantees visibility of the latest write across threads but not atomicity, while synchronized provides both mutual exclusion and visibility for the guarded block.' },
    { level: 'advanced', question: 'What are virtual threads in Java 21 and when do they help?', answer: 'Lightweight threads managed by the JVM that make blocking I/O code cheap to run in huge numbers, helping request-per-thread servers; they do not speed up CPU-bound work.' },
    { level: 'production', question: 'Why use ConcurrentHashMap instead of Collections.synchronizedMap?', answer: 'ConcurrentHashMap allows concurrent reads and fine-grained locked writes with atomic methods like computeIfAbsent, while synchronizedMap locks the whole map for every operation.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Coding round practice', task: 'Solve reverse a string, find duplicate characters, check anagrams, find the second-highest number and count word frequency, each with streams and with loops.', expected: 'Ten working solutions with time complexity stated for each.' },
    { level: 'intermediate', title: 'HashMap from scratch', task: 'Implement a simple hash map with put, get, remove and resizing, then test it with colliding keys.', expected: 'All tests pass, including collisions and resizing past the load factor.' },
    { level: 'advanced', title: 'Concurrency lab', task: 'Build a bank account transfer program that deadlocks, then fix it with ordered locking and verify totals under load.', expected: 'A deadlock reproduced with a thread dump, then a fixed version where totals always balance.' },
  ],
  quiz: [
    { question: 'What does new String("java") == "java" return?', options: ['true', 'false', 'It does not compile', 'It depends on the JVM'], answer: 1, explanation: 'new String creates a separate object, so == compares two different references; use equals for content.' },
    { question: 'What happens if you override equals but not hashCode and use the object as a HashMap key?', options: ['Compile error', 'Lookups with an equal key may return null', 'HashMap calls equals only', 'It works normally'], answer: 1, explanation: 'HashMap finds the bucket with hashCode first, so equal objects with different hash codes land in different buckets.' },
    { question: 'Which is a thread-safe way to increment a shared counter?', options: ['count++ on an int', 'A volatile int with count++', 'AtomicInteger.incrementAndGet()', 'A static int'], answer: 2, explanation: 'AtomicInteger performs the read, add and write as one atomic operation; volatile alone does not make ++ atomic.' },
  ],
  diagrams: ['jvm-architecture', 'java-hashmap'],
};
