import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'generic-classes-and-methods',
  title: 'Generic Classes and Methods',
  level: 'intermediate',
  minutes: 20,
  summary: 'Types as parameters: writing classes and methods that work with any type and are nevertheless checked by the compiler.',

  definition: [
    'Generics allow a class or method to leave a type open. It is stated only when it is used: `List<String>`.',
  ],
  why: [
    'Without generics, a list would contain only `Object`. Each access would need a cast, and errors would appear only when running.',
  ],
  internals: [
    'Class: `class Box<T> { T value; }`. Method: `static <T> T first(List<T> list)`. The type parameter is before the return type.',
    'Usual names: `T` (type), `E` (element), `K` and `V` (key, value), `R` (result).',
    'Diamond: `new ArrayList<>()` takes the type from the left side.',
    'Inference: for a method, the compiler usually derives the type from the arguments.',
    'Only reference types are possible, so `List<Integer>` and not `List<int>`.',
    'Generics are invariant: `List<Integer>` is not a `List<Number>`.',
    'Raw types (`List` without brackets) exist only for old code and switch off the checks.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'intermediate',
      language: 'java',
      code: `class Box<T> {
    private final T value;
    Box(T value) { this.value = value; }
    T get() { return value; }
}
Box<String> box = new Box<>("text");
String text = box.get();                               // without a cast

static <T> T last(List<T> list) { return list.get(list.size() - 1); }
String s = last(List.of("a", "b"));                    // T is String`,
    },
  ],
  examples: [
    {
      title: 'A box for everything',
      level: 'beginner',
      language: 'java',
      filename: 'BoxDemo.java',
      code: `import java.util.List;

public class BoxDemo {
    static class Pair<A, B> {
        private final A first; private final B second;
        Pair(A first, B second) { this.first = first; this.second = second; }
        A first() { return first; }
        B second() { return second; }
        Pair<B, A> swap() { return new Pair<>(second, first); }
        @Override public String toString() { return "(" + first + ", " + second + ")"; }
    }

    public static void main(String[] args) {
        Pair<String, Integer> pair = new Pair<>("Asha", 30);
        int age = pair.second();
        System.out.println(pair + " next year " + (age + 1));
        System.out.println(pair.swap());
        // pair.first().intValue();      error: first is a String
        Pair<String, List<Integer>> nested = new Pair<>("points", List.of(1, 2));
        System.out.println(nested.second().size());
    }
}`,
      output: `(Asha, 30) next year 31
(30, Asha)
2`,
      runnable: true,
      steps: [
        'The class is written once and used with any types.',
        'The compiler knows that `second()` delivers an `Integer`.',
        'Type parameters can themselves contain generic types.',
      ],
    },
    {
      title: 'Generic methods',
      level: 'intermediate',
      language: 'java',
      filename: 'GenericMethods.java',
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;
import java.util.function.Predicate;

public class GenericMethods {
    static <T> List<T> filter(List<T> list, Predicate<T> condition) {
        List<T> result = new ArrayList<>();
        for (T item : list) if (condition.test(item)) result.add(item);
        return result;
    }
    static <T, R> List<R> map(List<T> list, Function<T, R> function) {
        List<R> result = new ArrayList<>();
        for (T item : list) result.add(function.apply(item));
        return result;
    }
    @SafeVarargs static <T> T firstNonNull(T... values) {
        for (T value : values) if (value != null) return value;
        throw new IllegalArgumentException("all values are null");
    }

    public static void main(String[] args) {
        List<String> words = List.of("java", "is", "fun");
        List<String> longer = filter(words, w -> w.length() > 2);
        List<Integer> lengths = map(words, String::length);
        System.out.println(longer + " " + lengths);
        System.out.println(firstNonNull(null, "b", "c"));
        System.out.println(GenericMethods.<Number>firstNonNull(null, 5, 2.5));     // type stated explicitly
    }
}`,
      output: `[java, fun] [4, 2, 3]
b
5`,
      runnable: true,
      steps: [
        '`map` has two type parameters: what goes in and what comes out.',
        'The compiler derives `T = String` and `R = Integer` from the arguments.',
        'An explicit type is rarely necessary.',
      ],
    },
    {
      title: 'A repository and a result type',
      level: 'advanced',
      language: 'java',
      filename: 'GenericDesign.java',
      code: `import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;

public class GenericDesign {
    /** One class for all record types: the id is determined by a function. */
    static class Repository<T, K> {
        private final Map<K, T> data = new LinkedHashMap<>(); private final Function<T, K> idOf;
        Repository(Function<T, K> idOf) { this.idOf = idOf; }
        void save(T value) { data.put(idOf.apply(value), value); }
        Optional<T> find(K id) { return Optional.ofNullable(data.get(id)); }
        List<T> all() { return List.copyOf(data.values()); }
    }

    sealed interface Result<T> permits Ok, Err {
        default <R> Result<R> then(Function<T, Result<R>> next) {
            return switch (this) { case Ok<T> ok -> next.apply(ok.value()); case Err<T> err -> new Err<>(err.reason()); };
        }
    }
    record Ok<T>(T value) implements Result<T> {}
    record Err<T>(String reason) implements Result<T> {}

    record User(int id, String name) {}
    record Product(String code, int cents) {}

    static Result<Integer> parse(String text) { return text.matches("\\\\d{1,9}") ? new Ok<>(Integer.parseInt(text)) : new Err<>("not a number: " + text); }

    public static void main(String[] args) {
        Repository<User, Integer> users = new Repository<>(User::id);
        Repository<Product, String> products = new Repository<>(Product::code);
        users.save(new User(1, "Asha"));
        products.save(new Product("pen", 150));
        System.out.println(users.find(1) + " " + products.find("cup"));
        // users.find("1");       error: String cannot be converted to Integer

        for (String input : List.of("1", "9", "x")) {
            Result<String> name = parse(input).then(id -> users.find(id).<Result<String>>map(u -> new Ok<>(u.name())).orElse(new Err<>("no user " + id)));
            System.out.println(name);
        }
    }
}`,
      output: `Optional[User[id=1, name=Asha]] Optional.empty
Ok[value=Asha]
Err[reason=no user 9]
Err[reason=not a number: x]`,
      runnable: true,
      steps: [
        'The same repository stores users by number and products by code, and mixing them up does not compile.',
        '`Result` expresses that something can fail, and `then` links steps without exceptions.',
      ],
    },
  ],
  lineByLine: [
    { code: 'class Box<T>', note: 'Type parameter of a class.' },
    { code: 'static <T> T last(List<T> list)', note: 'Type parameter of a method, before the return type.' },
    { code: 'new ArrayList<>()', note: 'Diamond, type is derived.' },
    { code: 'Function<T, R>', note: 'From T to R.' },
  ],
  realWorld: [
    'All collections of the standard library.',
    'Repositories in Spring Data: `JpaRepository<User, Long>`.',
    'Answers of interfaces: `ApiResponse<T>`.',
  ],
  mistakes: [
    { mistake: 'Raw types such as `List list = new ArrayList();`.', fix: 'No checks. State the type.' },
    { mistake: 'Passing `List<Integer>` where `List<Number>` is expected.', fix: 'Invariant. Use wildcards.' },
    { mistake: '`static T create()` in a generic class.', fix: 'Static members do not know the parameter of the class. Make the method itself generic.' },
    { mistake: 'Generics for a single type.', fix: 'Unnecessary complexity.' },
  ],
  bestPractices: [
    'Take warnings about raw types and unchecked casts seriously.',
    'Use the usual names.',
    'Prefer generic methods to generic classes if only one method needs it.',
    'Let the compiler derive types.',
    'Use a speaking name if there are more than two parameters.',
  ],
  interview: [
    { level: 'beginner', question: 'What are generics in Java?', answer: 'A possibility to write classes and methods with types as parameters, for example `List<String>`. The compiler checks that only suitable objects are used, and casts become unnecessary.' },
    { level: 'beginner', question: 'What are the advantages of generics?', answer: 'Type safety when compiling instead of errors at run time, no casts, and reuse: one class works for all types. The code also shows what a collection contains.' },
    { level: 'intermediate', question: 'How do you write a generic method?', answer: 'The type parameter is in angle brackets before the return type: `static <T> T first(List<T> list)`. When calling, the compiler usually derives the type from the arguments.' },
    { level: 'intermediate', question: 'Why is List<Integer> not a subtype of List<Number>?', answer: 'Otherwise a `Double` could be added through a variable of the type `List<Number>` to a list that contains only `Integer`. Generics are therefore invariant. For methods that only read, use `List<? extends Number>`.' },
    { level: 'advanced', question: 'When are generics the wrong means in a design?', answer: 'If the code has to distinguish by the concrete type, for example with `instanceof` on `T`, the behaviour belongs in a common interface. If there is only one real type, the parameter is speculation. If signatures with several nested parameters and wildcards arise, they are hard to use and lead to unreadable error messages. Then a named type helps, such as `OrderResult` instead of `Result<Map<String, List<Order>>>`. Generics are good for containers and for functions that treat all types in the same way.' },
    { level: 'scenario', question: 'You see in old code: List names = service.getNames(); String s = (String) names.get(0);, and a ClassCastException occurs. What do you do?', answer: 'The raw list accepts everything, and somewhere an object of another type was added, for example an `Integer`. Change the declaration to `List<String>` in the method and everywhere it is created. The compiler then shows the place at which something wrong is added. If it comes from outside, such as from JSON, check it when reading. I use `Collections.checkedList` temporarily if the place cannot be found when compiling, as this throws immediately when adding. Finally I switch on `-Xlint:rawtypes,unchecked`.' },
    { level: 'production', question: 'In a project, there are 25 repository classes with 90 % identical code. A colleague suggests AbstractGenericRepository<T, ID, F, S, M>. How do you assess this?', answer: 'Duplication is a real problem, but five parameters point to several tasks in one class: filter, sorting and mapping. I look at what is really the same, probably `find`, `save`, `delete` and `all`. This becomes a small generic class with `T` and `ID`, which is used through composition. Special queries remain in their own methods with meaningful names. If the project already uses Spring Data, `JpaRepository<T, ID>` offers exactly this. I convert three different repositories as a trial and check whether the code becomes more readable, before converting the others. Differences among the copies must be examined first, since some are probably deliberate.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Box', task: 'Write a class `Box<T>` with `map` and `isEmpty`.', expected: '`new Box<>("a").map(String::length)` delivers a `Box<Integer>`.' },
    { level: 'intermediate', title: 'Methods', task: 'Write generic methods for swapping in a list, for the most frequent element and for connecting two lists to pairs.', expected: 'They work with at least two types.' },
    { level: 'advanced', title: 'Cache', task: 'Write a `Cache<K, V>` with a loading function and an upper limit.', expected: 'Wrong key types do not compile.' },
  ],
  quiz: [
    { question: 'Where is the type parameter of a generic method?', options: ['After the name', 'Before the return type', 'In the body', 'After the parameters'], answer: 1, explanation: '`static <T> T first(...)`.' },
    { question: 'Which declaration is not permitted?', options: ['List<Integer>', 'List<String[]>', 'List<int>', 'List<List<String>>'], answer: 2, explanation: 'Only reference types are possible.' },
    { question: 'What does a raw type do?', options: ['It speeds things up', 'It switches off the type checks', 'It creates int lists', 'It is mandatory in Java 21'], answer: 1, explanation: 'Errors then appear only at run time.' },
  ],
  diagrams: [],
};
