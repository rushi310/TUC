import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'composition-vs-inheritance',
  title: 'Composition vs Inheritance',
  level: 'intermediate',
  minutes: 20,
  summary: 'Connecting objects: association, aggregation and composition, and why "has a" is usually more flexible than "is a".',

  definition: [
    'Composition: an object consists of others and uses their abilities. Inheritance: a class is a special form of another.',
    'Association: objects know each other. Aggregation: a whole with parts that can exist by themselves. Composition in the narrower sense: parts belong firmly to the whole and end with it.',
  ],
  why: [
    'Inheritance binds firmly and forever. With composition, parts can be exchanged, combined and tested individually.',
  ],
  internals: [
    'Association: a doctor knows patients. Aggregation: a team has players, who remain when the team is dissolved. Composition: an order has items that make no sense without it.',
    'In code, all three are fields. The difference is who creates the part and who is responsible for it.',
    'Delegation: the object passes a call on to its part.',
    '"Favour composition over inheritance": inheritance only with a true "is a" and if the parent is designed for it.',
    'With inheritance, the number of classes multiplies with combinations. With composition, it adds up.',
    'Records and interfaces with lambdas make composition short.',
  ],
  syntax: [
    {
      title: 'Three relationships',
      level: 'intermediate',
      language: 'java',
      code: `class Doctor { private final List<Patient> patients = new ArrayList<>(); }      // association: both exist independently

class Team {                                                                     // aggregation: players come from outside
    private final List<Player> players;
    Team(List<Player> players) { this.players = List.copyOf(players); }
}

class Order {                                                                    // composition: items are created inside
    private final List<Item> items = new ArrayList<>();
    void add(String name, int cents) { items.add(new Item(name, cents)); }
}`,
    },
  ],
  examples: [
    {
      title: 'A car has an engine',
      level: 'beginner',
      language: 'java',
      filename: 'Car.java',
      code: `public class Car {
    interface Engine { String start(); }
    static class Petrol implements Engine { public String start() { return "engine roars"; } }
    static class Electric implements Engine { public String start() { return "engine hums"; } }

    private Engine engine;                                  // has an engine
    Car(Engine engine) { this.engine = engine; }
    void replaceEngine(Engine engine) { this.engine = engine; }
    String start() { return engine.start() + ", car is ready"; }      // delegation

    public static void main(String[] args) {
        Car car = new Car(new Petrol());
        System.out.println(car.start());
        car.replaceEngine(new Electric());
        System.out.println(car.start());
    }
}`,
      output: `engine roars, car is ready
engine hums, car is ready`,
      runnable: true,
      steps: [
        'With `class Car extends Petrol`, the car would be an engine, and exchanging it would not be possible.',
        'The part can be changed while the program is running.',
      ],
    },
    {
      title: 'Too many classes through inheritance',
      level: 'intermediate',
      language: 'java',
      filename: 'CoffeeShop.java',
      code: `import java.util.List;

public class CoffeeShop {
    // With inheritance: CoffeeWithMilk, CoffeeWithSugar, CoffeeWithMilkAndSugar, TeaWithMilk, ...
    // 3 drinks and 4 extras that can be combined would be 3 * 16 = 48 classes

    record Extra(String name, int cents) {}
    record Drink(String name, int cents, List<Extra> extras) {
        Drink { extras = List.copyOf(extras); }
        Drink(String name, int cents) { this(name, cents, List.of()); }
        Drink with(Extra extra) {
            var all = new java.util.ArrayList<>(extras);
            all.add(extra);
            return new Drink(name, cents, all);
        }
        int price() { int sum = cents; for (Extra e : extras) sum += e.cents(); return sum; }
        String label() { StringBuilder s = new StringBuilder(name); for (Extra e : extras) s.append(" + ").append(e.name()); return s.toString(); }
    }

    public static void main(String[] args) {
        Extra milk = new Extra("milk", 50), sugar = new Extra("sugar", 0), shot = new Extra("shot", 80);
        Drink coffee = new Drink("coffee", 250);
        for (Drink d : List.of(coffee, coffee.with(milk).with(sugar), new Drink("tea", 200).with(milk), coffee.with(shot).with(shot)))
            System.out.println(d.label() + ": " + d.price());
    }
}`,
      output: `coffee: 250
coffee + milk + sugar: 300
tea + milk: 250
coffee + shot + shot: 410`,
      runnable: true,
      steps: [
        'Two classes replace dozens. New extras are only data.',
        'Double extras are possible without additional effort.',
      ],
    },
    {
      title: 'Roles and abilities',
      level: 'advanced',
      language: 'java',
      filename: 'Roles.java',
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class Roles {
    sealed interface Role permits Student, Employee {}
    record Student(String course) implements Role {}
    record Employee(int salary) implements Role {}

    static class Person {
        private final String name;
        private final List<Role> roles = new ArrayList<>();
        Person(String name) { this.name = name; }
        Person take(Role role) { roles.removeIf(r -> r.getClass() == role.getClass()); roles.add(role); return this; }
        void giveUp(Class<? extends Role> type) { roles.removeIf(type::isInstance); }
        <R extends Role> Optional<R> as(Class<R> type) { return roles.stream().filter(type::isInstance).map(type::cast).findFirst(); }
    }

    /** Forwards everything and adds one rule: instead of inheriting from ArrayList. */
    static class LimitedList<T> {
        private final List<T> inner = new ArrayList<>(); private final int max;
        LimitedList(int max) { this.max = max; }
        boolean add(T value) { return inner.size() < max && inner.add(value); }
        List<T> view() { return List.copyOf(inner); }
    }

    public static void main(String[] args) {
        Person asha = new Person("Asha").take(new Student("Java"));
        asha.take(new Employee(3000));                                   // both at the same time
        System.out.println(asha.as(Student.class).map(Student::course) + " " + asha.as(Employee.class).map(Employee::salary));
        asha.giveUp(Student.class);                                      // the identity remains
        asha.take(new Employee(3500));
        System.out.println(asha.as(Student.class) + " " + asha.as(Employee.class).map(Employee::salary));

        LimitedList<String> list = new LimitedList<>(2);
        System.out.println(list.add("a") + " " + list.add("b") + " " + list.add("c") + " " + list.view());
    }
}`,
      output: `Optional[Java] Optional[3000]
Optional.empty Optional[3500]
true true false [a, b]`,
      runnable: true,
      steps: [
        'An object can never change its class, but its roles can.',
        '`LimitedList` offers only `add` and `view`. If it inherited from `ArrayList`, `addAll` would bypass the limit.',
        'The disadvantage: methods must be forwarded explicitly.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private final Engine engine;', note: '"Has a".' },
    { code: 'engine.start()', note: 'Delegation to the part.' },
    { code: 'Team(List<Player> players)', note: 'Aggregation: parts come from outside.' },
    { code: 'items.add(new Item(...))', note: 'Composition: parts belong to the whole.' },
  ],
  realWorld: [
    'Games assemble characters from abilities.',
    'Dependency injection is composition.',
    'Streams in `java.io`: `new BufferedReader(new FileReader(f))`.',
  ],
  mistakes: [
    { mistake: 'Inheriting in order to use two methods.', fix: 'Use a field and delegate.' },
    { mistake: 'Roles as subclasses.', fix: 'Cannot change. Use a list of roles.' },
    { mistake: 'Never inheriting, as a dogma.', fix: 'With true "is a" and a suitable parent, it is fine.' },
    { mistake: 'Passing on all methods of the part.', fix: 'Offer only what makes sense in the new class.' },
  ],
  bestPractices: [
    'Start with composition.',
    'Define the part by an interface.',
    'Pass parts in through the constructor.',
    'Determine who is responsible for the lifetime.',
    'Inherit only from classes intended for this.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between composition and inheritance?', answer: 'Inheritance is an "is a" relationship: a dog is an animal. Composition is a "has a" relationship: a car has an engine. With composition, an object uses other objects through fields instead of taking over their class.' },
    { level: 'beginner', question: 'What is the difference between association, aggregation and composition?', answer: 'Association: two objects know each other, without belonging together. Aggregation: a whole has parts that can also exist without it, such as a team and players. Composition: the parts belong firmly to the whole and end with it, such as an order and its items.' },
    { level: 'intermediate', question: 'Why is composition often preferred to inheritance?', answer: 'Parts can be exchanged at run time, combined freely and replaced in tests. The class depends only on the interface of the part and not on its inside. With inheritance, all public methods are taken over, and changes in the parent can break the child.' },
    { level: 'intermediate', question: 'What is delegation?', answer: 'An object passes a task on to one of its parts, for example `car.start()` calls `engine.start()`. To the outside, the car offers its own method. Delegation is the means by which composition makes abilities of parts usable.' },
    { level: 'advanced', question: 'When is inheritance nevertheless the better choice?', answer: 'If the subtype can really be used everywhere instead of the parent, the parent was designed and documented for extension, and the relationship never changes. Examples: exceptions, base classes of frameworks, or a small closed hierarchy within a package. If almost all methods would have to be forwarded and all make sense in the new type, inheritance saves code. With sealed classes, the hierarchy can be controlled. I also check whether an interface with default methods offers the same without binding to an implementation.' },
    { level: 'scenario', question: 'In a game, there is FlyingEnemy, SwimmingEnemy and now a FlyingSwimmingEnemy is needed. How do you change the design?', answer: 'With inheritance, this would not be possible without duplication, and further abilities would double the number of classes each time. I make an `Enemy` class with a list of abilities: `interface Ability { void update(Enemy e); }`, implemented by `Flying`, `Swimming` and `Shooting`. An enemy is then a combination, created in a factory or from a configuration file, so that designers can create new ones without programming. Abilities can also be added and removed during the game. I proceed step by step: first extract one ability, with the old class as a factory method. In many games, this is further developed to an entity component system.' },
    { level: 'production', question: 'An application has a base class Entity with 40 subclasses, which provides saving, e-mailing and permissions. New requirements regularly break something. How do you migrate?', answer: 'The base class bundles independent abilities. I list them and their use by the subclasses. Then I extract one at a time into its own class with an interface, first the one with the most errors, for example `Mailer`. `Entity` receives it as a field and delegates, so that nothing changes for subclasses. Next, the callers are converted to use `Mailer` directly, and the method in `Entity` is marked as deprecated and later deleted. Tests of the behaviour of a few representative subclasses accompany each step. At the end, perhaps only id and version remain. New classes no longer inherit. I do this alongside product work and prioritise by frequency of change.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Assigning', task: 'Assign ten pairs, such as house and room, course and participant, to association, aggregation and composition.', expected: 'Each assignment is justified by the lifetime.' },
    { level: 'intermediate', title: 'Converting', task: 'Convert a hierarchy with combinations to composition.', expected: 'The number of classes decreases, and a new combination needs no class.' },
    { level: 'advanced', title: 'Delegation', task: 'Write a class that uses a `Map` internally and counts accesses, without inheriting.', expected: 'It offers only three methods.' },
  ],
  quiz: [
    { question: 'Which relationship is composition in the narrower sense?', options: ['Doctor and patient', 'Team and player', 'Order and its items', 'Dog and animal'], answer: 2, explanation: 'The items make no sense without the order.' },
    { question: 'What can composition do that inheritance cannot?', options: ['Use methods', 'Exchange parts while running', 'Have fields', 'Override'], answer: 1, explanation: 'An object cannot change its parent class.' },
    { question: 'What are Car and Engine?', options: ['"is a"', '"has a"', 'No relationship', 'Overloading'], answer: 1, explanation: 'Therefore a field and not `extends`.' },
  ],
  diagrams: [],
};
