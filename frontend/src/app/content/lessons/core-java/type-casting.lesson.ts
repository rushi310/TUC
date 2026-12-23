import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'type-casting',
  title: 'Type Casting',
  level: 'beginner',
  minutes: 15,
  summary: 'Converting between types: automatic widening, explicit narrowing, integer division, and converting texts to numbers.',

  definition: [
    'Casting means converting a value to another type.',
    'Widening (small to large) happens automatically. Narrowing (large to small) must be written: `(int) 3.9`.',
  ],
  why: [
    'Values come as text from forms, as `double` from calculations or as `long` from databases and must be combined.',
  ],
  internals: [
    'Automatic order: `byte` → `short` → `int` → `long` → `float` → `double`, as well as `char` → `int`.',
    'When narrowing, decimal places are cut off, not rounded, and bits that do not fit are dropped.',
    'If two types meet in a calculation, the smaller is widened. `byte`, `short` and `char` always become at least `int`.',
    '`int / int` is an `int`: `7 / 2` is 3.',
    '`x += 1.5` contains a hidden cast. `x = x + 1.5` with `int x` does not compile.',
    'Text to number: `Integer.parseInt("42")`. If it does not work, a `NumberFormatException` follows.',
    '`boolean` cannot be converted to a number.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `int i = 10;
double d = i;                           // automatic: 10.0
int n = (int) 3.99;                     // 3, cut off
long rounded = Math.round(3.5);         // 4
int fromText = Integer.parseInt("42");
String text = String.valueOf(42);
int checked = Math.toIntExact(42L);     // exception instead of a wrong value`,
    },
  ],
  examples: [
    {
      title: 'Widening and narrowing',
      level: 'beginner',
      language: 'java',
      filename: 'Casting.java',
      code: `public class Casting {
    public static void main(String[] args) {
        int whole = 7;
        double wide = whole;
        System.out.println(wide);

        double price = 19.99;
        System.out.println((int) price);
        System.out.println((int) -19.99);
        System.out.println(Math.round(price));

        long big = 3_000_000_000L;
        System.out.println((int) big);
        System.out.println((byte) 200);
    }
}`,
      output: `7.0
19
-19
20
-1294967296
-56`,
      runnable: true,
      steps: [
        '`(int)` cuts off the decimal places, towards zero for negative numbers too.',
        'If the value does not fit, the result is simply a different number. The compiler only warns by requiring the cast.',
      ],
    },
    {
      title: 'Integer division',
      level: 'intermediate',
      language: 'java',
      filename: 'Division.java',
      code: `public class Division {
    public static void main(String[] args) {
        int correct = 7;
        int total = 8;
        System.out.println(correct / total * 100);              // 0 * 100
        System.out.println(correct * 100 / total);              // whole percent
        System.out.println((double) correct / total * 100);     // exact
        System.out.println((double) (correct / total) * 100);   // too late: already 0

        System.out.println(17 / 5 + " remainder " + 17 % 5);
        System.out.println(5 / 2.0);
        System.out.println('A' + 1);
        System.out.println((char) ('A' + 1));
    }
}`,
      output: `0
87
87.5
0.0
3 remainder 2
2.5
66
B`,
      runnable: true,
      steps: [
        'With two whole numbers, the result is a whole number, even if it is assigned to a `double` afterwards.',
        'The cast must take place before the division. It is enough to convert one of the two values.',
        '`%` delivers the remainder.',
      ],
    },
    {
      title: 'Converting texts safely',
      level: 'advanced',
      language: 'java',
      filename: 'Parsing.java',
      code: `import java.util.OptionalInt;

public class Parsing {
    static OptionalInt parse(String text) {
        if (text == null) return OptionalInt.empty();
        try {
            return OptionalInt.of(Integer.parseInt(text.strip()));
        } catch (NumberFormatException e) {
            return OptionalInt.empty();
        }
    }

    public static void main(String[] args) {
        for (String input : new String[] {"42", " 7 ", "3.5", "", "99999999999", "0x1F", null}) {
            OptionalInt result = parse(input);
            System.out.println("\\"" + input + "\\" -> " + (result.isPresent() ? result.getAsInt() : "not a whole number"));
        }

        short s = 10;
        s += 5;                         // hidden cast: s = (short) (s + 5)
        // s = s + 5;                   does not compile: int cannot be converted to short
        System.out.println(s);
        int x = 10;
        x *= 1.5;
        System.out.println(x);
        System.out.println((float) 16_777_217 == 16_777_216f);      // float loses accuracy with large whole numbers
    }
}`,
      output: `"42" -> 42
" 7 " -> 7
"3.5" -> not a whole number
"" -> not a whole number
"99999999999" -> not a whole number
"0x1F" -> not a whole number
"null" -> not a whole number
15
15
true`,
      runnable: true,
      steps: [
        'Entries from users must always be expected to be wrong.',
        'Numbers that are too large are rejected by `parseInt` as well.',
        '`+=` converts silently. This is convenient, but hides losses.',
        'Also when widening from `int` to `float`, accuracy can be lost, although no cast is required.',
      ],
    },
  ],
  lineByLine: [
    { code: '(int) 3.99', note: 'Cuts off to 3.' },
    { code: '(double) a / b', note: 'Converts before dividing.' },
    { code: 'Integer.parseInt(text)', note: 'Text to number, with an exception for wrong input.' },
    { code: 'Math.toIntExact(x)', note: 'Converts only if the value fits.' },
  ],
  realWorld: [
    'Percentages and averages from whole numbers.',
    'Reading form fields, files and parameters.',
    'Connecting libraries that use different number types.',
  ],
  mistakes: [
    { mistake: '`(double) (a / b)`.', fix: 'Converted too late. Write `(double) a / b`.' },
    { mistake: 'Expecting that `(int)` rounds.', fix: 'It cuts off. Use `Math.round`.' },
    { mistake: '`Integer.parseInt` without handling errors.', fix: 'The program ends with an exception. Catch it.' },
    { mistake: 'Narrowing without checking the range.', fix: 'Wrong values without a message. Use `Math.toIntExact`.' },
  ],
  bestPractices: [
    'Avoid narrowing by choosing the right type from the start.',
    'Convert texts at the edge of the program.',
    'Write down the rounding rule.',
    'Test averages with numbers that do not divide evenly.',
    'Read every cast as a warning sign.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between implicit and explicit casting?', answer: 'Implicit casting happens automatically when converting to a larger type, such as `int` to `double`. Explicit casting is necessary when going to a smaller type, because something could be lost: `(int) 3.9`.' },
    { level: 'beginner', question: 'What is the result of 7 / 2 in Java, and how do you get 3.5?', answer: '`7 / 2` is 3, since both are whole numbers. For 3.5, at least one value must be a decimal: `7 / 2.0` or `(double) 7 / 2`.' },
    { level: 'intermediate', question: 'How do you convert a text to a number, and what can happen?', answer: 'With `Integer.parseInt(text)` or `Double.parseDouble(text)`. If the text does not represent a valid number, is empty or too large, a `NumberFormatException` is thrown, which must be handled for user input.' },
    { level: 'intermediate', question: 'Why does short s = 10; s = s + 5; not compile, but s += 5 does?', answer: 'In calculations, `short` is widened to `int`, so the result is an `int`, which cannot be assigned to a `short` without a cast. The combined operator contains the cast: `s += 5` means `s = (short) (s + 5)`. A value that is too large would be cut off without a message.' },
    { level: 'advanced', question: 'Where can accuracy be lost even with automatic widening?', answer: 'From `int` to `float` and from `long` to `float` or `double`. A `float` has 24 significant bits, so whole numbers above 16,777,216 cannot all be represented. With `double`, it is 53 bits, which is not enough for large `long` values such as ids. The compiler does not report this. Such errors occur when ids are passed through JSON to JavaScript, which only knows `double`. Transfer them as text.' },
    { level: 'scenario', question: 'A pie chart shows 0 % for all shares, although the numbers are correct. The code is "double share = count / total * 100". Explain and correct it.', answer: '`count` and `total` are `int`. `count / total` is calculated first and is 0 for every share below 100 %. Only afterwards is it converted to `double`. Correct: `100.0 * count / total`, since the calculation then starts with a `double`. Also consider `total == 0`, which leads to `NaN` with decimals. For display, round to one place and consider that the rounded shares do not always add up to exactly 100.' },
    { level: 'production', question: 'A sensor delivers values as long. A service converts them with (int) and has been delivering implausible temperatures for a week. How do you investigate, and what do you change?', answer: 'Presumably the values have exceeded the range of `int`, for example because the sensor switched to micro-units after an update. Compare raw data with the result at the time the error began. Correct the type in the entire chain, or use `Math.toIntExact`, which throws an exception instead of silently falsifying. Calculate the wrong values again if the raw data still exist, and inform the users of the data. In addition, check plausibility at the entrance, such as -50 to 100 degrees, with an alarm. Switch on the compiler warnings and static analysis for narrowing casts, and state the unit in the names.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Percentage', task: 'Calculate the percentage of correct answers from two whole numbers with one decimal place.', expected: '7 out of 8 gives 87.5.' },
    { level: 'intermediate', title: 'Change', task: 'Divide an amount in cents into euros and cents with `/` and `%`.', expected: '1250 becomes 12 euros and 50 cents.' },
    { level: 'advanced', title: 'Safe input', task: 'Write a method that converts a text to a number in a range and explains the reason if it is not possible.', expected: 'Empty, not a number, too small and too large are distinguished.' },
  ],
  quiz: [
    { question: 'What is (int) 3.99?', options: ['4', '3', '3.99', 'An error'], answer: 1, explanation: 'Decimal places are cut off.' },
    { question: 'What is the result of 1 / 2 * 100?', options: ['50', '50.0', '0', '0.5'], answer: 2, explanation: '`1 / 2` is integer division and gives 0, and 0 * 100 is still 0.' },
    { question: 'Which conversion needs no cast?', options: ['double to int', 'long to int', 'int to double', 'int to byte'], answer: 2, explanation: 'int to double is a widening conversion, which loses no range, so Java converts it implicitly.' },
  ],
  diagrams: [],
};
