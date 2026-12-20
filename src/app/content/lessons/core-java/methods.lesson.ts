import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'methods',
  title: 'Methods in Java',
  level: 'beginner',
  minutes: 20,
  summary: 'Giving a piece of work a name: declaring and calling methods, parameters, return values, void and the signature.',

  definition: [
    'A method is a named block of instructions that belongs to a class. It can receive values and deliver one.',
    'A parameter is the variable in the declaration. An argument is the value passed when calling.',
  ],
  why: [
    'Without methods, the same lines would be repeated everywhere, and a correction would have to be made in many places.',
  ],
  internals: [
    'Structure: modifiers, return type, name, parameters, body: `static int add(int a, int b) { return a + b; }`.',
    '`void` means: no return value. `return;` may nevertheless end such a method early.',
    'If a return type is stated, every path must end with `return value;` or an exception.',
    'The signature consists of the name and the types of the parameters in their order. The return type does not belong to it.',
    'Each call receives its own parameters and local variables on the stack. They disappear at the end.',
    '`static` methods are called through the class, the others through an object.',
    'A variable number of arguments is declared with `int... numbers`. Inside the method, it is an array.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `static int add(int a, int b) {            // parameters a and b, returns an int
    return a + b;
}

static void greet(String name) {          // returns nothing
    if (name.isBlank()) return;           // ends early
    System.out.println("Hello " + name);
}

int sum = add(2, 3);                      // arguments 2 and 3
greet("Asha");`,
    },
  ],
  examples: [
    {
      title: 'Declaring and calling',
      level: 'beginner',
      language: 'java',
      filename: 'Rectangle.java',
      code: `public class Rectangle {
    static double area(double width, double height) {
        return width * height;
    }

    static void printLine(String label, double value) {
        System.out.println(label + ": " + value);
    }

    public static void main(String[] args) {
        double result = area(4, 2.5);
        printLine("area", result);
        printLine("double area", 2 * area(4, 2.5));
        area(1, 1);                                   // the result is discarded
    }
}`,
      output: `area: 10.0
double area: 20.0`,
      runnable: true,
      steps: [
        '`area` calculates and returns. `printLine` only outputs.',
        'A call with a return value can be used anywhere a value is expected.',
        'The third call of `area` is permitted but useless, because nobody uses the result.',
      ],
    },
    {
      title: 'One method, one task',
      level: 'intermediate',
      language: 'java',
      filename: 'Invoice.java',
      code: `import java.util.Locale;

public class Invoice {
    static double subtotal(double[] prices) {
        double sum = 0;
        for (double price : prices) {
            sum += price;
        }
        return sum;
    }

    static double discountRate(double subtotal, boolean member) {
        if (subtotal >= 100) return member ? 0.15 : 0.10;
        return member ? 0.05 : 0;
    }

    static double total(double[] prices, boolean member) {
        double subtotal = subtotal(prices);
        return subtotal * (1 - discountRate(subtotal, member));
    }

    public static void main(String[] args) {
        double[] prices = {60, 50};
        System.out.printf(Locale.ROOT, "guest  %.2f%n", total(prices, false));
        System.out.printf(Locale.ROOT, "member %.2f%n", total(prices, true));
        System.out.printf(Locale.ROOT, "small  %.2f%n", total(new double[] {20}, true));
    }
}`,
      output: `guest  99.00
member 93.50
small  19.00`,
      runnable: true,
      steps: [
        'Each method can be understood and tested on its own.',
        '`total` reads like a description: subtotal minus discount.',
        'Output takes place only in `main`. So the calculation can also be used in a web application.',
      ],
    },
    {
      title: 'Varargs, recursion and the stack',
      level: 'advanced',
      language: 'java',
      filename: 'Calls.java',
      code: `public class Calls {
    static int max(int first, int... rest) {          // at least one value is enforced
        int max = first;
        for (int value : rest) {
            if (value > max) max = value;
        }
        return max;
    }

    static int factorial(int n) {
        System.out.println("  ".repeat(3 - n) + "factorial(" + n + ")");
        if (n <= 1) return 1;                         // base case ends the recursion
        return n * factorial(n - 1);
    }

    static int depth = 0;

    static void endless() {
        depth++;
        endless();
    }

    public static void main(String[] args) {
        System.out.println(max(3) + " " + max(3, 9, 4));
        System.out.println(factorial(3));
        try {
            endless();
        } catch (StackOverflowError e) {
            System.out.println("stack full after more than 1000 calls: " + (depth > 1000));
        }
    }
}`,
      output: `3 9
factorial(3)
  factorial(2)
    factorial(1)
