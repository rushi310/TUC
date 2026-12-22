import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'virtual-threads',
  title: 'Virtual Threads',
  level: 'advanced',
  minutes: 35,
  summary: 'Lightweight threads since Java 21: how they work, for which tasks they are suitable, and what to watch out for with pinning, pools and limits.',

  definition: [
    'A virtual thread is a `Thread` managed by the JVM and not by the operating system. Millions of them are possible.',
    'It runs on a platform thread, its carrier. If it blocks, for example while waiting for the network, the JVM detaches it, and the carrier serves another virtual thread.',
    'They were developed in Project Loom and finalised in Java 21 (JEP 444).',
  ],
  why: [
    'One thread per request is easy to write, read and debug. With platform threads, however, the number is limited to a few thousand.',
    'Virtual threads keep the simple style and nevertheless achieve a high number of simultaneous requests.',
    'Asynchronous chains with callbacks become unnecessary in many cases.',
  ],
  internals: [
    'The carriers are threads of a `ForkJoinPool`, by default as many as cores. The stack of a virtual thread lies on the heap as long as it is waiting, and grows as needed.',
    'Pinning: in Java 21 to 23, a virtual thread cannot be detached while it is in a `synchronized` block or a native call. It then also blocks the carrier. Since Java 24 (JEP 491), `synchronized` no longer causes this; native calls still do.',
    'Virtual threads are always daemon threads and do not have a name by default. They are not pooled: one new thread for each task.',
    'They make waiting cheaper, not computing. For pure calculations, the number of cores remains the limit.',
  ],
  syntax: [
    {
      title: 'Starting',
      level: 'beginner',
      language: 'java',
      code: `Thread thread = Thread.startVirtualThread(() -> System.out.println("hello"));
thread.join();`,
    },
    {
      title: 'One thread for each task',
      level: 'intermediate',
      language: 'java',
      code: `try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
    Future<String> user = executor.submit(() -> fetch("/user/1"));
    Future<String> cart = executor.submit(() -> fetch("/cart/1"));
    render(user.get(), cart.get());
}`,
    },
    {
      title: 'Finding pinning',
      level: 'advanced',
      language: 'bash',
      code: `java -Djdk.tracePinnedThreads=full -jar app.jar     # Java 21 to 23
jcmd <pid> Thread.dump_to_file -format=json threads.json`,
    },
  ],
  examples: [
    {
      title: 'Ten thousand waiting tasks',
      level: 'beginner',
      language: 'java',
      filename: 'ManyThreads.java',
      code: `import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;

public class ManyThreads {
    public static void main(String[] args) throws Exception {
        long start = System.nanoTime();
        List<Future<Integer>> futures = new ArrayList<>();
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 10_000; i++) {
                int n = i;
                futures.add(executor.submit(() -> { Thread.sleep(Duration.ofMillis(200)); return n; }));
            }
        }
        long sum = 0;
        for (Future<Integer> f : futures) sum += f.get();
        long millis = (System.nanoTime() - start) / 1_000_000;
        System.out.println("sum " + sum);
        System.out.println("under 10 seconds instead of 2000: " + (millis < 10_000));

        Thread t = Thread.ofVirtual().name("mail").start(() -> { });
        t.join();
        System.out.println(t.getName() + " virtual " + t.isVirtual() + " daemon " + t.isDaemon());
    }
}`,
      output: `sum 49995000
under 10 seconds instead of 2000: true
mail virtual true daemon true`,
      runnable: true,
      steps: [
        'One after the other, 10,000 times 200 ms would take 2000 seconds. Here, all wait at the same time.',
        'While sleeping, a virtual thread does not occupy a carrier.',
        '`close()` at the end of `try` waits for all tasks.',
      ],
    },
    {
      title: 'Limiting instead of pooling',
      level: 'intermediate',
      language: 'java',
      filename: 'LimitedAccess.java',
      code: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class LimitedAccess {
    static final Semaphore DATABASE = new Semaphore(10);        // as many as the connection pool has
    static final AtomicInteger active = new AtomicInteger();
    static final AtomicInteger most = new AtomicInteger();

    static int query(int id) throws InterruptedException {
        DATABASE.acquire();
        try {
            most.accumulateAndGet(active.incrementAndGet(), Math::max);
            Thread.sleep(5);
            return id * 2;
        } finally {
            active.decrementAndGet();
            DATABASE.release();
        }
    }

    public static void main(String[] args) throws Exception {
        long sum = 0;
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<Integer>> results = new ArrayList<>();
            for (int i = 1; i <= 500; i++) { int id = i; results.add(executor.submit(() -> query(id))); }
            for (Future<Integer> r : results) sum += r.get();
        }
        System.out.println("sum " + sum);
        System.out.println("at most 10 queries at once: " + (most.get() <= 10));
    }
}`,
      output: `sum 250500
at most 10 queries at once: true`,
      runnable: true,
      steps: [
        'Previously, the size of the pool limited the load. With virtual threads, this natural limit is missing.',
        'The `Semaphore` protects the scarce resource, not the number of threads.',
        'Waiting for the permit is also cheap, since the carrier becomes free.',
      ],
    },
    {
      title: 'Pinning and ReentrantLock',
      level: 'advanced',
      language: 'java',
      filename: 'PinningDemo.java',
      code: `import java.util.concurrent.*;
import java.util.concurrent.locks.ReentrantLock;

public class PinningDemo {
    /** Java 21–23: the carrier is blocked during the wait. Since Java 24, it is not. */
    static class OldStyle {
        synchronized String load() throws InterruptedException { Thread.sleep(50); return "data"; }
    }

    /** Releases the carrier with all versions. */
    static class LoomFriendly {
        private final ReentrantLock lock = new ReentrantLock();
        String load() throws InterruptedException {
            lock.lock();
            try { Thread.sleep(50); return "data"; } finally { lock.unlock(); }
        }
    }

    static int run(Callable<String> task, int n) throws Exception {
        int ok = 0;
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var futures = new java.util.ArrayList<Future<String>>();
            for (int i = 0; i < n; i++) futures.add(executor.submit(task));
            for (var f : futures) if (f.get().equals("data")) ok++;
        }
        return ok;
    }

    public static void main(String[] args) throws Exception {
        System.out.println("synchronized: " + run(() -> new OldStyle().load(), 20) + " results");
        System.out.println("ReentrantLock: " + run(() -> new LoomFriendly().load(), 20) + " results");

        ThreadLocal<String> user = new ThreadLocal<>();
        Thread t = Thread.startVirtualThread(() -> {
            user.set("asha");
            System.out.println("ThreadLocal works: " + user.get());
        });
        t.join();
        System.out.println("own value per thread: " + (user.get() == null));
    }
}`,
      output: `synchronized: 20 results
