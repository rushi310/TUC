import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'statement',
  title: 'Statement',
  level: 'intermediate',
  minutes: 15,
  summary: 'Executing fixed SQL commands, the difference between `executeQuery` and `executeUpdate`, and why a `Statement` with user input is dangerous.',

  definition: [
    'A `Statement` sends an SQL text exactly as it is to the database.',
    'It is suitable for fixed commands without variable values, for example for creating tables.',
  ],
  why: [
    'It is the basis on which you understand how commands are executed. And it shows why `PreparedStatement` exists.',
  ],
  internals: [
    '`executeQuery` is for commands that deliver rows and returns a `ResultSet`.',
    '`executeUpdate` is for `INSERT`, `UPDATE`, `DELETE` and DDL and returns the number of affected rows, for DDL 0.',
    '`execute` accepts everything and returns `true` if the first result is a `ResultSet`. `executeLargeUpdate` returns a `long`.',
    'A `Statement` has at most one open `ResultSet`. A new query closes the old one.',
  ],
  syntax: [
    {
      title: 'Creating a table',
      level: 'beginner',
      language: 'java',
      code: `try (Statement statement = connection.createStatement()) {
    statement.executeUpdate("CREATE TABLE IF NOT EXISTS notes (id SERIAL PRIMARY KEY, text VARCHAR(200) NOT NULL)");
}`,
    },
    {
      title: 'Query',
      level: 'intermediate',
      language: 'java',
      code: `try (Statement statement = connection.createStatement();
     ResultSet rows = statement.executeQuery("SELECT id, text FROM notes ORDER BY id")) {
    while (rows.next()) System.out.println(rows.getInt("id") + " " + rows.getString("text"));
}`,
    },
    {
      title: 'Limits',
      level: 'advanced',
      language: 'java',
      code: `statement.setQueryTimeout(10);   // seconds
statement.setMaxRows(1000);
statement.setFetchSize(200);`,
    },
  ],
  examples: [
    {
      title: 'Which method for which command',
      level: 'beginner',
      language: 'java',
      filename: 'StatementKinds.java',
      code: `import java.sql.*;

public class StatementKinds {
    public static void main(String[] args) throws SQLException {
        String url = "jdbc:postgresql://localhost:5432/shop";
        try (Connection connection = DriverManager.getConnection(url, "shop", System.getenv("DB_PASSWORD"));
             Statement statement = connection.createStatement()) {
            System.out.println("DDL: " + statement.executeUpdate("CREATE TEMP TABLE colours (name TEXT)"));
            System.out.println("INSERT: " + statement.executeUpdate("INSERT INTO colours VALUES ('red'), ('blue')"));
            System.out.println("UPDATE: " + statement.executeUpdate("UPDATE colours SET name = 'green' WHERE name = 'pink'"));
            try (ResultSet rows = statement.executeQuery("SELECT name FROM colours ORDER BY name")) {
                while (rows.next()) System.out.println(rows.getString(1));
            }
            System.out.println("execute returns rows: " + statement.execute("SELECT 1"));
        }
    }
}`,
      output: `DDL: 0
INSERT: 2
UPDATE: 0
blue
red
execute returns rows: true`,
      steps: [
        'The number 0 for `UPDATE` is not an error: no row fulfilled the condition.',
        'The temporary table disappears with the connection, so the example leaves nothing behind.',
        '`executeQuery` with an `INSERT` would lead to an exception, because no rows come back.',
      ],
    },
    {
      title: 'How an injection arises',
      level: 'intermediate',
      language: 'java',
      filename: 'InjectionText.java',
      code: `public class InjectionText {
    static String loginQuery(String email, String password) {
        return "SELECT id FROM users WHERE email = '" + email + "' AND password = '" + password + "'";
    }
    static String searchQuery(String term) {
        return "SELECT name FROM products WHERE name LIKE '%" + term + "%'";
    }

    public static void main(String[] args) {
        System.out.println(loginQuery("asha@example.com", "pw"));
        System.out.println(loginQuery("' OR '1'='1' --", "anything"));
        System.out.println(searchQuery("' UNION SELECT email FROM users --"));
        System.out.println(searchQuery("O'Reilly"));
    }
}`,
      output: `SELECT id FROM users WHERE email = 'asha@example.com' AND password = 'pw'
SELECT id FROM users WHERE email = '' OR '1'='1' --' AND password = 'anything'
SELECT name FROM products WHERE name LIKE '%' UNION SELECT email FROM users --%'
SELECT name FROM products WHERE name LIKE '%O'Reilly%'`,
      runnable: true,
      steps: [
        'In the second line, the input ends the text and adds a condition that is always true. `--` makes the rest a comment.',
        'In the third line, the search delivers the email addresses of all users.',
        'The last line shows: even without an attack, the program fails with a completely normal name.',
        'The example only builds texts and does not send them. `PreparedStatement` solves both problems.',
      ],
    },
    {
      title: 'Fixed commands from a script',
      level: 'advanced',
      language: 'java',
      filename: 'SchemaScript.java',
      code: `import java.util.*;

public class SchemaScript {
    /** Simple splitting for your own scripts: ; at the end of a line, comments with -- are removed. */
    static List<String> split(String script) {
        List<String> commands = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String line : script.lines().toList()) {
            String text = line.strip();
            if (text.isEmpty() || text.startsWith("--")) continue;
            current.append(current.isEmpty() ? "" : " ").append(text);
            if (text.endsWith(";")) {
                commands.add(current.substring(0, current.length() - 1));
                current.setLength(0);
            }
        }
        if (!current.isEmpty()) throw new IllegalArgumentException("command without ;: " + current);
        return commands;
    }

    public static void main(String[] args) {
        String script = """
            -- products
            CREATE TABLE products (
              id SERIAL PRIMARY KEY,
              name TEXT NOT NULL
            );
            CREATE INDEX products_name ON products (name);
            """;
        List<String> commands = split(script);
        for (int i = 0; i < commands.size(); i++) System.out.println((i + 1) + ". " + commands.get(i));
        try { split("DROP TABLE x"); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
    }
}`,
      output: `1. CREATE TABLE products ( id SERIAL PRIMARY KEY, name TEXT NOT NULL )
2. CREATE INDEX products_name ON products (name)
command without ;: DROP TABLE x`,
      runnable: true,
      steps: [
        'Each command is then passed to `statement.executeUpdate`. Since the script belongs to the program, a `Statement` is justified here.',
        'The simple splitting fails with functions that contain `;` themselves. In projects, use Flyway or Liquibase.',
        'These tools also remember which scripts have already been run.',
      ],
    },
  ],
  lineByLine: [
    { code: 'statement.execute(sql)', note: 'Useful if you do not know what is in `sql`. `getResultSet()` or `getUpdateCount()` then delivers the result.' },
  ],
  realWorld: [
    'Migration tools such as Flyway execute SQL files as statements, since nothing in them comes from users.',
  ],
  mistakes: [
    { mistake: 'Replacing quotation marks by hand with `replace("\'", "\'\'")`.', fix: 'This overlooks cases, such as numbers without quotation marks. Only parameters separate command and data.' },
    { mistake: 'Using `executeQuery` for an `UPDATE`.', fix: 'Use `executeUpdate` and check the number returned.' },
    { mistake: 'Ignoring the number of affected rows.', fix: '0 with an `UPDATE` by id means: the record does not exist.' },
  ],
  bestPractices: [
    'Use `Statement` only for SQL that is completely in the source code.',
    'As soon as a value is variable, take a `PreparedStatement`, even if it is "only a number".',
  ],
  interview: [
    { level: 'beginner', question: 'What is a `Statement` used for?', answer: 'For fixed SQL commands without variable values, such as DDL or maintenance commands. The text is sent to the database unchanged.' },
    { level: 'beginner', question: 'What do `executeQuery`, `executeUpdate` and `execute` return?', answer: '`executeQuery` a `ResultSet`, `executeUpdate` the number of changed rows, and `execute` a boolean that says whether the first result is a `ResultSet`.' },
    { level: 'intermediate', question: 'What is an SQL injection?', answer: 'Input is interpreted as a part of the command because it was inserted into the SQL text. An attacker can thereby read, change or delete data, or bypass the login.' },
    { level: 'intermediate', question: 'Why is escaping by hand not enough?', answer: 'The rules depend on the database, the context and the character set. Numbers, identifiers and `LIKE` each need something different, and a single forgotten place is sufficient for an attack.' },
    { level: 'advanced', question: 'What effect does `setFetchSize` have?', answer: 'It suggests to the driver how many rows are loaded per network trip. With PostgreSQL, it only works with auto-commit switched off; otherwise, the entire result is loaded into memory.' },
    { level: 'scenario', question: 'A column name for sorting comes from the URL. A parameter does not work there. What do you do?', answer: 'Identifiers cannot be parameters. I map the permitted values through an allowlist, for example `Map.of("price", "price_cents")`, and reject everything else.' },
    { level: 'production', question: 'A report query sometimes blocks the database for minutes. How do you limit that?', answer: 'With `setQueryTimeout`, a limit for rows, a read-only user with its own pool, and if necessary `statement_timeout` on the server. After that, I look at the query plan.' },
  ],
  assignments: [
    { level: 'beginner', title: 'DDL program', task: 'Create the tables `departments` and `employees` with a foreign key using `Statement`.', expected: 'Running it a second time does not cause an error, and the order of creation is right.' },
    { level: 'intermediate', title: 'Building an attack', task: 'In the example `InjectionText`, find an input that returns all products regardless of the search term.', expected: 'You show the resulting SQL and explain which character is decisive.' },
    { level: 'advanced', title: 'Safe sorting', task: 'Write a method that turns `sort=price&dir=desc` into an `ORDER BY`.', expected: 'Only permitted columns and `ASC`/`DESC` get into the SQL; everything else leads to an exception.' },
  ],
  quiz: [
    { question: 'Which method returns the number of changed rows?', options: ['executeQuery', 'executeUpdate', 'getResultSet'], answer: 1, explanation: '`executeUpdate` is intended for commands that change something.' },
    { question: 'When is a `Statement` acceptable?', options: ['When the input comes from a logged-in user', 'When it is only a number from a form', 'When the SQL is fixed completely in the source code'], answer: 2, explanation: 'As soon as a value comes from outside, it must be passed as a parameter.' },
    { question: 'What does `--` do in an injection?', options: ['It comments out the rest of the command', 'It ends the connection', 'It deletes the table'], answer: 0, explanation: 'The remaining conditions, such as the password check, are then ignored.' },
  ],
  diagrams: [],
};
