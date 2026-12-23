import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'bounded-type-parameters',
  title: 'Bounded Type Parameters',
  level: 'intermediate',
  minutes: 15,
  summary: 'Restricting types: T extends Number, several bounds, and recursive bounds with Comparable.',

  definition: [
    'A bound determines what a type parameter must be able to do: `<T extends Number>` permits `Number` and its subclasses.',
  ],
  why: [
    'Without a bound, only the methods of `Object` are available for a `T`. With it, you can call methods of the bound.',
  ],
  internals: [
    '`extends` is used for both classes and interfaces.',
    'Several bounds: `<T extends Number & Comparable<T>>`. At most one class, and it must come first.',
    'Without a statement, the bound is `Object`.',
    'Recursive: `<T extends Comparable<T>>` means "comparable with itself".',
    'More precisely `<T extends Comparable<? super T>>`, so that types also fit whose parent is comparable.',
    'With type erasure, `T` is replaced by its first bound.',
    'There is no `<T super X>`. `super` exists only with wildcards.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'intermediate',
      language: 'java',
      code: `static <T extends Number> double half(T value) { return value.doubleValue() / 2; }
static <T extends Comparable<T>> T max(T a, T b) { return a.compareTo(b) >= 0 ? a : b; }
class Range<T extends Comparable<T>> { }
static <T extends AutoCloseable & Runnable> void runAndClose(T task) { }`,
    },
  ],
  examples: [
    {
      title: 'Calculating with any numbers',
      level: 'beginner',
      language: 'java',
      filename: 'NumberTools.java',
      code: `import java.util.List;

public class NumberTools {
    static <T extends Number> double sum(List<T> values) {
        double sum = 0;
        for (T value : values) sum += value.doubleValue();        // method of Number
        return sum;
    }

    public static void main(String[] args) {
        System.out.println(sum(List.of(1, 2, 3)));
        System.out.println(sum(List.of(0.5, 1.5)));
        System.out.println(sum(List.of(10L)));
        // sum(List.of("a"));     error: inferred type String does not conform to upper bound Number
    }
}`,
      output: `6.0
2.0
10.0`,
      runnable: true,
      steps: [
        'Without `extends Number`, `doubleValue()` would be unknown.',
        'Texts are rejected when compiling.',
      ],
    },
    {
      title: 'Comparing',
      level: 'intermediate',
      language: 'java',
      filename: 'RangeDemo.java',
      code: `import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

public class RangeDemo {
    record Range<T extends Comparable<? super T>>(T from, T to) {
        Range { if (from.compareTo(to) > 0) throw new IllegalArgumentException(from + " is after " + to); }
        boolean contains(T value) { return value.compareTo(from) >= 0 && value.compareTo(to) <= 0; }
        boolean overlaps(Range<T> other) { return from.compareTo(other.to) <= 0 && other.from.compareTo(to) <= 0; }
    }

    static <T extends Comparable<? super T>> T max(List<? extends T> values) {
        T best = null;
        for (T value : values) if (best == null || value.compareTo(best) > 0) best = value;
        return best;
    }

    public static void main(String[] args) {
        Range<Integer> ages = new Range<>(18, 65);
        Range<LocalDate> march = new Range<>(LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 31));
        System.out.println(ages.contains(18) + " " + ages.contains(70) + " " + march.contains(LocalDate.of(2026, 4, 1)));
        System.out.println(ages.overlaps(new Range<>(60, 80)) + " " + ages.overlaps(new Range<>(66, 80)));
        System.out.println(max(Arrays.asList("pear", "zebra", "apple")) + " " + max(List.of(3, 9, 4)));
        try { new Range<>("b", "a"); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `true false false
true false
zebra 9
b is after a`,
      runnable: true,
      steps: [
        'One class for numbers, dates and texts, since all are `Comparable`.',
        '`contains("x")` on a `Range<Integer>` does not compile.',
      ],
    },
    {
      title: 'Several bounds and self-types',
      level: 'advanced',
      language: 'java',
      filename: 'MultipleBounds.java',
      code: `import java.time.LocalDate;
import java.util.List;

public class MultipleBounds {
    interface Named { String name(); }
    interface Priced { int cents(); }
    record Book(String name, int cents) implements Named, Priced {}

    static <T extends Named & Priced> String label(T item) { return item.name() + " " + item.cents(); }        // needs both

    /** All java.sql.Date and LocalDate: why "? super T" is necessary. */
    static class Animal implements Comparable<Animal> {
        final int weight; Animal(int weight) { this.weight = weight; }
        @Override public int compareTo(Animal o) { return Integer.compare(weight, o.weight); }
    }
    static class Dog extends Animal { Dog(int weight) { super(weight); } }                    // Comparable<Animal>, not Comparable<Dog>
    static <T extends Comparable<? super T>> T heaviest(List<T> list) { return java.util.Collections.max(list); }

    /** Self-type: methods of the parent return the type of the child. */
    static abstract class Builder<B extends Builder<B>> {
        protected String name = "?";
        abstract B self();
        B name(String name) { this.name = name; return self(); }
    }
    static class CarBuilder extends Builder<CarBuilder> {
        private int doors = 4;
        @Override CarBuilder self() { return this; }
        CarBuilder doors(int doors) { this.doors = doors; return this; }
        String build() { return name + " with " + doors + " doors"; }
    }

    static <E extends Enum<E>> String names(Class<E> type) { return List.of(type.getEnumConstants()).toString(); }
    enum Size { S, M, L }

    public static void main(String[] args) {
        System.out.println(label(new Book("Java", 3000)));
        System.out.println(heaviest(List.of(new Dog(12), new Dog(30))).weight);
        System.out.println(new CarBuilder().name("City").doors(3).build());                   // doors after name is possible
        System.out.println(names(Size.class));
    }
}`,
      output: `Java 3000
30
City with 3 doors
[S, M, L]`,
      runnable: true,
      steps: [
        '`label` accepts only types with both abilities, without needing a common interface.',
        'With `<T extends Comparable<T>>`, `List<Dog>` would not fit, as `Dog` is only comparable as an `Animal`.',
        'Without the self-type, `name()` would return `Builder`, and `doors()` could not follow.',
      ],
    },
  ],
  lineByLine: [
    { code: '<T extends Number>', note: 'Numbers only.' },
    { code: '<T extends A & B>', note: 'Both at the same time.' },
    { code: '<T extends Comparable<? super T>>', note: 'Comparable, also through the parent.' },
    { code: '<E extends Enum<E>>', note: 'Any enum.' },
  ],
  realWorld: [
    '`Collections.sort` and `Collections.max`.',
    '`EnumMap<K extends Enum<K>, V>`.',
    'Builders in libraries such as Testcontainers.',
  ],
  mistakes: [
    { mistake: '`<T implements Comparable<T>>`.', fix: 'It is always `extends`.' },
    { mistake: 'Interface before class in `A & B`.', fix: 'The class must be first.' },
    { mistake: 'Bounds that are too narrow.', fix: 'Require only what is called.' },
    { mistake: '`(T) new Integer(5)` in a method with `T extends Number`.', fix: 'Wrong for other types. The caller determines T.' },
  ],
  bestPractices: [
    'Choose the weakest bound that is sufficient.',
    'Use a wildcard if the parameter is needed only once.',
    'Add `? super T` for comparisons.',
    'Use self-types only for builder hierarchies.',
    'Name the bound in the documentation.',
  ],
  interview: [
    { level: 'beginner', question: 'What does <T extends Number> mean?', answer: 'The type parameter may only be `Number` or a subclass, such as `Integer` or `Double`. Within the method, methods of `Number` such as `doubleValue()` can be called.' },
    { level: 'beginner', question: 'Why is extends used for interfaces and not implements?', answer: 'In generics, `extends` generally means "is a subtype of", regardless of whether the bound is a class or an interface. There is no separate keyword for interfaces.' },
    { level: 'intermediate', question: 'How do you write a method that returns the larger of two comparable objects?', answer: '`static <T extends Comparable<T>> T max(T a, T b) { return a.compareTo(b) >= 0 ? a : b; }`. The bound ensures that `compareTo` exists and both can be compared with each other.' },
    { level: 'intermediate', question: 'Can a type parameter have several bounds?', answer: 'Yes, with `&`: `<T extends Number & Comparable<T>>`. At most one may be a class, and it must be stated first. The type must meet all of them.' },
    { level: 'advanced', question: 'What is the difference between a bounded type parameter and a wildcard with a bound?', answer: '`<T extends Number> void f(List<T> a, List<T> b)` gives the type a name: both lists must contain the same type, and it can be used for the return value. `void f(List<? extends Number> a, List<? extends Number> b)` allows different types, and the concrete type is unknown. Rule: if the type occurs only once in the signature and is not needed for a relationship, use the wildcard, since it is easier to read. If it connects parameters with each other or with the result, use the parameter. Wildcards can have a lower bound (`super`), type parameters cannot.' },
    { level: 'scenario', question: 'The compiler reports "inferred type does not conform to upper bound(s)". How do you read the message?', answer: 'It names the derived type and the required bound, for example `inferred: Object, upper bound: Comparable<Object>`. Often the arguments are of different types, so that only a common parent is left, such as `max(1, 2.5)`. I check what is passed, convert to one type, or state it explicitly: `Tools.<Double>max(1.0, 2.5)`. If my own class is affected, it probably does not implement `Comparable`, or only for its parent, and the bound needs `? super T`.' },
    { level: 'production', question: 'A library of your team has the signature <T extends Comparable<T>> void sort(List<T> list). A user cannot sort a List<java.sql.Timestamp>. How do you solve this without breaking others?', answer: '`Timestamp` extends `java.util.Date`, which implements `Comparable<Date>`, so `Timestamp` is not `Comparable<Timestamp>`. I extend the bound to `<T extends Comparable<? super T>>`. It accepts everything that was valid before and additionally types with a comparable parent, so it is source compatible. After type erasure, the signature remains `sort(List)`, therefore it is also binary compatible, which I check with a tool such as japicmp. I add tests that compile with both kinds of types, and check the other methods of the library for the same problem. As a temporary solution, the user can pass a comparator.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Number tools', task: 'Write `average` and `largest` for any number types.', expected: '`largest` requires an additional bound.' },
    { level: 'intermediate', title: 'Range', task: 'Extend `Range` with `intersection` and `gap`.', expected: 'It works for numbers, dates and texts.' },
    { level: 'advanced', title: 'Builder', task: 'Write two builders with a common parent and a self-type.', expected: 'Calls can be chained in any order.' },
  ],
  quiz: [
    { question: 'Which notation is right for an interface as a bound?', options: ['<T implements Runnable>', '<T extends Runnable>', '<T : Runnable>', '<T super Runnable>'], answer: 1, explanation: 'It is always `extends`.' },
    { question: 'What must be stated first in <T extends A & B>?', options: ['The interface', 'The class, if there is one', 'It does not matter', 'Object'], answer: 1, explanation: 'At most one class is permitted.' },
    { question: 'What can you call on a T without a bound?', options: ['Everything', 'Nothing', 'Only methods of Object', 'Only compareTo'], answer: 2, explanation: 'The bound is then `Object`.' },
  ],
  diagrams: [],
};
