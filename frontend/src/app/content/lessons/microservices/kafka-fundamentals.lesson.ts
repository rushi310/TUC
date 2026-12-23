import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'kafka-fundamentals',
  title: 'Kafka Fundamentals',
  level: 'advanced',
  minutes: 16,
  summary: 'How Apache Kafka stores and delivers events: topics, partitions and offsets, keys and ordering, brokers, replication and in-sync replicas, retention, and consumer groups that share partitions and scale consumption.',

  definition: [
    'Apache Kafka is a distributed event streaming platform. Producers append records to topics, Kafka stores them durably on brokers, and consumers read them at their own pace.',
    'A topic is split into partitions. Each partition is an ordered, append-only log in which every record has a sequential offset.',
  ],
  why: [
    'Kafka decouples services in time: the producer does not wait for consumers, and a consumer that was down catches up from where it stopped.',
    'Because records are kept for a retention period rather than deleted on read, many independent consumers can read the same events and new consumers can replay history.',
  ],
  internals: [
    'The record key decides the partition, by default through a murmur2 hash of the key modulo the partition count. Records with the same key go to the same partition and keep their order.',
    'Ordering is guaranteed only within a partition, not across a whole topic.',
    'Each partition has a leader broker and follower replicas. With `replication.factor=3` and `min.insync.replicas=2`, a write acknowledged with `acks=all` survives one broker failure.',
    'A consumer group shares a topic’s partitions among its members; each partition is read by one member of the group. More consumers than partitions leaves some idle.',
    'Consumers store committed offsets in the internal `__consumer_offsets` topic, so a restarted consumer resumes from its last commit. Modern Kafka runs in KRaft mode without ZooKeeper.',
  ],
  syntax: [
    {
      title: 'Creating and inspecting a topic',
      level: 'beginner',
      language: 'bash',
      code: `kafka-topics.sh --bootstrap-server localhost:9092 --create \\
  --topic orders --partitions 3 --replication-factor 1
kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group billing`,
    },
  ],
  examples: [
    {
      title: 'Topics as code in Spring',
      level: 'beginner',
      language: 'java',
      filename: 'TopicConfig.java',
      code: `@Configuration
public class TopicConfig {
  @Bean
  NewTopic orders() {
    return TopicBuilder.name("orders")
        .partitions(6)
        .replicas(3)
        .config(TopicConfig.RETENTION_MS_CONFIG, String.valueOf(Duration.ofDays(7).toMillis()))
        .build();
  }
}`,
      steps: [
        'With `spring-kafka`, Spring Boot’s `KafkaAdmin` creates declared `NewTopic` beans on startup if they do not exist.',
        'Six partitions allow up to six consumers in one group to work in parallel.',
        'Records are kept for seven days whether or not they were consumed.',
      ],
    },
    {
      title: 'Reading a consumer group description',
      level: 'intermediate',
      language: 'text',
      code: `GROUP    TOPIC   PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG  CONSUMER-ID
billing  orders  0          1520            1520            0    billing-1
billing  orders  1          1498            1611            113  billing-2
billing  orders  2          1533            1533            0    billing-1`,
      steps: [
        'CURRENT-OFFSET is the group’s last committed position; LOG-END-OFFSET is the newest record.',
        'LAG is the difference: partition 1 has 113 unprocessed records.',
        'Consumer billing-1 owns two partitions and billing-2 owns one, because three partitions are shared by two members.',
      ],
    },
    {
      title: 'Keys, partitions and per-key ordering',
      level: 'advanced',
      language: 'java',
      filename: 'Partitioning.java',
      runnable: true,
      code: `import java.util.*;

public class Partitioning {
  // Kafka uses murmur2; a simple stable hash shows the same idea
  static int partitionFor(String key, int partitions) {
    int hash = 0;
    for (char c : key.toCharArray()) hash = hash * 31 + c;
    return Math.abs(hash % partitions);
  }

  public static void main(String[] args) {
    String[][] events = {
      {"order-7", "CREATED"}, {"order-9", "CREATED"}, {"order-7", "PAID"},
      {"order-9", "PAID"}, {"order-7", "SHIPPED"}
    };
    Map<Integer, List<String>> partitions = new TreeMap<>();
    for (String[] e : events) {
      int p = partitionFor(e[0], 3);
      partitions.computeIfAbsent(p, k -> new ArrayList<>()).add(e[0] + ":" + e[1]);
    }
    partitions.forEach((p, log) -> System.out.println("partition " + p + " " + log));
  }
}`,
      output: `partition 0 [order-9:CREATED, order-9:PAID]
partition 2 [order-7:CREATED, order-7:PAID, order-7:SHIPPED]`,
      steps: [
        'Every event for one order has the same key, so it lands in the same partition.',
        'Within that partition, CREATED, PAID and SHIPPED stay in order for each order.',
        'Different orders may share or not share a partition; there is no ordering between them, and that is fine.',
      ],
    },
  ],
  lineByLine: [
    { code: 'TopicBuilder.name("orders").partitions(6).replicas(3)', note: 'Parallelism comes from partitions; durability from replicas.' },
    { code: 'LAG 113', note: 'Records written but not yet processed by the group on that partition.' },
    { code: 'partitionFor(e[0], 3)', note: 'Same key, same partition, so per-key order is preserved.' },
  ],
  realWorld: [
    'Order, payment and shipment events shared between many services without point-to-point calls.',
    'Clickstream and audit logs that analytics jobs read and replay independently.',
  ],
  mistakes: [
    { mistake: 'Expecting ordering across a whole topic.', fix: 'Key records by the entity whose events must stay ordered.' },
    { mistake: 'Adding consumers beyond the partition count to go faster.', fix: 'Increase partitions (planned carefully, as key placement changes) or speed up processing.' },
    { mistake: 'Treating Kafka as a queue that deletes messages once read.', fix: 'Records stay until retention expires; consumers track their own offsets.' },
  ],
  bestPractices: [
    'Choose the partition count with future consumer parallelism in mind.',
    'Use replication factor 3 and `min.insync.replicas=2` for important topics.',
    'Monitor consumer lag per group and partition.',
  ],
  interview: [
    { level: 'beginner', question: 'What are topics, partitions and offsets in Kafka?', answer: 'A topic is a named stream of records. It is split into partitions, each an ordered append-only log. An offset is a record’s position in its partition.' },
    { level: 'beginner', question: 'How is Kafka different from a traditional message queue?', answer: 'Kafka keeps records for a retention period instead of deleting them when consumed. Many consumer groups can read the same data independently and replay it from any offset.' },
    { level: 'intermediate', question: 'How does Kafka guarantee ordering?', answer: 'Only within a partition. Records with the same key go to the same partition, so events for one entity stay in order if they share a key.' },
    { level: 'intermediate', question: 'What is a consumer group?', answer: 'A set of consumers sharing a group id. Kafka assigns each partition to exactly one member, so the group processes a topic in parallel and each record once per group.' },
    { level: 'advanced', question: 'What do replication factor, acks=all and min.insync.replicas do together?', answer: 'Replication keeps copies on several brokers. With `acks=all` the leader waits for all in-sync replicas, and `min.insync.replicas` sets how many must be in sync for a write to succeed, so acknowledged data survives a broker loss.' },
    { level: 'scenario', question: 'You have 4 partitions and scale your consumer to 8 pods but throughput does not change. Why?', answer: 'Only four consumers in the group can own partitions; the other four are idle. Increase partitions or make each consumer process faster.' },
    { level: 'production', question: 'Consumer lag on one partition keeps growing while others are near zero. What do you investigate?', answer: 'A hot key sending most traffic to that partition, a slow or stuck consumer instance owning it, or a poison record being retried. Check key distribution and that consumer’s logs and processing time.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Local Kafka', task: 'Run Kafka in KRaft mode with Docker, create a 3-partition topic and produce and consume with the CLI.', expected: 'Messages appear in the console consumer.' },
    { level: 'intermediate', title: 'Group sharing', task: 'Start two console consumers in one group and one in another group.', expected: 'The first group splits records; the second receives all of them.' },
    { level: 'advanced', title: 'Ordering by key', task: 'Produce order events with and without keys and compare the order seen by consumers.', expected: 'Only keyed events keep per-order ordering.' },
  ],
  quiz: [
    { question: 'Where is ordering guaranteed?', options: ['Across a topic', 'Within a partition', 'Across a cluster'], answer: 1, explanation: 'Each partition is an ordered log; there is no global order.' },
    { question: 'Six partitions and eight consumers in one group gives…', options: ['Eight active consumers', 'Six active, two idle', 'An error'], answer: 1, explanation: 'Each partition goes to one consumer in a group.' },
    { question: 'What decides a record’s partition by default?', options: ['The hash of its key', 'Its size', 'The consumer'], answer: 0, explanation: 'The default partitioner hashes the key; records without keys are spread across partitions.' },
  ],
  diagrams: [],
};
