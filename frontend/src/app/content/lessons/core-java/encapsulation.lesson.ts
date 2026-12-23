import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'encapsulation',
  title: 'Encapsulation',
  level: 'beginner',
  minutes: 20,
  summary: 'Hiding data and offering controlled access: private fields, getters and setters with checks, and immutable classes.',

  definition: [
    'Encapsulation means: a class hides its data and decides which access is possible.',
  ],
  why: [
    'If everyone can change fields directly, nobody guarantees valid values, and later the inside of the class can no longer be changed without breaking others.',
  ],
  internals: [
    'Fields are `private`. Access takes place through methods.',
    'Getter: `getName()`, with `boolean` `isActive()`. Setter: `setName(...)`, with a check.',
    'Not every field needs a getter, and only a few need a setter.',
    'Getters of changeable objects (lists, arrays) hand out the inside. Return a copy or a read-only view.',
    'Immutable class: `final` class, `private final` fields, no setters, copies of changeable parts. Records do most of this automatically.',
    'The advantage of immutable objects: safe to share, also between threads, and suitable as keys.',
    'Encapsulation is more than getters and setters: offer actions instead of data.',
  ],
  syntax: [
    {
      title: 'Pattern',
      level: 'beginner',
      language: 'java',
      code: `class Person {
    private String email;
    public String getEmail() { return email; }
    public void setEmail(String email) {
        if (email == null || !email.contains("@")) throw new IllegalArgumentException("invalid email");
        this.email = email.strip().toLowerCase(Locale.ROOT);
    }
}`,
    },
  ],
  examples: [
    {
      title: 'With and without protection',
      level: 'beginner',
      language: 'java',
      filename: 'Protection.java',
      code: `public class Protection {
    static class OpenPerson { public int age; }

    static class Person {
        private int age;
        public int getAge() { return age; }
        public void setAge(int age) {
            if (age < 0 || age > 130) throw new IllegalArgumentException("invalid age: " + age);
            this.age = age;
        }
    }

    public static void main(String[] args) {
        OpenPerson open = new OpenPerson();
        open.age = -5;                              // nobody objects
        System.out.println("open: " + open.age);

        Person person = new Person();
        person.setAge(30);
        try {
            person.setAge(-5);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
        System.out.println("protected: " + person.getAge());
    }
}`,
      output: `open: -5
invalid age: -5
protected: 30`,
      runnable: true,
      steps: [
        'The check is in one place and applies to all callers.',
        'After the rejected change, the old valid value remains.',
        'From outside the class, `person.age = -5` would not compile. Within the same outer class as here, Java permits it.',
      ],
    },
    {
      title: 'The inside can change',
      level: 'intermediate',
      language: 'java',
      filename: 'Temperature.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class Temperature {
    /** Formerly stored in Celsius, today in hundredths of a kelvin. Callers notice nothing. */
    static class Reading {
        private int centiKelvin;
        double getCelsius() { return (centiKelvin - 27315) / 100.0; }
        void setCelsius(double celsius) { centiKelvin = (int) Math.round(celsius * 100 + 27315); }
    }

    static class Team {
        private final List<String> members = new ArrayList<>();
        void add(String name) {
            if (members.size() >= 2) throw new IllegalStateException("team is full");
            members.add(name);
        }
        List<String> leaking() { return members; }               // hands out the inside
        List<String> getMembers() { return List.copyOf(members); }
    }

    public static void main(String[] args) {
        Reading reading = new Reading();
        reading.setCelsius(21.5);
        System.out.println(reading.getCelsius());

        Team team = new Team();
        team.add("Asha");
        team.add("Ben");
        team.leaking().add("Chitra");                             // bypasses the rule
        System.out.println(team.getMembers().size());
        try {
            team.getMembers().add("Dev");
        } catch (UnsupportedOperationException e) {
            System.out.println("read-only");
        }
    }
}`,
      output: `21.5
3
read-only`,
      runnable: true,
      steps: [
        'The representation in `Reading` was changed without changing the interface.',
        '`leaking()` shows that a `private` field alone does not protect: the reference to the list is enough to bypass the limit of two.',
        '`List.copyOf` returns an unmodifiable copy.',
      ],
    },
    {
      title: 'Immutable classes',
      level: 'advanced',
      language: 'java',
      filename: 'ImmutableDemo.java',
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

public class ImmutableDemo {
    static final class Money {                                     // final: no subclass can add changes
        private final long cents; private final String currency;
        Money(long cents, String currency) { this.cents = cents; this.currency = Objects.requireNonNull(currency); }
        Money plus(Money other) {                                  // delivers a new object
            if (!currency.equals(other.currency)) throw new IllegalArgumentException(currency + " and " + other.currency);
            return new Money(Math.addExact(cents, other.cents), currency);
        }
        @Override public String toString() { return cents / 100 + "." + String.format("%02d", cents % 100) + " " + currency; }
    }

    record Recipe(String name, List<String> steps) {
        Recipe { steps = List.copyOf(steps); }                     // copy on receipt
        Recipe withStep(String step) { List<String> all = new ArrayList<>(steps); all.add(step); return new Recipe(name, all); }
    }

    public static void main(String[] args) {
        Money a = new Money(1050, "EUR");
        Money b = a.plus(new Money(95, "EUR"));
        System.out.println(a + " | " + b);

        List<String> steps = new ArrayList<>(List.of("boil water"));
        Recipe tea = new Recipe("Tea", steps);
        steps.add("burn it");                                      // has no effect on the recipe
        System.out.println(tea + " | " + tea.withStep("add tea").steps());
        try { a.plus(new Money(1, "INR")); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `10.50 EUR | 11.45 EUR
Recipe[name=Tea, steps=[boil water]] | [boil water, add tea]
EUR and INR`,
      runnable: true,
      steps: [
        '`plus` does not change `a` but returns a new amount, like the methods of `String`.',
        'The record copies the list when it is created. Later changes to the original have no effect.',
        'Methods with `with...` are the usual name for "same object with one changed value".',
      ],
    },
  ],
  lineByLine: [
    { code: 'private int age;', note: 'Only accessible in the class.' },
    { code: 'setAge(...) with a check', note: 'Controlled change.' },
    { code: 'List.copyOf(members)', note: 'Read-only copy.' },
    { code: 'final class + final fields', note: 'Immutable class.' },
  ],
  realWorld: [
    'Every class in business applications.',
    '`String`, `LocalDate` and `BigDecimal` are immutable.',
    'Libraries can change their inside without breaking users.',
  ],
  mistakes: [
    { mistake: 'Generating getters and setters for all fields.', fix: 'This is an open field with more text. Offer only what is needed.' },
    { mistake: 'Returning internal lists.', fix: 'Return a copy or a read-only view.' },
    { mistake: '`final List` considered immutable.', fix: 'Only the reference is fixed. The content can change.' },
    { mistake: 'Checks in the caller instead of in the class.', fix: 'They are forgotten somewhere.' },
  ],
  bestPractices: [
    'Begin with `private` and open only for a reason.',
    'Prefer immutable classes and records.',
    'Offer actions instead of setters.',
    'Check in one place.',
    'Copy changeable objects when receiving and when handing out.',
  ],
  interview: [
    { level: 'beginner', question: 'What is encapsulation?', answer: 'The data of a class are hidden with `private`, and access takes place only through its methods. So the class can check values, and its inside can be changed later without the users noticing.' },
    { level: 'beginner', question: 'What are getters and setters for?', answer: 'A getter delivers the value of a private field, a setter changes it and can check the new value first. They should exist only for fields that really must be accessible from outside.' },
    { level: 'intermediate', question: 'How do you create an immutable class?', answer: 'Class `final`, all fields `private final`, values only in the constructor, no setters, and copies of changeable objects such as lists when receiving and handing out. Methods that change something return a new object. With a record, most of it is automatic.' },
    { level: 'intermediate', question: 'Why is a private field with a getter for a list not protected?', answer: 'The getter returns the reference to the same list. The caller can add and delete elements without the class noticing. Solution: `List.copyOf(list)` for a copy or `Collections.unmodifiableList(list)` for a read-only view, plus methods such as `addMember` with checks.' },
    { level: 'advanced', question: 'What does "Tell, don\'t ask" mean in connection with encapsulation?', answer: 'Instead of asking an object for its data and deciding outside, you tell it what to do. Not `if (account.getBalance() >= x) account.setBalance(account.getBalance() - x)`, but `account.withdraw(x)`. The rule is then in the class that owns the data, exists only once and cannot be forgotten. With several threads, the check and the change can also be locked together. Classes with only getters and setters, whose logic is in services, are called an anaemic model. For pure data transfer, such as DTOs, this is fine.' },
    { level: 'scenario', question: 'In a program, the age of a person is occasionally -1. There is a setter with a check. How is this possible?', answer: 'Perhaps there is another way: a constructor that sets the field directly without checking, a framework that sets fields through reflection, such as when loading from a database or JSON, a subclass with access to a `protected` field, or a method within the class. -1 also looks like a deliberate sign for "unknown". Search for all places that write to the field with the development environment, and set a breakpoint on the field itself. Let the constructor use the same check, make the field `final` if possible, represent "unknown" explicitly, and add a check in the database.' },
    { level: 'production', question: 'Your library has a public field "public int timeout" in seconds, used by 60 projects. Now milliseconds are needed. How do you proceed?', answer: 'Since the field is public, it cannot be changed without breaking others, and changing the meaning silently would be worst: 30 seconds would become 30 milliseconds. Add a new method `setTimeout(Duration)` with a clear unit, let the old field continue to work, and mark it as `@Deprecated(forRemoval = true)` with a hint to the replacement. Internally, convert and define which value applies if both are set. Inform the projects, offer an automatic conversion, for example with OpenRewrite, and remove the field only in the next main version. The lesson: never publish fields, and express units in types.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Encapsulating', task: 'Encapsulate a class with public fields and add checks for at least three fields.', expected: 'No invalid value can be set.' },
    { level: 'intermediate', title: 'Immutable', task: 'Write an immutable class `Address` with a method `withCity`.', expected: 'The original never changes.' },
    { level: 'advanced', title: 'Finding leaks', task: 'Find all places in a class with lists and arrays at which the inside can be changed from outside.', expected: 'Each leak has a test and is closed.' },
  ],
  quiz: [
    { question: 'Which access modifier do fields usually have?', options: ['public', 'protected', 'private', 'None'], answer: 2, explanation: 'Access takes place through methods.' },
    { question: 'What is fixed with private final List<String> list?', options: ['The content', 'The reference', 'The length', 'Everything'], answer: 1, explanation: 'Elements can still be added.' },
    { question: 'What does plus return in an immutable class Money?', options: ['this', 'void', 'A new object', 'null'], answer: 2, explanation: 'The old one remains unchanged.' },
  ],
  diagrams: [],
};
