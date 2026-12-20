import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'reflection',
  title: 'Reflection',
  level: 'advanced',
  minutes: 30,
  summary: 'Inspecting classes at runtime and calling their members: how frameworks do it, what it costs, and where the module system sets limits.',

  definition: [
    'Reflection is the ability of a program to examine classes, fields, methods and constructors at runtime and to use them without knowing them at compile time.',
    'The entry point is the `Class` object. The JVM keeps exactly one per loaded class and class loader.',
  ],
  why: [
    'Frameworks cannot know your classes in advance. Spring creates your beans, Hibernate fills your entities and JUnit calls your test methods through reflection.',
    'In normal application code it is rarely the right tool, because the compiler can no longer help.',
  ],
  internals: [
    '`getFields()` and `getMethods()` return the public members including inherited ones. `getDeclaredFields()` and `getDeclaredMethods()` return all members of this class only, whatever their access level.',
    '`setAccessible(true)` switches off the access check. Since Java 9, it throws an `InaccessibleObjectException` if the target package is not opened to your module.',
    '`Method.invoke` wraps every exception of the called method in an `InvocationTargetException`. The real one is in `getCause()`.',
    'Since Java 18 (JEP 416), core reflection is implemented with method handles. Calls are fast after warm-up, but arguments are still boxed and packed into an array.',
  ],
  syntax: [
    {
      title: 'Three ways to a Class object',
      level: 'beginner',
      language: 'java',
      code: `Class<String> a = String.class;                 // known at compile time
Class<?> b = "text".getClass();                 // from an object
Class<?> c = Class.forName("java.lang.String"); // from a name`,
    },
    {
      title: 'Create, call, read',
      level: 'intermediate',
      language: 'java',
      code: `Object user = type.getDeclaredConstructor(String.class).newInstance("Asha");
Object result = type.getMethod("greet", String.class).invoke(user, "Hello");
Field field = type.getDeclaredField("name");
field.setAccessible(true);
Object value = field.get(user);`,
    },
    {
      title: 'Opening a package for reflection',
      level: 'advanced',
      language: 'java',
      code: `// module-info.java
module shop.app {
    requires com.fasterxml.jackson.databind;
    opens shop.app.dto to com.fasterxml.jackson.databind;
}`,
    },
  ],
  examples: [
    {
      title: 'Describing a class',
      level: 'beginner',
      language: 'java',
      filename: 'DescribeClass.java',
      code: `import java.lang.reflect.*;
import java.util.*;

public class DescribeClass {
    static class Account {
        public String owner;
        private int balance;
        public int getBalance() { return balance; }
        private void audit() { }
    }

    public static void main(String[] args) {
        Class<?> type = Account.class;
        System.out.println(type.getSimpleName() + " extends " + type.getSuperclass().getSimpleName());
        System.out.println("same object: " + (type == new Account().getClass()));

        Arrays.stream(type.getDeclaredFields())
            .sorted(Comparator.comparing(Field::getName))
            .forEach(f -> System.out.println("field " + Modifier.toString(f.getModifiers()) + " "
                + f.getType().getSimpleName() + " " + f.getName()));
        Arrays.stream(type.getDeclaredMethods())
            .sorted(Comparator.comparing(Method::getName))
            .forEach(m -> System.out.println("method " + Modifier.toString(m.getModifiers()) + " " + m.getName()));
    }
}`,
      output: `Account extends Object
same object: true
field private int balance
field public String owner
method private audit
method public getBalance`,
      runnable: true,
      steps: [
        '`Account.class` and `getClass()` deliver the same object, so `==` is the right comparison.',
        '`getDeclaredFields` also contains the private field. Looking at it is always allowed; only access is checked.',
        'The order of the returned arrays is not specified. The example sorts them to get a stable output.',
      ],
    },
    {
      title: 'A small toString for every object',
      level: 'intermediate',
      language: 'java',
      filename: 'ObjectPrinter.java',
      code: `import java.lang.reflect.*;
import java.util.*;

public class ObjectPrinter {
    record Point(int x, int y) { }
    static class User {
        private final String name;
        private final String password;
        User(String name, String password) { this.name = name; this.password = password; }
        String shout(String word) {
            if (word.isEmpty()) throw new IllegalArgumentException("word is empty");
            return word.toUpperCase() + " " + name;
        }
    }

    static String describe(Object o) throws IllegalAccessException {
        StringJoiner out = new StringJoiner(", ", o.getClass().getSimpleName() + "[", "]");
        for (Field f : o.getClass().getDeclaredFields()) {
            if (Modifier.isStatic(f.getModifiers())) continue;
            f.setAccessible(true);
            Object value = f.getName().equals("password") ? "***" : f.get(o);
            out.add(f.getName() + "=" + value);
        }
        return out.toString();
    }

    public static void main(String[] args) throws Exception {
        User asha = new User("Asha", "secret");
        System.out.println(describe(asha));
        System.out.println(describe(new Point(3, 4)));

        Method shout = User.class.getDeclaredMethod("shout", String.class);
        System.out.println(shout.invoke(asha, "hello"));
        try {
            shout.invoke(asha, "");
        } catch (InvocationTargetException e) {
            System.out.println("cause: " + e.getCause());
        }
        try {
            User.class.getDeclaredMethod("shout");
        } catch (NoSuchMethodException e) {
            System.out.println("no such method without a parameter");
        }
    }
}`,
      output: `User[name=Asha, password=***]
Point[x=3, y=4]
HELLO Asha
cause: java.lang.IllegalArgumentException: word is empty
no such method without a parameter`,
      runnable: true,
      steps: [
        'One method prints objects of any class, because it finds the fields at runtime.',
        'Secrets have to be masked deliberately. A generic printer like this easily writes passwords into a log.',
        'The exception of the called method arrives wrapped. Only `getCause()` shows what happened.',
        'A wrong name or parameter list becomes an error at runtime, not at compile time.',
      ],
    },
    {
      title: 'Plugins with an allowlist, and the module barrier',
      level: 'advanced',
      language: 'java',
      filename: 'PluginLoader.java',
      code: `import java.lang.reflect.*;
import java.util.*;

public class PluginLoader {
    public interface Exporter { String export(List<String> rows); }
    public static class CsvExporter implements Exporter {
        public CsvExporter() { }
        public String export(List<String> rows) { return String.join(",", rows); }
    }
    public static class PipeExporter implements Exporter {
        public PipeExporter() { }
        public String export(List<String> rows) { return String.join("|", rows); }
    }

    private static final Map<String, String> ALLOWED = Map.of(
        "csv", "PluginLoader$CsvExporter",
        "pipe", "PluginLoader$PipeExporter");

    static Exporter load(String key) throws ReflectiveOperationException {
        String className = ALLOWED.get(key);
        if (className == null) throw new IllegalArgumentException("unknown exporter: " + key);
        Class<? extends Exporter> type = Class.forName(className).asSubclass(Exporter.class);
        return type.getDeclaredConstructor().newInstance();
    }

    public static void main(String[] args) throws Exception {
        List<String> rows = List.of("a", "b");
        System.out.println(load("csv").export(rows));
        System.out.println(load("pipe").export(rows));
        try {
            load("java.lang.Runtime");
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }

        Field value = String.class.getDeclaredField("value");
        try {
            value.setAccessible(true);
        } catch (InaccessibleObjectException e) {
            System.out.println("java.lang is not opened to us");
        }
    }
}`,
      output: `a,b
a|b
unknown exporter: java.lang.Runtime
java.lang is not opened to us`,
      runnable: true,
      steps: [
        'Only a short key comes from outside. The class names are in the program, so nobody can have arbitrary classes loaded.',
        '`asSubclass` checks the type once. After that, everything runs through the interface, without any further reflection.',
        'The internals of `java.base` are not open. `setAccessible` therefore fails, even with a private field you can see.',
      ],
    },
  ],
  lineByLine: [
    { code: 'type.newInstance()', note: 'Deprecated since Java 9: it passes on checked exceptions without declaring them. Use `getDeclaredConstructor().newInstance()`.' },
    { code: '--add-opens java.base/java.lang=ALL-UNNAMED', note: 'Opens a package from the command line. A stopgap for old libraries, not a solution for new code.' },
  ],
  realWorld: [
    'A JSON library reads the components of a record and calls the accessors to build the output.',
    'A plugin system reads a class name from a configuration file and creates an object of it.',
  ],
  mistakes: [
    { mistake: 'Searching for the `Method` on every call in a loop.', fix: 'Find it once and keep it in a field or a `ClassValue`.' },
    { mistake: 'Catching `InvocationTargetException` and logging only its message, which is usually `null`.', fix: 'Use `getCause()` and treat the real exception.' },
    { mistake: 'Expecting parameter names such as `name` from `getParameters()`.', fix: 'They are only there if compiled with `javac -parameters`; otherwise they are called `arg0`, `arg1`.' },
  ],
  bestPractices: [
    'Look up `Method` and `Field` objects once and cache them. The search is the most expensive part.',
    'Never load a class whose name comes from user input without checking it against an allowlist.',
    'Prefer an interface, a `ServiceLoader` or a lambda if one of them solves the problem.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a `Class` object?', answer: 'It is the description of a loaded class at runtime: name, superclass, interfaces, fields, methods, constructors and annotations. There is exactly one per class and class loader.' },
    { level: 'beginner', question: 'What is the difference between `getMethods()` and `getDeclaredMethods()`?', answer: '`getMethods` returns the public methods including inherited ones. `getDeclaredMethods` returns all methods of this class with any access level, but nothing inherited.' },
    { level: 'intermediate', question: 'Why does `Method.invoke` throw an `InvocationTargetException`?', answer: 'It separates errors of the reflective call itself from exceptions of the method called. The original exception is kept as the cause and has to be unwrapped.' },
    { level: 'intermediate', question: 'Which disadvantages does reflection have?', answer: 'No checking by the compiler, errors only at runtime, broken encapsulation, additional cost for lookup and boxing, and difficulties when renaming, with the module system and with native images.' },
    { level: 'advanced', question: 'How does the module system affect reflection?', answer: 'Access to non-public members requires that the package is opened, with `opens` in `module-info.java` or with `--add-opens`. Without it, `setAccessible` throws an `InaccessibleObjectException`.' },
    { level: 'scenario', question: 'A library reads a class name from a request and creates an object from it. What is your reaction?', answer: 'I stop it, because an attacker could load any class on the classpath and have its static initialiser and constructor run. I replace the name with a key and map it through a fixed allowlist.' },
    { level: 'production', question: 'After switching to GraalVM native image, a JSON mapping fails with `NoSuchMethodException`. Why?', answer: 'The native image only contains what static analysis can reach. Classes used purely by reflection must be registered in the reachability metadata or through the framework\'s hints.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Class report', task: 'Write a method that prints the constructors, public methods and implemented interfaces of any class by name.', expected: 'For `java.util.ArrayList`, `List` and `RandomAccess` appear among the interfaces; an unknown name leads to a clear message.' },
    { level: 'intermediate', title: 'Field comparison', task: 'Write `diff(Object a, Object b)` for two objects of the same class that returns the names of all fields with different values.', expected: 'Two users who differ only in the email yield exactly `[email]`; different classes are rejected.' },
    { level: 'advanced', title: 'Reflection or not?', task: 'Take a switch that selects a class by name with reflection and rebuild it with a `Map<String, Supplier<Exporter>>`.', expected: 'The behaviour is the same, the compiler checks the classes, and no reflection remains.' },
  ],
  quiz: [
    { question: 'Which call also finds private fields of the class?', options: ['getFields()', 'getDeclaredFields()', 'getPublicFields()'], answer: 1, explanation: '`getDeclaredFields` returns all fields declared in the class itself, regardless of the access level.' },
    { question: 'What does `setAccessible(true)` do for a private field of `java.lang.String` in Java 21?', options: ['It throws an InaccessibleObjectException', 'It makes the field public', 'It does nothing'], answer: 0, explanation: 'The package `java.lang` is not opened for your code, so the module system refuses access.' },
    { question: 'Where is the original exception after a failed `invoke`?', options: ['In getMessage()', 'It is lost', 'In getCause()'], answer: 2, explanation: '`InvocationTargetException` wraps the exception of the called method as its cause.' },
  ],
  diagrams: [],
};
