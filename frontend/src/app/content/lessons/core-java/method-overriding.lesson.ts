import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'method-overriding',
  title: 'Method Overriding',
  level: 'beginner',
  minutes: 20,
  summary: 'Giving an inherited method a new behaviour: the rules, @Override, covariant return types, and the difference from hiding.',

  definition: [
    'Overriding means: a subclass defines a method of the parent with the same signature anew.',
    'Which version runs is decided by the actual object at run time.',
  ],
  why: [
    'Different types can be used in the same way and nevertheless react in their own way.',
  ],
  internals: [
    'Rules: same name and parameters; return type the same or a subtype (covariant); visibility the same or greater; no additional or broader checked exceptions.',
    '`@Override` lets the compiler check whether something is really being overridden.',
    'Not overridable: `final`, `static` and `private` methods and constructors.',
    'A `static` method with the same signature in the child hides that of the parent. Which one runs is decided by the declared type.',
    'Fields are never overridden, only hidden.',
    '`super.method()` calls the version of the parent.',
  ],
  syntax: [
    {
      title: 'Rules',
      level: 'beginner',
      language: 'java',
      code: `class Parent {
    protected Number value() throws IOException { return 1; }
}
class Child extends Parent {
    @Override
    public Integer value() { return 2; }      // more visible, more specific type, no exception: all permitted
}`,
    },
  ],
  examples: [
    {
      title: 'The object decides',
      level: 'beginner',
      language: 'java',
      filename: 'Sounds.java',
      code: `public class Sounds {
    static class Animal { String sound() { return "..."; } }
    static class Dog extends Animal { @Override String sound() { return "Woof"; } }
    static class Puppy extends Dog { @Override String sound() { return super.sound().toLowerCase() + " (small)"; } }
    static class Fish extends Animal {}

    public static void main(String[] args) {
        Animal[] animals = {new Dog(), new Puppy(), new Fish()};
        for (Animal animal : animals) {
            System.out.println(animal.getClass().getSimpleName() + ": " + animal.sound());
        }
    }
}`,
      output: `Dog: Woof
Puppy: woof (small)
Fish: ...`,
      runnable: true,
      steps: [
        'The variable has the type `Animal` each time, but the version of the actual object is executed.',
        '`Fish` overrides nothing and uses the inherited version.',
        '`Puppy` uses the result of `Dog` and changes it.',
      ],
    },
    {
      title: 'What @Override prevents',
      level: 'intermediate',
      language: 'java',
      filename: 'WrongOverride.java',
      code: `import java.util.HashSet;
import java.util.Set;

public class WrongOverride {
    static class Wrong {
        final int id;
        Wrong(int id) { this.id = id; }
        public boolean equals(Wrong other) { return id == other.id; }      // overloaded: other parameter type
        @Override public int hashCode() { return id; }
    }

    static class Right {
        final int id;
        Right(int id) { this.id = id; }
        @Override public boolean equals(Object other) { return other instanceof Right r && id == r.id; }
        @Override public int hashCode() { return id; }
    }

    public static void main(String[] args) {
        System.out.println(new Wrong(1).equals(new Wrong(1)));              // direct call: seems to work
        Set<Wrong> wrong = new HashSet<>(Set.of(new Wrong(1)));
        System.out.println(wrong.contains(new Wrong(1)));                   // the set calls equals(Object)
        Set<Right> right = new HashSet<>(Set.of(new Right(1)));
        System.out.println(right.contains(new Right(1)));
    }
}`,
      output: `true
false
true`,
      runnable: true,
      steps: [
        '`equals(Wrong)` has a different signature. It exists in addition to `equals(Object)`.',
        'With `@Override` in front, the compiler would have reported: "method does not override or implement a method from a supertype".',
      ],
    },
    {
      title: 'Hiding, fields and covariant types',
      level: 'advanced',
      language: 'java',
      filename: 'Hiding.java',
      code: `public class Hiding {
    static class Parent {
        String name = "parent field";
        static String kind() { return "parent static"; }
        String read() { return name; }
        Parent copy() { return new Parent(); }
    }

    static class Child extends Parent {
        String name = "child field";                         // hides, does not replace
        static String kind() { return "child static"; }      // hides
        @Override Child copy() { return new Child(); }       // covariant: more specific return type
        String onlyChild() { return "only in the child"; }
    }

    public static void main(String[] args) {
        Child child = new Child();
        Parent asParent = child;
        System.out.println(child.name + " | " + asParent.name);
        System.out.println(Child.kind() + " | " + Parent.kind());
        System.out.println(asParent.read());                       // the method of the parent sees its field
        System.out.println(child.copy().onlyChild());              // no cast necessary
        System.out.println(asParent.copy().getClass().getSimpleName());
    }
}`,
      output: `child field | parent field
child static | parent static
parent field
only in the child
Child`,
      runnable: true,
      steps: [
        'With fields and static methods, the declared type decides, with instance methods the object.',
        'The object contains both fields with the name `name`. Avoid this.',
        '`copy()` in the child delivers a `Child`, so its own methods can be called immediately. The object decides here as well: the last line shows `Child`.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Override', note: 'The compiler checks that something is being overridden.' },
    { code: 'super.sound()', note: 'Version of the parent.' },
    { code: 'final void x()', note: 'Cannot be overridden.' },
    { code: 'static + same signature', note: 'Hides, does not override.' },
  ],
  realWorld: [
    '`toString`, `equals` and `hashCode` in your own classes.',
    'Frameworks call overridden methods, such as `doGet` in servlets.',
    'Different calculation rules per type of contract.',
  ],
  mistakes: [
    { mistake: 'Omitting `@Override`.', fix: 'Typing errors and wrong parameters remain unnoticed.' },
    { mistake: 'Restricting visibility.', fix: '"attempting to assign weaker access privileges".' },
    { mistake: 'Expecting polymorphism with fields or static methods.', fix: 'They are bound to the declared type.' },
    { mistake: 'Overriding so that a method does nothing or throws an exception.', fix: 'Callers of the parent type are surprised. The hierarchy is wrong.' },
  ],
  bestPractices: [
    'Always write `@Override`.',
    'Keep the promise of the parent.',
    'Call `super` if the parent does something necessary.',
    'Make methods `final` that must not be changed.',
    'Use composition if many methods must be switched off.',
  ],
  interview: [
    { level: 'beginner', question: 'What is method overriding?', answer: 'A subclass defines an inherited method with the same name and the same parameters anew. When called, the version of the actual object is executed, even if the variable has the type of the parent.' },
    { level: 'beginner', question: 'What is the purpose of @Override?', answer: 'It tells the compiler that a method of the parent or an interface is to be overridden. If this is not the case, for example because of a typing error or a wrong parameter, it reports an error.' },
    { level: 'intermediate', question: 'Which methods cannot be overridden?', answer: '`final` methods, `static` methods (they are only hidden), `private` methods (they are not visible to the child) and constructors (they are not inherited).' },
    { level: 'intermediate', question: 'What is a covariant return type?', answer: 'The overriding method may return a subtype of the original return type, for example `Child` instead of `Parent`. Callers who know the child type do not need a cast. This is safe, since a `Child` is always also a `Parent`. With primitive types, it is not possible.' },
    { level: 'advanced', question: 'Why may an overriding method not throw broader checked exceptions?', answer: 'Callers know only the parent type and handle only the exceptions declared there. If the child threw an `IOException` that the parent did not mention, it would reach callers who were never warned about it by the compiler. Fewer or more specific ones are permitted. Unchecked exceptions are possible without restriction but should be documented. It is an example of the principle of substitution: preconditions must not be stricter, results and errors must not be broader than promised by the parent.' },
    { level: 'scenario', question: 'After renaming a parameter type in the parent class, a special calculation for premium customers is no longer executed. No error was reported. What happened?', answer: 'The method in the child had no `@Override`. Through the change in the parent, the signatures no longer match, so the child now has an additional method that nobody calls, and the standard version is used. Adapt the signature and add `@Override`. Activate the compiler warning `-Xlint:all` and a rule of static analysis that requires the annotation in the entire project, since many tools can add it automatically. Write a test that checks the price of a premium customer through the parent type. Determine the affected invoices.' },
    { level: 'production', question: 'A subclass ReadOnlyFile extends File overrides write() and throws an UnsupportedOperationException. In operation, a nightly job fails because of it. How do you improve the design?', answer: 'The job works with `File` and relies on being able to write. The subclass breaks this promise, so it is not a real "is a". Better: separate interfaces, `Readable` with `read()` and `Writable` with `write()`. A read-only file implements only the first, and the job requires `Writable`. Then the compiler already prevents the error. As an immediate measure, the job can check the type or skip such files and log them. During the changeover, look for further methods that are overridden with exceptions, as they show the same problem.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Overriding', task: 'Override `toString` in three classes of a hierarchy, using `super.toString()`.', expected: 'The output contains the data of all levels.' },
    { level: 'intermediate', title: 'Rules', task: 'Write one example for each of the five rules that does not compile, and note the message.', expected: 'You can explain every message.' },
    { level: 'advanced', title: 'Hiding', task: 'Predict the output of a program with equally named fields and static methods in parent and child.', expected: 'You distinguish binding to the type and to the object.' },
  ],
  quiz: [
    { question: 'What decides which overridden version runs?', options: ['The type of the variable', 'The actual object', 'The order in the file', 'The package'], answer: 1, explanation: 'The decision is made at run time.' },
    { question: 'Which of these can be overridden?', options: ['A static method', 'A private method', 'A protected method', 'A constructor'], answer: 2, explanation: 'Private, static and final methods cannot be overridden; a protected method can be overridden in a subclass.' },
    { question: 'What does the compiler report if @Override is written but nothing is overridden?', options: ['Nothing', 'A warning when running', 'An error', 'It removes the annotation'], answer: 2, explanation: '`@Override` exists so the compiler reports an error when a method does not actually override anything.' },
  ],
  diagrams: [],
};
