import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'arrays',
  title: 'Arrays in Java',
  level: 'beginner',
  minutes: 20,
  summary: 'Storing many values of the same type: creating, accessing by index, traversing, length, default values and the exception for a wrong index.',

  definition: [
    'An array is an object with a fixed number of elements of the same type, numbered from 0.',
  ],
  why: [
    'Instead of `price1`, `price2`, `price3` there is one variable for any number of values, and loops can process them.',
  ],
  internals: [
    'Creating: `new int[5]` (filled with default values) or `{3, 1, 2}` (with values).',
    'The first index is 0, the last `length - 1`.',
    '`length` is a field without brackets. A `String` has `length()`, a collection `size()`.',
    'The size cannot be changed. For a growing number, use `ArrayList`.',
    'Default values: 0, `false`, `null`.',
    'A wrong index leads to an `ArrayIndexOutOfBoundsException`.',
    '`int[] b = a;` copies only the reference. `a.clone()` or `Arrays.copyOf` create a copy.',
    'The class `Arrays` offers `toString`, `sort`, `fill`, `equals`, `copyOf` and `binarySearch`.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `int[] empty = new int[3];                 // 0, 0, 0
int[] numbers = {3, 1, 2};
String[] names = new String[2];           // null, null
numbers[0] = 10;                          // first element
int last = numbers[numbers.length - 1];
System.out.println(Arrays.toString(numbers));`,
    },
  ],
  examples: [
    {
      title: 'Creating and traversing',
      level: 'beginner',
      language: 'java',
      filename: 'ArrayBasics.java',
      code: `import java.util.Arrays;

public class ArrayBasics {
    public static void main(String[] args) {
        int[] points = new int[4];
        System.out.println(Arrays.toString(points));
        points[0] = 7;
        points[3] = 9;
        System.out.println(Arrays.toString(points) + " length " + points.length);

        String[] names = {"Asha", "Ben", "Chitra"};
        for (int i = 0; i < names.length; i++) {
            System.out.println(i + ": " + names[i]);
        }
        int sum = 0;
        for (int p : points) {
            sum += p;
        }
        System.out.println("sum " + sum);
    }
}`,
      output: `[0, 0, 0, 0]
[7, 0, 0, 9] length 4
0: Asha
1: Ben
2: Chitra
sum 16`,
      runnable: true,
      steps: [
        'With an index, use `for (int i = 0; ...)`. If only the values matter, the enhanced `for` is shorter.',
        '`System.out.println(points)` would output something like `[I@1b6d3586`. `Arrays.toString` shows the content.',
      ],
    },
    {
      title: 'References, copies and errors',
      level: 'intermediate',
      language: 'java',
      filename: 'ArrayReferences.java',
      code: `import java.util.Arrays;

public class ArrayReferences {
    public static void main(String[] args) {
        int[] a = {1, 2, 3};
        int[] same = a;
        int[] copy = Arrays.copyOf(a, a.length);
        a[0] = 100;
        System.out.println(same[0] + " " + copy[0]);

        System.out.println((a == same) + " " + (a == copy) + " " + a.equals(copy));
        copy[0] = 100;
        System.out.println(Arrays.equals(a, copy));

        int[] larger = Arrays.copyOf(a, 5);
        System.out.println(Arrays.toString(larger));
        System.out.println(Arrays.toString(Arrays.copyOfRange(a, 1, 3)));

        try {
            System.out.println(a[3]);
        } catch (ArrayIndexOutOfBoundsException e) {
            System.out.println(e.getMessage());
        }

        for (int value : a) {
            value = 0;                    // changes only the local copy
        }
        System.out.println(Arrays.toString(a));
    }
}`,
      output: `100 1
true false false
true
[100, 2, 3, 0, 0]
[2, 3]
Index 3 out of bounds for length 3
[100, 2, 3]`,
      runnable: true,
      steps: [
        '`same` is a second name for the same array.',
        '`equals` of arrays compares only references. For the content there is `Arrays.equals`.',
        'With the enhanced `for`, elements cannot be replaced.',
      ],
    },
    {
      title: 'Sorting, searching and protecting',
      level: 'advanced',
      language: 'java',
      filename: 'ArrayTools.java',
      code: `import java.util.Arrays;
import java.util.Comparator;

public class ArrayTools {
    /** Class with an array that nobody can change from outside. */
    static final class Scores {
        private final int[] values;
        Scores(int... values) { this.values = values.clone(); }
        int[] values() { return values.clone(); }
        double average() { return Arrays.stream(values).average().orElse(Double.NaN); }
    }

    public static void main(String[] args) {
        int[] numbers = {42, 7, 19, 3};
        Arrays.sort(numbers);
        System.out.println(Arrays.toString(numbers));
        System.out.println(Arrays.binarySearch(numbers, 19) + " " + Arrays.binarySearch(numbers, 20));

        String[] words = {"pear", "fig", "banana"};
        Arrays.sort(words, Comparator.comparingInt(String::length).reversed());
        System.out.println(Arrays.toString(words));

        int[] source = {1, 2, 3};
        Scores scores = new Scores(source);
        source[0] = 1000;
        scores.values()[1] = 1000;
        System.out.println(scores.average());

        Object[] objects = new String[1];
        try {
            objects[0] = 5;                       // compiles, but the array knows its real type
        } catch (ArrayStoreException e) {
            System.out.println("not a String: " + e.getMessage());
        }
    }
}`,
      output: `[3, 7, 19, 42]
2 -4
[banana, pear, fig]
2.0
not a String: java.lang.Integer`,
      runnable: true,
      steps: [
        '`binarySearch` requires a sorted array. A negative result states the insertion point: `-(3) - 1`, so position 3.',
        '`Scores` copies when receiving and when handing over. Changes outside therefore have no effect.',
        'Arrays check their element type at run time. Generic collections find such errors already when compiling.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new int[5]', note: 'Five elements with the value 0.' },
    { code: 'numbers.length', note: 'Number of elements, without brackets.' },
    { code: 'Arrays.toString(a)', note: 'Readable output.' },
    { code: 'a.clone()', note: 'Independent copy.' },
  ],
  realWorld: [
    'Measured values, pixels of an image and byte data of files.',
    '`main` receives its arguments as an array.',
    'Internal storage of `ArrayList` and `HashMap`.',
  ],
  mistakes: [
    { mistake: '`numbers[numbers.length]`.', fix: 'One too far. The last one is `length - 1`.' },
    { mistake: 'Outputting an array directly.', fix: 'Shows type and hash. Use `Arrays.toString`.' },
    { mistake: 'Comparing with `==` or `equals`.', fix: 'Use `Arrays.equals`.' },
    { mistake: 'Expecting that an array grows.', fix: 'Fixed size. Use `ArrayList`.' },
  ],
  bestPractices: [
    'Use the enhanced `for` if no index is needed.',
    'Return an empty array instead of `null`.',
    'Copy arrays at the boundary of a class.',
    'Use the methods of `Arrays` instead of your own loops.',
    'Use `List` if the number changes.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an array in Java?', answer: 'An object that stores a fixed number of values of the same type. Each is reached through an index, which starts at 0. The number is in the field `length`.' },
    { level: 'beginner', question: 'What default values does a new int array contain?', answer: 'All elements are 0. With `boolean` it is `false`, with `double` 0.0, and with reference types `null`.' },
    { level: 'intermediate', question: 'When does an ArrayIndexOutOfBoundsException occur?', answer: 'When accessing an index below 0 or from `length` on. Frequent cause: `i <= array.length` in a loop. The message states the index and the length.' },
    { level: 'intermediate', question: 'What is the difference between an array and an ArrayList?', answer: 'An array has a fixed size and can contain primitive values. An `ArrayList` grows, offers methods such as `add` and `remove`, but stores only objects, so `int` is converted to `Integer`. Internally, it uses an array that it replaces by a larger one when necessary.' },
    { level: 'advanced', question: 'Why is it risky to return an internal array from a getter, and what are the alternatives?', answer: 'The caller receives the reference to the same array and can change the state of the object without any check, even if the field is `private` and `final`. Alternatives: return a copy (`clone`), an unmodifiable list (`List.copyOf`), a stream or only the individual element with an index. Copying costs time with large arrays, so document it or offer access to elements. The same applies when receiving in the constructor. For records with array components, `equals` additionally compares only references, so a `List` is the better choice.' },
    { level: 'scenario', question: 'A program reads 12 monthly values into an array and fails in December with "Index 12 out of bounds for length 12". What is the error?', answer: 'The months are numbered 1 to 12, the index runs from 0 to 11. The number of the month was used directly as the index. January lands at position 1, and for December there is no position. Correct it with `values[month - 1]`. An array with 13 positions also works, but the empty position 0 falsifies averages. With `Month` from `java.time` and an `EnumMap`, the problem does not arise. Test with the first and the last month.' },
    { level: 'production', question: 'An analysis program creates an int array with 800 million elements and ends with an OutOfMemoryError, although 4 GB are free on the server. Explain and solve it.', answer: 'The array needs 3.2 GB in one piece. The JVM uses only a quarter of the main memory by default as the maximum heap, regardless of how much is free. It could be increased with `-Xmx`, but first ask whether all data must be in memory at the same time. Often a total, an average or groups are sufficient, and the file can be processed line by line. If random access is necessary, smaller types, division into blocks or a memory-mapped file help. Also note the maximum length of about 2.1 billion elements. Limit sizes that depend on inputs, since otherwise a single request can bring down the service.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Average', task: 'Calculate the average of an array and count the values above it.', expected: 'An empty array does not lead to a division by 0.' },
    { level: 'intermediate', title: 'Own copy', task: 'Write a method that copies an array without `Arrays`, and prove with a test that it is independent.', expected: 'Changes to the original have no effect.' },
    { level: 'advanced', title: 'Growing list', task: 'Build a class `IntList` with `add`, `get` and `size` that enlarges its array when necessary.', expected: '1000 values can be added, and wrong indices lead to an understandable exception.' },
  ],
  quiz: [
    { question: 'What is the last index of an array with length 5?', options: ['5', '4', '0', '6'], answer: 1, explanation: 'Counting starts at 0.' },
    { question: 'What does int[] b = a; do?', options: ['It copies all elements', 'It copies the reference', 'It empties a', 'It does not compile'], answer: 1, explanation: 'Both variables point to the same array.' },
    { question: 'How do you compare the content of two arrays?', options: ['a == b', 'a.equals(b)', 'Arrays.equals(a, b)', 'a.length == b.length'], answer: 2, explanation: 'The others compare only references or the length.' },
  ],
  diagrams: [],
};
