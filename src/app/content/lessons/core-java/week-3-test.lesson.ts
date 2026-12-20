import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'week-3-test',
  title: 'Week 3 Test',
  level: 'beginner',
  minutes: 60,
  summary: 'Ten tasks on methods and arrays with sample solutions, divided into reusable methods, plus theory questions.',

  definition: [
    'This test combines methods, arrays and debugging. The aim is not only right results, but also methods that can be reused.',
  ],
  why: [
    'Real tasks consist of parts. Whoever sees that "find the largest and swap" consists of two methods also solves larger problems.',
  ],
  internals: [
    'Time: 60 minutes for ten tasks. Evaluation: one point for the result, one for special cases, one for a sensible division.',
    'Order: read the task, write two examples and one special case, name the methods, then code.',
    'For each method ask: what does it receive, what does it deliver, what does it do with an empty array?',
    'Anything you need twice becomes a method of its own.',
  ],
  syntax: [
    {
      title: 'Reusable building blocks',
      level: 'beginner',
      language: 'java',
      code: `static void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }
static int indexOfMax(int[] a, int end) {          // only looks at positions 0 to end - 1
    int best = 0;
    for (int i = 1; i < end; i++) if (a[i] > a[best]) best = i;
    return best;
}`,
    },
  ],
  examples: [
    {
      title: 'Tasks 1 to 4',
      level: 'beginner',
      language: 'java',
      filename: 'Part1.java',
      code: `import java.util.Arrays;

public class Part1 {
    // 1) Number of values above the average
    static double average(int[] a) { return a.length == 0 ? 0 : (double) sum(a) / a.length; }
    static long sum(int[] a) { long s = 0; for (int v : a) s += v; return s; }
    static int aboveAverage(int[] a) { double avg = average(a); int n = 0; for (int v : a) if (v > avg) n++; return n; }

    // 2) Is the array sorted in ascending order?
    static boolean isSorted(int[] a) { for (int i = 1; i < a.length; i++) if (a[i - 1] > a[i]) return false; return true; }

    // 3) Only even numbers
    static int[] evens(int[] a) {
        int count = 0;
        for (int v : a) if (v % 2 == 0) count++;
        int[] result = new int[count];
        int next = 0;
        for (int v : a) if (v % 2 == 0) result[next++] = v;
        return result;
    }

    // 4) Largest difference between two neighbours
    static int largestStep(int[] a) { int max = 0; for (int i = 1; i < a.length; i++) max = Math.max(max, Math.abs(a[i] - a[i - 1])); return max; }

    public static void main(String[] args) {
        int[] a = {4, 9, 2, 7};
        System.out.println(aboveAverage(a) + " " + aboveAverage(new int[0]));
        System.out.println(isSorted(a) + " " + isSorted(new int[] {1, 2, 2}));
        System.out.println(Arrays.toString(evens(a)));
        System.out.println(largestStep(a));
    }
}`,
      output: `2 0
false true
[4, 2]
7`,
      runnable: true,
      steps: [
        '`aboveAverage` uses `average`, which uses `sum`. Each part is also useful by itself.',
        'For comparing neighbours, the loop starts at 1 and looks back.',
        'Since an array does not grow, task 3 first counts and then fills.',
      ],
    },
    {
      title: 'Tasks 5 to 8',
      level: 'intermediate',
      language: 'java',
      filename: 'Part2.java',
      code: `import java.util.Arrays;

public class Part2 {
    static void swap(int[] a, int i, int j) { int t = a[i]; a[i] = a[j]; a[j] = t; }

    // 5) Selection sort from building blocks
    static int indexOfMax(int[] a, int end) { int best = 0; for (int i = 1; i < end; i++) if (a[i] > a[best]) best = i; return best; }
    static void sort(int[] a) { for (int end = a.length; end > 1; end--) swap(a, indexOfMax(a, end), end - 1); }

    // 6) Merge two sorted arrays
    static int[] merge(int[] a, int[] b) {
        int[] result = new int[a.length + b.length];
        int i = 0, j = 0;
        for (int k = 0; k < result.length; k++) {
            boolean fromA = j == b.length || i < a.length && a[i] <= b[j];
            result[k] = fromA ? a[i++] : b[j++];
        }
        return result;
    }

    // 7) Missing number from 1 to n
    static int missing(int[] a) { int n = a.length + 1; int expected = n * (n + 1) / 2; for (int v : a) expected -= v; return expected; }

    // 8) Binary search
    static int search(int[] sorted, int wanted) {
        int low = 0, high = sorted.length - 1;
        while (low <= high) {
            int middle = low + (high - low) / 2;        // (low + high) / 2 could overflow
            if (sorted[middle] == wanted) return middle;
            if (sorted[middle] < wanted) low = middle + 1; else high = middle - 1;
        }
        return -1;
    }

    public static void main(String[] args) {
        int[] a = {5, 2, 8, 1};
        sort(a);
        System.out.println(Arrays.toString(a));
        System.out.println(Arrays.toString(merge(a, new int[] {0, 3, 9})));
        System.out.println(missing(new int[] {1, 2, 4, 5}));
        System.out.println(search(a, 8) + " " + search(a, 4));
    }
}`,
      output: `[1, 2, 5, 8]
[0, 1, 2, 3, 5, 8, 9]
3
3 -1`,
      runnable: true,
      steps: [
        'Selection sort is only "find the largest" and "swap it to the end", repeated for the rest.',
        'When merging, `j == b.length` is checked first, so `b[j]` is never read outside.',
        'The sum from 1 to n is n(n+1)/2. What remains after subtracting is the missing number.',
      ],
    },
    {
      title: 'Tasks 9 and 10',
      level: 'advanced',
      language: 'java',
      filename: 'Part3.java',
      code: `import java.util.Arrays;

public class Part3 {
    /** 9) Largest sum of contiguous elements (Kadane). */
    static int maxSubarray(int[] a) {
        if (a.length == 0) throw new IllegalArgumentException("empty");
        int best = a[0], current = a[0];
        for (int i = 1; i < a.length; i++) {
            current = Math.max(a[i], current + a[i]);     // start anew or continue?
            best = Math.max(best, current);
        }
        return best;
    }

    /** 10) Remove duplicates from a sorted array in place. Returns the new length. */
    static int unique(int[] sorted) {
        if (sorted.length == 0) return 0;
        int write = 1;
        for (int read = 1; read < sorted.length; read++) {
            if (sorted[read] != sorted[write - 1]) sorted[write++] = sorted[read];
        }
        return write;
    }

    static int maxSlow(int[] a) {                          // simple, clearly correct: for comparison
        int best = Integer.MIN_VALUE;
        for (int i = 0; i < a.length; i++) { int s = 0; for (int j = i; j < a.length; j++) { s += a[j]; best = Math.max(best, s); } }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(maxSubarray(new int[] {-2, 1, -3, 4, -1, 2, 1, -5, 4}));
        System.out.println(maxSubarray(new int[] {-3, -1, -2}));
        int[] b = {1, 1, 2, 3, 3, 3};
        int length = unique(b);
        System.out.println(length + " " + Arrays.toString(Arrays.copyOf(b, length)));

        java.util.Random random = new java.util.Random(1);
        boolean allEqual = true;
        for (int t = 0; t < 1000; t++) {
            int[] a = random.ints(1 + random.nextInt(8), -9, 10).toArray();
            allEqual &= maxSubarray(a) == maxSlow(a);
        }
        System.out.println("1000 random comparisons equal: " + allEqual);
    }
}`,
      output: `6
-1
3 [1, 2, 3]
1000 random comparisons equal: true`,
      runnable: true,
      steps: [
        'At each position, the question is whether the previous sum helps. If it is negative, a new start is better.',
        '`read` goes through everything, `write` marks the next free position.',
        'Comparing with a simple, slow solution on random data is a strong check of fast algorithms.',
      ],
    },
  ],
  lineByLine: [
    { code: 'swap(a, i, j)', note: 'Works, because the array is the same object.' },
    { code: 'low + (high - low) / 2', note: 'Middle without overflow.' },
    { code: 'result[next++] = v', note: 'Writes and moves on.' },
    { code: 'Arrays.copyOf(b, length)', note: 'Cuts off the unused rest.' },
  ],
  realWorld: [
    'Typical tasks of online tests for trainees.',
    'Merging is the core of the sorting method for objects in Java.',
    'Comparing with a simple solution is used to test real libraries.',
  ],
  mistakes: [
    { mistake: 'Everything in `main`.', fix: 'Only gives part of the points. Extract methods.' },
    { mistake: 'Forgetting the empty array.', fix: 'Exception. Check at the beginning.' },
    { mistake: '`while (low < high)` in binary search.', fix: 'Misses the last element. Use `<=`.' },
    { mistake: 'Changing the array although the task does not mention it.', fix: 'Work on a copy or mention it.' },
  ],
  bestPractices: [
    'Write examples first.',
    'Name methods so that the main method is readable.',
    'Test with 0, 1 and 2 elements.',
    'Keep to the time, and mark open points.',
    'Compare your solution with the sample after that, line by line.',
  ],
  interview: [
    { level: 'beginner', question: 'Why does swap(int[] a, int i, int j) work, but swap(int a, int b) does not?', answer: 'With the array, a copy of the reference is passed. Both references point to the same array, so the exchange of elements is visible outside. With two `int` values, only copies of the values are swapped, and the caller notices nothing.' },
    { level: 'beginner', question: 'How do you create an array that contains only certain elements of another one?', answer: 'Since the size is fixed, first count how many elements match, create the new array and then fill it with its own write index. More convenient is an `ArrayList` or a stream with `filter(...).toArray()`.' },
    { level: 'intermediate', question: 'What condition must an array meet for binary search, and how many steps does it need?', answer: 'It must be sorted by the same order. Each step halves the range, so about log₂ n steps: for a million elements, about 20. In unsorted arrays, the result is meaningless.' },
    { level: 'intermediate', question: 'How does merging two sorted arrays work?', answer: 'With one pointer per array. Compare both current elements, take the smaller one into the result and move its pointer on. If one array is finished, the rest of the other follows. This takes n + m steps.' },
    { level: 'advanced', question: 'How do you convince yourself that Kadane\'s algorithm is correct?', answer: 'I look at the statement that applies after each step: `current` is the largest sum of a block that ends exactly at position i. Such a block either consists only of a[i] or continues the best block ending at i-1, and the maximum of both is taken. `best` is the largest of these values. As every block ends somewhere, the best is found. In practice, I also compare it with the simple solution for thousands of small random arrays, including only negative numbers, which many versions get wrong because they start with 0.' },
    { level: 'scenario', question: 'In the test, you get stuck on task 4 for 15 minutes. What do you do?', answer: 'I stop, write down what I have in two lines, and go to the next one, since all tasks count the same. Often a solution comes to mind later. With the rest of the time, I return, look at a tiny example on paper and write down the simplest solution, even if it is slow. A working simple solution with a note about its disadvantage brings more than an unfinished clever one. Afterwards, I note the type of task in order to practise it specifically.' },
    { level: 'production', question: 'A colleague wants to use their own sorting method from this test in production "because it is easier to understand". How do you decide?', answer: 'I would use `Arrays.sort` or `List.sort`. They are tested by millions of users, are fast (n log n instead of n²) and handle special cases. With 100,000 elements, selection sort needs about five billion comparisons, the standard method fewer than two million. One\'s own code must be tested, maintained and explained. What can be easier to understand is the comparison rule, which belongs in a clearly named `Comparator`. I acknowledge the exercise and show the difference with a short measurement. Exceptions would be special requirements, such as external sorting of files, for which tools exist as well.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Theory', task: 'Answer in writing: difference between array and list, overloading, pass-by-value, kinds of errors, stack trace.', expected: 'Each answer contains an example.' },
    { level: 'intermediate', title: 'Ten tasks', task: 'Solve the ten tasks above without looking, with one test for special cases each.', expected: 'At least 24 of 30 points.' },
    { level: 'advanced', title: 'Variation', task: 'Change three of the tasks: second smallest, merge in descending order, first duplicate.', expected: 'You use at least two of your existing methods again.' },
  ],
  quiz: [
    { question: 'Why low + (high - low) / 2?', options: ['It is faster', 'It avoids an overflow', 'It rounds up', 'It sorts'], answer: 1, explanation: '`low + high` can exceed `int` with huge arrays.' },
    { question: 'What is the result of missing({1, 2, 4})?', options: ['2', '3', '5', '0'], answer: 1, explanation: '1 + 2 + 3 + 4 = 10, minus 7 is 3.' },
    { question: 'What is the advantage of dividing a solution into methods?', options: ['It runs faster', 'It needs less memory', 'Parts can be tested and reused', 'The compiler requires it'], answer: 2, explanation: 'Building blocks such as `swap` are then available for other tasks.' },
  ],
  diagrams: [],
};
