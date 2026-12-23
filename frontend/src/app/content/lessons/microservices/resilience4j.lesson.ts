import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'resilience4j',
  title: 'Resilience4j - Retries, Rate Limiting and Circuit Breakers',
  level: 'advanced',
  minutes: 17,
  summary: 'Keep a service responsive when its dependencies fail using Resilience4j: retries with exponential backoff, circuit breaker states and thresholds, rate limiters, bulkheads, time limiters, fallbacks and how to order and monitor them in Spring Boot.',

  definition: [
    'Resilience4j is a lightweight fault-tolerance library. Its modules wrap calls with Retry, CircuitBreaker, RateLimiter, Bulkhead and TimeLimiter.',
    'In Spring Boot (`resilience4j-spring-boot3`) you configure instances in YAML and apply them with annotations such as `@CircuitBreaker(name = "catalog", fallbackMethod = "...")`.',
  ],
  why: [
    'Without limits, a slow dependency ties up threads until the caller fails too, and the failure spreads through the system.',
    'Retries absorb short glitches, circuit breakers stop hammering a broken service, and bulkheads keep one dependency from using every thread.',
  ],
  internals: [
    'A circuit breaker is CLOSED while calls pass. When the failure or slow-call rate in a sliding window exceeds the threshold it goes OPEN and rejects calls immediately.',
    'After `wait-duration-in-open-state` it moves to HALF_OPEN and lets a few trial calls through; success closes it, failure opens it again.',
    'Retry repeats a call on configured exceptions with a wait that can grow exponentially; add randomness (jitter) to avoid synchronised retry waves.',
    'With annotations the default aspect order puts Retry outermost, then CircuitBreaker, RateLimiter, TimeLimiter and Bulkhead, so each retry attempt is counted by the circuit breaker.',
  ],
  syntax: [
    {
      title: 'Annotating a call',
      level: 'beginner',
      language: 'java',
      code: `@Retry(name = "catalog")
@CircuitBreaker(name = "catalog", fallbackMethod = "cachedProduct")
public ProductView product(long id) { return catalogClient.product(id); }

private ProductView cachedProduct(long id, Throwable cause) { return cache.get(id); }`,
    },
  ],
  examples: [
    {
      title: 'Configuration for one dependency',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `resilience4j:
  retry:
    instances:
      catalog:
        max-attempts: 3
        wait-duration: 200ms
        enable-exponential-backoff: true
        exponential-backoff-multiplier: 2
        retry-exceptions:
          - java.io.IOException
          - feign.RetryableException
  circuitbreaker:
    instances:
      catalog:
        sliding-window-size: 20
        minimum-number-of-calls: 10
        failure-rate-threshold: 50
        slow-call-duration-threshold: 2s
        wait-duration-in-open-state: 30s
        permitted-number-of-calls-in-half-open-state: 3`,
      steps: [
        'Retries wait 200 ms, then 400 ms, and stop after three attempts in total.',
        'Only I/O and retryable errors are retried; a 404 is not.',
        'The breaker opens when at least half of the last 20 calls failed or were slower than two seconds, once ten calls have been recorded.',
      ],
    },
    {
      title: 'Bulkhead and rate limiter',
      level: 'intermediate',
      language: 'java',
      filename: 'ReportClient.java',
      code: `@Service
public class ReportClient {
  private final RestClient reports;

  public ReportClient(RestClient reports) { this.reports = reports; }

  @Bulkhead(name = "reports")          // at most N concurrent calls
  @RateLimiter(name = "reports")       // at most M calls per period
  public byte[] render(long id) {
    return reports.get().uri("/reports/{id}.pdf", id).retrieve().body(byte[].class);
  }
}

// resilience4j.bulkhead.instances.reports.max-concurrent-calls: 5
// resilience4j.ratelimiter.instances.reports.limit-for-period: 20
// resilience4j.ratelimiter.instances.reports.limit-refresh-period: 1s
// resilience4j.ratelimiter.instances.reports.timeout-duration: 0`,
      steps: [
        'The bulkhead caps concurrent report renders at five, so slow reports cannot use every request thread.',
        'The rate limiter allows 20 calls per second to the report service, respecting its capacity.',
        'With a zero timeout, extra calls fail immediately with `BulkheadFullException` or `RequestNotPermitted` instead of waiting.',
      ],
    },
    {
      title: 'Circuit breaker state machine',
      level: 'advanced',
      language: 'java',
      filename: 'Breaker.java',
      runnable: true,
      code: `import java.util.*;

public class Breaker {
  enum State { CLOSED, OPEN, HALF_OPEN }

  private State state = State.CLOSED;
  private final Deque<Boolean> window = new ArrayDeque<>();
  private long openedAt;

  String call(boolean succeeds, long now) {
    if (state == State.OPEN) {
      if (now - openedAt < 30) return "rejected (OPEN)";
      state = State.HALF_OPEN;
    }
    if (state == State.HALF_OPEN) {
      if (succeeds) { state = State.CLOSED; window.clear(); return "ok -> CLOSED"; }
      state = State.OPEN; openedAt = now; return "fail -> OPEN";
    }
    window.addLast(succeeds);
    if (window.size() > 4) window.removeFirst();
    long failures = window.stream().filter(ok -> !ok).count();
    if (window.size() == 4 && failures * 100 / 4 >= 50) {
      state = State.OPEN; openedAt = now;
      return (succeeds ? "ok" : "fail") + " -> OPEN";
    }
    return succeeds ? "ok" : "fail";
  }

  public static void main(String[] args) {
    Breaker b = new Breaker();
    boolean[] results = {true, false, true, false};
    for (int i = 0; i < results.length; i++) System.out.println("t=" + i + " " + b.call(results[i], i));
    System.out.println("t=10 " + b.call(true, 10));
    System.out.println("t=40 " + b.call(true, 40));
    System.out.println("t=41 " + b.call(true, 41));
  }
}`,
      output: `t=0 ok
t=1 fail
t=2 ok
t=3 fail -> OPEN
t=10 rejected (OPEN)
t=40 ok -> CLOSED
t=41 ok`,
      steps: [
        'The window holds the last four calls; at t=3 half of them failed, which meets the 50% threshold.',
        'While OPEN, calls are rejected without touching the dependency, which gives it time to recover.',
        'After 30 seconds the breaker lets a trial call through in HALF_OPEN; it succeeds, so the breaker closes.',
      ],
    },
  ],
  lineByLine: [
    { code: '@CircuitBreaker(name = "catalog", fallbackMethod = "cachedProduct")', note: 'Use the `catalog` breaker and call the fallback when the call fails or is rejected.' },
    { code: 'failure-rate-threshold: 50', note: 'Open when half of the recorded calls in the window failed.' },
    { code: 'wait-duration-in-open-state: 30s', note: 'How long to reject calls before trying again.' },
  ],
  realWorld: [
    'Showing cached recommendations when the recommendation service is down instead of failing the product page.',
    'Protecting a payment provider integration with a rate limiter that matches the provider’s quota.',
  ],
  mistakes: [
    { mistake: 'Retrying every exception, including 400 and 404.', fix: 'Retry only transient failures such as timeouts, connection errors, 429 and 503.' },
    { mistake: 'Retries in several layers, for example Feign, Resilience4j and the gateway.', fix: 'Retry in one layer; nested retries multiply into request storms.' },
    { mistake: 'A fallback that silently returns wrong data, such as a zero price.', fix: 'Fallbacks must be safe: cached data marked as stale, a clear error, or a degraded feature.' },
  ],
  bestPractices: [
    'Always pair resilience patterns with timeouts.',
    'Use exponential backoff with jitter and a small maximum number of attempts.',
    'Export breaker states and retry counts through Actuator and Micrometer and alert on OPEN breakers.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the three states of a circuit breaker?', answer: 'CLOSED, where calls pass; OPEN, where calls are rejected immediately; and HALF_OPEN, where a few trial calls decide whether to close or open again.' },
    { level: 'beginner', question: 'Why do retries use exponential backoff?', answer: 'Waiting longer after each failure gives the dependency time to recover and avoids hammering it with immediate repeated requests.' },
    { level: 'intermediate', question: 'What is the difference between a rate limiter and a bulkhead?', answer: 'A rate limiter caps calls per time period. A bulkhead caps the number of calls running concurrently, isolating resources such as threads for one dependency.' },
    { level: 'intermediate', question: 'What signature must a Resilience4j fallback method have?', answer: 'The same return type and parameters as the protected method, plus a final exception parameter such as `Throwable`; it must be in the same class.' },
    { level: 'advanced', question: 'In what order are Resilience4j annotations applied by default and why does it matter?', answer: 'Retry wraps CircuitBreaker, which wraps RateLimiter, TimeLimiter and Bulkhead. So each retry attempt is recorded by the breaker, and once it opens, retries fail fast instead of waiting.' },
    { level: 'scenario', question: 'Your service retries three times at three layers and a dependency outage turns into 27 times the traffic. What do you change?', answer: 'Keep retries in one layer only, reduce attempts, add jitter, and put a circuit breaker in front so retries stop once the dependency is clearly down.' },
    { level: 'production', question: 'A circuit breaker opens and closes every minute all day. What does that tell you and what do you do?', answer: 'The dependency is intermittently failing or slow near the threshold, or the window is too small. Investigate the dependency, check slow-call thresholds against real latency, and size the window and minimum calls so a few failures do not flip it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Retry', task: 'Add a retry with exponential backoff to a Feign call and log each attempt.', expected: 'Attempts are spaced 200, 400 ms apart and stop after three.' },
    { level: 'intermediate', title: 'Breaker with fallback', task: 'Add a circuit breaker with a cached fallback and expose its state through Actuator.', expected: 'Stopping the dependency opens the breaker and pages still load.' },
    { level: 'advanced', title: 'Chaos test', task: 'Inject 2-second delays into a dependency and compare thread usage with and without a bulkhead and timeout.', expected: 'With protections, other endpoints keep their normal latency.' },
  ],
  quiz: [
    { question: 'What happens to calls while a breaker is OPEN?', options: ['They are queued', 'They are rejected immediately', 'They are retried forever'], answer: 1, explanation: 'An open breaker fails fast without calling the dependency.' },
    { question: 'Which pattern limits concurrent calls?', options: ['Bulkhead', 'Retry', 'TimeLimiter'], answer: 0, explanation: 'A bulkhead limits how many calls run at the same time.' },
    { question: 'Which errors should normally be retried?', options: ['400 Bad Request', '503 Service Unavailable', '404 Not Found'], answer: 1, explanation: 'A 503 is often transient; 400 and 404 will fail the same way again.' },
  ],
  diagrams: [],
};
