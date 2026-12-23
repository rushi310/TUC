import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'employee-data-processing',
  title: 'Employee Data Processing',
  level: 'intermediate',
  minutes: 45,
  summary: 'A practical evaluation with streams: filtering by salary, grouping by department, highest salary, sorting, statistics and a finished report.',

  definition: [
    'The exercise applies lambdas, streams, collectors, `Optional` and records to a typical data set.',
  ],
  why: [
    '"Find the highest-paid person per department" is one of the most frequent interview tasks on streams.',
  ],
  internals: [
    'Process: formulate the question, name the key of the group, name what is calculated per group, choose the collector.',
    'Per group a maximum: `groupingBy(dept, maxBy(comparator))` delivers `Optional`s. `toMap(dept, e -> e, BinaryOperator.maxBy(...))` does not.',
    'Sorting a map by value: stream of entries, sort, collect into a `LinkedHashMap`.',
    'Salaries as whole numbers in cents or whole units, no `double` for totals.',
    'Same values: decide whether all or only one are delivered.',
    'For large sets of data, the evaluation belongs in the database.',
  ],
  syntax: [
    {
      title: 'Frequent patterns',
      level: 'intermediate',
      language: 'java',
      code: `Map<String, Long> count = employees.stream().collect(groupingBy(Employee::department, counting()));
Map<String, Double> average = employees.stream().collect(groupingBy(Employee::department, averagingInt(Employee::salary)));
Optional<Employee> top = employees.stream().max(comparingInt(Employee::salary));
List<Employee> second = employees.stream().sorted(comparingInt(Employee::salary).reversed()).skip(1).limit(1).toList();`,
    },
  ],
  examples: [
    {
      title: 'Filtering and sorting',
      level: 'beginner',
      language: 'java',
      filename: 'FilterEmployees.java',
      code: `import java.util.*;

public class FilterEmployees {
    record Employee(String name, String department, int salary, int since) {}
    static final List<Employee> ALL = List.of(
        new Employee("Asha", "IT", 7000, 2018), new Employee("Ben", "Sales", 4500, 2020), new Employee("Chitra", "IT", 8200, 2015),
        new Employee("Dev", "HR", 4000, 2021), new Employee("Esha", "Sales", 5200, 2019), new Employee("Farhan", "IT", 7000, 2022));

    public static void main(String[] args) {
        System.out.println(ALL.stream().filter(e -> e.salary() >= 7000).map(Employee::name).toList());
        System.out.println(ALL.stream().sorted(Comparator.comparingInt(Employee::salary).reversed().thenComparing(Employee::name)).map(e -> e.name() + " " + e.salary()).toList());
        System.out.println(ALL.stream().max(Comparator.comparingInt(Employee::salary)).map(Employee::name).orElse("nobody"));
        System.out.println(ALL.stream().mapToInt(Employee::salary).sum() + " " + ALL.stream().filter(e -> e.department().equals("IT")).count());
    }
}`,
      output: `[Asha, Chitra, Farhan]
[Chitra 8200, Asha 7000, Farhan 7000, Esha 5200, Ben 4500, Dev 4000]
Chitra
35900 3`,
      runnable: true,
      steps: [
        'The second criterion `name` makes the order unique for equal salaries.',
        '`max` delivers an `Optional`, as the list could be empty.',
      ],
    },
    {
      title: 'Evaluating by department',
      level: 'intermediate',
      language: 'java',
      filename: 'ByDepartment.java',
      code: `import java.util.*;
import java.util.function.BinaryOperator;
import java.util.stream.Collectors;

public class ByDepartment {
    record Employee(String name, String department, int salary) {}
    static final List<Employee> ALL = List.of(
        new Employee("Asha", "IT", 7000), new Employee("Ben", "Sales", 4500), new Employee("Chitra", "IT", 8200),
        new Employee("Dev", "HR", 4000), new Employee("Esha", "Sales", 5200));

    public static void main(String[] args) {
        TreeMap<String, List<String>> namesByDepartment = ALL.stream().collect(Collectors.groupingBy(Employee::department, TreeMap::new, Collectors.mapping(Employee::name, Collectors.toList())));
        System.out.println(namesByDepartment);
        TreeMap<String, Double> averageByDepartment = ALL.stream().collect(Collectors.groupingBy(Employee::department, TreeMap::new, Collectors.averagingInt(Employee::salary)));
        System.out.println(averageByDepartment);

        Map<String, Employee> best = ALL.stream().collect(Collectors.toMap(Employee::department, e -> e, BinaryOperator.maxBy(Comparator.comparingInt(Employee::salary)), TreeMap::new));
        best.forEach((d, e) -> System.out.println(d + ": " + e.name()));

        Map<String, Integer> costs = ALL.stream().collect(Collectors.groupingBy(Employee::department, Collectors.summingInt(Employee::salary)));
        Map<String, Integer> sorted = costs.entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
            .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue, (a, b) -> a, LinkedHashMap::new));
        System.out.println(sorted);
    }
}`,
      output: `{HR=[Dev], IT=[Asha, Chitra], Sales=[Ben, Esha]}
{HR=4000.0, IT=7600.0, Sales=4850.0}
HR: Dev
IT: Chitra
Sales: Esha
{IT=15200, Sales=9700, HR=4000}`,
      runnable: true,
      steps: [
        '`toMap` with a merge function keeps the better one of two employees of the same department.',
        'For a map sorted by value, a `LinkedHashMap` is needed. `TreeMap` sorts by the key.',
      ],
    },
    {
      title: 'Report with rankings and bands',
      level: 'advanced',
      language: 'java',
      filename: 'SalaryReport.java',
      code: `import java.util.*;
import java.util.stream.*;

public class SalaryReport {
    record Employee(String name, String department, int salary) {}
    record Stats(long count, int min, int max, double average, double median) {}

    static double median(List<Integer> sorted) { int n = sorted.size(); return n % 2 == 1 ? sorted.get(n / 2) : (sorted.get(n / 2 - 1) + sorted.get(n / 2)) / 2.0; }

    static Stats stats(List<Employee> group) {
        List<Integer> s = group.stream().map(Employee::salary).sorted().toList();
        return new Stats(s.size(), s.getFirst(), s.getLast(), s.stream().mapToInt(i -> i).average().orElseThrow(), median(s));
    }

    /** n-th highest different salary: equal ones count as one place. */
    static List<String> nthHighest(List<Employee> all, int n) {
        return all.stream().map(Employee::salary).distinct().sorted(Comparator.reverseOrder()).skip(n - 1).findFirst()
            .map(salary -> all.stream().filter(e -> e.salary() == salary).map(Employee::name).sorted().toList()).orElse(List.of());
    }

    public static void main(String[] args) {
        List<Employee> all = List.of(new Employee("Asha", "IT", 7000), new Employee("Chitra", "IT", 8200), new Employee("Farhan", "IT", 7000),
            new Employee("Ben", "Sales", 4500), new Employee("Esha", "Sales", 5200));

        Map<String, Stats> report = all.stream().collect(Collectors.groupingBy(Employee::department, TreeMap::new, Collectors.collectingAndThen(Collectors.toList(), SalaryReport::stats)));
        report.forEach((d, s) -> System.out.printf(Locale.ROOT, "%-6s n=%d min=%d max=%d avg=%.1f median=%.1f%n", d, s.count(), s.min(), s.max(), s.average(), s.median()));

        System.out.println("2nd highest: " + nthHighest(all, 2) + ", 9th: " + nthHighest(all, 9));
        TreeMap<Integer, Long> countBySalaryBand = all.stream().collect(Collectors.groupingBy(e -> e.salary() / 2000 * 2000, TreeMap::new, Collectors.counting()));
        System.out.println(countBySalaryBand);

        record Range(int min, int max) {}
        Range range = all.stream().mapToInt(Employee::salary).boxed().collect(Collectors.teeing(Collectors.minBy(Comparator.<Integer>naturalOrder()), Collectors.maxBy(Comparator.<Integer>naturalOrder()), (a, b) -> new Range(a.orElseThrow(), b.orElseThrow())));
        System.out.println(range);

        List<String> aboveDepartmentAverage = all.stream().filter(e -> e.salary() > report.get(e.department()).average()).map(Employee::name).toList();
        System.out.println(aboveDepartmentAverage);
    }
}`,
      output: `IT     n=3 min=7000 max=8200 avg=7400.0 median=7000.0
Sales  n=2 min=4500 max=5200 avg=4850.0 median=4850.0
2nd highest: [Asha, Farhan], 9th: []
{4000=2, 6000=2, 8000=1}
Range[min=4500, max=8200]
[Chitra, Esha]`,
      runnable: true,
      steps: [
        '`collectingAndThen` processes a finished group further.',
        'With equal salaries, both people are in second place. This decision must be agreed.',
        '`teeing` calculates two results in one run.',
        'The last question needs two steps: first the averages, then the comparison.',
      ],
    },
  ],
  lineByLine: [
    { code: 'groupingBy(key, collector)', note: 'One result per group.' },
    { code: 'toMap(k, v, maxBy(...))', note: 'Best element per key.' },
    { code: 'collectingAndThen(toList(), f)', note: 'Processes the finished group.' },
    { code: 'teeing(a, b, merge)', note: 'Two collectors at the same time.' },
  ],
  realWorld: [
    'Reports for human resources and accounting.',
    'Dashboards with key figures.',
    'Interview tasks.',
  ],
  mistakes: [
    { mistake: '`get()` on the `Optional` of `maxBy`.', fix: 'Use `toMap` with `BinaryOperator.maxBy` or `orElseThrow`.' },
    { mistake: '`sorted().skip(1).findFirst()` for the second highest with equal values.', fix: 'Clarify whether equal ones count, possibly `distinct`.' },
    { mistake: 'Evaluating millions of rows in Java.', fix: 'Let the database calculate with `GROUP BY`.' },
    { mistake: 'Average salary of small groups in reports.', fix: 'Reveals individual salaries. Set a minimum group size.' },
  ],
  bestPractices: [
    'Formulate the question before coding.',
    'Extract complicated steps into methods with names.',
    'Check results by hand with a small set.',
    'Determine how equal values and empty groups are handled.',
    'Treat salary data as confidential.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you find the employee with the highest salary?', answer: '`employees.stream().max(Comparator.comparingInt(Employee::salary))`. The result is an `Optional`, since the list could be empty. With several equal ones, only one of them is delivered.' },
    { level: 'beginner', question: 'How do you group employees by department?', answer: '`employees.stream().collect(Collectors.groupingBy(Employee::department))` delivers a `Map<String, List<Employee>>`. With a second collector such as `counting()`, you get the number per department instead of the list.' },
    { level: 'intermediate', question: 'How do you find the second highest salary?', answer: '`salaries.stream().distinct().sorted(Comparator.reverseOrder()).skip(1).findFirst()`. `distinct` ensures that two people with the highest salary do not count as first and second.' },
    { level: 'intermediate', question: 'How do you determine the highest-paid person of each department?', answer: 'With `toMap(Employee::department, e -> e, BinaryOperator.maxBy(comparingInt(Employee::salary)))`: for each department, the better one is kept. Alternatively, `groupingBy(department, maxBy(...))`, which however delivers `Optional`s as values.' },
    { level: 'advanced', question: 'How would you solve these evaluations if there are 50 million rows?', answer: 'In the database: `GROUP BY department` with `MAX`, `AVG` and `COUNT`, and window functions such as `ROW_NUMBER() OVER (PARTITION BY department ORDER BY salary DESC)` for the best per group. Only the results are transferred. Suitable indexes or a column-oriented database for analysis help. If it must be in Java, stream the rows and use collectors that need only constant memory per group, such as sums and counts, but not `toList`. The median needs all values or an approximation such as t-digest. Regular reports can be pre-calculated. I measure the query with its execution plan.' },
    { level: 'scenario', question: 'A report shows an average of 0.0 for a department. The department has employees. What do you check?', answer: 'Possible causes: whole division of sum and number, salaries stored as 0 or `null` and converted to 0, a filter that removes everyone, or `average().orElse(0)` with an empty group, for example because the department name is written differently ("IT " with a space). I look at the number per group next to the average, as 0 shows an empty group. `orElse(0)` hides the case, so "no data" would be more honest. I normalise department names at the source and add a test with an empty group.' },
    { level: 'production', question: 'After publishing a dashboard with average salaries by department and age group, an employee complains that their salary can be read from it. What do you do?', answer: 'They are right: in a group with one person, the average is the individual salary, and with two, each can calculate the other\'s. Immediately take the dashboard offline and inform the data protection officer. Then define a minimum group size, for example five, below which nothing is displayed, and also secure against calculating by difference: if the total and all other groups are visible, the hidden one can be determined. Summarise small groups or round values. Limit access to those who need it, and log it. Check before publishing which combinations of filters are possible. Add automatic tests for the minimum size and clarify the purpose and legal basis. Salary data should also not appear in logs and test systems.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Ten questions', task: 'Answer ten questions about the data set with one stream each, such as the longest-serving person per department.', expected: 'Each is checked by hand.' },
    { level: 'intermediate', title: 'Salary increase', task: 'Create a list with an increase of 5 % for everyone below the department average.', expected: 'The original data remain unchanged, and the costs per department are compared.' },
    { level: 'advanced', title: 'As SQL', task: 'Write the same evaluations as SQL queries.', expected: 'You compare the results and name the advantages of each.' },
  ],
  quiz: [
    { question: 'Which collector counts per group?', options: ['summingInt', 'counting', 'joining', 'toList'], answer: 1, explanation: '`groupingBy(key, counting())`.' },
    { question: 'Which map keeps a result sorted by value?', options: ['HashMap', 'TreeMap', 'LinkedHashMap, filled in this order', 'None is possible'], answer: 2, explanation: '`TreeMap` sorts by key.' },
    { question: 'Why distinct before skip(1) for the second highest salary?', options: ['For speed', 'Equal highest salaries would otherwise take the second place', 'It is mandatory', 'It sorts'], answer: 1, explanation: 'Clarify the meaning of "second".' },
  ],
  diagrams: [],
};
