import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'kafka-producers-and-consumers',
  title: 'Producers and Consumers',
  level: 'advanced',
  minutes: 16,
  summary: 'Build Kafka producers and consumers with Spring for Apache Kafka: KafkaTemplate, JSON serialization, acks and idempotent producers, @KafkaListener, offset commits, error handling with retries and dead-letter topics, and delivery guarantees.',

  definition: [
    'A producer sends records to a topic; in Spring it is `KafkaTemplate<K, V>`. A consumer reads records; in Spring a method annotated with `@KafkaListener` is called for each record.',
    'Delivery guarantees describe what can happen on failure: at-most-once (may lose), at-least-once (may duplicate) and exactly-once (within Kafka transactions).',
  ],
  why: [
    'Most production bugs with Kafka come from settings, not code: lost messages from weak acks, duplicates from retries, or a single bad record blocking a partition.',
    'Knowing these settings lets you choose a guarantee on purpose and build consumers that cope with duplicates.',
  ],
  internals: [
    '`acks=all` waits for all in-sync replicas. `enable.idempotence=true`, the default in modern clients, stops producer retries from writing duplicates to a partition.',
    '`send()` is asynchronous and returns a `CompletableFuture<SendResult>`; check it for failures.',
    'Spring commits offsets after the listener returns, by default in batches (`AckMode.BATCH`). If processing throws, the record is retried by the `DefaultErrorHandler`.',
    'After the configured attempts a `DeadLetterPublishingRecoverer` publishes the record to `<topic>-dlt` so the partition can move on.',
  ],
  syntax: [
    {
      title: 'Producer and consumer properties',
      level: 'beginner',
      language: 'yaml',
      code: `spring:
  kafka:
    bootstrap-servers: localhost:9092
    producer:
      acks: all
      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer
    consumer:
      group-id: billing
      auto-offset-reset: earliest
      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer
      properties:
        spring.json.trusted.packages: com.example.events`,
    },
  ],
  examples: [
    {
      title: 'Sending an event with a key',
      level: 'beginner',
      language: 'java',
      filename: 'OrderEvents.java',
      code: `public record OrderPlaced(String orderId, long amount) {}

@Service
public class OrderEvents {
  private static final Logger log = LoggerFactory.getLogger(OrderEvents.class);
  private final KafkaTemplate<String, OrderPlaced> kafka;

  public OrderEvents(KafkaTemplate<String, OrderPlaced> kafka) { this.kafka = kafka; }

  public void placed(OrderPlaced event) {
    kafka.send("orders", event.orderId(), event)
        .whenComplete((result, ex) -> {
          if (ex != null) log.error("send failed for {}", event.orderId(), ex);
          else log.info("sent to partition {} offset {}",
              result.getRecordMetadata().partition(), result.getRecordMetadata().offset());
        });
  }
}`,
      output: `sent to partition 2 offset 1534`,
      steps: [
        'The order id is the key, so all events for one order share a partition.',
        '`send` returns immediately; the callback reports success or failure.',
        'Ignoring the future means failures go unnoticed.',
      ],
    },
    {
      title: 'A listener with retries and a dead-letter topic',
      level: 'intermediate',
      language: 'java',
      filename: 'BillingListener.java',
      code: `@Configuration
public class KafkaErrorConfig {
  @Bean
  DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template) {
    var recoverer = new DeadLetterPublishingRecoverer(template);
    var handler = new DefaultErrorHandler(recoverer, new FixedBackOff(1000L, 2));
    handler.addNotRetryableExceptions(IllegalArgumentException.class);
    return handler;
  }
}

@Component
public class BillingListener {
  @KafkaListener(topics = "orders", groupId = "billing")
  public void on(OrderPlaced event) {
    if (event.amount() <= 0) throw new IllegalArgumentException("bad amount");
    // create the invoice...
  }
}`,
      output: `transient failure: attempt 1, wait 1s, attempt 2, wait 1s, attempt 3 -> orders-dlt
IllegalArgumentException: no retry -> orders-dlt immediately`,
      steps: [
        'Spring Boot applies a single `CommonErrorHandler` bean such as this one to its listener containers.',
        'Transient failures are retried twice with one second between attempts.',
        'Invalid data will never succeed, so it skips retries and goes straight to the dead-letter topic.',
        'The partition continues with the next record instead of being blocked by one poison message.',
      ],
    },
    {
      title: 'At-least-once means duplicates: an idempotent consumer',
      level: 'advanced',
      language: 'java',
      filename: 'IdempotentConsumer.java',
      runnable: true,
      code: `import java.util.*;

public class IdempotentConsumer {
  private final Set<String> processedIds = new HashSet<>(); // a unique DB column in real code
  private long balance = 0;

  void handle(String eventId, long amount) {
    if (!processedIds.add(eventId)) {
      System.out.println(eventId + " duplicate, skipped");
      return;
    }
    balance += amount;
    System.out.println(eventId + " applied, balance " + balance);
  }

  public static void main(String[] args) {
    IdempotentConsumer c = new IdempotentConsumer();
    c.handle("evt-1", 500);
    c.handle("evt-2", 300);
    // consumer crashed before committing offsets, so Kafka redelivers
    c.handle("evt-1", 500);
    c.handle("evt-2", 300);
    c.handle("evt-3", 200);
  }
}`,
      output: `evt-1 applied, balance 500
evt-2 applied, balance 800
evt-1 duplicate, skipped
evt-2 duplicate, skipped
evt-3 applied, balance 1000`,
      steps: [
        'Offsets are committed after processing, so a crash in between causes redelivery.',
        'Each event carries a unique id; the consumer records which ids it has applied.',
        'In production the id is stored in the same database transaction as the business change, with a unique constraint.',
      ],
    },
  ],
  lineByLine: [
    { code: 'kafka.send("orders", event.orderId(), event)', note: 'Topic, key, value; the key controls partitioning.' },
    { code: 'new DefaultErrorHandler(recoverer, new FixedBackOff(1000L, 2))', note: 'Two retries one second apart, then hand the record to the recoverer.' },
    { code: 'if (!processedIds.add(eventId))', note: 'A repeated event id means the work was already done.' },
  ],
  realWorld: [
    'Billing services consuming order events and creating invoices exactly once in effect.',
    'Dead-letter topics reviewed by support tools and replayed after a bug fix.',
  ],
  mistakes: [
    { mistake: 'Using `acks=0` or `acks=1` for important events.', fix: 'Use `acks=all` with idempotence and a sensible `min.insync.replicas`.' },
    { mistake: 'Retrying a poison record forever and blocking the partition.', fix: 'Limit retries and publish failures to a dead-letter topic.' },
    { mistake: 'Assuming each record is delivered once.', fix: 'Design consumers to be idempotent; at-least-once is the normal guarantee.' },
  ],
  bestPractices: [
    'Give each event a unique id and a schema version.',
    'Keep listener work short; long processing can exceed `max.poll.interval.ms` and trigger rebalances.',
    'Restrict `spring.json.trusted.packages` to your event packages.',
  ],
  interview: [
    { level: 'beginner', question: 'What does KafkaTemplate.send return and why should you check it?', answer: 'A `CompletableFuture<SendResult>`. Sending is asynchronous, so failures such as a broker being unreachable only appear when the future completes exceptionally.' },
    { level: 'beginner', question: 'What does auto-offset-reset=earliest mean?', answer: 'When a consumer group has no committed offset for a partition, it starts from the oldest available record instead of only new ones (`latest`).' },
    { level: 'intermediate', question: 'What do acks=all and an idempotent producer protect against?', answer: '`acks=all` prevents losing acknowledged writes when a leader fails. Idempotence stops producer retries from creating duplicate records in a partition.' },
    { level: 'intermediate', question: 'What is a dead-letter topic used for?', answer: 'Storing records that failed processing after retries, so the consumer can continue and the failures can be inspected and replayed later.' },
    { level: 'advanced', question: 'Why is at-least-once delivery the common default, and what does it require from consumers?', answer: 'Committing offsets after processing never loses records but can redeliver them after a crash. Consumers must therefore be idempotent, for example by storing processed event ids.' },
    { level: 'scenario', question: 'A consumer keeps rebalancing and reprocessing the same records. What could cause it?', answer: 'Processing takes longer than `max.poll.interval.ms`, so Kafka thinks the consumer died. Reduce `max.poll.records`, speed up processing, or move slow work elsewhere.' },
    { level: 'production', question: 'A bug caused 10,000 records to land in the dead-letter topic. How do you recover?', answer: 'Fix and deploy the bug, then replay the DLT records into the main topic or process them with a dedicated consumer. Idempotent consumers make replay safe; track progress and verify counts.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Send and receive', task: 'Publish `OrderPlaced` events as JSON and log them in a listener.', expected: 'The listener receives typed records with keys.' },
    { level: 'intermediate', title: 'Dead letters', task: 'Configure retries and a DLT and send a record that always fails.', expected: 'After retries the record appears in `orders-dlt`.' },
    { level: 'advanced', title: 'Idempotency', task: 'Make a payment consumer idempotent with a unique event id column and test redelivery.', expected: 'Replaying all records leaves balances unchanged.' },
  ],
  quiz: [
    { question: 'Which setting waits for all in-sync replicas?', options: ['acks=0', 'acks=1', 'acks=all'], answer: 2, explanation: 'With `acks=all` the leader responds only after the in-sync replicas have the record.' },
    { question: 'What makes redelivered events safe?', options: ['Bigger partitions', 'An idempotent consumer', 'acks=0'], answer: 1, explanation: 'An idempotent consumer detects repeated event ids and skips them.' },
    { question: 'Where should a poison record go?', options: ['Retried forever', 'A dead-letter topic', 'Deleted from the broker'], answer: 1, explanation: 'The DLT keeps it for inspection while the partition moves on.' },
  ],
  diagrams: [],
};
