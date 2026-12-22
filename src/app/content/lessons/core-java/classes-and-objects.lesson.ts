import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'classes-and-objects',
  title: 'Classes and Objects',
  level: 'beginner',
  minutes: 20,
  summary: 'The basis of object orientation: class as a blueprint, objects with their own state, methods, creating with new, and references.',

  definition: [
    'A class describes which data (fields) and which abilities (methods) a kind of thing has.',
    'An object is a concrete example of a class with its own values, created with `new`.',
  ],
  why: [
    'Data and the rules for them belong together. Without classes, a program with customers, orders and products would consist of many loose arrays.',
  ],
  internals: [
    '`Car a = new Car();` does three things: creates a variable, creates an object on the heap and stores the reference.',
    'Each object has its own copy of the instance variables. The code of the methods exists only once.',
    'The point accesses members: `a.speed`, `a.accelerate(10)`.',
    'Two variables can refer to the same object. `null` means that the variable refers to none.',
    '`==` compares whether it is the same object.',
    'An object that nothing refers to any more is removed by the garbage collector.',
    'A file may contain only one `public` class. Its name is in upper camel case: `BankAccount`.',
  ],
  syntax: [
    {
      title: 'Class and object',
      level: 'beginner',
      language: 'java',
      code: `class Car {
    String model;                              // state
    int speed;
    void accelerate(int by) { speed += by; }   // behaviour
}

Car a = new Car();
a.model = "City";
a.accelerate(30);`,
    },
  ],
  examples: [
    {
      title: 'Two objects, two states',
      level: 'beginner',
      language: 'java',
      filename: 'CarDemo.java',
      code: `public class CarDemo {
    static class Car {
        String model;
        int speed;

        void accelerate(int by) { speed += by; }
        void brake() { speed = Math.max(0, speed - 20); }
        String describe() { return model + " drives " + speed + " km/h"; }
    }

    public static void main(String[] args) {
        Car first = new Car();
        first.model = "City";
        Car second = new Car();
        second.model = "Sport";

        first.accelerate(30);
        second.accelerate(100);
        second.brake();
        System.out.println(first.describe());
        System.out.println(second.describe());
    }
}`,
      output: `City drives 30 km/h
Sport drives 80 km/h`,
      runnable: true,
      steps: [
        'One class, two objects. Changing one has no effect on the other.',
        '`speed` without a point inside a method means the field of the object on which it was called.',
        'In the examples, the class is inside the demo class and `static`, so that everything fits in one file.',
      ],
    },
    {
      title: 'References and null',
      level: 'intermediate',
      language: 'java',
      filename: 'References.java',
      code: `public class References {
    static class Account {
        String owner;
        int balance;
        Account(String owner) { this.owner = owner; }
    }

    static void pay(Account account, int amount) { account.balance += amount; }

    public static void main(String[] args) {
        Account a = new Account("Asha");
        Account b = a;                          // no new object
        pay(b, 100);
        System.out.println(a.balance + " " + (a == b));

        Account c = new Account("Asha");
        System.out.println(a == c);             // same content, different objects

        a = null;                               // only the variable
        System.out.println(b.owner);
        try {
            System.out.println(a.owner);
        } catch (NullPointerException e) {
            System.out.println("a refers to nothing");
        }
    }
}`,
      output: `100 true
false
Asha
a refers to nothing`,
      runnable: true,
      steps: [
        '`a` and `b` are two names for one account.',
        'After `a = null`, the object still exists because `b` refers to it.',
        'Only when no variable reaches it any more can it be removed.',
      ],
    },
    {
      title: 'From loose data to objects',
      level: 'advanced',
      language: 'java',
      filename: 'Orders.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class Orders {
    static class Item {
        final String name; final int cents; final int quantity;
        Item(String name, int cents, int quantity) { this.name = name; this.cents = cents; this.quantity = quantity; }
        int total() { return cents * quantity; }
    }

    static class Order {
        private final List<Item> items = new ArrayList<>();
        private boolean paid;

        void add(Item item) {
            if (paid) throw new IllegalStateException("order is already paid");
            items.add(item);
        }
        int total() { int sum = 0; for (Item item : items) sum += item.total(); return sum; }
        void pay(int cents) {
            if (cents < total()) throw new IllegalArgumentException("missing " + (total() - cents) + " cents");
            paid = true;
        }
        boolean isPaid() { return paid; }
    }

    public static void main(String[] args) {
        Order order = new Order();
        order.add(new Item("Pen", 150, 4));
        order.add(new Item("Book", 1200, 1));
        System.out.println("total " + order.total());
        try { order.pay(1000); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
        order.pay(1800);
        try { order.add(new Item("Cup", 500, 1)); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
        System.out.println("paid " + order.isPaid());
    }
}`,
      output: `total 1800
missing 800 cents
order is already paid
paid true`,
      runnable: true,
      steps: [
        'With parallel arrays for names, prices and quantities, every method would have to know all of them, and a wrong index would mix up data.',
        'The order protects its own rules: nothing can be added after payment.',
        '`Order` asks each `Item` for its total instead of calculating with its fields. Each object is responsible for its own data.',
      ],
    },
  ],
  lineByLine: [
    { code: 'class Car { ... }', note: 'Blueprint.' },
    { code: 'new Car()', note: 'Creates an object and returns a reference.' },
    { code: 'car.speed / car.brake()', note: 'Access to a field or method.' },
    { code: 'Car b = a;', note: 'Second name for the same object.' },
  ],
  realWorld: [
    'Customers, accounts, orders and products in business applications.',
    'Characters and objects in games.',
    'Windows and buttons in user interfaces.',
  ],
  mistakes: [
    { mistake: 'Calling a method on `null`.', fix: '`NullPointerException`. Create the object first.' },
    { mistake: 'Assuming that `b = a` copies.', fix: 'Only the reference is copied. Create a new object with the same values.' },
    { mistake: 'One class for everything.', fix: 'Classes should represent one concept each.' },
    { mistake: 'Comparing objects with `==`.', fix: 'Checks identity. For content, override `equals`.' },
  ],
  bestPractices: [
    'Name classes after nouns, methods after verbs.',
    'Put behaviour where the data is.',
    'Let objects protect their own rules.',
    'Keep classes small.',
    'Avoid `null` by creating complete objects.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a class and an object?', answer: 'The class is the blueprint: it states which fields and methods there are. An object is a concrete instance with its own values, created with `new`. Any number of objects can arise from one class.' },
    { level: 'beginner', question: 'What happens with the instruction Car a = new Car()?', answer: 'A variable `a` of the type `Car` is created, `new` reserves memory for the object on the heap and sets the fields to default values, the constructor is executed, and the reference is stored in `a`.' },
    { level: 'intermediate', question: 'What happens when you assign one object variable to another?', answer: 'The reference is copied, not the object. Both variables then refer to the same object, and a change through one is visible through the other.' },
    { level: 'intermediate', question: 'What are instance variables, and where are they stored?', answer: 'Fields that belong to an object. They are stored in the object on the heap, and each object has its own. They have default values. Local variables, in contrast, are on the stack and exist only during a method call.' },
    { level: 'advanced', question: 'What distinguishes identity, state and behaviour of an object?', answer: 'Identity: each object is unique, even if another has the same values. It is checked with `==`. State: the current values of its fields, which can change. Behaviour: its methods, often dependent on the state. The distinction is practical: a customer remains the same one if the address changes (entity, compared by its number), while an amount of 5 euros is equal to every other 5 euros (value, compared by content, best immutable as a record). Choosing wrongly leads to problems with `equals`, collections and databases.' },
    { level: 'scenario', question: 'Two parts of a program show different balances of the same account. How could this happen?', answer: 'Presumably there are two objects for the same account, for example loaded twice from the database. A change to one is not visible in the other. Check with `==` or `System.identityHashCode`. Solution: load it only once within a process and pass on the reference, or reload before displaying. When saving, the later one could overwrite the change of the earlier one. This is prevented by a version number in the database (optimistic locking). I write a test that changes the account in two places and expects an error or the right result.' },
    { level: 'production', question: 'In an existing application, the class Customer has 4,000 lines, with database access, e-mail, invoice calculation and formatting. How do you deal with it?', answer: 'It is a class with too many responsibilities, and every change is risky. I do not rewrite it at once. I look at which areas are changed most often or cause errors, and secure their behaviour with tests. Then I move one responsibility at a time to its own class, for example `InvoiceCalculator` or `CustomerRepository`, and let the old methods delegate to it at first, so that callers do not have to be changed immediately. What remains is the customer with its data and its own rules. Each step is a small pull request. New functions are no longer added to the old class.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Modelling', task: 'Write a class `Lamp` with brightness, switching on and off, and create three lamps.', expected: 'Each has its own state.' },
    { level: 'intermediate', title: 'References', task: 'Draw variables and objects for five lines of code with assignments and `null`.', expected: 'You predict the output correctly.' },
    { level: 'advanced', title: 'Library', task: 'Model books, members and loans with rules, such as at most three books per member.', expected: 'No rule can be bypassed from outside.' },
  ],
  quiz: [
    { question: 'What does new do?', options: ['It declares a class', 'It creates an object and returns a reference', 'It copies an object', 'It deletes memory'], answer: 1, explanation: 'The object is on the heap.' },
    { question: 'How many objects exist after Car a = new Car(); Car b = a; Car c = new Car();?', options: ['1', '2', '3', '0'], answer: 1, explanation: '`a` and `b` refer to the same one.' },
    { question: 'What does each object have of its own?', options: ['Its methods in memory', 'Its instance variables', 'Its class', 'Its static variables'], answer: 1, explanation: 'The code of the methods exists only once.' },
  ],
  diagrams: ['java-memory'],
};
