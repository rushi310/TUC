import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'comparable-vs-comparator',
  title: 'Comparable vs Comparator',
  level: 'intermediate',
  minutes: 15,
  summary: 'Sorting your own objects: natural order with Comparable, any other with Comparator, and chained comparisons.',

  definition: [
    '`Comparable<T>` is implemented by the class itself with `compareTo` and defines its natural order.',
    'A `Comparator<T>` is a separate object that compares two others. There can be any number per class.',
  ],
  why: [
    'Java does not know how students or products should be sorted. You must state the rule.',
  ],
  internals: [
    'Result: negative (first before second), 0 (equal), positive (after).',
    'Use `Integer.compare(a, b)`, never `a - b`, as this can overflow.',
    '`Comparator.comparing(Person::name)`, `comparingInt`, `reversed()`, `thenComparing(...)`, `nullsFirst(...)`, `naturalOrder()`.',
    '`reversed()` reverses everything before it. To reverse only one key: `thenComparing(Person::age, reverseOrder())`.',
    'Sorting objects is stable: equal elements keep their order.',
    'Rules: antisymmetric, transitive, consistent. Otherwise: "Comparison method violates its general contract!".',
    '`TreeMap`, `TreeSet`, `PriorityQueue`, `Collections.max` also use them.',
  ],
  syntax: [
    {
      title: 'Both',
      level: 'intermediate',
      language: 'java',
      code: `record Version(int major, int minor) implements Comparable<Version> {
    @Override public int compareTo(Version o) {
        int c = Integer.compare(major, o.major);
        return c != 0 ? c : Integer.compare(minor, o.minor);
    }
}
Comparator<Person> byAgeThenName = Comparator.comparingInt(Person::age).thenComparing(Person::name);`,
    },
  ],
  examples: [
    {
      title: 'Natural order and another one',
      level: 'beginner',
      language: 'java',
      filename: 'SortStudents.java',
      code: `import java.util.*;

public class SortStudents {
    record Student(String name, int points) implements Comparable<Student> {
        @Override public int compareTo(Student other) { return name.compareTo(other.name); }
    }

    public static void main(String[] args) {
        List<Student> students = new ArrayList<>(List.of(new Student("Chitra", 70), new Student("Asha", 85), new Student("Ben", 85)));
        Collections.sort(students);                                              // compareTo
        students.forEach(s -> System.out.print(s.name() + " "));
        System.out.println();
        students.sort(Comparator.comparingInt(Student::points).reversed());      // Comparator
        students.forEach(s -> System.out.print(s.name() + ":" + s.points() + " "));
        System.out.println();
        System.out.println(Collections.max(students).name() + " " + Collections.max(students, Comparator.comparingInt(Student::points)).points());
    }
}`,
      output: `Asha Ben Chitra
Asha:85 Ben:85 Chitra:70
Chitra 85`,
      runnable: true,
      steps: [
        'Without a comparator, `compareTo` is used.',
        'Asha and Ben have the same number of points and keep their previous order (stable).',
        '`max` without a comparator delivers the last one in alphabetical order.',
      ],
    },
    {
      title: 'Chains of comparisons',
      level: 'intermediate',
      language: 'java',
      filename: 'ComparatorChains.java',
      code: `import java.util.*;

public class ComparatorChains {
    record Product(String category, String name, Integer stars, double price) {}

    static void show(String title, List<Product> products, Comparator<Product> order) {
        System.out.println(title + ": " + products.stream().sorted(order).map(Product::name).toList());
    }

    public static void main(String[] args) {
        List<Product> products = List.of(
            new Product("home", "Lamp", 4, 40), new Product("office", "desk", 5, 200),
            new Product("home", "Vase", null, 15), new Product("office", "Chair", 4, 90));

        show("category, then price down", products, Comparator.comparing(Product::category).thenComparing(Product::price, Comparator.reverseOrder()));
        show("stars, missing last", products, Comparator.comparing(Product::stars, Comparator.nullsLast(Comparator.reverseOrder())).thenComparing(Product::name));
        show("name", products, Comparator.comparing(Product::name));
        show("name, ignoring case", products, Comparator.comparing(Product::name, String.CASE_INSENSITIVE_ORDER));
    }
}`,
      output: `category, then price down: [Lamp, Vase, desk, Chair]
stars, missing last: [desk, Chair, Lamp, Vase]
name: [Chair, Lamp, Vase, desk]
name, ignoring case: [Chair, desk, Lamp, Vase]`,
      runnable: true,
      steps: [
        '`thenComparing` decides only if everything before it was equal.',
        '`nullsLast` handles missing values. Without it, a `NullPointerException` would follow.',
        'Capital letters come before small ones in the simple comparison.',
      ],
    },
    {
      title: 'Broken comparisons',
      level: 'advanced',
      language: 'java',
      filename: 'BrokenCompare.java',
      code: `import java.text.Collator;
import java.util.*;

public class BrokenCompare {
    record Item(String id, int value) {}

    public static void main(String[] args) {
        Comparator<Integer> subtraction = (a, b) -> a - b;                        // overflows
        System.out.println(subtraction.compare(2_000_000_000, -2_000_000_000) + " vs " + Integer.compare(2_000_000_000, -2_000_000_000));
        List<Integer> numbers = new ArrayList<>(List.of(2_000_000_000, -2_000_000_000, 0));
        numbers.sort(subtraction);
        System.out.println(numbers + " is wrong");

        Comparator<Item> byValue = Comparator.comparingInt(Item::value);
        Item a = new Item("a", 1), b = new Item("b", 1);
        System.out.println(new TreeSet<>(byValue) {{ add(a); add(b); }}.size() + " " + new TreeSet<>(byValue.thenComparing(Item::id)) {{ add(a); add(b); }}.size());

        List<String> words = new ArrayList<>(List.of("zebra", "äpfel", "apfel", "Zoo"));
        words.sort(null);
        System.out.println(words);
        words.sort(Collator.getInstance(Locale.GERMAN));                           // rules of the language
        System.out.println(words);

        List<String> versions = new ArrayList<>(List.of("1.10", "1.9", "1.2"));
        versions.sort(Comparator.comparingInt(v -> Integer.parseInt(v.split("\\\\.")[1])));
        System.out.println(versions);
    }
}`,
      output: `-294967296 vs 1
[2000000000, -2000000000, 0] is wrong
1 2
[Zoo, apfel, zebra, äpfel]
[apfel, äpfel, zebra, Zoo]
[1.2, 1.9, 1.10]`,
      runnable: true,
      steps: [
        'The difference exceeds `int` and changes the sign. `Integer.compare` is always right.',
        'A comparator that returns 0 for different objects loses elements in a `TreeSet`.',
        'For texts shown to people, use a `Collator`, which knows the rules of the language.',
        '"1.10" comes before "1.9" as text. Compare versions by their numbers.',
      ],
    },
  ],
  lineByLine: [
    { code: 'implements Comparable<T>', note: 'Natural order in the class.' },
    { code: 'Comparator.comparing(X::key)', note: 'Order by a property.' },
    { code: '.thenComparing(...)', note: 'Second criterion.' },
    { code: '.reversed()', note: 'Reverses the entire previous order.' },
  ],
  realWorld: [
    'Sortable columns in tables.',
    'Rankings with several criteria.',
    'Priorities in queues.',
  ],
  mistakes: [
    { mistake: '`return a.value - b.value`.', fix: 'Overflow. Use `Integer.compare`.' },
    { mistake: '`compareTo` returns only 1 or 0.', fix: 'Violates the contract. All three cases.' },
    { mistake: 'Not considering `null`.', fix: '`nullsFirst` or `nullsLast`.' },
    { mistake: '`comparing(...).reversed()` without stating the type in a lambda.', fix: 'The type cannot be derived. Use a method reference.' },
  ],
  bestPractices: [
    '`Comparable` only if there is one obvious order.',
    'Build comparators with the factory methods.',
    'Complete the order with a unique key.',
    'Make `compareTo` consistent with `equals`.',
    'Name comparators as constants: `BY_PRICE`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between Comparable and Comparator?', answer: '`Comparable` is implemented by the class itself (`compareTo`) and defines one natural order. `Comparator` is a separate object (`compare`) and allows any number of orders, also for classes that you cannot change.' },
    { level: 'beginner', question: 'What does compareTo return?', answer: 'A negative number if the object comes before the other, 0 if both are equal in the order, and a positive number if it comes after. Only the sign counts, not the size.' },
    { level: 'intermediate', question: 'How do you sort a list by several criteria?', answer: '`list.sort(Comparator.comparing(Person::lastName).thenComparing(Person::firstName))`. The second criterion is used only if the first is equal. With `reversed()` or `reverseOrder()`, you sort in descending order.' },
    { level: 'intermediate', question: 'Why is a - b dangerous as a comparison?', answer: 'With large numbers of different signs, the difference overflows and changes its sign. The order is then wrong, and the sorting method can throw an exception. `Integer.compare(a, b)` or `comparingInt` always deliver the right result.' },
    { level: 'advanced', question: 'What does "Comparison method violates its general contract!" mean?', answer: 'TimSort has noticed a contradiction, for example a < b, b < c, but c < a, or a < b and b < a. Causes: subtraction with overflow, missing handling of equality (`a > b ? 1 : -1`), `null` or `NaN` handled inconsistently, random numbers, or values that change during the sorting by another thread. The exception appears only with certain data and from 32 elements on, so tests often do not find it. I reproduce it with the original data or check the rules with random triples. Then I build the comparator from factory methods and sort a copy with immutable values.' },
    { level: 'scenario', question: 'A table of prices should be sorted in descending order, but 9 comes before 100. What is the mistake?', answer: 'The prices are compared as text: "9" comes after "100" in alphabetical order, so first in descending order. The values must be converted to numbers before comparing, for example with `comparing(p -> new BigDecimal(p.price()))`. It is better to store the price as a number from the beginning and to format it only for display. I check whether dates have the same problem, such as "31.01." before "01.02.". Test with 9, 10, 100 and 9.5.' },
    { level: 'production', question: 'In a list with pages (20 entries each), some entries appear twice and others never when paging. How does this happen, and how do you solve it?', answer: 'The order is not unique: many entries have the same sorting value, for example the same date, and the database may deliver equal ones in a different order for each query. Then they move between the pages. Solution: always add a unique last criterion, `ORDER BY created_at DESC, id DESC`, in Java `thenComparing(Entry::id)`. If new entries are added while paging, everything moves with `OFFSET`. Paging by the last value seen (keyset) is stable and also faster with large tables. I write a test with 100 entries with the same date and check that each occurs exactly once across all pages.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sorting', task: 'Sort employees by department, then by salary in descending order, then by name.', expected: 'Missing departments come last.' },
    { level: 'intermediate', title: 'Own order', task: 'Let `Money` and `Version` implement `Comparable`.', expected: '`compareTo` is consistent with `equals`.' },
    { level: 'advanced', title: 'Checking the contract', task: 'Write a method that checks a comparator with random triples for antisymmetry and transitivity.', expected: 'It finds the subtraction as faulty.' },
  ],
  quiz: [
    { question: 'Which interface does the class implement itself?', options: ['Comparator', 'Comparable', 'Collator', 'Iterable'], answer: 1, explanation: 'With the method `compareTo`.' },
    { question: 'What does a negative result of compare(a, b) mean?', options: ['a and b are equal', 'a comes before b', 'b comes before a', 'An error'], answer: 1, explanation: 'A negative result puts a before b, zero means they are equal, and a positive result puts a after b.' },
    { question: 'What does thenComparing do?', options: ['Sorts a second time', 'Decides if the first criterion is equal', 'Reverses the order', 'Removes duplicates'], answer: 1, explanation: 'It is the second criterion.' },
  ],
  diagrams: [],
};
