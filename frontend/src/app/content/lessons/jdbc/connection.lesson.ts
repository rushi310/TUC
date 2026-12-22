import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'connection',
  title: 'Connection',
  level: 'intermediate',
  minutes: 20,
  summary: 'Opening, configuring and reliably closing a connection, and why it is an expensive resource.',

  definition: [
    'A `Connection` is a session with the database. SQL is executed and transactions are run within it.',
    '`DriverManager.getConnection` opens a new physical connection each time.',
  ],
  why: [
    'Opening costs time: network, TLS, login, and with PostgreSQL even a process of its own on the server. And the number of connections is limited.',
    'A connection that is not closed is missing for others. After a few minutes, the entire application is at a standstill.',
  ],
  internals: [
    '`Connection` implements `AutoCloseable`, so try-with-resources works.',
    'Closing the connection also releases its statements and result sets. Nevertheless, close them yourself, because with a pool the physical connection stays open.',
    'A connection is not intended for simultaneous use by several threads.',
    'If you close without `commit` with auto-commit switched off, the behaviour depends on the database. Always finish explicitly.',
  ],
  syntax: [
    {
      title: 'With try-with-resources',
      level: 'beginner',
      language: 'java',
      code: `try (Connection connection = DriverManager.getConnection(url, user, password)) {
    // work
}   // closed, even after an exception`,
    },
    {
      title: 'With properties',
      level: 'intermediate',
      language: 'java',
      code: `Properties props = new Properties();
props.setProperty("user", user);
props.setProperty("password", password);
props.setProperty("sslmode", "verify-full");      // PostgreSQL
props.setProperty("ApplicationName", "shop-api"); // visible in pg_stat_activity
Connection connection = DriverManager.getConnection(url, props);`,
    },
    {
      title: 'Settings of a session',
      level: 'advanced',
      language: 'java',
      code: `connection.setReadOnly(true);
connection.setSchema("shop");
connection.setNetworkTimeout(executor, 30_000);`,
    },
  ],
  examples: [
    {
      title: 'Reading the configuration',
      level: 'beginner',
      language: 'java',
      filename: 'DatabaseConfig.java',
      code: `import java.util.*;

public class DatabaseConfig {
    record Settings(String url, String user, String password) {
        static Settings from(Map<String, String> env) {
            List<String> missing = new ArrayList<>();
            for (String key : List.of("DB_URL", "DB_USER", "DB_PASSWORD")) {
                if (env.getOrDefault(key, "").isBlank()) missing.add(key);
            }
            if (!missing.isEmpty()) throw new IllegalStateException("missing settings: " + missing);
            if (!env.get("DB_URL").startsWith("jdbc:")) throw new IllegalStateException("DB_URL must start with jdbc:");
            return new Settings(env.get("DB_URL"), env.get("DB_USER"), env.get("DB_PASSWORD"));
        }
        @Override public String toString() { return "Settings[url=" + url + ", user=" + user + ", password=***]"; }
    }

    public static void main(String[] args) {
        System.out.println(Settings.from(Map.of(
            "DB_URL", "jdbc:postgresql://localhost:5432/shop", "DB_USER", "shop", "DB_PASSWORD", "s3cret")));
        try { Settings.from(Map.of("DB_USER", "shop")); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
        try {
            Settings.from(Map.of("DB_URL", "postgres://x", "DB_USER", "a", "DB_PASSWORD", "b"));
        } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `Settings[url=jdbc:postgresql://localhost:5432/shop, user=shop, password=***]
missing settings: [DB_URL, DB_PASSWORD]
DB_URL must start with jdbc:`,
      runnable: true,
      steps: [
        'In the application, you call `Settings.from(System.getenv())`. The `Map` as a parameter makes it testable.',
        'All missing settings are reported together, immediately at startup.',
        'The overridden `toString` keeps the password out of the log.',
      ],
    },
    {
      title: 'Opening and closing',
      level: 'intermediate',
      language: 'java',
      filename: 'ConnectionDemo.java',
      code: `import java.sql.*;

public class ConnectionDemo {
    private final String url, user, password;
    ConnectionDemo(String url, String user, String password) { this.url = url; this.user = user; this.password = password; }

    Connection open() throws SQLException {
        DriverManager.setLoginTimeout(5);
        return DriverManager.getConnection(url, user, password);
    }

    int countProducts() throws SQLException {
        try (Connection connection = open();
             PreparedStatement statement = connection.prepareStatement("SELECT count(*) FROM products");
             ResultSet rows = statement.executeQuery()) {
            rows.next();
            return rows.getInt(1);
        }
    }

    public static void main(String[] args) throws SQLException {
        var demo = new ConnectionDemo("jdbc:postgresql://localhost:5432/shop", "shop", System.getenv("DB_PASSWORD"));
        System.out.println("products: " + demo.countProducts());

        Connection connection = demo.open();
        connection.close();
        connection.close();                                  // calling it twice does no harm
        System.out.println("closed: " + connection.isClosed());
        try { connection.createStatement(); } catch (SQLException e) { System.out.println("unusable after closing"); }
    }
}`,
      output: `products: 3
closed: true
unusable after closing`,
      steps: [
        'The resources are closed in reverse order: result set, statement, connection.',
        '`count(*)` always delivers exactly one row, so `rows.next()` does not need an `if`.',
        'The output assumes a table `products` with three rows.',
      ],
    },
    {
      title: 'Handling errors by cause',
      level: 'advanced',
      language: 'java',
      filename: 'ConnectErrors.java',
      code: `import java.sql.*;
import java.util.function.*;

public class ConnectErrors {
    interface Connector { String connect() throws SQLException; }

    /** Class 08: connection, 53300: too many connections, 57P03: server is still starting (PostgreSQL). */
    static boolean isTemporary(SQLException e) {
        String state = e.getSQLState();
        return e instanceof SQLTransientException || state != null && (state.startsWith("08") || state.equals("53300") || state.equals("57P03"));
    }

    static String connectWithRetry(Connector connector, int attempts, LongConsumer pause) throws SQLException {
        for (int attempt = 1; ; attempt++) {
            try {
                return connector.connect();
            } catch (SQLException e) {
                if (!isTemporary(e) || attempt == attempts) throw e;
                long millis = 100L << (attempt - 1);
                System.out.println("attempt " + attempt + " failed (" + e.getSQLState() + "), waiting " + millis + " ms");
                pause.accept(millis);
            }
        }
    }

    public static void main(String[] args) throws SQLException {
        int[] calls = {0};
        String result = connectWithRetry(() -> {
            if (++calls[0] < 3) throw new SQLException("connection refused", "08001");
            return "connected";
        }, 5, ms -> { });
        System.out.println(result + " after " + calls[0] + " attempts");

        try {
            connectWithRetry(() -> { throw new SQLException("password authentication failed", "28P01"); }, 5, ms -> { });
        } catch (SQLException e) {
            System.out.println("no retry: " + e.getMessage());
        }
    }
}`,
      output: `attempt 1 failed (08001), waiting 100 ms
attempt 2 failed (08001), waiting 200 ms
connected after 3 attempts
no retry: password authentication failed`,
      runnable: true,
      steps: [
        'A wrong password does not become correct by waiting. Only temporary errors are repeated.',
        'The pause doubles each time so as not to additionally burden a server that is starting.',
        'The pause is passed as a parameter; in real use, it is `Thread.sleep` plus a small random share.',
      ],
    },
  ],
  lineByLine: [
    { code: 'connection.isClosed()', note: 'Only says whether `close()` was called, not whether the server can still be reached. For that, there is `isValid(seconds)`.' },
  ],
  realWorld: [
    'With the default settings, PostgreSQL permits 100 connections. Ten instances with 20 connections each are already too many.',
  ],
  mistakes: [
    { mistake: 'Keeping one static `Connection` for the whole application.', fix: 'It is not suitable for several threads and becomes unusable after a network error; use a pool.' },
    { mistake: 'Closing in the `try` block and not in `finally`.', fix: 'An exception before it skips the closing; try-with-resources solves this.' },
    { mistake: 'Using the administrator account of the database.', fix: 'Create a user with `SELECT`, `INSERT`, `UPDATE` and `DELETE` on the necessary tables.' },
  ],
  bestPractices: [
    'Open late, close early: do not hold a connection during a call to another service.',
    'Read URL, user and password from the environment or a secret store.',
    'Give the application its own database user with only the necessary rights.',
  ],
  interview: [
    { level: 'beginner', question: 'What does a `Connection` represent?', answer: 'A session with the database, in which statements are executed and transactions are controlled. It is a limited resource and must be closed.' },
    { level: 'beginner', question: 'Why is opening a connection expensive?', answer: 'It needs a TCP connection, usually TLS, a login, and memory or a process on the server. Compared with a small query, this can take many times longer.' },
    { level: 'intermediate', question: 'Can several threads share one connection?', answer: 'They should not. Transactions and settings belong to the session, so threads would mix up their work. Each thread gets its own from the pool.' },
    { level: 'intermediate', question: 'What is the difference between `isClosed()` and `isValid()`?', answer: '`isClosed` only reports whether it was closed locally. `isValid` actually contacts the server within the given time limit.' },
    { level: 'advanced', question: 'What happens when closing with an open transaction?', answer: 'The JDBC specification leaves it to the implementation: some databases roll back, others commit. Therefore always call `commit` or `rollback` beforehand.' },
    { level: 'scenario', question: 'A method keeps the connection open while it calls a payment service. Which danger do you see?', answer: 'If the service slows down, the connections are blocked although they do nothing, and the pool is exhausted. I carry out the external call outside the database section and store the states before and after it.' },
    { level: 'production', question: 'The log shows "too many clients already". What do you do?', answer: 'I look in `pg_stat_activity` to see which application holds the connections, calculate instances times pool size against the limit, look for leaks, and reduce the pools or use PgBouncer.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Check on startup', task: 'Write a program that checks all settings and the connection and terminates with a suitable exit code.', expected: '0 on success, 1 with missing settings, 2 if the database cannot be reached; no password in the output.' },
    { level: 'intermediate', title: 'Proving a leak', task: 'Open connections in a loop without closing them and observe the error message.', expected: 'You can state the limit of the server and show that try-with-resources solves the problem.' },
    { level: 'advanced', title: 'Own user', task: 'Create a database user that may only read and test an `INSERT` with it.', expected: 'Reading works; the `INSERT` fails with SQLState 42501 in PostgreSQL.' },
  ],
  quiz: [
    { question: 'What is the safest way of closing a connection?', options: ['Calling `close()` at the end of the method', 'Waiting for garbage collection', 'try-with-resources'], answer: 2, explanation: 'It closes in every case, even with exceptions and an early `return`.' },
    { question: 'Which error is worth repeating?', options: ['08001, connection not possible', '28P01, wrong password', '42601, syntax error'], answer: 0, explanation: 'Only connection errors can disappear by themselves.' },
    { question: 'Where does the database password belong?', options: ['In the URL in the source code', 'In the environment or a secret store', 'In a comment'], answer: 1, explanation: 'The source code is copied, shared and stored permanently in version control.' },
  ],
  diagrams: [],
};
