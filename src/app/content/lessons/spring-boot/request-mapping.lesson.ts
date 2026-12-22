import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'request-mapping',
  title: 'Request Mapping',
  level: 'intermediate',
  minutes: 14,
  summary: 'Getting data out of HTTP requests in Spring Boot: path variables, request parameters with defaults and lists, request bodies, headers and cookies, plus how type conversion and missing values are handled.',

  definition: [
    'Handler method parameters annotated with `@PathVariable`, `@RequestParam`, `@RequestBody`, `@RequestHeader` and `@CookieValue` are filled by argument resolvers from the corresponding part of the request.',
  ],
  why: [
    'Using the right binding keeps URLs meaningful, makes parameters optional or required explicitly, and turns malformed input into clear 400 responses instead of server errors.',
  ],
  internals: [
    'Path variables identify a resource (`/users/42`); query parameters filter, sort or page (`?status=open&page=2`).',
    'Values are converted with Spring\'s `ConversionService`; conversion failures produce `400 Bad Request` (`MethodArgumentTypeMismatchException`).',
    'A missing required `@RequestParam` gives `MissingServletRequestParameterException` (400); `required = false`, `Optional` or `defaultValue` make it optional.',
    'Only one `@RequestBody` per method is possible because the body stream can be read once.',
  ],
  syntax: [
    {
      title: 'A regex path variable',
      level: 'advanced',
      language: 'java',
      code: `@GetMapping("/files/{name:[a-z0-9-]+}.{ext:pdf|png}")`,
    },
  ],
  examples: [
    {
      title: 'Path variables and query parameters',
      level: 'beginner',
      language: 'java',
      filename: 'ProductSearchController.java',
      code: `import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/categories")
class ProductSearchController {
    @GetMapping("/{category}/products")
    String search(@PathVariable String category,
                  @RequestParam(defaultValue = "0") BigDecimal minPrice,
                  @RequestParam(required = false) BigDecimal maxPrice,
                  @RequestParam(defaultValue = "") List<String> tag) {
        return "category=" + category + " min=" + minPrice + " max=" + maxPrice + " tags=" + tag;
    }
}`,
      output: `GET /api/v1/categories/books/products?maxPrice=20&tag=new&tag=sale
category=books min=0 max=20 tags=[new, sale]
GET /api/v1/categories/books/products?maxPrice=cheap
400 Bad Request`,
      steps: [
        'Repeated parameters (`tag=new&tag=sale`) and comma-separated values both bind to a list.',
        '`defaultValue` implies `required = false`; a missing `maxPrice` becomes `null`.',
        '`maxPrice=cheap` cannot be converted to `BigDecimal`, so Spring answers 400 without calling the method.',
      ],
    },
    {
      title: 'Binding query parameters to a record',
      level: 'intermediate',
      language: 'java',
      filename: 'OrderFilterController.java',
      code: `import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;

record OrderFilter(String status,
                   @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                   @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) { }

@RestController
@RequestMapping("/api/v1/orders")
class OrderFilterController {
    @GetMapping
    String find(OrderFilter filter) {
        return filter.toString();
    }
}`,
      output: `GET /api/v1/orders?status=SHIPPED&from=2026-01-01
OrderFilter[status=SHIPPED, from=2026-01-01, to=null]`,
      steps: [
        'A record parameter without an annotation is bound from query parameters by name (data binding through the constructor).',
        '`@DateTimeFormat` tells the converter the expected date format.',
        'New filters become new record components instead of new method parameters.',
      ],
    },
    {
      title: 'Headers, cookies and the raw body',
      level: 'advanced',
      language: 'java',
      filename: 'WebhookController.java',
      code: `import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class WebhookController {
    private final SignatureVerifier verifier;
    WebhookController(SignatureVerifier verifier) { this.verifier = verifier; }

    @PostMapping(path = "/webhooks/payments", consumes = "application/json")
    ResponseEntity<Void> payment(@RequestHeader("X-Signature") String signature,
                                 @RequestBody byte[] rawBody) {
        if (!verifier.matches(rawBody, signature)) return ResponseEntity.status(401).build();
        // parse rawBody with Jackson only after the signature is verified
        return ResponseEntity.accepted().build();
    }

    @GetMapping("/preferences")
    String prefs(@CookieValue(name = "theme", defaultValue = "dark") String theme,
                 @RequestHeader(name = "Accept-Language", defaultValue = "en") String lang) {
        return theme + "/" + lang;
    }
}`,
      output: `POST /api/v1/webhooks/payments (no X-Signature header)  -> 400 Bad Request
POST /api/v1/webhooks/payments (wrong signature)        -> 401 Unauthorized
POST /api/v1/webhooks/payments (valid signature)        -> 202 Accepted
GET /api/v1/preferences  Cookie: theme=light            -> light/en`,
      steps: [
        'Signatures must be computed on the exact bytes received, so the body is bound as `byte[]` rather than parsed first.',
        'A missing required header is a 400, before any code runs.',
        '`consumes` rejects other content types with 415.',
      ],
    },
  ],
  lineByLine: [
    { code: '@GetMapping("/users/{id}") User get(@PathVariable("userId") long id)', note: 'The name does not match the template; startup works but requests fail with 500. Names must match.' },
    { code: '@PostMapping void a(@RequestBody A a, @RequestBody B b)', note: 'The body can only be read once. Wrap both in one request record.' },
  ],
  realWorld: [
    'A product search endpoint takes a category path variable, price range and tags as query parameters and a tenant id from a header.',
  ],
  mistakes: [
    { mistake: 'Using a `@RequestParam` for a resource id.', fix: 'Identity belongs in the path.' },
    { mistake: 'Reading headers through `HttpServletRequest` everywhere.', fix: 'Bind them with `@RequestHeader` so they are explicit and testable.' },
  ],
  bestPractices: [
    'Use path variables for identity and query parameters for options.',
    'Bind many filter parameters to a record instead of a long parameter list.',
    'Give optional parameters defaults rather than handling null everywhere.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between `@PathVariable` and `@RequestParam`?', answer: 'A path variable is part of the URL path template and normally identifies a resource; a request parameter comes from the query string or form data and usually filters, sorts or pages.' },
    { level: 'beginner', question: 'How do you make a request parameter optional?', answer: 'Set `required = false`, give it a `defaultValue`, or declare it as `Optional<T>`; a primitive type needs a default because it cannot be null.' },
    { level: 'intermediate', question: 'What happens when a path variable cannot be converted to the parameter type?', answer: 'Spring throws `MethodArgumentTypeMismatchException`, which by default becomes a 400 Bad Request, and the handler method is not called.' },
    { level: 'intermediate', question: 'Why can a handler method have only one `@RequestBody`?', answer: 'The request body is a stream that can be read once and is converted as a whole by one message converter; combine several objects into one request DTO.' },
    { level: 'advanced', question: 'How can many query parameters be bound conveniently?', answer: 'Declare a record or class parameter without annotation; Spring binds query parameters to its properties by name, including type conversion and formatting annotations.' },
    { level: 'scenario', question: 'An endpoint with a date parameter returns 400 for `?from=14/03/2026`. How do you fix it?', answer: 'The value does not match the default parse format. Accept ISO dates with `@DateTimeFormat(iso = ISO.DATE)` and document the format, or configure a global formatter; clients should send `2026-03-14`.' },
    { level: 'production', question: 'A payment provider sends signed webhooks. Why must you be careful about how the body is bound?', answer: 'The signature covers the exact raw bytes. Parsing and re-serialising the JSON can change whitespace or order and break verification, so bind the body as bytes or a string, verify the signature in constant time, and only then parse it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Search endpoint', task: 'Build a search endpoint with a path variable, optional price range and repeatable tags.', expected: 'Invalid numbers return 400.' },
    { level: 'intermediate', title: 'Filter record', task: 'Bind five filters to a record and log it.', expected: 'Adding a filter needs no new method parameter.' },
    { level: 'advanced', title: 'Header check', task: 'Require an `X-Tenant-Id` header and echo it.', expected: 'Missing header returns 400.' },
  ],
  quiz: [
    { question: 'Where should a resource id normally go?', options: ['In the path', 'In a query parameter', 'In a cookie'], answer: 0, explanation: 'Path variables identify resources.' },
    { question: 'What status is returned for `?page=abc` bound to `int page`?', options: ['500', '400', '404'], answer: 1, explanation: 'Conversion failures are client errors.' },
    { question: 'How many @RequestBody parameters can a method have?', options: ['One', 'Two', 'Unlimited'], answer: 0, explanation: 'The body is read once.' },
  ],
  diagrams: [],
};
