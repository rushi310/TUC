import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'interfaces',
  title: 'Interfaces',
  level: 'intermediate',
  minutes: 20,
  summary: 'Contracts between classes: implements, several interfaces, default and static methods, and a preview of functional interfaces.',

  definition: [
    'An interface describes which methods a class offers. A class that implements it promises to have them.',
  ],
  why: [
    'Code that depends only on an interface works with every implementation, including one for tests.',
  ],
  internals: [
    'Methods without a body are automatically `public abstract`. Fields are automatically `public static final`.',
    'A class can implement several interfaces: `class A implements B, C`.',
    '`default` methods have a body and are inherited (since Java 8). `static` methods belong to the interface. `private` methods help internally (since Java 9).',
    'An interface can extend several others with `extends`.',
    'If two interfaces have the same default method, the class must override it and can choose with `B.super.method()`.',
    'An interface with exactly one abstract method is functional and can be implemented by a lambda.',
    'Interfaces have no constructors and no state of their own.',
  ],
  syntax: [
    {
      title: 'Structure',
      level: 'intermediate',
      language: 'java',
      code: `interface Payment {
    int MAX_CENTS = 1_000_000;                                   // constant
    boolean pay(int cents);                                      // abstract
    default boolean payAll(int... amounts) {                     // finished
        for (int a : amounts) if (!pay(a)) return false;
        return true;
    }
    static Payment none() { return cents -> false; }             // belongs to the interface
}`,
    },
  ],
  examples: [
    {
      title: 'A contract, two implementations',
      level: 'beginner',
      language: 'java',
      filename: 'Printers.java',
      code: `public class Printers {
    interface Printer { String print(String text); }

    static class Laser implements Printer {
        @Override public String print(String text) { return "laser: " + text; }
    }
    static class Label implements Printer {
        @Override public String print(String text) { return "[" + text.toUpperCase() + "]"; }
    }

    static void job(Printer printer) { System.out.println(printer.print("hello")); }

    public static void main(String[] args) {
        job(new Laser());
        job(new Label());
        job(text -> "lambda: " + text);
    }
}`,
      output: `laser: hello
[HELLO]
lambda: hello`,
      runnable: true,
      steps: [
        '`job` requires only something that can print.',
        'The implementing method must be `public`, as it is in the interface.',
        'Since there is only one abstract method, a lambda also works.',
      ],
    },
    {
      title: 'Several interfaces and default methods',
      level: 'intermediate',
      language: 'java',
      filename: 'SmartDevices.java',
      code: `public class SmartDevices {
    interface Switchable {
        boolean isOn();
        void set(boolean on);
        default void toggle() { set(!isOn()); }
        default String status() { return isOn() ? "on" : "off"; }
    }
    interface Dimmable {
        int level();
        default String status() { return level() + " %"; }
    }

    static class Lamp implements Switchable, Dimmable {
        private boolean on;
        @Override public boolean isOn() { return on; }
        @Override public void set(boolean on) { this.on = on; }
        @Override public int level() { return on ? 80 : 0; }
        @Override public String status() {                    // conflict: must be decided here
            return Switchable.super.status() + ", " + Dimmable.super.status();
        }
    }

    public static void main(String[] args) {
        Lamp lamp = new Lamp();
        System.out.println(lamp.status());
        lamp.toggle();
        System.out.println(lamp.status());
        System.out.println((lamp instanceof Switchable) + " " + (lamp instanceof Dimmable));
    }
}`,
      output: `off, 0 %
on, 80 %
true true`,
      runnable: true,
      steps: [
        '`toggle` is finished in the interface and uses only its abstract methods.',
        'Without its own `status`, the class would not compile, as both defaults are in conflict.',
        'A class can play several roles.',
      ],
    },
    {
      title: 'Interchangeable and testable',
      level: 'advanced',
      language: 'java',
      filename: 'Checkout.java',
      code: `import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

public class Checkout {
    interface PaymentGateway { boolean charge(String customer, int cents); }

    @FunctionalInterface interface Discount {
        int apply(int cents);
        default Discount then(Discount next) { return cents -> next.apply(apply(cents)); }
        static Discount percent(int p) { return cents -> cents * (100 - p) / 100; }
        static Discount minus(int amount) { return cents -> Math.max(0, cents - amount); }
    }

    private final PaymentGateway gateway; private final Discount discount; private final Supplier<LocalTime> clock;
    Checkout(PaymentGateway gateway, Discount discount, Supplier<LocalTime> clock) { this.gateway = gateway; this.discount = discount; this.clock = clock; }

    String buy(String customer, int cents) {
        int price = clock.get().isBefore(LocalTime.NOON) ? discount.apply(cents) : cents;
        return gateway.charge(customer, price) ? "paid " + price : "declined";
    }

    public static void main(String[] args) {
        List<String> charged = new ArrayList<>();                                // replacement for a real provider
        PaymentGateway fake = (customer, cents) -> { charged.add(customer + ":" + cents); return cents < 5000; };
        Discount both = Discount.percent(10).then(Discount.minus(100));

        System.out.println(new Checkout(fake, both, () -> LocalTime.of(9, 0)).buy("asha", 2000));
        System.out.println(new Checkout(fake, both, () -> LocalTime.of(15, 0)).buy("ben", 2000));
        System.out.println(new Checkout(fake, both, () -> LocalTime.of(15, 0)).buy("chitra", 9000));
        System.out.println(charged);
    }
}`,
      output: `paid 1700
paid 2000
declined
[asha:1700, ben:2000, chitra:9000]`,
      runnable: true,
      steps: [
        'Everything that comes from outside, payment and time, is behind an interface. Tests therefore need neither network nor a certain time of day.',
        '`then` combines two discounts. Such default methods turn a small interface into a useful tool.',
        'The order of discounts matters: first 10 %, then minus 100.',
      ],
    },
  ],
  lineByLine: [
    { code: 'class A implements B, C', note: 'Fulfils two contracts.' },
    { code: 'default void toggle() { ... }', note: 'Finished method in the interface.' },
    { code: 'B.super.status()', note: 'Chooses the default of a certain interface.' },
    { code: '@FunctionalInterface', note: 'The compiler ensures that there is exactly one abstract method.' },
  ],
  realWorld: [
    '`List`, `Comparable`, `Runnable` and `AutoCloseable`.',
    'Repositories and services in Spring.',
    'Drivers and plugins.',
  ],
  mistakes: [
    { mistake: 'Forgetting `public` when implementing.', fix: '"attempting to assign weaker access privileges".' },
    { mistake: 'An interface with 25 methods.', fix: 'Nobody needs all of them. Divide it.' },
    { mistake: 'An interface for every class "just in case".', fix: 'Only where there are several implementations or a boundary.' },
    { mistake: 'Using interfaces as a collection of constants.', fix: 'Use a class or an enum.' },
  ],
  bestPractices: [
    'Small interfaces by role.',
    'Name them by ability or role: `Comparable`, `PaymentGateway`.',
    'Use default methods for additions, not for complicated logic.',
    'Declare parameters and fields with the interface type.',
    'Describe in the documentation what applies beyond the types.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an interface?', answer: 'A contract that states which methods a class must offer, without determining how. Classes implement it with `implements`. A class can implement several interfaces.' },
    { level: 'beginner', question: 'Which access modifier do interface methods have?', answer: 'Abstract and default methods are automatically `public`. The implementing class must therefore also declare them `public`. Since Java 9, there are also `private` helper methods.' },
    { level: 'intermediate', question: 'What are default methods, and why were they introduced?', answer: 'Methods with a body in an interface. They were introduced with Java 8 so that existing interfaces could be extended without breaking all implementations, for example `List.sort` or `Collection.stream`.' },
    { level: 'intermediate', question: 'A class implements two interfaces with the same default method. What must it do?', answer: 'The class does not compile until it overrides the method. In it, it can choose a version with `A.super.method()` or write its own. If one of the two interfaces extends the other, the more specific one wins automatically. A method from a parent class always has priority over a default.' },
    { level: 'advanced', question: 'How do you recognise a good interface?', answer: 'It is defined from the point of view of the user and not of the implementation, is small, contains no technical details such as SQL or HTTP types, and its methods belong together. A second implementation, for example for tests, is written quickly. The documentation states what types cannot: permitted values, behaviour with `null`, exceptions, thread safety. If implementations throw `UnsupportedOperationException` or leave methods empty, it is too broad. Interfaces should belong to the module that uses them, which reverses the dependency on technology.' },
    { level: 'scenario', question: 'Your class uses new StripeClient() directly, and the tests really debit money. How do you change it?', answer: 'I define an interface from the point of view of my application: `PaymentGateway` with `charge(customer, amount)`, without Stripe types. `StripeGateway` implements it and translates. My class receives the interface in the constructor. In the test, I pass a simple implementation that remembers calls and can simulate a rejection. For the real one, there are a few tests against the provider\'s test environment. As an immediate measure, I ensure that tests have no real access data.' },
    { level: 'production', question: 'You maintain an interface that is implemented by 40 external teams, and it needs a new method. What options do you have?', answer: 'An abstract method would break all implementations when compiling, or at run time with an `AbstractMethodError`. Options: a `default` method with sensible behaviour, such as using existing methods, if it is correct for everyone. Or a new interface that extends the old one, with a check using `instanceof` in the calling code. Or a second version in parallel with a transition period. If no sensible default exists, throwing `UnsupportedOperationException` is only honest if the caller can ask beforehand whether it is supported. I check the effect with a few implementations, test binary compatibility in the build, and announce it with examples.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Contract', task: 'Write an interface `Sortable` with two implementations for different sorting methods.', expected: 'The calling method is the same.' },
    { level: 'intermediate', title: 'Several roles', task: 'Build a class that implements three small interfaces, and methods that each need only one.', expected: 'Each method states the smallest type.' },
    { level: 'advanced', title: 'Own default', task: 'Extend an interface with a default method without changing its implementations.', expected: 'All still compile.' },
  ],
  quiz: [
    { question: 'How many interfaces can a class implement?', options: ['One', 'Two', 'Any number', 'None if it extends a class'], answer: 2, explanation: 'Only the number of parent classes is limited to one.' },
    { question: 'What are fields in an interface automatically?', options: ['private', 'public static final', 'protected', 'transient'], answer: 1, explanation: 'Interface fields are implicitly public, static and final, so they act as constants.' },
    { question: 'What makes an interface functional?', options: ['The annotation', 'A default method', 'Exactly one abstract method', 'No methods'], answer: 2, explanation: 'The annotation only checks it.' },
  ],
  diagrams: [],
};
