import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'throw-vs-throws',
  title: 'throw vs throws',
  level: 'intermediate',
  minutes: 15,
  summary: 'Throwing exceptions and declaring them: the difference, the path through the call chain, and when to catch and when to pass on.',

  definition: [
    '`throw` triggers an exception in the body of a method. `throws` in the head announces which exceptions may occur.',
  ],
  why: [
    'Methods must be able to reject invalid values and report problems to the place that can deal with them.',
  ],
  internals: [
    '`throw new IllegalArgumentException("...")` ends the method immediately.',
    '`throws IOException, SQLException` is only an announcement. It throws nothing itself.',
    'Checked exceptions must be declared or caught. For unchecked ones, `throws` is optional, but can be described with `@throws` in Javadoc.',
    'Propagation: without a suitable `catch`, the exception goes to the caller, from there further, up to `main` or the end of the thread.',
    'After `throw`, no further instruction in the same block is reachable.',
    'When overriding, no broader checked exceptions may be added.',
    'Passing on: `throw e;` keeps the original place. `throw new X("...", e)` adds context.',
  ],
  syntax: [
    {
      title: 'Both',
      level: 'intermediate',
      language: 'java',
      code: `static int parseAge(String text) throws IOException {        // announces
    if (text == null) throw new IllegalArgumentException("text is missing");   // triggers (unchecked)
    if (text.isEmpty()) throw new EOFException("no data");                     // triggers (checked, is an IOException)
    return Integer.parseInt(text);
}`,
    },
  ],
  examples: [
    {
      title: 'Rejecting invalid values',
      level: 'beginner',
      language: 'java',
      filename: 'ThrowDemo.java',
      code: `public class ThrowDemo {
    static void register(String name, int age) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("name is missing");
        if (age < 18) throw new IllegalArgumentException("minimum age is 18, was " + age);
        System.out.println(name + " registered");
    }

    public static void main(String[] args) {
        register("Asha", 20);
        for (Object[] input : new Object[][] {{"", 20}, {"Ben", 15}}) {
            try {
                register((String) input[0], (int) input[1]);
            } catch (IllegalArgumentException e) {
                System.out.println("rejected: " + e.getMessage());
            }
        }
    }
}`,
      output: `Asha registered
rejected: name is missing
rejected: minimum age is 18, was 15`,
      runnable: true,
      steps: [
        'The method reports the reason, and the caller decides what happens with it.',
        'The message contains the faulty value.',
      ],
    },
    {
      title: 'Propagation',
      level: 'intermediate',
      language: 'java',
      filename: 'Propagation.java',
      code: `import java.io.IOException;

public class Propagation {
    static void read() throws IOException {
        System.out.println("read: before");
        throw new IOException("connection lost");
    }
    static void load() throws IOException {
        System.out.println("load: before");
        read();
        System.out.println("load: never reached");
    }
    static void show() {
        try {
            load();
        } catch (IOException e) {
            System.out.println("show: " + e.getMessage());
            System.out.println("path: " + e.getStackTrace()[0].getMethodName() + " <- " + e.getStackTrace()[1].getMethodName() + " <- " + e.getStackTrace()[2].getMethodName());
        }
        System.out.println("show: continues");
    }

    public static void main(String[] args) { show(); }
}`,
      output: `load: before
read: before
show: connection lost
path: read <- load <- show
show: continues`,
      runnable: true,
      steps: [
        '`load` cannot do anything about the error, so it passes it on with `throws`.',
        '`show` can inform the user, therefore it catches.',
        'The stack trace records the path.',
      ],
    },
    {
      title: 'Adding context and cleaning up',
      level: 'advanced',
      language: 'java',
      filename: 'Context.java',
      code: `import java.util.Objects;

public class Context {
    static class ImportException extends Exception {                       // checked: the caller should react
        final int line;
        ImportException(int line, Throwable cause) { super("line " + line + " cannot be imported", cause); this.line = line; }
    }

    static int parse(String text) { return Integer.parseInt(Objects.requireNonNull(text, "text")); }

    static int sum(String... lines) throws ImportException {
        int sum = 0;
        for (int i = 0; i < lines.length; i++) {
            try { sum += parse(lines[i]); }
            catch (NumberFormatException | NullPointerException e) { throw new ImportException(i + 1, e); }
        }
        return sum;
    }

    /** @throws IllegalStateException if the account is blocked (unchecked, only documented) */
    static void withdraw(boolean blocked) { if (blocked) throw new IllegalStateException("account is blocked"); }

    public static void main(String[] args) {
        try {
            System.out.println(sum("1", "2"));
            System.out.println(sum("1", "two"));
        } catch (ImportException e) {
            System.out.println(e.getMessage() + " <- " + e.getCause().getMessage());
            System.out.println("jump to line " + e.line);
        }
        try { sum((String) null); } catch (ImportException e) { System.out.println(e.getCause()); }
        try { withdraw(true); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `3
line 2 cannot be imported <- For input string: "two"
jump to line 2
java.lang.NullPointerException: text
account is blocked`,
      runnable: true,
      steps: [
        'The exception contains not only text but also data that the caller can use.',
        'Each level adds what it knows: the lower one the faulty text, the upper one the line.',
        '`requireNonNull` throws immediately with a name instead of failing somewhere later.',
      ],
    },
  ],
  lineByLine: [
    { code: 'throw new X("...")', note: 'Triggers, in the body.' },
    { code: 'throws X, Y', note: 'Announces, in the head.' },
    { code: 'throw new X("...", e)', note: 'New exception with cause.' },
    { code: '@throws X if ...', note: 'Documentation for unchecked ones.' },
  ],
  realWorld: [
    'Checks at the beginning of public methods.',
    'Interfaces of libraries with declared exceptions.',
    'Passing errors from the database up to the response for the user.',
  ],
  mistakes: [
    { mistake: '`throws Exception` at every method.', fix: 'Says nothing and forces callers to catch everything. State specifically.' },
    { mistake: '`throw new Exception("error")`.', fix: 'Too general. Choose a suitable type.' },
    { mistake: '`main` with `throws` in applications for users.', fix: 'They see a stack trace. Catch and explain.' },
    { mistake: '`throw` for normal results, for example "no search result".', fix: 'Return an empty list.' },
  ],
  bestPractices: [
    'Check parameters as early as possible.',
    'Choose existing types: `IllegalArgumentException`, `IllegalStateException`.',
    'Messages with the expected and actual value.',
    'Describe thrown exceptions in Javadoc.',
    'Catch at the highest place that can react sensibly.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between throw and throws?', answer: '`throw` is an instruction in the body that actually triggers an exception. `throws` is in the head of the method and announces which exceptions it may pass on to the caller.' },
    { level: 'beginner', question: 'What is exception propagation?', answer: 'If an exception is not caught in a method, it is passed on to the caller, and from there further up until a suitable `catch` is found. If there is none, the thread ends with a stack trace.' },
    { level: 'intermediate', question: 'Does an unchecked exception have to be declared with throws?', answer: 'No. The compiler requires this only for checked ones. It is useful to describe it in Javadoc with `@throws`, so that callers know the conditions.' },
    { level: 'intermediate', question: 'When do you use IllegalArgumentException, and when IllegalStateException?', answer: '`IllegalArgumentException` if a passed value is unsuitable, for example a negative age: the caller can change the value. `IllegalStateException` if the object is in a state in which the action is not permitted, for example withdrawing from a blocked account, regardless of the argument.' },
    { level: 'advanced', question: 'What does "fail fast" mean, and why is it important?', answer: 'Recognising an error as early as possible and reporting it clearly, instead of continuing with invalid values. A constructor that rejects `null` shows the cause in the stack trace. If `null` is stored, a `NullPointerException` follows hours later in a completely different place. Failing early prevents faulty data from being stored or sent on. Tools: checks at the beginning of public methods, `Objects.requireNonNull`, immutable objects, checking the configuration at the start. At the outermost edge, for example with one of 1,000 messages, the failure should be limited to this unit.' },
    { level: 'scenario', question: 'A method declares throws Exception. Your code has to catch Exception and accidentally hides a NullPointerException. What do you do?', answer: 'If I can change the method, I declare the specific types it really throws. If it is from a library, I first let programming errors pass: `catch (RuntimeException e) { throw e; } catch (Exception e) { ... }`. Then only checked ones are handled. I encapsulate the library in a class of my own that translates into suitable exceptions, so that the rest of the application does not have this problem. I also write a test with `null` so that the error becomes visible.' },
    { level: 'production', question: 'In a service with ten layers, the log shows only "Error: null" when ordering fails. How do you make errors traceable?', answer: '"null" arises when only `getMessage()` is logged of an exception without a message, such as some `NullPointerException`s. First log the entire exception: `log.error("order {} failed", id, e)`. Then search for places at which exceptions are replaced without the cause: `throw new X("error")` in a `catch` without passing `e`. Correct them and add context, such as order number and step. Log only at the edge. Give each request an id that appears in all log lines and in the message to the user. Introduce rules of static analysis for lost causes and empty blocks. Then provoke a few errors in the test environment and check whether someone who does not know the code can find the cause from the log.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Checks', task: 'Write a constructor with four checks and understandable messages.', expected: 'Each is tested.' },
    { level: 'intermediate', title: 'Following the path', task: 'Draw the path of an exception through five methods, two of them with `finally`.', expected: 'The predicted outputs are right.' },
    { level: 'advanced', title: 'Adding context', task: 'Write three layers in which each adds one piece of information.', expected: 'The final log contains everything that is needed for correction.' },
  ],
  quiz: [
    { question: 'Where is throws?', options: ['In the body of the method', 'In the head of the method', 'Before the class', 'In the catch block'], answer: 1, explanation: '`throw` is in the body.' },
    { question: 'What happens without a suitable catch?', options: ['The exception is ignored', 'The program waits', 'The exception goes to the caller', 'The method is repeated'], answer: 2, explanation: 'Up to the end of the thread.' },
    { question: 'Which exception fits a negative age as a parameter?', options: ['IOException', 'IllegalStateException', 'IllegalArgumentException', 'Error'], answer: 2, explanation: 'The value passed is unsuitable.' },
  ],
  diagrams: [],
};
