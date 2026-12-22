import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'inheritance-practice',
  title: 'Inheritance Practice',
  level: 'beginner',
  minutes: 40,
  summary: 'Three exercises with complete solutions: Person and Student, Employee and Manager, Account and SavingsAccount, including design decisions.',

  definition: [
    'The exercises practise `extends`, `super`, overriding, `protected` and recognising when inheritance fits.',
  ],
  why: [
    'Inheritance is easy to read but harder to design. Only with your own hierarchies do you notice which things belong where.',
  ],
  internals: [
    'Procedure: collect common data and behaviour, formulate "is a", write the parent, then only the differences in the child.',
    'The parent protects its rules. Children may make them stricter only if callers are not surprised.',
    'Use `private` fields with methods instead of `protected` fields.',
    'After each exercise ask: what happens if another type is added?',
  ],
  syntax: [
    {
      title: 'Checklist',
      level: 'beginner',
      language: 'java',
      code: `// 1. Is "X is a Y" true in every situation?
// 2. Can X be used wherever Y is expected?
// 3. Does X need everything from Y?
// 4. Could the role change during its lifetime (student becomes employee)? Then composition`,
    },
  ],
  examples: [
    {
      title: 'Person and Student',
      level: 'beginner',
      language: 'java',
      filename: 'People.java',
      code: `public class People {
    static class Person {
        private final String name;
        private final int birthYear;
        Person(String name, int birthYear) {
            if (name == null || name.isBlank()) throw new IllegalArgumentException("name is missing");
            this.name = name;
            this.birthYear = birthYear;
        }
        String name() { return name; }
        int ageIn(int year) { return year - birthYear; }
        @Override public String toString() { return name + " (" + birthYear + ")"; }
    }

    static class Student extends Person {
        private final String course;
        private int credits;
        Student(String name, int birthYear, String course) { super(name, birthYear); this.course = course; }
        void pass(int credits) { this.credits += credits; }
        @Override public String toString() { return super.toString() + ", " + course + ", " + credits + " credits"; }
    }

    public static void main(String[] args) {
        Student student = new Student("Asha", 2004, "Java");
        student.pass(5);
        student.pass(10);
        Person ben = new Person("Ben", 1990);
        for (Person person : new Person[] {student, ben}) {
            System.out.println(person + " | " + person.ageIn(2026));
        }
        try { new Student(" ", 2000, "Java"); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `Asha (2004), Java, 15 credits | 22
Ben (1990) | 36
name is missing`,
      runnable: true,
      steps: [
        '`name` and `birthYear` occur only in `Person`. Their check also applies to students.',
        '`toString` of the child extends that of the parent.',
        'Both can be processed in the same array.',
      ],
    },
    {
      title: 'Employee and Manager',
      level: 'intermediate',
      language: 'java',
      filename: 'Payroll.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class Payroll {
    static class Employee {
        private final String name; private final int baseSalary;
        Employee(String name, int baseSalary) { this.name = name; this.baseSalary = baseSalary; }
        String name() { return name; }
        protected int bonus() { return 0; }                          // extension point
        final int salary() { return baseSalary + bonus(); }          // the process is fixed
    }

    static class Manager extends Employee {
        private final List<Employee> team = new ArrayList<>();
        Manager(String name, int baseSalary) { super(name, baseSalary); }
        void add(Employee e) {
            if (e == this) throw new IllegalArgumentException("cannot lead oneself");
            team.add(e);
        }
        @Override protected int bonus() { return 200 * team.size(); }
        int teamCosts() {
            int sum = salary();
            for (Employee e : team) sum += e instanceof Manager m ? m.teamCosts() : e.salary();
            return sum;
        }
    }

    static class Seller extends Employee {
        private final int sales;
        Seller(String name, int baseSalary, int sales) { super(name, baseSalary); this.sales = sales; }
        @Override protected int bonus() { return sales / 100 * 5; }  // 5 %
    }

    public static void main(String[] args) {
        Manager boss = new Manager("Asha", 5000), lead = new Manager("Ben", 4000);
        Seller seller = new Seller("Chitra", 2500, 10_000);
        lead.add(seller);
        boss.add(lead);
        for (Employee e : List.of(boss, lead, seller)) System.out.println(e.name() + " " + e.salary());
        System.out.println("costs " + boss.teamCosts());
    }
}`,
      output: `Asha 5200
Ben 4200
Chitra 3000
costs 12400`,
      runnable: true,
      steps: [
        '`salary()` is `final` and calls the extension point `bonus()`. A subclass can determine the bonus but cannot change the calculation. This is the template method pattern.',
        'A new role needs only a new class. The loop in `main` remains the same.',
        '`teamCosts` calls itself for managers in the team.',
      ],
    },
    {
      title: 'Account and SavingsAccount',
      level: 'advanced',
      language: 'java',
      filename: 'Accounts.java',
      code: `public class Accounts {
    static abstract class Account {
        private final String iban; private long cents;
        Account(String iban, long cents) { this.iban = iban; this.cents = cents; }

        final void deposit(long amount) { if (amount <= 0) throw new IllegalArgumentException("positive amount"); cents += amount; }
        final boolean withdraw(long amount) {
            if (amount <= 0) throw new IllegalArgumentException("positive amount");
            if (cents - amount < -overdraft()) return false;
            cents -= amount;
            return true;
        }
        long balance() { return cents; }
        protected long overdraft() { return 0; }
        abstract String type();
        @Override public String toString() { return type() + " " + iban + ": " + cents; }
    }

    static class CheckingAccount extends Account {
        private final long limit;
        CheckingAccount(String iban, long cents, long limit) { super(iban, cents); this.limit = limit; }
        @Override protected long overdraft() { return limit; }
        @Override String type() { return "checking"; }
    }

    static class SavingsAccount extends Account {
        private final int basisPoints;                       // 250 = 2.5 %
        SavingsAccount(String iban, long cents, int basisPoints) { super(iban, cents); this.basisPoints = basisPoints; }
        void addYearlyInterest() {
            long interest = balance() * basisPoints / 10_000;
            if (interest > 0) deposit(interest);
        }
        @Override String type() { return "savings"; }
    }

    static boolean transfer(Account from, Account to, long amount) {      // works for every type
        if (!from.withdraw(amount)) return false;
        to.deposit(amount);
        return true;
    }

    public static void main(String[] args) {
        CheckingAccount checking = new CheckingAccount("DE01", 10_000, 50_000);
        SavingsAccount savings = new SavingsAccount("DE02", 100_000, 250);
        System.out.println(transfer(checking, savings, 30_000) + " " + transfer(savings, checking, 999_999));
        savings.addYearlyInterest();
        System.out.println(checking);
        System.out.println(savings);
    }
}`,
      output: `true false
checking DE01: -20000
savings DE02: 133250`,
      runnable: true,
      steps: [
        '`Account` is abstract, since there is no "account in itself" at the bank.',
        'The rule for withdrawing exists once. The types state only their overdraft.',
        '`transfer` knows no types. A new one, such as a credit account, works immediately.',
        'A fixed-term account that rejects every withdrawal would be a problem: `withdraw` would no longer keep what callers expect. Then the hierarchy would have to be changed.',
      ],
    },
  ],
  lineByLine: [
    { code: 'final int salary() { return base + bonus(); }', note: 'Fixed process with an extension point.' },
    { code: 'protected int bonus()', note: 'May be determined by subclasses.' },
    { code: 'super.toString() + ...', note: 'Extends the output of the parent.' },
    { code: 'abstract class Account', note: 'No objects of it, only of its children.' },
  ],
  realWorld: [
    'Payroll with different kinds of employment.',
    'Types of accounts and contracts.',
    'Typical task in practical interviews.',
  ],
  mistakes: [
    { mistake: '`if (type.equals("manager"))` in the parent.', fix: 'Override a method instead.' },
    { mistake: 'Copying fields of the parent into the child.', fix: 'They exist twice. Use the methods of the parent.' },
    { mistake: '`Student extends Person` if a person can be a student and an employee.', fix: 'Roles change. Model them with composition.' },
    { mistake: 'Public setters in the parent that bypass rules of the child.', fix: 'Offer actions and make rules `final`.' },
  ],
  bestPractices: [
    'Only common things in the parent.',
    'Determine extension points deliberately.',
    'Test each child through the type of the parent.',
    'Keep the hierarchy flat.',
    'Question it as soon as the second exception is added.',
  ],
  interview: [
    { level: 'beginner', question: 'Which fields belong in the parent class and which in the child?', answer: 'In the parent, what applies to all children, such as name and year of birth for every person. In the child, what only it has, such as the course for a student. If a field makes no sense for one of the children, it does not belong in the parent.' },
    { level: 'beginner', question: 'How does Student get the name if it is private in Person?', answer: '`Student` passes it to the parent constructor with `super(name, ...)`. It reads it through a method such as `name()`. The field exists in the object but is not directly visible in the child.' },
    { level: 'intermediate', question: 'Why is withdraw final in the account example and overdraft is not?', answer: 'The process of withdrawing with its checks must be the same for all accounts, so that no type can bypass the rule. Only the permitted overdraft differs, therefore it is an extension point that subclasses can override.' },
    { level: 'intermediate', question: 'How would you add a student account without fees?', answer: 'As a new class that overrides only the method for the fee. Existing classes and loops remain unchanged. If the only difference is a number, no class is necessary: a field or parameter with the fee is sufficient. Classes are worthwhile for different behaviour.' },
    { level: 'advanced', question: 'A person can be a student, an employee or both, and this changes over time. How do you model this?', answer: 'Not with inheritance: an object cannot change its class, and for both at the same time, `StudentEmployee` would be needed. Instead, `Person` has a list of roles: `Role` as an interface or sealed type with `StudentRole(course, from, to)` and `EmployeeRole(salary, from, to)`. Roles are added and ended, the person and its identity remain. Queries such as "all active students" search by role. This is the replacement of inheritance by composition. Inheritance remains right for types that are fixed from the beginning.' },
    { level: 'scenario', question: 'In the payroll, a new rule is added: "Managers who also sell receive both bonuses." How do you change the design?', answer: '`SellingManager` would have to inherit from two classes, which is not possible, and with every further combination the number of classes would explode. I separate the bonus from the type of employee: `interface BonusRule { int bonus(Employee e); }` with implementations for team size and sales. An employee has a list of rules, and the salary adds them up. Then combinations are a question of configuration. I secure the previous results with tests, convert step by step and let the department confirm which rules can be combined and whether there is an upper limit.' },
    { level: 'production', question: 'At the end of the year, too much interest was credited to all savings accounts because the job ran twice. How do you correct it, and what do you change in the code?', answer: 'First stop the job, determine the affected accounts and customers who have already withdrawn the money, and correct them with documented reverse postings, not by overwriting balances. In the code, the process lacks idempotency: `addYearlyInterest()` does not know whether the year has already been credited. Store each posting with account, year and type, with a unique index in the database, so that a second run has no effect. Let the job record which accounts have been completed, so that it can be continued after an abort. Calculate in whole cents and define rounding. Test by running it twice and by aborting in the middle. Add a check of the total before postings become effective.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Solving it yourself', task: 'Write all three hierarchies without looking at the solution.', expected: 'No field exists twice, and each rule is only in one place.' },
    { level: 'intermediate', title: 'Extending', task: 'Add an intern with a fixed maximum salary and a credit account.', expected: 'Existing classes do not have to be changed.' },
    { level: 'advanced', title: 'Converting', task: 'Convert the payroll to bonus rules with composition.', expected: 'A selling manager is possible without a new class.' },
  ],
  quiz: [
    { question: 'What is salary() an example of, if it is final and calls bonus()?', options: ['Singleton', 'Template method', 'Overloading', 'Hiding'], answer: 1, explanation: 'The process is fixed, one step can be replaced.' },
    { question: 'What speaks against Student extends Person?', options: ['Students have a name', 'The class would be too small', 'A person can have several changing roles', 'Person is not abstract'], answer: 2, explanation: 'Then composition fits better.' },
    { question: 'Which is the right test for a hierarchy?', options: ['It saves lines', 'The child can be used wherever the parent is expected', 'All fields are protected', 'It has at least three levels'], answer: 1, explanation: 'This is the principle of substitution.' },
  ],
  diagrams: [],
};
