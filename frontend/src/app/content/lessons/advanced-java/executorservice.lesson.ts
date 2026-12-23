import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'executorservice',
  title: 'ExecutorService',
  level: 'advanced',
  minutes: 40,
  summary: 'Submitting tasks to thread pools, obtaining results with Future, choosing pool sizes and shutting pools down in an orderly way.',

  definition: [
    'An `ExecutorService` accepts tasks and executes them with its threads. Creating a task and executing it are separated.',
    '`execute` starts a `Runnable` without a result. `submit` also accepts a `Callable` and returns a `Future`, through which the result, an exception or a cancellation can be accessed.',
    'A thread pool keeps threads ready and reuses them. Further tasks wait in a queue.',
  ],
  why: [
    'Creating a thread costs time and memory. A pool avoids this and limits the number.',
    'An upper limit protects the program and the systems behind it from overload.',
    'With the pool, starting, waiting and ending are in one place.',
  ],
  internals: [
    'Order in `ThreadPoolExecutor`: first, threads up to `corePoolSize` are created, then the queue is filled, and only when it is full do further threads up to `maximumPoolSize` follow. After that, the `RejectedExecutionHandler` decides.',
    '`Executors.newFixedThreadPool` uses a queue without a limit, `newCachedThreadPool` a number of threads without a limit. Both can use up the memory.',
    'With `submit`, exceptions are stored in the `Future` and only appear with `get()`, as the cause of an `ExecutionException`. With `execute`, they go to the handler of the thread.',
    'Since Java 19, `ExecutorService` implements `AutoCloseable`. `close()` waits until all tasks have finished.',
  ],
  syntax: [
    {
      title: 'Simple pool',
      level: 'beginner',
      language: 'java',
      code: `try (ExecutorService pool = Executors.newFixedThreadPool(4)) {
    pool.execute(() -> System.out.println("working"));
}   // waits for all tasks`,
    },
    {
      title: 'Result and time limit',
      level: 'intermediate',
      language: 'java',
      code: `Future<Integer> result = pool.submit(() -> calculate());
int value = result.get(2, TimeUnit.SECONDS);`,
    },
    {
      title: 'Pool with limits',
      level: 'advanced',
      language: 'java',
      code: `ExecutorService pool = new ThreadPoolExecutor(
    4, 8, 30, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(100),
    Thread.ofPlatform().name("import-", 1).factory(),
    new ThreadPoolExecutor.CallerRunsPolicy());`,
    },
  ],
  examples: [
    {
      title: 'Tasks with results',
      level: 'beginner',
      language: 'java',
      filename: 'PriceRequests.java',
      code: `import java.util.*;
import java.util.concurrent.*;

public class PriceRequests {
    static int price(String shop) throws InterruptedException {
        Thread.sleep(50);                         // stands for a network request
        return shop.length() * 100;
    }

    public static void main(String[] args) throws Exception {
        List<String> shops = List.of("Apex", "Bazaar", "Citymart");
        try (ExecutorService pool = Executors.newFixedThreadPool(3)) {
            List<Future<Integer>> futures = new ArrayList<>();
            for (String shop : shops) futures.add(pool.submit(() -> price(shop)));
            for (int i = 0; i < shops.size(); i++) System.out.println(shops.get(i) + ": " + futures.get(i).get());
        }
        System.out.println("pool closed");
    }
}`,
      output: `Apex: 400
Bazaar: 600
Citymart: 800
pool closed`,
      runnable: true,
      steps: [
        '`submit` returns immediately. The three requests run at the same time.',
        '`get` waits for the respective result. The output is therefore in the order of the list.',
        '`try` closes the pool and waits for all tasks (Java 19 or later).',
      ],
    },
    {
      title: 'Exceptions, time limits and cancellation',
      level: 'intermediate',
      language: 'java',
      filename: 'FutureErrors.java',
      code: `import java.util.List;
import java.util.concurrent.*;

public class FutureErrors {
    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);

        Future<Integer> failing = pool.submit(() -> Integer.parseInt("12a"));
        try { failing.get(); }
        catch (ExecutionException e) { System.out.println("cause: " + e.getCause().getClass().getSimpleName()); }

        CountDownLatch interrupted = new CountDownLatch(1);
        Future<String> slow = pool.submit(() -> {
            try { Thread.sleep(10_000); return "done"; }
            catch (InterruptedException e) { interrupted.countDown(); throw e; }
        });
        try { slow.get(50, TimeUnit.MILLISECONDS); }
        catch (TimeoutException e) { System.out.println("too slow, cancel: " + slow.cancel(true)); }
        System.out.println("task noticed it: " + interrupted.await(1, TimeUnit.SECONDS) + ", state " + slow.state());

        List<Callable<String>> mirrors = List.of(
                () -> { Thread.sleep(500); return "slow mirror"; },
                () -> "fast mirror");
        System.out.println(pool.invokeAny(mirrors));

        pool.shutdown();
        System.out.println("ended: " + pool.awaitTermination(2, TimeUnit.SECONDS));
        try { pool.submit(() -> "late"); } catch (RejectedExecutionException e) { System.out.println("no more tasks"); }
    }
}`,
      output: `cause: NumberFormatException
too slow, cancel: true
task noticed it: true, state CANCELLED
fast mirror
ended: true
no more tasks`,
      runnable: true,
      steps: [
        'Without `get()`, the `NumberFormatException` would never have become visible.',
        '`get` with a time limit only ends the waiting. The task itself runs on until `cancel(true)` interrupts it.',
        '`invokeAny` delivers the first successful result and cancels the rest.',
        '`Future.state()` exists since Java 19.',
      ],
    },
    {
      title: 'A pool under overload',
      level: 'advanced',
      language: 'java',
      filename: 'BoundedPool.java',
      code: `import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class BoundedPool {
    static void shutdown(ExecutorService pool) throws InterruptedException {
        pool.shutdown();                                            // no new tasks, finish the old ones
        if (!pool.awaitTermination(5, TimeUnit.SECONDS)) {
            pool.shutdownNow();                                     // interrupt
            if (!pool.awaitTermination(5, TimeUnit.SECONDS)) System.out.println("pool does not react");
        }
    }

    public static void main(String[] args) throws Exception {
        CountDownLatch release = new CountDownLatch(1);
        ThreadPoolExecutor pool = new ThreadPoolExecutor(2, 4, 10, TimeUnit.SECONDS,
                new ArrayBlockingQueue<>(3), Thread.ofPlatform().name("import-", 1).factory(),
                new ThreadPoolExecutor.AbortPolicy());
        AtomicInteger rejected = new AtomicInteger();
        for (int i = 1; i <= 10; i++) {
            try { pool.execute(() -> { try { release.await(); } catch (InterruptedException e) { } }); }
            catch (RejectedExecutionException e) { rejected.incrementAndGet(); }
            if (i == 2 || i == 5 || i == 10)
                System.out.println("after " + i + ": threads " + pool.getPoolSize() + ", waiting " + pool.getQueue().size() + ", rejected " + rejected);
        }
        release.countDown();
        shutdown(pool);
        System.out.println("completed " + pool.getCompletedTaskCount());

        ScheduledExecutorService timer = Executors.newSingleThreadScheduledExecutor();
        AtomicInteger runs = new AtomicInteger();
        ScheduledFuture<?> job = timer.scheduleAtFixedRate(() -> {
            if (runs.incrementAndGet() == 3) throw new IllegalStateException("third run failed");
        }, 0, 10, TimeUnit.MILLISECONDS);
        try { job.get(2, TimeUnit.SECONDS); } catch (ExecutionException e) { System.out.println(e.getCause().getMessage()); }
        Thread.sleep(50);
        System.out.println("runs: " + runs);
        shutdown(timer);
    }
}`,
      output: `after 2: threads 2, waiting 0, rejected 0
after 5: threads 2, waiting 3, rejected 0
after 10: threads 4, waiting 3, rejected 3
completed 7
third run failed
runs: 3`,
      runnable: true,
      steps: [
        'Tasks 1 and 2 get a thread, 3 to 5 the queue, 6 and 7 additional threads. 8 to 10 are rejected.',
        'Rejecting is honest: the caller can react. `CallerRunsPolicy` would have the caller execute the task itself and so slow it down.',
        'A periodic task ends for good after an exception. Always catch exceptions inside it.',
      ],
    },
  ],
  lineByLine: [
    { code: 'submit(callable)', note: '`Future` with result or exception.' },
    { code: 'invokeAll(list)', note: 'Waits for all. `invokeAny` for the first successful one.' },
    { code: 'shutdown() / shutdownNow()', note: 'Let it finish / interrupt and return waiting tasks.' },
    { code: 'Runtime.getRuntime().availableProcessors()', note: 'Starting point for pools that compute.' },
  ],
  realWorld: [
    'Processing uploads or generating PDF files in the background.',
    'Querying several services at the same time.',
    'Regular cleaning with a `ScheduledExecutorService`.',
  ],
  mistakes: [
    { mistake: 'Creating a new pool for each request.', fix: 'Threads without limit. One common pool as a field.' },
    { mistake: 'Never looking at the `Future` of `submit`.', fix: 'Exceptions disappear. Evaluate it or catch within the task.' },
    { mistake: 'A task waiting in the pool for another task of the same pool.', fix: 'With a full pool, everything stands still. Use separate pools or `CompletableFuture`.' },
    { mistake: '`ThreadLocal` values that are not removed.', fix: 'The next task sees foreign data. `remove()` in `finally`.' },
  ],
  bestPractices: [
    'Limit the number of threads and the queue.',
    'Name the threads after their purpose.',
    'Separate pools for calculations and for waiting.',
    'End pools when shutting down, with a time limit.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an ExecutorService?', answer: 'An interface for executing tasks in other threads. You hand over tasks with `submit` or `execute`, and the pool distributes them to its threads. At the end, it is closed with `shutdown` or try-with-resources.' },
    { level: 'beginner', question: 'What is the difference between Runnable and Callable?', answer: '`Runnable.run()` returns nothing and declares no checked exception. `Callable.call()` returns a value and may throw checked exceptions. Both can be passed to `submit`; the result is obtained with `Future.get()`.' },
    { level: 'intermediate', question: 'What is the difference between submit and execute with an exception?', answer: 'With `execute`, the exception reaches the `UncaughtExceptionHandler` of the thread and is usually printed. With `submit`, it is stored in the `Future` and only appears with `get()` as an `ExecutionException`. Whoever ignores the `Future` does not notice the error.' },
    { level: 'intermediate', question: 'How do you choose the size of a thread pool?', answer: 'For computing work, about the number of cores. For waiting work, more: number of cores times (1 + waiting time / computing time). But limits behind it count too, such as the connections to the database. The formula is the start; the result comes from a load test.' },
    { level: 'advanced', question: 'In which order does a ThreadPoolExecutor use core threads, queue and maximum threads, and which trap follows from it?', answer: 'First core threads, then the queue, only then additional threads up to the maximum, and finally rejection. The trap: with a queue without a limit, the maximum never takes effect. A pool with 2 core and 50 maximum threads and an unlimited `LinkedBlockingQueue` always works with 2. Therefore, the queue must be limited, or core and maximum set equal with `allowCoreThreadTimeOut(true)`. A `SynchronousQueue` passes tasks on directly, so that threads are created immediately. The rejection rule belongs to the decision: reject, have the caller execute it, or discard the oldest.' },
    { level: 'scenario', question: 'A nightly job with scheduleAtFixedRate has not run for three days. There is nothing in the log. What happened?', answer: 'An execution has probably thrown an exception. The executor then cancels all further runs and stores the exception in the `ScheduledFuture`, which nobody reads. I therefore wrap the body in a `try/catch` with logging. I also check whether the job is hanging, since a run that does not end prevents the next; a thread dump shows it. Afterwards, I set up a monitoring that reports if the last success is older than expected. For important jobs, I use a scheduler with storage, such as Quartz or db-scheduler, which also survives restarts and runs on only one of several instances.' },
    { level: 'production', question: 'When releasing a new version, tasks in the pool are lost. How do you set up an orderly shutdown?', answer: 'On the signal `SIGTERM`, the service first becomes "not ready", so that no new requests arrive. Then `shutdown()`, and `awaitTermination` with a time limit shorter than that of the platform, which in Kubernetes is 30 seconds by default. After that, `shutdownNow()`, and the list returned is saved or at least logged. Tasks must react to interruption and leave a consistent state, for example through transactions. What must never be lost does not belong solely in memory but in a database or a message broker, since a crash leaves no time for this procedure. In Spring, I set `setWaitForTasksToCompleteOnShutdown(true)` and `setAwaitTerminationSeconds`. I test it by ending the process under load and counting the tasks.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First pool', task: 'Calculate the factorials of 10 numbers with `invokeAll`.', expected: 'Results in the order of the input, and the pool is closed.' },
    { level: 'intermediate', title: 'Time limit', task: 'Query three simulated services; after 300 ms, missing answers are replaced by a default value.', expected: 'The total duration stays below 400 ms.' },
    { level: 'advanced', title: 'Choose a rejection rule', task: 'Compare the four finished rejection rules with a full pool.', expected: 'For each, a suitable and an unsuitable use is described.' },
  ],
  quiz: [
    { question: 'When does a pool with a full queue create additional threads?', options: ['Always', 'Only as long as maximumPoolSize has not been reached', 'Never', 'After 60 seconds'], answer: 1, explanation: 'After that, rejection follows.' },
    { question: 'What does future.get(1, SECONDS) do after the time has passed?', options: ['Returns null', 'Cancels the task', 'Throws TimeoutException, the task runs on', 'Waits further'], answer: 2, explanation: 'You have to cancel it yourself.' },
    { question: 'What is the problem with Executors.newFixedThreadPool(4) under overload?', options: ['It creates too many threads', 'It rejects tasks', 'It ends itself', 'Its queue grows without limit'], answer: 3, explanation: 'The fixed pool uses an unbounded LinkedBlockingQueue, so under overload tasks pile up until memory runs out.' },
  ],
  diagrams: ['java-threads'],
};
