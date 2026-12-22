import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'entity-lifecycle',
  title: 'Entity Lifecycle',
  level: 'advanced',
  minutes: 25,
  summary: 'The states of an entity, the persistence context as a working memory, automatic change detection, and when SQL is really executed.',

  definition: [
    'An entity is transient (new), managed, detached or removed.',
    'The persistence context is the set of all managed entities of an `EntityManager`. It ensures that there is only one object for each row.',
    'Dirty checking: when flushing, Hibernate compares managed entities with their state when loaded and creates `UPDATE` commands.',
  ],
  why: [
    'Almost all surprises with JPA come from here: a change is saved without `save`, or is not saved although the code looks right.',
  ],
  internals: [
    'Transitions: `persist` makes transient managed; `find` and queries deliver managed; `remove` marks as removed; `detach`, `clear` and closing make detached; `merge` copies a detached state into a managed object.',
    'Flush writes the changes as SQL, commit confirms them. A flush takes place before the commit, before queries that could be affected, and with `flush()`.',
    'During the flush, the order is: inserts, updates, changes to collections, deletes.',
    'The persistence context is also the first-level cache: a second `find` with the same id needs no SQL.',
  ],
  syntax: [
    {
      title: 'Changing without saving',
      level: 'beginner',
      language: 'java',
      code: `em.getTransaction().begin();
Student student = em.find(Student.class, 1L);   // managed
student.setName("New name");
em.getTransaction().commit();                   // UPDATE`,
    },
    {
      title: 'merge returns a different object',
      level: 'intermediate',
      language: 'java',
      code: `Student managed = em.merge(detached);
managed.setName("counts");
detached.setName("has no effect");`,
    },
    {
      title: 'Processing in blocks',
      level: 'advanced',
      language: 'java',
      code: `for (int i = 0; i < rows.size(); i++) {
    em.persist(rows.get(i));
    if (i % 50 == 49) { em.flush(); em.clear(); }
}`,
    },
  ],
  examples: [
    {
      title: 'The states',
      level: 'beginner',
      language: 'java',
      filename: 'LifecycleStates.java',
      code: `import jakarta.persistence.*;

class LifecycleStates {
    static void show(EntityManagerFactory factory) {
        Student asha = new Student("Asha", "asha@example.com");
        System.out.println("new: id " + asha.getId());

        try (EntityManager em = factory.createEntityManager()) {
            em.getTransaction().begin();
            System.out.println("managed before persist: " + em.contains(asha));
            em.persist(asha);
            System.out.println("managed after persist: " + em.contains(asha) + ", id " + (asha.getId() != null));
            em.getTransaction().commit();

            System.out.println("same object: " + (asha == em.find(Student.class, asha.getId())));
            em.detach(asha);
            System.out.println("managed after detach: " + em.contains(asha));
            System.out.println("same object: " + (asha == em.find(Student.class, asha.getId())));

            em.getTransaction().begin();
            em.remove(em.find(Student.class, asha.getId()));
            em.getTransaction().commit();
            System.out.println("still there: " + (em.find(Student.class, asha.getId()) != null));
        }
    }
}`,
      output: `new: id null
managed before persist: false
managed after persist: true, id true
same object: true
managed after detach: false
same object: false
still there: false`,
      steps: [
        'The first `find` needs no SQL: the object is already in the context.',
        'After `detach`, the context no longer knows the object. `find` loads a second one for the same row.',
        '`remove` only accepts managed objects.',
      ],
    },
    {
      title: 'Persistence context as a model',
      level: 'intermediate',
      language: 'java',
      filename: 'MiniContext.java',
      code: `import java.util.*;

public class MiniContext {
    static class Student {
        final long id; String name;
        Student(long id, String name) { this.id = id; this.name = name; }
    }
    static class Context {
        private final Map<Long, String> table;
        private final Map<Long, Student> managed = new LinkedHashMap<>();      // first-level cache
        private final Map<Long, String> snapshots = new HashMap<>();           // state when loaded
        Context(Map<Long, String> table) { this.table = table; }

        Student find(long id) {
            return managed.computeIfAbsent(id, key -> {
                System.out.println("  SELECT " + key);
                snapshots.put(key, table.get(key));
                return new Student(key, table.get(key));
            });
        }
        void detach(Student s) { managed.remove(s.id); snapshots.remove(s.id); }
        void flush() {
            for (Student s : managed.values()) {
                if (!Objects.equals(snapshots.get(s.id), s.name)) {
                    System.out.println("  UPDATE " + s.id + " -> " + s.name);
                    table.put(s.id, s.name);
                    snapshots.put(s.id, s.name);
                }
            }
        }
    }

    public static void main(String[] args) {
        Context em = new Context(new HashMap<>(Map.of(1L, "Asha", 2L, "Ravi")));
        Student a = em.find(1);
        System.out.println("same object: " + (a == em.find(1)));
        Student r = em.find(2);
        a.name = "temporary";
        a.name = "Asha Patil";
        em.detach(r);
        r.name = "lost";
        em.flush();
        System.out.println("second flush:");
        em.flush();
    }
}`,
      output: `  SELECT 1
same object: true
  SELECT 2
  UPDATE 1 -> Asha Patil
second flush:`,
      runnable: true,
      steps: [
        'The map `managed` guarantees one object per row and saves the second `SELECT`.',
        'Only the final state counts. The intermediate value "temporary" never reaches the database.',
        'The change to the detached object is ignored without a message. This is a frequent error.',
        'For every managed object, a snapshot is kept in memory. Therefore, large contexts are expensive.',
      ],
    },
    {
      title: 'When a flush takes place',
      level: 'advanced',
      language: 'java',
      filename: 'FlushTiming.java',
      code: `import jakarta.persistence.*;

class FlushTiming {
    static void show(EntityManager em) {
        em.getTransaction().begin();
        Student student = em.find(Student.class, 1L);
        student.setName("Zara");
        System.out.println("-- changed, no SQL yet");

        Long count = em.createQuery("select count(s) from Student s where s.name = 'Zara'", Long.class).getSingleResult();
        System.out.println("-- the query finds " + count);

        student.setName("Zara Khan");
        em.setFlushMode(FlushModeType.COMMIT);
        count = em.createQuery("select count(s) from Student s where s.name = 'Zara Khan'", Long.class).getSingleResult();
        System.out.println("-- without automatic flush it finds " + count);

        em.getTransaction().rollback();
        System.out.println("-- after rollback the object says " + student.getName() + ", managed: " + em.contains(student));
    }
}`,
      output: `-- changed, no SQL yet
Hibernate: update students set full_name=? where id=?
-- the query finds 1
-- without automatic flush it finds 0
-- after rollback the object says Zara Khan, managed: false`,
      steps: [
        'The `SELECT` lines are omitted from the output for clarity.',
        'Before the first query, Hibernate flushes automatically, so that the result is right. The transaction is not thereby confirmed.',
        'With `COMMIT` as the flush mode, the query does not see the change. This is rarely advisable.',
        'A rollback only affects the database. The object in memory keeps its values and becomes detached.',
      ],
    },
  ],
  lineByLine: [
    { code: 'em.merge(student) without using the return value', note: 'The returned object is the managed one. Changes to the passed one have no effect.' },
  ],
  realWorld: [
    'In a Spring service with `@Transactional`, it is enough to load and change the entity. The `save` that is often seen is unnecessary for managed objects.',
  ],
  mistakes: [
    { mistake: 'Changing a detached object and expecting an `UPDATE`.', fix: 'Load it within the transaction and change it there, or use `merge`.' },
    { mistake: 'Continuing to use an `EntityManager` after an exception.', fix: 'Its state is undefined; roll back and create a new one.' },
    { mistake: 'Sharing an `EntityManager` between threads.', fix: 'It is not thread-safe; only the factory is.' },
  ],
  bestPractices: [
    'One persistence context per transaction or request, never per application.',
    'When processing many objects, call `flush()` and `clear()` regularly.',
    'Send DTOs to the outside, not managed entities.',
  ],
  interview: [
    { level: 'beginner', question: 'Which states does an entity have?', answer: 'Transient, managed, detached and removed. Only changes to managed objects are written automatically.' },
    { level: 'beginner', question: 'What is the persistence context?', answer: 'The set of managed entities of an `EntityManager`. It serves as a first-level cache, ensures object identity and is the basis for recognising changes.' },
    { level: 'intermediate', question: 'What is dirty checking?', answer: 'When flushing, Hibernate compares each managed entity with the snapshot from loading. If something differs, an `UPDATE` is created without your calling a save method.' },
    { level: 'intermediate', question: 'What is the difference between flush and commit?', answer: 'Flush sends the collected changes as SQL within the transaction. Only the commit makes them permanent and visible to others. After a flush, a rollback is still possible.' },
    { level: 'advanced', question: 'What exactly does `merge` do?', answer: 'It loads the managed object with the same id or creates a new one, copies the state of the passed object into it, and returns it. The passed object remains detached. Missing fields overwrite with `null`.' },
    { level: 'scenario', question: 'A name is changed in the service, but only for display, and the next day it is in the database. Why?', answer: 'The object was managed, and the commit wrote the change. I use a DTO for the display, or run the method as a read-only transaction.' },
    { level: 'production', question: 'An import of 200,000 entities becomes slower and slower and ends with an OutOfMemoryError. How do you help?', answer: 'The context keeps all objects and snapshots, and every flush checks them all. I process in blocks with `flush` and `clear`, enable JDBC batches with sequences, or use a `StatelessSession`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Observing states', task: 'Run the first example with your own entity and add a `merge`.', expected: 'You can state the state and the number of SQL commands after every line.' },
    { level: 'intermediate', title: 'Forgotten change', task: 'Write a test that shows that a change after `clear()` is not saved.', expected: 'The value in the database remains unchanged, and you correct it in two ways.' },
    { level: 'advanced', title: 'Measuring blocks', task: 'Save 20,000 entities with and without `flush`/`clear`.', expected: 'The variant with blocks needs much less memory and is faster.' },
  ],
  quiz: [
    { question: 'Which changes does Hibernate write automatically?', options: ['Those to managed entities', 'Those to all objects', 'Only those after save()'], answer: 0, explanation: 'Dirty checking only covers the persistence context.' },
    { question: 'What does `merge` return?', options: ['The passed object', 'The managed object with the copied state', 'Nothing'], answer: 1, explanation: 'The passed object remains detached.' },
    { question: 'What happens on a second `find` with the same id in the same context?', options: ['A second SELECT', 'An exception', 'The same object without SQL'], answer: 2, explanation: 'The first-level cache answers.' },
  ],
  diagrams: ['hibernate-entity-lifecycle'],
};
