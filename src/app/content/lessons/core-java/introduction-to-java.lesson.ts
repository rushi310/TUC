import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'introduction-to-java',
  title: 'Introduction to Java',
  level: 'beginner',
  minutes: 15,
  summary: 'What Java is, what it is used for, how source code becomes output, and how it differs from JavaScript.',

  definition: [
    'Java is an object-oriented programming language with fixed types. It was released by Sun Microsystems in 1995 and is developed today by Oracle and the OpenJDK community.',
    'Java programs run on the Java Virtual Machine (JVM), a program that exists for Windows, macOS, Linux and many other systems.',
  ],
  why: [
    'Companies value Java because programs run stably for years, errors in types are found before the start, and there are libraries and frameworks for almost everything, such as Spring.',
  ],
  internals: [
    'You write source code in a `.java` file. The compiler `javac` turns it into bytecode in a `.class` file. The JVM executes the bytecode.',
    '"Write once, run anywhere": the same bytecode runs on every system with a suitable JVM.',
    'Types are fixed: a variable of the type `int` can never hold a text. The compiler checks this.',
    'Memory is managed automatically. The garbage collector removes objects that nobody uses any more.',
    'Java and JavaScript have almost only the name in common. JavaScript runs mainly in the browser and has dynamic types.',
    'New versions appear every six months. Versions with long-term support (LTS) are 8, 11, 17, 21 and 25. This platform uses Java 21.',
  ],
  syntax: [
    {
      title: 'Smallest program',
      level: 'beginner',
      language: 'java',
      code: `public class Hello {
    public static void main(String[] args) {
        System.out.println("Hello");
    }
}`,
    },
  ],
  examples: [
    {
      title: 'The first output',
      level: 'beginner',
      language: 'java',
      filename: 'Hello.java',
      code: `public class Hello {
    public static void main(String[] args) {
        System.out.println("Hello, Java!");
        System.out.println("2 + 3 = " + (2 + 3));
    }
}`,
      output: `Hello, Java!
2 + 3 = 5`,
      runnable: true,
      steps: [
        'The program starts in the method `main`.',
        '`System.out.println` prints a line.',
        'The brackets around `2 + 3` ensure that the numbers are added first. Without them, the result would be `2 + 3 = 23`.',
      ],
    },
    {
      title: 'Fixed types protect',
      level: 'intermediate',
      language: 'java',
      filename: 'Types.java',
      code: `public class Types {
    static double average(int[] numbers) {
        int sum = 0;
        for (int n : numbers) {
            sum += n;
        }
        return (double) sum / numbers.length;
    }

    public static void main(String[] args) {
        int[] points = {7, 8, 10};
        System.out.println(average(points));
        // average("seven");   would not compile: String cannot be converted to int[]
    }
}`,
      output: `8.333333333333334`,
      runnable: true,
      steps: [
        'The method states which type it expects and which one it returns.',
        'The wrong call in the comment would be found when compiling and not by a user.',
        '`(double)` makes sure that the division has decimal places.',
      ],
    },
    {
      title: 'Which Java is running?',
      level: 'advanced',
      language: 'java',
      filename: 'Platform.java',
      code: `import java.util.List;

public class Platform {
    record Language(String name, boolean staticTypes) {}

    public static void main(String[] args) {
        int version = Runtime.version().feature();
        System.out.println("at least Java 21: " + (version >= 21));

        var languages = List.of(new Language("Java", true), new Language("JavaScript", false));
        for (Language language : languages) {
            String types = language.staticTypes() ? "checked when compiling" : "checked when running";
            System.out.println(language.name() + ": types are " + types);
        }
    }
}`,
      output: `at least Java 21: true
Java: types are checked when compiling
JavaScript: types are checked when running`,
      runnable: true,
      steps: [
        '`Runtime.version()` states the version of the JVM.',
        '`record` and `var` are newer parts of the language, available since Java 16 and Java 10.',
        'The same `.class` file would deliver this output on Windows and on Linux.',
      ],
    },
  ],
  lineByLine: [
    { code: 'public class Hello', note: 'A class. The file must be called `Hello.java`.' },
    { code: 'public static void main(String[] args)', note: 'Starting point of the program.' },
    { code: 'System.out.println(...)', note: 'Prints a line.' },
    { code: '// comment', note: 'Is ignored by the compiler.' },
  ],
  realWorld: [
    'Banks, insurers and public authorities run their core systems with Java.',
    'Backends with Spring Boot, big data tools such as Kafka, and games such as Minecraft.',
    'Android apps are written in Kotlin or Java.',
  ],
  mistakes: [
    { mistake: 'Confusing Java with JavaScript.', fix: 'Two different languages with different areas of use.' },
    { mistake: 'Different names for file and public class.', fix: 'The compiler reports an error. Both must be identical, including upper and lower case.' },
    { mistake: 'Learning from material for Java 6 or 7.', fix: 'Much has become simpler. Check the version.' },
    { mistake: 'Running the source code on a computer with only an old JVM.', fix: '`UnsupportedClassVersionError`. Use at least the version with which it was compiled.' },
  ],
  bestPractices: [
    'Begin with the current LTS version.',
    'Type the examples yourself instead of copying them.',
    'Read error messages from the first line.',
    'Change each example and predict the result.',
    'Use a development environment such as IntelliJ IDEA.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Java?', answer: 'A widely used object-oriented programming language with fixed types. The source code is translated into bytecode, which is executed by the Java Virtual Machine. Therefore the same program runs on different operating systems.' },
    { level: 'beginner', question: 'What does "Write once, run anywhere" mean?', answer: 'The compiler does not create code for a certain processor but bytecode. Every system with a suitable JVM can execute it. So a program compiled on Windows also runs on a Linux server.' },
    { level: 'intermediate', question: 'How do Java and JavaScript differ?', answer: 'Java has fixed types, is compiled to bytecode and runs on the JVM, often on servers. JavaScript has dynamic types and runs in the browser or with Node.js. The syntax is partly similar, but object model, libraries and use are different.' },
    { level: 'intermediate', question: 'Is Java a compiled or an interpreted language?', answer: 'Both. `javac` compiles the source code to bytecode. The JVM first interprets this bytecode and compiles frequently used parts to machine code while running (just-in-time). Therefore programs become faster after a short time.' },
    { level: 'advanced', question: 'What are the advantages and disadvantages of Java compared with a language such as Go or Python?', answer: 'Compared with Python, Java finds type errors before running and is usually considerably faster with long-running programs, but needs more code for small tasks. Compared with Go, Java has a much larger ecosystem and more mature tools for analysis, but needs more memory and starts more slowly. GraalVM native images and class data sharing reduce the start time. The decision usually depends on the knowledge of the team, existing systems and libraries, and less on the language itself.' },
    { level: 'scenario', question: 'A customer asks whether a program you compiled on your Mac can run on their Windows server. What do you answer?', answer: 'Yes, if a JVM of at least the same version is installed there. The bytecode is independent of the system. It must be checked whether the program contains things that depend on the system, such as fixed paths with `/Users/...`, line endings, character sets or native libraries. I would deliver a JAR file or, so that the version matches exactly, a package with its own runtime (`jpackage`) or a container.' },
    { level: 'production', question: 'Your company still runs applications on Java 8. How do you justify and plan the change to an LTS version such as 21?', answer: 'Reasons: security corrections, noticeably less memory and shorter pauses without changing the code, modern language features, and that Spring Boot 3 requires at least Java 17. Plan: take stock of the libraries, first replace those that access internals of the JDK, with `jdeps --jdk-internals`. First compile and test with the new JDK, then set the target version. Modules such as JAXB have been removed and must be added as a dependency. Measure in a test environment under load, change over service by service, and keep the old version ready. After that, update every two to three years, as small steps are cheaper.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Own output', task: 'Write a program that prints your name, your city and the result of 12 * 12.', expected: 'Three lines appear.' },
    { level: 'intermediate', title: 'Table', task: 'Compare Java with another language that you know, in five points.', expected: 'Every point has an example.' },
    { level: 'advanced', title: 'From the source to the output', task: 'Draw the way from `Hello.java` to the output with all tools involved.', expected: '`javac`, `.class`, JVM and output are in the right order.' },
  ],
  quiz: [
    { question: 'What does javac create?', options: ['Machine code for Windows', 'Bytecode in a .class file', 'HTML', 'An .exe file'], answer: 1, explanation: 'The JVM executes the bytecode.' },
    { question: 'What does Java have in common with JavaScript?', options: ['Mainly the name and part of the syntax', 'The same runtime', 'The same types', 'The same company'], answer: 0, explanation: 'They are two separate languages.' },
    { question: 'What is an LTS version?', options: ['A test version', 'A version only for Linux', 'A version with support over many years', 'The fastest version'], answer: 2, explanation: 'For example 17, 21 and 25.' },
  ],
  diagrams: ['jvm-architecture'],
};
