import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'object-state-and-behavior',
  title: 'Object State and Behavior',
  level: 'beginner',
  minutes: 25,
  summary: 'State and behaviour working together: initialising fields, initializer blocks, and four practice classes: Student, Employee, BankAccount and Product.',

  definition: [
    'State is the values of the fields at a moment. Behaviour is what the object can do. Methods read or change the state.',
  ],
  why: [
    'Good classes keep their state valid at all times. Whoever uses them cannot do anything wrong.',
  ],
  internals: [
    'Fields can be set in the declaration, in an initializer block `{ ... }` or in the constructor, in this order for each object.',
    'A `static { ... }` block is executed once when the class is loaded.',
    'Methods that only deliver something (queries) and those that change something (commands) should be separated.',
    'An invariant is a rule that always applies, such as "balance never below the limit". Constructor and methods protect it.',
    'Derived values, such as a total, are calculated and not stored.',
  ],
  syntax: [
    {
      title: 'Order of initialisation',
      level: 'beginner',
      language: 'java',
      code: `class Sample {
    static int count;
    static { count = 100; }            // once, when the class is loaded
    int id = 1;                        // 1. field
    { id = id + 10; }                  // 2. block
    Sample() { id = id * 2; count++; } // 3. constructor -> 22
}`,
    },
  ],
  examples: [
    {
      title: 'Student and Product',
      level: 'beginner',
      language: 'java',
      filename: 'Practice1.java',
      code: `public class Practice1 {
    static class Student {
        private final String name;
        private int totalPoints;
        private int tests;

        Student(String name) { this.name = name; }
        void addResult(int points) {
            if (points < 0 || points > 100) throw new IllegalArgumentException("0 to 100, was " + points);
            totalPoints += points;
            tests++;
        }
        double average() { return tests == 0 ? 0 : (double) totalPoints / tests; }       // derived, not stored
        boolean hasPassed() { return tests >= 2 && average() >= 50; }
        @Override public String toString() { return name + " average " + average() + " passed " + hasPassed(); }
    }

    static class Product {
        private final String name; private int stock;
        Product(String name, int stock) { this.name = name; this.stock = stock; }
        boolean sell(int quantity) {
            if (quantity <= 0 || quantity > stock) return false;
            stock -= quantity;
            return true;
        }
        int stock() { return stock; }
    }

    public static void main(String[] args) {
        Student asha = new Student("Asha");
        System.out.println(asha);
        asha.addResult(80);
        asha.addResult(65);
        System.out.println(asha);

        Product lamp = new Product("Lamp", 5);
        System.out.println(lamp.sell(3) + " " + lamp.sell(3) + " " + lamp.stock());
    }
}`,
      output: `Asha average 0.0 passed false
Asha average 72.5 passed true
true false 2`,
      runnable: true,
      steps: [
        'The average is calculated from the state on demand, so it can never be outdated.',
        '`sell` changes the stock only if it is permitted. The second sale is rejected, and the stock remains.',
      ],
    },
    {
      title: 'BankAccount with rules',
      level: 'intermediate',
      language: 'java',
      filename: 'BankAccount.java',
      code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class BankAccount {
    private final String owner;
    private final long limitCents;                      // permitted overdraft
    private long balanceCents;
    private final List<String> history = new ArrayList<>();

    BankAccount(String owner, long limitCents) {
        if (limitCents < 0) throw new IllegalArgumentException("limit must not be negative");
        this.owner = owner;
        this.limitCents = limitCents;
    }

    void deposit(long cents) {
        requirePositive(cents);
        balanceCents += cents;
        history.add("+" + cents);
    }

    boolean withdraw(long cents) {
        requirePositive(cents);
        if (balanceCents - cents < -limitCents) return false;       // invariant: never below the limit
        balanceCents -= cents;
        history.add("-" + cents);
        return true;
    }

    boolean transferTo(BankAccount other, long cents) {
        if (other == this) throw new IllegalArgumentException("same account");
        if (!withdraw(cents)) return false;
        other.deposit(cents);
        return true;
    }

    long balance() { return balanceCents; }
    List<String> history() { return Collections.unmodifiableList(history); }
    private static void requirePositive(long cents) { if (cents <= 0) throw new IllegalArgumentException("amount must be positive"); }

    public static void main(String[] args) {
        BankAccount a = new BankAccount("Asha", 5_000), b = new BankAccount("Ben", 0);
        a.deposit(10_000);
        System.out.println(a.transferTo(b, 12_000) + " " + a.balance() + " " + b.balance());
        System.out.println(a.transferTo(b, 4_000) + " " + a.balance());
        System.out.println(a.history() + " " + b.history());
        try { a.deposit(-50); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `true -2000 12000
false -2000
[+10000, -12000] [+12000]
amount must be positive`,
      runnable: true,
      steps: [
        'There is no method `setBalance`. The balance can change only through permitted actions.',
        'The rule for the limit is in one place and also applies to transfers.',
        'Amounts are whole cents in `long`.',
        'The history is handed out read-only.',
      ],
    },
    {
      title: 'Employee and the order of initialisation',
      level: 'advanced',
      language: 'java',
      filename: 'InitOrder.java',
      code: `public class InitOrder {
    static class Employee {
        private static int nextId;
        static { System.out.println("static block"); nextId = 1000; }

        private final int id = nextId++;
        private final String name;
        private double salary;
        { System.out.println("instance block, id " + id); }

        Employee(String name, double salary) {
            System.out.println("constructor " + name);
            this.name = name;
            this.salary = salary;
        }

        /** Command: changes and returns nothing. */
        void raise(double percent) {
            if (percent <= 0 || percent > 50) throw new IllegalArgumentException("0 to 50 percent");
            salary = Math.round(salary * (100 + percent)) / 100.0;
        }
        /** Query: delivers and changes nothing. */
        double yearlySalary() { return salary * 12; }
        String label() { return id + " " + name + " " + salary; }
    }

    public static void main(String[] args) {
        System.out.println("start");
        Employee a = new Employee("Asha", 3000);
        Employee b = new Employee("Ben", 2500);
        a.raise(10);
        System.out.println(a.label() + " / " + b.label());
        System.out.println(a.yearlySalary());
    }
}`,
      output: `start
static block
instance block, id 1000
constructor Asha
instance block, id 1001
constructor Ben
1000 Asha 3300.0 / 1001 Ben 2500.0
39600.0`,
      runnable: true,
      steps: [
        'The static block runs once, when the class is first used, so after "start".',
        'The instance block runs for each object before the constructor.',
        '`raise` changes, `yearlySalary` delivers. Whoever calls a query can be sure that nothing happens.',
      ],
    },
  ],
  lineByLine: [
    { code: '{ ... } in the class', note: 'Initializer block, for each object before the constructor.' },
    { code: 'static { ... }', note: 'Once when the class is loaded.' },
    { code: 'private + methods', note: 'Changes only through permitted actions.' },
    { code: 'if (...) throw new IllegalArgumentException(...)', note: 'Protects the rules.' },
  ],
  realWorld: [
    'Accounts, shopping carts, stocks.',
    'Sensors with a current state.',
    'Static blocks in older code for loading drivers.',
  ],
  mistakes: [
    { mistake: 'Storing derived values and forgetting to update them.', fix: 'Calculate them on demand.' },
    { mistake: 'A setter for every field.', fix: 'Rules can be bypassed. Offer actions such as `withdraw`.' },
    { mistake: 'A query that changes something along the way.', fix: 'Surprising. Separate both.' },
    { mistake: 'Initializer blocks for ordinary values.', fix: 'Declaration or constructor are clearer.' },
  ],
  bestPractices: [
    'Formulate the rules of a class in one sentence each.',
    'Check in the constructor and in every changing method.',
    'Name actions in the language of the department.',
    'Return collections read-only.',
    'Test each rule with a violation.',
  ],
  interview: [
    { level: 'beginner', question: 'What is meant by the state and behaviour of an object?', answer: 'The state is the current values of its fields, for example the balance. The behaviour is its methods, for example depositing. Methods can depend on the state and change it.' },
    { level: 'beginner', question: 'What is an initializer block?', answer: 'A block in curly brackets directly in the class. It is executed for each object before the constructor. With `static` in front, it runs only once when the class is loaded. It is rarely needed, since declarations and constructors are usually clearer.' },
    { level: 'intermediate', question: 'In what order are field declarations, blocks and the constructor executed?', answer: 'Fields and initializer blocks in the order in which they are in the source code, then the body of the constructor. Static parts are executed once before that, when the class is first used.' },
    { level: 'intermediate', question: 'Why should a BankAccount class not have a setBalance method?', answer: 'Anyone could set the balance to any value and bypass the rules, such as the limit and the history. `deposit` and `withdraw` represent the permitted actions, check the conditions and log the change.' },
    { level: 'advanced', question: 'What is an invariant, and how do you protect it?', answer: 'A statement about the state that is true after the constructor and after every public method, for example "the balance is never below the limit". It is protected by private fields, checks in the constructor and in all changing methods, defensive copies of changeable objects, and by not handing out references to the internals. During a method, it may be violated for a short time, therefore exceptions in the middle are critical: first check everything, then change. With several threads, changes must also be locked together. Immutable objects make this easiest, as the check in the constructor is sufficient.' },
    { level: 'scenario', question: 'The Student class stores the average in its own field, and it is sometimes wrong. What do you suggest?', answer: 'Apparently there is a way to change points without updating the average, for example a new method that was added later. Calculate it from the points on demand, so there is only one truth. With a few dozen values, this costs nothing. If it were really expensive, the result could be stored temporarily and deleted with every change, in one private method through which all changes run. Look for the place with a test that checks the average after each action, and correct wrongly stored data.' },
    { level: 'production', question: 'In a transfer, the program crashed between withdraw and deposit, and 12,000 cents disappeared. How do you prevent this in a real system?', answer: 'Two changes must take effect completely or not at all. In the object in memory, check all conditions first, so that the second step can no longer fail. In a real system, the balances are in a database, and both postings run in one transaction: in the event of an error, it is rolled back. Accounts are locked in a fixed order to avoid deadlocks. Instead of only overwriting balances, record postings with a unique transfer number, so that a repetition does not book twice and the balance can be checked. A daily comparison finds differences. The missing amount is corrected with a documented posting. Test with an artificial abort between both steps.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Four classes', task: 'Write `Student`, `Employee`, `BankAccount` and `Product` yourself with at least two rules each.', expected: 'Each rule has a test that violates it.' },
    { level: 'intermediate', title: 'Thermostat', task: 'Write a thermostat with a target and actual temperature that decides whether to heat.', expected: '`isHeating()` is derived and not stored.' },
    { level: 'advanced', title: 'Initialisation', task: 'Predict the output of a class with two static blocks, two fields and two instance blocks.', expected: 'The prediction is correct.' },
  ],
  quiz: [
    { question: 'How often does a static block run?', options: ['For each object', 'Once when the class is loaded', 'With each method call', 'Never automatically'], answer: 1, explanation: 'Instance blocks run for each object.' },
    { question: 'What is better than setBalance?', options: ['A public field', 'deposit and withdraw with checks', 'No method', 'A static variable'], answer: 1, explanation: 'The rules are then protected.' },
    { question: 'What should be done with derived values such as an average?', options: ['Store them in several fields', 'Calculate them on demand', 'Let the user enter them', 'Ignore them'], answer: 1, explanation: 'So they can never be outdated.' },
  ],
  diagrams: [],
};
