import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'class-loading',
  title: 'Class Loading',
  level: 'advanced',
  minutes: 35,
  summary: 'When and how the JVM loads, links and initialises classes, what the three class loaders are for, and how to solve ClassNotFoundException and NoClassDefFoundError.',

  definition: [
    'Loading reads the bytecode and creates a `Class` object. Linking checks it, reserves static fields and resolves references. Initialising executes static assignments and `static` blocks.',
    'There are three class loaders: bootstrap (core modules such as `java.base`), platform (further JDK modules such as `java.sql`) and application (class path and module path of the program).',
    'A class is identified by its name and its class loader. Two loaders can load the same file as two different classes.',
  ],
  why: [
    'Many start-up errors come from class loading: missing libraries, duplicate versions, exceptions in static blocks.',
    'Application servers, plugins and test tools use their own loaders to separate programs from each other.',
    'Because initialisation happens only on first use, there are simple and safe ways to create objects late.',
  ],
  internals: [
    'Parent delegation: a loader first asks its parent. Only if this one finds nothing does it search itself. Nobody can therefore foist their own `java.lang.String` on the JVM.',
    'A class is initialised at the first creation of an instance, the first call of a static method or the first access to a static field that is not a compile-time constant.',
    'The JVM guarantees that initialisation runs exactly once, even with several threads. If it fails, `ExceptionInInitializerError` follows, and every later attempt throws `NoClassDefFoundError`.',
    'Classes are unloaded only if their class loader is no longer reachable.',
  ],
  syntax: [
    {
      title: 'Asking for the loader',
      level: 'beginner',
      language: 'java',
      code: `ClassLoader loader = App.class.getClassLoader();
System.out.println(loader.getName());          // app
System.out.println(String.class.getClassLoader());   // null: bootstrap`,
    },
    {
      title: 'Loading by name',
      level: 'intermediate',
      language: 'java',
      code: `Class<?> type = Class.forName("com.shop.PdfExport");              // loads and initialises
Class<?> raw = Class.forName("com.shop.PdfExport", false, loader); // only loads`,
    },
    {
      title: 'Watching',
      level: 'advanced',
      language: 'bash',
      code: `java -Xlog:class+load=info -cp app.jar com.shop.App | grep com.shop
java -cp "lib/*" -verbose:class com.shop.App`,
    },
  ],
  examples: [
    {
      title: 'Three loaders',
      level: 'beginner',
      language: 'java',
      filename: 'Loaders.java',
      code: `public class Loaders {
    public static void main(String[] args) throws Exception {
        System.out.println("String: " + String.class.getClassLoader());
        System.out.println("java.sql.Driver: " + Class.forName("java.sql.Driver").getClassLoader().getName());
        ClassLoader own = Loaders.class.getClassLoader();
        System.out.println("Loaders: " + own.getName());
        System.out.println("parent: " + own.getParent().getName());
        System.out.println("its parent: " + own.getParent().getParent());
        try {
            Class.forName("com.shop.Missing");
        } catch (ClassNotFoundException e) {
            System.out.println("not found: " + e.getMessage());
        }
    }
}`,
      output: `String: null
java.sql.Driver: platform
Loaders: app
parent: platform
its parent: null
not found: com.shop.Missing`,
      runnable: true,
      steps: [
        'The bootstrap loader is part of the JVM and is represented by `null`.',
        'A request goes from `app` to `platform` to bootstrap. Only then does each search in turn.',
        '`ClassNotFoundException` arises when searching by name.',
      ],
    },
    {
      title: 'When is a class initialised?',
      level: 'intermediate',
      language: 'java',
      filename: 'InitOrder.java',
      code: `public class InitOrder {
    static class Config {
        static final int PORT = 8080;                 // constant: is copied when compiling
        static final Integer LIMIT = Integer.valueOf(5);
        static { System.out.println("Config initialised"); }
    }

    static class Parent { static { System.out.println("Parent"); } { System.out.println("Parent instance"); } }
    static class Child extends Parent { static { System.out.println("Child"); } Child() { System.out.println("Child constructor"); } }

    static class Holder {                              // created late, safe with several threads
        static final Holder INSTANCE = new Holder();
        private Holder() { System.out.println("Holder created"); }
    }

    public static void main(String[] args) {
        System.out.println(Config.PORT);
        System.out.println(Config.LIMIT);
        Config[] none = new Config[2];
        System.out.println("---");
        new Child();
        new Child();
        System.out.println("---");
        System.out.println(Holder.INSTANCE == Holder.INSTANCE);
    }
}`,
      output: `8080
Config initialised
5
---
Parent
Child
Parent instance
Child constructor
Parent instance
Child constructor
---
Holder created
true`,
      runnable: true,
      steps: [
        '`PORT` is a compile-time constant. The access does not touch `Config` at all.',
        'Static parts run once, the superclass first. Instance parts run for each object.',
        'The holder class uses the guarantee of the JVM and needs no `synchronized`.',
      ],
    },
    {
      title: 'Failing initialisation and two loaders',
      level: 'advanced',
      language: 'java',
      filename: 'LoaderTraps.java',
      code: `import java.io.IOException;
import java.io.InputStream;

public class LoaderTraps {
    static class Broken { static int value = Integer.parseInt("not a number"); }
    public static class Plugin { }

    /** Loads Plugin itself instead of asking the parent. */
    static class IsolatedLoader extends ClassLoader {
        IsolatedLoader() { super(LoaderTraps.class.getClassLoader()); }
        @Override protected Class<?> loadClass(String name, boolean resolve) throws ClassNotFoundException {
            if (!name.equals("LoaderTraps$Plugin")) return super.loadClass(name, resolve);
            synchronized (getClassLoadingLock(name)) {
                Class<?> known = findLoadedClass(name);
                if (known != null) return known;
                try (InputStream in = getParent().getResourceAsStream(name + ".class")) {
                    byte[] bytes = in.readAllBytes();
                    return defineClass(name, bytes, 0, bytes.length);
                } catch (IOException e) { throw new ClassNotFoundException(name, e); }
            }
        }
    }

    public static void main(String[] args) throws Exception {
        for (int i = 1; i <= 2; i++) {
            try { System.out.println(Broken.value); }
            catch (LinkageError e) { System.out.println(i + ": " + e.getClass().getSimpleName()); }
        }

        Class<?> foreign = new IsolatedLoader().loadClass("LoaderTraps$Plugin");
        Object plugin = foreign.getDeclaredConstructor().newInstance();
        System.out.println(foreign.getName().equals(Plugin.class.getName()) + " " + (foreign == Plugin.class));
        System.out.println(plugin instanceof Plugin);
    }
}`,
      output: `1: ExceptionInInitializerError
2: NoClassDefFoundError
true false
false`,
      runnable: true,
      steps: [
        'At the first access, the real cause can be seen, at the second only `NoClassDefFoundError`. In the log, therefore look for the first message.',
        'Both classes have the same name and the same bytecode, but different loaders. For the JVM, they are different types.',
        'This is the reason for puzzling messages such as "Plugin cannot be cast to Plugin".',
      ],
    },
  ],
  lineByLine: [
    { code: 'Class.forName(name)', note: 'Loads and initialises.' },
    { code: 'getResourceAsStream("/a.txt")', note: 'Finds files on the class path.' },
    { code: 'Thread.currentThread().getContextClassLoader()', note: 'Loader that frameworks use for application classes.' },
    { code: 'mvn dependency:tree', note: 'Shows where which version of a library comes from.' },
  ],
  realWorld: [
    'JDBC drivers and logging implementations are found through `ServiceLoader`.',
    'Application servers give each application its own loader.',
    'Frameworks such as Spring Boot load classes from nested JAR files with their own loader.',
  ],
  mistakes: [
    { mistake: 'Looking only at the last `NoClassDefFoundError`.', fix: 'The cause is in the first `ExceptionInInitializerError`.' },
    { mistake: 'Two versions of a library on the class path.', fix: '`NoSuchMethodError` at run time. Use `mvn dependency:tree` and unify the versions.' },
    { mistake: 'Database access in a static block.', fix: 'Failures make the class unusable. Initialise in a controlled way at the start.' },
    { mistake: 'Writing `Class.forName("com.mysql.cj.jdbc.Driver")` in every program.', fix: 'Unnecessary since JDBC 4; the driver registers itself.' },
  ],
  bestPractices: [
    'Keep static initialisation short and free of errors.',
    'Use the holder class or an enum for a single late instance.',
    'Do not write your own class loader if `ServiceLoader` is enough.',
    'Start new versions as a new process instead of reloading classes.',
  ],
  interview: [
    { level: 'beginner', question: 'When does the JVM load a class?', answer: 'Only when it is first needed, not all at the start. With the first `new`, static call or access to a static variable, it is at the latest loaded and initialised. A program starts with the class containing `main`.' },
    { level: 'beginner', question: 'Which class loaders are there?', answer: 'The bootstrap loader for the core of the JDK, the platform loader for further modules of the JDK and the application loader for the class path of the program. Applications and frameworks can add their own.' },
    { level: 'intermediate', question: 'What is the difference between ClassNotFoundException and NoClassDefFoundError?', answer: '`ClassNotFoundException` is a checked exception: code has searched by name, such as with `Class.forName`, and found nothing. `NoClassDefFoundError` is an error: the class was there when compiling, but is missing at run time, or its static initialisation failed earlier.' },
    { level: 'intermediate', question: 'In which order do static and non-static initialisers run?', answer: 'First static fields and blocks of the superclass, then of the subclass, in the order in the source code and only once. After that, for each object: instance fields and blocks of the superclass, its constructor, then those of the subclass and its constructor.' },
    { level: 'advanced', question: 'Why does the context class loader of a thread exist although there is parent delegation?', answer: 'Delegation only goes upwards. A class of the JDK or of a shared library, loaded by a high loader, cannot see classes of the application below it. But frameworks and service interfaces must find exactly these, such as a JDBC driver in the application. The context class loader gives the thread a reference to the application\'s loader that library code can use. In application servers, the server sets it for each request. Whoever starts their own threads must consider that it is inherited, and can otherwise hold an old application.' },
    { level: 'scenario', question: 'After a library update, NoSuchMethodError appears at run time although everything compiled. How do you find the cause?', answer: 'Compiled against one version, loaded another. The message names class and method. I print where the class comes from, with `-Xlog:class+load` or `Some.class.getProtectionDomain().getCodeSource()`. Then `mvn dependency:tree -Dverbose` shows who brings in the old version. I set the version centrally in `dependencyManagement`, better through a BOM, or exclude the old one. The Enforcer rule `dependencyConvergence` prevents it in future. I also check whether a "fat" JAR contains the same classes under their original names.' },
    { level: 'production', question: 'You are to design a plugin system in which customers can drop in JAR files. What do you consider?', answer: 'First the question of trust: foreign code in the same process can do anything, since the Security Manager is deprecated. Untrusted plugins belong in a separate process or container with a narrow interface. For trusted ones: a small, versioned interface in its own JAR, loaded only by the main program; a `URLClassLoader` for each plugin, so that its libraries do not collide; discovery through `ServiceLoader`. I check signature or checksum before loading, catch exceptions and errors of the plugin, and set time limits. For unloading, I must stop threads, remove listeners and close the loader; experience shows this fails often, so I plan a restart instead. Tests contain an intentionally broken plugin and two with different versions of the same library.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Order on paper', task: 'Predict the output of a program with static and normal blocks in two classes, and then run it.', expected: 'Prediction and output match, or the difference is explained.' },
    { level: 'intermediate', title: 'Source of a class', task: 'Write a method that prints the JAR file from which a class was loaded.', expected: 'For JDK classes, the missing code source is handled.' },
    { level: 'advanced', title: 'Small plugin', task: 'Load an implementation of an interface from a separate folder with `ServiceLoader` and `URLClassLoader`.', expected: 'The program finds the implementation without its name appearing in the code.' },
  ],
  quiz: [
    { question: 'What does a class loader do first on a request?', options: ['Search itself', 'Ask its parent', 'Compile the source code', 'Load all classes'], answer: 1, explanation: 'This is parent delegation.' },
    { question: 'What does String.class.getClassLoader() return?', options: ['app', 'platform', 'null', 'An exception'], answer: 2, explanation: 'The bootstrap loader is represented by `null`.' },
    { question: 'A static block throws an exception. What happens at the second access?', options: ['The block runs again', 'The value is 0', 'NoClassDefFoundError', 'Nothing'], answer: 2, explanation: 'The class is marked as faulty.' },
  ],
  diagrams: ['jvm-architecture'],
};
