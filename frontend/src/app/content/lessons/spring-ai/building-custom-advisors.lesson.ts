import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'building-custom-advisors',
  title: 'Building Custom Advisors',
  level: 'advanced',
  minutes: 15,
  summary: 'Write your own Spring AI advisors with CallAdvisor, StreamAdvisor and BaseAdvisor: redact personal data before it reaches the model, measure latency and token usage, enforce quotas, and order custom advisors correctly with built-in ones.',

  definition: [
    'A custom advisor implements `CallAdvisor` for blocking calls and/or `StreamAdvisor` for streaming calls, with a name and an order.',
    '`BaseAdvisor` simplifies common cases: implement `before(request, chain)` and `after(response, chain)` and it handles both call and stream.',
  ],
  why: [
    'Organisation-specific rules such as PII redaction, quotas, auditing and metrics belong in one reusable place.',
    'Advisors apply to every endpoint that uses the client, so a rule cannot be forgotten in one controller.',
  ],
  internals: [
    '`adviseCall(ChatClientRequest request, CallAdvisorChain chain)` returns a `ChatClientResponse`; call `chain.nextCall(request)` to continue.',
    'Requests are immutable: create a changed copy with `request.mutate().prompt(newPrompt).build()`.',
    '`Prompt.augmentUserMessage(...)` returns a prompt with a modified user message, useful for redaction.',
    'Returning a response without calling `chain.nextCall` short-circuits the chain, for example when a quota is exceeded.',
    'Streaming advisors return a `Flux<ChatClientResponse>` and must not block.',
  ],
  syntax: [
    {
      title: 'Skeleton of a call advisor',
      level: 'beginner',
      language: 'java',
      code: `public class TimingAdvisor implements CallAdvisor {
  @Override
  public ChatClientResponse adviseCall(ChatClientRequest request, CallAdvisorChain chain) {
    long start = System.nanoTime();
    ChatClientResponse response = chain.nextCall(request);
    log.info("model call took {} ms", (System.nanoTime() - start) / 1_000_000);
    return response;
  }

  @Override public String getName() { return "TimingAdvisor"; }
  @Override public int getOrder() { return 0; }
}`,
    },
  ],
  examples: [
    {
      title: 'Token usage metrics',
      level: 'beginner',
      language: 'java',
      filename: 'UsageAdvisor.java',
      code: `public class UsageAdvisor implements CallAdvisor {
  private final MeterRegistry meters;

  public UsageAdvisor(MeterRegistry meters) { this.meters = meters; }

  @Override
  public ChatClientResponse adviseCall(ChatClientRequest request, CallAdvisorChain chain) {
    ChatClientResponse response = chain.nextCall(request);
    Usage usage = response.chatResponse().getMetadata().getUsage();
    meters.counter("ai.tokens", "type", "prompt").increment(usage.getPromptTokens());
    meters.counter("ai.tokens", "type", "completion").increment(usage.getCompletionTokens());
    return response;
  }

  @Override public String getName() { return "UsageAdvisor"; }
  @Override public int getOrder() { return Ordered.LOWEST_PRECEDENCE; }
}`,
      steps: [
        'The advisor reads usage after the call returns.',
        'Micrometer counters feed dashboards and cost alerts.',
      ],
    },
    {
      title: 'Redacting PII before the model',
      level: 'intermediate',
      language: 'java',
      filename: 'RedactionAdvisor.java',
      code: `public class RedactionAdvisor implements CallAdvisor {
  @Override
  public ChatClientResponse adviseCall(ChatClientRequest request, CallAdvisorChain chain) {
    Prompt redacted = request.prompt().augmentUserMessage(
        user -> user.mutate().text(Redactor.redact(user.getText())).build());
    return chain.nextCall(request.mutate().prompt(redacted).build());
  }

  @Override public String getName() { return "RedactionAdvisor"; }
  @Override public int getOrder() { return Ordered.HIGHEST_PRECEDENCE + 100; }   // before memory and logging
}`,
      steps: [
        'The user message is replaced with a redacted copy.',
        'A high precedence makes it run before memory stores the message and before logging records it.',
        'The Redactor logic is shown in the runnable example below.',
      ],
    },
    {
      title: 'The redaction logic',
      level: 'advanced',
      language: 'java',
      filename: 'Redactor.java',
      runnable: true,
      code: `import java.util.regex.*;

public class Redactor {
  static final Pattern EMAIL = Pattern.compile("[A-Za-z0-9.+-]+@[A-Za-z0-9-]+[.][A-Za-z0-9.]+");
  static final Pattern PHONE = Pattern.compile("[+]?[0-9][0-9 -]{7,}[0-9]");
  static int redactions = 0;

  static String replace(String text, Pattern pattern, String label) {
    Matcher m = pattern.matcher(text);
    StringBuilder out = new StringBuilder();
    while (m.find()) {
      redactions++;
      m.appendReplacement(out, label);
    }
    m.appendTail(out);
    return out.toString();
  }

  static String redact(String text) {
    return replace(replace(text, EMAIL, "[EMAIL]"), PHONE, "[PHONE]");
  }

  public static void main(String[] args) {
    String input = "Hi, I am Asha (asha.k@example.com, +91 98765 43210). Reset my order 5521.";
    System.out.println("to model: " + redact(input));
    System.out.println("redactions: " + redactions);
  }
}`,
      output: `to model: Hi, I am Asha ([EMAIL], [PHONE]). Reset my order 5521.
redactions: 2`,
      steps: [
        'The email and phone number are replaced with labels.',
        'The short order number is kept because the model needs it.',
        'Regexes catch common formats only; use a dedicated PII detection service for stronger guarantees.',
      ],
    },
  ],
  lineByLine: [
    { code: 'chain.nextCall(request)', note: 'Passes control to the next advisor and eventually the model.' },
    { code: 'request.mutate().prompt(redacted).build()', note: 'Creates a modified copy of the immutable request.' },
    { code: 'Ordered.HIGHEST_PRECEDENCE + 100', note: 'Runs early, before most other advisors.' },
  ],
  realWorld: [
    'Banks redacting account numbers before prompts leave their network.',
    'Per-tenant quota advisors that stop calls when a monthly budget is used.',
  ],
  mistakes: [
    { mistake: 'Blocking inside a streaming advisor.', fix: 'Use reactive operators and keep stream advisors non-blocking.' },
    { mistake: 'Redacting after the memory advisor stored the message.', fix: 'Give redaction a higher precedence than memory and logging.' },
    { mistake: 'Throwing generic exceptions for quota limits.', fix: 'Short-circuit with a clear response or a specific exception mapped to HTTP 429.' },
  ],
  bestPractices: [
    'Implement both CallAdvisor and StreamAdvisor, or extend BaseAdvisor, if the client is used for streaming.',
    'Give advisors unique names and documented orders.',
    'Unit test advisors with a fake chain.',
  ],
  interview: [
    { level: 'beginner', question: 'Which interfaces do you implement for a custom Spring AI advisor?', answer: '`CallAdvisor` for blocking calls, `StreamAdvisor` for streaming, or `BaseAdvisor` to implement `before` and `after` once for both.' },
    { level: 'beginner', question: 'How does an advisor pass the request to the next step?', answer: 'By calling `chain.nextCall(request)` (or `nextStream` for streaming) and returning or transforming the result.' },
    { level: 'intermediate', question: 'How do you change the prompt inside an advisor?', answer: 'Create a modified prompt, for example with `augmentUserMessage`, and pass `request.mutate().prompt(newPrompt).build()` to the chain.' },
    { level: 'intermediate', question: 'How can an advisor stop a call before it reaches the model?', answer: 'Return a response or throw a specific exception without calling `chain.nextCall`, which short-circuits the chain.' },
    { level: 'advanced', question: 'Where should a PII redaction advisor sit in the chain, and why?', answer: 'At very high precedence, before memory and logging advisors, so unredacted data is never stored, logged or sent to the model.' },
    { level: 'scenario', question: 'Finance asks for per-team AI spend. How do you implement it with advisors?', answer: 'Add an advisor that reads token usage from each response and records Micrometer counters tagged by team, model and endpoint, then build dashboards and budget alerts.' },
    { level: 'production', question: 'What must you watch for when an advisor is used with streaming responses?', answer: 'Implement `StreamAdvisor`, never block the reactive thread, aggregate chunks if you need the full text, and handle cancellation and errors in the Flux.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Timing advisor', task: 'Log the duration of every model call.', expected: 'Durations appear in logs.' },
    { level: 'intermediate', title: 'Redaction', task: 'Redact emails and phone numbers before the model and memory.', expected: 'Stored history contains only labels.' },
    { level: 'advanced', title: 'Quota advisor', task: 'Stop calls when a tenant exceeds a daily token budget.', expected: 'Requests over budget return HTTP 429.' },
  ],
  quiz: [
    { question: 'Which method continues the chain?', options: ['chain.nextCall', 'chain.proceed', 'request.send'], answer: 0, explanation: '`nextCall` passes control onwards.' },
    { question: 'Requests in advisors are…', options: ['Mutable', 'Immutable; use mutate()', 'Strings'], answer: 1, explanation: 'Build a modified copy.' },
    { question: 'A redaction advisor should run…', options: ['Before memory and logging', 'After the response', 'Only on streams'], answer: 0, explanation: 'So raw PII is never stored or logged.' },
  ],
  diagrams: [],
};
