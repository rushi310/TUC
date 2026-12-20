import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'week-2-test',
  title: 'Week 2 Test',
  level: 'beginner',
  minutes: 45,
  summary: 'A test on operators, conditions, switch and loops: theory questions, number programs and finding errors, with sample solutions.',

  definition: [
    'This lesson is a test of your own knowledge. Work on it without aids and then compare with the solutions.',
  ],
  why: [
    'Tests show what has really been understood. Reading again usually gives only the feeling of it.',
  ],
  internals: [
    'Plan: 15 minutes theory, 25 minutes programs, 10 minutes troubleshooting.',
    'Evaluation: one point for each correct answer, two points per program, one for the result and one for the special cases.',
    'From 80 %: go on. From 60 to 80 %: repeat the topics concerned. Below that: repeat the week.',
    'Typical gaps: whole division, missing `break`, infinite loops, limits off by one, `==` with texts.',
  ],
  syntax: [
    {
      title: 'Reminder',
      level: 'beginner',
      language: 'java',
      code: `int rest = 17 % 5;                                   // 2
boolean ok = a > 0 && b / a > 2;                     // the right side only if a > 0
String s = switch (n) { case 1 -> "one"; default -> "many"; };
for (int i = 0; i < n; i++) { }                      // n runs
do { } while (false);                                // one run`,
    },
  ],
  examples: [
    {
      title: 'Predicting outputs',
      level: 'beginner',
      language: 'java',
      filename: 'Predict.java',
      code: `public class Predict {
    public static void main(String[] args) {
        // 1
        int a = 5;
        System.out.println(a++ + ++a);
        // 2
        System.out.println(10 / 4 * 2.0);
        // 3
        int count = 0;
        for (int i = 0; i <= 10; i += 3) count++;
        System.out.println(count);
        // 4
        int x = 3;
        switch (x) {
            case 3: System.out.print("three ");
            case 4: System.out.print("four ");
                break;
            default: System.out.print("other");
        }
        System.out.println();
        // 5
        int n = 100;
        while (n > 10) n /= 3;
        System.out.println(n);
    }
}`,
      output: `12
4.0
4
three four
3`,
      runnable: true,
      steps: [
        '1: `a++` delivers 5, then `a` is 6. `++a` makes 7. 5 + 7 = 12.',
        '2: `10 / 4` is 2, then times 2.0.',
        '3: `i` is 0, 3, 6 and 9.',
        '4: the `break` after "three" is missing.',
        '5: 100, 33, 11, 3. Only 3 no longer meets the condition.',
      ],
    },
    {
      title: 'Five number programs',
      level: 'intermediate',
      language: 'java',
      filename: 'Solutions.java',
      code: `public class Solutions {
    // 1) Greatest common divisor (Euclid)
    static int gcd(int a, int b) { while (b != 0) { int rest = a % b; a = b; b = rest; } return Math.abs(a); }

    // 2) Power without Math.pow
    static long power(int base, int exponent) { long r = 1; for (int i = 0; i < exponent; i++) r *= base; return r; }

    // 3) Fibonacci numbers
    static String fibonacci(int count) {
        StringBuilder text = new StringBuilder();
        long a = 0, b = 1;
        for (int i = 0; i < count; i++) { text.append(a).append(' '); long next = a + b; a = b; b = next; }
        return text.toString().strip();
    }

    // 4) Number of divisors
    static int divisors(int n) { int count = 0; for (int d = 1; d <= n; d++) if (n % d == 0) count++; return count; }

    // 5) Binary representation
    static String binary(int n) { if (n == 0) return "0"; String s = ""; while (n > 0) { s = n % 2 + s; n /= 2; } return s; }

    public static void main(String[] args) {
        System.out.println(gcd(48, 18) + " " + gcd(7, 0));
        System.out.println(power(2, 10) + " " + power(5, 0));
        System.out.println(fibonacci(8));
        System.out.println(divisors(12));
        System.out.println(binary(10) + " " + binary(0));
    }
}`,
      output: `6 7
1024 1
0 1 1 2 3 5 8 13
6
1010 0`,
      runnable: true,
      steps: [
        'Euclid: replace the larger number by the remainder until it is 0. 48 % 18 = 12, 18 % 12 = 6, 12 % 6 = 0.',
        'A power with the exponent 0 is 1. The loop is not executed, and the start value is right.',
        'The special cases (`gcd(7, 0)`, `binary(0)`) give the second point.',
      ],
    },
    {
      title: 'Two programs with errors',
      level: 'advanced',
      language: 'java',
      filename: 'Debugged.java',
      code: `public class Debugged {
    // Task: average of the positive numbers. Original:
    //   int sum, count = 0;                               sum has no value
    //   for (int i = 0; i <= numbers.length; i++) {       one too many
    //       if (numbers[i] > 0); { sum += ...; count++; } semicolon after the condition
    //   }
    //   return sum / count;                               whole division, and count may be 0
    static double average(int[] numbers) {
        int sum = 0, count = 0;
        for (int number : numbers) {
            if (number > 0) {
                sum += number;
                count++;
            }
        }
        return count == 0 ? 0 : (double) sum / count;
    }

    // Task: count down to 0 and output "start". Original:
    //   int i = 5;
    //   while (i >= 0) { if (i == 3) continue; System.out.print(i + " "); i--; }     endless from 3
    static String countdown(int from, int skip) {
        StringBuilder text = new StringBuilder();
        for (int i = from; i >= 0; i--) {
            if (i == skip) continue;
            text.append(i).append(' ');
        }
        return text.append("start").toString();
    }

    public static void main(String[] args) {
        System.out.println(average(new int[] {3, -1, 4, 0}));
        System.out.println(average(new int[] {-1, -2}));
        System.out.println(countdown(5, 3));
    }
}`,
      output: `3.5
0.0
5 4 2 1 0 start`,
      runnable: true,
      steps: [
        'The first program contains four errors. The compiler only finds the missing value of `sum`.',
        'The second never ends, since at 3 the decrease is skipped. With `for`, the step is always executed.',
        'For an empty set, the meaning of "average" must be defined. Here it is 0, and an exception would also be possible.',
      ],
    },
  ],
  lineByLine: [
    { code: 'while (b != 0) { ... }', note: 'Euclid\'s algorithm.' },
    { code: 'n % 2 + s', note: 'Puts a binary digit in front.' },
    { code: 'count == 0 ? 0 : ...', note: 'Protection against division by 0.' },
    { code: 'for instead of while', note: 'The step cannot be forgotten.' },
  ],
  realWorld: [
    'Aptitude tests for trainee positions look similar.',
    'Debugging is a larger part of daily work than writing new code.',
    'Euclid\'s algorithm is used in cryptography.',
  ],
  mistakes: [
    { mistake: 'Looking at the solution too early.', fix: 'Try for at least ten minutes first.' },
    { mistake: 'Only testing the example.', fix: 'Special cases bring the second point.' },
    { mistake: 'Guessing instead of going through it step by step.', fix: 'Write down the values of the variables for each run.' },
    { mistake: 'Not repeating wrong answers.', fix: 'Solve them again after three days.' },
  ],
  bestPractices: [
    'Keep to the time.',
    'Write on paper first, as in many interviews.',
    'Make a table of the variables for loops.',
    'Note the cause of each mistake.',
    'Repeat the test after a week with other numbers.',
  ],
  interview: [
    { level: 'beginner', question: 'What do you do first when you are to predict the output of a loop?', answer: 'I write a table with one column per variable and one row per run. I enter the start values, check the condition, execute the body and the step, and enter the new values. So you do not have to keep anything in your head and see the last run exactly.' },
    { level: 'beginner', question: 'How many times is the body of for (int i = 10; i >= 1; i -= 2) executed?', answer: 'Five times, with `i` equal to 10, 8, 6, 4 and 2. At 0, the condition is no longer met.' },
    { level: 'intermediate', question: 'How does Euclid\'s algorithm for the greatest common divisor work?', answer: 'The greatest common divisor of `a` and `b` is the same as that of `b` and `a % b`. This is repeated until the remainder is 0, and the last divisor is the result. For 48 and 18: 12, then 6, then 0, so 6.' },
    { level: 'intermediate', question: 'Why is a while loop with continue more prone to errors than a for loop?', answer: 'In `for`, the step is in the head and is also executed after `continue`. In `while`, the change is somewhere in the body and is skipped if `continue` comes before it. The condition then never changes, and the loop runs endlessly.' },
    { level: 'advanced', question: 'How do you find an error in a program that runs but delivers a wrong result?', answer: 'I first reduce it to the smallest input with which it occurs, and determine the expected result by hand. Then I follow the values with the debugger or a table, and look for the first place at which the actual and the expected value differ. I check limits, whole division, start values and the order of conditions. When I have a suspicion, I change only one thing and test again. Afterwards, I keep the input as a test. Explaining the code aloud to someone often helps faster than staring at it.' },
    { level: 'scenario', question: 'You only manage 50 % of the test, and the course continues tomorrow. What do you do?', answer: 'I look at which topics the mistakes come from. If it is mainly one, such as loops, I repeat it in the evening with three to five small tasks of my own, not by reading. I ask specifically about what I have not understood. I begin the next topic nevertheless, as arrays, for example, practise loops again. I plan fixed times for the gaps on the next days and repeat the test after a week. Several short sessions bring more than one long night.' },
    { level: 'production', question: 'You are responsible for training ten new colleagues, and the average in this test is 45 %. How do you react?', answer: 'First look at the distribution and at the individual tasks. If almost everyone fails at the same ones, it is due to the explanation or the question, not to the people. Repeat this topic in a different way, with joint programming and small tasks in pairs. If it is the time, reduce the amount. Talk individually with those who are far behind about previous knowledge and obstacles. Use short weekly checks without grades, so that gaps are noticed early. Adapt the plan: a solid basis in loops and conditions is more important than keeping to the schedule. Repeat the test after two weeks and compare.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Theory', task: 'Answer in writing: ten questions on operators, `switch` and loops from the lessons of this week.', expected: 'Each answer has at most three sentences and an example.' },
    { level: 'intermediate', title: 'Programs', task: 'Write without aids: digit sum, prime check, reversing a number, multiplication table, leap year.', expected: 'All five work, including special cases.' },
    { level: 'advanced', title: 'Your own errors', task: 'Build two errors each into three programs and swap them with a partner.', expected: 'All are found, and the cause is named.' },
  ],
  quiz: [
    { question: 'What is the output of for (int i = 0; i < 3; i++); System.out.print("x"); ?', options: ['xxx', 'x', 'Nothing', 'An error'], answer: 1, explanation: 'The semicolon makes the body empty, so the output comes once.' },
    { question: 'What is gcd(48, 18)?', options: ['2', '3', '6', '18'], answer: 2, explanation: '48 % 18 = 12, 18 % 12 = 6, 12 % 6 = 0.' },
    { question: 'What is the best first step when looking for an error?', options: ['Rewriting everything', 'Changing several places', 'Finding the smallest input with which it occurs', 'Restarting the computer'], answer: 2, explanation: 'Then the process can be followed.' },
  ],
  diagrams: [],
};
