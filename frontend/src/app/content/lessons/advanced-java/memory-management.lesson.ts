import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'memory-management',
  title: 'Memory Management',
  level: 'advanced',
  minutes: 35,
  summary: 'Where the JVM puts objects and class data, how the heap is divided into generations, and what the different OutOfMemoryErrors mean.',

  definition: [
    'The heap holds all objects and arrays. Its size is limited with `-Xmx` and starts at `-Xms`.',
    'The young generation consists of Eden and two survivor areas. New objects start in Eden. Objects that survive several collections move to the old generation.',
    'Metaspace holds the descriptions of loaded classes. It lies outside the heap in native memory.',
    'Besides these there are thread stacks, the code cache for compiled code and direct buffers. A process therefore always needs more memory than `-Xmx`.',
  ],
  why: [
    'Most objects live only briefly. The division into generations makes cleaning up the many short-lived ones cheap.',
    'Whoever knows the areas can tell from the message of an `OutOfMemoryError` where to look.',
    'In containers, memory that was set wrongly ends the whole process without an exception.',
  ],
  internals: [
    'Each thread has its own part of Eden, the TLAB (thread-local allocation buffer). Creating an object there only means moving a pointer, which takes a few nanoseconds and no lock.',
    'If Eden is full, a young collection copies the survivors to a survivor area. Their age increases each time. From a threshold on (at most 15), they are promoted to the old generation.',
    'With the collector G1, the heap consists of many regions of equal size. Objects larger than half a region are "humongous" and go directly into regions of their own.',
    'In a 64-bit JVM, an object has a header of 12 bytes with compressed class pointers, and its size is rounded up to a multiple of 8. References take 4 bytes with heaps below about 32 GB (compressed oops).',
  ],
  syntax: [
    {
      title: 'Setting sizes',
      level: 'beginner',
      language: 'bash',
      code: `java -Xms512m -Xmx2g -jar shop.jar`,
    },
    {
      title: 'In a container',
      level: 'intermediate',
      language: 'bash',
      code: `java -XX:MaxRAMPercentage=70 -XX:+ExitOnOutOfMemoryError -jar shop.jar`,
    },
    {
      title: 'Evidence in case of an error',
      level: 'advanced',
      language: 'bash',
      code: `java -Xmx2g \\
  -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/var/dumps \\
  -XX:NativeMemoryTracking=summary \\
  -Xlog:gc*:file=/var/log/gc.log:time,uptime:filecount=5,filesize=20m \\
  -jar shop.jar
jcmd <pid> VM.native_memory summary`,
    },
  ],
  examples: [
    {
      title: 'Asking the JVM about memory',
      level: 'beginner',
      language: 'java',
      filename: 'HeapNumbers.java',
      code: `public class HeapNumbers {
    public static void main(String[] args) {
        Runtime rt = Runtime.getRuntime();
        long used = rt.totalMemory() - rt.freeMemory();
        System.out.println("used <= committed: " + (used <= rt.totalMemory()));
        System.out.println("committed <= maximum: " + (rt.totalMemory() <= rt.maxMemory()));

        byte[][] blocks = new byte[20][];
        for (int i = 0; i < blocks.length; i++) blocks[i] = new byte[1_000_000];
        System.out.println("blocks kept: " + blocks.length);
        System.out.println("at least 20 MB used: " + (rt.totalMemory() - rt.freeMemory() >= 20_000_000));
    }
}`,
      output: `used <= committed: true
committed <= maximum: true
blocks kept: 20
at least 20 MB used: true`,
      runnable: true,
      steps: [
        '`maxMemory` corresponds to `-Xmx`, `totalMemory` to the part currently reserved, `freeMemory` to the unused part of it.',
        'The 20 arrays are reachable through `blocks`, so they cannot be removed.',
      ],
    },
    {
      title: 'The memory areas by name',
      level: 'intermediate',
      language: 'java',
      filename: 'MemoryPools.java',
      code: `import java.lang.management.*;
import java.util.stream.Collectors;

public class MemoryPools {
    public static void main(String[] args) {
        MemoryMXBean memory = ManagementFactory.getMemoryMXBean();
        System.out.println("heap in use: " + (memory.getHeapMemoryUsage().getUsed() > 0));
        System.out.println("outside the heap in use: " + (memory.getNonHeapMemoryUsage().getUsed() > 0));

        var types = ManagementFactory.getMemoryPoolMXBeans().stream()
                .collect(Collectors.groupingBy(MemoryPoolMXBean::getType, Collectors.counting()));
        System.out.println("has heap areas: " + (types.get(MemoryType.HEAP) > 0));

        MemoryPoolMXBean metaspace = ManagementFactory.getMemoryPoolMXBeans().stream()
                .filter(p -> p.getName().equals("Metaspace")).findFirst().orElseThrow();
        System.out.println(metaspace.getName() + " is " + metaspace.getType());
        System.out.println("limit of Metaspace: " + metaspace.getUsage().getMax());
    }
}`,
      output: `heap in use: true
outside the heap in use: true
has heap areas: true
Metaspace is Non-heap memory
limit of Metaspace: -1`,
      runnable: true,
      steps: [
        'The same data is delivered by monitoring tools through JMX or Micrometer.',
        '`-1` means no limit. `-XX:MaxMetaspaceSize` sets one.',
        'The names of the heap areas depend on the collector, for example `G1 Eden Space`.',
      ],
    },
    {
      title: 'Running out of memory in a controlled way',
      level: 'advanced',
      language: 'java',
      filename: 'OutOfMemoryKinds.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class OutOfMemoryKinds {
    static String tryIt(Runnable action) {
        try { action.run(); return "no error"; }
        catch (OutOfMemoryError e) { return e.getMessage(); }
    }

    public static void main(String[] args) {
        System.out.println(tryIt(() -> { int[] tooLarge = new int[Integer.MAX_VALUE]; }));

        long limit = Runtime.getRuntime().maxMemory();
        String heap = tryIt(() -> {
            List<byte[]> kept = new ArrayList<>();
            while (true) kept.add(new byte[(int) Math.min(limit / 4 + 1, 1_000_000_000)]);
        });
        System.out.println(heap);
        System.out.println("program continues");
    }
}`,
      output: `Requested array size exceeds VM limit
Java heap space
program continues`,
      runnable: true,
      steps: [
        'The first request is longer than the JVM permits for any array, regardless of the heap.',
        'The second collects large blocks that all stay reachable until the heap is full.',
        'After the exception, `kept` is unreachable, so the memory is free again. In real programs, the error hits an arbitrary thread, and the state afterwards is unclear. Restarting is the safe answer.',
      ],
    },
  ],
  lineByLine: [
    { code: '-Xmx2g', note: 'Upper limit of the heap.' },
    { code: '-Xms2g', note: 'Initial size. The same as `-Xmx` avoids growth during operation.' },
    { code: '-XX:MaxRAMPercentage=70', note: 'Heap as a share of the container memory.' },
    { code: '-XX:MaxMetaspaceSize=256m', note: 'Limit for class data.' },
  ],
  realWorld: [
    'Services in Kubernetes: heap at about 70 percent of the limit, the rest for stacks, Metaspace and buffers.',
    'Batch programs that read files in portions instead of loading them completely.',
    'Alarms if the old generation remains full after a full collection.',
  ],
  mistakes: [
    { mistake: 'Setting `-Xmx` to the full container limit.', fix: 'The kernel ends the process. Leave room for native memory.' },
    { mistake: 'Reading a complete table into a list.', fix: 'Process page by page or as a stream.' },
    { mistake: 'Catching `OutOfMemoryError` and carrying on.', fix: 'State unclear. End the process and have it restarted.' },
    { mistake: 'Increasing the heap although there is a leak.', fix: 'Only postpones the failure. First analyse a heap dump.' },
  ],
  bestPractices: [
    'Measure before changing sizes.',
    'Always activate a heap dump on error in production and protect the files, since they contain personal data and passwords.',
    'Set limits for caches and queues.',
    'Watch the occupancy after a collection, not the momentary one.',
  ],
  interview: [
    { level: 'beginner', question: 'Where do the objects of a Java program live?', answer: 'On the heap, shared by all threads. Local variables lie on the stack of the respective thread and contain primitive values or references to objects on the heap. Class data lies in Metaspace.' },
    { level: 'beginner', question: 'What are -Xms and -Xmx?', answer: '`-Xms` is the initial and `-Xmx` the maximum size of the heap. If the maximum is reached and a collection frees too little, an `OutOfMemoryError` follows. Without these options, the JVM chooses a quarter of the available memory as the maximum.' },
    { level: 'intermediate', question: 'Why is the heap divided into generations?', answer: 'Because experience shows that most objects become unreachable quickly. A young collection only has to copy the few survivors from a small area, and its cost depends on the survivors, not on the rubbish. The old generation with long-lived objects is examined more rarely.' },
    { level: 'intermediate', question: 'Which kinds of OutOfMemoryError do you know?', answer: '`Java heap space`: the heap is full. `GC overhead limit exceeded`: nearly all the time is spent on collecting with hardly any gain. `Metaspace`: too many classes, for example through repeated redeployment or generated classes. `Direct buffer memory`: buffers outside the heap. `unable to create native thread`: the operating system permits no more threads. `Requested array size exceeds VM limit`: an array is too long.' },
    { level: 'advanced', question: 'What is allocated when new Order() is executed, and why is it so cheap?', answer: 'The JVM needs header plus fields, rounded up to 8 bytes. The thread has a reserved part of Eden, its TLAB, and there moves a pointer by this size. No lock and no search for a gap are needed. If the TLAB is used up, the thread obtains a new one; if Eden is full, a young collection starts. After JIT compilation, escape analysis can even remove the object completely if it does not leave the method: its fields then become local variables. Allocation is therefore cheap. Costs are caused by a high allocation rate, which leads to more frequent collections, and by objects living long enough to be copied several times.' },
    { level: 'scenario', question: 'After every redeployment on an application server, Metaspace grows, until the fifth one ends in an error. What is happening?', answer: 'The old application\'s class loader is still reachable, so none of its classes can be unloaded. Typical holders: threads started by the application that are still running, `ThreadLocal` values in the server\'s threads, JDBC drivers registered with `DriverManager`, or static registrations in shared libraries. I take a heap dump after undeploying, look for the old class loader and follow the path to the GC root. The remedy is to stop threads and executors and remove registrations when shutting down. Alternatively, restart the process with each release instead of redeploying, which is usual with containers.' },
    { level: 'production', question: 'You are to set the memory of a service in a container with a 2 GB limit. How do you proceed?', answer: 'I measure the whole process, not just the heap. Under realistic load, I look at the occupancy of the old generation after collections; this is the real need. The heap receives about two to three times that. With Native Memory Tracking, I determine the rest: threads times stack, Metaspace, code cache, direct buffers, and the collector\'s own data. As a start, I set `MaxRAMPercentage` to about 70 and observe the resident memory of the process as well as pauses. Request and limit for memory in Kubernetes get the same value, so that the pod is not displaced. I add a heap dump on error, `ExitOnOutOfMemoryError`, and an alarm at 85 percent. Then comes a load test of several hours, since leaks and fragmentation do not show up after five minutes.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read sizes', task: 'Start a program with `-Xmx64m` and print `maxMemory`.', expected: 'The value is about 64 MB, and fits the option.' },
    { level: 'intermediate', title: 'Generations in the log', task: 'Create many short-lived objects with `-Xlog:gc` and read the output.', expected: 'You see `Pause Young` entries whose heap hardly grows afterwards.' },
    { level: 'advanced', title: 'Analyse a leak', task: 'Write a program that adds entries to a static map until it fails with `-Xmx64m -XX:+HeapDumpOnOutOfMemoryError`, and open the dump in Eclipse MAT.', expected: 'The dominator tree names the map and the class holding it.' },
  ],
  quiz: [
    { question: 'Where are class descriptions stored?', options: ['In Eden', 'On the stack', 'In Metaspace', 'In the old generation'], answer: 2, explanation: 'Since Java 8, outside the heap.' },
    { question: 'Why does a process need more memory than -Xmx?', options: ['Stacks, Metaspace, code cache and buffers lie outside the heap', 'The option is only a suggestion', 'Objects are stored twice', 'Because of the log files'], answer: 0, explanation: '`-Xmx` limits only the heap.' },
    { question: 'When does an object move to the old generation?', options: ['Immediately', 'After surviving several young collections', 'When it has no reference', 'After one second'], answer: 1, explanation: 'Its age decides, or a lack of space in the survivor area.' },
  ],
  diagrams: ['jvm-architecture', 'java-memory'],
};
