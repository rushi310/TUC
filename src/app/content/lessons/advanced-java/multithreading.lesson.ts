import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'multithreading',
  title: 'Multithreading',
  level: 'advanced',
  minutes: 35,
  summary: 'Starting threads, waiting for them and ending them: processes and threads, the six states of a thread, Runnable, join and interrupt.',

  definition: [
    'A process is a running program with its own memory. A thread is a sequence of execution inside a process. All threads of a process share the heap.',
    '`Runnable` describes a task. `Thread` executes it. `start()` begins a new sequence; `run()` would be an ordinary method call.',
    'A thread is always in one of six states: `NEW`, `RUNNABLE`, `BLOCKED`, `WAITING`, `TIMED_WAITING`, `TERMINATED`.',
  ],
  why: [
    'While one thread waits for the network, another can go on working.',
    'Several threads use several processor cores for large calculations.',
    'Web servers process every request in a thread. Even those who never write `new Thread` write code that is executed by several threads.',
  ],
  internals: [
    'A platform thread corresponds to a thread of the operating system, with a stack of about 1 MB. The operating system decides when which one runs. The order is therefore not predictable.',
    '`join()` waits for the end of a thread. Everything the thread wrote is then guaranteed to be visible.',
    '`interrupt()` is a request. `sleep`, `wait` and `join` answer with an `InterruptedException` and delete the mark. Computing code must check `isInterrupted()` itself.',
    'Daemon threads do not keep the JVM alive. When only daemon threads are left, it ends, without executing their `finally` blocks.',
  ],
  syntax: [
    {
      title: 'Starting and waiting',
      level: 'beginner',
      language: 'java',
      code: `Thread worker = new Thread(() -> System.out.println("working"));
worker.start();
worker.join();`,
    },
    {
      title: 'With name and settings',
      level: 'intermediate',
      language: 'java',
      code: `Thread mail = Thread.ofPlatform().name("mail-sender").daemon(true).start(this::sendMails);`,
    },
    {
      title: 'Reacting to an interruption',
      level: 'advanced',
      language: 'java',
      code: `try {
    Thread.sleep(1_000);
} catch (InterruptedException e) {
    Thread.currentThread().interrupt();   // restore the mark
    return;
}`,
    },
  ],
  examples: [
    {
      title: 'Two threads, one result',
      level: 'beginner',
      language: 'java',
      filename: 'TwoThreads.java',
      code: `public class TwoThreads {
    static long sum(int from, int to) {
        long total = 0;
        for (int i = from; i <= to; i++) total += i;
        return total;
    }

    public static void main(String[] args) throws InterruptedException {
        long[] parts = new long[2];                         // each thread writes only its own place
        Thread first = new Thread(() -> parts[0] = sum(1, 500_000));
        Thread second = new Thread(() -> parts[1] = sum(500_001, 1_000_000));
        first.start();
        second.start();
        first.join();
        second.join();
        System.out.println(parts[0] + parts[1]);
    }
}`,
      output: `500000500000`,
      runnable: true,
      steps: [
        '`start` returns immediately. Both calculations run side by side.',
        '`join` waits for each one. Without it, `main` might read zeros.',
        'The threads share no place in the array, so no lock is needed.',
      ],
    },
    {
      title: 'States of a thread',
      level: 'intermediate',
      language: 'java',
      filename: 'ThreadStates.java',
      code: `public class ThreadStates {
    static void awaitState(Thread t, Thread.State state) throws InterruptedException {
        while (t.getState() != state) Thread.sleep(1);
        System.out.println(t.getName() + ": " + t.getState());
    }

    public static void main(String[] args) throws InterruptedException {
        Object lock = new Object();
        Thread sleeper = new Thread(() -> { try { Thread.sleep(200); } catch (InterruptedException e) { } }, "sleeper");
        Thread blocked = new Thread(() -> { synchronized (lock) { } }, "blocked");
        System.out.println(sleeper.getName() + ": " + sleeper.getState());
        sleeper.start();
        awaitState(sleeper, Thread.State.TIMED_WAITING);
        synchronized (lock) {
            blocked.start();
            awaitState(blocked, Thread.State.BLOCKED);
        }
        sleeper.join();
        blocked.join();
        System.out.println(sleeper.getName() + ": " + sleeper.getState());
        try { sleeper.start(); } catch (IllegalThreadStateException e) { System.out.println("a thread starts only once"); }
    }
}`,
      output: `sleeper: NEW
sleeper: TIMED_WAITING
blocked: BLOCKED
sleeper: TERMINATED
a thread starts only once`,
      runnable: true,
      steps: [
        '`TIMED_WAITING`: waits for a limited time. `WAITING`: waits without a limit, for example with `join`.',
        '`BLOCKED`: waits for a lock held by another thread.',
        'A thread dump shows exactly these states.',
      ],
    },
    {
      title: 'Ending in an orderly way',
      level: 'advanced',
      language: 'java',
      filename: 'GracefulStop.java',
      code: `import java.util.concurrent.atomic.AtomicInteger;

public class GracefulStop {
    static class Importer implements Runnable {
        final AtomicInteger imported = new AtomicInteger();
        @Override public void run() {
            try {
                while (!Thread.currentThread().isInterrupted()) {
                    imported.incrementAndGet();
                    Thread.sleep(5);                          // stands for waiting for data
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } finally {
                System.out.println("connection closed");
            }
        }
    }

    public static void main(String[] args) throws InterruptedException {
        Importer importer = new Importer();
        Thread thread = new Thread(importer, "importer");
        thread.setUncaughtExceptionHandler((t, e) -> System.out.println(t.getName() + " failed: " + e.getMessage()));
        thread.start();
        Thread.sleep(60);
        thread.interrupt();
        thread.join(1_000);
        System.out.println("stopped: " + !thread.isAlive() + ", imported something: " + (importer.imported.get() > 0));

        Thread faulty = new Thread(() -> { throw new IllegalStateException("no data"); }, "faulty");
        faulty.setUncaughtExceptionHandler((t, e) -> System.out.println(t.getName() + " failed: " + e.getMessage()));
        faulty.start();
        faulty.join();
        System.out.println("main continues");
    }
}`,
      output: `connection closed
stopped: true, imported something: true
faulty failed: no data
main continues`,
      runnable: true,
      steps: [
        '`interrupt` wakes the thread from `sleep`. The `finally` block cleans up.',
        '`join(1_000)` waits at most one second. Then you could log that the thread does not react.',
        'An exception in one thread ends only this one. Without a handler, it easily goes unnoticed.',
      ],
    },
  ],
  lineByLine: [
    { code: 'thread.start()', note: 'New sequence of execution. `run()` would remain in the same one.' },
    { code: 'thread.join()', note: 'Waits for the end.' },
    { code: 'Thread.sleep(Duration.ofMillis(50))', note: 'Pauses the current thread and keeps all locks.' },
    { code: 'thread.interrupt()', note: 'Request to stop.' },
  ],
  realWorld: [
    'Servers with one thread per request.',
    'A user interface that remains usable during a calculation.',
    'Background tasks such as sending mails or cleaning up caches.',
  ],
  mistakes: [
    { mistake: 'Calling `run()` instead of `start()`.', fix: 'Runs in the same thread. Call `start()`.' },
    { mistake: 'Swallowing `InterruptedException` with an empty `catch`.', fix: 'The thread can no longer be stopped. Restore the mark or pass the exception on.' },
    { mistake: 'Using `Thread.stop()`.', fix: 'Removed in its function since Java 20: throws an exception. Use `interrupt`.' },
    { mistake: 'Waiting with `sleep` until another thread is "surely finished".', fix: 'Unreliable. Use `join` or tools from `java.util.concurrent`.' },
  ],
  bestPractices: [
    'Use an `ExecutorService` instead of creating threads yourself.',
    'Give threads names. This makes logs and thread dumps readable.',
    'Share as little changeable data as possible.',
    'Plan from the start how each thread ends.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a process and a thread?', answer: 'A process has its own memory and is separated from others by the operating system. Threads live in a process and share its heap and open files, but each has its own stack. Threads are cheaper and exchange data easily, but need coordination.' },
    { level: 'beginner', question: 'What is the difference between start() and run()?', answer: '`start()` has the JVM create a new thread that then executes `run()`. Calling `run()` directly executes the method in the current thread like any other. `start()` may be called only once.' },
    { level: 'intermediate', question: 'Is it better to implement Runnable or extend Thread?', answer: '`Runnable`. The task is then separated from the execution, and the same object can be handed to an `ExecutorService` or a virtual thread. The class also keeps its freedom to inherit from another one. Extending `Thread` is only sensible to change the thread itself.' },
    { level: 'intermediate', question: 'What do sleep() and join() do?', answer: '`sleep` pauses the current thread for at least the given time and does not release locks. `join` lets the current thread wait until another has ended. Both can be interrupted and then throw `InterruptedException`.' },
    { level: 'advanced', question: 'How does interruption work in Java, and how should code deal with it?', answer: 'Each thread has a mark. `interrupt()` sets it, and blocking methods react with `InterruptedException` and delete it. Code therefore has three options: declare the exception and pass it on; clean up, set the mark again and return; or, at the top level of a thread, end it. Computing loops check `isInterrupted()` at intervals. Blocking calls that do not react to it, such as reading from a classic socket, are ended by closing the resource. This is cooperative on purpose: only the thread itself knows when its data is in a consistent state.' },
    { level: 'scenario', question: 'A program does not end although main has finished. What do you check?', answer: 'At least one non-daemon thread is still running. I take a thread dump with `jcmd <pid> Thread.print` and look for threads without `daemon`. Frequent causes are an `ExecutorService` without `shutdown`, a `Timer`, or a connection pool that was not closed. Then I close it in an orderly way, with try-with-resources or in a shutdown hook. Making everything a daemon thread would be the wrong solution, since work may then be cut off in the middle.' },
    { level: 'production', question: 'A service has 4000 threads and responds slowly. How do you proceed?', answer: 'I take three thread dumps ten seconds apart and group them by name and state. If most are waiting for the same lock or the same database, they are the symptom, not the cause: the backlog arises at the slow place. If a pool without an upper limit is growing, names such as `pool-17-thread-900` show that executors are being created per request. Immediate measures are time limits for external calls, upper limits for pools, and rejecting excess load early. In the long term, I fit the number of threads to the work: about the number of cores for calculations, virtual threads for waiting. In monitoring, I add the number of threads by state, and an alarm.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Order', task: 'Start five threads, each printing its number, and run the program ten times.', expected: 'You see different orders and explain why.' },
    { level: 'intermediate', title: 'Parallel counting', task: 'Count the words of several texts with one thread each, and combine the results after `join`.', expected: 'The total matches a calculation without threads.' },
    { level: 'advanced', title: 'Stoppable calculation', task: 'Write a search for prime numbers that ends within 100 ms after `interrupt`.', expected: 'The thread ends, and the numbers found until then are output.' },
  ],
  quiz: [
    { question: 'What does calling run() directly do?', options: ['It starts a thread', 'It executes the method in the current thread', 'Compile error', 'It waits for the thread'], answer: 1, explanation: 'Only `start()` creates a thread.' },
    { question: 'In which state is a thread waiting for a synchronized lock?', options: ['WAITING', 'NEW', 'BLOCKED', 'TERMINATED'], answer: 2, explanation: '`WAITING` arises with `wait` and `join`.' },
    { question: 'What should you do in a catch for InterruptedException if you cannot pass it on?', options: ['Nothing', 'Call System.exit', 'Call sleep again', 'Set the mark again with interrupt()'], answer: 3, explanation: 'Otherwise, the request is lost.' },
  ],
  diagrams: ['java-threads'],
};
