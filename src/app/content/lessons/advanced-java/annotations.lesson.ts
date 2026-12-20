import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'annotations',
  title: 'Annotations',
  level: 'advanced',
  minutes: 30,
  summary: 'Metadata in the source code: built-in annotations, retention and target, your own annotations, and code that evaluates them.',

  definition: [
    'An annotation attaches structured information to a class, a method, a field, a parameter or another element. By itself it does nothing.',
    'It only has an effect if somebody reads it: the compiler, an annotation processor during compilation, or a program through reflection at runtime.',
  ],
  why: [
    'Configuration is located directly where it applies, for example `@Test` on the test method and not in a separate XML file.',
    'The compiler can check intentions. With `@Override`, a typing error in the method name becomes a compile error.',
  ],
  internals: [
    '`@Retention` determines how long the annotation lives: `SOURCE` until compilation, `CLASS` (the default) until the class file, `RUNTIME` until it can be read by reflection.',
    '`@Target` determines where it may be placed. Without it, it is allowed in all declaration contexts.',
    'Elements can only be primitive types, `String`, `Class`, enums, other annotations, or one-dimensional arrays of these. Values must be constants. `null` is not possible.',
    'At runtime, the JVM creates a proxy object that implements the annotation interface.',
    '`@Inherited` only works for annotations on classes, not on methods and not on interfaces.',
  ],
  syntax: [
    {
      title: 'Built-in annotations',
      level: 'beginner',
      language: 'java',
      code: `@Override public String toString() { return name; }
@Deprecated(since = "2.0", forRemoval = true) void oldMethod() { }
@SuppressWarnings("unchecked") List<String> names = (List<String>) raw;
@FunctionalInterface interface Rule { boolean test(String value); }
@SafeVarargs static <T> List<T> listOf(T... items) { return List.of(items); }`,
    },
    {
      title: 'Your own annotation',
      level: 'intermediate',
      language: 'java',
      code: `@Retention(RetentionPolicy.RUNTIME)
@Target({ElementType.METHOD, ElementType.TYPE})
public @interface Timed {
    String value() default "";       // may be written without a name: @Timed("load")
    long warnAfterMillis() default 500;
}`,
    },
    {
      title: 'Reading',
      level: 'advanced',
      language: 'java',
      code: `Timed timed = method.getAnnotation(Timed.class);
if (timed != null && millis > timed.warnAfterMillis()) warn(timed.value());`,
    },
  ],
  examples: [
    {
      title: 'What the compiler checks',
      level: 'beginner',
      language: 'java',
      filename: 'BuiltInAnnotations.java',
      code: `import java.util.*;

public class BuiltInAnnotations {
    @FunctionalInterface
    interface Discount { int apply(int price); }        // a second abstract method would be an error

    static class Animal { String sound() { return "..."; } }
    static class Dog extends Animal {
        @Override String sound() { return "woof"; }      // "sounds()" would be a compile error
    }

    @Deprecated(since = "2.0", forRemoval = true)
    static int oldPrice() { return 90; }

    @SafeVarargs
    static <T> List<T> listOf(T... items) { return List.of(items); }

    public static void main(String[] args) throws Exception {
        Discount half = price -> price / 2;
        System.out.println(half.apply(80));
        System.out.println(new Dog().sound());
        System.out.println(listOf("a", "b"));

        var method = BuiltInAnnotations.class.getDeclaredMethod("oldPrice");
        Deprecated info = method.getAnnotation(Deprecated.class);
        System.out.println("deprecated since " + info.since() + ", for removal: " + info.forRemoval());

        var sound = Dog.class.getDeclaredMethod("sound");
        System.out.println("@Override at runtime: " + sound.getAnnotations().length);
    }
}`,
      output: `40
woof
[a, b]
deprecated since 2.0, for removal: true
@Override at runtime: 0`,
      runnable: true,
      steps: [
        '`@Override` and `@FunctionalInterface` let the compiler check an intention.',
        '`@Deprecated` has the retention `RUNTIME`, so it can be read with its values.',
        '`@Override` has the retention `SOURCE` and is no longer present in the class file.',
      ],
    },
    {
      title: 'A small validator',
      level: 'intermediate',
      language: 'java',
      filename: 'MiniValidator.java',
      code: `import java.lang.annotation.*;
import java.lang.reflect.Field;
import java.util.*;

public class MiniValidator {
    @Retention(RetentionPolicy.RUNTIME) @Target(ElementType.FIELD)
    @interface Required { String message() default "is required"; }

    @Retention(RetentionPolicy.RUNTIME) @Target(ElementType.FIELD)
    @interface Range { int min() default 0; int max(); }

    static class Registration {
        @Required String name;
        @Required(message = "must be given for the invoice") String city;
        @Range(min = 18, max = 120) int age;
        Registration(String name, String city, int age) { this.name = name; this.city = city; this.age = age; }
    }

    static List<String> validate(Object target) throws IllegalAccessException {
        List<String> errors = new ArrayList<>();
        for (Field field : target.getClass().getDeclaredFields()) {
            field.setAccessible(true);
            Object value = field.get(target);

            Required required = field.getAnnotation(Required.class);
            if (required != null && (value == null || value.toString().isBlank())) {
                errors.add(field.getName() + " " + required.message());
            }
            Range range = field.getAnnotation(Range.class);
            if (range != null && value instanceof Integer n && (n < range.min() || n > range.max())) {
                errors.add(field.getName() + " must be between " + range.min() + " and " + range.max());
            }
        }
        return errors;
    }

    public static void main(String[] args) throws Exception {
        System.out.println(validate(new Registration("Asha", "Pune", 30)));
        validate(new Registration(" ", null, 12)).forEach(System.out::println);
    }
}`,
      output: `[]
name is required
city must be given for the invoice
age must be between 18 and 120`,
      runnable: true,
      steps: [
        'The annotations only contain data. The method `validate` gives them their meaning.',
        '`getAnnotation` returns `null` if the annotation is missing.',
        'Jakarta Validation works according to the same principle, but with many more rules and cached metadata.',
      ],
    },
    {
      title: 'A tiny test runner',
      level: 'advanced',
      language: 'java',
      filename: 'TinyTestRunner.java',
      code: `import java.lang.annotation.*;
import java.lang.reflect.*;
import java.util.*;

public class TinyTestRunner {
    @Retention(RetentionPolicy.RUNTIME) @Target(ElementType.METHOD)
    @interface Check {
        Class<? extends Throwable> expected() default None.class;
        class None extends Throwable { }
    }

    @Retention(RetentionPolicy.RUNTIME) @Target(ElementType.METHOD) @Repeatable(Tags.class)
    @interface Tag { String value(); }

    @Retention(RetentionPolicy.RUNTIME) @Target(ElementType.METHOD)
    @interface Tags { Tag[] value(); }

    static class CalculatorChecks {
        @Check @Tag("fast") @Tag("math") void adds() { if (1 + 1 != 2) throw new AssertionError("sum"); }
        @Check(expected = ArithmeticException.class) void dividesByZero() { int x = 1 / Integer.parseInt("0"); }
        @Check void wrong() { throw new AssertionError("expected 5 but was 4"); }
        void helper() { throw new IllegalStateException("never called"); }
    }

    static String run(Method method) throws ReflectiveOperationException {
        Class<? extends Throwable> expected = method.getAnnotation(Check.class).expected();
        Object instance = method.getDeclaringClass().getDeclaredConstructor().newInstance();
        try {
            method.invoke(instance);
            return expected == Check.None.class ? "ok" : "FAILED: no " + expected.getSimpleName();
        } catch (InvocationTargetException e) {
            return expected.isInstance(e.getCause()) ? "ok" : "FAILED: " + e.getCause().getMessage();
        }
    }

    public static void main(String[] args) throws Exception {
        List<Method> checks = Arrays.stream(CalculatorChecks.class.getDeclaredMethods())
            .filter(m -> m.isAnnotationPresent(Check.class))
            .sorted(Comparator.comparing(Method::getName)).toList();
        for (Method m : checks) {
            List<String> tags = Arrays.stream(m.getAnnotationsByType(Tag.class)).map(Tag::value).toList();
            System.out.println(m.getName() + " " + tags + " " + run(m));
        }
    }
}`,
      output: `adds [fast, math] ok
dividesByZero [] ok
wrong [] FAILED: expected 5 but was 4`,
      runnable: true,
      steps: [
        'The runner finds the methods through the annotation, not through the name. `helper` is ignored.',
        'Because `null` is not allowed as a value, the class `None` serves as the marker for "nothing expected".',
        '`@Repeatable` needs a container annotation. `getAnnotationsByType` also finds the repeated ones.',
        'Each check gets a new instance, the same as with JUnit.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Retention(RetentionPolicy.RUNTIME)', note: 'Without this line, the retention is `CLASS`, and `getAnnotation` always returns `null`.' },
    { code: 'String value() default "";', note: 'If the only element you set is called `value`, the name can be omitted in use: `@Timed("load")`.' },
  ],
  realWorld: [
    'Jakarta Validation checks `@NotBlank` and `@Size` on a DTO. Spring maps `@GetMapping` to a URL. Lombok and MapStruct generate code during compilation.',
  ],
  mistakes: [
    { mistake: 'Expecting that `@Transactional` or `@NotNull` works simply because it is present.', fix: 'Something has to process it: a Spring proxy or a validator that is called.' },
    { mistake: 'Forgetting the retention on your own annotation.', fix: 'Write `RUNTIME` if you want to read it through reflection.' },
    { mistake: 'Annotating an interface method and searching for it on the implementation.', fix: 'Method annotations are not inherited; search in the interface as well, or use the utilities of the framework.' },
  ],
  bestPractices: [
    'Always state `@Retention` and `@Target` explicitly.',
    'Keep annotations purely descriptive. The logic belongs in the code that processes them.',
    'Use `@SuppressWarnings` on the smallest possible element and with a comment giving the reason.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an annotation in Java?', answer: 'Structured metadata on a program element. It does not change the behaviour by itself; a compiler, processor or program must evaluate it.' },
    { level: 'beginner', question: 'Why should you always write `@Override`?', answer: 'The compiler then checks whether a method is really overridden. Typing errors and wrong parameters are noticed immediately and do not create a new method by accident.' },
    { level: 'intermediate', question: 'Explain the three retention policies.', answer: '`SOURCE` is dropped by the compiler, `CLASS` is in the class file but not available at runtime, and `RUNTIME` can be read through reflection.' },
    { level: 'intermediate', question: 'Which types can the elements of an annotation have?', answer: 'Primitive types, `String`, `Class`, enums, other annotations, and one-dimensional arrays of these. The values must be compile-time constants and cannot be `null`.' },
    { level: 'advanced', question: 'How does an annotation processor differ from reflection?', answer: 'A processor runs during compilation and can generate source files or report errors. It costs nothing at runtime. Reflection works in the running program and finds errors only then.' },
    { level: 'scenario', question: 'Your own annotation is on the method, but `getAnnotation` returns `null`. What do you check?', answer: 'First the retention, then whether I have the right `Method` object: perhaps it comes from a proxy or an overriding method that does not have the annotation.' },
    { level: 'production', question: 'A team wants to mark methods that contain sensitive parameters so that they do not appear in the log. How do you do that?', answer: 'I define `@Sensitive` with `RUNTIME` and `PARAMETER`, evaluate it centrally in the logging aspect, mask by default if there are doubts, and secure it with a test.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Column mapping', task: 'Create `@Column(name)` and write a method that builds an `INSERT` statement with placeholders from the annotated fields of an object.', expected: 'For a user with two annotated fields, `INSERT INTO users (user_name, email) VALUES (?, ?)` is created; fields without the annotation are missing.' },
    { level: 'intermediate', title: 'MaxLength', task: 'Extend the mini validator with `@MaxLength(int)` for strings.', expected: 'A text that is too long leads to exactly one message with the field name and the limit; `null` is not reported.' },
    { level: 'advanced', title: 'Retention test', task: 'Put three annotations with different retention on a class and list them through reflection.', expected: 'Only the one with `RUNTIME` appears; you explain where the other two ended up.' },
  ],
  quiz: [
    { question: 'What is the default retention?', options: ['SOURCE', 'CLASS', 'RUNTIME'], answer: 1, explanation: 'Without `@Retention`, the annotation is in the class file but is not available through reflection.' },
    { question: 'Which value is not permitted in an annotation?', options: ['String.class', '{"a", "b"}', 'null'], answer: 2, explanation: 'Values must be constants; `null` is excluded, therefore special default values are used.' },
    { question: 'What does `@FunctionalInterface` do?', options: ['The compiler checks that there is exactly one abstract method', 'It makes the interface usable as a lambda for the first time', 'It generates an implementation'], answer: 0, explanation: 'Every interface with exactly one abstract method can be used as a lambda; the annotation only secures this.' },
  ],
  diagrams: [],
};
