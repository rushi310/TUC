import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'type-erasure',
  title: 'Type Erasure',
  level: 'intermediate',
  minutes: 15,
  summary: 'What is left of generics at run time, why new T() and instanceof List<String> do not work, and how to deal with it.',

  definition: [
    'Type erasure: the compiler checks the types, inserts casts and then removes the type parameters. At run time, `List<String>` is just `List`.',
  ],
  why: [
    'It explains a whole range of error messages and restrictions, and is a popular interview topic.',
  ],
  internals: [
    '`T` is replaced by its first bound, without a bound by `Object`.',
    'Reason: compatibility with code from before Java 5.',
    'Not possible: `new T()`, `new T[10]`, `x instanceof List<String>` (if not certain anyway), `T.class`, `static T value`, overloading `f(List<String>)` and `f(List<Integer>)`, generic exceptions.',
    'Unchecked warning: the compiler cannot check a cast to a generic type. If it is wrong, a `ClassCastException` follows later in another place (heap pollution).',
    'Solutions: pass a `Class<T>` or a `Supplier<T>`.',
    'Types in declarations remain in the class file and can be read by reflection: fields, methods, parent classes. This is what "super type tokens" use.',
    'Bridge methods are generated so that overriding works after erasure.',
  ],
  syntax: [
    {
      title: 'Before and after',
      level: 'intermediate',
      language: 'java',
      code: `// source code                                // after the compiler
class Box<T> { T value; }                     class Box { Object value; }
class Num<T extends Number> { T value; }      class Num { Number value; }
Box<String> b = new Box<>();                  Box b = new Box();
String s = b.value;                           String s = (String) b.value;`,
    },
  ],
  examples: [
    {
      title: 'The same class',
      level: 'beginner',
      language: 'java',
      filename: 'SameClass.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class SameClass {
    public static void main(String[] args) {
        List<String> texts = new ArrayList<>();
        List<Integer> numbers = new ArrayList<>();
        System.out.println(texts.getClass() == numbers.getClass());
        System.out.println(texts.getClass().getName());

        Object o = texts;
        System.out.println(o instanceof List<?>);
        // o instanceof List<String>      error: Object cannot be safely cast to List<String>
    }
}`,
      output: `true
java.util.ArrayList
true`,
      runnable: true,
      steps: [
        'At run time, there is only one class `ArrayList`.',
        'With `List<?>`, the check is possible, since nothing is claimed about the content.',
      ],
    },
    {
      title: 'Heap pollution',
      level: 'intermediate',
      language: 'java',
      filename: 'HeapPollution.java',
      code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class HeapPollution {
    @SuppressWarnings({"unchecked", "rawtypes"})
    static void sneakIn(List list) { list.add(42); }               // raw type: no check

    public static void main(String[] args) {
        List<String> names = new ArrayList<>(List.of("Asha"));
        sneakIn(names);
        System.out.println("size " + names.size());                // no error yet
        try {
            for (String name : names) System.out.println(name);    // here is the cast inserted by the compiler
        } catch (ClassCastException e) {
            System.out.println("Integer is not a String");
        }

        List<String> checked = Collections.checkedList(new ArrayList<>(), String.class);
        try { sneakIn(checked); } catch (ClassCastException e) { System.out.println("found when adding"); }
    }
}`,
      output: `size 2
Asha
Integer is not a String
found when adding`,
      runnable: true,
      steps: [
        'The error is reported far away from its cause.',
        '`checkedList` checks with each addition and helps in the search for the place.',
        'The warning "unchecked" would have pointed it out. Here it was suppressed.',
      ],
    },
    {
      title: 'Working around erasure',
      level: 'advanced',
      language: 'java',
      filename: 'TypeTokens.java',
      code: `import java.lang.reflect.Array;
import java.lang.reflect.ParameterizedType;
import java.lang.reflect.Type;
import java.util.*;
import java.util.function.Supplier;

public class TypeTokens {
    static <T> T create(Supplier<T> factory) { return factory.get(); }            // instead of new T()

    @SuppressWarnings("unchecked")
    static <T> T[] newArray(Class<T> type, int n) { return (T[]) Array.newInstance(type, n); }

    /** Different types, safely in one map: the key knows the type of the value. */
    static class Settings {
        private final Map<Class<?>, Object> values = new HashMap<>();
        <T> void put(Class<T> type, T value) { values.put(type, type.cast(value)); }
        <T> Optional<T> get(Class<T> type) { return Optional.ofNullable(type.cast(values.get(type))); }
    }

    /** An anonymous subclass keeps the type in its declaration, like TypeReference in Jackson. */
    static abstract class TypeRef<T> {
        final Type type = ((ParameterizedType) getClass().getGenericSuperclass()).getActualTypeArguments()[0];
    }

    static class Node<T> { void set(T value) {} }
    static class IntNode extends Node<Integer> { @Override void set(Integer value) {} }

    public static void main(String[] args) {
        System.out.println(create(ArrayList::new) + " " + newArray(String.class, 2).getClass().getSimpleName());
        Settings settings = new Settings();
        settings.put(String.class, "dark");
        settings.put(Integer.class, 14);
        System.out.println(settings.get(String.class).orElse("?").length() + " " + settings.get(Integer.class).orElse(0) + " " + settings.get(Double.class).isPresent());
        System.out.println(new TypeRef<List<String>>() {}.type);
        long bridges = Arrays.stream(IntNode.class.getDeclaredMethods()).filter(java.lang.reflect.Method::isBridge).count();
        System.out.println("methods called set: " + IntNode.class.getDeclaredMethods().length + ", of which bridge: " + bridges);
    }
}`,
      output: `[] String[]
4 14 false
java.util.List<java.lang.String>
methods called set: 2, of which bridge: 1`,
      runnable: true,
      steps: [
        '`Supplier<T>` is the simplest way to create objects of an unknown type.',
        '`Class<T>` carries the type into the run time and checks with `cast`.',
        'The anonymous subclass `new TypeRef<List<String>>() {}` stores the full type in its class file.',
        'The bridge method `set(Object)` forwards to `set(Integer)`, so that overriding works.',
      ],
    },
  ],
  lineByLine: [
    { code: 'List<String> → List', note: 'At run time, the parameter is missing.' },
    { code: 'Class<T> type', note: 'Carries the type into the run time.' },
    { code: 'Supplier<T>', note: 'Creates a T.' },
    { code: '@SuppressWarnings("unchecked")', note: 'Only with a justification and in the smallest place.' },
  ],
  realWorld: [
    'JSON libraries with `TypeReference`.',
    'Spring with `ParameterizedTypeReference`.',
    'Old code with raw types.',
  ],
  mistakes: [
    { mistake: 'Suppressing warnings for entire classes.', fix: 'Real errors are hidden. Only the line.' },
    { mistake: '`new T()`.', fix: 'Pass a `Supplier<T>`.' },
    { mistake: 'Two methods that differ only in `List<A>` and `List<B>`.', fix: '"name clash: same erasure". Use different names.' },
    { mistake: '`readValue(json, List.class)`.', fix: 'Delivers maps. Use `TypeReference`.' },
  ],
  bestPractices: [
    'Take unchecked warnings seriously.',
    'Use lists instead of generic arrays.',
    'Pass the type or a factory as a parameter.',
    'Avoid raw types.',
    'Use `@SafeVarargs` only if the array is only read.',
  ],
  interview: [
    { level: 'beginner', question: 'What is type erasure?', answer: 'The compiler checks generic types, inserts the necessary casts and then removes the parameters. In the bytecode, `List<String>` becomes `List`. At run time, the type of the elements is no longer known.' },
    { level: 'beginner', question: 'Why does new T() not work?', answer: 'At run time, it is not known what `T` is, as it was replaced by `Object` or its bound. In addition, not every type has a constructor without parameters. Instead, pass a `Supplier<T>` or a `Class<T>`.' },
    { level: 'intermediate', question: 'Why can two methods print(List<String>) and print(List<Integer>) not be in one class?', answer: 'After erasure, both have the signature `print(List)`, so the JVM could not distinguish them. The compiler reports "name clash: both methods have same erasure". Give them different names.' },
    { level: 'intermediate', question: 'What is heap pollution?', answer: 'A variable of a generic type refers to an object that contains elements of a different type, for example an `Integer` in a `List<String>`. It arises through raw types or unchecked casts. The `ClassCastException` occurs only later, when reading, far from the cause.' },
    { level: 'advanced', question: 'How can Jackson read a List<Customer> correctly although the type is erased?', answer: 'Erasure concerns objects and local types, but declarations remain in the class file. `new TypeReference<List<Customer>>() {}` creates an anonymous subclass whose parent is stated with its full type. With `getGenericSuperclass()`, the library reads `List<Customer>` and knows how to convert the elements. This is called a super type token. The same works for fields, method parameters and return types, which Spring uses to determine the type of a request body. A `List<Customer>` object itself does not know its element type.' },
    { level: 'scenario', question: 'A method <T> T load(String json) { return (T) mapper.readValue(json, Object.class); } works in the test but causes a ClassCastException in production. Explain it.', answer: 'The cast to `T` is unchecked and does nothing at run time. The method returns a map. In the test, the result was probably only output or compared with `equals`, so no cast was needed. In production, `Customer c = load(json)` inserts a cast at the caller, which fails. The method promises something it cannot keep. Solution: `<T> T load(String json, Class<T> type)`, and for generic types a `TypeReference<T>`. The suppressed warning was the hint. I search for further casts to type parameters.' },
    { level: 'production', question: 'After activating -Xlint:unchecked, a project shows 900 warnings. The team wants to suppress them all. What do you propose?', answer: 'Suppressing means hiding exactly those places at which a `ClassCastException` can arise somewhere else. I first group them: most come from a few causes, such as raw types in central classes. Correcting these often removes hundreds at once. Real unavoidable ones, for example generic arrays, get `@SuppressWarnings` on the individual line with a justification. I set the build so that the number must not increase, and new files must be free of warnings. I prioritise by risk: data from outside and shared containers first. For suspicious places, I use `Collections.checkedList` in the test environment. Progress is a number per week, and at the end `-Werror` is activated for this category.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Error messages', task: 'Provoke five restrictions of erasure and note the message and solution.', expected: 'Each solution compiles.' },
    { level: 'intermediate', title: 'Type-safe container', task: 'Extend `Settings` so that a default value is returned and the stored types are listed.', expected: 'Wrong types do not compile.' },
    { level: 'advanced', title: 'Type token', task: 'Write a `TypeRef` with `equals` and use it as a key in a map.', expected: '`List<String>` and `List<Integer>` are distinguished.' },
  ],
  quiz: [
    { question: 'What is List<String> at run time?', options: ['List<String>', 'String[]', 'List', 'Object only'], answer: 2, explanation: 'The parameter has been erased.' },
    { question: 'What do you use instead of new T()?', options: ['T.class', 'A Supplier<T>', '(T) null', 'instanceof'], answer: 1, explanation: 'The caller knows how to create the object.' },
    { question: 'When does the error of heap pollution appear?', options: ['When compiling', 'When adding', 'Only when reading the element', 'Never'], answer: 2, explanation: 'The cast is inserted at the caller.' },
  ],
  diagrams: [],
};
