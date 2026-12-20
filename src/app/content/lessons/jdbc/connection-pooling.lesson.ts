import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'connection-pooling',
  title: 'Connection Pooling',
  level: 'intermediate',
  minutes: 20,
  summary: 'Reusing connections: why a pool is needed, how HikariCP is set up, and how its size is determined.',

  definition: [
    'A connection pool keeps finished connections ready. The application borrows one and gives it back.',
    '`DataSource` is the interface through which the application obtains connections. HikariCP is the usual implementation and the default in Spring Boot.',
  ],
  why: [
    'Opening a connection often takes longer than the query itself. And without an upper limit, a load peak overwhelms the database.',
  ],
  internals: [
    '`close()` on a connection from the pool does not close it but returns it.',
    'If all are in use, `getConnection()` waits for at most `connectionTimeout` (default 30 s) and then throws an exception.',
    '`maxLifetime` (default 30 min) replaces connections regularly. It should be shorter than the limit of the database or a firewall.',
    'The pool checks with `isValid` whether a connection still works, and resets auto-commit and similar settings on return.',
  ],
  syntax: [
    {
      title: 'Dependency',
      level: 'beginner',
      language: 'xml',
      code: `<dependency>
  <groupId>com.zaxxer</groupId>
  <artifactId>HikariCP</artifactId>
  <version>6.3.0</version>
</dependency>`,
    },
    {
      title: 'Setting up',
      level: 'intermediate',
      language: 'java',
      code: `HikariConfig config = new HikariConfig();
config.setJdbcUrl("jdbc:postgresql://localhost:5432/shop");
config.setUsername("shop");
config.setPassword(System.getenv("DB_PASSWORD"));
config.setMaximumPoolSize(10);
config.setConnectionTimeout(3_000);
HikariDataSource dataSource = new HikariDataSource(config);`,
    },
    {
      title: 'In Spring Boot',
      level: 'advanced',
      language: 'yaml',
      code: `spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    password: \${DB_PASSWORD}
    hikari:
      maximum-pool-size: 10
      connection-timeout: 3000
      max-lifetime: 1500000`,
    },
  ],
  examples: [
    {
      title: 'A pool in an application',
      level: 'beginner',
      language: 'java',
      filename: 'PoolDemo.java',
      code: `import com.zaxxer.hikari.*;
import java.sql.*;
import javax.sql.DataSource;

public class PoolDemo {
    static HikariDataSource createPool() {
        HikariConfig config = new HikariConfig();
        config.setPoolName("shop");
        config.setJdbcUrl("jdbc:postgresql://localhost:5432/shop");
        config.setUsername("shop");
        config.setPassword(System.getenv("DB_PASSWORD"));
        config.setMaximumPoolSize(5);
        config.setConnectionTimeout(3_000);
        return new HikariDataSource(config);
    }
    static int countProducts(DataSource dataSource) throws SQLException {
        try (Connection c = dataSource.getConnection();
             PreparedStatement s = c.prepareStatement("SELECT count(*) FROM products");
             ResultSet r = s.executeQuery()) {
            r.next();
            return r.getInt(1);
        }
    }

    public static void main(String[] args) throws SQLException {
        try (HikariDataSource pool = createPool()) {
            for (int i = 0; i < 100; i++) countProducts(pool);
            System.out.println("products: " + countProducts(pool));
            System.out.println("active: " + pool.getHikariPoolMXBean().getActiveConnections());
        }
        System.out.println("pool closed");
    }
}`,
      output: `products: 3
active: 0
pool closed`,
      steps: [
        '`countProducts` only knows `DataSource`. Whether a pool is behind it makes no difference to the method.',
        'After the calls, no connection is active, since every one was returned.',
        'The pool itself is also a resource and is closed at the end of the program.',
      ],
    },
    {
      title: 'A pool of our own in miniature',
      level: 'intermediate',
      language: 'java',
      filename: 'MiniPool.java',
      code: `import java.util.*;
import java.util.concurrent.*;

public class MiniPool {
    static class Physical { static int opened; final int id = ++opened; }

    static class Pool {
        private final BlockingQueue<Physical> idle;
        Pool(int size) {
            idle = new ArrayBlockingQueue<>(size);
            for (int i = 0; i < size; i++) idle.add(new Physical());
        }
        class Lease implements AutoCloseable {
            private Physical physical;
            Lease(Physical physical) { this.physical = physical; }
            int id() {
                if (physical == null) throw new IllegalStateException("connection is closed");
                return physical.id;
            }
            @Override public void close() {
                if (physical != null) { idle.add(physical); physical = null; }
            }
        }
        Lease borrow(long millis) throws InterruptedException, TimeoutException {
            Physical p = idle.poll(millis, TimeUnit.MILLISECONDS);
            if (p == null) throw new TimeoutException("no connection within " + millis + " ms");
            return new Lease(p);
        }
    }

    public static void main(String[] args) throws Exception {
        Pool pool = new Pool(2);
        for (int i = 0; i < 1000; i++) { try (var lease = pool.borrow(50)) { lease.id(); } }
        System.out.println("1000 uses, " + Physical.opened + " physical connections");

        var first = pool.borrow(50);
        var second = pool.borrow(50);
        try { pool.borrow(50); } catch (TimeoutException e) { System.out.println(e.getMessage()); }
        first.close();
        first.close();                                         // must not return it twice
        System.out.println("available again: " + (pool.borrow(50) != null));
        try { first.id(); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
        second.close();
    }
}`,
      output: `1000 uses, 2 physical connections
no connection within 50 ms
available again: true
connection is closed`,
      runnable: true,
      steps: [
        'The caller receives a wrapper. Its `close` returns the physical connection.',
        'The waiting time is limited. Without a limit, requests would pile up without end.',
        'Closing twice has no effect, and after returning, the wrapper is unusable. Otherwise two callers could use the same connection.',
      ],
    },
    {
      title: 'Determining the size',
      level: 'advanced',
      language: 'java',
      filename: 'PoolSizing.java',
      code: `public class PoolSizing {
    /** Little's law: simultaneously needed connections = requests per second * holding time. */
    static double needed(double requestsPerSecond, double holdMillis) { return requestsPerSecond * holdMillis / 1000; }

    /** Upper limit per instance that leaves a reserve for administration and migrations. */
    static int limitPerInstance(int databaseLimit, int reserved, int instances) { return (databaseLimit - reserved) / instances; }

    public static void main(String[] args) {
        System.out.println("200/s with 20 ms: " + needed(200, 20));
        System.out.println("200/s with 520 ms (external call inside): " + needed(200, 520));
        System.out.println("limit for 4 instances: " + limitPerInstance(100, 10, 4));
        System.out.println("limit for 20 instances: " + limitPerInstance(100, 10, 20));
    }
}`,
      output: `200/s with 20 ms: 4.0
200/s with 520 ms (external call inside): 104.0
limit for 4 instances: 22
limit for 20 instances: 4`,
      runnable: true,
      steps: [
        'The need depends on how long a connection is held. A call to a foreign service within this time multiplies it.',
        'The first measure is therefore almost always to shorten the holding time and not to enlarge the pool.',
        'With many instances, the limit of the database is decisive. A PgBouncer in front of it can help.',
        'Plan some reserve for peaks and measure under load; the formula gives an average.',
      ],
    },
  ],
  lineByLine: [
    { code: 'config.setMinimumIdle(2)', note: 'HikariCP recommends leaving this out. Then the pool has a fixed size and reacts evenly to peaks.' },
  ],
  realWorld: [
    'With ten instances and a pool of 10 each, the database needs at least 100 connections plus a reserve for administration and migrations.',
  ],
  mistakes: [
    { mistake: 'Choosing the pool as large as possible.', fix: 'Too many simultaneous queries compete for CPU and disk, and everything becomes slower.' },
    { mistake: 'Creating a new pool per request.', fix: 'This is more expensive than no pool; create it once.' },
    { mistake: 'Fetching a second connection within a transaction.', fix: 'With a full pool, all threads wait for each other: a deadlock in the pool.' },
  ],
  bestPractices: [
    'Start small. For many applications, 10 connections per instance are enough; the default of HikariCP is also 10.',
    'Set the waiting time to a few seconds, so that errors become visible quickly.',
    'One pool per application, created at startup and closed on shutdown.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a connection pool?', answer: 'A store of open database connections that are borrowed and returned. It saves the time for opening and limits the number of simultaneous connections.' },
    { level: 'beginner', question: 'What happens when `close()` is called on a connection from the pool?', answer: 'The physical connection remains open and goes back to the pool. Only the wrapper that the application holds becomes invalid.' },
    { level: 'intermediate', question: 'What does `connectionTimeout` mean in HikariCP?', answer: 'How long a thread waits for a free connection before an exception is thrown. It is not the time limit for a query.' },
    { level: 'intermediate', question: 'Why should `maxLifetime` be shorter than the limit of the database or the network?', answer: 'Otherwise the other side closes a connection that the pool still considers usable, and the next query fails. The pool should replace it beforehand.' },
    { level: 'advanced', question: 'Why can a smaller pool be faster?', answer: 'A database can only work on as many queries really in parallel as there are cores and disks. Any more lead to context switches and competition for locks. Waiting in the pool is cheaper than waiting in the database.' },
    { level: 'scenario', question: 'A service scales from 5 to 30 instances under load, and the database then refuses connections. What was not considered?', answer: 'The total number is instances times pool size. I limit the pool per instance, set a maximum number of instances, or put a pooler such as PgBouncer in transaction mode in front of it, noting its restrictions on session state.' },
    { level: 'production', question: 'Response times rise, and the metric "pending threads" of the pool is high. How do you proceed?', answer: 'I look at how long connections are held. I search for slow queries, N+1 patterns and external calls within transactions. Only when the holding time is short and the database has capacity do I enlarge the pool.' },
  ],
  assignments: [
    { level: 'beginner', title: 'With and without a pool', task: 'Run 500 small queries once with `DriverManager` and once with HikariCP.', expected: 'You have two measured times and can name the share of opening a connection.' },
    { level: 'intermediate', title: 'Provoking exhaustion', task: 'Set the pool to 2 and start 5 threads that hold a connection for 5 seconds each.', expected: 'You see the timeout exception and the number of waiting threads in the metrics.' },
    { level: 'advanced', title: 'Calculating', task: 'Determine a suitable size for 300 requests/s, 15 ms holding time, 6 instances and a database limit of 200.', expected: 'The calculation contains need, reserve and the total number across all instances.' },
  ],
  quiz: [
    { question: 'What does `close()` do with a pooled connection?', options: ['It returns it to the pool', 'It ends the TCP connection', 'Nothing'], answer: 0, explanation: 'The physical connection is then available to the next caller.' },
    { question: 'What should be looked at first when the pool is exhausted?', options: ['Set the size to 500', 'How long connections are held', 'Switch off the pool'], answer: 1, explanation: 'Long holding times are the most common cause; a larger pool only postpones the problem.' },
    { question: '8 instances with a pool of 15 each: how many connections can arise?', options: ['15', '23', '120'], answer: 2, explanation: 'Each instance has its own pool; the database sees the sum.' },
  ],
  diagrams: [],
};
