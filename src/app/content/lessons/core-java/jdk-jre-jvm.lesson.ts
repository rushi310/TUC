import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'jdk-jre-jvm',
  title: 'JDK, JRE and JVM',
  level: 'beginner',
  minutes: 15,
  summary: 'The three abbreviations explained: tools for developing, environment for running and the machine that executes bytecode.',

  definition: [
    'JVM (Java Virtual Machine): the program that loads and executes bytecode.',
    'JRE (Java Runtime Environment): JVM plus the standard library. Enough for running.',
    'JDK (Java Development Kit): everything from the JRE plus tools such as the compiler `javac`. Needed for developing.',
  ],
  why: [
    'If you know the difference, you understand error messages such as "javac is not recognized" and install the right thing.',
  ],
  internals: [
    'Compiling: `javac Hello.java` reads the source code, checks it and writes `Hello.class`.',
    'Executing: `java Hello` starts a JVM, loads the class, checks the bytecode and starts `main`.',
    'The JVM consists of the class loader, the memory areas (heap, stacks, metaspace) and the execution engine with interpreter, JIT compiler and garbage collector.',
    'Since Java 11, there is usually no separate JRE any more. You install a JDK or build a small runtime with `jlink`.',
    'The JVM itself depends on the operating system. The bytecode does not.',
    '`javap -c Hello` shows the bytecode of a class.',
  ],
  syntax: [
    {
      title: 'Commands',
      level: 'beginner',
      language: 'bash',
      code: `java -version          # version of the runtime
javac -version         # version of the compiler: only present with a JDK
javac Hello.java       # source code -> Hello.class
java Hello             # run the class, without the ending .class
java Hello.java        # compile and run a single file in one step (since Java 11)
javap -c Hello         # show the bytecode`,
    },
  ],
  examples: [
    {
      title: 'Compiling and running',
      level: 'beginner',
      language: 'java',
      filename: 'Steps.java',
      code: `public class Steps {
    public static void main(String[] args) {
        System.out.println("1. javac checks the source code and writes Steps.class");
        System.out.println("2. java starts the JVM and loads Steps.class");
        System.out.println("3. the JVM calls main");
    }
}`,
      output: `1. javac checks the source code and writes Steps.class
2. java starts the JVM and loads Steps.class
3. the JVM calls main`,
      runnable: true,
      steps: [
        'In step 1, errors in the spelling or types are found.',
        'In step 3, errors can occur that only become apparent when running, such as a division by 0.',
        'A development environment executes these steps at the press of a button.',
      ],
    },
    {
      title: 'Asking the JVM about itself',
      level: 'intermediate',
      language: 'java',
      filename: 'AboutJvm.java',
      code: `public class AboutJvm {
    public static void main(String[] args) {
        Runtime runtime = Runtime.getRuntime();
        System.out.println("processors available: " + (runtime.availableProcessors() > 0));
        System.out.println("maximum heap is known: " + (runtime.maxMemory() > 0));
        System.out.println("version of the class files: " + System.getProperty("java.class.version").matches("\\\\d+\\\\.\\\\d+"));
        System.out.println("String was loaded by: " + String.class.getClassLoader());
        System.out.println("AboutJvm was loaded by the application loader: " + AboutJvm.class.getClassLoader().getName());
    }
}`,
      output: `processors available: true
maximum heap is known: true
version of the class files: true
String was loaded by: null
AboutJvm was loaded by the application loader: app`,
      runnable: true,
      steps: [
        'The JVM knows the computer on which it runs.',
        'Classes of the standard library come from the bootstrap loader, which is displayed as `null`.',
        'Your own classes are loaded by the application loader from the class path.',
      ],
    },
    {
      title: 'What the compiler does not find',
      level: 'advanced',
      language: 'java',
      filename: 'CompileOrRun.java',
      code: `public class CompileOrRun {
    static int divide(int a, int b) {
        return a / b;
    }

    public static void main(String[] args) {
        // int x = "text";      error when compiling: the program is not created at all
        System.out.println(divide(10, 2));
        try {
            System.out.println(divide(10, 0));     // compiles, fails when running
        } catch (ArithmeticException e) {
            System.out.println("run time: " + e.getMessage());
        }
        long start = System.nanoTime();
        long sum = 0;
        for (int i = 0; i < 1_000_000; i++) {      // frequently executed: the JIT compiler creates machine code
            sum += i;
        }
        System.out.println(sum + ", measured: " + (System.nanoTime() - start > 0));
    }
}`,
      output: `5
run time: / by zero
499999500000, measured: true`,
      runnable: true,
      steps: [
        'The compiler checks types but not values. The zero becomes noticeable only when running.',
        'The JVM recognises the loop as frequently used and translates it to machine code while the program is running.',
        'This is why short measurements at the start say little about the real speed.',
      ],
    },
  ],
  lineByLine: [
    { code: 'javac', note: 'Compiler, only in the JDK.' },
    { code: 'java', note: 'Starts the JVM.' },
    { code: '.class', note: 'File with bytecode.' },
    { code: 'JIT compiler', note: 'Translates frequently used bytecode to machine code.' },
  ],
  realWorld: [
    'Developers and build servers need a JDK.',
    'Containers contain a reduced runtime for running.',
    'Tools such as IntelliJ bring their own JVM for themselves.',
  ],
  mistakes: [
    { mistake: '"javac is not recognized".', fix: 'Only a runtime is installed, or PATH is missing. Install a JDK and set PATH.' },
    { mistake: 'Writing `java Hello.class`.', fix: 'The ending is wrong. Use `java Hello`.' },
    { mistake: '`UnsupportedClassVersionError`.', fix: 'The class was compiled with a newer JDK than the one running. Update the runtime or set `--release`.' },
    { mistake: 'Assuming the JVM is platform independent.', fix: 'The bytecode is. There is a separate JVM for each system.' },
  ],
  bestPractices: [
    'Install one JDK of an LTS version.',
    'Use the same version for developing and in production.',
    'Set the target version with `--release`.',
    'Keep the JDK up to date because of security corrections.',
    'Use small runtimes for containers.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between JDK, JRE and JVM?', answer: 'The JVM executes bytecode. The JRE contains the JVM and the standard library and is enough for running programs. The JDK contains all of this plus tools for developing, above all the compiler `javac`.' },
    { level: 'beginner', question: 'What is bytecode?', answer: 'The result of the compiler, stored in `.class` files. It consists of simple instructions for the JVM and not for a certain processor. The JVM interprets it or translates it to machine code.' },
    { level: 'intermediate', question: 'What happens when you enter java Hello?', answer: 'A JVM starts, the class loader looks for `Hello.class` in the class path, the bytecode is checked, static parts are initialised, and then the method `main` is called. If it and all other normal threads have ended, the JVM ends.' },
    { level: 'intermediate', question: 'What is the JIT compiler?', answer: 'Part of the JVM that translates frequently executed bytecode into optimised machine code while the program is running. It uses knowledge about the actual use, for example which methods are really called. Therefore, Java programs are faster after a warm-up phase than at the beginning.' },
    { level: 'advanced', question: 'What is the difference between --source/--target and --release in javac?', answer: '`--source` and `--target` determine the language version and the version of the class files, but the compiler still uses the library of the installed JDK. A program can thus compile for Java 11 with methods that exist only since 21 and then fail with `NoSuchMethodError`. `--release 11` also checks against the library of version 11. Therefore `--release` is the right choice, also in Maven with `maven.compiler.release`.' },
    { level: 'scenario', question: 'A program works on your computer, but on the server it reports "class file version 65.0, this version only recognizes up to 61.0". Explain and solve it.', answer: 'Number 65 is Java 21, 61 is Java 17. The program was compiled for 21, and the server only has 17. Either install Java 21 on the server, or compile with `--release 17` if no newer functions are used. Check with `java -version` which runtime is really used, as there are often several installed. For the future, fix the version in the build file and in the container image.' },
    { level: 'production', question: 'Your container images with Java are 600 MB and contain security holes in tools that you do not use. How do you improve this?', answer: 'The image probably contains the complete JDK and a full operating system. Use two stages: compile with the JDK, run in an image with only a runtime. Use `jdeps` to determine the modules needed and create a small runtime with `jlink`, or use a ready-made JRE image on a reduced basis such as distroless. Then compiler, shell and package manager are missing, which also reduces the attack surface. Fix the version with a digest, rebuild regularly because of updates, and have the images scanned in the pipeline. Check that tools for diagnosis are still possible, for example with an extra image.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Checking the installation', task: 'Display the versions of `java` and `javac` and explain which of them the JRE would contain.', expected: 'Both are the same main version.' },
    { level: 'intermediate', title: 'By hand', task: 'Compile and run a program in the terminal without a development environment.', expected: 'You see the `.class` file and the output.' },
    { level: 'advanced', title: 'Bytecode', task: 'Look at the bytecode of a method that adds two numbers with `javap -c`.', expected: 'You find the instruction `iadd`.' },
  ],
  quiz: [
    { question: 'What is needed for compiling?', options: ['Only the JVM', 'Only the JRE', 'The JDK', 'A browser'], answer: 2, explanation: 'Only it contains `javac`.' },
    { question: 'What is platform independent?', options: ['The JVM', 'The bytecode', 'The operating system', 'The JDK'], answer: 1, explanation: 'There is a suitable JVM for each system.' },
    { question: 'What does java Hello.class do?', options: ['It starts the program', 'It compiles', 'It shows the bytecode', 'It leads to an error, because the ending must be left out'], answer: 3, explanation: 'The right call is `java Hello`.' },
  ],
  diagrams: ['jvm-architecture'],
};
