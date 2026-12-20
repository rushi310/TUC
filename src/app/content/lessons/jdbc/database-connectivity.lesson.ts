import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'database-connectivity',
  title: 'Database Connectivity',
  level: 'intermediate',
  minutes: 20,
  summary: 'How a Java program reaches a relational database: the JDBC architecture, the role of the driver manager, and the structure of a connection URL.',

  definition: [
    'JDBC (Java Database Connectivity) is the standard interface in the JDK for access to relational databases. It is in the packages `java.sql` and `javax.sql`.',
    'Your program uses interfaces such as `Connection` and `PreparedStatement`. The driver of the database manufacturer supplies the implementation.',
  ],
  why: [
    'Without a standard, each database would need its own API, and changing the database would mean rewriting the program.',
    'JPA, Hibernate, Spring Data and jOOQ all work on top of JDBC. Anyone who understands it can also read their error messages.',
  ],
  internals: [
    'The layers: application → JDBC API → driver → network protocol → database server.',
    'Drivers register themselves. `DriverManager` finds them since JDBC 4.0 through the `ServiceLoader`, that is, through an entry in the driver JAR.',
    'For a URL, `DriverManager` asks each registered driver whether it accepts it. The first suitable one establishes the connection.',
    'The module `java.sql` belongs to the JDK; in a modular project it needs `requires java.sql;`.',
  ],
  syntax: [
    {
      title: 'The shortest way',
      level: 'beginner',
      language: 'java',
      code: `try (Connection connection = DriverManager.getConnection(url, user, password)) {
    System.out.println(connection.getMetaData().getDatabaseProductName());
}`,
    },
    {
      title: 'Structure of the URL',
      level: 'intermediate',
      language: 'text',
      code: `jdbc:postgresql://localhost:5432/shop
jdbc:mysql://localhost:3306/shop
jdbc:h2:mem:test
 │      │        │        │    └ database
 │      │        │        └ port
 │      │        └ computer
 │      └ subprotocol: selects the driver
 └ always jdbc`,
    },
    {
      title: 'Parameters in the URL',
      level: 'advanced',
      language: 'text',
      code: `jdbc:postgresql://db.example.com:5432/shop?sslmode=verify-full&connectTimeout=5&socketTimeout=30&ApplicationName=shop-api`,
    },
  ],
  examples: [
    {
      title: 'First connection',
      level: 'beginner',
      language: 'java',
      filename: 'FirstConnection.java',
      code: `import java.sql.*;

public class FirstConnection {
    public static void main(String[] args) throws SQLException {
        String url = "jdbc:postgresql://localhost:5432/shop";
        String password = System.getenv("DB_PASSWORD");
        try (Connection connection = DriverManager.getConnection(url, "shop", password)) {
            DatabaseMetaData meta = connection.getMetaData();
            System.out.println("connected to " + meta.getDatabaseProductName());
            System.out.println("read-only: " + connection.isReadOnly());
            System.out.println("valid: " + connection.isValid(2));
        }
    }
}`,
      output: `connected to PostgreSQL
read-only: false
valid: true`,
      steps: [
        '`DriverManager` recognises by `jdbc:postgresql:` which driver is responsible.',
        'The password comes from the environment and is not in the source code.',
        '`isValid(2)` asks the server and waits for at most two seconds.',
      ],
    },
    {
      title: 'What happens without a driver',
      level: 'intermediate',
      language: 'java',
      filename: 'NoDriver.java',
      code: `import java.sql.*;
import java.util.*;

public class NoDriver {
    public static void main(String[] args) {
        List<Driver> drivers = Collections.list(DriverManager.getDrivers());
        System.out.println("registered drivers: " + drivers.size());
        try {
            DriverManager.getConnection("jdbc:postgresql://localhost:5432/shop", "shop", "x");
        } catch (SQLException e) {
            System.out.println(e.getMessage());
            System.out.println("SQLState " + e.getSQLState());
        }
    }
}`,
      output: `registered drivers: 0
No suitable driver found for jdbc:postgresql://localhost:5432/shop
SQLState 08001`,
      runnable: true,
      steps: [
        'The JDK contains the interfaces but no driver. This program is therefore compiled without errors and fails at runtime.',
        'The message means one of two things: the JAR is missing from the classpath, or the URL has a typing error such as `jdbc:postgres:`.',
        '`SQLState` is a standardised five-character code. The class `08` stands for connection errors.',
      ],
    },
    {
      title: 'A driver of our own shows the architecture',
      level: 'advanced',
      language: 'java',
      filename: 'TinyDriver.java',
      code: `import java.lang.reflect.Proxy;
import java.sql.*;
import java.util.*;
import java.util.logging.Logger;

public class TinyDriver implements Driver {
    public boolean acceptsURL(String url) { return url.startsWith("jdbc:tiny:"); }
    public Connection connect(String url, Properties info) {
        if (!acceptsURL(url)) return null;                        // "not responsible", the next driver is asked
        System.out.println("driver connects as " + info.getProperty("user"));
        return (Connection) Proxy.newProxyInstance(TinyDriver.class.getClassLoader(), new Class<?>[] {Connection.class},
            (proxy, method, args) -> switch (method.getName()) {
                case "getCatalog" -> url.substring("jdbc:tiny:".length());
                case "close" -> { System.out.println("closed"); yield null; }
                default -> throw new SQLFeatureNotSupportedException(method.getName());
            });
    }
    public int getMajorVersion() { return 1; }
    public int getMinorVersion() { return 0; }
    public boolean jdbcCompliant() { return false; }
    public DriverPropertyInfo[] getPropertyInfo(String url, Properties info) { return new DriverPropertyInfo[0]; }
    public Logger getParentLogger() { return Logger.getLogger("tiny"); }

    public static void main(String[] args) throws SQLException {
        DriverManager.registerDriver(new TinyDriver());
        try (Connection c = DriverManager.getConnection("jdbc:tiny:shop", "asha", "pw")) {
            System.out.println("catalog " + c.getCatalog());
            try { c.createStatement(); } catch (SQLFeatureNotSupportedException e) { System.out.println("not supported: " + e.getMessage()); }
        }
    }
}`,
      output: `driver connects as asha
catalog shop
not supported: createStatement
closed`,
      runnable: true,
      steps: [
        'The program in `main` only uses `java.sql`. The driver behind it is interchangeable.',
        '`connect` returns `null` for foreign URLs, so several drivers can exist side by side.',
        'Real drivers do the same, except that they speak the network protocol of their database.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Class.forName("com.mysql.cj.jdbc.Driver");', note: 'Has been unnecessary since JDBC 4.0 (Java 6). You only still see it in old tutorials.' },
  ],
  realWorld: [
    'A Spring Boot application only states URL, user and password. In the background, HikariCP opens real JDBC connections with them.',
  ],
  mistakes: [
    { mistake: 'Writing `http://` or `postgresql://` instead of `jdbc:postgresql://`.', fix: 'Every URL starts with `jdbc:`.' },
    { mistake: 'Leaving out timeouts.', fix: 'Set `connectTimeout` and `socketTimeout`, or a thread waits without end if the network fails.' },
    { mistake: 'Writing the password into the URL.', fix: 'URLs end up in logs; pass it separately.' },
  ],
  bestPractices: [
    'Program against the interfaces in `java.sql`, never against driver classes.',
    'Keep the connection data outside the code.',
  ],
  interview: [
    { level: 'beginner', question: 'What is JDBC?', answer: 'The standard API of Java for relational databases. It defines interfaces; the manufacturers supply drivers that implement them.' },
    { level: 'beginner', question: 'What does a JDBC URL consist of?', answer: 'Of `jdbc:`, the subprotocol that selects the driver, and a driver-specific part with computer, port, database and parameters.' },
    { level: 'intermediate', question: 'What is the task of `DriverManager`?', answer: 'It manages the registered drivers, asks them one after the other whether they accept the URL, and returns the connection of the first suitable one.' },
    { level: 'intermediate', question: 'What does "No suitable driver found" mean?', answer: 'No registered driver accepts the URL. Either the driver JAR is missing at runtime or the URL is incorrect.' },
    { level: 'advanced', question: 'Why is `DataSource` used in production instead of `DriverManager`?', answer: '`DataSource` is an object with configuration that can be injected and that can contain a pool. `DriverManager` opens a new physical connection every time and works with static state.' },
    { level: 'scenario', question: 'A change of database from MySQL to PostgreSQL is planned. How much does JDBC help?', answer: 'API, driver and URL can be exchanged easily. What remains is SQL that differs: types, `LIMIT` variants, upserts, generated keys and upper and lower case. Integration tests against the real target database are essential.' },
    { level: 'production', question: 'In production, all threads hang when the database server loses its network. Why, and what do you do?', answer: 'Without a socket timeout, a read waits without end. I set a connection and socket timeout as well as a query timeout, limit the waiting time in the pool and test the failure.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Connection test', task: 'Write a program that outputs product, version and driver name of your database.', expected: 'With a running database, three lines appear; with an incorrect password, a clear message and exit code 1.' },
    { level: 'intermediate', title: 'Understanding errors', task: 'Provoke a wrong port, a wrong password and a missing driver and note the SQLState each time.', expected: 'You have a table with three causes and their codes.' },
    { level: 'advanced', title: 'URL parser', task: 'Write a method that splits a PostgreSQL URL into computer, port and database.', expected: 'The port is 5432 if it is missing; an invalid URL is rejected.' },
  ],
  quiz: [
    { question: 'Who implements the interface `Connection`?', options: ['The JDK', 'The driver of the database', 'Your program'], answer: 1, explanation: 'The JDK only contains the interfaces, the driver JAR supplies the classes.' },
    { question: 'Which part of the URL selects the driver?', options: ['The subprotocol after jdbc:', 'The port', 'The database name'], answer: 0, explanation: 'With `jdbc:mysql:`, only the MySQL driver feels responsible.' },
    { question: 'What does JDBC 4.0 save you?', options: ['Closing connections', 'The URL', 'Loading the driver with Class.forName'], answer: 2, explanation: 'Drivers are found through the `ServiceLoader`.' },
  ],
  diagrams: [],
};
