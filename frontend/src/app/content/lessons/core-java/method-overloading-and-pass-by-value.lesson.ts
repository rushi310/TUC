import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'method-overloading-and-pass-by-value',
  title: 'Method Overloading and Pass-by-Value',
  level: 'beginner',
  minutes: 25,
  summary: 'Several methods with the same name, how the compiler chooses, and why Java always passes a copy, even with objects.',

  definition: [
    'Overloading: several methods in a class have the same name but different parameters.',
    'Pass-by-value: the method receives a copy of the value. With objects, the copied value is the reference.',
  ],
  why: [
    'The question "does Java pass by reference?" is asked in almost every interview, and misunderstanding it leads to errors with changed arrays and objects.',
  ],
  internals: [
    'Overloaded methods must differ in the number, types or order of the parameters. A different return type is not enough.',
    'The compiler chooses at compile time: first an exact match or widening (`int` to `long`), then boxing (`int` to `Integer`), then varargs.',
    'If no choice is the best one, the call is ambiguous and does not compile.',
    'Primitive values: changes to the parameter have no effect outside.',
    'Objects: the parameter points to the same object. If the method changes the object, this is visible outside. If it assigns a new object to the parameter, it is not.',
    'The scope of a parameter is the method.',
  ],
  syntax: [
    {
      title: 'Rules',
      level: 'beginner',
      language: 'java',
      code: `static int add(int a, int b) { return a + b; }
static double add(double a, double b) { return a + b; }       // other types: permitted
static int add(int a, int b, int c) { return a + b + c; }     // other number: permitted
// static long add(int a, int b)                              // only another return type: error`,
    },
  ],
  examples: [
    {
      title: 'Overloading',
      level: 'beginner',
      language: 'java',
      filename: 'Printer.java',
      code: `public class Printer {
    static void print(int value) { System.out.println("int " + value); }
    static void print(double value) { System.out.println("double " + value); }
    static void print(String value) { System.out.println("String " + value); }
    static void print(String value, int times) { System.out.println(value.repeat(times)); }

    public static void main(String[] args) {
        print(5);
        print(5.0);
        print("five");
        print("ab", 3);
        print('A');
    }
}`,
      output: `int 5
double 5.0
String five
ababab
int 65`,
      runnable: true,
      steps: [
        'The name is the same, and the arguments decide.',
        'There is no method for `char`. It is widened to `int`, hence 65.',
        '`System.out.println` is itself overloaded, for every primitive type and for objects.',
      ],
    },
    {
      title: 'What a method can change',
      level: 'intermediate',
      language: 'java',
      filename: 'PassByValue.java',
      code: `import java.util.Arrays;

public class PassByValue {
    static void change(int number) { number = 99; }

    static void changeContent(int[] array) { array[0] = 99; }

    static void replace(int[] array) { array = new int[] {7, 7, 7}; }

    static void swap(int a, int b) { int t = a; a = b; b = t; }

    static int[] swapped(int a, int b) { return new int[] {b, a}; }

    public static void main(String[] args) {
        int number = 1;
        change(number);
        System.out.println(number);

        int[] array = {1, 2, 3};
        changeContent(array);
        System.out.println(Arrays.toString(array));
        replace(array);
        System.out.println(Arrays.toString(array));

        int x = 1, y = 2;
        swap(x, y);
        System.out.println(x + " " + y);
        int[] result = swapped(x, y);
        System.out.println(result[0] + " " + result[1]);
    }
}`,
      output: `1
[99, 2, 3]
[99, 2, 3]
1 2
2 1`,
      runnable: true,
      steps: [
        '`change` changes only its copy.',
        '`changeContent` has a copy of the reference, but both point to the same array. So the change is visible.',
        '`replace` lets its copy point to a new array. The variable outside still points to the old one. This proves that Java does not pass by reference.',
        'A `swap` for two variables is not possible in Java. Return the result instead.',
      ],
    },
    {
      title: 'Surprising choices',
      level: 'advanced',
      language: 'java',
      filename: 'Resolution.java',
      code: `import java.util.ArrayList;
import java.util.List;

public class Resolution {
    static String f(long x) { return "long"; }
    static String f(Integer x) { return "Integer"; }
    static String f(int... x) { return "varargs"; }

    static String g(Object o) { return "Object"; }
    static String g(String s) { return "String"; }

    static List<String> withEntry(List<String> list, String entry) {       // leaves the argument unchanged
        List<String> copy = new ArrayList<>(list);
        copy.add(entry);
        return copy;
    }

    public static void main(String[] args) {
        System.out.println(f(5));                    // widening comes before boxing
        System.out.println(f(5, 6));
        System.out.println(g(null));                 // the more specific type wins
        Object text = "I am a text";
        System.out.println(g(text));                 // the declared type decides, not the object

        List<String> original = List.of("a");
        System.out.println(withEntry(original, "b") + " " + original);
    }
}`,
      output: `long
varargs
String
Object
[a, b] [a]`,
      runnable: true,
      steps: [
        'For `f(5)`, `long` is chosen, although `Integer` seems closer. Widening has priority.',
        'Overloads are chosen at compile time by the declared type of the variable. This is the difference from overriding, where the object decides at run time.',
        '`withEntry` avoids a side effect by working on a copy. The caller can rely on its list remaining the same.',
      ],
    },
  ],
  lineByLine: [
    { code: 'same name, different parameters', note: 'Overloading.' },
    { code: 'array[0] = 99', note: 'Changes the shared object, visible outside.' },
    { code: 'array = new int[3]', note: 'Changes only the local copy of the reference.' },
    { code: 'new ArrayList<>(list)', note: 'Copy that protects the caller.' },
  ],
  realWorld: [
    '`String.valueOf` and `Math.max` exist for several types.',
    'Default values are imitated in Java by overloading.',
    'Defensive copies protect the data of a class.',
  ],
  mistakes: [
    { mistake: '"Java passes objects by reference."', fix: 'Wrong. The reference is passed by value.' },
    { mistake: 'Overloads that do different things.', fix: 'Confusing. The same name must mean the same.' },
    { mistake: 'Changing a list passed in without saying so.', fix: 'Side effect. Copy or mention it in the name and the documentation.' },
    { mistake: 'Overloading with `Integer` and `int` or with many similar types.', fix: 'Surprising choice. Use different names.' },
  ],
  bestPractices: [
    'Overload only for the same meaning.',
    'Let the shorter variant call the longer one.',
    'Do not change parameters, neither the variable nor the object.',
    'Return results instead of changing arguments.',
    'Use `final` or a rule of static analysis against assigning parameters.',
  ],
  interview: [
    { level: 'beginner', question: 'What is method overloading?', answer: 'Several methods with the same name but different parameters in one class, for example `add(int, int)` and `add(double, double)`. The compiler chooses the matching one by the arguments. A different return type alone is not enough.' },
    { level: 'beginner', question: 'Is Java pass-by-value or pass-by-reference?', answer: 'Always pass-by-value. With primitive types, the value is copied. With objects, the reference is copied. Therefore a method can change the content of an object, but it cannot let the variable of the caller point to another object.' },
    { level: 'intermediate', question: 'Why does a method swap(int a, int b) not work in Java?', answer: '`a` and `b` are copies. The method swaps only these, and the variables of the caller remain the same. You can return the values, swap elements in an array, or swap directly at the place.' },
    { level: 'intermediate', question: 'How does the compiler choose between overloaded methods?', answer: 'In three phases: first methods that fit without boxing, that is exactly or by widening, then with boxing and unboxing, finally with varargs. Within a phase, the most specific one wins. If none is the most specific, the call is ambiguous and leads to an error.' },
    { level: 'advanced', question: 'What is the difference between overloading and overriding with regard to the moment of the decision?', answer: 'With overloading, the compiler decides by the declared types of the arguments. With overriding, the JVM decides at run time by the actual type of the object on which the method is called. If a variable is declared as `Object` but contains a `String`, `print(Object)` is called, not `print(String)`. A well-known trap is `equals(Point other)`: this overloads instead of overriding, and collections call `equals(Object)`. `@Override` would have reported it.' },
    { level: 'scenario', question: 'A method sorts a list passed in to find the median. Afterwards, the list is displayed in the wrong order elsewhere. Explain and correct it.', answer: 'The method received a copy of the reference, so it sorts the same list that the caller uses. Correct it by working on a copy: `List<Integer> sorted = new ArrayList<>(list); Collections.sort(sorted);` or `list.stream().sorted()`. A method called `median` should not have a side effect. In addition, it would fail with an `UnsupportedOperationException` with an unmodifiable list from `List.of`. Write a test that checks that the list is unchanged afterwards.' },
    { level: 'production', question: 'After a library update, amounts are suddenly logged in a different format, although your code was not changed. The library has received a new overload log(String, Object...). How do you explain it?', answer: 'Overloads are chosen when compiling. After recompiling with the new version, a different method fits better than before, for example the more specific one. Without recompiling, the old one would still be used. Confirm this with `javap -c`, which shows the called signature, and compare both versions. Correct it with an explicit cast or a method with a different name, and encapsulate the library in a class of your own, so that such calls are in one place. Report it to the library. The lesson for your own libraries: adding an overload can change the behaviour of existing callers, so check it carefully and mention it in the change log.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Overloading', task: 'Write `area` for a square, a rectangle and a circle. Where is overloading not possible, and why?', expected: 'You recognise that square and circle would both have one `double`.' },
    { level: 'intermediate', title: 'Predicting', task: 'Draw the variables, references and objects for `changeContent` and `replace`.', expected: 'The drawing explains both outputs.' },
    { level: 'advanced', title: 'Without side effects', task: 'Rewrite three methods that change their parameters so that they return a new result.', expected: 'Tests prove that the arguments remain unchanged.' },
  ],
  quiz: [
    { question: 'How does Java pass objects?', options: ['By reference', 'As a deep copy', 'The reference is passed by value', 'Not at all'], answer: 2, explanation: 'Both variables point to the same object.' },
    { question: 'What distinguishes overloaded methods?', options: ['Only the return type', 'Only the name', 'The parameters', 'The access modifier'], answer: 2, explanation: 'Number, types or order.' },
    { question: 'When is the overload chosen?', options: ['When compiling', 'When starting', 'When running', 'At the first error'], answer: 0, explanation: 'By the declared types.' },
  ],
  diagrams: [],
};
