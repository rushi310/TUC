import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'transactions',
  title: 'Transactions',
  level: 'advanced',
  minutes: 18,
  summary: 'Transaction management in Spring Boot: declarative `@Transactional`, propagation behaviours such as REQUIRED and REQUIRES_NEW, isolation levels, rollback rules, read-only transactions and the proxy pitfalls.',

  definition: [
    'A Spring transaction groups the database work of a method so it commits together or rolls back together; `@Transactional` declares it and the `PlatformTransactionManager` (JPA: `JpaTransactionManager`) executes it.',
  ],
  why: [
    'Partial updates corrupt data: money debited but not credited, an order without its lines. Correct transaction boundaries and settings prevent that.',
  ],
  internals: [
    'Propagation `REQUIRED` (default) joins an existing transaction or starts one; `REQUIRES_NEW` suspends the outer one and starts an independent one; `MANDATORY` requires an existing one.',
    'Isolation defaults to the database default (READ COMMITTED for PostgreSQL, REPEATABLE READ for MySQL InnoDB).',
    'By default, runtime exceptions and errors roll back; checked exceptions commit unless `rollbackFor` is set.',
    'If an inner `REQUIRED` method throws and the outer catches the exception, the transaction is already marked rollback-only and the outer commit fails with `UnexpectedRollbackException`.',
  ],
  syntax: [
    {
      title: 'A read-only query method',
      level: 'beginner',
      language: 'java',
      code: `@Transactional(readOnly = true)
public List<OrderDto> recentOrders(long customerId) { ... }`,
    },
  ],
  examples: [
    {
      title: 'Rollback rules',
      level: 'beginner',
      language: 'java',
      filename: 'PaymentService.java',
      code: `import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

class GatewayDeclined extends Exception {            // checked
    GatewayDeclined(String m) { super(m); }
}

@Service
class PaymentService {
    private final PaymentRepository payments;
    private final Gateway gateway;
    PaymentService(PaymentRepository payments, Gateway gateway) { this.payments = payments; this.gateway = gateway; }

    @Transactional
    public void payDefault(long orderId) throws GatewayDeclined {
        payments.save(new Payment(orderId, "PENDING"));
        gateway.charge(orderId);                     // throws GatewayDeclined
    }

    @Transactional(rollbackFor = GatewayDeclined.class)
    public void payWithRule(long orderId) throws GatewayDeclined {
        payments.save(new Payment(orderId, "PENDING"));
        gateway.charge(orderId);
    }
}`,
      output: `payDefault(1) throws GatewayDeclined  -> transaction COMMITS, a PENDING payment row remains
payWithRule(2) throws GatewayDeclined -> transaction ROLLS BACK, no payment row`,
      steps: [
        'Checked exceptions do not trigger rollback by default, a surprise for many developers.',
        '`rollbackFor` makes the intention explicit.',
        'Many teams use unchecked domain exceptions so the default rule does what they expect.',
      ],
    },
    {
      title: 'REQUIRES_NEW for an audit trail',
      level: 'intermediate',
      language: 'java',
      filename: 'AuditLogger.java',
      code: `import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
class AuditLogger {
    private final AuditRepository audit;
    AuditLogger(AuditRepository audit) { this.audit = audit; }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String action, String outcome) { audit.save(new AuditEntry(action, outcome)); }
}

@Service
class OrderService {
    private final AuditLogger auditLogger;
    private final OrderRepository orders;
    OrderService(AuditLogger a, OrderRepository o) { this.auditLogger = a; this.orders = o; }

    @Transactional
    public void place(Order order) {
        auditLogger.record("place-order " + order.getRef(), "attempt");   // commits on its own
        orders.save(order);
        if (order.total().signum() <= 0) throw new IllegalStateException("Total must be positive");
    }
}
// place(order with total 0)`,
      output: `orders table: no new row (outer transaction rolled back)
audit table:  place-order A-17 | attempt   (inner transaction committed independently)`,
      steps: [
        '`REQUIRES_NEW` suspends the outer transaction and commits the audit row immediately.',
        'It uses a second database connection while the outer one is held; heavy use can exhaust the pool.',
        '`AuditLogger` is a separate bean, so the call goes through its proxy.',
      ],
    },
    {
      title: 'The rollback-only trap',
      level: 'advanced',
      language: 'java',
      filename: 'RollbackOnly.java',
      code: `import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class DiscountService {
    @Transactional                                   // REQUIRED: joins the caller's transaction
    public void apply(Order o, String code) {
        if (!code.startsWith("VALID")) throw new IllegalArgumentException("Unknown code " + code);
        o.discount(10);
    }
}

@Service
class CheckoutFlow {
    private final DiscountService discounts;
    private final OrderRepository orders;
    CheckoutFlow(DiscountService d, OrderRepository o) { this.discounts = d; this.orders = o; }

    @Transactional
    public void checkout(Order o, String code) {
        orders.save(o);
        try { discounts.apply(o, code); }
        catch (IllegalArgumentException e) { /* ignore invalid code, continue without discount */ }
    }
}
// checkout(order, "BAD")`,
      output: `org.springframework.transaction.UnexpectedRollbackException:
  Transaction silently rolled back because it has been marked as rollback-only
(the order is NOT saved)`,
      steps: [
        'When the exception leaves `DiscountService.apply` through its proxy, the shared transaction is marked rollback-only.',
        'Catching it in the caller does not undo the mark, so the final commit fails.',
        'Fixes: validate the code without throwing, remove `@Transactional` from `apply` (it needs none), or use `noRollbackFor` deliberately.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Transactional on a private method', note: 'Proxies cannot intercept it; no transaction starts.' },
    { code: '@Transactional public void sync() { remoteApi.call(); repo.save(...); }', note: 'A slow remote call holds a database connection and locks.' },
  ],
  realWorld: [
    'An order service uses one REQUIRED transaction for the order, and an audit logger with REQUIRES_NEW so failed attempts are still recorded.',
  ],
  mistakes: [
    { mistake: 'Expecting checked exceptions to roll back.', fix: 'Add `rollbackFor` or use unchecked exceptions.' },
    { mistake: 'Using SERIALIZABLE everywhere "to be safe".', fix: 'More conflicts and retries; use optimistic locking where needed.' },
  ],
  bestPractices: [
    'Put `@Transactional` on public service methods; use `readOnly = true` for queries.',
    'Keep transactions short: no remote calls or user waits inside them.',
    'Use optimistic locking (`@Version`) for concurrent edits rather than higher isolation everywhere.',
  ],
  interview: [
    { level: 'beginner', question: 'What does `@Transactional` do in Spring Boot?', answer: 'It makes Spring wrap the method through a proxy that starts or joins a transaction via the transaction manager before the call, and commits or rolls back afterwards according to the outcome and rollback rules.' },
    { level: 'beginner', question: 'What is the difference between `REQUIRED` and `REQUIRES_NEW` propagation?', answer: '`REQUIRED` joins an existing transaction or creates one, so everything commits or rolls back together; `REQUIRES_NEW` suspends any existing transaction and runs in a separate one that commits or rolls back independently.' },
    { level: 'intermediate', question: 'Which exceptions cause a rollback by default?', answer: 'Unchecked exceptions (`RuntimeException` and subclasses) and `Error`. Checked exceptions commit unless configured with `rollbackFor`.' },
    { level: 'intermediate', question: 'What does `readOnly = true` change?', answer: 'It signals that no writes are expected: Hibernate skips dirty checking and flushing, some drivers and databases optimise or route to replicas, and accidental writes may fail depending on the setup.' },
    { level: 'advanced', question: 'What are isolation levels and which anomalies do they prevent?', answer: 'READ UNCOMMITTED allows dirty reads; READ COMMITTED prevents them; REPEATABLE READ also prevents non-repeatable reads; SERIALIZABLE also prevents phantoms and write skew, at the cost of more locking or aborts.' },
    { level: 'scenario', question: 'A checkout throws `UnexpectedRollbackException` although every exception is caught. What is happening?', answer: 'A joined inner transactional method threw a runtime exception through its proxy, marking the shared transaction rollback-only; catching it later cannot commit. Avoid throwing for expected outcomes, remove the inner annotation or use a separate transaction deliberately.' },
    { level: 'production', question: 'Two administrators edit the same course at the same time and one silently overwrites the other. How do you prevent it?', answer: 'Add a `@Version` column for optimistic locking, return the version in DTOs, send it back on update, and map `OptimisticLockingFailureException` to 409 so the second user reloads and retries.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rollback rules', task: 'Show that a checked exception commits by default and fix it with `rollbackFor`.', expected: 'An integration test proves both behaviours.' },
    { level: 'intermediate', title: 'Audit trail', task: 'Record attempts with REQUIRES_NEW even when the main transaction fails.', expected: 'Audit rows exist for failed orders.' },
    { level: 'advanced', title: 'Lost update', task: 'Add optimistic locking to course editing.', expected: 'A stale update returns 409.' },
  ],
  quiz: [
    { question: 'Which propagation is the default?', options: ['REQUIRES_NEW', 'REQUIRED', 'SUPPORTS'], answer: 1, explanation: 'REQUIRED joins or creates.' },
    { question: 'Does a checked exception roll back by default?', options: ['Yes', 'No', 'Only with JPA'], answer: 1, explanation: 'Only unchecked exceptions and errors do.' },
    { question: 'What happens when a joined inner method throws and the caller catches it?', options: ['The transaction commits', 'The commit fails as rollback-only', 'Only the inner work is undone'], answer: 1, explanation: 'The shared transaction was marked rollback-only.' },
  ],
  diagrams: ['db-transactions'],
};
