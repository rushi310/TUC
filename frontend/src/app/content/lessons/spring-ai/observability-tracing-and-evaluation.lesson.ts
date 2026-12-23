import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-ai',
  topicId: 'observability-tracing-and-evaluation',
  title: 'Observability, Tracing and Evaluation',
  level: 'advanced',
  minutes: 16,
  summary: 'See what your AI features do in production: Spring AI Micrometer observations for latency and token usage, distributed traces across ChatClient, advisors, tools and vector stores, safe logging of prompts, percentiles instead of averages, and continuous evaluation.',

  definition: [
    'Observability for AI combines metrics (latency, tokens, errors), traces (each step of a request) and logs, plus quality evaluation of answers.',
    'Spring AI instruments ChatClient, chat models, advisors, tool calls, embedding models and vector stores with Micrometer observations.',
    'Evaluation checks answer quality with test sets and evaluators, both before release and on sampled production traffic.',
  ],
  why: [
    'AI requests are slow, costly and non-deterministic, so problems hide without measurement.',
    'Traces show whether time is spent in retrieval, the model or a tool.',
    'Quality can drop silently after a prompt, model or data change.',
  ],
  internals: [
    'Spring AI emits metrics such as `gen_ai.client.operation` (duration) and `gen_ai.client.token.usage`, tagged with provider, model and operation.',
    'With Micrometer Tracing and an OpenTelemetry exporter, each ChatClient call becomes a span with child spans for advisors, model calls, tools and vector store queries.',
    'Prompt and completion content is not logged by default; properties such as `spring.ai.chat.observations.log-prompt` enable it, with privacy risks.',
    'Latency distributions are skewed, so p50, p95 and p99 tell more than the mean.',
    'Evaluators such as RelevancyEvaluator and FactCheckingEvaluator give pass or fail judgements that can be tracked over time.',
  ],
  syntax: [
    {
      title: 'Enabling metrics and traces',
      level: 'beginner',
      language: 'yaml',
      code: `management:
  endpoints.web.exposure.include: health,metrics,prometheus
  tracing.sampling.probability: 0.1
  otlp.tracing.endpoint: http://otel-collector:4318/v1/traces
spring:
  ai:
    chat:
      observations:
        log-prompt: false        # prompts may contain personal data
        log-completion: false`,
    },
  ],
  examples: [
    {
      title: 'Dependencies for tracing',
      level: 'beginner',
      language: 'xml',
      filename: 'pom.xml',
      code: `<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
<dependency>
  <groupId>io.micrometer</groupId>
  <artifactId>micrometer-tracing-bridge-otel</artifactId>
</dependency>
<dependency>
  <groupId>io.opentelemetry</groupId>
  <artifactId>opentelemetry-exporter-otlp</artifactId>
</dependency>`,
      steps: [
        'Actuator exposes metrics; the OTel bridge and exporter send spans to a collector.',
        'Tools such as Grafana Tempo, Jaeger or Langfuse can display the traces.',
      ],
    },
    {
      title: 'Sampling production answers for evaluation',
      level: 'intermediate',
      language: 'java',
      filename: 'QualitySampler.java',
      code: `@Component
class QualitySampler {
  private final RelevancyEvaluator evaluator;
  private final MeterRegistry meters;

  QualitySampler(ChatClient.Builder judge, MeterRegistry meters) {
    this.evaluator = new RelevancyEvaluator(judge);
    this.meters = meters;
  }

  @Async
  void maybeEvaluate(String question, String answer, List<Document> context) {
    if (ThreadLocalRandom.current().nextInt(100) >= 5) return;   // 5 percent sample
    boolean pass = evaluator.evaluate(new EvaluationRequest(question, context, answer)).isPass();
    meters.counter("ai.eval.relevancy", "result", pass ? "pass" : "fail").increment();
  }
}`,
      steps: [
        'A small sample keeps evaluation cost low.',
        'Running asynchronously keeps it out of the user’s response time.',
        'A falling pass rate on a dashboard signals a quality regression.',
      ],
    },
    {
      title: 'Why percentiles beat averages',
      level: 'advanced',
      language: 'java',
      filename: 'LatencyReport.java',
      runnable: true,
      code: `import java.util.*;

public class LatencyReport {
  static long percentile(long[] sorted, double p) {
    int index = (int) Math.ceil(p * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  }

  public static void main(String[] args) {
    long[] ms = {820, 640, 1900, 700, 760, 5400, 690, 910, 730, 680};
    long[] sorted = ms.clone();
    Arrays.sort(sorted);
    long sum = 0;
    int slow = 0;
    for (long v : ms) {
      sum += v;
      if (v > 2000) slow++;
    }
    System.out.println("p50 = " + percentile(sorted, 0.50) + " ms");
    System.out.println("p95 = " + percentile(sorted, 0.95) + " ms");
    System.out.println("mean = " + sum / ms.length + " ms");
    System.out.println("slow calls over 2000 ms: " + slow);
  }
}`,
      output: `p50 = 730 ms
p95 = 5400 ms
mean = 1323 ms
slow calls over 2000 ms: 1`,
      steps: [
        'The typical request takes 730 ms, but one in twenty takes over 5 seconds.',
        'The mean of 1323 ms describes neither group well.',
        'Alert on p95 or p99, and open the traces of slow calls to find the cause.',
      ],
    },
  ],
  lineByLine: [
    { code: 'tracing.sampling.probability: 0.1', note: 'Keeps 10 percent of traces to control storage cost.' },
    { code: 'log-prompt: false', note: 'Prompt content stays out of logs unless you choose otherwise.' },
    { code: 'gen_ai.client.token.usage', note: 'Token metric for cost dashboards.' },
    { code: 'percentile(sorted, 0.95)', note: 'The latency that 95 percent of requests stay under.' },
  ],
  realWorld: [
    'Cost dashboards per team and feature built from token metrics.',
    'Traces showing that slow answers come from a vector store query, not the model.',
    'Weekly quality reports from sampled, evaluated production answers.',
  ],
  mistakes: [
    { mistake: 'Logging full prompts with customer data.', fix: 'Keep content logging off or redact it, and restrict access.' },
    { mistake: 'Monitoring only average latency.', fix: 'Track p50, p95 and p99.' },
    { mistake: 'Evaluating only before launch.', fix: 'Evaluate sampled production traffic continuously.' },
    { mistake: 'Metrics without model and endpoint tags.', fix: 'Tag by provider, model, feature and tenant to find the source of changes.' },
  ],
  bestPractices: [
    'Trace every AI request end to end with one trace id.',
    'Track tokens and cost per feature and tenant.',
    'Alert on error rate, p95 latency, token spikes and evaluation pass rate.',
    'Version prompts and include the version in traces.',
  ],
  interview: [
    { level: 'beginner', question: 'Which three signals make up observability for an AI feature?', answer: 'Metrics such as latency, tokens and errors; traces of each step; and logs, plus quality evaluation of answers.' },
    { level: 'beginner', question: 'Does Spring AI log prompt content by default?', answer: 'No. Content logging is off by default and must be enabled explicitly, because prompts can contain personal or secret data.' },
    { level: 'intermediate', question: 'What does a trace of a RAG request show?', answer: 'Spans for the ChatClient call, each advisor, the vector store search, the model call and any tool calls, with their durations and metadata.' },
    { level: 'intermediate', question: 'Why monitor p95 latency instead of the average for model calls?', answer: 'Latency is skewed by a few very slow calls; the average hides them, while p95 shows the experience of the slowest users.' },
    { level: 'advanced', question: 'How do you track answer quality in production without judging every request?', answer: 'Evaluate a random sample asynchronously with evaluators or a judge model, record pass rates as metrics, and review failures.' },
    { level: 'scenario', question: 'Token costs doubled overnight. How do you find the cause?', answer: 'Break down token metrics by feature, model and tenant, compare prompt versions, and inspect traces for growing context such as larger retrieval results or memory.' },
    { level: 'production', question: 'Which alerts would you set for an AI assistant?', answer: 'Error and retry rate, p95 latency, tokens per request and per day, evaluation pass rate, tool failure rate and circuit breaker state.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Metrics', task: 'Expose Spring AI metrics through Actuator and find the token usage metric.', expected: 'Token counts appear per model.' },
    { level: 'intermediate', title: 'Traces', task: 'Send traces to a local collector and view a RAG request.', expected: 'Spans for retrieval and the model call are visible.' },
    { level: 'advanced', title: 'Quality dashboard', task: 'Evaluate a 5 percent sample of answers and chart the pass rate.', expected: 'A dashboard panel with pass rate over time.' },
  ],
  quiz: [
    { question: 'Which latency statistic shows slow outliers best?', options: ['Mean', 'p95', 'Minimum'], answer: 1, explanation: 'Percentiles reveal the tail.' },
    { question: 'Why is prompt logging off by default?', options: ['It is slow', 'Prompts can contain sensitive data', 'Logs cannot hold text'], answer: 1, explanation: 'Privacy and security risks.' },
    { question: 'What does a trace connect?', options: ['All steps of one request', 'All users', 'All models'], answer: 0, explanation: 'Spans share one trace id.' },
  ],
  diagrams: [],
};
