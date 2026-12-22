import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'employee-management-system',
  title: 'Employee Management System',
  level: 'intermediate',
  minutes: 60,
  summary: 'A complete console application with JDBC: employees and departments with CRUD, search, reports, validation and understandable error messages, including setup steps.',

  definition: [
    'The application manages departments and employees in a relational database. It consists of schema, model, DAO, service and a command line.',
    'It brings together what you have learned: `PreparedStatement`, transactions, pool, DAO and the handling of errors.',
  ],
  why: [
    'Individual techniques are easy; the difficulty lies in the interplay. This project shows a structure that can later be transferred to Spring almost unchanged.',
  ],
  internals: [
    'Layers: `Main` (input/output) → `EmployeeService` (rules, transactions) → `EmployeeDao` (SQL) → database.',
    'Rules are secured twice: in the service for good messages, in the database as a constraint for reliability.',
    'Setup: 1. start the database, 2. create the schema, 3. set the environment variables, 4. run `./mvnw compile exec:java`.',
  ],
  syntax: [
    {
      title: 'Project structure',
      level: 'beginner',
      language: 'text',
      code: `employee-management/
├── pom.xml                         postgresql, HikariCP, JUnit 5
├── README.md                       setup steps
├── db/schema.sql
└── src/main/java/com/example/hr/
    ├── Main.java                   commands and output
    ├── EmployeeService.java        rules and transactions
    ├── Employee.java, Department.java
    ├── EmployeeDao.java            interface
    └── JdbcEmployeeDao.java        SQL`,
    },
    {
      title: 'Running',
      level: 'intermediate',
      language: 'bash',
      code: `export DB_URL=jdbc:postgresql://localhost:5432/hr DB_USER=hr DB_PASSWORD="$(cat ~/.hr-db-password)"
psql "postgresql://hr@localhost:5432/hr" -f db/schema.sql
./mvnw -q compile exec:java -Dexec.mainClass=com.example.hr.Main -Dexec.args="list"`,
    },
    {
      title: 'Commands',
      level: 'advanced',
      language: 'text',
      code: `hire <name> <email> <department> <salary>
list [--department <name>] [--search <text>]
raise <email> <percent>
move <email> <department>
leave <email>
report`,
    },
  ],
  examples: [
    {
      title: 'The schema',
      level: 'beginner',
      language: 'sql',
      filename: 'db/schema.sql',
      code: `CREATE TABLE IF NOT EXISTS departments (
  id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS employees (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name           VARCHAR(120) NOT NULL CHECK (length(trim(name)) > 0),
  email          VARCHAR(254) NOT NULL,
  salary         NUMERIC(12, 2) NOT NULL CHECK (salary > 0),
  department_id  BIGINT NOT NULL REFERENCES departments (id) ON DELETE RESTRICT,
  hired_on       DATE NOT NULL DEFAULT CURRENT_DATE,
  left_on        DATE,
  CHECK (left_on IS NULL OR left_on >= hired_on)
);

CREATE UNIQUE INDEX IF NOT EXISTS employees_email_unique ON employees (lower(email));
CREATE INDEX IF NOT EXISTS employees_department ON employees (department_id) WHERE left_on IS NULL;

INSERT INTO departments (name) VALUES ('Engineering'), ('Sales'), ('Support') ON CONFLICT DO NOTHING;`,
      output: `CREATE TABLE
CREATE TABLE
CREATE INDEX
CREATE INDEX
INSERT 0 3`,
      steps: [
        '`NUMERIC` instead of `DOUBLE PRECISION`, because amounts of money must be exact.',
        '`RESTRICT` prevents a department from being deleted as long as employees belong to it.',
        'Whoever leaves gets a `left_on` date. The record is kept for later reports.',
        'The script can be run several times without an error.',
      ],
    },
    {
      title: 'The data access',
      level: 'intermediate',
      language: 'java',
      filename: 'JdbcEmployeeDao.java',
      code: `package com.example.hr;

import java.math.BigDecimal;
import java.sql.*;
import java.util.*;

record Employee(Long id, String name, String email, BigDecimal salary, String department) { }
record DepartmentReport(String department, int employees, BigDecimal averageSalary) { }

class JdbcEmployeeDao implements EmployeeDao {
    @Override public long insert(Connection c, Employee e) throws SQLException {
        String sql = """
            INSERT INTO employees (name, email, salary, department_id)
            SELECT ?, ?, ?, d.id FROM departments d WHERE d.name = ?
            RETURNING id""";
        try (PreparedStatement s = c.prepareStatement(sql)) {
            s.setString(1, e.name()); s.setString(2, e.email()); s.setBigDecimal(3, e.salary()); s.setString(4, e.department());
            try (ResultSet r = s.executeQuery()) {
                if (!r.next()) throw new NoSuchElementException("department does not exist: " + e.department());
                return r.getLong("id");
            }
        }
    }

    @Override public List<Employee> search(Connection c, String text, String department) throws SQLException {
        StringBuilder sql = new StringBuilder("""
            SELECT e.id, e.name, e.email, e.salary, d.name AS department
            FROM employees e JOIN departments d ON d.id = e.department_id
            WHERE e.left_on IS NULL""");
        List<Object> parameters = new ArrayList<>();
        if (text != null) {
            sql.append(" AND (e.name ILIKE ? OR e.email ILIKE ?)");
            String pattern = "%" + text.replace("\\\\", "\\\\\\\\").replace("%", "\\\\%").replace("_", "\\\\_") + "%";
            parameters.add(pattern); parameters.add(pattern);
        }
        if (department != null) { sql.append(" AND d.name = ?"); parameters.add(department); }
        sql.append(" ORDER BY e.name, e.id LIMIT 200");
        try (PreparedStatement s = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < parameters.size(); i++) s.setObject(i + 1, parameters.get(i));
            try (ResultSet r = s.executeQuery()) {
                List<Employee> found = new ArrayList<>();
                while (r.next()) found.add(new Employee(r.getLong("id"), r.getString("name"), r.getString("email"),
                    r.getBigDecimal("salary"), r.getString("department")));
                return found;
            }
        }
    }

    @Override public List<DepartmentReport> report(Connection c) throws SQLException {
        String sql = """
            SELECT d.name, count(e.id) AS employees, round(avg(e.salary), 2) AS average
            FROM departments d LEFT JOIN employees e ON e.department_id = d.id AND e.left_on IS NULL
            GROUP BY d.id, d.name ORDER BY d.name""";
        try (PreparedStatement s = c.prepareStatement(sql); ResultSet r = s.executeQuery()) {
            List<DepartmentReport> result = new ArrayList<>();
            while (r.next()) result.add(new DepartmentReport(r.getString("name"), r.getInt("employees"), r.getBigDecimal("average")));
            return result;
        }
    }
}`,
      output: `DepartmentReport[department=Engineering, employees=2, averageSalary=61500.00]
DepartmentReport[department=Sales, employees=1, averageSalary=48000.00]
DepartmentReport[department=Support, employees=0, averageSalary=null]`,
      steps: [
        'The methods receive the connection as a parameter, so that the service can combine several of them in one transaction.',
        '`INSERT ... SELECT` looks up the department in the same command. If it is missing, no row comes back.',
        'The condition `left_on IS NULL` is in the `ON` of the `LEFT JOIN`. In the `WHERE`, departments without employees would disappear.',
        'The average of an empty department is `NULL`, not 0.',
        'The interface `EmployeeDao` declares exactly these methods plus `findByEmail`, `updateSalary`, `move` and `leave`.',
      ],
    },
    {
      title: 'Rules and errors in the service',
      level: 'advanced',
      language: 'java',
      filename: 'HireRules.java',
      code: `import java.math.*;
import java.sql.SQLException;
import java.util.*;

public class HireRules {
    record Request(String name, String email, String salary, String department) { }
    static class ValidationException extends RuntimeException {
        final Map<String, String> errors;
        ValidationException(Map<String, String> errors) { super("invalid input"); this.errors = errors; }
    }

    static BigDecimal validate(Request r) {
        Map<String, String> errors = new LinkedHashMap<>();
        if (r.name() == null || r.name().isBlank()) errors.put("name", "is missing");
        if (r.email() == null || !r.email().matches("[^@\\\\s]+@[^@\\\\s]+\\\\.[^@\\\\s]+")) errors.put("email", "is not an email address");
        BigDecimal salary = null;
        try {
            salary = new BigDecimal(r.salary());
            if (salary.signum() <= 0) errors.put("salary", "must be positive");
            else if (salary.scale() > 2) errors.put("salary", "at most two decimal places");
        } catch (NumberFormatException e) { errors.put("salary", "is not a number"); }
        if (!errors.isEmpty()) throw new ValidationException(errors);
        return salary;
    }

    static BigDecimal raise(BigDecimal salary, BigDecimal percent) {
        if (percent.signum() <= 0 || percent.compareTo(new BigDecimal("25")) > 0) throw new IllegalArgumentException("raise must be between 0 and 25 percent");
        return salary.multiply(BigDecimal.ONE.add(percent.movePointLeft(2))).setScale(2, RoundingMode.HALF_UP);
    }

    /** Turns a technical error into a sentence for the user. Details go to the log. */
    static String message(SQLException e) {
        return switch (String.valueOf(e.getSQLState())) {
            case "23505" -> "An employee with this email address already exists.";
            case "23503" -> "The department still has employees or does not exist.";
            case "23514" -> "A value violates a rule of the database.";
            case String s when s.startsWith("08") -> "The database cannot be reached. Please try again later.";
            default -> "Unexpected error. Please contact support.";
        };
    }

    public static void main(String[] args) {
        System.out.println("salary " + validate(new Request("Asha Patil", "asha@example.com", "61000.00", "Engineering")));
        try { validate(new Request(" ", "asha(at)example.com", "12,5", "Sales")); }
        catch (ValidationException e) { e.errors.forEach((field, text) -> System.out.println(field + " " + text)); }
        System.out.println("after raise " + raise(new BigDecimal("61000.00"), new BigDecimal("3.5")));
        try { raise(new BigDecimal("61000"), new BigDecimal("80")); } catch (IllegalArgumentException e) { System.out.println(e.getMessage()); }
        System.out.println(message(new SQLException("duplicate key value violates ...", "23505")));
        System.out.println(message(new SQLException("connection refused", "08001")));
    }
}`,
      output: `salary 61000.00
name is missing
email is not an email address
salary is not a number
after raise 63135.00
raise must be between 0 and 25 percent
An employee with this email address already exists.
The database cannot be reached. Please try again later.`,
      runnable: true,
      steps: [
        'All input errors are reported at once, each with its field.',
        'The calculation uses `BigDecimal` with a stated rounding. `double` would deliver cent errors.',
        'The unique email address is checked by the database. A query beforehand would not be safe with two simultaneous entries.',
        'The technical message remains in the log and is not shown to the user.',
      ],
    },
  ],
  lineByLine: [
    { code: 'INSERT ... SELECT ... RETURNING id', note: '`RETURNING` is available in PostgreSQL, SQLite and MariaDB. In MySQL, use `getGeneratedKeys()`.' },
  ],
  realWorld: [
    'This is how many internal tools begin. The same service later gets a REST interface instead of a command line.',
  ],
  mistakes: [
    { mistake: 'Actually deleting employees with `DELETE`.', fix: 'Set `left_on`; deletion after the legal retention period is a separate, deliberate process.' },
    { mistake: 'Calculating averages in Java after loading all rows.', fix: '`avg` and `GROUP BY` in the database only transfer the result.' },
    { mistake: 'Showing the user the message of the `SQLException`.', fix: 'It reveals tables and values; translate it and log the original.' },
  ],
  bestPractices: [
    'First the schema with constraints, then the code.',
    'Write down the setup steps in a README so that another person can start the project within ten minutes.',
    'Salaries are personal data: do not log them, and restrict who can query them.',
  ],
  interview: [
    { level: 'beginner', question: 'How is the application divided?', answer: 'Into input and output, a service with rules and transactions, a DAO with SQL, and the schema. Each layer only knows the one below it.' },
    { level: 'beginner', question: 'Why does each department have its own table and not just a text column?', answer: 'Spelling variants and duplicate names are prevented, a name is changed in one place, and the foreign key guarantees that the department exists.' },
    { level: 'intermediate', question: 'Why validate in the service and in the database?', answer: 'The service provides helpful messages for all fields at once. The constraint protects against other programs, errors in the code and simultaneous access.' },
    { level: 'intermediate', question: 'Why is the filter on active employees in the `ON` and not in the `WHERE` in the report?', answer: 'With a `LEFT JOIN`, a department without employees has `NULL` values. In the `WHERE`, a condition on the right table can remove these rows; in the `ON`, they remain with the number 0.' },
    { level: 'advanced', question: 'How would you log changes to salaries?', answer: 'With a separate table containing employee, old and new value, time and the acting person, written in the same transaction as the change. Application accounts may only insert there, not change or delete.' },
    { level: 'scenario', question: 'The application is to get a web interface. What can be reused?', answer: 'Schema, DAO and service remain. `Main` is replaced by controllers; added are authentication, authorisation for salary data, paging, and transaction control by the framework.' },
    { level: 'production', question: 'Two HR employees change the same person at the same time, and one change disappears. How do you solve this?', answer: 'With a version column: the `UPDATE` contains `AND version = ?`. If 0 rows are affected, the second person sees the new state and decides. For salary changes, I also keep the change log.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Putting it into operation', task: 'Create the project with schema, DAO, service and the commands `hire`, `list` and `report`.', expected: 'After following the README, all three commands work with an empty database.' },
    { level: 'intermediate', title: 'Completing it', task: 'Add `raise`, `move` and `leave`, each with validation and a transaction.', expected: 'A raise for an unknown email address changes nothing and gives a clear message.' },
    { level: 'advanced', title: 'Testing', task: 'Write integration tests with Testcontainers for duplicate email address, unknown department and the report with an empty department.', expected: 'The tests run on an empty machine with Docker and fail if you remove the corresponding constraint.' },
  ],
  quiz: [
    { question: 'Why does the report use a `LEFT JOIN`?', options: ['It is faster', 'So that departments without employees also appear', 'To remove duplicates'], answer: 1, explanation: 'An inner join would leave out empty departments.' },
    { question: 'Which type suits a salary?', options: ['NUMERIC / BigDecimal', 'DOUBLE / double', 'VARCHAR / String'], answer: 0, explanation: 'Binary floating-point numbers cannot represent many decimal amounts exactly.' },
    { question: 'How do you reliably prevent duplicate email addresses?', options: ['With a SELECT before the INSERT', 'With synchronized', 'With a unique index in the database'], answer: 2, explanation: 'It also applies with several instances and simultaneous requests.' },
  ],
  diagrams: [],
};
