import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'hql',
  title: 'HQL',
  level: 'advanced',
  minutes: 15,
  summary: 'The query language of Hibernate: what it offers beyond JPQL, such as window functions, set operations and inserts, and when it is worth the commitment.',

  definition: [
    'HQL is the query language of Hibernate. Every JPQL query is also a valid HQL query, but not the other way round.',
    'The extensions were greatly expanded with Hibernate 6: window functions, common table expressions, `limit`, set operations and more functions.',
  ],
  why: [
    'Many reports that previously required native SQL can be expressed with entities and thus remain independent of the dialect.',
  ],
  internals: [
    'HQL is processed by the same parser (SQM) as Criteria queries and translated into SQL for the dialect.',
    'The `select` clause may be omitted: `from Book`.',
    '`sql(\'...\', args)` inserts a piece of native SQL; `function(\'name\', args)` calls a database function.',
    'The access is through `Session`, which every Hibernate `EntityManager` can deliver with `unwrap(Session.class)`.',
  ],
  syntax: [
    {
      title: 'Short form',
      level: 'beginner',
      language: 'java',
      code: `List<Book> books = session.createSelectionQuery("from Book where price < :max", Book.class)
    .setParameter("max", max).getResultList();`,
    },
    {
      title: 'Limit in the query',
      level: 'intermediate',
      language: 'sql',
      code: `from Book b order by b.price desc limit 10`,
    },
    {
      title: 'Window function',
      level: 'advanced',
      language: 'sql',
      code: `select b.title, b.genre, rank() over (partition by b.genre order by b.price desc) from Book b`,
    },
  ],
  examples: [
    {
      title: 'Extensions in everyday use',
      level: 'beginner',
      language: 'java',
      filename: 'HqlBasics.java',
      code: `import org.hibernate.Session;
import java.util.*;

class HqlBasics {
    record Titled(String title, int length) { }

    static void run(Session session) {
        System.out.println(session.createSelectionQuery("from Book order by title", Book.class).getResultList().size() + " books");

        // ilike, concat with ||, records without "new"
        List<Titled> rows = session.createSelectionQuery("""
                select b.title || '!', length(b.title) from Book b
                where b.title ilike '%java%' order by b.title limit 2""", Titled.class).getResultList();
        rows.forEach(System.out::println);

        int created = session.createMutationQuery("""
                insert into BookArchive (title, archivedOn)
                select b.title, local date from Book b where b.outOfPrint = true""").executeUpdate();
        System.out.println(created + " archived");
    }
}`,
      output: `5 books
Titled[title=Java Basics!, length=11]
Titled[title=Modern Java!, length=11]
1 archived`,
      steps: [
        '`createSelectionQuery` and `createMutationQuery` separate reading from changing. A mix-up is noticed immediately.',
        '`ilike`, `||` and `limit` do not belong to older JPQL versions. Some of it was taken over into Jakarta Persistence 3.2.',
        'The result is assigned to the record by the order of the columns, without `new`.',
      ],
    },
    {
      title: 'One query instead of many',
      level: 'intermediate',
      language: 'java',
      filename: 'TopPerGroup.java',
      code: `import java.util.*;
import java.util.stream.*;

public class TopPerGroup {
    record Book(String title, String genre, int price) { }
    record Ranked(Book book, int rank) { }

    /** What rank() over (partition by genre order by price desc) calculates. */
    static List<Ranked> rank(List<Book> books) {
        Map<String, List<Book>> byGenre = books.stream().collect(Collectors.groupingBy(Book::genre, TreeMap::new, Collectors.toList()));
        List<Ranked> result = new ArrayList<>();
        for (List<Book> group : byGenre.values()) {
            group.sort(Comparator.comparingInt(Book::price).reversed());
            int rank = 0;
            for (int i = 0; i < group.size(); i++) {
                if (i == 0 || group.get(i).price() != group.get(i - 1).price()) rank = i + 1;
                result.add(new Ranked(group.get(i), rank));
            }
        }
        return result;
    }

    public static void main(String[] args) {
        List<Book> books = List.of(new Book("A", "java", 30), new Book("B", "java", 50), new Book("C", "java", 50),
            new Book("D", "java", 20), new Book("E", "sql", 25));
        rank(books).forEach(r -> System.out.println(r.book().genre() + " " + r.book().title() + " rank " + r.rank()));
        System.out.println("best: " + rank(books).stream().filter(r -> r.rank() == 1).map(r -> r.book().title()).toList());
    }
}`,
      output: `java B rank 1
java C rank 1
java A rank 3
java D rank 4
sql E rank 1
best: [B, C, E]`,
      runnable: true,
      steps: [
        'This is how the window function calculates: form groups, sort, count, with equal values receiving the same rank.',
        'After two first places, rank 3 follows. `dense_rank()` would continue with 2.',
        'In the database, this happens next to the data. In Java, all rows would have to be loaded beforehand.',
      ],
    },
    {
      title: 'The same in HQL',
      level: 'advanced',
      language: 'java',
      filename: 'HqlReport.java',
      code: `import org.hibernate.Session;
import java.math.BigDecimal;
import java.util.*;

class HqlReport {
    record Best(String genre, String title, BigDecimal price) { }
    record Month(int year, int month, BigDecimal turnover, BigDecimal runningTotal) { }

    static List<Best> bestPerGenre(Session session) {
        return session.createSelectionQuery("""
            with ranked as (
              select b.genre as genre, b.title as title, b.price as price,
                     rank() over (partition by b.genre order by b.price desc) as place
              from Book b)
            select r.genre, r.title, r.price from ranked r where r.place = 1 order by r.genre, r.title""", Best.class).getResultList();
    }

    static List<Month> turnover(Session session) {
        return session.createSelectionQuery("""
            with monthly as (
              select year(o.placedOn) as y, month(o.placedOn) as m, sum(o.total) as amount
              from CustomerOrder o group by year(o.placedOn), month(o.placedOn))
            select x.y, x.m, x.amount, sum(x.amount) over (order by x.y, x.m) from monthly x order by x.y, x.m""", Month.class).getResultList();
    }
}`,
      output: `Best[genre=java, title=B, price=50.00]
Best[genre=java, title=C, price=50.00]
Best[genre=sql, title=E, price=25.00]
Month[year=2026, month=1, turnover=1200.00, runningTotal=1200.00]
Month[year=2026, month=2, turnover=800.00, runningTotal=2000.00]`,
      steps: [
        'A common table expression (`with`) calculates an intermediate result. Every column in it needs an alias.',
        'The running total is a sum with an `over` and thereby keeps all rows.',
        'Both queries need Hibernate 6.2 or newer. With EclipseLink, they would not run.',
      ],
    },
  ],
  lineByLine: [
    { code: 'session.createQuery("from Book")', note: 'Without a result type, it is out of date in Hibernate 6. `createSelectionQuery(hql, Book.class)` is type-safe.' },
  ],
  realWorld: [
    'Best-selling product per category: with `row_number() over (partition by …)`, this is one query instead of one per category.',
  ],
  mistakes: [
    { mistake: 'Using HQL extensions and still calling the code "pure JPA".', fix: 'Deliberately decide in favour of the commitment to Hibernate.' },
    { mistake: 'Rebuilding a long report in HQL at any price.', fix: 'A native query with a projection is often clearer.' },
  ],
  bestPractices: [
    'Use JPQL for simple things and HQL extensions where they bring a clear benefit.',
    'With complicated reports, honest SQL is more readable than extreme HQL.',
  ],
  interview: [
    { level: 'beginner', question: 'How do HQL and JPQL relate to each other?', answer: 'HQL is a superset. Every JPQL query runs as HQL, but HQL additionally offers functions that other JPA implementations do not know.' },
    { level: 'beginner', question: 'Can `select` be omitted in HQL?', answer: 'Yes, `from Book` is sufficient. In JPQL, the `select` clause is prescribed.' },
    { level: 'intermediate', question: 'What did Hibernate 6 add to the query language?', answer: 'Window functions, common table expressions, set operations, `limit` and `offset`, lateral joins, more functions, and a separation between selection and mutation queries.' },
    { level: 'intermediate', question: 'How do you get from the JPA `EntityManager` to the Hibernate `Session`?', answer: 'With `entityManager.unwrap(Session.class)`. `Session` extends `EntityManager`, so it is the same object behind it.' },
    { level: 'advanced', question: 'When native SQL instead of HQL?', answer: 'For functions specific to the database, such as full-text search or JSON operators, for queries with optimiser hints and for finished SQL reports. The results can be mapped to records.' },
    { level: 'scenario', question: 'A project is to remain portable between Hibernate and EclipseLink. What does that mean for queries?', answer: 'Only JPQL according to the specification and no unwrapping. I check with a test run against both, and put exceptions as native queries in one place. I also ask whether the portability is really needed, since it costs a lot.' },
    { level: 'production', question: 'After an upgrade from Hibernate 5 to 6, some queries fail at startup. How do you proceed?', answer: 'Hibernate 6 checks more strictly: types in comparisons, implicit conversions and old functions. I let all queries be validated in a test, correct them one by one using the migration guide, and compare results with production-like data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Two best sellers', task: 'Write an HQL query that returns the two most expensive books per genre.', expected: 'With equal prices, the result is comprehensible, and only one SQL command is run.' },
    { level: 'intermediate', title: 'Mass insert', task: 'Archive all orders older than one year with `insert ... select`.', expected: 'No entity is loaded into memory.' },
    { level: 'advanced', title: 'Comparing', task: 'Rewrite a report from native SQL to HQL and compare readability and generated SQL.', expected: 'You justify which version remains.' },
  ],
  quiz: [
    { question: 'Which statement is right?', options: ['Every HQL query is JPQL', 'Every JPQL query is HQL', 'Both are the same'], answer: 1, explanation: 'HQL contains additional functions.' },
    { question: 'What does `rank()` yield after two first places?', options: ['2', '1', '3'], answer: 2, explanation: '`rank` leaves gaps; `dense_rank` does not.' },
    { question: 'How do you get the Hibernate `Session`?', options: ['em.unwrap(Session.class)', 'new Session()', 'em.getSession()'], answer: 0, explanation: '`unwrap` is the way provided by JPA.' },
  ],
  diagrams: [],
};
