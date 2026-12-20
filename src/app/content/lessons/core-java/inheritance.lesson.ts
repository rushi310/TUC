import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'inheritance',
  title: 'Inheritance',
  level: 'beginner',
  minutes: 25,
  summary: 'Building classes on other classes: extends, super, the order of constructors, and why Java does not allow several parent classes.',

  definition: [
    'With `class Dog extends Animal`, `Dog` inherits the fields and methods of `Animal` and can add or replace some.',
    'The parent is also called superclass or base class, the child subclass.',
  ],
  why: [
    'What several classes have in common is written only once, and they can be treated in the same way.',
  ],
  internals: [
    'Rule: inheritance expresses "is a". A dog is an animal. A car is not an engine, it has one.',
    '`private` members exist in the object, but are not directly accessible in the child.',
    '`super.method()` calls the version of the parent, `super(...)` its constructor.',
    'The constructor of the parent is always executed first. If it has no one without parameters, `super(...)` must be called explicitly.',
    'Each class has exactly one parent. Without `extends`, it is `Object`.',
    'Several parents would lead to ambiguity if both have the same method (diamond problem). Interfaces can be implemented in any number.',
    'Constructors are not inherited.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `class Animal {
    protected final String name;
    Animal(String name) { this.name = name; }
    String sound() { return "..."; }
}
class Dog extends Animal {
    Dog(String name) { super(name); }                       // first the parent
    @Override String sound() { return "Woof"; }
    String both() { return super.sound() + sound(); }
}`,
    },
  ],
  examples: [
    {
      title: 'Inheriting and adding',
      level: 'beginner',
      language: 'java',
      filename: 'Vehicles.java',
      code: `public class Vehicles {
    static class Vehicle {
        private int speed;
        void accelerate(int by) { speed += by; }
        int speed() { return speed; }
    }

    static class Truck extends Vehicle {
        private int load;
        void load(int tons) { load += tons; }
        String describe() { return speed() + " km/h, " + load + " t"; }     // speed is private: use the method
    }

    public static void main(String[] args) {
        Truck truck = new Truck();
        truck.accelerate(60);                  // inherited
        truck.load(7);                         // own
        System.out.println(truck.describe());
        System.out.println(truck instanceof Vehicle);
    }
}`,
      output: `60 km/h, 7 t
true`,
      runnable: true,
      steps: [
        '`Truck` did not have to write `accelerate` itself.',
        'A `Truck` is also a `Vehicle` and can be used wherever one is expected.',
      ],
    },
    {
      title: 'Constructors and super',
      level: 'intermediate',
      language: 'java',
      filename: 'ConstructorOrder.java',
      code: `public class ConstructorOrder {
    static class Person {
        private final String name;
        Person(String name) {
            System.out.println("Person constructor");
            this.name = name;
        }
        String introduce() { return "I am " + name; }
    }

    static class Employee extends Person {
        private final String job;
        Employee(String name, String job) {
            super(name);                                // must be first in Java 21
            System.out.println("Employee constructor");
            this.job = job;
        }
        @Override String introduce() { return super.introduce() + " and work as " + job; }
    }

    static class Manager extends Employee {
        Manager(String name) {
            super(name, "manager");
            System.out.println("Manager constructor");
        }
    }

    public static void main(String[] args) {
        System.out.println(new Manager("Asha").introduce());
    }
}`,
      output: `Person constructor
Employee constructor
Manager constructor
I am Asha and work as manager`,
      runnable: true,
      steps: [
        'The object is built from top to bottom: the parent must be complete before the child can use it.',
        'Without `super(name)` there would be an error, since `Person` has no constructor without parameters.',
        '`super.introduce()` uses the result of the parent and extends it.',
      ],
    },
    {
      title: 'When inheritance does harm',
      level: 'advanced',
      language: 'java',
      filename: 'FragileBase.java',
      code: `import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

public class FragileBase {
    /** Wants to count added elements. */
    static class CountingList<T> extends ArrayList<T> {
        int added;
        @Override public boolean add(T value) { added++; return super.add(value); }
        @Override public boolean addAll(Collection<? extends T> values) { added += values.size(); return super.addAll(values); }
    }

    static class LoggingBase {
        void addAll(List<String> values) { for (String value : values) add(value); }      // calls the overridable add
        void add(String value) {}
    }
    static class LoggingChild extends LoggingBase {
        int added;
        @Override void addAll(List<String> values) { added += values.size(); super.addAll(values); }
        @Override void add(String value) { added++; }
    }

    /** Composition: has a list, does not depend on its inside. */
    static class Counter<T> {
        private final List<T> list = new ArrayList<>();
        private int added;
        void add(T value) { added++; list.add(value); }
        void addAll(Collection<? extends T> values) { added += values.size(); list.addAll(values); }
        int added() { return added; }
    }

    public static void main(String[] args) {
        CountingList<String> a = new CountingList<>();
        a.addAll(List.of("x", "y"));
        a.addFirst("z");                                   // method since Java 21: was not considered
        System.out.println("list " + a.size() + ", counted " + a.added);

        LoggingChild b = new LoggingChild();
        b.addAll(List.of("x", "y"));
        System.out.println("counted " + b.added + " instead of 2");

        Counter<String> c = new Counter<>();
        c.addAll(List.of("x", "y"));
        System.out.println("counted " + c.added());
    }
}`,
      output: `list 3, counted 2
