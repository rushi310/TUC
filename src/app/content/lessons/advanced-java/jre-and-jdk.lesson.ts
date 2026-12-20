import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'jre-and-jdk',
  title: 'JRE and JDK',
  level: 'advanced',
  minutes: 25,
  summary: 'What a JDK contains beyond the runtime, which tools help in daily work, and how to choose a Java distribution and version.',

  definition: [
    'The JVM executes bytecode. The JRE is the JVM plus the standard library. The JDK is the JRE plus tools for developing and diagnosing.',
    'Since Java 9 the runtime is made of modules. Since Java 11 most vendors no longer offer a separate JRE; `jlink` builds a runtime that fits an application.',
    'A distribution is a build of the OpenJDK source code by a vendor, such as Eclipse Temurin, Amazon Corretto, Azul Zulu, Microsoft Build of OpenJDK or Oracle JDK.',
  ],
  why: [
    '"Works on my machine" is often caused by a different Java version or a wrong `JAVA_HOME`.',
    'The diagnostic tools of the JDK answer questions about a running program without changing its code.',
    'The choice of distribution decides how long security updates are available and under which licence.',
  ],
  internals: [
    '`javac` writes class files with a version number: Java 17 writes 61, Java 21 writes 65. An older JVM refuses newer class files with `UnsupportedClassVersionError`.',
    '`--release 17` makes `javac` check against the API of Java 17 and write class files for it. `-source` and `-target` alone do not check the API.',
    '`jdeps` finds the modules an application needs. `jlink` copies only those modules into a runtime image.',
    'Long-term support (LTS) is a promise by vendors, not a property of the source code. Java 17, 21 and 25 are LTS versions; the versions between them receive updates for only six months.',
  ],
  syntax: [
    {
      title: 'Which Java is used',
      level: 'beginner',
      language: 'bash',
      code: `java -version
javac -version
echo "$JAVA_HOME"`,
    },
    {
      title: 'Diagnosing a running program',
      level: 'intermediate',
      language: 'bash',
      code: `jps -l                          # running Java programs with their process id
jcmd 4711 VM.flags              # JVM options in effect
jcmd 4711 Thread.print          # thread dump
jcmd 4711 GC.heap_info          # heap usage`,
    },
    {
      title: 'Compile for an older version',
      level: 'advanced',
      language: 'bash',
      code: `javac --release 17 -d out src/App.java
javap -v out/App.class | grep major     # major version: 61`,
    },
  ],
  examples: [
    {
      title: 'Information about the runtime',
      level: 'beginner',
      language: 'java',
      filename: 'RuntimeInfo.java',
      code: `public class RuntimeInfo {
    public static void main(String[] args) {
        Runtime.Version version = Runtime.version();
        System.out.println("at least 21: " + (version.feature() >= 21));
        System.out.println("specification set: " + !System.getProperty("java.specification.version").isBlank());
        System.out.println("java.home set: " + (System.getProperty("java.home") != null));
        System.out.println("String comes from " + String.class.getModule().getName());
    }
}`,
      output: `at least 21: true
specification set: true
java.home set: true
String comes from java.base`,
      runnable: true,
      steps: [
        '`Runtime.version().feature()` returns the main version as a number, such as 21.',
        '`java.home` is the folder of the runtime that is really used. It can differ from `JAVA_HOME`.',
        '`java.base` is the module every program needs.',
      ],
    },
    {
      title: 'Is this a JDK or only a runtime?',
      level: 'intermediate',
      language: 'java',
      filename: 'JdkCheck.java',
      code: `import java.util.Optional;
import java.util.spi.ToolProvider;

public class JdkCheck {
    static String check(String tool) {
        Optional<ToolProvider> found = ToolProvider.findFirst(tool);
        return tool + ": " + (found.isPresent() ? "available" : "missing");
    }

    public static void main(String[] args) {
        System.out.println(check("javac"));
        System.out.println(check("jar"));
        System.out.println(check("jlink"));
        System.out.println(check("gradle"));
    }
}`,
      output: `javac: available
jar: available
jlink: available
gradle: missing`,
      runnable: true,
      steps: [
        '`ToolProvider` finds tools of the JDK that can be called from Java code.',
        'In a pure runtime without the module `jdk.compiler`, `javac` would be missing.',
        '`gradle` is a separate program and does not belong to the JDK.',
      ],
    },
    {
      title: 'A small runtime for a container',
      level: 'advanced',
      language: 'bash',
      filename: 'build-runtime.sh',
      code: `#!/usr/bin/env bash
set -euo pipefail

javac --release 21 -d out src/Hello.java
jar --create --file hello.jar --main-class Hello -C out .

# Which modules does the program use?
modules=$(jdeps --print-module-deps --ignore-missing-deps hello.jar)
echo "modules: $modules"

# A runtime with exactly these modules
jlink --add-modules "$modules" --strip-debug --no-header-files --no-man-pages --output runtime
runtime/bin/java -jar hello.jar
runtime/bin/java --list-modules`,
      output: `modules: java.base
Hello
java.base@21.0.12`,
      steps: [
        'The output shown is for a program that only prints `Hello`; the exact version depends on the JDK used.',
        '`jdeps` reads the class files and names the modules.',
        'The runtime image contains only `java.base` and needs a fraction of the space of a full JDK.',
        'Modules that are only used through reflection or `ServiceLoader`, such as `jdk.crypto.ec`, are not found by `jdeps`. Add them by hand and test the image.',
      ],
    },
  ],
  lineByLine: [
    { code: 'java -version', note: 'Version and vendor of the runtime in the `PATH`.' },
    { code: 'JAVA_HOME', note: 'Folder of the JDK, read by Maven, Gradle and many servers.' },
    { code: '--release 17', note: 'Language, API and class file version of Java 17.' },
    { code: 'jcmd <pid> help', note: 'Lists what can be asked of this process.' },
  ],
  realWorld: [
    'Build servers use a fixed JDK version so that every build is the same.',
    'Containers hold a runtime without a compiler, since this is smaller and offers attackers less.',
    'Support teams take thread dumps and heap dumps with `jcmd` from a running service.',
  ],
  mistakes: [
    { mistake: 'Compiling with Java 21 and starting with Java 17.', fix: '`UnsupportedClassVersionError`. Use the same version or `--release 17`.' },
    { mistake: '`JAVA_HOME` points to the `bin` folder.', fix: 'It must point to the folder above it.' },
    { mistake: 'Using a version without long-term support in production and not updating it.', fix: 'No security updates after six months. Use an LTS version.' },
    { mistake: 'Copying a JDK from 2019 into a container and leaving it there.', fix: 'Rebuild images regularly with the newest patch version.' },
  ],
  bestPractices: [
    'Use the same major version in development, build and production.',
    'Use an LTS version and install the quarterly security updates.',
    'State the version in the build with `maven.compiler.release`.',
    'Read the licence terms before using a distribution commercially.',
  ],
  interview: [
    { level: 'beginner', question: 'What do I need to install in order to compile Java programs?', answer: 'A JDK. It contains the compiler `javac` as well as the runtime to start the program and tools such as `jar`, `javadoc` and `jcmd`. A pure runtime can only start finished class files.' },
    { level: 'beginner', question: 'What is JAVA_HOME used for?', answer: 'It is an environment variable with the folder of the JDK. Maven, Gradle, Tomcat and others use it to find Java. The command `java` in a terminal does not read it; it is found through the `PATH`. Therefore both can point to different versions.' },
    { level: 'intermediate', question: 'What does UnsupportedClassVersionError mean?', answer: 'The class was compiled for a newer Java version than the one that is starting it. The message names both class file versions, for example 65 (Java 21) and 61 (Java 17). Either start it with a newer runtime or compile with `--release` for the older version.' },
    { level: 'intermediate', question: 'How do the OpenJDK distributions differ?', answer: 'They are built from nearly the same source code and pass the same compatibility tests. The differences are the length and price of support, the platforms offered, additional backports and the licence. For most applications, the technical behaviour is the same, so support duration and licence decide.' },
    { level: 'advanced', question: 'What is jlink good for, and what are its limits?', answer: '`jlink` builds a runtime with only the modules needed. This reduces the image size and the attack surface. Limits: you are responsible for updates, since the runtime no longer comes from the package manager. The image applies to one operating system and one processor architecture. Modules loaded by reflection or as services have to be added by hand. Applications on the class path with many libraries often need so many modules that the advantage becomes small.' },
    { level: 'scenario', question: 'A build passes on your computer but fails on the server with "cannot find symbol: method toList()". What is the cause?', answer: '`Stream.toList()` exists since Java 16, so the server compiles with an older JDK or with an older `--release`. I compare `java -version`, `mvn -version` and `maven.compiler.release` on both sides; `mvn -version` shows the JDK Maven really uses. Then I set the version in the `pom.xml`, so that the requirement is explicit, use the same JDK on the server, and check the version with the Maven Enforcer plugin. Then a wrong JDK reports a clear message instead of a strange compile error.' },
    { level: 'production', question: 'You are to move 30 services from Java 11 to Java 21. How do you proceed?', answer: 'First I take stock: versions of frameworks, build plugins and libraries working with bytecode such as Lombok, ByteBuddy and Mockito, since these fail most often. `jdeprscan` and `jdeps --jdk-internals` find removed APIs and access to internal classes. I update frameworks and plugins while still on Java 11, then switch one unimportant service: first run it on 21, then compile for 21. I watch start-up, memory and garbage collection, since default values have changed. Known obstacles are removed modules such as `java.xml.bind`, UTF-8 as the default character set since Java 18 and strong encapsulation since Java 17. After that follow the others in waves, each with a way back through the old image. A shared base image and a shared parent POM prevent 30 different solutions.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find your Java', task: 'Determine version, vendor and folder of every JDK on your computer.', expected: 'The list also says which one `java` uses and which one Maven uses.' },
    { level: 'intermediate', title: 'Older target', task: 'Compile a class with a record once with `--release 11` and once with `--release 17`.', expected: 'The first attempt reports that records are not supported; the second creates version 61.' },
    { level: 'advanced', title: 'Own runtime', task: 'Create a runtime with `jlink` for a program that uses `java.sql`, and compare its size with the JDK.', expected: '`java --list-modules` shows `java.sql` and its dependencies; the image is clearly smaller.' },
  ],
  quiz: [
    { question: 'Which tool takes a thread dump of a running process?', options: ['javac', 'jcmd', 'jar', 'jlink'], answer: 1, explanation: '`jcmd <pid> Thread.print`.' },
    { question: 'What does --release 17 do that -target 17 does not?', options: ['It makes the program faster', 'It downloads Java 17', 'It also checks the API against Java 17', 'Nothing'], answer: 2, explanation: 'With `-target` alone, methods of newer versions would be accepted.' },
    { question: 'What follows from LTS?', options: ['Vendors supply updates for several years', 'The version has more language features', 'The version is free of errors', 'Old programs no longer run'], answer: 0, explanation: 'LTS is a support promise.' },
  ],
  diagrams: ['jvm-architecture'],
};
