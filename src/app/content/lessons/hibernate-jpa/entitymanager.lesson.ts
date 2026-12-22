import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'entitymanager',
  title: 'EntityManager',
  level: 'intermediate',
  minutes: 20,
  summary: 'The central interface of JPA: saving, finding, merging and removing, handling transactions correctly, and building a repository on it.',

  definition: [
    'The `EntityManager` is the access to a persistence context. With it, you store, load and delete entities and create queries.',
    'The `EntityManagerFactory` creates entity managers. It is expensive, thread-safe and exists once per application.',
  ],
  why: [
    'Spring Data hides it, but every repository method calls it. Anyone who knows it understands the behaviour of `save` and `getReferenceById`.',
  ],
  internals: [
    '`persist(e)`: new → managed. `find(Class, id)`: loads or returns `null`. `getReference(Class, id)`: delivers a proxy without SQL.',
    '`merge(e)`: copies a detached state. `remove(e)`: marks for deletion. `refresh(e)`: overwrites with the state of the database.',
    '`save` in Spring Data calls `persist` if the entity is new, otherwise `merge`.',
    'In Spring, the injected `EntityManager` is a proxy that selects the right one for the current transaction.',
  ],
  syntax: [
    {
      title: 'The four basic operations',
      level: 'beginner',
      language: 'java',
      code: `em.persist(student);
Student found = em.find(Student.class, id);
found.setName("New");           // no method call needed for the update
em.remove(found);`,
    },
    {
      title: 'In Spring',
      level: 'intermediate',
      language: 'java',
      code: `@Repository
class StudentRepository {
    @PersistenceContext
    private EntityManager em;
}`,
    },
    {
      title: 'Reference without SELECT',
      level: 'advanced',
      language: 'java',
      code: `Enrollment enrollment = new Enrollment(em.getReference(Student.class, studentId), course);
em.persist(enrollment);          // only an INSERT`,
    },
  ],
  examples: [
    {
      title: 'CRUD',
      level: 'beginner',
      language: 'java',
      filename: 'StudentCrud.java',
      code: `import jakarta.persistence.*;
import java.util.List;

class StudentCrud {
    static void run(EntityManagerFactory factory) {
        Long id = factory.callInTransaction(em -> {
            Student s = new Student("Asha", "asha@example.com");
            em.persist(s);
            return s.getId();
        });
        factory.runInTransaction(em -> em.find(Student.class, id).setName("Asha Patil"));

        List<String> names = factory.callInTransaction(em ->
            em.createQuery("select s.name from Student s order by s.name", String.class).getResultList());
        System.out.println(names);

        factory.runInTransaction(em -> em.remove(em.find(Student.class, id)));
        Student gone = factory.callInTransaction(em -> em.find(Student.class, id));
        System.out.println("after removing: " + gone);
    }
}`,
      output: `[Asha Patil]
after removing: null`,
      steps: [
        '`callInTransaction` opens an `EntityManager`, begins the transaction, confirms it and closes everything. With an exception, it rolls back.',
        'It belongs to Jakarta Persistence 3.2. In older versions, you write `begin`, `commit`, `rollback` and `close` yourself.',
        'The update takes place only through the change to the managed object.',
      ],
    },
    {
      title: 'Transaction template for older versions',
      level: 'intermediate',
      language: 'java',
      filename: 'Transactions.java',
      code: `import jakarta.persistence.*;
import java.util.function.Function;

final class Transactions {
    private final EntityManagerFactory factory;
    Transactions(EntityManagerFactory factory) { this.factory = factory; }

    <T> T run(Function<EntityManager, T> work) {
        EntityManager em = factory.createEntityManager();
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            T result = work.apply(em);
            tx.commit();
            return result;
        } catch (RuntimeException e) {
            if (tx.isActive()) tx.rollback();
            throw e;
        } finally {
            em.close();
        }
    }
}
// String name = new Transactions(factory).run(em -> em.find(Student.class, 1L).getName());`,
      output: `The work runs completely or not at all, and the EntityManager is always closed.`,
      steps: [
        'The check `isActive` is needed, because a failed commit may already have ended the transaction.',
        'Only finished values should leave the method. An entity that is returned is detached afterwards.',
        'Spring does the same with `@Transactional`.',
      ],
    },
    {
      title: 'A small repository',
      level: 'advanced',
      language: 'java',
      filename: 'StudentRepository.java',
      code: `import jakarta.persistence.*;
import java.util.*;

class StudentRepository {
    private final EntityManager em;
    StudentRepository(EntityManager em) { this.em = em; }

    Student save(Student student) {
        if (student.getId() == null) { em.persist(student); return student; }
        return em.merge(student);
    }
    Optional<Student> findById(long id) { return Optional.ofNullable(em.find(Student.class, id)); }

    Optional<Student> findByEmail(String email) {
        return em.createQuery("select s from Student s where lower(s.email) = lower(:email)", Student.class)
            .setParameter("email", email).getResultStream().findFirst();
    }
    List<Student> page(Long afterId, int size) {
        return em.createQuery("select s from Student s where :after is null or s.id > :after order by s.id", Student.class)
            .setParameter("after", afterId).setMaxResults(Math.min(size, 100)).getResultList();
    }
    boolean deleteById(long id) {
        return em.createQuery("delete from Student s where s.id = :id").setParameter("id", id).executeUpdate() == 1;
    }
}`,
      output: `save(new Student("Ravi", "ravi@example.com")).getId() -> 2
findByEmail("RAVI@example.com").isPresent() -> true
deleteById(99) -> false`,
      steps: [
        'The repository does not open a transaction itself. The calling service decides on its extent.',
        '`deleteById` runs directly in the database. It bypasses the persistence context, cascades and `@PreRemove`.',
        '`getResultStream().findFirst()` avoids the `NoResultException` that `getSingleResult()` throws without a hit.',
        'Jakarta Persistence 3.2 offers `getSingleResultOrNull()` for this.',
      ],
    },
  ],
  lineByLine: [
    { code: 'em.find(Student.class, id, LockModeType.PESSIMISTIC_WRITE)', note: 'Loads and locks the row with `SELECT ... FOR UPDATE` until the end of the transaction.' },
  ],
  realWorld: [
    'A repository bundles the access to one kind of entity. `JpaRepository` from Spring Data is such a class, generated from an interface.',
  ],
  mistakes: [
    { mistake: 'Calling `persist` with an object that already has an id.', fix: 'This leads to "detached entity passed to persist"; use `merge` or load it.' },
    { mistake: 'Creating the `EntityManagerFactory` for every request.', fix: 'It reads all mappings and opens a pool; create it once.' },
    { mistake: 'Accessing a `getReference` proxy after closing.', fix: 'This leads to a `LazyInitializationException`.' },
  ],
  bestPractices: [
    'One `EntityManager` per unit of work, and close it.',
    'Write only within transactions; keep them short.',
    '`getReference` if you only need a foreign key.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between `EntityManagerFactory` and `EntityManager`?', answer: 'The factory is expensive, thread-safe and exists once. The entity manager is light, belongs to one unit of work and must not be shared between threads.' },
    { level: 'beginner', question: 'What does `find` return for an unknown id?', answer: '`null`. `getReference`, however, returns a proxy that throws an `EntityNotFoundException` on first access.' },
    { level: 'intermediate', question: 'When do you use `getReference`?', answer: 'If only the foreign key is needed, for example to assign an existing student to a new enrolment. The `SELECT` is thereby saved.' },
    { level: 'intermediate', question: 'What does `save` from Spring Data do?', answer: 'It checks whether the entity is new, usually by the missing id or version. New ones go to `persist`, others to `merge`. Within a transaction, `save` is unnecessary for already managed objects.' },
    { level: 'advanced', question: 'Why does `save` with a self-assigned id sometimes trigger a `SELECT`?', answer: 'Because of the existing id, the entity is not considered new, so `merge` is called, which first loads. Implementing `Persistable` or a version field solves this.' },
    { level: 'scenario', question: 'After a bulk `DELETE`, `find` still delivers the deleted object. Why?', answer: 'Bulk commands bypass the persistence context, and the object is still in the first-level cache. I call `clear()` or use `clearAutomatically` in Spring Data.' },
    { level: 'production', question: 'The application reports an exhausted connection pool, although all queries are fast. Which JPA-related cause do you check?', answer: 'Whether entity managers are closed, whether transactions contain external calls, and whether "open session in view" keeps the connection during the whole request including rendering.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Own repository', task: 'Write `CourseRepository` with `save`, `findByCode`, `findStartingAfter` and `delete`.', expected: 'Tests with a real database cover hit, no hit and duplicate code.' },
    { level: 'intermediate', title: 'persist versus merge', task: 'Log the SQL for `persist`, `merge` with an existing id and `merge` with an unknown id.', expected: 'You can explain how many commands arise in each of the three cases.' },
    { level: 'advanced', title: 'Reference', task: 'Compare the SQL for an enrolment with `find` and with `getReference`.', expected: 'The second variant needs one `SELECT` fewer.' },
  ],
  quiz: [
    { question: 'Which object may be used by several threads?', options: ['EntityManager', 'EntityManagerFactory', 'A managed entity'], answer: 1, explanation: 'The factory is thread-safe and intended to exist only once.' },
    { question: 'What does `find` deliver for an unknown id?', options: ['An exception', 'A proxy', 'null'], answer: 2, explanation: 'Therefore it is good to wrap it in an `Optional`.' },
    { question: 'What is needed to save a change to a managed object?', options: ['Only the commit', 'em.update()', 'em.persist() again'], answer: 0, explanation: 'Dirty checking recognises the change; a method `update` does not exist in JPA.' },
  ],
  diagrams: ['hibernate-entity-lifecycle'],
};
