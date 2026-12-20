import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'operators',
  title: 'Operators in Java',
  level: 'beginner',
  minutes: 20,
  summary: 'Calculating, comparing and combining: arithmetic, logical and assignment operators, ++ and --, and the order of evaluation.',

  definition: [
    'Operators link values to a result: `a + b`, `x > 5`, `ready && valid`.',
  ],
  why: [
    'Every calculation and every decision consists of them. Errors in the order are hard to find, since the program runs without a message.',
  ],
  internals: [
    'Arithmetic: `+ - * / %`. With texts, `+` joins.',
    'Assignment: `=`, and combined `+= -= *= /= %=`.',
    'Comparing: `== != < > <= >=` deliver `boolean`.',
    'Logical: `&&` (and), `||` (or), `!` (not). With `&&` and `||`, the right side is not evaluated if the result is already certain.',
    '`++x` increases first and then delivers the value. `x++` delivers the old value and then increases.',
    'Priority: `++ !`, then `* / %`, then `+ -`, then comparisons, then `&&`, then `||`, then `? :`, finally `=`. Brackets make the intention clear.',
    'The conditional operator: `condition ? a : b`.',
    'Bit operators `& | ^ ~ << >> >>>` work on individual bits.',
  ],
  syntax: [
    {
      title: 'Overview',
      level: 'beginner',
      language: 'java',
      code: `int sum = 7 + 3, rest = 7 % 3;                      // 10 and 1
sum += 5;                                           // like sum = sum + 5, but with a hidden cast
boolean ok = sum >= 10 && rest != 0;
String text = ok ? "good" : "bad";
int i = 5;
int a = i++;                                        // a = 5, i = 6
int b = ++i;                                        // b = 7, i = 7`,
    },
  ],
  examples: [
    {
      title: 'Calculating and comparing',
      level: 'beginner',
      language: 'java',
      filename: 'Basics.java',
      code: `public class Basics {
    public static void main(String[] args) {
        int a = 17, b = 5;
        System.out.println(a + b);
        System.out.println(a / b + " remainder " + a % b);
        System.out.println(2 + 3 * 4);
        System.out.println((2 + 3) * 4);
        System.out.println(a > b);
        System.out.println(a == b || b == 5);
        System.out.println(!(a > b));
        System.out.println(a % 2 == 0 ? "even" : "odd");
    }
}`,
      output: `22
3 remainder 2
14
20
true
true
false
odd`,
      runnable: true,
      steps: [
        'Multiplication comes before addition. Brackets change the order.',
        '`%` is the remainder. If it is 0 when dividing by 2, the number is even.',
        '`==` compares, `=` assigns.',
      ],
    },
    {
      title: 'Increasing and short-circuit evaluation',
      level: 'intermediate',
      language: 'java',
      filename: 'ShortCircuit.java',
      code: `public class ShortCircuit {
    static boolean check(String name, boolean result) {
        System.out.println("  checks " + name);
        return result;
    }

    public static void main(String[] args) {
        int i = 5;
        System.out.println(i++ + " then " + i);
        System.out.println(++i + " then " + i);

        System.out.println("and:");
        System.out.println(check("A", false) && check("B", true));
        System.out.println("or:");
        System.out.println(check("A", true) || check("B", true));
        System.out.println("single &:");
        System.out.println(check("A", false) & check("B", true));

        String text = null;
        System.out.println(text != null && text.length() > 3);        // no NullPointerException
    }
}`,
      output: `5 then 6
7 then 7
and:
  checks A
false
or:
  checks A
true
single &:
  checks A
  checks B
false
false`,
      runnable: true,
      steps: [
        'With `&&`, the second condition is skipped if the first is `false`.',
        'This protects the access in the last line: only if `text` is not `null` is the length read.',
        'The single `&` always evaluates both sides.',
      ],
    },
    {
      title: 'Order, bits and traps',
      level: 'advanced',
      language: 'java',
      filename: 'Traps.java',
      code: `public class Traps {
    static final int READ = 1, WRITE = 2, DELETE = 4;

    public static void main(String[] args) {
        System.out.println(true || false && false);       // && binds more strongly
        System.out.println((true || false) && false);

        int x = 5;
        x = x++;                                           // the old value is assigned again
        System.out.println(x);

        System.out.println(-7 / 2 + " " + -7 % 2 + " " + Math.floorMod(-7, 2));

        int rights = READ | WRITE;                         // set bits
        System.out.println("may write: " + ((rights & WRITE) != 0));
        System.out.println("may delete: " + ((rights & DELETE) != 0));
        rights &= ~WRITE;                                  // remove a bit
        System.out.println("rights: " + rights + " " + Integer.toBinaryString(READ | DELETE));

        System.out.println(1 << 10);                       // 2 to the power of 10
        System.out.println(-8 >> 1);
        System.out.println(-8 >>> 28);
        System.out.println("sum: " + 1 + 2);
    }
}`,
      output: `true
false
5
-3 -1 1
may write: true
may delete: false
rights: 1 101
1024
-4
15
sum: 12`,
      runnable: true,
      steps: [
        '`x = x++` changes nothing. Such expressions should be avoided.',
        'The remainder has the sign of the left number. For positions in a circle, use `Math.floorMod`.',
        'With bits, several yes/no values can be stored in one number. Today, an `EnumSet` is usually clearer.',
        '`>>` keeps the sign, `>>>` fills with zeros.',
        'In the last line, texts are joined. `"sum: " + (1 + 2)` gives 3.',
      ],
    },
  ],
  lineByLine: [
    { code: 'a % b', note: 'Remainder of the division.' },
    { code: 'i++ / ++i', note: 'Old value or new value.' },
    { code: 'a && b', note: 'Evaluates `b` only if `a` is true.' },
    { code: 'condition ? x : y', note: 'Short choice between two values.' },
  ],
  realWorld: [
    'Discounts, taxes and totals.',
    'Checks such as "signed in and permitted".',
    'Rights as bits in operating systems and file formats.',
  ],
  mistakes: [
    { mistake: '`=` instead of `==` in a condition.', fix: 'For `boolean`, this compiles and assigns. Write only `if (ready)`.' },
    { mistake: 'Several `++` in one expression.', fix: 'Hard to understand. Own line.' },
    { mistake: '`a < b < c`.', fix: 'Not permitted in Java. Write `a < b && b < c`.' },
    { mistake: 'Trusting in the priority.', fix: 'Set brackets if it is not obvious.' },
  ],
  bestPractices: [
    'Use brackets for clarity.',
    'Put the cheap check first in `&&`.',
    'Use `x += 1` or `x++` on its own line.',
    'Nested conditional operators are unreadable. Use `if`.',
    'Give complicated conditions a name.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between i++ and ++i?', answer: 'Both increase `i` by 1. `i++` delivers the old value, `++i` the new one. If the instruction stands alone, there is no difference.' },
    { level: 'beginner', question: 'What does the operator % do?', answer: 'It delivers the remainder of a whole division, for example `17 % 5` is 2. It is used to check for even numbers, to extract digits, or to count in a circle.' },
    { level: 'intermediate', question: 'What is the difference between && and &?', answer: '`&&` evaluates the right side only if the left one is true. `&` always evaluates both sides. `&&` is usual for conditions, because it protects, for example, against `null`. With whole numbers, `&` links the individual bits.' },
    { level: 'intermediate', question: 'What is the result of 10 + 2 * 3 - 4 / 2, and why?', answer: '14. Multiplication and division come first: `2 * 3` is 6 and `4 / 2` is 2. Then from left to right: `10 + 6 - 2`. With brackets, the order can be changed.' },
    { level: 'advanced', question: 'Why is the value of x unchanged after x = x++?', answer: 'First the old value of `x` is remembered as the result of the expression, then `x` is increased, and finally the remembered old value is assigned. The increase is thus overwritten. Java defines this order exactly, unlike C, where it would be undefined. Nevertheless, such code should not be written, as it says the opposite of what is probably meant.' },
    { level: 'scenario', question: 'A discount is given to everybody, although it should only be for members with at least 100 euros or a voucher. The condition is: member && total >= 100 || voucher. What is the problem?', answer: '`&&` binds more strongly than `||`, so it means: (member and 100 euros) or voucher. Anyone with a voucher gets the discount, even non-members. If the membership should always apply, brackets are necessary: `member && (total >= 100 || voucher)`. Clarify the rule with the department, since the sentence is ambiguous in natural language. Give the parts names and write a test for all eight combinations.' },
    { level: 'production', question: 'In the logs, you find rare NullPointerExceptions in the line if (user.isActive() & user.getAddress() != null && ...). Explain what you check and change.', answer: 'A single `&` evaluates both sides, but that is not the only danger: `user` itself could be `null`, which is not checked at all. Since the message has contained the exact place since Java 14 ("because user is null"), read it first. Then order the conditions from left to right: first `user != null`, then the rest with `&&`. More important is the question of why `user` can be missing, for example because of a deleted account. Solve it at the source, so that not every place must check. Activate a rule of static analysis for single `&` in conditions, and write a test with a missing user.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Calculating change', task: 'Calculate from an amount paid and a price how many 10, 5 and 1 euro notes and coins are returned.', expected: '37 becomes 3, 1 and 2.' },
    { level: 'intermediate', title: 'Leap year condition', task: 'Write the condition for a leap year in one expression.', expected: '2000 and 2024 are leap years, 1900 and 2023 are not.' },
    { level: 'advanced', title: 'Predicting', task: 'Predict the output of ten expressions with `++`, `&&` and brackets, and check it.', expected: 'You explain every deviation.' },
  ],
  quiz: [
    { question: 'What is 2 + 3 * 4?', options: ['20', '14', '24', '9'], answer: 1, explanation: 'Multiplication comes first.' },
    { question: 'When is b evaluated in a || b?', options: ['Always', 'If a is true', 'If a is false', 'Never'], answer: 2, explanation: 'If `a` is true, the result is certain.' },
    { question: 'What does int a = 5; int b = a++; give for b?', options: ['5', '6', '4', 'An error'], answer: 0, explanation: 'The old value is delivered.' },
  ],
  diagrams: [],
};
