import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'solid-principles',
  title: 'SOLID Principles',
  level: 'advanced',
  minutes: 35,
  summary: 'Five principles for classes that can be changed without breaking something elsewhere, each with a violation and a solution.',

  definition: [
    'SOLID stands for Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation and Dependency Inversion.',
    'They are guidelines and not laws. Their common aim is that a change remains limited to one place.',
  ],
  why: [
    'Software is changed far more often than it is written anew. Classes with many tasks and fixed dependencies make every change risky and tests difficult.',
    'The terms give a team a common vocabulary for code reviews.',
  ],
  internals: [
    'Single Responsibility: a class has only one reason to change, that is, one group of people or one topic that it serves.',
    'Open/Closed: new behaviour is added through new classes, without changing tried and tested code.',
    'Liskov Substitution: a subtype must be usable wherever the base type is expected. It must not demand more and not promise less.',
    'Interface Segregation: several small interfaces are better than one large one whose methods many implementations do not need.',
    'Dependency Inversion: business logic depends on an abstraction it defines itself; the technical details implement this abstraction.',
  ],
  syntax: [
    {
      title: 'Dependency inversion',
      level: 'beginner',
      language: 'java',
      code: `class OrderService {
    private final Notifier notifier;                       // abstraction instead of SmtpClient
    OrderService(Notifier notifier) { this.notifier = notifier; }
}`,
    },
    {
      title: 'Small interfaces',
      level: 'intermediate',
      language: 'java',
      code: `interface Readable { String read(); }
interface Writable { void write(String text); }
class Document implements Readable, Writable { /* both */ }
class Report implements Readable { /* only reading */ }`,
    },
  ],
  examples: [
    {
      title: 'One task for each class',
      level: 'beginner',
      language: 'java',
      filename: 'SingleResponsibility.java',
      code: `import java.util.*;

public class SingleResponsibility {
    record Line(String name, int cents, int quantity) { }

    /** Changes when tax law changes. */
    static class InvoiceCalculator {
        int total(List<Line> lines) { return lines.stream().mapToInt(l -> l.cents() * l.quantity()).sum(); }
    }
    /** Changes when the layout changes. */
    static class InvoicePrinter {
        String print(List<Line> lines, int total) {
            StringBuilder out = new StringBuilder();
            for (Line l : lines) out.append(l.quantity()).append(" x ").append(l.name()).append('\\n');
            return out.append("total ").append(total / 100).append('.').append(String.format("%02d", total % 100)).toString();
        }
    }
    /** Changes when storage changes. */
    static class InvoiceStore {
        private final List<String> saved = new ArrayList<>();
        void save(String text) { saved.add(text); }
        int count() { return saved.size(); }
    }

    public static void main(String[] args) {
        List<Line> lines = List.of(new Line("pen", 150, 2), new Line("book", 1999, 1));
        String text = new InvoicePrinter().print(lines, new InvoiceCalculator().total(lines));
        InvoiceStore store = new InvoiceStore();
        store.save(text);
        System.out.println(text);
        System.out.println("saved " + store.count());
    }
}`,
      output: `2 x pen
1 x book
total 22.99
saved 1`,
      runnable: true,
      steps: [
        'Before, all three tasks would be in one class `Invoice`, and a change of layout could damage the calculation.',
        'The calculation can now be tested without output and without storage.',
        'The comments state the reason for a change. If you need the word "and" for it, the class has two tasks.',
      ],
    },
    {
      title: 'Extending without changing',
      level: 'intermediate',
      language: 'java',
      filename: 'OpenClosedLiskov.java',
      code: `import java.util.*;

public class OpenClosedLiskov {
    interface Shipping { boolean accepts(int grams); int price(int grams); }

    record Letter() implements Shipping {
        public boolean accepts(int grams) { return grams <= 500; }
        public int price(int grams) { return 150; }
    }
    record Parcel() implements Shipping {
        public boolean accepts(int grams) { return grams <= 30_000; }
        public int price(int grams) { return 500 + grams / 1000 * 50; }
    }
    /** Added later; nothing above or below had to be changed. */
    record Courier() implements Shipping {
        public boolean accepts(int grams) { return grams <= 5_000; }
        public int price(int grams) { return 1200; }
    }

    static String cheapest(List<Shipping> options, int grams) {
        return options.stream().filter(o -> o.accepts(grams))
            .min(Comparator.comparingInt(o -> o.price(grams)))
            .map(o -> o.getClass().getSimpleName() + " " + o.price(grams)).orElse("not possible");
    }

    // Violation of Liskov: the square changes more than the rectangle promises.
    static class Rectangle {
        protected int width, height;
        void setWidth(int w) { width = w; }
        void setHeight(int h) { height = h; }
        int area() { return width * height; }
    }
    static class Square extends Rectangle {
        @Override void setWidth(int w) { width = height = w; }
        @Override void setHeight(int h) { width = height = h; }
    }
    static int stretch(Rectangle r) { r.setWidth(5); r.setHeight(4); return r.area(); }

    public static void main(String[] args) {
        List<Shipping> options = List.of(new Letter(), new Parcel(), new Courier());
        for (int grams : new int[] {100, 2000, 50_000}) System.out.println(grams + " g: " + cheapest(options, grams));
        System.out.println("rectangle " + stretch(new Rectangle()) + ", square " + stretch(new Square()));
    }
}`,
      output: `100 g: Letter 150
2000 g: Parcel 600
50000 g: not possible
rectangle 20, square 16`,
      runnable: true,
      steps: [
        '`cheapest` only knows the interface. A further shipping method is one more class in the list.',
        '`Square` is mathematically a rectangle, but does not keep the promise that the width remains the same when the height is set.',
        'The solution is two independent, immutable records with a common interface `Shape`.',
      ],
    },
    {
      title: 'Inverting the dependency',
      level: 'advanced',
      language: 'java',
      filename: 'DependencyInversion.java',
      code: `import java.util.*;

public class DependencyInversion {
    // Business logic: defines what it needs - in small interfaces.
    interface OrderRepository { void save(Order order); }
    interface OrderConfirmation { void confirm(Order order); }
    record Order(String id, String email, int cents) { }

    static class PlaceOrder {
        private final OrderRepository repository;
        private final OrderConfirmation confirmation;
        PlaceOrder(OrderRepository repository, OrderConfirmation confirmation) {
            this.repository = Objects.requireNonNull(repository);
            this.confirmation = Objects.requireNonNull(confirmation);
        }
        Order execute(String email, int cents) {
            if (cents <= 0) throw new IllegalArgumentException("amount must be positive");
            Order order = new Order("O-1", email, cents);
            repository.save(order);
            confirmation.confirm(order);
            return order;
        }
    }

    // Technical details: depend on the business logic, not the other way round.
    static class InMemoryOrders implements OrderRepository {
        final Map<String, Order> orders = new LinkedHashMap<>();
        public void save(Order o) { orders.put(o.id(), o); }
    }
    static class ConsoleMail implements OrderConfirmation {
        public void confirm(Order o) { System.out.println("mail to " + o.email() + " about " + o.id()); }
    }

    public static void main(String[] args) {
        InMemoryOrders orders = new InMemoryOrders();
        new PlaceOrder(orders, new ConsoleMail()).execute("asha@example.com", 2500);
        System.out.println("stored " + orders.orders.keySet());

        List<String> sent = new ArrayList<>();                       // a test needs no mail server
        new PlaceOrder(o -> { }, o -> sent.add(o.id())).execute("test@example.com", 1);
        System.out.println("test saw " + sent);
        try {
            new PlaceOrder(orders, o -> { throw new AssertionError("must not be called"); }).execute("x@example.com", 0);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}`,
      output: `mail to asha@example.com about O-1
stored [O-1]
test saw [O-1]
amount must be positive`,
      runnable: true,
      steps: [
        '`PlaceOrder` does not contain a word about databases or SMTP. Both can be exchanged without touching it.',
        'Because each interface has one method, a lambda is sufficient as a test double.',
        'Only `main` knows the concrete classes. In Spring, the container takes over this task.',
      ],
    },
  ],
  lineByLine: [
    { code: 'class Penguin extends Bird { void fly() { throw new UnsupportedOperationException(); } }', note: 'A typical sign of a Liskov violation: the subtype cannot do what the base type promises.' },
  ],
  realWorld: [
    'A payment module accepts new providers as new classes. Checkout itself has not been changed for years.',
  ],
  mistakes: [
    { mistake: 'One interface for every class, even if there is only ever one implementation.', fix: 'Introduce an interface where you need to separate, exchange or test.' },
    { mistake: 'Understanding Single Responsibility as "one method for each class".', fix: 'What counts is the reason for a change, not the number of methods.' },
    { mistake: 'Confusing dependency inversion with dependency injection.', fix: 'Inversion is the direction of the dependency; injection is one technique for passing in the concrete object.' },
  ],
  bestPractices: [
    'Apply a principle when a concrete change hurts, not in advance for every class.',
    'Place the interface with the code that uses it, not with the implementation.',
    'Use sealed interfaces if the number of variants is fixed and you want the compiler to check for completeness.',
  ],
  interview: [
    { level: 'beginner', question: 'What does SOLID stand for?', answer: 'Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation and Dependency Inversion: five principles for object-oriented code that is easy to change.' },
    { level: 'beginner', question: 'Explain the Single Responsibility Principle with an example.', answer: 'A class should have one reason to change. If an invoice class calculates, prints and stores, I split it into three classes, because tax, layout and storage change independently.' },
    { level: 'intermediate', question: 'What does "open for extension, closed for modification" mean in practice?', answer: 'New behaviour is added as a new implementation of an interface, for example another payment type. The existing, tested code with its loop over the implementations remains as it is.' },
    { level: 'intermediate', question: 'Why is a square as a subclass of a rectangle problematic?', answer: 'Code that sets width and height independently gets a wrong area with the square. The subtype breaks an assumption that the base type permits, and that violates Liskov.' },
    { level: 'advanced', question: 'How do dependency inversion, dependency injection and an IoC container differ?', answer: 'The principle says that both sides depend on an abstraction. Injection passes the concrete object from outside. The container automates this creation and wiring.' },
    { level: 'scenario', question: 'You find a `switch` over the payment type in eight places. How do you proceed?', answer: 'First I secure the behaviour with tests. Then I move the behaviour into an interface with one class per type, replace the places one after the other, and leave a single place for the selection.' },
    { level: 'production', question: 'A module consists of 40 tiny interfaces, and nobody finds their way around. Were the principles applied correctly?', answer: 'Not their purpose. Each abstraction costs readability. I merge those that only ever change together and keep those at real boundaries such as database, network and clock.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Splitting a class', task: 'Take a class `UserManager` that checks, stores and sends mail, and split it.', expected: 'Three classes result, each with a comment giving the reason for a change, and the checks can be tested without storage.' },
    { level: 'intermediate', title: 'New discount', task: 'Build a price calculation with interchangeable discounts and then add a further type of discount.', expected: 'The commit of the new discount only contains one new class and one line for the registration.' },
    { level: 'advanced', title: 'Repairing Liskov', task: 'Rebuild the rectangle and square example so that no subtype breaks a promise.', expected: '`Shape` has `area()`, both are immutable records, and the old error can no longer be written.' },
  ],
  quiz: [
    { question: 'Which principle does an implementation violate that throws `UnsupportedOperationException` for a promised method?', options: ['Open/Closed', 'Liskov Substitution', 'Dependency Inversion'], answer: 1, explanation: 'The object cannot be used everywhere the base type is expected.' },
    { question: 'Where should the interface `OrderRepository` be located according to Dependency Inversion?', options: ['In the package of the database implementation', 'In a package `interfaces`', 'With the business logic that uses it'], answer: 2, explanation: 'The business logic states what it needs; the technology adapts to it.' },
    { question: 'When is a sealed interface with `switch` a better choice than an open interface?', options: ['When the variants are fixed and new operations are added', 'When anyone should be able to add variants', 'Never'], answer: 0, explanation: 'With a fixed set, the compiler checks for completeness, and new operations do not need any changes to the variants.' },
  ],
  diagrams: [],
};
