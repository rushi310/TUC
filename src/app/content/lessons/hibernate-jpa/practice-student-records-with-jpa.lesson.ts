import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'practice-student-records-with-jpa',
  title: 'Practice: Student Records with JPA',
  level: 'advanced',
  minutes: 30,
  summary: 'A complete small project: map `Student`, `Course` and enrolments with grades, then create, read, update and delete through the `EntityManager` with correct fetching and transactions.',

  definition: [
    'The practice maps three entities: `Student`, `Course` and `Enrollment` (a join entity with a grade), using Hibernate 7 and Jakarta Persistence 3.2.',
    'All operations go through a `StudentRecords` class that owns the `EntityManagerFactory` and opens one transaction per operation.',
  ],
  why: [
    'The exercise combines everything from this domain: mapping, relationships, cascading, JPQL, fetch plans, optimistic locking and transaction boundaries.',
  ],
  internals: [
    '`Enrollment` is a separate entity instead of `@ManyToMany` because the relationship has its own data: the grade and the enrolment date.',
    'A unique constraint on `(student_id, course_id)` makes double enrolment impossible even under concurrent requests.',
    'Reports use JPQL projections into records, so no entity graph is loaded for a list.',
  ],
  syntax: [
    {
      title: 'The persistence configuration',
      level: 'beginner',
      language: 'java',
      code: `var emf = new HibernatePersistenceConfiguration("records")
        .managedClasses(Student.class, Course.class, Enrollment.class)
        .jdbcUrl("jdbc:h2:mem:records").jdbcCredentials("sa", "")
        .schemaToolingAction(Action.CREATE_DROP)
        .showSql(true, true, false)
        .createEntityManagerFactory();`,
    },
    {
      title: 'Maven dependencies',
      level: 'intermediate',
      language: 'xml',
      code: `<dependency><groupId>org.hibernate.orm</groupId><artifactId>hibernate-core</artifactId><version>7.1.0.Final</version></dependency>
<dependency><groupId>com.h2database</groupId><artifactId>h2</artifactId><version>2.3.232</version><scope>test</scope></dependency>`,
    },
    {
      title: 'Transcript query',
      level: 'advanced',
      language: 'sql',
      code: `select c.code, c.title, e.grade from Enrollment e join e.course c where e.student.id = :id order by c.code`,
    },
  ],
  examples: [
    {
      title: 'Mapping the three entities',
      level: 'beginner',
      language: 'java',
      filename: 'Model.java',
      code: `import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity @Table(name = "students", uniqueConstraints = @UniqueConstraint(columnNames = "email"))
class Student {
    @Id @GeneratedValue private Long id;
    @Column(nullable = false, length = 100) private String name;
    @Column(nullable = false, length = 200) private String email;
    @Version private int version;
    @OneToMany(mappedBy = "student", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Enrollment> enrollments = new ArrayList<>();

    protected Student() { }
    Student(String name, String email) { this.name = name; this.email = email; }
    Enrollment enrol(Course course) {
        Enrollment e = new Enrollment(this, course);
        enrollments.add(e);
        return e;
    }
    Long getId() { return id; }
    void rename(String name) { this.name = name; }
}

@Entity @Table(name = "courses")
class Course {
    @Id @GeneratedValue private Long id;
    @Column(nullable = false, unique = true, length = 10) private String code;
    @Column(nullable = false) private String title;
    protected Course() { }
    Course(String code, String title) { this.code = code; this.title = title; }
}

@Entity @Table(name = "enrollments",
    uniqueConstraints = @UniqueConstraint(columnNames = {"student_id", "course_id"}))
class Enrollment {
    @Id @GeneratedValue private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) private Student student;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) private Course course;
    private LocalDate enrolledOn = LocalDate.now();
    private Integer grade;
    protected Enrollment() { }
    Enrollment(Student s, Course c) { this.student = s; this.course = c; }
    void grade(int value) {
        if (value < 1 || value > 6) throw new IllegalArgumentException("grade must be 1-6");
        this.grade = value;
    }
}`,
      output: `Hibernate: create table courses (id bigint not null, code varchar(10) not null unique, title varchar(255) not null, primary key (id))
Hibernate: create table enrollments (grade integer, enrolledOn date, course_id bigint not null, id bigint not null, student_id bigint not null, primary key (id), unique (student_id, course_id))
Hibernate: create table students (version integer not null, id bigint not null, email varchar(200) not null, name varchar(100) not null, primary key (id), unique (email))`,
      steps: [
        '`Enrollment` carries the grade, so it is an entity of its own rather than a hidden join table.',
        'The student owns its enrolments with `cascade = ALL` and `orphanRemoval`; courses live independently.',
        'Both to-one associations are explicitly lazy, and the unique constraints protect against duplicates.',
      ],
    },
    {
      title: 'CRUD through the EntityManager',
      level: 'intermediate',
      language: 'java',
      filename: 'StudentRecords.java',
      code: `import jakarta.persistence.*;
import java.util.List;

record StudentView(long id, String name, String email, long courses) { }

class StudentRecords implements AutoCloseable {
    private final EntityManagerFactory emf;
    StudentRecords(EntityManagerFactory emf) { this.emf = emf; }

    long create(String name, String email) {
        return emf.callInTransaction(em -> { Student s = new Student(name, email); em.persist(s); return s.getId(); });
    }
    void enrol(long studentId, String courseCode) {
        emf.runInTransaction(em -> {
            Student s = em.find(Student.class, studentId);
            Course c = em.createQuery("from Course where code = :code", Course.class)
                         .setParameter("code", courseCode).getSingleResult();
            s.enrol(c);
        });
    }
    List<StudentView> list() {
        return emf.callInTransaction(em -> em.createQuery("""
            select new StudentView(s.id, s.name, s.email, count(e))
            from Student s left join s.enrollments e
            group by s.id, s.name, s.email order by s.name""", StudentView.class).getResultList());
    }
    void rename(long id, String name) { emf.runInTransaction(em -> em.find(Student.class, id).rename(name)); }
    void delete(long id) { emf.runInTransaction(em -> em.remove(em.find(Student.class, id))); }
    public void close() { emf.close(); }
}
// create("Asha","asha@example.org"); create("Ben","ben@example.org"); enrol(1,"CS101"); enrol(1,"MA201"); list()`,
      output: `StudentView[id=1, name=Asha, email=asha@example.org, courses=2]
StudentView[id=2, name=Ben, email=ben@example.org, courses=0]`,
      steps: [
        'Each method is one transaction; no entity leaves `StudentRecords`.',
        '`enrol` adds to the collection only; cascading persists the new `Enrollment` at commit.',
        '`delete` removes the student and, through cascade and orphan removal, the enrolments, but never the courses.',
      ],
    },
    {
      title: 'Transcript, grading and a concurrent edit',
      level: 'advanced',
      language: 'java',
      filename: 'Transcript.java',
      code: `import jakarta.persistence.*;
import java.util.List;

record TranscriptLine(String code, String title, Integer grade) { }

class Transcript {
    static List<TranscriptLine> of(EntityManagerFactory emf, long studentId) {
        return emf.callInTransaction(em -> em.createQuery("""
            select new TranscriptLine(c.code, c.title, e.grade)
            from Enrollment e join e.course c
            where e.student.id = :id order by c.code""", TranscriptLine.class)
            .setParameter("id", studentId).getResultList());
    }

    static void grade(EntityManagerFactory emf, long studentId, String code, int grade) {
        emf.runInTransaction(em -> em.createQuery("""
            select e from Enrollment e join fetch e.course c
            where e.student.id = :id and c.code = :code""", Enrollment.class)
            .setParameter("id", studentId).setParameter("code", code)
            .getSingleResult().grade(grade));
    }
}
// grade(emf, 1, "CS101", 2); Transcript.of(emf, 1).forEach(System.out::println);
// then two clerks rename student 1 from stale copies`,
      output: `TranscriptLine[code=CS101, title=Programming I, grade=2]
TranscriptLine[code=MA201, title=Linear Algebra, grade=null]
second rename rejected: OptimisticLockException`,
      steps: [
        'The transcript is a projection; it runs one join query and loads no entities.',
        '`grade` validates the value in the entity, so an invalid grade never reaches the database.',
        'The `@Version` on `Student` turns the second stale rename into an `OptimisticLockException` instead of a lost update.',
      ],
    },
  ],
  lineByLine: [
    { code: '@ManyToMany private Set<Course> courses;', note: 'Fine without extra data, but a grade needs a join entity.' },
    { code: 'hibernate.hbm2ddl.auto=update (in production)', note: 'Schema changes go through reviewed migrations such as Flyway.' },
  ],
  realWorld: [
    'A school office keeps student data, courses per term and grades, and prints a transcript per student.',
  ],
  mistakes: [
    { mistake: 'Returning `Student` entities from `list()`.', fix: 'Lazy enrolments fail outside the transaction; return projections.' },
    { mistake: 'Cascading remove from `Enrollment` to `Course`.', fix: 'Deleting a student would delete shared courses.' },
    { mistake: 'Enrolling twice in a race.', fix: 'The unique constraint on `(student_id, course_id)` rejects the second insert; translate it to a clear error.' },
  ],
  bestPractices: [
    'Validate inputs in the service before touching the database and let constraints be the last line of defence.',
    'Use H2 in-memory for tests and PostgreSQL in production; keep schema changes in migration scripts, not `hbm2ddl` in production.',
    'Expose records (DTOs), never entities, from `StudentRecords`.',
  ],
  interview: [
    { level: 'beginner', question: 'Why is `Enrollment` modelled as an entity instead of a `@ManyToMany`?', answer: 'The relationship carries its own data, the grade and the enrolment date. `@ManyToMany` can only map a pure join table without extra columns.' },
    { level: 'beginner', question: 'Which side of Student–Enrollment owns the relationship and why?', answer: '`Enrollment`, because its table has the `student_id` foreign key. `Student.enrollments` uses `mappedBy = "student"` and only mirrors it.' },
    { level: 'intermediate', question: 'Why does the student cascade to enrolments but not to courses?', answer: 'Enrolments are part of the student\'s lifecycle and make no sense without them; courses are shared reference data that must survive when a student is deleted.' },
    { level: 'intermediate', question: 'How does the design prevent a student from enrolling twice in the same course?', answer: 'The service checks first, and a unique constraint on `(student_id, course_id)` guarantees it at the database level even when two requests arrive at the same moment.' },
    { level: 'advanced', question: 'Why are lists and transcripts returned as records instead of entities?', answer: 'Projections load only the needed columns in one query, cannot trigger lazy loading later, and keep the persistence model out of the callers\' code.' },
    { level: 'scenario', question: 'The office wants to delete a course that has graded enrolments. How should the system behave?', answer: 'Graded history must not disappear. I reject the delete with a clear message while enrolments exist, or mark the course inactive instead; the foreign key without cascade enforces this.' },
    { level: 'production', question: 'How would you take this practice project to production?', answer: 'Replace H2 with PostgreSQL, manage the schema with Flyway migrations, set `hbm2ddl` to validate or none, add a connection pool and statistics, run integration tests against the real database with Testcontainers, and wrap the operations in a service layer with Spring transactions.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build the model', task: 'Implement the three entities and create the schema in H2.', expected: 'The generated DDL contains both unique constraints.' },
    { level: 'intermediate', title: 'CRUD and enrolment', task: 'Implement create, enrol, list, rename and delete with one transaction each.', expected: 'Deleting a student removes enrolments but keeps courses.' },
    { level: 'advanced', title: 'Transcript and grade average', task: 'Add a query that returns the average grade per student as a record.', expected: 'Students without grades show `null`, not zero.' },
  ],
  quiz: [
    { question: 'Why is `Enrollment` its own entity?', options: ['ManyToMany is deprecated', 'It stores a grade and a date', 'For faster queries'], answer: 1, explanation: 'Relationship data needs a join entity.' },
    { question: 'What happens to courses when a student is deleted?', options: ['They remain', 'They are deleted', 'The delete fails'], answer: 0, explanation: 'The cascade stops at enrolments.' },
    { question: 'What stops a lost update on a student\'s name?', options: ['The unique constraint', 'The @Version field', 'Lazy loading'], answer: 1, explanation: 'A stale version makes the update fail.' },
  ],
  diagrams: [],
};