ReentrantLock: 20 results
ThreadLocal works: asha
own value per thread: true`,
      runnable: true,
      steps: [
        'The results are the same. The difference lies in the duration and in how many other threads can run in the meantime.',
        'Every task has its own lock object here. The waiting in `synchronized` nevertheless holds the carrier on Java 21 to 23.',
        '`ThreadLocal` works, but with a million threads, every value exists a million times. Large buffers do not belong there.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Thread.ofVirtual().start(task)', note: 'Single virtual thread.' },
    { code: 'Executors.newVirtualThreadPerTaskExecutor()', note: 'New virtual thread for each task.' },
    { code: 'spring.threads.virtual.enabled=true', note: 'Spring Boot 3.2 or later processes requests with virtual threads.' },
    { code: 'Semaphore', note: 'Limits access to scarce resources.' },
  ],
  realWorld: [
    'Web services that mostly wait for databases and other services.',
    'Programs that query thousands of addresses.',
    'Replacing complicated asynchronous chains with readable code.',
  ],
  mistakes: [
    { mistake: 'Keeping virtual threads in a fixed pool.', fix: 'Removes the advantage. One thread per task.' },
    { mistake: 'Using them for heavy calculations.', fix: 'No gain. Use a pool with as many threads as cores.' },
    { mistake: 'Expecting that the database can now handle more.', fix: 'It has the same limits. Use a semaphore or connection pool.' },
    { mistake: 'Leaving long `synchronized` blocks with waiting on Java 21.', fix: 'Carriers are blocked. Use `ReentrantLock` or update Java and the drivers.' },
  ],
  bestPractices: [
    'Write simple blocking code.',
    'Set a time limit for everything that waits.',
    'Test under load before the switch, with the real drivers.',
    'Pass the context as a parameter instead of through large `ThreadLocal` values.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a virtual thread?', answer: 'A very light thread managed by the JVM. It is used like a normal `Thread`, but while waiting it does not occupy an operating system thread. Therefore, a program can have hundreds of thousands of them. They are a fixed part of Java since version 21.' },
    { level: 'beginner', question: 'Do virtual threads make a program faster?', answer: 'Not a single task. They make it possible to have more tasks waiting at the same time. Programs that mostly wait for network or database achieve a higher throughput. Pure calculations gain nothing.' },
    { level: 'intermediate', question: 'Why should you not pool virtual threads?', answer: 'Pools exist because platform threads are expensive. Virtual ones are cheap and created in microseconds. A pool would only limit the number again. If a limit is needed, it is for the resource, and a `Semaphore` expresses this directly.' },
    { level: 'intermediate', question: 'What happens when a virtual thread blocks?', answer: 'The JVM saves its stack on the heap and detaches it from the carrier. The carrier immediately takes another virtual thread that is ready. When the data is there, the thread is continued, possibly on another carrier. The code does not notice.' },
    { level: 'advanced', question: 'What is pinning and how do you deal with it?', answer: 'Pinned means: the virtual thread stays attached to its carrier while blocking. In Java 21 to 23, this happens in `synchronized` blocks and during native calls, since Java 24 only with native frames on the stack. If it happens often and for a long time, all carriers are occupied, and the program stands still although hardly anything is being computed. I find it with the Flight Recorder event `jdk.VirtualThreadPinned`. Short blocks without waiting are harmless. Long ones with network or database access, I convert to `ReentrantLock`, or I update the library; many drivers have already been converted. The cleanest solution is Java 25 as the next LTS version.' },
    { level: 'scenario', question: 'After switching on virtual threads in Spring Boot, the service reports "Connection is not available, request timed out". Why?', answer: 'Before, Tomcat limited the number of simultaneous requests to 200 threads, and this also limited the pressure on the connection pool. Now, thousands of requests run at the same time and compete for, say, 10 connections. Most wait longer than the time limit. Increasing the pool only moves the problem to the database. I limit the simultaneous accesses, hold connections for a shorter time, such as no external calls within a transaction, and reject excess requests early with 503. Then I measure again. The example shows: virtual threads remove one limit, and the next one becomes visible.' },
    { level: 'production', question: 'How would you decide whether a service with reactive code (WebFlux) should be changed to virtual threads?', answer: 'I look at the reasons for which it became reactive. If it was only about many simultaneous requests, virtual threads can do the same with simpler code: normal stack traces, normal debugging, normal transactions. If it uses streams with backpressure, server-sent events or step-by-step processing of large amounts of data, the reactive model remains suitable. The database access counts too: R2DBC would be replaced by JDBC. I build one typical endpoint in both variants, and compare throughput, the 99th percentile, memory and behaviour with a slow partner. I would write new services in the simple style. I would only convert running ones when they are changed anyway or when maintenance demonstrably costs a lot, and one endpoint at a time.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Comparison', task: 'Let 1000 tasks with 100 ms waiting time run with a fixed pool of 50 and with virtual threads.', expected: 'The measured times are explained (about 2 s and about 0.1 s).' },
    { level: 'intermediate', title: 'Set a limit', task: 'Extend a program with virtual threads so that at most 5 simultaneous requests go to each host.', expected: 'One semaphore per host in a `ConcurrentHashMap`.' },
    { level: 'advanced', title: 'Check suitability', task: 'Assess four tasks (image processing, web scraper, database report, encryption of large files).', expected: 'Each assessment names the share of waiting and computing.' },
  ],
  quiz: [
    { question: 'For which tasks are virtual threads suitable?', options: ['Matrix calculations', 'Many tasks that mostly wait', 'Programs with one thread', 'Compressing videos'], answer: 1, explanation: 'Waiting does not occupy a carrier.' },
    { question: 'What replaces a pool as a limit with virtual threads?', options: ['A larger heap', 'Thread.sleep', 'A Semaphore for the scarce resource', 'synchronized on all methods'], answer: 2, explanation: 'The resource is limited, not the thread.' },
    { question: 'What causes pinning in Java 21?', options: ['Every Thread.sleep', 'Waiting inside synchronized', 'Creating many threads', 'ReentrantLock'], answer: 1, explanation: 'Since Java 24, this is fixed for `synchronized`.' },
  ],
  diagrams: ['java-threads'],
};
