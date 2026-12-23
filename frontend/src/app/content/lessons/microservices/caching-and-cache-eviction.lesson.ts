import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'caching-and-cache-eviction',
  title: 'Caching and Cache Eviction',
  level: 'intermediate',
  minutes: 15,
  summary: 'Use the Spring Cache abstraction with Redis: @Cacheable, @CachePut and @CacheEvict, cache-aside reads, TTLs per cache, key design, and the hard parts of caching such as stale data, stampedes and self-invocation.',

  definition: [
    'The Spring Cache abstraction lets you cache method results with annotations. `@EnableCaching` turns it on, and with Redis on the classpath Spring Boot configures a `RedisCacheManager`.',
    'Cache eviction removes entries that are no longer correct (`@CacheEvict`) or no longer worth keeping (TTL expiry and memory-based eviction).',
  ],
  why: [
    'Most applications read the same data far more often than they change it. Caching those reads cuts database load and response time.',
    'A cache is a copy, and copies go stale. Eviction rules decide how long users may see old data, so they are a business decision as much as a technical one.',
  ],
  internals: [
    'Annotations work through a Spring AOP proxy. A call from another method in the same class bypasses the proxy, so the cache is not used.',
    '`@Cacheable` checks the cache first and calls the method only on a miss. `@CachePut` always calls the method and stores the result. `@CacheEvict` removes one entry or, with `allEntries = true`, the whole cache.',
    'The default key is built from the method parameters; `key = "#id"` uses a SpEL expression. Redis keys look like `products::42`.',
    '`RedisCacheConfiguration.entryTtl(...)` sets expiry. Without a TTL entries never expire on their own.',
  ],
  syntax: [
    {
      title: 'Annotations on a service',
      level: 'beginner',
      language: 'java',
      code: `@Cacheable(cacheNames = "products", key = "#id")
public Product find(long id) { ... }

@CacheEvict(cacheNames = "products", key = "#product.id")
public Product update(Product product) { ... }`,
    },
  ],
  examples: [
    {
      title: 'Read-through caching with eviction on update',
      level: 'beginner',
      language: 'java',
      filename: 'ProductService.java',
      code: `@Service
public class ProductService {
  private final ProductRepository repository;

  public ProductService(ProductRepository repository) { this.repository = repository; }

  @Cacheable(cacheNames = "products", key = "#id")
  public Product find(long id) {
    return repository.findById(id).orElseThrow();
  }

  @CacheEvict(cacheNames = "products", key = "#product.id()")
  public Product update(Product product) {
    return repository.save(product);
  }
}`,
      output: `GET /products/42   -> SQL select ... (cache miss, 18 ms)
GET /products/42   -> no SQL (cache hit, 1 ms)
PUT /products/42   -> SQL update, entry products::42 evicted
GET /products/42   -> SQL select ... (cache miss, fresh data)`,
      steps: [
        'The first read misses, runs the query and stores the result under `products::42`.',
        'The second read is served from Redis without touching the database.',
        'The update evicts the entry so the next read loads the new value.',
      ],
    },
    {
      title: 'Per-cache TTLs',
      level: 'intermediate',
      language: 'java',
      filename: 'CacheConfig.java',
      code: `@Configuration
@EnableCaching
public class CacheConfig {
  @Bean
  RedisCacheManagerBuilderCustomizer ttls() {
    RedisCacheConfiguration base = RedisCacheConfiguration.defaultCacheConfig()
        .serializeValuesWith(RedisSerializationContext.SerializationPair
            .fromSerializer(new GenericJackson2JsonRedisSerializer()))
        .disableCachingNullValues();
    return builder -> builder
        .cacheDefaults(base.entryTtl(Duration.ofMinutes(10)))
        .withCacheConfiguration("prices", base.entryTtl(Duration.ofSeconds(30)));
  }
}`,
      steps: [
        'All caches default to a ten-minute TTL and store JSON.',
        'Prices change often, so the `prices` cache keeps entries for thirty seconds only.',
        'Not caching nulls prevents a missing record from being remembered as missing for ten minutes.',
      ],
    },
    {
      title: 'Cache-aside with TTL, modelled in plain Java',
      level: 'advanced',
      language: 'java',
      filename: 'CacheAside.java',
      runnable: true,
      code: `import java.util.*;

public class CacheAside {
  record Entry(String value, long expiresAt) {}

  private final Map<String, Entry> cache = new HashMap<>();
  private final Map<String, String> database = new HashMap<>(Map.of("42", "Keyboard"));
  private long now = 0;
  private int dbReads = 0;

  String get(String id) {
    Entry e = cache.get(id);
    if (e != null && e.expiresAt() > now) return e.value() + " (hit)";
    dbReads++;
    String value = database.get(id);
    cache.put(id, new Entry(value, now + 30));
    return value + " (miss)";
  }

  void update(String id, String value) {
    database.put(id, value);
    cache.remove(id); // evict instead of updating the copy
  }

  public static void main(String[] args) {
    CacheAside c = new CacheAside();
    System.out.println(c.get("42"));
    System.out.println(c.get("42"));
    c.update("42", "Mechanical keyboard");
    System.out.println(c.get("42"));
    c.now = 31;
    System.out.println(c.get("42"));
    System.out.println("database reads: " + c.dbReads);
  }
}`,
      output: `Keyboard (miss)
Keyboard (hit)
Mechanical keyboard (miss)
Mechanical keyboard (miss)
database reads: 3`,
      steps: [
        'A hit returns the cached copy; a miss reads the database and stores the value with an expiry time.',
        'The update writes the database first and then deletes the cached copy.',
        'At time 31 the entry is older than its 30-second TTL, so it is treated as a miss.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Cacheable(cacheNames = "products", key = "#id")', note: 'Return the cached value for this id, or call the method and cache its result.' },
    { code: '@CacheEvict(cacheNames = "products", key = "#product.id()")', note: 'Remove the entry after the method succeeds.' },
    { code: '.entryTtl(Duration.ofMinutes(10))', note: 'Entries expire after ten minutes even if nobody evicts them.' },
  ],
  realWorld: [
    'Product catalogues and configuration that change rarely but are read on every page.',
    'Expensive aggregate queries for dashboards, cached for a minute to absorb refreshes.',
  ],
  mistakes: [
    { mistake: 'Calling a `@Cacheable` method from another method in the same bean and expecting a cache hit.', fix: 'Call it through another bean, or move the cached method into its own service, because self-invocation skips the proxy.' },
    { mistake: 'Caching without any TTL.', fix: 'Always set a TTL so a missed eviction heals itself eventually.' },
    { mistake: 'Updating the cached value in place on every write from several instances.', fix: 'Prefer evicting on write; concurrent puts can leave an older value in the cache.' },
  ],
  bestPractices: [
    'Cache data that is read often, changes rarely and can tolerate brief staleness.',
    'Write to the database first, then evict the cache entry.',
    'Monitor hit ratio and eviction counts; a cache with a low hit ratio only adds latency.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between @Cacheable, @CachePut and @CacheEvict?', answer: '`@Cacheable` skips the method on a hit, `@CachePut` always runs the method and stores its result, and `@CacheEvict` removes entries from the cache.' },
    { level: 'beginner', question: 'What does the cache-aside pattern mean?', answer: 'The application checks the cache first; on a miss it loads from the database and stores the value in the cache. Writes go to the database and the cached entry is evicted.' },
    { level: 'intermediate', question: 'Why does a @Cacheable method sometimes run every time even though caching is enabled?', answer: 'Usually because it is called from inside the same class, which bypasses the Spring proxy. Other causes are a key that changes on every call or `@EnableCaching` missing.' },
    { level: 'intermediate', question: 'Why is evicting usually safer than updating the cache on writes?', answer: 'Two concurrent writers can put values in a different order than they committed to the database, leaving a stale value. Eviction forces the next read to load the committed value.' },
    { level: 'advanced', question: 'What is a cache stampede and how can you prevent it?', answer: 'Many requests miss the same hot key at once, often when it expires, and all hit the database. Prevent it with `@Cacheable(sync = true)` or a lock per key, jittered TTLs and refreshing hot keys early.' },
    { level: 'scenario', question: 'Users see an old product price for ten minutes after an admin changes it. What do you check?', answer: 'That the update path evicts the right cache name and key, that the eviction runs after a successful commit, that no other service caches the same data locally, and that the TTL fits the business rule.' },
    { level: 'production', question: 'After a deploy the Redis hit ratio drops to zero but nothing errors. What could have happened?', answer: 'The key format or serializer changed, so new code cannot read old entries, or the cache name changed. Version cache names deliberately and watch hit ratio as a deployment health metric.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Cache a lookup', task: 'Cache `findById` for a product service and evict on update and delete.', expected: 'Logs show one SQL query for repeated reads.' },
    { level: 'intermediate', title: 'TTL per cache', task: 'Configure ten minutes by default and thirty seconds for prices.', expected: '`redis-cli TTL` shows the expected values.' },
    { level: 'advanced', title: 'Stampede test', task: 'Fire 100 concurrent requests at an expired key with and without `sync = true`.', expected: 'With sync, the database is queried once.' },
  ],
  quiz: [
    { question: 'Which annotation always executes the method?', options: ['@Cacheable', '@CachePut', '@CacheEvict(beforeInvocation = true)'], answer: 1, explanation: '`@CachePut` runs the method every time and then stores the result.' },
    { question: 'Why might a cached method be called on every request?', options: ['Redis is too fast', 'Self-invocation bypasses the proxy', 'TTL is too long'], answer: 1, explanation: 'Annotations are applied by a proxy that internal calls do not pass through.' },
    { question: 'What reduces many simultaneous misses on one key?', options: ['Removing the TTL', '@Cacheable(sync = true)', 'Using KEYS'], answer: 1, explanation: 'With `sync = true` only one thread loads the value while others wait for it.' },
  ],
  diagrams: [],
};
