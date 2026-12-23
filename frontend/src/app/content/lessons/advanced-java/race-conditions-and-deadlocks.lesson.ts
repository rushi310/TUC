import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'race-conditions-and-deadlocks',
  title: 'Race Conditions and Deadlocks',
  level: 'advanced',
  minutes: 40,
  summary: 'Recognising and fixing the two classic errors with threads: results that depend on timing, and threads waiting for each other forever.',

  definition: [
    'A race condition exists if the result depends on the order in which threads happen to run. Typical patterns are read-modify-write and check-then-act.',
    'In a deadlock, two or more threads wait for locks in a circle. None can continue.',
    'A livelock means that threads keep reacting to each other without progress. Starvation means that one thread practically never gets its turn.',
  ],
  why: [
    'Race conditions damage data without an exception: double bookings, wrong stocks, lost orders.',
    'A deadlock stops parts of a server until it is restarted.',
    'Both occur rarely on the developer\'s computer. Knowing the patterns is more reliable than searching afterwards.',
  ],
  internals: [
    'A deadlock needs four conditions at the same time: mutual exclusion, holding while waiting, no taking away, and a circle of waiting. Removing one of them is enough.',
    'The simplest rule is a fixed order in which locks are acquired. Then no circle can arise.',
    '`ThreadMXBean.findDeadlockedThreads()` and `jcmd <pid> Thread.print` find deadlocks with `synchronized` and `ReentrantLock`.',
    'A data race is defined more narrowly: two unsynchronised accesses to the same variable, at least one of them writing. Code without data races can still contain a race condition.',
  ],
  syntax: [
    {
      title: 'Dangerous and safe',
      level: 'beginner',
      language: 'java',
      code: `if (!map.containsKey(id)) map.put(id, load(id));      // check, then act: gap in between
map.computeIfAbsent(id, this::load);                  // one step with ConcurrentHashMap`,
    },
    {
      title: 'Fixed order',
      level: 'intermediate',
      language: 'java',
      code: `Account first = a.id() < b.id() ? a : b;
Account second = first == a ? b : a;
synchronized (first) { synchronized (second) { move(a, b, amount); } }`,
    },
    {
      title: 'Giving up instead of waiting',
      level: 'advanced',
      language: 'java',
      code: `if (lock.tryLock(200, TimeUnit.MILLISECONDS)) {
    try { work(); } finally { lock.unlock(); }
} else {
    throw new BusyException("Please try again");
}`,
    },
  ],
  examples: [
    {
      title: 'Identify the race condition',
      level: 'beginner',
      language: 'java',
      filename: 'LastTicket.java',
      code: `import java.util.concurrent.CountDownLatch;

public class LastTicket {
    static int ticketsLeft = 1;
    static int sold = 0;

    static void buyUnsafe(CountDownLatch bothChecked) throws InterruptedException {
        if (ticketsLeft > 0) {                  // check
            bothChecked.countDown();
            bothChecked.await();                // forces the unfavourable order
            synchronized (LastTicket.class) { ticketsLeft--; sold++; }    // act
        }
    }

    static synchronized boolean buySafe() {
        if (ticketsLeft <= 0) return false;
        ticketsLeft--;
        sold++;
        return true;
    }

    static void runTwo(Runnable task) throws InterruptedException {
        Thread a = new Thread(task), b = new Thread(task);
        a.start(); b.start(); a.join(); b.join();
    }

    public static void main(String[] args) throws InterruptedException {
        CountDownLatch latch = new CountDownLatch(2);
        runTwo(() -> { try { buyUnsafe(latch); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } });
        System.out.println("unsafe: sold " + sold + ", left " + ticketsLeft);

        ticketsLeft = 1;
        sold = 0;
        runTwo(LastTicket::buySafe);
        System.out.println("safe: sold " + sold + ", left " + ticketsLeft);
    }
}`,
      output: `unsafe: sold 2, left -1
safe: sold 1, left 0`,
      runnable: true,
      steps: [
        'Both threads see one ticket and both sell it.',
        'The `CountDownLatch` forces the rare sequence. In this way, the error can be shown reliably in a test.',
        'Although the change itself was protected, the check lay outside. Both belong in the same block.',
      ],
    },
    {
      title: 'Deadlock and fixed order',
      level: 'intermediate',
      language: 'java',
      filename: 'Transfers.java',
      code: `import java.util.concurrent.atomic.AtomicBoolean;

public class Transfers {
    static class Account {
        final int id; int balance;
        Account(int id, int balance) { this.id = id; this.balance = balance; }
    }

    /** Dangerous: from 1 to 2 and from 2 to 1 at the same time can block each other. */
    static void transferRisky(Account from, Account to, int amount) {
        synchronized (from) { synchronized (to) { from.balance -= amount; to.balance += amount; } }
    }

    /** Safe: always the lower number first. */
    static void transfer(Account from, Account to, int amount) {
        Account first = from.id < to.id ? from : to;
        Account second = from.id < to.id ? to : from;
        synchronized (first) {
            synchronized (second) {
                if (from.balance < amount) return;
                from.balance -= amount;
                to.balance += amount;
            }
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Account a = new Account(1, 100_000), b = new Account(2, 100_000);
        Thread t1 = new Thread(() -> { for (int i = 0; i < 50_000; i++) transfer(a, b, 1); });
        Thread t2 = new Thread(() -> { for (int i = 0; i < 50_000; i++) transfer(b, a, 1); });
        t1.start(); t2.start();
        t1.join(10_000); t2.join(10_000);
        System.out.println("finished: " + (!t1.isAlive() && !t2.isAlive()));
        System.out.println(a.balance + " + " + b.balance + " = " + (a.balance + b.balance));
    }
}`,
      output: `finished: true
100000 + 100000 = 200000`,
      runnable: true,
      steps: [
        'With `transferRisky`, thread 1 could hold account 1 and wait for 2, while thread 2 holds 2 and waits for 1.',
        'With the fixed order, both want account 1 first. One waits, the other finishes.',
        'The total remains unchanged. Such invariants are good tests for code with threads.',
      ],
    },
    {
      title: 'Creating and finding a deadlock',
      level: 'advanced',
      language: 'java',
      filename: 'DeadlockFinder.java',
      code: `import java.lang.management.*;
import java.util.Arrays;
import java.util.concurrent.*;
import java.util.concurrent.locks.ReentrantLock;

public class DeadlockFinder {
    public static void main(String[] args) throws Exception {
        ReentrantLock stock = new ReentrantLock(), orders = new ReentrantLock();
        CyclicBarrier bothHoldOne = new CyclicBarrier(2);

        Thread a = new Thread(() -> takeBoth(stock, orders, bothHoldOne), "stock-first");
        Thread b = new Thread(() -> takeBoth(orders, stock, bothHoldOne), "orders-first");
        a.start(); b.start();

        ThreadMXBean threads = ManagementFactory.getThreadMXBean();
        long[] ids = null;
        for (int i = 0; i < 200 && ids == null; i++) { Thread.sleep(10); ids = threads.findDeadlockedThreads(); }
        String[] names = Arrays.stream(threads.getThreadInfo(ids)).map(ThreadInfo::getThreadName).sorted().toArray(String[]::new);
        System.out.println("deadlock between " + String.join(" and ", names));

        a.interrupt();                                  // lockInterruptibly makes the rescue possible
        a.join(); b.join();
        System.out.println("resolved, locks free: " + (!stock.isLocked() && !orders.isLocked()));
    }

    static void takeBoth(ReentrantLock first, ReentrantLock second, CyclicBarrier barrier) {
        try {
            first.lockInterruptibly();
            try {
                barrier.await();
                second.lockInterruptibly();
                try { System.out.println(Thread.currentThread().getName() + " got both"); }
                finally { second.unlock(); }
            } catch (InterruptedException e) {           // still holds the first lock, so this line comes before the other thread goes on
                System.out.println(Thread.currentThread().getName() + " gave up");
            } finally { first.unlock(); }
        } catch (InterruptedException | BrokenBarrierException e) { throw new IllegalStateException(e); }
    }
}`,
      output: `deadlock between orders-first and stock-first
stock-first gave up
orders-first got both
resolved, locks free: true`,
      runnable: true,
      steps: [
        'The barrier makes sure that each thread already holds its first lock.',
        '`findDeadlockedThreads` finds the circle. A thread dump prints the same under "Found one Java-level deadlock".',
        '`lockInterruptibly` can be interrupted. With `synchronized`, only a restart would help.',
      ],
    },
  ],
  lineByLine: [
    { code: 'computeIfAbsent, putIfAbsent, merge', note: 'Check and change in one step.' },
    { code: 'tryLock(time, unit)', note: 'Waits only for a limited time.' },
    { code: 'CountDownLatch, CyclicBarrier', note: 'Create a certain order in tests.' },
    { code: 'jcmd <pid> Thread.print', note: 'Names threads and locks of a deadlock.' },
  ],
  realWorld: [
    'Booking systems: the last seat must not be sold twice.',
    'Transfers between two accounts.',
    'Databases: there too, transactions can block each other. The database then ends one of them, and the application repeats it.',
  ],
  mistakes: [
    { mistake: 'Looking for race conditions with `Thread.sleep` in the code.', fix: 'Only shifts the time. Protect the common operation.' },
    { mistake: 'Calling foreign code (callbacks, listeners) while holding a lock.', fix: 'It can acquire other locks. Call it outside.' },
    { mistake: 'Using the `hashCode` as the order without handling equality.', fix: 'Use a unique id or an additional lock for the equal case.' },
    { mistake: 'Protecting only within the JVM, though several servers run.', fix: 'Lock in the database, with a unique index or optimistic locking.' },
  ],
  bestPractices: [
    'Hold as few locks as possible at the same time, ideally one.',
    'Document the order of locks.',
    'Set time limits wherever possible.',
    'Use constraints in the database as the last safeguard.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a race condition?', answer: 'An error where the result depends on which thread is faster. Example: two threads check whether a ticket is left, both see one, and both sell it. The cause is a gap between checking and changing.' },
    { level: 'beginner', question: 'What is a deadlock?', answer: 'Two threads each hold a lock and wait for the other\'s. Neither gives up its own, so both wait forever. The program does not crash, but this part stands still.' },
    { level: 'intermediate', question: 'Which four conditions must be fulfilled for a deadlock?', answer: 'Mutual exclusion: a resource belongs to one thread. Hold and wait: a thread holds one and waits for another. No preemption: nobody takes it away. Circular wait: the waiting forms a circle. It is enough to exclude one; in practice, mostly the circle, through a fixed order.' },
    { level: 'intermediate', question: 'Is code correct if every single method is synchronized?', answer: 'Not necessarily. Every call is protected, but not the sequence of several calls. `if (!list.contains(x)) list.add(x)` with a synchronised list has a gap between the calls. The compound operation needs a common lock or a method that does both.' },
    { level: 'advanced', question: 'How does a race condition differ from a data race?', answer: 'A data race is a term of the memory model: two threads access the same variable without happens-before, and at least one writes. This can be recognised mechanically and is removed with `volatile`, locks or atomics. A race condition is an error in the logic: the order of correct individual steps violates a rule. An example without a data race: two `AtomicInteger` calls, `if (stock.get() > 0) stock.decrementAndGet()`. Every access is safe, but the stock can become negative. The solution is an operation that checks and changes together, such as `updateAndGet` or a lock.' },
    { level: 'scenario', question: 'Customers occasionally receive the same invoice number. The code is: max = repository.findMaxNumber(); save(max + 1). Explain the error and the solution.', answer: 'This is read-modify-write across the database. Two requests read the same maximum and save the same number. `synchronized` would only help with a single server. First I add a unique index, so that a duplicate can never be stored. For assigning, I use a sequence or a counter row that is changed with `UPDATE … SET n = n + 1 RETURNING n` in the same transaction. If numbers have to be without gaps, as required for invoices in some countries, the counter row must be in the same transaction, since sequences leave gaps after a rollback. A test with many parallel requests checks uniqueness. Duplicate numbers already assigned have to be clarified with accounting.' },
    { level: 'production', question: 'A server no longer responds, CPU load is near zero. How do you find out whether it is a deadlock, and what comes next?', answer: 'Low load with hanging requests indicates waiting. I take several thread dumps with `jcmd`, before anyone restarts. If there is "Found one Java-level deadlock", I have threads, locks and lines. If not, I look at what most are waiting for: often it is the connection pool, where each request holds one connection and needs a second, which is a deadlock without locks that the JVM cannot recognise. Then I restart to restore service. For the correction, I determine a fixed order or reduce it to one lock, or take only one connection per request. Afterwards, I add a test that forces the order with a barrier, time limits for pools and locks, and a health check that notices the standstill, so that the platform can restart the instance on its own.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find the gap', task: 'Mark the critical place in four short code sections and name the pattern (check-then-act or read-modify-write).', expected: 'Each place has a suitable correction.' },
    { level: 'intermediate', title: 'Philosophers', task: 'Implement the five dining philosophers once with and once without a deadlock.', expected: 'The safe variant runs to the end, and you name the condition that was removed.' },
    { level: 'advanced', title: 'Test for a race', task: 'Write a test that makes a double booking visible reliably with a `CyclicBarrier`.', expected: 'It fails before the correction and passes afterwards.' },
  ],
  quiz: [
    { question: 'What prevents deadlocks with several locks?', options: ['More threads', 'volatile', 'A fixed order of acquisition', 'Longer waiting times'], answer: 2, explanation: 'Then no circle can arise.' },
    { question: 'What is wrong with if (map.get(k) == null) map.put(k, v) with a ConcurrentHashMap?', options: ['Nothing', 'Another thread can intervene between both calls', 'get is not thread-safe', 'Compile error'], answer: 1, explanation: '`putIfAbsent` does both in one step.' },
    { question: 'How do you recognise a deadlock in production?', options: ['By high CPU load', 'By an exception', 'With a thread dump', 'By the GC log'], answer: 2, explanation: 'It names the threads and locks.' },
  ],
  diagrams: [],
};
