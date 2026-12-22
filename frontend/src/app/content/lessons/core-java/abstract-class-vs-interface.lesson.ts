import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'abstract-class-vs-interface',
  title: 'Abstract Class vs Interface',
  level: 'intermediate',
  minutes: 15,
  summary: 'The comparison with decision criteria: state or contract, one parent or several roles, and how both work together.',

  definition: [
    'An abstract class is an unfinished class: it can contain state, constructors and finished methods.',
    'An interface is a contract: it states what can be done, without its own state.',
  ],
  why: [
    'The question is asked in almost every interview, and the choice determines how flexible an application remains.',
  ],
  internals: [
    'Abstract class: fields, constructors, any visibility, only one per class. For closely related types.',
    'Interface: no instance fields, no constructors, methods `public`, any number per class. For abilities across types.',
    'Since Java 8, interfaces have `default` and `static` methods, so the difference is mainly state and constructors.',
    'Often the best solution is both: an interface as a contract and an abstract class with a common implementation (skeleton), for example `List` and `AbstractList`.',
    'Rule of thumb: begin with an interface. Add an abstract class if several implementations share state or code.',
    'Sealed interfaces with records are a third option for fixed sets of data.',
  ],
  syntax: [
    {
      title: 'Comparison',
      level: 'intermediate',
      language: 'text',
      code: `                        abstract class              interface
State (fields)          yes                         only constants
Constructor             yes                         no
Finished methods        yes                         default, static, private
Visibility              any                         public (private for helpers)
Number per class        one                         any
Relationship            "is a", close               "can", role
Adding a method later   finished one without harm   default without harm`,
    },
  ],
  examples: [
    {
      title: 'State or ability',
      level: 'beginner',
      language: 'java',
      filename: 'Animals.java',
      code: `public class Animals {
    static abstract class Animal {                       // common state
        private final String name; private int energy = 5;
        Animal(String name) { this.name = name; }
        void eat() { energy += 3; }
        String state() { return name + " energy " + energy; }
        abstract String sound();
    }
    interface Flyer { String fly(); }                    // ability across types
    interface Swimmer { String swim(); }

    static class Duck extends Animal implements Flyer, Swimmer {
        Duck() { super("Duck"); }
        @Override String sound() { return "Quack"; }
        @Override public String fly() { return "flies low"; }
        @Override public String swim() { return "swims"; }
    }
    static class Plane implements Flyer { @Override public String fly() { return "flies high"; } }

    public static void main(String[] args) {
        Duck duck = new Duck();
        duck.eat();
        System.out.println(duck.state() + ", " + duck.sound() + ", " + duck.swim());
        for (Flyer flyer : new Flyer[] {duck, new Plane()}) System.out.println(flyer.fly());
    }
}`,
      output: `Duck energy 8, Quack, swims
flies low
flies high`,
      runnable: true,
      steps: [
        'Name and energy belong to every animal, therefore an abstract class.',
        'Flying is an ability that an aeroplane also has. It is not an animal, so an interface fits.',
      ],
    },
    {
      title: 'Both together',
      level: 'intermediate',
      language: 'java',
      filename: 'Skeleton.java',
      code: `import java.util.AbstractList;
import java.util.List;

public class Skeleton {
    interface Cache { String get(String key); int hits(); }                  // contract for callers

    static abstract class AbstractCache implements Cache {                     // common part, optional
        private int hits;
        private String lastKey, lastValue;
        @Override public final String get(String key) {
            if (key.equals(lastKey)) { hits++; return lastValue; }
            lastKey = key;
            return lastValue = load(key);
        }
        @Override public int hits() { return hits; }
        protected abstract String load(String key);
    }
    static class UpperCache extends AbstractCache { @Override protected String load(String key) { return key.toUpperCase(); } }

    /** The same pattern in the JDK: two methods, and the rest of List is finished. */
    static class Squares extends AbstractList<Integer> {
        private final int n;
        Squares(int n) { this.n = n; }
        @Override public Integer get(int i) { return i * i; }
        @Override public int size() { return n; }
    }

    public static void main(String[] args) {
        Cache cache = new UpperCache();
        cache.get("a"); cache.get("a"); cache.get("b");
        System.out.println(cache.get("b") + " hits " + cache.hits());
        List<Integer> squares = new Squares(5);
        System.out.println(squares + " " + squares.contains(9) + " " + squares.subList(1, 3));
    }
}`,
      output: `B hits 2
[0, 1, 4, 9, 16] true [1, 4]`,
      runnable: true,
      steps: [
        'Callers know only `Cache`. Whoever wants can inherit from `AbstractCache`, and whoever already has another parent implements the interface directly.',
        '`AbstractList` delivers output, searching and partial lists from `get` and `size`.',
      ],
    },
    {
      title: 'Choosing for a change',
      level: 'advanced',
      language: 'java',
      filename: 'Evolution.java',
      code: `import java.util.List;

public class Evolution {
    // Contract for extensions by others
    interface Exporter {
        String export(List<String> rows);
        default String mediaType() { return "text/plain"; }                 // added later, breaks nobody
    }

    // Fixed set of results: sealed instead of open
    sealed interface Result permits Success, Failure {}
    record Success(String content, String type) implements Result {}
    record Failure(String reason) implements Result {}

    static Result run(Exporter exporter, List<String> rows) {
        if (rows.isEmpty()) return new Failure("no rows");
        return new Success(exporter.export(rows), exporter.mediaType());
    }

    static String show(Result result) {
        return switch (result) {
            case Success(var content, var type) -> type + " -> " + content;
            case Failure(var reason) -> "error: " + reason;
        };
    }

    static class Json implements Exporter {
        @Override public String export(List<String> rows) { return "[\\"" + String.join("\\",\\"", rows) + "\\"]"; }
        @Override public String mediaType() { return "application/json"; }
    }

    public static void main(String[] args) {
        Exporter old = rows -> String.join(";", rows);                        // written before mediaType existed
        List<String> rows = List.of("a", "b");
        System.out.println(show(run(old, rows)));
        System.out.println(show(run(new Json(), rows)));
        System.out.println(show(run(old, List.of())));
    }
}`,
      output: `text/plain -> a;b
application/json -> ["a","b"]
error: no rows`,
      runnable: true,
      steps: [
        'An open interface fits for extensions, a sealed one for a fixed set.',
        'Thanks to the default method, the old exporter continues to work.',
        'The JSON here is only for illustration. In real code, use a library that escapes special characters.',
      ],
    },
  ],
  lineByLine: [
    { code: 'extends Animal implements Flyer', note: 'One parent, several roles.' },
    { code: 'abstract class with fields', note: 'Shares state.' },
    { code: 'interface + abstract class', note: 'Contract with an optional basis.' },
    { code: 'sealed interface', note: 'Fixed set of types.' },
  ],
  realWorld: [
    'JDK: `Map` and `AbstractMap`.',
    'Frameworks offer interfaces and convenient base classes.',
    'Domain models with sealed types and records.',
  ],
  mistakes: [
    { mistake: 'Abstract class without state and without finished methods.', fix: 'This is an interface.' },
    { mistake: 'Interface with many default methods that depend on each other.', fix: 'Better an abstract class or a helper class.' },
    { mistake: 'Forcing users to inherit.', fix: 'Offer an interface, so they stay free.' },
    { mistake: 'Always creating both.', fix: 'Only if several implementations share something.' },
  ],
  bestPractices: [
    'Start with an interface.',
    'Choose an abstract class for shared state.',
    'Let parameters have the interface type.',
    'Prefer composition for sharing code.',
    'Use sealed types for fixed sets.',
  ],
  interview: [
    { level: 'beginner', question: 'Name the most important differences between an abstract class and an interface.', answer: 'An abstract class can have instance fields and constructors, and a class can extend only one. An interface has no state, its methods are public, and a class can implement any number. Both can contain finished methods.' },
    { level: 'beginner', question: 'When do you use an abstract class?', answer: 'When closely related classes share state or implementation and a true "is a" applies, for example different types of accounts with a common balance and common rules.' },
    { level: 'intermediate', question: 'When do you use an interface?', answer: 'For an ability or a contract that unrelated classes can fulfil, such as `Comparable`, or at a boundary at which the implementation should be interchangeable, such as a repository. Also if a class needs several roles.' },
    { level: 'intermediate', question: 'Since interfaces have default methods, are abstract classes superfluous?', answer: 'No. Interfaces still have no instance fields and no constructors, so they cannot manage state or enforce rules when creating. Their methods are always public, and default methods cannot be `final`. For a fixed process with protected steps or for shared state, an abstract class is suitable. For adding functions to a contract, a default is better.' },
    { level: 'advanced', question: 'What is the skeletal implementation, and what are its advantages and disadvantages?', answer: 'An interface defines the contract, and an abstract class implements most of it, based on a few methods, such as `AbstractList`. Advantages: implementing becomes easy, the contract is nevertheless free of inheritance, and a class with another parent can implement it directly or delegate to an inner class. Disadvantages: two types must be maintained, and the skeleton determines which methods call each other, which must be documented, otherwise subclasses break with changes. With default methods, a separate skeleton is often unnecessary, unless state is needed.' },
    { level: 'scenario', question: 'In an interview, you are asked to model a payment system with card, PayPal and invoice. Interface or abstract class?', answer: 'I begin with an interface `PaymentMethod` with `pay(amount)`, because the methods have little in common and callers only want to pay. If it turns out that all need a check of the amount and logging, I put this in a service that calls the method, or in an abstract class as an addition. I explain the criterion: shared contract or shared state? I also mention that the set may be fixed: then a sealed interface with records and a `switch` is possible. I ask whether third parties should add methods, since this decides between open and sealed.' },
    { level: 'production', question: 'Your framework requires users to extend BaseEntity. Customers complain that they cannot use their own hierarchy. How do you solve this without breaking anyone?', answer: 'I analyse what the framework really needs from `BaseEntity`, perhaps only id and version. From this, I extract an interface `Entity` and let `BaseEntity` implement it. The framework\'s methods now accept `Entity`. This is source compatible for most, but not binary compatible, since signatures change, so I keep the old ones as `@Deprecated` bridges. Existing users keep inheriting, new ones can implement the interface. I document which rules apply, for example for `equals`, and provide tests that an own implementation must pass. In the next main version, the bridges are removed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Table', task: 'Explain the comparison table with your own example for each row.', expected: 'Seven examples, none from this lesson.' },
    { level: 'intermediate', title: 'Deciding', task: 'Choose for six situations between abstract class, interface, sealed interface and no abstraction.', expected: 'Each choice is justified in one sentence.' },
    { level: 'advanced', title: 'Skeleton', task: 'Write an interface and a skeleton for a counter, plus one implementation without the skeleton.', expected: 'Callers do not notice the difference.' },
  ],
  quiz: [
    { question: 'What can only an abstract class have?', options: ['Finished methods', 'Constants', 'Instance fields', 'Static methods'], answer: 2, explanation: 'Interfaces have no state per object.' },
    { question: 'What fits for the ability "can be compared" of different classes?', options: ['An abstract class', 'An interface', 'A final class', 'An enum'], answer: 1, explanation: 'It is a role across types.' },
    { question: 'Which pair shows contract and skeleton in the JDK?', options: ['String and StringBuilder', 'List and AbstractList', 'Object and Class', 'Integer and int'], answer: 1, explanation: 'Two methods are enough for a finished list.' },
  ],
  diagrams: [],
};
