import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'sorting',
  title: 'Sorting',
  level: 'advanced',
  minutes: 12,
  summary: 'Sorting API results in Spring Boot: the `sort` request parameter, `Sort` objects, multi-column and case-insensitive ordering, null handling, and why sortable fields must be whitelisted.',

  definition: [
    'Sorting in Spring Data is expressed by a `Sort` (list of property and direction pairs), usually inside a `Pageable` bound from `?sort=name,asc&sort=created,desc`.',
  ],
  why: [
    'Users expect sortable tables, but unrestricted sort parameters can expose internal fields, break on unknown properties or cause slow queries on unindexed columns.',
  ],
  internals: [
    'Spring Data translates `Sort` properties to entity attributes; an unknown property raises `PropertyReferenceException` (by default a 500 unless handled).',
    'Sort properties can traverse associations (`course.title`), which adds joins.',
    '`Sort.Order.ignoreCase()` and `nullsLast()` refine ordering; null handling support depends on the database and JPA provider.',
  ],
  syntax: [
    {
      title: 'Building a Sort',
      level: 'beginner',
      language: 'java',
      code: `Sort sort = Sort.by(Sort.Order.asc("name").ignoreCase(), Sort.Order.desc("createdAt"));`,
    },
  ],
  examples: [
    {
      title: 'Sorting with Pageable',
      level: 'beginner',
      language: 'text',
      filename: 'requests',
      code: `GET /api/v1/students?sort=name,asc
GET /api/v1/students?sort=createdAt,desc&sort=name,asc
GET /api/v1/students?sort=passwordHash,asc`,
      output: `... order by s.name asc
... order by s.created_at desc, s.name asc
500 PropertyReferenceException: No property 'passwordHash' found for type 'Student'  (or, worse, it exists and leaks ordering information)`,
      steps: [
        'Repeat `sort` for multiple columns; the order of parameters is the order of sorting.',
        'Without restrictions, clients can sort by any entity property, including sensitive ones.',
        'An unknown property becomes a server error unless handled; both problems are fixed by a whitelist.',
      ],
    },
    {
      title: 'A whitelist for sortable fields',
      level: 'intermediate',
      language: 'java',
      filename: 'SortWhitelist.java',
      code: `import org.springframework.data.domain.*;
import java.util.*;

final class SortWhitelist {
    private static final Map<String, String> ALLOWED = Map.of(
        "name", "name", "rollNumber", "rollNumber", "created", "createdAt");

    private SortWhitelist() { }

    static Pageable sanitize(Pageable in) {
        List<Sort.Order> orders = new ArrayList<>();
        for (Sort.Order o : in.getSort()) {
            String property = ALLOWED.get(o.getProperty());
            if (property == null) throw new InvalidSort(o.getProperty(), ALLOWED.keySet());
            orders.add(new Sort.Order(o.getDirection(), property).ignoreCase());
        }
        if (orders.isEmpty()) orders.add(Sort.Order.asc("name").ignoreCase());
        orders.add(Sort.Order.asc("id"));                                    // tie-breaker
        return PageRequest.of(in.getPageNumber(), in.getPageSize(), Sort.by(orders));
    }
}
// controller: students.findAll(SortWhitelist.sanitize(pageable))`,
      output: `?sort=created,desc       -> order by s.created_at desc, s.id asc   (ignoreCase is only applied to strings by the query)
?sort=passwordHash,asc   -> 400 {"code":"INVALID_SORT","detail":"Sort by 'passwordHash' is not allowed. Allowed: name, rollNumber, created"}
(no sort)                -> order by lower(s.name) asc, s.id asc`,
      steps: [
        'Public names (`created`) are decoupled from entity names (`createdAt`).',
        '`InvalidSort` is a domain exception mapped to 400 by the global handler.',
        'Always appending `id` makes pagination stable.',
      ],
    },
    {
      title: 'Sorting by a computed or joined value',
      level: 'advanced',
      language: 'java',
      filename: 'CourseRepository.java',
      code: `import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;

record CourseRow(Long id, String title, long enrolled) { }

interface CourseRepository extends JpaRepository<Course, Long> {
    @Query(value = """
        select new com.example.CourseRow(c.id, c.title, count(e.id))
        from Course c left join c.enrolments e
        group by c.id, c.title""",
        countQuery = "select count(c) from Course c")
    Page<CourseRow> withEnrolmentCounts(Pageable pageable);
}
// pageable sorted with JpaSort.unsafe(Direction.DESC, "count(e.id)") after whitelisting "popularity"`,
      output: `?sort=popularity,desc -> ... group by c.id, c.title order by count(e.id) desc, c.id asc`,
      steps: [
        'Sorting by an aggregate needs `JpaSort.unsafe`, which passes the expression into the query.',
        '"Unsafe" means it must never be built from user input; map a whitelisted key to a fixed expression.',
        'A separate `countQuery` keeps the count simple without the join and grouping.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Sort.by(request.getParameter("sort"))', note: 'Any property, no validation; unknown names become 500s.' },
    { code: 'JpaSort.unsafe(userInput)', note: 'User text inside JPQL; an injection risk.' },
  ],
  realWorld: [
    'A student table lets users sort by name, roll number or creation date only, with name ascending as default and id as tie-breaker.',
  ],
  mistakes: [
    { mistake: 'Sorting a large table by an unindexed column.', fix: 'Each page sorts the whole table.' },
    { mistake: 'No default sort.', fix: 'Results come back in arbitrary order.' },
  ],
  bestPractices: [
    'Whitelist sortable fields and map public names to entity properties.',
    'Always add a unique tie-breaker for pagination.',
    'Index the columns that users can sort by on large tables.',
  ],
  interview: [
    { level: 'beginner', question: 'How do clients request sorting in a Spring Boot API?', answer: 'With `sort` parameters such as `?sort=name,asc&sort=created,desc`, which Spring binds into the `Sort` of a `Pageable`; repeating the parameter adds columns in order.' },
    { level: 'beginner', question: 'How do you sort case-insensitively with Spring Data?', answer: 'Use `Sort.Order.asc("name").ignoreCase()`, which generates `lower(...)` (or `upper`) in the query; consider a matching functional index for large tables.' },
    { level: 'intermediate', question: 'Why should sortable fields be whitelisted?', answer: 'To avoid exposing or leaking information through internal or sensitive fields, to return 400 instead of 500 for unknown fields, to keep the public API stable when entities change and to allow only indexed columns.' },
    { level: 'intermediate', question: 'What is `JpaSort.unsafe` for and what is the risk?', answer: 'It allows sorting by expressions such as functions or aggregates that are not simple properties; the expression goes into JPQL unchecked, so it must come from a fixed whitelist, never from user input.' },
    { level: 'advanced', question: 'How do null values affect sorting?', answer: 'Databases place nulls first or last differently; `Sort.Order.nullsFirst()/nullsLast()` expresses intent but support varies, so test with your database or use `coalesce` in a query.' },
    { level: 'scenario', question: 'Users report that sorting by "last name" puts accented names at the end of the list. What do you check?', answer: 'The database collation of the column and the connection; the sort uses binary or the wrong locale. Use an appropriate collation for the language or sort with a collation-aware expression.' },
    { level: 'production', question: 'Sorting by creation date on a 50-million-row table times out. What do you do?', answer: 'Add an index matching the sort and filter (for example `(student_id, created desc, id desc)`), switch to keyset pagination, and restrict sorting to indexed fields.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sort whitelist', task: 'Map public sort keys to entity properties and reject others with 400.', expected: 'Unknown keys never reach the database.' },
    { level: 'intermediate', title: 'Default and tie-breaker', task: 'Add a default sort and an id tie-breaker.', expected: 'Pages never overlap.' },
    { level: 'advanced', title: 'Popularity', task: 'Sort courses by enrolment count using a whitelisted expression.', expected: 'Most popular courses appear first.' },
  ],
  quiz: [
    { question: 'How do you sort by two columns in a request?', options: ['sort=name+created', 'Repeat the sort parameter', 'Use a JSON body'], answer: 1, explanation: 'Each sort parameter adds a column.' },
    { question: 'What happens with an unknown sort property by default?', options: ['It is ignored', 'PropertyReferenceException', 'The query is sorted by id'], answer: 1, explanation: 'Spring Data cannot resolve it.' },
    { question: 'Why is JpaSort.unsafe dangerous with user input?', options: ['The text goes into the query unchecked', 'It is slow', 'It is deprecated'], answer: 0, explanation: 'Only use fixed expressions.' },
  ],
  diagrams: [],
};
