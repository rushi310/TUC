import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'preparedstatement',
  title: 'PreparedStatement',
  level: 'intermediate',
  minutes: 20,
  summary: 'Commands with placeholders: passing parameters safely, setting types correctly, preventing injections, and saving work for the database.',

  definition: [
    'A `PreparedStatement` contains SQL with question marks as placeholders. The values are passed separately with `setXxx`.',
    'The database receives command and data separately. A value can therefore never become part of the command.',
  ],
  why: [
    'It is the most important protection against SQL injection and at the same time makes the code more readable than joining strings.',
    'When repeated, the database can reuse the analysed command.',
  ],
  internals: [
    'Parameters are counted from 1, not from 0.',
    'Placeholders only stand for values, not for table or column names and not for a list with several values.',
    'PostgreSQL only prepares a command permanently on the server from the fifth execution onwards (`prepareThreshold`). MySQL simulates the preparing on the client by default; the values are escaped correctly there too.',
    '`setNull` needs the SQL type. With `setObject(i, value)`, the driver recognises types such as `LocalDate`, `UUID` and `null`.',
  ],
  syntax: [
    {
      title: 'Reading with a parameter',
      level: 'beginner',
      language: 'java',
      code: `String sql = "SELECT name FROM products WHERE price_cents <= ? AND active = ?";
try (PreparedStatement statement = connection.prepareStatement(sql)) {
    statement.setInt(1, 2000);
    statement.setBoolean(2, true);
    try (ResultSet rows = statement.executeQuery()) { /* ... */ }
}`,
    },
    {
      title: 'Types',
      level: 'intermediate',
      language: 'java',
      code: `statement.setString(1, name);
statement.setBigDecimal(2, price);
statement.setObject(3, LocalDate.now());
statement.setObject(4, uuid);
statement.setNull(5, Types.INTEGER);`,
    },
    {
      title: 'A list of values',
      level: 'advanced',
      language: 'java',
      code: `// PostgreSQL: one parameter for the whole list
PreparedStatement statement = connection.prepareStatement("SELECT * FROM products WHERE id = ANY (?)");
statement.setArray(1, connection.createArrayOf("bigint", ids.toArray()));`,
    },
  ],
  examples: [
    {
      title: 'Safe search',
      level: 'beginner',
      language: 'java',
      filename: 'ProductSearch.java',
      code: `import java.sql.*;
import java.util.*;

public class ProductSearch {
    static List<String> search(Connection connection, String term, int maxCents) throws SQLException {
        String sql = "SELECT name FROM products WHERE name ILIKE ? AND price_cents <= ? ORDER BY name";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, "%" + term + "%");
            statement.setInt(2, maxCents);
            try (ResultSet rows = statement.executeQuery()) {
                List<String> names = new ArrayList<>();
                while (rows.next()) names.add(rows.getString("name"));
                return names;
            }
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:postgresql://localhost:5432/shop", "shop", System.getenv("DB_PASSWORD"))) {
            System.out.println(search(c, "book", 2000));
            System.out.println(search(c, "' OR '1'='1", 2000));
            System.out.println(search(c, "O'Reilly", 9000));
        }
    }
}`,
      output: `[Notebook]
[]
[O'Reilly Java Guide]`,
      steps: [
        'The percent signs belong to the value, not to the SQL: `LIKE \'%?%\'` would not work.',
        'The attack text is simply a search term that does not match anything.',
        '`ILIKE` is a PostgreSQL extension that ignores upper and lower case.',
        'The output assumes products with these names.',
      ],
    },
    {
      title: 'Optional filters',
      level: 'intermediate',
      language: 'java',
      filename: 'DynamicFilter.java',
      code: `import java.util.*;

public class DynamicFilter {
    record Query(String sql, List<Object> parameters) { }
    private static final Map<String, String> SORTABLE = Map.of("name", "name", "price", "price_cents");

    static Query build(String term, Integer maxCents, List<Long> categories, String sort) {
        StringBuilder sql = new StringBuilder("SELECT id, name FROM products WHERE active = true");
        List<Object> parameters = new ArrayList<>();
        if (term != null && !term.isBlank()) {
            sql.append(" AND name LIKE ? ESCAPE '!'");
            parameters.add("%" + term.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%");
        }
        if (maxCents != null) { sql.append(" AND price_cents <= ?"); parameters.add(maxCents); }
        if (!categories.isEmpty()) {
            sql.append(" AND category_id IN (").append(String.join(", ", Collections.nCopies(categories.size(), "?"))).append(')');
            parameters.addAll(categories);
        }
        String column = SORTABLE.get(sort);
        if (column == null) throw new IllegalArgumentException("sorting not permitted: " + sort);
        return new Query(sql.append(" ORDER BY ").append(column).append(", id").toString(), parameters);
    }

    public static void main(String[] args) {
        for (Query q : List.of(build(null, null, List.of(), "name"), build("50%", 2000, List.of(3L, 7L), "price"))) {
            System.out.println(q.sql());
            System.out.println("  " + q.parameters());
        }
        try {
            build(null, null, List.of(), "name; DROP TABLE products");
        } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `SELECT id, name FROM products WHERE active = true ORDER BY name, id
  []
SELECT id, name FROM products WHERE active = true AND name LIKE ? ESCAPE '!' AND price_cents <= ? AND category_id IN (?, ?) ORDER BY price_cents, id
  [%50!%%, 2000, 3, 7]
sorting not permitted: name; DROP TABLE products`,
      runnable: true,
      steps: [
        'The SQL text consists only of fixed parts. All values are in the list of parameters.',
        '`%` and `_` from the input are escaped so that they are searched for literally and do not act as wildcards.',
        'The sort column comes from a fixed map, because an identifier cannot be a parameter.',
        'Afterwards, a loop calls `statement.setObject(i + 1, parameters.get(i))`.',
      ],
    },
    {
      title: 'Repeated execution and types',
      level: 'advanced',
      language: 'java',
      filename: 'PriceUpdate.java',
      code: `import java.math.BigDecimal;
import java.sql.*;
import java.time.*;
import java.util.*;

public class PriceUpdate {
    record Change(long productId, BigDecimal price, LocalDate validFrom, String reason) { }

    static int apply(Connection connection, List<Change> changes) throws SQLException {
        String sql = "INSERT INTO price_history (product_id, price, valid_from, reason, changed_at) VALUES (?, ?, ?, ?, ?)";
        int total = 0;
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            for (Change change : changes) {
                statement.setLong(1, change.productId());
                statement.setBigDecimal(2, change.price());
                statement.setObject(3, change.validFrom());
                if (change.reason() == null) statement.setNull(4, Types.VARCHAR); else statement.setString(4, change.reason());
                statement.setObject(5, OffsetDateTime.now(ZoneOffset.UTC));
                total += statement.executeUpdate();
            }
        }
        return total;
    }

    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:postgresql://localhost:5432/shop", "shop", System.getenv("DB_PASSWORD"))) {
            System.out.println(apply(c, List.of(
                new Change(1, new BigDecimal("19.99"), LocalDate.of(2026, 1, 1), "new year"),
                new Change(2, new BigDecimal("4.50"), LocalDate.of(2026, 1, 1), null))) + " rows");
            try {
                apply(c, List.of(new Change(999_999, BigDecimal.ONE, LocalDate.of(2026, 1, 1), null)));
            } catch (SQLIntegrityConstraintViolationException | org.postgresql.util.PSQLException e) {
                System.out.println("SQLState " + e.getSQLState());
            }
        }
    }
}`,
      output: `2 rows
