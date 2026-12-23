import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'set',
  title: 'Set, HashSet, LinkedHashSet and TreeSet',
  level: 'intermediate',
  minutes: 15,
  summary: 'Collections without duplicates: the three implementations with their order, set operations, and the role of equals, hashCode and comparing.',

  definition: [
    'A `Set` contains each element at most once. `add` returns `false` if it is already present.',
  ],
  why: [
    'Removing duplicates and quickly checking "is it contained?" are among the most frequent tasks.',
  ],
  internals: [
    '`HashSet`: no guaranteed order, `add` and `contains` in constant time on average. Uses `hashCode` and `equals`.',
    '`LinkedHashSet`: additionally keeps the order of insertion.',
    '`TreeSet`: sorted, operations in log n steps. Uses `compareTo` or a `Comparator`, not `equals`.',
    'Set operations: `addAll` (union), `retainAll` (intersection), `removeAll` (difference), `containsAll` (subset).',
    '`TreeSet` offers `first`, `last`, `floor`, `ceiling`, `headSet`, `tailSet`.',
    '`HashSet` is internally a `HashMap` with a dummy value.',
    'For enums, `EnumSet` is the fastest.',
    'Elements must not be changed after insertion if `equals` or the order depends on the change.',
  ],
  syntax: [
    {
      title: 'Choice',
      level: 'intermediate',
      language: 'java',
      code: `Set<String> fast = new HashSet<>();
Set<String> inOrder = new LinkedHashSet<>();
NavigableSet<String> sorted = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
boolean added = fast.add("a");                    // false if present
Set<Integer> fixed = Set.of(1, 2, 3);             // unmodifiable, duplicates lead to an exception`,
    },
  ],
  examples: [
    {
      title: 'Without duplicates',
      level: 'beginner',
      language: 'java',
      filename: 'SetBasics.java',
      code: `import java.util.*;

public class SetBasics {
    public static void main(String[] args) {
        List<String> votes = List.of("pear", "fig", "pear", "apple", "fig");
        System.out.println(new LinkedHashSet<>(votes));
        System.out.println(new TreeSet<>(votes));
        System.out.println(new HashSet<>(votes).size());

        Set<String> seen = new HashSet<>();
        for (String vote : votes) if (!seen.add(vote)) System.out.println("again: " + vote);
    }
}`,
      output: `[pear, fig, apple]
[apple, fig, pear]
3
again: pear
again: fig`,
      runnable: true,
      steps: [
        '`LinkedHashSet` shows the order of first occurrence, `TreeSet` the alphabetical one.',
        'The order of a `HashSet` is not fixed, so only its size is output here.',
        'The result of `add` replaces a separate `contains`.',
      ],
    },
    {
      title: 'Set operations',
      level: 'intermediate',
      language: 'java',
      filename: 'SetOperations.java',
      code: `import java.util.*;

public class SetOperations {
    static <T> Set<T> union(Set<T> a, Set<T> b) { Set<T> r = new TreeSet<>(a); r.addAll(b); return r; }
    static <T> Set<T> intersection(Set<T> a, Set<T> b) { Set<T> r = new TreeSet<>(a); r.retainAll(b); return r; }
    static <T> Set<T> difference(Set<T> a, Set<T> b) { Set<T> r = new TreeSet<>(a); r.removeAll(b); return r; }

    public static void main(String[] args) {
        Set<String> java = Set.of("Asha", "Ben", "Chitra"), sql = Set.of("Ben", "Dev");
        System.out.println("all      " + union(java, sql));
        System.out.println("both     " + intersection(java, sql));
        System.out.println("only Java " + difference(java, sql));
        System.out.println(java.containsAll(Set.of("Asha", "Ben")) + " " + Collections.disjoint(java, sql));

        TreeSet<Integer> prices = new TreeSet<>(List.of(10, 25, 40, 60));
        System.out.println(prices.floor(30) + " " + prices.ceiling(30) + " " + prices.headSet(40) + " " + prices.tailSet(40) + " " + prices.descendingSet());
        try { Set.of("a", "a"); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `all      [Asha, Ben, Chitra, Dev]
both     [Ben]
only Java [Asha, Chitra]
true false
25 40 [10, 25] [40, 60] [60, 40, 25, 10]
duplicate element: a`,
      runnable: true,
      steps: [
        'The operations change the set, therefore each works on a copy.',
        '`floor(30)` is the largest value up to 30, `ceiling(30)` the smallest from 30.',
      ],
    },
    {
      title: 'When elements "disappear"',
      level: 'advanced',
      language: 'java',
      filename: 'SetTraps.java',
      code: `import java.math.BigDecimal;
import java.util.*;

public class SetTraps {
    static class Mutable {
        String name; Mutable(String name) { this.name = name; }
        @Override public boolean equals(Object o) { return o instanceof Mutable m && name.equals(m.name); }
        @Override public int hashCode() { return name.hashCode(); }
    }
    record Person(String name, int age) {}

    public static void main(String[] args) {
        Set<Mutable> set = new HashSet<>();
        Mutable m = new Mutable("old");
        set.add(m);
        m.name = "new";                                                  // the hash code changes, the place does not
        System.out.println("size " + set.size() + ", contains " + set.contains(m) + ", remove " + set.remove(m));

        Set<Person> byAge = new TreeSet<>(Comparator.comparingInt(Person::age));
        byAge.add(new Person("Asha", 30));
        System.out.println(byAge.add(new Person("Ben", 30)) + " " + byAge);          // the same age counts as a duplicate
        Set<Person> complete = new TreeSet<>(Comparator.comparingInt(Person::age).thenComparing(Person::name));
        complete.addAll(List.of(new Person("Ben", 30), new Person("Asha", 30)));
        System.out.println(complete.size());

        BigDecimal a = new BigDecimal("1.0"), b = new BigDecimal("1.00");
        System.out.println(new HashSet<>(List.of(a, b)).size() + " " + new TreeSet<>(List.of(a, b)).size());
    }
}`,
      output: `size 1, contains false, remove false
false [Person[name=Asha, age=30]]
2
2 1`,
      runnable: true,
      steps: [
        'The changed element is still in the set but cannot be found, because the search looks in a different place.',
        'For a `TreeSet`, "equal" means that the comparison returns 0. The comparator must therefore distinguish all that should be different.',
        'With `BigDecimal`, `equals` and `compareTo` differ, so the number depends on the kind of set.',
      ],
    },
  ],
  lineByLine: [
    { code: 'set.add(x)', note: '`true` if it was new.' },
    { code: 'a.retainAll(b)', note: 'Intersection, changes `a`.' },
    { code: 'new LinkedHashSet<>(list)', note: 'Removes duplicates, keeps the order.' },
    { code: 'tree.floor(x)', note: 'Largest element up to x.' },
  ],
  realWorld: [
    'Keywords, roles and permissions.',
    'Marking ids that have already been processed.',
    'Sorted unique lists for display.',
  ],
  mistakes: [
    { mistake: 'Relying on the order of `HashSet`.', fix: 'It can change. Use `LinkedHashSet` or `TreeSet`.' },
    { mistake: 'Own classes without `equals` and `hashCode`.', fix: 'Duplicates remain. Use records.' },
    { mistake: 'Changing elements in the set.', fix: 'They can no longer be found. Use immutable elements.' },
    { mistake: 'Comparator that compares only one field.', fix: 'Different objects are lost.' },
  ],
  bestPractices: [
    '`HashSet` as the standard, others if the order counts.',
    'Use immutable elements.',
    'Use the result of `add`.',
    'Keep comparators consistent with `equals`.',
    '`EnumSet` for enums.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a list and a set?', answer: 'A list has an order with an index and permits duplicates. A set contains every element only once and has no access by index. Checking with `contains` is usually much faster in a `HashSet` than in a list.' },
    { level: 'beginner', question: 'What is the difference between HashSet, LinkedHashSet and TreeSet?', answer: '`HashSet` has no guaranteed order and is the fastest. `LinkedHashSet` keeps the order of insertion. `TreeSet` sorts the elements and needs log n steps per operation.' },
    { level: 'intermediate', question: 'How does a HashSet recognise duplicates?', answer: 'First by the `hashCode`, which determines the place, then with `equals` among the elements there. If both match, the element is regarded as already present, and `add` returns `false`. Therefore both methods must be overridden consistently.' },
    { level: 'intermediate', question: 'How do you calculate the intersection of two sets?', answer: 'With `retainAll`: `Set<T> result = new HashSet<>(a); result.retainAll(b);`. The method changes the set on which it is called, therefore work on a copy. `addAll` gives the union and `removeAll` the difference.' },
    { level: 'advanced', question: 'What does "consistent with equals" mean for a comparator, and what happens otherwise?', answer: 'The comparison should return 0 exactly when `equals` is true. `TreeSet` and `TreeMap` use only the comparison. If it returns 0 for different objects, the second is not added. If it deviates in the other direction, duplicates arise. The set then does not fulfil the general contract of `Set`, for example `a.equals(b)` is no longer symmetrical. Solution: attach further fields with `thenComparing` until each object is unique, usually the id. A deliberate deviation, such as ignoring upper and lower case, should be documented.' },
    { level: 'scenario', question: 'Your program checks for 100,000 orders whether the customer is on a blocked list with 20,000 entries, and takes minutes. What do you change?', answer: 'The blocked list is probably a `List`, and `contains` compares up to 20,000 entries for each order, so up to two billion comparisons. I convert it once to a `HashSet`: `Set<String> blocked = new HashSet<>(list)`. Each check then takes constant time, and the whole takes milliseconds. I make sure that the type has `equals` and `hashCode` and that the notation is the same, for example upper and lower case. I measure before and after and leave the rest unchanged.' },
    { level: 'production', question: 'Users report that after editing a profile, it appears twice in the list of selected profiles and can no longer be removed. What is the cause?', answer: 'The selection is a `HashSet` of changeable objects, and `hashCode` depends on fields that were changed when editing, such as the name. The old entry is in the old place and cannot be found, so `contains` is false and a second one is added. Short term, remove before the change and add again. Better: store only the ids in the selection, which never change. Or use immutable profiles and replace the old one. With entities, base `equals` and `hashCode` on the id. I write a test: select, edit, deselect. I also search for other hash collections and map keys with changeable objects.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Duplicates', task: 'Find all values that occur more than once in a list, each only once in the result.', expected: 'One run over the list is sufficient.' },
    { level: 'intermediate', title: 'Comparison', task: 'Compare two versions of a member list: added, removed, unchanged.', expected: 'Three set operations are sufficient.' },
    { level: 'advanced', title: 'Trap', task: 'Build a class whose objects get lost in a `HashSet`, and correct it.', expected: 'You explain it with a drawing of the places.' },
  ],
  quiz: [
    { question: 'Which set keeps the order of insertion?', options: ['HashSet', 'TreeSet', 'LinkedHashSet', 'EnumSet'], answer: 2, explanation: 'LinkedHashSet keeps insertion order, HashSet has no defined order, and TreeSet sorts its elements.' },
    { question: 'What does add return if the element is already present?', options: ['true', 'false', 'An exception', 'null'], answer: 1, explanation: 'The set remains unchanged.' },
    { question: 'What decides about equality in a TreeSet?', options: ['equals', 'hashCode', 'The comparison returns 0', 'The address'], answer: 2, explanation: 'Therefore the comparator must be complete.' },
  ],
  diagrams: ['java-collections'],
};
