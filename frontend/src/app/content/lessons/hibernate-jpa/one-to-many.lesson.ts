import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'one-to-many',
  title: 'One-to-Many and Many-to-One',
  level: 'intermediate',
  minutes: 20,
  summary: 'The most frequent relationship: many records refer to one, with helper methods for both directions, and the limits of large collections.',

  definition: [
    '`@ManyToOne` is on the side of the many and contains the foreign key. `@OneToMany(mappedBy = …)` is the opposite direction.',
    'Example: an order has many items, every item belongs to one order.',
  ],
  why: [
    'Orders and items, departments and employees, articles and comments: this relationship occurs in almost every model.',
  ],
  internals: [
    '`@ManyToOne` is loaded EAGERLY by default, `@OneToMany` LAZILY. The first must therefore be set to `LAZY` explicitly.',
    'A collection should be initialised immediately. Hibernate replaces it with its own implementation when loading.',
    '`List` without `@OrderColumn` is treated as an unordered "bag". Two bags cannot be loaded at once with `join fetch` (`MultipleBagFetchException`).',
    'Adding to a bag needs no loading, while `Set.add` must first load the content to recognise duplicates.',
  ],
  syntax: [
    {
      title: 'The many side',
      level: 'beginner',
      language: 'java',
      code: `@ManyToOne(fetch = FetchType.LAZY, optional = false)
@JoinColumn(name = "order_id")
private Order order;`,
    },
    {
      title: 'The one side',
      level: 'intermediate',
      language: 'java',
      code: `@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
@OrderBy("position")
private List<OrderItem> items = new ArrayList<>();`,
    },
    {
      title: 'Paging instead of a collection',
      level: 'advanced',
      language: 'java',
      code: `em.createQuery("select o from Order o where o.customer.id = :id order by o.id desc", Order.class)
  .setParameter("id", customerId).setMaxResults(20).getResultList();`,
    },
  ],
  examples: [
    {
      title: 'Order with items',
      level: 'beginner',
      language: 'java',
      filename: 'OrderEntities.java',
      code: `import jakarta.persistence.*;
import java.util.*;

@Entity @Table(name = "orders") class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private String customer;
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();
    protected Order() { }
    Order(String customer) { this.customer = customer; }

    OrderItem addItem(String product, int quantity) {
        OrderItem item = new OrderItem(this, product, quantity);
        items.add(item);
        return item;
    }
    void removeItem(OrderItem item) { if (items.remove(item)) item.detachFromOrder(); }
    List<OrderItem> getItems() { return Collections.unmodifiableList(items); }
}
@Entity @Table(name = "order_items") class OrderItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "order_id") private Order order;
    private String product;
    private int quantity;
    protected OrderItem() { }
    OrderItem(Order order, String product, int quantity) { this.order = order; this.product = product; this.quantity = quantity; }
    void detachFromOrder() { order = null; }
}
// Order order = new Order("Asha"); order.addItem("Pen", 3); order.addItem("Notebook", 1); em.persist(order);`,
      output: `Hibernate: insert into orders (customer) values (?)
Hibernate: insert into order_items (order_id,product,quantity) values (?,?,?)
Hibernate: insert into order_items (order_id,product,quantity) values (?,?,?)`,
      steps: [
        'Saving the order is enough, because `cascade` passes the operation on to the items.',
        'An item can only be created through the order. A foreign key is therefore never missing.',
        '`orphanRemoval` deletes an item from the table as soon as it is removed from the list.',
      ],
    },
    {
      title: 'Keeping both directions consistent',
      level: 'intermediate',
      language: 'java',
      filename: 'Bidirectional.java',
      code: `import java.util.*;

public class Bidirectional {
    static class Department {
        final String name;
        private final List<Employee> employees = new ArrayList<>();
        Department(String name) { this.name = name; }
        void add(Employee e) {
            if (e.department == this) return;
            if (e.department != null) e.department.employees.remove(e);     // moving: remove from the old one
            employees.add(e);
            e.department = this;
        }
        void remove(Employee e) { if (employees.remove(e)) e.department = null; }
        @Override public String toString() { return name + employees; }
    }
    static class Employee {
        final String name; Department department;
        Employee(String name) { this.name = name; }
        @Override public String toString() { return name; }                 // not the department: otherwise an endless loop
    }

    public static void main(String[] args) {
        Department it = new Department("IT"), sales = new Department("Sales");
        Employee asha = new Employee("Asha"), ravi = new Employee("Ravi");
        it.add(asha); it.add(ravi);
        sales.add(ravi);
        sales.add(ravi);
        System.out.println(it + " " + sales);
        sales.remove(ravi);
        System.out.println(sales + " " + ravi.department);
    }
}`,
      output: `IT[Asha] Sales[Ravi]
Sales[] null`,
      runnable: true,
      steps: [
        'Without the line for moving, Ravi would be in two lists, although the foreign key can only point to one department.',
        'Adding twice does not do any harm.',
        '`toString` only goes in one direction.',
      ],
    },
    {
      title: 'Large collections',
      level: 'advanced',
      language: 'java',
      filename: 'BigCollection.java',
      code: `import jakarta.persistence.*;
import java.util.*;

@Entity class Customer {
    @Id @GeneratedValue private Long id;
    private String name;
    // Deliberately no List<Order>: it could contain 200,000 entries.
    Long getId() { return id; }
}
class CustomerOrders {
    private final EntityManager em;
    CustomerOrders(EntityManager em) { this.em = em; }

    record Line(Long id, java.time.LocalDate placedOn, long totalCents) { }

    List<Line> latest(long customerId, Long beforeId, int size) {
        return em.createQuery("""
                select new CustomerOrders$Line(o.id, o.placedOn, o.totalCents) from CustomerOrder o
                where o.customer.id = :customer and (:before is null or o.id < :before)
                order by o.id desc""", Line.class)
            .setParameter("customer", customerId).setParameter("before", beforeId)
            .setMaxResults(size).getResultList();
    }
    long count(long customerId) {
        return em.createQuery("select count(o) from CustomerOrder o where o.customer.id = :customer", Long.class)
            .setParameter("customer", customerId).getSingleResult();
    }
}`,
      output: `customer.getOrders().size() with 200,000 orders: loads 200,000 entities
count(customerId): one number
latest(customerId, null, 20): 20 rows`,
      steps: [
        'Anyone who maps the collection will sooner or later call `size()` or iterate over it.',
        'The projection only loads three columns and creates no managed objects.',
        '`o.customer.id` uses the foreign key column directly and needs no join.',
        '`CustomerOrder` is an entity with the fields `customer`, `placedOn` and `totalCents`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private List<OrderItem> items;', note: 'Without initialisation, `addItem` on a new object leads to a `NullPointerException`.' },
  ],
  realWorld: [
    'An order with 5 items suits a collection. A customer with 200,000 orders does not: there, a paged query is right.',
  ],
  mistakes: [
    { mistake: 'Leaving `@ManyToOne` at its default.', fix: 'It is EAGER and loads the parent each time; set `LAZY`.' },
    { mistake: 'Replacing the collection with `setItems(new ArrayList<>())` when using `orphanRemoval`.', fix: 'Hibernate loses track; change the existing list with `clear()` and `addAll()`.' },
    { mistake: 'Two lists with `join fetch` in one query.', fix: '`MultipleBagFetchException` or a Cartesian product; load the second one separately.' },
  ],
  bestPractices: [
    '`fetch = FetchType.LAZY` on every `@ManyToOne`.',
    'Helper methods `addItem` and `removeItem` that set both sides.',
    'Only map collections that remain small and belong to the owner.',
  ],
  interview: [
    { level: 'beginner', question: 'Which side of a one-to-many relationship has the foreign key?', answer: 'The many side. Every item stores the id of its order; the order itself has no column for its items.' },
    { level: 'beginner', question: 'What are the default settings for loading?', answer: '`@ManyToOne` and `@OneToOne` are EAGER, `@OneToMany` and `@ManyToMany` are LAZY.' },
    { level: 'intermediate', question: 'Why helper methods such as `addItem`?', answer: 'They set both directions of the relationship in one place. Otherwise, one side is easily forgotten and either the foreign key or the object in memory is wrong.' },
    { level: 'intermediate', question: '`List` or `Set` for a `@OneToMany`?', answer: 'A list is simple and cheap when adding. A set prevents duplicates and permits several `join fetch`, but needs a correct `equals`/`hashCode` and loads the content when adding.' },
    { level: 'advanced', question: 'When do you not map a collection?', answer: 'If it can become large or is always needed filtered and paged. Then only the `@ManyToOne` side remains, and queries deliver sections.' },
    { level: 'scenario', question: 'After removing an item from the list, it is still in the database. What can be missing?', answer: 'Either `orphanRemoval` is missing, or only the list was changed without the owning side being set to `null`. Without both, the foreign key remains unchanged.' },
    { level: 'production', question: 'An endpoint for a customer takes 12 seconds for one single major customer. How do you proceed?', answer: 'In the SQL log, I see that the entire order collection is loaded. I replace it with a paged projection, put an index on customer and id, and remove the collection from the entity.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Article and comments', task: 'Map both classes with helper methods, cascade and `orphanRemoval`.', expected: 'Adding, removing and saving lead to exactly the expected SQL commands.' },
    { level: 'intermediate', title: 'Moving', task: 'Write a test that moves an employee from one department to another.', expected: 'Both lists and the foreign key are right after reloading.' },
    { level: 'advanced', title: 'Paging', task: 'Replace a collection with 10,000 entries with a query with keyset paging.', expected: 'Each page needs one query, and memory consumption no longer depends on the total number.' },
  ],
  quiz: [
    { question: 'What is the loading default for `@ManyToOne`?', options: ['EAGER', 'LAZY', 'Not loaded'], answer: 0, explanation: 'Therefore, state `fetch = FetchType.LAZY`.' },
    { question: 'Which command arises when an item is removed with `orphanRemoval`?', options: ['UPDATE', 'DELETE', 'None'], answer: 1, explanation: 'The item is not viable without the order.' },
    { question: 'What suits a customer with 200,000 orders?', options: ['A List with EAGER', 'A Set', 'A paged query'], answer: 2, explanation: 'Collections are always loaded completely.' },
  ],
  diagrams: [],
};
