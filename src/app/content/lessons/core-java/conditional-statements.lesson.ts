import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'conditional-statements',
  title: 'Conditional Statements in Java',
  level: 'beginner',
  minutes: 15,
  summary: 'Deciding in the program: if, else, else-if chains, nesting and how to keep conditions readable.',

  definition: [
    '`if` executes a block only if a condition is true. `else` states what happens otherwise.',
  ],
  why: [
    'Without decisions, a program would always do the same.',
  ],
  internals: [
    'The condition must be `boolean`. `if (number)` as in C or JavaScript is not possible.',
    'In a chain with `else if`, exactly one branch is executed, the first matching one. The order is therefore important.',
    'Conditions are combined with `&&`, `||` and `!`.',
    'Texts are compared with `equals`, not with `==`.',
    'Without curly brackets, only the next instruction belongs to the `if`. Therefore always set them.',
    'Deep nesting can be avoided by handling special cases first and returning early.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'java',
      code: `if (age >= 18) {
    System.out.println("adult");
} else if (age >= 13) {
    System.out.println("teenager");
} else {
    System.out.println("child");
}
String status = age >= 18 ? "adult" : "minor";      // short form for a value`,
    },
  ],
  examples: [
    {
      title: 'Grades',
      level: 'beginner',
      language: 'java',
      filename: 'Grades.java',
      code: `public class Grades {
    static String grade(int points) {
        if (points >= 90) {
            return "A";
        } else if (points >= 75) {
            return "B";
        } else if (points >= 50) {
            return "C";
        } else {
            return "failed";
        }
    }

    public static void main(String[] args) {
        for (int points : new int[] {95, 90, 89, 50, 49}) {
            System.out.println(points + " -> " + grade(points));
        }
    }
}`,
      output: `95 -> A
90 -> A
89 -> B
50 -> C
49 -> failed`,
      runnable: true,
      steps: [
        'The conditions are checked from top to bottom. For 95, all three would be true, but only the first counts.',
        'If the chain started with `points >= 50`, nobody would get an A.',
        'Values exactly at the limits (90, 50) and next to them (89, 49) are the most important tests.',
      ],
    },
    {
      title: 'Combining conditions',
      level: 'intermediate',
      language: 'java',
      filename: 'Ticket.java',
      code: `public class Ticket {
    static double price(int age, boolean student, String day) {
        double price = 12.0;
        if (age < 6) {
            return 0;
        }
        if (age < 14 || age >= 65) {
            price = 8.0;
        } else if (student) {
            price = 9.0;
        }
        if ("Tuesday".equals(day) && price > 8.0) {
            price -= 2.0;
        }
        return price;
    }

    public static void main(String[] args) {
        System.out.println(price(4, false, "Monday"));
        System.out.println(price(70, false, "Tuesday"));
        System.out.println(price(22, true, "Tuesday"));
        System.out.println(price(40, false, null));
    }
}`,
      output: `0.0
8.0
7.0
12.0`,
      runnable: true,
      steps: [
        'The age and the day are separate decisions, therefore two separate `if`.',
        '`"Tuesday".equals(day)` also works if `day` is `null`.',
        'The special case "under 6" is handled first and ends the method.',
      ],
    },
    {
      title: 'Reducing nesting',
      level: 'advanced',
      language: 'java',
      filename: 'Transfer.java',
      code: `public class Transfer {
    // Nested: the actual work is hidden on the inside
    static String nested(Integer balance, int amount, boolean blocked) {
        if (balance != null) {
            if (!blocked) {
                if (amount > 0) {
                    if (balance >= amount) {
                        return "transferred, left " + (balance - amount);
                    } else {
                        return "balance too low";
                    }
                } else {
                    return "invalid amount";
                }
            } else {
                return "account blocked";
            }
        } else {
            return "account unknown";
        }
    }

    // Guard clauses: each condition with its result, the normal case at the end
    static String flat(Integer balance, int amount, boolean blocked) {
        if (balance == null) return "account unknown";
        if (blocked) return "account blocked";
        if (amount <= 0) return "invalid amount";
        if (balance < amount) return "balance too low";
        return "transferred, left " + (balance - amount);
    }

    public static void main(String[] args) {
        Object[][] cases = {{100, 30, false}, {100, 130, false}, {100, 0, false}, {100, 30, true}, {null, 30, false}};
        for (Object[] c : cases) {
            String a = nested((Integer) c[0], (int) c[1], (boolean) c[2]);
            String b = flat((Integer) c[0], (int) c[1], (boolean) c[2]);
            System.out.println(b + " (same: " + a.equals(b) + ")");
        }
    }
}`,
      output: `transferred, left 70 (same: true)
balance too low (same: true)
invalid amount (same: true)
account blocked (same: true)
account unknown (same: true)`,
      runnable: true,
      steps: [
        'Both variants do the same, but the second can be read from top to bottom.',
        'Each check stands beside its message.',
        'A new check is one more line and not one more level.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (condition) { }', note: 'Executes the block only if the condition is true.' },
    { code: 'else if', note: 'Is checked only if everything before it was false.' },
    { code: '"x".equals(text)', note: 'Comparison that is also safe with `null`.' },
    { code: 'if (wrong) return ...;', note: 'Guard clause: handle the special case first.' },
  ],
  realWorld: [
    'Access controls, discounts and validating forms.',
    'Deciding on the next step in a process.',
    'Error handling.',
  ],
  mistakes: [
    { mistake: 'Semicolon after the condition: `if (x > 0);`.', fix: 'The `if` is then empty, and the block is always executed.' },
    { mistake: '`if (name == "Asha")`.', fix: 'Compares references. Use `equals`.' },
    { mistake: '`if (active == true)`.', fix: 'Superfluous. Write `if (active)`.' },
    { mistake: 'Wrong order in the chain.', fix: 'The broader condition catches everything. Put the strictest first.' },
  ],
  bestPractices: [
    'Always use curly brackets for blocks over several lines.',
    'Handle special cases first.',
    'Give long conditions a name as a `boolean` variable or method.',
    'Test each branch and each limit.',
    'With many fixed values, use `switch`.',
  ],
  interview: [
    { level: 'beginner', question: 'How does an if-else statement work in Java?', answer: 'The condition in brackets is evaluated. If it is `true`, the first block is executed, otherwise the `else` block, if there is one. With `else if`, further conditions are checked in turn.' },
    { level: 'beginner', question: 'What is the difference between several if statements and an else-if chain?', answer: 'With separate `if`, each condition is checked, and several blocks can be executed. In a chain, the check ends with the first true condition, so at most one block is executed.' },
    { level: 'intermediate', question: 'Why should texts not be compared with == in conditions?', answer: '`==` checks whether both variables point to the same object. Two texts with the same content can be different objects, for example if one comes from user input. `equals` compares the content.' },
    { level: 'intermediate', question: 'What are guard clauses?', answer: 'Checks at the beginning of a method that end it early in special cases. The normal process then follows without nesting. The code becomes flatter, and each condition stands next to its consequence.' },
    { level: 'advanced', question: 'How do you recognise that an if chain is the wrong tool?', answer: 'If it checks the same variable for many fixed values, a `switch` or a table (`Map`) is clearer. If it depends on the type or state of an object and the same chain occurs in several places, polymorphism fits: each class knows its behaviour. If there are many combinations of conditions, a decision table helps to find gaps and contradictions. I also pay attention to the cyclomatic complexity: more than about ten paths in a method are hard to test. Conversely, three clear branches need no pattern.' },
    { level: 'scenario', question: 'A ticket machine sells children\'s tickets to people aged 65 and over, but the sign states a separate price for seniors. The condition is if (age < 14 || age >= 65). How do you proceed?', answer: 'The code treats both groups the same. First clarify which rule is right, the sign or the program, and since when. Then separate the branches: `if (age < 14)` and `else if (age >= 65)`, each with its price as a named constant. Write tests for 13, 14, 64 and 65. Check whether other places, such as the website, contain the same rule, and bring it together in one place. Prices should come from a configuration and not be in conditions.' },
    { level: 'production', question: 'In production, a method with 14 nested conditions causes wrong shipping costs again and again. How do you rebuild it safely?', answer: 'First record the current behaviour: tests with real combinations from the logs, including the wrong ones, which are marked. With the department, create a decision table with all factors, such as country, weight, customer type and value, and the desired result. Often it turns out that some combinations were never defined. Then flatten step by step with guard clauses, extract conditions into methods with names, and possibly turn the table into data. Run old and new in parallel, and report differences before switching. Each later change to the rules first adds a line to the table and a test.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Largest of two', task: 'Write a method that returns the larger of two numbers and handles equality.', expected: 'Three test cases pass.' },
    { level: 'intermediate', title: 'Body mass index', task: 'Calculate the BMI and output the category.', expected: 'The limits 18.5, 25 and 30 are assigned correctly.' },
    { level: 'advanced', title: 'Flattening', task: 'Convert a method with four nested levels to guard clauses.', expected: 'All results are the same, with at most one level.' },
  ],
  quiz: [
    { question: 'How many branches of an else-if chain are executed?', options: ['All true ones', 'At most one', 'At least two', 'Always the last'], answer: 1, explanation: 'The first matching one ends the check.' },
    { question: 'What does if (x > 0); { print } do?', options: ['It prints only for x > 0', 'It does not compile', 'It always prints', 'It never prints'], answer: 2, explanation: 'The semicolon ends the `if`.' },
    { question: 'Which condition is permitted in Java?', options: ['if (1)', 'if ("text")', 'if (x > 1)', 'if (null)'], answer: 2, explanation: 'It must be `boolean`.' },
  ],
  diagrams: [],
};
