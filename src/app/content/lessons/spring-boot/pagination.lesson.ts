import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'pagination',
  title: 'Pagination',
  level: 'advanced',
  minutes: 16,
  summary: 'Paginating large result sets in Spring Boot with `Pageable`, the difference between `Page` and `Slice`, stable response DTOs for pages, size limits, and keyset pagination for deep or fast-changing data.',

  definition: [
    'Pagination returns a large collection in fixed-size chunks; Spring Data\'s `Pageable` carries page number, size and sort, and repositories return a `Page` or `Slice`.',
  ],
  why: [
    'Returning whole tables makes responses slow, uses memory on server and client and can take down a service when data grows.',
  ],
  internals: [
    'A `Page` runs a second count query to know the total; a `Slice` fetches `size + 1` rows to know only whether there is a next page.',
    'Offset pagination (`limit 20 offset 100000`) gets slower for deep pages because the database still walks the skipped rows.',
    'Boot binds `?page=2&size=20&sort=name,asc` to a `Pageable` parameter; `spring.data.web.pageable.max-page-size` caps the size.',
    'Serialising `PageImpl` directly is unstable; Spring Data 3.3+ warns and offers `@EnableSpringDataWebSupport(pageSerializationMode = VIA_DTO)`.',
  ],
  syntax: [
    {
      title: 'A paged repository call',
      level: 'beginner',
      language: 'java',
      code: `Page<Student> page = students.findAll(PageRequest.of(0, 20, Sort.by("name")));`,
    },
  ],
  examples: [
    {
      title: 'Page with a stable response DTO',
      level: 'beginner',
      language: 'java',
      filename: 'StudentPageController.java',
      code: `import org.springframework.data.domain.*;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;
import java.util.List;

record PageResponse<T>(List<T> items, int page, int size, long totalItems, int totalPages) {
    static <T> PageResponse<T> of(Page<T> p) {
        return new PageResponse<>(p.getContent(), p.getNumber(), p.getSize(), p.getTotalElements(), p.getTotalPages());
    }
}

@RestController
class StudentPageController {
    private final StudentRepository students;
    StudentPageController(StudentRepository students) { this.students = students; }

    @GetMapping("/api/v1/students")
    PageResponse<StudentResponse> list(@PageableDefault(size = 20, sort = "name") Pageable pageable) {
        return PageResponse.of(students.findAll(pageable).map(StudentResponse::of));
    }
}
// 45 students in the table`,
      output: `GET /api/v1/students?page=2&size=20
{"items":[...5 students...],"page":2,"size":20,"totalItems":45,"totalPages":3}
SQL: select ... from students order by name limit 20 offset 40
     select count(*) from students`,
      steps: [
        'Page numbers start at 0 in Spring Data.',
        '`Page.map` converts entities to DTOs while keeping the metadata.',
        'Two queries run: the data query and the count query.',
      ],
    },
    {
      title: 'Slice and a size limit',
      level: 'intermediate',
      language: 'java',
      filename: 'FeedRepository.java',
      code: `import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.JpaRepository;

interface ActivityRepository extends JpaRepository<Activity, Long> {
    Slice<Activity> findByStudentIdOrderByCreatedDesc(long studentId, Pageable pageable);
}

// application.yml
// spring.data.web.pageable.max-page-size: 100

// controller
// Slice<Activity> s = repo.findByStudentIdOrderByCreatedDesc(id, pageable);
// return new SliceResponse<>(s.map(ActivityDto::of).getContent(), s.hasNext());`,
      output: `GET /api/v1/students/7/activity?size=10000
-> size capped to 100
SQL: select ... where student_id=? order by created desc limit 101 offset 0   (no count query)
{"items":[...100 items...],"hasNext":true}`,
      steps: [
        'A `Slice` asks for one extra row to compute `hasNext` and skips the expensive count.',
        'Infinite scroll needs only "is there more", so `Slice` fits.',
        'The size cap protects the service from clients requesting everything at once.',
      ],
    },
    {
      title: 'Keyset pagination',
      level: 'advanced',
      language: 'java',
      filename: 'KeysetFeed.java',
      code: `import org.springframework.data.jpa.repository.*;
import org.springframework.data.domain.Limit;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;

interface EventRepository extends JpaRepository<Event, Long> {
    @Query("""
        select e from Event e
        where e.created < :beforeCreated
           or (e.created = :beforeCreated and e.id < :beforeId)
        order by e.created desc, e.id desc""")
    List<Event> nextPage(@Param("beforeCreated") Instant beforeCreated, @Param("beforeId") long beforeId, Limit limit);
}

// First page: nextPage(Instant.MAX-like sentinel or a 'now' timestamp, Long.MAX_VALUE, Limit.of(50))
// Response: {"items":[...], "next":"2026-03-14T10:00:00Z_8812"}  // cursor = created and id of the last item
// Index:    create index events_created_id on events (created desc, id desc);`,
      output: `page 1:     where created < now ... limit 50          -> items, next=2026-03-14T10:00:00Z_8812
page 2000:  where created < '2026-03-14T10:00:00Z' or (created = ... and id < 8812) limit 50
            uses the index; as fast as page 1, no rows skipped`,
      steps: [
        'The client sends the cursor of the last item instead of a page number.',
        'The tie-breaker `id` makes the order unique, so no rows are skipped or repeated when timestamps are equal.',
        'New rows inserted at the top do not shift later pages, unlike offset pagination. Spring Data also offers `ScrollPosition`/`Window` for the same idea.',
      ],
    },
  ],
  lineByLine: [
    { code: 'return students.findAll(); for the list endpoint', note: 'Unbounded; one day it returns a million rows.' },
    { code: 'PageRequest.of(page, size) without a sort', note: 'The database may return rows in any order and pages overlap.' },
  ],
  realWorld: [
    'A course catalogue uses `Page` with totals for the admin table and keyset pagination for the infinite-scrolling activity feed.',
  ],
  mistakes: [
    { mistake: 'Returning `Page<Entity>` straight to JSON.', fix: 'The serialised structure is not a stable contract; use a DTO.' },
    { mistake: 'Using offset pagination for exports of millions of rows.', fix: 'Use keyset or streaming.' },
  ],
  bestPractices: [
    'Always cap the page size on the server.',
    'Return your own page DTO (items plus metadata) for a stable contract.',
    'Use keyset pagination for large or append-heavy data and for exports.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Spring Data support pagination?', answer: 'Repository methods accept a `Pageable` with page, size and sort and return `Page`, `Slice` or `List`; Spring MVC binds `page`, `size` and `sort` request parameters to `Pageable` automatically.' },
    { level: 'beginner', question: 'What is the difference between `Page` and `Slice`?', answer: 'A `Page` knows the total number of elements and pages through an extra count query. A `Slice` only knows whether a next slice exists by fetching one extra row, which is cheaper.' },
    { level: 'intermediate', question: 'Why does offset pagination slow down on deep pages?', answer: 'The database must read and discard all rows before the offset, so `offset 100000` reads 100,000 rows to return 20, and inserts during paging shift rows between pages.' },
    { level: 'intermediate', question: 'What is keyset (cursor) pagination?', answer: 'Each request asks for rows after the last seen sort key, such as `created < :last or (created = :last and id < :lastId)`, using an index, so every page is equally fast and stable under inserts.' },
    { level: 'advanced', question: 'Why must paginated queries have a deterministic sort?', answer: 'Without a unique order the database may return rows in a different order per query, causing duplicates or missing items across pages; add a unique tie-breaker such as the id.' },
    { level: 'scenario', question: 'A client requests `size=100000` and the service runs out of memory. How do you prevent it?', answer: 'Configure `max-page-size`, validate size with `@Max`, use streaming or asynchronous exports for bulk data, and monitor response sizes.' },
    { level: 'production', question: 'The admin student list with totals is slow on a 20-million-row table because of the count query. What are your options?', answer: 'Use `Slice` where totals are not needed, show approximate counts from statistics, cache counts, restrict filters to indexed columns, or count only up to a limit, depending on what users really need.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Paged list', task: 'Return students as a `PageResponse` with sorting by name.', expected: 'Pages do not overlap.' },
    { level: 'intermediate', title: 'Infinite scroll', task: 'Implement an activity feed using `Slice`.', expected: 'No count query appears in the SQL log.' },
    { level: 'advanced', title: 'Keyset', task: 'Implement cursor pagination for events with a composite index.', expected: 'Deep pages are as fast as the first page.' },
  ],
  quiz: [
    { question: 'Which type avoids the count query?', options: ['Page', 'Slice', 'List with offset'], answer: 1, explanation: 'Slice only checks for a next element.' },
    { question: 'What property caps page size globally?', options: ['server.max-size', 'spring.data.web.pageable.max-page-size', 'spring.jpa.limit'], answer: 1, explanation: 'It bounds every bound Pageable size.' },
    { question: 'Why add id to a keyset sort?', options: ['To make the order unique', 'To speed up inserts', 'It is required by JPA'], answer: 0, explanation: 'Ties would cause skipped or repeated rows.' },
  ],
  diagrams: [],
};
