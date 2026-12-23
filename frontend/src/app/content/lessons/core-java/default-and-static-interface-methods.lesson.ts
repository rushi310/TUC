import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'default-and-static-interface-methods',
  title: 'Default and Static Interface Methods',
  level: 'intermediate',
  minutes: 15,
  summary: 'Interfaces with finished methods: extending without breaking, resolving conflicts, static factories and private helpers.',

  definition: [
    'A `default` method in an interface has a body and is inherited by all implementing classes, which may override it.',
    'A `static` method belongs to the interface itself and is called with its name.',
  ],
  why: [
    'Before Java 8, a new method in an interface broke all implementations. With defaults, `List.sort` and `stream()` could be added.',
  ],
  internals: [
    'Priority 1: a method of the class or its parent class always wins over a default.',
    'Priority 2: the default of the more specific interface wins.',
    'Otherwise the class must resolve the conflict by overriding: `A.super.method()`.',
    'Static interface methods are not inherited. `MyClass.of()` does not work if `of` is in the interface.',
    '`private` methods (since Java 9) avoid repetition between defaults.',
    'Defaults have no access to fields, only to other methods of the interface.',
    'No default can define `equals`, `hashCode` or `toString`.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'intermediate',
      language: 'java',
      code: `interface Temperature {
    double celsius();                                                   // abstract
    default double fahrenheit() { return celsius() * 9 / 5 + 32; }      // finished
    static Temperature of(double c) { return () -> c; }                 // factory
    private String format(double v) { return v + "°"; }                 // only internal
}
Temperature.of(20).fahrenheit();       // 68.0`,
    },
  ],
  examples: [
    {
      title: 'Finished methods for all',
      level: 'beginner',
      language: 'java',
      filename: 'DefaultBasics.java',
      code: `public class DefaultBasics {
    interface Greeter {
        String name();
        default String greet() { return "Hello " + name(); }
        static Greeter named(String name) { return () -> name; }
    }
    static class Person implements Greeter { public String name() { return "Asha"; } }
    static class Robot implements Greeter {
        public String name() { return "R2"; }
        @Override public String greet() { return "BEEP " + name(); }
    }

    public static void main(String[] args) {
        System.out.println(new Person().greet());
        System.out.println(new Robot().greet());
        System.out.println(Greeter.named("Ben").greet());
        // Person.named("x");      error: static interface methods are not inherited
    }
}`,
      output: `Hello Asha
BEEP R2
Hello Ben`,
      runnable: true,
      steps: [
        '`Person` has to provide only the name and receives `greet`.',
        '`Robot` overrides the default like any method.',
      ],
    },
    {
      title: 'The diamond and its rules',
      level: 'intermediate',
      language: 'java',
      filename: 'Diamond.java',
      code: `public class Diamond {
    interface Device { default String status() { return "device"; } }
    interface Phone extends Device { @Override default String status() { return "phone"; } }
    interface Camera extends Device { @Override default String status() { return "camera"; } }
    interface Simple extends Device {}

    static class OnlyPhone implements Phone, Simple {}                         // Phone is more specific than Device
    static class Smartphone implements Phone, Camera {                          // conflict: must decide
        @Override public String status() { return Phone.super.status() + " with " + Camera.super.status(); }
    }
    static class Base { public String status() { return "base class"; } }
    static class Special extends Base implements Phone {}                        // the class wins

    public static void main(String[] args) {
        System.out.println(new OnlyPhone().status());
        System.out.println(new Smartphone().status());
        System.out.println(new Special().status());
    }
}`,
      output: `phone
phone with camera
base class`,
      runnable: true,
      steps: [
        'Without its own method, `Smartphone` would report: "types Phone and Camera are incompatible; class inherits unrelated defaults".',
        '`X.super.method()` works only for directly implemented interfaces.',
        'The rule "class wins" ensures that new defaults do not change existing classes.',
      ],
    },
    {
      title: 'Evolving an interface',
      level: 'advanced',
      language: 'java',
      filename: 'Evolving.java',
      code: `import java.util.*;

public class Evolving {
    interface Storage {                                                     // version 1 had only get and put
        Optional<String> get(String key);
        void put(String key, String value);

        default Map<String, String> getAll(Collection<String> keys) {        // version 2: correct for everyone, perhaps slow
            Map<String, String> result = new LinkedHashMap<>();
            for (String key : keys) get(key).ifPresent(v -> result.put(key, v));
            return result;
        }
        default String require(String key) { return get(key).orElseThrow(() -> missing(key)); }
        default int number(String key) { return Integer.parseInt(require(key)); }
        private NoSuchElementException missing(String key) { return new NoSuchElementException("no value for " + key); }
        static Storage inMemory() {
            Map<String, String> map = new HashMap<>();
            return new Storage() {
                public Optional<String> get(String key) { return Optional.ofNullable(map.get(key)); }
                public void put(String key, String value) { map.put(key, value); }
            };
        }
    }

    static class Remote implements Storage {                                  // can do it better and overrides
        int requests; private final Map<String, String> data = new HashMap<>(Map.of("a", "1", "b", "2"));
        public Optional<String> get(String key) { requests++; return Optional.ofNullable(data.get(key)); }
        public void put(String key, String value) { requests++; data.put(key, value); }
        @Override public Map<String, String> getAll(Collection<String> keys) { requests++; Map<String, String> r = new TreeMap<>(data); r.keySet().retainAll(keys); return r; }
    }

    public static void main(String[] args) {
        Storage memory = Storage.inMemory();
        memory.put("port", "8080");
        System.out.println(memory.number("port") + " " + memory.getAll(List.of("port", "host")));
        try { memory.require("host"); } catch (NoSuchElementException e) { System.out.println(e.getMessage()); }
        Remote remote = new Remote();
        System.out.println(remote.getAll(List.of("a", "b", "c")) + " requests " + remote.requests);
    }
}`,
      output: `8080 {port=8080}
no value for host
{a=1, b=2} requests 1`,
      runnable: true,
      steps: [
        'The default is built only on existing methods and therefore works for every implementation, including unknown ones.',
        '`Remote` replaces it with a variant with one request instead of three.',
        'The factory hides the implementing class completely.',
      ],
    },
  ],
  lineByLine: [
    { code: 'default void x() { ... }', note: 'Finished, overridable.' },
    { code: 'static X of(...)', note: 'Factory of the interface.' },
    { code: 'A.super.x()', note: 'Chooses the default of A.' },
    { code: 'private helper()', note: 'Common code for defaults.' },
  ],
  realWorld: [
    '`Iterable.forEach`, `Map.getOrDefault`, `Comparator.thenComparing`.',
    '`List.of`, `Comparator.comparing` as static factories.',
    'Extending published interfaces.',
  ],
  mistakes: [
    { mistake: 'Using defaults as multiple inheritance of behaviour.', fix: 'Becomes confusing. Use composition.' },
    { mistake: 'A default that throws `UnsupportedOperationException`.', fix: 'Appears only at run time. Find a correct default or a separate interface.' },
    { mistake: '`new MyList().of()`.', fix: 'Static interface methods are called only with the interface name.' },
    { mistake: 'Defining `toString` as a default.', fix: 'Not permitted, as classes always inherit it from `Object`.' },
  ],
  bestPractices: [
    'Build defaults only on abstract methods of the same interface.',
    'Describe what the default does, so that others can override it.',
    'Avoid name conflicts with unusual names.',
    'Keep defaults short.',
    'Test them with a minimal implementation.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a default method?', answer: 'A method with a body in an interface. Classes that implement the interface inherit it and can override it. Thus interfaces can be extended without existing implementations having to change.' },
    { level: 'beginner', question: 'What is a static method in an interface?', answer: 'A method that belongs to the interface itself and is called with its name, such as `List.of(...)`. It is not inherited by implementing classes and is often used as a factory.' },
    { level: 'intermediate', question: 'What happens if two interfaces have the same default method?', answer: 'If neither is more specific, the class must override the method, otherwise it does not compile. Within it, you can choose one with `InterfaceName.super.method()`.' },
    { level: 'intermediate', question: 'Which rules decide which implementation applies?', answer: 'First: a method in the class or an inherited class takes precedence over every default. Second: among interfaces, the most specific one wins, that is the one that extends the other. Third: otherwise the class must decide explicitly.' },
    { level: 'advanced', question: 'Why can an interface not provide a default for equals, hashCode or toString?', answer: 'Every class inherits these methods from `Object`, and by the rule "class wins", the default would never be used. In addition, `equals` usually depends on state that an interface does not know, and several interfaces with different definitions would be in conflict. Whoever wants to offer a common implementation uses an abstract class or a static helper method such as `AbstractList`. The contract itself can be described in the interface, as `List.equals` does.' },
    { level: 'scenario', question: 'After updating a library, your class no longer compiles: "class X inherits unrelated defaults for close() from A and B". What do you do?', answer: 'Both interfaces now have a default with the same name. I look at what both mean. If both must take effect, I override `close()` and call `A.super.close()` and `B.super.close()`, taking care that the second is executed even if the first fails. If only one is right, I call this one. Then I write a test. Older compiled code would fail with an `IncompatibleClassChangeError` at run time, therefore I recompile everything. I report it to the library if the name is unfortunate.' },
    { level: 'production', question: 'Your team wants to put logging, caching and permissions as default methods in interfaces that services "mix in". How do you assess this?', answer: 'Defaults have no state, so a cache would need static maps or abstract methods for its data, which shows that the tool does not fit. Every service would publicly offer methods such as `log` and `checkPermission`, although they are not part of its contract. Conflicts between names are foreseeable, and the order of the effects is not controllable. I recommend composition: a logger as a field, caching as a wrapper class or with `@Cacheable`, permissions in a layer before the service or with annotations. Defaults are right for convenience methods that can be calculated from the contract itself. I show both variants with one service and let the team compare readability and testability.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Convenience', task: 'Extend an interface `Stack<T>` with `push`, `pop`, `isEmpty` by three sensible defaults.', expected: 'They work for two implementations.' },
    { level: 'intermediate', title: 'Conflict', task: 'Build a diamond and resolve it in two ways.', expected: 'You explain the three rules with the output.' },
    { level: 'advanced', title: 'Evolution', task: 'Add a method to an interface with three implementations, without changing them.', expected: 'One implementation later overrides it with a faster version.' },
  ],
  quiz: [
    { question: 'What wins when a method is in the parent class and as a default in an interface?', options: ['The default', 'The parent class', 'It does not compile', 'The last one mentioned'], answer: 1, explanation: 'The "class wins" rule: a method inherited from a superclass takes precedence over an interface default method.' },
    { question: 'How do you call a static interface method?', options: ['Through an object', 'Through the class', 'With the name of the interface', 'With super'], answer: 2, explanation: 'Static interface methods are not inherited by implementing classes, so you call them through the interface name.' },
    { question: 'What are private interface methods for?', options: ['For callers', 'To share code between default methods', 'For fields', 'For constructors'], answer: 1, explanation: 'Since Java 9, private interface methods let several default methods share helper code without exposing it.' },
  ],
  diagrams: [],
};
