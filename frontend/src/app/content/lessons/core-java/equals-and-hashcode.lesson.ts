import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'equals-and-hashcode',
  title: 'equals() and hashCode()',
  level: 'intermediate',
  minutes: 20,
  summary: 'The contract between both methods, why violating it makes objects disappear in hash collections, and how records solve it.',

  definition: [
    '`equals` states when two objects are considered equal. `hashCode` delivers a number that matches: equal objects must have the same.',
  ],
  why: [
    '`HashMap` and `HashSet` first search by the hash code and then compare with `equals`. If both do not match, they do not find what is there.',
  ],
  internals: [
    'Contract of `equals`: reflexive, symmetric, transitive, consistent, and `x.equals(null)` is `false`.',
    'Contract of `hashCode`: equal objects have the same hash code. Unequal ones may have the same (collision).',
    'As long as the object does not change, the hash code must remain the same.',
    'Good hash codes distribute evenly. `Objects.hash(a, b)` is convenient, by hand `31 * a + b`.',
    'Use the same fields in both methods.',
    'Records generate both from all components. Arrays in records are compared only by reference.',
    'For entities with an id: equality by id, not by all fields.',
    '`float` and `double` are compared with `Double.compare`.',
  ],
  syntax: [
    {
      title: 'By hand and as a record',
      level: 'intermediate',
      language: 'java',
      code: `final class Point {
    private final int x, y;
    Point(int x, int y) { this.x = x; this.y = y; }
    @Override public boolean equals(Object o) {
        if (this == o) return true;
        return o instanceof Point p && x == p.x && y == p.y;
    }
    @Override public int hashCode() { return 31 * x + y; }
}
record PointRecord(int x, int y) {}             // the same, in one line`,
    },
  ],
  examples: [
    {
      title: 'Forgetting hashCode',
      level: 'beginner',
      language: 'java',
      filename: 'MissingHash.java',
      code: `import java.util.*;

public class MissingHash {
    static class Half {                                      // only equals
        final String code; Half(String code) { this.code = code; }
        @Override public boolean equals(Object o) { return o instanceof Half h && code.equals(h.code); }
    }
    record Full(String code) {}

    public static void main(String[] args) {
        System.out.println("equal: " + new Half("a").equals(new Half("a")));
        Map<Half, String> bad = new HashMap<>();
        bad.put(new Half("a"), "found");
        Map<Full, String> good = new HashMap<>();
        good.put(new Full("a"), "found");
        System.out.println("with equals only: " + bad.get(new Half("a")));
        System.out.println("record: " + good.get(new Full("a")));
    }
}`,
      output: `equal: true
with equals only: null
record: found`,
      runnable: true,
      steps: [
        'Both `Half` objects are equal but have different hash codes from `Object`. The map searches in the wrong place.',
        'It could be found by chance, if both ended up in the same place with the same hash. This practically never happens.',
      ],
    },
    {
      title: 'Looking into the buckets',
      level: 'intermediate',
      language: 'java',
      filename: 'Buckets.java',
      code: `import java.util.*;

public class Buckets {
    static int bucket(Object key, int buckets) { int h = key.hashCode(); return (h ^ (h >>> 16)) & (buckets - 1); }     // as in HashMap

    static int comparisons;
    record Good(int id) { @Override public boolean equals(Object o) { comparisons++; return o instanceof Good g && id == g.id; } @Override public int hashCode() { return id; } }
    record Constant(int id) { @Override public boolean equals(Object o) { comparisons++; return o instanceof Constant c && id == c.id; } @Override public int hashCode() { return 1; } }

    public static void main(String[] args) {
        for (String key : List.of("Asha", "Ben", "Aa", "BB")) System.out.println(key + " hash " + key.hashCode() + " bucket " + bucket(key, 16));

        Set<Object> good = new HashSet<>(), bad = new HashSet<>();
        for (int i = 0; i < 100; i++) good.add(new Good(i));
        System.out.println("good: " + comparisons + " comparisons, size " + good.size());
        comparisons = 0;
        for (int i = 0; i < 100; i++) bad.add(new Constant(i));
        System.out.println("constant: more than 1000 comparisons " + (comparisons > 1000) + ", size " + bad.size());
    }
}`,
      output: `Asha hash 2050251 bucket 4
Ben hash 66667 bucket 10
Aa hash 2112 bucket 0
BB hash 2112 bucket 0
good: 0 comparisons, size 100
constant: more than 1000 comparisons true, size 100`,
      runnable: true,
      steps: [
        '"Aa" and "BB" have the same hash code and end up in the same place. This is permitted, and `equals` distinguishes them.',
        'A constant hash code is correct but slow: each new element is compared with those already there.',
        '`HashMap` converts overfull places into trees, which helps mainly if the keys are `Comparable`.',
      ],
    },
    {
      title: 'Entities, arrays and inheritance',
      level: 'advanced',
      language: 'java',
      filename: 'EqualsDesign.java',
      code: `import java.util.*;

public class EqualsDesign {
    /** Entity: identity through the number. Changes to the name have no effect on sets. */
    static class Customer {
        private final long id; private String name;
        Customer(long id, String name) { this.id = id; this.name = name; }
        void rename(String name) { this.name = name; }
        @Override public final boolean equals(Object o) { return o instanceof Customer c && id == c.id; }
        @Override public final int hashCode() { return Long.hashCode(id); }
    }

    record BadKey(String name, int[] parts) {}
    record GoodKey(String name, List<Integer> parts) { GoodKey { parts = List.copyOf(parts); } }

    record Email(String value) {                                              // own rule: normalise when creating
        Email { value = value.strip().toLowerCase(Locale.ROOT); }
    }

    public static void main(String[] args) {
        Set<Customer> customers = new HashSet<>();
        Customer c = new Customer(1, "Asha");
        customers.add(c);
        c.rename("Asha Rao");
        System.out.println(customers.contains(c) + " " + customers.contains(new Customer(1, "any")));

        System.out.println(new BadKey("a", new int[] {1}).equals(new BadKey("a", new int[] {1})));
        System.out.println(new GoodKey("a", List.of(1)).equals(new GoodKey("a", List.of(1))));
        System.out.println(new Email(" Asha@Example.com ").equals(new Email("asha@example.com")));
        System.out.println((0.0 == -0.0) + " " + Double.valueOf(0.0).equals(-0.0) + " " + (Double.NaN == Double.NaN) + " " + Double.valueOf(Double.NaN).equals(Double.NaN));
    }
}`,
      output: `true true
false
true
true
true false false true`,
      runnable: true,
      steps: [
        'For entities, the number decides. The customer remains the same when renamed.',
        'Records compare arrays by reference. Use lists.',
        'Normalising when creating is safer than a special comparison: `equals` and `hashCode` automatically match.',
        '`Double.equals` deliberately differs from `==`, so that `NaN` can also be found in a set.',
      ],
    },
  ],
  lineByLine: [
    { code: 'o instanceof Point p && x == p.x', note: 'Short and correct comparison.' },
    { code: 'Objects.hash(x, y)', note: 'Hash code from several fields.' },
    { code: 'record Point(int x, int y) {}', note: 'Both methods are generated.' },
    { code: 'final equals', note: 'Subclasses cannot violate the contract.' },
  ],
  realWorld: [
    'Keys in maps and caches.',
    'Recognising duplicates when importing.',
    'Entities in JPA.',
  ],
  mistakes: [
    { mistake: 'Only `equals` overridden.', fix: 'Not found in hash collections. Always both.' },
    { mistake: 'Changeable fields in `hashCode`.', fix: 'The object gets lost after a change.' },
    { mistake: 'Parameter type not `Object`.', fix: 'Overloaded. `@Override` reports it.' },
    { mistake: 'Different fields in both methods.', fix: 'Contract violated. Generate them together.' },
  ],
  bestPractices: [
    'Use records for values.',
    'Choose the fields deliberately: value or identity.',
    'Make the fields `final`.',
    'Test with EqualsVerifier.',
    'Do not evaluate hash codes as unique.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the contract between equals and hashCode?', answer: 'If two objects are equal according to `equals`, they must have the same hash code. Conversely, the same hash code does not mean that they are equal. If you override one method, you must override the other as well.' },
    { level: 'beginner', question: 'What happens if only equals is overridden?', answer: '`HashMap` and `HashSet` search first by the hash code. Two equal objects have different ones from `Object`, so they end up in different places. `contains` and `get` then do not find an equal object, and a set contains duplicates.' },
    { level: 'intermediate', question: 'Can two different objects have the same hash code?', answer: 'Yes, this is called a collision. There are only about 4.3 billion `int` values but infinitely many possible objects. "Aa" and "BB" are an example. The collection then distinguishes them with `equals`.' },
    { level: 'intermediate', question: 'Which properties must equals meet?', answer: 'Reflexive (equal to itself), symmetric (if a equals b, then b equals a), transitive (a equals b and b equals c means a equals c), consistent (always the same result without changes), and `false` for `null`.' },
    { level: 'advanced', question: 'How do you implement equals and hashCode for JPA entities?', answer: 'Not from all fields, as these change, and not naively from the generated id, since it is `null` before saving and the hash code would change after that. Options: a natural unique key that never changes, such as an ISBN; an id that the application itself assigns when creating (UUID), so it is present from the beginning; or comparison by id with `null` counting as unequal and a constant hash code per class, which is correct but slower in large sets. Relationships do not belong in it, since they trigger loading and can lead to endless recursion. Because of proxies, use `instanceof` and the getter instead of `getClass()` and direct field access. Records are unsuitable as entities.' },
    { level: 'scenario', question: 'A cache never delivers a hit, although the same requests come repeatedly. The key is a class with the fields url and params. What do you check?', answer: 'First whether the class overrides `equals` and `hashCode`. If not, each new key object is different. If it does: is `params` an array? This is compared only by reference. Does the key contain something that changes each time, such as a time stamp? Are parameters in a different order, so that a list is unequal? Solution: a record with `List` or a sorted map that contains only what influences the result. I write a test that creates two keys independently and expects equality and the same hash code. Then I observe the hit rate.' },
    { level: 'production', question: 'A web service becomes extremely slow with certain requests, and the profiler shows HashMap.putVal and String.equals with a JSON object with many fields. What could this be?', answer: 'Possibly an attack with keys that have the same hash code (hash flooding). Colliding texts are easy to construct for `String.hashCode`. All end up in one place, and inserting then takes n² steps. Since Java 8, `HashMap` converts such places into trees for comparable keys like `String`, which limits it to log n, but a map with its own key class or another library may remain vulnerable. Measures: limit the size of the request and the number of fields, update the JSON library, set time limits and limit the number of requests. Check whether own key classes have a weak `hashCode`, for example a constant one or a sum. I reproduce it in a test environment with constructed keys, and add a load test.' },
  ],
  assignments: [
    { level: 'beginner', title: 'By hand', task: 'Write both methods for a class with text, number and list, and then compare with a record.', expected: 'Both variants behave the same.' },
    { level: 'intermediate', title: 'Checking', task: 'Write tests for all rules of the contract.', expected: 'A version with a missing `hashCode` is found.' },
    { level: 'advanced', title: 'Distribution', task: 'Compare the distribution of `x + y` and `31 * x + y` for points from 0 to 99.', expected: 'You count the different hash codes and draw a conclusion.' },
  ],
  quiz: [
    { question: 'What must apply for equal objects?', options: ['Same address', 'Same hash code', 'Same class name only', 'Nothing'], answer: 1, explanation: 'Otherwise hash collections do not work.' },
    { question: 'Which type generates both methods automatically?', options: ['Interface', 'Enum only', 'Record', 'Abstract class'], answer: 2, explanation: 'A record generates `equals` and `hashCode` (and `toString`) from all of its components.' },
    { question: 'What happens if a field used in hashCode changes while the object is in a HashSet?', options: ['The set sorts it again', 'It can no longer be found', 'An exception is thrown immediately', 'Nothing'], answer: 1, explanation: 'The search looks in a different place.' },
  ],
  diagrams: ['java-hashmap'],
};
