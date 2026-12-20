import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'strings',
  title: 'Strings in Java',
  level: 'beginner',
  minutes: 20,
  summary: 'Texts in Java: literals and the string pool, why texts cannot be changed, and the difference between == and equals.',

  definition: [
    '`String` is a class for texts. Every text in double quotation marks is an object of this class.',
    'Immutable means: the content of a `String` object never changes. Every "change" delivers a new object.',
  ],
  why: [
    'Texts are the most frequently used objects. Most beginner errors with them come from `==` and from ignored return values.',
  ],
  internals: [
    'The string pool is a memory area in the heap in which equal literals exist only once.',
    '`new String("x")` always creates an additional object outside the pool. It is almost never sensible.',
    '`==` compares references, `equals` compares the content.',
    '`intern()` delivers the object from the pool.',
    'Constant expressions such as `"a" + "b"` are already joined by the compiler and are in the pool.',
    'Because strings are immutable, they can be shared safely, also between threads, and are suitable as keys in a `HashMap`.',
    'Text blocks with `"""` contain several lines (since Java 15).',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `String a = "Java";                      // literal, from the pool
String b = new String("Java");          // separate object
boolean same = a == b;                  // false
boolean equal = a.equals(b);            // true
String json = """
    {"name": "Asha"}
    """;`,
    },
  ],
  examples: [
    {
      title: 'equals and ==',
      level: 'beginner',
      language: 'java',
      filename: 'Compare.java',
      code: `public class Compare {
    public static void main(String[] args) {
        String a = "Java";
        String b = "Java";
        String c = new String("Java");
        System.out.println(a == b);
        System.out.println(a == c);
        System.out.println(a.equals(c));
        System.out.println("JAVA".equals(a) + " " + "JAVA".equalsIgnoreCase(a));

        String name = null;
        System.out.println("Java".equals(name));       // safe, even with null
    }
}`,
      output: `true
false
true
false true
false`,
      runnable: true,
      steps: [
        '`a` and `b` refer to the same object in the pool, so `==` is true by chance.',
        '`c` is a separate object with the same content.',
        'If the fixed text is on the left, no `NullPointerException` can occur.',
      ],
    },
    {
      title: 'Immutability',
      level: 'intermediate',
      language: 'java',
      filename: 'Immutable.java',
      code: `public class Immutable {
    static void shout(String text) {
        text = text.toUpperCase();                  // changes only the local variable
    }

    public static void main(String[] args) {
        String city = "Pune";
        city.toUpperCase();                         // result ignored
        System.out.println(city);
        String loud = city.toUpperCase();
        System.out.println(city + " " + loud);

        shout(city);
        System.out.println(city);

        String before = city;
        city = city + "!";                          // new object, the variable points to it
        System.out.println(before + " " + city + " " + (before == city));
    }
}`,
      output: `Pune
Pune PUNE
Pune
Pune Pune! false`,
      runnable: true,
      steps: [
        'Methods of `String` return a new text. Whoever does not assign it loses it.',
        '`before` still points to the unchanged old object.',
      ],
    },
    {
      title: 'Pool, compiler and secrets',
      level: 'advanced',
      language: 'java',
      filename: 'Pool.java',
      code: `import java.util.Arrays;

public class Pool {
    public static void main(String[] args) {
        String full = "JavaCode";
        final String constant = "Java";
        String variable = "Java";
        System.out.println(full == "Java" + "Code");          // joined by the compiler
        System.out.println(full == constant + "Code");        // final with a literal: also constant
        System.out.println(full == variable + "Code");        // joined when running: new object
        System.out.println(full == (variable + "Code").intern());

        System.out.println("hash the same: " + ("Aa".hashCode() == "BB".hashCode()) + ", equal: " + "Aa".equals("BB"));

        char[] password = {'s', 'e', 'c', 'r', 'e', 't'};     // can be overwritten after use, unlike a String
        Arrays.fill(password, '*');
        System.out.println(new String(password));

        String text = """
            Dear %s,
              your order is ready.\\
             Thank you.
            """.formatted("Asha");
        System.out.print(text);
    }
}`,
      output: `true
true
false
true
hash the same: true, equal: false
******
Dear Asha,
  your order is ready. Thank you.`,
      runnable: true,
      steps: [
        'Whether `==` is true depends on the compiler. This is why it must not be used for comparing contents.',
        'Different texts can have the same hash code. Therefore a `HashMap` additionally checks with `equals`.',
        'A password in a `String` remains in memory until the garbage collector removes it, and cannot be overwritten. Interfaces such as `JPasswordField` therefore deliver `char[]`.',
        'In the text block, a backslash at the end of the line prevents the line break. The common indentation is removed.',
      ],
    },
  ],
  lineByLine: [
    { code: '"Java"', note: 'Literal from the pool.' },
    { code: 'a.equals(b)', note: 'Compares the content.' },
    { code: 'text = text.trim();', note: 'Assign the result.' },
    { code: '""" ... """', note: 'Text over several lines.' },
  ],
  realWorld: [
    'Names, addresses, messages and file contents.',
    'Keys in maps and configuration.',
    'Text blocks for SQL and JSON in tests.',
  ],
  mistakes: [
    { mistake: 'Comparing texts with `==`.', fix: 'Works by chance in tests, fails with inputs. Use `equals`.' },
    { mistake: 'Ignoring the result of a method.', fix: '`text.trim();` has no effect.' },
    { mistake: '`new String("x")`.', fix: 'Superfluous object. Use the literal.' },
    { mistake: 'Logging passwords or keeping them for long.', fix: 'Delete them as early as possible and never log them.' },
  ],
  bestPractices: [
    'Always compare with `equals`.',
    'Put the constant on the left or use `Objects.equals`.',
    'Use text blocks for texts over several lines.',
    'Use `isBlank()` to check for empty entries.',
    'Use fitting types instead of texts for numbers, dates and status.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between == and equals for strings?', answer: '`==` checks whether both variables refer to the same object. `equals` checks whether the content is the same. For comparing texts, you should always use `equals`.' },
    { level: 'beginner', question: 'Why are strings called immutable in Java?', answer: 'The content of a `String` object cannot be changed after creation. Methods such as `toUpperCase` or `replace` create and return a new object. The old one remains the same.' },
    { level: 'intermediate', question: 'What is the string pool?', answer: 'A memory area in the heap in which the JVM stores equal literals only once. Two variables with the same literal therefore refer to the same object. This saves memory and is possible only because strings are immutable.' },
    { level: 'intermediate', question: 'How many objects are created by new String("Java")?', answer: 'One new object on the heap, and in addition one in the pool for the literal, if it does not exist there yet. So one or two. The literal alone would be sufficient, which is why `new String` should be avoided.' },
    { level: 'advanced', question: 'Why was String designed to be immutable?', answer: 'Sharing: the pool works only if nobody can change a shared text. Security: paths, class names and database addresses are checked and then used, and a change in between would undermine the check. Threads: no synchronisation is needed. Hash code: it can be calculated once and stored, which makes strings fast keys in maps, and their position in the map remains correct. The disadvantage, many temporary objects when changing, is compensated by `StringBuilder`.' },
    { level: 'scenario', question: 'A login always reports "wrong user name", although the entry is displayed identically. In the code, it says if (input == "admin"). What is wrong?', answer: '`input` comes from a form and is a different object than the literal, so `==` is false. Correct: `"admin".equals(input)`. If it still fails, look for invisible characters, such as a space at the end, and output the length. Clarify whether upper and lower case matter. It must also be said that a fixed user name in the code is not a login: users belong in a database, with passwords stored as a hash.' },
    { level: 'production', question: 'In a web application, names such as "José" are occasionally not found, although they exist in the database. How do you investigate?', answer: 'Compare the code points of both texts: the "é" can be stored as one character or as "e" plus an accent. Both look the same, but `equals` is false. Normalise with `Normalizer.normalize(text, Form.NFC)` when saving and searching. Also check the character set in all places: request, connection, database and files must use UTF-8. "JosÃ©" would be a sign of the wrong one. For searching without accents, use a suitable collation of the database. Correct the existing data with a migration, and write tests with both notations, emojis and names with apostrophes.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Comparing', task: 'Read a name and check it against a list, ignoring upper and lower case and spaces at the edges.', expected: '" asha " matches "Asha".' },
    { level: 'intermediate', title: 'Predicting', task: 'Predict six comparisons with `==` and `equals` for literals, `new String` and joined texts.', expected: 'You justify each with the pool.' },
    { level: 'advanced', title: 'Text block', task: 'Create a letter with three placeholders as a text block.', expected: 'The indentation in the output is right.' },
  ],
  quiz: [
    { question: 'What does String s = "a"; s.concat("b"); System.out.println(s); output?', options: ['ab', 'a', 'b', 'An error'], answer: 1, explanation: 'The result of `concat` is not assigned.' },
    { question: 'How do you compare two texts by content?', options: ['==', 'equals', '=', 'compareTo == null'], answer: 1, explanation: '`==` compares references.' },
    { question: 'Where are literals stored?', options: ['On the stack', 'In a file', 'In the string pool in the heap', 'In the metaspace only'], answer: 2, explanation: 'Equal literals exist once.' },
  ],
  diagrams: [],
};
