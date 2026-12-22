import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'exception-handling',
  title: 'Exception Handling',
  level: 'intermediate',
  minutes: 16,
  summary: 'Consistent error handling in Spring Boot APIs: a hierarchy of domain exceptions, a global `@RestControllerAdvice`, RFC 9457 `ProblemDetail` responses with error codes, and logging without leaking internals.',

  definition: [
    'Global exception handling maps exceptions thrown anywhere below the controller to HTTP responses in one place, producing the same structure for every error.',
  ],
  why: [
    'Clients need predictable error bodies with machine-readable codes; operators need logs with details; attackers must get neither stack traces nor SQL messages.',
  ],
  internals: [
    '`@RestControllerAdvice` classes contain `@ExceptionHandler` methods; the most specific exception type wins.',
    'Extending `ResponseEntityExceptionHandler` reuses Spring\'s handling of its own exceptions (validation, missing parameters, wrong media type) as `ProblemDetail`.',
    '`ErrorResponseException` and exceptions implementing `ErrorResponse` carry their own status and problem detail.',
    'Content type `application/problem+json` signals the RFC 9457 format.',
  ],
  syntax: [
    {
      title: 'A domain exception with a code',
      level: 'beginner',
      language: 'java',
      code: `class NotFound extends RuntimeException {
    final String code; NotFound(String code, String msg) { super(msg); this.code = code; }
}`,
    },
  ],
  examples: [
    {
      title: 'A global handler',
      level: 'beginner',
      language: 'java',
      filename: 'ApiExceptionHandler.java',
      code: `import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.net.URI;

class ResourceNotFound extends RuntimeException {
    ResourceNotFound(String type, Object id) { super(type + " " + id + " was not found"); }
}
class BusinessConflict extends RuntimeException {
    final String code;
    BusinessConflict(String code, String message) { super(message); this.code = code; }
}

@RestControllerAdvice
class ApiExceptionHandler {
    @ExceptionHandler(ResourceNotFound.class)
    ProblemDetail notFound(ResourceNotFound e) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, e.getMessage());
        pd.setType(URI.create("https://docs.example.test/errors/not-found"));
        pd.setProperty("code", "NOT_FOUND");
        return pd;
    }

    @ExceptionHandler(BusinessConflict.class)
    ProblemDetail conflict(BusinessConflict e) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, e.getMessage());
        pd.setProperty("code", e.code);
        return pd;
    }
}`,
      output: `GET /api/v1/orders/99
404 Content-Type: application/problem+json
{"type":"https://docs.example.test/errors/not-found","title":"Not Found","status":404,"detail":"Order 99 was not found","instance":"/api/v1/orders/99","code":"NOT_FOUND"}`,
      steps: [
        'Services throw domain exceptions without knowing about HTTP; the advice translates them.',
        '`type` links to documentation; `code` gives clients a stable value to switch on.',
        '`instance` is filled with the request path by Spring.',
      ],
    },
    {
      title: 'Reusing Spring\'s handling and adding field errors',
      level: 'intermediate',
      language: 'java',
      filename: 'GlobalErrors.java',
      code: `import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import java.util.Map;
import java.util.stream.Collectors;

@RestControllerAdvice
class GlobalErrors extends ResponseEntityExceptionHandler {
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        ProblemDetail pd = ex.getBody();
        pd.setStatus(HttpStatus.UNPROCESSABLE_ENTITY);
        pd.setProperty("code", "VALIDATION_FAILED");
        Map<String, String> fields = ex.getBindingResult().getFieldErrors().stream()
            .collect(Collectors.toMap(f -> f.getField(), f -> String.valueOf(f.getDefaultMessage()), (a, b) -> a));
        pd.setProperty("fields", fields);
        return ResponseEntity.unprocessableEntity().body(pd);
    }
}`,
      output: `POST /api/v1/products {"name":"","price":-1}
422 {"type":"about:blank","title":"Bad Request","status":422,"detail":"Invalid request content.","instance":"/api/v1/products","code":"VALIDATION_FAILED","fields":{"name":"must not be blank","price":"must be greater than or equal to 0"}}`,
      steps: [
        '`ResponseEntityExceptionHandler` already turns missing parameters, 405, 415 and others into `ProblemDetail`; only the validation case is customised.',
        'Field errors become a map clients can attach to form inputs.',
        'Whether invalid input is 400 or 422 is an API convention; choose one and keep it consistent. The title still reflects the original problem detail.',
      ],
    },
    {
      title: 'A safe fallback for unexpected errors',
      level: 'advanced',
      language: 'java',
      filename: 'FallbackHandler.java',
      code: `import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestControllerAdvice
@Order(Ordered.LOWEST_PRECEDENCE)
class FallbackHandler {
    private static final Logger log = LoggerFactory.getLogger(FallbackHandler.class);

    @ExceptionHandler(Exception.class)
    ProblemDetail unexpected(Exception e) {
        String requestId = MDC.get("requestId");
        log.error("Unhandled error requestId={}", requestId, e);
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR,
            "An unexpected error occurred. Quote the request id when contacting support.");
        pd.setProperty("code", "INTERNAL_ERROR");
        pd.setProperty("requestId", requestId);
        return pd;
    }
}
// a repository throws DataAccessResourceFailureException: "Connection to db-prod-3:5432 refused"`,
      output: `Client: 500 {"title":"Internal Server Error","status":500,"detail":"An unexpected error occurred. Quote the request id when contacting support.","code":"INTERNAL_ERROR","requestId":"7c9e..."}
Log:    ERROR Unhandled error requestId=7c9e... org.springframework.dao.DataAccessResourceFailureException: Connection to db-prod-3:5432 refused ...`,
      steps: [
        'The host name and stack trace go only to the log; the client gets a generic message.',
        'The request id links the response to the log entry.',
        '`@Order(LOWEST_PRECEDENCE)` keeps this catch-all behind more specific advices.',
      ],
    },
  ],
  lineByLine: [
    { code: 'catch (Exception e) { return ResponseEntity.status(500).body(e.getMessage()); }', note: 'Leaks internal messages and is repeated in every controller.' },
    { code: '@ExceptionHandler(Exception.class) returning 400', note: 'Server bugs reported as client errors hide real problems.' },
  ],
  realWorld: [
    'An e-commerce API returns `404` with code `ORDER_NOT_FOUND`, `409` with `STOCK_CONFLICT` and `422` with field errors, and logs unexpected errors with the request id but returns only a generic message.',
  ],
  mistakes: [
    { mistake: 'Throwing `ResponseStatusException` from deep in services.', fix: 'Ties services to HTTP; use domain exceptions.' },
    { mistake: 'Logging the same exception at every layer.', fix: 'Log once, where it is handled.' },
  ],
  bestPractices: [
    'Define a small set of domain exceptions with stable error codes.',
    'Log 4xx at debug or info, 5xx at error with stack trace; return details only for 4xx.',
    'Include a correlation id in error responses so support can find the log entry.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the purpose of `@RestControllerAdvice`?', answer: 'It provides global `@ExceptionHandler`, `@InitBinder` and `@ModelAttribute` methods for all controllers, typically used to map exceptions to consistent HTTP error responses in one place.' },
    { level: 'beginner', question: 'What is RFC 9457 Problem Details?', answer: 'A standard JSON format for HTTP API errors with `type`, `title`, `status`, `detail` and `instance` plus extension fields, served as `application/problem+json`; Spring supports it with `ProblemDetail`.' },
    { level: 'intermediate', question: 'Why extend `ResponseEntityExceptionHandler`?', answer: 'It already handles Spring MVC\'s built-in exceptions, such as validation errors, missing parameters, unsupported media types and method not allowed, as `ProblemDetail`, so you only override what you want to customise.' },
    { level: 'intermediate', question: 'How should services signal errors without depending on HTTP?', answer: 'With domain exceptions such as `ResourceNotFound` or `InsufficientStock` carrying codes; the web layer maps them to status codes.' },
    { level: 'advanced', question: 'What should and should not appear in an error response?', answer: 'A stable code, a human-readable message for client errors, field errors and a correlation id. Not stack traces, SQL, class names, host names or internal exception messages for server errors.' },
    { level: 'scenario', question: 'Clients of your API parse the `detail` message text to decide what to do, and a wording change broke them. How do you prevent this?', answer: 'Provide a stable machine-readable `code` or `type` URI, document the codes, tell clients to use them and treat `detail` as human text that may change.' },
    { level: 'production', question: 'A production incident shows thousands of 500 errors that were actually invalid client input. What went wrong and how do you fix it?', answer: 'Client errors such as malformed JSON or bad parameters fell into a catch-all handler returning 500. Map Spring\'s exceptions to 4xx via `ResponseEntityExceptionHandler`, add specific handlers, and alert only on real 5xx.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Error catalogue', task: 'Define three domain exceptions with codes and a global handler.', expected: 'Each returns problem+json with its code.' },
    { level: 'intermediate', title: 'Validation errors', task: 'Return a field-to-message map for validation failures.', expected: 'The Angular form can show messages per field.' },
    { level: 'advanced', title: 'Safe 500', task: 'Add a fallback handler with a request id and verify no internals leak.', expected: 'A forced database error returns a generic body.' },
  ],
  quiz: [
    { question: 'Which content type marks RFC 9457 errors?', options: ['application/json', 'application/problem+json', 'text/error'], answer: 1, explanation: 'Problem details have their own media type.' },
    { question: 'Which handler is chosen when several match?', options: ['The first declared', 'The most specific exception type', 'Random'], answer: 1, explanation: 'Spring picks the closest match in the hierarchy.' },
    { question: 'What should a 500 response contain?', options: ['The stack trace', 'The SQL', 'A generic message and a request id'], answer: 2, explanation: 'Details stay in the logs.' },
  ],
  diagrams: [],
};
