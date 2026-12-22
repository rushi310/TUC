import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'sealed-classes',
  title: 'Sealed Classes',
  level: 'advanced',
  minutes: 15,
  summary: 'Controlling who may inherit: sealed and permits, complete switch expressions, and modelling closed sets of types.',

  definition: [
    'A `sealed` class or interface lists with `permits` which types may extend it directly.',
  ],
  why: [
    'If the possible variants are known, the compiler can check that all have been handled. A new one then leads to compile errors in exactly the places that must be adapted.',
  ],
  internals: [
    '`sealed interface Shape permits Circle, Square {}`.',
    'Each permitted subclass must be `final`, `sealed` or `non-sealed`. Records and enums fit automatically.',
    'All must be in the same module, without modules in the same package.',
    'If everything is in one file, `permits` can be omitted.',
    'A `switch` over a sealed type is complete without `default`.',
    '`non-sealed` opens a branch again for any extension.',
    'Together with records, this gives algebraic data types: "either A with these data or B with those".',
    'Final classes: nobody. Sealed: listed ones. Normal: everyone.',
  ],
  syntax: [
    {
      title: 'Structure',
      level: 'advanced',
      language: 'java',
      code: `sealed interface Payment permits Card, Cash, Transfer {}
record Card(String number) implements Payment {}
record Cash() implements Payment {}
record Transfer(String iban) implements Payment {}

String label(Payment p) {
    return switch (p) {                        // complete, without default
        case Card c -> "card " + c.number();
        case Cash c -> "cash";
        case Transfer t -> "to " + t.iban();
    };
}`,
    },
  ],
  examples: [
    {
      title: 'A closed set',
      level: 'beginner',
      language: 'java',
      filename: 'Traffic.java',
      code: `public class Traffic {
    sealed interface Light permits Red, Yellow, Green {}
    record Red(int seconds) implements Light {}
    record Yellow() implements Light {}
    record Green(int seconds) implements Light {}

    static String action(Light light) {
        return switch (light) {
            case Red r -> "stop for " + r.seconds() + " s";
            case Yellow y -> "get ready";
            case Green g -> "go for " + g.seconds() + " s";
        };
    }

    public static void main(String[] args) {
        for (Light light : new Light[] {new Red(30), new Yellow(), new Green(25)}) System.out.println(action(light));
        // record Blue() implements Light {}      error: class is not allowed to extend sealed class Light
    }
}`,
      output: `stop for 30 s
get ready
go for 25 s`,
      runnable: true,
      steps: [
        'Without `default`, the code is complete. If a fourth colour were added, `action` would no longer compile.',
        'Unlike with an enum, each variant can have its own data.',
      ],
    },
    {
      title: 'Results instead of exceptions',
      level: 'intermediate',
      language: 'java',
      filename: 'LoginResult.java',
      code: `import java.util.List;

public class LoginResult {
    sealed interface Result {                                         // everything in one file: permits is not needed
        record Success(String user) implements Result {}
        record WrongPassword(int attemptsLeft) implements Result {}
        record Locked(int minutes) implements Result {}
    }

    static Result login(String user, String password, int failedBefore) {
        if (failedBefore >= 3) return new Result.Locked(15);
        return password.equals("correct") ? new Result.Success(user) : new Result.WrongPassword(2 - failedBefore);
    }

    static String message(Result result) {
        return switch (result) {
            case Result.Success(var user) -> "Welcome " + user;
            case Result.WrongPassword(var left) when left == 0 -> "Wrong password. Your account is now locked.";
            case Result.WrongPassword(var left) -> "Wrong password, " + left + " attempts left";
            case Result.Locked(var minutes) -> "Locked for " + minutes + " minutes";
        };
    }

    public static void main(String[] args) {
        for (Result r : List.of(login("asha", "correct", 0), login("asha", "x", 0), login("asha", "x", 2), login("asha", "correct", 3)))
            System.out.println(message(r));
    }
}`,
      output: `Welcome asha
Wrong password, 2 attempts left
Wrong password. Your account is now locked.
Locked for 15 minutes`,
      runnable: true,
      steps: [
        'A wrong password is an expected result. As a type, the caller cannot overlook it.',
        'Each variant contains exactly the data that makes sense for it. There is no `attemptsLeft` with a success.',
        'In a real application, the password would be compared with a hash.',
      ],
    },
    {
      title: 'non-sealed and evolving',
      level: 'advanced',
      language: 'java',
      filename: 'SealedHierarchy.java',
      code: `import java.util.*;

public class SealedHierarchy {
    static abstract sealed class Account permits Checking, Savings, CustomAccount {
        private final String id; Account(String id) { this.id = id; }
        String id() { return id; }
        abstract int fee();
    }
    static final class Checking extends Account { Checking(String id) { super(id); } int fee() { return 300; } }
    static sealed class Savings extends Account permits ChildSavings { Savings(String id) { super(id); } int fee() { return 0; } }
    static final class ChildSavings extends Savings { ChildSavings(String id) { super(id); } }
    static non-sealed class CustomAccount extends Account { CustomAccount(String id) { super(id); } int fee() { return 100; } }     // open for others
    static class ClubAccount extends CustomAccount { ClubAccount(String id) { super(id); } @Override int fee() { return 50; } }

    static String kind(Account a) {
        return switch (a) {
            case Checking c -> "checking";
            case ChildSavings c -> "child savings";                 // more specific first
            case Savings s -> "savings";
            case CustomAccount c -> "custom (" + c.getClass().getSimpleName() + ")";
        };
    }

    /** Arithmetic expressions: data here, operations outside. */
    sealed interface Expr permits Num, Add, Mul {}
    record Num(int value) implements Expr {}
    record Add(Expr left, Expr right) implements Expr {}
    record Mul(Expr left, Expr right) implements Expr {}
    static int eval(Expr e) { return switch (e) { case Num(var v) -> v; case Add(var l, var r) -> eval(l) + eval(r); case Mul(var l, var r) -> eval(l) * eval(r); }; }
    static String show(Expr e) { return switch (e) { case Num(var v) -> "" + v; case Add(var l, var r) -> "(" + show(l) + " + " + show(r) + ")"; case Mul(var l, var r) -> show(l) + " * " + show(r); }; }

    public static void main(String[] args) {
        for (Account a : List.of(new Checking("1"), new ChildSavings("2"), new Savings("3"), new ClubAccount("4"))) System.out.println(a.id() + " " + kind(a) + " fee " + a.fee());
        Expr e = new Mul(new Add(new Num(2), new Num(3)), new Num(4));
        System.out.println(show(e) + " = " + eval(e));
        System.out.println(Account.class.isSealed() + " " + Account.class.getPermittedSubclasses().length);
    }
}`,
      output: `1 checking fee 300
2 child savings fee 0
3 savings fee 0
4 custom (ClubAccount) fee 50
(2 + 3) * 4 = 20
true 3`,
      runnable: true,
      steps: [
        '`CustomAccount` is deliberately open. The `switch` remains complete, as it covers the whole branch.',
        'With expressions, a new operation, such as simplifying, is a new method. The data remain unchanged.',
      ],
    },
  ],
  lineByLine: [
    { code: 'sealed ... permits A, B', note: 'Only A and B may inherit directly.' },
    { code: 'final / sealed / non-sealed', note: 'One of them is mandatory for each child.' },
    { code: 'switch without default', note: 'Complete for sealed types.' },
    { code: 'non-sealed', note: 'Opens the branch again.' },
  ],
  realWorld: [
    'Results of operations and states of a process.',
    'Messages and events between systems.',
    'Syntax trees in compilers and rule languages.',
  ],
  mistakes: [
    { mistake: '`default` in the `switch`.', fix: 'Removes the completeness check. Omit it.' },
    { mistake: 'Forgetting `final` for a child class.', fix: '"sealed, non-sealed or final modifiers expected".' },
    { mistake: 'Sealing types that others should extend.', fix: 'Use an open interface.' },
    { mistake: 'Children in other packages without modules.', fix: 'Not permitted.' },
  ],
  bestPractices: [
    'Use records as variants.',
    'Put small hierarchies in one file.',
    'Choose it if operations grow rather than types.',
    'Use it for expected results instead of exceptions.',
    'Publish sealed types in libraries with care, since new variants break callers.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a sealed class?', answer: 'A class or interface that determines with `permits` which classes may extend or implement it directly. All others are rejected by the compiler.' },
    { level: 'beginner', question: 'Which modifiers must the permitted subclasses have?', answer: 'One of three: `final` (cannot be extended further), `sealed` (with its own list) or `non-sealed` (open for everyone). Records and enums are suitable without a statement, as they are already final.' },
    { level: 'intermediate', question: 'What is the advantage of a switch over a sealed type?', answer: 'The compiler knows all variants and checks that each one is handled. Therefore no `default` is needed. If a new variant is added, each incomplete `switch` no longer compiles.' },
    { level: 'intermediate', question: 'What is the difference between an enum and a sealed interface?', answer: 'An enum has a fixed number of objects that all have the same fields. A sealed interface has a fixed number of types, of which any number of objects can exist and each of which has its own data. Example: the days of the week are an enum, payment methods with different details a sealed interface.' },
    { level: 'advanced', question: 'What is the expression problem, and how do sealed types and polymorphism relate to it?', answer: 'You want to extend a program by new types and by new operations without changing existing code. With methods in the interface, a new type is easy (one class), a new operation hard (change all classes). With sealed types and `switch`, a new operation is easy (one method), a new type hard (change all switches, but guided by the compiler). Neither solves both. The choice depends on what grows more often: for plugins types, for a syntax tree or results operations. The visitor pattern was the old way to get the second property and has become largely superfluous.' },
    { level: 'scenario', question: 'You model an HTTP call with the fields data, error, loading in a class, and sometimes both data and error are set. How do you improve it?', answer: 'The class permits combinations that make no sense. As a sealed type: `Loading`, `Success(T data)`, `Failure(String reason)`. Each state has only its own data, and contradictions cannot be expressed. Evaluating takes place with a `switch`, which the compiler checks for completeness. I convert the class step by step: first the new type with a conversion from the old one, then the users. Finally I delete the old fields.' },
    { level: 'production', question: 'You publish a library with a sealed type Event, and version 2 adds a variant. Customers complain about errors. What do you learn from this?', answer: 'For users with a complete `switch`, their code no longer compiles, or, if they only exchange the JAR, a `MatchException` is thrown at run time. Adding a variant is therefore a breaking change and belongs in a main version. If variants will foreseeably be added, I document that callers need a `default`, or offer an open interface with common methods. As a compromise, there can be a variant `Unknown(String type)` into which new events are put for old clients. This is particularly sensible for messages between systems that are updated at different times. For the current case, I publish a correction that delivers the new variant only after activation, and announce the change for the next main version.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Order status', task: 'Model the states of an order with their own data, such as tracking number only for "sent".', expected: 'Impossible combinations do not compile.' },
    { level: 'intermediate', title: 'Expressions', task: 'Extend the arithmetic expressions with division and a method for simplifying.', expected: 'Division by 0 is a result and not an exception.' },
    { level: 'advanced', title: 'Comparing', task: 'Solve the same task with polymorphism and with sealed types, and add a type and an operation to each.', expected: 'You count the changed places.' },
  ],
  quiz: [
    { question: 'What does permits state?', options: ['The permitted callers', 'The types that may extend it directly', 'The permitted packages', 'The exceptions'], answer: 1, explanation: 'All others are rejected.' },
    { question: 'Which modifier opens a branch of a sealed hierarchy again?', options: ['open', 'public', 'non-sealed', 'abstract'], answer: 2, explanation: 'After that, anyone can inherit from it.' },
    { question: 'Why omit default in a switch over a sealed type?', options: ['It is forbidden', 'It is slow', 'The compiler then reports missing variants', 'It changes the result'], answer: 2, explanation: 'This is the greatest advantage.' },
  ],
  diagrams: [],
};
