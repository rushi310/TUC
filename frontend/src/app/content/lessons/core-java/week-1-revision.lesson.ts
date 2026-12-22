import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'week-1-revision',
  title: 'Week 1 Revision',
  level: 'beginner',
  minutes: 30,
  summary: 'Repeating the first week: the first program from memory, typical mistakes, and small exercises on variables, types and conversions.',

  definition: [
    'This lesson contains no new material. It checks whether the basics are in place: structure of a program, compiling, variables, data types and casting.',
  ],
  why: [
    'Whoever can write the first program without looking it up has more attention left for new things.',
  ],
  internals: [
    'Ten points to know: JDK contains `javac`; `.class` contains bytecode; the file is named like the public class; `main` is `public static void`; every instruction ends with `;`; local variables need a value; `int / int` is whole; `(int)` cuts off; `double` is inexact; texts are compared with `equals`.',
    'Method: first solve the task on paper, then type it, then run it. Predict the output before each start.',
    'If something goes wrong: read the first error message, look at the line and the one above it, change one thing at a time.',
  ],
  syntax: [
    {
      title: 'Everything at a glance',
      level: 'beginner',
      language: 'java',
      code: `public class Summary {
    static int instances;                     // static, default value 0
    String name = "Asha";                     // instance variable

    public static void main(String[] args) {
        int age = 25;                         // local
        double half = age / 2.0;              // 12.5
        int cut = (int) half;                 // 12
        boolean adult = age >= 18;
        System.out.println(age + " " + half + " " + cut + " " + adult);
    }
}`,
    },
  ],
  examples: [
    {
      title: 'From memory',
      level: 'beginner',
      language: 'java',
      filename: 'AboutMe.java',
      code: `public class AboutMe {
    public static void main(String[] args) {
        String name = "Asha";
        int birthYear = 2001;
        int currentYear = 2026;
        double height = 1.68;
        boolean likesJava = true;

        System.out.println("Name: " + name);
        System.out.println("Age at the end of the year: " + (currentYear - birthYear));
        System.out.println("Height in cm: " + Math.round(height * 100));
        System.out.println("Likes Java: " + likesJava);
    }
}`,
      output: `Name: Asha
Age at the end of the year: 25
Height in cm: 168
Likes Java: true`,
      runnable: true,
      steps: [
        'Write this program without help. If you get stuck, read only the missing place.',
        '`height * 100` is a `double` and can be slightly inexact. `Math.round` solves this.',
        'Without the brackets around the subtraction, it would not compile, since a text cannot be subtracted from.',
      ],
    },
    {
      title: 'Five small tasks',
      level: 'intermediate',
      language: 'java',
      filename: 'Exercises.java',
      code: `import java.util.Locale;

public class Exercises {
    public static void main(String[] args) {
        // 1) Area of a circle
        double radius = 2.5;
        System.out.printf(Locale.ROOT, "area %.2f%n", Math.PI * radius * radius);

        // 2) Celsius to Fahrenheit
        int celsius = 25;
        System.out.println("fahrenheit " + (celsius * 9 / 5.0 + 32));

        // 3) Seconds to hours, minutes, seconds
        int seconds = 7_384;
        System.out.println(seconds / 3600 + " h " + seconds % 3600 / 60 + " min " + seconds % 60 + " s");

        // 4) Swap two values
        int a = 3, b = 8;
        int temp = a;
        a = b;
        b = temp;
        System.out.println("a " + a + ", b " + b);

        // 5) Last digit and number without the last digit
        int number = 1234;
        System.out.println(number % 10 + " and " + number / 10);
    }
}`,
      output: `area 19.63
fahrenheit 77.0
2 h 3 min 4 s
a 8, b 3
4 and 123`,
      runnable: true,
      steps: [
        'In 2, `5.0` ensures a calculation with decimals.',
        '`%` and `/` together divide numbers into parts. You will need this for many number programs.',
        'To swap, a third variable is necessary, since otherwise a value would be lost.',
      ],
    },
    {
      title: 'Finding mistakes',
      level: 'advanced',
      language: 'java',
      filename: 'Repaired.java',
      code: `public class Repaired {
    public static void main(String[] args) {
        // Original with six errors:
        //   string name = "Ben"              String with a capital letter, semicolon missing
        //   int price = 9.99;                a decimal does not fit into int
        //   int total;  total = total + 1;   total has no value yet
        //   double avg = (3 + 4) / 2;        whole division: 3.0
        //   if (name == "Ben") ...           compares references
        //   float f = 1.5;                   f is missing: 1.5f
        String name = "Ben";
        double price = 9.99;
        int total = 0;
        total = total + 1;
        double avg = (3 + 4) / 2.0;
        boolean same = name.equals("Ben");
        float f = 1.5f;
        System.out.println(name + " " + price + " " + total + " " + avg + " " + same + " " + f);
    }
}`,
      output: `Ben 9.99 1 3.5 true 1.5`,
      runnable: true,
      steps: [
        'Four of the errors are reported by the compiler, two (average and `==`) are not. These are the more dangerous ones.',
        'Cover the corrected version and find the mistakes yourself first.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Math.round(x)', note: 'Rounds to a whole number.' },
    { code: 'number % 10', note: 'Last digit.' },
    { code: 'number / 10', note: 'Number without the last digit.' },
    { code: 'name.equals("Ben")', note: 'Compares texts by content.' },
  ],
  realWorld: [
    'Interviews for beginners often contain exactly such small tasks.',
    'Dividing seconds into hours and minutes is needed in every media player.',
    'Finding mistakes in foreign code is everyday work.',
  ],
  mistakes: [
    { mistake: 'Only reading the solutions.', fix: 'Write them yourself. Reading feels easier than doing it.' },
    { mistake: 'Skipping the prediction.', fix: 'You learn the most where your prediction was wrong.' },
    { mistake: 'Going on although `main` still has to be looked up.', fix: 'Repeat it for two days in a row.' },
    { mistake: 'Changing several things at once when looking for errors.', fix: 'You will not know what helped.' },
  ],
  bestPractices: [
    'Repeat for ten minutes every day.',
    'Explain each line aloud.',
    'Collect your own mistakes in a list.',
    'Vary every task once.',
    'Use the debugger from the beginning.',
  ],
  interview: [
    { level: 'beginner', question: 'Write the structure of a minimal Java program from memory and explain each word.', answer: '`public class Main { public static void main(String[] args) { } }`. `public`: accessible from everywhere, `class Main`: class with the name of the file, `static`: callable without an object, `void`: no return value, `main`: fixed name of the starting point, `String[] args`: arguments from the command line.' },
    { level: 'beginner', question: 'Which tool turns a .java file into a .class file?', answer: 'The compiler `javac` from the JDK. It checks the source code for errors in spelling and types and creates bytecode, which is then executed with `java`.' },
    { level: 'intermediate', question: 'How do you get the last digit of a whole number?', answer: 'With the remainder of the division by 10: `number % 10`. For 1234, this is 4. With `number / 10`, you remove it. For negative numbers the remainder is negative, so use `Math.abs` first if necessary.' },
    { level: 'intermediate', question: 'Which of these errors does the compiler find: missing semicolon, division by 0, wrong type, wrong formula?', answer: 'It finds the missing semicolon and the wrong type. The division by 0 becomes noticeable only when running, as an `ArithmeticException` with whole numbers. Nobody reports the wrong formula: the program delivers a wrong result. Only tests with known results help.' },
    { level: 'advanced', question: 'Why is the output of System.out.println(1 + 2 + "a" + 1 + 2) equal to "3a12"?', answer: 'The expression is evaluated from left to right. `1 + 2` are two numbers and give 3. As soon as a text is involved, `+` joins texts: `"3a"`, then `"3a1"` and `"3a12"`. If you want the sum at the end, you need brackets: `"a" + (1 + 2)`. It is the same operator with two meanings, which is decided by the types of the operands.' },
    { level: 'scenario', question: 'You have ten minutes before an interview to repeat the basics. What do you concentrate on?', answer: 'On what is most often asked and easily confused: JDK, JRE and JVM in one sentence each, primitive and reference types, `==` and `equals`, whole division and casting, local, instance and static variables. I say the answers aloud in two or three sentences and write `main` once by hand. I do not read new topics any more. For each term I prepare a small example, since examples are remembered.' },
    { level: 'production', question: 'A trainee delivers a program that calculates correctly in their test but wrong amounts with real data. How do you support them?', answer: 'First look together at which inputs the test used: probably whole numbers that divide evenly. Let them find an input themselves with which it fails, and follow the values with the debugger. Typical causes at this stage are whole division, `double` for money or an overflow. Let them explain the cause in their own words and write a test for it. Then agree on a habit: before each delivery, try zero, negative, very large and crooked values. Praise what is right, and check in the next task whether the habit has been adopted.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First program', task: 'Write a program without any aids that introduces yourself in five lines.', expected: 'It compiles on the first or second attempt.' },
    { level: 'intermediate', title: 'Ten questions', task: 'Write ten multiple-choice questions on this week and let someone else answer them.', expected: 'You can explain why each wrong answer is wrong.' },
    { level: 'advanced', title: 'Five exercises', task: 'Solve: simple interest, area of a triangle, total and average of three numbers, days to weeks and days, digit sum of a three-digit number.', expected: 'Each result matches your calculation by hand.' },
  ],
  quiz: [
    { question: 'What does System.out.println(5 + 5 + "5") output?', options: ['555', '15', '105', '5 + 5 + 5'], answer: 2, explanation: 'First 5 + 5 is calculated, then the text is attached.' },
    { question: 'Which line compiles?', options: ['int x = 3.5;', 'float f = 3.5;', 'double d = 3;', 'char c = "a";'], answer: 2, explanation: 'From `int` to `double` is an automatic conversion.' },
    { question: 'Which error is not found by the compiler?', options: ['A missing bracket', 'An unknown variable', 'A wrong type', 'A wrong formula'], answer: 3, explanation: 'Only checking the result helps here.' },
  ],
  diagrams: [],
};
