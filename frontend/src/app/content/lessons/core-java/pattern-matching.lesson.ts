import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'pattern-matching',
  title: 'Pattern Matching',
  level: 'advanced',
  minutes: 15,
  summary: 'Checking and taking apart in one step: instanceof patterns, patterns in switch with conditions, and nested record patterns.',

  definition: [
    'A pattern checks whether a value has a certain form, and binds its parts to variables if it matches.',
  ],
  why: [
    'Checking, casting and reading fields used to be three steps with three possibilities for errors.',
  ],
  internals: [
    '`instanceof` pattern (Java 16): `if (o instanceof String s)`.',
    'Patterns in `switch` (Java 21): `case Integer i -> ...`, with `when` for conditions.',
    'Record patterns (Java 21): `case Point(int x, int y)`, can be nested, with `var`.',
    '`case null` handles `null`, `case null, default` both.',
    'Order: a pattern that covers everything from a later one leads to the error "dominated by a preceding case label".',
    'Completeness: required with expressions and when patterns are used.',
    'The scope follows the logic: the variable exists where the match is certain.',
    'Unnamed `_` (Java 22) for parts that are not needed. Not available in Java 21 without preview.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'advanced',
      language: 'java',
      code: `if (o instanceof String s && s.length() > 3) use(s);
if (!(o instanceof Integer i)) return 0;        // i is valid from here

String text = switch (o) {
    case null -> "nothing";
    case Integer i when i > 100 -> "large";
    case Integer i -> "number " + i;
    case Point(int x, int y) -> x + "/" + y;
    default -> "other";
};`,
    },
  ],
  examples: [
    {
      title: 'instanceof with a variable',
      level: 'beginner',
      language: 'java',
      filename: 'InstanceofPattern.java',
      code: `import java.util.List;

public class InstanceofPattern {
    static int size(Object o) {
        if (o instanceof String s) return s.length();
        if (o instanceof List<?> list && !list.isEmpty()) return list.size();
        if (!(o instanceof Integer number)) return -1;
        return number;                                             // valid, since the method would otherwise have ended
    }

    public static void main(String[] args) {
        for (Object o : new Object[] {"text", List.of(1, 2), List.of(), 42}) System.out.print(size(o) + " ");
        System.out.println(size(null));
    }
}`,
      output: `4 2 -1 42 -1`,
      runnable: true,
      steps: [
        'The variable on the right of `&&` can already be used, as the left side was true.',
        'After `if (!(... number)) return`, `number` is available in the rest of the method.',
        '`null` never matches.',
      ],
    },
    {
      title: 'switch with conditions',
      level: 'intermediate',
      language: 'java',
      filename: 'SwitchPatterns.java',
      code: `import java.time.LocalDate;

public class SwitchPatterns {
    static String format(Object value) {
        return switch (value) {
            case null -> "-";
            case Boolean b -> b ? "yes" : "no";
            case Integer i when i < 0 -> "(" + -i + ")";
            case Integer i -> String.valueOf(i);
            case Double d -> String.format(java.util.Locale.ROOT, "%.2f", d);
            case String s when s.isBlank() -> "empty";
            case String s -> "'" + s + "'";
            case LocalDate date -> date.getDayOfMonth() + "." + date.getMonthValue() + ".";
            case int[] numbers -> numbers.length + " numbers";
            default -> value.getClass().getSimpleName();
        };
    }

    public static void main(String[] args) {
        Object[] values = {null, true, -5, 7, 2.345, " ", "Java", LocalDate.of(2026, 3, 1), new int[3], new StringBuilder()};
        StringBuilder out = new StringBuilder();
        for (Object v : values) out.append(format(v)).append(" | ");
        System.out.println(out);
    }
}`,
      output: `- | yes | (5) | 7 | 2.35 | empty | 'Java' | 1.3. | 3 numbers | StringBuilder |`,
      runnable: true,
      steps: [
        'The case with the condition must come before the general one of the same type.',
        'Without `case null`, a `NullPointerException` would be thrown.',
        '`%.2f` rounds 2.345 to 2.35 (half up).',
      ],
    },
    {
      title: 'Nested records',
      level: 'advanced',
      language: 'java',
      filename: 'NestedPatterns.java',
      code: `import java.util.*;

public class NestedPatterns {
    sealed interface Json permits Obj, Arr, Str, Num {}
    record Obj(Map<String, Json> fields) implements Json {}
    record Arr(List<Json> items) implements Json {}
    record Str(String value) implements Json {}
    record Num(double value) implements Json {}

    static String print(Json json) {
        return switch (json) {
            case Str(var s) -> "\\"" + s.replace("\\"", "\\\\\\"") + "\\"";
            case Num(var n) when n == Math.rint(n) -> String.valueOf((long) n);
            case Num(var n) -> String.valueOf(n);
            case Arr(var items) when items.isEmpty() -> "[]";
            case Arr(var items) -> items.stream().map(NestedPatterns::print).toList().toString();
            case Obj(var fields) -> { StringJoiner j = new StringJoiner(", ", "{", "}"); new TreeMap<>(fields).forEach((k, v) -> j.add("\\"" + k + "\\": " + print(v))); yield j.toString(); }
        };
    }

    record Point(int x, int y) {}
    record Line(Point from, Point to) {}
    static String direction(Object o) {
        return switch (o) {
            case Line(Point(var x1, var y1), Point(var x2, var y2)) when x1 == x2 && y1 == y2 -> "point";
            case Line(Point(var x1, var y1), Point(var x2, var y2)) when y1 == y2 -> "horizontal, length " + Math.abs(x2 - x1);
            case Line(Point(var x1, var y1), Point to) -> "other, from " + x1;      // Point from would also match null
            default -> "no line";
        };
    }

    record Pair(Json left, Json right) {}
    static boolean sameKind(Json a, Json b) {
        return switch (new Pair(a, b)) {                         // two values at the same time
            case Pair(Num l, Num r) -> true;
            case Pair(Str l, Str r) -> true;
            case Pair(var l, var r) -> l.getClass() == r.getClass();
        };
    }

    public static void main(String[] args) {
        Json doc = new Obj(Map.of("name", new Str("Asha"), "points", new Arr(List.of(new Num(1), new Num(2.5))), "tags", new Arr(List.of())));
        System.out.println(print(doc));
        System.out.println(direction(new Line(new Point(1, 2), new Point(6, 2))) + " | " + direction(new Line(new Point(1, 2), new Point(3, 4))) + " | " + direction(new Line(null, new Point(0, 0))));
        System.out.println(sameKind(new Num(1), new Num(2)) + " " + sameKind(new Num(1), new Str("1")));
    }
}`,
      output: `{"name": "Asha", "points": [1, 2.5], "tags": []}
horizontal, length 5 | other, from 1 | no line
true false`,
      runnable: true,
      steps: [
        'The structure of the data can be seen in the pattern.',
        '`Line(null, ...)` does not match `Line(Point(...), ...)`, since a nested record pattern does not match `null`. It falls into `default`. A type pattern nested in a record would match `null` if it covers the component type completely: `Line(Point from, Point to)` would accept `Line(null, ...)` and `from.x()` would throw, which is why the third case deconstructs `from` as well.',
        'Combining two values in a record allows deciding by both.',
      ],
    },
  ],
  lineByLine: [
    { code: 'o instanceof String s', note: 'Check and variable.' },
    { code: 'case Integer i when i > 100', note: 'Pattern with a condition.' },
    { code: 'case Point(int x, int y)', note: 'Takes a record apart.' },
    { code: 'case null, default', note: 'Both together.' },
  ],
  realWorld: [
    'Evaluating messages, JSON and syntax trees.',
    'Implementing `equals`.',
    'Handling results of sealed types.',
  ],
  mistakes: [
    { mistake: 'General case before the special one.', fix: 'Compile error "dominated". Special ones first.' },
    { mistake: 'Patterns over open hierarchies with many types.', fix: 'Polymorphism is usually better.' },
    { mistake: 'Long `when` conditions.', fix: 'Extract a method.' },
    { mistake: 'Expecting that patterns call your own methods.', fix: 'Only types and records can be taken apart.' },
  ],
  bestPractices: [
    'Combine with sealed types and records.',
    'Handle `null` deliberately.',
    'Keep the branches short.',
    'Avoid `default` with sealed types.',
    'Use meaningful variable names in patterns.',
  ],
  interview: [
    { level: 'beginner', question: 'What is pattern matching in Java?', answer: 'Checking the form of a value and binding its parts to variables in one step. Example: `if (o instanceof String s)` checks the type and provides `s` as a `String` without a cast.' },
    { level: 'beginner', question: 'What is the advantage over instanceof with a cast?', answer: 'The type is only stated once, so check and cast cannot deviate from each other. The code is shorter, and the variable is only valid where the check was successful.' },
    { level: 'intermediate', question: 'What does when do in a switch?', answer: 'It adds a condition to a pattern: `case Integer i when i > 100`. The branch is chosen only if both the type and condition match. Otherwise the next ones are checked.' },
    { level: 'intermediate', question: 'What are record patterns?', answer: 'With them, a record is taken apart directly: `case Point(int x, int y)` binds the components to variables. They can be nested, for example `case Line(Point(var x, var y), var to)`.' },
    { level: 'advanced', question: 'How does the compiler check completeness and dominance?', answer: 'Completeness: a `switch` expression, or one with patterns, must cover every possible value. This is fulfilled by `default`, an unconditional pattern for the type, or all permitted subtypes of a sealed type, also in nested records. Cases with `when` do not count, as the condition could be false, unless it is constantly true. Dominance: a case that covers all values of a later one, such as `CharSequence` before `String`, makes it unreachable and is an error. If a new variant appears at run time through separately compiled code, a `MatchException` is thrown.' },
    { level: 'scenario', question: 'A colleague replaces all polymorphic methods with a large switch with patterns, "because it is modern". How do you respond?', answer: 'Both have their place. I ask who extends what. If types are added by several teams, every new one would need changes in the central switch, and methods in the types would be better. If the types are fixed data and the operation does not belong to them, for example converting them into HTML, the switch outside is right, so the data does not depend on HTML. I suggest deciding by example and leaving working polymorphism. If a switch is used, then with a sealed type without `default`.' },
    { level: 'production', question: 'After an update, a service fails with MatchException in a switch without default. How did this happen, and how do you prevent it?', answer: 'A sealed type from a shared library received a new variant, and the service was run with the new library but not recompiled. The compiler had generated a branch that throws an exception for unknown values. Immediately go back to the old library, then compile against the new one, whereby the compiler shows the incomplete place. Prevention: always build services with the versions with which they run, and treat new variants as a breaking change with a new main version. For messages between services, do not transfer sealed types directly, but a versioned format with a defined behaviour for unknown types, such as ignoring and logging. A contract test with an unknown variant belongs in the pipeline.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Formatting', task: 'Write a method that outputs any value in a readable way, with at least eight patterns.', expected: '`null`, empty texts and lists are handled.' },
    { level: 'intermediate', title: 'Evaluating JSON', task: 'Write a search by path such as "user.address.city" for the JSON type.', expected: 'Missing parts deliver an empty result.' },
    { level: 'advanced', title: 'Simplifying', task: 'Simplify arithmetic expressions with nested patterns: x + 0, x * 1, x * 0.', expected: 'Rules also apply within nested expressions.' },
  ],
  quiz: [
    { question: 'Since which version are patterns in switch final?', options: ['11', '16', '17', '21'], answer: 3, explanation: '`instanceof` patterns have existed since 16.' },
    { question: 'Which order is right?', options: ['case Integer i, then case Integer i when i > 5', 'case Integer i when i > 5, then case Integer i', 'Any', 'default first'], answer: 1, explanation: 'The special case first.' },
    { question: 'What happens without case null if the value is null?', options: ['default is executed', 'The switch is skipped', 'A NullPointerException', 'The first case is executed'], answer: 2, explanation: '`case null` must be stated explicitly.' },
  ],
  diagrams: [],
};
