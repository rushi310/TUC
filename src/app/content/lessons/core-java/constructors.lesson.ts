import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'constructors',
  title: 'Constructors',
  level: 'beginner',
  minutes: 20,
  summary: 'Creating objects with valid start values: default and parameterised constructors, overloading, and chaining with this().',

  definition: [
    'A constructor is executed when an object is created with `new`. It has the name of the class and no return type.',
  ],
  why: [
    'An object without values is not usable yet. With constructors, it is complete from the beginning and cannot be forgotten half-finished.',
  ],
  internals: [
    'If no constructor is written, the compiler creates an empty one without parameters (default constructor).',
    'As soon as one is written, the automatic one no longer exists.',
    'Constructors can be overloaded.',
    '`this(...)` calls another constructor of the same class and, in Java 21, must be the first instruction.',
    '`super(...)` calls that of the parent class. If neither is stated, the compiler inserts `super()`.',
    '`final` fields must be set at the latest by the end of every constructor.',
    'Invalid values: throw an exception, so that no faulty object arises.',
    'Alternatives for many or optional values: static factory methods, builders and records.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `class Product {
    final String name;
    final int cents;

    Product(String name, int cents) {
        this.name = name;
        this.cents = cents;
    }
    Product(String name) { this(name, 0); }       // calls the other one
}
new Product("Pen", 150);
new Product("Sample");`,
    },
  ],
  examples: [
    {
      title: 'From default to parameters',
      level: 'beginner',
      language: 'java',
      filename: 'ConstructorDemo.java',
      code: `public class ConstructorDemo {
    static class Empty {                      // no constructor: the compiler adds Empty() {}
        int value;
        String text;
    }

    static class Student {
        String name;
        int age;
        Student(String name, int age) {
            this.name = name;
            this.age = age;
            System.out.println("creating " + name);
        }
    }

    public static void main(String[] args) {
        Empty e = new Empty();
        System.out.println(e.value + " " + e.text);
        Student asha = new Student("Asha", 21);
        System.out.println(asha.name + " " + asha.age);
        // new Student();      error: the default constructor no longer exists
    }
}`,
      output: `0 null
