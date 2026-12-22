import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'upcasting-and-downcasting',
  title: 'Upcasting and Downcasting',
  level: 'intermediate',
  minutes: 15,
  summary: 'Switching between parent and child type: automatic upcasting, explicit downcasting, ClassCastException, and instanceof with patterns.',

  definition: [
    'Upcasting: an object of the child type is treated as the parent type. This happens automatically and is always safe.',
    'Downcasting: from the parent type back to the child type. It must be written and can fail.',
  ],
  why: [
    'Lists and methods work with general types. Sometimes the special type is needed again.',
  ],
  internals: [
    'The cast never changes the object, only the view of it.',
    'Through the parent type, only its members are visible. Overridden methods still run in the version of the child.',
    'A wrong downcast leads to a `ClassCastException` at run time.',
    '`x instanceof Dog d` checks and creates the variable `d` at the same time (since Java 16). `null` is never an instance.',
    'The variable is valid wherever the check is certainly true, also after `if (!(x instanceof Dog d)) return;`.',
    'Casts between types without a relationship do not compile.',
    'A lot of downcasting points to a missing method in the common type.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'intermediate',
      language: 'java',
      code: `Animal a = new Dog();                 // upcast, automatic
Dog d = (Dog) a;                      // downcast, explicit
if (a instanceof Dog dog) dog.fetch();
if (!(a instanceof Dog other)) return;
other.fetch();                        // valid here`,
    },
  ],
  examples: [
    {
      title: 'What the type shows',
      level: 'beginner',
      language: 'java',
      filename: 'Views.java',
      code: `public class Views {
    static class Animal { String sound() { return "..."; } }
    static class Dog extends Animal {
        @Override String sound() { return "Woof"; }
        String fetch() { return "fetches the ball"; }
    }

    public static void main(String[] args) {
        Dog dog = new Dog();
        Animal animal = dog;                          // upcast
        System.out.println(animal == dog);            // same object
        System.out.println(animal.sound());           // version of the dog
        // animal.fetch();                            error: cannot find symbol
        System.out.println(((Dog) animal).fetch());   // downcast
    }
}`,
      output: `true
Woof
fetches the ball`,
      runnable: true,
      steps: [
        '`animal` and `dog` are two views of one object.',
        'The compiler looks only at the declared type. Therefore `animal.fetch()` is not possible.',
      ],
    },
    {
      title: 'Failing and checking',
      level: 'intermediate',
      language: 'java',
      filename: 'SafeCast.java',
      code: `import java.util.List;

public class SafeCast {
    static class Animal {}
    static class Dog extends Animal { String fetch() { return "fetches"; } }
    static class Cat extends Animal { String scratch() { return "scratches"; } }

    static String play(Animal animal) {
        if (animal instanceof Dog dog) return dog.fetch();
        if (animal instanceof Cat cat) return cat.scratch();
        return "nothing";
    }

    public static void main(String[] args) {
        Animal animal = new Cat();
        try {
            Dog dog = (Dog) animal;
            System.out.println(dog.fetch());
        } catch (ClassCastException e) {
            System.out.println("a cat is not a dog");
        }
        for (Animal a : List.of(new Dog(), new Cat(), new Animal())) System.out.println(play(a));
        System.out.println(play(null));
    }
}`,
      output: `a cat is not a dog
fetches
scratches
nothing
nothing`,
      runnable: true,
      steps: [
        'The wrong cast compiles, as an `Animal` could be a `Dog`. Only at run time is it clear that it is not.',
        '`instanceof` with a variable makes the separate cast superfluous.',
        'For `null`, `instanceof` delivers `false`, therefore no exception.',
      ],
    },
    {
      title: 'Patterns instead of casts',
      level: 'advanced',
      language: 'java',
      filename: 'Patterns.java',
      code: `import java.util.List;

public class Patterns {
    sealed interface Event permits Login, Purchase, Logout {}
    record Login(String user) implements Event {}
    record Purchase(String user, int cents) implements Event {}
    record Logout(String user) implements Event {}

    static String describe(Event event) {
        return switch (event) {                                         // complete: no default needed
            case Login(var user) -> user + " signed in";
            case Purchase(var user, int cents) when cents >= 10_000 -> user + " made a large purchase";
            case Purchase p -> p.user() + " bought for " + p.cents();
            case Logout(var user) -> user + " signed out";
        };
    }

    static int total(List<? extends Event> events) {
        int sum = 0;
        for (Event e : events) {
            if (!(e instanceof Purchase p)) continue;
            sum += p.cents();                                           // p is valid after the check
        }
        return sum;
    }

    public static void main(String[] args) {
        List<Event> events = List.of(new Login("asha"), new Purchase("asha", 500), new Purchase("asha", 12_000), new Logout("asha"));
        events.forEach(e -> System.out.println(describe(e)));
        System.out.println(total(events));
        Object o = "5";
        System.out.println(o instanceof Integer i && i > 3);            // i only if the left side is true
    }
}`,
      output: `asha signed in
asha bought for 500
asha made a large purchase
asha signed out
12500
false`,
      runnable: true,
      steps: [
        'With a sealed type, distinguishing by type is a clean solution: the compiler knows all variants and reports missing ones.',
        'Record patterns take out the components immediately.',
        'The special case with `when` comes before the general one.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Animal a = new Dog();', note: 'Upcast.' },
    { code: '(Dog) a', note: 'Downcast, can fail.' },
    { code: 'a instanceof Dog d', note: 'Check and variable in one.' },
    { code: 'case Purchase(var user, int cents)', note: 'Takes apart a record.' },
  ],
  realWorld: [
    'Processing messages and events of different kinds.',
    'Method `equals(Object other)`.',
    'Older code without generics, with casts for every element.',
  ],
  mistakes: [
    { mistake: 'Casting without checking.', fix: '`ClassCastException`. Use `instanceof` with a pattern.' },
    { mistake: 'Believing that a cast converts the object.', fix: 'Only the view changes. For converting, there are methods.' },
    { mistake: 'Chains of `instanceof` in many classes.', fix: 'A common method or a sealed type is missing.' },
    { mistake: 'Raw types such as `List` without `<...>`.', fix: 'Casts become necessary and errors appear later.' },
  ],
  bestPractices: [
    'Declare parameters with the most general type that is sufficient.',
    'Avoid downcasts by better interfaces.',
    'Use pattern matching.',
    'Keep the place of a necessary cast small and commented.',
    'Use generics.',
  ],
  interview: [
    { level: 'beginner', question: 'What is upcasting?', answer: 'The assignment of an object of the subclass to a variable of the parent type, for example `Animal a = new Dog()`. It happens automatically and is always safe, since every dog is an animal.' },
    { level: 'beginner', question: 'What is downcasting, and what can happen?', answer: 'Converting from the parent type to the child type with `(Dog) animal`. If the object is not a dog, a `ClassCastException` is thrown. Therefore check with `instanceof` first.' },
    { level: 'intermediate', question: 'What happens to overridden methods after an upcast?', answer: 'The version of the actual object is still executed. The cast changes only which members the compiler permits, not the behaviour.' },
    { level: 'intermediate', question: 'What is the advantage of pattern matching with instanceof?', answer: 'Checking and converting are one step: `if (o instanceof Dog d) d.fetch();`. There is no separate cast that could deviate from the check. The variable is valid only where the check is certainly true.' },
    { level: 'advanced', question: 'When is distinguishing by type with switch good, and when is it a sign of bad design?', answer: 'Good with a fixed set of data types, for example the results of an operation or nodes of a syntax tree, to which new operations are often added. Then each operation is in one place, and with sealed types, the compiler checks completeness. Bad if new types are added frequently, especially by others: then each `switch` must be changed, and a method in the common type is better. The question is therefore: do types or operations grow? This is known as the expression problem. A warning sign is `instanceof` with an open hierarchy and a silent `else`.' },
    { level: 'scenario', question: 'You read "ClassCastException: class java.util.LinkedHashMap cannot be cast to class Customer" when evaluating JSON. What is the cause?', answer: 'The JSON library did not know the target type and created maps, for example with `List<Customer> list = mapper.readValue(json, List.class)`. Because of type erasure, the assignment compiles only with a warning, and the cast fails later when accessing an element. State the full type: `new TypeReference<List<Customer>>() {}` with Jackson. Take the compiler\'s warning "unchecked" seriously. A test that accesses an element would have shown it.' },
    { level: 'production', question: 'In a plugin system, "com.x.Plugin cannot be cast to com.x.Plugin" appears. How is this possible?', answer: 'A class is identified by its name and its class loader. Apparently, the interface `Plugin` was loaded twice: once by the application and once by the loader of the plugin, because the plugin contains a copy of the interface in its JAR. The message since Java 11 also names the loaders. Solution: the interface must be only in a shared loader, and in the plugin, it is marked as `provided` so that it is not packed. The plugin loader asks its parent first. Check all plugins for packed API classes in the build. The same problem occurs in application servers if a library is both in the server and in the application.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Trying it out', task: 'Create a hierarchy with three types and provoke a `ClassCastException`.', expected: 'You correct it with a pattern.' },
    { level: 'intermediate', title: 'equals', task: 'Write `equals` for a class with a pattern in one line.', expected: 'It is right for `null`, other types and equal content.' },
    { level: 'advanced', title: 'Without instanceof', task: 'Convert a method with four `instanceof` branches once to polymorphism and once to a sealed type.', expected: 'You name an advantage of each.' },
  ],
  quiz: [
    { question: 'Which cast happens automatically?', options: ['Parent to child', 'Child to parent', 'String to int', 'Integer to String'], answer: 1, explanation: 'Upcasting is always safe.' },
    { question: 'What does null instanceof Dog deliver?', options: ['true', 'false', 'An exception', 'null'], answer: 1, explanation: '`null` is an instance of nothing.' },
    { question: 'What does a cast change in the object?', options: ['Its class', 'Its fields', 'Nothing', 'Its address'], answer: 2, explanation: 'Only the type of the view changes.' },
  ],
  diagrams: [],
};
