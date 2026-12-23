import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'queue-and-deque',
  title: 'Queue and Deque',
  level: 'intermediate',
  minutes: 15,
  summary: 'Processing in order: queue, stack, double-ended queue and priority queue with the right methods and typical uses.',

  definition: [
    'A `Queue` processes first in, first out (FIFO). A stack processes last in, first out (LIFO).',
    'A `Deque` (double-ended queue) can do both. A `PriorityQueue` delivers the smallest element first.',
  ],
  why: [
    'Tasks, messages, undo functions and shortest paths need exactly these orders.',
  ],
  internals: [
    'Two groups of methods: `offer`, `poll`, `peek` return `false` or `null` in the event of failure; `add`, `remove`, `element` throw an exception.',
    '`ArrayDeque` is the standard for queue and stack: an array in a circle, fast at both ends, no `null`.',
    'As a stack: `push`, `pop`, `peek`. The old class `Stack` should no longer be used.',
    '`PriorityQueue`: a heap in an array. `offer` and `poll` in log n steps, `peek` constant. The order when iterating is not sorted.',
    'For several threads: `ArrayBlockingQueue`, `LinkedBlockingQueue`, `ConcurrentLinkedQueue`.',
  ],
  syntax: [
    {
      title: 'Methods',
      level: 'intermediate',
      language: 'java',
      code: `Deque<String> d = new ArrayDeque<>();
d.offerLast("a");  d.offerLast("b");      // queue at the back
d.pollFirst();                            // take from the front: a
d.push("x");  d.pop();                    // stack: both at the front
d.peekFirst();                            // only look, null if empty

Queue<Integer> p = new PriorityQueue<>(Comparator.reverseOrder());   // largest first`,
    },
  ],
  examples: [
    {
      title: 'Queue and stack',
      level: 'beginner',
      language: 'java',
      filename: 'QueueBasics.java',
      code: `import java.util.*;

public class QueueBasics {
    public static void main(String[] args) {
        Queue<String> waiting = new ArrayDeque<>();
        for (String name : List.of("Asha", "Ben", "Chitra")) waiting.offer(name);
        System.out.println("next: " + waiting.peek());
        while (!waiting.isEmpty()) System.out.print(waiting.poll() + " ");
        System.out.println("| empty: " + waiting.poll());

        Deque<String> pages = new ArrayDeque<>();
        for (String page : List.of("home", "list", "detail")) pages.push(page);
        System.out.println("back from " + pages.pop() + " to " + pages.peek());

        try { waiting.remove(); } catch (NoSuchElementException e) { System.out.println("remove() on an empty queue throws"); }
    }
}`,
      output: `next: Asha
Asha Ben Chitra | empty: null
back from detail to list
remove() on an empty queue throws`,
      runnable: true,
      steps: [
        'The queue serves in the order of arrival.',
        'The stack delivers the most recently visited page first.',
        '`poll` returns `null` when empty, `remove` throws.',
      ],
    },
    {
      title: 'Priorities',
      level: 'intermediate',
      language: 'java',
      filename: 'Emergency.java',
      code: `import java.util.*;

public class Emergency {
    record Patient(String name, int urgency, int arrival) {}

    public static void main(String[] args) {
        Queue<Patient> queue = new PriorityQueue<>(Comparator.comparingInt(Patient::urgency).reversed().thenComparingInt(Patient::arrival));
        queue.add(new Patient("Asha", 2, 1));
        queue.add(new Patient("Ben", 5, 2));
        queue.add(new Patient("Chitra", 2, 3));
        queue.add(new Patient("Dev", 5, 4));
        StringJoiner order = new StringJoiner(" -> ");
        while (!queue.isEmpty()) order.add(queue.poll().name());
        System.out.println(order);

        Queue<Integer> numbers = new PriorityQueue<>(List.of(5, 1, 4, 2));
        List<Integer> sorted = new ArrayList<>();
        while (!numbers.isEmpty()) sorted.add(numbers.poll());
        System.out.println(sorted);
    }
}`,
      output: `Ben -> Dev -> Asha -> Chitra
[1, 2, 4, 5]`,
      runnable: true,
      steps: [
        'Most urgent first, and in the order of arrival with equal urgency. Without `thenComparingInt`, this order would not be guaranteed.',
        'Only taking out delivers the sorted order. Outputting the queue directly does not.',
      ],
    },
    {
      title: 'Brackets, breadth-first search and the k largest',
      level: 'advanced',
      language: 'java',
      filename: 'DequeAlgorithms.java',
      code: `import java.util.*;

public class DequeAlgorithms {
    static boolean balanced(String text) {
        Deque<Character> open = new ArrayDeque<>();
        for (char c : text.toCharArray()) {
            int i = "([{".indexOf(c);
            if (i >= 0) open.push(")]}".charAt(i));
            else if (")]}".indexOf(c) >= 0 && (open.isEmpty() || open.pop() != c)) return false;
        }
        return open.isEmpty();
    }

    /** Fewest steps in a network. */
    static int distance(Map<String, List<String>> graph, String from, String to) {
        Map<String, Integer> distance = new HashMap<>(Map.of(from, 0));
        Queue<String> queue = new ArrayDeque<>(List.of(from));
        while (!queue.isEmpty()) {
            String current = queue.poll();
            if (current.equals(to)) return distance.get(to);
            for (String next : graph.getOrDefault(current, List.of()))
                if (distance.putIfAbsent(next, distance.get(current) + 1) == null) queue.add(next);
        }
        return -1;
    }

    /** Never more than k elements in memory, suitable for huge streams. */
    static List<Integer> largest(Iterable<Integer> values, int k) {
        PriorityQueue<Integer> best = new PriorityQueue<>();              // the smallest of the best is on top
        for (int v : values) { best.offer(v); if (best.size() > k) best.poll(); }
        List<Integer> result = new ArrayList<>(best);
        result.sort(Comparator.reverseOrder());
        return result;
    }

    public static void main(String[] args) {
        System.out.println(balanced("{[()]}") + " " + balanced("([)]") + " " + balanced("(("));
        var graph = Map.of("A", List.of("B", "C"), "B", List.of("D"), "C", List.of("D"), "D", List.of("E"));
        System.out.println(distance(graph, "A", "E") + " " + distance(graph, "E", "A"));
        System.out.println(largest(List.of(5, 9, 1, 7, 3, 8), 3));
    }
}`,
      output: `true false false
3 -1
[9, 8, 7]`,
      runnable: true,
      steps: [
        'With each opening bracket, the expected closing one is put on the stack.',
        'Breadth-first search looks at all neighbours first, then at their neighbours. Therefore the first hit is the shortest path.',
        'Only k elements are kept, so even billions of values can be processed.',
      ],
    },
  ],
  lineByLine: [
    { code: 'offer / poll / peek', note: 'Without exceptions.' },
    { code: 'push / pop', note: 'Stack at the front of the deque.' },
    { code: 'new PriorityQueue<>(comparator)', note: 'Order by priority.' },
    { code: 'ArrayDeque', note: 'Standard for queue and stack.' },
  ],
  realWorld: [
    'Task queues and event processing.',
    'Undo and redo in editors.',
    'Route planning and scheduling.',
  ],
  mistakes: [
    { mistake: '`Stack` or `LinkedList` as a stack.', fix: 'Use `ArrayDeque`.' },
    { mistake: 'Iterating over a `PriorityQueue` and expecting a sorted order.', fix: 'Take out with `poll`.' },
    { mistake: '`null` in an `ArrayDeque`.', fix: '`NullPointerException`. `null` means "empty".' },
    { mistake: 'Changing the priority of an element in the queue.', fix: 'The order is not updated. Remove and insert again.' },
  ],
  bestPractices: [
    '`ArrayDeque` for both ends.',
    '`poll` and `peek` with a check for `null` or `isEmpty`.',
    'Limit queues in services.',
    'State a second criterion for equal priority.',
    'Use blocking queues between threads.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between a queue and a stack?', answer: 'A queue processes in the order of arrival (first in, first out), like at a checkout. A stack takes the most recently added element first (last in, first out), like a stack of plates.' },
    { level: 'beginner', question: 'Which class do you use for a stack in Java?', answer: '`ArrayDeque` with `push`, `pop` and `peek`. The old class `Stack` extends `Vector`, is synchronised and permits access in the middle, which does not fit a stack.' },
    { level: 'intermediate', question: 'What is the difference between poll and remove, and between offer and add?', answer: 'With an empty queue, `poll` returns `null`, `remove` throws a `NoSuchElementException`. With a full, limited queue, `offer` returns `false`, `add` throws an `IllegalStateException`.' },
    { level: 'intermediate', question: 'How does a PriorityQueue work?', answer: 'It is a heap: a binary tree in an array, in which each parent is at most as large as its children. The smallest element is always at the top. Inserting and taking out move one element along a path and need log n steps. The rest is only partly sorted.' },
    { level: 'advanced', question: 'How do you merge 1,000 sorted files into one sorted one without loading everything?', answer: 'With a `PriorityQueue` that contains the current row of each file together with its reader. Take out the smallest, write it, read the next row from the same file and insert it. At any time, only 1,000 rows are in memory, and each costs log 1,000, so about ten comparisons. Watch the limit for open files, possibly merge in several stages, use buffers for reading and writing, and close all in the event of an error. This is how external sorting works in databases.' },
    { level: 'scenario', question: 'Your undo function undoes the oldest change instead of the most recent one. What is wrong?', answer: 'The changes are probably put into the deque at the back with `add` or `offer` and taken from the front with `poll`, so it is a queue. For a stack, both must happen at the same end: `push` and `pop`. I correct it and add a second stack for redo: undoing moves a change from the first to the second, and a new change empties the second. The size should be limited, for which the oldest are removed at the other end with `pollLast`. Test with three changes, two undo steps and a new change.' },
    { level: 'production', question: 'A service accepts orders into an ArrayDeque and processes them in the background. Under load, entries disappear, and once the memory was full. How do you improve it?', answer: '`ArrayDeque` is not safe for several threads, so entries can be lost or an exception can occur. Use a `BlockingQueue`. It must be limited, for example 1,000 entries, since otherwise it grows without end if processing is slower than arrival. Decide what happens when it is full: wait, reject with status 429 or 503 so that the sender repeats later. It is also only in memory, so all waiting orders are lost with a restart. Orders must first be saved in the database or a message broker, then confirmed. Monitor length and waiting time, and scale the processing. Make processing idempotent, as messages can arrive twice.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Waiting room', task: 'Simulate a queue with arrivals, calls and leaving.', expected: 'The order is right, and an empty queue is handled.' },
    { level: 'intermediate', title: 'Calculator', task: 'Calculate expressions in reverse Polish notation such as "3 4 + 2 *" with a stack.', expected: 'Invalid expressions are reported.' },
    { level: 'advanced', title: 'Scheduler', task: 'Write a scheduler that executes tasks by time with a `PriorityQueue`.', expected: 'Tasks at the same time run in the order of insertion.' },
  ],
  quiz: [
    { question: 'Which order does a queue have?', options: ['LIFO', 'FIFO', 'Sorted', 'Random'], answer: 1, explanation: 'A queue is FIFO, first in, first out: elements leave in the order they were added.' },
    { question: 'What does poll() return with an empty queue?', options: ['0', 'An exception', 'null', 'false'], answer: 2, explanation: '`remove()` would throw.' },
    { question: 'What is on top of a PriorityQueue without a comparator?', options: ['The most recent element', 'The largest', 'The smallest', 'The oldest'], answer: 2, explanation: 'Without a comparator a PriorityQueue uses natural ordering, so its head is the smallest element.' },
  ],
  diagrams: ['java-collections'],
};
