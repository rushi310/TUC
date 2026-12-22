import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'mini-project-calculator',
  title: 'Mini Project: Calculator and Number Utility',
  level: 'beginner',
  minutes: 60,
  summary: 'A menu-driven console program that combines everything from month 1: Scanner, checking entries, switch, loops and reusable methods.',

  definition: [
    'The project consists of a menu, a calculator and number functions such as prime check and factorial.',
    '`Scanner` reads entries from the keyboard: `new Scanner(System.in)`.',
  ],
  why: [
    'Individual topics become a program only when they are combined. The division into methods is what matters most.',
  ],
  internals: [
    'Process: show the menu, read the choice, execute, repeat until the user ends it.',
    '`scanner.nextInt()` leaves the line break behind, and a following `nextLine()` reads an empty line. Therefore always read whole lines and convert them.',
    'Entries are always checked: not a number, division by 0, unknown choice.',
    'Separate: calculating (without input and output), entering and menu. So the calculation can be tested.',
    'The methods receive the `Scanner` as a parameter. In tests, it can read from a text: `new Scanner("1\\n5\\n")`.',
    '`System.in` is open once and should not be closed in the middle of the program.',
  ],
  syntax: [
    {
      title: 'Reading safely',
      level: 'beginner',
      language: 'java',
      code: `static int readInt(Scanner in, String prompt) {
    while (true) {
        System.out.print(prompt);
        String line = in.nextLine().strip();
        try {
            return Integer.parseInt(line);
        } catch (NumberFormatException e) {
            System.out.println("Please enter a whole number.");
        }
    }
}`,
    },
  ],
  examples: [
    {
      title: 'Step 1: the calculation',
      level: 'beginner',
      language: 'java',
      filename: 'Calculation.java',
      code: `public class Calculation {
    static double calculate(double a, String operator, double b) {
        return switch (operator) {
            case "+" -> a + b;
            case "-" -> a - b;
            case "*" -> a * b;
            case "/" -> {
                if (b == 0) throw new IllegalArgumentException("division by 0 is not possible");
                yield a / b;
            }
            default -> throw new IllegalArgumentException("unknown operator: " + operator);
        };
    }

    public static void main(String[] args) {
        System.out.println(calculate(7, "/", 2));
        System.out.println(calculate(2.5, "*", 4));
        for (String operator : new String[] {"/", "%"}) {
            try {
                calculate(1, operator, 0);
            } catch (IllegalArgumentException e) {
                System.out.println(e.getMessage());
            }
        }
    }
}`,
      output: `3.5
10.0
division by 0 is not possible
unknown operator: %`,
      runnable: true,
      steps: [
        'The method knows neither keyboard nor screen.',
        'With `double`, dividing by 0 does not lead to an exception but to `Infinity`. Therefore it is checked explicitly.',
      ],
    },
    {
      title: 'Step 2: reading with checks',
      level: 'intermediate',
      language: 'java',
      filename: 'InputDemo.java',
      code: `import java.util.Scanner;

public class InputDemo {
    static int readInt(Scanner in, String prompt, int min, int max) {
        while (true) {
            System.out.print(prompt);
            String line = in.nextLine().strip();
            System.out.println(line);                       // only here: makes the simulated entry visible
            try {
                int value = Integer.parseInt(line);
                if (value >= min && value <= max) return value;
                System.out.println("  between " + min + " and " + max + ", please");
            } catch (NumberFormatException e) {
                System.out.println("  not a whole number");
            }
        }
    }

    public static void main(String[] args) {
        Scanner in = new Scanner("abc\\n99\\n7\\n");            // real program: new Scanner(System.in)
        int number = readInt(in, "Number from 1 to 10: ", 1, 10);
        System.out.println("accepted: " + number);
    }
}`,
      output: `Number from 1 to 10: abc
  not a whole number
Number from 1 to 10: 99
  between 1 and 10, please
Number from 1 to 10: 7
accepted: 7`,
      runnable: true,
      steps: [
        'The loop ends only with a valid entry.',
        'Whole lines are read, so nothing is left over for the next question.',
        'Because the source can be exchanged, the dialogue can be tested without a keyboard.',
      ],
    },
    {
      title: 'Step 3: the complete program',
      level: 'advanced',
      language: 'java',
      filename: 'CalculatorApp.java',
      code: `import java.util.Scanner;
import java.util.StringJoiner;

public class CalculatorApp {
    // Number functions
    static boolean isPrime(int n) { if (n < 2) return false; for (int d = 2; (long) d * d <= n; d++) if (n % d == 0) return false; return true; }
    static long factorial(int n) { if (n < 0 || n > 20) throw new IllegalArgumentException("only 0 to 20"); long r = 1; for (int i = 2; i <= n; i++) r *= i; return r; }
    static String table(int n) { StringJoiner row = new StringJoiner(" "); for (int i = 1; i <= 10; i++) row.add(String.valueOf(n * i)); return row.toString(); }

    // Input
    private final Scanner in;
    private final StringBuilder history = new StringBuilder();
    CalculatorApp(Scanner in) { this.in = in; }

    int readInt(String label) {
        while (in.hasNextLine()) {
            String line = in.nextLine().strip();
            try { return Integer.parseInt(line); } catch (NumberFormatException e) { System.out.println("'" + line + "' is not a whole number"); }
        }
        return 0;                                   // end of the input: like "quit"
    }

    // Menu
    void run() {
        while (true) {
            System.out.println("1 add | 2 prime | 3 factorial | 4 table | 5 history | 0 quit");
            int choice = readInt("choice");
            if (choice == 0) break;
            try {
                String result = switch (choice) {
                    case 1 -> { int a = readInt("a"), b = readInt("b"); yield a + " + " + b + " = " + Math.addExact(a, b); }
                    case 2 -> { int n = readInt("n"); yield n + (isPrime(n) ? " is prime" : " is not prime"); }
                    case 3 -> { int n = readInt("n"); yield n + "! = " + factorial(n); }
                    case 4 -> table(readInt("n"));
                    case 5 -> "history: " + history;
                    default -> "unknown choice " + choice;
                };
                System.out.println("> " + result);
                if (choice >= 1 && choice <= 4) history.append('[').append(result).append(']');
            } catch (IllegalArgumentException | ArithmeticException e) {
                System.out.println("> not possible: " + e.getMessage());
            }
        }
        System.out.println("goodbye");
    }

    public static void main(String[] args) {
        String entries = String.join("\\n", "1", "2", "x", "3", "2", "97", "3", "21", "4", "7", "9", "5", "0");
        new CalculatorApp(new Scanner(entries)).run();         // real program: new Scanner(System.in)
    }
}`,
      output: `1 add | 2 prime | 3 factorial | 4 table | 5 history | 0 quit
'x' is not a whole number
> 2 + 3 = 5
1 add | 2 prime | 3 factorial | 4 table | 5 history | 0 quit
> 97 is prime
1 add | 2 prime | 3 factorial | 4 table | 5 history | 0 quit
> not possible: only 0 to 20
1 add | 2 prime | 3 factorial | 4 table | 5 history | 0 quit
> 7 14 21 28 35 42 49 56 63 70
1 add | 2 prime | 3 factorial | 4 table | 5 history | 0 quit
> unknown choice 9
1 add | 2 prime | 3 factorial | 4 table | 5 history | 0 quit
> history: [2 + 3 = 5][97 is prime][7 14 21 28 35 42 49 56 63 70]
1 add | 2 prime | 3 factorial | 4 table | 5 history | 0 quit
goodbye`,
      runnable: true,
      steps: [
        'Errors in one calculation do not end the program. The menu appears again.',
        'The menu only distributes the work. Each function is in its own method.',
        '`Math.addExact` reports an overflow instead of delivering a wrong sum.',
        'A new function needs one method and one line in the `switch`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new Scanner(System.in)', note: 'Reads from the keyboard.' },
    { code: 'in.nextLine().strip()', note: 'Whole line without spaces at the edges.' },
    { code: 'while (true) { ... break; }', note: 'Menu loop.' },
    { code: 'case 1 -> { ...; yield x; }', note: 'Branch with several steps.' },
  ],
  realWorld: [
    'Tools on the command line for administrators.',
    'Simple test programs for functions.',
    'First version of an application, to which an interface is added later.',
  ],
  mistakes: [
    { mistake: 'Mixing `nextInt()` and `nextLine()`.', fix: 'An empty line is read. Always read lines.' },
    { mistake: 'Everything in `main`.', fix: 'Can neither be tested nor extended. Divide it.' },
    { mistake: 'Closing the `Scanner` in a method.', fix: 'This also closes `System.in`, and further entries fail.' },
    { mistake: 'Catching errors with an empty block.', fix: 'The user receives no hint. State what is possible.' },
  ],
  bestPractices: [
    'Write and test the calculation first, then the menu.',
    'One method for each kind of entry.',
    'Keep texts for the user understandable.',
    'Try wrong entries deliberately.',
    'Put the program under version control with Git.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the Scanner class used for?', answer: 'To read entries, for example from the keyboard with `new Scanner(System.in)`, from a file or from a text. Methods such as `nextLine()` deliver the next line, `nextInt()` the next whole number.' },
    { level: 'beginner', question: 'How do you keep a menu on the screen until the user wants to quit?', answer: 'With a loop around displaying, reading and executing, for example `while (true)` with `break` when "0" is chosen, or `do-while` with the condition `choice != 0`.' },
    { level: 'intermediate', question: 'Why is nextLine empty after nextInt?', answer: '`nextInt` reads only the digits. The line break from the Enter key remains in the input, and the following `nextLine` reads exactly this empty rest. Solution: always read with `nextLine` and convert with `Integer.parseInt`.' },
    { level: 'intermediate', question: 'How do you react to invalid entries?', answer: 'Catch the `NumberFormatException` when converting, show an understandable message and ask again in a loop. In addition, check the permitted range. The program must not end because of an entry.' },
    { level: 'advanced', question: 'How do you make a console program testable?', answer: 'The calculations are in methods without input and output and are tested directly. The input source is passed in, so that a test uses `new Scanner("1\\n2\\n")`. The output goes to a `PrintStream` that is also passed in, and the test writes into a `ByteArrayOutputStream`. Time and random numbers are passed in as well. This is the same principle as dependency injection in larger applications: what comes from outside is handed over and not created within. `main` then only puts the parts together.' },
    { level: 'scenario', question: 'A tester enters 2000000000 + 2000000000 and gets -294967296. How do you solve it?', answer: 'The sum exceeds `int` and overflows. Depending on the requirement: `Math.addExact` with an understandable message, `long` for a larger range, or `BigDecimal` for a real calculator with decimals of any size. I would use `BigDecimal`, as 0.1 + 0.2 is also expected to be 0.3. For division, the scale and rounding must then be stated. Then I write tests for the limits and 0.1 + 0.2, and look for the same mistake in multiplication and factorial.' },
    { level: 'production', question: 'Your calculator is to become part of a website with many users. What can you take over, and what must change?', answer: 'The methods for calculating can be taken over without change, since they know neither keyboard nor screen. The menu and the `Scanner` are dropped: a controller receives the values from the request, checks them and delivers a result or an understandable error with the status 400. The history must not be in a field of the class, because all users would share it. It belongs to the user, for example in a database. Limit expensive calculations, such as a prime check of huge numbers, so that nobody can overload the server. Add logging, tests of the interface and limits on the number of requests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Building it', task: 'Type the three steps yourself and connect them with the real keyboard.', expected: 'No entry causes the program to crash.' },
    { level: 'intermediate', title: 'Extending', task: 'Add power, greatest common divisor and converting to binary.', expected: 'For each function, only one method and one menu line are added.' },
    { level: 'advanced', title: 'Testing', task: 'Write a test that plays through a complete dialogue with a prepared `Scanner`.', expected: 'The test finds a deliberately built-in error.' },
  ],
  quiz: [
    { question: 'Why should whole lines be read with Scanner?', options: ['It is faster', 'So that no line break is left over', 'nextInt no longer exists', 'Numbers are otherwise rounded'], answer: 1, explanation: '`nextInt` leaves the line break behind.' },
    { question: 'What does 5.0 / 0 deliver with double?', options: ['An ArithmeticException', '0', 'Infinity', 'It does not compile'], answer: 2, explanation: 'Only whole division by 0 throws an exception.' },
    { question: 'Where should the calculation be?', options: ['In main', 'In the switch', 'In its own methods without output', 'In the Scanner'], answer: 2, explanation: 'So it can be tested and reused.' },
  ],
  diagrams: [],
};
