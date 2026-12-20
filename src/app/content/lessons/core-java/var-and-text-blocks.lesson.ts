import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'var-and-text-blocks',
  title: 'var and Text Blocks',
  level: 'advanced',
  minutes: 10,
  summary: 'Shorter declarations with var and texts over several lines with text blocks, including the limits of both.',

  definition: [
    '`var` (since Java 10) lets the compiler derive the type of a local variable. The type remains fixed.',
    'A text block (since Java 15) is a text over several lines in three quotation marks.',
  ],
  why: [
    'Both remove repetition and special characters that distract from what is essential.',
  ],
  internals: [
    '`var` is only possible for local variables with an initial value, in loops and in try-with-resources. Not for fields, parameters and return types.',
    '`var x = null;` and `var f = () -> 1;` do not work, as the type cannot be derived.',
    '`var list = new ArrayList<>();` becomes `ArrayList<Object>`. State the type on the right.',
    'The type is the exact one: `var list = new ArrayList<String>()` is an `ArrayList`, not a `List`.',
    'Text block: the content begins after the line break following `"""`. The position of the closing quotation marks and the line furthest to the left determine the indentation.',
    '`\\` at the end of the line prevents a line break, `\\s` preserves a space. `formatted(...)` inserts values.',
    'Line endings are always `\\n`, regardless of the operating system.',
  ],
  syntax: [
    {
      title: 'Both',
      level: 'advanced',
      language: 'java',
      code: `var names = new ArrayList<String>();
for (var entry : map.entrySet()) { }
try (var in = Files.newBufferedReader(path)) { }

String json = """
    {
      "name": "%s"
    }
    """.formatted("Asha");`,
    },
  ],
  examples: [
    {
      title: 'Deriving types',
      level: 'beginner',
      language: 'java',
      filename: 'VarDemo.java',
      code: `import java.util.*;

public class VarDemo {
    public static void main(String[] args) {
        var count = 5;                                    // int
        var price = 2.5;                                  // double
        var names = new ArrayList<String>();              // ArrayList<String>
        names.add("Asha");
        // count = "text";      error: String cannot be converted to int
        // names.add(5);        error as well

        Map<String, List<Integer>> points = new TreeMap<>(Map.of("a", List.of(1, 2), "b", List.of(3)));
        for (var entry : points.entrySet()) {             // instead of Map.Entry<String, List<Integer>>
            var sum = entry.getValue().stream().mapToInt(i -> i).sum();
            System.out.println(entry.getKey() + " " + sum);
        }
        System.out.println(count * price + " " + names);
    }
}`,
      output: `a 3
b 3
12.5 [Asha]`,
      runnable: true,
      steps: [
        '`var` is not a dynamic type as in JavaScript. The compiler fixes it.',
        'It is particularly useful with long generic types.',
      ],
    },
    {
      title: 'Text blocks',
      level: 'intermediate',
      language: 'java',
      filename: 'TextBlocks.java',
      code: `public class TextBlocks {
    public static void main(String[] args) {
        String html = """
            <ul>
              <li>"quoted"</li>
            </ul>
            """;
        System.out.print(html);

        String noEnd = """
            one \\
            line""";
        System.out.println("[" + noEnd + "]");

        String indented = """
              shifted
            base
            """;
        System.out.print(indented.replace(' ', '.'));
        System.out.println("""
            SELECT name
            FROM users
            WHERE age > %d""".formatted(18));
        System.out.println("a\\n  b\\n".equals("""
            a
              b
            """));
    }
}`,
      output: `<ul>
  <li>"quoted"</li>
</ul>
[one line]
..shifted
base
SELECT name
FROM users
WHERE age > 18
true`,
      runnable: true,
      steps: [
        'The common indentation of the source code is removed. What goes beyond it remains.',
        'If the closing quotation marks are directly after the text, there is no line break at the end.',
        'Quotation marks need no backslash.',
      ],
    },
    {
      title: 'Limits',
      level: 'advanced',
      language: 'java',
      filename: 'VarLimits.java',
      code: `import java.util.*;

public class VarLimits {
    static Object process() { return "text"; }

    public static void main(String[] args) {
        var wrong = new ArrayList<>();                    // ArrayList<Object>: the diamond has no target
        wrong.add("a");
        wrong.add(1);
        System.out.println(wrong.size() + " mixed elements");

        var value = process();                            // which type? only visible in the method
        System.out.println(value.getClass().getSimpleName() + ", but declared as Object");

        var list = new ArrayList<>(List.of(1));
        // list = new LinkedList<>();                     error: the type is ArrayList
        list.ensureCapacity(10);                          // method only of ArrayList

        var anonymous = new Object() { int hits = 0; int hit() { return ++hits; } };     // type without a name
        anonymous.hit();
        System.out.println(anonymous.hit() + " " + list);

        byte small = 10;
        var sum = small + small;                          // int, not byte
        System.out.println(((Object) sum).getClass().getSimpleName());

        String user = "x' OR '1'='1";
        String dangerous = """
            SELECT * FROM users WHERE name = '%s'""".formatted(user);
        System.out.println(dangerous + "   <- SQL injection: use placeholders of PreparedStatement");
    }
}`,
      output: `2 mixed elements
String, but declared as Object
2 [1]
Integer
SELECT * FROM users WHERE name = 'x' OR '1'='1'   <- SQL injection: use placeholders of PreparedStatement`,
      runnable: true,
      steps: [
        '`var` with an empty diamond loses the type safety.',
        'If the right side does not reveal the type, the reader loses information. Then write it out.',
        '`formatted` inserts texts without any check. For SQL, HTML and JSON with foreign data, it is unsuitable.',
      ],
    },
  ],
  lineByLine: [
    { code: 'var x = new ArrayList<String>();', note: 'Type is derived, fixed and exact.' },
    { code: '""" + line break', note: 'Beginning of a text block.' },
    { code: '\\ at the end of the line', note: 'No line break.' },
    { code: '.formatted(...)', note: 'Replaces `%s` and `%d`.' },
  ],
  realWorld: [
    'Loops over maps and try-with-resources.',
    'SQL queries, JSON test data, help texts.',
    'Readable tests with expected multi-line outputs.',
  ],
  mistakes: [
    { mistake: '`var` where the type cannot be recognised.', fix: 'Use a better name or the type.' },
    { mistake: '`var x = new ArrayList<>();`.', fix: 'State the type on the right.' },
    { mistake: 'Expecting `var` for fields.', fix: 'Only local.' },
    { mistake: 'Values from users with `formatted` in SQL.', fix: 'Injection. Use parameters.' },
  ],
  bestPractices: [
    '`var` if the type is obvious on the right side or unimportant.',
    'Meaningful names.',
    'Agree on a style in the team.',
    'Use text blocks from two lines on.',
    'Align the closing quotation marks deliberately.',
  ],
  interview: [
    { level: 'beginner', question: 'What does var do in Java?', answer: 'It lets the compiler derive the type of a local variable from its initial value: `var name = "Asha"` is a `String`. The type is fixed and cannot be changed later.' },
    { level: 'beginner', question: 'Where can var not be used?', answer: 'For fields, method parameters and return types, as well as for variables without an initial value, with `null` or with a lambda, because the type cannot be determined.' },
    { level: 'intermediate', question: 'What is a text block?', answer: 'A text in three quotation marks that can extend over several lines. Quotation marks and line breaks need no special characters. The common indentation is removed automatically.' },
    { level: 'intermediate', question: 'Is Java with var dynamically typed?', answer: 'No. The type is determined when compiling and checked as always. `var` only saves writing. In the bytecode, there is no difference from an explicit statement.' },
    { level: 'advanced', question: 'How do you decide for or against var in a team?', answer: 'I look at the reader\'s point of view. Good: `var customers = new ArrayList<Customer>()`, the type is right there; `for (var entry : map.entrySet())`, the long type brings nothing. Bad: `var result = service.process(data)`, where the type must be looked up, especially in reviews without a development environment. Points to note: `var` fixes the exact type, which is mostly harmless for local variables; numerical types can surprise (`var x = 1` is `int`). I agree on the principles from the OpenJDK guidelines, do not enforce it with a strict rule, and do not convert existing code merely for style.' },
    { level: 'scenario', question: 'A test compares a generated file with a text block and fails only on Windows. Why?', answer: 'Text blocks always use `\\n`. The generated file probably contains `\\r\\n`, because it was written with `System.lineSeparator()`, `%n` or `println`. Either the program should always write `\\n`, which is sensible for files that are exchanged, or the test normalises both sides with `replace("\\r\\n", "\\n")` or compares `lines()`. Also check whether Git converts line endings when checking out, and determine it in `.gitattributes`.' },
    { level: 'production', question: 'In a review, you find twelve SQL queries as text blocks with .formatted(request.getParameter(...)). The author says: "It is so readable now." What do you do?', answer: 'This is an SQL injection in twelve places, and has to be treated as a security hole. I show it with an input that delivers all rows. Text blocks are good for SQL, but values must be passed as parameters: `WHERE name = ?` with `PreparedStatement`, or `:name` in Spring. Column names for sorting cannot be parameters and need a fixed list of permitted values. The merge is blocked until it is corrected. If the code is already in production, I inform the security team, check logs for exploitation, and correct it immediately. Then I activate a rule of static analysis that finds formatted SQL, and look for the same pattern with HTML and shell commands.' },
  ],
  assignments: [
    { level: 'beginner', title: 'var or not', task: 'Decide for ten declarations whether `var` is suitable.', expected: 'Each is justified by readability.' },
    { level: 'intermediate', title: 'Text block', task: 'Write a JSON document with nested objects as a text block with an exact indentation.', expected: 'A comparison with the compact notation is right.' },
    { level: 'advanced', title: 'Safe query', task: 'Convert a formatted SQL query with three values to parameters.', expected: 'An input with a quotation mark does no harm.' },
  ],
  quiz: [
    { question: 'What type is var x = new ArrayList<>()?', options: ['List<String>', 'ArrayList<Object>', 'var', 'It does not compile'], answer: 1, explanation: 'The diamond has no target type.' },
    { question: 'Where is var permitted?', options: ['In fields', 'As a return type', 'For local variables with an initial value', 'For parameters of methods'], answer: 2, explanation: 'The compiler needs the value.' },
    { question: 'What line endings does a text block have?', options: ['Those of the operating system', 'Always \\r\\n', 'Always \\n', 'None'], answer: 2, explanation: 'Regardless of the source file.' },
  ],
  diagrams: [],
};
