import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'completablefuture',
  title: 'CompletableFuture',
  level: 'advanced',
  minutes: 40,
  summary: 'Linking asynchronous steps: starting, transforming, combining, handling errors and waiting for several results, without blocking threads in between.',

  definition: [
    'A `CompletableFuture` is a result that will be available later, and to which further steps can be attached.',
    '`supplyAsync` starts a calculation in another thread. `thenApply` transforms the result, `thenCompose` attaches a further asynchronous step, `thenCombine` joins two results.',
    '`exceptionally` and `handle` deal with errors. `allOf` and `anyOf` wait for several futures.',
  ],
  why: [
    'With `Future`, only `get()` is possible, which blocks. A `CompletableFuture` continues by itself when the result is there.',
    'Independent requests run at the same time. The total duration is then that of the longest, not the sum.',
    'Errors run through the whole chain and can be dealt with in one place.',
  ],
  internals: [
    'Without an executor of your own, the tasks run in `ForkJoinPool.commonPool()`. It is shared by the whole JVM and has only as many threads as cores minus one. Blocking calls do not belong there.',
    'Methods without `Async` run in the thread that completed the previous step, or in the caller if the result was already there. With `Async`, the step goes to an executor.',
    'Exceptions are wrapped in a `CompletionException` in later steps. `join()` throws this, `get()` throws `ExecutionException`.',
    '`cancel` does not interrupt the running task. It only completes the future with a `CancellationException`.',
  ],
  syntax: [
    {
      title: 'Starting and transforming',
      level: 'beginner',
      language: 'java',
      code: `CompletableFuture<Integer> length = CompletableFuture
    .supplyAsync(() -> "hello")
    .thenApply(String::length);
System.out.println(length.join());`,
    },
    {
      title: 'Dependent and independent steps',
      level: 'intermediate',
      language: 'java',
      code: `CompletableFuture<Order> order = findUser(id).thenCompose(user -> latestOrder(user));
CompletableFuture<Integer> total = price.thenCombine(shipping, Integer::sum);`,
    },
    {
      title: 'Error and time limit',
      level: 'advanced',
      language: 'java',
      code: `rates.orTimeout(500, TimeUnit.MILLISECONDS)
     .exceptionally(error -> Rates.DEFAULT);`,
    },
  ],
  examples: [
    {
      title: 'A chain',
      level: 'beginner',
      language: 'java',
      filename: 'GreetingChain.java',
      code: `import java.util.concurrent.CompletableFuture;

public class GreetingChain {
    public static void main(String[] args) {
        CompletableFuture<String> greeting = CompletableFuture
                .supplyAsync(() -> "  asha ")
                .thenApply(String::strip)
                .thenApply(name -> Character.toUpperCase(name.charAt(0)) + name.substring(1))
                .thenApply(name -> "Hello " + name);
        greeting.thenAccept(System.out::println).join();

        CompletableFuture<Integer> manual = new CompletableFuture<>();
        CompletableFuture<Integer> doubled = manual.thenApply(n -> n * 2);
        System.out.println("finished: " + doubled.isDone());
        manual.complete(21);
        System.out.println("result: " + doubled.join());
    }
}`,
      output: `Hello Asha
finished: false
result: 42`,
      runnable: true,
      steps: [
        'Each `thenApply` receives the result of the previous step and returns a new future.',
        '`thenAccept` uses the result up. `join` waits for the end.',
        'A future can also be completed from outside, for example by a callback of a library.',
      ],
    },
    {
      title: 'Combining several requests',
      level: 'intermediate',
      language: 'java',
      filename: 'ProductPage.java',
      code: `import java.util.List;
import java.util.concurrent.*;

public class ProductPage {
    record User(int id, String name) {}
    record Page(String user, int price, List<String> reviews) {}

    static final ExecutorService POOL = Executors.newFixedThreadPool(8);

    static <T> CompletableFuture<T> later(int millis, T value) {        // simulated service
        return CompletableFuture.supplyAsync(() -> {
            try { Thread.sleep(millis); } catch (InterruptedException e) { throw new CompletionException(e); }
            return value;
        }, POOL);
    }
    static CompletableFuture<User> user(int id) { return later(50, new User(id, "Asha")); }
    static CompletableFuture<Integer> discount(User user) { return later(50, user.id() == 1 ? 10 : 0); }
    static CompletableFuture<Integer> price() { return later(100, 500); }
    static CompletableFuture<List<String>> reviews() { return later(100, List.of("good", "fast")); }

    public static void main(String[] args) {
        long start = System.nanoTime();
        CompletableFuture<User> user = user(1);
        CompletableFuture<Integer> net = user.thenCompose(ProductPage::discount)      // needs the user
                .thenCombine(price(), (percent, price) -> price - price * percent / 100);
        CompletableFuture<List<String>> reviews = reviews();

        Page page = CompletableFuture.allOf(user, net, reviews)
                .thenApply(done -> new Page(user.join().name(), net.join(), reviews.join()))
                .join();
        long millis = (System.nanoTime() - start) / 1_000_000;
        System.out.println(page);
        System.out.println("faster than one after the other (300 ms): " + (millis < 300));

        Object first = CompletableFuture.anyOf(later(500, "slow"), later(10, "fast")).join();
        System.out.println(first);
        POOL.shutdown();
    }
}`,
      output: `Page[user=Asha, price=450, reviews=[good, fast]]
faster than one after the other (300 ms): true
fast`,
      runnable: true,
      steps: [
        '`thenCompose` is for steps that themselves return a future. `thenApply` would create a `CompletableFuture<CompletableFuture<Integer>>`.',
        '`price()` and `reviews()` start immediately and do not wait for the user.',
        'After `allOf`, the `join` calls do not block, since everything is finished.',
        'The own pool keeps blocking tasks away from the common pool.',
      ],
    },
    {
      title: 'Errors, time limits and partial results',
      level: 'advanced',
      language: 'java',
      filename: 'ResilientCalls.java',
      code: `import java.util.List;
import java.util.concurrent.*;
import java.util.stream.Stream;

public class ResilientCalls {
    static CompletableFuture<Integer> quote(String shop) {
        return switch (shop) {
            case "down" -> CompletableFuture.failedFuture(new IllegalStateException("shop is down"));
            case "hanging" -> new CompletableFuture<>();                     // never answers
            default -> CompletableFuture.completedFuture(shop.length() * 10);
        };
    }

    static CompletableFuture<String> safeQuote(String shop) {
        return quote(shop)
                .orTimeout(100, TimeUnit.MILLISECONDS)
                .handle((price, error) -> {
                    if (error == null) return shop + "=" + price;
                    Throwable cause = error instanceof CompletionException && error.getCause() != null ? error.getCause() : error;
                    return shop + "=" + cause.getClass().getSimpleName();
                });
    }

    public static void main(String[] args) {
        List<CompletableFuture<String>> all = Stream.of("apex", "down", "hanging", "city").map(ResilientCalls::safeQuote).toList();
        System.out.println(all.stream().map(CompletableFuture::join).toList());

        CompletableFuture<Integer> chain = quote("down")
                .thenApply(p -> { System.out.println("is skipped"); return p * 2; })
                .whenComplete((v, e) -> System.out.println("log: " + e.getClass().getSimpleName()))
                .exceptionally(e -> 0);
        System.out.println(chain.join());

        System.out.println(quote("hanging").completeOnTimeout(99, 50, TimeUnit.MILLISECONDS).join());
        try { quote("down").thenApply(p -> p + 1).join(); }
        catch (CompletionException e) { System.out.println("join: " + e.getCause().getMessage()); }
    }
}`,
      output: `[apex=40, down=IllegalStateException, hanging=TimeoutException, city=40]
log: CompletionException
0
99
join: shop is down`,
      runnable: true,
      steps: [
        'After an error, `thenApply` steps are skipped until `handle` or `exceptionally` follows.',
        '`handle` is always called and can replace the result. `whenComplete` only watches.',
        'Depending on the position in the chain, the exception arrives wrapped or directly. The code therefore unpacks it.',
        'One failed shop does not spoil the result of the others.',
      ],
    },
  ],
  lineByLine: [
    { code: 'thenApply / thenCompose', note: 'Function with a value / with a future as the result.' },
    { code: 'thenCombine(other, f)', note: 'Two independent results.' },
    { code: 'allOf(a, b).thenApply(v -> ...)', note: 'Waits for all. Returns `Void`, so get the results with `join`.' },
    { code: 'orTimeout / completeOnTimeout', note: 'Error or default value after a time.' },
  ],
  realWorld: [
    'Pages that combine data from several services.',
    '`HttpClient.sendAsync` returns a `CompletableFuture`.',
    'Asynchronous methods in Spring with `@Async`.',
  ],
  mistakes: [
    { mistake: '`join()` directly after each `supplyAsync`.', fix: 'Runs one after the other. Start all first, then wait.' },
    { mistake: 'Blocking calls in the common pool.', fix: 'Slows down the whole JVM. Pass your own executor.' },
    { mistake: 'No error handling at the end of the chain.', fix: 'Errors disappear silently. Add `exceptionally` or `whenComplete`.' },
    { mistake: '`thenApply` for a step that returns a future.', fix: 'Nested futures. Use `thenCompose`.' },
  ],
  bestPractices: [
    'Return futures and only wait at the edge of the program.',
    'Set a time limit for each external call.',
    'Pass the executor explicitly.',
    'With virtual threads, check whether simple blocking code is more readable.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the advantage of CompletableFuture over Future?', answer: 'With `Future`, you can only wait or ask whether it is finished. A `CompletableFuture` accepts further steps that start automatically when the result is there. Several can be combined, errors handled and results set by hand.' },
    { level: 'beginner', question: 'What is the difference between thenApply, thenAccept and thenRun?', answer: '`thenApply` receives the result and returns a new one. `thenAccept` receives it and returns nothing, for example for output. `thenRun` does not receive it and only executes something afterwards.' },
    { level: 'intermediate', question: 'When do you use thenCompose and when thenCombine?', answer: '`thenCompose` if the second step needs the result of the first and is itself asynchronous: first load the user, then the user\'s orders. `thenCombine` if two requests are independent of each other and are joined at the end.' },
    { level: 'intermediate', question: 'What is the difference between exceptionally, handle and whenComplete?', answer: '`exceptionally` is called only in the case of an error and delivers a replacement value. `handle` is always called, with result or error, and delivers a new result. `whenComplete` is also always called, but does not change the result; it is suitable for logging.' },
    { level: 'advanced', question: 'In which thread does a step run, and why can this become a problem?', answer: 'Without `Async`, it runs where the previous stage was completed: in the pool thread, in an I/O thread of a library, or in the calling thread if the result was already there. If there is a blocking call in it, it may stop the event thread of an HTTP client and thus all other connections. With `thenApplyAsync(f, executor)`, I determine the place. Context in `ThreadLocal`, such as transaction, security context or trace number, is not carried over automatically, and has to be passed explicitly or through a decorating executor. I therefore keep non-async steps short and free of waiting.' },
    { level: 'scenario', question: 'A page calls six services with supplyAsync and, under load, becomes slower than before, when it was sequential. Why?', answer: 'Probably, all six run without their own executor in the common pool, which with 4 cores has 3 threads. With many requests, the blocking calls queue up there, and even parallel streams elsewhere slow down. I confirm it with a thread dump: all `ForkJoinPool.commonPool-worker` threads are waiting for the network. The solution is an own executor, sized for waiting, or virtual threads, or a non-blocking client such as `HttpClient.sendAsync`. In addition, there are time limits for each call, and a limit for each target service, since six times as many simultaneous requests also hit the partners.' },
    { level: 'production', question: 'How do you make sure that an asynchronous workflow of five steps remains traceable and safe in production?', answer: 'I give each step a name and log start, end and duration with a common correlation number, which I carry along explicitly or through an executor that passes on the context. Each external call has a time limit, and the whole chain has one too. I separate errors: temporary ones are repeated with increasing intervals, but only if the step is idempotent; permanent ones end the chain with a clear message. For steps with effects, such as payment and then shipping, I define the compensation. As soon as the workflow has to survive a restart, I move the state into the database or use a workflow tool, since futures exist only in memory. Tests use a controlled executor and cover error, timeout and the partial failure of `allOf`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First chain', task: 'Load a number asynchronously, double it and output it.', expected: 'The program uses `thenApply` and `thenAccept`.' },
    { level: 'intermediate', title: 'Fastest supplier', task: 'Query three suppliers and take the lowest price of those that answered within 200 ms.', expected: 'A failed supplier does not prevent a result.' },
    { level: 'advanced', title: 'Collect a list', task: 'Write `static <T> CompletableFuture<List<T>> all(List<CompletableFuture<T>> futures)`.', expected: 'Order is preserved; an error fails the total.' },
  ],
  quiz: [
    { question: 'Which method suits a second step that returns a CompletableFuture?', options: ['thenApply', 'thenCompose', 'thenRun', 'thenAccept'], answer: 1, explanation: '`thenCompose` flattens the result, so you get `CompletableFuture<T>` instead of a nested `CompletableFuture<CompletableFuture<T>>`.' },
    { question: 'Where does supplyAsync run without an executor?', options: ['In the main thread', 'In a new thread', 'In the common ForkJoinPool', 'In the garbage collector'], answer: 2, explanation: 'Without an executor it uses the common ForkJoinPool, which the whole JVM shares, so blocking tasks there slow everything else down.' },
    { question: 'What happens to a thenApply after a previous error?', options: ['It is skipped', 'It receives null', 'It is repeated', 'The program ends'], answer: 0, explanation: 'Until `handle` or `exceptionally`.' },
  ],
  diagrams: [],
};
