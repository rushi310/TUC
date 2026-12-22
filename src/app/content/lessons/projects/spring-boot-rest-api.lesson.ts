import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'spring-boot-rest-api',
  title: 'Spring Boot REST API',
  level: 'intermediate',
  minutes: 540,
  summary: 'Build a production-style Spring Boot 3 REST API for a library or course catalogue: requirements, layered architecture, JPA entities and repositories over MySQL or PostgreSQL, DTOs with Bean Validation, global exception handling, pagination and sorting, Flyway migrations, OpenAPI documentation, tests with MockMvc and Testcontainers, and container deployment.',

  definition: [
    'The Spring Boot REST API project exposes a resource such as books or courses through controllers backed by services and Spring Data JPA repositories, with validation, consistent errors, migrations and tests, mirroring how Java backends are built in industry.',
  ],
  why: [
    'Spring Boot is the most requested Java backend skill; a well-structured API with validation, error handling, migrations and tests shows interviewers you can work in a real Spring codebase rather than only follow tutorials.',
  ],
  internals: [
    'Requirements: CRUD for books (title, isbn unique, author, publishedYear, available copies); search by title or author with pagination and sorting; validation of every field; 404 for missing books, 409 for duplicate ISBN, 400 with field errors for invalid input; documented with OpenAPI.',
    'Architecture: controller (HTTP and DTO mapping) → service (business rules, transactions) → repository (Spring Data JPA) → database; request and response DTOs as Java records so entities are never exposed; a @RestControllerAdvice for errors.',
    'Folder structure: com.tuc.library with book (BookController, BookService, BookRepository, Book entity, BookRequest, BookResponse), common (ApiError, GlobalExceptionHandler, NotFoundException), and resources (application.yml, db/migration/V1__create_books.sql).',
    'Database: Flyway migration creates books with a unique isbn and an index on title; spring.jpa.hibernate.ddl-auto=validate so Hibernate checks but never changes the schema in production.',
    'Testing and deployment: @WebMvcTest for controller validation and status codes, @DataJpaTest or Testcontainers for repository queries, a full @SpringBootTest for one end-to-end flow; package as a jar or container image with configuration from environment variables.',
  ],
  syntax: [
    {
      title: 'Package layout',
      level: 'intermediate',
      language: 'text',
      code: `src/main/java/com/tuc/library/
  LibraryApplication.java
  book/  Book.java (entity)  BookRepository.java  BookService.java  BookController.java
         BookRequest.java (record + validation)  BookResponse.java (record)
  common/ ApiError.java  NotFoundException.java  ConflictException.java  GlobalExceptionHandler.java
src/main/resources/
  application.yml          datasource from \${DB_URL}, \${DB_USER}, \${DB_PASSWORD}; ddl-auto: validate
  db/migration/V1__create_books.sql
src/test/java/com/tuc/library/book/ BookControllerTest.java  BookRepositoryTest.java`,
    },
  ],
  examples: [
    {
      title: 'Entity, DTOs and repository',
      level: 'beginner',
      language: 'java',
      filename: 'Book.java',
      code: `// Spring Boot 3.5, Java 21, Jakarta Persistence and Validation
@Entity
@Table(name = "books")
public class Book {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false, length = 200) private String title;
    @Column(nullable = false, unique = true, length = 13) private String isbn;
    @Column(nullable = false, length = 120) private String author;
    private int publishedYear;
    private int availableCopies;
    protected Book() { }                                    // required by JPA
    public Book(String title, String isbn, String author, int publishedYear, int availableCopies) {
        this.title = title; this.isbn = isbn; this.author = author;
        this.publishedYear = publishedYear; this.availableCopies = availableCopies;
    }
    // getters and an update(BookRequest r) method omitted for length
}

public record BookRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Pattern(regexp = "\\\\d{13}", message = "must be 13 digits") String isbn,
        @NotBlank @Size(max = 120) String author,
        @Min(1450) @Max(2100) int publishedYear,
        @PositiveOrZero int availableCopies) { }

public record BookResponse(Long id, String title, String isbn, String author, int publishedYear, int availableCopies) {
    static BookResponse from(Book b) {
        return new BookResponse(b.getId(), b.getTitle(), b.getIsbn(), b.getAuthor(), b.getPublishedYear(), b.getAvailableCopies());
    }
}

public interface BookRepository extends JpaRepository<Book, Long> {
    boolean existsByIsbn(String isbn);
    Page<Book> findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCase(String title, String author, Pageable pageable);
}`,
      output: `Behaviour (illustrative): Spring Data derives the search query from the method name, roughly
SELECT ... FROM books WHERE upper(title) LIKE upper(?) OR upper(author) LIKE upper(?) ORDER BY ... LIMIT ? OFFSET ?,
plus a count query for the page total.`,
      steps: [
        'Illustrative; it needs spring-boot-starter-web, -data-jpa and -validation and a datasource. The SQL shown is the shape Hibernate generates, not captured output.',
        'The entity maps the table; the request record carries validation rules and the response record controls exactly which fields leave the API, so adding an internal column never leaks it.',
        'Derived query methods cover simple searches; use @Query or Specifications when filters become dynamic.',
      ],
    },
    {
      title: 'Service, controller and pagination',
      level: 'intermediate',
      language: 'java',
      filename: 'BookController.java',
      code: `// Spring Boot 3.5, Java 21
@Service
public class BookService {
    private final BookRepository books;
    public BookService(BookRepository books) { this.books = books; }

    @Transactional(readOnly = true)
    public Page<BookResponse> search(String q, Pageable pageable) {
        Page<Book> page = (q == null || q.isBlank())
                ? books.findAll(pageable)
                : books.findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCase(q, q, pageable);
        return page.map(BookResponse::from);
    }

    @Transactional
    public BookResponse create(BookRequest r) {
        if (books.existsByIsbn(r.isbn())) throw new ConflictException("A book with ISBN " + r.isbn() + " already exists");
        return BookResponse.from(books.save(new Book(r.title(), r.isbn(), r.author(), r.publishedYear(), r.availableCopies())));
    }

    @Transactional(readOnly = true)
    public BookResponse get(long id) {
        return books.findById(id).map(BookResponse::from).orElseThrow(() -> new NotFoundException("Book " + id + " not found"));
    }
}

@RestController
@RequestMapping("/api/v1/books")
public class BookController {
    private final BookService service;
    public BookController(BookService service) { this.service = service; }

    @GetMapping
    public Page<BookResponse> search(@RequestParam(required = false) String q,
                                     @PageableDefault(size = 20, sort = "title") Pageable pageable) {
        return service.search(q, pageable);
    }

    @GetMapping("/{id}")
    public BookResponse get(@PathVariable long id) { return service.get(id); }

    @PostMapping
    public ResponseEntity<BookResponse> create(@Valid @RequestBody BookRequest request) {
        BookResponse created = service.create(request);
        return ResponseEntity.created(URI.create("/api/v1/books/" + created.id())).body(created);
    }
}`,
      output: `Behaviour (illustrative): GET /api/v1/books?q=java&page=0&size=5&sort=publishedYear,desc returns a page of matching books;
POST with a valid body returns 201 with a Location header; POST with an existing ISBN returns 409.`,
      steps: [
        'Illustrative; Spring resolves page, size and sort from query parameters into Pageable. In Spring Boot 3.3 and later, enable stable JSON for pages with @EnableSpringDataWebSupport(pageSerializationMode = VIA_DTO) instead of serialising PageImpl directly.',
        '@Valid triggers Bean Validation on the request record before the service runs. existsByIsbn gives a friendly 409, while the unique constraint still protects against two simultaneous inserts.',
        'Read-only transactions let Hibernate skip dirty checking for queries.',
      ],
    },
    {
      title: 'Global errors and a controller test',
      level: 'advanced',
      language: 'java',
      filename: 'GlobalExceptionHandler.java',
      code: `// Spring Boot 3.5, Java 21: one error format for the whole API, plus a slice test
@RestControllerAdvice
public class GlobalExceptionHandler {
    public record ApiError(String code, String message, Map<String, String> fields) { }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ApiError> invalid(MethodArgumentNotValidException ex) {
        Map<String, String> fields = new TreeMap<>();
        ex.getBindingResult().getFieldErrors().forEach(e -> fields.put(e.getField(), e.getDefaultMessage()));
        return ResponseEntity.badRequest().body(new ApiError("VALIDATION_FAILED", "Request has invalid fields", fields));
    }

    @ExceptionHandler(NotFoundException.class)
    ResponseEntity<ApiError> notFound(NotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ApiError("NOT_FOUND", ex.getMessage(), Map.of()));
    }

    @ExceptionHandler({ ConflictException.class, DataIntegrityViolationException.class })
    ResponseEntity<ApiError> conflict(RuntimeException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(new ApiError("CONFLICT", "The book conflicts with existing data", Map.of()));
    }
}

@WebMvcTest(BookController.class)
class BookControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean BookService service;

    @Test
    void rejectsInvalidIsbnWithFieldError() throws Exception {
        mvc.perform(post("/api/v1/books").contentType(MediaType.APPLICATION_JSON)
                .content("{\\"title\\":\\"Clean Code\\",\\"isbn\\":\\"123\\",\\"author\\":\\"R. Martin\\",\\"publishedYear\\":2008,\\"availableCopies\\":3}"))
           .andExpect(status().isBadRequest())
           .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
           .andExpect(jsonPath("$.fields.isbn").value("must be 13 digits"));
        verifyNoInteractions(service);
    }
}`,
      output: `Behaviour (illustrative): the test passes because validation fails before the controller calls the service;
the response body is {"code":"VALIDATION_FAILED","message":"Request has invalid fields","fields":{"isbn":"must be 13 digits"}}.`,
      steps: [
        'Illustrative; @MockitoBean replaces the deprecated @MockBean from Spring Boot 3.4 onwards. Run tests with mvn test.',
        '@WebMvcTest loads only the web layer, so the test is fast and checks routing, JSON binding, validation and the advice. Repository queries are tested separately against a real database with Testcontainers.',
        'DataIntegrityViolationException covers the race where two requests pass existsByIsbn simultaneously and the unique constraint rejects the second insert; the message is generic so SQL details never reach clients.',
      ],
    },
  ],
  lineByLine: [
    { code: 'public record BookRequest(@NotBlank ... String title, ...)', note: 'Validation rules live on the request DTO.' },
    { code: 'return ResponseEntity.created(URI.create(...)).body(created)', note: '201 with Location for creation.' },
    { code: '@ExceptionHandler(MethodArgumentNotValidException.class)', note: 'Field errors become one JSON format.' },
  ],
  realWorld: [
    'The TUC Spring Boot path uses this project before the Spring Boot capstone; the same layering, DTO records, validation and @RestControllerAdvice are required in the TUC Institute Management System API.',
  ],
  mistakes: [
    { mistake: 'Returning JPA entities from controllers.', fix: 'Map to response records.' },
    { mistake: 'Using ddl-auto=update in production.', fix: 'Use Flyway migrations and validate.' },
    { mistake: 'Catching exceptions in every controller method.', fix: 'Use one @RestControllerAdvice.' },
  ],
  bestPractices: [
    'Never expose entities directly; use DTOs.',
    'Manage schema changes with migrations.',
    'Centralise error handling in one advice.',
  ],
  interview: [
    { level: 'beginner', question: 'Explain the layers of a Spring Boot REST API.', answer: 'Controllers handle HTTP mapping and DTO conversion, services hold business rules and transaction boundaries, repositories perform data access through Spring Data JPA, and entities map database tables.' },
    { level: 'beginner', question: 'Why use DTOs instead of returning entities?', answer: 'DTOs decouple the API contract from the database model, prevent leaking internal fields, avoid lazy-loading and recursion problems during serialisation and let input and output shapes differ.' },
    { level: 'intermediate', question: 'How does Bean Validation work in a Spring controller?', answer: 'Constraint annotations on the request record are checked when the parameter is annotated with @Valid; failures throw MethodArgumentNotValidException before the method body runs, which an advice turns into 400.' },
    { level: 'intermediate', question: 'How do you implement pagination and sorting in Spring Data?', answer: 'Accept a Pageable parameter, which Spring builds from page, size and sort query parameters, pass it to repository methods that return Page, and map the page contents to DTOs.' },
    { level: 'advanced', question: 'Why use Flyway instead of ddl-auto=update?', answer: 'Migrations are versioned, reviewed SQL scripts applied identically in every environment, whereas ddl-auto update can make unpredictable changes, never drops or renames safely and leaves no history.' },
    { level: 'scenario', question: 'Two requests create a book with the same ISBN simultaneously and both pass the exists check. What happens and how do you handle it?', answer: 'Both inserts reach the database and the unique constraint rejects the second with DataIntegrityViolationException; map that exception to 409 so the race is handled correctly.' },
    { level: 'production', question: 'How do you test a Spring Boot API at different levels?', answer: 'Use @WebMvcTest with mocked services for controllers, @DataJpaTest or Testcontainers for repository queries against a real database, and a few @SpringBootTest end-to-end flows for the wiring.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement the books API with DTOs, validation and errors.', expected: 'All status codes match the specification.' },
    { level: 'intermediate', title: 'Migrations', task: 'Add Flyway migrations and set ddl-auto to validate.', expected: 'Application starts against a fresh database.' },
    { level: 'advanced', title: 'Tests', task: 'Write MockMvc and Testcontainers tests.', expected: 'mvn test passes.' },
  ],
  quiz: [
    { question: 'What triggers validation of a @RequestBody record?', options: ['@Service', '@Valid on the parameter', '@Transactional'], answer: 1, explanation: '@Valid asks Spring to run Bean Validation.' },
    { question: 'Which setting should production use with Flyway?', options: ['ddl-auto=create', 'ddl-auto=validate', 'ddl-auto=update'], answer: 1, explanation: 'Hibernate checks the schema but never changes it.' },
    { question: 'Where should exceptions be mapped to HTTP responses?', options: ['In every controller', 'In a @RestControllerAdvice', 'In the repository'], answer: 1, explanation: 'One advice keeps the error format consistent.' },
  ],
  diagrams: [],
};
