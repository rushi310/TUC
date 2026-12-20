import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'concurrency',
  title: 'Concurrency Utilities',
  level: 'advanced',
  minutes: 45,
  summary: 'The toolbox java.util.concurrent: flexible locks, atomic variables, concurrent collections and helpers for coordination, and which one fits which problem.',

  definition: [
    '`java.util.concurrent` offers ready-made, tested building blocks for programs with several threads.',
    'Atomic variables such as `AtomicInteger` change a value in one indivisible step, without a lock.',
    'Concurrent collections such as `ConcurrentHashMap` can be used by many threads at the same time without locking the whole collection.',
  ],
  why: [
    'Your own constructions with `synchronized` and `wait` are lengthy and easily wrong.',
    'The building blocks scale better, because threads hinder each other less.',
    'They offer more possibilities: time limits, shared reading, counting permits.',
  ],
  internals: [
    'Atomic classes use the processor instruction compare-and-set (CAS): the new value is written only if the old one is still the expected one. Otherwise, it is tried again.',
    '`ReentrantLock` is based on `AbstractQueuedSynchronizer`, which holds a state number and a queue of waiting threads. Unlike `synchronized`, it must be released in `finally`.',
    '`ConcurrentHashMap` locks only a single bin when writing; reading needs no lock. Iterators are "weakly consistent": they throw no exception, but do not necessarily show new entries.',
    '`CopyOnWriteArrayList` copies the array with every change. This is only worthwhile if reading is far more frequent than writing.',
  ],
  syntax: [
    {
      title: 'Lock with release',
      level: 'beginner',
      language: 'java',
      code: `private final ReentrantLock lock = new ReentrantLock();

void add(int n) {
    lock.lock();
    try { total += n; } finally { lock.unlock(); }
}`,
    },
    {
      title: 'Atomic operations',
      level: 'intermediate',
      language: 'java',
      code: `AtomicInteger stock = new AtomicInteger(5);
stock.decrementAndGet();
stock.updateAndGet(n -> Math.max(0, n - 1));
boolean changed = stock.compareAndSet(3, 10);
LongAdder visits = new LongAdder();   // better than AtomicLong with many writers
visits.increment();`,
    },
    {
      title: 'Map operations in one step',
      level: 'advanced',
      language: 'java',
      code: `map.merge(word, 1, Integer::sum);
map.computeIfAbsent(city, c -> new CopyOnWriteArrayList<>()).add(name);
map.compute(id, (key, old) -> old == null ? 1 : old + 1);`,
    },
  ],
  examples: [
    {
      title: 'Counting words with several threads',
      level: 'beginner',
      language: 'java',
      filename: 'WordCount.java',
      code: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class WordCount {
    public static void main(String[] args) throws InterruptedException {
        List<String> texts = List.of("java is fast", "java is safe", "java has threads", "threads need care");
        ConcurrentHashMap<String, Integer> counts = new ConcurrentHashMap<>();
        AtomicInteger words = new AtomicInteger();

        List<Thread> threads = new ArrayList<>();
        for (String text : texts) {
            Thread t = new Thread(() -> {
                for (String word : text.split(" ")) {
                    counts.merge(word, 1, Integer::sum);
                    words.incrementAndGet();
                }
            });
            threads.add(t);
            t.start();
        }
        for (Thread t : threads) t.join();
        System.out.println(words.get() + " words");
        System.out.println(new TreeMap<>(counts));
    }
}`,
      output: `12 words
{care=1, fast=1, has=1, is=2, java=3, need=1, safe=1, threads=2}`,
      runnable: true,
      steps: [
        '`merge` reads, adds and writes in one protected step.',
        '`AtomicInteger` counts without a lock and without losses.',
        'The `TreeMap` at the end is only for a sorted output.',
      ],
    },
    {
      title: 'Locks with more options',
      level: 'intermediate',
      language: 'java',
      filename: 'PriceBoard.java',
      code: `import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.*;

public class PriceBoard {
    private final ReadWriteLock lock = new ReentrantReadWriteLock();
    private final Map<String, Integer> prices = new HashMap<>();

    void set(String item, int price) {
        lock.writeLock().lock();
        try { prices.put(item, price); } finally { lock.writeLock().unlock(); }
    }

    int total(List<String> items) {                 // several readers at the same time
        lock.readLock().lock();
        try { return items.stream().mapToInt(i -> prices.getOrDefault(i, 0)).sum(); }
        finally { lock.readLock().unlock(); }
    }

    public static void main(String[] args) throws InterruptedException {
        PriceBoard board = new PriceBoard();
        board.set("tea", 20);
        board.set("coffee", 35);
        System.out.println(board.total(List.of("tea", "coffee", "tea")));

        ReentrantLock printer = new ReentrantLock(true);           // fair: in order of arrival
        printer.lock();
        Thread impatient = new Thread(() -> {
            try {
                if (printer.tryLock(50, TimeUnit.MILLISECONDS)) printer.unlock();
                else System.out.println("printer busy, trying later");
            } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        });
        impatient.start();
        impatient.join();
        System.out.println("held by me: " + printer.isHeldByCurrentThread() + ", count " + printer.getHoldCount());
        printer.unlock();

        try { printer.unlock(); } catch (IllegalMonitorStateException e) { System.out.println("not the owner"); }
    }
}`,
      output: `75
printer busy, trying later
held by me: true, count 1
not the owner`,
      runnable: true,
      steps: [
        'The read lock can be held by several threads, the write lock only by one.',
        '`tryLock` with a time prevents endless waiting.',
        'A read-write lock is only worthwhile with long, frequent reads. With short ones, `ConcurrentHashMap` is faster and simpler.',
      ],
    },
    {
      title: 'Limiting, coordinating and CAS',
      level: 'advanced',
      language: 'java',
      filename: 'CoordinationTools.java',
      code: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

public class CoordinationTools {
    static final AtomicInteger stock = new AtomicInteger(5);

    static boolean take() {                                   // own CAS loop: never below zero
        while (true) {
            int now = stock.get();
            if (now == 0) return false;
            if (stock.compareAndSet(now, now - 1)) return true;
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Semaphore twoAtOnce = new Semaphore(2);               // e.g. limit of an external service
        AtomicInteger inside = new AtomicInteger(), most = new AtomicInteger(), sold = new AtomicInteger();
        CountDownLatch done = new CountDownLatch(20);

        for (int i = 0; i < 20; i++) {
            new Thread(() -> {
                try {
                    twoAtOnce.acquire();
                    try {
                        most.accumulateAndGet(inside.incrementAndGet(), Math::max);
                        if (take()) sold.incrementAndGet();
                        inside.decrementAndGet();
                    } finally { twoAtOnce.release(); }
                } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                finally { done.countDown(); }
            }).start();
        }
        System.out.println("all finished: " + done.await(5, TimeUnit.SECONDS));
        System.out.println("sold " + sold + ", stock " + stock);
        System.out.println("never more than two inside: " + (most.get() <= 2));

        Map<String, List<String>> byCity = new ConcurrentHashMap<>();
        byCity.computeIfAbsent("Pune", c -> new CopyOnWriteArrayList<>()).add("Asha");
        byCity.computeIfAbsent("Pune", c -> new CopyOnWriteArrayList<>()).add("Ben");
        for (String name : byCity.get("Pune")) if (name.equals("Asha")) byCity.get("Pune").add("Chitra");
        System.out.println(byCity);
        try { byCity.put("Goa", null); } catch (NullPointerException e) { System.out.println("no null in ConcurrentHashMap"); }
    }
}`,
      output: `all finished: true
sold 5, stock 0
never more than two inside: true
{Pune=[Asha, Ben, Chitra]}
no null in ConcurrentHashMap`,
      runnable: true,
      steps: [
        '`compareAndSet` fails if another thread was faster. The loop then reads again.',
        'The semaphore has two permits. The third thread waits until one is returned.',
        '`CopyOnWriteArrayList` iterates over the state at the beginning. Changes during the loop are permitted and not visited.',
        '`null` is forbidden, because `get` could otherwise not distinguish "missing" from "value is null".',
      ],
    },
  ],
  lineByLine: [
    { code: 'lock.lock(); try { } finally { unlock(); }', note: 'Fixed pattern. `lock()` stands before `try`.' },
    { code: 'LongAdder', note: 'Counter with several cells for many writers.' },
    { code: 'Semaphore(n)', note: 'At most n at the same time.' },
    { code: 'ConcurrentSkipListMap', note: 'Sorted and concurrent.' },
  ],
  realWorld: [
    'Counters for metrics with `LongAdder`.',
    'Limiting simultaneous calls to a payment service with a `Semaphore`.',
    'Registered listeners in a `CopyOnWriteArrayList`.',
  ],
  mistakes: [
    { mistake: 'Forgetting `unlock` or not putting it into `finally`.', fix: 'After an exception, the lock stays held forever. Keep to the pattern.' },
    { mistake: '`size()` of a `ConcurrentHashMap` for decisions.', fix: 'Only an estimate while others write. Decide with `compute` or an atomic counter.' },
    { mistake: 'Long calculations or changes to the same map in `computeIfAbsent`.', fix: 'Blocks other keys or throws an exception. Keep it short.' },
    { mistake: 'Several atomic variables for one rule.', fix: 'Only each one is indivisible. Use a lock or an immutable object in an `AtomicReference`.' },
  ],
  bestPractices: [
    'Choose the simplest tool: immutable, then concurrent collection, then atomic, then lock.',
    'Prefer `synchronized` if no additional ability of `ReentrantLock` is needed.',
    'Set time limits when waiting.',
    'Use `Collections.synchronizedMap` only for old code.',
  ],
  interview: [
    { level: 'beginner', question: 'What is java.util.concurrent?', answer: 'A package of the JDK with tools for several threads: thread pools, locks, atomic variables, concurrent collections, blocking queues, and helpers such as `CountDownLatch` and `Semaphore`. They save your own code with `wait` and `notify`.' },
    { level: 'beginner', question: 'What is an AtomicInteger useful for?', answer: 'For a number that several threads change. `incrementAndGet()` reads, adds and writes in one indivisible step, so that no increase is lost. No `synchronized` is needed.' },
    { level: 'intermediate', question: 'How does ReentrantLock differ from synchronized?', answer: 'Both lock exclusively and can be entered repeatedly. `ReentrantLock` additionally offers `tryLock` with time, interruptible waiting, fair order and several conditions. In return, it has to be released by hand in `finally`. `synchronized` releases automatically and is shorter, so I use it when the rest is not needed.' },
    { level: 'intermediate', question: 'How does ConcurrentHashMap differ from Hashtable and synchronizedMap?', answer: 'The old ones lock the whole map for each access, also when reading, and iterating needs an additional lock. `ConcurrentHashMap` reads without a lock and only locks a bin when writing. It offers combined operations such as `merge` and `computeIfAbsent`, and its iterators never throw `ConcurrentModificationException`. It does not permit `null`.' },
    { level: 'advanced', question: 'How does compare-and-set work, and what is the ABA problem?', answer: 'CAS compares the value with the expected one and exchanges it only if they are equal, as one processor instruction. Algorithms read the value, calculate the new one and repeat if CAS fails. No thread holds a lock, so nobody can block the others. With strong competition, however, the repetitions cost computing time; `LongAdder` spreads it over several cells. ABA: a value changes from A to B and back to A. CAS does not notice. This is irrelevant for counters, but dangerous with linked structures whose nodes are reused. `AtomicStampedReference` adds a version number. In Java, it occurs more rarely, since the garbage collector does not reuse objects that are still referenced.' },
    { level: 'scenario', question: 'A cache based on ConcurrentHashMap loads the same customer ten times in parallel at the start. How do you solve it?', answer: 'The code probably does `get`, then loads, then `put`. `computeIfAbsent(id, this::load)` makes sure that only one thread loads per key, and the others wait for the result. Since it blocks the bin during loading, which can affect other keys, with slow loading I prefer `Map<Id, CompletableFuture<Customer>>`: the future is entered at once, and loading happens outside. Failed futures must be removed, or the error stays in the cache. In practice, I would take Caffeine, which solves this and also offers an upper limit and expiry.' },
    { level: 'production', question: 'You are to limit calls to a partner service that tolerates at most 20 simultaneous requests. What do you build?', answer: 'Within one instance, a `Semaphore` with 20 permits and `tryAcquire` with a short time limit, releasing in `finally`. If no permit is available, the caller gets a clear rejection or a fallback value instead of waiting without end. With several instances, the limit must be divided, or a common limiter in Redis or at the gateway is needed; a fixed division is simpler and often enough. In addition, there are a time limit for the call itself, a circuit breaker for failures, and repetitions with increasing intervals only for idempotent requests. Resilience4j offers all of these as tested building blocks. I measure the utilisation of permits and the number of rejections, and in a load test I check that the limit really holds and that a slow partner does not block the whole service.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Choose the tool', task: 'Assign a suitable building block to eight situations, such as a counter, a list of listeners, a start signal.', expected: 'Each choice is justified in one sentence.' },
    { level: 'intermediate', title: 'Own CAS loop', task: 'Implement `addUpTo(int n, int max)` with `compareAndSet`.', expected: 'With 100 threads, the maximum is never exceeded.' },
    { level: 'advanced', title: 'Compare counters', task: 'Compare `synchronized`, `AtomicLong` and `LongAdder` with 1 and 16 threads.', expected: 'A table and an explanation for the difference.' },
  ],
  quiz: [
    { question: 'Where does unlock() belong?', options: ['At the end of the try block', 'In finally', 'In catch', 'It happens automatically'], answer: 1, explanation: 'Otherwise, an exception leaves the lock held.' },
    { question: 'What does compareAndSet(3, 10) do with the value 4?', options: ['Sets 10', 'Sets 3', 'Changes nothing and returns false', 'Throws an exception'], answer: 2, explanation: 'The expected value does not match.' },
    { question: 'Which collection suits rare changes and very frequent reading of a list?', options: ['Vector', 'LinkedList', 'ArrayList', 'CopyOnWriteArrayList'], answer: 3, explanation: 'It copies when writing, and reads without a lock.' },
  ],
  diagrams: [],
};