6
stack full after more than 1000 calls: true`,
      runnable: true,
      steps: [
        '`max()` without an argument does not compile, because the first parameter is mandatory.',
        'A method may call itself. Each call has its own `n`.',
        'Without a base case, each call occupies further space on the stack until it is full.',
      ],
    },
  ],
  lineByLine: [
    { code: 'static int add(int a, int b)', note: 'Method of the class with two parameters and a whole-number result.' },
    { code: 'return value;', note: 'Delivers the result and ends the method.' },
    { code: 'void', note: 'No result.' },
    { code: 'int... numbers', note: 'Any number of arguments, an array inside.' },
  ],
  realWorld: [
    'Every calculation rule in an application is a method.',
    'Libraries offer their functions as methods.',
    'Tests call methods with known values and compare the result.',
  ],
  mistakes: [
    { mistake: '"missing return statement".', fix: 'A path has no `return`. Often the `else` is missing.' },
    { mistake: 'Outputting instead of returning.', fix: 'The result cannot be used further. Return it and output it elsewhere.' },
    { mistake: 'Ignoring the returned value, for example `text.trim();`.', fix: 'Nothing changes. Assign the result.' },
    { mistake: 'A method with 200 lines.', fix: 'Divide it into steps with names.' },
  ],
  bestPractices: [
    'Name methods with a verb: `calculateTotal`, `isValid`.',
    'One task per method.',
    'At most three to four parameters. For more, use an object.',
    'Check the parameters at the beginning.',
    'Separate calculating and outputting.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a method?', answer: 'A named block of instructions in a class that can be called as often as necessary. It can receive parameters and return a value. It avoids repetition and divides a program into understandable parts.' },
    { level: 'beginner', question: 'What is the difference between parameters and arguments?', answer: 'Parameters are the variables in the declaration, such as `int a`. Arguments are the actual values in the call, such as `5`. When calling, the arguments are copied into the parameters.' },
    { level: 'intermediate', question: 'What belongs to the signature of a method?', answer: 'Its name and the types of the parameters in their order. The return type, the names of the parameters and the modifiers do not belong to it. Therefore two methods that differ only in the return type cannot exist in the same class.' },
    { level: 'intermediate', question: 'What does void mean, and can such a method contain return?', answer: 'It returns no value. `return;` without a value is permitted and ends the method early, for example after a check at the beginning.' },
    { level: 'advanced', question: 'How do you recognise that a method should be divided?', answer: 'If it needs comments such as "now calculate the tax" between sections, if it mixes different levels (details of a file next to business rules), or if a test requires a lot of preparation. Many parameters, especially `boolean`, also show several tasks. I extract one section at a time into a method with a name that replaces the comment, with the function of the development environment, so that the behaviour remains. The number of lines alone is not a criterion: a clear, linear method of 40 lines can be better than ten scattered ones with four lines.' },
    { level: 'scenario', question: 'A colleague writes a method calculateTotal() that calculates the total, saves it to the database and sends an e-mail. What do you say in the review?', answer: 'The name promises only a calculation, but there are two effects. Anyone who calls it to display the total sends an e-mail. It is also hard to test. I suggest three methods: one that only calculates and returns, one for saving and one for sending, plus a method such as `completeOrder()` that calls them in order. Then the calculation can be tested with simple values and reused. I show it with a short example and ask whether there is a reason for the current form.' },
    { level: 'production', question: 'In production, a StackOverflowError occurs in a recursive method that processes categories, but only with one customer. How do you proceed?', answer: 'Either the categories are nested very deeply, or, more likely, the data contain a circle: A has B as its parent and B has A. Check the data of this customer, first along the chain in the stack trace. Immediately correct the faulty record. Permanently: the method remembers visited ids in a set and reports a circle with an understandable exception. Prevent circles when saving. For deep but valid structures, use a loop with your own stack (`ArrayDeque`) instead of recursion. Increasing the stack with `-Xss` only postpones the problem. Write tests for a circle, depth 1 and depth 10,000.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Temperature', task: 'Write methods for converting Celsius to Fahrenheit and back.', expected: 'Back and forth gives the starting value.' },
    { level: 'intermediate', title: 'Splitting', task: 'Divide a `main` method of 40 lines into at least four methods.', expected: '`main` then reads like a table of contents.' },
    { level: 'advanced', title: 'Password check', task: 'Write `isValid(String password)` with separate methods for length, digit and capital letter.', expected: 'Each rule has its own test.' },
  ],
  quiz: [
    { question: 'What does not belong to the signature?', options: ['The name', 'The types of the parameters', 'The return type', 'The order of the parameters'], answer: 2, explanation: 'Two methods cannot differ only in it.' },
    { question: 'What does return; do in a void method?', options: ['It returns null', 'It ends the method', 'It does not compile', 'It restarts the method'], answer: 1, explanation: 'Without a value, it is permitted.' },
    { question: 'What is copied when calling?', options: ['The method', 'The value of the argument into the parameter', 'The class', 'Nothing'], answer: 1, explanation: 'Java always passes values.' },
  ],
  diagrams: [],
};
