import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'cascade-types',
  title: 'Cascade Types and Orphan Removal',
  level: 'intermediate',
  minutes: 15,
  summary: 'Passing operations on to dependent entities: the cascade types, the difference between `REMOVE` and `orphanRemoval`, and typical traps.',

  definition: [
    'A cascade passes an operation on the `EntityManager` from one entity on to the related ones.',
    '`orphanRemoval = true` deletes a dependent entity as soon as it is removed from the relationship.',
  ],
  why: [
    'Without a cascade, you would have to save each of the twenty items of an order individually. With an incorrect one, you delete half the database.',
  ],
  internals: [
    'Types: `PERSIST`, `MERGE`, `REMOVE`, `REFRESH`, `DETACH` and `ALL` for all of them.',
    'Cascades are only followed by operations on the `EntityManager`. Bulk commands in JPQL and SQL do not follow them.',
    '`REMOVE` takes effect when the parent is deleted. `orphanRemoval` also takes effect when only the connection is dissolved.',
    'For every deleted child, a separate `DELETE` arises. `ON DELETE CASCADE` in the database deletes all at once, but Hibernate does not notice.',
  ],
  syntax: [
    {
      title: 'Parent with dependent parts',
      level: 'beginner',
      language: 'java',
      code: `@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
private List<OrderItem> items = new ArrayList<>();`,
    },
    {
      title: 'Only saving',
      level: 'intermediate',
      language: 'java',
      code: `@ManyToMany(cascade = {CascadeType.PERSIST, CascadeType.MERGE})
private Set<Tag> tags = new HashSet<>();`,
    },
    {
      title: 'In the database',
      level: 'advanced',
      language: 'java',
      code: `@ManyToOne(fetch = FetchType.LAZY)
@OnDelete(action = OnDeleteAction.CASCADE)      // org.hibernate.annotations: creates ON DELETE CASCADE in the DDL
private Order order;`,
    },
  ],
  examples: [
    {
      title: 'With and without a cascade',
      level: 'beginner',
      language: 'java',
      filename: 'CascadePersist.java',
      code: `import jakarta.persistence.*;

class CascadePersist {
    static void run(EntityManagerFactory factory) {
        // Order.items has cascade = ALL, Invoice.order has none.
        factory.runInTransaction(em -> {
            Order order = new Order("Asha");
            order.addItem("Pen", 2);
            em.persist(order);                      // saves order and item
        });
        try {
            factory.runInTransaction(em -> em.persist(new Invoice(new Order("Ravi"))));
        } catch (RuntimeException e) {
            System.out.println(e.getClass().getSimpleName());
        }
    }
}`,
      output: `Hibernate: insert into orders (customer) values (?)
Hibernate: insert into order_items (order_id,product,quantity) values (?,?,?)
TransientPropertyValueException`,
      steps: [
        'The exact exception depends on the version; often it is wrapped in an `IllegalStateException` or a `RollbackException`.',
        'Its message is "object references an unsaved transient instance". The referenced order is not saved.',
        'The right solution is to save the order first. A cascade from invoice to order would be wrong here.',
      ],
    },
    {
      title: 'REMOVE versus orphanRemoval',
      level: 'intermediate',
      language: 'java',
      filename: 'OrphanModel.java',
      code: `import java.util.*;

public class OrphanModel {
    enum Setting { NONE, REMOVE, ORPHAN_REMOVAL }

    static List<String> removeParent(Setting s, List<String> children) {
        List<String> sql = new ArrayList<>();
        if (s == Setting.NONE) return List.of("foreign key violation");
        children.forEach(c -> sql.add("DELETE " + c));
        sql.add("DELETE order");
        return sql;
    }
    static List<String> removeFromList(Setting s, String child) {
        return s == Setting.ORPHAN_REMOVAL ? List.of("DELETE " + child) : List.of("UPDATE " + child + " SET order_id = NULL");
    }

    public static void main(String[] args) {
        for (Setting s : Setting.values()) {
            System.out.println(s + ": parent deleted -> " + removeParent(s, List.of("pen", "book")));
            System.out.println("  taken out of the relationship -> " + removeFromList(s, "pen"));
        }
    }
}`,
      output: `NONE: parent deleted -> [foreign key violation]
  taken out of the relationship -> [UPDATE pen SET order_id = NULL]
REMOVE: parent deleted -> [DELETE pen, DELETE book, DELETE order]
  taken out of the relationship -> [UPDATE pen SET order_id = NULL]
ORPHAN_REMOVAL: parent deleted -> [DELETE pen, DELETE book, DELETE order]
  taken out of the relationship -> [DELETE pen]`,
      runnable: true,
      steps: [
        'The model assumes that the owning side is also set to `null` when removing from the list.',
        'If the column is `NOT NULL`, the `UPDATE` fails. Then `orphanRemoval` is necessary.',
        '`orphanRemoval` behaves like `REMOVE` when the parent is deleted.',
      ],
    },
    {
      title: 'A dangerous cascade',
      level: 'advanced',
      language: 'java',
      filename: 'CascadeGraph.java',
      code: `import java.util.*;

public class CascadeGraph {
    private final Map<String, List<String>> remove = new LinkedHashMap<>();
    void cascadeRemove(String from, String... to) { remove.put(from, List.of(to)); }

    Set<String> deletedWith(String start) {
        Set<String> deleted = new LinkedHashSet<>();
        Deque<String> open = new ArrayDeque<>(List.of(start));
        while (!open.isEmpty()) {
            String next = open.pop();
            if (deleted.add(next)) remove.getOrDefault(next, List.of()).forEach(open::push);
        }
        return deleted;
    }

    public static void main(String[] args) {
        CascadeGraph wrong = new CascadeGraph();
        wrong.cascadeRemove("comment", "author");                       // ALL on @ManyToOne
        wrong.cascadeRemove("author", "article 1", "article 2");
        wrong.cascadeRemove("article 1", "comment", "other comment");
        System.out.println("wrong: " + wrong.deletedWith("comment"));

        CascadeGraph right = new CascadeGraph();
        right.cascadeRemove("article 1", "comment", "other comment");
        System.out.println("right: " + right.deletedWith("comment") + ", " + right.deletedWith("article 1"));
    }
}`,
      output: `wrong: [comment, author, article 2, article 1, other comment]
right: [comment], [article 1, other comment, comment]`,
      runnable: true,
      steps: [
        'Deleting one single comment deletes the author with all articles. A single `ALL` on the wrong side is enough for this.',
        'Cascades continue along the chain, because each deleted entity triggers its own.',
        'Draw the direction of the cascades for your model. They should form a tree from top to bottom.',
      ],
    },
  ],
  lineByLine: [
    { code: 'cascade = CascadeType.ALL on @ManyToOne', note: 'Deletes the parent if a child is deleted. Never appropriate.' },
  ],
  realWorld: [
    'Order → items: `ALL` and `orphanRemoval`. Order → customer: no cascade, because a customer exists independently.',
  ],
  mistakes: [
    { mistake: 'Expecting a cascade to work with `delete from Order`.', fix: 'Bulk commands ignore cascades; use `ON DELETE CASCADE` or delete the children first.' },
    { mistake: 'Deleting a child with `em.remove(item)` while it is still in the list of the parent.', fix: 'Hibernate saves it again through the cascade; remove it from the list.' },
    { mistake: 'Cascading the deletion of 100,000 children.', fix: 'Each one becomes a separate `DELETE`; use a bulk command.' },
  ],
  bestPractices: [
    'Only cascade from parent to child, and only if the child belongs to exactly one parent.',
    'Never cascade on `@ManyToOne`, never `REMOVE` on `@ManyToMany`.',
    'First state only what you need, for example `PERSIST`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a cascade in JPA?', answer: 'The passing on of an operation such as `persist` or `remove` from an entity to its related entities.' },
    { level: 'beginner', question: 'Which cascade types are there?', answer: '`PERSIST`, `MERGE`, `REMOVE`, `REFRESH`, `DETACH`, and `ALL`, which combines all of them.' },
    { level: 'intermediate', question: 'What is the difference between `CascadeType.REMOVE` and `orphanRemoval`?', answer: '`REMOVE` deletes children if the parent is deleted. `orphanRemoval` additionally deletes a child that is only taken out of the relationship.' },
    { level: 'intermediate', question: 'What does "object references an unsaved transient instance" mean?', answer: 'During the flush, a managed object refers to a new object that has not been saved. Either it is saved beforehand, or with a genuine parent-child relationship, a `PERSIST` cascade is set.' },
    { level: 'advanced', question: 'JPA cascade or `ON DELETE CASCADE`?', answer: 'The JPA cascade calls callbacks and keeps the context consistent, but costs one command per child. The database rule is fast and also applies outside the application. With large quantities, I use the latter and clear the context.' },
    { level: 'scenario', question: 'A list of items is sent completely by the client and is to replace the stored one. How do you implement this?', answer: 'I compare by id: update existing ones, add new ones, remove missing ones through the helper method. With `orphanRemoval`, the latter are deleted. Replacing the whole list would delete and insert everything again and would change the ids.' },
    { level: 'production', question: 'After a release, customers have disappeared whose last order was deleted. What do you look for?', answer: 'A cascade from the order to the customer, usually `ALL` on `@ManyToOne`. I stop the function, restore the data from the backup, remove the cascade, and add a test and a foreign key without `CASCADE` as a safeguard.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Parent with children', task: 'Configure `Article` and `Comment` and test saving, deleting and removing from the list.', expected: 'All three cases produce the expected SQL commands.' },
    { level: 'intermediate', title: 'Comparing the deletion', task: 'Delete a parent with 1,000 children once by cascade and once by `ON DELETE CASCADE`.', expected: 'The log shows 1,001 commands compared with one.' },
    { level: 'advanced', title: 'Cascade review', task: 'Examine all `cascade` settings of an existing model.', expected: 'You have a list with those that point upwards or to shared objects, and a suggestion for each.' },
  ],
  quiz: [
    { question: 'Where is `CascadeType.ALL` appropriate?', options: ['From the order to its items', 'From the item to the order', 'From the article to shared tags'], answer: 0, explanation: 'Only dependent children may follow the parent completely.' },
    { question: 'What does `orphanRemoval` do in addition to `REMOVE`?', options: ['It deletes the parent', 'It deletes children that are taken out of the relationship', 'It speeds up queries'], answer: 1, explanation: 'Children without a parent are then not left behind.' },
    { question: 'Does a cascade apply to `delete from Order o`?', options: ['Yes, always', 'Only with ALL', 'No'], answer: 2, explanation: 'Bulk commands go directly to the database.' },
  ],
  diagrams: [],
};
