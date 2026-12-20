import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'dao-pattern',
  title: 'DAO Pattern',
  level: 'intermediate',
  minutes: 20,
  summary: 'Separating data access from the business logic: an interface that describes the access, an implementation with JDBC, and one in memory for tests.',

  definition: [
    'A DAO (data access object) encapsulates all accesses to a kind of data behind an interface.',
    'The business logic knows methods such as `findById` and `save`, but no SQL.',
  ],
  why: [
    'If SQL is scattered over the whole application, every change to a table becomes a search. And the logic can only be tested with a database.',
  ],
  internals: [
    'The interface belongs to the side of the business logic, the implementation to the infrastructure.',
    'A repository goes one step further: it acts like a collection of domain objects and works with complete units (aggregates) instead of tables.',
    'Technical exceptions such as `SQLException` are translated at the boundary into exceptions of your own.',
  ],
  syntax: [
    {
      title: 'Interface',
      level: 'beginner',
      language: 'java',
      code: `public interface ProductDao {
    Optional<Product> findById(long id);
    List<Product> findAll();
    Product save(Product product);
    boolean deleteById(long id);
}`,
    },
    {
      title: 'Use in the service',
      level: 'intermediate',
      language: 'java',
      code: `class PriceService {
    private final ProductDao products;
    PriceService(ProductDao products) { this.products = products; }
}`,
    },
    {
      title: 'Translating an exception',
      level: 'advanced',
      language: 'java',
      code: `catch (SQLException e) {
    if ("23505".equals(e.getSQLState())) throw new DuplicateSkuException(product.sku(), e);
    throw new DataAccessException("saving product failed", e);
}`,
    },
  ],
  examples: [
    {
      title: 'Logic against an interface',
      level: 'beginner',
      language: 'java',
      filename: 'DaoBasics.java',
      code: `import java.util.*;

public class DaoBasics {
    record Product(Long id, String name, int cents) {
        Product withId(long newId) { return new Product(newId, name, cents); }
        Product withCents(int newCents) { return new Product(id, name, newCents); }
    }
    interface ProductDao {
        Optional<Product> findById(long id);
        List<Product> findAll();
        Product save(Product product);
    }
    static class InMemoryProductDao implements ProductDao {
        private final Map<Long, Product> data = new TreeMap<>();
        private long nextId = 1;
        public Optional<Product> findById(long id) { return Optional.ofNullable(data.get(id)); }
        public List<Product> findAll() { return List.copyOf(data.values()); }
        public Product save(Product product) {
            Product stored = product.id() == null ? product.withId(nextId++) : product;
            data.put(stored.id(), stored);
            return stored;
        }
    }
    static class PriceService {
        private final ProductDao products;
        PriceService(ProductDao products) { this.products = products; }
        Product raise(long id, int percent) {
            Product p = products.findById(id).orElseThrow(() -> new NoSuchElementException("product " + id));
            return products.save(p.withCents(p.cents() + p.cents() * percent / 100));
        }
    }

    public static void main(String[] args) {
        ProductDao dao = new InMemoryProductDao();
        dao.save(new Product(null, "Pen", 150));
        dao.save(new Product(null, "Notebook", 450));
        PriceService service = new PriceService(dao);
        System.out.println(service.raise(2, 10));
        System.out.println(dao.findAll());
        try { service.raise(9, 10); } catch (NoSuchElementException e) { System.out.println("missing: " + e.getMessage()); }
    }
}`,
      output: `Product[id=2, name=Notebook, cents=495]
[Product[id=1, name=Pen, cents=150], Product[id=2, name=Notebook, cents=495]]
missing: product 9`,
      runnable: true,
      steps: [
        '`PriceService` does not contain a single word of SQL and runs without a database.',
        'The in-memory implementation serves for tests and for the first version of the application.',
        '`save` distinguishes between new and existing objects by the missing id.',
      ],
    },
    {
      title: 'Implementation with JDBC',
      level: 'intermediate',
      language: 'java',
      filename: 'JdbcProductDao.java',
      code: `import java.sql.*;
import java.util.*;
import javax.sql.DataSource;

public class JdbcProductDao implements ProductDao {
    private static final String COLUMNS = "id, name, price_cents";
    private final DataSource dataSource;
    public JdbcProductDao(DataSource dataSource) { this.dataSource = dataSource; }

    @Override public Optional<Product> findById(long id) {
        return query("SELECT " + COLUMNS + " FROM products WHERE id = ?", id).stream().findFirst();
    }
    @Override public List<Product> findAll() {
        return query("SELECT " + COLUMNS + " FROM products ORDER BY id LIMIT 500");
    }
    @Override public Product save(Product product) {
        return product.id() == null ? insert(product) : update(product);
    }

    private Product insert(Product product) {
        try (Connection c = dataSource.getConnection();
             PreparedStatement s = c.prepareStatement("INSERT INTO products (name, price_cents) VALUES (?, ?)", Statement.RETURN_GENERATED_KEYS)) {
            s.setString(1, product.name());
            s.setInt(2, product.cents());
            s.executeUpdate();
            try (ResultSet keys = s.getGeneratedKeys()) { keys.next(); return product.withId(keys.getLong("id")); }
        } catch (SQLException e) { throw new DataAccessException("inserting product failed", e); }
    }
    private Product update(Product product) {
        try (Connection c = dataSource.getConnection();
             PreparedStatement s = c.prepareStatement("UPDATE products SET name = ?, price_cents = ? WHERE id = ?")) {
            s.setString(1, product.name());
            s.setInt(2, product.cents());
            s.setLong(3, product.id());
            if (s.executeUpdate() == 0) throw new NoSuchElementException("product " + product.id());
            return product;
        } catch (SQLException e) { throw new DataAccessException("updating product failed", e); }
    }
    private List<Product> query(String sql, Object... parameters) {
        try (Connection c = dataSource.getConnection(); PreparedStatement s = c.prepareStatement(sql)) {
            for (int i = 0; i < parameters.length; i++) s.setObject(i + 1, parameters[i]);
            try (ResultSet r = s.executeQuery()) {
                List<Product> result = new ArrayList<>();
                while (r.next()) result.add(new Product(r.getLong("id"), r.getString("name"), r.getInt("price_cents")));
                return result;
            }
        } catch (SQLException e) { throw new DataAccessException("reading products failed", e); }
    }
}
class DataAccessException extends RuntimeException {
    DataAccessException(String message, Throwable cause) { super(message, cause); }
}`,
      output: `The PriceService from the first example works with this class without any change.`,
      steps: [
        '`ProductDao` and `Product` are the types from the first example, here as separate files.',
        'The constant `COLUMNS` is a fixed text from the source code, therefore joining is harmless.',
        '`SQLException` does not leave the class. The cause is preserved and appears in the log.',
      ],
    },
    {
      title: 'The same test for both implementations',
      level: 'advanced',
      language: 'java',
      filename: 'DaoContract.java',
      code: `import java.util.*;
import java.util.function.Supplier;

public class DaoContract {
    record User(Long id, String email) { }
    interface UserDao {
        User save(User user);
        Optional<User> findByEmail(String email);
    }
    static class DuplicateEmail extends RuntimeException { DuplicateEmail(String e) { super(e); } }

    static class CorrectDao implements UserDao {
        private final Map<String, User> byEmail = new HashMap<>();
        public User save(User u) {
            User stored = new User((long) byEmail.size() + 1, u.email().toLowerCase(Locale.ROOT));
            if (byEmail.putIfAbsent(stored.email(), stored) != null) throw new DuplicateEmail(stored.email());
            return stored;
        }
        public Optional<User> findByEmail(String e) { return Optional.ofNullable(byEmail.get(e.toLowerCase(Locale.ROOT))); }
    }
    static class CarelessDao implements UserDao {
        private final List<User> users = new ArrayList<>();
        public User save(User u) { User s = new User(users.size() + 1L, u.email()); users.add(s); return s; }
        public Optional<User> findByEmail(String e) { return users.stream().filter(u -> u.email().equals(e)).findFirst(); }
    }

    /** Describes the behaviour that every implementation must fulfil. */
    static List<String> violations(Supplier<UserDao> factory) {
        List<String> problems = new ArrayList<>();
        UserDao dao = factory.get();
        if (dao.save(new User(null, "Asha@example.com")).id() == null) problems.add("no id assigned");
        if (dao.findByEmail("asha@example.com").isEmpty()) problems.add("search is case-sensitive");
        if (dao.findByEmail("nobody@example.com").isPresent()) problems.add("finds missing user");
        try { dao.save(new User(null, "asha@example.com")); problems.add("duplicate accepted"); } catch (DuplicateEmail expected) { }
        return problems;
    }

    public static void main(String[] args) {
        System.out.println("CorrectDao: " + violations(CorrectDao::new));
        System.out.println("CarelessDao: " + violations(CarelessDao::new));
    }
}`,
      output: `CorrectDao: []
CarelessDao: [search is case-sensitive, duplicate accepted]`,
      runnable: true,
      steps: [
        'A substitute in memory is only useful if it behaves like the real one. A shared test ensures this.',
        'In the project, the same contract runs against the JDBC implementation with a real database, for example with Testcontainers.',
        'The example finds exactly the two differences that would otherwise only appear in production.',
      ],
    },
  ],
  lineByLine: [
    { code: 'interface ProductRepository extends JpaRepository<Product, Long>', note: 'Spring Data generates the implementation from the interface. `findByNameContaining` even becomes a query from the name.' },
  ],
  realWorld: [
    'In Spring Data, you only write the interface; the implementation is generated at runtime. The idea is the same.',
  ],
  mistakes: [
    { mistake: 'Passing `Connection` or `ResultSet` through the interface.', fix: 'The technology then shows again; only domain types belong there.' },
    { mistake: 'Writing business rules in the DAO.', fix: 'The DAO stores and reads; decisions belong in the service.' },
    { mistake: 'A generic DAO for everything with 30 methods.', fix: 'Offer only what is needed.' },
  ],
  bestPractices: [
    'Name the methods according to their meaning in the domain: `findOverdue()` instead of `selectWhereDateLessThan`.',
    'Return `Optional` for individual objects and lists for several, never `null`.',
    'Leave transactions to the service layer, because one transaction often covers several DAOs.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the DAO pattern?', answer: 'A class behind an interface that bundles all accesses to one kind of data. The rest of the application knows neither SQL nor the database.' },
    { level: 'beginner', question: 'Which advantages does the interface have?', answer: 'The implementation can be exchanged, for example for tests in memory. And the business logic depends on an abstraction instead of on JDBC.' },
    { level: 'intermediate', question: 'What is the difference between a DAO and a repository?', answer: 'A DAO is oriented towards tables and operations, a repository towards the domain: it behaves like a collection of aggregates and can use several tables or DAOs internally. In practice, the terms are often mixed.' },
    { level: 'intermediate', question: 'Why do you translate `SQLException` into an exception of your own?', answer: 'Otherwise all callers depend on JDBC and must handle a checked exception that they cannot solve. Your own types express domain cases, such as a duplicate email address.' },
    { level: 'advanced', question: 'A service uses two DAOs in one transaction. How do both get the same connection?', answer: 'Either the connection is passed as a parameter, or it is bound to the thread by a transaction manager. Spring does the latter; `DataSourceUtils` then returns the same connection for both.' },
    { level: 'scenario', question: 'You take over a project with SQL in the controllers. How do you introduce DAOs without a big rewrite?', answer: 'Step by step: for one table, I create an interface with the methods really used, move the SQL unchanged, secure it with integration tests, and then convert the next place. Improvements to the SQL follow separately.' },
    { level: 'production', question: 'The tests with the in-memory DAO are green, but in production there are duplicate entries. What was missing?', answer: 'A unique constraint in the database and a contract test that runs against the real implementation. The substitute could not show the behaviour under simultaneous access.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Own DAO', task: 'Write interface, in-memory and JDBC implementation for `Customer`.', expected: 'The main program can be switched from one to the other by changing a single line.' },
    { level: 'intermediate', title: 'Contract test', task: 'Write five behavioural rules as tests that run against both implementations.', expected: 'If you remove the unique constraint, only the JDBC variant fails.' },
    { level: 'advanced', title: 'Translating errors', task: 'Map SQLState 23505 and 23503 to exceptions of your own.', expected: 'The caller can distinguish "already exists" from "referenced record is missing" without knowing SQL.' },
  ],
  quiz: [
    { question: 'What does the interface of a DAO not contain?', options: ['findById', 'ResultSet', 'save'], answer: 1, explanation: 'JDBC types in the interface would cancel the separation.' },
    { question: 'Where does the transaction boundary belong?', options: ['In each DAO method', 'In the controller template', 'In the service layer'], answer: 2, explanation: 'Only it knows which operations belong together.' },
    { question: 'Why a contract test for both implementations?', options: ['So that the substitute behaves like the real one', 'To double the coverage', 'Because Java requires it'], answer: 0, explanation: 'Otherwise tests prove something that does not apply in production.' },
  ],
  diagrams: [],
};
