import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'array-problems',
  title: 'Array Problems',
  level: 'beginner',
  minutes: 30,
  summary: 'Typical tasks with arrays: sum, maximum, searching, reversing, second largest, duplicates and frequencies, with the pattern behind each.',

  definition: [
    'Array problems practise going through data once, remembering something and deciding.',
  ],
  why: [
    'These patterns (accumulator, best value so far, two pointers, counting table) occur again in almost every later task.',
  ],
  internals: [
    'Accumulator: start with a neutral value, add each element.',
    'Best value so far: start with the first element, replace it if a better one comes.',
    'Two pointers: one from the left, one from the right, moving towards each other.',
    'Linear search checks one after the other: n steps. Binary search halves a sorted array: about log₂ n steps.',
    'Counting: an array as a table if the values are small whole numbers, otherwise a `HashMap`.',
    'Clarify special cases first: empty array, one element, all equal, negative numbers.',
  ],
  syntax: [
    {
      title: 'Patterns',
      level: 'beginner',
      language: 'java',
      code: `int sum = 0;
for (int v : a) sum += v;                         // accumulator

int max = a[0];
for (int v : a) if (v > max) max = v;             // best value so far

for (int i = 0, j = a.length - 1; i < j; i++, j--) {   // two pointers: reverse
    int t = a[i]; a[i] = a[j]; a[j] = t;
}`,
    },
  ],
  examples: [
    {
      title: 'Sum, extremes and searching',
      level: 'beginner',
      language: 'java',
      filename: 'Statistics.java',
      code: `public class Statistics {
    static int indexOf(int[] a, int wanted) {
        for (int i = 0; i < a.length; i++) {
            if (a[i] == wanted) return i;
        }
        return -1;                                  // convention: not found
    }

    public static void main(String[] args) {
        int[] a = {12, -5, 30, 7, 30};
        int sum = 0, min = a[0], max = a[0];
        for (int value : a) {
            sum += value;
            if (value < min) min = value;
            if (value > max) max = value;
        }
        System.out.println("sum " + sum + ", average " + (double) sum / a.length);
        System.out.println("min " + min + ", max " + max);
        System.out.println("30 at " + indexOf(a, 30) + ", 99 at " + indexOf(a, 99));
    }
}`,
      output: `sum 74, average 14.8
min -5, max 30
30 at 2, 99 at -1`,
      runnable: true,
      steps: [
        'All values are determined in a single run.',
        '`max` starts with `a[0]` and not with 0. Otherwise the result would be wrong for exclusively negative numbers.',
        'The search ends at the first hit. -1 means "not present".',
      ],
    },
    {
      title: 'Reversing and second largest',
      level: 'intermediate',
      language: 'java',
      filename: 'SecondLargest.java',
      code: `import java.util.Arrays;
import java.util.OptionalInt;

public class SecondLargest {
    static void reverse(int[] a) {
        for (int i = 0, j = a.length - 1; i < j; i++, j--) {
            int temp = a[i];
            a[i] = a[j];
            a[j] = temp;
        }
    }

    static OptionalInt secondLargest(int[] a) {
        Integer first = null, second = null;
        for (int value : a) {
            if (first == null || value > first) {
                second = first;                    // the previous best moves down
                first = value;
            } else if (value != first && (second == null || value > second)) {
                second = value;
            }
        }
        return second == null ? OptionalInt.empty() : OptionalInt.of(second);
    }

    public static void main(String[] args) {
        int[] a = {5, 9, 1, 9, 7};
        reverse(a);
        System.out.println(Arrays.toString(a));
        System.out.println(secondLargest(a));
        System.out.println(secondLargest(new int[] {4, 4, 4}));
        System.out.println(secondLargest(new int[] {-3, -8}));
    }
}`,
      output: `[7, 9, 1, 9, 5]
OptionalInt[7]
OptionalInt.empty
OptionalInt[-8]`,
      runnable: true,
      steps: [
        'When reversing, each element is swapped once. In the middle, both pointers meet.',
        'The second largest is needed as a different value, therefore the second 9 is ignored.',
        'If there is no second value, `OptionalInt.empty()` says so clearly. Returning 0 would be a wrong answer.',
        'Sorting first would also work but needs more steps (n log n instead of n).',
      ],
    },
    {
      title: 'Duplicates and frequencies',
      level: 'advanced',
      language: 'java',
      filename: 'Frequencies.java',
      code: `import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

public class Frequencies {
    static Set<Integer> duplicates(int[] a) {
        Set<Integer> seen = new HashSet<>();
        Set<Integer> duplicates = new LinkedHashSet<>();
        for (int value : a) {
            if (!seen.add(value)) duplicates.add(value);       // add returns false if already present
        }
        return duplicates;
    }

    static int[] twoSum(int[] a, int target) {
        Map<Integer, Integer> positions = new HashMap<>();
        for (int i = 0; i < a.length; i++) {
            Integer partner = positions.get(target - a[i]);
            if (partner != null) return new int[] {partner, i};
            positions.put(a[i], i);
        }
        return new int[0];
    }

    public static void main(String[] args) {
        int[] a = {3, 1, 3, 2, 1, 3};

        int[] table = new int[4];                              // possible for small values from 0 to 3
        for (int value : a) table[value]++;
        System.out.println(Arrays.toString(table));

        Map<Integer, Integer> counts = new TreeMap<>();        // for any values
        for (int value : a) counts.merge(value, 1, Integer::sum);
        System.out.println(counts);

        System.out.println(duplicates(a));
        System.out.println(Arrays.toString(twoSum(new int[] {2, 7, 11, 15}, 18)));
    }
}`,
      output: `[0, 2, 1, 3]
{1=2, 2=1, 3=3}
[3, 1]
[1, 2]`,
      runnable: true,
      steps: [
        'The table uses the value as an index. It is very fast but only suitable for a small range.',
        '`merge` puts 1 in if the key is missing, otherwise it adds 1.',
        '`twoSum` finds two numbers with a certain sum in one run, because it remembers the numbers already seen. Two nested loops would need n² steps.',
      ],
    },
  ],
  lineByLine: [
    { code: 'int max = a[0];', note: 'Start with a real element.' },
    { code: 'return -1;', note: 'Usual sign for "not found".' },
    { code: 'counts.merge(value, 1, Integer::sum)', note: 'Counts frequencies.' },
    { code: '!seen.add(value)', note: 'Recognises a duplicate.' },
  ],
  realWorld: [
    'Evaluating measured values and test results.',
    'Recognising records transferred twice.',
    'Standard questions in interviews.',
  ],
  mistakes: [
    { mistake: 'Starting `max` with 0.', fix: 'Wrong for negative numbers. Start with `a[0]`.' },
    { mistake: 'Not handling an empty array.', fix: '`a[0]` fails. Check first.' },
    { mistake: 'Calculating the total in `int`.', fix: 'Overflow with many or large values. Use `long`.' },
    { mistake: 'Searching duplicates with nested loops over large data.', fix: 'n² steps. Use a `HashSet`.' },
  ],
  bestPractices: [
    'Clarify special cases before coding.',
    'Return results and output them elsewhere.',
    'State the number of steps.',
    'Try the simple solution first, then improve it.',
    'In projects, use `Arrays`, collections and streams.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you find the largest element in an array?', answer: 'Set the first element as the maximum so far and go through the array. If an element is larger, it becomes the new maximum. After one run, the result is certain. An empty array must be handled beforehand.' },
    { level: 'beginner', question: 'How do you reverse an array without a second array?', answer: 'With two indices, one at the beginning and one at the end. Swap both elements, move the indices towards each other and stop when they meet. This takes n/2 swaps.' },
    { level: 'intermediate', question: 'What is linear search, and how many steps does it need?', answer: 'It compares one element after the other with the wanted one until it is found or the end is reached. In the worst case, this takes n comparisons. The array does not need to be sorted.' },
    { level: 'intermediate', question: 'How do you determine the second largest value in one run?', answer: 'Keep two variables: largest and second largest. If a new value is larger than the largest, the largest moves down to second. If it lies between both, it becomes the second. Clarify whether equal values count, and handle the case that there is no second one.' },
    { level: 'advanced', question: 'You are to find duplicates in an array with 10 million numbers. Compare possible solutions.', answer: 'Nested loops need about 5 · 10¹³ comparisons and are ruled out. Sorting and comparing neighbours needs n log n steps and no additional memory for `int[]`, but changes the order or needs a copy. A `HashSet<Integer>` needs one run, but with 10 million objects several hundred MB. If the range of values is limited, a `BitSet` is best: one bit per possible value, so 512 MB at most for the entire `int` range and much less for small ranges. The choice depends on the range of values, memory and whether the order must be preserved.' },
    { level: 'scenario', question: 'Two lists of customer numbers are to be compared, and you are to find those contained in both. Your first solution takes 40 minutes. How do you improve it?', answer: 'Presumably, for each number of the first list, the whole second one is searched. Put the smaller list into a `HashSet` and check for each number of the other with `contains`. This takes n + m steps instead of n · m, so seconds. Pay attention to duplicates in the result and to the same format of the numbers, such as leading zeros or spaces. `set.retainAll(other)` is short, but beware: if `other` is a `List`, it can be slow again. Test first with small lists whose result is known.' },
    { level: 'production', question: 'In a report, the average temperature of a station is -273 degrees. The calculation is a simple loop over an array. How do you find the cause?', answer: 'Probably missing values: positions that were not filled contain 0, or the device reports a replacement value such as -9999 for a failure. Look at the raw data of the day and the number of valid values. Missing values must be recognised and excluded, and the divisor must be the number of valid ones. If there are none, the result is "no data" and not 0. Use `OptionalDouble` or a class with value and quality instead of secret numbers. Add a check for plausibility when receiving, and correct the published reports with a note.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Basics', task: 'Write methods for the sum, minimum, position of the maximum and number of even values.', expected: 'Tests with one element and with negative numbers pass.' },
    { level: 'intermediate', title: 'Moving', task: 'Move all zeros in an array to the end without changing the order of the others.', expected: '`[0, 3, 0, 1]` becomes `[3, 1, 0, 0]` in one run.' },
    { level: 'advanced', title: 'Rotation', task: 'Rotate an array to the right by k positions without a second array.', expected: 'k larger than the length also works.' },
  ],
  quiz: [
    { question: 'With what should the search for a maximum start?', options: ['0', '-1', 'The first element', 'Integer.MAX_VALUE'], answer: 2, explanation: 'This also works for negative numbers.' },
    { question: 'What does linear search usually return if nothing is found?', options: ['0', 'null', '-1', 'The length'], answer: 2, explanation: '-1 can never be a valid index.' },
    { question: 'How many steps does reversing in place need for n elements?', options: ['n²', 'n / 2 swaps', 'log n', '1'], answer: 1, explanation: 'Each swap handles two elements.' },
  ],
  diagrams: [],
};
