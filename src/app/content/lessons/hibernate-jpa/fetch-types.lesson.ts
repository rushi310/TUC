import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'fetch-types',
  title: 'Fetch Types',
  level: 'advanced',
  minutes: 14,
  summary: '`FetchType.LAZY` and `FetchType.EAGER`: what the defaults are for each relationship, why eager mappings hurt and why the fetch plan belongs to the query.',

  definition: [
    'The fetch type of a mapping says whether the associated data is loaded together with the entity (`EAGER`) or only when it is first accessed (`LAZY`).',
    'JPA defaults: `@ManyToOne` and `@OneToOne` are `EAGER`; `@OneToMany` and `@ManyToMany` are `LAZY`; `@Basic` fields are `EAGER`.',
  ],
  why: [
    'The fetch type decides how many SQL statements a simple `find` triggers, and an eager mapping applies to every query of every use case.',
  ],
  internals: [
    '`EAGER` is a promise that the data is available; Hibernate keeps it even if the query did not ask for it, often with extra selects after the main query.',
    '`LAZY` is a hint for single-valued associations; Hibernate implements it with proxies, and for `@OneToOne` on the inverse side it often cannot honour it.',
    'A mapping cannot be made lazier per query, but it can be made eager per query with `join fetch` or an entity graph.',
  ],
  syntax: [
    {
      title: 'Making the default explicit',
      level: 'beginner',
      language: 'java',
      code: `@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "customer_id")
private Customer customer;`,
    },
    {
      title: 'Eager per query instead of per mapping',
      level: 'intermediate',
      language: 'java',
      code: `em.createQuery("select o from Order o join fetch o.customer where o.id = :id", Order.class)`,
    },
    {
      title: 'A lazy large column',
      level: 'advanced',
      language: 'java',
      code: `@Lob @Basic(fetch = FetchType.LAZY)   // only with bytecode enhancement
private byte[] scan;`,
    },
  ],
  examples: [
    {
      title: 'Default eager many-to-one',
      level: 'beginner',
      language: 'java',
      filename: 'OrderEager.java',
      code: `import jakarta.persistence.*;

@Entity @Table(name = "orders") class Order {
    @Id private Long id;
    @ManyToOne                       // default: EAGER
    @JoinColumn(name = "customer_id")
    private Customer customer;
}
// List<Order> orders = em.createQuery("from Order", Order.class).getResultList();  // 3 orders, 3 customers`,
      output: `Hibernate: select o1_0.id,o1_0.customer_id from orders o1_0
Hibernate: select c1_0.id,c1_0.name from Customer c1_0 where c1_0.id=?
Hibernate: select c1_0.id,c1_0.name from Customer c1_0 where c1_0.id=?
Hibernate: select c1_0.id,c1_0.name from Customer c1_0 where c1_0.id=?`,
      steps: [
        'The JPQL query did not ask for customers, but the eager mapping forces Hibernate to load them.',
        'Because the query has no join, the customers arrive one select at a time; this is the N+1 pattern.',
        '`em.find(Order.class, 1L)` would instead use a join, so the problem only shows up in queries.',
      ],
    },
    {
      title: 'The same mapping made lazy',
      level: 'intermediate',
      language: 'java',
      filename: 'OrderLazy.java',
      code: `import jakarta.persistence.*;

@Entity @Table(name = "orders") class Order {
    @Id private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;
    Customer getCustomer() { return customer; }
}
// List<Order> orders = em.createQuery("from Order", Order.class).getResultList();
// orders.get(0).getCustomer().getId();     // id is known: no query
// orders.get(0).getCustomer().getName();   // first real access: one query`,
      output: `Hibernate: select o1_0.id,o1_0.customer_id from orders o1_0
Hibernate: select c1_0.id,c1_0.name from Customer c1_0 where c1_0.id=?`,
      steps: [
        'The list costs one query; customers are proxies holding only their id.',
        '`getId()` on a proxy does not initialise it, because the id is already in the foreign key column.',
        '`getName()` initialises the proxy with exactly one select, and only for the customer actually used.',
      ],
    },
    {
      title: 'Choosing the plan per use case',
      level: 'advanced',
      language: 'java',
      filename: 'OrderQueries.java',
      code: `import jakarta.persistence.*;
import java.util.List;

class OrderQueries {
    private final EntityManager em;
    OrderQueries(EntityManager em) { this.em = em; }

    // list screen: only what the table shows
    List<OrderRow> rows() {
        return em.createQuery("""
            select new OrderRow(o.id, c.name, o.total)
            from Order o join o.customer c order by o.id""", OrderRow.class).getResultList();
    }

    // detail screen: the order with customer and lines
    Order detail(long id) {
        EntityGraph<Order> graph = em.createEntityGraph(Order.class);
        graph.addAttributeNode("customer");
        graph.addAttributeNode("lines");
        return em.find(Order.class, id, Map.of("jakarta.persistence.fetchgraph", graph));
    }
}
record OrderRow(Long id, String customer, java.math.BigDecimal total) { }`,
      output: `Hibernate: select o1_0.id,c1_0.name,o1_0.total from orders o1_0 join Customer c1_0 on c1_0.id=o1_0.customer_id order by o1_0.id
Hibernate: select o1_0.id,c1_0.id,c1_0.name,l1_0.order_id,l1_0.id,l1_0.product,l1_0.quantity,o1_0.total from orders o1_0 join Customer c1_0 on c1_0.id=o1_0.customer_id left join OrderLine l1_0 on o1_0.id=l1_0.order_id where o1_0.id=?`,
      steps: [
        'Mappings are all lazy; each use case says what it needs.',
        'The list uses a projection, so no entity and no proxy is created.',
        'The detail screen uses an entity graph, which turns the lazy mappings into joins for this one call.',
      ],
    },
  ],
  lineByLine: [
    { code: '@ManyToOne private Customer customer;', note: 'The default is EAGER. Write `fetch = FetchType.LAZY` explicitly.' },
    { code: '@OneToMany(fetch = FetchType.EAGER) private List<Line> lines;', note: 'Every query of the parent now loads all lines, even for a count or a list.' },
  ],
  realWorld: [
    'An order list that showed 50 orders ran 51 queries because every `Order` had an eager `customer` and the customer had an eager `address`.',
  ],
  mistakes: [
    { mistake: 'Switching a mapping to EAGER to fix a `LazyInitializationException`.', fix: 'Fetch the data in the query that needs it.' },
    { mistake: 'Assuming `@Basic(fetch = LAZY)` saves memory.', fix: 'Without bytecode enhancement Hibernate loads the column anyway.' },
  ],
  bestPractices: [
    'Declare every `@ManyToOne` and `@OneToOne` as `fetch = FetchType.LAZY`.',
    'Decide what is loaded in each query: fetch joins, entity graphs or DTO projections.',
    'Leave `@Basic(fetch = LAZY)` for large columns aside unless bytecode enhancement is configured; without it the hint is ignored.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the default fetch types in JPA?', answer: 'To-one associations (`@ManyToOne`, `@OneToOne`) are eager; to-many associations (`@OneToMany`, `@ManyToMany`) and element collections are lazy; basic attributes are eager.' },
    { level: 'beginner', question: 'Why is an eager to-one mapping dangerous in JPQL queries?', answer: 'The query does not join it, so Hibernate loads the association afterwards with one select per distinct parent, producing N+1 queries that nobody asked for.' },
    { level: 'intermediate', question: 'Can you make an eager mapping lazy for one query?', answer: 'No. Eager is a guarantee that every query must honour. Only the opposite works: a lazy mapping can be fetched eagerly per query with `join fetch` or an entity graph.' },
    { level: 'intermediate', question: 'Why does calling `getId()` on a lazy proxy not run a query?', answer: 'The proxy is created with the identifier taken from the foreign key, so Hibernate can answer `getId()` without loading the row, as long as the getter is used.' },
    { level: 'advanced', question: 'What is the difference between a fetch graph and a load graph?', answer: 'With `jakarta.persistence.fetchgraph`, attributes not in the graph are treated as lazy; with `loadgraph`, unnamed attributes keep their mapped fetch type. Both make the named attributes eager.' },
    { level: 'scenario', question: 'A team wants to set all associations to EAGER "to avoid lazy loading errors". How do you respond?', answer: 'It moves the problem into performance: every query loads whole object graphs and N+1 selects appear. I propose lazy mappings, explicit fetching per use case and a test that counts statements.' },
    { level: 'production', question: 'After a release, the order API needs 900 ms instead of 40 ms. The diff only shows a new `@ManyToOne` on `Order`. What happened?', answer: 'The new association is eager by default, so each order in the list triggers a select for the new entity. Making it lazy, or fetching it in the query, restores one statement; a statement-count assertion in the test would have caught it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Audit the mappings', task: 'List every to-one association in a project and mark which are still eager.', expected: 'Each one is changed to LAZY or the reason for eager is written down.' },
    { level: 'intermediate', title: 'Two screens, two plans', task: 'Load orders for a list as a projection and for a detail screen with an entity graph.', expected: 'The list runs one query; the detail runs one query including lines.' },
    { level: 'advanced', title: 'Count statements', task: 'Enable Hibernate statistics in a test and assert the number of statements for loading 20 orders.', expected: 'The test fails when someone adds an eager mapping.' },
  ],
  quiz: [
    { question: 'What is the default fetch type of `@ManyToOne`?', options: ['LAZY', 'EAGER', 'It depends on the database'], answer: 1, explanation: 'All to-one associations default to EAGER in JPA.' },
    { question: 'How do you load a lazy association for one query?', options: ['Change the mapping to EAGER', 'Call `em.refresh`', 'Use `join fetch` or an entity graph'], answer: 2, explanation: 'Fetch plans belong to the query.' },
    { question: 'When is `@Basic(fetch = LAZY)` effective in Hibernate?', options: ['Always', 'With bytecode enhancement', 'Only for strings'], answer: 1, explanation: 'Without enhancement there is no place to intercept the field access.' },
  ],
  diagrams: [],
};
