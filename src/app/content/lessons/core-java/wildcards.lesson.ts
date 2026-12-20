import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'wildcards',
  title: 'Wildcards',
  level: 'intermediate',
  minutes: 20,
  summary: 'Flexible parameters with ?, ? extends and ? super, and the PECS rule: producer extends, consumer super.',

  definition: [
    'A wildcard `?` stands for an unknown type. `? extends X` is X or a subtype, `? super X` is X or a parent type.',
  ],
  why: [
    'Generics are invariant. Wildcards nevertheless allow methods that accept `List<Integer>` and `List<Double>`.',
  ],
  internals: [
    '`List<?>`: list of anything. You can read `Object` and add nothing except `null`.',
    '`List<? extends Number>`: reading as `Number` is possible, adding is not, since the exact type is unknown.',
    '`List<? super Integer>`: `Integer` can be added, but reading delivers only `Object`.',
    'PECS: if the parameter delivers values (producer), `extends`. If it receives some (consumer), `super`. If both, no wildcard.',
    '`Comparator<? super T>` and `Function<? super T, ? extends R>` follow this rule.',
    'Wildcards do not belong in return types, as callers then have to deal with them.',
    '`List<Object>` and `List<?>` are different: the first accepts any object for adding, but only a list of exactly this type as an argument.',
  ],
  syntax: [
    {
      title: 'The three forms',
      level: 'intermediate',
      language: 'java',
      code: `void print(List<?> list)                        // anything, only reading as Object
double sum(List<? extends Number> source)       // producer: read as Number
void fill(List<? super Integer> target)         // consumer: add Integer
<T> void copy(List<? extends T> from, List<? super T> to)`,
    },
  ],
  examples: [
    {
      title: 'Reading with extends',
      level: 'beginner',
      language: 'java',
      filename: 'ReadWildcard.java',
      code: `import java.util.List;

public class ReadWildcard {
    static double sum(List<? extends Number> numbers) {
        double sum = 0;
        for (Number n : numbers) sum += n.doubleValue();
        // numbers.add(5);      error: the list could be a List<Double>
        return sum;
    }

    static int size(List<?> list) { return list.size(); }

    public static void main(String[] args) {
        List<Integer> ints = List.of(1, 2);
        List<Double> doubles = List.of(0.5, 0.5);
        System.out.println(sum(ints) + " " + sum(doubles));
        System.out.println(size(ints) + " " + size(List.of("a", "b", "c")));
        // List<Number> numbers = ints;      error: incompatible types
        List<? extends Number> view = ints;
        System.out.println(view.get(0));
    }
}`,
      output: `3.0 1.0
2 3
1`,
      runnable: true,
      steps: [
        'With `List<Number>` as the parameter, neither of the two lists could be passed.',
        'Adding is forbidden, since nobody knows which type the list really has.',
      ],
    },
    {
      title: 'Adding with super',
      level: 'intermediate',
      language: 'java',
      filename: 'Pecs.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class Pecs {
    static void addNumbers(List<? super Integer> target, int count) {
        for (int i = 1; i <= count; i++) target.add(i);
        Object first = target.get(0);                          // reading only as Object
    }

    static <T> void copy(List<? extends T> source, List<? super T> target) {
        for (T item : source) target.add(item);
    }

    public static void main(String[] args) {
        List<Integer> ints = new ArrayList<>();
        List<Number> numbers = new ArrayList<>(List.of(0.5));
        List<Object> objects = new ArrayList<>(List.of("start"));
        addNumbers(ints, 2);
        addNumbers(numbers, 2);
        addNumbers(objects, 1);
        System.out.println(ints + " " + numbers + " " + objects);

        copy(ints, objects);
        copy(List.of(9.5), numbers);
        System.out.println(objects + " " + numbers);
    }
}`,
      output: `[1, 2] [0.5, 1, 2] [start, 1]
[start, 1, 1, 2] [0.5, 1, 2, 9.5]`,
      runnable: true,
      steps: [
        'An `Integer` can be put into a list of `Integer`, `Number` or `Object`. All three fit `? super Integer`.',
        '`copy` shows PECS: the source delivers (extends), the target receives (super).',
      ],
    },
    {
      title: 'In your own interfaces',
      level: 'advanced',
      language: 'java',
      filename: 'FlexibleApi.java',
      code: `import java.util.*;
import java.util.function.Function;
import java.util.function.Predicate;

public class FlexibleApi {
    static class Event { final String text; Event(String text) { this.text = text; } @Override public String toString() { return text; } }
    static class Login extends Event { final String user; Login(String user) { super("login " + user); this.user = user; } }

    static <T> List<T> filter(Collection<? extends T> source, Predicate<? super T> condition) {
        List<T> result = new ArrayList<>();
        for (T t : source) if (condition.test(t)) result.add(t);
        return result;
    }
    static <T, K> Map<K, List<T>> group(Collection<? extends T> source, Function<? super T, ? extends K> key) {
        Map<K, List<T>> result = new TreeMap<>();
        for (T t : source) result.computeIfAbsent(key.apply(t), k -> new ArrayList<>()).add(t);
        return result;
    }

    static void swapFirstTwo(List<?> list) { swapHelper(list); }                 // the wildcard gets a name in the helper
    private static <T> void swapHelper(List<T> list) { T first = list.get(0); list.set(0, list.get(1)); list.set(1, first); }

    public static void main(String[] args) {
        List<Login> logins = List.of(new Login("asha"), new Login("ben"), new Login("anna"));
        Predicate<Event> containsA = e -> e.text.contains(" a");                  // condition for any event
        Function<Event, Integer> length = e -> e.text.length();

        List<Login> found = filter(logins, containsA);
        List<Event> asEvents = filter(logins, containsA);                         // a more general result is possible too
        System.out.println(found.get(0).user + " " + asEvents.size() + " " + group(logins, length));

        List<String> names = new ArrayList<>(List.of("x", "y", "z"));
        swapFirstTwo(names);
        System.out.println(names);
    }
}`,
      output: `asha 2 {9=[login ben], 10=[login asha, login anna]}
[y, x, z]`,
      runnable: true,
      steps: [
        'A condition for `Event` also fits logins. With `Predicate<T>` instead of `Predicate<? super T>`, it would have to be written again.',
        'The helper method gives the unknown type a name ("wildcard capture"), which makes writing back possible.',
        'The return types contain no wildcards.',
      ],
    },
  ],
  lineByLine: [
    { code: 'List<?>', note: 'List of an unknown type.' },
    { code: '? extends Number', note: 'Read, do not add.' },
    { code: '? super Integer', note: 'Add Integer, read as Object.' },
    { code: 'PECS', note: 'Producer extends, consumer super.' },
  ],
  realWorld: [
    '`Collections.copy(List<? super T> dest, List<? extends T> src)`.',
    '`Stream.map(Function<? super T, ? extends R>)`.',
    'Class loading in plugins: `Class<? extends Plugin>`.',
  ],
  mistakes: [
    { mistake: 'Adding to a `List<? extends Number>`.', fix: 'Does not compile. Use a parameter or `super`.' },
    { mistake: '`List<Object>` as a parameter for any list.', fix: 'Only fits `List<Object>`. Use `List<?>`.' },
    { mistake: 'Wildcards in return types.', fix: 'Burden the callers. Return concrete types.' },
    { mistake: 'Wildcards everywhere.', fix: 'Only where callers benefit from them.' },
  ],
  bestPractices: [
    'Remember PECS.',
    'Use wildcards in parameters of public methods.',
    'Use a type parameter if types are connected.',
    'Use `? super T` for `Comparator`, `Predicate` and `Consumer`.',
    'Test signatures with subtypes.',
  ],
  interview: [
    { level: 'beginner', question: 'What does List<?> mean?', answer: 'A list with an unknown element type. You can pass any list, read elements as `Object` and query the size, but add nothing except `null`.' },
    { level: 'beginner', question: 'What is the difference between ? extends Number and ? super Integer?', answer: '`? extends Number` permits lists of `Number` and subtypes, from which you can read as `Number`. `? super Integer` permits lists of `Integer` and its parent types, to which you can add `Integer`.' },
    { level: 'intermediate', question: 'Why can nothing be added to a List<? extends Number>?', answer: 'The actual list could be a `List<Double>`. If adding an `Integer` were permitted, it would contain a wrong type. Since the compiler does not know the exact type, it forbids it completely.' },
    { level: 'intermediate', question: 'What does PECS mean?', answer: 'Producer extends, consumer super. If a parameter delivers values, use `? extends T`. If it receives values, use `? super T`. If it does both, use the exact type. Example: `copy(List<? super T> target, List<? extends T> source)`.' },
    { level: 'advanced', question: 'What are covariance, contravariance and invariance, and how does Java express them?', answer: 'Covariant: the relationship of the types carries over, as with arrays, where `Integer[]` is a `Number[]`. Contravariant: it is reversed, so something that can process any `Number` can also process an `Integer`. Invariant: no relationship, as with `List<Integer>` and `List<Number>`. Java determines variance at the place of use with wildcards: `? extends` makes it covariant, `? super` contravariant. Languages such as Kotlin and C# can also state it in the declaration (`out`, `in`). Covariance of arrays is unsafe and leads to an `ArrayStoreException` at run time, which is why generics were designed differently.' },
    { level: 'scenario', question: 'You write void sortByName(List<Person> list, Comparator<Person> c), and a colleague cannot pass their Comparator<Named>. How do you solve it?', answer: 'A comparator for `Named` can compare any person, since `Person` implements `Named`. The comparator receives persons, so it is a consumer: `Comparator<? super Person>`. Then both fit. I check the list as well: it is read and written when sorting, so it remains `List<Person>`, or generically `<T extends Named> void sortByName(List<T> list, Comparator<? super T> c)`. Callers so far are not affected.' },
    { level: 'production', question: 'You are reviewing a public library whose methods return Map<? extends Key, List<? super Value>>. Users complain about casts. How do you proceed?', answer: 'Wildcards in return types force all callers to work with unknown types: they can hardly store the result, pass it on or add to it. I ask what the method really creates, probably a `Map<Key, List<Value>>`, and would return this. Changing the return type from a wildcard to a concrete type is usually source compatible for callers, as the concrete type fits their variables, and after erasure, the signature remains `Map`. I check it by compiling real user projects. For overridable methods, caution is necessary, since implementations must adapt. I then check the parameters: there, wildcards are useful. I add examples that compile as tests, so that the usability of the interface is checked as well.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sum and maximum', task: 'Write methods with wildcards that work for `List<Integer>` and `List<BigDecimal>`.', expected: 'Neither needs a cast at the caller.' },
    { level: 'intermediate', title: 'PECS', task: 'Determine the best wildcard for the parameters of six methods.', expected: 'You justify each with "delivers" or "receives".' },
    { level: 'advanced', title: 'Own copy', task: 'Write `moveMatching(source, target, condition)` with the most flexible types.', expected: 'A `Predicate<Object>` and a `List<Object>` as the target are possible.' },
  ],
  quiz: [
    { question: 'What can you read from a List<? super Integer>?', options: ['Integer', 'Number', 'Object', 'Nothing'], answer: 2, explanation: 'The parent type is unknown.' },
    { question: 'Which parameter fits a method that only reads numbers?', options: ['List<Number>', 'List<? extends Number>', 'List<? super Number>', 'List<Object>'], answer: 1, explanation: 'The list is a producer.' },
    { question: 'What does PECS stand for?', options: ['Producer extends, consumer super', 'Parent extends, child super', 'Private, extends, class, static', 'Print, equals, compare, sort'], answer: 0, explanation: 'The rule for choosing the wildcard.' },
  ],
  diagrams: [],
};
