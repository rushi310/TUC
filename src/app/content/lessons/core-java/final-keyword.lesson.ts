import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'final-keyword',
  title: 'The final Keyword',
  level: 'beginner',
  minutes: 15,
  summary: 'Preventing changes: final variables, parameters and fields, final methods and final classes, and what final does not protect.',

  definition: [
    '`final` means "cannot be changed any more". What exactly depends on where it stands.',
  ],
  why: [
    'Values that never change are easier to understand and cannot be overwritten by mistake.',
  ],
  internals: [
    'Variable: can be assigned only once.',
    'Reference: the variable always points to the same object. The object itself can change.',
    'Field: must be set by the end of the constructor.',
    '`static final` with a value known when compiling is a constant, written in capitals: `MAX_SIZE`.',
    'Method: cannot be overridden. Class: cannot be extended.',
    'Local variables used in lambdas must be `final` or effectively final, that is never changed after the first assignment.',
    '`final` fields have a special guarantee in the memory model: other threads see them completely as soon as the constructor has ended.',
  ],
  syntax: [
    {
      title: 'Places',
      level: 'beginner',
      language: 'java',
      code: `final int max = 10;                                  // max = 11;  error
final List<String> names = new ArrayList<>();        // names.add("x") works, names = ... does not
static final double TAX_RATE = 0.19;                 // constant
final class Money { }                                // no subclass
class Base { final void id() { } }                   // cannot be overridden
void print(final String text) { }                    // parameter cannot be assigned`,
    },
  ],
  examples: [
    {
      title: 'Values and references',
      level: 'beginner',
      language: 'java',
      filename: 'FinalValues.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class FinalValues {
    static final int MAX_MEMBERS = 2;

    public static void main(String[] args) {
        final int limit = 5;
        // limit = 6;          cannot assign a value to final variable limit
        System.out.println(limit * MAX_MEMBERS);

        final List<String> names = new ArrayList<>();
        names.add("Asha");                          // permitted: the object changes, not the variable
        // names = new ArrayList<>();               error
        System.out.println(names);

        final int[] numbers = {1, 2};
        numbers[0] = 99;                            // permitted as well
        System.out.println(numbers[0]);

        List<String> fixed = List.copyOf(names);    // this is an unmodifiable list
        try { fixed.add("Ben"); } catch (UnsupportedOperationException e) { System.out.println("cannot be changed"); }
    }
}`,
      output: `10
[Asha]
99
cannot be changed`,
      runnable: true,
      steps: [
        '`final` fixes the connection between the name and the object, not the content of the object.',
        'For an unchangeable content, an immutable object is necessary.',
      ],
    },
    {
      title: 'Fields, methods and classes',
      level: 'intermediate',
      language: 'java',
      filename: 'FinalMembers.java',
      code: `public class FinalMembers {
    static class Account {
        private final String number;                 // set once per object
        private long balance;
        Account(String number, boolean test) {
            if (test) this.number = "TEST-" + number;
            else this.number = number;               // each path assigns exactly once
        }
        final String number() { return number; }     // no subclass can falsify it
        void deposit(long cents) { balance += cents; }
        long fee() { return 100; }
    }

    static class Premium extends Account {
        Premium(String number) { super(number, false); }
        @Override long fee() { return 0; }
        // @Override String number()  error: overridden method is final
    }

    static final class Pin {                         // nobody can create a "Pin" that behaves differently
        private final int value;
        Pin(int value) { this.value = value; }
        boolean matches(int other) { return value == other; }
    }

    public static void main(String[] args) {
        Account a = new Account("42", true), b = new Premium("7");
        System.out.println(a.number() + " " + a.fee() + " | " + b.number() + " " + b.fee());
        System.out.println(new Pin(1234).matches(1234));
    }
}`,
      output: `TEST-42 100 | 7 0
true`,
      runnable: true,
      steps: [
        'The compiler checks every path through the constructor. If `else` were missing, it would report an error.',
        '`fee` is intended for overriding, `number` is not. `final` makes this clear.',
      ],
    },
    {
      title: 'Lambdas and constants',
      level: 'advanced',
      language: 'java',
      filename: 'EffectivelyFinal.java',
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.function.IntSupplier;

public class EffectivelyFinal {
    static final String COMPILED = "v1";                        // inserted into other classes when compiling
    static final String RUNTIME = String.valueOf("v1");         // determined only when running

    public static void main(String[] args) {
        int base = 10;                                          // never changed: effectively final
        IntSupplier doubled = () -> base * 2;
        System.out.println(doubled.getAsInt());

        int counter = 0;
        counter++;
        // Runnable r = () -> System.out.println(counter);      error: must be final or effectively final
        final int snapshot = counter;
        Runnable r = () -> System.out.println("snapshot " + snapshot);
        counter++;
        r.run();

        List<IntSupplier> suppliers = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            int current = i;                                    // a new variable for each run
            suppliers.add(() -> current);
        }
        for (int n : new int[] {7, 8}) suppliers.add(() -> n);  // n is new for each run as well
        StringBuilder sb = new StringBuilder();
        for (IntSupplier s : suppliers) sb.append(s.getAsInt()).append(' ');
        System.out.println(sb.toString().strip());
        System.out.println((COMPILED == "v1") + " " + COMPILED.equals(RUNTIME));
    }
}`,
      output: `20
snapshot 1
0 1 2 7 8
true true`,
      runnable: true,
      steps: [
        'The lambda copies the value. If the variable could change afterwards, it would be unclear which value applies.',
        'Compile-time constants are copied into the classes that use them. If a library changes such a value, the users must be recompiled.',
      ],
    },
  ],
  lineByLine: [
    { code: 'final int x', note: 'One assignment.' },
    { code: 'static final X', note: 'Constant of the class.' },
    { code: 'final void m()', note: 'Not overridable.' },
    { code: 'final class C', note: 'Not extendable.' },
  ],
  realWorld: [
    'Constants for limits and formats.',
    'Fields for dependencies in services: `private final OrderRepository orders`.',
    '`String`, `Integer` and all records are `final`.',
  ],
  mistakes: [
    { mistake: '`final List` regarded as unchangeable.', fix: 'Use `List.of` or `List.copyOf`.' },
    { mistake: 'Confusing `final`, `finally` and `finalize`.', fix: 'Keyword, block after `try`, and an outdated method of `Object`.' },
    { mistake: '`static final` with changeable objects such as arrays.', fix: 'The content can be changed from anywhere. Use `List.of`.' },
    { mistake: '`final` on every local variable only as a habit.', fix: 'Agree on a style. Effectively final is usually sufficient.' },
  ],
  bestPractices: [
    'Make fields `final` as the standard.',
    'Name constants instead of writing numbers in the code.',
    'Make classes `final` unless inheritance is planned.',
    'Combine `final` with immutable types.',
    'Declare methods `final` that rules depend on.',
  ],
  interview: [
    { level: 'beginner', question: 'What does final mean for a variable, a method and a class?', answer: 'Variable: it can be assigned only once. Method: it cannot be overridden by subclasses. Class: it cannot be extended.' },
    { level: 'beginner', question: 'Can the content of a final list be changed?', answer: 'Yes. `final` only prevents the variable from pointing to another list. Elements can be added and removed. For a list that cannot be changed, use `List.of` or `List.copyOf`.' },
    { level: 'intermediate', question: 'What is the difference between final, finally and finalize?', answer: '`final` is a modifier against changes. `finally` is a block after `try` that is always executed. `finalize()` is an old method of `Object` that the garbage collector could call. It has been deprecated since Java 9 and should not be used.' },
    { level: 'intermediate', question: 'What does effectively final mean?', answer: 'A local variable that is not marked with `final` but is never changed after its first assignment. Only such variables may be used in lambdas and anonymous classes, because these work with a copy of the value.' },
    { level: 'advanced', question: 'Which advantages do final fields have with several threads?', answer: 'The memory model guarantees: if a thread receives a reference to an object, it sees the `final` fields with the values set in the constructor, without synchronisation, provided that `this` did not leave the constructor. With ordinary fields, it might see default values if the reference is passed on without synchronisation. This is the reason why immutable objects can be shared safely. The guarantee also covers the content reachable through the field at the end of the constructor, but not later changes to it.' },
    { level: 'scenario', question: 'You change the constant MAX_UPLOAD in a library from 10 to 50, but an application still uses 10. Why?', answer: 'It is a compile-time constant: `static final int MAX_UPLOAD = 10`. The compiler copied the value 10 into the classes of the application. Only exchanging the JAR does not change this; the application must be recompiled. Check it with `javap -c -v`, which shows the number directly. Solution for values that can change: a method `maxUpload()` or a configuration. Real constants such as `SECONDS_PER_DAY` are no problem.' },
    { level: 'production', question: 'A team lead demands that every class and every parameter be final. How do you respond?', answer: 'I separate the cases by benefit. `final` fields: yes, always where possible, because they are checked by the compiler and bring safety with threads. `final` classes: sensible as a standard, since inheritance must be designed; exceptions are classes for which frameworks create subclasses, such as Spring proxies with CGLIB or Hibernate entities, which fail or silently lose functions. Parameters and local variables: little benefit, as effectively final is recognised anyway, and the code becomes noisier. A rule of static analysis against reassigning parameters achieves the same. I suggest writing this down and letting tools check it, instead of discussing it in every review.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Constants', task: 'Replace all fixed numbers and texts in a program with named constants.', expected: 'Each occurs only once.' },
    { level: 'intermediate', title: 'Fields', task: 'Make all possible fields of three classes `final`.', expected: 'The compiler shows which ones are really changed.' },
    { level: 'advanced', title: 'Understanding lambdas', task: 'Explain with two examples why a changed variable must not be used in a lambda.', expected: 'You present a solution for each.' },
  ],
  quiz: [
    { question: 'What is fixed with final int[] a = {1, 2};?', options: ['The elements', 'The reference a', 'Both', 'Nothing'], answer: 1, explanation: '`a[0] = 5` is permitted.' },
    { question: 'What cannot be done with a final class?', options: ['Create objects', 'Call methods', 'Extend it', 'Import it'], answer: 2, explanation: 'It prevents inheritance.' },
    { question: 'When must a final field without a value be set?', options: ['Never', 'At the first access', 'By the end of every constructor', 'In main'], answer: 2, explanation: 'The compiler checks this.' },
  ],
  diagrams: [],
};
