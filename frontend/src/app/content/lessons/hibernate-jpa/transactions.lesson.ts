import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'transactions',
  title: 'JPA Transactions',
  level: 'advanced',
  minutes: 18,
  summary: 'Where a JPA transaction begins and ends, what happens at flush and commit, how `@Version` prevents lost updates and how to page through data safely.',

  definition: [
    'A resource-local JPA transaction is controlled by `EntityTransaction` (`begin`, `commit`, `rollback`); in Spring it is opened by `@Transactional` around a service method.',
    'Optimistic locking with a `@Version` column lets concurrent transactions proceed and rejects the update that is based on an outdated version.',
  ],
  why: [
    'The persistence context, dirty checking and lazy loading all live inside the transaction boundary; choosing it badly causes lost updates, long locks or lazy errors.',
  ],
  internals: [
    'At commit, Hibernate flushes: it compares managed entities with their snapshots and sends `insert`, `update` and `delete` statements, then commits the connection.',
    'With `@Version`, Hibernate writes `update ... set version=version+1 where id=? and version=?`; zero affected rows raise `OptimisticLockException`.',
    'A runtime exception inside a JPA transaction marks it for rollback, and the persistence context afterwards is no longer usable.',
    '`setFirstResult` and `setMaxResults` translate to `offset` and `limit`; large offsets get slower because the database still reads the skipped rows.',
  ],
  syntax: [
    {
      title: 'Programmatic boundary',
      level: 'beginner',
      language: 'java',
      code: `EntityTransaction tx = em.getTransaction();
tx.begin();
em.persist(order);
tx.commit();`,
    },
    {
      title: 'The version column',
      level: 'intermediate',
      language: 'java',
      code: `@Version private long version;`,
    },
    {
      title: 'Keyset pagination',
      level: 'advanced',
      language: 'java',
      code: `em.createQuery("from Order o where o.id > :last order by o.id", Order.class)
  .setParameter("last", lastId).setMaxResults(500)`,
    },
  ],
  examples: [
    {
      title: 'Begin, commit and roll back',
      level: 'beginner',
      language: 'java',
      filename: 'TransferService.java',
      code: `import jakarta.persistence.*;
import java.math.BigDecimal;

class TransferService {
    private final EntityManagerFactory emf;
    TransferService(EntityManagerFactory emf) { this.emf = emf; }

    void transfer(long from, long to, BigDecimal amount) {
        try (EntityManager em = emf.createEntityManager()) {
            EntityTransaction tx = em.getTransaction();
            try {
                tx.begin();
                Account a = em.find(Account.class, from);
                Account b = em.find(Account.class, to);
                a.withdraw(amount);          // throws if balance too low
                b.deposit(amount);
                tx.commit();                 // flush: two updates
            } catch (RuntimeException e) {
                if (tx.isActive()) tx.rollback();
                throw e;
            }
        }
    }
}`,
      output: `Hibernate: select a1_0.id,a1_0.balance,a1_0.version from Account a1_0 where a1_0.id=?
Hibernate: select a1_0.id,a1_0.balance,a1_0.version from Account a1_0 where a1_0.id=?
Hibernate: update Account set balance=?,version=? where id=? and version=?
Hibernate: update Account set balance=?,version=? where id=? and version=?`,
      steps: [
        'No `save` call is needed: dirty checking finds both changed accounts at commit.',
        'If `withdraw` throws, the rollback leaves both balances untouched.',
        'Hibernate 7 also offers `emf.runInTransaction(em -> ...)`, which does the same begin, commit and rollback.',
      ],
    },
    {
      title: 'Detecting a lost update with @Version',
      level: 'intermediate',
      language: 'java',
      filename: 'LostUpdateDemo.java',
      code: `import jakarta.persistence.*;

@Entity class Customer {
    @Id Long id;
    String phone;
    @Version long version;
}

class LostUpdateDemo {
    static void run(EntityManagerFactory emf) {
        Customer agentA = emf.callInTransaction(em -> em.find(Customer.class, 1L));   // version 3
        Customer agentB = emf.callInTransaction(em -> em.find(Customer.class, 1L));   // version 3

        agentA.phone = "+49 30 1111";
        emf.runInTransaction(em -> em.merge(agentA));                                  // version 4

        agentB.phone = "+49 30 2222";
        try {
            emf.runInTransaction(em -> em.merge(agentB));
        } catch (OptimisticLockException e) {
            System.out.println("conflict: reload and show the current data");
        }
    }
}`,
      output: `Hibernate: update Customer set phone=?,version=? where id=? and version=?
conflict: reload and show the current data`,
      steps: [
        'Both agents read version 3. The first update changes it to 4.',
        'The second `merge` carries version 3, which no longer matches, so the update is rejected instead of overwriting.',
        'In a REST API the version travels to the client (for example as an ETag) and comes back with the change.',
      ],
    },
    {
      title: 'A batch job with keyset paging',
      level: 'advanced',
      language: 'java',
      filename: 'InvoiceArchiver.java',
      code: `import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.List;

class InvoiceArchiver {
    private final EntityManagerFactory emf;
    InvoiceArchiver(EntityManagerFactory emf) { this.emf = emf; }

    int archiveBefore(LocalDate cutoff) {
        long last = 0;
        int total = 0;
        while (true) {
            final long after = last;
            List<Invoice> chunk = emf.callInTransaction(em -> {
                List<Invoice> page = em.createQuery("""
                        from Invoice i where i.id > :after and i.issued < :cutoff and i.archived = false
                        order by i.id""", Invoice.class)
                    .setParameter("after", after).setParameter("cutoff", cutoff)
                    .setMaxResults(500).getResultList();
                page.forEach(Invoice::archive);           // flushed at commit
                return page;
            });
            if (chunk.isEmpty()) return total;
            total += chunk.size();
            last = chunk.get(chunk.size() - 1).getId();
        }
    }
}
// archiveBefore(LocalDate.of(2025, 1, 1)) on 1,230 matching invoices`,
      output: `3 transactions, 1230 invoices archived`,
      steps: [
        'Each chunk of 500 runs in its own short transaction, so locks are held briefly and a failure loses at most one chunk.',
        '`where id > :after` lets the index jump straight to the next page; `offset` would rescan all earlier rows.',
        'The persistence context is discarded after each chunk, so memory stays flat.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Transactional private void save()', note: 'Spring proxies only intercept public calls from outside the bean. The annotation has no effect.' },
    { code: 'em.merge(staleCopy) without @Version', note: 'The old values silently overwrite newer ones.' },
  ],
  realWorld: [
    'Two support agents edit the same customer at the same time; without a version column the later save silently overwrites the first agent\'s change.',
  ],
  mistakes: [
    { mistake: 'Calling an external HTTP service inside a transaction.', fix: 'The connection and locks are held while waiting; call it before or after.' },
    { mistake: 'Catching an exception inside `@Transactional` and continuing to use the entities.', fix: 'The transaction is marked rollback-only; start a new one.' },
    { mistake: 'Paging with `offset` through millions of rows in a nightly job.', fix: 'Use keyset pagination on an indexed column.' },
  ],
  bestPractices: [
    'Make the service method the transaction boundary: one use case, one transaction, no remote calls inside it.',
    'Add `@Version` to entities that users edit concurrently and turn `OptimisticLockException` into a clear 409 response.',
    'Use keyset pagination (`where id > :last order by id`) for long lists and batch jobs.',
  ],
  interview: [
    { level: 'beginner', question: 'When does Hibernate actually send SQL `update` statements?', answer: 'At flush time: before commit, before a query whose result could depend on pending changes (flush mode AUTO), or when `flush()` is called explicitly. Changes before that only live in the persistence context.' },
    { level: 'beginner', question: 'How does optimistic locking with `@Version` work?', answer: 'Each update includes `where version = ?` with the value that was read and increments it. If another transaction changed the row first, no row matches, and Hibernate throws `OptimisticLockException` instead of overwriting.' },
    { level: 'intermediate', question: 'When would you choose pessimistic over optimistic locking in JPA?', answer: 'When conflicts are frequent and retrying is expensive, for example a seat or stock counter under heavy contention. `LockModeType.PESSIMISTIC_WRITE` issues `select ... for update` and must be kept short.' },
    { level: 'intermediate', question: 'Why should a transaction not include a remote call?', answer: 'The database connection and any row locks are held while waiting for the network, which exhausts the pool and blocks other transactions; a remote failure also cannot be rolled back with the database.' },
    { level: 'advanced', question: 'What is wrong with `offset` paging for a large export?', answer: 'The database must read and discard all skipped rows, so later pages get slower, and inserts during the export shift rows between pages. Keyset paging continues from the last seen key and is stable.' },
    { level: 'scenario', question: 'Two users save the same product within a second and one change disappears. How do you fix it end to end?', answer: 'Add a `@Version` column, include the version in the DTO or as an ETag, send it back on update, and map `OptimisticLockException` to HTTP 409 so the client can reload and show what changed.' },
    { level: 'production', question: 'A nightly job processing 2 million rows in one transaction runs out of memory and blocks other writers. How do you redesign it?', answer: 'Process in chunks of a few hundred with keyset paging, one short transaction per chunk, clear the persistence context between chunks, and record progress so that a restart continues from the last committed key.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Safe transfer', task: 'Implement a transfer with programmatic transactions and a test showing the rollback on insufficient funds.', expected: 'Balances are unchanged after the failed transfer.' },
    { level: 'intermediate', title: 'Version conflict', task: 'Add `@Version` to an entity and write a test with two stale copies.', expected: 'The second save throws `OptimisticLockException`.' },
    { level: 'advanced', title: 'Chunked job', task: 'Archive 10,000 rows in chunks of 500 with keyset paging.', expected: 'Memory stays stable and each chunk commits separately.' },
  ],
  quiz: [
    { question: 'What happens at commit with a changed managed entity?', options: ['Nothing without save()', 'Hibernate flushes an update', 'The change is lost'], answer: 1, explanation: 'Dirty checking detects the change.' },
    { question: 'What does `@Version` add to the update statement?', options: ['A lock', 'where version = ?', 'A new transaction'], answer: 1, explanation: 'A mismatch means another transaction changed the row.' },
    { question: 'Which pagination stays fast on deep pages?', options: ['offset/limit', 'keyset (where id > last)', 'loading all rows'], answer: 1, explanation: 'The index finds the starting point directly.' },
  ],
  diagrams: ['db-transactions'],
};
