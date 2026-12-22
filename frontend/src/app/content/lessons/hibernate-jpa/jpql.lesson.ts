import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'jpql',
  title: 'JPQL',
  level: 'advanced',
  minutes: 25,
  summary: 'Queries about entities instead of tables: parameters, joins and fetch joins, aggregates, and lean results with projections.',

  definition: [
    'JPQL is the query language of JPA. It resembles SQL but uses the names of classes and fields.',
    'A fetch join loads a relationship together with the entity in one query.',
    'A projection only returns selected values instead of whole entities.',
  ],
  why: [
    '`find` only knows the id. For everything else, you need queries, and the wording decides whether one or a thousand commands are run.',
  ],
  internals: [
    'Hibernate translates JPQL into the SQL of the database dialect. Names of entities and fields are case-sensitive; keywords are not.',
    'A path such as `b.author.name` creates an inner join automatically. Books without an author then drop out.',
    'Pagination with a fetch join on a collection takes place in memory (warning HHH90003004), because the rows multiply.',
    'Bulk `update` and `delete` go directly to the database and bypass the persistence context.',
  ],
  syntax: [
    {
      title: 'Basic form',
      level: 'beginner',
      language: 'java',
      code: `List<Book> books = em.createQuery("select b from Book b where b.price < :max order by b.title", Book.class)
    .setParameter("max", new BigDecimal("20.00"))
    .getResultList();`,
    },
    {
      title: 'Fetch join',
      level: 'intermediate',
      language: 'java',
      code: `"select a from Author a left join fetch a.books where a.id = :id"`,
    },
    {
      title: 'Projection into a record',
      level: 'advanced',
      language: 'java',
      code: `"select new com.example.BookRow(b.title, a.name) from Book b join b.author a"`,
    },
  ],
  examples: [
    {
      title: 'Conditions and aggregates',
      level: 'beginner',
      language: 'java',
      filename: 'BookQueries.java',
      code: `import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.*;

class BookQueries {
    private final EntityManager em;
    BookQueries(EntityManager em) { this.em = em; }

    List<Book> cheaperThan(BigDecimal max, Collection<Genre> genres) {
        if (genres.isEmpty()) return List.of();
        return em.createQuery("""
                select b from Book b
                where b.price < :max and b.genre in :genres and b.title is not null
                order by b.price, b.id""", Book.class)
            .setParameter("max", max).setParameter("genres", genres)
            .setMaxResults(50).getResultList();
    }
    List<Object[]> perGenre() {
        return em.createQuery("select b.genre, count(b), avg(b.price) from Book b group by b.genre having count(b) > 1 order by count(b) desc", Object[].class)
            .getResultList();
    }
    int raisePrices(Genre genre, BigDecimal factor) {
        int changed = em.createQuery("update Book b set b.price = b.price * :factor where b.genre = :genre")
            .setParameter("factor", factor).setParameter("genre", genre).executeUpdate();
        em.clear();                            // loaded books would otherwise have old prices
        return changed;
    }
}
enum Genre { JAVA, SQL }`,
      output: `perGenre() -> [JAVA, 12, 34.5], [SQL, 4, 29.0]
raisePrices(JAVA, 1.10) -> 12`,
      steps: [
        '`in :genres` accepts a collection. Hibernate creates the right number of placeholders.',
        'The check for an empty collection saves a query that cannot deliver anything.',
        'After a bulk update, the context is cleared, because the objects in it are out of date.',
      ],
    },
    {
      title: 'Join and fetch join',
      level: 'intermediate',
      language: 'java',
      filename: 'FetchJoins.java',
      code: `import jakarta.persistence.*;
import java.util.List;

class FetchJoins {
    static void compare(EntityManager em) {
        List<Author> plain = em.createQuery("select a from Author a join a.books b where b.price > 50", Author.class).getResultList();
        System.out.println("join: " + plain.size() + " authors");
        plain.forEach(a -> System.out.println("  " + a.getName() + " " + a.getBooks().size() + " books"));       // further queries
        em.clear();

        List<Author> fetched = em.createQuery("select a from Author a left join fetch a.books order by a.name", Author.class).getResultList();
        System.out.println("fetch join: " + fetched.size() + " authors");
        fetched.forEach(a -> System.out.println("  " + a.getName() + " " + a.getBooks().size() + " books"));     // no further query
    }
}`,
      output: `join: 1 authors
  Asha 3 books
fetch join: 2 authors
  Asha 3 books
  Ravi 0 books`,
      steps: [
        '`join` filters but does not load the books. Every `getBooks()` triggers a further query.',
        '`left join fetch` loads everything in one query and also keeps authors without books.',
        'Since Hibernate 6, duplicate parents are removed automatically. Before that, `select distinct` was necessary.',
        'Do not filter the fetched collection with `where`: the loaded collection would then be incomplete.',
      ],
    },
    {
      title: 'Projections and paging',
      level: 'advanced',
      language: 'java',
      filename: 'BookList.java',
      code: `package com.example;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.List;

public class BookList {
    public record Row(Long id, String title, String author, BigDecimal price) { }
    public record Page(List<Row> rows, boolean hasNext) { }
    private final EntityManager em;
    public BookList(EntityManager em) { this.em = em; }

    public Page find(String text, Long afterId, int size) {
        String pattern = text == null || text.isBlank() ? null
            : "%" + text.toLowerCase().replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        List<Row> rows = em.createQuery("""
                select new com.example.BookList$Row(b.id, b.title, a.name, b.price)
                from Book b left join b.author a
                where (:pattern is null or lower(b.title) like :pattern escape '!')
                  and (:after is null or b.id > :after)
                order by b.id""", Row.class)
            .setParameter("pattern", pattern).setParameter("after", afterId)
            .setMaxResults(size + 1).getResultList();
        boolean hasNext = rows.size() > size;
        return new Page(hasNext ? rows.subList(0, size) : rows, hasNext);
    }
}`,
      output: `find("java", null, 2) -> Page[rows=[Row[id=1, title=Java Basics, author=Asha, price=30.00], Row[id=4, title=Modern Java, author=null, price=45.00]], hasNext=true]`,
      steps: [
        'The result consists of simple records. Nothing is managed, and there is nothing to load later.',
        '`left join` keeps books without an author. With the path `b.author.name`, they would be missing.',
        'One row more than needed is requested; this shows whether there is a next page without a `count`.',
        'If PostgreSQL cannot determine the type of a `null` parameter, use `cast(:after as Long)` or build the condition only when needed.',
      ],
    },
  ],
  lineByLine: [
    { code: 'select b.author.name from Book b', note: 'Contains a hidden inner join. Books without an author are missing in the result.' },
  ],
  realWorld: [
    'A list view needs five columns. With a projection, less data is transferred, and no objects are managed.',
  ],
  mistakes: [
    { mistake: '`"... where b.title = \'" + title + "\'"`.', fix: 'JPQL can also be attacked through injection; use parameters.' },
    { mistake: '`select *`.', fix: 'JPQL knows no asterisk; name the entity or the fields.' },
    { mistake: '`join fetch` together with `setMaxResults`.', fix: 'Hibernate loads everything and pages in memory; first load the ids, then the entities with `in`.' },
  ],
  bestPractices: [
    'Always use named parameters, never joined text.',
    'Entities for changing, projections for displaying.',
    'Write joins explicitly, so that they are visible.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between JPQL and SQL?', answer: 'JPQL works with entities and their fields, navigates through relationships and is independent of the database. SQL works with tables and columns.' },
    { level: 'beginner', question: 'What kinds of parameters are there?', answer: 'Named such as `:max` and positional such as `?1`. Named ones are more readable and can be used several times.' },
    { level: 'intermediate', question: 'What is a fetch join?', answer: 'A join that also initialises the relationship. The entity and its collection are available after one query, without loading later.' },
    { level: 'intermediate', question: 'What are projections useful for?', answer: 'They only load the needed columns, create no managed entities and no snapshots. For lists and reports, this is faster and avoids lazy-loading problems.' },
    { level: 'advanced', question: 'Why is paging with a fetch join on a collection problematic?', answer: 'The join multiplies the rows of the parent. A `LIMIT` would cut in the middle of a collection, therefore Hibernate loads everything and cuts in memory. Two queries solve it: first the ids of the page, then the entities with the collection.' },
    { level: 'scenario', question: 'After a bulk update, a subsequent `find` shows the old value. How do you solve this?', answer: 'The update bypassed the context, which still contains the old object. I run it before loading, or call `clear()` or `refresh()` afterwards.' },
    { level: 'production', question: 'A query with `getResultList()` brings the server to its knees in production, although it was fast in tests. Why, and what do you change?', answer: 'It has no limit, and production has a thousand times more rows. I introduce `setMaxResults` and paging, use a projection, check the index for the sort order, and test with realistic quantities.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Queries for a shop', task: 'Formulate: the ten most expensive products, turnover per month, customers without an order.', expected: 'All three are correct with test data, and the last one also works with a customer without any relationship.' },
    { level: 'intermediate', title: 'Paging in two steps', task: 'Implement author pages with books without paging in memory.', expected: 'The warning HHH90003004 disappears, and two queries are run.' },
    { level: 'advanced', title: 'Comparing', task: 'Measure a list of 1,000 books as entities and as a projection.', expected: 'You have times and the number of columns transferred for both variants.' },
  ],
  quiz: [
    { question: 'What does JPQL use in the `from` clause?', options: ['The table', 'The entity', 'The column'], answer: 1, explanation: '`from Book b` means the class `Book`.' },
    { question: 'What does `left join fetch` achieve?', options: ['The relationship is loaded too, also if it is empty', 'The query is sorted', 'It deletes duplicates in the table'], answer: 0, explanation: 'Without `left`, parents without children would be missing.' },
    { question: 'What must be noted after a bulk update?', options: ['Nothing', 'A second commit', 'The persistence context can be out of date'], answer: 2, explanation: 'Therefore call `clear()` afterwards.' },
  ],
  diagrams: [],
};
