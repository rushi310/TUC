import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'records',
  title: 'Records',
  level: 'advanced',
  minutes: 15,
  summary: 'Immutable data carriers in one line: components, compact constructors, own methods, limits, and comparison with Lombok.',

  definition: [
    'A record is a class for immutable data. From `record Point(int x, int y) {}`, the compiler creates fields, constructor, access methods, `equals`, `hashCode` and `toString`.',
  ],
  why: [
    'A data class with five fields used to need 60 lines, in which errors could hide.',
  ],
  internals: [
    'Components are `private final`. Access with `x()` and not `getX()`.',
    'Compact constructor: without a parameter list, for checking and normalising. The assignment happens automatically at the end.',
    'Permitted: methods, static fields and methods, implementing interfaces, generic parameters, nested and local records.',
    'Not permitted: extending classes, further instance fields, setters. Records are `final`.',
    'Immutability is shallow: a list inside can be changed. Copy it with `List.copyOf`.',
    'Pattern matching takes records apart.',
    'Unsuitable as JPA entities, suitable for DTOs, keys, results and value objects.',
    'Lombok\'s `@Value` or `@Data` generates similar things with a compiler plugin, and also offers changeable classes and builders.',
  ],
  syntax: [
    {
      title: 'Structure',
      level: 'advanced',
      language: 'java',
      code: `record Money(long cents, String currency) {
    Money {                                                    // compact constructor
        if (cents < 0) throw new IllegalArgumentException("negative");
        currency = currency.toUpperCase();                     // changes the parameter, then it is assigned
    }
    Money(long cents) { this(cents, "EUR"); }                  // further constructor
    Money plus(Money other) { return new Money(cents + other.cents, currency); }
    static final Money ZERO = new Money(0);
}`,
    },
  ],
  examples: [
    {
      title: 'What a record brings along',
      level: 'beginner',
      language: 'java',
      filename: 'RecordBasics.java',
      code: `import java.util.*;

public class RecordBasics {
    record Book(String title, int pages) {}

    public static void main(String[] args) {
        Book a = new Book("Java", 300), b = new Book("Java", 300);
        System.out.println(a);
        System.out.println(a.title() + " " + a.pages());
        System.out.println(a.equals(b) + " " + (a == b) + " " + (a.hashCode() == b.hashCode()));
        System.out.println(new HashSet<>(List.of(a)).contains(b));
        // a.pages = 5;      error: cannot assign a value to final variable pages
        record Pair(String left, int right) {}                 // local record for an intermediate result
        System.out.println(new Pair("x", 1));
    }
}`,
      output: `Book[title=Java, pages=300]
Java 300
true false true
true
Pair[left=x, right=1]`,
      runnable: true,
      steps: [
        'Two records with the same values are equal.',
        'Everything is generated from the line with the components. A new field is automatically considered everywhere.',
      ],
    },
    {
      title: 'Checking and changing',
      level: 'intermediate',
      language: 'java',
      filename: 'RecordValidation.java',
      code: `import java.util.*;

public class RecordValidation {
    record Email(String value) {
        Email {
            value = value.strip().toLowerCase(Locale.ROOT);
            if (!value.matches("[^@\\\\s]+@[^@\\\\s]+")) throw new IllegalArgumentException("invalid email: " + value);
        }
        String domain() { return value.substring(value.indexOf('@') + 1); }
    }
    record Customer(int id, String name, Email email, List<String> tags) implements Comparable<Customer> {
        Customer { Objects.requireNonNull(name, "name"); tags = List.copyOf(tags); }
        static Customer of(int id, String name, String email) { return new Customer(id, name, new Email(email), List.of()); }
        Customer withName(String name) { return new Customer(id, name, email, tags); }
        @Override public int compareTo(Customer o) { return name.compareTo(o.name); }
    }

    public static void main(String[] args) {
        Customer c = Customer.of(1, "Asha", " Asha@Example.com ");
        System.out.println(c.email() + " " + c.email().domain());
        System.out.println(c.withName("Asha Rao").name() + " | " + c.name());
        try { new Email("nothing"); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
        List<String> tags = new ArrayList<>(List.of("new"));
        Customer tagged = new Customer(2, "Ben", new Email("b@x.de"), tags);
        tags.add("hacked");
        System.out.println(tagged.tags());
    }
}`,
      output: `Email[value=asha@example.com] example.com
Asha Rao | Asha
invalid email: nothing
[new]`,
      runnable: true,
      steps: [
        'An `Email` object is always valid and normalised. The type proves it everywhere.',
        '"Changing" means a new object with one different value.',
        '`List.copyOf` protects against later changes.',
      ],
    },
    {
      title: 'Limits and comparison',
      level: 'advanced',
      language: 'java',
      filename: 'RecordLimits.java',
      code: `import java.util.*;

public class RecordLimits {
    record Shallow(int[] data, Date date) {}
    record User(String name, String password) { @Override public String toString() { return "User[name=" + name + ", password=***]"; } }
    record Node<T>(T value, Node<T> next) {                                   // generic and recursive
        int length() { return next == null ? 1 : 1 + next.length(); }
    }
    sealed interface Shape permits Circle, Square {}
    record Circle(double r) implements Shape {}
    record Square(double side) implements Shape {}
    record Line(Shape from, Shape to) {}

    static String describe(Object o) {
        return switch (o) {
            case Line(Circle(var r), Square(var s)) -> "circle " + r + " to square " + s;      // nested
            case Line(var a, var b) -> "other line";
            default -> "no line";
        };
    }

    public static void main(String[] args) {
        Shallow s = new Shallow(new int[] {1}, new Date(0));
        s.data()[0] = 99;                                                      // the content can be changed
        System.out.println(s.data()[0] + " " + new Shallow(new int[] {1}, null).equals(new Shallow(new int[] {1}, null)));
        System.out.println(new User("asha", "secret"));
        System.out.println(new Node<>("a", new Node<>("b", null)).length());
        System.out.println(describe(new Line(new Circle(1), new Square(2))) + ", " + describe(new Line(new Square(1), new Square(2))));
        System.out.println(Arrays.stream(User.class.getRecordComponents()).map(c -> c.getName() + ":" + c.getType().getSimpleName()).toList());
        System.out.println(User.class.getSuperclass().getSimpleName() + " " + java.lang.reflect.Modifier.isFinal(User.class.getModifiers()));
    }
}`,
      output: `99 false
User[name=asha, password=***]
2
circle 1.0 to square 2.0, other line
[name:String, password:String]
Record true`,
      runnable: true,
      steps: [
        'Arrays and `Date` make a record changeable, and arrays are compared by reference.',
        '`toString` is generated with all values. Override it for secrets.',
        'Records can be nested and taken apart in patterns.',
      ],
    },
  ],
  lineByLine: [
    { code: 'record P(int x) {}', note: 'Complete immutable class.' },
    { code: 'P { if (...) throw ...; }', note: 'Compact constructor.' },
    { code: 'p.x()', note: 'Access, without `get`.' },
    { code: 'withX(...)', note: 'New object with one changed value.' },
  ],
  realWorld: [
    'Data of interfaces in Spring Boot, supported by Jackson.',
    'Composite keys in maps.',
    'Results with several values.',
  ],
  mistakes: [
    { mistake: '`getX()` expected.', fix: 'It is called `x()`.' },
    { mistake: '`this.x = x` in the compact constructor.', fix: 'Not permitted. Assign to the parameter.' },
    { mistake: 'Records as JPA entities.', fix: 'These need an empty constructor and changeable fields. Use classes.' },
    { mistake: 'Considering records deeply immutable.', fix: 'Copy collections, avoid arrays.' },
  ],
  bestPractices: [
    'Use records for values and DTOs.',
    'Check in the compact constructor.',
    'Use small value types such as `Email` and `Money`.',
    'With many components, use a builder or split it.',
    'Use normal classes for things with identity and changing state.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a record in Java?', answer: 'A short form for an immutable data class. `record Point(int x, int y) {}` generates private final fields, constructor, access methods `x()` and `y()` as well as `equals`, `hashCode` and `toString`.' },
    { level: 'beginner', question: 'What can records not do?', answer: 'They cannot extend another class, cannot have additional instance fields, and their values cannot be changed. They are automatically `final`. They can implement interfaces and have their own methods.' },
    { level: 'intermediate', question: 'What is a compact constructor?', answer: 'A constructor without a parameter list: `Point { if (x < 0) throw ...; }`. It is for checking and normalising. The parameters are assigned to the fields automatically at the end.' },
    { level: 'intermediate', question: 'What is the difference between records and Lombok?', answer: 'Records are part of the language, immutable and need no additional tool. Lombok generates code with annotations through a compiler plugin and also offers changeable classes, builders and loggers. For pure data, records are sufficient. Lombok intervenes in the compiler, which can cause problems with new Java versions.' },
    { level: 'advanced', question: 'When is a class better than a record although it only holds data?', answer: 'If the object has an identity and changes over time, such as a customer entity. If the internal representation should differ from the interface, because a record publishes all components as a promise: every change to them changes the constructor, pattern and equality. If there are many optional values, for which a builder is needed. If equality should depend only on a part, such as the id. Or if frameworks require an empty constructor and setters. For published libraries, note that adding a component breaks existing users of the constructor.' },
    { level: 'scenario', question: 'A record Order(int id, List<Item> items) is put into a HashSet and later cannot be found. Why?', answer: 'The `hashCode` of the record includes the list. If someone adds an element to the list after inserting, the hash code changes, and the search looks in a different place. The record is only shallowly immutable. Solution: `items = List.copyOf(items)` in the compact constructor. Then adding throws an exception, which shows the faulty place. `Item` must also be immutable. If orders should be equal by their number, a record with generated `equals` is perhaps the wrong choice.' },
    { level: 'production', question: 'Your team wants to convert 300 Lombok classes to records with an automatic tool. What do you consider?', answer: 'Not all are suitable. I sort: immutable ones with `@Value` without inheritance are good candidates. `@Data` classes with setters must first be checked for where they are changed. JPA entities remain classes. Differences that callers notice: `getName()` becomes `name()`, which concerns templates, mapping tools and reflection, for example MapStruct or JSP. JSON names remain the same with a current Jackson, but custom annotations must be checked. `@Builder` has no equivalent and can remain on records. Serialised data and public interfaces of libraries need a transition. I proceed by module, with a pull request each and tests of the JSON form (before and after the same), beginning with DTOs. The aim is less dependency, not a uniform form at any price.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Converting', task: 'Convert three data classes with 40 lines each to records with checks.', expected: 'Tests for equality and invalid values pass.' },
    { level: 'intermediate', title: 'Value types', task: 'Replace `String` and `int` in a method `transfer(String, String, int)` by records.', expected: 'Swapped arguments no longer compile.' },
    { level: 'advanced', title: 'Evaluating', task: 'Calculate expressions such as (2 + 3) * 4 with nested records and patterns.', expected: 'New kinds of expressions lead to compile errors in all places that must be extended.' },
  ],
  quiz: [
    { question: 'How do you read the component name of a record?', options: ['getName()', 'name', 'name()', 'record.get("name")'], answer: 2, explanation: 'The access methods have the name of the component.' },
    { question: 'What can a record not have?', options: ['Methods', 'Static fields', 'Additional instance fields', 'Interfaces'], answer: 2, explanation: 'All state is in the components.' },
    { question: 'How do you protect a list in a record?', options: ['With final', 'With List.copyOf in the compact constructor', 'It is automatically protected', 'With a setter'], answer: 1, explanation: 'Immutability is only shallow.' },
  ],
  diagrams: [],
};
