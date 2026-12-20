import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'debugging',
  title: 'Debugging Java Programs',
  level: 'beginner',
  minutes: 20,
  summary: 'Finding errors systematically: compile-time, run-time and logical errors, reading stack traces, breakpoints and stepping through with a debugger.',

  definition: [
    'Debugging means finding and correcting the cause of an error. A debugger stops a program while it is running and shows its variables.',
  ],
  why: [
    'Beginners spend more time looking for errors than writing code. With a procedure, hours become minutes.',
  ],
  internals: [
    'Compile-time error: the compiler reports it, with file and line. The program does not exist yet.',
    'Run-time error: the program starts and ends with an exception, with a stack trace.',
    'Logical error: the program runs but delivers something wrong. Nobody reports it.',
    'Reading a stack trace: the first line states the type and message, below it the first line of your own code is the place.',
    'Breakpoint: the program stops before this line. A conditional breakpoint stops only if, for example, `i == 500`.',
    'Step over: execute the line. Step into: go into the method. Step out: to the end of the method. Resume: to the next breakpoint.',
    'Evaluate expression: calculate any expression in the stopped state.',
  ],
  syntax: [
    {
      title: 'Reading a stack trace',
      level: 'beginner',
      language: 'text',
      code: `Exception in thread "main" java.lang.NullPointerException:
    Cannot invoke "String.length()" because "name" is null      <- what and why
    at Customer.label(Customer.java:12)                          <- where
    at Report.print(Report.java:30)                              <- called from here
    at Report.main(Report.java:8)`,
    },
  ],
  examples: [
    {
      title: 'Three kinds of errors',
      level: 'beginner',
      language: 'java',
      filename: 'ErrorKinds.java',
      code: `public class ErrorKinds {
    static double average(int a, int b) {
        return (a + b) / 2;                    // logical error: whole division
    }

    public static void main(String[] args) {
        // int x = "5";                        compile-time error: incompatible types
        try {
            int[] numbers = {1, 2};
            System.out.println(numbers[2]);    // run-time error
        } catch (ArrayIndexOutOfBoundsException e) {
            System.out.println("run time: " + e.getMessage());
        }
        System.out.println("average of 3 and 4: " + average(3, 4));
    }
}`,
      output: `run time: Index 2 out of bounds for length 2
average of 3 and 4: 3.0`,
      runnable: true,
      steps: [
        'The first kind is the most convenient, since the program does not even start.',
        'The third is the most dangerous: 3.0 looks plausible but is wrong. Only a comparison with the expected value (3.5) reveals it.',
      ],
    },
    {
      title: 'From the message to the cause',
      level: 'intermediate',
      language: 'java',
      filename: 'Trace.java',
      code: `public class Trace {
    record Address(String city) {}
    record Customer(String name, Address address) {}

    static String label(Customer customer) {
        return customer.name() + " from " + customer.address().city().toUpperCase();
    }

    public static void main(String[] args) {
        Customer[] customers = {
            new Customer("Asha", new Address("Pune")),
            new Customer("Ben", null),
        };
        for (Customer customer : customers) {
            try {
                System.out.println(label(customer));
            } catch (NullPointerException e) {
                StackTraceElement place = e.getStackTrace()[0];
                System.out.println(e.getMessage());
                System.out.println("in " + place.getMethodName() + ", line " + place.getLineNumber());
            }
        }
    }
}`,
      output: `Asha from PUNE
Cannot invoke "Trace$Address.city()" because the return value of "Trace$Customer.address()" is null
in label, line 6`,
      runnable: true,
      steps: [
        'Since Java 14, the message states exactly which part of the chain was `null`.',
        'The place is not the cause: the question is why Ben has no address, and whether this is permitted.',
        'The exception is caught here only to show it. Normally you would handle the missing address.',
      ],
    },
    {
      title: 'Systematic troubleshooting',
      level: 'advanced',
      language: 'java',
      filename: 'Hunt.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class Hunt {
    /** Should remove all negative numbers. Contains an error. */
    static List<Integer> broken(List<Integer> input) {
        List<Integer> list = new ArrayList<>(input);
        for (int i = 0; i < list.size(); i++) {
            if (list.get(i) < 0) list.remove(i);        // the next element slips to position i and is skipped
        }
        return list;
    }

    static List<Integer> fixed(List<Integer> input) {
        List<Integer> list = new ArrayList<>(input);
        list.removeIf(n -> n < 0);
        return list;
    }

    public static void main(String[] args) {
        // Step 1: reduce to the smallest input that shows the error
        List<List<Integer>> inputs = List.of(List.of(-1), List.of(1, -2, 3), List.of(-1, -2), List.of(5, -1, -2, 6));
        for (List<Integer> input : inputs) {
            System.out.println(input + " -> " + broken(input));
        }
        // Step 2: hypothesis "two negative ones in a row" and follow the values
        List<Integer> list = new ArrayList<>(List.of(-1, -2));
        for (int i = 0; i < list.size(); i++) {
            System.out.println("i=" + i + " list=" + list);
            if (list.get(i) < 0) list.remove(i);
        }
        System.out.println("end list=" + list);
        // Step 3: correct and keep the input as a test
        System.out.println(fixed(List.of(-1, -2)) + " " + fixed(List.of(5, -1, -2, 6)));
    }
}`,
      output: `[-1] -> []
[1, -2, 3] -> [1, 3]
[-1, -2] -> [-2]
[5, -1, -2, 6] -> [5, -2, 6]
i=0 list=[-1, -2]
end list=[-2]
[] [5, 6]`,
      runnable: true,
      steps: [
        'With single negative numbers, everything works. The error only appears with two in a row.',
        'Following the values shows: after removing, -2 is at position 0, but `i` is already 1.',
        'In the debugger, a breakpoint at `remove` with the condition `list.size() > 1` would show the same without additional output.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Breakpoint', note: 'Stops before the line.' },
    { code: 'Step over / Step into', note: 'Execute the line / go into the method.' },
    { code: 'Conditional breakpoint', note: 'Stops only if a condition is true.' },
    { code: 'Evaluate expression', note: 'Calculates an expression in the stopped program.' },
  ],
  realWorld: [
    'Every development environment contains a debugger.',
    'Remote debugging of an application in a test environment.',
    'Stack traces in log files of production systems.',
  ],
  mistakes: [
    { mistake: 'Reading only "Exception" and starting to guess.', fix: 'Read the type, the message and the first line of your own code.' },
    { mistake: 'Changing several things at once.', fix: 'You do not know what helped. One thing at a time.' },
    { mistake: '`catch (Exception e) {}` to get rid of the message.', fix: 'The error remains and is now invisible.' },
    { mistake: 'Leaving outputs for troubleshooting in the code.', fix: 'Use the debugger or a logger.' },
  ],
  bestPractices: [
    'First reproduce the error reliably.',
    'Find the smallest input.',
    'Form a hypothesis and check it specifically.',
    'Keep the input as an automatic test.',
    'After 30 minutes without progress, explain it to someone.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between compile-time, run-time and logical errors?', answer: 'Compile-time errors are found by the compiler, for example a missing semicolon. Run-time errors occur during execution and lead to an exception, such as a division by 0. Logical errors deliver a wrong result without any message and are only found by testing.' },
    { level: 'beginner', question: 'What is a breakpoint?', answer: 'A marker at a line at which the debugger stops the program before executing it. You can then look at the values of all variables and continue step by step.' },
    { level: 'intermediate', question: 'What is the difference between step over and step into?', answer: 'Step over executes the current line completely, including the methods called in it, and stops at the next line. Step into goes into the called method and stops at its first line. With step out, you leave it again.' },
    { level: 'intermediate', question: 'How do you read a stack trace?', answer: 'The first line states the type of the exception and the message. Below it are the calls, the most recent at the top. I look for the first line from my own code, with file and line number. If there is a "Caused by", the lowest is usually the original cause.' },
    { level: 'advanced', question: 'How do you find an error that does not occur while debugging?', answer: 'This points to timing: concurrent threads, waiting times or the just-in-time compiler. Stopping changes the order. Use outputs with time stamps and thread names instead, or breakpoints that only log and do not stop. Run the process many times in a loop, with more threads or artificial delays, to increase the probability. Look at shared changeable data without synchronisation. Recordings with Java Flight Recorder and thread dumps show states without stopping. Different data, language settings and time zones can also be the reason.' },
    { level: 'scenario', question: 'A fellow student says: "My program does nothing, no error, no output." How do you help?', answer: 'First ask what is expected and whether the right program is started. Then check whether `main` is reached at all, with a breakpoint in the first line. If the program hangs, pause it in the debugger: the current line shows whether it is in an infinite loop or waiting for an entry from `Scanner` without a prompt. If it ends immediately, look for an empty `catch` block, a condition that is never true or an empty list. I let them operate the debugger themselves, so that they learn the procedure and not only the solution.' },
    { level: 'production', question: 'In production, an exception occurs about ten times a day that nobody can reproduce locally. How do you proceed?', answer: 'Collect all reports and look for what they have in common: time, customer, browser, server, size of the data, version. Read the complete stack trace including "Caused by". Add context to the log, such as a request id and the relevant non-personal values, and deploy this if the information is missing. Reproduce it with a copy of the anonymised data, the same version and configuration. If it occurs only under load or with certain times, imitate this. Record the hypothesis and what speaks against it. After the correction, observe the number, which must fall to zero, and add an automatic test. In the meantime, catch the effect for the user with a sensible message.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Reading messages', task: 'Provoke five different exceptions and note the type, message and line.', expected: 'You can explain each message.' },
    { level: 'intermediate', title: 'Using the debugger', task: 'Follow the program `Hunt` with breakpoints in IntelliJ IDEA.', expected: 'You see the moment at which an element is skipped, without additional output.' },
    { level: 'advanced', title: 'Finding an error', task: 'Let a colleague build a logical error into your program.', expected: 'You find it with the smallest input and write a test.' },
  ],
  quiz: [
    { question: 'Which error is not reported by Java?', options: ['A type error', 'An index that is too large', 'A logical error', 'A missing bracket'], answer: 2, explanation: 'The program simply delivers something wrong.' },
    { question: 'What does step into do?', options: ['Continues to the end', 'Goes into the called method', 'Skips the line', 'Ends the program'], answer: 1, explanation: 'With step over, the method is executed in one go.' },
    { question: 'Where in the stack trace is the place of the error?', options: ['At the bottom', 'In the upper lines, the first one from your own code', 'In the middle', 'It is not contained'], answer: 1, explanation: 'The most recent call is at the top.' },
  ],
  diagrams: [],
};