creating Asha
Asha 21`,
      runnable: true,
      steps: [
        '`this.name` is the field, `name` the parameter.',
        'Whoever creates a `Student` must state name and age. Forgetting is not possible.',
      ],
    },
    {
      title: 'Overloading and chaining',
      level: 'intermediate',
      language: 'java',
      filename: 'Room.java',
      code: `public class Room {
    private final String name;
    private final int seats;
    private final boolean projector;

    Room(String name, int seats, boolean projector) {
        if (name == null || name.isBlank()) throw new IllegalArgumentException("name is missing");
        if (seats < 1) throw new IllegalArgumentException("seats must be positive, was " + seats);
        this.name = name.strip();
        this.seats = seats;
        this.projector = projector;
    }

    Room(String name, int seats) { this(name, seats, false); }

    Room(String name) { this(name, 10); }

    @Override public String toString() { return name + " (" + seats + (projector ? ", projector)" : ")"); }

    public static void main(String[] args) {
        System.out.println(new Room("Blue", 20, true));
        System.out.println(new Room("Green"));
        for (int seats : new int[] {5, 0}) {
            try { System.out.println(new Room("Red", seats)); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
        }
    }
}`,
      output: `Blue (20, projector)
Green (10)
Red (5)
seats must be positive, was 0`,
      runnable: true,
      steps: [
        'The checks are in one place. The shorter constructors only add default values.',
        'A room with 0 seats can never exist, regardless of which constructor is used.',
      ],
    },
    {
      title: 'Factory methods, builder and a trap',
      level: 'advanced',
      language: 'java',
      filename: 'Creation.java',
      code: `import java.util.List;

public class Creation {
    /** Names say what is meant. A constructor Temperature(double) could not distinguish both. */
    record Temperature(double celsius) {
        Temperature { if (celsius < -273.15) throw new IllegalArgumentException("below absolute zero"); }
        static Temperature ofCelsius(double c) { return new Temperature(c); }
        static Temperature ofFahrenheit(double f) { return new Temperature((f - 32) * 5 / 9); }
    }

    /** Builder: many optional values, readable at the call. */
    static final class Mail {
        final String to, subject; final List<String> copies; final boolean urgent;
        private Mail(Builder b) { to = b.to; subject = b.subject; copies = List.copyOf(b.copies); urgent = b.urgent; }
        static Builder to(String to) { return new Builder(to); }
        static final class Builder {
            private final String to; private String subject = "(no subject)"; private List<String> copies = List.of(); private boolean urgent;
            private Builder(String to) { this.to = to; }
            Builder subject(String s) { subject = s; return this; }
            Builder copies(String... c) { copies = List.of(c); return this; }
            Builder urgent() { urgent = true; return this; }
            Mail build() { return new Mail(this); }
        }
    }

    /** Trap: the parent constructor calls a method that is overridden in the child. */
    static class Parent { Parent() { init(); } void init() {} }
    static class Child extends Parent {
        private String text = "ready";
        @Override void init() { System.out.println("in init: " + text); }
    }

    public static void main(String[] args) {
        System.out.println(Temperature.ofFahrenheit(212) + " " + Temperature.ofCelsius(20));
        Mail mail = Mail.to("asha@example.com").subject("Hello").copies("ben@example.com").urgent().build();
        System.out.println(mail.to + " | " + mail.subject + " | " + mail.copies + " | " + mail.urgent);
        System.out.println("after creation: " + new Child().text);
    }
}`,
      output: `Temperature[celsius=100.0] Temperature[celsius=20.0]
asha@example.com | Hello | [ben@example.com] | true
in init: null
after creation: ready`,
      runnable: true,
      steps: [
        'Two constructors with one `double` each would not be possible. Factory methods have names.',
        'With `new Mail("a", "b", null, true)`, nobody would know what the values mean. The builder names them.',
        'In `init`, `text` is still `null`: the parent\'s part is created first, and only then are the fields of the child set. Never call overridable methods in a constructor.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Student(String name, int age) { }', note: 'Constructor: name of the class, no return type.' },
    { code: 'this(name, 10);', note: 'Passes on to another constructor.' },
    { code: 'static X of(...)', note: 'Factory method with a meaningful name.' },
    { code: 'X.builder()...build()', note: 'Step by step creation.' },
  ],
  realWorld: [
    'Every class with mandatory values.',
    '`List.of`, `LocalDate.of` and `Optional.empty` are factory methods.',
    'Builders for requests and configuration, for example `HttpRequest.newBuilder()`.',
  ],
  mistakes: [
    { mistake: 'Writing a return type: `void Student(...)`.', fix: 'Then it is an ordinary method and is not called by `new`.' },
    { mistake: '`name = name;` without `this`.', fix: 'Assigns the parameter to itself. The field remains `null`.' },
    { mistake: 'Expecting the default constructor although another one is written.', fix: 'Add it explicitly if necessary.' },
    { mistake: 'Work such as network access in the constructor.', fix: 'Hard to test. Use a method or factory.' },
  ],
  bestPractices: [
    'Check all values in the constructor.',
    'Make fields `final`.',
    'One main constructor, the others pass on to it.',
    'From about four parameters, use a builder or a parameter object.',
    'Use records for pure data.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a constructor?', answer: 'A special block that is executed when an object is created with `new`. It has the same name as the class, no return type, and usually sets the start values of the fields.' },
    { level: 'beginner', question: 'What is a default constructor?', answer: 'If you write no constructor, the compiler creates one without parameters that only calls the parent constructor. As soon as you write your own, the automatic one is no longer generated.' },
    { level: 'intermediate', question: 'What does this() do in a constructor?', answer: 'It calls another constructor of the same class, for example to set default values. In Java 21, it must be the first instruction. This keeps checks and assignments in a single place.' },
    { level: 'intermediate', question: 'Can a constructor be private, and what for?', answer: 'Yes. Then objects can be created only within the class, for example through static factory methods, with the singleton pattern or a builder. Utility classes such as `Math` also have a private constructor so that nobody creates an object of them.' },
    { level: 'advanced', question: 'In what order are fields, initializer blocks and constructors executed with inheritance?', answer: 'First the static parts of the parent and then of the child, once when loading the class. For each object: memory with default values, then the fields and initializer blocks of the parent in the order of the source code, then its constructor, then the fields and blocks of the child, finally its constructor. This is why a method called in the parent constructor and overridden in the child sees the child\'s fields still with default values. From Java 25, instructions may be before `super(...)`, for example to check arguments, as long as the object itself is not used yet.' },
    { level: 'scenario', question: 'After new Student("Asha"), getName() returns null. The constructor is Student(String name) { name = name; }. What is the problem?', answer: 'The parameter hides the field, and the instruction assigns the parameter to itself. The field keeps its default value `null`. Correct it with `this.name = name`. If the field were `final`, the compiler would have reported the missing assignment, which is a good reason to use `final`. The development environment also warns of a self-assignment. A test that checks all values after creation would have found it immediately.' },
    { level: 'production', question: 'A class Report has a constructor with 11 parameters, six of them boolean and String. In production, two values were swapped. How do you improve it?', answer: 'The compiler cannot recognise swapping if the types are the same. First secure the faulty place with a test and correct the data. Then give the parameters meaning: group those that belong together into small types such as `Period(from, to)`, replace `boolean` by enums such as `Orientation.LANDSCAPE`, and use own types for ids. What remains is created with a builder whose mandatory values are in its first call. Convert the callers step by step, and mark the old constructor with `@Deprecated` before removing it. Also check whether a class that needs 11 settings has too many tasks.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Valid objects', task: 'Write a class `Date` with day, month and year that rejects invalid values.', expected: 'February 30th leads to an understandable exception.' },
    { level: 'intermediate', title: 'Chaining', task: 'Add two shorter constructors to a class with four fields by passing on.', expected: 'The check exists only once.' },
    { level: 'advanced', title: 'Builder', task: 'Write a builder for a pizza with size, toppings and optional notes.', expected: '`build()` fails without a size.' },
  ],
  quiz: [
    { question: 'What return type does a constructor have?', options: ['void', 'The class', 'None', 'Object'], answer: 2, explanation: 'With a return type, it would be a method.' },
    { question: 'When does the compiler create a default constructor?', options: ['Always', 'Only if none is written', 'Only with public classes', 'Never'], answer: 1, explanation: 'Your own one replaces it.' },
    { question: 'What does this(5) do as the first line of a constructor?', options: ['It sets a field', 'It creates another object', 'It calls another constructor of the same class', 'It calls the parent'], answer: 2, explanation: 'The parent would be called with `super(5)`.' },
  ],
  diagrams: [],
};
