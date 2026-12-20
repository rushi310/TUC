import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'orm-fundamentals',
  title: 'ORM Fundamentals',
  level: 'intermediate',
  minutes: 20,
  summary: 'Why objects and tables do not fit together easily, what an object-relational mapper takes off your hands, and how JPA and Hibernate relate to each other.',

  definition: [
    'ORM stands for object-relational mapping: a library translates between objects in memory and rows in tables.',
    'JPA (Jakarta Persistence) is the specification with annotations and interfaces. Hibernate ORM is its most common implementation.',
  ],
  why: [
    'With pure JDBC, you write the same translation for every class. And you have to work out yourself which fields have changed.',
    'An ORM does not replace SQL knowledge. It writes the simple 80 percent, and you must be able to judge the rest.',
  ],
  internals: [
    'The "impedance mismatch" has several parts: granularity (one class or several columns), inheritance (tables have none), identity (`==`, `equals` or primary key), associations (references or foreign keys) and navigation (step by step or with a join).',
    'The packages are called `jakarta.persistence` since Jakarta EE 9. Older code uses `javax.persistence`; the two do not mix.',
    'Hibernate 6 and 7 implement Jakarta Persistence 3.1 and 3.2 respectively.',
    'An entity is managed in a persistence context. Hibernate compares the state at commit and creates the necessary commands.',
  ],
  syntax: [
    {
      title: 'The same with JDBC',
      level: 'beginner',
      language: 'java',
      code: `try (var s = c.prepareStatement("SELECT id, name FROM students WHERE id = ?")) {
    s.setLong(1, 7);
    try (var r = s.executeQuery()) { return r.next() ? new Student(r.getLong(1), r.getString(2)) : null; }
}`,
    },
    {
      title: 'With JPA',
      level: 'intermediate',
      language: 'java',
      code: `Student student = entityManager.find(Student.class, 7L);
student.setName("Asha Patil");      // the UPDATE is created automatically at commit`,
    },
    {
      title: 'Dependencies',
      level: 'advanced',
      language: 'xml',
      code: `<dependency>
  <groupId>org.hibernate.orm</groupId>
  <artifactId>hibernate-core</artifactId>
  <version>7.1.0.Final</version>
</dependency>`,
    },
  ],
  examples: [
    {
      title: 'The differences between object and row',
      level: 'beginner',
      language: 'java',
      filename: 'Mismatch.java',
      code: `import java.util.*;

public class Mismatch {
    record Address(String street, String city) { }
    record Course(String title) { }
    record Student(long id, String name, Address address, List<Course> courses) { }

    public static void main(String[] args) {
        Student asha = new Student(1, "Asha", new Address("MG Road 1", "Pune"), List.of(new Course("Java"), new Course("SQL")));

        // One object becomes rows in three tables.
        System.out.println("students: " + List.of(asha.id(), asha.name(), asha.address().street(), asha.address().city()));
        for (int i = 0; i < asha.courses().size(); i++) {
            System.out.println("courses:  " + List.of(10 + i, asha.courses().get(i).title()));
            System.out.println("student_courses: " + List.of(asha.id(), 10 + i));
        }
        Object rowA = new Object(), rowB = new Object();
        System.out.println("same primary key, same object? " + (rowA == rowB));
    }
}`,
      output: `students: [1, Asha, MG Road 1, Pune]
courses:  [10, Java]
student_courses: [1, 10]
courses:  [11, SQL]
student_courses: [1, 11]
same primary key, same object? false`,
      runnable: true,
      steps: [
        'The address is an object of its own, but only two columns in the table: the difference in granularity.',
        'A list of courses needs a connecting table.',
        'If you read the same row twice with JDBC, two objects are created. A persistence context prevents this.',
      ],
    },
    {
      title: 'A tiny ORM with reflection',
      level: 'intermediate',
      language: 'java',
      filename: 'TinyOrm.java',
      code: `import java.lang.annotation.*;
import java.lang.reflect.*;
import java.util.*;

public class TinyOrm {
    @Retention(RetentionPolicy.RUNTIME) @interface Table { String value(); }
    @Retention(RetentionPolicy.RUNTIME) @interface Id { }
    @Retention(RetentionPolicy.RUNTIME) @interface Column { String value(); }

    @Table("students")
    static class Student {
        @Id @Column("id") Long id;
        @Column("full_name") String name;
        Student() { }
        Student(Long id, String name) { this.id = id; this.name = name; }
    }

    static String insertSql(Class<?> type) {
        List<String> columns = Arrays.stream(type.getDeclaredFields()).filter(f -> f.isAnnotationPresent(Column.class))
            .map(f -> f.getAnnotation(Column.class).value()).toList();
        return "INSERT INTO " + type.getAnnotation(Table.class).value() + " (" + String.join(", ", columns) + ") VALUES ("
            + String.join(", ", Collections.nCopies(columns.size(), "?")) + ")";
    }
    static <T> T fromRow(Class<T> type, Map<String, Object> row) throws ReflectiveOperationException {
        Constructor<T> constructor = type.getDeclaredConstructor();
        T entity = constructor.newInstance();
        for (Field field : type.getDeclaredFields()) {
            if (field.isAnnotationPresent(Column.class)) field.set(entity, row.get(field.getAnnotation(Column.class).value()));
        }
        return entity;
    }

    public static void main(String[] args) throws Exception {
        System.out.println(insertSql(Student.class));
        Student s = fromRow(Student.class, Map.of("id", 7L, "full_name", "Asha Patil"));
        System.out.println(s.id + " " + s.name);
    }
}`,
      output: `INSERT INTO students (id, full_name) VALUES (?, ?)
7 Asha Patil`,
      runnable: true,
      steps: [
        'Annotations describe the mapping, and reflection reads it at runtime.',
        'An empty constructor is needed to create the object. JPA has the same requirement.',
        'Hibernate adds relationships, caching, change detection and the dialects of the databases.',
      ],
    },
    {
      title: 'First complete program',
      level: 'advanced',
      language: 'java',
      filename: 'FirstHibernate.java',
      code: `import jakarta.persistence.*;
import org.hibernate.jpa.HibernatePersistenceConfiguration;

public class FirstHibernate {
    @Entity(name = "Student") @Table(name = "students")
    public static class Student {
        @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
        @Column(nullable = false) private String name;
        protected Student() { }
        public Student(String name) { this.name = name; }
        public Long getId() { return id; }
        public String getName() { return name; }
        public void rename(String newName) { this.name = newName; }
    }

    public static void main(String[] args) {
        try (EntityManagerFactory factory = new HibernatePersistenceConfiguration("school")
                .managedClass(Student.class)
                .jdbcUrl("jdbc:postgresql://localhost:5432/school")
                .jdbcCredentials("school", System.getenv("DB_PASSWORD"))
                .showSql(true, false, false)
                .createEntityManagerFactory()) {
            Long id = factory.callInTransaction(em -> {
                Student asha = new Student("Asha");
                em.persist(asha);
                return asha.getId();
            });
            factory.runInTransaction(em -> em.find(Student.class, id).rename("Asha Patil"));
            System.out.println(factory.<String>callInTransaction(em -> em.find(Student.class, id).getName()));
        }
    }
}`,
      output: `Hibernate: insert into students (name) values (?)
Hibernate: select s1_0.id,s1_0.name from students s1_0 where s1_0.id=?
Hibernate: update students set name=? where id=?
Hibernate: select s1_0.id,s1_0.name from students s1_0 where s1_0.id=?
Asha Patil`,
      steps: [
        '`HibernatePersistenceConfiguration` comes from Hibernate 7. Before that, the configuration is in the file `META-INF/persistence.xml`.',
        'No line contains SQL. Hibernate derives the commands from the annotations.',
        'The `UPDATE` is created because `rename` has changed a managed object. No save call is needed.',
        '`runInTransaction` and `callInTransaction` belong to Jakarta Persistence 3.2 and take over commit and rollback.',
      ],
    },
  ],
  lineByLine: [
    { code: 'import javax.persistence.Entity;', note: 'The old package before Jakarta EE 9. With Hibernate 6 and later, such a class is not recognised as an entity.' },
  ],
  realWorld: [
    'In Spring Boot, `spring-boot-starter-data-jpa` brings in Hibernate, HikariCP and the transaction control together.',
  ],
  mistakes: [
    { mistake: 'Using an ORM to avoid learning SQL.', fix: 'Without SQL knowledge, slow queries go unnoticed until production.' },
    { mistake: 'Loading and changing 100,000 objects one by one.', fix: 'Use a bulk `UPDATE` or SQL.' },
  ],
  bestPractices: [
    'Use the JPA annotations, and Hibernate extensions only where they have a clear benefit.',
    'Look at the generated SQL during development.',
    'For mass changes and complex reports, SQL directly is often the better choice.',
  ],
  interview: [
    { level: 'beginner', question: 'What does ORM mean?', answer: 'Object-relational mapping: the translation between objects and database tables by a library, controlled by a description of the mapping.' },
    { level: 'beginner', question: 'What is the difference between JPA and Hibernate?', answer: 'JPA is a specification with interfaces and annotations, Hibernate an implementation of it with additional functions. EclipseLink is another implementation.' },
    { level: 'intermediate', question: 'What does the object-relational impedance mismatch describe?', answer: 'The conceptual differences between objects and tables: inheritance, identity, granularity, direction of associations, and navigation through objects compared with joins.' },
    { level: 'intermediate', question: 'What does an ORM do that a simple row mapper does not?', answer: 'It tracks changes, ensures one object per row and unit of work, orders the commands, loads relationships on demand and takes the dialect of the database into account.' },
    { level: 'advanced', question: 'When do you prefer JDBC or jOOQ to an ORM?', answer: 'For reports with many joins, bulk processing, use of special database functions, and when full control over every command is important. Both can be combined in one application.' },
    { level: 'scenario', question: 'After an upgrade to Spring Boot 3, "Not a managed type" appears for all entities. What is the cause?', answer: 'The classes still import `javax.persistence`. I change the imports to `jakarta.persistence` and check that all libraries support Jakarta as well.' },
    { level: 'production', question: 'A team wants to remove Hibernate "because it is slow". How do you examine this?', answer: 'I measure which queries are slow and how many are run per request. Usually N+1, EAGER relationships or missing indexes are the reason, and this can be corrected specifically. Only then do I decide on SQL for individual places.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Comparing', task: 'Implement reading and changing a student once with JDBC and once with JPA.', expected: 'You can state which lines disappear and which SQL commands are run in both cases.' },
    { level: 'intermediate', title: 'Extending TinyOrm', task: 'Add `updateSql`, which uses the `@Id` field in the `WHERE`.', expected: 'For `Student`, the result is `UPDATE students SET full_name = ? WHERE id = ?`.' },
    { level: 'advanced', title: 'Reading SQL', task: 'Switch on the SQL log and perform insert, change and delete.', expected: 'You can assign every command to a line of code.' },
  ],
  quiz: [
    { question: 'What is JPA?', options: ['A database', 'A specification', 'An implementation by Hibernate'], answer: 1, explanation: 'Hibernate implements the specification.' },
    { question: 'What creates the `UPDATE` in the third example?', options: ['A call to save', 'A trigger', 'The change to a managed object'], answer: 2, explanation: 'Hibernate recognises the change at commit.' },
    { question: 'Which package do current versions use?', options: ['jakarta.persistence', 'javax.persistence', 'java.sql.persistence'], answer: 0, explanation: 'The renaming took place with Jakarta EE 9.' },
  ],
  diagrams: [],
};
