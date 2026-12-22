import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'list',
  title: 'List, ArrayList and LinkedList',
  level: 'intermediate',
  minutes: 20,
  summary: 'Ordered collections with an index: operations, how ArrayList and LinkedList are built internally, effort and choice.',

  definition: [
    'A `List` keeps elements in a fixed order, permits duplicates and gives access by position.',
    '`ArrayList` uses an array that grows. `LinkedList` consists of linked nodes.',
  ],
  why: [
    '`List` is the most frequently used collection. Knowledge of the structure explains why some operations are slow.',
  ],
  internals: [
    '`ArrayList`: `get(i)` in constant time, `add` at the end practically constant, inserting and removing in the middle moves the following elements.',
    'When full, a new array with one and a half times the size is created and everything is copied.',
    '`LinkedList`: adding at the ends is constant, `get(i)` must walk node by node, and each element needs extra memory.',
    'In practice, `ArrayList` is almost always faster, as its data are contiguous in memory. For the ends, use `ArrayDeque`.',
    '`remove(int index)` and `remove(Object o)` are overloaded: for `List<Integer>`, pay attention.',
    '`subList` is a view. `List.of` is unmodifiable.',
    'Sorting: `list.sort(Comparator.naturalOrder())`.',
  ],
  syntax: [
    {
      title: 'Operations',
      level: 'intermediate',
      language: 'java',
      code: `List<String> list = new ArrayList<>(List.of("a", "c"));
list.add("d");             // at the end
list.add(1, "b");          // insert: a b c d
list.set(0, "A");          // replace
list.get(2);               // c
list.remove("c");          // by value
list.remove(0);            // by position
list.indexOf("d");
list.removeIf(s -> s.isBlank());`,
    },
  ],
  examples: [
    {
      title: 'Working with a list',
      level: 'beginner',
      language: 'java',
      filename: 'ListBasics.java',
      code: `import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class ListBasics {
    public static void main(String[] args) {
        List<String> names = new ArrayList<>();
        names.add("Chitra");
        names.add("Asha");
        names.add(1, "Ben");
        System.out.println(names + " size " + names.size() + " first " + names.getFirst());
        names.set(2, "Dev");
        names.sort(Comparator.naturalOrder());
        System.out.println(names + " position of Dev " + names.indexOf("Dev"));
        names.remove("Ben");
        System.out.println(names + " " + names.contains("Ben"));
        for (String name : names) System.out.print(name.length() + " ");
        System.out.println();
    }
}`,
      output: `[Chitra, Ben, Asha] size 3 first Chitra
[Ben, Chitra, Dev] position of Dev 2
[Chitra, Dev] false
6 3`,
      runnable: true,
      steps: [
        '`add(1, ...)` moves the following elements back.',
        '`set` replaces and does not change the size.',
      ],
    },
    {
      title: 'Traps with Integer and views',
      level: 'intermediate',
      language: 'java',
      filename: 'ListTraps.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class ListTraps {
    public static void main(String[] args) {
        List<Integer> numbers = new ArrayList<>(List.of(5, 6, 7, 1));
        numbers.remove(1);                                    // position 1: removes 6
        numbers.remove(Integer.valueOf(1));                   // value 1
        System.out.println(numbers);

        List<Integer> all = new ArrayList<>(List.of(0, 1, 2, 3, 4, 5));
        List<Integer> part = all.subList(1, 4);
        part.set(0, 100);                                     // writes through
        System.out.println(all + " " + part);
        part.clear();                                         // removes the range from the original
        System.out.println(all);

        List<Integer> evens = new ArrayList<>(List.of(1, 2, 2, 3));
        for (int i = evens.size() - 1; i >= 0; i--) if (evens.get(i) % 2 == 0) evens.remove(i);     // from the back: nothing is skipped
        System.out.println(evens);
    }
}`,
      output: `[5, 7]
[0, 100, 2, 3, 4, 5] [100, 2, 3]
[0, 4, 5]
[1, 3]`,
      runnable: true,
      steps: [
        '`remove(1)` with an `int` means the position.',
        '`subList` shares the data with the original. For an independent part: `new ArrayList<>(all.subList(1, 4))`.',
        'When removing with an index, go backwards, or use `removeIf`.',
      ],
    },
    {
      title: 'Counting the work',
      level: 'advanced',
      language: 'java',
      filename: 'ListCost.java',
      code: `import java.util.ArrayList;
import java.util.LinkedList;
import java.util.List;

public class ListCost {
    /** Steps that a linked list needs to reach position i (from the nearer end). */
    static long steps(int size, int i) { return Math.min(i, size - 1 - i); }

    /** How often a growing array is copied, with growth by half as in ArrayList. */
    static long copied(int n) {
        long copied = 0; int capacity = 10;
        for (int size = 0; size < n; size++) if (size == capacity) { copied += size; capacity += capacity >> 1; }
        return copied;
    }

    static class Simple<T> {                                  // the core of ArrayList
        private Object[] data = new Object[2]; private int size;
        void add(T value) { if (size == data.length) data = java.util.Arrays.copyOf(data, data.length * 2); data[size++] = value; }
        @SuppressWarnings("unchecked") T get(int i) { java.util.Objects.checkIndex(i, size); return (T) data[i]; }
    }

    public static void main(String[] args) {
        int n = 10_000;
        long walk = 0;
        for (int i = 0; i < n; i++) walk += steps(n, i);
        System.out.println("get(i) for all: ArrayList " + n + " accesses, LinkedList " + walk + " steps");
        System.out.println("copied while adding 1,000,000: " + copied(1_000_000) + ", per element below 3: " + (copied(1_000_000) < 3_000_000));

        Simple<String> simple = new Simple<>();
        for (String s : List.of("a", "b", "c")) simple.add(s);
        System.out.println(simple.get(2) + " capacity " + simple.data.length);
        try { simple.get(3); } catch (IndexOutOfBoundsException e) { System.out.println(e.getMessage()); }
        System.out.println(new ArrayList<>(List.of(1, 2)).equals(new LinkedList<>(List.of(1, 2))));
    }
}`,
      output: `get(i) for all: ArrayList 10000 accesses, LinkedList 24995000 steps
copied while adding 1,000,000: 2430972, per element below 3: true
c capacity 4
Index 3 out of bounds for length 3
true`,
      runnable: true,
      steps: [
        'A loop with `get(i)` over a `LinkedList` needs a quarter of n² steps. Use the enhanced `for`.',
        'When growing, copying happens rarely. Spread over all elements, it is a constant amount ("amortised constant").',
        'Lists are equal if they have the same elements in the same order, regardless of the implementation.',
      ],
    },
  ],
  lineByLine: [
    { code: 'list.get(i)', note: 'Element at the position.' },
    { code: 'list.add(i, x)', note: 'Inserts, moves the rest.' },
    { code: 'list.removeIf(condition)', note: 'Removes all matching ones safely.' },
    { code: 'new ArrayList<>(10_000)', note: 'Capacity if the size is known.' },
  ],
  realWorld: [
    'Search results, shopping carts, rows of a file.',
    'Results of database queries.',
    'Order of steps and items.',
  ],
  mistakes: [
    { mistake: '`LinkedList` "because inserting is faster".', fix: 'Finding the position costs more. Measure, usually `ArrayList`.' },
    { mistake: 'Removing in the enhanced `for`.', fix: '`ConcurrentModificationException`. Use `removeIf`.' },
    { mistake: '`list.contains` in a loop over large lists.', fix: 'n² steps. Use a `HashSet`.' },
    { mistake: '`List<int>`.', fix: 'Not permitted. Use `List<Integer>` or `int[]`.' },
  ],
  bestPractices: [
    'Use `ArrayList` as the standard.',
    'Declare as `List`.',
    'Use `removeIf`, `replaceAll` and `sort` instead of loops.',
    'State the capacity for large known sizes.',
    'Return unmodifiable lists.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between ArrayList and LinkedList?', answer: '`ArrayList` stores its elements in an array: access by index is fast, inserting in the middle moves elements. `LinkedList` consists of nodes with references: adding and removing at the ends is fast, access by index slow. In practice, `ArrayList` is almost always the better choice.' },
    { level: 'beginner', question: 'What is the difference between a list and an array?', answer: 'An array has a fixed length and can contain primitive values. A list grows automatically, offers methods such as `add`, `remove` and `contains`, and stores only objects.' },
    { level: 'intermediate', question: 'What does remove(1) do with a List<Integer>?', answer: 'It removes the element at position 1, not the value 1. For the value, `remove(Integer.valueOf(1))` must be called. Both methods are overloaded, and the `int` fits the variant with the position exactly.' },
    { level: 'intermediate', question: 'How does an ArrayList grow?', answer: 'When the internal array is full, a new one with one and a half times the size is created, and the elements are copied. Since this happens ever more rarely, adding takes constant time on average. If the number is known, the capacity can be stated in advance.' },
    { level: 'advanced', question: 'Why is ArrayList usually faster than LinkedList, even when inserting in the middle?', answer: 'The theory says that moving in the array takes n steps and linking only one. But first the position must be found, which takes n steps in the linked list, with a jump to a random memory address for each node. The processor usually waits for main memory. With the array, the elements are side by side, are loaded in advance into the cache, and moving takes place with an optimised block copy. In addition, each node needs about 24 bytes extra and burdens the garbage collector. A `LinkedList` is only worthwhile when inserting through a `ListIterator` that is already at the right place, in very large lists.' },
    { level: 'scenario', question: 'In a program, you find a List<Integer> from which duplicates are to be removed, with two nested loops and remove(i). It is slow and leaves some duplicates. What do you do?', answer: 'Forgotten are those that follow directly on a removed one, as the elements move up and the index goes on. It is slow because comparing takes n² steps and each removal also moves. Solution: `new ArrayList<>(new LinkedHashSet<>(list))` keeps the order of first occurrence and needs n steps. `list.stream().distinct().toList()` does the same, but unmodifiable. If the type is one of your own, `equals` and `hashCode` must be right. I test with duplicates directly after each other and at the end.' },
    { level: 'production', question: 'A report with 300,000 entries suddenly takes 12 minutes after a "performance improvement" in which ArrayList was replaced by LinkedList. Explain it to the team.', answer: 'Somewhere there is access by index, for example `for (int i...) list.get(i)`. With `ArrayList`, this is immediate, with `LinkedList`, the list is walked from the nearer end each time: for 300,000 elements, over 20 billion steps. I show it with a profiler, in which `LinkedList.node` is at the top. Going back to `ArrayList` solves it immediately. The loop should also be an enhanced `for`, so that it is independent of the list type. For the future: performance changes only with a measurement before and after with real quantities, and a benchmark in the repository. The original reason for the change should be clarified, perhaps adding at the beginning, for which `ArrayDeque` would be right.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Operations', task: 'Write a to-do list with adding at a position, moving and deleting.', expected: 'Invalid positions are reported understandably.' },
    { level: 'intermediate', title: 'Own list', task: 'Extend `Simple` with `remove(i)` and `add(i, x)`.', expected: 'The results match those of `ArrayList` for 1,000 random actions.' },
    { level: 'advanced', title: 'Measuring', task: 'Compare both lists when adding at the end, at the beginning and when reading by index with 100,000 elements.', expected: 'You explain every result with the structure.' },
  ],
  quiz: [
    { question: 'Which list is the right standard?', options: ['LinkedList', 'ArrayList', 'Vector', 'Stack'], answer: 1, explanation: 'Fast access and little memory.' },
    { question: 'What does list.subList(1, 3) deliver?', options: ['A copy', 'A view of the original', 'A set', 'An array'], answer: 1, explanation: 'Changes are visible in both.' },
    { question: 'How much effort does get(i) need in a LinkedList?', options: ['Constant', 'log n', 'Proportional to the distance', 'None'], answer: 2, explanation: 'It walks from node to node.' },
  ],
  diagrams: ['java-collections'],
};
