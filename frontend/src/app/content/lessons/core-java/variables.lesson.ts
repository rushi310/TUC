import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'variables',
  title: 'Variables',
  level: 'beginner',
  minutes: 15,
  summary: 'Storing values: declaring and initialising, the three kinds of variables, names, and where a variable is valid.',

  definition: [
    'A variable is a named place for a value of a fixed type: `int age = 25;`.',
    'Declaring means stating type and name. Initialising means giving the first value.',
  ],
  why: [
    'Programs calculate with values that are known only when running. Variables give them understandable names.',
  ],
  internals: [
    'Local variables are in a method. They have no default value and must be set before use.',
    'Instance variables (fields) belong to an object. Each object has its own values.',
    'Static variables belong to the class. There is only one for all objects.',
    'Fields have default values: `0`, `false` or `null`.',
    'The scope is the block in which a variable is declared, from the declaration to the closing bracket.',
    'Names: lower camel case (`firstName`), constants in capitals (`MAX_SIZE`). A digit must not be first, and keywords are not permitted.',
    '`final` prevents a second assignment.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `int count;                         // declared, without a value yet
count = 3;                         // assigned
double price = 9.99;               // both at once
String name = "Asha";
final int MAX = 100;               // constant: cannot be assigned again
var city = "Pune";                 // type String is derived (only local, since Java 10)
int a = 1, b = 2;                  // possible, but one per line is easier to read`,
    },
  ],
  examples: [
    {
      title: 'Storing and changing values',
      level: 'beginner',
      language: 'java',
      filename: 'Variables.java',
      code: `public class Variables {
    public static void main(String[] args) {
        int points = 10;
        System.out.println("points: " + points);
        points = points + 5;                 // read the old value, calculate, store the new one
        System.out.println("points: " + points);

        int first = 1;
        int second = first;                  // copies the value
        first = 99;
        System.out.println(first + " and " + second);
    }
}`,
      output: `points: 10
points: 15
99 and 1`,
      runnable: true,
      steps: [
        '`=` is not an equation but means "store on the left what is on the right".',
        '`second` receives a copy. A later change to `first` has no effect on it.',
      ],
    },
    {
      title: 'Local, instance and static',
      level: 'intermediate',
      language: 'java',
      filename: 'Counter.java',
      code: `public class Counter {
    static int created;              // one for all, default value 0
    int value;                       // one for each object, default value 0
    String label;                    // default value null

    void add(int step) {             // step is a local parameter
        int old = value;             // local: exists only during the call
        value = old + step;
    }

    public static void main(String[] args) {
        Counter a = new Counter();
        Counter b = new Counter();
        Counter.created = 2;
        a.add(5);
        b.add(1);
        System.out.println(a.value + " " + b.value + " " + a.label);
        System.out.println("created: " + Counter.created);
    }
}`,
      output: `5 1 null
created: 2`,
      runnable: true,
      steps: [
        '`a` and `b` each have their own `value`.',
        '`created` exists only once and is addressed with the name of the class.',
        'Fields that were not set contain the default value of their type.',
      ],
    },
    {
      title: 'Scope and shadowing',
      level: 'advanced',
      language: 'java',
      filename: 'Scope.java',
      code: `public class Scope {
    static int level = 1;

    static void show() {
        int level = 2;                       // hides the field of the same name
        System.out.println("local " + level + ", field " + Scope.level);
        {
            int inner = 3;                   // valid only in this block
            System.out.println("inner " + inner);
        }
        // System.out.println(inner);        error: cannot find symbol
        for (int i = 0; i < 2; i++) {
            int square = i * i;              // created anew for each run
            System.out.println("i " + i + " square " + square);
        }
        // i no longer exists here
    }

    public static void main(String[] args) {
        show();
        final int limit;                     // may also be set later, but only once
        limit = args.length == 0 ? 10 : 20;
        System.out.println("limit " + limit);
    }
}`,
      output: `local 2, field 1
inner 3
i 0 square 0
i 1 square 1
limit 10`,
      runnable: true,
      steps: [
        'A local variable with the same name hides the field. With `Scope.level` or `this.level`, you still reach it.',
        'The smaller the scope, the fewer places can change the variable.',
        'The compiler checks that `limit` is set exactly once on every path.',
      ],
    },
  ],
  lineByLine: [
    { code: 'int age = 25;', note: 'Type, name, value.' },
    { code: 'static int created', note: 'One for the whole class.' },
    { code: 'final', note: 'Assigned only once.' },
    { code: 'Scope.level', note: 'Field, if a local variable has the same name.' },
  ],
  realWorld: [
    'Prices, quantities and names in every application.',
    'Constants for limits and tax rates.',
    'Counters in loops.',
  ],
  mistakes: [
    { mistake: 'Using a local variable without a value.', fix: '"variable might not have been initialized". Set a value first.' },
    { mistake: 'Names such as `x1` or `data2`.', fix: 'Nobody knows what they mean. Name the content.' },
    { mistake: 'Declaring the same variable twice in one method.', fix: '"already defined". Assign without stating the type again.' },
    { mistake: 'Using static variables for data of objects.', fix: 'All objects share them. Use instance variables.' },
  ],
  bestPractices: [
    'Declare variables as late and as close as possible to their use.',
    'Give them a value when declaring.',
    'Use meaningful names in English.',
    'Use `final` if the value does not change.',
    'One variable for one purpose.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a variable in Java?', answer: 'A named place in memory for a value of a fixed type, for example `int age = 25`. The value can be changed, the type cannot.' },
    { level: 'beginner', question: 'What is the difference between declaration and initialisation?', answer: 'The declaration states the type and name: `int count;`. The initialisation assigns the first value: `count = 3;`. Both can be done in one line. Local variables must have a value before they are read.' },
    { level: 'intermediate', question: 'What is the difference between local, instance and static variables?', answer: 'Local ones are in a method and exist only during the call. Instance variables belong to an object, each object has its own. Static ones belong to the class and exist once. Fields receive default values, local variables do not.' },
    { level: 'intermediate', question: 'What does shadowing mean?', answer: 'A local variable or a parameter has the same name as a field and hides it. Inside the method, the simple name means the local one. You reach the field with `this.name`, and a static one with `ClassName.name`. It is usual in constructors, but otherwise a source of errors.' },
    { level: 'advanced', question: 'Why do local variables have no default value but fields do?', answer: 'A local variable that is read before it has been set is almost certainly an error. The compiler can follow all paths in a method and report it. With fields, this is not possible, because methods can be called in any order, so each object is cleared to 0, `false` or `null` when it is created. For local variables, default values would hide errors, and setting them would cost time on every call.' },
    { level: 'scenario', question: 'A method calculates a total, but the result is always 0. In the code, it says "int total = 0; for (...) { int total2 = total + price; }". What is wrong?', answer: '`total2` is declared anew within the loop in each run and is gone afterwards. `total` is never changed. Correct it to `total = total + price` or `total += price` without stating the type. The development environment marks `total2` as unused, so warnings should be read. With the debugger, you would see after the first run that `total` is still 0.' },
    { level: 'production', question: 'In a web application, users sometimes see the data of other users. You find "private static User currentUser" in a service. Explain the problem and the solution.', answer: 'A static variable exists once per JVM and is shared by all requests that are processed at the same time. If request A sets the user and request B overwrites it, A continues with the data of B. This is a serious data protection error that hardly ever appears in tests with one person. The instance variable of a singleton service would have the same problem. Pass the user as a parameter or take it from the security context of the request. Switch off the function until it has been corrected, check the extent in the logs and report it. Look for further changeable static fields, for example with static analysis, and write a test with parallel requests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Data of a person', task: 'Store name, age, height and city of residence in suitable variables and print them.', expected: 'Each variable has the right type.' },
    { level: 'intermediate', title: 'Swapping', task: 'Swap the values of two variables.', expected: 'Afterwards, each contains the value of the other.' },
    { level: 'advanced', title: 'Finding the scope', task: 'Write a program with a field, a parameter and two blocks, and mark the scope of each variable.', expected: 'You can say for every line which variables are valid.' },
  ],
  quiz: [
    { question: 'Which variable has no default value?', options: ['An instance variable', 'A static variable', 'A local variable', 'All have one'], answer: 2, explanation: 'It must be set before reading.' },
    { question: 'Which name follows the convention for a variable?', options: ['FirstName', 'first_name', 'firstName', 'FIRSTNAME'], answer: 2, explanation: 'Java variables use lower camel case: start lowercase and capitalise each following word, as in `firstName`.' },
    { question: 'How many copies of a static variable exist with ten objects?', options: ['One', 'Ten', 'None', 'Eleven'], answer: 0, explanation: 'It belongs to the class.' },
  ],
  diagrams: [],
};
