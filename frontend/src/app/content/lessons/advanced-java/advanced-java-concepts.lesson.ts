import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'advanced-java-concepts',
  title: 'Advanced Java Concepts',
  level: 'advanced',
  minutes: 35,
  summary: 'Building immutable classes, using nested and anonymous classes correctly, finding memory leaks, and measuring performance instead of guessing.',

  definition: [
    'An immutable object never changes its state after construction. An operation delivers a new object instead.',
    'Java knows four kinds of nested classes: static nested, inner (non-static), local and anonymous.',
    'A memory leak in Java means that objects are still reachable although the program no longer needs them.',
  ],
  why: [
    'These topics decide whether an application runs reliably for weeks, and they are typical for interviews at an advanced level.',
  ],
  internals: [
    'Immutable: class `final`, fields `private final`, no setters, defensive copies of mutable values both on the way in and on the way out. Correctly constructed `final` fields are safely visible to all threads.',
    'An inner class contains a hidden reference to its outer object. As long as it lives, the outer object cannot be collected. Since Java 18, `javac` omits it if it is not used.',
    'A lambda only captures `this` if it uses a member of the outer object.',
    'The JIT compiler optimises during running. A measurement with `System.nanoTime()` around a loop therefore often measures something else, for example warm-up or removed code.',
  ],
  syntax: [
    {
      title: 'Defensive copies',
      level: 'beginner',
      language: 'java',
      code: `public final class Team {
    private final List<String> members;
    public Team(List<String> members) { this.members = List.copyOf(members); }
    public List<String> members() { return members; }          // already unmodifiable
}`,
    },
    {
      title: 'Kinds of nested classes',
      level: 'intermediate',
      language: 'java',
      code: `class Outer {
    static class Nested { }                         // new Outer.Nested()
    class Inner { }                                 // outer.new Inner()
    void work() {
        class Local { }                             // only visible in this method
        Runnable r = new Runnable() { public void run() { } };   // anonymous
    }
}`,
    },
    {
      title: 'Recording and evaluating',
      level: 'advanced',
      language: 'bash',
      code: `jcmd <pid> JFR.start duration=60s filename=app.jfr settings=profile
jfr summary app.jfr
jfr print --events jdk.ExecutionSample app.jfr | head
jcmd <pid> GC.heap_dump /tmp/heap.hprof`,
    },
  ],
  examples: [
    {
      title: 'Really immutable',
      level: 'beginner',
      language: 'java',
      filename: 'ImmutableRoute.java',
      code: `import java.util.*;

public class ImmutableRoute {
    static final class LeakyRoute {
        private final List<String> stops;
        LeakyRoute(List<String> stops) { this.stops = stops; }       // final, but not protected
        List<String> stops() { return stops; }
    }

    record Route(String name, List<String> stops) {
        Route { stops = List.copyOf(stops); }
        Route withStop(String stop) {
            List<String> more = new ArrayList<>(stops);
            more.add(stop);
            return new Route(name, more);
        }
    }

    public static void main(String[] args) {
        List<String> source = new ArrayList<>(List.of("Pune"));
        LeakyRoute leaky = new LeakyRoute(source);
        Route route = new Route("west", source);
        source.add("Mumbai");
        System.out.println("leaky " + leaky.stops() + ", route " + route.stops());

        leaky.stops().clear();
        System.out.println("leaky " + leaky.stops());
        try { route.stops().clear(); } catch (UnsupportedOperationException e) { System.out.println("route is protected"); }

        Route longer = route.withStop("Nashik");
        System.out.println(route.stops() + " and " + longer.stops());
    }
}`,
      output: `leaky [Pune, Mumbai], route [Pune]
leaky []
route is protected
[Pune] and [Pune, Nashik]`,
      runnable: true,
      steps: [
        '`final` only protects the variable, not the list behind it.',
        '`List.copyOf` in the compact constructor separates the record from the list of the caller.',
        '`withStop` delivers a new object. Others who hold the old one are not affected.',
      ],
    },
    {
      title: 'Nested classes in comparison',
      level: 'intermediate',
      language: 'java',
      filename: 'NestedKinds.java',
      code: `import java.lang.reflect.Modifier;
import java.util.function.Supplier;

public class NestedKinds {
    private final String name;
    NestedKinds(String name) { this.name = name; }

    static class Nested { String show() { return "no outer object"; } }
    class Inner {
        private final String name = "inner";
        String show() { return name + " in " + NestedKinds.this.name; }
    }

    Supplier<String> anonymous() {
        return new Supplier<>() {
            private int calls = 0;                                  // an anonymous class can have a state
            @Override public String get() { return "anonymous " + ++calls + " of " + name; }
        };
    }
    Supplier<String> lambda() { return () -> "lambda of " + this.name; }      // this is the outer object

    public static void main(String[] args) {
        NestedKinds outer = new NestedKinds("outer");
        System.out.println(new Nested().show());
        NestedKinds.Inner inner = outer.new Inner();
        System.out.println(inner.show());

        Supplier<String> a = outer.anonymous();
        a.get();
        System.out.println(a.get());
        System.out.println(outer.lambda().get());

        System.out.println("Nested static: " + Modifier.isStatic(Nested.class.getModifiers())
            + ", Inner static: " + Modifier.isStatic(Inner.class.getModifiers()));
        System.out.println("anonymous class name: " + a.getClass().getName());
    }
}`,
      output: `no outer object
inner in outer
anonymous 2 of outer
lambda of outer
Nested static: true, Inner static: false
anonymous class name: NestedKinds$1`,
      runnable: true,
      steps: [
        'An inner class needs an outer object for its creation: `outer.new Inner()`.',
        'With `NestedKinds.this.name`, the inner class reaches the hidden field of the same name.',
        'In an anonymous class, `this` is the anonymous object itself; in a lambda, it is the surrounding one.',
      ],
    },
    {
      title: 'Finding and fixing leaks',
      level: 'advanced',
      language: 'java',
      filename: 'LeakHunt.java',
      code: `import java.util.*;
import java.util.function.Consumer;

public class LeakHunt {
    /** Leak 1: a static collection that only ever grows. */
    static final Map<String, byte[]> UNBOUNDED = new HashMap<>();

    /** Solution: a cache with an upper limit that removes the entry not used for the longest time. */
    static class BoundedCache<K, V> extends LinkedHashMap<K, V> {
        private final int max;
        BoundedCache(int max) { super(16, 0.75f, true); this.max = max; }
        @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) { return size() > max; }
    }

    /** Leak 2: listeners that nobody unsubscribes. Solution: the subscription can be closed. */
    static class EventBus {
        private final List<Consumer<String>> listeners = new ArrayList<>();
        interface Subscription extends AutoCloseable { @Override void close(); }
        Subscription subscribe(Consumer<String> l) { listeners.add(l); return () -> listeners.remove(l); }
        int size() { return listeners.size(); }
    }

    /** Leak 3: a key whose hash code changes can no longer be found or removed. */
    static class MutableKey {
        String id; MutableKey(String id) { this.id = id; }
        @Override public int hashCode() { return id.hashCode(); }
        @Override public boolean equals(Object o) { return o instanceof MutableKey k && k.id.equals(id); }
    }

    public static void main(String[] args) {
        BoundedCache<String, byte[]> bounded = new BoundedCache<>(100);
        for (int i = 0; i < 1000; i++) {
            UNBOUNDED.put("page-" + i, new byte[10]);
            bounded.put("page-" + i, new byte[10]);
        }
        System.out.println("unbounded " + UNBOUNDED.size() + ", bounded " + bounded.size());

        EventBus bus = new EventBus();
        bus.subscribe(e -> { });                                   // forgotten
        try (var subscription = bus.subscribe(e -> { })) { System.out.println("listeners " + bus.size()); }
        System.out.println("listeners " + bus.size());

        Set<MutableKey> keys = new HashSet<>();
        MutableKey key = new MutableKey("a");
        keys.add(key);
        key.id = "b";
        System.out.println("removed: " + keys.remove(key) + ", still in the set: " + keys.size());
    }
}`,
      output: `unbounded 1000, bounded 100
listeners 2
listeners 1
removed: false, still in the set: 1`,
      runnable: true,
      steps: [
        'The garbage collector cannot help: all these objects are still reachable.',
        'With `accessOrder = true`, `LinkedHashMap` becomes a simple LRU cache. It is not thread-safe.',
        'Keys in hash collections must be immutable, otherwise entries become unreachable garbage in the set.',
        'In real applications, a heap dump in Eclipse MAT shows through which chain of references an object is being held.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Map<Key, Value> cache = Collections.synchronizedMap(new WeakHashMap<>());', note: 'Removes entries as soon as the key is no longer referenced elsewhere. Not suitable for `String` literals as keys, because these are never released.' },
  ],
  realWorld: [
    'A web application with a static list that grows with every request crashes after a few days with an `OutOfMemoryError`.',
  ],
  mistakes: [
    { mistake: 'Returning `Date` or an array from an "immutable" class directly.', fix: 'Return a copy or use immutable types such as `Instant` and `List`.' },
    { mistake: 'Optimising by feeling.', fix: 'Profile first; the bottleneck is often the database or the network and not the loop.' },
    { mistake: 'Measuring with a self-written loop and `nanoTime`.', fix: 'Use JMH (Java Microbenchmark Harness), which takes warm-up and removal of unused code into account.' },
  ],
  bestPractices: [
    'Make classes immutable by default and only allow changes where they are needed. Records help with that.',
    'Declare nested classes `static` unless they need the outer object.',
    'Measure first with a profiler (Java Flight Recorder), then optimise the place that really costs time.',
  ],
  interview: [
    { level: 'beginner', question: 'Which rules apply to an immutable class?', answer: 'Class `final`, all fields `private final`, no changing methods, and defensive copies of mutable values when accepting and returning them. A record with copies in the constructor fulfils this.' },
    { level: 'beginner', question: 'What is the difference between a static nested and an inner class?', answer: 'The static nested class is independent of an object of the outer class. The inner class belongs to such an object, can access its fields, and can hold it in memory.' },
    { level: 'intermediate', question: 'Can there be memory leaks in Java despite garbage collection?', answer: 'Yes. The collector only removes unreachable objects. Growing static collections, listeners that were not removed, and `ThreadLocal` values in pools remain reachable.' },
    { level: 'intermediate', question: 'Why are immutable objects helpful for concurrency?', answer: 'Nobody can change them, so reading needs no lock. With `final` fields, the memory model guarantees that other threads see the fully constructed object.' },
    { level: 'advanced', question: 'How do an anonymous class and a lambda differ?', answer: 'The anonymous class is a class of its own with its own `this`, can have fields and implement several methods. A lambda is only possible for functional interfaces, and its `this` is that of the surroundings.' },
    { level: 'scenario', question: 'The memory usage of a service rises continuously over days. How do you proceed?', answer: 'I observe the heap after full collections. If the base line rises, I take two heap dumps at an interval, compare the classes that are growing, and follow the path to the GC root. Then I fix the holder.' },
    { level: 'production', question: 'An endpoint is sometimes slow in production, but never locally. How do you find the cause?', answer: 'I let Java Flight Recorder run with low overhead and look at CPU samples, lock waiting times, garbage collection pauses and I/O for the time of the slow requests. I change something only when the recording shows the cause.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Immutable order', task: 'Build an `Order` with a list of items and an `Instant`, including `withItem`.', expected: 'Neither a change to the original list nor one to the returned list can influence the object; a test proves both.' },
    { level: 'intermediate', title: 'Provoking a leak', task: 'Write a program with a static list that grows, start it with `-Xmx64m -XX:+HeapDumpOnOutOfMemoryError` and examine the dump.', expected: 'You can name the class with the highest retained size and the path to the static field.' },
    { level: 'advanced', title: 'Benchmark', task: 'Compare string concatenation with `+=` and `StringBuilder` for 1,000 parts using JMH.', expected: 'You show values with a margin of error and explain why the difference is negligible with three parts.' },
  ],
  quiz: [
    { question: 'What does `final List<String> names` guarantee?', options: ['The list cannot be changed', 'The variable always refers to the same list', 'The elements are immutable'], answer: 1, explanation: '`final` concerns the reference. Only `List.copyOf` makes the content unmodifiable.' },
    { question: 'Which nested class can hold its outer object in memory?', options: ['Static nested class', 'Record', 'Inner (non-static) class'], answer: 2, explanation: 'It has a hidden reference to the outer object if it uses it.' },
    { question: 'What is the best first step with a performance problem?', options: ['Record a profile under realistic load', 'Replace all loops with streams', 'Increase the heap'], answer: 0, explanation: 'Without a measurement, it remains unclear which place costs time at all.' },
  ],
  diagrams: [],
};
