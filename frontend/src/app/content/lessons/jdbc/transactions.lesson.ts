import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'jdbc',
  topicId: 'transactions',
  title: 'Transactions',
  level: 'intermediate',
  minutes: 25,
  summary: 'Several commands as a unit: auto-commit, commit and rollback, savepoints, and the isolation levels with their typical errors.',

  definition: [
    'A transaction combines several commands. Either all take effect or none.',
    'ACID describes the guarantees: atomicity, consistency, isolation and durability.',
    'The isolation level determines how much of other simultaneous transactions can be seen.',
  ],
  why: [
    'With a transfer, a withdrawal without a deposit must not remain. Exactly this happens if the program crashes between two independent commands.',
  ],
  internals: [
    'JDBC begins with auto-commit switched on: each command is its own transaction.',
    '`setAutoCommit(false)` starts a transaction that ends with `commit()` or `rollback()`. After that, the next one begins automatically.',
    'A `Savepoint` marks an intermediate state to which you can go back without giving up the whole transaction.',
    'In PostgreSQL, the transaction is unusable after an error (SQLState 25P02) until a rollback takes place, also to a savepoint.',
    'Levels: read uncommitted, read committed (default of PostgreSQL), repeatable read (default of MySQL InnoDB), serializable.',
  ],
  syntax: [
    {
      title: 'Basic structure',
      level: 'beginner',
      language: 'java',
      code: `connection.setAutoCommit(false);
try {
    withdraw(connection, from, amount);
    deposit(connection, to, amount);
    connection.commit();
} catch (SQLException | RuntimeException e) {
    connection.rollback();
    throw e;
}`,
    },
    {
      title: 'Savepoint',
      level: 'intermediate',
      language: 'java',
      code: `Savepoint beforeBonus = connection.setSavepoint();
try { addBonus(connection); } catch (SQLException e) { connection.rollback(beforeBonus); }
connection.commit();`,
    },
    {
      title: 'Isolation level',
      level: 'advanced',
      language: 'java',
      code: `connection.setTransactionIsolation(Connection.TRANSACTION_SERIALIZABLE);`,
    },
  ],
  examples: [
    {
      title: 'Transfer',
      level: 'beginner',
      language: 'java',
      filename: 'Transfer.java',
      code: `import java.sql.*;

public class Transfer {
    static void transfer(Connection c, long from, long to, long cents) throws SQLException {
        if (cents <= 0) throw new IllegalArgumentException("amount must be positive");
        c.setAutoCommit(false);
        try (PreparedStatement withdraw = c.prepareStatement("UPDATE accounts SET balance = balance - ? WHERE id = ? AND balance >= ?");
             PreparedStatement deposit = c.prepareStatement("UPDATE accounts SET balance = balance + ? WHERE id = ?")) {
            withdraw.setLong(1, cents); withdraw.setLong(2, from); withdraw.setLong(3, cents);
            if (withdraw.executeUpdate() != 1) throw new IllegalStateException("account missing or not enough money");
            deposit.setLong(1, cents); deposit.setLong(2, to);
            if (deposit.executeUpdate() != 1) throw new IllegalStateException("target account missing");
            c.commit();
        } catch (SQLException | RuntimeException e) {
            c.rollback();
            throw e;
        } finally {
            c.setAutoCommit(true);
        }
    }
    static long balance(Connection c, long id) throws SQLException {
        try (PreparedStatement s = c.prepareStatement("SELECT balance FROM accounts WHERE id = ?")) {
            s.setLong(1, id);
            try (ResultSet r = s.executeQuery()) { r.next(); return r.getLong(1); }
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:postgresql://localhost:5432/bank", "bank", System.getenv("DB_PASSWORD"))) {
            transfer(c, 1, 2, 3000);                       // initially 10000 and 0
            System.out.println(balance(c, 1) + " / " + balance(c, 2));
            try { transfer(c, 1, 99, 1000); } catch (IllegalStateException e) { System.out.println(e.getMessage()); }
            System.out.println(balance(c, 1) + " / " + balance(c, 2));
        }
    }
}`,
      output: `7000 / 3000
target account missing
7000 / 3000`,
      steps: [
        'The condition `balance >= ?` is in the `UPDATE`. Checking and withdrawing are thereby one inseparable step.',
        'In the second transfer, the withdrawal had already been executed. The rollback makes it undone.',
        '`RuntimeException` is also caught, otherwise the transaction would remain open after an error in the program.',
      ],
    },
    {
      title: 'Commit, rollback and savepoint as a model',
      level: 'intermediate',
      language: 'java',
      filename: 'TransactionModel.java',
      code: `import java.util.*;

public class TransactionModel {
    /** Small in-memory model: changes are only visible to others after commit. */
    static class Store {
        private Map<String, Integer> committed = new TreeMap<>();
        class Tx {
            private Map<String, Integer> working = new TreeMap<>(committed);
            void put(String key, int value) { working.put(key, value); }
            Map<String, Integer> savepoint() { return new TreeMap<>(working); }
            void rollbackTo(Map<String, Integer> savepoint) { working = new TreeMap<>(savepoint); }
            void rollback() { working = new TreeMap<>(committed); }
            void commit() { committed = new TreeMap<>(working); }
        }
    }

    public static void main(String[] args) {
        Store store = new Store();
        Store.Tx tx = store.new Tx();
        tx.put("asha", 100);
        System.out.println("others see " + store.committed + ", I see " + tx.working);
        var savepoint = tx.savepoint();
        tx.put("ravi", -5);
        tx.rollbackTo(savepoint);
        tx.put("meera", 50);
        tx.commit();
        System.out.println("after commit " + store.committed);
        tx.put("asha", 0);
        tx.rollback();
        System.out.println("after rollback " + tx.working);
    }
}`,
      output: `others see {}, I see {asha=100}
after commit {asha=100, meera=50}
after rollback {asha=100, meera=50}`,
      runnable: true,
      steps: [
        'Until the commit, the change is invisible to others. This corresponds to the level read committed.',
        'The return to the savepoint only removes the change for `ravi`. `asha` is kept.',
        'Real databases do not copy all data but keep versions of rows and a log.',
      ],
    },
    {
      title: 'Lost updates and repetition',
      level: 'advanced',
      language: 'java',
      filename: 'LostUpdate.java',
      code: `import java.sql.SQLException;
import java.util.concurrent.Callable;

public class LostUpdate {
    static class Account { long balance = 100; int version = 1; }

    /** UPDATE accounts SET balance = ?, version = version + 1 WHERE id = ? AND version = ? */
    static int update(Account row, long newBalance, int readVersion) {
        if (row.version != readVersion) return 0;
        row.balance = newBalance;
        row.version++;
        return 1;
    }
    static <T> T inTransaction(Callable<T> work, int attempts) throws Exception {
        for (int attempt = 1; ; attempt++) {
            try {
                return work.call();
            } catch (SQLException e) {
                boolean repeatable = "40001".equals(e.getSQLState()) || "40P01".equals(e.getSQLState());
                if (!repeatable || attempt == attempts) throw e;
                System.out.println("attempt " + attempt + " rolled back (" + e.getSQLState() + ")");
            }
        }
    }

    public static void main(String[] args) throws Exception {
        Account naive = new Account();
        long a = naive.balance, b = naive.balance;         // both read 100
        naive.balance = a + 50;
        naive.balance = b + 20;                            // overwrites the first deposit
        System.out.println("without protection: " + naive.balance);

        Account safe = new Account();
        long first = safe.balance, second = safe.balance;
        int version = safe.version;
        System.out.println(update(safe, first + 50, version) + " row, then " + update(safe, second + 20, version) + " rows");
        System.out.println("repeated with fresh data: " + update(safe, safe.balance + 20, safe.version) + ", balance " + safe.balance);

        int[] calls = {0};
        System.out.println(inTransaction(() -> {
            if (++calls[0] == 1) throw new SQLException("deadlock detected", "40P01");
            return "committed on attempt " + calls[0];
        }, 3));
    }
}`,
      output: `without protection: 120
1 row, then 0 rows
repeated with fresh data: 1, balance 170
attempt 1 rolled back (40P01)
committed on attempt 2`,
      runnable: true,
      steps: [
        'Two transactions read the same value and write one after the other. The first deposit is lost, although both were committed.',
        'The column `version` reveals the conflict: the second `UPDATE` affects 0 rows.',
        'Alternatives are `balance = balance + ?` in SQL or `SELECT ... FOR UPDATE`.',
        'On repetition, the whole transaction including reading must be run again, not only the last command.',
      ],
    },
  ],
  lineByLine: [
    { code: 'connection.setReadOnly(true)', note: 'A hint for pure read transactions. The database can optimise, and an accidental write fails.' },
  ],
  realWorld: [
    'In Spring, `@Transactional` controls exactly these JDBC calls. Anyone who knows them understands why a transaction is not effective.',
  ],
  mistakes: [
    { mistake: 'Forgetting `setAutoCommit(false)`.', fix: 'Every command is final immediately, and the rollback has no effect.' },
    { mistake: 'Returning a connection to the pool with auto-commit switched off.', fix: 'Restore it in `finally`; good pools reset it in addition.' },
    { mistake: 'Catching the exception and not rolling back.', fix: 'Locks remain and block others.' },
  ],
  bestPractices: [
    'Keep transactions short. No user input, no call to another service within them.',
    'Always lock rows in the same order to avoid deadlocks.',
    'Repeat the complete transaction after a deadlock (40P01) or a serialisation error (40001).',
  ],
  interview: [
    { level: 'beginner', question: 'What is a transaction?', answer: 'A group of commands that takes effect completely or not at all. It ends with a commit or a rollback.' },
    { level: 'beginner', question: 'What does auto-commit mean?', answer: 'Each individual command is confirmed immediately. For several commands that belong together, it must be switched off.' },
    { level: 'intermediate', question: 'What does ACID mean?', answer: 'Atomicity: all or nothing. Consistency: rules remain fulfilled. Isolation: simultaneous transactions do not disturb each other. Durability: after the commit, the data survives a crash.' },
    { level: 'intermediate', question: 'Which phenomena do the isolation levels prevent?', answer: 'Read committed prevents dirty reads, repeatable read also non-repeatable reads, and serializable also phantoms and all other anomalies. Databases differ in detail; PostgreSQL, for example, prevents phantoms already with repeatable read.' },
    { level: 'advanced', question: 'What is the difference between optimistic and pessimistic locking?', answer: 'Pessimistic locks the row in advance, for example with `FOR UPDATE`. Optimistic does not lock but checks a version when writing and repeats on conflict. It suits rare conflicts.' },
    { level: 'scenario', question: 'Two bookings for the last seat arrive at the same time. How do you prevent overbooking?', answer: 'With a single command such as `UPDATE seats SET free = free - 1 WHERE id = ? AND free > 0` and a check of the number of rows, or with a unique constraint on seat and event. Reading first and writing later is not enough.' },
    { level: 'production', question: 'Deadlocks appear regularly in the log. What do you do?', answer: 'I look in the database log for the commands involved, make all code paths lock in the same order, shorten the transactions, check indexes so that fewer rows are locked, and repeat the transaction with a limit.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Transfer with a test', task: 'Build the transfer with three accounts and provoke an error after the withdrawal.', expected: 'The sum of all balances is the same before and after each attempt.' },
    { level: 'intermediate', title: 'Two sessions', task: 'Open two SQL sessions and observe with read committed when a change becomes visible.', expected: 'You can state in which step the second session sees the new value.' },
    { level: 'advanced', title: 'Version check', task: 'Add a column `version` to a table and implement an update with a conflict message.', expected: 'The second of two simultaneous edits receives "changed in the meantime" instead of overwriting.' },
  ],
  quiz: [
    { question: 'What does a rollback do with auto-commit switched on?', options: ['It undoes the last five commands', 'Nothing useful, every command is already final', 'It deletes the table'], answer: 1, explanation: 'Depending on the driver, it even leads to an exception.' },
    { question: 'What does the SQLState 40001 mean?', options: ['Wrong password', 'Syntax error', 'The transaction could not be serialised and can be repeated'], answer: 2, explanation: 'A repetition of the whole transaction usually helps.' },
    { question: 'How do you avoid deadlocks?', options: ['Always lock rows in the same order', 'Make transactions as long as possible', 'Switch off indexes'], answer: 0, explanation: 'A circle can only arise with different orders.' },
  ],
  diagrams: ['db-transactions'],
};
