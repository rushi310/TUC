import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'failures-retries-and-timeouts',
  title: 'Failures, Retries and Timeouts',
  level: 'advanced',
  minutes: 15,
  summary: 'Make AI calls resilient: know which errors to retry (429, 5xx, overloaded) and which not (400, 401), use exponential backoff with a cap, set timeouts, configure Spring AI retry properties, add fallbacks and circuit breakers, and stream long responses.',

  definition: [
    'Model APIs fail in predictable ways: rate limits (429), server errors (5xx), overload (529 for Anthropic), timeouts and invalid requests (4xx).',
    'Transient errors should be retried with exponential backoff; permanent errors should fail fast.',
    'A timeout bounds how long a caller waits; a fallback decides what happens when all attempts fail.',
  ],
  why: [
    'Users and upstream services need a response within a known time.',
    'Retrying wrong errors wastes money; not retrying transient ones causes needless failures.',
    'Unbounded retries during an outage create a retry storm that delays recovery.',
  ],
  internals: [
    'Spring AI applies a `RetryTemplate` to model calls, configured with `spring.ai.retry.*` properties.',
    'Exponential backoff doubles the delay each attempt up to a maximum; jitter randomises it to spread load.',
    'Rate-limit responses may include a retry-after header that should be respected.',
    'Long generations can exceed HTTP read timeouts; streaming keeps the connection active and shows progress.',
    'Resilience4j adds circuit breakers and bulkheads around model calls in Spring Boot.',
  ],
  syntax: [
    {
      title: 'Spring AI retry settings',
      level: 'beginner',
      language: 'yaml',
      code: `spring:
  ai:
    retry:
      max-attempts: 4
      backoff:
        initial-interval: 500ms
        multiplier: 2
        max-interval: 4s
      on-client-errors: false        # do not retry 4xx such as 400 and 401`,
    },
  ],
  examples: [
    {
      title: 'SDK client timeouts and retries',
      level: 'beginner',
      language: 'java',
      filename: 'ClientConfig.java',
      code: `AnthropicClient client = AnthropicOkHttpClient.builder()
    .fromEnv()
    .maxRetries(4)
    .timeout(Duration.ofSeconds(60))
    .build();`,
      steps: [
        'The Anthropic SDK retries connection errors, 429 and 5xx responses with backoff.',
        'The timeout bounds each request; use streaming for long outputs.',
      ],
    },
    {
      title: 'Circuit breaker with a fallback',
      level: 'intermediate',
      language: 'java',
      filename: 'SummaryService.java',
      code: `@Service
class SummaryService {
  private final ChatClient chat;

  SummaryService(ChatClient chat) { this.chat = chat; }

  @CircuitBreaker(name = "llm", fallbackMethod = "fallback")
  @TimeLimiter(name = "llm")
  public CompletableFuture<String> summarise(String text) {
    return CompletableFuture.supplyAsync(() ->
        chat.prompt().user("Summarise in 3 bullet points:\\n" + text).call().content());
  }

  private CompletableFuture<String> fallback(String text, Throwable error) {
    return CompletableFuture.completedFuture("Summary is temporarily unavailable.");
  }
}`,
      steps: [
        'After repeated failures the breaker opens and calls go straight to the fallback.',
        'The time limiter caps the wait even if the HTTP client hangs.',
        'The fallback is honest: it says the summary is unavailable rather than inventing one.',
      ],
    },
    {
      title: 'Backoff schedule and retry decisions',
      level: 'advanced',
      language: 'java',
      filename: 'Backoff.java',
      runnable: true,
      code: `public class Backoff {
  static boolean retryable(int status) {
    return status == 429 || status == 529 || (status >= 500 && status != 501);
  }

  public static void main(String[] args) {
    int[] statuses = {429, 500, 529, 200};
    long base = 500, cap = 4000;
    for (int attempt = 0; attempt < statuses.length; attempt++) {
      int status = statuses[attempt];
      if (status == 200) {
        System.out.println("attempt " + (attempt + 1) + ": 200 ok");
        break;
      }
      long delay = Math.min(cap, base * (1L << attempt));
      System.out.println("attempt " + (attempt + 1) + ": " + status + " -> wait " + delay + " ms");
    }
    for (int s : new int[] {400, 401, 429, 503}) {
      System.out.println(s + " retryable=" + retryable(s));
    }
  }
}`,
      output: `attempt 1: 429 -> wait 500 ms
attempt 2: 500 -> wait 1000 ms
attempt 3: 529 -> wait 2000 ms
attempt 4: 200 ok
400 retryable=false
401 retryable=false
429 retryable=true
503 retryable=true`,
      steps: [
        'Delays double from 500 ms and would stop growing at the 4 s cap.',
        'Bad requests and authentication errors are not retried: the result would not change.',
        'Production code adds random jitter so many clients do not retry at the same moment.',
      ],
    },
  ],
  lineByLine: [
    { code: 'max-attempts: 4', note: 'Total tries, including the first.' },
    { code: 'on-client-errors: false', note: '4xx errors fail fast instead of being retried.' },
    { code: 'Math.min(cap, base * (1L << attempt))', note: 'Exponential growth with an upper bound.' },
    { code: '@CircuitBreaker(name = "llm", fallbackMethod = "fallback")', note: 'Stops calling a failing provider for a while.' },
  ],
  realWorld: [
    'Chat products that show "taking longer than usual" and stream partial answers.',
    'Batch pipelines that retry overloaded requests overnight with backoff.',
    'Services that fall back to a smaller model or a cached answer during an outage.',
  ],
  mistakes: [
    { mistake: 'Retrying 400 and 401 errors.', fix: 'Fix the request or credentials; only retry transient errors.' },
    { mistake: 'Retries in several layers (client, Spring AI, gateway).', fix: 'Retry in one layer to avoid multiplying attempts.' },
    { mistake: 'No timeout on model calls.', fix: 'Set client and overall timeouts and stream long outputs.' },
    { mistake: 'Retrying non-idempotent tool actions.', fix: 'Use idempotency keys for side effects.' },
  ],
  bestPractices: [
    'Use exponential backoff with jitter and a cap.',
    'Respect retry-after headers.',
    'Set per-request timeouts and an overall deadline.',
    'Alert on rising error and retry rates.',
  ],
  interview: [
    { level: 'beginner', question: 'Which HTTP errors from a model API are worth retrying?', answer: 'Transient ones: 429 rate limits, 5xx server errors and overload responses such as 529, plus connection timeouts. Not 400 or 401.' },
    { level: 'beginner', question: 'What is exponential backoff when retrying a model call?', answer: 'Waiting longer after each failed attempt, typically doubling the delay up to a maximum, to give the service time to recover.' },
    { level: 'intermediate', question: 'Why add jitter to backoff delays?', answer: 'So that many clients that failed together do not retry at exactly the same moment and overload the service again.' },
    { level: 'intermediate', question: 'How do you configure retries for Spring AI model calls?', answer: 'With spring.ai.retry properties such as max-attempts, backoff initial-interval, multiplier, max-interval and on-client-errors.' },
    { level: 'advanced', question: 'Why is retrying in several layers dangerous?', answer: 'Attempts multiply: three layers with four attempts each can send 64 requests for one user action, worsening outages and cost.' },
    { level: 'scenario', question: 'The model provider is down for 20 minutes. What should your summarisation feature do?', answer: 'A circuit breaker opens after repeated failures, requests get a fast, honest fallback or a queued job, and monitoring alerts the team; no endless retries.' },
    { level: 'production', question: 'A long report generation keeps hitting read timeouts. How do you fix it?', answer: 'Stream the response so data flows continuously, set timeouts that match the expected length, and consider splitting the task into smaller calls.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Retry config', task: 'Configure Spring AI retries with backoff and no client-error retries.', expected: 'A 429 is retried; a 400 fails at once.' },
    { level: 'intermediate', title: 'Fallback', task: 'Add a circuit breaker and fallback to a summary service.', expected: 'With the provider down, users get a clear message quickly.' },
    { level: 'advanced', title: 'Chaos test', task: 'Use a mock server to return 529, 500 and slow responses and verify behaviour.', expected: 'Tests show correct retries, timeouts and fallbacks.' },
  ],
  quiz: [
    { question: 'Which error should not be retried?', options: ['429', '503', '401'], answer: 2, explanation: 'An authentication error will not fix itself.' },
    { question: 'With base 500 ms, the third retry delay is…', options: ['1000 ms', '2000 ms', '1500 ms'], answer: 1, explanation: '500, 1000, 2000: doubling each time.' },
    { question: 'What does a circuit breaker do when open?', options: ['Sends more requests', 'Fails fast to a fallback', 'Increases the timeout'], answer: 1, explanation: 'It protects the system while the provider recovers.' },
  ],
  diagrams: [],
};
