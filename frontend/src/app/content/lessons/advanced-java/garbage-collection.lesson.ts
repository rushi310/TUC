import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'garbage-collection',
  title: 'Garbage Collection',
  level: 'advanced',
  minutes: 40,
  summary: 'How the JVM recognises objects that are no longer needed, what distinguishes Serial, Parallel, G1 and ZGC, and how to tune with measurements instead of guesses.',

  definition: [
    'The garbage collector frees the memory of objects that can no longer be reached from a GC root.',
    'GC roots are, among others, local variables of running methods, static fields, running threads and JNI references.',
    'A collection can stop all threads of the program (stop-the-world). The duration of these pauses and the share of computing time are the two most important measurements.',
  ],
  why: [
    'Nobody has to free memory by hand. This excludes whole classes of errors, such as access to freed memory.',
    'Nevertheless, pauses cause slow responses. Whoever knows the collectors can choose according to the goal.',
    'A leak in Java is an object that is still reachable but no longer needed. The collector cannot help there.',
  ],
  internals: [
    'Marking starts at the roots and follows all references. Everything not marked is rubbish. Cycles are therefore no problem, unlike with reference counting.',
    'Young collections copy survivors. Old regions are marked mostly at the same time as the program runs, and then compacted.',
    'G1 divides the heap into regions, first cleans those with the most rubbish, and tries to keep to a pause goal (200 ms by default).',
    'ZGC does nearly all of its work while the program runs. Its pauses are below a millisecond and do not grow with the heap. Since Java 21 it can work with generations: `-XX:+UseZGC -XX:+ZGenerational`. In Java 23 this became the default, so the second option is no longer needed there.',
  ],
  syntax: [
    {
      title: 'Choosing a collector',
      level: 'beginner',
      language: 'bash',
      code: `java -XX:+UseG1GC       -jar app.jar   # standard on servers
java -XX:+UseParallelGC -jar app.jar   # highest throughput, longer pauses
java -XX:+UseSerialGC   -jar app.jar   # one thread, small heaps
java -XX:+UseZGC -XX:+ZGenerational -jar app.jar   # Java 21: very short pauses`,
    },
    {
      title: 'Goal and log',
      level: 'intermediate',
      language: 'bash',
      code: `java -XX:MaxGCPauseMillis=100 -Xlog:gc*:file=gc.log:time,uptime -jar app.jar`,
    },
    {
      title: 'Kinds of references',
      level: 'advanced',
      language: 'java',
      code: `SoftReference<byte[]> soft = new SoftReference<>(data);   // cleared when memory runs short
WeakReference<byte[]> weak = new WeakReference<>(data);   // cleared at the next collection`,
    },
  ],
  examples: [
    {
      title: 'Reachable or not',
      level: 'beginner',
      language: 'java',
      filename: 'Reachability.java',
      code: `import java.lang.ref.WeakReference;

public class Reachability {
    static class Report { byte[] data = new byte[1_000]; }

    static boolean goneAfterGc(WeakReference<?> reference) throws InterruptedException {
        for (int i = 0; i < 50 && reference.get() != null; i++) { System.gc(); Thread.sleep(10); }
        return reference.get() == null;
    }

    static Report kept = new Report();                     // static field: GC root

    public static void main(String[] args) throws InterruptedException {
        WeakReference<Report> first = new WeakReference<>(kept);
        WeakReference<Report> second = new WeakReference<>(new Report());
        System.out.println("held by a static field, gone: " + goneAfterGc(first));
        System.out.println("held by nobody, gone: " + goneAfterGc(second));
        kept = null;
        System.out.println("after kept = null, gone: " + goneAfterGc(first));
    }
}`,
      output: `held by a static field, gone: false
held by nobody, gone: true
after kept = null, gone: true`,
      runnable: true,
      steps: [
        'A `WeakReference` does not keep the object alive. It only allows us to look.',
        '`System.gc()` is a request, not a command. With the standard settings of HotSpot, it is fulfilled; the loop repeats it to be safe.',
        'Setting to `null` is rarely necessary with local variables, but important with long-lived fields.',
      ],
    },
    {
      title: 'Cycles and caches',
      level: 'intermediate',
      language: 'java',
      filename: 'CyclesAndCaches.java',
      code: `import java.lang.ref.WeakReference;
import java.util.*;

public class CyclesAndCaches {
    static class Person { Person partner; final String name; Person(String name) { this.name = name; } }

    static void collect(WeakReference<?> r) throws InterruptedException {
        for (int i = 0; i < 50 && r.get() != null; i++) { System.gc(); Thread.sleep(10); }
    }

    static WeakReference<Person> couple() {
        Person asha = new Person("Asha"), ben = new Person("Ben");
        asha.partner = ben;
        ben.partner = asha;
        return new WeakReference<>(asha);
    }

    public static void main(String[] args) throws InterruptedException {
        WeakReference<Person> inCycle = couple();
        collect(inCycle);
        System.out.println("cycle collected: " + (inCycle.get() == null));

        Map<Object, String> labels = new WeakHashMap<>();
        Object key = new Object();
        labels.put(key, "in use");
        labels.put(new Object(), "forgotten");
        WeakReference<Object> probe = new WeakReference<>(new Object());
        collect(probe);
        for (int i = 0; i < 50 && labels.size() > 1; i++) Thread.sleep(10);
        System.out.println("entries left: " + labels.size() + " " + labels.get(key));

        Map<Integer, String> lru = new LinkedHashMap<>(16, 0.75f, true) {
            @Override protected boolean removeEldestEntry(Map.Entry<Integer, String> eldest) { return size() > 3; }
        };
        for (int i = 1; i <= 5; i++) lru.put(i, "page " + i);
        System.out.println("bounded cache: " + lru.keySet());
    }
}`,
      output: `cycle collected: true
entries left: 1 in use
bounded cache: [3, 4, 5]`,
      runnable: true,
      steps: [
        'The two persons refer to each other, but no root leads to them.',
        '`WeakHashMap` drops entries whose key nobody else holds.',
        'A cache with a fixed upper limit is more predictable than weak or soft references.',
      ],
    },
    {
      title: 'Reading a GC log',
      level: 'advanced',
      language: 'bash',
      filename: 'gc-analysis.sh',
      code: `# Program creating many short-lived objects, with a small heap
java -Xmx256m -XX:+UseG1GC -Xlog:gc AllocationDemo > gc.log

grep -c "Pause Young" gc.log                       # number of young collections
grep "Pause Full" gc.log || echo "no full collection"
grep "Pause Young" gc.log | head -3`,
      output: `42
no full collection
[0.112s][info][gc] GC(0) Pause Young (Normal) (G1 Evacuation Pause) 23M->3M(256M) 2.104ms
[0.139s][info][gc] GC(1) Pause Young (Normal) (G1 Evacuation Pause) 148M->3M(256M) 1.377ms
[0.163s][info][gc] GC(2) Pause Young (Normal) (G1 Evacuation Pause) 151M->3M(256M) 1.214ms`,
      steps: [
        'This output is an example. The numbers differ with each run and computer.',
        '`148M->3M(256M)` means: occupied before, occupied after, size of the heap. Hardly anything survives here.',
        'If the middle value rises from collection to collection, objects accumulate.',
        'A `Pause Full` with G1 is a warning sign: the heap is too small or the collector cannot keep up.',
      ],
    },
  ],
  lineByLine: [
    { code: '-XX:MaxGCPauseMillis=100', note: 'Goal of G1, not a guarantee.' },
    { code: '-Xlog:gc*', note: 'Detailed log, with low costs also in production.' },
    { code: 'WeakReference / SoftReference', note: 'Reference that does not hold the object.' },
    { code: 'Cleaner, AutoCloseable', note: 'Release of foreign resources instead of `finalize`.' },
  ],
  realWorld: [
    'Web services with G1 and a pause goal fitting their response time.',
    'Nightly calculations with the Parallel collector, where only the total duration counts.',
    'Trading or game servers with large heaps and ZGC.',
  ],
  mistakes: [
    { mistake: 'Calling `System.gc()` regularly.', fix: 'Causes expensive full collections. Leave it out.' },
    { mistake: 'Copying 20 options from a blog post.', fix: 'Nobody knows their effect. Start with the heap size and a collector.' },
    { mistake: 'Releasing files in `finalize`.', fix: 'Time uncertain, deprecated for removal. Use try-with-resources.' },
    { mistake: 'Static collections as a cache without a limit.', fix: 'Leak. Use an upper limit and expiry time.' },
  ],
  bestPractices: [
    'First set the goal: throughput, pause or memory use.',
    'Change one option at a time and measure under realistic load.',
    'Reduce the allocation rate in hot spots before changing the collector.',
    'Keep GC logs in production with rotation.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the garbage collector do?', answer: 'It finds objects no longer reachable from the running program and frees their memory. It runs automatically when memory gets short. The programmer only has to make sure that references to unnecessary objects are not kept.' },
    { level: 'beginner', question: 'Can you force the garbage collector to run?', answer: 'No. `System.gc()` is a request that the JVM may ignore, for example with `-XX:+DisableExplicitGC`. In normal programs, the call does not belong in the code.' },
    { level: 'intermediate', question: 'What are GC roots?', answer: 'The starting points of the search: local variables and parameters on the stacks of all threads, static fields of loaded classes, running threads themselves, objects used as locks, and references from native code. An object lives as long as a chain of strong references leads from a root to it.' },
    { level: 'intermediate', question: 'Compare strong, soft, weak and phantom references.', answer: 'A strong one is the normal reference and keeps the object. A soft one is cleared when memory runs short. A weak one is cleared at the next collection as soon as no strong one exists any more, such as in `WeakHashMap`. A phantom one never returns the object and only reports that it has been removed; `Cleaner` builds on it.' },
    { level: 'advanced', question: 'How do G1, Parallel GC and ZGC differ, and when would you choose which?', answer: 'Parallel stops the program for the whole collection and uses all cores. The throughput is highest, the pauses grow with the heap; suitable for batch jobs. G1 works in regions, marks concurrently and keeps to a pause goal. It is the balanced default for servers. ZGC also moves objects while the program runs, using coloured pointers and checks when loading references. Pauses remain below a millisecond even with terabytes, but it costs some throughput and additional memory. I start with G1 and switch to ZGC when measurements show that the pauses spoil the response times at the 99th percentile.' },
    { level: 'scenario', question: 'Every few hours, the response time of a service rises to 8 seconds for a moment. The GC log shows "Pause Full". What do you do?', answer: 'With G1, a full collection is the emergency solution when concurrent cleaning was not finished in time. I look at the log before the event: if the occupancy after each collection rises continuously, it is a leak, and I examine a heap dump. If it is stable, the peak allocation is too high: perhaps a report loading a large result into memory, or many humongous objects. Remedies are processing in portions, a larger heap, or an earlier start of the marking with a lower `InitiatingHeapOccupancyPercent`. I also check whether something calls `System.gc()`; the log names the cause in brackets. Afterwards, I compare the same load.' },
    { level: 'production', question: 'How would you introduce GC tuning for a service with a requirement of 100 ms at the 99th percentile?', answer: 'First I check whether the GC is the cause at all: I lay response times and pauses over each other. If they do not match, I look at the database and locks. If they do, I record the GC log for at least a day and note the allocation rate, the live data after marking, and the distribution of pauses. The order of the steps: a sufficient heap (three to four times the live data), then a lower pause goal, then a comparison with ZGC. At the same time, I look for the biggest allocators with the Flight Recorder, since less rubbish helps with every collector. Every change goes to one instance under real load first, next to unchanged ones. I record the result with numbers and remove options that bring nothing, so that nobody has to guess in two years why they are there.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Follow the roots', task: 'Explain for five objects of a small program at which line they become unreachable.', expected: 'The reasoning names the last reference in each case.' },
    { level: 'intermediate', title: 'Compare collectors', task: 'Let the same allocation program run with Serial, Parallel and G1, and compare the total time and the longest pause.', expected: 'A table with three rows and a sentence on each difference.' },
    { level: 'advanced', title: 'Find a leak', task: 'Build a service with listeners that are registered but never removed, and prove the leak with a log and heap dump.', expected: 'After correction, the occupancy stays stable after collections.' },
  ],
  quiz: [
    { question: 'What happens to two objects that only refer to each other?', options: ['They stay forever', 'They are collected', 'Exception', 'They go into Metaspace'], answer: 1, explanation: 'No root leads to them.' },
    { question: 'What does 148M->3M(256M) in a GC log mean?', options: ['Occupied before, after, heap size', 'Young, old, total', 'Time, number, size', 'Minimum, average, maximum'], answer: 0, explanation: 'Here, nearly everything was rubbish.' },
    { question: 'Which collector is the default on a typical server with Java 21?', options: ['Serial', 'Parallel', 'G1', 'ZGC'], answer: 2, explanation: 'With few cores or little memory, the JVM chooses Serial instead.' },
  ],
  diagrams: ['jvm-architecture', 'java-gc'],
};
