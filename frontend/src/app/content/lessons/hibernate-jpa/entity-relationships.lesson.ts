import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'entity-relationships',
  title: 'Entity Relationships',
  level: 'intermediate',
  minutes: 20,
  summary: 'Mapping associations between entities: cardinality, direction, the owning side with the foreign key, and what `mappedBy` really means.',

  definition: [
    'A relationship has a cardinality: one-to-one, one-to-many, many-to-one or many-to-many.',
    'It can be unidirectional (only one class knows the other) or bidirectional.',
    'The owning side is the one that determines the foreign key. The other is the inverse side and is marked with `mappedBy`.',
  ],
  why: [
    'In the database, there is only one foreign key, but in Java possibly two references. JPA needs to know which one counts.',
  ],
  internals: [
    'Hibernate only writes the foreign key based on the owning side. Changes only on the inverse side are ignored.',
    'The side with the foreign key column in the table is the owning one. With `@ManyToOne`, this is always the "many" side.',
    '`@JoinColumn` names the foreign key column, `@JoinTable` the connecting table.',
    '`mappedBy` contains the name of the Java field on the other side, not the name of a column.',
  ],
  syntax: [
    {
      title: 'Only one direction',
      level: 'beginner',
      language: 'java',
      code: `@Entity class Book {
    @Id @GeneratedValue private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id")
    private Author author;
}`,
    },
    {
      title: 'Both directions',
      level: 'intermediate',
      language: 'java',
      code: `@Entity class Author {
    @Id @GeneratedValue private Long id;
    @OneToMany(mappedBy = "author")          // name of the field in Book
    private List<Book> books = new ArrayList<>();
}`,
    },
    {
      title: 'Overview',
      level: 'advanced',
      language: 'text',
      code: `Relationship          Foreign key is located in     Owning side
@ManyToOne            table of the "many" side      the field with @ManyToOne
@OneToMany(mappedBy)  table of the "many" side      the other side
@OneToOne             one of the two tables         the side without mappedBy
@ManyToMany           connecting table              the side with @JoinTable`,
    },
  ],
  examples: [
    {
      title: 'Author and books',
      level: 'beginner',
      language: 'java',
      filename: 'Library.java',
      code: `import jakarta.persistence.*;
import java.util.*;

@Entity class Author {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String name;
    @OneToMany(mappedBy = "author")
    private List<Book> books = new ArrayList<>();
    protected Author() { }
    Author(String name) { this.name = name; }
    void addBook(Book book) { books.add(book); book.setAuthor(this); }
    List<Book> getBooks() { return Collections.unmodifiableList(books); }
}
@Entity class Book {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String title;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id")
    private Author author;
    protected Book() { }
    Book(String title) { this.title = title; }
    void setAuthor(Author author) { this.author = author; }
}
class Library {
    static void save(EntityManager em) {
        Author author = new Author("Kathy Sierra");
        Book book = new Book("Head First Java");
        author.addBook(book);
        em.persist(author);
        em.persist(book);
    }
}`,
      output: `Hibernate: insert into Author (name) values (?)
Hibernate: insert into Book (author_id,title) values (?,?)`,
      steps: [
        'The foreign key `author_id` is in the table `Book`. `Book.author` is therefore the owning side.',
        '`addBook` sets both directions, so that the objects in memory are consistent.',
        'The list is only handed out as unmodifiable, so that nobody bypasses the helper method.',
      ],
    },
    {
      title: 'Only the owning side counts',
      level: 'intermediate',
      language: 'java',
      filename: 'OwningSide.java',
      code: `import java.util.*;

public class OwningSide {
    static class Author { final long id; final List<Book> books = new ArrayList<>(); Author(long id) { this.id = id; } }
    static class Book { final String title; Author author; Book(String title) { this.title = title; } }

    /** Like Hibernate: the foreign key is read only from the owning side. */
    static String insert(Book book) {
        return "INSERT INTO book (title, author_id) VALUES ('" + book.title + "', " + (book.author == null ? "NULL" : book.author.id) + ")";
    }

    public static void main(String[] args) {
        Author author = new Author(1);
        Book onlyInverse = new Book("A");
        author.books.add(onlyInverse);
        Book onlyOwning = new Book("B");
        onlyOwning.author = author;
        Book both = new Book("C");
        author.books.add(both);
        both.author = author;

        for (Book b : List.of(onlyInverse, onlyOwning, both)) System.out.println(insert(b));
        System.out.println("list in memory: " + author.books.stream().map(b -> b.title).toList());
    }
}`,
      output: `INSERT INTO book (title, author_id) VALUES ('A', NULL)
INSERT INTO book (title, author_id) VALUES ('B', 1)
INSERT INTO book (title, author_id) VALUES ('C', 1)
list in memory: [A, C]`,
      runnable: true,
      steps: [
        'Book A is in the list of the author, but the foreign key remains empty. This is the most frequent error with relationships.',
        'Book B is stored correctly, but is missing in the list in memory until it is reloaded.',
        'Only book C is right in both places.',
        'The text joining is only for display; Hibernate uses parameters.',
      ],
    },
    {
      title: 'The surprising connecting table',
      level: 'advanced',
      language: 'java',
      filename: 'UnidirectionalOneToMany.java',
      code: `import jakarta.persistence.*;
import java.util.*;

@Entity class Playlist {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String name;

    @OneToMany(cascade = CascadeType.PERSIST)               // variant 1: no further information
    private List<Song> songs = new ArrayList<>();

    // Variant 2: @OneToMany(cascade = CascadeType.PERSIST) @JoinColumn(name = "playlist_id", nullable = false)
    // Variant 3: @OneToMany(mappedBy = "playlist", cascade = CascadeType.PERSIST) and @ManyToOne in Song

    protected Playlist() { }
    Playlist(String name) { this.name = name; }
    void add(Song song) { songs.add(song); }
}
@Entity class Song {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String title;
    protected Song() { }
    Song(String title) { this.title = title; }
}`,
      output: `Variant 1: insert Playlist, insert Song, insert Playlist_Song (playlist_id, songs_id)
Variant 2: insert Playlist, insert Song (with playlist_id), update Song set playlist_id
Variant 3: insert Playlist, insert Song (with playlist_id)`,
      steps: [
        'Without `mappedBy` and `@JoinColumn`, Hibernate creates a third table.',
        'In variant 2, an additional `UPDATE` is issued, because `Playlist` controls the relationship but the column is in `Song`.',
        'Variant 3 needs the fewest commands and is the recommended form.',
      ],
    },
  ],
  lineByLine: [
    { code: '@OneToMany(mappedBy = "author_id")', note: 'Wrong: `mappedBy` expects the name of the Java field, here `author`. Hibernate reports the error when starting.' },
  ],
  realWorld: [
    'In most domains, `@ManyToOne` is the most frequent relationship. Often, it is sufficient without an opposite direction.',
  ],
  mistakes: [
    { mistake: 'Only adding to the list of the inverse side.', fix: 'The foreign key remains `NULL`; set the owning side.' },
    { mistake: 'Outputting both sides in `toString()` or JSON.', fix: 'This creates an endless recursion; exclude one side or use DTOs.' },
    { mistake: 'Making every relationship bidirectional as a precaution.', fix: 'More maintenance and the risk of loading a lot; a query is often simpler.' },
  ],
  bestPractices: [
    'Start with a unidirectional `@ManyToOne` and add the opposite direction only if you really need it.',
    'With a bidirectional relationship, maintain both sides through one helper method.',
    'Name the foreign key column explicitly and create an index for it. PostgreSQL does not do this itself.',
  ],
  interview: [
    { level: 'beginner', question: 'Which cardinalities does JPA know?', answer: 'Four: `@OneToOne`, `@OneToMany`, `@ManyToOne` and `@ManyToMany`, each of which can be unidirectional or bidirectional.' },
    { level: 'beginner', question: 'What is the owning side?', answer: 'The side whose state determines the foreign key. It has the `@JoinColumn` or `@JoinTable`; the other side refers to it with `mappedBy`.' },
    { level: 'intermediate', question: 'What does `mappedBy` do?', answer: 'It states that this relationship is already described by the named field on the other side. There is therefore no second foreign key and no additional table.' },
    { level: 'intermediate', question: 'What happens if you only change the inverse side?', answer: 'In memory, the object is in the list, but Hibernate writes no foreign key. After reloading, the relationship is missing.' },
    { level: 'advanced', question: 'Why is `@ManyToOne` without an opposite direction often the best choice?', answer: 'It matches the foreign key exactly, needs no maintenance of two sides and does not tempt anyone to load large collections. The "many" side can be read with a paged query.' },
    { level: 'scenario', question: 'A REST endpoint returns an author and ends with a StackOverflowError. What is the reason and the solution?', answer: 'The JSON library follows author → books → author without end. I return a DTO that contains exactly the desired fields. `@JsonIgnore` hides the problem but ties the entity to the interface.' },
    { level: 'production', question: 'Deleting a department takes minutes in a table with ten million employees. What do you check?', answer: 'Whether the foreign key column has an index. Without one, the database searches the whole table for dependent rows with every deletion. I create it with `CREATE INDEX CONCURRENTLY`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Modelling', task: 'Map `Department` and `Employee`, first unidirectionally, then bidirectionally.', expected: 'In both cases, the table has only one foreign key and there is no third table.' },
    { level: 'intermediate', title: 'Showing the error', task: 'Write a test that only sets the inverse side and then reloads.', expected: 'The test shows the missing relationship; after adding the helper method, it is green.' },
    { level: 'advanced', title: 'Evaluating', task: 'Decide for five relationships from a shop which side owns the foreign key and whether an opposite direction is needed.', expected: 'Every decision has a reason based on a concrete query.' },
  ],
  quiz: [
    { question: 'On which side is the foreign key with `@ManyToOne`?', options: ['In the table of the "many" side', 'In the table of the "one" side', 'In both'], answer: 0, explanation: 'Each book refers to its one author.' },
    { question: 'What belongs in `mappedBy`?', options: ['The column name', 'The name of the field on the owning side', 'The table name'], answer: 1, explanation: 'Hibernate looks up the field in the other class.' },
    { question: 'What arises with `@OneToMany` without `mappedBy` and without `@JoinColumn`?', options: ['An error', 'No relationship', 'An additional connecting table'], answer: 2, explanation: 'Hibernate then cannot know of any foreign key in the target table.' },
  ],
  diagrams: [],
};
