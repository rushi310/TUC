import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'lazy-vs-eager-loading',
  title: 'Lazy vs Eager Loading',
  level: 'advanced',
  minutes: 16,
  summary: 'How lazy loading works with proxies and persistent collections, why `LazyInitializationException` appears after the session is closed and how to choose a loading strategy.',

  definition: [
    'Lazy loading defers the select for an association until the code first touches it; eager loading reads it together with the owning entity.',
    'A `LazyInitializationException` is thrown when an uninitialised proxy or collection is accessed after its persistence context has been closed.',
  ],
  why: [
    'Most bugs and slow pages in JPA applications come from loading too little at the wrong place or too much everywhere.',
  ],
  internals: [
    'A lazy to-one is a generated subclass (a proxy) that holds the id and a reference to the session; its first method call runs the select.',
    'A lazy collection is a `PersistentBag` or `PersistentSet` that loads all elements on the first `size()`, iteration or `contains`.',
    'Once the session is closed, the proxy has nowhere to run the query, hence the exception; `Hibernate.isInitialized(x)` tells whether it is loaded.',
    'Open Session in View keeps the session open until the view is rendered; it hides the exception but moves queries into the web layer.',
  ],
  syntax: [
    {
      title: 'Checking whether something is loaded',
      level: 'beginner',
      language: 'java',
      code: `boolean loaded = Hibernate.isInitialized(order.getCustomer());`,
    },
    {
      title: 'Initialising inside the transaction',
      level: 'intermediate',
      language: 'java',
      code: `Hibernate.initialize(order.getLines());   // runs the select now`,
    },
    {
      title: 'Turning off open-in-view',
      level: 'advanced',
      language: 'text',
      code: `spring.jpa.open-in-view=false`,
    },
  ],
  examples: [
    {
      title: 'A proxy before and after loading',
      level: 'beginner',
      language: 'java',
      filename: 'ProxyDemo.java',
      code: `import jakarta.persistence.EntityManager;
import org.hibernate.Hibernate;

class ProxyDemo {
    static void run(EntityManager em) {
        Customer ref = em.getReference(Customer.class, 7L);
        System.out.println("class is proxy: " + (ref.getClass() != Customer.class));
        System.out.println("initialized: " + Hibernate.isInitialized(ref));
        System.out.println("id: " + ref.getId());
        System.out.println("initialized: " + Hibernate.isInitialized(ref));
        System.out.println("name: " + ref.getName());
        System.out.println("initialized: " + Hibernate.isInitialized(ref));
    }
}`,
      output: `class is proxy: true
initialized: false
id: 7
initialized: false
Hibernate: select c1_0.id,c1_0.name from Customer c1_0 where c1_0.id=?
name: Asha
initialized: true`,
      steps: [
        '`getReference` returns a proxy without touching the database.',
        'Asking for the id does not initialise it; the first other getter runs exactly one select.',
        '`getClass()` is a generated subclass, which is why `equals` must not compare classes with `==`.',
      ],
    },
    {
      title: 'Reproducing LazyInitializationException',
      level: 'intermediate',
      language: 'java',
      filename: 'LazyFailure.java',
      code: `import jakarta.persistence.*;

class LazyFailure {
    static Order loadOrder(EntityManagerFactory emf, long id) {
        try (EntityManager em = emf.createEntityManager()) {
            return em.find(Order.class, id);           // lines not loaded
        }                                              // context closed here
    }
    static void run(EntityManagerFactory emf) {
        Order order = loadOrder(emf, 1L);
        try {
            System.out.println(order.getLines().size());
        } catch (org.hibernate.LazyInitializationException e) {
            System.out.println("failed: " + e.getMessage());
        }
    }
}`,
      output: `Hibernate: select o1_0.id,o1_0.customer_id,o1_0.total from orders o1_0 where o1_0.id=?
failed: failed to lazily initialize a collection of role: Order.lines: could not initialize proxy - no Session`,
      steps: [
        '`find` loaded only the order; `lines` is an uninitialised `PersistentBag`.',
        '`size()` needs the database, but the `EntityManager` is already closed.',
        'The fix is not a longer session but loading the lines in `loadOrder`, for example with `join fetch`.',
      ],
    },
    {
      title: 'A service that returns a DTO',
      level: 'advanced',
      language: 'java',
      filename: 'OrderService.java',
      code: `import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;

record LineDto(String product, int quantity) { }
record OrderDto(long id, String customer, BigDecimal total, List<LineDto> lines) { }

@Service
class OrderService {
    private final OrderRepository orders;
    OrderService(OrderRepository orders) { this.orders = orders; }

    @Transactional(readOnly = true)
    public OrderDto detail(long id) {
        Order o = orders.findWithLines(id).orElseThrow(() -> new OrderNotFound(id));
        List<LineDto> lines = o.getLines().stream()
            .map(l -> new LineDto(l.getProduct(), l.getQuantity()))
            .toList();
        return new OrderDto(o.getId(), o.getCustomer().getName(), o.getTotal(), lines);
    }
}

interface OrderRepository extends org.springframework.data.jpa.repository.JpaRepository<Order, Long> {
    @org.springframework.data.jpa.repository.Query(
        "select o from Order o join fetch o.customer left join fetch o.lines where o.id = :id")
    java.util.Optional<Order> findWithLines(long id);
}`,
      output: `Hibernate: select o1_0.id,c1_0.id,c1_0.name,l1_0.order_id,l1_0.id,l1_0.product,l1_0.quantity,o1_0.total from orders o1_0 join Customer c1_0 on c1_0.id=o1_0.customer_id left join OrderLine l1_0 on o1_0.id=l1_0.order_id where o1_0.id=?`,
      steps: [
        'One query loads exactly what the DTO needs; there is nothing lazy left to trigger.',
        'The DTO is built inside the read-only transaction, so the controller never sees a proxy.',
        'With `open-in-view=false`, any lazy access added later in the controller fails in tests instead of silently running extra queries.',
      ],
    },
  ],
  lineByLine: [
    { code: 'return order; // from a @Transactional method, serialised later by Jackson', note: 'Serialisation touches lazy fields after the transaction. Return a DTO.' },
    { code: 'if (a.getClass() == b.getClass())', note: 'One of them may be a proxy subclass. Use `Hibernate.getClass(x)` or `instanceof`.' },
  ],
  realWorld: [
    'A REST controller that returns entities directly fails during JSON serialisation because the transaction ended in the service.',
  ],
  mistakes: [
    { mistake: 'Fixing `LazyInitializationException` with `hibernate.enable_lazy_load_no_trans=true`.', fix: 'It opens a new session per access, hides N+1 and breaks transactional consistency.' },
    { mistake: 'Relying on Open Session in View.', fix: 'Fetch in the service and turn it off.' },
    { mistake: 'Calling `toString()` that includes lazy collections in a log statement.', fix: 'Leave associations out of `toString`.' },
  ],
  bestPractices: [
    'Return DTOs from the service layer, built inside the transaction.',
    'Disable Open Session in View in Spring Boot (`spring.jpa.open-in-view=false`) so lazy loading outside transactions fails loudly in tests.',
    'Compare proxies with `instanceof` and getters, not with `getClass()` or direct field access.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Hibernate implement a lazy to-one association?', answer: 'With a proxy: a runtime subclass of the entity that holds the identifier and a link to the session. The first call of a method other than the id getter runs the select and fills the proxy.' },
    { level: 'beginner', question: 'What causes a `LazyInitializationException`?', answer: 'Accessing an uninitialised proxy or persistent collection after the persistence context that created it has been closed, so Hibernate has no session to run the query.' },
    { level: 'intermediate', question: 'What does Open Session in View do and why is it controversial?', answer: 'It keeps the persistence context open until the HTTP response is written, so lazy loading works in controllers and views. It hides missing fetches, runs queries outside transactions and holds a connection for the whole request.' },
    { level: 'intermediate', question: 'What is the difference between `Hibernate.initialize` and a fetch join?', answer: '`initialize` loads an association with an extra select after the entity is loaded; a fetch join loads it in the same SQL statement. For many parents, `initialize` in a loop recreates N+1.' },
    { level: 'advanced', question: 'Why should `equals` in an entity avoid `getClass()` comparisons?', answer: 'A lazily loaded reference is a proxy subclass, so `getClass()` differs from the real class and two representations of the same row would not be equal. Use `instanceof` and getters.' },
    { level: 'scenario', question: 'A JSON endpoint returns `could not initialize proxy - no Session` only for some customers. How do you investigate?', answer: 'Some customers reach a code path that touches an association not fetched in the service. I disable open-in-view locally, reproduce with that customer, find the lazy access and either fetch it in the query or map to a DTO inside the transaction.' },
    { level: 'production', question: 'A colleague proposes `enable_lazy_load_no_trans` to fix production errors quickly. What do you say?', answer: 'It makes each lazy access open its own short session, which hides N+1 queries, reads data outside the transaction and can mix inconsistent states. I would fix the fetching instead and add a test that fails on lazy access.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Reproduce and fix', task: 'Write a test that triggers `LazyInitializationException`, then fix it with a fetch join.', expected: 'The test passes with one SQL statement.' },
    { level: 'intermediate', title: 'DTO boundary', task: 'Change a controller that returns entities to return DTOs built in a read-only service method.', expected: 'The JSON no longer contains proxies or lazy fields.' },
    { level: 'advanced', title: 'Open-in-view off', task: 'Disable open-in-view and run all integration tests.', expected: 'Every failing access is fixed by fetching in the service.' },
  ],
  quiz: [
    { question: 'When does `LazyInitializationException` occur?', options: ['On every lazy access', 'On a lazy access after the session closed', 'When the database is down'], answer: 1, explanation: 'Inside an open persistence context, lazy access just runs a select.' },
    { question: 'What does `em.getReference` return?', options: ['A proxy that is not yet loaded', 'A loaded entity', 'A DTO'], answer: 0, explanation: 'The select runs on the first access to a non-id attribute.' },
    { question: 'What is the safest default for Spring Boot web applications?', options: ['open-in-view=true', 'enable_lazy_load_no_trans=true', 'open-in-view=false and DTOs'], answer: 2, explanation: 'Data access stays inside services and transactions.' },
  ],
  diagrams: [],
};
