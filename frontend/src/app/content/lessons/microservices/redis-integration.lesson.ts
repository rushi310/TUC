import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'redis-integration',
  title: 'Redis Integration with Spring Boot',
  level: 'intermediate',
  minutes: 14,
  summary: 'Connect a Spring Boot service to Redis with Spring Data Redis and Lettuce: data types, RedisTemplate and StringRedisTemplate, JSON serialization, expiry, connection settings and the operational limits of an in-memory store.',

  definition: [
    'Redis is an in-memory key-value data store. Each key holds a typed value: string, hash, list, set, sorted set or stream, and any key can expire after a time-to-live (TTL).',
    'Spring Data Redis (`spring-boot-starter-data-redis`) auto-configures a Lettuce connection factory, `RedisTemplate<Object, Object>` and `StringRedisTemplate` from `spring.data.redis.*` properties.',
  ],
  why: [
    'Reads from memory take well under a millisecond, so Redis absorbs repeated reads that would otherwise hit a database or a slow API.',
    'Because every instance of a service talks to the same Redis, it is a natural place for shared state such as caches, sessions, rate-limit counters and locks.',
  ],
  internals: [
    'Redis executes commands on a single main thread, so each command is atomic. Multi-step logic needs `MULTI`/`EXEC` or a Lua script to stay atomic.',
    'Lettuce is the default client. It is non-blocking and thread-safe, so one shared connection serves many threads.',
    'The default `RedisTemplate` uses JDK serialization, which produces unreadable binary keys. Configure `StringRedisSerializer` for keys and a JSON serializer for values.',
    'Memory is the limit. When `maxmemory` is reached Redis evicts keys according to `maxmemory-policy`, such as `allkeys-lru`, or rejects writes with `noeviction`.',
  ],
  syntax: [
    {
      title: 'Starter and connection properties',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `spring:
  data:
    redis:
      host: localhost
      port: 6379
      timeout: 500ms`,
    },
  ],
  examples: [
    {
      title: 'Strings with expiry',
      level: 'beginner',
      language: 'java',
      filename: 'OtpStore.java',
      code: `@Service
public class OtpStore {
  private final StringRedisTemplate redis;

  public OtpStore(StringRedisTemplate redis) { this.redis = redis; }

  public void save(String phone, String code) {
    redis.opsForValue().set("otp:" + phone, code, Duration.ofMinutes(5));
  }

  public Optional<String> find(String phone) {
    return Optional.ofNullable(redis.opsForValue().get("otp:" + phone));
  }
}`,
      output: `redis-cli> GET otp:+911234567890
"482913"
redis-cli> TTL otp:+911234567890
(integer) 297`,
      steps: [
        '`opsForValue()` works with Redis strings; the overload with a `Duration` runs `SET key value EX 300`.',
        'Keys use a `prefix:id` naming convention so they are readable and easy to scan.',
        'After five minutes Redis deletes the key by itself, so no cleanup job is needed.',
      ],
    },
    {
      title: 'JSON values with a configured template',
      level: 'intermediate',
      language: 'java',
      filename: 'RedisConfig.java',
      code: `@Configuration
public class RedisConfig {
  @Bean
  RedisTemplate<String, Product> productTemplate(RedisConnectionFactory factory) {
    RedisTemplate<String, Product> template = new RedisTemplate<>();
    template.setConnectionFactory(factory);
    template.setKeySerializer(new StringRedisSerializer());
    template.setValueSerializer(new Jackson2JsonRedisSerializer<>(Product.class));
    return template;
  }
}

// usage
productTemplate.opsForValue().set("product:42", new Product(42, "Keyboard", 1499));`,
      output: `redis-cli> GET product:42
"{\\"id\\":42,\\"name\\":\\"Keyboard\\",\\"price\\":1499}"`,
      steps: [
        'The key serializer stores `product:42` as plain text instead of JDK bytes.',
        'The typed JSON serializer writes readable JSON and reads it back as a `Product`.',
        'Readable values make debugging with `redis-cli` possible and avoid Java-only formats.',
      ],
    },
    {
      title: 'Hashes, sorted sets and an in-memory model',
      level: 'advanced',
      language: 'java',
      filename: 'Leaderboard.java',
      runnable: true,
      code: `import java.util.*;

public class Leaderboard {
  // Models a Redis sorted set: ZADD, ZINCRBY and ZREVRANGE
  private final Map<String, Integer> scores = new HashMap<>();

  void zincrby(String member, int delta) { scores.merge(member, delta, Integer::sum); }

  List<String> zrevrange(int count) {
    return scores.entrySet().stream()
        .sorted(Map.Entry.<String, Integer>comparingByValue().reversed()
            .thenComparing(Map.Entry.comparingByKey()))
        .limit(count)
        .map(e -> e.getKey() + "=" + e.getValue())
        .toList();
  }

  public static void main(String[] args) {
    Leaderboard board = new Leaderboard();
    board.zincrby("asha", 40);
    board.zincrby("ravi", 55);
    board.zincrby("meera", 30);
    board.zincrby("asha", 20);
    System.out.println(board.zrevrange(2));
  }
}`,
      output: `[asha=60, ravi=55]`,
      steps: [
        'A sorted set keeps members ordered by score; `ZINCRBY` adds to a score atomically on the server.',
        'In Spring the same calls are `opsForZSet().incrementScore(...)` and `reverseRangeWithScores(...)`.',
        'This plain-Java model shows the behaviour without a server; with Redis, ordering happens inside Redis, not in the JVM.',
      ],
    },
  ],
  lineByLine: [
    { code: 'StringRedisTemplate redis', note: 'A template whose keys and values are both plain strings.' },
    { code: 'redis.opsForValue().set(key, value, Duration.ofMinutes(5))', note: 'Writes a string with a TTL in one atomic command.' },
    { code: 'template.setKeySerializer(new StringRedisSerializer())', note: 'Stores keys as readable text instead of JDK serialized bytes.' },
  ],
  realWorld: [
    'One-time passwords and email verification codes stored with a short TTL.',
    'Leaderboards, view counters and "recently viewed" lists built from sorted sets and lists.',
  ],
  mistakes: [
    { mistake: 'Using the default `RedisTemplate` and finding keys like `\\xac\\xed\\x00\\x05t\\x00`.', fix: 'Configure `StringRedisSerializer` for keys and a JSON serializer for values.' },
    { mistake: 'Running `KEYS *` in production to find keys.', fix: 'Use `SCAN` with a pattern; `KEYS` blocks the single command thread while it walks every key.' },
    { mistake: 'Treating Redis as the only copy of important data.', fix: 'Keep the source of truth in a durable database, or enable persistence and replication deliberately.' },
  ],
  bestPractices: [
    'Give every key a namespace prefix and a TTL unless it must live forever.',
    'Set a short client timeout so a slow Redis does not hang request threads.',
    'Set `maxmemory` and an eviction policy that matches how the data is used.',
  ],
  interview: [
    { level: 'beginner', question: 'Which Redis data types are available and what is each typically used for?', answer: 'Strings for simple values and counters, hashes for objects with fields, lists for queues and recent items, sets for unique members, sorted sets for rankings, and streams for append-only event logs.' },
    { level: 'beginner', question: 'What is the difference between RedisTemplate and StringRedisTemplate?', answer: '`StringRedisTemplate` is a `RedisTemplate<String, String>` with string serializers for keys and values. `RedisTemplate` is generic and uses JDK serialization by default unless you configure serializers.' },
    { level: 'intermediate', question: 'Why are individual Redis commands atomic, and how do you make several commands atomic?', answer: 'Redis runs commands one at a time on a single main thread. For several commands, use `MULTI`/`EXEC` transactions or a Lua script, which runs without interleaving other commands.' },
    { level: 'intermediate', question: 'Why is Lettuce the default Redis client in Spring Boot?', answer: 'It is built on Netty, is non-blocking and its connections are thread-safe, so one connection can be shared by many threads and it also supports reactive APIs.' },
    { level: 'advanced', question: 'What happens when Redis reaches its maxmemory limit?', answer: 'It applies the configured `maxmemory-policy`: evict keys (for example least recently used across all keys, or only keys with a TTL) or, with `noeviction`, return errors on writes.' },
    { level: 'scenario', question: 'Your Redis latency spikes every few minutes and the slow log shows the KEYS command. What do you change?', answer: 'Replace `KEYS` with incremental `SCAN`, or better, keep an index of the keys you need in a set. `KEYS` walks the whole keyspace and blocks all other clients while it runs.' },
    { level: 'production', question: 'Redis becomes unreachable for thirty seconds. How should a service that only uses it as a cache behave?', answer: 'Fail fast with a short timeout, fall back to the database, log and count the failures, and avoid retry storms. The cache is an optimisation, so its outage should degrade latency, not availability.' },
  ],
  assignments: [
    { level: 'beginner', title: 'OTP store', task: 'Store and verify one-time codes in Redis with a five-minute TTL.', expected: 'Codes expire on their own and a used code is deleted.' },
    { level: 'intermediate', title: 'Readable JSON', task: 'Configure a typed RedisTemplate with string keys and JSON values for a `Product`.', expected: '`redis-cli GET` shows readable JSON.' },
    { level: 'advanced', title: 'Leaderboard API', task: 'Build top-10 and rank endpoints on a Redis sorted set.', expected: 'Scores update atomically under concurrent requests.' },
  ],
  quiz: [
    { question: 'Which command finds keys safely in production?', options: ['KEYS', 'SCAN', 'FLUSHALL'], answer: 1, explanation: '`SCAN` walks the keyspace in small steps without blocking the server.' },
    { question: 'What does the default RedisTemplate use to serialize values?', options: ['JSON', 'JDK serialization', 'Plain strings'], answer: 1, explanation: 'It uses `JdkSerializationRedisSerializer` unless you configure another serializer.' },
    { question: 'Which data type fits a leaderboard?', options: ['List', 'Sorted set', 'Hash'], answer: 1, explanation: 'A sorted set keeps members ordered by score and supports range queries.' },
  ],
  diagrams: [],
};
