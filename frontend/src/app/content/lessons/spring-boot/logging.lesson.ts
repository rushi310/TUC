import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'logging',
  title: 'Logging',
  level: 'advanced',
  minutes: 14,
  summary: 'Logging in Spring Boot with SLF4J and Logback: log levels and their configuration, parameterised messages, structured JSON logs (Boot 3.4+), correlation ids with MDC, and keeping secrets and personal data out of logs.',

  definition: [
    'Spring Boot logs through the SLF4J API, backed by Logback by default; levels are configured per logger in `application.yml`, and since Boot 3.4 console and file output can be structured JSON.',
  ],
  why: [
    'Logs are how you investigate production problems; good logs answer what happened to which request, and bad logs either say nothing or leak passwords and tokens.',
  ],
  internals: [
    'Levels from most to least verbose: TRACE, DEBUG, INFO, WARN, ERROR. The root default is INFO.',
    '`logging.level.<package>=DEBUG` changes a logger; Actuator\'s `/actuator/loggers` can change levels at runtime.',
    '`logging.structured.format.console=ecs` (or `logstash`, `gelf`) outputs one JSON object per line, ready for log platforms.',
    'MDC (Mapped Diagnostic Context) holds per-thread key-value pairs such as `traceId` that appear in every log line of the request; Micrometer Tracing fills `traceId`/`spanId` automatically.',
  ],
  syntax: [
    {
      title: 'Declaring a logger',
      level: 'beginner',
      language: 'java',
      code: `private static final Logger log = LoggerFactory.getLogger(OrderService.class);`,
    },
  ],
  examples: [
    {
      title: 'Levels and parameterised messages',
      level: 'beginner',
      language: 'java',
      filename: 'OrderService.java',
      code: `import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    void place(String orderRef, int items) {
        log.debug("Validating order {} with {} items", orderRef, items);
        log.info("Order {} placed with {} items", orderRef, items);
        if (items > 50) log.warn("Order {} is unusually large: {} items", orderRef, items);
    }
}
// application.yml
// logging:
//   level:
//     root: INFO
//     com.example.orders: DEBUG
// place("A-17", 60)`,
      output: `DEBUG 4211 --- [nio-8080-exec-1] c.example.orders.OrderService : Validating order A-17 with 60 items
INFO  4211 --- [nio-8080-exec-1] c.example.orders.OrderService : Order A-17 placed with 60 items
WARN  4211 --- [nio-8080-exec-1] c.example.orders.OrderService : Order A-17 is unusually large: 60 items`,
      steps: [
        'The DEBUG line appears only because the package level is DEBUG; with the default INFO it is skipped cheaply.',
        '`{}` placeholders avoid building strings for disabled levels.',
        'Pass an exception as the last argument (`log.error("Payment failed for {}", ref, ex)`) to get its stack trace.',
      ],
    },
    {
      title: 'Correlation ids with MDC',
      level: 'intermediate',
      language: 'java',
      filename: 'CorrelationIdFilter.java',
      code: `import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class CorrelationIdFilter extends OncePerRequestFilter {
    private static final Pattern SAFE = Pattern.compile("[A-Za-z0-9-]{8,64}");

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String incoming = req.getHeader("X-Correlation-Id");
        String id = incoming != null && SAFE.matcher(incoming).matches() ? incoming : UUID.randomUUID().toString();
        MDC.put("correlationId", id);
        res.setHeader("X-Correlation-Id", id);
        try { chain.doFilter(req, res); }
        finally { MDC.remove("correlationId"); }
    }
}
// logging.pattern.level: "%5p [%X{correlationId:-}]"`,
      output: `INFO [3f2a9c1e-77b0-4c55-a0de-1d2f5e8a9b10] ... OrderController : POST /api/v1/orders
INFO [3f2a9c1e-77b0-4c55-a0de-1d2f5e8a9b10] ... OrderService    : Order A-17 placed with 2 items
Response header: X-Correlation-Id: 3f2a9c1e-77b0-4c55-a0de-1d2f5e8a9b10`,
      steps: [
        'Every log line of the request carries the same id, and the client can quote it in a support ticket.',
        'The incoming header is validated, so a client cannot inject newlines or huge strings into logs.',
        '`finally` clears the MDC because servlet threads are reused; with Micrometer Tracing you get `traceId` without writing this filter.',
      ],
    },
    {
      title: 'Structured JSON logs and redaction',
      level: 'advanced',
      language: 'java',
      filename: 'LoginAudit.java',
      code: `// application-prod.yml (Spring Boot 3.4+)
// logging:
//   structured:
//     format:
//       console: ecs

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

class LoginAudit {
    private static final Logger log = LoggerFactory.getLogger(LoginAudit.class);

    void failed(String email, String ip) {
        log.atWarn()
           .addKeyValue("event", "login_failed")
           .addKeyValue("user", mask(email))
           .addKeyValue("ip", ip)
           .log("Login failed");
    }

    static String mask(String email) {
        int at = email.indexOf('@');
        return at <= 1 ? "***" : email.charAt(0) + "***" + email.substring(at);
    }
}
// failed("asha@example.test", "203.0.113.7")`,
      output: `{"@timestamp":"2026-03-14T10:02:11.481Z","log.level":"WARN","message":"Login failed","event":"login_failed","user":"a***@example.test","ip":"203.0.113.7","log.logger":"LoginAudit","service.name":"students-api",...}`,
      steps: [
        'Each line is one JSON object that a log platform can index and filter by `event` or `user`.',
        'SLF4J 2\'s fluent API adds key-value pairs that structured formats turn into fields.',
        'The email is masked and the password is never passed to the logger at all.',
      ],
    },
  ],
  lineByLine: [
    { code: 'log.info("Login " + email + " password=" + password)', note: 'Leaks a secret and builds strings eagerly.' },
    { code: 'catch (Exception e) { log.error(e.getMessage()); }', note: 'Loses the stack trace; pass `e` as the last argument.' },
  ],
  realWorld: [
    'A support engineer searches one `traceId` and sees every log line of a failed checkout across three services.',
  ],
  mistakes: [
    { mistake: 'Logging every request body at INFO.', fix: 'Floods storage and leaks personal data.' },
    { mistake: 'Logging the same exception at every layer.', fix: 'One error appears five times; log where it is handled.' },
  ],
  bestPractices: [
    'Use parameterised messages: `log.info("Order {} placed", id)`.',
    'Log events with context (ids, outcome, duration), not variable dumps.',
    'Never log passwords, tokens, full card numbers or unnecessary personal data.',
  ],
  interview: [
    { level: 'beginner', question: 'What are SLF4J and Logback in Spring Boot?', answer: 'SLF4J is the logging API your code calls; Logback is the default implementation Spring Boot configures, which formats and writes the events. You can swap the backend without changing code.' },
    { level: 'beginner', question: 'How do you change log levels in Spring Boot?', answer: 'With `logging.level.<logger>=LEVEL` in configuration or environment variables, and at runtime through the Actuator `loggers` endpoint if it is exposed and secured.' },
    { level: 'intermediate', question: 'Why use `{}` placeholders instead of string concatenation?', answer: 'The message is only formatted if the level is enabled, avoiding wasted work, and the arguments stay separate so structured logging can keep them as data.' },
    { level: 'intermediate', question: 'What is MDC and what is it used for?', answer: 'Mapped Diagnostic Context is a per-thread map whose values are added to every log event, used for correlation ids, user ids or tenant ids so all lines of one request can be found together.' },
    { level: 'advanced', question: 'Why do structured logs matter in production?', answer: 'JSON logs with consistent fields can be searched, filtered and aggregated reliably by log platforms, while free text needs fragile parsing.' },
    { level: 'scenario', question: 'A security review finds JWTs in your application logs. What do you do?', answer: 'Remove the logging statement, check request or header logging filters, rotate or wait out affected tokens, purge or restrict access to the stored logs, and add redaction and tests so tokens cannot be logged again.' },
    { level: 'production', question: 'Production disk filled up because of logs during an outage. How do you prevent this?', answer: 'Log to stdout for the platform to collect, use sensible levels, rate-limit or sample repetitive errors, avoid logging bodies, and configure rotation and retention where files are used.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Levels', task: 'Configure DEBUG for one package in dev and INFO in prod.', expected: 'Debug lines appear only in dev.' },
    { level: 'intermediate', title: 'Correlation', task: 'Add a correlation id filter and include the id in every line.', expected: 'One id finds a whole request.' },
    { level: 'advanced', title: 'JSON', task: 'Enable ECS structured logging and log a masked login failure.', expected: 'Fields are searchable in the output.' },
  ],
  quiz: [
    { question: 'What is the default root level in Spring Boot?', options: ['DEBUG', 'INFO', 'WARN'], answer: 1, explanation: 'Spring Boot logs at INFO level by default, so DEBUG and TRACE messages are hidden.' },
    { question: 'Why clear the MDC in finally?', options: ['Threads are reused', 'It saves memory only', 'Logback requires it'], answer: 0, explanation: 'Values would leak into the next request.' },
    { question: 'How do you get a stack trace in the log?', options: ['Log e.getMessage()', 'Call printStackTrace', 'Pass the exception as the last argument'], answer: 2, explanation: 'SLF4J prints the throwable.' },
  ],
  diagrams: [],
};
