import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'optional',
  title: 'Optional',
  level: 'intermediate',
  minutes: 15,
  summary: 'A value that may be missing as a type: creating, converting, replacing, and the typical misuses.',

  definition: [
    '`Optional<T>` is a container that contains a value or is empty. As a return type, it says: "There may be no result."',
  ],
  why: [
    '`null` does not show in the signature that a value may be missing. With `Optional`, the caller has to deal with it.',
  ],
  internals: [
    'Creating: `Optional.of(x)` (never `null`), `Optional.ofNullable(x)`, `Optional.empty()`.',
    'Reading: `orElse(x)`, `orElseGet(supplier)`, `orElseThrow()`, `ifPresent`, `ifPresentOrElse`.',
    'Converting: `map`, `flatMap` (if the function itself returns an `Optional`), `filter`, `or`, `stream`.',
    '`orElse` always calculates its argument, `orElseGet` only when necessary.',
    '`get()` without a check throws a `NoSuchElementException`. Prefer `orElseThrow()`.',
    'Not intended for: fields, method parameters, collections (return an empty one) and serialisation.',
    'For primitives: `OptionalInt`, `OptionalLong`, `OptionalDouble`.',
  ],
  syntax: [
    {
      title: 'Use',
      level: 'intermediate',
      language: 'java',
      code: `Optional<User> user = repository.findById(7);
String name = user.map(User::name).orElse("guest");
User must = user.orElseThrow(() -> new NotFoundException(7));
user.ifPresentOrElse(u -> show(u), () -> showMissing());`,
    },
  ],
  examples: [
    {
      title: 'Present or not',
      level: 'beginner',
      language: 'java',
      filename: 'OptionalBasics.java',
      code: `import java.util.*;

public class OptionalBasics {
    static final Map<Integer, String> USERS = Map.of(1, "Asha");
    static Optional<String> find(int id) { return Optional.ofNullable(USERS.get(id)); }

    public static void main(String[] args) {
        for (int id : new int[] {1, 2}) {
            Optional<String> user = find(id);
            System.out.println(user + " " + user.isPresent() + " " + user.orElse("guest") + " " + user.map(String::length).orElse(0));
            user.ifPresentOrElse(n -> System.out.println("hello " + n), () -> System.out.println("unknown"));
        }
        try { find(2).orElseThrow(); } catch (NoSuchElementException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `Optional[Asha] true Asha 4
hello Asha
Optional.empty false guest 0
unknown
No value present`,
      runnable: true,
      steps: [
        '`map` is executed only if there is a value. Otherwise the `Optional` remains empty.',
        'No `if (x != null)` is necessary.',
      ],
    },
    {
      title: 'Chains instead of null checks',
      level: 'intermediate',
      language: 'java',
      filename: 'OptionalChain.java',
      code: `import java.util.*;

public class OptionalChain {
    record Address(String city) {}
    record Company(String name, Address address) { Optional<Address> addressIfKnown() { return Optional.ofNullable(address); } }
    record User(String name, Company company) { Optional<Company> companyIfAny() { return Optional.ofNullable(company); } }

    static String city(User user) {
        return Optional.ofNullable(user)
            .flatMap(User::companyIfAny)
            .flatMap(Company::addressIfKnown)
            .map(Address::city)
            .filter(c -> !c.isBlank())
            .map(String::toUpperCase)
            .orElse("unknown");
    }

    static Optional<String> setting(String source, String key) { return source.equals("file") && key.equals("port") ? Optional.of("8080") : Optional.empty(); }

    public static void main(String[] args) {
        System.out.println(city(new User("A", new Company("X", new Address("Pune")))));
        System.out.println(city(new User("B", new Company("Y", null))) + " " + city(new User("C", null)) + " " + city(null));
        System.out.println(setting("env", "port").or(() -> setting("file", "port")).orElse("80"));
        List<Optional<Integer>> results = List.of(Optional.of(1), Optional.empty(), Optional.of(3));
        System.out.println(results.stream().flatMap(Optional::stream).toList());
    }
}`,
      output: `PUNE
unknown unknown unknown
8080
[1, 3]`,
      runnable: true,
      steps: [
        '`flatMap` is necessary if the method itself returns an `Optional`. With `map`, it would be an `Optional<Optional<...>>`.',
        '`or` tries one source after the other.',
        '`flatMap(Optional::stream)` removes empty ones from a list.',
      ],
    },
    {
      title: 'Misuses',
      level: 'advanced',
      language: 'java',
      filename: 'OptionalMisuse.java',
      code: `import java.util.*;

public class OptionalMisuse {
    static int created = 0;
    static String expensive() { created++; return "default"; }

    // Bad: a null check in a new form
    static String bad(Optional<String> name) { if (name.isPresent()) return name.get(); else return "guest"; }

    // Good: overloading instead of an Optional parameter
    static String greet() { return greet("guest"); }
    static String greet(String name) { return "Hello " + name; }

    // Good: the field may be null, the getter says so
    static class Account {
        private String nickname;
        Optional<String> nickname() { return Optional.ofNullable(nickname); }
    }

    static List<String> orders(int user) { return user == 1 ? List.of("pen") : List.of(); }       // empty list, not Optional<List>

    public static void main(String[] args) {
        Optional<String> present = Optional.of("value");
        present.orElse(expensive());
        present.orElseGet(OptionalMisuse::expensive);
        System.out.println("created " + created + " times although a value is present");

        System.out.println(bad(Optional.empty()) + " " + Optional.<String>empty().orElse("guest"));
        System.out.println(greet() + " " + new Account().nickname().isEmpty() + " " + orders(2));
        try { Optional.of(null); } catch (NullPointerException e) { System.out.println("of(null) is not permitted"); }
        Optional<String> broken = null;                                   // the worst variant
        try { broken.isPresent(); } catch (NullPointerException e) { System.out.println("an Optional must never be null"); }
        System.out.println(Optional.of("a").map(x -> (String) null).isPresent() + " " + (Optional.of("a").equals(Optional.of("a"))));
    }
}`,
      output: `created 1 times although a value is present
guest guest
Hello guest true []
of(null) is not permitted
an Optional must never be null
false true`,
      runnable: true,
      steps: [
        '`orElse(expensive())` was executed although the value was not needed.',
        '`isPresent` with `get` gains nothing over `null`. Use `orElse`, `map` or `ifPresent`.',
        'An empty list already says "nothing there".',
        'If the function in `map` returns `null`, the result is empty.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Optional.ofNullable(x)', note: 'Empty if `x` is `null`.' },
    { code: '.map(f) / .flatMap(f)', note: 'Convert if present.' },
    { code: '.orElseGet(() -> ...)', note: 'Replacement only when necessary.' },
    { code: '.orElseThrow(...)', note: 'Value or exception.' },
  ],
  realWorld: [
    '`findById` in Spring Data.',
    '`findFirst`, `max` and `reduce` of streams.',
    'Reading settings with several sources.',
  ],
  mistakes: [
    { mistake: '`optional.get()` without a check.', fix: 'Exception. Use `orElseThrow` or `orElse`.' },
    { mistake: '`Optional` as a parameter.', fix: 'Callers must wrap. Overload or split the method.' },
    { mistake: '`Optional` as a field in entities.', fix: 'Not serialisable, not provided for. Only in the getter.' },
    { mistake: '`Optional<List<T>>`.', fix: 'Empty list.' },
  ],
  bestPractices: [
    'Only as a return type if absence is normal.',
    'Never return `null` instead of an `Optional`.',
    'Prefer chains to `isPresent`.',
    'Use `orElseGet` for expensive replacements.',
    'Throw exceptions with context when a value must exist.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Optional for?', answer: 'As a return type that shows that a value may be missing. The caller must deal with both cases, for example with `orElse` or `ifPresent`. This prevents many `NullPointerException`s.' },
    { level: 'beginner', question: 'How do you create an Optional?', answer: '`Optional.of(value)` if the value is certainly not `null`, `Optional.ofNullable(value)` if it could be, and `Optional.empty()` for an empty one.' },
    { level: 'intermediate', question: 'What is the difference between orElse and orElseGet?', answer: 'With `orElse(x)`, the replacement value is always calculated, even if it is not needed. With `orElseGet(() -> x)`, only if the `Optional` is empty. For expensive calculations or side effects, use `orElseGet`.' },
    { level: 'intermediate', question: 'What is the difference between map and flatMap with Optional?', answer: '`map` wraps the result of the function in an `Optional`. If the function itself returns one, a nested `Optional<Optional<T>>` would arise. `flatMap` takes over the returned one directly.' },
    { level: 'advanced', question: 'Why should Optional not be used for fields and parameters?', answer: 'It was designed as a return type. As a field, it needs an additional object per value, is not serialisable and is not supported by many frameworks, such as JPA. As a parameter, it forces callers to wrap their values and allows three states: present, empty and `null`. For optional parameters, overloading or a parameter object is clearer. For fields, the field may be `null` internally, with a getter returning an `Optional`. In records, the same applies; some teams deliberately allow it for components, which should be agreed.' },
    { level: 'scenario', question: 'In a code review, you see if (user.isPresent()) { return user.get().name(); } else { return null; }. What do you suggest?', answer: '`return user.map(User::name)` with the return type `Optional<String>`, so that the absence remains visible to the caller. Returning `null` throws away the advantage. If there is a sensible default, `map(User::name).orElse("guest")`. If the user must exist, `orElseThrow(() -> new NotFoundException(id))`. I also look at who calls the method, since they probably check for `null` there, which can be removed.' },
    { level: 'production', question: 'After converting an application to Optional, the number of NullPointerExceptions fell, but NoSuchElementException: No value present occurs frequently in production. What happened, and what do you do?', answer: '`get()` or `orElseThrow()` without context was used wherever `null` had been used carelessly before. The exception only has a different name and says neither which value nor which id is missing. I list the places from the logs and decide for each: is absence normal? Then a real handling for the user, for example status 404. Must the value exist? Then `orElseThrow` with a specific exception and the id, and the cause in the data must be investigated. I forbid `Optional.get()` with a rule of static analysis. In the review, I ask for each `Optional` what should happen when it is empty. The type only reminds you of the question; it does not answer it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Chain', task: 'Read a nested value from a configuration with three possible sources.', expected: 'No `if` and no `get` are needed.' },
    { level: 'intermediate', title: 'Cleaning up', task: 'Replace `null` returns in a class by `Optional`, where sensible.', expected: 'Collections return empty ones.' },
    { level: 'advanced', title: 'Own Maybe', task: 'Write a small sealed type `Maybe<T>` with `map`, `flatMap` and `orElse`.', expected: 'It passes the same tests as `Optional`.' },
  ],
  quiz: [
    { question: 'What does Optional.of(null) do?', options: ['It creates an empty one', 'It throws a NullPointerException', 'It returns null', 'It does not compile'], answer: 1, explanation: '`Optional.of` requires a non-null value and throws a NullPointerException; use `ofNullable` for values that may be null.' },
    { question: 'What do you return if a list has no results?', options: ['null', 'Optional.empty()', 'An empty list', 'An exception'], answer: 2, explanation: 'It already expresses "nothing".' },
    { question: 'When is the supplier in orElseGet executed?', options: ['Always', 'Only if the Optional is empty', 'Never', 'Twice'], answer: 1, explanation: 'With `orElse`, the value is always calculated.' },
  ],
  diagrams: [],
};
