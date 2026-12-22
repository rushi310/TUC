import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'uml-class-diagrams',
  title: 'UML Class Diagrams',
  level: 'intermediate',
  minutes: 20,
  summary: 'Drawing and reading classes and their relationships: the class box, arrows, multiplicities, and converting between diagram and code.',

  definition: [
    'UML (Unified Modeling Language) is a standardised graphical language for software. The class diagram shows classes with their fields, methods and relationships.',
  ],
  why: [
    'A sketch explains a design in minutes, for which you would have to read dozens of files. You will find the notation in books, specifications and interviews.',
  ],
  internals: [
    'A class is a box with three parts: name, fields, methods. Form: `- balance: long`, `+ deposit(amount: long): void`.',
    'Visibility: `+` public, `-` private, `#` protected, `~` package.',
    'Static is underlined, abstract is in italics, interfaces have `«interface»`.',
    'Inheritance: solid line with an empty triangle pointing to the parent. Implementation: dashed line with an empty triangle.',
    'Association: line, with an arrow if only one direction knows the other. Dependency (only used for a short time): dashed line with an open arrow.',
    'Aggregation: empty diamond at the whole. Composition: filled diamond at the whole.',
    'Multiplicity: `1`, `0..1` (optional), `*` or `0..*` (any number), `1..*` (at least one), `2..5`.',
    'In Java, `*` becomes a collection, `0..1` an optional value, `1` a mandatory field.',
    'Diagrams as text with Mermaid or PlantUML can be versioned with the code.',
  ],
  syntax: [
    {
      title: 'Notation',
      level: 'intermediate',
      language: 'text',
      code: `+---------------------------+
| BankAccount               |     + public   - private
+---------------------------+     # protected  ~ package
| - iban: String            |
| - balance: long           |     A ----|> B    A inherits from B
+---------------------------+     A - - |> B    A implements B
| + deposit(cents: long)    |     A ------> B   A knows B
| + balance(): long         |     A <>----- B   A has B (aggregation)
+---------------------------+     A <#>---- B   A consists of B (composition, filled diamond)

Customer "1" ------ "0..*" Order        one customer has any number of orders`,
    },
  ],
  examples: [
    {
      title: 'From the diagram to code',
      level: 'beginner',
      language: 'java',
      filename: 'Library.java',
      code: `import java.util.ArrayList;
import java.util.List;

/*
   Library "1" <#>---- "*" Book
   + name: String          - title: String
   + add(title: String)    + title(): String
   + count(): int
*/
public class Library {
    static class Book {
        private final String title;
        Book(String title) { this.title = title; }
        public String title() { return title; }
    }

    private final List<Book> books = new ArrayList<>();       // "*" becomes a list
    public void add(String title) { books.add(new Book(title)); }   // filled diamond: the library creates the books
    public int count() { return books.size(); }

    public static void main(String[] args) {
        Library library = new Library();
        library.add("Clean Code");
        library.add("Effective Java");
        System.out.println(library.count() + " books, first: " + library.books.get(0).title());
    }
}`,
      output: `2 books, first: Clean Code`,
      runnable: true,
      steps: [
        '`-` in the diagram becomes `private`, `+` becomes `public`.',
        'The multiplicity `*` is represented by a list.',
        'The filled diamond means that the library is responsible for the creation.',
      ],
    },
    {
      title: 'Diagram as text',
      level: 'intermediate',
      language: 'text',
      filename: 'docs/order.mmd',
      code: `classDiagram
    class Customer {
        -String name
        +place(Order order)
    }
    class Order {
        -LocalDate date
        -Status status
        +total() long
    }
    class OrderItem {
        -int quantity
        -long cents
    }
    class PaymentMethod {
        <<interface>>
        +pay(long cents) boolean
    }
    Customer "1" --> "0..*" Order : places
    Order "1" *-- "1..*" OrderItem : consists of
    Order ..> PaymentMethod : uses
    PaymentMethod <|.. Card
    PaymentMethod <|.. Wallet`,
      output: `A diagram with six boxes:
Customer -> Order (one customer, any number of orders)
Order <#>-- OrderItem (at least one item, belongs firmly to the order)
Order - -> PaymentMethod (dependency)
Card and Wallet - -|> PaymentMethod (implement)`,
      steps: [
        'Mermaid is displayed directly by GitHub and many editors. Changes can be seen in the pull request.',
        '`*--` is composition, `o--` aggregation, `-->` a directed association, `..>` a dependency, `<|--` inheritance, `<|..` implementation.',
        'Only what matters for the question is shown. Getters and helper methods are left out.',
      ],
    },
    {
      title: 'Enforcing multiplicities',
      level: 'advanced',
      language: 'java',
      filename: 'Multiplicity.java',
      code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

/*
   Course "1" ----- "0..3" Student      both directions known
   Course "1" ----> "1" Teacher         mandatory
   Student "1" ---> "0..1" Mentor       optional
*/
public class Multiplicity {
    static class Teacher { final String name; Teacher(String name) { this.name = name; } }
    static class Student {
        final String name; private Course course; private String mentor;
        Student(String name) { this.name = name; }
        Optional<String> mentor() { return Optional.ofNullable(mentor); }       // 0..1
        Optional<Course> course() { return Optional.ofNullable(course); }
    }
    static class Course {
        private static final int MAX = 3;
        private final Teacher teacher;                                           // 1: mandatory in the constructor
        private final List<Student> students = new ArrayList<>();                // 0..3
        Course(Teacher teacher) { this.teacher = java.util.Objects.requireNonNull(teacher, "teacher"); }

        boolean enrol(Student student) {                                         // keeps both sides consistent
            if (students.size() == MAX || students.contains(student)) return false;
            student.course().ifPresent(old -> old.students.remove(student));
            students.add(student);
            student.course = this;
            return true;
        }
        List<Student> students() { return Collections.unmodifiableList(students); }
    }

    public static void main(String[] args) {
        Course java = new Course(new Teacher("Ms Rao")), sql = new Course(new Teacher("Mr Lee"));
        Student asha = new Student("Asha");
        System.out.println(java.enrol(asha) + " " + java.enrol(asha));
        System.out.println(java.enrol(new Student("B")) + " " + java.enrol(new Student("C")) + " " + java.enrol(new Student("D")));
        sql.enrol(asha);
        System.out.println(java.students().size() + " " + sql.students().size() + " " + asha.course().get().teacher.name);
        System.out.println(asha.mentor().orElse("no mentor"));
        try { new Course(null); } catch (NullPointerException e) { System.out.println(e.getMessage() + " is mandatory"); }
    }
}`,
      output: `true false
true true false
2 1 Mr Lee
no mentor
teacher is mandatory`,
      runnable: true,
      steps: [
        'Numbers in the diagram are rules and belong in the code: mandatory in the constructor, upper limit when adding.',
        'With relationships in both directions, one method must update both sides. Otherwise they contradict each other.',
        'Where possible, one direction is sufficient and simpler.',
      ],
    },
  ],
  lineByLine: [
    { code: '- balance: long', note: 'Private field.' },
    { code: '"1" --> "0..*"', note: 'One to any number, in one direction.' },
    { code: 'Filled diamond', note: 'Parts belong firmly to the whole.' },
    { code: 'Dashed line with a triangle', note: 'Implements an interface.' },
  ],
  realWorld: [
    'Design meetings at the whiteboard.',
    'Documentation of the domain model.',
    'Deriving database tables: `1` to `*` becomes a foreign key.',
  ],
  mistakes: [
    { mistake: 'Drawing every class with all methods.', fix: 'Nobody reads it. Show only the essential.' },
    { mistake: 'Arrow in the wrong direction with inheritance.', fix: 'The triangle is at the parent.' },
    { mistake: 'Diamond at the part.', fix: 'It is at the whole.' },
    { mistake: 'Diagrams that nobody updates.', fix: 'As text next to the code, or draw them only for the moment.' },
  ],
  bestPractices: [
    'One question per diagram.',
    'At most about ten classes.',
    'State multiplicities and names of relationships.',
    'Use text formats.',
    'Photograph and discard sketches.',
  ],
  interview: [
    { level: 'beginner', question: 'What does a class diagram show?', answer: 'The classes of a system with their fields and methods and the relationships between them, such as inheritance, association and composition, including how many objects take part. It does not show any processes.' },
    { level: 'beginner', question: 'What do +, - and # mean?', answer: 'They state the visibility: `+` is `public`, `-` is `private`, `#` is `protected`. `~` stands for package-private.' },
    { level: 'intermediate', question: 'What does the multiplicity 1 to 0..* mean?', answer: 'An object on one side is connected with any number on the other, including none. Example: a customer has 0 to many orders, each order belongs to exactly one customer. In Java, the customer has a list, and the order a mandatory field.' },
    { level: 'intermediate', question: 'How do you distinguish inheritance, implementation, aggregation and composition in the diagram?', answer: 'Inheritance: solid line with an empty triangle at the parent. Implementation: the same but dashed. Aggregation: line with an empty diamond at the whole. Composition: filled diamond at the whole, the parts end with it.' },
    { level: 'advanced', question: 'How useful are class diagrams in agile teams?', answer: 'As a means of thinking and communication they are very useful: a sketch at the whiteboard clarifies a design before code is written and shows cycles and missing concepts. As complete documentation, they are usually not worthwhile, since they become outdated quickly. I distinguish: short-lived sketches, a few maintained overviews of the domain model and architecture as text in the repository, and generated ones on demand from the code. For processes, sequence diagrams are more helpful, for the overall structure the C4 model. Notation should not become an end in itself: everyone must understand it.' },
    { level: 'scenario', question: 'In a design, you see an association between Invoice and Customer with the multiplicity 1 to 1. What do you ask?', answer: 'Whether a customer can really have only one invoice. Probably 1 to many is meant. I read the sentence aloud in both directions: "An invoice belongs to exactly one customer. A customer has exactly one invoice." The second sentence is wrong for most businesses. I also ask whether an invoice can exist without a customer, and what happens to invoices if a customer is deleted, since invoices must be retained. Such questions at the diagram cost minutes, later changes to the database cost days.' },
    { level: 'production', question: 'You take over an undocumented system with 800 classes and are to present its structure in a week. How do you proceed?', answer: 'Not a diagram with 800 boxes. I start with the context: users, neighbouring systems, databases. Then I look at packages and their dependencies with jdeps or Structure101, which shows the large blocks and cycles. The database tables reveal the core concepts, usually 10 to 20. For these, I draw a class diagram with the most important relationships, and check it with people who know the business. For the two or three most important processes, I follow a request with the debugger and draw sequence diagrams. I mark uncertain things as such. The result is four to six small diagrams as text in the repository, with open questions and the greatest risks.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Reading', task: 'Write the Java classes for a given diagram with five classes.', expected: 'Visibility and multiplicities correspond.' },
    { level: 'intermediate', title: 'Drawing', task: 'Draw the class diagram for a hotel booking with at most eight classes in Mermaid.', expected: 'Each relationship has a name and multiplicities.' },
    { level: 'advanced', title: 'Comparing', task: 'Create a diagram from existing code and find two places at which the code does not meet the multiplicity.', expected: 'You suggest a correction for each.' },
  ],
  quiz: [
    { question: 'What does the sign - in front of a field mean?', options: ['public', 'private', 'static', 'deleted'], answer: 1, explanation: '`+` stands for public.' },
    { question: 'Where is the filled diamond with a composition?', options: ['At the part', 'At the whole', 'In the middle', 'At both'], answer: 1, explanation: 'For example at the order, not at the item.' },
    { question: 'How is 0..* usually represented in Java?', options: ['As a single field', 'As a constant', 'As a collection', 'As an interface'], answer: 2, explanation: 'For example as a `List`.' },
  ],
  diagrams: [],
};
