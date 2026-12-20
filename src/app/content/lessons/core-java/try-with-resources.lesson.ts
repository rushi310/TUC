import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'try-with-resources',
  title: 'try-with-resources',
  level: 'intermediate',
  minutes: 15,
  summary: 'Closing resources automatically: AutoCloseable, the order, suppressed exceptions, and your own closable classes.',

  definition: [
    'Resources such as files, connections and streams must be closed. try-with-resources does this automatically at the end of the block, even in the event of an error.',
  ],
  why: [
    'Forgotten closing leads to exhausted connections and locked files, often only after days in operation.',
  ],
  internals: [
    'Form: `try (var in = Files.newBufferedReader(path)) { ... }`.',
    'Everything that implements `AutoCloseable` can be used. `Closeable` is a variant that throws only `IOException`.',
    'Several resources are separated by semicolons and closed in reverse order.',
    'Closing happens before `catch` and `finally`.',
    'If both the block and `close()` throw, the exception from the block is passed on, and the other is attached as suppressed (`getSuppressed`).',
    'Since Java 9, an existing effectively final variable is sufficient: `try (reader) { }`.',
    'A resource that is `null` is not closed and leads to no error.',
  ],
  syntax: [
    {
      title: 'Before and after',
      level: 'intermediate',
      language: 'java',
      code: `// Before Java 7
BufferedReader in = null;
try {
    in = Files.newBufferedReader(path);
    return in.readLine();
} finally {
    if (in != null) in.close();             // may itself throw and hide the first exception
}

// Today
try (BufferedReader in = Files.newBufferedReader(path)) {
    return in.readLine();
}`,
    },
  ],
  examples: [
    {
      title: 'Writing and reading a file',
      level: 'beginner',
      language: 'java',
      filename: 'FileDemo.java',
      code: `import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public class FileDemo {
    public static void main(String[] args) throws IOException {
        Path file = Files.createTempFile("demo", ".txt");
        try (BufferedWriter out = Files.newBufferedWriter(file)) {
            out.write("first line");
            out.newLine();
            out.write("second line");
        }                                                   // here it is closed and thus written completely
        try (BufferedReader in = Files.newBufferedReader(file)) {
            String line;
            while ((line = in.readLine()) != null) System.out.println(line);
        }
        System.out.println("deleted: " + Files.deleteIfExists(file));
    }
}`,
      output: `first line
second line
deleted: true`,
      runnable: true,
      steps: [
        'Without closing, the second line could still be in the buffer and missing in the file.',
        'On Windows, an open file could not be deleted.',
      ],
    },
    {
      title: 'Order of closing',
      level: 'intermediate',
      language: 'java',
      filename: 'CloseOrder.java',
      code: `public class CloseOrder {
    record Resource(String name) implements AutoCloseable {
        Resource { System.out.println("open " + name); }
        void use() { System.out.println("use " + name); }
        @Override public void close() { System.out.println("close " + name); }       // without throws: simpler for callers
    }

    static int work(boolean fail) {
        try (Resource connection = new Resource("connection"); Resource query = new Resource("query")) {
            query.use();
            if (fail) throw new IllegalStateException("broken");
            return 1;
        } catch (IllegalStateException e) {
            System.out.println("catch " + e.getMessage());
            return -1;
        } finally {
            System.out.println("finally");
        }
    }

    public static void main(String[] args) {
        System.out.println(work(false));
        System.out.println(work(true));
    }
}`,
      output: `open connection
open query
use query
close query
close connection
finally
1
open connection
open query
use query
close query
close connection
catch broken
finally
-1`,
      runnable: true,
      steps: [
        'Last opened, first closed, since the query needs the connection.',
        'When `catch` runs, everything is already closed. The variables are no longer visible there.',
      ],
    },
    {
      title: 'Suppressed exceptions and own use',
      level: 'advanced',
      language: 'java',
      filename: 'Suppressed.java',
      code: `import java.util.concurrent.locks.ReentrantLock;

public class Suppressed {
    static class Fragile implements AutoCloseable {
        private final String name; Fragile(String name) { this.name = name; }
        @Override public void close() { throw new IllegalStateException("close " + name); }
    }

    /** Own use: measure the duration or hold a lock for the length of a block. */
    interface Scope extends AutoCloseable { @Override void close(); }
    static Scope locked(ReentrantLock lock) { lock.lock(); return lock::unlock; }

    public static void main(String[] args) {
        try (Fragile a = new Fragile("a"); Fragile b = new Fragile("b")) {
            throw new RuntimeException("work failed");
        } catch (RuntimeException e) {
            System.out.println("main: " + e.getMessage());
            for (Throwable s : e.getSuppressed()) System.out.println("  suppressed: " + s.getMessage());
        }

        try (Fragile only = new Fragile("only")) {
            System.out.println("work succeeded");
        } catch (IllegalStateException e) {
            System.out.println("error when closing: " + e.getMessage());
        }

        ReentrantLock lock = new ReentrantLock();
        try (Scope ignored = locked(lock)) {
            System.out.println("locked " + lock.isLocked());
        }
        System.out.println("locked " + lock.isLocked());
    }
}`,
      output: `main: work failed
  suppressed: close b
  suppressed: close a
work succeeded
error when closing: close only
locked true
locked false`,
      runnable: true,
      steps: [
        'The important exception is that of the work. With the old `finally`, that from `close()` would have hidden it.',
        'If only closing fails, this exception is thrown. When writing files, it must be taken seriously, since data may be missing.',
        'With a functional interface, any pair of "begin and end" can be secured.',
      ],
    },
  ],
  lineByLine: [
    { code: 'try (var x = open()) { }', note: 'Opens and is certain to close.' },
    { code: 'implements AutoCloseable', note: 'Makes your own class usable.' },
    { code: 'e.getSuppressed()', note: 'Exceptions from closing.' },
    { code: 'try (a; b)', note: 'Existing variables, since Java 9.' },
  ],
  realWorld: [
    'Files, network connections, database access with JDBC.',
    '`ExecutorService` is closable since Java 19.',
    'Streams from `Files.lines` and `Files.list`.',
  ],
  mistakes: [
    { mistake: 'Not closing `Files.lines(path)`.', fix: 'Keeps the file open. Put it in `try (...)`.' },
    { mistake: 'Opening a resource within the block.', fix: 'It is not closed. It belongs in the brackets.' },
    { mistake: 'Returning a resource from the block.', fix: 'It is already closed. Read the data first.' },
    { mistake: 'Nested: `new BufferedReader(new InputStreamReader(open()))` with a failing constructor.', fix: 'Declare each resource separately.' },
  ],
  bestPractices: [
    'Use try-with-resources for everything closable.',
    'Open as late and close as early as possible.',
    'Write `close()` so that it can be called several times.',
    'Declare `close()` without `throws Exception`.',
    'Whoever opens also closes.',
  ],
  interview: [
    { level: 'beginner', question: 'What is try-with-resources?', answer: 'A form of `try` in which resources are declared in round brackets. At the end of the block, they are closed automatically, regardless of whether it ended normally or with an exception.' },
    { level: 'beginner', question: 'Which condition must a class meet to be used in it?', answer: 'It must implement the interface `AutoCloseable`, that is, have a method `close()`. Files, streams, sockets and JDBC connections do this.' },
    { level: 'intermediate', question: 'In what order are several resources closed?', answer: 'In the reverse order of opening, because later ones often depend on earlier ones. A query is closed before its connection.' },
    { level: 'intermediate', question: 'What is a suppressed exception?', answer: 'If both the body and `close()` throw an exception, that from the body is thrown, and the one from closing is attached to it. With `getSuppressed()`, you can read it, and it also appears in the stack trace. Nothing is lost.' },
    { level: 'advanced', question: 'What must be considered when designing your own AutoCloseable class?', answer: '`close()` should be idempotent, so a second call has no effect. It should release everything, even if a part fails, and should not throw a checked exception if possible, certainly not `InterruptedException`. After closing, methods should throw `IllegalStateException`. In the constructor, resources already opened must be closed if a later step fails. The ownership must be clear: does the class also close a connection passed to it? Document this. As a safety net against forgetting, there is `Cleaner`, but it must not replace closing.' },
    { level: 'scenario', question: 'An application runs for two days and then reports "Too many open files". How do you proceed?', answer: 'Files or connections are opened and not closed. With `lsof -p <pid>`, I see which ones accumulate, which usually reveals the place. Typical: `Files.lines` or `Files.list` without `try`, streams of HTTP answers, or an exception between opening and closing. I correct it with try-with-resources and search for further places with static analysis, such as Error Prone or Sonar rules. Increasing the limit is only a bridge. I add a metric for open files and a load test that checks that the number remains constant.' },
    { level: 'production', question: 'In a service with a connection pool of 20, requests hang every afternoon until the restart. How do you find and solve the cause?', answer: 'Presumably connections are not returned, and under load the pool is exhausted. Check the metrics of the pool: active, idle, waiting. Switch on leak detection, for example `leakDetectionThreshold` in HikariCP, which logs the stack trace of who has held a connection for too long. Search in the code for `getConnection()` without `try (...)`, returned `ResultSet`s, and long transactions with calls to other services inside. The latter are closed properly but hold connections unnecessarily. Set a time limit for obtaining a connection, so that requests fail quickly instead of hanging. Afterwards, test with an artificially small pool, and raise an alarm when waiting requests occur.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Converting', task: 'Convert old code with `finally` and three resources to try-with-resources.', expected: 'It becomes shorter and loses no exception.' },
    { level: 'intermediate', title: 'Own resource', task: 'Write a class `Timer` that outputs the duration of a block when closing.', expected: '`try (new Timer("import")) { }` requires a variable, and you explain why.' },
    { level: 'advanced', title: 'Finding leaks', task: 'Find all unclosed resources in a sample program.', expected: 'You prove it with open file handles before and after.' },
  ],
  quiz: [
    { question: 'When are resources closed?', options: ['After finally', 'At the end of the try block, before catch and finally', 'When the program ends', 'By the garbage collector'], answer: 1, explanation: 'Also in the event of exceptions.' },
    { question: 'Which interface is required?', options: ['Serializable', 'Runnable', 'AutoCloseable', 'Comparable'], answer: 2, explanation: 'With the method `close()`.' },
    { question: 'Which exception is thrown if the body and close() both fail?', options: ['That of close()', 'That of the body, the other is suppressed', 'None', 'Both one after the other'], answer: 1, explanation: '`getSuppressed()` delivers the second.' },
  ],
  diagrams: [],
};
