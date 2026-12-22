import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'resultset',
  title: 'ResultSet',
  level: 'intermediate',
  minutes: 20,
  summary: 'Going through result rows with the cursor, reading columns with the right type, handling `NULL`, and turning rows into objects.',

  definition: [
    'A `ResultSet` is the result of a query. A cursor points to the current row.',
    'At the beginning, the cursor is before the first row. `next()` moves it forward and returns `false` when there are no more rows.',
  ],
  why: [
    'SQL delivers rows and columns, whereas the program needs objects. This is where the translation happens, and it is a frequent source of errors.',
  ],
  internals: [
    'Columns are read by name or by position (from 1). Names refer to the alias in the `SELECT`.',
    'Primitive methods such as `getInt` return 0 for `NULL`. Only `wasNull()` afterwards or `getObject(name, Integer.class)` shows the difference.',
    'The default result is `TYPE_FORWARD_ONLY` and `CONCUR_READ_ONLY`: only forwards, only reading.',
    'The `ResultSet` becomes unusable as soon as its statement or the connection is closed.',
  ],
  syntax: [
    {
      title: 'Several rows',
      level: 'beginner',
      language: 'java',
      code: `while (rows.next()) {
    System.out.println(rows.getLong("id") + " " + rows.getString("name"));
}`,
    },
    {
      title: 'At most one row',
      level: 'intermediate',
      language: 'java',
      code: `return rows.next() ? Optional.of(mapProduct(rows)) : Optional.empty();`,
    },
    {
      title: 'Reading NULL correctly',
      level: 'advanced',
      language: 'java',
      code: `Integer stock = rows.getObject("stock", Integer.class);
LocalDate delivery = rows.getObject("delivery_date", LocalDate.class);
int raw = rows.getInt("stock");
boolean missing = rows.wasNull();           // always immediately after reading`,
    },
  ],
  examples: [
    {
      title: 'Rows become objects',
      level: 'beginner',
      language: 'java',
      filename: 'ProductList.java',
      code: `import java.sql.*;
import java.util.*;

public class ProductList {
    record Product(long id, String name, int priceCents, Integer stock) { }

    static Product map(ResultSet row) throws SQLException {
        return new Product(row.getLong("id"), row.getString("name"), row.getInt("price_cents"), row.getObject("stock", Integer.class));
    }

    static List<Product> findAll(Connection connection) throws SQLException {
        String sql = "SELECT id, name, price_cents, stock FROM products ORDER BY id";
        try (PreparedStatement statement = connection.prepareStatement(sql); ResultSet rows = statement.executeQuery()) {
            List<Product> products = new ArrayList<>();
            while (rows.next()) products.add(map(rows));
            return products;
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:postgresql://localhost:5432/shop", "shop", System.getenv("DB_PASSWORD"))) {
            findAll(c).forEach(System.out::println);
        }
    }
}`,
      output: `Product[id=1, name=Pen, priceCents=150, stock=40]
Product[id=2, name=Notebook, priceCents=450, stock=null]`,
      steps: [
        'The method `map` only knows one row. It is suitable for every query that returns these columns.',
        '`stock` is an `Integer`, so that "unknown" does not become 0.',
        'The list is complete before the connection is closed.',
      ],
    },
    {
      title: 'The cursor and NULL without a database',
      level: 'intermediate',
      language: 'java',
      filename: 'CursorModel.java',
      code: `import java.util.*;

public class CursorModel {
    /** Small model of a ResultSet, so that the behaviour can be seen without a server. */
    static class Rows {
        private final List<Map<String, Object>> data;
        private int position = -1;
        private boolean lastWasNull;
        Rows(List<Map<String, Object>> data) { this.data = data; }
        boolean next() { return ++position < data.size(); }
        private Object read(String column) {
            if (position < 0) throw new IllegalStateException("before the first row: call next()");
            if (position >= data.size()) throw new IllegalStateException("after the last row");
            if (!data.get(position).containsKey(column)) throw new IllegalArgumentException("unknown column " + column);
            Object value = data.get(position).get(column);
            lastWasNull = value == null;
            return value;
        }
        String getString(String column) { return (String) read(column); }
        int getInt(String column) { Object v = read(column); return v == null ? 0 : (Integer) v; }
        boolean wasNull() { return lastWasNull; }
    }
    static Map<String, Object> row(String name, Integer stock) {
        Map<String, Object> row = new HashMap<>();
        row.put("name", name); row.put("stock", stock);
        return row;
    }

    public static void main(String[] args) {
        Rows rows = new Rows(List.of(row("Pen", 0), row("Notebook", null)));
        try { rows.getString("name"); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
        while (rows.next()) {
            int stock = rows.getInt("stock");
            boolean unknown = rows.wasNull();
            System.out.println(rows.getString("name") + " " + stock + (unknown ? " (NULL)" : " (really zero)"));
        }
        try { rows.getString("name"); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `before the first row: call next()
Pen 0 (really zero)
Notebook 0 (NULL)
after the last row`,
      runnable: true,
      steps: [
        'This is a simplified model, not the real interface. The real one throws an `SQLException` at the same points.',
        '`getInt` returns 0 in both cases. Only `wasNull` makes the difference visible.',
        '`wasNull` refers to the column read last, therefore it is stored immediately.',
      ],
    },
    {
      title: 'Joins: many rows, few objects',
      level: 'advanced',
      language: 'java',
      filename: 'OrderWithItems.java',
      code: `import java.util.*;

public class OrderWithItems {
    record Row(long orderId, String customer, Long itemId, String product) { }      // stands for a result row
    record Item(long id, String product) { }
    record Order(long id, String customer, List<Item> items) { }

    /** SELECT o.id, o.customer, i.id AS item_id, i.product FROM orders o LEFT JOIN items i ON i.order_id = o.id ORDER BY o.id, i.id */
    static List<Order> collect(Iterable<Row> rows) {
        Map<Long, Order> orders = new LinkedHashMap<>();
        for (Row row : rows) {
            Order order = orders.computeIfAbsent(row.orderId(), id -> new Order(id, row.customer(), new ArrayList<>()));
            if (row.itemId() != null) order.items().add(new Item(row.itemId(), row.product()));
        }
        return List.copyOf(orders.values());
    }

    public static void main(String[] args) {
        List<Row> rows = List.of(
            new Row(1, "Asha", 10L, "Pen"),
            new Row(1, "Asha", 11L, "Notebook"),
            new Row(2, "Ravi", null, null));
        for (Order order : collect(rows)) {
            System.out.println(order.id() + " " + order.customer() + " " + order.items().stream().map(Item::product).toList());
        }
    }
}`,
      output: `1 Asha [Pen, Notebook]
2 Ravi []`,
      runnable: true,
      steps: [
        'A join repeats the order for each item. The map ensures that only one object is created for each.',
        'With `LEFT JOIN`, the columns of the item are `NULL` if there is none. Without the check, an empty item would be created.',
        'One query replaces one query per order. ORMs do the same with a fetch join.',
      ],
    },
  ],
  lineByLine: [
    { code: 'rows.getObject("created_at", OffsetDateTime.class)', note: 'Supported since JDBC 4.2. Saves the detour through `java.sql.Timestamp`.' },
    { code: 'rows.getString("name") with two tables', note: 'If both have a column `name`, give them an alias: `c.name AS customer_name`.' },
  ],
  realWorld: [
    '`JdbcTemplate` from Spring takes over the loop and only asks you for a `RowMapper`, that is, the translation of one row.',
  ],
  mistakes: [
    { mistake: 'Reading before calling `next()`.', fix: 'Even with only one expected row, `next()` is necessary.' },
    { mistake: 'Returning the `ResultSet` from a method that closes the connection.', fix: 'Read everything into objects, or pass in a function that processes each row.' },
    { mistake: 'Loading a million rows into a list.', fix: 'Limit with `LIMIT`, or set a fetch size and process row by row.' },
  ],
  bestPractices: [
    'Never pass a `ResultSet` out of a method. Return a list of objects.',
    'State the required columns in the `SELECT` and not `*`.',
    'Put the translation of a row into a method of its own and reuse it.',
  ],
  interview: [
    { level: 'beginner', question: 'Where is the cursor directly after `executeQuery`?', answer: 'Before the first row. The first call of `next()` moves it to the first row and returns whether there is one.' },
    { level: 'beginner', question: 'What does `getInt` return for `NULL`?', answer: '0. Whether the value was really missing is shown by `wasNull()` immediately afterwards, or you use `getObject(column, Integer.class)`, which returns `null`.' },
    { level: 'intermediate', question: 'Should columns be read by name or by position?', answer: 'Usually by name, because the code remains readable and does not depend on the order. Position is suitable for expressions such as `count(*)` without an alias.' },
    { level: 'intermediate', question: 'How do you avoid reading a large result completely into memory?', answer: 'With forward-only cursor, a suitable fetch size, and processing row by row. With PostgreSQL, auto-commit must also be switched off, otherwise the driver loads everything.' },
    { level: 'advanced', question: 'What is the difference between scrollable and updatable result sets?', answer: 'Scrollable ones can be navigated backwards and to a position. With updatable ones, rows can be changed directly. Both are rarely needed and are supported to different extents.' },
    { level: 'scenario', question: 'A list of orders triggers 101 queries for 100 entries. What do you change?', answer: 'I replace the query per order with a join or a second query with `WHERE order_id = ANY (?)` and assemble the objects in memory. After that, there are one or two queries.' },
    { level: 'production', question: 'After a renamed column, production throws "column not found", but the tests are green. How do you prevent this?', answer: 'I run integration tests against a real database with the same migrations, name columns explicitly instead of `SELECT *`, and make such changes in two steps, so that old and new code work at the same time.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Employees as a list', task: 'Read all employees with department (`LEFT JOIN`) into a list of records.', expected: 'Employees without a department appear with `null` and not with 0 or an empty text.' },
    { level: 'intermediate', title: 'Generic method', task: 'Write `<T> List<T> query(Connection c, String sql, RowMapper<T> mapper, Object... parameters)`.', expected: 'Two different queries use the same method, and no query contains its own loop.' },
    { level: 'advanced', title: 'CSV export', task: 'Write a result with any number of columns to a CSV file using `ResultSetMetaData`.', expected: 'The header line contains the aliases, `NULL` becomes an empty field, and 100,000 rows need hardly any more memory than 100.' },
  ],
  quiz: [
    { question: 'What does `next()` return after the last row?', options: ['null', 'false', 'It throws an exception'], answer: 1, explanation: 'This is what ends the loop `while (rows.next())`.' },
    { question: 'How do you distinguish 0 from `NULL` with `getInt`?', options: ['It is not possible', 'With `getInt(...) == null`', 'With `wasNull()` directly afterwards'], answer: 2, explanation: '`wasNull` reports whether the column read last was `NULL`.' },
    { question: 'When does a `ResultSet` become unusable?', options: ['When its statement or connection is closed', 'After the first column', 'After one second'], answer: 0, explanation: 'Therefore the values must be copied into objects beforehand.' },
  ],
  diagrams: [],
};
