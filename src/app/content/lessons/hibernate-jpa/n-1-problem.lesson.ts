import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'hibernate-jpa',
  topicId: 'n-1-problem',
  title: 'N+1 Problem',
  level: 'advanced',
  minutes: 18,
  summary: 'Why one query for a list turns into one more query per row, how to see it in logs and statistics, and how fetch joins, entity graphs and batch fetching remove it.',

  definition: [
    'The N+1 problem means: one query loads N parents, then N further queries load an association of each parent one by one.',
    'It is not a bug in Hibernate but the result of lazy or eager loading combined with code that walks over a list.',
  ],
  why: [
    'Each round trip costs network time; 200 rows times 2 ms is 400 ms that a single join would do in a few milliseconds, and the database is busy with 201 statements.',
  ],
  internals: [
    'With a lazy association, the extra queries appear inside the loop where the association is touched; with an eager one, they appear immediately after the list query.',
    'A fetch join loads the parents and the association in one statement; for collections it multiplies rows, which Hibernate 6 de-duplicates for entity results.',
    'Batch fetching (`@BatchSize` or `hibernate.default_batch_fetch_size`) turns N selects into roughly N/size selects with an `in (...)` list.',
    'Paging with a collection fetch join is done in memory by Hibernate (warning HHH90003004); load the page of ids first, then fetch.',
  ],
  syntax: [
    {
      title: 'Seeing it in the log',
      level: 'beginner',
      language: 'text',
      code: `spring.jpa.properties.hibernate.generate_statistics=true
logging.level.org.hibernate.SQL=debug`,
    },
    {
      title: 'The fetch join',
      level: 'intermediate',
      language: 'java',
      code: `select p from Project p join fetch p.owner`,
    },
    {
      title: 'A global safety net',
      level: 'advanced',
      language: 'text',
      code: `spring.jpa.properties.hibernate.default_batch_fetch_size=50`,
    },
  ],
  examples: [
    {
      title: 'Counting the round trips without a database',
      level: 'beginner',
      language: 'java',
      filename: 'NPlusOne.java',
      code: `import java.util.*;

public class NPlusOne {
    static int queries = 0;
    static Map<Integer, String> owners = Map.of(1, "Asha", 2, "Ben", 3, "Chen");
    static List<int[]> projects = List.of(new int[]{10, 1}, new int[]{11, 2}, new int[]{12, 1}, new int[]{13, 3});

    static List<int[]> loadProjects() { queries++; return projects; }
    static String loadOwner(int id) { queries++; return owners.get(id); }
    static Map<Integer, String> loadOwners(Set<Integer> ids) {
        queries++;
        Map<Integer, String> result = new TreeMap<>();
        for (int id : ids) result.put(id, owners.get(id));
        return result;
    }

    public static void main(String[] args) {
        for (int[] p : loadProjects()) loadOwner(p[1]);
        System.out.println("lazy loop: " + queries + " queries");

        queries = 0;
        List<int[]> list = loadProjects();
        Set<Integer> ids = new TreeSet<>();
        for (int[] p : list) ids.add(p[1]);
        Map<Integer, String> byId = loadOwners(ids);
        for (int[] p : list) System.out.println("project " + p[0] + " -> " + byId.get(p[1]));
        System.out.println("batched: " + queries + " queries");
    }
}`,
      output: `lazy loop: 5 queries
project 10 -> Asha
project 11 -> Ben
project 12 -> Asha
project 13 -> Chen
batched: 2 queries`,
      runnable: true,
      steps: [
        'The first loop is the N+1 pattern: one list query plus one owner query for each of the 4 projects.',
        'The second version collects the distinct owner ids and loads them in one `in (...)` query.',
        'Hibernate\'s batch fetching does the same automatically for lazy proxies.',
      ],
    },
    {
      title: 'Detecting it in the SQL log',
      level: 'intermediate',
      language: 'java',
      filename: 'ProjectReport.java',
      code: `import jakarta.persistence.EntityManager;

class ProjectReport {
    static void print(EntityManager em) {
        var projects = em.createQuery("from Project", Project.class).getResultList();
        for (Project p : projects) {
            System.out.println(p.getName() + " by " + p.getOwner().getName());
        }
    }
}`,
      output: `Hibernate: select p1_0.id,p1_0.name,p1_0.owner_id from Project p1_0
Hibernate: select o1_0.id,o1_0.name from Owner o1_0 where o1_0.id=?
Billing by Asha
Hibernate: select o1_0.id,o1_0.name from Owner o1_0 where o1_0.id=?
Search by Ben
Website by Asha
Hibernate: select o1_0.id,o1_0.name from Owner o1_0 where o1_0.id=?
Reports by Chen`,
      steps: [
        'The repeated `where o1_0.id=?` between the output lines is the signature of N+1.',
        '"Website by Asha" runs no query: Asha is already in the persistence context.',
        'The number of extra queries equals the number of distinct owners, at worst the number of rows.',
      ],
    },
    {
      title: 'Three ways to fix it',
      level: 'advanced',
      language: 'java',
      filename: 'ProjectQueries.java',
      code: `import jakarta.persistence.*;
import org.hibernate.annotations.BatchSize;
import java.util.List;

class ProjectQueries {
    // 1. fetch join: one statement
    static List<Project> withOwners(EntityManager em) {
        return em.createQuery("select p from Project p join fetch p.owner", Project.class).getResultList();
    }

    // 2. entity graph: same effect, reusable on repository methods
    static List<Project> withOwnersGraph(EntityManager em) {
        EntityGraph<Project> g = em.createEntityGraph(Project.class);
        g.addAttributeNode("owner");
        return em.createQuery("from Project", Project.class)
                 .setHint("jakarta.persistence.fetchgraph", g).getResultList();
    }

    // 3. paging with a collection: ids first, then fetch
    static List<Project> pageWithTags(EntityManager em, int page) {
        List<Long> ids = em.createQuery("select p.id from Project p order by p.id", Long.class)
                           .setFirstResult(page * 20).setMaxResults(20).getResultList();
        return em.createQuery("select p from Project p left join fetch p.tags where p.id in :ids order by p.id", Project.class)
                 .setParameter("ids", ids).getResultList();
    }
}

@Entity class Owner { @Id Long id; String name; }
@Entity @BatchSize(size = 50) class Tag { @Id Long id; String label; }`,
      output: `Hibernate: select p1_0.id,p1_0.name,o1_0.id,o1_0.name from Project p1_0 join Owner o1_0 on o1_0.id=p1_0.owner_id
Hibernate: select p1_0.id,p1_0.name,o1_0.id,o1_0.name from Project p1_0 join Owner o1_0 on o1_0.id=p1_0.owner_id
Hibernate: select p1_0.id from Project p1_0 order by p1_0.id offset ? rows fetch first ? rows only
Hibernate: select p1_0.id,p1_0.name,p1_0.owner_id,t1_0.project_id,t1_1.id,t1_1.label from Project p1_0 left join Project_Tag t1_0 on p1_0.id=t1_0.project_id left join Tag t1_1 on t1_1.id=t1_0.tags_id where p1_0.id in (?,?,?) order by p1_0.id`,
      steps: [
        'The fetch join and the entity graph produce the same single statement.',
        'Paging is done on ids in the database; the second query fetches the collection only for that page.',
        '`@BatchSize` remains as a safety net for code paths that still touch lazy data in a loop.',
      ],
    },
  ],
  lineByLine: [
    { code: 'for (Order o : orders) o.getCustomer().getName();', note: 'One select per distinct customer. Fetch customers in the list query.' },
    { code: 'select a from Author a join fetch a.books (with setMaxResults)', note: 'Hibernate pages in memory and logs a warning. Page ids first.' },
  ],
  realWorld: [
    'A dashboard listing 100 projects with their owner and tags ran 201 queries and took two seconds under load.',
  ],
  mistakes: [
    { mistake: 'Fixing N+1 by switching the mapping to EAGER.', fix: 'The extra selects still happen, now in every query.' },
    { mistake: 'Fetch-joining two bag collections in one query.', fix: '`MultipleBagFetchException`; fetch one collection per query or use sets.' },
    { mistake: 'Only testing with three rows.', fix: 'N+1 is invisible with small data; count statements in tests.' },
  ],
  bestPractices: [
    'Enable SQL logging or statistics in development and count statements per request.',
    'Write a test that asserts the number of statements for important queries.',
    'Prefer DTO projections for lists, fetch joins or entity graphs for detail views and a global batch size as a safety net.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the N+1 select problem?', answer: 'Loading a list with one query and then running one additional query per element to load an association, so N elements cost N+1 round trips instead of one or two.' },
    { level: 'beginner', question: 'How do you detect N+1 queries in a running application?', answer: 'Turn on SQL logging or Hibernate statistics, look for the same select with a different id repeated in a loop, and check the statement count per request in APM tools or with a datasource proxy.' },
    { level: 'intermediate', question: 'What does a fetch join do differently from a normal join?', answer: 'A normal join only filters or projects; the association is still lazy. `join fetch` puts the associated entities into the result and initialises the association in the same statement.' },
    { level: 'intermediate', question: 'How does batch fetching reduce the number of queries?', answer: 'When one lazy proxy or collection is initialised, Hibernate also initialises up to `batch size` other pending ones of the same type with a single `where id in (...)` query, so N selects become about N divided by the batch size.' },
    { level: 'advanced', question: 'Why is `join fetch` on a collection combined with paging a problem?', answer: 'The join returns one row per child, so `limit` would cut parents in half. Hibernate therefore loads all rows and pages in memory, which can exhaust memory; the fix is to page over ids first.' },
    { level: 'scenario', question: 'A list page that was fast in tests takes 3 seconds in production, and the database CPU is high. What do you check first?', answer: 'The number of statements per request. With production data, a lazy association touched in the loop produces hundreds of selects. I confirm it in the SQL log, then add a fetch join or projection and a statement-count test.' },
    { level: 'production', question: 'You inherit a large codebase with N+1 problems everywhere and no time for a rewrite. What is the quickest safe improvement?', answer: 'Set `hibernate.default_batch_fetch_size` to around 20 to 50 globally. It changes no results, reduces N+1 to a few `in` queries everywhere, and buys time to fix the worst paths with fetch joins and projections.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Find the N+1', task: 'Enable statistics and find the endpoint with the highest statement count in a sample project.', expected: 'You name the loop and the association that cause it.' },
    { level: 'intermediate', title: 'Statement-count test', task: 'Write a test that loads 50 projects with owners and asserts at most 2 statements.', expected: 'The test fails before the fix and passes after.' },
    { level: 'advanced', title: 'Paging with tags', task: 'Implement paged projects with their tags using the ids-first approach.', expected: 'No in-memory paging warning appears in the log.' },
  ],
  quiz: [
    { question: 'How many queries does a lazy loop over 100 orders with 100 distinct customers cause?', options: ['1', '2', '101'], answer: 2, explanation: 'One for the list and one per customer.' },
    { question: 'What does `default_batch_fetch_size=25` do for 100 proxies?', options: ['Loads them with about 4 queries', 'Loads them eagerly', 'Prevents lazy loading'], answer: 0, explanation: 'Proxies are initialised in groups using `in` lists.' },
    { question: 'Which fix pages correctly with a collection?', options: ['join fetch plus setMaxResults', 'Page ids, then fetch by id', 'EAGER mapping'], answer: 1, explanation: 'The database pages ids; the second query loads the children.' },
  ],
  diagrams: [],
};
