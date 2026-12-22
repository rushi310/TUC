import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring',
  topicId: 'spring-mvc',
  title: 'Spring MVC',
  level: 'advanced',
  minutes: 18,
  summary: 'How Spring MVC processes a request: the `DispatcherServlet`, handler mappings, controllers, argument resolution, view resolution versus `@RestController` responses and exception handling.',

  definition: [
    'Spring MVC is the servlet-based web framework of Spring; a single front controller, the `DispatcherServlet`, receives every request and delegates it to handlers.',
    'A `@Controller` returns view names for server-side rendering; a `@RestController` (`@Controller` plus `@ResponseBody`) writes return values directly to the response body as JSON or another format.',
  ],
  why: [
    'Understanding the request lifecycle explains where filters, interceptors, validation, exception handlers and message converters run, and therefore where each concern belongs.',
  ],
  internals: [
    'The servlet container passes the request through filters (for example Spring Security) to the `DispatcherServlet`.',
    'A `HandlerMapping` (`RequestMappingHandlerMapping`) finds the controller method by path, HTTP method, consumed and produced media types; a `HandlerAdapter` calls it.',
    'Argument resolvers fill parameters (`@PathVariable`, `@RequestParam`, `@RequestBody` via an `HttpMessageConverter`, `@Valid` triggering validation); return value handlers process the result.',
    'For views, a `ViewResolver` maps a name such as `orders/list` to a template; for REST, a message converter such as Jackson serialises the object.',
    'Exceptions go to `HandlerExceptionResolver`s; `@ExceptionHandler` methods in `@RestControllerAdvice` turn them into responses, ideally RFC 9457 `ProblemDetail`.',
  ],
  syntax: [
    {
      title: 'A REST endpoint',
      level: 'beginner',
      language: 'java',
      code: `@RestController
@RequestMapping("/api/v1/orders")
class OrderController {
    @GetMapping("/{id}") OrderDto get(@PathVariable long id) { return service.find(id); }
}`,
    },
    {
      title: 'A server-rendered page',
      level: 'intermediate',
      language: 'java',
      code: `@Controller
class AdminController {
    @GetMapping("/admin/orders")
    String list(Model model) { model.addAttribute("orders", service.recent()); return "orders/list"; }
}`,
    },
    {
      title: 'An interceptor',
      level: 'advanced',
      language: 'java',
      code: `class TimingInterceptor implements HandlerInterceptor {
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
        req.setAttribute("start", System.nanoTime()); return true;
    }
}`,
    },
  ],
  examples: [
    {
      title: 'A small REST controller',
      level: 'beginner',
      language: 'java',
      filename: 'ProductController.java',
      code: `import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.net.URI;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

record Product(long id, String name, int priceCents) { }
record NewProduct(String name, int priceCents) { }

@RestController
@RequestMapping("/api/v1/products")
class ProductController {
    private final Map<Long, Product> store = new ConcurrentHashMap<>();
    private final AtomicLong ids = new AtomicLong();

    @GetMapping("/{id}")
    ResponseEntity<Product> get(@PathVariable long id) {
        return Optional.ofNullable(store.get(id)).map(ResponseEntity::ok)
                       .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    ResponseEntity<Product> create(@RequestBody NewProduct body) {
        Product p = new Product(ids.incrementAndGet(), body.name(), body.priceCents());
        store.put(p.id(), p);
        return ResponseEntity.created(URI.create("/api/v1/products/" + p.id())).body(p);
    }
}`,
      output: `POST /api/v1/products {"name":"Pen","priceCents":250}
201 Created  Location: /api/v1/products/1  {"id":1,"name":"Pen","priceCents":250}
GET /api/v1/products/1  -> 200 {"id":1,"name":"Pen","priceCents":250}
GET /api/v1/products/9  -> 404`,
      steps: [
        '`@RequestBody` uses Jackson to turn the JSON into a `NewProduct` record.',
        '`ResponseEntity` controls status and headers; `created` sets `201` and `Location`.',
        'The in-memory map keeps the example short; in a real application a service and repository would sit behind the controller.',
      ],
    },
    {
      title: 'Validation and ProblemDetail errors',
      level: 'intermediate',
      language: 'java',
      filename: 'ValidatedController.java',
      code: `import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

record CreateUser(@NotBlank @Size(max = 50) String name, @Email @NotBlank String email) { }

class UserNotFound extends RuntimeException { UserNotFound(long id) { super("User " + id + " not found"); } }

@RestController @RequestMapping("/api/v1/users")
class UserController {
    @PostMapping ResponseEntity<Void> create(@Valid @RequestBody CreateUser body) { return ResponseEntity.status(201).build(); }
    @GetMapping("/{id}") Object get(@PathVariable long id) { throw new UserNotFound(id); }
}

@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(UserNotFound.class)
    ProblemDetail notFound(UserNotFound e) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
        pd.setTitle("Resource not found");
        return pd;
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail invalid(MethodArgumentNotValidException e) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Validation failed");
        pd.setProperty("errors", e.getBindingResult().getFieldErrors().stream()
            .map(f -> f.getField() + ": " + f.getDefaultMessage()).sorted().toList());
        return pd;
    }
}`,
      output: `POST /api/v1/users {"name":"","email":"not-an-email"}
400 {"type":"about:blank","title":"Bad Request","status":400,"detail":"Validation failed","instance":"/api/v1/users","errors":["email: must be a well-formed email address","name: must not be blank"]}
GET /api/v1/users/42
404 {"type":"about:blank","title":"Resource not found","status":404,"detail":"User 42 not found","instance":"/api/v1/users/42"}`,
      steps: [
        '`@Valid` triggers Bean Validation before the method runs; failures raise `MethodArgumentNotValidException`.',
        '`@RestControllerAdvice` handles exceptions from all controllers in one place.',
        '`ProblemDetail` produces the standard `application/problem+json` format, so clients can parse errors consistently.',
      ],
    },
    {
      title: 'Tracing one request through the lifecycle',
      level: 'advanced',
      language: 'java',
      filename: 'LifecycleTrace.java',
      code: `import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.context.annotation.Configuration;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.*;
import java.io.IOException;

@Component
class TraceFilter implements Filter {
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) throws IOException, ServletException {
        System.out.println("1 filter before");
        chain.doFilter(req, res);
        System.out.println("7 filter after");
    }
}

class TraceInterceptor implements HandlerInterceptor {
    public boolean preHandle(HttpServletRequest q, HttpServletResponse r, Object h) {
        System.out.println("2 interceptor preHandle -> " + h); return true; }
    public void postHandle(HttpServletRequest q, HttpServletResponse r, Object h, org.springframework.web.servlet.ModelAndView mv) {
        System.out.println("5 interceptor postHandle"); }
    public void afterCompletion(HttpServletRequest q, HttpServletResponse r, Object h, Exception ex) {
        System.out.println("6 interceptor afterCompletion"); }
}

@Configuration
class WebConfig implements WebMvcConfigurer {
    public void addInterceptors(InterceptorRegistry registry) { registry.addInterceptor(new TraceInterceptor()); }
}

@RestController
class PingController {
    @GetMapping("/ping")
    String ping(@RequestParam(defaultValue = "x") String from) {
        System.out.println("3 argument resolved: from=" + from);
        System.out.println("4 controller runs");
        return "pong";
    }
}
// GET /ping?from=test`,
      output: `1 filter before
2 interceptor preHandle -> PingController#ping(String)
3 argument resolved: from=test
4 controller runs
5 interceptor postHandle
6 interceptor afterCompletion
7 filter after`,
      steps: [
        'The filter wraps the whole servlet processing; the interceptor knows which handler was chosen.',
        'Between steps 2 and 3, the handler adapter resolves arguments; after step 4, a message converter writes "pong" to the body.',
        'For `@RestController` methods, the body is written before `postHandle`, so changing headers there is too late; use `ResponseBodyAdvice` instead.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Controller class Api { @GetMapping("/x") Dto x() { ... } }', note: 'Without `@ResponseBody`, Spring looks for a view named after the path. Use `@RestController`.' },
    { code: '@PostMapping void create(@RequestBody User user)', note: 'Binding straight to the entity allows mass assignment (for example `role`). Use a request DTO.' },
  ],
  realWorld: [
    'A REST API for orders with validation, consistent error responses and a separate server-rendered admin page in the same application.',
  ],
  mistakes: [
    { mistake: 'Putting business logic and transactions in controllers.', fix: 'Controllers translate HTTP; services hold rules and transactions.' },
    { mistake: 'Returning stack traces to clients.', fix: 'Map exceptions to `ProblemDetail` and log details on the server.' },
    { mistake: 'Forgetting `@Valid` on `@RequestBody`.', fix: 'Constraints on the DTO are ignored without it.' },
  ],
  bestPractices: [
    'Keep controllers thin: map HTTP to a service call and back, no business logic.',
    'Validate request DTOs with Bean Validation and return `ProblemDetail` for errors.',
    'Use interceptors for MVC-specific concerns (handler-aware), filters for everything before Spring (security, compression, request ids).',
  ],
  interview: [
    { level: 'beginner', question: 'What does the `DispatcherServlet` do?', answer: 'It is the front controller of Spring MVC: it receives every request, asks handler mappings for the matching handler, invokes it through a handler adapter with interceptors, handles exceptions through resolvers and renders a view or writes the response body.' },
    { level: 'beginner', question: 'What is the difference between `@Controller` and `@RestController`?', answer: '`@Controller` methods return view names or `ModelAndView` for server-side templates. `@RestController` adds `@ResponseBody`, so return values are serialised directly into the response body by message converters.' },
    { level: 'intermediate', question: 'How does Spring MVC choose the controller method for a request?', answer: '`RequestMappingHandlerMapping` matches the path pattern, HTTP method, parameters, headers, `Content-Type` against `consumes` and `Accept` against `produces`, and picks the most specific mapping.' },
    { level: 'intermediate', question: 'What is the difference between a servlet filter and a `HandlerInterceptor`?', answer: 'A filter runs in the servlet container around the whole request, before Spring MVC, and knows nothing about handlers. An interceptor runs inside the `DispatcherServlet`, knows the chosen handler and has pre-, post- and after-completion hooks.' },
    { level: 'advanced', question: 'How does `@RestControllerAdvice` improve error handling?', answer: 'It centralises `@ExceptionHandler` methods for all controllers, so every exception type is mapped once to a consistent status and body, such as `ProblemDetail`, instead of try-catch blocks in each controller.' },
    { level: 'scenario', question: 'A client sends JSON but the endpoint answers 415 Unsupported Media Type. What do you check?', answer: 'The request\'s `Content-Type` header, the `consumes` attribute of the mapping, whether a message converter for that type (Jackson) is on the classpath, and whether the body type can be deserialised.' },
    { level: 'production', question: 'An API returns 200 with an HTML login page instead of 401 for expired sessions. Where in the request lifecycle is the problem and how do you fix it?', answer: 'In the security filter chain before MVC: the form-login entry point redirects to a page. For API paths, configure an authentication entry point that returns 401 with `ProblemDetail`, or use a separate stateless filter chain for `/api/**`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'CRUD controller', task: 'Build a REST controller for tasks with GET, POST, PUT and DELETE and correct status codes.', expected: 'POST returns 201 with Location; unknown ids return 404.' },
    { level: 'intermediate', title: 'Error contract', task: 'Add validation and a `@RestControllerAdvice` that returns `ProblemDetail` for validation, not found and conflict errors.', expected: 'All errors share one JSON shape.' },
    { level: 'advanced', title: 'Request id', task: 'Add a filter that sets an `X-Request-Id` header and puts it into the logging context.', expected: 'Every log line of a request contains the same id.' },
  ],
  quiz: [
    { question: 'Which component finds the controller method for a request?', options: ['ViewResolver', 'HandlerMapping', 'MessageConverter'], answer: 1, explanation: 'The HandlerMapping matches the request to a handler.' },
    { question: 'What does `@RestController` add to `@Controller`?', options: ['Security', 'Transactions', '@ResponseBody on every method'], answer: 2, explanation: 'Return values become the response body.' },
    { question: 'Where should a request-id header be added for every request, including errors from security?', options: ['A servlet filter', 'A controller', 'A ViewResolver'], answer: 0, explanation: 'Filters run before and around everything else.' },
  ],
  diagrams: [],
};
