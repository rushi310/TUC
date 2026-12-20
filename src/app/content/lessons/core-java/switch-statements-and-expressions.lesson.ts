import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'switch-statements-and-expressions',
  title: 'Switch Statements and Expressions',
  level: 'beginner',
  minutes: 20,
  summary: 'Choosing between many fixed values: the classic switch with break, fall-through, the modern arrow form as an expression, and yield.',

  definition: [
    '`switch` compares a value with several fixed cases and executes the matching one.',
    'Since Java 14, `switch` can also be an expression that delivers a value.',
  ],
  why: [
    'A long `else if` chain with the same variable is hard to read. `switch` shows at a glance which cases there are.',
  ],
  internals: [
    'Permitted are `int` and smaller whole numbers, `char`, `String`, enums and, since Java 21, any objects with patterns.',
    'Classic form with a colon: without `break`, the execution continues in the next case (fall-through).',
    'Arrow form: `case 1 -> ...`. Only this branch is executed, without `break`. Several values are separated by commas.',
    'As an expression, all cases must be covered, usually with `default`. With enums and sealed types, the compiler checks completeness.',
    '`yield` delivers the value from a block.',
    'If the value is `null`, a `NullPointerException` follows, unless there is `case null` (since Java 21).',
  ],
  syntax: [
    {
      title: 'Both forms',
      level: 'beginner',
      language: 'java',
      code: `switch (day) {                          // classic
    case 6:
    case 7:
        System.out.println("weekend");
        break;
    default:
        System.out.println("weekday");
}

String type = switch (day) {            // expression with arrows
    case 6, 7 -> "weekend";
    default -> "weekday";
};`,
    },
  ],
  examples: [
    {
      title: 'Names of days',
      level: 'beginner',
      language: 'java',
      filename: 'Days.java',
      code: `public class Days {
    static String name(int day) {
        return switch (day) {
            case 1 -> "Monday";
            case 2 -> "Tuesday";
            case 3 -> "Wednesday";
            case 4 -> "Thursday";
            case 5 -> "Friday";
            case 6, 7 -> "weekend";
            default -> "unknown day " + day;
        };
    }

    public static void main(String[] args) {
        System.out.println(name(1));
        System.out.println(name(7));
        System.out.println(name(9));
    }
}`,
      output: `Monday
weekend
unknown day 9`,
      runnable: true,
      steps: [
        'The whole `switch` delivers a value that is returned immediately.',
        '`case 6, 7` combines two values.',
        'After the closing bracket, there is a semicolon, since it is an expression.',
      ],
    },
    {
      title: 'Forgetting break',
      level: 'intermediate',
      language: 'java',
      filename: 'FallThrough.java',
      code: `public class FallThrough {
    static void classic(String level) {
        System.out.print(level + ":");
        switch (level) {
            case "gold":
                System.out.print(" lounge");
                // no break: falls through on purpose
            case "silver":
                System.out.print(" priority");
            case "bronze":
                System.out.print(" points");
                break;
            default:
                System.out.print(" nothing");
        }
        System.out.println();
    }

    static int daysIn(int month, int year) {
        return switch (month) {
            case 4, 6, 9, 11 -> 30;
            case 2 -> {
                boolean leap = year % 4 == 0 && year % 100 != 0 || year % 400 == 0;
                yield leap ? 29 : 28;                 // value from a block
            }
            case 1, 3, 5, 7, 8, 10, 12 -> 31;
            default -> throw new IllegalArgumentException("month " + month);
        };
    }

    public static void main(String[] args) {
        classic("gold");
        classic("silver");
        classic("guest");
        System.out.println(daysIn(2, 2024) + " " + daysIn(2, 2023) + " " + daysIn(11, 2026));
    }
}`,
      output: `gold: lounge priority points
silver: priority points
guest: nothing
29 28 30`,
      runnable: true,
      steps: [
        'Falling through is used deliberately here: higher levels receive everything from the lower ones. Such places need a comment.',
        'In most cases, a missing `break` is an error. The arrow form prevents it.',
        'In a block, `yield` states the result. `return` would end the method and is not permitted in a switch expression.',
      ],
    },
    {
      title: 'Enums, completeness and patterns',
      level: 'advanced',
      language: 'java',
      filename: 'Shapes.java',
      code: `public class Shapes {
    enum Status { NEW, PAID, SENT }

    sealed interface Shape permits Circle, Rectangle {}
    record Circle(double radius) implements Shape {}
    record Rectangle(double width, double height) implements Shape {}

    static String next(Status status) {
        return switch (status) {            // no default: a new constant leads to a compile error
            case NEW -> "wait for payment";
            case PAID -> "pack";
            case SENT -> "done";
        };
    }

    static String describe(Object value) {
        return switch (value) {
            case null -> "nothing";
            case Integer i when i < 0 -> "negative number";
            case Integer i -> "number " + i;
            case String s -> "text with " + s.length() + " characters";
            case Circle(double r) -> "circle with radius " + r;
            case Shape s -> "other shape";
            default -> value.getClass().getSimpleName();
        };
    }

    public static void main(String[] args) {
        System.out.println(next(Status.PAID));
        Object[] values = {null, -3, 8, "Java", new Circle(2), new Rectangle(2, 3), 1.5};
        for (Object value : values) {
            System.out.println(describe(value));
        }
    }
}`,
      output: `pack
nothing
negative number
number 8
text with 4 characters
circle with radius 2.0
other shape
Double`,
      runnable: true,
      steps: [
        'With enums, omit `default` in an expression. If someone adds `CANCELLED`, the compiler shows every place that must be adapted.',
        'Patterns (since Java 21) check the type and create a variable at the same time.',
        '`when` adds a condition. The more specific case must come first.',
        '`case null` handles the missing value directly in the switch.',
      ],
    },
  ],
  lineByLine: [
    { code: 'case 6, 7 -> value;', note: 'Several values, one branch, without `break`.' },
    { code: 'default', note: 'Everything that was not listed.' },
    { code: 'yield value;', note: 'Result of a block in a switch expression.' },
    { code: 'case Integer i when i < 0', note: 'Type pattern with a condition.' },
  ],
  realWorld: [
    'Menus in console programs.',
    'Status transitions of orders.',
    'Evaluating commands and message types.',
  ],
  mistakes: [
    { mistake: 'Forgetting `break` in the classic form.', fix: 'The next case is executed as well. Use arrows.' },
    { mistake: '`default` with enums in expressions.', fix: 'Hides new constants. Omit it if all are listed.' },
    { mistake: 'Comparing ranges such as "greater than 10" with the classic switch.', fix: 'Only fixed values are possible. Use `if` or patterns with `when`.' },
    { mistake: 'Passing `null`.', fix: '`NullPointerException`. Check before or use `case null`.' },
  ],
  bestPractices: [
    'Prefer the arrow form and the expression.',
    'Throw an exception in `default` if the case must not occur.',
    'Use enums instead of texts and numbers.',
    'Keep each branch short, and call a method for more.',
    'Comment on deliberate fall-through.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the switch statement for?', answer: 'To choose between many fixed values of one variable, such as days or commands. It is clearer than a long `else if` chain. Each value has its `case`, and `default` catches the rest.' },
    { level: 'beginner', question: 'What happens if you forget break in a classic switch?', answer: 'The execution continues in the next case, regardless of its value, until a `break` or the end comes. This is called fall-through. The arrow form does not have this behaviour.' },
    { level: 'intermediate', question: 'What is the difference between a switch statement and a switch expression?', answer: 'The statement executes something, the expression delivers a value that can be assigned or returned. In an expression, all possible cases must be covered, and it ends with a semicolon. A block delivers its value with `yield`.' },
    { level: 'intermediate', question: 'Which types are permitted in a switch?', answer: '`byte`, `short`, `char`, `int` and their wrappers, `String` and enums. Since Java 21, any reference type with patterns. `long`, `float`, `double` and `boolean` are not permitted in Java 21.' },
    { level: 'advanced', question: 'Why is it good to omit default in a switch expression over an enum?', answer: 'The compiler then checks whether all constants are handled. If a new one is added, each switch that does not know it no longer compiles, and you are led to all places. With `default`, the new constant would silently be treated like an old one. The same applies to sealed interfaces. If the enum comes from a library that was compiled separately and delivers an unknown constant at run time, a `MatchException` or, for enums, an `IncompatibleClassChangeError` in older versions is thrown instead of a wrong result.' },
    { level: 'scenario', question: 'A cash register program calculates the price of size "M" correctly, but for "S" it charges the price of "L". The classic switch has three cases without break. Explain it.', answer: 'For "S", the price is set, then the execution falls into "M" and "L", and each overwrites the value. The last one remains, the price of "L". For "M", the result would also be that of "L", so check again: probably only "M" has a `break`. Convert it to a switch expression with arrows: `double price = switch (size) { case "S" -> 2.5; ... }`. The variable is then assigned exactly once. Write tests for every size and an unknown one.' },
    { level: 'production', question: 'In an order system, the same switch over the order status exists in 23 places. After adding a new status, several functions work incorrectly. What do you change?', answer: 'First find the places that fall into `default` and correct them. Then prevent a repetition: where a value per status is needed, such as a text or a colour, it belongs as a field in the enum. Where the behaviour depends on the status, such as permitted transitions, it belongs in a method of the enum or in one class for the process. The remaining ones become expressions without `default`, so that the compiler reports gaps. Introduce a rule for static analysis against `default` with own enums. Plan future status values with a list of the affected functions and tests for every status.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Calculator', task: 'Write a method with a switch expression for `+`, `-`, `*` and `/`.', expected: 'Unknown operators lead to an understandable exception.' },
    { level: 'intermediate', title: 'Conversion', task: 'Convert a classic switch with `break` to the arrow form.', expected: 'The results are the same, and the variable is assigned once.' },
    { level: 'advanced', title: 'Status machine', task: 'Write an enum for an order and a method for the permitted transitions without `default`.', expected: 'Adding a status leads to a compile error at the right place.' },
  ],
  quiz: [
    { question: 'What does -> prevent in switch?', options: ['Comparing texts', 'Falling through to the next case', 'The use of default', 'null'], answer: 1, explanation: 'Only the matching branch is executed.' },
    { question: 'How does a block in a switch expression deliver its value?', options: ['return', 'break', 'yield', 'value'], answer: 2, explanation: '`return` is not permitted there.' },
    { question: 'What happens with switch (text) if text is null and case null is missing?', options: ['default is executed', 'Nothing', 'A NullPointerException', 'It does not compile'], answer: 2, explanation: 'Use `case null` or check before.' },
  ],
  diagrams: [],
};
