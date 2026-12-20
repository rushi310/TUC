import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'polymorphism-practice',
  title: 'Polymorphism Practice',
  level: 'intermediate',
  minutes: 45,
  summary: 'Three practical projects with complete solutions: payment system, area calculator and notification service, each extendable without changing existing code.',

  definition: [
    'The exercises combine interfaces, abstract classes, overriding and composition into small systems.',
  ],
  why: [
    'Only with a real extension does it become apparent whether a design holds: can a new type be added without changing the old code?',
  ],
  internals: [
    'Procedure: write the calling code first. What does it need? This becomes the interface.',
    'Put the choice of concrete classes in one place: `main`, a factory or a map.',
    'Rules that apply to all belong around the polymorphic call and not in each implementation.',
    'Test for success: add one more type and count how many existing files change. The goal is one, the place of the choice.',
  ],
  syntax: [
    {
      title: 'Pattern',
      level: 'intermediate',
      language: 'java',
      code: `interface Strategy { Result execute(Input input); }             // what varies
class Service {                                                 // what stays the same
    private final Map<String, Strategy> strategies;
    Service(Map<String, Strategy> strategies) { this.strategies = Map.copyOf(strategies); }
    Result run(String name, Input input) {
        Strategy s = strategies.get(name);
        if (s == null) throw new IllegalArgumentException("unknown: " + name);
        return s.execute(input);
    }
}`,
    },
  ],
  examples: [
    {
      title: 'Area calculator',
      level: 'beginner',
      language: 'java',
      filename: 'AreaCalculator.java',
      code: `import java.util.List;
import java.util.Locale;

public class AreaCalculator {
    interface Shape { double area(); default String label() { return getClass().getSimpleName(); } }

    record Circle(double radius) implements Shape {
        Circle { if (radius <= 0) throw new IllegalArgumentException("radius must be positive"); }
        public double area() { return Math.PI * radius * radius; }
    }
    record Rectangle(double width, double height) implements Shape {
        public double area() { return width * height; }
        @Override public String label() { return width == height ? "Square" : "Rectangle"; }
    }
    /** Consists of other shapes and is itself one. */
    record Group(List<Shape> parts) implements Shape {
        public double area() { double sum = 0; for (Shape s : parts) sum += s.area(); return sum; }
    }

    public static void main(String[] args) {
        Group group = new Group(List.of(new Rectangle(2, 3), new Rectangle(2, 2)));
        Shape largest = null;
        for (Shape shape : List.of(new Circle(1), new Rectangle(2, 2), group)) {
            System.out.printf(Locale.ROOT, "%-10s %.2f%n", shape.label(), shape.area());
            if (largest == null || shape.area() > largest.area()) largest = shape;
        }
        System.out.println("largest: " + largest.label());
    }
}`,
      output: `Circle     3.14
Square     4.00
Group      10.00
largest: Group`,
      runnable: true,
      steps: [
        'The loop works with every shape, including the group made up of shapes. This is the composite pattern.',
        '`Rectangle(2, 2)` overrides the default name.',
      ],
    },
    {
      title: 'Payment system',
      level: 'intermediate',
      language: 'java',
      filename: 'PaymentSystem.java',
      code: `import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class PaymentSystem {
    record Receipt(boolean ok, String text) {}

    interface PaymentMethod { Receipt pay(int cents); default int fee(int cents) { return 0; } }

    static class Card implements PaymentMethod {
        private int limit;
        Card(int limit) { this.limit = limit; }
        @Override public int fee(int cents) { return cents / 100; }                 // 1 %
        @Override public Receipt pay(int cents) {
            if (cents > limit) return new Receipt(false, "card limit exceeded");
            limit -= cents;
            return new Receipt(true, "card");
        }
    }
    static class Wallet implements PaymentMethod {
        private int balance;
        Wallet(int balance) { this.balance = balance; }
        @Override public Receipt pay(int cents) {
            if (cents > balance) return new Receipt(false, "wallet empty");
            balance -= cents;
            return new Receipt(true, "wallet");
        }
    }

    /** Applies to every method: check, fee, log. */
    static class Cashier {
        private final Map<String, PaymentMethod> methods = new LinkedHashMap<>();
        private final List<String> log = new ArrayList<>();
        Cashier register(String name, PaymentMethod method) { methods.put(name, method); return this; }
        Receipt pay(String name, int cents) {
            if (cents <= 0) throw new IllegalArgumentException("amount must be positive");
            PaymentMethod method = methods.get(name);
            if (method == null) return new Receipt(false, "unknown method, available: " + methods.keySet());
            int total = cents + method.fee(cents);
            Receipt receipt = method.pay(total);
            log.add(name + " " + total + (receipt.ok() ? " ok" : " failed"));
            return receipt;
        }
    }

    public static void main(String[] args) {
        Cashier cashier = new Cashier().register("card", new Card(5000)).register("wallet", new Wallet(1000));
        System.out.println(cashier.pay("card", 4000));
        System.out.println(cashier.pay("card", 4000));
        System.out.println(cashier.pay("wallet", 1000));
        System.out.println(cashier.pay("crypto", 100));
        System.out.println(cashier.log);
    }
}`,
      output: `Receipt[ok=true, text=card]
Receipt[ok=false, text=card limit exceeded]
Receipt[ok=true, text=wallet]
Receipt[ok=false, text=unknown method, available: [card, wallet]]
[card 4040 ok, card 4040 failed, wallet 1000 ok]`,
      runnable: true,
      steps: [
        'The check and the log are in the `Cashier` and cannot be forgotten by any method.',
        'A rejected payment is an expected result and therefore a value and not an exception.',
        'A new method needs one class and one `register` call.',
      ],
    },
    {
      title: 'Notification service',
      level: 'advanced',
      language: 'java',
      filename: 'NotificationService.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class NotificationService {
    interface Channel { void send(String to, String text); }

    /** Extensions as wrappers: each can be combined with every channel. */
    record Retrying(Channel inner, int attempts) implements Channel {
        public void send(String to, String text) {
            for (int i = 1; ; i++) {
                try { inner.send(to, text); return; }
                catch (IllegalStateException e) { if (i == attempts) throw e; }
            }
        }
    }
    record Fallback(Channel first, Channel second) implements Channel {
        public void send(String to, String text) {
            try { first.send(to, text); } catch (IllegalStateException e) { second.send(to, text); }
        }
    }
    record Shortened(Channel inner, int max) implements Channel {
        public void send(String to, String text) { inner.send(to, text.length() <= max ? text : text.substring(0, max - 1) + "…"); }
    }

    static final List<String> sent = new ArrayList<>();
    static Channel reliable(String name) { return (to, text) -> sent.add(name + "(" + to + "): " + text); }
    static Channel failing(String name, int failures) {
        int[] left = {failures};
        return (to, text) -> {
            if (left[0]-- > 0) { sent.add(name + " failed"); throw new IllegalStateException(name + " down"); }
            sent.add(name + "(" + to + "): " + text);
        };
    }

    public static void main(String[] args) {
        Channel mail = new Retrying(failing("mail", 1), 3);
        Channel sms = new Shortened(reliable("sms"), 12);
        Channel push = new Fallback(new Retrying(failing("push", 9), 2), sms);

        mail.send("asha", "Welcome!");
        push.send("ben", "Your parcel has arrived");
        sent.forEach(System.out::println);
    }
}`,
      output: `mail failed
mail(asha): Welcome!
push failed
push failed
sms(ben): Your parcel…`,
      runnable: true,
      steps: [
        'Repeating, replacing and shortening are written once and work with every channel. This is the decorator pattern.',
        'With inheritance, a class would be needed for every combination: `RetryingMail`, `RetryingShortenedSms` and so on.',
        'The calling code sees only a `Channel`, regardless of how many layers are behind it.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Map<String, Strategy>', note: 'Choice in one place.' },
    { code: 'default int fee(...) { return 0; }', note: 'Only those that differ override it.' },
    { code: 'record Retrying(Channel inner, ...) implements Channel', note: 'Wrapper with an additional ability.' },
    { code: 'record Group(List<Shape> parts) implements Shape', note: 'Whole and part have the same type.' },
  ],
  realWorld: [
    'Payment providers in shops.',
    'Alerting in monitoring tools, with replacement channels.',
    'Drawing programs with groups.',
  ],
  mistakes: [
    { mistake: 'Common rules in each implementation.', fix: 'They are forgotten. Put them around the call.' },
    { mistake: '`instanceof Card` in the cashier for the fee.', fix: 'Put the fee in the interface.' },
    { mistake: 'Exceptions for expected rejections.', fix: 'Return a result.' },
    { mistake: 'Solving combinations with inheritance.', fix: 'Use wrappers.' },
  ],
  bestPractices: [
    'Derive the interface from the calling code.',
    'Expand only when the second case exists.',
    'Test each implementation with the same tests.',
    'State the available choices in error messages.',
    'After each extension, count the changed files.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you check whether a design can really be extended?', answer: 'I add a further type and look at which existing files I have to change. Ideally, only the place at which the types are registered. If I must change several `if` or `switch` statements, the distinction is in the wrong place.' },
    { level: 'beginner', question: 'Why is the fee a default method in the payment system?', answer: 'Most methods have no fee, so 0 is a sensible standard. Only those that deviate, such as the card, override the method. The cashier calls it for all without knowing which method it is.' },
    { level: 'intermediate', question: 'What is the composite pattern in the area calculator?', answer: 'A group of shapes implements the same interface as a single shape and adds up the areas of its parts. Callers do not have to distinguish whether they have one or many. Groups can also contain groups.' },
    { level: 'intermediate', question: 'Why are repeating and shortening implemented as wrappers and not in the channels?', answer: 'They are independent of the channel. As wrappers, they are written and tested once and can be combined in any order. In the channels, the code would be repeated, and inheritance would need a class for each combination.' },
    { level: 'advanced', question: 'In which order should wrappers such as retry, log, cache and time limit be arranged?', answer: 'The order changes the meaning. A time limit inside the retry applies per attempt, outside it applies to all together. A log inside shows every attempt, outside only the result. A cache usually belongs on the outside, so that hits cause neither attempts nor logs. A circuit breaker is outside the retry, if several failures are to count as one, or inside, if every attempt should count. I write the order down in one place, test it with a failing inner channel, and check the maximum total duration: attempts times time limit plus waiting times must be below the limit of the caller.' },
    { level: 'scenario', question: 'The notification service sends some customers the same SMS three times. How do you find and correct it?', answer: 'Probably the sending was successful, but the answer was too late, so the retry sent it again. Look in the log for attempts with a time-out and compare them with the provider\'s log. A time-out does not mean that nothing happened. Solution: every message gets a unique key that the provider uses to recognise repetitions, if it supports it. Otherwise repeat only in the event of errors in which it is certain that nothing was sent, such as a refused connection. In addition, store sent messages and check before sending. Test with a channel that sends and then throws.' },
    { level: 'production', question: 'A new payment provider is to be introduced for 5 % of customers, without endangering existing payments. How does the design help, and what do you add?', answer: 'The provider is a new implementation of `PaymentMethod`, existing ones remain untouched. The choice is extended by a rule that assigns customers permanently to a group by their number, with a percentage that can be changed without a deployment and an immediate switch to 0. I measure success rate, duration and errors separately for each provider and define limits at which it is switched back automatically. Each payment stores which provider it ran through, since refunds must go the same way. Before that, I let the same test suite run against both, including rejection, time-out and double sending. A daily comparison with the statements of the provider finds differences. Only then do I increase the share step by step.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Extending', task: 'Add an invoice payment with an upper limit and a triangle.', expected: 'No existing class is changed.' },
    { level: 'intermediate', title: 'Discount rules', task: 'Build an interchangeable and combinable discount system.', expected: 'The order is adjustable, and tests show its effect.' },
    { level: 'advanced', title: 'Chat commands', task: 'Write a program that executes commands such as "add 1 2" and "reverse abc" through a map of command objects.', expected: 'A help function lists all registered commands automatically.' },
  ],
  quiz: [
    { question: 'Where does a rule belong that applies to all payment methods?', options: ['In every method', 'In main', 'In the class that calls the methods', 'In the interface as a constant'], answer: 2, explanation: 'It cannot be forgotten there.' },
    { question: 'What does a wrapper (decorator) have to do?', options: ['Inherit from all channels', 'Implement the same interface and call the inner object', 'Be static', 'Have no state'], answer: 1, explanation: 'Callers notice no difference.' },
    { question: 'How many files should change for a new type?', options: ['All', 'None, not even a new one', 'One new one plus the place of registration', 'Every method with a switch'], answer: 2, explanation: 'This shows an extendable design.' },
  ],
  diagrams: [],
};
