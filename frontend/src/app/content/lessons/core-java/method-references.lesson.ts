import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'method-references',
  title: 'Method References',
  level: 'intermediate',
  minutes: 10,
  summary: 'Referring to existing methods instead of writing a lambda: the four kinds and when they are clearer.',

  definition: [
    'A method reference `Type::method` is a short form of a lambda that only calls one method.',
  ],
  why: [
    '`String::length` says what happens, without invented parameter names.',
  ],
  internals: [
    'Static method: `Integer::parseInt` = `s -> Integer.parseInt(s)`.',
    'Method of a certain object: `printer::print` = `s -> printer.print(s)`.',
    'Method of any object of a type: `String::toUpperCase` = `s -> s.toUpperCase()`. The first parameter becomes the object.',
    'Constructor: `ArrayList::new` = `() -> new ArrayList<>()`, arrays: `String[]::new`.',
    'With a certain object, the expression before `::` is evaluated once when it is created, not with each call.',
    'Overloaded methods: the target type decides.',
  ],
  syntax: [
    {
      title: 'The four kinds',
      level: 'intermediate',
      language: 'java',
      code: `Function<String, Integer> a = Integer::parseInt;        // static
Consumer<Object> b = System.out::println;               // certain object
Function<String, String> c = String::strip;             // any object of the type
Supplier<List<String>> d = ArrayList::new;              // constructor
Comparator<String> e = String::compareToIgnoreCase;     // (x, y) -> x.compareToIgnoreCase(y)`,
    },
  ],
  examples: [
    {
      title: 'All four kinds',
      level: 'beginner',
      language: 'java',
      filename: 'FourKinds.java',
      code: `import java.util.*;
import java.util.function.*;

public class FourKinds {
    record Product(String name) {}
    static boolean isShort(String s) { return s.length() < 4; }

    public static void main(String[] args) {
        List<String> words = List.of("pear", "fig", "Apple");
        System.out.println(words.stream().filter(FourKinds::isShort).toList());       // static
        String prefix = "my-";
        System.out.println(words.stream().map(prefix::concat).toList());               // certain object
        System.out.println(words.stream().map(String::toUpperCase).toList());          // any object
        System.out.println(words.stream().map(Product::new).toList());                 // constructor
        System.out.println(words.stream().sorted(String::compareToIgnoreCase).toList());
        System.out.println(words.stream().toArray(String[]::new).length);
    }
}`,
      output: `[fig]
[my-pear, my-fig, my-Apple]
[PEAR, FIG, APPLE]
[Product[name=pear], Product[name=fig], Product[name=Apple]]
[Apple, fig, pear]
3`,
      runnable: true,
      steps: [
        '`prefix::concat` always uses the object `prefix`, and the word becomes the argument.',
        '`String::toUpperCase` calls the method on the respective word.',
      ],
    },
    {
      title: 'When a lambda is better',
      level: 'intermediate',
      language: 'java',
      filename: 'LambdaOrReference.java',
      code: `import java.util.*;
import java.util.function.*;

public class LambdaOrReference {
    record Person(String name, int age) { boolean olderThan(Person o) { return age > o.age; } }

    public static void main(String[] args) {
        List<Person> people = new ArrayList<>(List.of(new Person("Asha", 30), new Person("Ben", 25)));
        people.sort(Comparator.comparing(Person::age));
        System.out.println(people.getFirst().name());

        BiPredicate<Person, Person> older = Person::olderThan;                       // first parameter is the object
        System.out.println(older.test(people.get(1), people.get(0)));

        System.out.println(people.stream().map(p -> p.name() + "/" + p.age()).toList());       // more than one call: lambda
        Function<String, Person> newborn = name -> new Person(name, 0);              // fixed additional argument: lambda
        System.out.println(newborn.apply("Chitra"));

        Predicate<String> empty = String::isEmpty;
        System.out.println(List.of("a", "").stream().filter(empty.negate()).toList() + " " + List.of("a", "").stream().filter(Predicate.not(String::isEmpty)).toList());
    }
}`,
      output: `Ben
true
[Ben/25, Asha/30]
Person[name=Chitra, age=0]
[a] [a]`,
      runnable: true,
      steps: [
        'If arguments are to be changed, combined or added, a lambda is necessary.',
        '`Predicate.not` makes it possible to negate a reference.',
      ],
    },
    {
      title: 'Evaluation time and ambiguity',
      level: 'advanced',
      language: 'java',
      filename: 'ReferenceDetails.java',
      code: `import java.util.*;
import java.util.function.*;

public class ReferenceDetails {
    static String current = "first";
    static class Greeter { private final String name; Greeter(String name) { this.name = name; } String greet() { return "Hi " + name; } }
    static Greeter greeter = new Greeter("Asha");

    static void run(String label, Runnable action) {
        try { action.run(); } catch (NullPointerException e) { System.out.println(label + ": NullPointerException"); }
    }

    public static void main(String[] args) {
        Supplier<String> reference = greeter::greet;             // object is determined now
        Supplier<String> lambda = () -> greeter.greet();         // object is determined with each call
        greeter = new Greeter("Ben");
        System.out.println(reference.get() + " | " + lambda.get());

        Greeter missing = null;
        run("reference", () -> { Supplier<String> s = missing::greet; System.out.println("not reached"); });
        run("lambda", () -> { Supplier<String> s = () -> missing.greet(); System.out.println("created without an error"); s.get(); });

        Function<String, Integer> parse = Integer::valueOf;       // overloaded: the target type decides
        IntFunction<Integer> box = Integer::valueOf;
        System.out.println(parse.apply("7") + box.apply(8));
        // Function<Integer, String> f = Integer::toString;       error: ambiguous (static toString(int) and instance method)
        Function<Integer, String> text = String::valueOf;
        System.out.println(text.apply(5) + 5);
    }
}`,
      output: `Hi Asha | Hi Ben
reference: NullPointerException
created without an error
lambda: NullPointerException
15
55`,
      runnable: true,
      steps: [
        'The reference holds the object that existed when it was created. The lambda reads the field again each time.',
        'With `null`, the reference fails immediately, the lambda only when called.',
        '`Integer::toString` is ambiguous for `Function<Integer, String>`. `String::valueOf` is the usual solution.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Type::staticMethod', note: 'Arguments are passed on.' },
    { code: 'object::method', note: 'Fixed object.' },
    { code: 'Type::method', note: 'The first argument becomes the object.' },
    { code: 'Type::new', note: 'Constructor.' },
  ],
  realWorld: [
    '`map(User::name)`, `sorted(comparing(User::age))`.',
    '`forEach(System.out::println)`.',
    'Converting into arrays with `toArray(String[]::new)`.',
  ],
  mistakes: [
    { mistake: 'A reference with additional arguments.', fix: 'Not possible. Use a lambda.' },
    { mistake: '`object::method` and then exchanging the object.', fix: 'The old one remains stored. Use a lambda.' },
    { mistake: 'Long class names make it less readable.', fix: 'Then use the lambda.' },
    { mistake: 'Calling it with brackets: `String::length()`.', fix: 'Without brackets.' },
  ],
  bestPractices: [
    'Use it if only one method is called.',
    'Extract longer lambdas into a named method.',
    'Choose the more readable form.',
    'Let the development environment suggest the conversion.',
    'Note the moment of evaluation.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a method reference?', answer: 'A short notation for a lambda that only calls an existing method, for example `String::length` instead of `s -> s.length()`. It uses the operator `::` and has no brackets.' },
    { level: 'beginner', question: 'Which four kinds of method references are there?', answer: 'Static method (`Integer::parseInt`), method of a certain object (`System.out::println`), method of any object of a type (`String::toUpperCase`) and constructor (`ArrayList::new`).' },
    { level: 'intermediate', question: 'When is a lambda better than a method reference?', answer: 'When the arguments have to be changed, combined or supplemented, when several calls are necessary, or when the name of the method in the reference would be longer or less clear than the expression.' },
    { level: 'intermediate', question: 'What is the difference between prefix::concat and String::concat?', answer: '`prefix::concat` is bound to the object `prefix` and needs only the argument, so it is a `Function<String, String>`. `String::concat` is unbound: the first argument becomes the object, the second the argument, so it is a `BinaryOperator<String>`.' },
    { level: 'advanced', question: 'How do obj::method and () -> obj.method() differ in evaluation, and when does it matter?', answer: 'With the reference, `obj` is evaluated when it is created, checked for `null` and stored. With the lambda, it is evaluated with each call. It matters if `obj` is a field that is exchanged later, for example after reloading the configuration: the reference continues to use the old object. It also matters if creating is expensive or has side effects: `create()::run` calls `create()` once, `() -> create().run()` each time. And errors with `null` appear at different places. For local effectively final variables, there is no noticeable difference.' },
    { level: 'scenario', question: 'After "simplifying" lambdas to method references, a service uses the old configuration until the restart. What happened?', answer: 'Before that, it said `() -> config.timeout()`, where `config` is a field that is exchanged when reloading. With `config::timeout`, the object was fixed when the reference was created. The change by the development environment is usually the same in meaning, but not for changeable fields. I restore the lambda, or `this::currentTimeout`, which reads the field in the method. Then I write a test that exchanges the configuration. In the review, such conversions on fields that are not `final` need attention.' },
    { level: 'production', question: 'The compiler reports "reference to valueOf is ambiguous" or "incompatible types: invalid method reference" in a complicated stream with groupingBy. How do you proceed?', answer: 'The error message in a long chain often points to a wrong place, because the types of all steps depend on each other. I break the chain up: assign intermediate results to variables with explicit types until the error remains in one line. Then I replace the reference by a lambda with an explicit parameter type: `(Integer n) -> String.valueOf(n)`. For overloaded methods such as `valueOf`, the compiler cannot use the reference to derive the type. If the function is needed more often, I write a small static method with a unique name. Finally I check whether the stream as a whole is too complicated and whether a loop or a division into two steps would be easier to understand.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Converting', task: 'Convert ten lambdas to references, where possible.', expected: 'You justify two that must remain lambdas.' },
    { level: 'intermediate', title: 'Assigning', task: 'Determine the kind and the suitable interface for ten references.', expected: 'All compile.' },
    { level: 'advanced', title: 'Evaluation time', task: 'Write a program that shows the difference between a reference and a lambda with an exchanged object.', expected: 'The output proves it.' },
  ],
  quiz: [
    { question: 'What corresponds to String::length?', options: ['() -> length()', 's -> s.length()', 'String.length()', 's -> String.length(s)'], answer: 1, explanation: 'The argument becomes the object.' },
    { question: 'Which reference creates a new list?', options: ['List::create', 'ArrayList::init', 'ArrayList::new', 'new::ArrayList'], answer: 2, explanation: 'Constructor reference.' },
    { question: 'When is obj evaluated with obj::run?', options: ['With each call', 'Once, when the reference is created', 'Never', 'When compiling'], answer: 1, explanation: 'Therefore it keeps the old object.' },
  ],
  diagrams: [],
};
