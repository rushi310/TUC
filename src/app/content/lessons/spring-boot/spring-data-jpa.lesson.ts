import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'spring-data-jpa',
  title: 'Spring Data JPA',
  level: 'intermediate',
  minutes: 18,
  summary: 'Spring Data JPA repositories: `JpaRepository` methods, derived queries from method names, `@Query` with JPQL and native SQL, projections, and Specifications for dynamic criteria.',

  definition: [
    'Spring Data JPA generates repository implementations at startup from interfaces, so the common data access code is written once by the framework.',
  ],
  why: [
    'Hand-written DAO code for CRUD and simple queries is repetitive and error-prone; derived queries are validated at startup, catching mistakes before production.',
  ],
  internals: [
    'At startup Spring Data creates a proxy for each repository interface; `SimpleJpaRepository` implements the CRUD methods on top of the `EntityManager`.',
    'Method names such as `findByStatusAndCreatedAfter` are parsed into JPQL; a misspelled property fails startup.',
    '`@Query` defines JPQL or native SQL explicitly; modifying queries need `@Modifying` and a transaction.',
    'Repository methods are transactional by default: read-only for queries, read-write for save and delete.',
  ],
  syntax: [
    {
      title: 'Derived query',
      level: 'beginner',
      language: 'java',
      code: `List<Order> findByCustomerEmailAndStatusOrderByCreatedDesc(String email, Status status);`,
    },
  ],
  examples: [
    {
      title: 'Repository and derived queries',
      level: 'beginner',
      language: 'java',
      filename: 'OrderRepository.java',
      code: `import jakarta.persistence.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Entity @Table(name = "orders")
class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) Long id;
    String customerEmail;
    @Enumerated(EnumType.STRING) Status status;
    Instant created;
    protected Order() { }
    Order(String email, Status status) { this.customerEmail = email; this.status = status; this.created = Instant.now(); }
}
enum Status { NEW, PAID, SHIPPED }

interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByStatus(Status status);
    Optional<Order> findFirstByCustomerEmailOrderByCreatedDesc(String email);
    long countByStatus(Status status);
    boolean existsByCustomerEmail(String email);
}
// repo.save(new Order("asha@example.test", Status.NEW)); repo.countByStatus(Status.NEW)`,
      output: `select count(o1_0.id) from orders o1_0 where o1_0.status=?
1`,
      steps: [
        '`JpaRepository<Order, Long>` provides `save`, `findById`, `findAll`, `deleteById` and paging methods.',
        'Spring Data turns `countByStatus` into a count query, shown here with `spring.jpa.show-sql=true` (alias names vary by Hibernate version).',
        '`Optional` return types make "not found" explicit.',
      ],
    },
    {
      title: '@Query, projections and modifying queries',
      level: 'intermediate',
      language: 'java',
      filename: 'OrderQueries.java',
      code: `import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.List;

record OrderSummary(Long id, String customerEmail, Status status) { }

interface OrderQueries extends JpaRepository<Order, Long> {
    @Query("select new com.example.orders.OrderSummary(o.id, o.customerEmail, o.status) "
         + "from Order o where o.status = :status order by o.created desc")
    List<OrderSummary> summaries(@Param("status") Status status);

    @Query("select o from Order o left join fetch o.items where o.id = :id")
    java.util.Optional<Order> findWithItems(@Param("id") Long id);

    @Transactional
    @Modifying(clearAutomatically = true)
    @Query("update Order o set o.status = 'SHIPPED' where o.status = 'PAID' and o.created < :before")
    int shipPaidBefore(@Param("before") Instant before);
}`,
      output: `summaries(NEW) -> [OrderSummary[id=3, customerEmail=asha@example.test, status=NEW]]
shipPaidBefore(yesterday) -> 12 rows updated`,
      steps: [
        'The constructor expression returns DTOs directly, selecting only needed columns.',
        '`join fetch` loads the items in the same query, avoiding N+1 for the detail screen (assuming `Order` has an `items` association).',
        'Bulk updates bypass the persistence context; `clearAutomatically` prevents stale entities afterwards. The results depend on the data.',
      ],
    },
    {
      title: 'Specifications for dynamic filters',
      level: 'advanced',
      language: 'java',
      filename: 'OrderSpecs.java',
      code: `import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.*;
import java.time.Instant;

interface OrderSearchRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> { }

final class OrderSpecs {
    private OrderSpecs() { }
    static Specification<Order> hasStatus(Status s) {
        return (root, q, cb) -> s == null ? null : cb.equal(root.get("status"), s);
    }
    static Specification<Order> emailContains(String text) {
        return (root, q, cb) -> text == null || text.isBlank() ? null
            : cb.like(cb.lower(root.get("customerEmail")), "%" + text.toLowerCase() + "%");
    }
    static Specification<Order> createdAfter(Instant t) {
        return (root, q, cb) -> t == null ? null : cb.greaterThan(root.get("created"), t);
    }
}
// repo.findAll(Specification.allOf(hasStatus(PAID), emailContains("asha"), createdAfter(null)))`,
      output: `select ... from orders o1_0 where o1_0.status=? and lower(o1_0.customer_email) like ? escape ''`,
      steps: [
        'Each specification returns `null` when its filter is not set, and null predicates are ignored when combined.',
        'The criteria API builds parameterised SQL, so user input never becomes part of the SQL text.',
        '`Specification.allOf` exists in recent Spring Data versions; older ones chain `where(...).and(...)`. The exact SQL text depends on the Hibernate version.',
      ],
    },
  ],
  lineByLine: [
    { code: 'List<Order> findAll(); for an admin screen', note: 'Loads the whole table. Use a Pageable overload.' },
    { code: '@Query(value = "select * from orders where email = \'" + email + "\'", nativeQuery = true)', note: 'Not even possible as an annotation constant, and the idea is SQL injection. Use parameters.' },
  ],
  realWorld: [
    'An order repository uses derived queries for simple lookups, `@Query` with fetch joins for detail screens and Specifications for an admin search with many optional filters.',
  ],
  mistakes: [
    { mistake: 'Forgetting `@Modifying` on an update query.', fix: 'Spring Data treats it as a select and fails.' },
    { mistake: 'Calling `save` after modifying a managed entity inside a transaction.', fix: 'Dirty checking already persists the change; `save` is redundant there.' },
  ],
  bestPractices: [
    'Use derived queries for short names only; switch to `@Query` when the name becomes unreadable.',
    'Return projections or DTOs for read-only lists instead of full entities.',
    'Always paginate queries that can return many rows.',
  ],
  interview: [
    { level: 'beginner', question: 'What does Spring Data JPA generate for a repository interface?', answer: 'A runtime proxy backed by `SimpleJpaRepository` that implements CRUD, paging and sorting, and query methods derived from method names or defined with `@Query`, all running through the JPA `EntityManager`.' },
    { level: 'beginner', question: 'How does a derived query method work?', answer: 'Spring Data parses the method name, such as `findByStatusAndCreatedAfter`, into a JPQL query with parameters in method order; invalid property names fail at startup.' },
    { level: 'intermediate', question: 'When would you use `@Query` instead of a derived method?', answer: 'When the name would become unreadable, when you need joins, fetch joins, aggregates, constructor expressions, or native SQL features the method naming cannot express.' },
    { level: 'intermediate', question: 'Why do bulk `@Modifying` queries need care?', answer: 'They run directly in the database and bypass the persistence context, so managed entities can be stale; they need a transaction, and often `clearAutomatically` or `flushAutomatically`.' },
    { level: 'advanced', question: 'What are projections and why are they useful?', answer: 'Interface or DTO types that a query returns instead of entities, selecting only the needed columns; they reduce data transfer and avoid accidental lazy loading and dirty checking.' },
    { level: 'scenario', question: 'An admin search has eight optional filters. How do you implement the query?', answer: 'With Specifications or the Criteria API combining only the filters that are present, or Querydsl; each filter is a small reusable predicate, and results are paginated.' },
    { level: 'production', question: 'A list endpoint becomes slow as data grows, and the SQL log shows one query per row for customers. What do you change?', answer: 'It is an N+1 from lazy associations. Use a projection that selects the needed customer columns in one query, a fetch join or `@EntityGraph`, add pagination and check indexes on the filter columns.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Derived queries', task: 'Write five derived queries for a book repository and test them with `@DataJpaTest`.', expected: 'All tests pass.' },
    { level: 'intermediate', title: 'Projection', task: 'Replace an entity list with a DTO projection.', expected: 'The SQL selects only the projected columns.' },
    { level: 'advanced', title: 'Dynamic search', task: 'Implement a search with three optional filters using Specifications.', expected: 'Omitted filters do not appear in the SQL.' },
  ],
  quiz: [
    { question: 'What does `countByStatus` generate?', options: ['A count query with a where clause', 'A load of all rows', 'A compile error'], answer: 0, explanation: 'Derived queries support count prefixes.' },
    { question: 'What must accompany an update `@Query`?', options: ['@Lock', '@Modifying and a transaction', 'nativeQuery = true'], answer: 1, explanation: 'Otherwise it is executed as a select.' },
    { question: 'What does a Specification returning null mean?', options: ['An error', 'No restriction from that filter', 'Match nothing'], answer: 1, explanation: 'Null predicates are ignored.' },
  ],
  diagrams: [],
};
