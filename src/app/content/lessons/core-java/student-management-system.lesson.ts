import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'core-java',
  topicId: 'student-management-system',
  title: 'Project: Student Management System',
  level: 'intermediate',
  minutes: 90,
  summary: 'A complete console application: adding, searching, changing and deleting students, with courses and fees, divided into layers and tested.',

  definition: [
    'The project combines everything from the first two months: classes, interfaces, encapsulation, collections and checks.',
    'Layers: domain (data and rules), storage (repository), processes (service), operation (menu).',
  ],
  why: [
    'An application that can be extended arises not through more code but through clear responsibilities.',
  ],
  internals: [
    'Domain: `Student`, `Course`. They protect their own rules and know nothing about storage or the console.',
    'Storage: `StudentRepository` as an interface, first in memory, later a file or database.',
    'Service: processes such as enrolling and paying. Checks rules that concern several objects.',
    'Operation: reads commands, calls the service, displays results and errors.',
    'Dependencies go in one direction: operation → service → domain, storage behind an interface.',
    'Expected errors, such as an unknown number, have their own exception with an understandable text.',
    'Amounts in whole cents.',
  ],
  syntax: [
    {
      title: 'Layers',
      level: 'intermediate',
      language: 'text',
      code: `Console (commands, output)
   |
StudentService (processes, rules across objects)
   |                 \\
Student, Course       StudentRepository (interface)
(data and own rules)        |
                      InMemoryStudentRepository   later: file, JDBC`,
    },
  ],
  examples: [
    {
      title: 'Step 1: domain',
      level: 'beginner',
      language: 'java',
      filename: 'Domain.java',
      code: `import java.util.LinkedHashSet;
import java.util.Set;

public class Domain {
    record Course(String code, String title, long feeCents) {
        Course {
            if (!code.matches("[A-Z]{2,4}")) throw new IllegalArgumentException("course code: 2 to 4 capital letters");
            if (feeCents < 0) throw new IllegalArgumentException("fee must not be negative");
        }
    }

    static class Student {
        private final int id;
        private String name;
        private final Set<Course> courses = new LinkedHashSet<>();
        private long paidCents;

        Student(int id, String name) { this.id = id; rename(name); }
        void rename(String name) {
            if (name == null || name.isBlank()) throw new IllegalArgumentException("name is missing");
            this.name = name.strip();
        }
        boolean enrol(Course course) { return courses.add(course); }
        long openCents() { return courses.stream().mapToLong(Course::feeCents).sum() - paidCents; }
        void pay(long cents) {
            if (cents <= 0 || cents > openCents()) throw new IllegalArgumentException("amount must be 1 to " + openCents());
            paidCents += cents;
        }
        @Override public String toString() { return id + " " + name + " " + courses.stream().map(Course::code).toList() + " open " + openCents(); }
    }

    public static void main(String[] args) {
        Student asha = new Student(1, " Asha ");
        Course java = new Course("JAVA", "Java Basics", 50_000);
        System.out.println(asha.enrol(java) + " " + asha.enrol(java));
        asha.pay(20_000);
        System.out.println(asha);
        try { asha.pay(40_000); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `true false
1 Asha [JAVA] open 30000
amount must be 1 to 30000`,
      runnable: true,
      steps: [
        'The domain can be tested without a menu and storage.',
        'The open amount is calculated and not stored.',
        'A set prevents double enrolment automatically, because records compare by content.',
      ],
    },
    {
      title: 'Step 2: storage and service',
      level: 'intermediate',
      language: 'java',
      filename: 'ServiceLayer.java',
      code: `import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

public class ServiceLayer {
    record Student(int id, String name, int age) {}

    static class NotFoundException extends RuntimeException { NotFoundException(int id) { super("no student with number " + id); } }

    interface StudentRepository {
        Student save(String name, int age);
        void update(Student student);
        Optional<Student> find(int id);
        List<Student> all();
        boolean delete(int id);
    }

    static class InMemoryRepository implements StudentRepository {
        private final Map<Integer, Student> data = new TreeMap<>(); private int next = 1;
        public Student save(String name, int age) { Student s = new Student(next++, name, age); data.put(s.id(), s); return s; }
        public void update(Student s) { data.put(s.id(), s); }
        public Optional<Student> find(int id) { return Optional.ofNullable(data.get(id)); }
        public List<Student> all() { return new ArrayList<>(data.values()); }
        public boolean delete(int id) { return data.remove(id) != null; }
    }

    static class StudentService {
        private final StudentRepository repository;
        StudentService(StudentRepository repository) { this.repository = repository; }
        Student add(String name, int age) {
            if (name.isBlank()) throw new IllegalArgumentException("name is missing");
            if (age < 16 || age > 99) throw new IllegalArgumentException("age 16 to 99");
            if (repository.all().stream().anyMatch(s -> s.name().equalsIgnoreCase(name.strip()))) throw new IllegalArgumentException(name + " already exists");
            return repository.save(name.strip(), age);
        }
        Student get(int id) { return repository.find(id).orElseThrow(() -> new NotFoundException(id)); }
        Student rename(int id, String name) { Student s = get(id); Student changed = new Student(s.id(), name.strip(), s.age()); repository.update(changed); return changed; }
        void remove(int id) { if (!repository.delete(id)) throw new NotFoundException(id); }
        List<Student> search(String part) {
            String wanted = part.toLowerCase(Locale.ROOT);
            return repository.all().stream().filter(s -> s.name().toLowerCase(Locale.ROOT).contains(wanted)).sorted(Comparator.comparing(Student::name)).toList();
        }
    }

    public static void main(String[] args) {
        StudentService service = new StudentService(new InMemoryRepository());
        service.add("Chitra", 22);
        service.add("Asha", 20);
        System.out.println(service.search("a"));
        System.out.println(service.rename(1, "Chitra Rao"));
        service.remove(2);
        for (Runnable action : List.<Runnable>of(() -> service.get(2), () -> service.add("chitra rao", 30), () -> service.add("Dev", 12))) {
            try { action.run(); } catch (NotFoundException | IllegalArgumentException e) { System.out.println(e.getMessage()); }
        }
    }
}`,
      output: `[Student[id=2, name=Asha, age=20], Student[id=1, name=Chitra, age=22]]
Student[id=1, name=Chitra Rao, age=22]
no student with number 2
chitra rao already exists
age 16 to 99`,
      runnable: true,
      steps: [
        'The service knows only the interface of the storage. A database can be added later without changing the service.',
        'Numbers are never reused, even after deletion.',
        'Each error has a text that can be shown to the user.',
      ],
    },
    {
      title: 'Step 3: commands',
      level: 'advanced',
      language: 'java',
      filename: 'StudentApp.java',
      code: `import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Scanner;
import java.util.TreeMap;
import java.util.function.Function;

public class StudentApp {
    record Student(int id, String name, long openCents) { Student minus(long cents) { return new Student(id, name, openCents - cents); } }

    static class App {
        private final Map<Integer, Student> data = new TreeMap<>();
        private final Map<String, Function<List<String>, String>> commands = new LinkedHashMap<>();
        private int next = 1;

        App() {
            commands.put("add", a -> { need(a, 2, "add <name> <fee>"); Student s = new Student(next++, a.get(0), number(a.get(1))); data.put(s.id(), s); return "added " + s.id(); });
            commands.put("pay", a -> {
                need(a, 2, "pay <id> <amount>");
                Student s = find(a.get(0));
                long cents = number(a.get(1));
                if (cents <= 0 || cents > s.openCents()) throw new IllegalArgumentException("amount 1 to " + s.openCents());
                data.put(s.id(), s.minus(cents));
                return s.name() + " owes " + (s.openCents() - cents);
            });
            commands.put("list", a -> data.isEmpty() ? "no students" : String.join("\\n", data.values().stream().map(s -> s.id() + " " + s.name() + " " + s.openCents()).toList()));
            commands.put("delete", a -> { need(a, 1, "delete <id>"); Student s = find(a.get(0)); data.remove(s.id()); return "deleted " + s.name(); });
            commands.put("help", a -> "commands: " + String.join(", ", commands.keySet()));
        }

        String execute(String line) {
            List<String> parts = List.of(line.strip().split("\\\\s+"));
            Function<List<String>, String> command = commands.get(parts.get(0));
            if (command == null) return "unknown command '" + parts.get(0) + "', try help";
            try { return command.apply(parts.subList(1, parts.size())); }
            catch (IllegalArgumentException e) { return "error: " + e.getMessage(); }
        }

        private Student find(String id) { Student s = data.get((int) number(id)); if (s == null) throw new IllegalArgumentException("no student " + id); return s; }
        private static long number(String text) { try { return Long.parseLong(text); } catch (NumberFormatException e) { throw new IllegalArgumentException("'" + text + "' is not a number"); } }
        private static void need(List<String> a, int n, String usage) { if (a.size() != n) throw new IllegalArgumentException("usage: " + usage); }
    }

    public static void main(String[] args) {
        Scanner in = new Scanner("list\\nadd Asha 500\\nadd Ben\\npay 1 200\\npay 1 900\\npay x 1\\nlist\\ndelete 1\\nlist\\nfly\\nhelp\\n");     // real: System.in
        App app = new App();
        while (in.hasNextLine()) {
            String line = in.nextLine();
            System.out.println("> " + line);
            System.out.println(app.execute(line));
        }
    }
}`,
      output: `> list
no students
> add Asha 500
added 1
> add Ben
error: usage: add <name> <fee>
> pay 1 200
Asha owes 300
> pay 1 900
error: amount 1 to 300
> pay x 1
error: 'x' is not a number
> list
1 Asha 300
> delete 1
deleted Asha
> list
no students
> fly
unknown command 'fly', try help
> help
commands: add, pay, list, delete, help`,
      runnable: true,
      steps: [
        '`execute` receives a text and returns one. So the whole operation can be tested without a console.',
        'A new command is one entry in the map, and `help` lists it automatically.',
        'Errors are caught in one place and never end the program.',
        'The steps are separate here so that each can be run by itself. In your project, connect them in packages.',
      ],
    },
  ],
  lineByLine: [
    { code: 'interface StudentRepository', note: 'Storage, interchangeable.' },
    { code: 'find(id).orElseThrow(...)', note: 'Missing data becomes an understandable error.' },
    { code: 'Map<String, Function<...>>', note: 'Commands instead of a long `switch`.' },
    { code: 'rename(name) in the constructor', note: 'The same check when creating and changing.' },
  ],
  realWorld: [
    'Administration of members, stocks and bookings.',
    'The same layers are in Spring Boot applications.',
    'A typical first project for an application portfolio.',
  ],
  mistakes: [
    { mistake: '`System.out.println` in domain and service.', fix: 'Cannot be reused. Return values.' },
    { mistake: 'Rules only in the menu.', fix: 'Another interface bypasses them. They belong in domain and service.' },
    { mistake: 'Using the position in the list as the number.', fix: 'Changes when deleting. Assign a fixed number.' },
    { mistake: 'Double and text for amounts.', fix: 'Use whole cents.' },
  ],
  bestPractices: [
    'Develop from the inside out: domain first.',
    'One commit for each small step.',
    'Write a test for each rule.',
    'Describe starting and commands in a README.',
    'Extend it only when the basis works.',
  ],
  interview: [
    { level: 'beginner', question: 'Why is the application divided into layers?', answer: 'Each layer has one task: domain for data and rules, storage for persistence, service for processes, and operation for input and output. Changes usually affect only one, and the rules can be tested without a console and without a database.' },
    { level: 'beginner', question: 'What is the advantage of a repository interface?', answer: 'The service does not know where the data is stored. In memory for tests, later a file or a database. Only the implementation is exchanged, and the processes remain the same.' },
    { level: 'intermediate', question: 'What are the CRUD operations, and where do they occur in the project?', answer: 'Create, read, update and delete. In the project, these are adding, displaying and searching, renaming and deleting students. They are in the repository and are called by the service after checking.' },
    { level: 'intermediate', question: 'How do you deal with searching for a student that does not exist?', answer: 'The repository returns an `Optional`. The service decides: for an access by number, it throws a `NotFoundException` with the number. The operation catches it and shows the text. Returning `null` would lead to a `NullPointerException` elsewhere.' },
    { level: 'advanced', question: 'Where should the rule "each name only once" be, and is the check in the service sufficient?', answer: 'The rule concerns several objects, so it cannot be in a single student. In the service, it is checked with an understandable message. With several simultaneous users, this is not sufficient: two requests can check at the same time and both store. Only a unique index in the database guarantees it. The service must then translate its exception into the same message. In addition, the rule should be questioned: names are not unique among people. An e-mail address or a student number is better.' },
    { level: 'scenario', question: 'A tester finds: after deleting student 2, student 3 can no longer be found, but a new one gets number 3. What was done wrong?', answer: 'The number was probably derived from the position or size of the list, for example `students.size() + 1` or `list.get(id - 1)`. After deletion, the positions move. Solution: a fixed number from a counter that only increases, and access through a map. Numbers must never be reused, since old receipts and links refer to them. I correct the assignment, write a test with add, delete, add, search, and check stored data for duplicate numbers.' },
    { level: 'production', question: 'The console application has become popular and is to be used by 20 employees at the same time with a web interface. What can remain, and what do you plan?', answer: 'Domain and service remain if they have neither output nor static state. The operation becomes a REST interface, the storage a relational database with transactions and unique indexes. New topics: signing in and roles, for example who may delete and who may book payments; concurrent changes with a version number; logging who changed what, which is necessary for payments; data protection with deletion periods; backups with a tested restore. I import existing data with a checked script. I first bring a small part into use, searching and displaying, then changes. I use Spring Boot, as it provides much of this. Payments should be individual postings and not a changeable total.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Building it', task: 'Build the project in packages `domain`, `storage`, `service` and `console`.', expected: 'The domain imports none of the other packages.' },
    { level: 'intermediate', title: 'Extending', task: 'Add courses with a limit of participants and a list of open fees, sorted by amount.', expected: 'Each rule has a test.' },
    { level: 'advanced', title: 'File storage', task: 'Write a second repository that saves to a text file.', expected: 'After a restart, all data is there, and the service has not been changed.' },
  ],
  quiz: [
    { question: 'Which layer may use System.out?', options: ['Domain', 'Service', 'Repository', 'Operation (console)'], answer: 3, explanation: 'The others return values.' },
    { question: 'How should student numbers be assigned?', options: ['Size of the list plus one', 'Position in the list', 'With a counter that never goes back', 'At random from 1 to 10'], answer: 2, explanation: 'Otherwise numbers repeat after deletion.' },
    { question: 'Where does the rule "age 16 to 99" belong?', options: ['Only in the menu', 'In domain or service', 'In the README only', 'In the repository only'], answer: 1, explanation: 'So it applies regardless of the interface.' },
  ],
  diagrams: [],
};
