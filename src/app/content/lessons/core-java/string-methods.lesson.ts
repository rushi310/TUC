import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'string-methods',
  title: 'String Methods',
  level: 'beginner',
  minutes: 20,
  summary: 'The most important methods for texts: length, reading characters, cutting out, searching, replacing, splitting, trimming and upper and lower case.',

  definition: [
    'The class `String` provides methods for examining texts and for creating new ones from them.',
  ],
  why: [
    'Entries must be cleaned, file rows divided and texts searched. Whoever knows the methods does not write loops for it.',
  ],
  internals: [
    '`length()` delivers the number of `char` values. `charAt(i)` delivers the character at the position, from 0.',
    '`substring(from, to)`: `from` is included, `to` is not. `substring(from)` goes to the end.',
    '`indexOf(x)` delivers the first position or -1, `lastIndexOf` the last. `contains`, `startsWith` and `endsWith` deliver `boolean`.',
    '`replace(a, b)` replaces all occurrences literally. `replaceAll` expects a regular expression.',
    '`split(regex)` divides. Characters such as `.` and `|` have a special meaning and must be escaped: `"\\\\."`.',
    '`strip()` (since Java 11) removes all white space of Unicode, `trim()` only characters up to the space.',
    '`isEmpty()` (length 0), `isBlank()` (only white space), `repeat(n)`, `lines()`, `String.join`, `formatted`.',
    '`toUpperCase(Locale.ROOT)` for technical texts, since the language of the computer otherwise plays a role.',
  ],
  syntax: [
    {
      title: 'Overview',
      level: 'beginner',
      language: 'java',
      code: `String s = "  Java Course  ";
s.length();                    // 15
s.strip();                     // "Java Course"
"Java".charAt(0);              // 'J'
"Java".substring(1, 3);        // "av"
"Java".indexOf("a");           // 1
"a,b,c".split(",");            // {"a", "b", "c"}
String.join("-", "a", "b");    // "a-b"
"ab".repeat(2);                // "abab"`,
    },
  ],
  examples: [
    {
      title: 'Examining and cutting',
      level: 'beginner',
      language: 'java',
      filename: 'Examine.java',
      code: `public class Examine {
    public static void main(String[] args) {
        String file = "report-2026.pdf";
        System.out.println(file.length());
        System.out.println(file.charAt(0) + " " + file.charAt(file.length() - 1));
        int dot = file.lastIndexOf('.');
        System.out.println(file.substring(0, dot) + " | " + file.substring(dot + 1));
        System.out.println(file.startsWith("report") + " " + file.contains("2025") + " " + file.indexOf("x"));
        System.out.println(file.replace("2026", "2027"));
        System.out.println("  Hello ".strip() + "|");
        System.out.println("Java".toLowerCase() + " " + "Java".toUpperCase());
    }
}`,
      output: `15
r f
report-2026 | pdf
true false -1
report-2027.pdf
Hello|
java JAVA`,
      runnable: true,
      steps: [
        'Because the end of `substring` is not included, `substring(0, dot)` delivers exactly the part before the point.',
        '`lastIndexOf` finds the last point. So "a.b.pdf" also works.',
        '`file` itself remains unchanged.',
      ],
    },
    {
      title: 'Splitting and joining',
      level: 'intermediate',
      language: 'java',
      filename: 'Splitting.java',
      code: `import java.util.Arrays;

public class Splitting {
    public static void main(String[] args) {
        String row = "Asha; Pune ;25;;";
        System.out.println(Arrays.toString(row.split(";")));
        System.out.println(Arrays.toString(row.split(";", -1)));        // keep empty ones at the end
        System.out.println(Arrays.toString("Asha,  Ben ,Chitra".split("\\\\s*,\\\\s*")));

        System.out.println(Arrays.toString("10.5.1".split(".")));       // . means "any character"
        System.out.println(Arrays.toString("10.5.1".split("\\\\.")));

        String[] words = "  the   quick brown  ".strip().split("\\\\s+");
        System.out.println(words.length + " words: " + String.join("_", words));
        System.out.println("a1b22c".replaceAll("\\\\d+", "#") + " " + "a.b.c".replace(".", "/"));
    }
}`,
      output: `[Asha,  Pune , 25]
[Asha,  Pune , 25, , ]
[Asha, Ben, Chitra]
[]
[10, 5, 1]
3 words: the_quick_brown
a#b#c a/b/c`,
      runnable: true,
      steps: [
        'Without `-1`, empty fields at the end disappear. With files, this leads to missing columns.',
        '`split(".")` delivers nothing, since every character counts as a separator.',
        '`\\\\s+` means "one or more white-space characters". Before that, `strip` prevents an empty first element.',
        '`replace` works literally, `replaceAll` with patterns.',
      ],
    },
    {
      title: 'Cleaning and masking',
      level: 'advanced',
      language: 'java',
      filename: 'Cleaning.java',
      code: `import java.text.Normalizer;
import java.util.Arrays;
import java.util.Locale;
import java.util.stream.Collectors;

public class Cleaning {
    static String slug(String title) {
        return Normalizer.normalize(title, Normalizer.Form.NFD)     // é becomes e + accent
            .replaceAll("\\\\p{M}", "")                               // remove accents
            .toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("(^-)|(-$)", "");
    }

    static String mask(String email) {
        int at = email.indexOf('@');
        if (at < 1) return "***";
        return email.charAt(0) + "*".repeat(Math.max(1, at - 1)) + email.substring(at);
    }

    static String titleCase(String text) {
        return Arrays.stream(text.strip().split("\\\\s+"))
            .map(w -> w.substring(0, 1).toUpperCase(Locale.ROOT) + w.substring(1).toLowerCase(Locale.ROOT))
            .collect(Collectors.joining(" "));
    }

    public static void main(String[] args) {
        System.out.println(slug("  Café & Crème: 10 Tips! "));
        System.out.println(mask("asha@example.com") + " " + mask("x"));
        System.out.println(titleCase("  heLLO   wORLD "));
        System.out.println("TITLE".toLowerCase(Locale.forLanguageTag("tr")).equals("title"));
        System.out.println("line 1\\nline 2\\n".lines().count() + " " + "\\u2003x\\u2003".strip().length() + " " + "\\u2003x\\u2003".trim().length());
        System.out.println("naïve 😀".codePoints().count());
    }
}`,
      output: `cafe-creme-10-tips
a***@example.com ***
Hello World
false
2 1 3
7`,
      runnable: true,
      steps: [
        'Chained methods each work on the result of the previous one.',
        'In Turkish, the lower case of "I" is an "ı" without a dot. `Locale.ROOT` avoids such surprises with technical texts.',
        '`trim` does not recognise the wide space U+2003, but `strip` does.',
        '`codePoints().count()` counts an emoji as one character, `length()` as two.',
      ],
    },
  ],
  lineByLine: [
    { code: 's.substring(a, b)', note: 'From a up to and including b - 1.' },
    { code: 's.split("\\\\s+")', note: 'Divides at white space.' },
    { code: 's.isBlank()', note: 'Empty or only white space.' },
    { code: 'String.join(", ", list)', note: 'Joins with a separator.' },
  ],
  realWorld: [
    'Cleaning entries in forms.',
    'Reading rows of CSV and log files.',
    'Addresses of articles from titles.',
  ],
  mistakes: [
    { mistake: 'Counting the end of `substring` as included.', fix: '`substring(0, 3)` has three characters, positions 0 to 2.' },
    { mistake: '`split(".")` or `split("|")`.', fix: 'Regular expression. Escape or use `Pattern.quote`.' },
    { mistake: '`charAt(i)` without checking the length.', fix: '`StringIndexOutOfBoundsException`.' },
    { mistake: '`indexOf` without considering -1.', fix: '`substring(0, -1)` fails.' },
  ],
  bestPractices: [
    'Use `strip` and `isBlank` in new code.',
    'Clean entries once at the edge of the program.',
    'State the language for `toLowerCase`.',
    'Use ready-made parsers for CSV, JSON and URLs.',
    'Give complicated regular expressions a name and tests.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you get the first and the last character of a string?', answer: '`s.charAt(0)` and `s.charAt(s.length() - 1)`. Check first that the text is not empty, otherwise a `StringIndexOutOfBoundsException` occurs.' },
    { level: 'beginner', question: 'What does "Java".substring(1, 3) return?', answer: '"av". The start index 1 is included, the end index 3 is not. The length of the result is always the end minus the start.' },
    { level: 'intermediate', question: 'What is the difference between replace and replaceAll?', answer: 'Both replace all occurrences. `replace` takes the search text literally, `replaceAll` understands it as a regular expression. Therefore `"a.b".replaceAll(".", "x")` replaces every character, and `replace(".", "x")` only the point.' },
    { level: 'intermediate', question: 'What is the difference between trim and strip?', answer: '`trim()` removes characters up to and including the code of the normal space at both ends. `strip()`, since Java 11, recognises all white space of Unicode, for example wide spaces. `stripLeading` and `stripTrailing` work on one side only.' },
    { level: 'advanced', question: 'Why can split deliver fewer elements than expected, and how do you prevent it?', answer: 'Without a limit, empty elements at the end are removed: `"a,,".split(",")` delivers only `a`. With `split(",", -1)`, they are kept. An empty element at the beginning is retained. An empty text delivers an array with one empty element, not length 0. Special characters in the expression cause further surprises. For real CSV data, `split` is unsuitable anyway, since separators within quotation marks are not recognised.' },
    { level: 'scenario', question: 'Users report that their postcode is rejected as invalid, although it looks right. How do you proceed?', answer: 'Output the exact value with its length and code points. Often there are spaces at the edges from copying, a non-breaking space (U+00A0), which even `strip` does not remove, or digits of another script. Clean the entry before checking: replace `\\\\p{Z}` and spaces, then check the format. Do not reject what can clearly be corrected. Do it on the server as well. Keep the original for the error report without personal data, write tests with the problem cases, and check whether countries with letters in the postcode must be supported.' },
    { level: 'production', question: 'A log analysis with 50 GB takes 14 hours. In the inner loop, it says line.split(" ") and line.matches(".*ERROR.*"). How do you make it faster?', answer: '`matches` compiles the regular expression anew for each line and searches inefficiently with `.*`. `contains("ERROR")` is sufficient and many times faster. First filter, then split, since most lines are probably irrelevant. If only one field is needed, find it with `indexOf` and `substring` instead of creating all parts. Compile patterns that are needed once as a constant `Pattern`. Read with a buffered reader or `Files.lines`, process files in parallel, and measure with a profiler after each step. Check with a sample that the result remains the same. Alternatively, let tools made for this do it, such as ripgrep or a log system.' },
  ],
  assignments: [
    { level: 'beginner', title: 'File name', task: 'Divide a path such as "/home/asha/photo.final.jpg" into folder, name and ending.', expected: 'Files without an ending also work.' },
    { level: 'intermediate', title: 'Counting', task: 'Count how often a word occurs in a text, ignoring upper and lower case.', expected: '"the" is not counted in "other".' },
    { level: 'advanced', title: 'Checking an entry', task: 'Clean and check a telephone number with spaces, hyphens and a country code.', expected: 'Five valid and five invalid examples are tested.' },
  ],
  quiz: [
    { question: 'What does "Java".substring(2) deliver?', options: ['Ja', 'a', 'va', 'av'], answer: 2, explanation: 'From position 2 to the end.' },
    { question: 'What does "abc".indexOf("x") deliver?', options: ['0', 'null', '-1', 'An exception'], answer: 2, explanation: '-1 means "not found".' },
    { question: 'How do you split "1.2.3" at the points?', options: ['split(".")', 'split("\\\\.")', 'split("*")', 'splitAll(".")'], answer: 1, explanation: 'The point must be escaped.' },
  ],
  diagrams: [],
};
