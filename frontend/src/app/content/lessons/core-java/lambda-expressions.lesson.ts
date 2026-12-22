import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'lambda-expressions',
  title: 'Lambda Expressions',
  level: 'intermediate',
  minutes: 15,
  summary: 'Functions as values: the syntax, effectively final variables, and the difference from anonymous classes.',

  definition: [
    'A lambda is a short function without a name: `(a, b) -> a + b`. It implements a functional interface.',
  ],
  why: [
    'Behaviour can be passed like data: what to sort by, what to filter, what to do on a click.',
  ],
  internals: [
    'Forms: `x -> x * 2`, `(a, b) -> a + b`, `() -> 42`, `x -> { ...; return y; }`.',
    'The type results from the context (target type). The same lambda can be a `Function` or `UnaryOperator`.',
    'Local variables from outside must be effectively final. Fields may be changed.',
    '`this` in a lambda is the surrounding object.',
    'Differences from an anonymous class: no own `this`, no fields, no own scope, only for interfaces with one abstract method.',
    'Checked exceptions are only permitted if the interface declares them, as with `Callable`.',
    'A lambda is executed only when its method is called, not when it is written.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'intermediate',
      language: 'java',
      code: `Runnable r = () -> System.out.println("run");
Comparator<String> c = (a, b) -> a.length() - b.length();
Function<Integer, Integer> square = x -> x * x;
Predicate<String> notBlank = s -> !s.isBlank();
BinaryOperator<Integer> max = (a, b) -> { if (a > b) return a; return b; };`,
    },
  ],
  examples: [
    {
      title: 'From class to lambda',
      level: 'beginner',
      language: 'java',
      filename: 'FromClassToLambda.java',
      code: `import java.util.*;

public class FromClassToLambda {
    public static void main(String[] args) {
        List<String> words = new ArrayList<>(List.of("banana", "fig", "apple"));

        words.sort(new Comparator<String>() {                          // anonymous class
            @Override public int compare(String a, String b) { return Integer.compare(a.length(), b.length()); }
        });
        System.out.println(words);

        words.sort((a, b) -> b.compareTo(a));                          // lambda
        System.out.println(words);

        words.forEach(w -> System.out.print(w.toUpperCase() + " "));
        System.out.println();
        words.removeIf(w -> w.startsWith("b"));
        System.out.println(words);
    }
}`,
      output: `[fig, apple, banana]
[fig, banana, apple]
FIG BANANA APPLE
[fig, apple]`,
      runnable: true,
      steps: [
        'The lambda contains only what matters: parameters and result.',
        'The compiler knows the types from `Comparator<String>`.',
      ],
    },
    {
      title: 'Passing on behaviour',
      level: 'intermediate',
      language: 'java',
      filename: 'Behaviour.java',
      code: `import java.util.*;
import java.util.function.*;

public class Behaviour {
    static int apply(int value, IntUnaryOperator... steps) {
        for (IntUnaryOperator step : steps) value = step.applyAsInt(value);
        return value;
    }
    static Supplier<Integer> counter() {
        int[] count = {0};                                        // the reference is final, the content is not
        return () -> ++count[0];
    }
    static long measure(Runnable action) { long start = System.nanoTime(); action.run(); return System.nanoTime() - start; }

    public static void main(String[] args) {
        int factor = 3;                                           // effectively final
        System.out.println(apply(5, x -> x + 1, x -> x * factor, x -> x - 2));
        // factor = 4;     then the lambda would no longer compile

        Supplier<Integer> a = counter(), b = counter();
        a.get(); a.get();
        System.out.println(a.get() + " " + b.get());              // each has its own state

        Runnable later = () -> System.out.println("executed");
        System.out.println("defined");
        System.out.println(measure(later) > 0);
    }
}`,
      output: `16
3 1
defined
executed
true`,
      runnable: true,
      steps: [
        '`(5 + 1) * 3 - 2 = 16`.',
        'The lambda remembers its surroundings. This is called a closure.',
        '"defined" comes before "executed": writing a lambda does not execute it.',
      ],
    },
    {
      title: 'this, exceptions and serial use',
      level: 'advanced',
      language: 'java',
      filename: 'LambdaDetails.java',
      code: `import java.util.*;
import java.util.concurrent.Callable;
import java.util.function.Function;

public class LambdaDetails {
    private final String name = "outer";
    @Override public String toString() { return "LambdaDetails"; }

    void compare() {
        Runnable lambda = () -> System.out.println("lambda this: " + this);
        Runnable anonymous = new Runnable() {
            @Override public void run() { System.out.println("anonymous this is the Runnable: " + (this != (Object) LambdaDetails.this)); }
        };
        lambda.run();
        anonymous.run();
    }

    @FunctionalInterface interface ThrowingFunction<T, R> { R apply(T t) throws Exception; }
    static <T, R> Function<T, Optional<R>> safely(ThrowingFunction<T, R> f) {
        return t -> { try { return Optional.ofNullable(f.apply(t)); } catch (Exception e) { return Optional.empty(); } };
    }

    static Function<Integer, Function<Integer, Integer>> add = a -> b -> a + b;        // function that delivers a function

    static String kind(Callable<String> c) { return "Callable"; }
    static String kind(Runnable r) { return "Runnable"; }

    public static void main(String[] args) {
        new LambdaDetails().compare();
        System.out.println(List.of("1", "x", "3").stream().map(safely(Integer::parseInt)).toList());
        System.out.println(add.apply(2).apply(3));
        System.out.println(kind(() -> "value") + " " + kind(() -> {}));
    }
}`,
      output: `lambda this: LambdaDetails
anonymous this is the Runnable: true
[Optional[1], Optional.empty, Optional[3]]
5
Callable Runnable`,
      runnable: true,
      steps: [
        '`this` in a lambda is the outer object.',
        '`safely` turns a function that may throw into one that delivers an `Optional`.',
        'The compiler chooses the overload by whether the lambda returns a value.',
      ],
    },
  ],
  lineByLine: [
    { code: '(a, b) -> a + b', note: 'Parameters, arrow, expression.' },
    { code: 'x -> { return x; }', note: 'Block with `return`.' },
    { code: 'effectively final', note: 'Variable never changed after assignment.' },
    { code: 'target type', note: 'The interface determines the types of the lambda.' },
  ],
  realWorld: [
    'Sorting, filtering and streams.',
    'Event handling and callbacks.',
    'Configuration in Spring Security with lambdas.',
  ],
  mistakes: [
    { mistake: 'Changing a local variable in the lambda.', fix: 'Does not compile. Use a result, e.g. `sum()`, or an `AtomicInteger` with threads.' },
    { mistake: 'Lambdas with 20 lines.', fix: 'Extract a method and reference it.' },
    { mistake: 'Assuming that the lambda runs immediately.', fix: 'Only when called.' },
    { mistake: 'Side effects in lambdas of streams.', fix: 'Hard to follow, wrong with parallel ones.' },
  ],
  bestPractices: [
    'Keep lambdas to one line.',
    'Use meaningful names for parameters.',
    'Prefer method references if they are clearer.',
    'No shared changeable state.',
    'Give frequently used lambdas a name as a constant.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a lambda expression?', answer: 'A short notation for a function that can be assigned to a variable or passed as an argument, for example `x -> x * 2`. It implements the single abstract method of a functional interface.' },
    { level: 'beginner', question: 'What is the syntax of a lambda?', answer: 'Parameters, arrow, body: `(a, b) -> a + b`. With one parameter, the brackets can be omitted. With several instructions, curly brackets and `return` are needed.' },
    { level: 'intermediate', question: 'What does effectively final mean in connection with lambdas?', answer: 'Local variables from outside may be used in a lambda only if they are not changed after their first assignment. The lambda works with a copy of the value. If it could change, it would be unclear which one applies.' },
    { level: 'intermediate', question: 'What is the difference between a lambda and an anonymous class?', answer: 'A lambda has no own `this` and no fields, is only possible for functional interfaces, and is shorter. An anonymous class is a class of its own with its own `this`, can have state and several methods, and can also extend classes.' },
    { level: 'advanced', question: 'How are lambdas implemented in the JVM?', answer: 'Not as an anonymous class file. The compiler puts the body into a private method and generates an `invokedynamic` instruction. At the first execution, the `LambdaMetafactory` creates a suitable class at run time. If the lambda captures nothing, usually the same object is always reused. If it captures values, a new one is created per execution, which is cheap. Advantages: fewer class files, and the strategy can be improved in newer JVM versions without recompiling. Consequences: do not rely on the identity of lambdas, and stack traces contain names such as `lambda$main$0`.' },
    { level: 'scenario', question: 'Your code int sum = 0; list.forEach(x -> sum += x); does not compile. How do you solve it, and what do you avoid?', answer: '`sum` is changed in the lambda and is therefore not effectively final. The best solution is to calculate a result: `list.stream().mapToInt(Integer::intValue).sum()`, or an ordinary loop. A trick with `int[] sum = {0}` compiles but hides a side effect and delivers wrong results with parallel streams. The error message points to a different way of thinking: do not change a variable but describe a result.' },
    { level: 'production', question: 'In a UI application, listeners written as lambdas cannot be removed, and the memory grows. Explain it.', answer: '`button.removeListener(e -> save())` creates a new lambda object that is not the same as the one added. Removing therefore has no effect, and the listener holds its surroundings, possibly an entire window. The lambda must be stored in a field and used for adding and removing. A method reference `this::save` also creates a new object each time. Better are interfaces that deliver a handle when registering, with which you unsubscribe, such as `AutoCloseable`. I search for all pairs of add and remove, correct them, and prove it with a heap dump after opening and closing 50 times. In addition, weak references can be an option for central event sources.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Conversion', task: 'Convert five anonymous classes to lambdas, and explain for one why it is not possible.', expected: 'Behaviour remains the same.' },
    { level: 'intermediate', title: 'Own function', task: 'Write `retry(int times, Supplier<T> action)` and `compose(f, g)`.', expected: 'Both are tested with lambdas.' },
    { level: 'advanced', title: 'Closures', task: 'Predict the output of a program in which lambdas are created in a loop and executed later.', expected: 'You explain which values were captured.' },
  ],
  quiz: [
    { question: 'Which lambda is valid?', options: ['x, y -> x + y', '(x, y) -> x + y', '(x, y) => x + y', 'x + y -> z'], answer: 1, explanation: 'Several parameters need brackets.' },
    { question: 'When is the body of a lambda executed?', options: ['When it is defined', 'When compiling', 'When the method of the interface is called', 'When the program starts'], answer: 2, explanation: 'Before that, it is only a value.' },
    { question: 'What does this refer to in a lambda?', options: ['The lambda object', 'The surrounding object', 'null', 'The interface'], answer: 1, explanation: 'Unlike in an anonymous class.' },
  ],
  diagrams: [],
};
