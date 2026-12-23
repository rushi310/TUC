import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'try-catch-and-finally',
  title: 'try, catch and finally',
  level: 'intermediate',
  minutes: 20,
  summary: 'Handling exceptions: several catch blocks, multi-catch, the meaning of finally, and traps with return.',

  definition: [
    '`try` contains code that may fail. `catch` handles certain exceptions. `finally` is always executed.',
  ],
  why: [
    'A single unhandled exception ends the thread. With targeted handling, the program continues or ends in an orderly way.',
  ],
  internals: [
    'When an exception occurs, the rest of the `try` block is skipped and the first matching `catch` is executed.',
    'More specific types must come before more general ones. Otherwise the code does not compile.',
    'Multi-catch: `catch (IOException | SQLException e)` for the same handling. The types must not be related.',
    '`finally` runs after `try` or `catch`, also with `return`, `break` and unhandled exceptions. Exception: `System.exit` or a crash of the JVM.',
    'A `return` in `finally` overwrites results and swallows exceptions. Never use it.',
    'For closing resources, try-with-resources is better than `finally`.',
    'Catch only where you can do something sensible: repeat, use a replacement, translate, inform.',
  ],
  syntax: [
    {
      title: 'Structure',
      level: 'intermediate',
      language: 'java',
      code: `try {
    risky();
} catch (FileNotFoundException e) {            // specific first
    useDefault();
} catch (IOException | TimeoutException e) {   // same handling
    throw new StorageException("not available", e);
} finally {
    lock.unlock();                             // always
}`,
    },
  ],
  examples: [
    {
      title: 'The course of events',
      level: 'beginner',
      language: 'java',
      filename: 'Flow.java',
      code: `public class Flow {
    static void run(String text) {
        try {
            System.out.println("start " + text);
            int n = Integer.parseInt(text);
            System.out.println("100 / " + n + " = " + 100 / n);
        } catch (NumberFormatException e) {
            System.out.println("not a number");
        } catch (ArithmeticException e) {
            System.out.println("division by zero");
        } finally {
            System.out.println("end");
        }
    }

    public static void main(String[] args) {
        run("5");
        run("x");
        run("0");
    }
}`,
      output: `start 5
100 / 5 = 20
end
start x
not a number
end
start 0
division by zero
end`,
      runnable: true,
      steps: [
        'With "x", the line with the division is skipped.',
        'Only one `catch` is executed, then `finally`.',
      ],
    },
    {
      title: 'finally and return',
      level: 'intermediate',
      language: 'java',
      filename: 'FinallyReturn.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class FinallyReturn {
    static int value() {
        int x = 1;
        try {
            return x;              // the value 1 is remembered
        } finally {
            x = 99;                // too late for the result
        }
    }

    static List<String> list() {
        List<String> list = new ArrayList<>();
        try {
            list.add("try");
            return list;           // the reference is remembered
        } finally {
            list.add("finally");   // changes the same object
        }
    }

    @SuppressWarnings("finally")
    static String swallowed() {
        try {
            throw new IllegalStateException("important");
        } finally {
            return "all good";     // the exception disappears without a trace
        }
    }

    public static void main(String[] args) {
        System.out.println(value() + " " + list() + " " + swallowed());
    }
}`,
      output: `1 [try, finally] all good`,
      runnable: true,
      steps: [
        'With `return x`, the value is calculated before `finally` runs.',
        'An object can still be changed in `finally`.',
        '`return` in `finally` hides the exception. The compiler warns with `-Xlint:finally`.',
      ],
    },
    {
      title: 'Catch in the right place',
      level: 'advanced',
      language: 'java',
      filename: 'Importer.java',
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

public class Importer {
    record Row(String name, int amount) {}
    record Result(List<Row> rows, List<String> errors) {}

    /** One faulty row must not stop the import, therefore catch per row. */
    static Result importAll(List<String> lines) {
        List<Row> rows = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        for (int i = 0; i < lines.size(); i++) {
            try {
                String[] parts = lines.get(i).split(";");
                rows.add(new Row(parts[0], Integer.parseInt(parts[1].strip())));
            } catch (NumberFormatException | ArrayIndexOutOfBoundsException e) {
                errors.add("line " + (i + 1) + ": " + (e instanceof NumberFormatException ? "amount is not a number" : "amount is missing"));
            }
        }
        return new Result(rows, errors);
    }

    /** Repeats only errors that may be temporary. */
    static <T> T retry(int attempts, Supplier<T> action) {
        for (int i = 1; ; i++) {
            try { return action.get(); }
            catch (IllegalStateException e) {
                if (i == attempts) throw e;
                System.out.println("attempt " + i + " failed: " + e.getMessage());
            }
        }
    }

    public static void main(String[] args) {
        Result result = importAll(List.of("Asha;10", "Ben;x", "Chitra", "Dev; 5 "));
        System.out.println(result.rows().size() + " rows, " + result.errors());

        int[] calls = {0};
        System.out.println(retry(3, () -> { if (++calls[0] < 3) throw new IllegalStateException("busy"); return "done"; }));
    }
}`,
      output: `2 rows, [line 2: amount is not a number, line 3: amount is missing]
attempt 1 failed: busy
attempt 2 failed: busy
done`,
      runnable: true,
      steps: [
        'The position of the `try` determines what continues: inside the loop, only the row fails.',
        'All errors are collected with line numbers so that they can be corrected together.',
        'Unexpected exceptions are not caught. They should become visible.',
        'In a real application, there is a waiting time between attempts that gets longer.',
      ],
    },
  ],
  lineByLine: [
    { code: 'catch (A | B e)', note: 'Same handling for two types.' },
    { code: 'finally { }', note: 'Always, even with `return`.' },
    { code: 'throw e;', note: 'Passes the same exception on.' },
    { code: 'catch inside the loop', note: 'Only one element fails.' },
  ],
  realWorld: [
    'Importing files with faulty rows.',
    'Calls to other services with repetitions.',
    'Releasing locks.',
  ],
  mistakes: [
    { mistake: 'Empty `catch` block.', fix: 'The worst variant. At least log it, usually handle it.' },
    { mistake: '`catch (Exception e)` around everything.', fix: 'Also hides programming errors. Catch specifically.' },
    { mistake: '`e.printStackTrace()` in applications.', fix: 'Use a logger with context.' },
    { mistake: 'Exceptions instead of conditions: ending a loop with `ArrayIndexOutOfBoundsException`.', fix: 'Slow and hard to read. Check the condition.' },
  ],
  bestPractices: [
    'Keep the `try` block small.',
    'Catch where you can react.',
    'Either log or pass on, not both.',
    'State in the message what was attempted with which values.',
    'Test the error paths.',
  ],
  interview: [
    { level: 'beginner', question: 'What are try, catch and finally for?', answer: 'In `try` is code that can throw an exception. `catch` handles a certain type. `finally` contains cleaning up and is executed in every case, whether with or without an exception.' },
    { level: 'beginner', question: 'In what order must several catch blocks be arranged?', answer: 'From specific to general, for example first `FileNotFoundException`, then `IOException`. The other way round, the second would never be reached, and the compiler reports an error.' },
    { level: 'intermediate', question: 'Is finally always executed?', answer: 'Almost always: after normal execution, after a `catch`, with `return`, `break` and with unhandled exceptions. Not if the JVM is ended with `System.exit`, crashes, or the thread never leaves the `try` block.' },
    { level: 'intermediate', question: 'What is the result if both try and finally contain return?', answer: 'That of `finally`. It overwrites the other, and also makes a thrown exception disappear. Therefore there must never be a `return` in `finally`.' },
    { level: 'advanced', question: 'Why should an exception be either logged or passed on, but not both?', answer: 'If each layer logs and throws again, the same error appears five times in the log with different contexts. Searching becomes tedious, and counts and alarms are wrong. Lower layers should add information by wrapping and pass on the cause. The place that finally handles it logs once with everything. An exception to this is a boundary at which the context would be lost, such as when crossing into another system or thread. It also saves the costs of building and writing large stack traces.' },
    { level: 'scenario', question: 'A colleague says: "I put try-catch around everything, so the program never crashes." What do you answer?', answer: 'The program then continues in an unknown state, for example with half-changed data, which is often worse than stopping. Errors are no longer noticed. I show an example in which a caught `NullPointerException` leads to an order without items. I suggest: catch specifically where there is a reaction, translate at layer boundaries, and have one global handler at the edge that logs unexpected errors, informs the user and ends only this request.' },
    { level: 'production', question: 'A payment service occasionally books twice. You find a retry around a method that books and then sends a confirmation. Explain and solve it.', answer: 'If the booking succeeds but sending the confirmation fails, the exception triggers a repetition of everything, including the booking. Only safe steps may be repeated. Separate both: book in a transaction, and at the same time write a note "confirmation to be sent" in the same database (outbox). A separate process sends and may repeat. In addition, each booking receives a unique key, so that a second one with the same key has no effect. Repeat only temporary errors with a growing waiting time and an upper limit. Find the double bookings through amounts and times, and correct them. Test with a confirmation that fails.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Predicting', task: 'Predict the output of five methods with `return` in `try`, `catch` and `finally`.', expected: 'You justify each.' },
    { level: 'intermediate', title: 'Import', task: 'Write an import that collects up to ten errors and then stops.', expected: 'The message contains line, value and reason.' },
    { level: 'advanced', title: 'Retry', task: 'Extend `retry` with a waiting time that doubles and a list of exceptions that may be repeated.', expected: 'Tests need no real waiting time.' },
  ],
  quiz: [
    { question: 'Which order is right?', options: ['Exception, then IOException', 'FileNotFoundException, then IOException', 'Any', 'finally, then catch'], answer: 1, explanation: 'The specific type comes first.' },
    { question: 'What does return in finally do?', options: ['Nothing', 'It speeds things up', 'It overwrites results and swallows exceptions', 'It does not compile'], answer: 2, explanation: 'A `return` in finally replaces the try block\'s result and silently discards any exception being thrown.' },
    { question: 'Which catch block is executed if several match?', options: ['All', 'The first matching one', 'The last one', 'The shortest one'], answer: 1, explanation: 'After that, `finally` follows.' },
  ],
  diagrams: [],
};
