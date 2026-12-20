import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'month-1-revision-and-mock-test',
  title: 'Month 1 Revision and Mock Test',
  level: 'beginner',
  minutes: 90,
  summary: 'Twenty programming tasks and a mock test on everything from month 1, with sample solutions for selected tasks and an evaluation.',

  definition: [
    'The revision covers basics, types, operators, conditions, loops, methods, arrays and strings.',
  ],
  why: [
    'After a month, the first topics begin to fade. A complete test shows the gaps before object orientation builds on them.',
  ],
  internals: [
    'Process: day 1 tasks 1 to 10, day 2 tasks 11 to 20, day 3 mock test under time pressure (90 minutes).',
    'Mock test: 20 short questions (20 points), 4 programs (40), 2 programs with errors (20), explaining one program aloud (20).',
    'Evaluation: from 80 ready for object orientation, 60 to 79 repeat the weak topics, below that repeat weeks 2 and 3.',
    'The twenty tasks: 1 simple interest, 2 largest of three, 3 leap year, 4 grade, 5 day of the week with `switch`, 6 factorial, 7 prime, 8 Fibonacci, 9 digit sum, 10 palindrome number, 11 reverse an array, 12 second largest, 13 frequencies, 14 sort, 15 binary search, 16 add matrices, 17 palindrome text, 18 count vowels and words, 19 anagram, 20 remove duplicates.',
  ],
  syntax: [
    {
      title: 'Summary of month 1',
      level: 'beginner',
      language: 'java',
      code: `int whole = 7 / 2;                                    // 3
double exact = 7 / 2.0;                               // 3.5
boolean same = "a".equals(text);                      // content, not ==
String day = switch (n) { case 6, 7 -> "weekend"; default -> "weekday"; };
for (int i = 0; i < a.length; i++) { }                // 0 to length - 1
static int[] copyOf(int[] a) { return a.clone(); }    // references are passed by value
StringBuilder sb = new StringBuilder();               // build texts in loops`,
    },
  ],
  examples: [
    {
      title: 'Short questions with outputs',
      level: 'beginner',
      language: 'java',
      filename: 'MockQuestions.java',
      code: `public class MockQuestions {
    static void change(int[] a, int n) { a[0] = n; n = 0; a = null; }

    public static void main(String[] args) {
        System.out.println("1: " + (char) ('a' + 2));
        System.out.println("2: " + 9 / 2 * 2);
        System.out.println("3: " + (5 > 3 && 2 > 4 || true));
        String s = "Java";
        s.concat("!");
        System.out.println("4: " + s);
        int[] data = {1, 2};
        int n = 7;
        change(data, n);
        System.out.println("5: " + data[0] + " " + n);
        int x = 0;
        for (int i = 0; i < 5; i++) { if (i == 3) break; x += i; }
        System.out.println("6: " + x);
        System.out.println("7: " + "hello".substring(1, 4).toUpperCase());
        System.out.println("8: " + (0.1 + 0.2 == 0.3));
    }
}`,
      output: `1: c
2: 8
3: true
4: Java
5: 7 7
6: 3
7: ELL
8: false`,
      runnable: true,
      steps: [
        '2: first `9 / 2` is 4, then times 2.',
        '4: the result of `concat` was not assigned.',
        '5: the element of the array changes, the variables `n` and `data` outside do not.',
        '6: 0 + 1 + 2, then the loop ends.',
        'If you were wrong more than twice, repeat the corresponding lesson.',
      ],
    },
    {
      title: 'Mock program: evaluating a class',
      level: 'intermediate',
      language: 'java',
      filename: 'ClassReport.java',
      code: `import java.util.Locale;

public class ClassReport {
    static double average(int[] points) { int s = 0; for (int p : points) s += p; return points.length == 0 ? 0 : (double) s / points.length; }
    static int indexOfBest(double[] values) { int best = 0; for (int i = 1; i < values.length; i++) if (values[i] > values[best]) best = i; return best; }
    static char grade(double average) { return average >= 90 ? 'A' : average >= 75 ? 'B' : average >= 50 ? 'C' : 'F'; }

    public static void main(String[] args) {
        String[] names = {"Asha", "Ben", "Chitra"};
        int[][] points = {{95, 88, 92}, {70, 45, 60}, {30, 50}};       // Chitra missed one test
        double[] averages = new double[names.length];
        int passed = 0;
        for (int i = 0; i < names.length; i++) {
            averages[i] = average(points[i]);
            char grade = grade(averages[i]);
            if (grade != 'F') passed++;
            System.out.printf(Locale.ROOT, "%-8s%6.1f  %s  %s%n", names[i], averages[i], grade, "*".repeat((int) averages[i] / 10));
        }
        System.out.println("best: " + names[indexOfBest(averages)] + ", passed: " + passed + " of " + names.length);
    }
}`,
      output: `Asha      91.7  A  *********
Ben       58.3  C  *****
Chitra    40.0  F  ****
best: Asha, passed: 2 of 3`,
      runnable: true,
      steps: [
        'The task combines arrays of different lengths, methods, conditions and formatted output.',
        'Three small methods do the work, `main` connects them.',
        'Points are given for: right average despite the missing test, limits of the grades, and the division into methods.',
      ],
    },
    {
      title: 'Mock program: text analysis',
      level: 'advanced',
      language: 'java',
      filename: 'TextReport.java',
      code: `import java.util.Arrays;

public class TextReport {
    static String[] words(String text) {
        String clean = text.toLowerCase().replaceAll("[^a-z\\\\s]", "").strip();
        return clean.isEmpty() ? new String[0] : clean.split("\\\\s+");
    }

    static String mostFrequent(String[] words) {           // without collections: only with means from month 1
        String[] sorted = words.clone();
        Arrays.sort(sorted);
        String best = "";
        int bestCount = 0;
        for (int i = 0; i < sorted.length; ) {
            int j = i;
            while (j < sorted.length && sorted[j].equals(sorted[i])) j++;
            if (j - i > bestCount) { bestCount = j - i; best = sorted[i]; }
            i = j;
        }
        return best + " (" + bestCount + ")";
    }

    static int[] letters(String[] words) {
        int[] counts = new int[26];
        for (String word : words) for (char c : word.toCharArray()) counts[c - 'a']++;
        return counts;
    }

    public static void main(String[] args) {
        String[] words = words("The cat and the hat. The END!");
        System.out.println(words.length + " words, longest: " + Arrays.stream(words).mapToInt(String::length).max().orElse(0));
        System.out.println("most frequent: " + mostFrequent(words));
        int[] counts = letters(words);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 26; i++) if (counts[i] >= 3) sb.append((char) ('a' + i)).append(counts[i]).append(' ');
        System.out.println("letters from 3: " + sb.toString().strip());
        System.out.println("empty text: " + words("...").length + " words");
    }
}`,
      output: `7 words, longest: 3
most frequent: the (3)
letters from 3: a3 e4 h4 t5
empty text: 0 words`,
      runnable: true,
      steps: [
        'Sorting puts equal words next to each other, so they can be counted in groups.',
        'The original array remains unchanged, since a copy is sorted.',
        'The empty text is a typical special case for which points are given.',
      ],
    },
  ],
  lineByLine: [
    { code: '%-8s%6.1f', note: 'Columns with a fixed width.' },
    { code: '(char) (\'a\' + i)', note: 'From the position back to the letter.' },
    { code: 'clone() before sorting', note: 'Protects the original.' },
    { code: '[^a-z\\\\s]', note: 'Everything except letters and white space.' },
  ],
  realWorld: [
    'Entrance tests for training courses and first jobs.',
    'Reports about results and texts.',
    'Your own check before starting with classes and objects.',
  ],
  mistakes: [
    { mistake: 'Beginning with difficult tasks.', fix: 'First secure the points that are certain.' },
    { mistake: 'Only solving what you can already do.', fix: 'The benefit is in the weak topics.' },
    { mistake: 'Not trying out special cases.', fix: 'Empty, one element, negative, equal values.' },
    { mistake: 'Stopping after the test.', fix: 'Evaluate the errors and solve them again after three days.' },
  ],
  bestPractices: [
    'Make the conditions real: time limit, no internet.',
    'Explain a program aloud to someone.',
    'Keep a list of errors with causes.',
    'Vary the tasks.',
    'Only go on to object orientation when methods and arrays are safe.',
  ],
  interview: [
    { level: 'beginner', question: 'Which topics from the first month would you repeat before an interview?', answer: 'Primitive types and casting, `==` and `equals`, the string pool, `break` and `continue`, pass-by-value, arrays with typical tasks, and overloading. I would write two or three programs by hand, for example palindrome and second largest.' },
    { level: 'beginner', question: 'How do you explain a program aloud in an interview?', answer: 'First the purpose in one sentence, then input and output, then the steps in order with an example. I mention special cases and the number of steps. I do not read the code line by line but explain why it is built like this.' },
    { level: 'intermediate', question: 'What is the output of change(data, n) if the method sets a[0], n and a = null?', answer: '`data[0]` is changed because both references point to the same array. `n` and `data` of the caller remain unchanged, since the method only works with copies of the values. Setting the parameter to `null` has no effect outside.' },
    { level: 'intermediate', question: 'How do you proceed when a task seems too large?', answer: 'I write down input, output and an example, then list the steps in words. Each step becomes a method with a name. I start with the simplest one that can be checked and put the parts together at the end. For the evaluation of a class, these would be average, grade, best and output.' },
    { level: 'advanced', question: 'How do you find your own weak points in an objective way?', answer: 'With results and not with feelings. I note for each task the topic, duration, whether I needed help, and the type of error: knowledge, carelessness or understanding the task. After twenty tasks, patterns emerge. If I need help with every array task, this is a gap in knowledge, and I practise it specifically. If I lose points through carelessness, a checklist helps, such as limits, empty input, return values. I test again after some days, because what one can do immediately after reading is not yet learned.' },
    { level: 'scenario', question: 'During the mock test, your program for the class evaluation throws an ArithmeticException for a student without any tests. How do you deal with it?', answer: 'The average divides by the number of tests, and this is 0. I clarify what should be displayed: "no evaluation" is more honest than 0, which would count as failed. In a hurry, I protect the division with a check and note the assumption as a comment. Ideally, the method returns an `OptionalDouble`, so that the caller has to decide. Then I check the other places: the best average and the number of passed ones must ignore this student. I add an empty array to my test data.' },
    { level: 'production', question: 'You lead a course, and after month 1 half of the participants cannot yet write a method with an array. The schedule provides for object orientation from tomorrow. What do you decide?', answer: 'Classes consist of methods and fields, and the practice examples use arrays and lists. Without this basis, the gap grows every day. I insert two to three days, with small tasks in pairs, daily short checks and live programming in which participants explain the next step. Those who are already further get larger projects or help others, which also deepens their knowledge. I shorten material elsewhere, such as rarely used details, and explain the change of plan openly. Then I check with three tasks whether it has worked, and only then go on. For the next course, I plan the buffer from the start.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Twenty tasks', task: 'Solve the tasks from the list without aids, and log the time and errors.', expected: 'At least 16 work including special cases.' },
    { level: 'intermediate', title: 'Mock test', task: 'Take the test under real conditions with 90 minutes.', expected: 'You have an evaluation by topic.' },
    { level: 'advanced', title: 'Recording', task: 'Explain one of your programs on a recording of three minutes.', expected: 'A listener without prior knowledge can say what it does.' },
  ],
  quiz: [
    { question: 'What does 9 / 2 * 2 give?', options: ['9', '8', '9.0', '4'], answer: 1, explanation: '9 / 2 is 4 in whole numbers.' },
    { question: 'What is the purpose of cloning before sorting?', options: ['Faster sorting', 'The original stays unchanged', 'Saving memory', 'It is mandatory'], answer: 1, explanation: '`Arrays.sort` changes the array itself.' },
    { question: 'What should you do with the errors after a test?', options: ['Forget them', 'Only look at the solution', 'Note the cause and solve the task again after a few days', 'Move on to the next topic immediately'], answer: 2, explanation: 'Only repetition closes the gap.' },
  ],
  diagrams: [],
};
