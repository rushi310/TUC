import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'setup-and-first-program',
  title: 'Setup and First Program',
  level: 'beginner',
  minutes: 20,
  summary: 'Installing the JDK and IntelliJ IDEA, setting JAVA_HOME and PATH, and understanding the first program line by line.',

  definition: [
    'To develop, you need a JDK and an editor. IntelliJ IDEA is the most common development environment for Java, and there is a free edition.',
    'Every program starts in the method `public static void main(String[] args)`.',
  ],
  why: [
    'If the setup is right once, you can concentrate on the language. Most problems of beginners come from wrong paths and not from the code.',
  ],
  internals: [
    'Free distributions of the JDK are, for example, Eclipse Temurin, Amazon Corretto or Microsoft OpenJDK. They are equivalent for learning.',
    '`JAVA_HOME` contains the folder of the JDK. Tools such as Maven read it.',
    '`PATH` contains the folders in which the system looks for commands. It must contain the `bin` folder of the JDK.',
    'After a change, open a new terminal window.',
    '`public` (visible everywhere), `static` (without an object), `void` (no return value), `main` (fixed name), `String[] args` (arguments from the command line).',
    '`println` ends the line, `print` does not, `printf` formats with placeholders.',
    'Comments: `//` up to the end of the line, `/* */` over several lines, `/** */` for documentation (Javadoc).',
    'In Java 21, simplified `main` methods are only a preview. Since Java 25 they are official. The classic form is valid everywhere.',
  ],
  syntax: [
    {
      title: 'Checking the setup',
      level: 'beginner',
      language: 'bash',
      code: `java -version                       # openjdk version "21..."
javac -version                      # javac 21...
echo $JAVA_HOME                     # macOS, Linux
echo %JAVA_HOME%                    # Windows, command prompt

# Windows: set it permanently
setx JAVA_HOME "C:\\Program Files\\Eclipse Adoptium\\jdk-21"
# then add %JAVA_HOME%\\bin to PATH in the system settings`,
    },
  ],
  examples: [
    {
      title: 'Line by line',
      level: 'beginner',
      language: 'java',
      filename: 'Main.java',
      code: `/** A first program. */
public class Main {                                  // class, same name as the file
    public static void main(String[] args) {         // start
        System.out.println("Hello");                 // whole line
        System.out.print("no ");                     // without a line break
        System.out.print("break");
        System.out.println();                        // only a line break
        /* This
           is a comment over two lines */
        System.out.println("End");
    }
}`,
      output: `Hello
no break
End`,
      runnable: true,
      steps: [
        'The instructions run from top to bottom. Each ends with a semicolon.',
        'Curly brackets form blocks. Each opening one needs a closing one.',
        'Comments have no effect on the execution.',
      ],
    },
    {
      title: 'Formatted output',
      level: 'intermediate',
      language: 'java',
      filename: 'Receipt.java',
      code: `import java.util.Locale;

public class Receipt {
    public static void main(String[] args) {
        String product = "Lamp";
        int quantity = 3;
        double price = 12.5;

        System.out.printf(Locale.ROOT, "%-10s %3d x %8.2f%n", product, quantity, price);
        System.out.printf(Locale.ROOT, "%-10s %14.2f%n", "Total", quantity * price);
        System.out.println("Quote: \\"nice\\"\\tTab\\nNew line");
    }
}`,
      output: `Lamp         3 x    12.50
Total               37.50
Quote: "nice"	Tab
New line`,
      runnable: true,
      steps: [
        '`%s` stands for text, `%d` for whole numbers, `%.2f` for decimals with two places, `%n` for a line break.',
        'A number such as `%-10s` states the width. The minus aligns to the left.',
        'Special characters in texts begin with a backslash: `\\"`, `\\t`, `\\n`.',
        '`Locale.ROOT` gives a point as the decimal separator. Otherwise the result depends on the language of the computer.',
      ],
    },
    {
      title: 'Processing arguments',
      level: 'advanced',
      language: 'java',
      filename: 'Greeter.java',
      code: `public class Greeter {
    static int run(String[] args) {
        if (args.length == 0) {
            System.out.println("Usage: java Greeter <name> [times]");
            return 2;
        }
        int times;
        try {
            times = args.length > 1 ? Integer.parseInt(args[1]) : 1;
        } catch (NumberFormatException e) {
            System.out.println("Not a number: " + args[1]);
            return 1;
        }
        for (int i = 0; i < times; i++) {
            System.out.println("Hello " + args[0]);
        }
        return 0;
    }

    public static void main(String[] args) {
        // Imitates three calls. In a real program: System.exit(run(args));
        System.out.println("code " + run(new String[] {}));
        System.out.println("code " + run(new String[] {"Asha", "2"}));
        System.out.println("code " + run(new String[] {"Ben", "many"}));
    }
}`,
      output: `Usage: java Greeter <name> [times]
code 2
Hello Asha
Hello Asha
code 0
Not a number: many
code 1`,
      runnable: true,
      steps: [
        '`java Greeter Asha 2` would fill `args` with the texts "Asha" and "2".',
        'Arguments are always texts. Numbers must be converted and checked.',
        'With `System.exit(code)`, the program reports success (0) or an error (not 0) to scripts.',
        'The logic is in its own method, so it can be called several times and tested.',
      ],
    },
  ],
  lineByLine: [
    { code: 'public static void main(String[] args)', note: 'Start of the program. The form is fixed.' },
    { code: 'System.out.printf("%.2f%n", x)', note: 'Formatted output.' },
    { code: '%JAVA_HOME%\\bin', note: 'Folder with `java` and `javac`, belongs in PATH.' },
    { code: '/** ... */', note: 'Documentation comment.' },
  ],
  realWorld: [
    'Every Java developer sets up a computer like this on the first day.',
    'Build servers select the version through `JAVA_HOME`.',
    'Small tools on the command line use `args` and exit codes.',
  ],
  mistakes: [
    { mistake: '"Could not find or load main class".', fix: 'Wrong name, wrong folder or missing package. Start in the right folder and check upper and lower case.' },
    { mistake: 'Writing `Main` instead of `main`, or forgetting `static`.', fix: 'The program compiles but does not start.' },
    { mistake: 'Forgetting the semicolon or a bracket.', fix: 'The message often names the following line. Look above it too.' },
    { mistake: 'Not opening a new terminal after changing PATH.', fix: 'The old value still applies.' },
  ],
  bestPractices: [
    'Use one installation and note its path.',
    'Format the code automatically.',
    'Write comments on the why and not the what.',
    'Keep `main` short and move the work to methods.',
    'Learn the most important keyboard shortcuts of the development environment.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the purpose of the main method?', answer: 'It is the starting point of a Java program. The JVM looks for exactly `public static void main(String[] args)` in the stated class and calls it. Without it, the class cannot be started directly.' },
    { level: 'beginner', question: 'What are JAVA_HOME and PATH for?', answer: '`JAVA_HOME` contains the folder of the JDK, so that tools such as Maven find it. `PATH` lists the folders in which the system looks for commands. If it contains the `bin` folder of the JDK, `java` and `javac` can be called from anywhere.' },
    { level: 'intermediate', question: 'Why must main be static and public?', answer: 'The JVM calls it before an object of the class exists, hence `static`. It calls it from outside the class, hence `public`. `void`, because the result is not passed back this way but with `System.exit`.' },
    { level: 'intermediate', question: 'What is the difference between print, println and printf?', answer: '`print` outputs without a line break, `println` with one. `printf` inserts values into a pattern with placeholders, such as `%.2f` for two decimal places, and needs `%n` for the line break.' },
    { level: 'advanced', question: 'What has changed about starting simple programs in newer Java versions?', answer: 'Since Java 11, `java Hello.java` compiles and starts a single file directly, since 22 also programs with several files. With compact source files and instance `main` methods, final in Java 25, `void main() { IO.println("Hello"); }` is sufficient, without a class and without `static`. Before that, it was a preview that had to be switched on with `--enable-preview`. For larger programs and older versions, the classic form remains necessary, and it is always valid.' },
    { level: 'scenario', question: 'A fellow student receives "error: class Main is public, should be declared in a file named Main.java". What has happened?', answer: 'The file has a different name than the public class in it, for example `main.java` or `Test.java`. The name of the file and the public class must match exactly, including upper and lower case. Either rename the file or the class. On Windows, it is easily overlooked that `main.java` and `Main.java` differ for the compiler, although the system treats them as the same file.' },
    { level: 'production', question: 'On your build server, the project is suddenly compiled with the wrong Java version, although nothing has been changed in the code. How do you proceed?', answer: 'Output `java -version`, `javac -version`, `mvn -version` and `JAVA_HOME` in the build. Often several versions are installed, and an update has changed the order in PATH or the default. Maven uses `JAVA_HOME`, the terminal uses PATH, so both can differ. Repair it by fixing the version in the pipeline explicitly, for example with `setup-java` or a container image with an exact version. In addition, use `maven.compiler.release` and the enforcer plugin, which stops the build with a clear message if the version is wrong. Document the required version in the repository, for example with `.sdkmanrc`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Setup', task: 'Install a JDK and start a program once in the terminal and once in IntelliJ IDEA.', expected: 'Both show the same output.' },
    { level: 'intermediate', title: 'Business card', task: 'Print a business card with a frame, using `printf` for the alignment.', expected: 'All right edges are in line.' },
    { level: 'advanced', title: 'Program with arguments', task: 'Write a program that adds any number of numbers from the command line and handles wrong entries.', expected: '`java Sum 1 2 x` names the wrong entry and ends with a code other than 0.' },
  ],
  quiz: [
    { question: 'Which signature starts a program in all versions?', options: ['void Main()', 'public static void main(String[] args)', 'static int main()', 'public main(String args)'], answer: 1, explanation: 'This form is always valid.' },
    { question: 'What belongs in PATH?', options: ['The source code', 'The bin folder of the JDK', 'The browser', 'The .class file'], answer: 1, explanation: 'Then `java` and `javac` are found.' },
    { question: 'What does %n do in printf?', options: ['Outputs a number', 'Outputs the letter n', 'Inserts a line break', 'Ends the program'], answer: 2, explanation: 'It fits the operating system.' },
  ],
  diagrams: [],
};