SQLState 23503`,
      steps: [
        'The same statement is used for all rows; only the parameters change.',
        '`OffsetDateTime` fits a column of the type `TIMESTAMPTZ` and avoids misunderstandings with time zones.',
        '23503 is the SQLState for a violated foreign key: product 999999 does not exist.',
        'The `catch` names the driver class only to show that PostgreSQL does not throw the subclass from `java.sql`. In real code, catch `SQLException` and check the SQLState, so that the driver remains exchangeable.',
      ],
    },
  ],
  lineByLine: [
    { code: '"WHERE name LIKE \'%?%\'"', note: 'The question mark is within quotation marks and is therefore an ordinary character. The right way: `LIKE ?` with the percent signs in the value.' },
  ],
  realWorld: [
    'Every ORM and every Spring tool generates `PreparedStatement` objects behind the scenes.',
  ],
  mistakes: [
    { mistake: 'Building the SQL with `+` and then calling `prepareStatement`.', fix: 'The injection has then already happened. What counts is the placeholder, not the class.' },
    { mistake: 'Starting with parameter 0.', fix: 'The numbering starts at 1; otherwise an `SQLException` occurs.' },
    { mistake: '`WHERE manager_id = ?` with `null`.', fix: 'A comparison with `NULL` is never true. Use `IS NULL` or in PostgreSQL `IS NOT DISTINCT FROM ?`.' },
  ],
  bestPractices: [
    'Use it for every query with a variable value, without exception.',
    'For dates, use `setObject` with types from `java.time`, not `java.sql.Date`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a `PreparedStatement`?', answer: 'An SQL command with placeholders whose values are passed separately. It can be executed several times with different values.' },
    { level: 'beginner', question: 'How does it prevent SQL injection?', answer: 'The structure of the command is determined before the values are added. They are transferred or escaped as pure data, so that quotation marks in them have no meaning.' },
    { level: 'intermediate', question: 'What can a placeholder not replace?', answer: 'Table and column names, keywords such as `ASC` and whole lists. For identifiers I use an allowlist; for lists, several placeholders or an array parameter.' },
    { level: 'intermediate', question: 'Is a `PreparedStatement` always faster than a `Statement`?', answer: 'Not necessarily for a single execution. The advantage comes with repetition, because analysis and possibly the plan are reused. The security applies in every case.' },
    { level: 'advanced', question: 'How do you pass `null`?', answer: 'With `setNull(index, Types.X)` or, with most drivers, with `setObject(index, null)`. In a condition, `IS NULL` is needed instead of `=`.' },
    { level: 'scenario', question: 'A search with the input `%` returns the whole table. Is that an injection?', answer: 'Not of SQL, but the wildcard was not escaped. I escape `%` and `_`, state `ESCAPE`, require a minimum length and limit the number of rows.' },
    { level: 'production', question: 'After 30 days, a query suddenly becomes slow, although it is fast in the SQL tool. What can the reason be?', answer: 'With the prepared statement, the server may use a generic plan that does not suit the actual values. I compare the plans with and without parameters, update the statistics and, if necessary, adjust `plan_cache_mode` or the query.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Securing a login', task: 'Rebuild a login query with string concatenation to placeholders.', expected: 'The input `\' OR \'1\'=\'1\' --` does not log anyone in; the password is compared as a hash in the program.' },
    { level: 'intermediate', title: 'Filter with a date range', task: 'Extend `DynamicFilter` with optional limits `from` and `to`.', expected: 'Number and order of the parameters are right for all four combinations.' },
    { level: 'advanced', title: 'Null-safe search', task: 'Write a query that finds employees either of a department or without a department.', expected: 'With `null`, rows without a department appear; with 3, only those of department 3.' },
  ],
  quiz: [
    { question: 'What number does the first parameter have?', options: ['0', '1', 'Any'], answer: 1, explanation: 'JDBC counts parameters and columns from 1.' },
    { question: 'What is safe?', options: ['prepareStatement("... WHERE id = " + id)', 'prepareStatement("... WHERE id = ?") with setLong(1, id)', 'createStatement with replace'], answer: 1, explanation: 'Only with a placeholder does the value remain separate from the command.' },
    { question: 'How do you search for a part of a word?', options: ['LIKE \'%?%\'', 'LIKE %?%', 'LIKE ? with the value "%" + term + "%"'], answer: 2, explanation: 'A placeholder within quotation marks is not recognised.' },
  ],
  diagrams: [],
};
