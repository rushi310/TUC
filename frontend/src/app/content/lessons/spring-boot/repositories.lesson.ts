import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'repositories',
  title: 'Repositories',
  level: 'intermediate',
  minutes: 14,
  summary: 'Designing the repository layer in Spring Boot: choosing repository base interfaces, exposing only the operations you need, adding custom implementations with fragments, and keeping persistence details out of services.',

  definition: [
    'A repository is the collection-like abstraction for loading and storing aggregates; in Spring Data it is an interface that may combine generated methods with custom code.',
  ],
  why: [
    'A well-shaped repository hides SQL and JPA details, makes services easy to test and limits what the rest of the code can do with the data.',
  ],
  internals: [
    'Spring Data offers `Repository` (marker), `CrudRepository`, `ListCrudRepository`, `PagingAndSortingRepository` and `JpaRepository`; extending a smaller one exposes fewer methods.',
    'A custom fragment is an interface plus a class named `<Fragment>Impl`; Spring Data merges it into the repository proxy.',
    'Fragment implementations can inject the `EntityManager`, `JdbcClient` or other beans for queries Spring Data cannot express.',
  ],
  syntax: [
    {
      title: 'A minimal repository',
      level: 'beginner',
      language: 'java',
      code: `interface InvoiceRepository extends Repository<Invoice, Long> {
    Invoice save(Invoice i); Optional<Invoice> findById(Long id);
}`,
    },
  ],
  examples: [
    {
      title: 'Restricting operations',
      level: 'beginner',
      language: 'java',
      filename: 'InvoiceRepository.java',
      code: `import org.springframework.data.repository.Repository;
import java.util.List;
import java.util.Optional;

interface InvoiceRepository extends Repository<Invoice, Long> {
    Invoice save(Invoice invoice);
    Optional<Invoice> findById(Long id);
    List<Invoice> findByCustomerIdOrderByIssuedDesc(Long customerId);
}
// invoiceRepository.deleteById(1L)   <- does not compile`,
      output: `error: cannot find symbol
  symbol:   method deleteById(long)
  location: variable invoiceRepository of type InvoiceRepository`,
      steps: [
        'Extending the marker `Repository` and declaring methods selectively gives exactly the operations needed.',
        'The compiler enforces the business rule "invoices are never deleted".',
        'Method signatures copied from `CrudRepository` are implemented automatically.',
      ],
    },
    {
      title: 'A custom fragment with JdbcClient',
      level: 'intermediate',
      language: 'java',
      filename: 'RevenueReport.java',
      code: `// --- RevenueReport.java
import java.math.BigDecimal;
import java.util.List;
record MonthlyRevenue(String month, BigDecimal total) { }
interface RevenueReport { List<MonthlyRevenue> revenueByMonth(int year); }

// --- RevenueReportImpl.java
import org.springframework.jdbc.core.simple.JdbcClient;
class RevenueReportImpl implements RevenueReport {
    private final JdbcClient jdbc;
    RevenueReportImpl(JdbcClient jdbc) { this.jdbc = jdbc; }
    public List<MonthlyRevenue> revenueByMonth(int year) {
        return jdbc.sql("""
                select to_char(issued, 'YYYY-MM') as month, sum(total) as total
                from invoices where extract(year from issued) = :year
                group by 1 order by 1""")
            .param("year", year)
            .query(MonthlyRevenue.class)
            .list();
    }
}

// --- InvoiceRepository.java
interface InvoiceRepository extends org.springframework.data.repository.Repository<Invoice, Long>, RevenueReport {
    Invoice save(Invoice invoice);
}
// invoiceRepository.revenueByMonth(2026)`,
      output: `[MonthlyRevenue[month=2026-01, total=18250.00], MonthlyRevenue[month=2026-02, total=21400.50]]`,
      steps: [
        'The `Impl` suffix lets Spring Data find the implementation and merge it into the proxy.',
        '`JdbcClient` (Spring 6.1+) maps result columns to the record by name; the SQL uses PostgreSQL functions.',
        'Services still depend on one `InvoiceRepository` interface. The totals depend on the data.',
      ],
    },
    {
      title: 'Testing a service with a fake repository',
      level: 'advanced',
      language: 'java',
      filename: 'BillingServiceTest.java',
      code: `import org.junit.jupiter.api.Test;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;

class BillingServiceTest {
    static class InMemoryInvoices implements InvoiceStore {
        final Map<Long, Invoice> rows = new HashMap<>();
        long next = 1;
        public Invoice save(Invoice i) { if (i.getId() == null) i.setId(next++); rows.put(i.getId(), i); return i; }
        public Optional<Invoice> findById(Long id) { return Optional.ofNullable(rows.get(id)); }
    }

    @Test
    void issuesInvoiceWithNumber() {
        var store = new InMemoryInvoices();
        var service = new BillingService(store);
        Invoice issued = service.issue(42L, new java.math.BigDecimal("99.00"));
        assertThat(issued.getId()).isEqualTo(1L);
        assertThat(store.findById(1L)).isPresent();
    }
}`,
      output: `BillingServiceTest > issuesInvoiceWithNumber() PASSED`,
      steps: [
        'Because the service depends on a narrow interface (`InvoiceStore` with two methods), a fake takes ten lines.',
        'A fake with real behaviour often makes tests clearer than a mock that stubs each call.',
        'Repository queries themselves are tested separately against a real database with `@DataJpaTest` and Testcontainers.',
      ],
    },
  ],
  lineByLine: [
    { code: 'interface OrderLineRepository extends JpaRepository<OrderLine, Long>', note: 'Order lines are part of the Order aggregate; changing them bypasses the order\'s rules. Go through OrderRepository.' },
    { code: 'class CustomRepoImplementation implements CustomRepo', note: 'Spring Data looks for the Impl suffix by default; the fragment is not found.' },
  ],
  realWorld: [
    'An invoice repository exposes only `save` and lookups (no delete, because invoices are never deleted) and a custom fragment with a reporting query using `JdbcClient`.',
  ],
  mistakes: [
    { mistake: 'Putting business rules in repository default methods.', fix: 'Repositories load and store; rules belong in services or entities.' },
    { mistake: 'Returning `null` from custom finders.', fix: 'Return Optional or an empty list.' },
  ],
  bestPractices: [
    'Expose the smallest interface that the domain needs.',
    'Keep one repository per aggregate root, not per table.',
    'Do not return `Optional` from `findAll`-style methods; return empty lists.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between `CrudRepository`, `PagingAndSortingRepository` and `JpaRepository`?', answer: '`CrudRepository` offers basic CRUD, `PagingAndSortingRepository` adds `findAll(Pageable)` and `findAll(Sort)`, and `JpaRepository` adds JPA specifics like `flush`, batch deletes and `getReferenceById`, returning lists.' },
    { level: 'beginner', question: 'Why would you extend the plain `Repository` interface?', answer: 'To expose only the methods the domain needs, for example no delete for invoices, which documents and enforces the rule at compile time.' },
    { level: 'intermediate', question: 'How do you add a custom method implementation to a Spring Data repository?', answer: 'Define a fragment interface, implement it in a class named with the `Impl` suffix, and let the repository interface extend the fragment; Spring Data merges the implementation into the proxy.' },
    { level: 'intermediate', question: 'What is an aggregate root and why does it matter for repositories?', answer: 'The entity that controls consistency for a cluster of objects, such as an order with its lines. Only aggregate roots get repositories, so changes go through the root and its invariants.' },
    { level: 'advanced', question: 'When would you use `JdbcClient` inside a JPA application?', answer: 'For reporting, aggregates, bulk operations or database-specific SQL where entities are not needed and plain SQL is clearer and faster.' },
    { level: 'scenario', question: 'Developers keep calling `findAll()` and filtering in Java. How do you stop it?', answer: 'Narrow the repository interface so `findAll` is not exposed, add the specific queries that are needed with pagination, and review query counts in tests and logs.' },
    { level: 'production', question: 'How do you keep tests fast while still verifying the SQL of repositories?', answer: 'Test services with fakes or mocks of narrow repository interfaces, and test repositories separately with `@DataJpaTest` against the real database engine in Testcontainers.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Narrow interface', task: 'Create a repository that cannot delete and prove it with a compile error.', expected: 'Deleting does not compile.' },
    { level: 'intermediate', title: 'Fragment', task: 'Add a reporting query with `JdbcClient` as a fragment.', expected: 'The report method is available on the repository.' },
    { level: 'advanced', title: 'Fake', task: 'Test a service with an in-memory implementation of its repository interface.', expected: 'The test runs without Spring.' },
  ],
  quiz: [
    { question: 'What suffix does Spring Data look for in fragment implementations?', options: ['Custom', 'Impl', 'Repository'], answer: 1, explanation: 'The Impl postfix is the default.' },
    { question: 'Which repositories should exist in aggregate design?', options: ['One per table', 'One per aggregate root', 'One per service'], answer: 1, explanation: 'Children are reached through the root.' },
    { question: 'How do you prevent deletes through a repository?', options: ['@NoDelete', 'Extend Repository and declare only needed methods', 'Use a private method'], answer: 1, explanation: 'Only declared methods exist.' },
  ],
  diagrams: [],
};
