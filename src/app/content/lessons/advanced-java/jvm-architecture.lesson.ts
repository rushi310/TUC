import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'jvm-architecture',
  title: 'JVM Architecture',
  level: 'advanced',
  minutes: 45,
  summary:
    'What happens between `javac Student.java` and your program running: bytecode, class loading, the runtime memory areas, the interpreter and JIT compiler, and garbage collection.',

  definition: [
    'The Java Virtual Machine (JVM) is the runtime that executes Java bytecode. It loads `.class` files, verifies them, manages memory, runs code through an interpreter and a Just-In-Time (JIT) compiler, and reclaims unused memory with a garbage collector.',
    'Its main parts are the class loader subsystem, the runtime data areas (method area/Metaspace, heap, per-thread stacks, program counters and native method stacks) and the execution engine (interpreter, JIT compilers, garbage collector), plus the Java Native Interface (JNI) for calling native code.',
  ],
  why: [
    'Compiling to bytecode for a virtual machine is what makes Java platform independent: the same `.class` file runs on Windows, Linux and macOS because each platform has its own JVM. "Write once, run anywhere."',
    'Understanding the JVM is practical, not academic: it explains `StackOverflowError` vs `OutOfMemoryError`, why the first requests to a Spring Boot service are slower (JIT warm-up), how to size the heap in a Docker container, why memory leaks happen in a garbage-collected language, and what the `-Xmx`, `-Xss` and GC flags do.',
  ],
  internals: [
    'Class loading happens lazily, the first time a class is actively used. It has three phases. Loading: a class loader finds the bytecode and creates a `Class` object. Linking: verification (the bytecode verifier checks type safety and stack correctness), preparation (static fields get default values) and resolution (symbolic references become direct references, often lazily). Initialization: static initializers and static field assignments run, exactly once, in a thread-safe way.',
    'Class loaders follow parent delegation: the application class loader first asks the platform class loader, which asks the bootstrap loader (which loads core `java.*` classes). Only if the parents cannot find the class does the child load it. This prevents user code from replacing core classes like `java.lang.String`.',
    'Runtime data areas. Shared by all threads: the heap (every object and array, managed by the GC, typically split into young and old generations) and the method area — implemented as Metaspace in native memory since Java 8 — holding class metadata, the runtime constant pool and method code. Per thread: a JVM stack of frames (each frame holds local variables, an operand stack and a reference to the constant pool), a program counter register and a native method stack.',
    'Execution: the interpreter starts executing bytecode immediately. The JVM profiles running code; methods and loops that become hot are compiled to optimised machine code by the JIT (tiered compilation: C1 for quick compilation, C2 for highly optimised code, using inlining, escape analysis and other optimisations). That is why throughput improves after warm-up.',
    'Garbage collection: an object is garbage when it is no longer reachable from GC roots (local variables in active frames, static fields, active threads, JNI references). Most objects die young, so generational collectors collect the young generation frequently and cheaply. G1 is the default collector on server-class machines; ZGC offers very low pause times for large heaps. You do not free memory manually, but you can still leak it by keeping references (static collections, caches, listeners).',
  ],
  syntax: [
    {
      title: 'Compiling, running and inspecting the JVM',
      level: 'beginner',
      language: 'bash',
      code: `javac Student.java                # source → Student.class (bytecode)
java Student                      # start a JVM and run main()
javap -c Student                  # disassemble bytecode

java -Xms512m -Xmx2g App          # initial and maximum heap size
java -Xss1m App                   # thread stack size
java -XX:+UseZGC App              # choose the ZGC collector
java -Xlog:gc App                 # log garbage collections
java -verbose:class App           # log class loading
jcmd <pid> GC.heap_info           # heap summary of a running JVM`,
    },
  ],
  examples: [
    {
      title: 'Where variables and objects live',
      level: 'beginner',
      language: 'java',
      filename: 'MemoryDemo.java',
      code: `public class MemoryDemo {
    static int studentCount = 0;          // class metadata + static field: method area / Metaspace

    String name;                          // instance field: inside each object on the heap

    MemoryDemo(String name) {
        this.name = name;
        studentCount++;
    }

    public static void main(String[] args) {
        int marks = 91;                   // primitive local: in main's stack frame
        MemoryDemo s = new MemoryDemo("Asha"); // reference s on the stack, object on the heap
        print(s, marks);
        System.out.println("students: " + studentCount);
    }

    static void print(MemoryDemo student, int m) { // new frame pushed for print()
        System.out.println(student.name + " scored " + m);
    }                                               // frame popped on return
}`,
      runnable: true,
      output: `Asha scored 91
students: 1`,
      steps: [
        'Loading `MemoryDemo` puts its metadata and the static `studentCount` in the method area; static initialization sets it to 0.',
        '`main` gets a stack frame with locals `args`, `marks` and `s`.',
        '`new MemoryDemo("Asha")` allocates the object (with its `name` field) on the heap; `s` only stores a reference.',
        'Calling `print` pushes a new frame with its own copies of the reference and the int (Java is pass-by-value).',
        'When `main` ends, no references remain, so the object becomes eligible for garbage collection.',
      ],
    },
    {
      title: 'Class loading order and parent delegation',
      level: 'intermediate',
      language: 'java',
      filename: 'LoadingDemo.java',
      code: `public class LoadingDemo {
    static class Config {
        static { System.out.println("Config initialized"); }
        static final String MODE = loadMode();
        static String loadMode() { return "prod"; }
    }

    public static void main(String[] args) {
        System.out.println("main started");
        System.out.println("mode = " + Config.MODE);     // first active use → initialization
        System.out.println("mode again = " + Config.MODE);

        ClassLoader app = LoadingDemo.class.getClassLoader();
        System.out.println(app.getName() + " → parent " + app.getParent().getName());
        System.out.println("String loaded by: " + String.class.getClassLoader()); // bootstrap → null
    }
}`,
      runnable: true,
      output: `main started
Config initialized
mode = prod
mode again = prod
app → parent platform
String loaded by: null`,
      steps: [
        '`Config` is not initialized when the program starts — classes are initialized lazily on first active use.',
        'Reading `Config.MODE` (not a compile-time constant, because it calls a method) triggers initialization: the static block runs once.',
        'The second read does not re-run initialization.',
        'The application class loader’s parent is the platform loader; core classes like `String` come from the bootstrap loader, which is represented as `null`.',
      ],
    },
    {
      title: 'Reproducing StackOverflowError and OutOfMemoryError',
      level: 'advanced',
      language: 'java',
      filename: 'MemoryErrors.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class MemoryErrors {
    static int depth = 0;

    static void recurse() {
        depth++;
        recurse();               // no base case: every call adds a stack frame
    }

    public static void main(String[] args) {
        try {
            recurse();
        } catch (StackOverflowError e) {
            System.out.println("StackOverflowError after ~" + depth + " frames");
        }

        List<long[]> leak = new ArrayList<>(); // reachable from a local → never collected
        try {
            while (true) leak.add(new long[1_000_000]); // ~8 MB each
        } catch (OutOfMemoryError e) {
            int blocks = leak.size();
            leak.clear();                          // release references so the JVM can recover
            System.out.println("OutOfMemoryError after " + blocks + " blocks: " + e.getMessage());
        }
    }
}
// Run with: java -Xss512k -Xmx256m MemoryErrors.java`,
      output: `StackOverflowError after ~5000 frames      (exact number varies with -Xss and JVM)
OutOfMemoryError after 30 blocks: Java heap space   (approximate)`,
      steps: [
        'Each recursive call pushes a frame onto the thread’s stack; with a small `-Xss` the stack fills quickly and the JVM throws `StackOverflowError`.',
        'The list keeps every array reachable, so the GC cannot free them; when the heap (`-Xmx256m`) is exhausted the JVM throws `OutOfMemoryError: Java heap space`.',
        'Clearing the list makes the arrays unreachable so the program can continue — catching OOM is only for demonstration; in production you fix the cause.',
      ],
    },
  ],
  lineByLine: [
    { code: 'static int studentCount = 0;', note: 'Static fields belong to the class, stored with class data (Metaspace / method area), shared by all instances and threads.' },
    { code: 'MemoryDemo s = new MemoryDemo("Asha");', note: '`new` allocates on the heap; the local variable holds a reference in the current stack frame.' },
    { code: 'static { System.out.println("Config initialized"); }', note: 'Static initializer: runs during class initialization, once, on first active use.' },
    { code: 'java -Xss512k -Xmx256m MemoryErrors.java', note: '`-Xss` sets per-thread stack size; `-Xmx` sets the maximum heap. Java 11+ can run a single source file directly.' },
  ],
  realWorld: [
    'Containers: modern JVMs read cgroup limits, and `-XX:MaxRAMPercentage=75` sizes the heap relative to the container memory, leaving room for Metaspace, thread stacks and native memory.',
    'Spring Boot startup: thousands of classes are loaded and many beans created; techniques such as class data sharing (CDS), AOT processing and GraalVM native images reduce startup time.',
    'Production debugging: `jcmd`, Java Flight Recorder and heap dumps (`-XX:+HeapDumpOnOutOfMemoryError`) analysed in Eclipse MAT reveal which objects fill the heap and which GC roots keep them alive.',
  ],
  mistakes: [
    { mistake: 'Thinking Java cannot have memory leaks because of the GC.', fix: 'Anything still referenced (static maps, caches without eviction, unremoved listeners, ThreadLocals in thread pools) is never collected.' },
    { mistake: 'Calling `System.gc()` to "fix" memory problems.', fix: 'It is only a hint and often hurts performance; find and remove the unwanted references instead.' },
    { mistake: 'Setting `-Xmx` equal to the container memory limit.', fix: 'Leave headroom for non-heap memory (Metaspace, stacks, direct buffers) or the container is killed by the OOM killer.' },
    { mistake: 'Confusing JDK, JRE and JVM.', fix: 'JVM runs bytecode; JRE = JVM + standard libraries; JDK = JRE + development tools such as javac, javap and jcmd.' },
  ],
  bestPractices: [
    'Measure before tuning: enable GC logging and use JFR instead of guessing flags.',
    'Use the default G1 collector unless you have measured a need for ZGC or Parallel GC.',
    'Size heaps relative to container memory with `MaxRAMPercentage`.',
    'Avoid unbounded static collections; use caches with size limits and expiry.',
    'Enable `-XX:+HeapDumpOnOutOfMemoryError` in production so failures can be diagnosed.',
  ],
  interview: [
    { level: 'beginner', question: 'Difference between JDK, JRE and JVM?', answer: 'The JVM is the virtual machine that loads and executes bytecode. The JRE is the JVM plus the standard class libraries needed to run Java programs. The JDK is the JRE plus development tools such as the compiler `javac`, `javap`, `jdb` and `jcmd`. Developers install the JDK; since Java 11 a separate JRE is no longer distributed by Oracle.' },
    { level: 'beginner', question: 'Why is Java platform independent?', answer: 'Java source is compiled to bytecode, not to machine code for one processor. Bytecode is executed by a JVM, and there is a JVM implementation for each operating system and CPU. The same `.class` file therefore runs anywhere a compatible JVM exists. The JVM itself is platform specific.' },
    { level: 'intermediate', question: 'Explain the JVM memory areas.', answer: 'Shared by all threads: the heap, where all objects and arrays live and which the garbage collector manages, and the method area (Metaspace since Java 8), which stores class metadata, the runtime constant pool, static variables and method bytecode. Per thread: the JVM stack, with one frame per method call holding local variables and partial results; the program counter, pointing at the current instruction; and the native method stack for native calls.' },
    { level: 'intermediate', question: 'StackOverflowError vs OutOfMemoryError?', answer: '`StackOverflowError` happens when a thread’s stack runs out of space, almost always due to unbounded or very deep recursion. `OutOfMemoryError` happens when the JVM cannot allocate memory: commonly "Java heap space" when too many objects are reachable, but also "Metaspace" (too many classes) or "unable to create native thread". The first is fixed by correcting recursion or increasing `-Xss`; the second by removing leaks or sizing memory correctly.' },
    { level: 'advanced', question: 'What is the JIT compiler and why do Java applications get faster after warm-up?', answer: 'The JVM first interprets bytecode while profiling which methods and loops run frequently. Hot code is compiled at runtime by the JIT into native machine code, first quickly by C1 and later, for very hot code, by the optimising C2 compiler, which uses runtime profile data for inlining, escape analysis and other optimisations. Until this happens the code runs slower, so the first requests to a service are slower than later ones.' },
    { level: 'advanced', question: 'Explain class loading and parent delegation.', answer: 'A class is loaded on first active use: a class loader finds the bytecode, the JVM links it (verify, prepare, resolve) and then initializes it by running static initializers. With parent delegation, a loader asks its parent to load a class before trying itself — application → platform → bootstrap. This guarantees core classes come from the trusted bootstrap loader and avoids duplicate definitions.' },
    { level: 'scenario', question: 'A Spring Boot service in Kubernetes keeps restarting with exit code 137 even though no OutOfMemoryError appears in the logs. What is happening?', answer: 'Exit code 137 means the container was killed by the kernel’s OOM killer, not by the JVM. Total process memory (heap + Metaspace + thread stacks + direct buffers + code cache) exceeded the container limit, often because `-Xmx` was set too close to the limit. Fix by lowering the heap with `-XX:MaxRAMPercentage` (e.g. 70–75%), limiting threads, and monitoring native memory with Native Memory Tracking.' },
    { level: 'production', question: 'Heap usage grows steadily until the service fails. How do you investigate?', answer: 'Confirm the pattern with GC logs or metrics (old-generation usage keeps rising after full GCs). Capture a heap dump (`jcmd <pid> GC.heap_dump` or `HeapDumpOnOutOfMemoryError`) and open it in Eclipse MAT or VisualVM. Look at the dominator tree and the paths to GC roots of the largest retained objects — typically a static map, an unbounded cache, a listener list or ThreadLocal values in a thread pool. Fix the retention (eviction, weak references, removal) and verify with a load test.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Bytecode exploration', task: 'Write a class with a loop and a method call, compile it and inspect it with `javap -c`. Identify the instructions for the loop and the call.', expected: 'An annotated listing explaining at least five instructions (e.g. iload, iadd, invokevirtual).' },
    { level: 'intermediate', title: 'Class initialization order', task: 'Create classes with static blocks, static fields and constructors in a parent–child hierarchy and predict the print order when you instantiate the child twice.', expected: 'Your prediction matches the output, and you can explain why static blocks run once.' },
    { level: 'advanced', title: 'Find the leak', task: 'Build a small HTTP server that leaks memory through a static `Map` cache. Run it with `-Xmx128m`, generate load, capture a heap dump and identify the leak in Eclipse MAT. Fix it with a bounded cache.', expected: 'Screenshots of the dominator tree before and after, and stable heap usage after the fix.' },
  ],
  quiz: [
    { question: 'Where is an object created with new stored?', options: ['On the thread’s stack', 'On the heap', 'In Metaspace', 'In the PC register'], answer: 1, explanation: 'Objects live on the heap; the stack frame holds only the reference.' },
    { question: 'Which component turns hot bytecode into optimised machine code?', options: ['The class loader', 'The bytecode verifier', 'The JIT compiler', 'The garbage collector'], answer: 2, explanation: 'The JIT compiles frequently executed code at runtime.' },
    { question: 'What does parent delegation guarantee?', options: ['Faster class loading', 'Core classes are loaded by the bootstrap loader and cannot be replaced by application code', 'Classes are loaded eagerly', 'Garbage collection of classes'], answer: 1, explanation: 'Loaders ask parents first, so java.* classes always come from the trusted bootstrap loader.' },
  ],
  diagrams: ['jvm-architecture'],
};
