import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'advanced-java',
  topicId: 'stack-and-heap',
  title: 'Stack and Heap',
  level: 'advanced',
  minutes: 30,
  summary: 'What lies on the stack and what on the heap, how calls build up and remove frames, and why endless recursion ends in a StackOverflowError.',

  definition: [
    'Each thread has its own stack. Each method call puts a frame on it, with parameters, local variables and intermediate results. When returning, the frame disappears.',
    'Objects lie on the heap and can be used by several methods and threads. A variable of an object type holds only the reference.',
    'Java always passes arguments by value. With objects, the value is the reference.',
  ],
  why: [
    'Whoever keeps both areas apart understands why a method can change an object but not the caller\'s variable.',
    'Local variables are automatically safe between threads. Shared objects are not.',
    'Stack traces are pictures of the stack. Reading them is the most frequent kind of debugging.',
  ],
  internals: [
    'The size of a frame is already fixed when compiling: `javac` calculates the number of local variables and the greatest depth of the operand stack.',
    'The stack has a fixed limit, set with `-Xss`; the default on 64-bit Linux is 1 MB. If it is exceeded, the JVM throws a `StackOverflowError`.',
    'Java does not optimise tail recursion. Deep recursion must be written as a loop or with a stack data structure of your own.',
    'Through escape analysis, the JIT can omit an object that does not leave the method. In the language model, objects nevertheless always lie on the heap.',
  ],
  syntax: [
    {
      title: 'Value and reference',
      level: 'beginner',
      language: 'java',
      code: `int a = 5;                    // value in the frame
int[] numbers = {1, 2, 3};    // reference in the frame, array on the heap
int[] same = numbers;         // second reference to the same array`,
    },
    {
      title: 'Looking at the stack',
      level: 'intermediate',
      language: 'java',
      code: `StackWalker.getInstance().forEach(frame -> System.out.println(frame.getMethodName()));`,
    },
    {
      title: 'Setting the stack size',
      level: 'advanced',
      language: 'bash',
      code: `java -Xss2m DeepRecursion`,
    },
  ],
  examples: [
    {
      title: 'Passing arguments',
      level: 'beginner',
      language: 'java',
      filename: 'PassByValue.java',
      code: `public class PassByValue {
    static class Account { int balance = 100; }

    static void change(int number, Account account) {
        number = 999;                 // changes only the copy in this frame
        account.balance = 50;         // changes the shared object on the heap
        account = new Account();      // the local reference now points elsewhere
        account.balance = 1;
    }

    public static void main(String[] args) {
        int number = 7;
        Account account = new Account();
        change(number, account);
        System.out.println(number);
        System.out.println(account.balance);
    }
}`,
      output: `7
50`,
      runnable: true,
      steps: [
        '`change` receives a copy of the number and a copy of the reference.',
        'Both references point to the same object, so the change of the balance is visible outside.',
        'Assigning a new object only changes the copy of the reference.',
      ],
    },
    {
      title: 'The stack of a call',
      level: 'intermediate',
      language: 'java',
      filename: 'CallStack.java',
      code: `import java.util.List;

public class CallStack {
    static void placeOrder() { int items = 3; reserve(items); }
    static void reserve(int amount) { String store = "Pune"; check(store, amount); }

    static void check(String store, int amount) {
        List<String> names = StackWalker.getInstance()
                .walk(frames -> frames.map(StackWalker.StackFrame::getMethodName).toList());
        System.out.println(String.join(" <- ", names));
        if (amount > 2) throw new IllegalStateException("Only 2 in " + store);
    }

    public static void main(String[] args) {
        try {
            placeOrder();
        } catch (IllegalStateException e) {
            System.out.println(e.getMessage());
            System.out.println("thrown in " + e.getStackTrace()[0].getMethodName() + ", depth " + e.getStackTrace().length);
        }
    }
}`,
      output: `check <- reserve <- placeOrder <- main
Only 2 in Pune
thrown in check, depth 4`,
      runnable: true,
      steps: [
        'The topmost frame belongs to the method running now.',
        'When throwing, the JVM removes the frames up to the matching `catch`.',
        'The stack trace was recorded when the exception was created and therefore still shows all four methods.',
      ],
    },
    {
      title: 'Deep recursion and the way out',
      level: 'advanced',
      language: 'java',
      filename: 'DeepRecursion.java',
      code: `import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

public class DeepRecursion {
    static class Node { final List<Node> children = new ArrayList<>(); }

    static int depthRecursive(Node node) {
        int deepest = 0;
        for (Node child : node.children) deepest = Math.max(deepest, depthRecursive(child));
        return deepest + 1;
    }

    record Task(Node node, int depth) {}

    static int depthWithOwnStack(Node root) {
        Deque<Task> open = new ArrayDeque<>();      // lies on the heap
        open.push(new Task(root, 1));
        int deepest = 0;
        while (!open.isEmpty()) {
            Task task = open.pop();
            deepest = Math.max(deepest, task.depth());
            for (Node child : task.node().children) open.push(new Task(child, task.depth() + 1));
        }
        return deepest;
    }

    static Node chain(int length) {
        Node root = new Node();
        Node current = root;
        for (int i = 1; i < length; i++) { Node next = new Node(); current.children.add(next); current = next; }
        return root;
    }

    public static void main(String[] args) {
        System.out.println(depthRecursive(chain(500)));
        Node deep = chain(1_000_000);
        try {
            System.out.println(depthRecursive(deep));
        } catch (StackOverflowError e) {
            System.out.println("StackOverflowError");
        }
        System.out.println(depthWithOwnStack(deep));
    }
}`,
      output: `500
StackOverflowError
1000000`,
      runnable: true,
      steps: [
        'With 500 levels, recursion is short and readable.',
        'A million frames do not fit into the stack of the thread.',
        'The own stack holds only small `Task` objects on the heap, which offers far more space.',
      ],
    },
  ],
  lineByLine: [
    { code: '-Xss1m', note: 'Stack size for new threads.' },
    { code: 'StackWalker', note: 'Looks at frames on demand, cheaper than a complete stack trace.' },
    { code: 'ArrayDeque<Task>', note: 'Own stack instead of recursion.' },
    { code: 'Thread(group, task, name, stackSize)', note: 'A single thread with a larger stack.' },
  ],
  realWorld: [
    'Parsers for JSON and XML limit the nesting depth, as protection from attacks with deeply nested data.',
    'Directory trees and menus are processed recursively, since their depth is small.',
    'Service methods without fields for intermediate results are automatically safe with many requests.',
  ],
  mistakes: [
    { mistake: 'Recursion without a condition for ending.', fix: '`StackOverflowError`. Write the simplest case first.' },
    { mistake: '`toString` in two objects calling each other.', fix: 'Endless recursion. Leave out one direction or print only the id.' },
    { mistake: 'Believing that Java passes objects "by reference".', fix: 'The reference is copied. Assignments to the parameter remain without effect outside.' },
    { mistake: 'Solving every overflow with a larger `-Xss`.', fix: 'First check whether the recursion ends at all.' },
  ],
  bestPractices: [
    'Keep the scope of variables small.',
    'Prefer loops for depths determined by foreign data.',
    'Read stack traces from the top to the first line of your own code, then the `Caused by` entries.',
    'Keep intermediate results in local variables and not in fields of shared objects.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between stack and heap?', answer: 'The stack belongs to one thread and contains a frame for each running method with its local variables. It is cleaned up automatically when returning. The heap is shared by all threads, contains the objects and is cleaned up by the garbage collector.' },
    { level: 'beginner', question: 'Does Java pass objects by reference?', answer: 'No, always by value. With objects, the reference is copied. The method can therefore change the state of the object, but not make the caller\'s variable point to another object.' },
    { level: 'intermediate', question: 'Where are the primitive fields of an object stored?', answer: 'On the heap, as a part of the object. "Primitive values lie on the stack" only applies to local variables and parameters.' },
    { level: 'intermediate', question: 'How does a stack trace come about?', answer: 'When a `Throwable` is created, `fillInStackTrace` records the frames of the current thread. The top line is the place where it was created, below follow the callers. `Caused by` shows the original exception when one was wrapped in another. The innermost cause is usually the most important place.' },
    { level: 'advanced', question: 'How can the JIT avoid allocating objects although they are created with new?', answer: 'Escape analysis examines whether a reference leaves the method or the thread. If it does not, scalar replacement breaks the object down into its fields, which live in registers. Locks on such an object can be dropped too. It requires that the methods involved are inlined; large methods or calls that cannot be determined prevent it. I would not rewrite code because of it, but it explains why small records and iterators in hot loops often cost nothing.' },
    { level: 'scenario', question: 'A service throws a StackOverflowError when serialising a Customer with Jackson. Why?', answer: 'Probably the objects refer to each other: the customer has orders, and each order refers to the customer. Jackson follows the references endlessly. The trace shows the same lines in a repeating pattern. A quick solution is `@JsonManagedReference` and `@JsonBackReference` or `@JsonIgnore`. The better one is a DTO with exactly the fields the interface needs. Then JPA entities are not exposed, lazy loading is not triggered accidentally, and no internal fields get out.' },
    { level: 'production', question: 'Requests with deeply nested JSON bring a thread to a StackOverflowError. How do you protect the service?', answer: 'This is an attack on the depth: a body of a few kilobytes can have thousands of levels. I limit the body size at the proxy and in the application and the nesting depth in the parser; Jackson has done so since 2.15 with `StreamReadConstraints`, by default 1000 levels. I update outdated versions. My own recursive code that runs over the data gets a depth limit, or a loop with its own stack. Such requests are answered with 400, not 500, and counted, so that an accumulation becomes visible. Increasing `-Xss` does not help, since the attacker simply sends more levels, and the memory would be needed by every thread.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Draw frames', task: 'Draw stack and heap at the point `account.balance = 50` of the first example.', expected: 'Two frames, one object, two references to it.' },
    { level: 'intermediate', title: 'Find the limit', task: 'Count how deep a recursion gets and repeat it with `-Xss512k` and `-Xss4m`.', expected: 'The depth increases with the size; the exact value varies.' },
    { level: 'advanced', title: 'Without recursion', task: 'Rewrite a recursive directory listing with an `ArrayDeque`.', expected: 'Both variants deliver the same files.' },
  ],
  quiz: [
    { question: 'What does each thread have of its own?', options: ['A heap', 'A stack', 'A Metaspace', 'A garbage collector'], answer: 1, explanation: 'Every thread gets its own stack for local variables and calls, while all threads share the heap.' },
    { question: 'What does account = new Account() do to a parameter?', options: ['The caller\'s variable changes too', 'The old object is deleted', 'Only the local reference changes', 'Compile error'], answer: 2, explanation: 'The reference was passed as a copy.' },
    { question: 'What helps with data of unknown depth?', options: ['A larger heap', 'static variables', 'Catching exceptions', 'A loop with an own stack data structure'], answer: 3, explanation: 'It lies on the heap and can be limited.' },
  ],
  diagrams: ['jvm-architecture', 'java-memory'],
};
