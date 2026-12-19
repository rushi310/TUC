import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'hashmap-internals',
  title: 'HashMap Internals',
  level: 'advanced',
  minutes: 50,
  summary:
    'How HashMap stores entries in buckets, turns a hashCode into an index, handles collisions with linked nodes and red-black trees, and resizes — plus the equals()/hashCode() contract every interviewer asks about.',

  definition: [
    '`HashMap<K, V>` is Java’s general-purpose key-value map. Internally it is an array of buckets (`Node<K,V>[] table`). Each key is hashed to a bucket index; entries that land in the same bucket are chained as a linked list, or as a red-black tree once a bucket grows large.',
    'It provides average O(1) `get`, `put` and `remove`, allows one `null` key and multiple `null` values, makes no ordering guarantee, and is not thread-safe.',
  ],
  why: [
    'Searching a `List` for a key is O(n): with a million students you might compare a million keys per lookup. Hashing jumps directly to a small bucket, so lookups stay fast regardless of size — this is why maps back caches, indexes, counters, deduplication and almost every business application.',
    'Knowing the internals explains real bugs: objects "disappearing" from a map because a key was mutated, poor performance from a bad `hashCode()`, `ConcurrentModificationException` during iteration, and data corruption when several threads share a `HashMap`.',
  ],
  internals: [
    'Hashing: `put(key, value)` calls `key.hashCode()` and then spreads it with `hash = h ^ (h >>> 16)`. XORing the high 16 bits into the low 16 bits matters because the index uses only the low bits; without spreading, keys whose hashes differ only in high bits would always collide in small tables.',
    'Index: the table length n is always a power of two (default 16), so `index = (n - 1) & hash` — a fast bitmask equivalent to `hash mod n`. With n = 16 only the lowest 4 bits choose the bucket.',
    'Collisions: if the bucket is empty, a new `Node(hash, key, value, next)` is placed there. Otherwise HashMap walks the bucket comparing first the stored hash (cheap) and then `equals()`. If an equal key exists its value is replaced and the old value returned; otherwise the new node is appended to the end of the chain.',
    'Treeification (Java 8+): when a bucket reaches 8 nodes (`TREEIFY_THRESHOLD`) and the table has at least 64 buckets (`MIN_TREEIFY_CAPACITY`), the chain becomes a red-black tree of `TreeNode`s, improving worst-case lookup in that bucket from O(n) to O(log n). Below 64 buckets the table is resized instead. A tree shrinking to 6 nodes (`UNTREEIFY_THRESHOLD`) converts back to a list.',
    'Resizing: when `size` exceeds `capacity × loadFactor` (16 × 0.75 = 12 by default), the table doubles. Because capacity is a power of two, each entry either stays at index i or moves to i + oldCapacity depending on one extra hash bit, so no full rehash is needed. Resizing is O(n), which is why setting an initial capacity helps when the size is known.',
    'Null key: `hash(null)` is 0, so the null key always lives in bucket 0.',
  ],
  syntax: [
    {
      title: 'Common HashMap operations',
      level: 'beginner',
      language: 'java',
      code: `Map<String, Integer> marks = new HashMap<>();      // capacity 16, load factor 0.75
Map<String, Integer> sized = new HashMap<>(1_000);  // rounds up to 1024 buckets

marks.put("Asha", 91);                 // insert, returns previous value or null
marks.get("Asha");                     // 91
marks.getOrDefault("Ravi", 0);         // 0
marks.putIfAbsent("Ravi", 78);
marks.merge("Asha", 5, Integer::sum);  // 96
marks.computeIfAbsent("Meera", k -> 0);
marks.containsKey("Ravi");             // true
marks.remove("Ravi");

for (Map.Entry<String, Integer> e : marks.entrySet()) {
    System.out.println(e.getKey() + " = " + e.getValue());
}`,
    },
  ],
  examples: [
    {
      title: 'Counting word frequency',
      level: 'beginner',
      language: 'java',
      filename: 'WordCount.java',
      code: `import java.util.HashMap;
import java.util.Map;
import java.util.TreeMap;

public class WordCount {
    public static void main(String[] args) {
        String text = "java is fun and java is powerful";
        Map<String, Integer> counts = new HashMap<>();

        for (String word : text.split(" ")) {
            counts.merge(word, 1, Integer::sum);
        }

        // HashMap has no order; copy into a TreeMap to print sorted by key
        System.out.println(new TreeMap<>(counts));
    }
}`,
      runnable: true,
      output: '{and=1, fun=1, is=2, java=2, powerful=1}',
      steps: [
        'For each word, `merge` inserts 1 if the key is absent, or applies `Integer::sum` to add 1 to the existing count.',
        'Each `merge` hashes the word to a bucket — average O(1) per word, O(n) for the whole text.',
        'Printing a HashMap directly would show an unspecified order, so the example copies into a `TreeMap` for sorted output.',
      ],
    },
    {
      title: 'Why equals() and hashCode() must be overridden together',
      level: 'intermediate',
      language: 'java',
      filename: 'EqualsHashCodeDemo.java',
      code: `import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

public class EqualsHashCodeDemo {

    // Broken: equals() overridden, hashCode() NOT overridden
    static class BadStudent {
        final String rollNo;
        BadStudent(String rollNo) { this.rollNo = rollNo; }
        @Override public boolean equals(Object o) {
            return o instanceof BadStudent s && rollNo.equals(s.rollNo);
        }
    }

    // Correct: both overridden using the same fields
    static class Student {
        final String rollNo;
        Student(String rollNo) { this.rollNo = rollNo; }
        @Override public boolean equals(Object o) {
            return o instanceof Student s && rollNo.equals(s.rollNo);
        }
        @Override public int hashCode() { return Objects.hash(rollNo); }
    }

    // Modern alternative: records generate equals() and hashCode() automatically
    record StudentId(String rollNo) {}

    public static void main(String[] args) {
        Map<BadStudent, String> bad = new HashMap<>();
        bad.put(new BadStudent("R-101"), "Asha");
        System.out.println("bad lookup:    " + bad.get(new BadStudent("R-101")));

        Map<Student, String> good = new HashMap<>();
        good.put(new Student("R-101"), "Asha");
        System.out.println("good lookup:   " + good.get(new Student("R-101")));

        Map<StudentId, String> rec = new HashMap<>();
        rec.put(new StudentId("R-101"), "Asha");
        System.out.println("record lookup: " + rec.get(new StudentId("R-101")));
    }
}`,
      runnable: true,
      output: `bad lookup:    null
good lookup:   Asha
record lookup: Asha`,
      steps: [
        '`BadStudent` inherits `Object.hashCode()`, which is based on identity, so two equal students almost certainly get different hashes and land in different buckets.',
        '`get` looks in the wrong bucket (and compares stored hashes first), so it never even calls `equals` — it returns null.',
        '`Student` computes the hash from `rollNo`, the same field `equals` uses, so equal keys always reach the same bucket.',
        'A `record` generates consistent `equals`/`hashCode` from its components — the safest choice for map keys.',
      ],
    },
    {
      title: 'Mutable keys and concurrency hazards',
      level: 'advanced',
      language: 'java',
      filename: 'HashMapHazards.java',
      code: `import java.util.*;
import java.util.concurrent.*;

public class HashMapHazards {
    static final class Key {
        String code;
        Key(String code) { this.code = code; }
        @Override public boolean equals(Object o) { return o instanceof Key k && code.equals(k.code); }
        @Override public int hashCode() { return code.hashCode(); }
    }

    public static void main(String[] args) throws Exception {
        // 1. Mutating a key after insertion "loses" the entry
        Map<Key, String> map = new HashMap<>();
        Key key = new Key("JAVA");
        map.put(key, "Core Java");
        key.code = "SPRING"; // hash changed, but the node stays in the old bucket
        System.out.println("after mutation:  " + map.get(key) + ", size=" + map.size());

        // 2. Concurrent writes: use ConcurrentHashMap, not HashMap
        Map<Integer, Integer> safe = new ConcurrentHashMap<>();
        try (ExecutorService pool = Executors.newFixedThreadPool(8)) {
            for (int t = 0; t < 8; t++) {
                pool.submit(() -> {
                    for (int i = 0; i < 10_000; i++) safe.merge(i % 100, 1, Integer::sum);
                });
            }
        } // close() waits for all tasks (Java 19+)
        int total = safe.values().stream().mapToInt(Integer::intValue).sum();
        System.out.println("concurrent total: " + total);
    }
}`,
      runnable: true,
      output: `after mutation:  null, size=1
concurrent total: 80000`,
      steps: [
        'After `key.code` changes, `get(key)` computes a new hash and searches a different bucket, so the entry is unreachable even though `size()` is still 1 — a memory leak in long-lived maps.',
        'Keys should be immutable (Strings, records, enums, or classes with final fields).',
        '`HashMap` is not thread-safe: concurrent `put`/`merge` can lose updates or corrupt internal structure. `ConcurrentHashMap` performs `merge` atomically per key.',
        '8 threads × 10,000 increments = 80,000 exactly with `ConcurrentHashMap`; with a plain `HashMap` the result would be unpredictable.',
      ],
    },
  ],
  lineByLine: [
    { code: 'static final int hash(Object key) { int h; return (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16); }', note: 'The actual JDK spreading function: null maps to 0, otherwise the high bits are mixed into the low bits.' },
    { code: 'tab[i = (n - 1) & hash]', note: 'Bucket index from the low bits of the spread hash; requires n to be a power of two.' },
    { code: 'if (p.hash == hash && ((k = p.key) == key || (key != null && key.equals(k))))', note: 'Key comparison order: cheap int hash check, then reference equality, then `equals()`.' },
    { code: 'if (++size > threshold) resize();', note: 'After inserting a new mapping, the table doubles when the threshold (capacity × load factor) is exceeded.' },
  ],
  realWorld: [
    'Spring Boot services use `Map<Long, List<OrderDto>>` with `Collectors.groupingBy` (which builds a HashMap) to group database rows before building responses.',
    'In-memory caches and lookup tables (e.g. product id → product) avoid repeated database queries; for multi-threaded web servers they use `ConcurrentHashMap` or a cache library such as Caffeine.',
    'Hibernate’s persistence context keeps loaded entities in a map keyed by entity id, which is why entity `equals`/`hashCode` implementations must be stable.',
  ],
  mistakes: [
    { mistake: 'Overriding `equals()` without `hashCode()`.', fix: 'Always override both using the same fields, or use a `record`.' },
    { mistake: 'Using mutable objects as keys and changing them after insertion.', fix: 'Use immutable keys; if a key must change, remove the entry, change it, then re-insert.' },
    { mistake: 'Sharing a `HashMap` between threads.', fix: 'Use `ConcurrentHashMap` (or confine the map to one thread).' },
    { mistake: 'Relying on iteration order.', fix: 'Use `LinkedHashMap` for insertion order or `TreeMap` for sorted order.' },
    { mistake: 'Modifying the map while iterating with a for-each loop.', fix: 'Use `iterator.remove()`, `removeIf` on `entrySet()`, or collect changes and apply afterwards.' },
  ],
  bestPractices: [
    'Program to the `Map` interface: `Map<String, Integer> m = new HashMap<>();`.',
    'Set an initial capacity when the size is known: `new HashMap<>(expected * 4 / 3 + 1)` or `HashMap.newHashMap(expected)` (Java 19+).',
    'Use `merge`, `computeIfAbsent` and `getOrDefault` instead of get-check-put sequences.',
    'Keep keys immutable and give them good `hashCode` distribution.',
    'Choose `ConcurrentHashMap` for shared mutable state and `EnumMap` for enum keys.',
  ],
  interview: [
    { level: 'beginner', question: 'How does HashMap work internally?', answer: 'HashMap keeps an array of buckets. On `put`, it calls `hashCode()` on the key, spreads the bits, and computes the bucket index with `(n − 1) & hash`. If the bucket is empty it stores a new node; otherwise it compares hash and `equals()` with existing nodes in that bucket and either replaces the value of an equal key or appends a new node. `get` follows the same path to find the node. When the number of entries exceeds capacity × load factor (0.75), the array doubles and entries are redistributed.' },
    { level: 'beginner', question: 'What is a collision and how is it handled?', answer: 'A collision happens when two different keys map to the same bucket index. HashMap stores both entries in the same bucket as a linked list of nodes and uses `equals()` to find the right one. Since Java 8, if a bucket grows to 8 nodes and the table has at least 64 buckets, the list is converted to a red-black tree so lookups in that bucket become O(log n).' },
    { level: 'intermediate', question: 'What is the equals() and hashCode() contract?', answer: 'If two objects are equal according to `equals()`, they must return the same `hashCode()`. The reverse is not required: unequal objects may share a hash code (that is a collision). `hashCode()` must also be consistent while the fields used by `equals` do not change. Breaking the contract makes HashMap and HashSet fail to find entries because equal keys are looked up in different buckets.' },
    { level: 'intermediate', question: 'What are load factor and initial capacity?', answer: 'Capacity is the number of buckets (default 16, always a power of two). Load factor (default 0.75) is how full the map can get before resizing: when size exceeds capacity × load factor, capacity doubles. 0.75 balances memory use against collision chains. If you know you will store about 10,000 entries, setting an initial capacity avoids several resize operations.' },
    { level: 'advanced', question: 'Why is the table size always a power of two?', answer: 'So the bucket index can be computed with a fast bitmask `(n − 1) & hash` instead of a modulo, and so resizing is cheap: when the table doubles, each entry either stays at the same index or moves exactly `oldCapacity` positions, decided by a single bit of its hash. The hash spreading `h ^ (h >>> 16)` compensates for the mask only using the low bits.' },
    { level: 'advanced', question: 'Difference between HashMap, LinkedHashMap, TreeMap, Hashtable and ConcurrentHashMap?', answer: 'HashMap: unordered, allows one null key, not thread-safe, O(1) average. LinkedHashMap: HashMap plus a doubly linked list giving insertion (or access) order — useful for LRU caches. TreeMap: red-black tree sorted by key, O(log n), no null keys with natural ordering. Hashtable: legacy, synchronized on every method, no nulls. ConcurrentHashMap: thread-safe with fine-grained locking/CAS per bin, high concurrency, no null keys or values.' },
    { level: 'scenario', question: 'A cache stored in a HashMap keeps growing and lookups return null for keys that seem present. What do you check?', answer: 'First, whether keys are mutable and modified after insertion — their hash changes so lookups go to the wrong bucket while the old entries remain (a leak). Second, whether the key class implements `equals` and `hashCode` consistently. Third, whether the map is shared across threads, which can corrupt it; replace with `ConcurrentHashMap` or a bounded cache like Caffeine with eviction.' },
    { level: 'production', question: 'Your service slows down badly under a specific traffic pattern; profiling shows time inside HashMap.get. What could cause it?', answer: 'Many keys colliding into few buckets — for example a custom key with a poor `hashCode` (returning a constant or using only one low-variance field), or attacker-chosen keys. Long chains make lookups O(n). Fix the `hashCode` to use all identifying fields (`Objects.hash` or a record). Java 8 treeification limits the worst case to O(log n) when keys are `Comparable`, but a good hash function is the real fix.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Student marks register', task: 'Store roll number → marks for 10 students, print the topper, the average and all students above 75 using `entrySet()`.', expected: 'Correct output with no `NullPointerException` for missing roll numbers (use `getOrDefault`).' },
    { level: 'intermediate', title: 'Custom key', task: 'Create a `CourseKey(String code, int year)` class, override `equals`/`hashCode`, and prove with a test that a new equal instance finds the stored value. Repeat using a `record`.', expected: 'Both implementations pass; removing `hashCode` makes the test fail.' },
    { level: 'advanced', title: 'Build a mini HashMap', task: 'Implement `MyHashMap<K,V>` with an array of nodes, hash spreading, chaining, `put/get/remove` and resizing at 0.75 load factor. Benchmark 1,000,000 inserts against `java.util.HashMap`.', expected: 'Correct results for all operations and a short write-up explaining the performance difference.' },
  ],
  quiz: [
    { question: 'With the default capacity 16, which bits of the spread hash choose the bucket?', options: ['The highest 4 bits', 'The lowest 4 bits', 'All 32 bits', 'A random subset'], answer: 1, explanation: '(16 − 1) & hash = hash & 0b1111.' },
    { question: 'When does a bucket become a red-black tree?', options: ['Always, from the first collision', 'At 8 nodes when the table has at least 64 buckets', 'When the load factor is exceeded', 'Only for String keys'], answer: 1, explanation: 'TREEIFY_THRESHOLD = 8 and MIN_TREEIFY_CAPACITY = 64; otherwise the table is resized.' },
    { question: 'Two keys are equal() but have different hashCode(). What happens?', options: ['HashMap merges them', 'Lookups may fail because they go to different buckets', 'A compile error', 'HashMap throws an exception'], answer: 1, explanation: 'The contract is broken; the map looks in the wrong bucket.' },
    { question: 'Default capacity 16 and load factor 0.75. Inserting which entry triggers the first resize?', options: ['The 12th', 'The 13th', 'The 16th', 'The 17th'], answer: 1, explanation: 'Resize occurs when size exceeds the threshold 12, i.e. on the 13th insertion.' },
  ],
  diagrams: ['java-hashmap'],
};
