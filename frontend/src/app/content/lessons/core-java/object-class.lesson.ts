import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'object-class',
  title: 'The Object Class',
  level: 'intermediate',
  minutes: 20,
  summary: 'The common parent of all classes: toString, equals, hashCode and getClass, and why you override some of them.',

  definition: [
    '`java.lang.Object` is the root of all classes. Every class inherits its methods, including arrays.',
  ],
  why: [
    'Output, comparing, searching in collections and debugging are based on these methods.',
  ],
  internals: [
    '`toString()`: text for people. Default: class name, `@` and the hash code in hexadecimal.',
    '`equals(Object)`: default is the comparison of references, like `==`.',
    '`hashCode()`: number for hash tables. Equal objects must have the same.',
    '`getClass()`: the actual class of the object, cannot be overridden.',
    '`clone()` is considered failed. Use copy constructors. `finalize()` is deprecated for removal.',
    '`wait`, `notify` and `notifyAll` serve communication between threads.',
    '`Objects.equals(a, b)`, `Objects.hash(...)`, `Objects.requireNonNull(x, text)` and `Objects.toString(x, "default")` help with `null`.',
    'Records generate `toString`, `equals` and `hashCode` automatically.',
  ],
  syntax: [
    {
      title: 'Overriding',
      level: 'intermediate',
      language: 'java',
      code: `final class Book {
    private final String isbn; private final String title;
    Book(String isbn, String title) { this.isbn = isbn; this.title = title; }
    @Override public boolean equals(Object o) { return o instanceof Book b && isbn.equals(b.isbn); }
    @Override public int hashCode() { return isbn.hashCode(); }
    @Override public String toString() { return "Book[" + isbn + ", " + title + "]"; }
}`,
    },
  ],
  examples: [
    {
      title: 'Default and own version',
      level: 'beginner',
      language: 'java',
      filename: 'ToStringDemo.java',
      code: `public class ToStringDemo {
    static class Plain { int x = 5; }
    static class Nice {
        int x = 5;
        @Override public String toString() { return "Nice[x=" + x + "]"; }
    }

    public static void main(String[] args) {
        String text = new Plain().toString();
        System.out.println(text.startsWith("ToStringDemo$Plain@"));
        System.out.println(new Nice());
        System.out.println("joined: " + new Nice());
        Nice missing = null;
        System.out.println("null: " + missing);
    }
}`,
      output: `true
Nice[x=5]
joined: Nice[x=5]
null: null`,
      runnable: true,
      steps: [
        '`println` and `+` call `toString()` automatically.',
        'With `null`, the text "null" is used. `missing.toString()` would throw an exception.',
      ],
    },
    {
      title: 'equals and hashCode belong together',
      level: 'intermediate',
      language: 'java',
      filename: 'EqualsDemo.java',
      code: `import java.util.HashSet;
import java.util.Set;

public class EqualsDemo {
    static class Isbn {
        final String value;
        Isbn(String value) { this.value = value; }
    }
    static class GoodIsbn {
        final String value;
        GoodIsbn(String value) { this.value = value; }
        @Override public boolean equals(Object o) { return o instanceof GoodIsbn other && value.equals(other.value); }
        @Override public int hashCode() { return value.hashCode(); }
    }
    record RecordIsbn(String value) {}

    public static void main(String[] args) {
        System.out.println(new Isbn("1").equals(new Isbn("1")));
        System.out.println(new GoodIsbn("1").equals(new GoodIsbn("1")));

        Set<Object> set = new HashSet<>();
        for (int i = 0; i < 2; i++) { set.add(new Isbn("1")); set.add(new GoodIsbn("1")); set.add(new RecordIsbn("1")); }
        System.out.println(set.size());
        System.out.println(new RecordIsbn("1"));
        System.out.println(new GoodIsbn("1").equals(null) + " " + new GoodIsbn("1").equals("1"));
    }
}`,
      output: `false
true
4
RecordIsbn[value=1]
false false`,
      runnable: true,
      steps: [
        'Without overriding, two books with the same number count as different.',
        'The set contains two `Isbn`, but only one `GoodIsbn` and one `RecordIsbn`, so 4 in total.',
        '`instanceof` also covers `null`.',
      ],
    },
    {
      title: 'getClass, instanceof and Objects',
      level: 'advanced',
      language: 'java',
      filename: 'ClassCheck.java',
      code: `import java.util.List;
import java.util.Objects;

public class ClassCheck {
    static class Point {
        final int x, y;
        Point(int x, int y) { this.x = x; this.y = y; }
        @Override public boolean equals(Object o) { return o instanceof Point p && x == p.x && y == p.y; }
        @Override public int hashCode() { return Objects.hash(x, y); }
    }
    static class ColorPoint extends Point {
        final String color;
        ColorPoint(int x, int y, String color) { super(x, y); this.color = color; }
        @Override public boolean equals(Object o) { return o instanceof ColorPoint c && super.equals(o) && color.equals(c.color); }
        @Override public int hashCode() { return Objects.hash(super.hashCode(), color); }
    }

    record User(String name, String password) {
        User { Objects.requireNonNull(name, "name"); }
        @Override public String toString() { return "User[name=" + name + "]"; }          // without the password
    }

    public static void main(String[] args) {
        Point p = new Point(1, 2);
        ColorPoint c = new ColorPoint(1, 2, "red");
        System.out.println(p.equals(c) + " " + c.equals(p));                              // not symmetrical!
        System.out.println(c.getClass().getSimpleName() + " " + (c.getClass().equals(Point.class)) + " " + (c instanceof Point));
        System.out.println(Objects.equals(null, null) + " " + Objects.equals(null, p));
        System.out.println(new User("asha", "secret"));
        try { new User(null, "x"); } catch (NullPointerException e) { System.out.println("missing: " + e.getMessage()); }
        System.out.println(List.of(1, 2).equals(new java.util.ArrayList<>(List.of(1, 2))) + " " + new int[] {1}.equals(new int[] {1}));
    }
}`,
      output: `true false
ColorPoint false true
true false
User[name=asha]
missing: name
true false`,
      runnable: true,
      steps: [
        'The first line violates the contract: if `p` equals `c`, `c` must also equal `p`. Adding a field in a subclass cannot be reconciled with `equals`. Solution: composition, or classes that are `final`.',
        '`getClass()` compares exactly, `instanceof` also accepts subclasses.',
        '`toString` ends up in logs. Secrets do not belong in it.',
        'Lists compare their content, arrays do not.',
      ],
    },
  ],
  lineByLine: [
    { code: 'toString()', note: 'Readable text, is called automatically.' },
    { code: 'equals(Object o)', note: 'Own equality. Parameter type `Object`.' },
    { code: 'hashCode()', note: 'Must match `equals`.' },
    { code: 'Objects.requireNonNull(x, "name")', note: 'Fails early with a name.' },
  ],
  realWorld: [
    'Logs and the debugger display `toString`.',
    '`HashMap` and `HashSet` need `equals` and `hashCode`.',
    'Comparisons in tests with `assertEquals`.',
  ],
  mistakes: [
    { mistake: '`equals(Book b)` instead of `equals(Object o)`.', fix: 'Overloads. Use `@Override`.' },
    { mistake: 'Only overriding `equals`.', fix: 'Objects are not found in hash collections.' },
    { mistake: 'Passwords in `toString`.', fix: 'They end up in logs. Leave them out.' },
    { mistake: 'Evaluating `toString()` in the program.', fix: 'It is intended for people and can change.' },
  ],
  bestPractices: [
    'Use records for values.',
    'Always override `equals` and `hashCode` together.',
    'Base both on fields that do not change.',
    'Write a `toString` for classes that appear in logs.',
    'Let them be generated and tested with EqualsVerifier.',
  ],
  interview: [
    { level: 'beginner', question: 'Which methods does every class inherit from Object?', answer: 'Among others `toString()`, `equals()`, `hashCode()` and `getClass()`, as well as `wait()`, `notify()` and `notifyAll()` for threads. `clone()` and `finalize()` also exist but are hardly used any more.' },
    { level: 'beginner', question: 'What does toString deliver by default?', answer: 'The class name, an `@` and the hash code in hexadecimal, for example `Car@1b6d3586`. Since this says little, the method is overridden to output the important fields.' },
    { level: 'intermediate', question: 'What does equals do by default, and when do you override it?', answer: 'It compares references like `==`. You override it if two objects with the same content should be considered equal, for example two ISBN numbers. Then `hashCode` must be overridden as well.' },
    { level: 'intermediate', question: 'What is the difference between getClass() == X.class and instanceof X?', answer: '`getClass()` delivers the exact class, so the comparison is false for subclasses. `instanceof` is also true for subclasses and implemented interfaces, and false for `null`. In `equals`, `instanceof` is usual with final classes or if subclasses add no comparison fields, `getClass()` if only exactly the same class should be equal.' },
    { level: 'advanced', question: 'Why is clone() considered problematic, and what do you use instead?', answer: '`Cloneable` contains no method, yet changes the behaviour of `Object.clone()`. The method is `protected`, creates objects without a constructor, copies only shallowly, conflicts with `final` fields, and throws a checked exception. Alternatives: copy constructor `new Order(other)`, a static method `copyOf`, or immutable objects that need no copies. With arrays, `clone()` is fine. For deep copies, decide deliberately what is copied and what is shared.' },
    { level: 'scenario', question: 'In the log, you read "Order@5e2de80c could not be processed". How do you improve this, and what do you pay attention to?', answer: '`Order` has no `toString`. I add one with number, status and quantity of items, not with everything: long lists, personal data and secrets do not belong in logs. With JPA entities, I do not include lazily loaded relationships, since the output would trigger database queries or an exception. In log messages, I prefer to state the important values explicitly, such as `order {} in status {}`, so that they can be searched. For the current case, I look for the number through the time and the request id.' },
    { level: 'production', question: 'During a security check, it is found that customer passwords have been in the logs for months. The cause is a generated toString. What do you do?', answer: 'Treat it as a security incident: inform the responsible persons, determine who had access to the logs and where copies are, including backups and external services. Remove the data as far as possible, and reset the affected passwords with notification of the users. Check legal reporting obligations. In the code: remove passwords from `toString`, for example with Lombok `@ToString.Exclude`, and use a type of its own such as `Secret`, whose `toString` always delivers `***`. Do not log entire request objects. Add a filter in the logging system as a second line of defence, an automatic search for patterns in logs, and a test that checks the output of the sensitive classes. Also, passwords should be in memory only for a short time and be stored only as a hash.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Own class', task: 'Write `Address` with all three methods by hand and then as a record.', expected: 'Both behave the same.' },
    { level: 'intermediate', title: 'Checking the contract', task: 'Write tests for reflexivity, symmetry, `null` and the same hash code.', expected: 'They find a deliberately built-in error.' },
    { level: 'advanced', title: 'Finding the violation', task: 'Show with a test that `Point` and `ColorPoint` violate symmetry, and solve it with composition.', expected: 'All rules are met.' },
  ],
  quiz: [
    { question: 'What must apply if a.equals(b) is true?', options: ['a == b', 'a.hashCode() == b.hashCode()', 'a.getClass() != b.getClass()', 'a.toString() == null'], answer: 1, explanation: 'The reverse does not have to be true.' },
    { question: 'What does System.out.println(object) call?', options: ['hashCode()', 'equals()', 'toString()', 'getClass() only'], answer: 2, explanation: 'More precisely through `String.valueOf`.' },
    { question: 'Which parameter type does a correct equals have?', options: ['The own class', 'Object', 'String', 'None'], answer: 1, explanation: 'Otherwise it is overloaded.' },
  ],
  diagrams: [],
};
