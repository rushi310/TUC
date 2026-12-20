import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'crud',
  title: 'CRUD with JDBC',
  level: 'intermediate',
  minutes: 25,
  summary: 'Creating, reading, updating and deleting records with JDBC, reading generated keys, and writing many rows efficiently with batch updates.',

  definition: [
    'CRUD stands for create, read, update and delete: `INSERT`, `SELECT`, `UPDATE` and `DELETE`.',
    'A generated key is an id that the database assigns itself when inserting.',
    'With a batch, many executions of the same command are sent to the database together.',
  ],
  why: [
    'Almost every application consists to a large extent of these four operations. Their details decide on correctness and speed.',
    '10,000 individual inserts mean 10,000 trips over the network. A batch reduces this to a few.',
  ],
  internals: [
    '`prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)` makes the new ids available through `getGeneratedKeys()`.',
    '`addBatch()` collects the current parameters, `executeBatch()` sends everything and returns an `int[]` with the numbers of rows per entry.',
    'With MySQL, the parameter `rewriteBatchedStatements=true` is needed for real savings; PostgreSQL has `reWriteBatchedInserts=true` for an additional gain.',
    'If one entry fails, a `BatchUpdateException` occurs. Whether the remaining ones are still executed depends on the driver, therefore a transaction belongs around it.',
  ],
  syntax: [
    {
      title: 'Insert with key',
      level: 'beginner',
      language: 'java',
      code: `try (PreparedStatement insert = connection.prepareStatement(
        "INSERT INTO products (name, price_cents) VALUES (?, ?)", Statement.RETURN_GENERATED_KEYS)) {
    insert.setString(1, name);
    insert.setInt(2, priceCents);
    insert.executeUpdate();
    try (ResultSet keys = insert.getGeneratedKeys()) {
        keys.next();
        return keys.getLong(1);
    }
}`,
    },
    {
      title: 'Update with a check',
      level: 'intermediate',
      language: 'java',
      code: `int changed = update.executeUpdate();
if (changed == 0) throw new NoSuchElementException("product " + id + " does not exist");`,
    },
    {
      title: 'Upsert',
      level: 'advanced',
      language: 'sql',
      code: `INSERT INTO stock (product_id, amount) VALUES (?, ?)
ON CONFLICT (product_id) DO UPDATE SET amount = EXCLUDED.amount;   -- PostgreSQL`,
    },
  ],
  examples: [
    {
      title: 'The four operations',
      level: 'beginner',
      language: 'java',
      filename: 'ProductCrud.java',
      code: `import java.sql.*;

public class ProductCrud {
    static long create(Connection c, String name, int cents) throws SQLException {
        try (PreparedStatement s = c.prepareStatement("INSERT INTO products (name, price_cents) VALUES (?, ?)", Statement.RETURN_GENERATED_KEYS)) {
            s.setString(1, name);
            s.setInt(2, cents);
            s.executeUpdate();
            try (ResultSet keys = s.getGeneratedKeys()) { keys.next(); return keys.getLong(1); }
        }
    }
    static String read(Connection c, long id) throws SQLException {
        try (PreparedStatement s = c.prepareStatement("SELECT name, price_cents FROM products WHERE id = ?")) {
            s.setLong(1, id);
            try (ResultSet r = s.executeQuery()) { return r.next() ? r.getString("name") + " " + r.getInt("price_cents") : "not found"; }
        }
    }
    static boolean updatePrice(Connection c, long id, int cents) throws SQLException {
        try (PreparedStatement s = c.prepareStatement("UPDATE products SET price_cents = ? WHERE id = ?")) {
            s.setInt(1, cents);
            s.setLong(2, id);
            return s.executeUpdate() == 1;
        }
    }
    static boolean delete(Connection c, long id) throws SQLException {
        try (PreparedStatement s = c.prepareStatement("DELETE FROM products WHERE id = ?")) {
            s.setLong(1, id);
            return s.executeUpdate() == 1;
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:postgresql://localhost:5432/shop", "shop", System.getenv("DB_PASSWORD"))) {
            long id = create(c, "Eraser", 80);
            System.out.println(read(c, id));
            System.out.println("updated " + updatePrice(c, id, 95) + ", now " + read(c, id));
            System.out.println("deleted " + delete(c, id) + ", now " + read(c, id));
            System.out.println("deleted again " + delete(c, id));
        }
    }
}`,
      output: `Eraser 80
updated true, now Eraser 95
deleted true, now not found
deleted again false`,
      steps: [
        '`create` returns the key assigned by the database.',
        '`updatePrice` and `delete` report whether a row was really affected.',
        'The second deletion is not an error for SQL; only the return value shows it.',
      ],
    },
    {
      title: 'Splitting into batches',
      level: 'intermediate',
      language: 'java',
      filename: 'BatchSizes.java',
      code: `import java.util.*;

public class BatchSizes {
    interface Sink<T> { void write(List<T> batch); }

    static <T> int inBatches(Iterable<T> source, int size, Sink<T> sink) {
        List<T> batch = new ArrayList<>(size);
        int batches = 0;
        for (T item : source) {
            batch.add(item);
            if (batch.size() == size) {
                sink.write(List.copyOf(batch));
                batch.clear();
                batches++;
            }
        }
        if (!batch.isEmpty()) { sink.write(List.copyOf(batch)); batches++; }      // the incomplete rest
        return batches;
    }

    public static void main(String[] args) {
        List<String> names = List.of("Pen", "Notebook", "Eraser", "Ruler", "Glue");
        int batches = inBatches(names, 2, batch -> System.out.println("INSERT " + batch));
        System.out.println(batches + " round trips instead of " + names.size());
        System.out.println(inBatches(List.<String>of(), 2, batch -> System.out.println("never")));
    }
}`,
      output: `INSERT [Pen, Notebook]
INSERT [Eraser, Ruler]
INSERT [Glue]
3 round trips instead of 5
0`,
      runnable: true,
      steps: [
        'The last, incomplete group is easily forgotten. Here, the `if` after the loop takes care of it.',
        'With JDBC, `sink.write` contains the calls `addBatch` and `executeBatch`.',
        'Because an `Iterable` is read, not all rows have to be in memory at once.',
      ],
    },
    {
      title: 'Import with a batch',
      level: 'advanced',
      language: 'java',
      filename: 'PriceImport.java',
      code: `import java.sql.*;
import java.util.*;

public class PriceImport {
    record Line(String sku, int cents) { }
    private static final int BATCH = 1000;

    static int importAll(Connection c, Iterable<Line> lines) throws SQLException {
        String sql = """
            INSERT INTO prices (sku, price_cents) VALUES (?, ?)
            ON CONFLICT (sku) DO UPDATE SET price_cents = EXCLUDED.price_cents""";
        boolean previous = c.getAutoCommit();
        c.setAutoCommit(false);
        int count = 0;
        try (PreparedStatement s = c.prepareStatement(sql)) {
            for (Line line : lines) {
                s.setString(1, line.sku());
                s.setInt(2, line.cents());
                s.addBatch();
                if (++count % BATCH == 0) s.executeBatch();
            }
            s.executeBatch();
            c.commit();
            return count;
        } catch (SQLException | RuntimeException e) {
            c.rollback();
            throw e;
        } finally {
            c.setAutoCommit(previous);
        }
    }

    public static void main(String[] args) throws SQLException {
        String url = "jdbc:postgresql://localhost:5432/shop?reWriteBatchedInserts=true";
        try (Connection c = DriverManager.getConnection(url, "shop", System.getenv("DB_PASSWORD"))) {
            System.out.println(importAll(c, List.of(new Line("A-1", 100), new Line("A-2", 250))) + " lines");
            try {
                importAll(c, List.of(new Line("A-1", 999), new Line("A-3", -5)));       // CHECK (price_cents >= 0)
            } catch (BatchUpdateException e) {
                System.out.println("rolled back: " + e.getSQLState());
            }
        }
    }
}`,
      output: `2 lines
rolled back: 23514`,
      steps: [
        'Every 1,000 lines go to the server together, the rest after the loop.',
        'If one line fails, the entire import is undone. The price of A-1 remains 100.',
        '23514 is the SQLState for a violated `CHECK`. `getNextException()` contains the details of the individual line.',
        'With `ON CONFLICT`, the import can be repeated without creating duplicates.',
      ],
    },
  ],
  lineByLine: [
    { code: 'INSERT ... RETURNING id', note: 'In PostgreSQL, an alternative: execute it with `executeQuery` and read the id from the `ResultSet`. This also works for calculated columns.' },
  ],
  realWorld: [
    'An import of a price list with 50,000 articles runs in batches of 1,000 within a transaction.',
  ],
  mistakes: [
    { mistake: 'Determining the new id with `SELECT max(id)`.', fix: 'A simultaneous insert delivers the wrong id; use `getGeneratedKeys`.' },
    { mistake: 'Calling `executeBatch` only once for a million rows.', fix: 'The driver keeps everything in memory; send in portions of around 500 to 1,000.' },
    { mistake: '`DELETE` without a check of dependent data.', fix: 'Foreign keys with a deliberately chosen rule (`RESTRICT`, `CASCADE`) protect against orphans.' },
  ],
  bestPractices: [
    'Check the number of affected rows for `UPDATE` and `DELETE`.',
    'Always write `UPDATE` and `DELETE` with a `WHERE` and limit the result of list queries.',
    'Let the database generate keys, never use `max(id) + 1`.',
  ],
  interview: [
    { level: 'beginner', question: 'What does CRUD stand for?', answer: 'For create, read, update and delete, the four basic operations with stored data. In SQL, they are `INSERT`, `SELECT`, `UPDATE` and `DELETE`.' },
    { level: 'beginner', question: 'How do you get the id of a newly inserted row?', answer: 'With `RETURN_GENERATED_KEYS` when preparing, and `getGeneratedKeys()` after executing. The result is a `ResultSet` with the assigned keys.' },
    { level: 'intermediate', question: 'What do you gain with a batch update?', answer: 'Fewer trips over the network and less work per command, because many parameter sets are sent together. With thousands of rows, the difference is often more than tenfold.' },
    { level: 'intermediate', question: 'An `UPDATE` returns 0. What does that mean?', answer: 'No row fulfilled the condition: usually the id does not exist, or with optimistic locking, the version was out of date. The code must treat this as its own case.' },
    { level: 'advanced', question: 'What happens in a batch if one entry fails?', answer: 'A `BatchUpdateException` occurs, with an array of the results so far. Whether further entries run depends on the driver; only a transaction guarantees a clean state.' },
    { level: 'scenario', question: 'Products that are part of old orders are to be "deleted". How do you implement this?', answer: 'As a soft delete: a column `deleted_at` or `active`. Old orders remain complete, new queries filter. In addition, a partial index and clear rules for unique names are needed.' },
    { level: 'production', question: 'An import of 500,000 rows takes 40 minutes. How do you speed it up?', answer: 'I check for batches and the rewriting parameter, send portions within transactions, load into a staging table with `COPY` in PostgreSQL if necessary, and merge the data with a single command.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Complete CRUD', task: 'Write a class for customers with all four operations and a main program that runs through them.', expected: 'Every operation reports success or "not found"; no SQL contains joined values.' },
    { level: 'intermediate', title: 'Measuring a batch', task: 'Insert 10,000 rows individually, in one transaction and as a batch.', expected: 'You have three measured times and can explain the differences.' },
    { level: 'advanced', title: 'Paging', task: 'Extend the list query with `LIMIT` and a condition on the last id.', expected: 'Page 1 and page 2 do not overlap, and the size is limited to 100.' },
  ],
  quiz: [
    { question: 'How do you safely find out the new id?', options: ['SELECT max(id)', 'getGeneratedKeys()', 'Counting the rows'], answer: 1, explanation: 'The method returns exactly the keys of your own insert.' },
    { question: 'What must not be missing after the loop with `addBatch`?', options: ['A last executeBatch()', 'A second prepareStatement', 'close() for each row'], answer: 0, explanation: 'Otherwise the incomplete last portion is lost.' },
    { question: 'What does `executeUpdate()` return for a `DELETE` that does not match anything?', options: ['An exception', '-1', '0'], answer: 2, explanation: 'For SQL, "nothing deleted" is a normal result.' },
  ],
  diagrams: [],
};