counted 4 instead of 2
counted 2`,
      runnable: true,
      steps: [
        'With inheritance, all public methods of the parent are part of the child, including future ones. `addFirst` was added in Java 21 and bypasses the counter.',
        'If the parent calls its own overridable methods, it is counted twice. The child depends on the inside of the parent.',
        'Composition offers only what it wants and is independent of the inside.',
      ],
    },
  ],
  lineByLine: [
    { code: 'class B extends A', note: 'B inherits from A.' },
    { code: 'super(...)', note: 'Constructor of the parent.' },
    { code: 'super.method()', note: 'Version of the parent.' },
    { code: 'final class', note: 'Prevents inheritance.' },
  ],
  realWorld: [
    'Exceptions: `class OrderException extends RuntimeException`.',
    'Base classes of frameworks, such as `HttpServlet`.',
    'Types with a common core, such as savings and current accounts.',
  ],
  mistakes: [
    { mistake: 'Inheriting only to reuse code.', fix: 'If "is a" is not true, use composition.' },
    { mistake: 'Deep hierarchies with five levels.', fix: 'Hard to understand. Rarely more than two.' },
    { mistake: 'Forgetting `super(...)` when the parent needs parameters.', fix: 'Compile error.' },
    { mistake: 'Field with the same name in the child.', fix: 'Hides that of the parent. Both exist, which is confusing.' },
  ],
  bestPractices: [
    'Check with the sentence "X is a Y".',
    'Design classes for inheritance or forbid it with `final`.',
    'Keep the parent abstract if it makes no sense by itself.',
    'Use `@Override`.',
    'Favour composition.',
  ],
  interview: [
    { level: 'beginner', question: 'What is inheritance in Java?', answer: 'A class takes over fields and methods of another one with `extends` and can extend or override them. It expresses an "is a" relationship, for example `Dog extends Animal`.' },
    { level: 'beginner', question: 'What does the keyword super do?', answer: 'It refers to the parent part of the object. `super(...)` calls its constructor, `super.method()` its version of an overridden method.' },
    { level: 'intermediate', question: 'In which order are constructors executed with inheritance?', answer: 'From top to bottom: first `Object`, then the parent, finally the child. Each constructor begins with a call of `super(...)`, either written or inserted by the compiler.' },
    { level: 'intermediate', question: 'Why does Java not support multiple inheritance of classes?', answer: 'If two parents had the same method or field, it would be unclear which one applies. This is called the diamond problem. Java allows several interfaces instead. If two of them have the same default method, the compiler requires the class to decide itself.' },
    { level: 'advanced', question: 'What is the fragile base class problem?', answer: 'Changes in the parent that look harmless from its point of view break subclasses. Examples: the parent begins to call one of its own overridable methods, or no longer does, or gets a new method that bypasses a rule of the child or happens to have the same name with a different meaning. The cause is that inheritance makes the inside of the parent part of the interface. Countermeasures: prohibit inheritance with `final` or `sealed`, document which methods call each other, offer small `protected` extension points, or use composition with interfaces.' },
    { level: 'scenario', question: 'Your team wants to write class Stack extends ArrayList to save work. What do you object?', answer: 'A stack should allow only adding, looking at and removing at the top. By inheriting, it also gets `add(index, x)`, `remove(index)` and `sort`, with which anyone can destroy the order. A stack is not an `ArrayList`, it uses something similar. `java.util.Stack extends Vector` made exactly this mistake. Suggestion: a class with a private `ArrayDeque` and three methods, or use `ArrayDeque` directly. It is a few lines more but offers only what is permitted, and the internal structure can be exchanged.' },
    { level: 'production', question: 'In a project, there is BaseController with 1,500 lines, from which 80 controllers inherit. Every change to it breaks something. How do you dissolve it?', answer: 'First list what it contains: signing in, logging, error handling, conversions, helper methods. For each group there is a better place: error handling in a global handler, signing in and logging in a filter, conversions in their own services that are injected, helper methods in the classes that need them. Determine the use of every method with the development environment. Move group by group, with tests for a few representative controllers, and let the old method delegate at first. Remove inheritance from controllers that no longer need anything. Prohibit new inheritance from it with an ArchUnit rule whose exception list gets shorter. At the end, the class is deleted.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hierarchy', task: 'Create `Shape` with `Circle` and `Square`, which calculate their area.', expected: 'Common things are only in `Shape`.' },
    { level: 'intermediate', title: 'Order', task: 'Predict the output of three classes with outputs in constructors and initializer blocks.', expected: 'The prediction is right.' },
    { level: 'advanced', title: 'Converting', task: 'Convert a class that inherits from `ArrayList` to composition.', expected: 'Only the desired methods are still available.' },
  ],
  quiz: [
    { question: 'How many classes can a class inherit from directly in Java?', options: ['None', 'One', 'Two', 'Any number'], answer: 1, explanation: 'Interfaces can be implemented in any number.' },
    { question: 'Which constructor is executed first?', options: ['That of the child', 'That of the parent', 'Both at the same time', 'It depends on the order in the file'], answer: 1, explanation: 'The object is built from top to bottom.' },
    { question: 'For which relationship is inheritance suitable?', options: ['A car has an engine', 'A savings account is an account', 'An order contains items', 'A customer knows an address'], answer: 1, explanation: 'The others are composition or association.' },
  ],
  diagrams: [],
};
