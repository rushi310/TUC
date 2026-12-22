import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'abstraction',
  title: 'Abstraction',
  level: 'intermediate',
  minutes: 20,
  summary: 'Showing what is essential and hiding details: abstract classes, abstract methods and the template method.',

  definition: [
    'Abstraction means: describing what something can do without stating how.',
    'An abstract class (`abstract class`) cannot be created directly. It can contain abstract methods without a body, which subclasses must fill.',
  ],
  why: [
    'Callers depend only on the essential. Details can change without anyone noticing.',
  ],
  internals: [
    'A class with at least one abstract method must be `abstract`. An abstract class may also have none.',
    'It can have fields, constructors and finished methods.',
    'A concrete subclass must implement all abstract methods, otherwise it must be abstract too.',
    '`abstract` cannot be combined with `final`, `private` or `static`.',
    'Template method: the parent determines the process in a `final` method and calls abstract steps.',
    'In Java there are two means of abstraction: abstract classes and interfaces.',
  ],
  syntax: [
    {
      title: 'Abstract class',
      level: 'intermediate',
      language: 'java',
      code: `abstract class Shape {
    private final String name;
    protected Shape(String name) { this.name = name; }
    abstract double area();                                  // without a body
    public String describe() { return name + " with area " + area(); }
}
class Square extends Shape {
    private final double side;
    Square(double side) { super("square"); this.side = side; }
    @Override double area() { return side * side; }
}`,
    },
  ],
  examples: [
    {
      title: 'Shapes',
      level: 'beginner',
      language: 'java',
      filename: 'Shapes.java',
      code: `public class Shapes {
    static abstract class Shape {
        abstract double area();
        boolean isLargerThan(Shape other) { return area() > other.area(); }      // finished for all
    }
    static class Square extends Shape {
        final double side;
        Square(double side) { this.side = side; }
        @Override double area() { return side * side; }
    }
    static class Triangle extends Shape {
        final double base, height;
        Triangle(double base, double height) { this.base = base; this.height = height; }
        @Override double area() { return base * height / 2; }
    }

    public static void main(String[] args) {
        // new Shape();       error: Shape is abstract; cannot be instantiated
        Shape square = new Square(3), triangle = new Triangle(4, 5);
        System.out.println(square.area() + " " + triangle.area());
        System.out.println(triangle.isLargerThan(square));
    }
}`,
      output: `9.0 10.0
true`,
      runnable: true,
      steps: [
        'There is no area of "a shape in itself". Therefore the method is abstract.',
        '`isLargerThan` is written once and works for all types, including future ones.',
      ],
    },
    {
      title: 'Template method',
      level: 'intermediate',
      language: 'java',
      filename: 'Reports.java',
      code: `import java.util.List;

public class Reports {
    static abstract class Report {
        /** The process is fixed. */
        public final String create(List<String> rows) {
            StringBuilder out = new StringBuilder(header());
            for (String row : rows) out.append(line(row));
            return out.append(footer(rows.size())).toString();
        }
        protected abstract String header();                       // must
        protected abstract String line(String row);               // must
        protected String footer(int count) { return ""; }         // may (hook)
    }

    static class TextReport extends Report {
        @Override protected String header() { return "REPORT\\n"; }
        @Override protected String line(String row) { return "- " + row + "\\n"; }
        @Override protected String footer(int count) { return count + " rows"; }
    }

    static class HtmlReport extends Report {
        @Override protected String header() { return "<ul>"; }
        @Override protected String line(String row) { return "<li>" + row.replace("<", "&lt;") + "</li>"; }
        @Override protected String footer(int count) { return "</ul>"; }
    }

    public static void main(String[] args) {
        List<String> rows = List.of("Lamp", "a < b");
        for (Report report : List.of(new TextReport(), new HtmlReport())) System.out.println(report.create(rows));
    }
}`,
      output: `REPORT
- Lamp
- a < b
2 rows
<ul><li>Lamp</li><li>a &lt; b</li></ul>`,
      runnable: true,
      steps: [
        '`create` is `final`: no format can change the order of the steps.',
        'Abstract methods are mandatory, the method with an empty body is an optional hook.',
      ],
    },
    {
      title: 'Abstraction at the edge of the system',
      level: 'advanced',
      language: 'java',
      filename: 'Storage.java',
      code: `import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

public class Storage {
    /** Common checks and logging; only the access differs. */
    static abstract class DocumentStore {
        private int reads;
        public final Optional<String> find(String id) {
            if (id == null || !id.matches("[a-z0-9-]{1,40}")) throw new IllegalArgumentException("invalid id");
            reads++;
            return Optional.ofNullable(load(id));
        }
        public final int reads() { return reads; }
        protected abstract String load(String id);
    }

    static class MemoryStore extends DocumentStore {
        private final Map<String, String> data = new HashMap<>(Map.of("a-1", "contract"));
        @Override protected String load(String id) { return data.get(id); }
    }

    /** The same behaviour with an additional ability, without changing the others. */
    static class CachedStore extends DocumentStore {
        private final DocumentStore source; private final Map<String, String> cache = new HashMap<>();
        CachedStore(DocumentStore source) { this.source = source; }
        @Override protected String load(String id) { return cache.computeIfAbsent(id, key -> source.find(key).orElse(null)); }
    }

    static int lengthOf(DocumentStore store, String id) { return store.find(id).map(String::length).orElse(0); }

    public static void main(String[] args) {
        MemoryStore memory = new MemoryStore();
        CachedStore cached = new CachedStore(memory);
        System.out.println(lengthOf(cached, "a-1") + " " + lengthOf(cached, "a-1") + " " + lengthOf(cached, "b-2"));
        System.out.println("cached reads " + cached.reads() + ", memory reads " + memory.reads());
        try { memory.find("../secret"); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `8 8 0
cached reads 3, memory reads 2
invalid id`,
      runnable: true,
      steps: [
        'The check of the id is in the parent and applies to every store, including future ones.',
        '`lengthOf` knows neither map nor cache. In production, there could be a file or a database behind it.',
        'The second read of "a-1" comes from the cache, so the memory is asked only twice.',
      ],
    },
  ],
  lineByLine: [
    { code: 'abstract class Shape', note: 'Cannot be created.' },
    { code: 'abstract double area();', note: 'Subclasses must implement it.' },
    { code: 'public final String create(...)', note: 'Fixed process.' },
    { code: 'protected String footer(...) { return ""; }', note: 'Optional hook.' },
  ],
  realWorld: [
    '`AbstractList` in the standard library: implement two methods and get a complete list.',
    'Base classes for tests and jobs.',
    'Every interface between application and technology.',
  ],
  mistakes: [
    { mistake: 'Creating an abstract class with `new`.', fix: 'Not possible. Create a subclass.' },
    { mistake: 'Forgetting an abstract method.', fix: '"is not abstract and does not override abstract method".' },
    { mistake: 'Abstracting before there are two cases.', fix: 'The abstraction often does not fit. Wait for the second real one.' },
    { mistake: 'Details in the abstraction, such as `getSqlQuery()`.', fix: 'Then it is tied to the technology.' },
  ],
  bestPractices: [
    'Abstract by what callers need.',
    'Make the process `final` and the steps `protected`.',
    'Few mandatory methods.',
    'Choose an interface if there is no common state.',
    'Give the abstraction a name from the domain.',
  ],
  interview: [
    { level: 'beginner', question: 'What is abstraction?', answer: 'Showing only the essential and hiding details. A caller knows what something can do, such as `send()`, but not how it works. In Java, this is expressed with abstract classes and interfaces.' },
    { level: 'beginner', question: 'What is an abstract class?', answer: 'A class that cannot be created directly. It can contain abstract methods without a body as well as fields, constructors and finished methods. Subclasses fill in the missing methods.' },
    { level: 'intermediate', question: 'Can an abstract class have a constructor?', answer: 'Yes. It is called by subclasses with `super(...)` and initialises the common fields. It cannot be used for creating an object of the abstract class itself.' },
    { level: 'intermediate', question: 'What is the difference between abstraction and encapsulation?', answer: 'Abstraction decides what is visible at all: the idea and the interface. Encapsulation protects how it is implemented: private data and controlled access. Abstraction simplifies for the user, encapsulation secures the inside. Both work together.' },
    { level: 'advanced', question: 'What is a leaky abstraction?', answer: 'One through which details of the implementation become noticeable after all. Example: a store that looks like a collection, but whose `get` causes a network request, so that a loop with 1,000 accesses takes minutes. Or an interface that throws `SQLException`. Completely avoiding it is hardly possible, since speed and failures differ. Good abstractions make such properties visible: names such as `fetch`, methods for many at once, own exceptions and documentation about costs. A test is whether a second, different implementation fits without changing callers.' },
    { level: 'scenario', question: 'You find an abstract class AbstractProcessor with a single subclass Processor. What do you think of it?', answer: 'Probably abstraction in advance. It makes reading harder without any benefit. I ask whether a second case is really planned or whether a framework requires it. If not, I merge both. If a second one is added later, the development environment extracts the parent in minutes, and then you know what is really common. An exception would be a published library in which others are to create subclasses.' },
    { level: 'production', question: 'In a system with 30 nightly jobs, each has its own copy of logging, locking and error handling, and ten of them have forgotten the lock. How do you standardise it?', answer: 'I look at the common process: obtain lock, log start, do the work, log the result, report errors, release the lock. This belongs in one place. Either an abstract class with a `final` method `run()` and an abstract `execute()`, or, more flexibly, a `JobRunner` that receives a `Job` interface and wraps it. I prefer the second, because jobs then do not have to inherit and can be tested individually. First the ten without a lock are converted, as they are dangerous, then the others step by step. An ArchUnit rule ensures that new jobs are started only through the runner. Monitoring then shows all jobs in the same way.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Vehicles', task: 'Write an abstract class `Vehicle` with an abstract method for the cost per km and a finished one for a trip.', expected: 'Two subclasses contain only the difference.' },
    { level: 'intermediate', title: 'Template', task: 'Write a template method for importing files: open, check, read, close.', expected: 'Closing also happens in the event of an error.' },
    { level: 'advanced', title: 'Own abstraction', task: 'Find an abstraction in an existing project that contains details, and improve it.', expected: 'A second implementation is possible without changing callers.' },
  ],
  quiz: [
    { question: 'What cannot be done with an abstract class?', options: ['Give it fields', 'Give it a constructor', 'Create it with new', 'Inherit from it'], answer: 2, explanation: 'It must be extended first.' },
    { question: 'What must a concrete subclass do?', options: ['Nothing', 'Implement all abstract methods', 'Override all methods', 'Be final'], answer: 1, explanation: 'Otherwise it would have to be abstract itself.' },
    { question: 'What does a template method determine?', options: ['The fields', 'The process, with replaceable steps', 'The type of the result', 'The name of the class'], answer: 1, explanation: 'Subclasses fill in the steps.' },
  ],
  diagrams: [],
};
