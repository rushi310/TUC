import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'inter-thread-communication',
  title: 'Inter-thread Communication',
  level: 'advanced',
  minutes: 35,
  summary: 'How threads inform each other: wait and notify with the correct pattern, and the producer–consumer problem with a BlockingQueue.',

  definition: [
    '`wait()` releases the lock and lets the thread sleep until another calls `notify()` or `notifyAll()` on the same object.',
    'In the producer–consumer pattern, some threads create tasks and others process them. A bounded queue connects both.',
    '`BlockingQueue` is the finished solution: `put` waits while the queue is full, `take` waits while it is empty.',
  ],
  why: [
    'Waiting in a loop without a pause (busy waiting) uses a whole processor core for nothing.',
    'A queue separates fast and slow parts and catches short peaks.',
    'A limit on the queue slows down the producers instead of filling the memory (backpressure).',
  ],
  internals: [
    'All three methods belong to `Object` and require that the thread holds the lock of the object. Otherwise, an `IllegalMonitorStateException` follows.',
    '`wait` always belongs in a `while` loop. The JVM permits waking up without a reason (spurious wakeup), and another thread may already have changed the condition.',
    '`notify` wakes an arbitrary waiting thread, `notifyAll` all of them. A woken thread must first obtain the lock again.',
    '`wait` releases only the lock of this object. `sleep` releases none.',
  ],
  syntax: [
    {
      title: 'Basic pattern',
      level: 'beginner',
      language: 'java',
      code: `synchronized (lock) {
    while (!ready) lock.wait();
    use();
}
synchronized (lock) {
    ready = true;
    lock.notifyAll();
}`,
    },
    {
      title: 'Queue with a limit',
      level: 'intermediate',
      language: 'java',
      code: `BlockingQueue<Order> queue = new ArrayBlockingQueue<>(100);
queue.put(order);          // waits if full
Order next = queue.take(); // waits if empty`,
    },
    {
      title: 'Conditions with ReentrantLock',
      level: 'advanced',
      language: 'java',
      code: `Condition notEmpty = lock.newCondition();
lock.lock();
try { while (items.isEmpty()) notEmpty.await(); return items.remove(); }
finally { lock.unlock(); }`,
    },
  ],
  examples: [
    {
      title: 'Waiting for a signal',
      level: 'beginner',
      language: 'java',
      filename: 'ParcelBox.java',
      code: `public class ParcelBox {
    private String parcel;

    synchronized void deliver(String content) {
        parcel = content;
        notifyAll();
    }

    synchronized String fetch() throws InterruptedException {
        while (parcel == null) wait();
        String result = parcel;
        parcel = null;
        return result;
    }

    public static void main(String[] args) throws InterruptedException {
        ParcelBox box = new ParcelBox();
        Thread customer = new Thread(() -> {
            try { System.out.println("customer received: " + box.fetch()); }
            catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        });
        customer.start();
        while (customer.getState() != Thread.State.WAITING) Thread.sleep(1);
        System.out.println("customer is waiting");
        box.deliver("book");
        customer.join();

        try { box.notify(); } catch (IllegalMonitorStateException e) { System.out.println("notify needs the lock"); }
    }
}`,
      output: `customer is waiting
customer received: book
notify needs the lock`,
      runnable: true,
      steps: [
        '`wait` releases the lock. Otherwise, `deliver` could never enter.',
        'After waking up, the loop checks the condition again.',
        'Outside a synchronised block, the call is forbidden.',
      ],
    },
    {
      title: 'A bounded buffer by hand',
      level: 'intermediate',
      language: 'java',
      filename: 'BoundedBuffer.java',
      code: `import java.util.ArrayDeque;
import java.util.Deque;

public class BoundedBuffer<T> {
    private final Deque<T> items = new ArrayDeque<>();
    private final int limit;
    private int largest = 0;
    BoundedBuffer(int limit) { this.limit = limit; }

    synchronized void put(T item) throws InterruptedException {
        while (items.size() == limit) wait();
        items.addLast(item);
        largest = Math.max(largest, items.size());
        notifyAll();
    }

    synchronized T take() throws InterruptedException {
        while (items.isEmpty()) wait();
        T item = items.removeFirst();
        notifyAll();
        return item;
    }

    public static void main(String[] args) throws InterruptedException {
        BoundedBuffer<Integer> buffer = new BoundedBuffer<>(3);
        Thread producer = new Thread(() -> {
            try { for (int i = 1; i <= 1_000; i++) buffer.put(i); } catch (InterruptedException e) { }
        });
        long[] sum = { 0 };
        boolean[] inOrder = { true };
        Thread consumer = new Thread(() -> {
            try {
                for (int i = 1; i <= 1_000; i++) {
                    int value = buffer.take();
                    if (value != i) inOrder[0] = false;
                    sum[0] += value;
                }
            } catch (InterruptedException e) { }
        });
        producer.start(); consumer.start();
        producer.join(); consumer.join();
        System.out.println("sum " + sum[0] + ", in order " + inOrder[0]);
        System.out.println("never more than 3: " + (buffer.largest <= 3));
    }
}`,
      output: `sum 500500, in order true
never more than 3: true`,
      runnable: true,
      steps: [
        'Producers wait while it is full, consumers while it is empty. Both wait on the same object.',
        '`notifyAll` is necessary as soon as several producers and consumers wait on the same lock. `notify` could wake the wrong one, and all would sleep.',
        'This class is for learning. In a real program, use `ArrayBlockingQueue`.',
      ],
    },
    {
      title: 'Work distribution with an orderly end',
      level: 'advanced',
      language: 'java',
      filename: 'OrderPipeline.java',
      code: `import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class OrderPipeline {
    record Order(int id, int amount) {}
    private static final Order END = new Order(-1, 0);      // "poison pill"

    public static void main(String[] args) throws Exception {
        BlockingQueue<Order> queue = new ArrayBlockingQueue<>(10);
        int workers = 3;
        AtomicInteger total = new AtomicInteger();
        Map<Integer, Integer> processed = new ConcurrentSkipListMap<>();
        List<Thread> threads = new ArrayList<>();

        for (int w = 1; w <= workers; w++) {
            threads.add(Thread.ofPlatform().name("worker-" + w).start(() -> {
                try {
                    while (true) {
                        Order order = queue.take();
                        if (order == END) return;
                        if (order.amount() < 0) { System.out.println("order " + order.id() + " rejected"); continue; }
                        total.addAndGet(order.amount());
                        processed.merge(order.id(), 1, Integer::sum);
                    }
                } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            }));
        }

        for (int i = 1; i <= 100; i++) queue.put(new Order(i, i == 50 ? -1 : 10));
        for (int w = 0; w < workers; w++) queue.put(END);
        for (Thread t : threads) t.join();

        System.out.println("processed " + processed.size() + ", total " + total.get());
        System.out.println("each exactly once: " + processed.values().stream().allMatch(n -> n == 1));
        System.out.println("offer on a full queue: " + fullQueueOffer());
    }

    static boolean fullQueueOffer() throws InterruptedException {
        BlockingQueue<String> small = new ArrayBlockingQueue<>(1);
        small.put("a");
        return small.offer("b", 20, TimeUnit.MILLISECONDS);
    }
}`,
      output: `order 50 rejected
processed 99, total 990
each exactly once: true
offer on a full queue: false`,
      runnable: true,
      steps: [
        'The queue distributes the orders. Each one goes to exactly one worker.',
        'One end marker per worker lets all of them stop after the last order.',
        'A faulty order must not end the worker. It is reported and skipped.',
        '`offer` with a time limit permits reacting to overload instead of waiting forever.',
      ],
    },
  ],
  lineByLine: [
    { code: 'while (!condition) wait();', note: 'Always a loop, never `if`.' },
    { code: 'notifyAll()', note: 'Wakes all; the safe choice.' },
    { code: 'put / take', note: 'Waits. `offer` / `poll` return immediately or after a time limit.' },
    { code: 'CountDownLatch', note: 'Waits until n events have happened.' },
  ],
  realWorld: [
    'Sending mails: requests fill a queue, a few threads send.',
    'Logging without slowing down the program: the log text goes into a queue.',
    'Between services, message brokers such as Kafka or RabbitMQ take over this role.',
  ],
  mistakes: [
    { mistake: '`if` instead of `while` before `wait`.', fix: 'Continues although the condition is not fulfilled. Always use a loop.' },
    { mistake: '`notify` with several conditions on one lock.', fix: 'The wrong thread wakes up and everything stands still. Use `notifyAll` or several `Condition` objects.' },
    { mistake: 'Queue without a limit (`new LinkedBlockingQueue<>()`).', fix: 'With slow consumers, the memory fills up. Always set a limit.' },
    { mistake: 'Starting to wait after the signal has already come.', fix: 'The signal is lost. Store the state in a variable and check it first.' },
  ],
  bestPractices: [
    'Use `BlockingQueue`, `CountDownLatch` or `CompletableFuture` instead of `wait` and `notify`.',
    'Determine what happens with a full queue: wait, reject or discard.',
    'Plan the orderly end from the start.',
    'Measure the length of the queue and the waiting time.',
  ],
  interview: [
    { level: 'beginner', question: 'What are wait() and notify() for?', answer: 'They let threads wait for each other without using the processor. `wait()` releases the lock and lets the thread sleep; `notify()` wakes one waiting on the same object. The caller must hold the lock of the object.' },
    { level: 'beginner', question: 'What is the difference between wait() and sleep()?', answer: '`wait` belongs to `Object`, needs a lock, releases it and ends through a signal or after a time. `sleep` belongs to `Thread`, needs no lock, keeps all locks held and ends after the time has passed.' },
    { level: 'intermediate', question: 'Why must wait() be in a while loop?', answer: 'Because the condition may not be fulfilled after waking up: another thread was faster, `notifyAll` woke several, or the wakeup happened without a reason, which the specification permits. The loop checks again and waits further if necessary.' },
    { level: 'intermediate', question: 'When do you use notify() and when notifyAll()?', answer: '`notifyAll` is the safe choice. `notify` is only right if all waiting threads wait for the same condition and one signal benefits exactly one. If producers and consumers wait on the same object, `notify` could wake a producer although a consumer is needed.' },
    { level: 'advanced', question: 'How would you build a blocking queue with ReentrantLock and why is it better than with wait and notify?', answer: 'I create two conditions for one lock: `notFull` and `notEmpty`. Producers wait on `notFull` and, after adding, signal `notEmpty`; consumers do the reverse. Because each condition has its own waiting group, `signal` can wake exactly one suitable thread instead of all with `notifyAll`. In addition, there are time limits, fair order and interruptible acquisition. `ArrayBlockingQueue` is built in exactly this way. `LinkedBlockingQueue` goes a step further and uses separate locks for head and tail, so that adding and removing do not hinder each other.' },
    { level: 'scenario', question: 'A service accepts orders into an in-memory queue and answers 202 immediately. After a crash, orders are missing. How do you change it?', answer: 'The queue exists only in memory, and the answer promises more than the service can keep. The order must be stored permanently before the answer: either as a row in the database with the status "open", which workers fetch with `SELECT … FOR UPDATE SKIP LOCKED`, or in a message broker that confirms the storage. If database change and message have to belong together, I use the outbox pattern. Processing can then happen twice after a crash, so it has to be idempotent, for example through a unique order number. When shutting down, the service no longer accepts new orders and finishes the ones already started.' },
    { level: 'production', question: 'The queue between receipt and processing grows continuously in the evening. How do you react?', answer: 'First I determine whether more is coming in or processing is slower: rates on both sides, duration per item, waiting time of the oldest element. If processing is slower, I look for the bottleneck, often a database or an external service; more workers would then only increase the pressure. If it is the amount, I add workers up to the limit of the next system. For the overload, I determine rules: upper limit of the queue, rejection with 429 or 503 and a note on when to repeat, priority for important tasks. Elements that are no longer useful, such as outdated price requests, get an expiry time. Permanently, I set an alarm on the age of the oldest element, because it expresses what users notice better than the length does.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Traffic light', task: 'Two threads are to print "ping" and "pong" alternately, 10 times each, with `wait` and `notifyAll`.', expected: 'The order is always correct.' },
    { level: 'intermediate', title: 'Two consumers', task: 'Extend the bounded buffer to two producers and two consumers, and prove that nothing gets lost.', expected: 'Sum and number are right with 10 repetitions.' },
    { level: 'advanced', title: 'Replace it', task: 'Replace your own buffer with `ArrayBlockingQueue` and compare size and behaviour of the code.', expected: 'The result is the same, with clearly less code.' },
  ],
  quiz: [
    { question: 'What happens to the lock during wait()?', options: ['It is kept', 'It is released', 'It is deleted', 'It passes to the next thread in a fixed order'], answer: 1, explanation: 'Otherwise, nobody could change the condition.' },
    { question: 'What does take() do with an empty BlockingQueue?', options: ['Returns null', 'Throws an exception', 'Waits for an element', 'Ends the thread'], answer: 2, explanation: '`poll()` returns `null`.' },
    { question: 'Why does a queue need an upper limit?', options: ['So that slow consumers do not cause the memory to fill up', 'So that it is sorted', 'Because arrays have a limit', 'For faster access'], answer: 0, explanation: 'With a limit, producers are slowed down.' },
  ],
  diagrams: ['java-threads'],
};
