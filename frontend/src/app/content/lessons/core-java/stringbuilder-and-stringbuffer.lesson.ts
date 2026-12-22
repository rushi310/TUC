import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'stringbuilder-and-stringbuffer',
  title: 'StringBuilder and StringBuffer',
  level: 'beginner',
  minutes: 15,
  summary: 'Building texts step by step: append, insert, delete and reverse, why + in loops is slow, and the difference from StringBuffer.',

  definition: [
    '`StringBuilder` is a changeable text. Its methods change the object itself instead of creating a new one.',
    '`StringBuffer` has the same methods, but they are synchronised, so each call is locked.',
  ],
  why: [
    'Joining texts with `+` in a loop copies everything each time. With thousands of parts, this becomes very slow.',
  ],
  internals: [
    'Methods: `append`, `insert(position, x)`, `delete(from, to)`, `deleteCharAt(i)`, `replace(from, to, text)`, `reverse`, `setCharAt`, `setLength`.',
    'They return the same object, so calls can be chained.',
    '`toString()` delivers the finished `String`.',
    'Internally, it uses an array that grows when necessary. The capacity can be stated in the constructor.',
    'A single `a + b + c` in one line is fine. The compiler makes something efficient from it.',
    '`StringBuilder` has no `equals` for the content. Compare `toString()` or use `compareTo`.',
    '`StringBuffer` comes from Java 1.0. For almost all cases, `StringBuilder` is the right choice.',
  ],
  syntax: [
    {
      title: 'Methods',
      level: 'beginner',
      language: 'java',
      code: `StringBuilder sb = new StringBuilder("Java");
sb.append(" 21");                  // Java 21
sb.insert(0, "Hello ");            // Hello Java 21
sb.delete(0, 6);                   // Java 21
sb.setCharAt(0, 'j');              // java 21
String text = sb.reverse().toString();`,
    },
  ],
  examples: [
    {
      title: 'Changing a text',
      level: 'beginner',
      language: 'java',
      filename: 'Builder.java',
      code: `public class Builder {
    public static void main(String[] args) {
        StringBuilder sb = new StringBuilder();
        for (int i = 1; i <= 5; i++) {
            if (!sb.isEmpty()) sb.append(", ");
            sb.append(i);
        }
        System.out.println(sb);
        sb.insert(0, "[").append("]");
        System.out.println(sb + " length " + sb.length());
        sb.deleteCharAt(0).setLength(4);
        System.out.println(sb);
        System.out.println(new StringBuilder("stressed").reverse());
    }
}`,
      output: `1, 2, 3, 4, 5
[1, 2, 3, 4, 5] length 15
1, 2
desserts`,
      runnable: true,
      steps: [
        'The separator is inserted before each element except the first.',
        '`setLength(4)` cuts off the rest.',
        '`println` calls `toString()` automatically.',
      ],
    },
    {
      title: 'Same object, several names',
      level: 'intermediate',
      language: 'java',
      filename: 'Mutable.java',
      code: `public class Mutable {
    static void addSign(StringBuilder sb) { sb.append("!"); }
    static void addSign(String s) { s += "!"; }

    public static void main(String[] args) {
        String text = "Hi";
        StringBuilder builder = new StringBuilder("Hi");
        addSign(text);
        addSign(builder);
        System.out.println(text + " " + builder);

        StringBuilder a = new StringBuilder("x");
        StringBuilder b = a;
        b.append("y");
        System.out.println(a);

        StringBuilder c = new StringBuilder("xy");
        System.out.println(a.equals(c) + " " + a.toString().equals(c.toString()) + " " + (a.compareTo(c) == 0));
    }
}`,
      output: `Hi Hi!
xy
false true true`,
      runnable: true,
      steps: [
        'A method can change the `StringBuilder` passed in but not the `String`.',
        '`a` and `b` are two names for one object.',
        '`equals` compares only references here.',
      ],
    },
    {
      title: 'How much is copied?',
      level: 'advanced',
      language: 'java',
      filename: 'CopyCost.java',
      code: `import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class CopyCost {
    public static void main(String[] args) throws InterruptedException {
        // With +, all previous characters are copied in every run
        for (int n : new int[] {10, 100, 1000}) {
            long copied = 0;
            int length = 0;
            for (int i = 0; i < n; i++) { copied += length; length++; }
            System.out.println(n + " parts: about " + copied + " characters copied with +");
        }

        String joined = IntStream.rangeClosed(1, 5).mapToObj(String::valueOf).collect(Collectors.joining(", ", "[", "]"));
        System.out.println(joined);

        StringBuffer shared = new StringBuffer();                 // each append is locked: nothing is lost
        Thread[] threads = new Thread[4];
        for (int t = 0; t < threads.length; t++) {
            threads[t] = new Thread(() -> { for (int i = 0; i < 1000; i++) shared.append('x'); });
            threads[t].start();
        }
        for (Thread thread : threads) thread.join();
        System.out.println("StringBuffer length " + shared.length());
    }
}`,
      output: `10 parts: about 45 characters copied with +
100 parts: about 4950 characters copied with +
1000 parts: about 499500 characters copied with +
[1, 2, 3, 4, 5]
StringBuffer length 4000`,
      runnable: true,
      steps: [
        'Ten times more parts mean about a hundred times more copying. With `StringBuilder`, the effort grows only evenly.',
        'For joining with separators, `Collectors.joining` or `String.join` are shortest.',
        'With an unsynchronised `StringBuilder`, characters could be lost or an exception could occur with four threads.',
        'Even with `StringBuffer`, only individual calls are protected. Two `append` calls that belong together can be interrupted by others.',
      ],
    },
  ],
  lineByLine: [
    { code: 'sb.append(x).append(y)', note: 'Chained attaching.' },
    { code: 'sb.insert(0, x)', note: 'Inserts at the beginning, moves the rest.' },
    { code: 'sb.setLength(0)', note: 'Empties it for reuse.' },
    { code: 'sb.toString()', note: 'Finished, immutable text.' },
  ],
  realWorld: [
    'Creating reports, CSV and messages.',
    'Assembling a query from optional parts, with placeholders for values.',
    'The method `toString` of extensive classes.',
  ],
  mistakes: [
    { mistake: '`text += part` in a large loop.', fix: 'n² copies. Use `StringBuilder`.' },
    { mistake: '`StringBuilder` for two or three parts in one line.', fix: 'Superfluous. `+` is more readable.' },
    { mistake: 'Comparing with `equals`.', fix: 'Use `toString()` or `compareTo`.' },
    { mistake: '`new StringBuilder(\'a\')`.', fix: 'The `char` becomes the capacity 97 and not the content. Use a text.' },
  ],
  bestPractices: [
    '`+` for a few parts, `StringBuilder` in loops.',
    '`String.join` or `joining` for separators.',
    'Do not share a `StringBuilder` between threads.',
    'Return `String` from methods.',
    'State the capacity if the size is known and large.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between String and StringBuilder?', answer: '`String` is immutable: every change creates a new object. `StringBuilder` is changeable: `append` and `insert` change the same object. For many changes, such as in loops, `StringBuilder` is much faster.' },
    { level: 'beginner', question: 'What is the difference between StringBuilder and StringBuffer?', answer: 'Both offer the same methods. `StringBuffer` is synchronised and thus safe for individual calls from several threads, but slower. `StringBuilder` is not synchronised and is the standard choice, because a text is almost always built by one thread.' },
    { level: 'intermediate', question: 'How do you reverse a string with StringBuilder?', answer: '`new StringBuilder(text).reverse().toString()`. `String` itself has no such method. `reverse` also handles characters consisting of two `char` values correctly, such as emojis.' },
    { level: 'intermediate', question: 'Why is joining with + in a loop slow?', answer: 'In each run, a new text is created, into which all previous characters are copied. With n parts, this is about n²/2 characters. `StringBuilder` copies only the new part and enlarges its array now and then, so the effort is proportional to n.' },
    { level: 'advanced', question: 'Should you replace every + by a StringBuilder for speed?', answer: 'No. For an expression in a single line, the compiler since Java 9 creates an `invokedynamic` call that allocates the exact size once. A `StringBuilder` written by hand is often no faster and harder to read. It is worthwhile in loops, because each run would be a separate joining. Measure with JMH if in doubt. In logging, it is more important not to build the text at all if the level is switched off, with placeholders such as `log.debug("id {}", id)`.' },
    { level: 'scenario', question: 'An export of 200,000 rows to CSV takes 20 minutes and uses a lot of memory. The code is csv += row + "\\n". What do you suggest?', answer: 'The `+=` copies the entire previous text for each row, up to many megabytes 200,000 times. With `StringBuilder`, it would take seconds, but the whole file would still be in memory. Better: write row by row into a `BufferedWriter` or directly into the response of the server, so that the memory remains constant. In addition, read the data from the database in blocks. Escape fields with a CSV library. Compare the file before and after, and measure time and memory with the real quantity.' },
    { level: 'production', question: 'In a class with a field private final StringBuilder sb, logs of different users are mixed in production. How did this happen, and how do you solve it?', answer: 'The class is probably a singleton and is used by several threads at the same time. All write into the same builder. `final` protects only the reference, not the content. Changing to `StringBuffer` would be wrong: individual calls would be locked, but parts of different requests would still alternate. Make the builder a local variable of the method, so each call has its own. Creating it is cheap. Look for further changeable fields in singletons, and write a test with many parallel calls. Since data of users were mixed, check whether this has to be reported as a data protection incident.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Pyramid', task: 'Build a number pyramid in a single `StringBuilder` and output it once.', expected: 'The output is the same as with many `print` calls.' },
    { level: 'intermediate', title: 'Inserting', task: 'Insert a space after every fourth digit of a card number.', expected: '"1234567890" becomes "1234 5678 90".' },
    { level: 'advanced', title: 'Measuring', task: 'Measure joining 100,000 parts with `+` and with `StringBuilder`.', expected: 'You explain the difference with the number of copies.' },
  ],
  quiz: [
    { question: 'Which class is suitable for building a text in a loop?', options: ['String', 'StringBuilder', 'StringBuffer in every case', 'Character'], answer: 1, explanation: 'It changes the same object.' },
    { question: 'What distinguishes StringBuffer?', options: ['It is immutable', 'It is newer', 'Its methods are synchronised', 'It has no append'], answer: 2, explanation: 'This makes individual calls safe, but slower.' },
    { question: 'What does sb.equals(other) compare with StringBuilder?', options: ['The content', 'The length', 'The references', 'The hash of the text'], answer: 2, explanation: 'Use `toString()` or `compareTo`.' },
  ],
  diagrams: [],
};
