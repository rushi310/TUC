import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'loops',
  title: 'Loops in Java',
  level: 'beginner',
  minutes: 20,
  summary: 'Repeating instructions with for, while and do-while, nesting loops, and avoiding infinite loops.',

  definition: [
    'A loop executes a block several times, as long as a condition is true.',
  ],
  why: [
    'Calculating a thousand rows by hand is not possible. With a loop, the number does not matter.',
  ],
  internals: [
    '`for (start; condition; step)` fits if the number is known.',
    '`while (condition)` fits if it depends on an event. The check comes first (entry-controlled), so it is possible that the body is never executed.',
    '`do { } while (condition);` checks at the end (exit-controlled), so the body is executed at least once.',
    'The enhanced `for (int x : numbers)` runs through arrays and collections without an index.',
    'Nested loops: for each run of the outer one, the inner one runs completely. With n each, this makes n · n runs.',
    'An infinite loop arises if the condition never becomes false. `while (true)` is used deliberately with `break` or in servers.',
  ],
  syntax: [
    {
      title: 'Four forms',
      level: 'beginner',
      language: 'java',
      code: `for (int i = 0; i < 3; i++) { System.out.println(i); }

int n = 3;
while (n > 0) { System.out.println(n); n--; }

do { System.out.println("at least once"); } while (false);

for (String name : new String[] {"Asha", "Ben"}) { System.out.println(name); }`,
    },
  ],
  examples: [
    {
      title: 'Counting and adding up',
      level: 'beginner',
      language: 'java',
      filename: 'Counting.java',
      code: `public class Counting {
    public static void main(String[] args) {
        for (int i = 1; i <= 5; i++) {
            System.out.print(i + " ");
        }
        System.out.println();

        int sum = 0;
        for (int i = 1; i <= 100; i++) {
            sum += i;
        }
        System.out.println("sum: " + sum);

        for (int i = 10; i > 0; i -= 3) {
            System.out.print(i + " ");
        }
        System.out.println();
    }
}`,
      output: `1 2 3 4 5
sum: 5050
10 7 4 1`,
      runnable: true,
      steps: [
        'The order is: start once, then condition, body, step, condition and so on.',
        '`sum` must be declared before the loop, otherwise it would start at 0 in each run.',
        'The step can be any size and can also go backwards.',
      ],
    },
    {
      title: 'while and do-while',
      level: 'intermediate',
      language: 'java',
      filename: 'WhileLoops.java',
      code: `public class WhileLoops {
    public static void main(String[] args) {
        // How many years until the money doubles at 5 %?
        double money = 1000;
        int years = 0;
        while (money < 2000) {
            money *= 1.05;
            years++;
        }
        System.out.println("doubled after " + years + " years");

        int[] inputs = {-5, 120, 42};          // imitates the entries of a user
        int position = 0;
        int age;
        do {
            age = inputs[position++];
            System.out.println("entered: " + age);
        } while (age < 0 || age > 110);
        System.out.println("accepted: " + age);

        int x = 10;
        while (x < 5) { System.out.println("never"); }
        do { System.out.println("once"); } while (x < 5);
    }
}`,
      output: `doubled after 15 years
entered: -5
entered: 120
entered: 42
accepted: 42
once`,
      runnable: true,
      steps: [
        'The number of years is not known beforehand, therefore `while`.',
        'For entries, `do-while` fits: you must ask at least once.',
        'The last part shows the difference between checking at the beginning and at the end.',
      ],
    },
    {
      title: 'Nested loops and a wrong end',
      level: 'advanced',
      language: 'java',
      filename: 'Nested.java',
      code: `public class Nested {
    public static void main(String[] args) {
        for (int row = 1; row <= 3; row++) {
            StringBuilder line = new StringBuilder();
            for (int column = 1; column <= 4; column++) {
                line.append(String.format("%4d", row * column));
            }
            System.out.println(line);
        }

        // Comparing decimals for equality: would never become exactly 1.0
        int steps = 0;
        for (double d = 0; d != 1.0 && steps < 20; d += 0.1) {
            steps++;
        }
        System.out.println("steps with !=: " + steps);
        int correct = 0;
        for (int i = 0; i < 10; i++) {
            correct++;
        }
        System.out.println("steps with int: " + correct);

        // Work grows with the square
        for (int n : new int[] {10, 100, 1000}) {
            long runs = 0;
            for (int i = 0; i < n; i++) {
                for (int j = i + 1; j < n; j++) {
                    runs++;
                }
            }
            System.out.println("n " + n + ": " + runs + " pairs");
        }
    }
}`,
      output: `   1   2   3   4
   2   4   6   8
   3   6   9  12
steps with !=: 20
steps with int: 10
n 10: 45 pairs
n 100: 4950 pairs
n 1000: 499500 pairs`,
      runnable: true,
      steps: [
        '0.1 is inexact. After ten steps, the value is 0.9999..., so `d != 1.0` remains true. Only the limit of 20 stops the loop.',
        'Count with whole numbers and calculate the decimal from them.',
        'Ten times more elements mean a hundred times more pairs. With a million elements, this would take very long.',
      ],
    },
  ],
  lineByLine: [
    { code: 'for (int i = 0; i < n; i++)', note: 'Exactly n runs, with i from 0 to n - 1.' },
    { code: 'while (condition)', note: 'As long as necessary, possibly never.' },
    { code: 'do { } while (condition);', note: 'At least once, with a semicolon at the end.' },
    { code: 'for (int x : numbers)', note: 'Each element without an index.' },
  ],
  realWorld: [
    'Processing the rows of a file or a table.',
    'Asking for entries until they are valid.',
    'Servers wait for requests in a loop.',
  ],
  mistakes: [
    { mistake: '`i <= array.length`.', fix: 'One too many, `ArrayIndexOutOfBoundsException`. Use `<`.' },
    { mistake: 'Forgetting to change the variable in `while`.', fix: 'Infinite loop.' },
    { mistake: 'Semicolon after `for (...)`.', fix: 'The body is then executed only once.' },
    { mistake: 'Comparing decimals with `!=`.', fix: 'Possibly never ends. Use whole numbers or `<`.' },
  ],
  bestPractices: [
    'Use the enhanced `for` if you do not need the index.',
    'Start at 0 and use `<`.',
    'Declare the counter in the head of the loop.',
    'Move the body to a method if it becomes long.',
    'Think about the work with nested loops.',
  ],
  interview: [
    { level: 'beginner', question: 'Which loops are there in Java?', answer: '`for` with a counter, `while` with a check at the beginning, `do-while` with a check at the end, and the enhanced `for` for arrays and collections.' },
    { level: 'beginner', question: 'What is the difference between while and do-while?', answer: '`while` checks the condition before the body, so it may never be executed. `do-while` checks afterwards, so the body is executed at least once. It is suitable, for example, for asking for an entry.' },
    { level: 'intermediate', question: 'When do you use for and when while?', answer: '`for` if the number of runs is known or a counter is needed, since start, condition and step are in one place. `while` if the end depends on an event, such as the end of a file or a valid entry.' },
    { level: 'intermediate', question: 'How does an infinite loop arise, and when is it intended?', answer: 'If the condition never becomes false, for example because the counter is not changed or jumps over the target value. It is intended for programs that wait for events, such as servers, with `while (true)` and a defined exit through `break` or an interruption.' },
    { level: 'advanced', question: 'How do you estimate the effort of nested loops, and how can it be reduced?', answer: 'Multiply the numbers of runs: two loops up to n give n², so a hundred times the work with ten times the data. Questions such as "does this value occur in the other list?" can be solved with a `HashSet`, in which searching takes constant time, so that n + m steps are sufficient. Sorting first also often helps (n log n). Before optimising, look at the real sizes: with 50 elements, the simple variant is the best one. Beware of hidden loops, such as `list.contains()` or a database query in the body.' },
    { level: 'scenario', question: 'A program hangs after the user enters the number 0. The loop is while (number != 1) { number = number / 2; }. Explain and repair it.', answer: '`0 / 2` is always 0, so the value 1 is never reached. The same happens with negative numbers, which end at 0. With `while (number > 1)`, the loop ends in all cases. In addition, check the entry and reject values below 1 if they are not sensible. To find such errors, stop the program with the debugger and look at the variable, or take a thread dump with `jstack`. Write tests for 0, 1, -5 and a large number.' },
    { level: 'production', question: 'A nightly job that used to take ten minutes now takes nine hours. You find a nested loop over customers and orders. What do you do?', answer: 'The data have grown, and the effort grows with the product of both lists. For each customer, all orders are searched. Build a map from the customer number to the orders once and then access it directly, which makes it customers plus orders instead of customers times orders. Also check whether there is a database query in the inner loop, which would be even more expensive, and replace it by one query with a join. Compare the results of old and new with a partial set, measure with real quantities, and set an alarm for the duration. In the future, test with data volumes of the size expected in two years.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Multiplication table', task: 'Print the multiplication table of a number from 1 to 10.', expected: 'Ten lines with the right results.' },
    { level: 'intermediate', title: 'Guessing game', task: 'Let the program guess a number between 1 and 100 by halving the range, and count the attempts.', expected: 'At most seven attempts are needed.' },
    { level: 'advanced', title: 'Duplicates', task: 'Find pairs of equal numbers in an array, once with nested loops and once with a `HashSet`, and count the steps.', expected: 'You explain the difference for 10,000 elements.' },
  ],
  quiz: [
    { question: 'How often is the body of for (int i = 0; i < 5; i++) executed?', options: ['4 times', '5 times', '6 times', 'Endlessly'], answer: 1, explanation: 'i takes the values 0, 1, 2, 3 and 4 before `i < 5` becomes false, so the body runs five times.' },
    { question: 'Which loop is executed at least once?', options: ['for', 'while', 'do-while', 'The enhanced for'], answer: 2, explanation: 'It checks at the end.' },
    { question: 'How many pairs are compared with two nested loops up to n?', options: ['n', '2n', 'About n²', 'log n'], answer: 2, explanation: 'For each of the n outer runs the inner loop runs about n times, so the counts multiply to about n².' },
  ],
  diagrams: [],
};
