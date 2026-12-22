import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'searching-and-filtering',
  title: 'Searching and Filtering',
  level: 'advanced',
  minutes: 16,
  summary: 'Implementing search and filter endpoints in Spring Boot: filter parameters bound to a criteria object, dynamic queries with Specifications, text matching with LIKE and its pitfalls, and when to move to full-text search.',

  definition: [
    'Filtering narrows a collection by exact criteria (status, date range); searching matches free text (name contains "rao"). Both are usually optional and combinable.',
  ],
  why: [
    'Most list screens need several optional filters; building query strings by hand leads to SQL injection, and naive text search becomes slow as data grows.',
  ],
  internals: [
    'A criteria record bound from query parameters lists every supported filter in one place.',
    'Specifications combine predicates only for filters that are present; parameters are always bound, never concatenated.',
    '`LIKE \'%term%\'` cannot use a normal B-tree index; `LIKE \'term%\'` can. `%` and `_` in user input are wildcards and must be escaped.',
    'PostgreSQL full-text search (`tsvector`) or a search engine such as OpenSearch handle relevance, stemming and large volumes.',
  ],
  syntax: [
    {
      title: 'A criteria record',
      level: 'beginner',
      language: 'java',
      code: `record StudentCriteria(String q, String department, Integer year, Status status) { }`,
    },
  ],
  examples: [
    {
      title: 'Filters as Specifications',
      level: 'beginner',
      language: 'java',
      filename: 'StudentSpecs.java',
      code: `import org.springframework.data.jpa.domain.Specification;

final class StudentSpecs {
    private StudentSpecs() { }

    static Specification<Student> matching(StudentCriteria c) {
        return Specification.allOf(
            equal("department", c.department()),
            equal("year", c.year()),
            equal("status", c.status()),
            text(c.q()));
    }

    private static Specification<Student> equal(String attr, Object value) {
        return (root, query, cb) -> value == null ? null : cb.equal(root.get(attr), value);
    }

    private static Specification<Student> text(String q) {
        return (root, query, cb) -> {
            if (q == null || q.isBlank()) return null;
            String pattern = "%" + escapeLike(q.trim().toLowerCase()) + "%";
            return cb.or(cb.like(cb.lower(root.get("name")), pattern, '\\\\'),
                         cb.like(cb.lower(root.get("email")), pattern, '\\\\'));
        };
    }

    static String escapeLike(String s) {
        return s.replace("\\\\", "\\\\\\\\").replace("%", "\\\\%").replace("_", "\\\\_");
    }
}
// GET /api/v1/students?department=CS&q=rao  -> repo.findAll(StudentSpecs.matching(criteria), pageable)`,
      output: `where s.department=? and (lower(s.name) like ? escape '\\' or lower(s.email) like ? escape '\\')
parameters: CS, %rao%, %rao%`,
      steps: [
        'Absent filters return `null` and drop out of the query.',
        'The user\'s text is a bound parameter; it can never change the SQL.',
        '`escapeLike` makes `q=50%` search for the literal text "50%" rather than everything starting with "50".',
      ],
    },
    {
      title: 'Validating filter input',
      level: 'intermediate',
      language: 'java',
      filename: 'StudentSearchController.java',
      code: `import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.*;

record StudentCriteria(@Size(min = 2, max = 60) String q,
                       @Pattern(regexp = "[A-Z]{2,4}") String department,
                       @Min(2000) @Max(2100) Integer year,
                       Status status) { }

@RestController
class StudentSearchController {
    private final StudentRepository students;
    StudentSearchController(StudentRepository students) { this.students = students; }

    @GetMapping("/api/v1/students/search")
    PageResponse<StudentResponse> search(@Valid StudentCriteria criteria, Pageable pageable) {
        return PageResponse.of(students.findAll(StudentSpecs.matching(criteria), SortWhitelist.sanitize(pageable))
                                       .map(StudentResponse::of));
    }
}`,
      output: `?q=a                 -> 400 q: size must be between 2 and 60
?status=GRADUATED    -> 200 (if the enum has GRADUATED), otherwise 400 conversion error
?department=cs;drop  -> 400 department: must match "[A-Z]{2,4}"
?year=2026&q=rao     -> 200 page of matching students`,
      steps: [
        '`@Valid` on a non-annotated parameter validates the bound criteria object.',
        'A minimum length stops one-letter searches that match most of the table.',
        'Enum conversion rejects unknown statuses before any query runs.',
      ],
    },
    {
      title: 'Full-text search in PostgreSQL',
      level: 'advanced',
      language: 'sql',
      filename: 'V5__student_search.sql',
      code: `alter table students add column search tsvector
    generated always as (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(email, ''))) stored;
create index students_search_idx on students using gin (search);

-- query used by a native @Query or JdbcClient:
select id, name, email, ts_rank(search, websearch_to_tsquery('simple', :q)) as rank
from students
where search @@ websearch_to_tsquery('simple', :q)
order by rank desc, id
limit 20;`,
      output: `q = 'asha rao'   -> rows containing both words, best matches first, using the GIN index
EXPLAIN: Bitmap Index Scan on students_search_idx`,
      steps: [
        'The generated column stays in sync automatically; the GIN index makes matching fast on large tables.',
        '`websearch_to_tsquery` accepts user-friendly syntax such as quotes and `-word` safely.',
        'The `simple` configuration avoids language-specific stemming for names; choose `english` for prose.',
      ],
    },
  ],
  lineByLine: [
    { code: '"where name like \'%" + q + "%\'"', note: 'SQL injection. Use parameters or Specifications.' },
    { code: 'cb.like(root.get("name"), "%" + q + "%")', note: 'Unescaped wildcards: q="%" matches everything.' },
  ],
  realWorld: [
    'A student directory filters by department, year and status and searches name or email, combined with pagination and sorting.',
  ],
  mistakes: [
    { mistake: 'Filtering in Java after loading all rows.', fix: 'Filter in the database.' },
    { mistake: 'Accepting arbitrary field names as filters (`?filter[anyField]=x`).', fix: 'Exposes internal fields; whitelist filters.' },
  ],
  bestPractices: [
    'Accept only documented filters with validated types.',
    'Escape LIKE wildcards in user input.',
    'Limit minimum text length and add indexes for the common filters.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you implement an endpoint with many optional filters in Spring Data JPA?', answer: 'Bind them to a criteria object, build one Specification per filter that returns null when unset, combine them with `allOf`, and pass the result with a Pageable to `findAll`.' },
    { level: 'beginner', question: 'Why must LIKE wildcards be escaped in search input?', answer: '`%` and `_` in user input act as wildcards, so a search for "50%" or "a_b" returns wrong results, and "%" alone matches everything, which can also be expensive.' },
    { level: 'intermediate', question: 'Why is `LIKE \'%term%\'` slow on large tables and what can help?', answer: 'A leading wildcard prevents the use of a B-tree index, forcing a scan. Prefix search, trigram indexes (`pg_trgm`) or full-text search with GIN indexes help.' },
    { level: 'intermediate', question: 'What is the difference between filtering and searching?', answer: 'Filtering applies exact criteria on structured fields such as status or year; searching matches free text, often with partial matches and relevance ranking.' },
    { level: 'advanced', question: 'When would you move search out of the relational database?', answer: 'When you need relevance ranking across many fields, typo tolerance, facets, multiple languages or search at a volume the database cannot handle, using OpenSearch or Elasticsearch fed from the database.' },
    { level: 'scenario', question: 'A search endpoint is used to enumerate all users by sending single letters. How do you respond?', answer: 'Require authentication and authorisation, enforce a minimum query length, cap page size, rate-limit the endpoint, and return only the fields the caller may see.' },
    { level: 'production', question: 'Searching for "José" does not find "Jose". How do you fix it?', answer: 'Normalise accents with `unaccent` in PostgreSQL (in the index expression and the query) or use a collation or search engine analyzer that folds accents.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Filters', task: 'Implement department, year and status filters with Specifications.', expected: 'Only the given filters appear in the SQL.' },
    { level: 'intermediate', title: 'Safe text search', task: 'Add name or email search with escaped wildcards.', expected: '`q=%` matches only names containing a percent sign.' },
    { level: 'advanced', title: 'Full-text', task: 'Add PostgreSQL full-text search with a GIN index.', expected: 'EXPLAIN shows the index being used.' },
  ],
  quiz: [
    { question: 'What should a Specification return for an unset filter?', options: ['null', 'cb.conjunction() is required', 'An exception'], answer: 0, explanation: 'Null predicates are ignored.' },
    { question: 'Which pattern can use a normal B-tree index?', options: ['\'%rao\'', '\'%rao%\'', '\'rao%\''], answer: 2, explanation: 'Only a fixed prefix allows an index range scan.' },
    { question: 'How should search text reach the SQL?', options: ['Concatenated', 'As a bound parameter', 'Base64 encoded'], answer: 1, explanation: 'Parameters prevent injection.' },
  ],
  diagrams: [],
};
