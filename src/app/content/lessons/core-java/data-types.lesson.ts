import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'data-types',
  title: 'Data Types',
  level: 'beginner',
  minutes: 20,
  summary: 'The eight primitive types with their ranges, literals, default values, and the difference from reference types.',

  definition: [
    'Primitive types store the value directly: `byte`, `short`, `int`, `long`, `float`, `double`, `char`, `boolean`.',
    'Reference types, such as `String`, arrays and all classes, store a reference to an object.',
  ],
  why: [
    'The type determines the range of values, the accuracy and the memory required. A wrong choice leads to overflow or rounding errors.',
  ],
  internals: [
    'Whole numbers: `byte` (8 bits, -128 to 127), `short` (16), `int` (32, about ±2.1 billion), `long` (64).',
    'Decimals: `float` (32 bits, about 7 digits), `double` (64 bits, about 15 digits).',
    '`char` is a 16-bit character in UTF-16. Emojis need two. `boolean` knows `true` and `false`.',
    'Literals: `10` is an `int`, `10L` a `long`, `1.5` a `double`, `1.5f` a `float`, `\'A\'` a `char`, `"A"` a `String`. `1_000_000` is easier to read.',
    'If the range is exceeded, the number overflows silently and starts again at the other end.',
    '`double` cannot represent 0.1 exactly. For money, use `BigDecimal` or whole cents.',
    'For each primitive type there is a wrapper class (`Integer`, `Double` ...), which is needed in collections and can be `null`.',
  ],
  syntax: [
    {
      title: 'Types and literals',
      level: 'beginner',
      language: 'java',
      code: `byte small = 100;
int number = 2_000_000;
long population = 8_100_000_000L;         // without L: "integer number too large"
double weight = 72.5;
float ratio = 0.5f;
char grade = 'A';
boolean active = true;
String name = "Asha";                     // reference type
int hex = 0xFF, binary = 0b1010;          // 255 and 10`,
    },
  ],
  examples: [
    {
      title: 'Ranges and overflow',
      level: 'beginner',
      language: 'java',
      filename: 'Ranges.java',
      code: `public class Ranges {
    public static void main(String[] args) {
        System.out.println("int:  " + Integer.MIN_VALUE + " to " + Integer.MAX_VALUE);
        System.out.println("long: up to " + Long.MAX_VALUE);

        int max = Integer.MAX_VALUE;
        System.out.println("max + 1 = " + (max + 1));
        System.out.println("as long = " + (max + 1L));
        System.out.println("byte 127 + 1 = " + (byte) (127 + 1));
    }
}`,
      output: `int:  -2147483648 to 2147483647
long: up to 9223372036854775807
max + 1 = -2147483648
as long = 2147483648
byte 127 + 1 = -128`,
      runnable: true,
      steps: [
        'If the maximum is exceeded, the counting continues at the minimum. There is no error message.',
        'With `1L`, the calculation is done in `long`, and the result fits.',
        '`Math.addExact(max, 1)` would throw an exception instead of calculating wrongly.',
      ],
    },
    {
      title: 'Decimals and money',
      level: 'intermediate',
      language: 'java',
      filename: 'Money.java',
      code: `import java.math.BigDecimal;
import java.math.RoundingMode;

public class Money {
    public static void main(String[] args) {
        System.out.println(0.1 + 0.2);
        System.out.println(0.1 + 0.2 == 0.3);

        BigDecimal a = new BigDecimal("0.1");            // from a text, not from a double
        BigDecimal b = new BigDecimal("0.2");
        System.out.println(a.add(b));
        System.out.println(a.add(b).compareTo(new BigDecimal("0.3")) == 0);

        BigDecimal net = new BigDecimal("19.99");
        BigDecimal tax = net.multiply(new BigDecimal("0.19")).setScale(2, RoundingMode.HALF_UP);
        System.out.println("tax " + tax + ", total " + net.add(tax));
        System.out.println(new BigDecimal("1.0").equals(new BigDecimal("1.00")));
    }
}`,
      output: `0.30000000000000004
false
0.3
true
tax 3.80, total 23.79
false`,
      runnable: true,
      steps: [
        'Binary decimals cannot represent 0.1 exactly. Small deviations add up.',
        '`BigDecimal` calculates exactly in the decimal system. It must be created from a text.',
        '`equals` also compares the number of decimal places. Use `compareTo` for the value.',
      ],
    },
    {
      title: 'Primitive and wrapper',
      level: 'advanced',
      language: 'java',
      filename: 'Wrappers.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class Wrappers {
    public static void main(String[] args) {
        Integer a = 127, b = 127;
        Integer c = 1000, d = 1000;
        System.out.println((a == b) + " " + (c == d) + " " + c.equals(d));      // == compares references

        List<Integer> numbers = new ArrayList<>(List.of(10, 20, 30));
        numbers.remove(1);                        // position 1
        numbers.remove(Integer.valueOf(10));      // value 10
        System.out.println(numbers);

        Integer unknown = null;
        try {
            int value = unknown;                  // automatic unpacking of null
            System.out.println(value);
        } catch (NullPointerException e) {
            System.out.println("null cannot be unpacked");
        }

        char letter = 'A';
        System.out.println((char) (letter + 1) + " " + (int) letter + " " + Character.isLetter(letter));
        System.out.println("😀".length() + " " + "😀".codePointCount(0, 2));
    }
}`,
      output: `true false true
[30]
null cannot be unpacked
B 65 true
2 1`,
      runnable: true,
      steps: [
        '`Integer` objects from -128 to 127 are reused, therefore `==` seems to work for small numbers. Always use `equals`.',
        'With `remove(1)` the position is meant, with `Integer.valueOf(10)` the value.',
        'A `char` is internally a number. \'A\' is 65.',
        'An emoji consists of two `char` values but is one character (code point).',
      ],
    },
  ],
  lineByLine: [
    { code: 'int', note: 'Standard type for whole numbers.' },
    { code: 'long population = 8_100_000_000L', note: 'Large whole number with `L`.' },
    { code: 'double', note: 'Standard type for decimals.' },
    { code: 'BigDecimal("19.99")', note: 'Exact amount of money.' },
  ],
  realWorld: [
    'Amounts in `BigDecimal` or in cents as `long`.',
    'Ids from databases as `long`.',
    'Measured values and calculations as `double`.',
  ],
  mistakes: [
    { mistake: '`int` for large totals or milliseconds.', fix: 'Overflow. Use `long`.' },
    { mistake: '`double` for money.', fix: 'Rounding errors. Use `BigDecimal`.' },
    { mistake: '`new BigDecimal(0.1)`.', fix: 'Takes over the inaccurate value. Pass a text.' },
    { mistake: 'Comparing `Integer` with `==`.', fix: 'Works only for small values. Use `equals`.' },
  ],
  bestPractices: [
    'Use `int`, `double` and `boolean` as standard types, and deviate only for a reason.',
    'Use `long` for times, ids and totals.',
    'Prefer primitive types to wrappers if `null` is not needed.',
    'Use `Math.addExact` where an overflow would be dangerous.',
    'Test values at the limits.',
  ],
  interview: [
    { level: 'beginner', question: 'Which primitive data types does Java have?', answer: 'Eight: `byte`, `short`, `int` and `long` for whole numbers, `float` and `double` for decimals, `char` for a character and `boolean` for true or false. All others are reference types.' },
    { level: 'beginner', question: 'What is the difference between a primitive type and a reference type?', answer: 'A primitive variable contains the value itself. A variable of a reference type contains a reference to an object and can be `null`. When assigning, the value is copied in the first case, the reference in the second, so both variables then point to the same object.' },
    { level: 'intermediate', question: 'Why should you not use double for amounts of money?', answer: 'Values such as 0.1 cannot be represented exactly in binary. Small deviations arise, which become noticeable when adding many amounts or comparing. Use `BigDecimal`, created from texts, with a defined rounding, or whole cents in `long`.' },
    { level: 'intermediate', question: 'What happens if an int exceeds its maximum?', answer: 'It overflows: the calculation continues at the smallest value, without an exception. `Integer.MAX_VALUE + 1` is -2147483648. Use `long` or `Math.addExact`, which throws an `ArithmeticException`.' },
    { level: 'advanced', question: 'Why does Integer a = 127, b = 127; a == b deliver true but false with 1000?', answer: 'When converting automatically, the compiler calls `Integer.valueOf`. It keeps objects for -128 to 127 in a cache and returns the same one each time. For larger values, new objects usually arise. `==` compares references, so the result depends on the cache. The upper limit can even be changed by a JVM option. Therefore compare wrappers with `equals` or unpack them first. Such errors are treacherous since tests with small numbers pass.' },
    { level: 'scenario', question: 'In an online game, the number of points of the best player is suddenly negative. Where do you look?', answer: 'At an overflow: the points are stored as `int` and have exceeded 2,147,483,647. Check the calculation, the database column and the interface, since all must be changed to `long` or `BIGINT`. If it is calculated as `int * int` and only then assigned to a `long`, the overflow has already happened. Correct the data of the player from the history. Add a test with values just below the limit and use `Math.addExact` for changes to the score, so that an error becomes visible instead of wrong data.' },
    { level: 'production', question: 'In billing, the total of the individual invoices differs from the total in the accounts by a few cents each month. How do you proceed?', answer: 'Suspect `double` or a different order of rounding: if each item is rounded and added up, the result differs from adding up and then rounding. First clarify the rule with accounting, as it is usually prescribed. Then look for all places with `double` and `float`, including the interfaces and the database, where `DECIMAL` must be used. Convert to `BigDecimal` with an explicit rounding mode, best in a class of your own such as `Money`, which contains amount and currency. Compare old and new results with real data of the last months, and explain every difference. Correct past invoices according to the instructions of accounting.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Choosing types', task: 'Choose a suitable type for ten values, such as age, population of the world, price and initial letter.', expected: 'Every choice is justified.' },
    { level: 'intermediate', title: 'Overflow', task: 'Calculate the factorial of 20 and 21 with `long` and explain the result.', expected: 'You recognise the overflow at 21 and solve it with `BigInteger`.' },
    { level: 'advanced', title: 'Money class', task: 'Write a class `Money` with amount and currency, adding and multiplying.', expected: 'Different currencies cannot be added, and no calculation uses `double`.' },
  ],
  quiz: [
    { question: 'Which type fits the population of the world?', options: ['int', 'short', 'long', 'char'], answer: 2, explanation: 'It exceeds about 2.1 billion.' },
    { question: 'What type does the literal 1.5 have?', options: ['float', 'double', 'int', 'BigDecimal'], answer: 1, explanation: '`1.5f` would be a `float`.' },
    { question: 'How do you compare two Integer objects by value?', options: ['With ==', 'With =', 'With equals', 'With compare only'], answer: 2, explanation: '`==` compares references.' },
  ],
  diagrams: [],
};
