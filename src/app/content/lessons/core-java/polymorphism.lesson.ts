import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'polymorphism',
  title: 'Polymorphism',
  level: 'intermediate',
  minutes: 20,
  summary: 'One call, many behaviours: overloading at compile time, overriding at run time, and why this replaces long if chains.',

  definition: [
    'Polymorphism ("many forms") means that the same call does something different depending on the type.',
    'Compile-time polymorphism arises through overloading, run-time polymorphism through overriding.',
  ],
  why: [
    'Code that works with a general type does not have to be changed when a new type is added.',
  ],
  internals: [
    'Compile time: the compiler chooses the overloaded method by the declared types of the arguments.',
    'Run time: the JVM chooses the overridden method by the actual object. This is called dynamic dispatch.',
    'Two decisions per call: the compiler determines the signature by the declared type, then the JVM determines the version by the object.',
    'Each class has an internal table of its methods, so that the choice takes hardly any time.',
    'Fields, `static`, `private` and `final` methods do not take part in dynamic dispatch.',
    'Conditions: a common parent type or interface, an overridden method, and a call through the common type.',
  ],
  syntax: [
    {
      title: 'Both kinds',
      level: 'intermediate',
      language: 'java',
      code: `int add(int a, int b)            // overloading: chosen by the compiler
double add(double a, double b)

Shape s = new Circle(2);         // overriding: chosen by the JVM
s.area();                        // version of Circle`,
    },
  ],
  examples: [
    {
      title: 'One loop for all types',
      level: 'beginner',
      language: 'java',
      filename: 'Notifications.java',
      code: `import java.util.List;

public class Notifications {
    interface Channel { String send(String text); }
    record Email(String address) implements Channel { public String send(String text) { return "mail to " + address + ": " + text; } }
    record Sms(String number) implements Channel { public String send(String text) { return "sms to " + number + ": " + text.substring(0, Math.min(10, text.length())); } }

    static void notifyAll(List<Channel> channels, String text) {
        for (Channel channel : channels) {
            System.out.println(channel.send(text));
        }
    }

    public static void main(String[] args) {
        notifyAll(List.of(new Email("asha@example.com"), new Sms("555")), "Your order has been sent");
    }
}`,
      output: `mail to asha@example.com: Your order has been sent
sms to 555: Your order`,
      runnable: true,
      steps: [
        '`notifyAll` knows only `Channel`. It does not know which kinds exist.',
        'A further channel needs only a new class.',
      ],
    },
    {
      title: 'Overloading and overriding together',
      level: 'intermediate',
      language: 'java',
      filename: 'TwoDecisions.java',
      code: `public class TwoDecisions {
    static class Animal {}
    static class Cat extends Animal {}

    static class Vet {
        String treat(Animal a) { return "vet treats an animal"; }
        String treat(Cat c) { return "vet treats a cat"; }
    }
    static class CatVet extends Vet {
        @Override String treat(Animal a) { return "cat vet looks at an animal"; }
        @Override String treat(Cat c) { return "cat vet treats a cat"; }
    }

    public static void main(String[] args) {
        Vet vet = new CatVet();
        Animal animal = new Cat();
        Cat cat = new Cat();
        System.out.println(vet.treat(cat));
        System.out.println(vet.treat(animal));
    }
}`,
      output: `cat vet treats a cat
cat vet looks at an animal`,
      runnable: true,
      steps: [
        'In both calls, the object `CatVet` determines the class (run time).',
        'In the second, `animal` is declared as `Animal`. The compiler therefore chooses `treat(Animal)`, although there is a cat inside.',
        'So Java decides dynamically only by the object before the point, not by the arguments.',
      ],
    },
    {
      title: 'Replacing a condition chain',
      level: 'advanced',
      language: 'java',
      filename: 'Pricing.java',
      code: `import java.util.List;
import java.util.Map;

public class Pricing {
    // Before: each new type must be added in every method of this kind
    static int oldPrice(String type, int cents) {
        if (type.equals("regular")) return cents;
        else if (type.equals("member")) return cents * 90 / 100;
        else if (type.equals("sale")) return cents / 2;
        else throw new IllegalArgumentException(type);
    }

    interface PriceRule { int apply(int cents); }
    static final Map<String, PriceRule> RULES = Map.of(
        "regular", cents -> cents,
        "member", cents -> cents * 90 / 100,
        "sale", cents -> cents / 2);

    /** Rules can now be combined, without new branches. */
    static PriceRule both(PriceRule first, PriceRule second) { return cents -> second.apply(first.apply(cents)); }

    public static void main(String[] args) {
        for (String type : List.of("regular", "member", "sale")) {
            System.out.println(type + " " + oldPrice(type, 1000) + " " + RULES.get(type).apply(1000));
        }
        System.out.println("member and sale " + both(RULES.get("member"), RULES.get("sale")).apply(1000));
    }
}`,
      output: `regular 1000 1000
member 900 900
sale 500 500
member and sale 450`,
      runnable: true,
      steps: [
        'Each rule is an object with the same interface. Choosing happens in one place.',
        'Lambdas are sufficient if the behaviour consists of one method. For more, use classes.',
        'If the types are fixed and known, a `switch` over a sealed type is an equally good solution.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Shape s = new Circle(2);', note: 'General type, concrete object.' },
    { code: '@Override', note: 'Run-time polymorphism.' },
    { code: 'same name, other parameters', note: 'Compile-time polymorphism.' },
    { code: 'interface + several classes', note: 'Basis for interchangeable behaviour.' },
  ],
  realWorld: [
    'Payment methods, message channels and export formats.',
    '`List` with `ArrayList` or `LinkedList` behind it.',
    'Plugins and drivers: JDBC works with every database.',
  ],
  mistakes: [
    { mistake: '`if (x instanceof A) ... else if (x instanceof B)` in many places.', fix: 'Put the behaviour in the types.' },
    { mistake: 'Expecting that overloading looks at the actual type of the argument.', fix: 'The declared type counts.' },
    { mistake: 'Calling methods that only the child has through the parent type.', fix: 'Compile error. Move it to the common type, or use pattern matching.' },
    { mistake: 'Polymorphism for two cases that never change.', fix: 'An `if` is simpler.' },
  ],
  bestPractices: [
    'Declare variables with the general type.',
    'Keep the common interface small.',
    'Put choices of the concrete class in one place.',
    'Test every implementation against the same expectations.',
    'Use sealed types if the set is fixed.',
  ],
  interview: [
    { level: 'beginner', question: 'What is polymorphism?', answer: 'The ability to use different objects through a common type, with each reacting in its own way. A `Shape` can be a circle or a square, and `area()` calculates the right value in each case.' },
    { level: 'beginner', question: 'Which two kinds of polymorphism are there in Java?', answer: 'Compile-time polymorphism through overloading: the compiler chooses by the arguments. Run-time polymorphism through overriding: the JVM chooses by the actual object.' },
    { level: 'intermediate', question: 'What is dynamic dispatch?', answer: 'The JVM determines only when calling which overridden version of a method is executed. The class of the object counts, not the type of the variable. Internally, it looks it up in a method table of the class.' },
    { level: 'intermediate', question: 'What is the difference between overloading and overriding?', answer: 'Overloading: same name, different parameters, usually in the same class, decided by the compiler. Overriding: same signature in a subclass, decided at run time by the object. Overloading offers variants for the caller, overriding changes behaviour.' },
    { level: 'advanced', question: 'Java has only single dispatch. What does that mean, and how do you deal with behaviour that depends on two types?', answer: 'Only the object before the point is taken into account at run time. The arguments are assigned at compile time by their declared types. If the behaviour depends on both, for example a collision between ship and asteroid, there are the visitor pattern (two successive calls, double dispatch), a table with both classes as the key, or, since Java 21, a `switch` with record patterns over a pair of sealed types, which the compiler checks for completeness. The last is usually the most readable if all types are known.' },
    { level: 'scenario', question: 'In a program for exporting, the same switch over the format occurs in seven places. You are to add PDF. How do you proceed?', answer: 'I would not add an eighth case in seven places, since one is easily forgotten. I define `interface Exporter { String extension(); byte[] export(Report r); }` and move the branches of each format from the seven places into a class. A map from the name to the exporter is the only place of choice. I do this first without PDF and prove with tests that the outputs are the same, then PDF is a new class. If an exporter lacks something, such as a preview, I look at whether the interface is too large.' },
    { level: 'production', question: 'After the introduction of a new customer type, the invoices of a few customers are 0. The logs show no errors. How do you find the cause?', answer: 'Presumably, a place does not know the new type and falls into a default branch, such as `default: return 0`. Search for all `switch` and `instanceof` chains over customer types. The immediate measure is to stop the dispatch of the affected invoices and recalculate them. Then change default branches so that they throw an exception, because an obvious error is better than a wrong invoice. Permanently, move the calculation to the types or use a sealed type with a `switch` without `default`, so that the compiler reports missing cases. Add a test that calculates an invoice for each type, and a check in operation that reports invoices with 0.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Shapes', task: 'Output the total area of a list with circles, rectangles and triangles.', expected: 'The method for the sum does not know the types.' },
    { level: 'intermediate', title: 'Predicting', task: 'Predict six calls with overloaded and overridden methods.', expected: 'You name both decisions for each.' },
    { level: 'advanced', title: 'Removing a chain', task: 'Replace an `if` chain over types by classes or rules.', expected: 'A new type needs no change in existing methods.' },
  ],
  quiz: [
    { question: 'What decides which overridden method runs?', options: ['The compiler alone', 'The actual object at run time', 'The type of the arguments', 'The order in the source code'], answer: 1, explanation: 'This is dynamic dispatch.' },
    { question: 'What is overloading an example of?', options: ['Run-time polymorphism', 'Compile-time polymorphism', 'Encapsulation', 'Abstraction'], answer: 1, explanation: 'The compiler chooses by the arguments.' },
    { question: 'What is the greatest advantage of polymorphism?', options: ['Less memory', 'Faster start', 'New types without changing existing code', 'No tests needed'], answer: 2, explanation: 'The calling code knows only the common type.' },
  ],
  diagrams: [],
};
