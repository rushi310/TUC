import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'resource-management',
  title: 'Resource Management',
  level: 'intermediate',
  minutes: 15,
  summary: 'Closing connections, statements and result sets reliably, recognising leaks, and building code in such a way that nobody can forget to close.',

  definition: [
    'A resource is an object that occupies something outside the Java memory: a connection, a cursor on the server, a file.',
    'A leak arises if a resource is no longer used but is not closed.',
  ],
  why: [
    'Garbage collection does not know when a connection is needed elsewhere. A single missing `close` in a rare error case can bring the application to a standstill after days.',
  ],
  internals: [
    'try-with-resources closes all resources in reverse order, even with `return`, `break` and exceptions.',
    'If closing also throws an exception, it is attached to the original one as "suppressed" and does not hide it.',
    'Resources are closed even if a later one fails to open.',
    'Each resource needs its own variable. In `prepareStatement(...).executeQuery()` without a variable, the statement remains open.',
  ],
  syntax: [
    {
      title: 'All three resources',
      level: 'beginner',
      language: 'java',
      code: `try (Connection connection = dataSource.getConnection();
     PreparedStatement statement = connection.prepareStatement(sql);
     ResultSet rows = statement.executeQuery()) {
    while (rows.next()) { /* ... */ }
}`,
    },
    {
      title: 'With parameters in between',
      level: 'intermediate',
      language: 'java',
      code: `try (Connection connection = dataSource.getConnection();
     PreparedStatement statement = connection.prepareStatement(sql)) {
    statement.setLong(1, id);
    try (ResultSet rows = statement.executeQuery()) { /* ... */ }
}`,
    },
    {
      title: 'Leak detection in HikariCP',
      level: 'advanced',
      language: 'java',
      code: `config.setLeakDetectionThreshold(10_000);   // reports connections held for longer than 10 s`,
    },
  ],
  examples: [
    {
      title: 'Order and suppressed exceptions',
      level: 'beginner',
      language: 'java',
      filename: 'CloseOrder.java',
      code: `public class CloseOrder {
    record Resource(String name, boolean failsOnClose) implements AutoCloseable {
        Resource { System.out.println("open " + name); }
        @Override public void close() {
            System.out.println("close " + name);
            if (failsOnClose) throw new IllegalStateException("closing " + name + " failed");
        }
    }

    public static void main(String[] args) {
        try (var connection = new Resource("connection", false);
             var statement = new Resource("statement", true);
             var rows = new Resource("rows", false)) {
            throw new IllegalArgumentException("error while reading");
        } catch (RuntimeException e) {
            System.out.println("caught: " + e.getMessage());
            System.out.println("suppressed: " + e.getSuppressed()[0].getMessage());
        }
    }
}`,
      output: `open connection
open statement
open rows
close rows
close statement
close connection
caught: error while reading
suppressed: closing statement failed`,
      runnable: true,
      steps: [
        'Closing takes place in reverse order, before the `catch` block.',
        'Although closing the statement fails, the connection is still closed.',
        'The actual error remains visible. With a hand-written `finally`, the second exception would have replaced it.',
      ],
    },
    {
      title: 'Finding a leak',
      level: 'intermediate',
      language: 'java',
      filename: 'LeakDemo.java',
      code: `import java.util.*;

public class LeakDemo {
    static class SmallPool {
        private final Deque<Integer> free = new ArrayDeque<>(List.of(1, 2));
        class Lease implements AutoCloseable {
            private final int id = take();
            private boolean closed;
            @Override public void close() { if (!closed) { closed = true; free.addLast(id); } }
        }
        private int take() {
            Integer id = free.pollFirst();
            if (id == null) throw new IllegalStateException("no free connection");
            return id;
        }
        Lease open() { return new Lease(); }
    }

    static String leaky(SmallPool pool, boolean found) {
        var connection = pool.open();
        if (!found) return "not found";                 // early return: close is skipped
        connection.close();
        return "found";
    }
    static String safe(SmallPool pool, boolean found) {
        try (var connection = pool.open()) {
            return found ? "found" : "not found";
        }
    }
    static void run(String name, boolean leaky) {
        SmallPool pool = new SmallPool();
        int done = 0;
        try {
            for (boolean found : new boolean[] {true, false, true, false, true, true}) {
                if (leaky) leaky(pool, found); else safe(pool, found);
                done++;
            }
            System.out.println(name + ": all " + done + " requests, free " + pool.free.size());
        } catch (IllegalStateException e) {
            System.out.println(name + ": " + e.getMessage() + " after " + done + " requests");
        }
    }

    public static void main(String[] args) {
        run("leaky", true);
        run("safe", false);
    }
}`,
      output: `leaky: no free connection after 4 requests
safe: all 6 requests, free 2`,
      runnable: true,
      steps: [
        'The leak only arises in the rare case "not found". In a short test, it is not noticed.',
        'The error then appears in a completely different, correct request. This makes the search difficult.',
        'The second version closes in every case, even with the early return.',
      ],
    },
    {
      title: 'Closing centrally',
      level: 'advanced',
      language: 'java',
      filename: 'Jdbc.java',
      code: `import java.sql.*;
import java.util.*;
import javax.sql.DataSource;

public final class Jdbc {
    public interface RowMapper<T> { T map(ResultSet row) throws SQLException; }
    public interface Work<T> { T run(Connection connection) throws SQLException; }

    private final DataSource dataSource;
    public Jdbc(DataSource dataSource) { this.dataSource = dataSource; }

    public <T> List<T> query(String sql, RowMapper<T> mapper, Object... parameters) throws SQLException {
        try (Connection connection = dataSource.getConnection();
             PreparedStatement statement = connection.prepareStatement(sql)) {
            for (int i = 0; i < parameters.length; i++) statement.setObject(i + 1, parameters[i]);
            try (ResultSet rows = statement.executeQuery()) {
                List<T> result = new ArrayList<>();
                while (rows.next()) result.add(mapper.map(rows));
                return result;
            }
        }
    }

    public <T> T inTransaction(Work<T> work) throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            connection.setAutoCommit(false);
            try {
                T result = work.run(connection);
                connection.commit();
                return result;
            } catch (SQLException | RuntimeException | Error e) {
                try { connection.rollback(); } catch (SQLException rollback) { e.addSuppressed(rollback); }
                throw e;
            } finally {
                connection.setAutoCommit(true);
            }
        }
    }
}
// Use: List<String> names = jdbc.query("SELECT name FROM products WHERE price_cents < ?", r -> r.getString(1), 500);`,
      output: `No caller sees a Connection that it would have to close itself.`,
      steps: [
        'The caller states SQL, the translation of one row and the parameters. Opening and closing are in one single place.',
        '`inTransaction` also covers commit and rollback. An error during the rollback does not hide the original one.',
        'This is the basic idea of `JdbcTemplate` and `TransactionTemplate` from Spring.',
      ],
    },
  ],
  lineByLine: [
    { code: 'try (connection; var s = connection.prepareStatement(sql))', note: 'Since Java 9, an already existing, effectively final variable can also be listed.' },
  ],
  realWorld: [
    '`JdbcTemplate` in Spring takes over opening and closing. This eliminates this source of errors completely.',
  ],
  mistakes: [
    { mistake: 'Closing only the `ResultSet`.', fix: 'Statement and connection remain open; list all three.' },
    { mistake: 'An empty `catch` around `close()`.', fix: 'At least log it, or use try-with-resources.' },
    { mistake: 'Returning a lazy `Stream` from a method that closes the connection.', fix: 'The stream is read only afterwards and fails; process it inside or return a list.' },
  ],
  bestPractices: [
    'One method opens, the same method closes.',
    'Put opening and closing into one single place and pass in the work as a function.',
    'Switch on the leak detection of the pool in the test environment.',
  ],
  interview: [
    { level: 'beginner', question: 'Which JDBC objects must be closed?', answer: '`Connection`, `Statement` and `ResultSet`. They occupy resources in the driver and on the database server.' },
    { level: 'beginner', question: 'What does try-with-resources do?', answer: 'It automatically calls `close()` on all listed resources at the end of the block, in reverse order and also after exceptions.' },
    { level: 'intermediate', question: 'What are suppressed exceptions?', answer: 'Exceptions during closing while another one is already under way. They are attached to the original and can be read with `getSuppressed()`.' },
    { level: 'intermediate', question: 'Why must statements also be closed if the connection is closed anyway?', answer: 'With a pool, closing only returns the connection; the physical one remains. Open statements and cursors could otherwise accumulate. Good pools clean up, but you should not rely on that.' },
    { level: 'advanced', question: 'How do you design code so that leaks are hardly possible?', answer: 'With the execute-around pattern: one method opens, runs a passed function and closes. The connection itself never gets to the caller, or only within the function.' },
    { level: 'scenario', question: 'A method returns a `Stream<Product>` from a database. What must be agreed?', answer: 'The stream holds the connection open until it is closed. The caller must use it in try-with-resources, and `onClose` must release statement and connection. Often, a callback per row is simpler.' },
    { level: 'production', question: 'After two days, the application reports "Connection is not available, request timed out". How do you find the cause?', answer: 'I look at the metrics for active and waiting connections. If active ones never fall, it is a leak: I switch on leak detection, whose stack trace shows the place of opening. If they do fall, long queries are the cause.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Finding errors', task: 'Rewrite a method with a manual `finally` and three `null` checks to try-with-resources.', expected: 'The code becomes shorter, and an exception while reading remains visible.' },
    { level: 'intermediate', title: 'Leak with a pool', task: 'Set a HikariCP pool to two connections with leak detection and program a leak.', expected: 'The log names the line in which the connection was opened.' },
    { level: 'advanced', title: 'Execute around', task: 'Write `withConnection(Function)` and convert two existing methods to it.', expected: '`getConnection` only occurs in one place in the project.' },
  ],
  quiz: [
    { question: 'In which order does try-with-resources close?', options: ['In the order of opening', 'In reverse order', 'Randomly'], answer: 1, explanation: 'First the result set, then the statement, then the connection.' },
    { question: 'What happens to an exception from `close()` if another is already under way?', options: ['It replaces the first', 'It is deleted', 'It is attached as suppressed'], answer: 2, explanation: 'The original cause therefore remains the main information.' },
    { question: 'Why does garbage collection not solve the problem of open connections?', options: ['It runs at an unknown time and only looks at memory', 'It does not know Java objects', 'It only runs when shutting down'], answer: 0, explanation: 'Connections can have been used up long before memory becomes scarce.' },
  ],
  diagrams: [],
};
