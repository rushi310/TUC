import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'break-and-continue',
  title: 'break and continue',
  level: 'beginner',
  minutes: 15,
  summary: 'Ending loops early or skipping a run, controlling nested loops with labels, and printing number patterns.',

  definition: [
    '`break` ends the innermost loop immediately. `continue` skips the rest of the current run and continues with the next one.',
  ],
  why: [
    'When searching, it makes no sense to continue after finding something. Invalid data should be skipped without ending the whole process.',
  ],
  internals: [
    'After `break`, the program continues with the first instruction after the loop.',
    'With `for`, the step is still executed after `continue`. With `while`, the condition is checked immediately, so the counter must be changed before `continue`.',
    'Both only affect the innermost loop.',
    'A label before the outer loop (`search:`) allows `break search;` or `continue search;`.',
    'Often a method of its own with `return` is clearer than a label.',
    'In a classic `switch`, `break` ends the switch and not the surrounding loop.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `for (int n : numbers) {
    if (n < 0) continue;         // skip negative ones
    if (n == 0) break;           // end
    System.out.println(n);
}

outer:
for (int i = 0; i < 3; i++) {
    for (int j = 0; j < 3; j++) {
        if (i * j == 2) break outer;      // leaves both loops
    }
}`,
    },
  ],
  examples: [
    {
      title: 'Finding and skipping',
      level: 'beginner',
      language: 'java',
      filename: 'Search.java',
      code: `public class Search {
    public static void main(String[] args) {
        int[] numbers = {4, -2, 9, 12, 7, 15};

        for (int number : numbers) {
            if (number > 10) {
                System.out.println("first above 10: " + number);
                break;
            }
            System.out.println("checked " + number);
        }

        int sum = 0;
        for (int number : numbers) {
            if (number < 0) {
                continue;
            }
            sum += number;
        }
        System.out.println("sum without negative ones: " + sum);
    }
}`,
      output: `checked 4
checked -2
checked 9
first above 10: 12
sum without negative ones: 47`,
      runnable: true,
      steps: [
        'After 12 has been found, 7 and 15 are no longer looked at.',
        '`continue` skips only the negative number, and the loop goes on.',
      ],
    },
    {
      title: 'Labels in nested loops',
      level: 'intermediate',
      language: 'java',
      filename: 'Labels.java',
      code: `public class Labels {
    static int[] find(int[][] grid, int value) {        // with return: usually clearer
        for (int row = 0; row < grid.length; row++) {
            for (int column = 0; column < grid[row].length; column++) {
                if (grid[row][column] == value) {
                    return new int[] {row, column};
                }
            }
        }
        return null;
    }

    public static void main(String[] args) {
        int[][] grid = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};

        for (int[] row : grid) {
            for (int value : row) {
                if (value % 2 == 0) break;             // ends only the inner loop
                System.out.print(value + " ");
            }
        }
        System.out.println();

        search:
        for (int[] row : grid) {
            for (int value : row) {
                if (value == 5) break search;          // ends both
                System.out.print(value + " ");
            }
        }
        System.out.println();

        int[] place = find(grid, 6);
        System.out.println("6 is in row " + place[0] + ", column " + place[1]);
    }
}`,
      output: `1 7
1 2 3 4
6 is in row 1, column 2`,
      runnable: true,
      steps: [
        'In the first part, `break` ends only the current row: after 1 comes 2 (end), then 4 (end), then 7 and 8 (end).',
        'With the label, the search ends completely.',
        'The method `find` needs no label and can be tested and reused.',
      ],
    },
    {
      title: 'Number patterns',
      level: 'advanced',
      language: 'java',
      filename: 'Patterns.java',
      code: `public class Patterns {
    static void triangle(int size) {
        for (int row = 1; row <= size; row++) {
            for (int i = 1; i <= row; i++) System.out.print(i);
            System.out.println();
        }
    }

    static void pyramid(int size) {
        for (int row = 1; row <= size; row++) {
            System.out.print(" ".repeat(size - row));
            System.out.println("*".repeat(2 * row - 1));
        }
    }

    static void primes(int limit) {
        next:
        for (int n = 2; n <= limit; n++) {
            for (int d = 2; d * d <= n; d++) {
                if (n % d == 0) continue next;         // not a prime: on to the next number
            }
            System.out.print(n + " ");
        }
        System.out.println();
    }

    public static void main(String[] args) {
        triangle(4);
        pyramid(3);
        primes(30);

        int i = 0;
        while (i < 5) {
            i++;                                        // before continue, otherwise endless
            if (i == 3) continue;
            System.out.print(i + " ");
        }
        System.out.println();
    }
}`,
      output: `1
12
123
1234
  *
 ***
