import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'exception-hierarchy',
  title: 'Exception Hierarchy',
  level: 'intermediate',
  minutes: 15,
  summary: 'Throwable, Error, Exception and RuntimeException: what checked and unchecked exceptions are and when each is suitable.',

  definition: [
    'An exception is an object that reports a problem and interrupts the normal process.',
    'Checked exceptions must be handled or declared, which the compiler enforces. Unchecked ones need not be.',
  ],
  why: [
    'Whoever knows the hierarchy catches neither too much nor too little and understands why some code does not compile without `throws`.',
  ],
  internals: [
    '`Throwable` is the root. Below it are `Error` and `Exception`.',
    '`Error`: serious problems of the JVM, such as `OutOfMemoryError` and `StackOverflowError`. Usually do not catch.',
    '`Exception` without `RuntimeException`: checked, for example `IOException`, `SQLException`, `InterruptedException`.',
    '`RuntimeException` and its children: unchecked, for example `NullPointerException`, `IllegalArgumentException`, `IllegalStateException`, `IndexOutOfBoundsException`.',
    'Checked: expected problems outside the program, to which the caller can react. Unchecked: programming errors and violated conditions.',
    'An exception contains a message, the stack trace and possibly a cause (`getCause`).',
    'Many modern frameworks, such as Spring, use only unchecked ones.',
  ],
  syntax: [
    {
      title: 'Tree',
      level: 'intermediate',
      language: 'text',
      code: `Throwable
 |- Error                      (do not catch)
 |   |- OutOfMemoryError
 |   |- StackOverflowError
 |- Exception                  (checked)
     |- IOException
     |   |- FileNotFoundException
     |- SQLException
     |- InterruptedException
     |- RuntimeException       (unchecked)
         |- NullPointerException
         |- IllegalArgumentException
         |   |- NumberFormatException
         |- IllegalStateException
         |- IndexOutOfBoundsException
         |- ArithmeticException`,
    },
  ],
  examples: [
    {
      title: 'Looking at the hierarchy',
      level: 'beginner',
      language: 'java',
      filename: 'Hierarchy.java',
      code: `import java.io.FileNotFoundException;

public class Hierarchy {
    static String path(Class<?> type) {
        StringBuilder sb = new StringBuilder(type.getSimpleName());
        while ((type = type.getSuperclass()) != Object.class) sb.append(" > ").append(type.getSimpleName());
        return sb.toString();
    }

    static String kind(Throwable t) {
        if (t instanceof Error) return "error of the JVM";
        return t instanceof RuntimeException ? "unchecked" : "checked";
    }

    public static void main(String[] args) {
        for (Throwable t : new Throwable[] {new FileNotFoundException(), new NumberFormatException(), new StackOverflowError()}) {
            System.out.println(path(t.getClass()) + " (" + kind(t) + ")");
        }
    }
}`,
      output: `FileNotFoundException > IOException > Exception > Throwable (checked)
NumberFormatException > IllegalArgumentException > RuntimeException > Exception > Throwable (unchecked)
StackOverflowError > VirtualMachineError > Error > Throwable (error of the JVM)`,
      runnable: true,
      steps: [
        '`catch (IOException e)` also catches `FileNotFoundException`, since it is a child.',
        '`NumberFormatException` is unchecked. The compiler does not remind you to handle it.',
      ],
    },
    {
      title: 'What the compiler requires',
      level: 'intermediate',
      language: 'java',
      filename: 'CheckedUnchecked.java',
      code: `import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;

public class CheckedUnchecked {
    static String read(String name) throws IOException {             // checked: must be declared or caught
        return Files.readString(Path.of(name));
    }

    static int half(int n) {                                         // unchecked: no declaration necessary
        if (n % 2 != 0) throw new IllegalArgumentException(n + " is odd");
        return n / 2;
    }

    public static void main(String[] args) {
        try {
            System.out.println(read("missing-file.txt"));
        } catch (NoSuchFileException e) {
            System.out.println("file does not exist: " + e.getFile());
        } catch (IOException e) {
            System.out.println("other problem when reading");
        }
        System.out.println(half(8));
        try {
            half(7);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}`,
      output: `file does not exist: missing-file.txt
4
7 is odd`,
      runnable: true,
      steps: [
        'Without `try` or `throws`, the call of `read` would not compile: "unreported exception IOException".',
        'A missing file can happen at any time, even if the program is right. Hence checked.',
        'An odd number is an error of the caller. Hence unchecked.',
      ],
    },
    {
      title: 'Translating between layers',
      level: 'advanced',
      language: 'java',
      filename: 'Translation.java',
      code: `import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.List;

public class Translation {
    /** Own exception of the application: technical details remain in the cause. */
    static class StorageException extends RuntimeException {
        StorageException(String message, Throwable cause) { super(message, cause); }
    }

    static String readRaw(int id) throws IOException {
        if (id == 13) throw new IOException("disk error at sector 7");
        return "order " + id;
    }

    static String load(int id) {
        try { return readRaw(id); }
        catch (IOException e) { throw new StorageException("order " + id + " could not be loaded", e); }
    }

    static String unchecked(int id) {                                  // for lambdas, which may not throw checked ones
        try { return readRaw(id); } catch (IOException e) { throw new UncheckedIOException(e); }
    }

    public static void main(String[] args) {
        try { load(13); }
        catch (StorageException e) {
            System.out.println(e.getMessage());
            System.out.println("cause: " + e.getCause().getClass().getSimpleName() + ", " + e.getCause().getMessage());
        }
        System.out.println(List.of(1, 2).stream().map(Translation::unchecked).toList());
        try { List.of(1, 13).stream().map(Translation::unchecked).toList(); }
        catch (UncheckedIOException e) { System.out.println("in the stream: " + e.getCause().getMessage()); }
    }
}`,
      output: `order 13 could not be loaded
cause: IOException, disk error at sector 7
[order 1, order 2]
in the stream: disk error at sector 7`,
      runnable: true,
      steps: [
        'The upper layer should not know whether data comes from a file or a database. It sees only `StorageException`.',
        'The cause is passed on. Without it, the real reason would be lost.',
        'The functional interfaces of the standard library do not permit checked exceptions.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Exception', note: 'Checked, unless it is a `RuntimeException`.' },
    { code: 'RuntimeException', note: 'Unchecked.' },
    { code: 'throw new X(text, cause)', note: 'Keeps the original cause.' },
    { code: 'UncheckedIOException', note: 'Wraps an `IOException` for lambdas.' },
  ],
  realWorld: [
    'Reading files, networks and databases.',
    'Validating parameters.',
    'Global error handling in web applications.',
  ],
  mistakes: [
    { mistake: '`catch (Throwable t)`.', fix: 'Also catches `OutOfMemoryError`. Catch specific types.' },
    { mistake: 'Turning every checked exception into an empty `catch`.', fix: 'The problem disappears from view. Translate or handle it.' },
    { mistake: 'Checked exceptions for programming errors.', fix: 'Nobody can react sensibly. Use unchecked ones.' },
    { mistake: 'Leaving out the cause when translating.', fix: 'Always pass it on.' },
  ],
  bestPractices: [
    'Choose the most specific existing exception.',
    'Use unchecked ones for violated conditions.',
    'Translate at the boundary between layers.',
    'Write messages with values that help.',
    'Let errors of the JVM pass.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an exception?', answer: 'An object that describes a problem during execution, such as a missing file or an invalid value. It interrupts the normal process and is passed up the call chain until a suitable `catch` handles it.' },
    { level: 'beginner', question: 'What is the difference between checked and unchecked exceptions?', answer: 'Checked ones, such as `IOException`, must be caught or declared with `throws`, otherwise the code does not compile. Unchecked ones are subclasses of `RuntimeException`, such as `NullPointerException`, and the compiler does not require any handling.' },
    { level: 'intermediate', question: 'What is the difference between Error and Exception?', answer: '`Error` describes serious problems of the JVM, such as `OutOfMemoryError`, from which a program can hardly recover and which are usually not caught. `Exception` describes problems that an application can handle.' },
    { level: 'intermediate', question: 'Name three frequent unchecked exceptions and their causes.', answer: '`NullPointerException`: access through a reference that is `null`. `IllegalArgumentException`: a method receives an unsuitable value. `IndexOutOfBoundsException`: an index outside the permitted range. Others are `ClassCastException` and `ArithmeticException`.' },
    { level: 'advanced', question: 'Are checked exceptions a good idea? Present both sides.', answer: 'For: the compiler reminds you of problems that occur even with correct code, and they are part of the documented contract. Against: most callers cannot react and only pass them on, which spreads technical types through all layers. They do not fit lambdas, lead to empty `catch` blocks out of convenience, and later additions break callers. Newer languages and frameworks mostly do without them. My practice: unchecked exceptions as standard, checked ones only if the immediate caller can really do something different, and expected results as a return value, for example `Optional` or a sealed type.' },
    { level: 'scenario', question: 'A program ends with "Exception in thread main java.lang.ExceptionInInitializerError". What kind is it, and what do you look for?', answer: 'It is an `Error`, which occurs when the static initialisation of a class fails. The message itself says little. Look at "Caused by", which states the real reason, for example a `NullPointerException` in a static field or a missing resource. The line in the static block or field is named. Correct the cause, and consider whether the work should be done statically at all.' },
    { level: 'production', question: 'In a web application, every error results in status 500 with the stack trace on the page. How do you restructure it?', answer: 'First switch off the display of the stack trace, since it reveals internals to attackers. Then define a small hierarchy for the application, such as `NotFoundException`, `ValidationException`, `ConflictException`, all unchecked. Lower layers translate technical exceptions into them, with the cause. At one place, a global handler maps them to status codes 404, 400 and 409 with an understandable text and an error number. Everything unexpected becomes 500, with a neutral text for the user and the complete details with the same number in the log. Tests check the status and that no internals are contained. Monitor the number of 500 responses.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Classifying', task: 'Sort ten exceptions into error, checked and unchecked, and check it with a program.', expected: 'All are right.' },
    { level: 'intermediate', title: 'Provoking', task: 'Cause five different unchecked exceptions and note the message.', expected: 'You explain how each can be avoided.' },
    { level: 'advanced', title: 'Translating', task: 'Write a class that reads numbers from a file and translates all technical problems into one exception of its own.', expected: 'The cause remains in the log.' },
  ],
  quiz: [
    { question: 'Which exception is checked?', options: ['NullPointerException', 'IllegalStateException', 'IOException', 'ArithmeticException'], answer: 2, explanation: 'It does not descend from `RuntimeException`.' },
    { question: 'Which class is the root of all exceptions?', options: ['Exception', 'Error', 'Throwable', 'RuntimeException'], answer: 2, explanation: 'Below it are `Error` and `Exception`.' },
    { question: 'What should you usually do with an OutOfMemoryError?', options: ['Catch it and continue', 'Declare it', 'Not catch it, but find the cause', 'Ignore it with an empty block'], answer: 2, explanation: 'The state of the program is uncertain afterwards.' },
  ],
  diagrams: [],
};
