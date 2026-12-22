import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'many-to-many',
  title: 'Many-to-Many',
  level: 'intermediate',
  minutes: 20,
  summary: 'Students and courses: the connecting table, the correct choice of collection, and why a separate entity for the connection is usually better.',

  definition: [
    'With `@ManyToMany`, any number of records on both sides belong together. The database needs a connecting table for this.',
    'A join entity is a class of its own for this table. It can contain further columns, such as date or grade.',
  ],
  why: [
    'Tags for articles, roles for users, courses for students: such relationships are frequent, and almost always, sooner or later, additional information is needed for the connection.',
  ],
  internals: [
    '`@JoinTable` is on the owning side and names the table and both foreign keys.',
    'With `List`, Hibernate deletes all connections when one is removed and inserts the remaining ones again. With `Set`, it only deletes the one row.',
    '`CascadeType.REMOVE` on a many-to-many relationship would delete objects that others still use.',
    'The primary key of the connecting table should consist of both foreign keys.',
  ],
  syntax: [
    {
      title: 'Simple',
      level: 'beginner',
      language: 'java',
      code: `@ManyToMany
@JoinTable(name = "article_tags",
    joinColumns = @JoinColumn(name = "article_id"),
    inverseJoinColumns = @JoinColumn(name = "tag_id"))
private Set<Tag> tags = new HashSet<>();`,
    },
    {
      title: 'Opposite direction',
      level: 'intermediate',
      language: 'java',
      code: `@ManyToMany(mappedBy = "tags")
private Set<Article> articles = new HashSet<>();`,
    },
    {
      title: 'Key of a join entity',
      level: 'advanced',
      language: 'java',
      code: `@Embeddable
public record EnrollmentId(Long studentId, Long courseId) { }`,
    },
  ],
  examples: [
    {
      title: 'Articles and tags',
      level: 'beginner',
      language: 'java',
      filename: 'ArticleTags.java',
      code: `import jakarta.persistence.*;
import java.util.*;

@Entity class Tag {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(unique = true, nullable = false, updatable = false) private String name;
    protected Tag() { }
    Tag(String name) { this.name = name; }
    String getName() { return name; }
    @Override public boolean equals(Object o) { return o instanceof Tag t && name.equals(t.getName()); }
    @Override public int hashCode() { return name.hashCode(); }
}
@Entity class Article {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String title;
    @ManyToMany(cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @JoinTable(name = "article_tags", joinColumns = @JoinColumn(name = "article_id"), inverseJoinColumns = @JoinColumn(name = "tag_id"))
    private Set<Tag> tags = new HashSet<>();
    protected Article() { }
    Article(String title) { this.title = title; }
    void tag(Tag tag) { tags.add(tag); }
    void untag(Tag tag) { tags.remove(tag); }
}
// article.tag(java); article.tag(jpa); em.persist(article); ... later: article.untag(jpa);`,
      output: `Hibernate: insert into Article (title) values (?)
Hibernate: insert into Tag (name) values (?)
Hibernate: insert into Tag (name) values (?)
Hibernate: insert into article_tags (article_id,tag_id) values (?,?)
Hibernate: insert into article_tags (article_id,tag_id) values (?,?)
Hibernate: delete from article_tags where article_id=? and tag_id=?`,
      steps: [
        'The relationship is only represented in the table `article_tags`. Neither `Article` nor `Tag` receives a foreign key.',
        '`equals` uses the unique, unchangeable name. This makes the set work before saving as well.',
        'When removing, exactly one row is deleted from the connecting table. The tag itself is kept.',
      ],
    },
    {
      title: 'List versus Set',
      level: 'intermediate',
      language: 'java',
      filename: 'BagVersusSet.java',
      code: `import java.util.*;

public class BagVersusSet {
    static List<String> removeFromBag(long owner, List<Integer> ids, int removed) {
        List<String> sql = new ArrayList<>();
        sql.add("DELETE FROM article_tags WHERE article_id = " + owner);
        ids.stream().filter(id -> id != removed).forEach(id -> sql.add("INSERT (" + owner + ", " + id + ")"));
        return sql;
    }
    static List<String> removeFromSet(long owner, int removed) {
        return List.of("DELETE FROM article_tags WHERE article_id = " + owner + " AND tag_id = " + removed);
    }

    public static void main(String[] args) {
        List<Integer> tags = List.of(1, 2, 3, 4);
        System.out.println("List: " + removeFromBag(7, tags, 3));
        System.out.println("Set:  " + removeFromSet(7, 3));
        List<Integer> many = java.util.stream.IntStream.rangeClosed(1, 500).boxed().toList();
        System.out.println("with 500 tags: " + removeFromBag(7, many, 3).size() + " versus " + removeFromSet(7, 3).size() + " commands");
    }
}`,
      output: `List: [DELETE FROM article_tags WHERE article_id = 7, INSERT (7, 1), INSERT (7, 2), INSERT (7, 4)]
Set:  [DELETE FROM article_tags WHERE article_id = 7 AND tag_id = 3]
with 500 tags: 500 versus 1 commands`,
      runnable: true,
      steps: [
        'The example imitates the behaviour of Hibernate for a `List` without an order column.',
        'A list may contain duplicates, therefore the single row is not uniquely identifiable for Hibernate.',
        'The simple change from `List` to `Set` removes the problem.',
      ],
    },
    {
      title: 'Enrolment as an entity of its own',
      level: 'advanced',
      language: 'java',
      filename: 'Enrollment.java',
      code: `import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Embeddable record EnrollmentId(Long studentId, Long courseId) { }

@Entity @Table(name = "enrollments")
class Enrollment {
    @EmbeddedId private EnrollmentId id;

    @ManyToOne(fetch = FetchType.LAZY) @MapsId("studentId") @JoinColumn(name = "student_id")
    private Student student;
    @ManyToOne(fetch = FetchType.LAZY) @MapsId("courseId") @JoinColumn(name = "course_id")
    private Course course;

    @Column(name = "enrolled_on", nullable = false) private LocalDate enrolledOn;
    @Column(precision = 3, scale = 1) private BigDecimal grade;

    protected Enrollment() { }
    Enrollment(Student student, Course course, LocalDate enrolledOn) {
        this.id = new EnrollmentId(student.getId(), course.getId());
        this.student = student;
        this.course = course;
        this.enrolledOn = enrolledOn;
    }
    void grade(BigDecimal value) {
        if (value.compareTo(BigDecimal.ONE) < 0 || value.compareTo(BigDecimal.TEN) > 0) throw new IllegalArgumentException("grade must be 1 to 10");
        grade = value;
    }
}
// em.persist(new Enrollment(asha, javaCourse, LocalDate.of(2026, 3, 1)));`,
      output: `create table enrollments (course_id bigint not null, student_id bigint not null, enrolled_on date not null, grade numeric(3,1), primary key (course_id, student_id))`,
      steps: [
        'Out of one many-to-many, two many-to-one relationships have arisen.',
        'The combined primary key prevents a double enrolment for the same course.',
        'The date and the grade have a place and rules, which would not be possible with `@ManyToMany`.',
        '`student` and `course` must already be saved, because their ids are used in the key.',
      ],
    },
  ],
  lineByLine: [
    { code: '@ManyToMany(cascade = CascadeType.ALL)', note: 'Deletes the tags along with the article, even if other articles use them, or fails at the foreign key.' },
  ],
  realWorld: [
    'An enrolment has a date, a status and a grade. Out of a pure connection grows a term of the domain.',
  ],
  mistakes: [
    { mistake: 'Adding an additional column to the connecting table of a `@ManyToMany`.', fix: 'Hibernate cannot see it; convert to a join entity.' },
    { mistake: 'Maintaining the relationship only on the `mappedBy` side.', fix: 'No row arises in the connecting table.' },
  ],
  bestPractices: [
    'Always use `Set` for `@ManyToMany`.',
    'Choose a join entity as soon as the connection has a property or a name in the domain.',
    'Cascade only `PERSIST` and `MERGE`, if at all.',
  ],
  interview: [
    { level: 'beginner', question: 'How is a many-to-many relationship stored in the database?', answer: 'With a connecting table that contains a foreign key to each side. Together, they form the primary key.' },
    { level: 'beginner', question: 'Where does `@JoinTable` belong?', answer: 'On the owning side. The other side refers to it with `mappedBy`.' },
    { level: 'intermediate', question: 'Why `Set` instead of `List` with `@ManyToMany`?', answer: 'With a list, Hibernate deletes all rows of the connecting table when removing one and inserts the rest again. A set allows deleting exactly one row.' },
    { level: 'intermediate', question: 'When do you replace `@ManyToMany` with a join entity?', answer: 'As soon as the connection has its own data such as a date, role or order, if it needs a history, or if it is a term in the domain. Afterwards, there are two `@ManyToOne` relationships.' },
    { level: 'advanced', question: 'Which key would you choose for a join entity?', answer: 'Either the combined key with `@EmbeddedId` and `@MapsId`, or an own id with a unique constraint over both foreign keys. The latter is simpler if other tables refer to it or if an enrolment may take place several times.' },
    { level: 'scenario', question: 'Deleting a role also removed other roles\' users. How could that happen?', answer: '`CascadeType.REMOVE` or `ALL` was on the relationship, so deletion passed to the users. I remove the cascade, first detach the connections, and check with a test that only the connecting rows disappear.' },
    { level: 'production', question: 'Two requests add the same tag to the same article at the same time, and one fails with a duplicate key. How do you handle it?', answer: 'The database has prevented a double connection, so the goal is achieved. I catch the violation specifically, reload the state and report success, or use `INSERT ... ON CONFLICT DO NOTHING`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Users and roles', task: 'Map the relationship with `Set`, helper methods and without `REMOVE`.', expected: 'Deleting a role only removes connections; the users are kept.' },
    { level: 'intermediate', title: 'Converting', task: 'Turn a `@ManyToMany` between book and author into a join entity with the order of the authors.', expected: 'The data is migrated, and the order is right after reloading.' },
    { level: 'advanced', title: 'Reading SQL', task: 'Remove one of five tags, once with `List` and once with `Set`.', expected: 'The log shows five commands versus one.' },
  ],
  quiz: [
    { question: 'How many tables does a many-to-many relationship need?', options: ['Two', 'Three', 'Four'], answer: 1, explanation: 'The two tables and the connecting table.' },
    { question: 'Which collection type is recommended?', options: ['List', 'Array', 'Set'], answer: 2, explanation: 'Single connections can then be removed specifically.' },
    { question: 'What is the right choice if the connection has a date?', options: ['An entity of its own', 'An additional column in @JoinTable', 'Two lists'], answer: 0, explanation: 'Only an entity can have further fields.' },
  ],
  diagrams: [],
};
