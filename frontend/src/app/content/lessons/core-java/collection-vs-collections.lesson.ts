import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'collection-vs-collections',
  title: 'Collection vs Collections',
  level: 'intermediate',
  minutes: 15,
  summary: 'The overview of the collections framework: the interfaces Collection, List, Set, Queue and Map, and the helper class Collections.',

  definition: [
    '`Collection` is an interface: the common parent of `List`, `Set` and `Queue`.',
    '`Collections` is a class with static helper methods, such as `sort` and `unmodifiableList`.',
  ],
  why: [
    'The right collection makes code short and fast. The overview helps you choose before knowing every detail.',
  ],
  internals: [
    '`List`: order with index, duplicates permitted. `Set`: no duplicates. `Queue`/`Deque`: processing at the ends. `Map`: pairs of key and value, not a `Collection`.',
    '`Collection` extends `Iterable`, therefore all work in the enhanced `for`.',
    'Common methods: `add`, `remove`, `contains`, `size`, `isEmpty`, `addAll`, `removeIf`, `stream`.',
    'Creating: `List.of(...)`, `Set.of(...)`, `Map.of(...)` are unmodifiable and do not permit `null`.',
    '`Collections.unmodifiableList(x)` is a read-only view of `x`. `List.copyOf(x)` is an independent copy.',
    'Since Java 21, `SequencedCollection` offers `getFirst`, `getLast` and `reversed`.',
    'Declare with the interface: `List<String> names = new ArrayList<>();`.',
  ],
  syntax: [
    {
      title: 'Overview',
      level: 'intermediate',
      language: 'text',
      code: `Iterable
 |- Collection
     |- SequencedCollection (21)
     |   |- List          ArrayList, LinkedList
     |   |- Deque         ArrayDeque, LinkedList
     |   |- SequencedSet  LinkedHashSet, TreeSet (SortedSet)
     |- Set               HashSet
     |- Queue             PriorityQueue, ArrayDeque
Map (separate)            HashMap, LinkedHashMap, TreeMap
Collections = class with static helpers      Arrays = the same for arrays`,
    },
  ],
  examples: [
    {
      title: 'Three kinds of collections',
      level: 'beginner',
      language: 'java',
      filename: 'Overview.java',
      code: `import java.util.*;

public class Overview {
    public static void main(String[] args) {
        Collection<String> list = new ArrayList<>(List.of("b", "a", "b"));
        Collection<String> set = new TreeSet<>(list);
        Map<String, Integer> map = new TreeMap<>(Map.of("a", 1, "b", 2));

        for (Collection<String> c : List.of(list, set)) {
            c.add("c");
            System.out.println(c + " size " + c.size() + " contains b " + c.contains("b"));
        }
        System.out.println(map + " " + map.get("b") + " " + map.keySet());
    }
}`,
      output: `[b, a, b, c] size 4 contains b true
[a, b, c] size 3 contains b true
{a=1, b=2} 2 [a, b]`,
      runnable: true,
      steps: [
        'Both variables have the type `Collection`, so the same methods work.',
        'The list keeps order and duplicates, the set does not.',
        'The map is accessed by a key.',
      ],
    },
    {
      title: 'Helpers from Collections',
      level: 'intermediate',
      language: 'java',
      filename: 'Helpers.java',
      code: `import java.util.*;

public class Helpers {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>(List.of(5, 1, 4, 1));
        Collections.sort(numbers);
        System.out.println(numbers + " max " + Collections.max(numbers) + " ones " + Collections.frequency(numbers, 1));
        Collections.reverse(numbers);
        Collections.swap(numbers, 0, 3);
        System.out.println(numbers);
        Collections.shuffle(numbers, new Random(1));
        System.out.println("same elements: " + (numbers.size() == 4 && numbers.contains(5)));
        System.out.println(Collections.nCopies(3, "x") + " " + Collections.emptyList());
        System.out.println(Collections.disjoint(List.of(1, 2), List.of(3)) + " " + Collections.binarySearch(List.of(1, 3, 5), 3));
        System.out.println(numbers.reversed().equals(numbers.reversed()) + " " + List.of(7, 8, 9).getLast());
    }
}`,
      output: `[1, 1, 4, 5] max 5 ones 2
[1, 4, 1, 5]
same elements: true
[x, x, x] []
true 1
true 9`,
      runnable: true,
      steps: [
        '`Collections.sort(list)` corresponds to `list.sort(null)`.',
        'After reversing, it is `[5, 4, 1, 1]`, and the swap exchanges the first and last element.',
        'With a fixed start value for `Random`, shuffling can be repeated.',
      ],
    },
    {
      title: 'View, copy and unmodifiable',
      level: 'advanced',
      language: 'java',
      filename: 'ViewsAndCopies.java',
      code: `import java.util.*;

public class ViewsAndCopies {
    static void attempt(String name, Runnable action) {
        try { action.run(); System.out.println(name + " ok"); }
        catch (UnsupportedOperationException | NullPointerException e) { System.out.println(name + " " + e.getClass().getSimpleName()); }
    }

    public static void main(String[] args) {
        List<String> source = new ArrayList<>(List.of("a"));
        List<String> view = Collections.unmodifiableList(source);
        List<String> copy = List.copyOf(source);
        source.add("b");
        System.out.println("view " + view + " copy " + copy);

        attempt("view.add", () -> view.add("c"));
        attempt("List.of(null)", () -> List.of((String) null));
        attempt("copy.contains(null)", () -> copy.contains(null));

        String[] array = {"x", "y"};
        List<String> backed = Arrays.asList(array);                 // fixed size, writes through
        backed.set(0, "changed");
        System.out.println(array[0]);
        attempt("asList.add", () -> backed.add("z"));

        Map<String, Integer> stock = new HashMap<>(Map.of("pen", 0, "cup", 3));
        stock.values().removeIf(n -> n == 0);                       // views of a map write through as well
        System.out.println(stock);
    }
}`,
      output: `view [a, b] copy [a]
view.add UnsupportedOperationException
List.of(null) NullPointerException
copy.contains(null) NullPointerException
changed
asList.add UnsupportedOperationException
{cup=3}`,
      runnable: true,
      steps: [
        'The view follows later changes of the source, the copy does not.',
        '`List.of` and `copyOf` reject `null` completely, even when searching.',
        '`Arrays.asList` is a window onto the array: replacing works, adding does not.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Collection<E>', note: 'Interface, common methods.' },
    { code: 'Collections.sort(list)', note: 'Static helper class.' },
    { code: 'List.copyOf(x)', note: 'Unmodifiable copy.' },
    { code: 'Collections.unmodifiableList(x)', note: 'Read-only view.' },
  ],
  realWorld: [
    'Every application works with lists and maps.',
    'Returning unmodifiable collections from classes.',
    'Helpers in exercises and tests.',
  ],
  mistakes: [
    { mistake: 'Confusing `Collection` and `Collections`.', fix: 'Interface and helper class.' },
    { mistake: 'Believing that `Map` is a `Collection`.', fix: 'It is separate. `map.values()` is one.' },
    { mistake: 'Adding to `List.of(...)`.', fix: 'Unmodifiable. Wrap it: `new ArrayList<>(List.of(...))`.' },
    { mistake: 'Regarding an unmodifiable view as a copy.', fix: 'The source can still change.' },
  ],
  bestPractices: [
    'Use the interface as the type of variables.',
    'Return `List.of()` instead of `null`.',
    'Hand out unmodifiable collections.',
    'Choose by order, duplicates and access.',
    'Use the modern factory methods.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between Collection and Collections?', answer: '`Collection` is an interface, the parent of `List`, `Set` and `Queue`. `Collections` is a class with static helper methods such as `sort`, `reverse` and `max`.' },
    { level: 'beginner', question: 'What is the difference between List, Set and Map?', answer: 'A list has an order with an index and permits duplicates. A set contains each element at most once. A map assigns a value to each key, and keys are unique.' },
    { level: 'intermediate', question: 'Does Map belong to Collection?', answer: 'No. `Map` is part of the framework but does not extend `Collection`, as it consists of pairs. With `keySet()`, `values()` and `entrySet()`, you get collections from it.' },
    { level: 'intermediate', question: 'What is the difference between Collections.unmodifiableList and List.copyOf?', answer: 'The first is a read-only view: changes to the original list are visible. The second is an independent, unmodifiable copy at this moment. `copyOf` also does not permit `null` elements.' },
    { level: 'advanced', question: 'How do you choose a collection systematically?', answer: 'By questions: Do I need access by key? Then a map. Only once each? Set. Order: none (`Hash...`), insertion (`LinkedHash...`), sorted (`Tree...`)? Processing at the ends? `ArrayDeque`, by priority `PriorityQueue`. Otherwise `ArrayList`. Then: several threads? `ConcurrentHashMap` or similar. Unmodifiable? `List.of`. Fixed enum keys? `EnumMap`. Then I check the most frequent operation against its effort. With a few dozen elements, readability counts more than the theoretical effort.' },
    { level: 'scenario', question: 'After upgrading to List.of, a NullPointerException occurs in list.contains(value). Why?', answer: 'The unmodifiable collections of `List.of` reject `null` in all methods, including `contains`. `value` is `null` here. With an `ArrayList`, the result would simply have been `false`. Check why `value` is `null`. If this is permitted, check beforehand, or use a different list. The case shows that exchanging an implementation can change behaviour that nobody has documented. A test with a missing value would have shown it.' },
    { level: 'production', question: 'In a service, a list in the configuration changes mysteriously during operation, although it is returned with unmodifiableList. How do you find the cause?', answer: 'The view is protected, but the source is not: someone still has a reference to the original list and changes it, for example the code that passed it in. Search for all places that know the source, and set a breakpoint in `ArrayList.add` with a condition or replace the source in the test with one that throws on changes. Permanently: copy when receiving, `this.items = List.copyOf(items)`, and return this. The elements must also be immutable, otherwise their content changes. If the list is really to be reloaded, exchange the whole reference in a `volatile` field instead of changing it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Choosing', task: 'Choose a collection for ten situations, such as a history, a dictionary and raffle tickets.', expected: 'Each choice is justified by access and order.' },
    { level: 'intermediate', title: 'Helpers', task: 'Try out ten methods of `Collections`, and write what each changes or returns.', expected: 'You distinguish methods that change the list.' },
    { level: 'advanced', title: 'Safe class', task: 'Write a class with an internal list that can be changed from outside neither when passing in nor when handing out.', expected: 'Tests try both ways.' },
  ],
  quiz: [
    { question: 'What is Collections?', options: ['An interface', 'A class with static helpers', 'A package', 'A list'], answer: 1, explanation: '`Collection` is the interface.' },
    { question: 'Which type does not extend Collection?', options: ['List', 'Set', 'Queue', 'Map'], answer: 3, explanation: 'It consists of pairs.' },
    { question: 'What does List.of("a").add("b") do?', options: ['It adds b', 'It returns false', 'It throws an UnsupportedOperationException', 'It does not compile'], answer: 2, explanation: 'The list is unmodifiable.' },
  ],
  diagrams: ['java-collections'],
};
