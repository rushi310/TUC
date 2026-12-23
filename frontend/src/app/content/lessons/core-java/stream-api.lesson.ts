import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'stream-api',
  title: 'Stream API',
  level: 'intermediate',
  minutes: 30,
  summary: 'Processing data in steps: creating streams, filtering, converting, sorting, collecting, grouping, and why nothing happens without a terminal operation.',

  definition: [
    'A stream is a sequence of elements that passes through a chain of operations. It stores nothing and does not change the source.',
  ],
  why: [
    'The code states what is to be calculated and not how the loop runs. Grouping and evaluating take one line instead of ten.',
  ],
  internals: [
    'Three parts: source (`list.stream()`), any number of intermediate operations, one terminal operation.',
    'Intermediate: `filter`, `map`, `flatMap`, `distinct`, `sorted`, `limit`, `skip`, `peek`, `takeWhile`. They return a stream and are lazy.',
    'Terminal: `toList`, `collect`, `forEach`, `reduce`, `count`, `findFirst`, `anyMatch`, `allMatch`, `noneMatch`, `min`, `max`.',
    'Elements go through the chain one by one. Short-circuiting operations such as `findFirst` and `limit` end early.',
    'A stream can be used only once.',
    '`IntStream`, `LongStream`, `DoubleStream` offer `sum`, `average`, `range` without packing.',
    'Collectors: `groupingBy`, `partitioningBy`, `joining`, `toMap`, `counting`, `averagingInt`, `mapping`.',
    '`toList()` (since 16) is unmodifiable.',
    'Parallel streams use the common pool and are worthwhile only for calculation-intensive, independent work.',
  ],
  syntax: [
    {
      title: 'Structure',
      level: 'intermediate',
      language: 'java',
      code: `List<String> names = people.stream()               // source
    .filter(p -> p.age() >= 18)                    // intermediate
    .sorted(Comparator.comparing(Person::name))
    .map(Person::name)
    .toList();                                     // terminal

int sum = IntStream.rangeClosed(1, 100).sum();
Map<String, List<Person>> byCity = people.stream().collect(Collectors.groupingBy(Person::city));`,
    },
  ],
  examples: [
    {
      title: 'Filtering, converting, sorting',
      level: 'beginner',
      language: 'java',
      filename: 'StreamBasics.java',
      code: `import java.util.*;
import java.util.stream.*;

public class StreamBasics {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(5, 3, 8, 3, 10, 1);
        System.out.println(numbers.stream().filter(n -> n > 2).distinct().sorted().toList());
        System.out.println(numbers.stream().map(n -> n * n).limit(3).toList());
        System.out.println(numbers.stream().mapToInt(Integer::intValue).sum() + " " + numbers.stream().mapToInt(n -> n).average().orElse(0));
        System.out.println(numbers.stream().reduce(0, Integer::sum) + " " + numbers.stream().max(Comparator.naturalOrder()).get());
        System.out.println(numbers.stream().anyMatch(n -> n > 9) + " " + numbers.stream().allMatch(n -> n > 0) + " " + numbers.stream().noneMatch(n -> n == 4));
        System.out.println(IntStream.rangeClosed(1, 5).mapToObj(i -> "#" + i).collect(Collectors.joining(",", "[", "]")));
        System.out.println(numbers);
    }
}`,
      output: `[3, 5, 8, 10]
[25, 9, 64]
30 5.0
30 10
true true true
[#1,#2,#3,#4,#5]
[5, 3, 8, 3, 10, 1]`,
      runnable: true,
      steps: [
        'The source list is unchanged at the end.',
        '`average` returns an `OptionalDouble`, since an empty list has no average.',
        '`reduce(0, Integer::sum)` starts with 0 and adds one element after the other.',
      ],
    },
    {
      title: 'Grouping and collecting',
      level: 'intermediate',
      language: 'java',
      filename: 'Grouping.java',
      code: `import java.util.*;
import java.util.stream.*;

public class Grouping {
    record Order(String customer, String city, int cents, List<String> items) {}

    public static void main(String[] args) {
        List<Order> orders = List.of(
            new Order("Asha", "Pune", 500, List.of("pen", "cup")), new Order("Ben", "Delhi", 900, List.of("lamp")),
            new Order("Asha", "Pune", 300, List.of("pen")), new Order("Chitra", "Delhi", 200, List.of("cup")));

        TreeMap<String, Integer> centsByCity = orders.stream().collect(Collectors.groupingBy(Order::city, TreeMap::new, Collectors.summingInt(Order::cents)));
        System.out.println(centsByCity);
        TreeMap<String, TreeSet<String>> customersByCity = orders.stream().collect(Collectors.groupingBy(Order::city, TreeMap::new, Collectors.mapping(Order::customer, Collectors.toCollection(TreeSet::new))));
        System.out.println(customersByCity);
        System.out.println(orders.stream().collect(Collectors.partitioningBy(o -> o.cents() >= 500, Collectors.counting())));
        System.out.println(orders.stream().flatMap(o -> o.items().stream()).distinct().sorted().toList());
        TreeMap<String, Integer> centsByCustomer = orders.stream().collect(Collectors.toMap(Order::customer, Order::cents, Integer::sum, TreeMap::new));
        System.out.println(centsByCustomer);
        IntSummaryStatistics s = orders.stream().mapToInt(Order::cents).summaryStatistics();
        System.out.println(s.getMin() + " " + s.getMax() + " " + s.getAverage());
        System.out.println(orders.stream().max(Comparator.comparingInt(Order::cents)).map(Order::customer).orElse("-"));
    }
}`,
      output: `{Delhi=1100, Pune=800}
{Delhi=[Ben, Chitra], Pune=[Asha]}
{false=2, true=2}
[cup, lamp, pen]
{Asha=800, Ben=900, Chitra=200}
200 900 475.0
Ben`,
      runnable: true,
      steps: [
        'The second parameter of `groupingBy` determines the kind of map, the third what happens with each group.',
        '`flatMap` turns many lists into one stream.',
        'With `toMap`, duplicate keys lead to an exception if no function for merging is stated. Here they are added.',
      ],
    },
    {
      title: 'Laziness, single use and traps',
      level: 'advanced',
      language: 'java',
      filename: 'Laziness.java',
      code: `import java.util.*;
import java.util.stream.*;

public class Laziness {
    static List<String> log = new ArrayList<>();
    static boolean check(int n) { log.add("filter " + n); return n % 2 == 0; }
    static int square(int n) { log.add("map " + n); return n * n; }

    public static void main(String[] args) {
        Stream<Integer> prepared = Stream.of(1, 2, 3, 4).filter(Laziness::check).map(Laziness::square);
        System.out.println("before the end: " + log);
        System.out.println(prepared.findFirst().get() + " " + log);
        try { prepared.count(); } catch (IllegalStateException e) { System.out.println("already used"); }

        System.out.println(Stream.iterate(1, n -> n * 2).limit(8).toList());                  // infinite source
        System.out.println(Stream.iterate(1, n -> n < 50, n -> n * 3).toList() + " " + Stream.of(1, 3, 6, 2).takeWhile(n -> n < 5).toList());

        // Order of the operations: sorting before filtering does unnecessary work
        int[] compared = {0};
        Comparator<Integer> counting = (a, b) -> { compared[0]++; return a - b; };
        List<Integer> many = IntStream.range(0, 1000).map(i -> 999 - i).boxed().toList();
        many.stream().sorted(counting).filter(n -> n < 5).toList();
        int first = compared[0]; compared[0] = 0;
        many.stream().filter(n -> n < 5).sorted(counting).toList();
        System.out.println("comparisons " + first + " vs " + compared[0]);

        try { Stream.of("a", "b").toList().add("c"); } catch (UnsupportedOperationException e) { System.out.println("toList() is unmodifiable"); }
        try { Stream.of("x", "x").collect(Collectors.toMap(s -> s, s -> 1)); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
        int total = IntStream.rangeClosed(1, 1000).parallel().map(n -> n % 7).sum();           // independent work: safe in parallel
        System.out.println(total);
    }
}`,
      output: `before the end: []
4 [filter 1, filter 2, map 2]
already used
[1, 2, 4, 8, 16, 32, 64, 128]
[1, 3, 9, 27] [1, 3]
comparisons 999 vs 4
toList() is unmodifiable
Duplicate key x (attempted merging values 1 and 1)
3003`,
      runnable: true,
      steps: [
        'Without a terminal operation, nothing happens. With `findFirst`, 3 and 4 are never looked at.',
        'Each element goes through the entire chain before the next one comes.',
        'Filtering first reduces the work for everything that follows.',
        'A shared variable in `forEach` with a parallel stream would deliver wrong results. `sum` does not have this problem.',
      ],
    },
  ],
  lineByLine: [
    { code: '.filter(condition)', note: 'Keeps matching elements.' },
    { code: '.map(function)', note: 'Converts each element.' },
    { code: '.flatMap(x -> x.list().stream())', note: 'Turns nested into flat.' },
    { code: '.collect(groupingBy(key, collector))', note: 'Groups and summarises.' },
  ],
  realWorld: [
    'Reports and statistics.',
    'Converting entities to data for an interface.',
    'Processing files row by row with `Files.lines`.',
  ],
  mistakes: [
    { mistake: 'Forgetting the terminal operation.', fix: 'Nothing happens. Add `toList` or similar.' },
    { mistake: 'Changing an external list in `forEach`.', fix: 'Use `toList` or `collect`.' },
    { mistake: '`peek` for real work.', fix: 'Intended for troubleshooting and may be skipped.' },
    { mistake: 'Parallel streams for everything.', fix: 'Often slower. Measure.' },
    { mistake: 'Very long chains with nested lambdas.', fix: 'Extract named methods or use a loop.' },
  ],
  bestPractices: [
    'One operation per line.',
    'Filter early.',
    'No side effects.',
    'Use primitive streams for calculations.',
    'Choose the loop if it is clearer.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a stream in Java?', answer: 'A sequence of elements that is processed in a chain of operations, for example `list.stream().filter(...).map(...).toList()`. It does not store data, does not change the source and can be used only once.' },
    { level: 'beginner', question: 'What is the difference between intermediate and terminal operations?', answer: 'Intermediate ones such as `filter` and `map` return a stream and are only executed when a terminal operation follows. Terminal ones such as `toList`, `count` or `forEach` start the processing and deliver a result.' },
    { level: 'intermediate', question: 'What is the difference between map and flatMap?', answer: '`map` converts each element into exactly one other. `flatMap` converts each element into a stream and joins all of them into a single one. Example: from orders to all their items.' },
    { level: 'intermediate', question: 'What does lazy evaluation mean with streams?', answer: 'Intermediate operations are only noted. Work begins with the terminal operation, and each element passes through the chain individually. Operations such as `findFirst` or `limit` end it as soon as the result is certain, so unnecessary elements are not processed.' },
    { level: 'advanced', question: 'When is a parallel stream worthwhile, and what are the dangers?', answer: 'With many elements, independent calculation-intensive work per element, a source that can be divided well (array, `ArrayList`), and free processor cores. Dangers: all parallel streams share the common `ForkJoinPool`, so blocking calls such as database accesses slow down the entire application. Shared changeable state leads to wrong results. Operations that depend on the order, such as `limit` or `findFirst`, become expensive. `reduce` needs an associative function and a neutral start value. In web servers, it is rarely advisable, because the cores are already busy with other requests. Always measure with JMH and real data.' },
    { level: 'scenario', question: 'Your stream list.stream().map(this::sendMail); sends no mails. Why, and how do you correct it properly?', answer: 'There is no terminal operation, so `map` is never executed. With `forEach(this::sendMail)`, it would work. For actions with an effect, however, a simple loop is clearer, because errors can be handled per mail and you can see at which one it stopped. If `sendMail` returns a result that is needed, `map(...).toList()` is right. The development environment warns of an ignored stream result. I also check whether a failing mail should stop the others.' },
    { level: 'production', question: 'A stream that converts 2 million rows for an export leads to an OutOfMemoryError. The code is repository.findAll().stream().map(...).toList(). What do you change?', answer: '`findAll()` first loads everything into memory, and `toList()` creates a second complete set. The stream syntax does not change this. Read in blocks or with a real database stream with a small fetch size, convert each row and write it immediately to the output, without collecting. The stream from the database must be closed in `try (...)` and runs in a read-only transaction. With JPA, the persistence context must be emptied regularly, as it otherwise holds all entities, or projections are read directly. Then the memory remains constant. I test with the real quantity and a small heap (`-Xmx256m`), and check what happens if the client cancels the download. Sorting belongs in the database, since `sorted()` needs all elements in memory.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Evaluation', task: 'Determine from a list of orders: total, best customer, items per city, and average per month.', expected: 'Each result is one stream, and each is checked with a loop.' },
    { level: 'intermediate', title: 'Converting', task: 'Convert three loops to streams and one stream to a loop, and justify which version is clearer.', expected: 'At least one loop remains.' },
    { level: 'advanced', title: 'Own collector', task: 'Write a collector with `Collector.of` that keeps the three largest elements.', expected: 'It also works in parallel.' },
  ],
  quiz: [
    { question: 'When is filter executed?', options: ['Immediately', 'Only with a terminal operation', 'Never', 'When compiling'], answer: 1, explanation: 'Streams are lazy: intermediate operations like `filter` only run when a terminal operation pulls the data.' },
    { question: 'What does flatMap do with a stream of lists?', options: ['It sorts them', 'It counts them', 'It makes one stream of all elements', 'It deletes duplicates'], answer: 2, explanation: 'One level of nesting disappears.' },
    { question: 'What happens on the second use of a stream?', options: ['The same result', 'An empty result', 'An IllegalStateException', 'It starts over'], answer: 2, explanation: 'A stream can be consumed only once; using it again throws an IllegalStateException, so create a new stream.' },
  ],
  diagrams: [],
};
