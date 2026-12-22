import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'enums',
  title: 'Enums',
  level: 'advanced',
  minutes: 15,
  summary: 'Fixed sets of values as a type: constants with fields and methods, EnumMap and EnumSet, and safe conversion.',

  definition: [
    'An enum is a class with a fixed number of named objects: `enum Day { MON, TUE }`.',
  ],
  why: [
    'Texts such as "PAID" can contain typing errors, and numbers such as 3 say nothing. An enum permits only valid values.',
  ],
  internals: [
    'Each constant is a unique object. Comparison with `==` is safe.',
    'Inherited methods: `name()`, `ordinal()`, `compareTo`. Static: `values()`, `valueOf(text)`.',
    'Constants can have fields, a constructor (always private) and methods, even their own implementation per constant.',
    'Enums can implement interfaces but cannot extend a class.',
    '`EnumSet` and `EnumMap` are very fast and keep the order of declaration.',
    'Do not store `ordinal()`: it changes when constants are inserted.',
    '`valueOf` throws an `IllegalArgumentException` for unknown texts.',
    'A `switch` expression over an enum is checked for completeness.',
    'An enum with one constant is a simple, safe singleton.',
  ],
  syntax: [
    {
      title: 'Structure',
      level: 'advanced',
      language: 'java',
      code: `enum Planet {
    EARTH(5.97e24, 6.37e6), MARS(6.42e23, 3.39e6);
    private final double mass, radius;
    Planet(double mass, double radius) { this.mass = mass; this.radius = radius; }
    double gravity() { return 6.674e-11 * mass / (radius * radius); }
}
Planet p = Planet.valueOf("MARS");
for (Planet x : Planet.values()) System.out.println(x + " " + x.ordinal());`,
    },
  ],
  examples: [
    {
      title: 'Constants as a type',
      level: 'beginner',
      language: 'java',
      filename: 'EnumBasics.java',
      code: `public class EnumBasics {
    enum Status { NEW, PAID, SENT }

    static String text(Status status) {
        return switch (status) {
            case NEW -> "waiting for payment";
            case PAID -> "being packed";
            case SENT -> "on its way";
        };
    }

    public static void main(String[] args) {
        Status s = Status.PAID;
        System.out.println(s + " " + s.ordinal() + " " + (s == Status.PAID) + " " + text(s));
        for (Status x : Status.values()) System.out.print(x.name().toLowerCase() + " ");
        System.out.println();
        System.out.println(Status.valueOf("SENT").compareTo(Status.NEW));
        try { Status.valueOf("sent"); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `PAID 1 true being packed
new paid sent
2
No enum constant EnumBasics.Status.sent`,
      runnable: true,
      steps: [
        '`compareTo` compares the position in the declaration.',
        '`valueOf` pays attention to upper and lower case.',
      ],
    },
    {
      title: 'Fields, methods and transitions',
      level: 'intermediate',
      language: 'java',
      filename: 'OrderStatus.java',
      code: `import java.util.*;

public class OrderStatus {
    enum Status {
        NEW("N"), PAID("P"), SENT("S"), CANCELLED("C");

        private static final Map<String, Status> BY_CODE = new HashMap<>();
        static { for (Status s : values()) BY_CODE.put(s.code, s); }

        private final String code;                                           // stable value for the database
        Status(String code) { this.code = code; }
        String code() { return code; }

        static Optional<Status> fromCode(String code) { return Optional.ofNullable(BY_CODE.get(code)); }

        Set<Status> next() {
            return switch (this) {
                case NEW -> EnumSet.of(PAID, CANCELLED);
                case PAID -> EnumSet.of(SENT, CANCELLED);
                case SENT, CANCELLED -> EnumSet.noneOf(Status.class);
            };
        }
        Status changeTo(Status target) {
            if (!next().contains(target)) throw new IllegalStateException(this + " cannot become " + target);
            return target;
        }
    }

    public static void main(String[] args) {
        Status s = Status.NEW.changeTo(Status.PAID).changeTo(Status.SENT);
        System.out.println(s + " code " + s.code() + " next " + s.next());
        System.out.println(Status.fromCode("P") + " " + Status.fromCode("X"));
        try { Status.NEW.changeTo(Status.SENT); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `SENT code S next []
Optional[PAID] Optional.empty
NEW cannot become SENT`,
      runnable: true,
      steps: [
        'The own code is independent of the name and the position. Both may change without affecting stored data.',
        'The rules for transitions belong to the type and apply everywhere.',
      ],
    },
    {
      title: 'Behaviour per constant, EnumMap and singleton',
      level: 'advanced',
      language: 'java',
      filename: 'EnumAdvanced.java',
      code: `import java.util.*;
import java.util.function.IntBinaryOperator;
import java.util.stream.*;

public class EnumAdvanced {
    enum Operation implements IntBinaryOperator {
        PLUS("+") { @Override public int applyAsInt(int a, int b) { return a + b; } },
        TIMES("*") { @Override public int applyAsInt(int a, int b) { return a * b; } };
        final String symbol; Operation(String symbol) { this.symbol = symbol; }
    }
    enum Day { MON, TUE, WED, THU, FRI, SAT, SUN; boolean isWeekend() { return this == SAT || this == SUN; } }
    enum Permission { READ, WRITE, DELETE }
    enum IdGenerator { INSTANCE; private int next = 1; synchronized int next() { return next++; } }        // singleton
    record Task(String title, Day day) {}

    public static void main(String[] args) {
        for (Operation o : Operation.values()) System.out.println("6 " + o.symbol + " 7 = " + o.applyAsInt(6, 7));

        Map<Day, List<String>> plan = Stream.of(new Task("shop", Day.SAT), new Task("report", Day.MON), new Task("clean", Day.SAT))
            .collect(Collectors.groupingBy(Task::day, () -> new EnumMap<>(Day.class), Collectors.mapping(Task::title, Collectors.toList())));
        System.out.println(plan);

        Set<Day> work = EnumSet.range(Day.MON, Day.FRI), free = EnumSet.complementOf(EnumSet.copyOf(work));
        System.out.println(free + " " + Arrays.stream(Day.values()).filter(Day::isWeekend).count());

        EnumSet<Permission> editor = EnumSet.of(Permission.READ, Permission.WRITE);
        System.out.println(editor.contains(Permission.DELETE) + " " + editor.containsAll(EnumSet.of(Permission.READ)));
        IdGenerator.INSTANCE.next();
        System.out.println(IdGenerator.INSTANCE.next() + " " + Operation.PLUS.getDeclaringClass().getSimpleName() + " " + (Operation.PLUS.getClass() == Operation.class));
    }
}`,
      output: `6 + 7 = 13
6 * 7 = 42
{MON=[report], SAT=[shop, clean]}
[SAT, SUN] 2
false true
2 Operation false`,
      runnable: true,
      steps: [
        'Each constant with its own body is an anonymous subclass, therefore `getClass()` is different. Use `getDeclaringClass()`.',
        '`EnumMap` sorts in the order of declaration, so Monday before Saturday.',
        '`EnumSet` replaces bit operations with permissions and is just as fast.',
      ],
    },
  ],
  lineByLine: [
    { code: 'enum Status { NEW("N"); ... }', note: 'Constant with a field.' },
    { code: 'Status.values()', note: 'All constants.' },
    { code: 'EnumSet.of(...) / new EnumMap<>(X.class)', note: 'Fast collections.' },
    { code: 's == Status.PAID', note: 'Safe comparison, also with `null`.' },
  ],
  realWorld: [
    'Status, roles, currencies and units.',
    'Configuration with fixed options.',
    'JPA with `@Enumerated(EnumType.STRING)` or a converter.',
  ],
  mistakes: [
    { mistake: 'Storing `ordinal()`.', fix: 'After inserting a constant, all data is wrong. Store the name or a code.' },
    { mistake: 'Renaming a constant whose name is stored.', fix: 'Old data can no longer be read. Use your own code.' },
    { mistake: 'Passing a text from outside directly to `valueOf`.', fix: 'Catch the exception or use `fromCode`.' },
    { mistake: 'Changeable fields in constants.', fix: 'They are shared by the whole application. Use `final`.' },
  ],
  bestPractices: [
    'Enum instead of text or number constants.',
    'Own stable code for storage and interfaces.',
    'Put rules for the values in the enum.',
    'Use `EnumMap` and `EnumSet`.',
    'Omit `default` in switch expressions.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an enum?', answer: 'A type with a fixed set of named constants, such as `enum Size { S, M, L }`. A variable of this type can only have one of these values, which is checked by the compiler.' },
    { level: 'beginner', question: 'How do you compare two enum values?', answer: 'With `==`, since each constant exists only once. This is also safe with `null`, and the compiler reports comparisons between different enum types. `equals` works as well.' },
    { level: 'intermediate', question: 'Can an enum have fields, constructors and methods?', answer: 'Yes. Constants can pass values to a constructor, which is always private. Methods can use these fields, and each constant can even implement a method in its own way.' },
    { level: 'intermediate', question: 'What are EnumSet and EnumMap?', answer: 'Collections for enum values or with enum keys. Internally, they use bits or an array with the position, so they are faster and smaller than `HashSet` and `HashMap`, and keep the order of declaration.' },
    { level: 'advanced', question: 'Why should you not store the ordinal of an enum in the database, and what is the best alternative?', answer: '`ordinal()` is only the position in the source code. Whoever inserts or rearranges a constant silently changes the meaning of all stored numbers. `EnumType.STRING` stores the name, which is readable but breaks when renaming. The most robust is an own short code that is unchangeable by agreement, with an `AttributeConverter` and a clear behaviour for unknown values. In addition, a check constraint in the database helps. A test that compares all codes with a fixed list prevents accidental changes.' },
    { level: 'scenario', question: 'After adding the status RETURNED between PAID and SENT, all sent orders appear as "returned". Explain and correct it.', answer: 'The database stores the position. SENT was 2, and now 2 is RETURNED. Immediately go back to the previous version, as long as no new data has been written. Then switch to a code or name: add a new column, convert the old numbers with the old order, switch the code and later delete the old column. If orders were already stored with the new version, they must be distinguished by the time of the deployment. I write a test that fixes the codes, and search for further enums stored with `ORDINAL`, which is the default of JPA if nothing is stated.' },
    { level: 'production', question: 'Your service receives status values from a partner as text. When they introduce a new value, your processing stops completely. How do you design this robustly?', answer: '`valueOf` or the JSON library throws an exception for unknown values, and the entire message fails. I separate the foreign representation from my own: the text is first taken over, then converted with a method that returns an `Optional` or a value `UNKNOWN`. I decide professionally what happens with unknown ones: ignore, set aside for checking or reject. The message is kept, so it can be processed again after an extension. With Jackson, there is `@JsonEnumDefaultValue`. I log and count unknown values with an alarm, so the new value is noticed on the first day. In the contract with the partner, we agree that new values can be added and are announced. The internal enum stays strict, so that `switch` expressions remain complete.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Coins', task: 'Write an enum for coins with their value, and calculate the change with the fewest coins.', expected: '187 cents are divided correctly.' },
    { level: 'intermediate', title: 'State machine', task: 'Write an enum for a task with permitted transitions and a method that finds all reachable states.', expected: 'Forbidden transitions throw an exception.' },
    { level: 'advanced', title: 'Converter', task: 'Write safe conversions from text, code and number, each with handling of unknown values.', expected: 'No exception reaches the caller unexpectedly.' },
  ],
  quiz: [
    { question: 'What should be stored in the database?', options: ['ordinal()', 'hashCode()', 'A stable code or the name', 'toString() in the local language'], answer: 2, explanation: 'The position changes.' },
    { question: 'Which collection is the best for enum keys?', options: ['HashMap', 'TreeMap', 'EnumMap', 'LinkedHashMap'], answer: 2, explanation: 'Fast and in the order of declaration.' },
    { question: 'Can an enum extend a class?', options: ['Yes, any', 'No, but it can implement interfaces', 'Only Object explicitly', 'Only other enums'], answer: 1, explanation: 'It already extends `java.lang.Enum`.' },
  ],
  diagrams: [],
};
