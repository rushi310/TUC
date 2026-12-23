import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'functional-interfaces',
  title: 'Functional Interfaces',
  level: 'intermediate',
  minutes: 15,
  summary: 'Interfaces with one abstract method: the most important from java.util.function, combining functions and writing your own.',

  definition: [
    'A functional interface has exactly one abstract method. Lambdas and method references can implement it.',
  ],
  why: [
    'The standard library offers ready-made ones for almost every form of function. Whoever knows them reads streams and modern interfaces fluently.',
  ],
  internals: [
    '`Predicate<T>`: T → boolean (`test`). `Function<T, R>`: T → R (`apply`). `Consumer<T>`: T → nothing (`accept`). `Supplier<T>`: nothing → T (`get`).',
    '`UnaryOperator<T>`: T → T. `BinaryOperator<T>`: (T, T) → T. `BiFunction<T, U, R>`, `BiPredicate`, `BiConsumer`.',
    'For primitives: `IntPredicate`, `ToIntFunction`, `IntFunction`, `IntUnaryOperator` and others. They avoid packing into objects.',
    'Combining: `Predicate.and/or/negate`, `Function.andThen/compose/identity`, `Consumer.andThen`.',
    '`@FunctionalInterface` lets the compiler check that there is exactly one abstract method.',
    '`default` and `static` methods are permitted, as are methods of `Object`.',
    'Also functional: `Runnable`, `Callable`, `Comparator`.',
  ],
  syntax: [
    {
      title: 'Overview',
      level: 'intermediate',
      language: 'java',
      code: `Predicate<String> p = s -> s.isEmpty();              // p.test("")        true
Function<String, Integer> f = String::length;        // f.apply("abc")    3
Consumer<String> c = System.out::println;            // c.accept("x")     prints x
Supplier<LocalDate> s = LocalDate::now;              // s.get()
UnaryOperator<String> u = String::toUpperCase;       // u.apply("a")      A
BinaryOperator<Integer> b = Integer::sum;            // b.apply(2, 3)     5`,
    },
  ],
  examples: [
    {
      title: 'The four basic forms',
      level: 'beginner',
      language: 'java',
      filename: 'FourForms.java',
      code: `import java.util.function.*;

public class FourForms {
    public static void main(String[] args) {
        Predicate<Integer> even = n -> n % 2 == 0;
        Function<Integer, String> stars = n -> "*".repeat(n);
        Consumer<String> print = text -> System.out.println("> " + text);
        Supplier<Integer> lucky = () -> 7;

        System.out.println(even.test(4) + " " + even.test(lucky.get()));
        print.accept(stars.apply(3));
        BiFunction<Integer, Integer, Integer> area = (w, h) -> w * h;
        BinaryOperator<Integer> larger = BinaryOperator.maxBy((a, b) -> a - b);
        System.out.println(area.apply(3, 4) + " " + larger.apply(3, 4));
    }
}`,
      output: `true false
> ***
12 4`,
      runnable: true,
      steps: [
        'The name of the method depends on the interface: `test`, `apply`, `accept`, `get`.',
        'Choose by what goes in and what comes out.',
      ],
    },
    {
      title: 'Combining functions',
      level: 'intermediate',
      language: 'java',
      filename: 'Composition.java',
      code: `import java.util.List;
import java.util.function.*;

public class Composition {
    record User(String name, int age, boolean active) {}

    public static void main(String[] args) {
        Predicate<User> adult = u -> u.age() >= 18, active = User::active;
        List<User> users = List.of(new User("Asha", 30, true), new User("Ben", 15, true), new User("Chitra", 40, false));
        System.out.println(users.stream().filter(adult.and(active)).map(User::name).toList());
        System.out.println(users.stream().filter(adult.negate().or(Predicate.not(active))).map(User::name).toList());

        Function<String, String> trim = String::strip, upper = String::toUpperCase;
        Function<String, Integer> length = String::length;
        System.out.println(trim.andThen(upper).andThen(length).apply("  abc "));
        Function<Integer, Integer> plusOne = x -> x + 1, twice = x -> x * 2;
        System.out.println(plusOne.andThen(twice).apply(5) + " " + plusOne.compose(twice).apply(5));
    }
}`,
      output: `[Asha]
[Ben, Chitra]
3
12 11`,
      runnable: true,
      steps: [
        '`andThen`: first this one, then the other: (5 + 1) · 2 = 12.',
        '`compose`: first the other, then this one: 5 · 2 + 1 = 11.',
        'Small conditions with names can be combined like sentences.',
      ],
    },
    {
      title: 'Writing your own and a rule engine',
      level: 'advanced',
      language: 'java',
      filename: 'RuleEngine.java',
      code: `import java.util.*;
import java.util.function.*;

public class RuleEngine {
    /** Own interface: a name from the domain and combinable. */
    @FunctionalInterface interface Rule<T> {
        Optional<String> check(T value);                                  // the only abstract method
        default Rule<T> and(Rule<T> next) { return v -> check(v).or(() -> next.check(v)); }
        static <T> Rule<T> of(Predicate<T> valid, String message) { return v -> valid.test(v) ? Optional.empty() : Optional.of(message); }
        static <T> Function<T, List<String>> all(List<Rule<T>> rules) { return v -> rules.stream().flatMap(r -> r.check(v).stream()).toList(); }
    }
    record Order(String customer, int cents) {}

    /** Remembers results: turns a function into a faster one with the same type. */
    static <T, R> Function<T, R> memoize(Function<T, R> f) { Map<T, R> cache = new HashMap<>(); return t -> cache.computeIfAbsent(t, f); }

    public static void main(String[] args) {
        Rule<Order> hasCustomer = Rule.of(o -> !o.customer().isBlank(), "customer missing");
        Rule<Order> positive = Rule.of(o -> o.cents() > 0, "amount must be positive");
        Order bad = new Order("", -5);
        System.out.println("first: " + hasCustomer.and(positive).check(bad).orElse("ok"));
        System.out.println("all: " + Rule.all(List.of(hasCustomer, positive)).apply(bad));
        System.out.println("good: " + hasCustomer.and(positive).check(new Order("Asha", 5)).orElse("ok"));

        int[] calls = {0};
        Function<Integer, Integer> slowSquare = memoize(x -> { calls[0]++; return x * x; });
        System.out.println(slowSquare.apply(9) + slowSquare.apply(9) + " calls " + calls[0]);

        Map<String, IntBinaryOperator> operators = Map.of("+", Integer::sum, "*", (a, b) -> a * b);
        System.out.println(operators.get("*").applyAsInt(6, 7));
    }
}`,
      output: `first: customer missing
all: [customer missing, amount must be positive]
good: ok
162 calls 1
42`,
      runnable: true,
      steps: [
        'Your own interface is worthwhile if the name explains something and default methods make it combinable.',
        '`and` stops at the first error, `all` collects every one.',
        '`memoize` adds an ability without the caller noticing, as the type remains `Function`.',
        '81 + 81 is calculated as a number before the text is attached.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Predicate<T>', note: 'T to boolean.' },
    { code: 'Function<T, R>', note: 'T to R.' },
    { code: 'Consumer<T> / Supplier<T>', note: 'Only in / only out.' },
    { code: 'f.andThen(g)', note: 'First f, then g.' },
  ],
  realWorld: [
    'Streams: `filter(Predicate)`, `map(Function)`, `forEach(Consumer)`.',
    '`Optional.orElseGet(Supplier)` creates the replacement only when necessary.',
    'Rules and handlers in maps.',
  ],
  mistakes: [
    { mistake: 'Your own interface for `T → boolean`.', fix: '`Predicate` exists.' },
    { mistake: '`Function<Integer, Integer>` in inner loops.', fix: 'Packing costs time. Use `IntUnaryOperator`.' },
    { mistake: 'Confusing `andThen` and `compose`.', fix: 'Read "first this, then that".' },
    { mistake: '`orElse(expensive())`.', fix: 'Is always executed. `orElseGet(() -> expensive())`.' },
  ],
  bestPractices: [
    'Use the standard interfaces.',
    'Give predicates names.',
    'Use `@FunctionalInterface` for your own ones.',
    'Use primitive variants for calculations with large sets of data.',
    'Keep functions free of side effects.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a functional interface?', answer: 'An interface with exactly one abstract method, such as `Runnable` or `Predicate`. It can be implemented by a lambda or a method reference. Default and static methods do not count.' },
    { level: 'beginner', question: 'Name the four most important functional interfaces and what they do.', answer: '`Predicate<T>` checks and returns a boolean, `Function<T, R>` converts a value, `Consumer<T>` processes a value without a result, `Supplier<T>` delivers a value without an input.' },
    { level: 'intermediate', question: 'What is the purpose of @FunctionalInterface?', answer: 'It documents the intention and lets the compiler report an error if the interface has none or more than one abstract method. It is not necessary for use with lambdas.' },
    { level: 'intermediate', question: 'What is the difference between Function and UnaryOperator?', answer: '`UnaryOperator<T>` is a special form of `Function<T, T>`, in which input and output have the same type. Similarly, `BinaryOperator<T>` is a `BiFunction<T, T, T>`.' },
    { level: 'advanced', question: 'When do you write your own functional interface instead of using a standard one?', answer: 'When the name carries important meaning in the domain, such as `TaxRule`, when it needs its own default methods for combining, when checked exceptions are necessary, or when more than two parameters are needed. Disadvantage: users have to learn it, and standard functions do not fit directly. For internal places with a simple form, I use the standard interfaces. `Comparator` is a good example of an own one: in form, it is a `ToIntBiFunction<T, T>`, but its name, contract and methods such as `thenComparing` justify it.' },
    { level: 'scenario', question: 'In the code, it says cache.get(key).orElse(loadFromDatabase(key)), and the database is heavily loaded although the hit rate is 95 %. Why?', answer: 'The argument of `orElse` is calculated before the call, regardless of whether there is a value. So every request goes to the database. With `orElseGet(() -> loadFromDatabase(key))`, the supplier is executed only if the value is missing. The same trap exists with `Map.getOrDefault` and logging. I correct it, observe the number of queries, and write a test with a counting loader. Static analysis can recognise method calls in `orElse`.' },
    { level: 'production', question: 'Business rules for discounts are in 1,200 lines of nested conditions and are changed weekly. How could functional interfaces help, and where are the limits?', answer: 'Each rule becomes a small object with a name, a condition (`Predicate<Order>`) and an effect (`Function<Order, Discount>`), in a list with a defined order. Rules are then individually testable, can be combined, switched on and off with a date, and the evaluation can log which rules applied, which is valuable for enquiries. I extract the rules one by one, and compare old and new results with real orders. Limits: dependencies between rules, such as "not combinable with", must be modelled explicitly, otherwise the confusion returns in a new form. If the department should change rules itself, configuration with parameters or a decision table is more suitable than code. And too many tiny lambdas without names are harder to read than a clear method.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Choosing', task: 'Name the suitable interface for twelve descriptions, such as "text to number" and "two numbers to one".', expected: 'Also consider the primitive variants.' },
    { level: 'intermediate', title: 'Validation', task: 'Build a password check from combined predicates with messages.', expected: 'All errors are reported at once.' },
    { level: 'advanced', title: 'Pipeline', task: 'Write a class `Pipeline<T>` to which `UnaryOperator<T>` steps can be added.', expected: 'The order can be listed, and empty pipelines work.' },
  ],
  quiz: [
    { question: 'Which interface fits "checks a text"?', options: ['Supplier<String>', 'Consumer<String>', 'Predicate<String>', 'Runnable'], answer: 2, explanation: 'It returns a boolean.' },
    { question: 'What does f.andThen(g).apply(x) calculate?', options: ['f(g(x))', 'g(f(x))', 'f(x) + g(x)', 'Only g(x)'], answer: 1, explanation: '`andThen` applies f first and then g to the result, so `f.andThen(g).apply(x)` computes g(f(x)).' },
    { question: 'How many abstract methods does a functional interface have?', options: ['None', 'Exactly one', 'At most three', 'Any number'], answer: 1, explanation: 'Default methods do not count.' },
  ],
  diagrams: [],
};