*****
2 3 5 7 11 13 17 19 23 29
1 2 4 5`,
      runnable: true,
      steps: [
        'With patterns, first ask: how many spaces and how many characters does row number `row` have?',
        '`continue next` goes to the next number of the outer loop as soon as a divisor has been found.',
        'With `while`, the increase must come before `continue`. Otherwise `i` would stay at 3 forever.',
      ],
    },
  ],
  lineByLine: [
    { code: 'break;', note: 'Ends the innermost loop or the switch.' },
    { code: 'continue;', note: 'Next run.' },
    { code: 'outer: for (...)', note: 'Label for an outer loop.' },
    { code: 'break outer;', note: 'Ends the loop with this label.' },
  ],
  realWorld: [
    'Stopping a search at the first hit.',
    'Skipping empty lines when reading files.',
    'Cancelling processing when a stop signal arrives.',
  ],
  mistakes: [
    { mistake: '`continue` before the increase in `while`.', fix: 'Infinite loop. Increase first or use `for`.' },
    { mistake: '`break` in a classic `switch` within a loop.', fix: 'Ends only the switch. Use a label, a method or the arrow form.' },
    { mistake: 'Expecting that `break` leaves all loops.', fix: 'Only the innermost. Use a label or `return`.' },
    { mistake: 'Many `continue` in one loop.', fix: 'Hard to follow. Filter beforehand or extract a method.' },
  ],
  bestPractices: [
    'Use `break` for searching and `continue` for guard conditions.',
    'Prefer a method with `return` to labels.',
    'Place the exit conditions at the beginning of the body.',
    'Keep nested loops short.',
    'Give labels a meaningful name.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between break and continue?', answer: '`break` ends the loop completely, and the program continues after it. `continue` ends only the current run, and the loop goes on with the next one.' },
    { level: 'beginner', question: 'Which loop does break end in nested loops?', answer: 'Only the innermost one that surrounds it. To leave an outer one, use a label such as `outer:` with `break outer;`, or put the loops in a method and use `return`.' },
    { level: 'intermediate', question: 'What happens with continue in a for loop?', answer: 'The rest of the body is skipped, then the step (such as `i++`) is executed and the condition checked. In a `while` loop, there is no automatic step, so the condition is checked immediately.' },
    { level: 'intermediate', question: 'How would you avoid a labelled break?', answer: 'By putting the nested loops in a method of its own and returning the result with `return` as soon as it is found. The method gets a name that states its purpose and can be tested. Alternatively, streams with `anyMatch` or `findFirst` end early as well.' },
    { level: 'advanced', question: 'Some guidelines forbid break and continue entirely. What is your opinion?', answer: 'The idea comes from structured programming: one entrance and one exit make it easier to reason. In practice, an early exit when searching is often clearer than an additional variable `found` in the condition. What matters is the length: in a loop of ten lines, a `break` is obvious, in one of a hundred it is not. Then the problem is the length. I accept guard conditions at the beginning and one clear exit, avoid several spread over the body, and extract a method when in doubt.' },
    { level: 'scenario', question: 'Your program should process a file line by line and skip empty lines, but it stops at the first empty line. Where is the mistake?', answer: 'Probably `break` was used instead of `continue`, or the loop condition ends at an empty line, such as `while (!(line = reader.readLine()).isEmpty())`. The end of the file is recognised by `null`, not by an empty text. Correct: `while ((line = reader.readLine()) != null) { if (line.isBlank()) continue; ... }`. Test with an empty line at the beginning, in the middle and at the end, and with an empty file.' },
    { level: 'production', question: 'An import job skips faulty records with continue, and for weeks nobody noticed that 30 % were missing. How do you improve it?', answer: 'Skipping silently hides problems. Count the skipped ones and write each with line number and reason to an error log or a table, so that they can be corrected and repeated. Define a limit: if more than, say, 1 % is faulty, the job ends with an error and raises an alarm. At the end, output a summary: read, imported, skipped. Compare the numbers with those of the sender. For the past weeks, determine the missing records and import them afterwards. Clarify with the sender why the data are faulty, since the cause is often a changed format.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First negative number', task: 'Find the first negative number in an array and state its position.', expected: 'If there is none, an understandable message appears.' },
    { level: 'intermediate', title: 'Patterns', task: 'Print a rhombus of stars whose size is adjustable.', expected: 'Sizes 3 and 5 are symmetrical.' },
    { level: 'advanced', title: 'Without a label', task: 'Rewrite a program with a labelled `break` so that it uses a method.', expected: 'The result is the same, and the method has a test.' },
  ],
  quiz: [
    { question: 'What does continue do?', options: ['Ends the program', 'Ends the loop', 'Skips the rest of the current run', 'Repeats the current run'], answer: 2, explanation: '`continue` skips the rest of the current iteration and the loop goes on with the next one.' },
    { question: 'What does break leave in two nested loops?', options: ['Both', 'The inner one', 'The outer one', 'The method'], answer: 1, explanation: 'Without a label, only the innermost.' },
    { question: 'Why is continue risky in while?', options: ['It is forbidden', 'The counter may not be increased', 'It ends the loop', 'It is slow'], answer: 1, explanation: 'Then the loop never ends.' },
  ],
  diagrams: [],
};
