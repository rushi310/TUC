import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'request-lifecycle',
  title: 'Spring Boot Request Lifecycle',
  level: 'advanced',
  minutes: 16,
  summary: 'What Spring Boot sets up around Spring MVC for every request: registered filters and their order, the dispatcher, argument resolution and message converters with content negotiation, and Boot\'s error handling through `/error`.',

  definition: [
    'The request lifecycle in a Boot web application is the path from Tomcat through the filter chain, the `DispatcherServlet`, handler invocation and response writing, including the fallback error page.',
  ],
  why: [
    'Knowing which component runs where lets you put cross-cutting code in the right place and explains surprising responses such as 415, 406 or the default JSON error.',
  ],
  internals: [
    'Boot registers filters as beans in order: for example character encoding, form content, request context and the Spring Security `DelegatingFilterProxy`; custom filters are ordered with `@Order` or a `FilterRegistrationBean`.',
    '`HttpMessageConverter`s (Jackson for JSON, String, byte array, resources) read `@RequestBody` by `Content-Type` and write return values by `Accept`.',
    'Uncaught exceptions not handled by `@ExceptionHandler` are forwarded to `/error`, where `BasicErrorController` renders JSON or the whitelabel HTML page.',
    '`server.error.include-stacktrace`, `include-message` and `include-binding-errors` control what the default error response reveals.',
  ],
  syntax: [
    {
      title: 'Filter registration',
      level: 'intermediate',
      language: 'java',
      code: `@Bean FilterRegistrationBean<RequestIdFilter> requestId() {
    var reg = new FilterRegistrationBean<>(new RequestIdFilter());
    reg.setOrder(Ordered.HIGHEST_PRECEDENCE); reg.addUrlPatterns("/api/*"); return reg;
}`,
    },
  ],
  examples: [
    {
      title: 'A request id filter',
      level: 'beginner',
      language: 'java',
      filename: 'RequestIdFilter.java',
      code: `import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.UUID;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class RequestIdFilter extends OncePerRequestFilter {
    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String id = UUID.randomUUID().toString();
        MDC.put("requestId", id);
        res.setHeader("X-Request-Id", id);
        try { chain.doFilter(req, res); }
        finally { MDC.remove("requestId"); }
    }
}`,
      output: `$ curl -i localhost:8080/api/v1/tasks
HTTP/1.1 200
X-Request-Id: 9b2f6c1e-3d0a-4c55-8f1e-0d6a2b7e4c11`,
      steps: [
        '`OncePerRequestFilter` avoids running twice when a request is forwarded, for example to `/error`.',
        'Running first means even security failures carry the id.',
        'The MDC entry lets log patterns include the id (`%X{requestId}`); it is removed in `finally` because threads are reused. The UUID differs on every request.',
      ],
    },
    {
      title: 'Content negotiation errors',
      level: 'intermediate',
      language: 'text',
      filename: 'terminal',
      code: `$ curl -i -X POST localhost:8080/api/v1/tasks -H "Content-Type: text/plain" -d 'title=x'
$ curl -i localhost:8080/api/v1/tasks/1 -H "Accept: application/xml"
$ curl -i -X POST localhost:8080/api/v1/tasks -H "Content-Type: application/json" -d '{"title":'`,
      output: `HTTP/1.1 415  (no converter reads text/plain into TaskRequest)
HTTP/1.1 406  (no converter writes TaskDto as XML; jackson-dataformat-xml not on classpath)
HTTP/1.1 400  (HttpMessageNotReadableException: malformed JSON)`,
      steps: [
        '415 Unsupported Media Type: the request body\'s `Content-Type` cannot be read.',
        '406 Not Acceptable: the response cannot be produced in any type the client accepts.',
        '400: the type is right but the content cannot be parsed. Each status points to a different stage.',
      ],
    },
    {
      title: 'Boot\'s error handling and what it reveals',
      level: 'advanced',
      language: 'yaml',
      filename: 'application.yml',
      code: `spring:
  mvc:
    problemdetails:
      enabled: true
server:
  error:
    include-stacktrace: never
    include-message: never
    whitelabel:
      enabled: false`,
      output: `GET /api/v1/tasks/abc
400 {"type":"about:blank","title":"Bad Request","status":400,"detail":"Failed to convert 'id' with value: 'abc'","instance":"/api/v1/tasks/abc"}
GET /api/v1/crash  (handler throws IllegalStateException)
500 {"timestamp":"2026-03-14T10:00:00.000+00:00","status":500,"error":"Internal Server Error","path":"/api/v1/crash"}`,
      steps: [
        'With problem details enabled, Spring MVC\'s own exceptions become RFC 9457 responses.',
        'Unhandled exceptions reach `/error`; with message and stack trace excluded, nothing internal leaks.',
        'Handle your own exceptions with `@RestControllerAdvice` so that clients never depend on the fallback format. The timestamp shows the request time.',
      ],
    },
  ],
  lineByLine: [
    { code: 'server.error.include-stacktrace=always', note: 'Leaks internals to attackers. Use never in every shared environment.' },
    { code: 'A filter that reads request.getInputStream() to log bodies', note: 'The controller then gets an empty body. Wrap with ContentCachingRequestWrapper or avoid body logging.' },
  ],
  realWorld: [
    'A support engineer traces why a client gets 415: the client sent `text/plain` to an endpoint that only reads JSON, so no converter matched.',
  ],
  mistakes: [
    { mistake: 'Putting authentication checks in a `HandlerInterceptor` after Spring Security.', fix: 'Security belongs in the security filter chain.' },
    { mistake: 'Forgetting `/error` in security rules.', fix: 'Errors forwarded to `/error` become 401 and hide the real status.' },
  ],
  bestPractices: [
    'Register custom filters with explicit order relative to the security filter.',
    'Turn on `spring.mvc.problemdetails.enabled=true` for standard error bodies.',
    'Never include stack traces or exception messages in production error responses.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Spring Boot register servlet filters?', answer: 'Any `Filter` bean is registered automatically for all URLs; `FilterRegistrationBean` gives control over URL patterns, order and dispatcher types, and `@Order` sets the position relative to other filters such as Spring Security.' },
    { level: 'beginner', question: 'What role do `HttpMessageConverter`s play?', answer: 'They convert request bodies into Java objects based on `Content-Type` and return values into response bodies based on the negotiated media type; Boot configures Jackson, String, byte array and resource converters by default.' },
    { level: 'intermediate', question: 'What is the difference between 400, 406 and 415 in a Spring Boot API?', answer: '415 means no converter can read the request\'s content type, 406 means no converter can produce any media type the client accepts, and 400 means the request could be read but its content or parameters were invalid.' },
    { level: 'intermediate', question: 'What happens to an exception that no `@ExceptionHandler` handles?', answer: 'The servlet container forwards to `/error`, where Boot\'s `BasicErrorController` returns a JSON error body or an HTML whitelabel page depending on the `Accept` header, with details controlled by `server.error.*`.' },
    { level: 'advanced', question: 'Why use `OncePerRequestFilter`?', answer: 'A request can pass through the filter chain more than once, for example when forwarded to `/error` or dispatched asynchronously; `OncePerRequestFilter` guarantees the logic runs once per request.' },
    { level: 'scenario', question: 'An API returns 401 for every server error once Spring Security is added. Why?', answer: 'The error forward to `/error` goes through the security chain and is not permitted, so the real 500 or 400 is replaced by 401. Permit `/error` or handle exceptions with `@RestControllerAdvice` before they are forwarded.' },
    { level: 'production', question: 'How do you trace one slow request across filter, controller, service and database in production?', answer: 'Assign a correlation id in the first filter, put it in the MDC and response header, include it in structured logs, and use Micrometer tracing with an observability backend to get spans for each stage, including JDBC.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Request id', task: 'Add a request id filter and include the id in every log line.', expected: 'Logs of one request share the id.' },
    { level: 'intermediate', title: 'Error matrix', task: 'Trigger 400, 406 and 415 with curl and explain each.', expected: 'Each status is explained by stage.' },
    { level: 'advanced', title: 'Safe errors', task: 'Configure error responses so no exception message or stack trace is returned.', expected: 'A forced exception shows only generic information.' },
  ],
  quiz: [
    { question: 'Which status means no converter can read the request body type?', options: ['406', '415', '400'], answer: 1, explanation: '415 Unsupported Media Type.' },
    { question: 'Where do unhandled exceptions end up in Boot?', options: ['The /error endpoint', 'The browser console', 'A log file only'], answer: 0, explanation: 'BasicErrorController handles them.' },
    { question: 'Why remove MDC values in a finally block?', options: ['Threads are reused for other requests', 'MDC is slow', 'It is required by Tomcat'], answer: 0, explanation: 'Otherwise ids leak into unrelated requests.' },
  ],
  diagrams: [],
};
