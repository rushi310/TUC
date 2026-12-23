import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'custom-exceptions',
  title: 'Custom Exceptions',
  level: 'intermediate',
  minutes: 20,
  summary: 'Designing your own exception classes: when they are worthwhile, how they are built, and the practice cases invalid age, insufficient balance and invalid student number.',

  definition: [
    'A custom exception is a class that extends `RuntimeException` (unchecked) or `Exception` (checked).',
  ],
  why: [
    'It gives a problem of your domain a name. Callers can catch it specifically and read data from it instead of searching in texts.',
  ],
  internals: [
    'Worthwhile if someone should react specifically, if data must be passed on, or at the boundary of a module.',
    'Not worthwhile if a standard exception says the same, for example `IllegalArgumentException`.',
    'Constructors: at least message and message with cause.',
    'Additional data as `final` fields: balance, requested amount, number.',
    'Name ends with `Exception` and describes the problem, not the technology.',
    'A common base class per application makes it possible to handle all together.',
    'Creating a stack trace costs time. Exceptions are for exceptional cases.',
  ],
  syntax: [
    {
      title: 'Structure',
      level: 'intermediate',
      language: 'java',
      code: `public class InsufficientBalanceException extends RuntimeException {
    private final long missingCents;
    public InsufficientBalanceException(long balance, long requested) {
        super("balance " + balance + " is not enough for " + requested);
        this.missingCents = requested - balance;
    }
    public long missingCents() { return missingCents; }
}`,
    },
  ],
  examples: [
    {
      title: 'Invalid age',
      level: 'beginner',
      language: 'java',
      filename: 'AgeCheck.java',
      code: `public class AgeCheck {
    static class InvalidAgeException extends RuntimeException {
        InvalidAgeException(int age) { super("age must be between 0 and 130, was " + age); }
    }

    static int checkAge(int age) {
        if (age < 0 || age > 130) throw new InvalidAgeException(age);
        return age;
    }

    public static void main(String[] args) {
        System.out.println(checkAge(30));
        try {
            checkAge(200);
        } catch (InvalidAgeException e) {
            System.out.println(e.getMessage());
        }
    }
}`,
      output: `30
age must be between 0 and 130, was 200`,
      runnable: true,
      steps: [
        'The class consists only of a constructor. The text is created in one place.',
        'For a simple check, `IllegalArgumentException` would also be enough. The own class is worthwhile if it is caught specifically.',
      ],
    },
    {
      title: 'Insufficient balance with data',
      level: 'intermediate',
      language: 'java',
      filename: 'Balance.java',
      code: `public class Balance {
    static class InsufficientBalanceException extends Exception {           // checked: the caller should offer an alternative
        private final long missing;
        InsufficientBalanceException(long balance, long requested) {
            super("balance " + balance + ", requested " + requested);
            missing = requested - balance;
        }
        long missing() { return missing; }
    }

    static class Account {
        private long balance;
        Account(long balance) { this.balance = balance; }
        void withdraw(long cents) throws InsufficientBalanceException {
            if (cents > balance) throw new InsufficientBalanceException(balance, cents);
            balance -= cents;
        }
        long balance() { return balance; }
    }

    static String buy(Account account, long price) {
        try {
            account.withdraw(price);
            return "bought, left " + account.balance();
        } catch (InsufficientBalanceException e) {
            return "please top up " + e.missing() + " cents";
        }
    }

    public static void main(String[] args) {
        Account account = new Account(1000);
        System.out.println(buy(account, 700));
        System.out.println(buy(account, 700));
    }
}`,
      output: `bought, left 300
please top up 400 cents`,
      runnable: true,
      steps: [
        '`missing()` delivers a number with which the interface can calculate. Parsing it from the text would be fragile.',
        'The balance remains unchanged after a failed attempt, since the check comes first.',
      ],
    },
    {
      title: 'A hierarchy for an application',
      level: 'advanced',
      language: 'java',
      filename: 'StudentErrors.java',
      code: `import java.util.Map;
import java.util.function.Supplier;

public class StudentErrors {
    /** Common basis: stable code for machines, text for people. */
    static abstract class AppException extends RuntimeException {
        private final String code;
        AppException(String code, String message) { super(message); this.code = code; }
        AppException(String code, String message, Throwable cause) { super(message, cause); this.code = code; }
        String code() { return code; }
        abstract int status();
    }
    static class StudentNotFoundException extends AppException {
        StudentNotFoundException(String id) { super("STUDENT_NOT_FOUND", "no student with number " + id); }
        @Override int status() { return 404; }
    }
    static class InvalidStudentIdException extends AppException {
        InvalidStudentIdException(String id, Throwable cause) { super("INVALID_STUDENT_ID", "'" + id + "' is not a student number", cause); }
        @Override int status() { return 400; }
    }

    static final Map<Integer, String> STUDENTS = Map.of(7, "Asha");

    static String find(String id) {
        int number;
        try { number = Integer.parseInt(id); } catch (NumberFormatException e) { throw new InvalidStudentIdException(id, e); }
        String name = STUDENTS.get(number);
        if (name == null) throw new StudentNotFoundException(id);
        return name;
    }

    static String respond(Supplier<String> action) {                        // one place for all
        try { return "200 " + action.get(); }
        catch (AppException e) { return e.status() + " " + e.code() + ": " + e.getMessage(); }
        catch (RuntimeException e) { return "500 INTERNAL: please try again later"; }        // no details to the outside
    }

    public static void main(String[] args) {
        System.out.println(respond(() -> find("7")));
        System.out.println(respond(() -> find("8")));
        System.out.println(respond(() -> find("abc")));
        System.out.println(respond(() -> { throw new NullPointerException("secret table name"); }));
    }
}`,
      output: `200 Asha
404 STUDENT_NOT_FOUND: no student with number 8
400 INVALID_STUDENT_ID: 'abc' is not a student number
500 INTERNAL: please try again later`,
      runnable: true,
      steps: [
        'The code is stable and can be evaluated by programs. The text may be changed and translated.',
        'Expected errors deliver their text, unexpected ones only a neutral message. The details belong in the log.',
        'A new kind of error is one class. The central handling remains the same.',
      ],
    },
  ],
  lineByLine: [
    { code: 'extends RuntimeException', note: 'Unchecked exception.' },
    { code: 'super(message, cause)', note: 'Passes on the text and the cause.' },
    { code: 'final fields', note: 'Data for the caller.' },
    { code: 'String code()', note: 'Stable identification for machines.' },
  ],
  realWorld: [
    'Error codes in REST interfaces.',
    'Distinguishing expected and unexpected errors.',
    'Libraries with their own base exception.',
  ],
  mistakes: [
    { mistake: 'One class for every error text.', fix: 'Dozens of classes without benefit. One class with data is enough.' },
    { mistake: 'Evaluating the message with `contains`.', fix: 'Breaks when the text changes. Use type or code.' },
    { mistake: 'No constructor with cause.', fix: 'Original information is lost.' },
    { mistake: 'Secrets in the message.', fix: 'They end up in logs or with the user.' },
  ],
  bestPractices: [
    'First check whether a standard exception is sufficient.',
    'Unchecked as the standard.',
    'Create the text in the class.',
    'Use a common base class per application.',
    'Describe when it occurs.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you create a custom exception?', answer: 'Write a class that extends `RuntimeException` for an unchecked or `Exception` for a checked one, with constructors that pass the message and possibly the cause to `super`. It is then triggered with `throw new MyException(...)`.' },
    { level: 'beginner', question: 'When is an own exception class worthwhile?', answer: 'When callers should react to exactly this problem, when additional data must be passed on, or to hide technical details at the boundary of a module. For ordinary invalid parameters, `IllegalArgumentException` is sufficient.' },
    { level: 'intermediate', question: 'Should a custom exception extend Exception or RuntimeException?', answer: '`Exception` if the immediate caller is expected to react and the compiler should enforce it. `RuntimeException` for programming errors and if most callers only pass it on. In web applications with central handling, unchecked is usual.' },
    { level: 'intermediate', question: 'Why should an exception contain data as fields?', answer: 'So the caller can work with them, for example calculate the missing amount or offer another number. Reading from the text is error-prone and breaks as soon as it is reworded or translated.' },
    { level: 'advanced', question: 'Exceptions are considered expensive. What does that mean, and when does it matter?', answer: 'The expensive part is recording the stack trace when creating, which goes over all frames, from about a microsecond to tens of microseconds with deep stacks. Throwing over many levels also costs. For real exceptional cases, this is irrelevant. It matters if exceptions are used for normal results, for example thousands per second when checking inputs. Then a return value is better. For special cases, the constructor of `Exception` with `writableStackTrace = false` can switch off the recording, but then information for troubleshooting is missing. Measure first.' },
    { level: 'scenario', question: 'A test checks: assertEquals("no student with number 8", e.getMessage()). After translating the application, 60 tests fail. What do you change?', answer: 'The tests are bound to the wording. I check the type and the data: `assertThrows(StudentNotFoundException.class, ...)` and `assertEquals("8", e.id())` or the code. The wording is tested in one or two places at most, where the texts are created. Exceptions should contain no finished text for users but a code and values. The interface then translates them into the language of the user. The message of the exception remains in English for logs.' },
    { level: 'production', question: 'You take over an application with 140 exception classes, yet all errors appear as "unknown error". How do you tidy up?', answer: 'First look at what happens at the edge: probably the central handler only knows `Exception`. I introduce a base class with a code and status and let the existing classes that concern users extend it, beginning with the most frequent ones from the logs. The handler then delivers understandable answers. Next, reduce: classes that nobody catches specifically are merged, for example 20 variants of "not found" into one with type and id. Standard exceptions replace pure parameter checks. I document the list of codes as part of the interface, with a test that each code is described. During the change, old codes remain valid. Success is measured by the share of "unknown" in the logs.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Three cases', task: 'Write exceptions for invalid age, insufficient balance and invalid student number with data.', expected: 'Callers react without reading the text.' },
    { level: 'intermediate', title: 'Central handling', task: 'Write a method that translates all exceptions of your application into codes and statuses.', expected: 'Unexpected ones reveal no details.' },
    { level: 'advanced', title: 'Reducing', task: 'Merge five similar exception classes into a sensible number.', expected: 'Each remaining one is caught somewhere or has its own status.' },
  ],
  quiz: [
    { question: 'What makes a custom exception unchecked?', options: ['extends Exception', 'extends RuntimeException', 'The annotation @Unchecked', 'No constructor'], answer: 1, explanation: 'Everything below `RuntimeException` is unchecked.' },
    { question: 'How should callers evaluate an exception?', options: ['By the text', 'By type, code or fields', 'By the length of the stack trace', 'By the line number'], answer: 1, explanation: 'Message texts can change or be translated, so callers should rely on the exception type, an error code or fields.' },
    { question: 'What does not belong in the message for users?', options: ['What they can do', 'An error number', 'Internal details such as table names', 'An understandable description'], answer: 2, explanation: 'They belong in the log.' },
  ],
  diagrams: [],
};
