import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'distributed-rate-limiting',
  title: 'Distributed Rate Limiting',
  level: 'advanced',
  minutes: 16,
  summary: 'Limit requests per client across many service instances with Redis: fixed windows, sliding windows and token buckets, atomic Lua scripts, 429 responses with Retry-After, and choosing keys and limits that are fair and hard to bypass.',

  definition: [
    'Rate limiting caps how many requests a client may make in a period. Distributed rate limiting keeps that count in a shared store, usually Redis, so the limit holds no matter which instance receives the request.',
    'Common algorithms are the fixed window counter, the sliding window and the token bucket, which allows short bursts while enforcing an average rate.',
  ],
  why: [
    'A limit kept in each instance’s memory multiplies with the number of instances and resets on every deploy.',
    'Limits protect databases and paid third-party APIs, slow down credential stuffing, and keep one noisy client from hurting everyone else.',
  ],
  internals: [
    'A fixed window uses `INCR key` and sets `EXPIRE` on the first hit. It is simple but allows up to twice the limit across a window boundary.',
    'A sliding window log stores timestamps in a sorted set and removes those older than the window, which is accurate but uses more memory.',
    'A token bucket stores tokens and the last refill time. Each request refills by elapsed time, then takes a token if one is available.',
    'Read-then-write logic must run atomically, so it is written as a Lua script executed with `EVAL`; Redis runs scripts without interleaving other commands.',
  ],
  syntax: [
    {
      title: 'Fixed window with INCR and EXPIRE',
      level: 'beginner',
      language: 'bash',
      code: `INCR rate:user:17:202612231015
EXPIRE rate:user:17:202612231015 60 NX`,
    },
  ],
  examples: [
    {
      title: 'Fixed window filter',
      level: 'beginner',
      language: 'java',
      filename: 'RateLimitFilter.java',
      code: `@Component
public class RateLimitFilter extends OncePerRequestFilter {
  private static final int LIMIT = 100;
  private final StringRedisTemplate redis;

  public RateLimitFilter(StringRedisTemplate redis) { this.redis = redis; }

  @Override
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
      throws ServletException, IOException {
    long minute = System.currentTimeMillis() / 60_000;
    String key = "rate:" + clientId(req) + ":" + minute;
    Long count = redis.opsForValue().increment(key);
    if (count != null && count == 1) redis.expire(key, Duration.ofSeconds(60));
    if (count != null && count > LIMIT) {
      res.setStatus(429);
      res.setHeader("Retry-After", "60");
      return;
    }
    chain.doFilter(req, res);
  }
}`,
      output: `requests 1-100 in this minute -> passed to the controller
request 101                    -> 429 Too Many Requests, Retry-After: 60`,
      steps: [
        'The key contains the client and the current minute, so each minute gets a new counter.',
        '`INCR` is atomic, so two instances cannot both read 99 and write 100.',
        'The first increment sets the expiry so old counters disappear.',
      ],
    },
    {
      title: 'Token bucket as an atomic Lua script',
      level: 'intermediate',
      language: 'java',
      filename: 'TokenBucketLimiter.java',
      code: `private static final RedisScript<Long> TOKEN_BUCKET = RedisScript.of("""
    local tokens = tonumber(redis.call('HGET', KEYS[1], 'tokens') or ARGV[1])
    local last = tonumber(redis.call('HGET', KEYS[1], 'ts') or ARGV[3])
    local refill = (tonumber(ARGV[3]) - last) * tonumber(ARGV[2]) / 1000
    tokens = math.min(tonumber(ARGV[1]), tokens + refill)
    local allowed = 0
    if tokens >= 1 then tokens = tokens - 1; allowed = 1 end
    redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', ARGV[3])
    redis.call('PEXPIRE', KEYS[1], 60000)
    return allowed
    """, Long.class);

public boolean tryAcquire(String client) {
  Long ok = redis.execute(TOKEN_BUCKET, List.of("bucket:" + client),
      "10", "5", String.valueOf(System.currentTimeMillis()));
  return ok != null && ok == 1L;
}`,
      steps: [
        'ARGV holds the capacity (10), the refill rate per second (5) and the current time in milliseconds.',
        'The script refills by elapsed time, caps at capacity and takes one token if possible.',
        'Because the whole script is atomic, concurrent requests on different instances never double-spend a token.',
      ],
    },
    {
      title: 'Token bucket behaviour',
      level: 'advanced',
      language: 'java',
      filename: 'TokenBucket.java',
      runnable: true,
      code: `public class TokenBucket {
  private final double capacity;
  private final double refillPerSecond;
  private double tokens;
  private long lastMillis;

  TokenBucket(double capacity, double refillPerSecond, long now) {
    this.capacity = capacity;
    this.refillPerSecond = refillPerSecond;
    this.tokens = capacity;
    this.lastMillis = now;
  }

  boolean tryAcquire(long now) {
    tokens = Math.min(capacity, tokens + (now - lastMillis) * refillPerSecond / 1000.0);
    lastMillis = now;
    if (tokens >= 1) { tokens -= 1; return true; }
    return false;
  }

  public static void main(String[] args) {
    TokenBucket bucket = new TokenBucket(3, 1, 0);
    StringBuilder burst = new StringBuilder();
    for (int i = 0; i < 5; i++) burst.append(bucket.tryAcquire(0) ? "Y" : "N");
    System.out.println("burst at t=0s:  " + burst);
    System.out.println("t=1s: " + bucket.tryAcquire(1000));
    System.out.println("t=1.5s: " + bucket.tryAcquire(1500));
    System.out.println("t=4s: " + bucket.tryAcquire(4000) + " " + bucket.tryAcquire(4000) + " " + bucket.tryAcquire(4000) + " " + bucket.tryAcquire(4000));
  }
}`,
      output: `burst at t=0s:  YYYNN
t=1s: true
t=1.5s: false
t=4s: true true true false`,
      steps: [
        'A full bucket of three tokens allows a burst of three; the fourth and fifth calls are rejected.',
        'After one second one token has refilled; half a second later only half a token exists, which is not enough.',
        'By four seconds the half token plus 2.5 new tokens fill the bucket to its capacity of three, so three calls pass and the fourth is rejected.',
      ],
    },
  ],
  lineByLine: [
    { code: 'redis.opsForValue().increment(key)', note: 'Atomic INCR shared by all instances.' },
    { code: 'res.setStatus(429); res.setHeader("Retry-After", "60")', note: 'Tell the client it is limited and when to try again.' },
    { code: 'redis.execute(TOKEN_BUCKET, List.of(key), ...)', note: 'Runs the read-modify-write logic as one atomic Lua script.' },
  ],
  realWorld: [
    'Public APIs that give each API key a request budget per minute and per day.',
    'Login and OTP endpoints limited per account and per IP to slow brute-force attacks.',
  ],
  mistakes: [
    { mistake: 'Keeping counters in an in-memory map on each instance.', fix: 'Store counters in Redis so the limit is shared and survives restarts.' },
    { mistake: 'Doing GET, compare and SET as separate commands.', fix: 'Use INCR or a Lua script so the check and update happen atomically.' },
    { mistake: 'Keying limits only by IP address.', fix: 'Prefer the authenticated user or API key and add IP limits as a second layer, because many users can share one IP.' },
  ],
  bestPractices: [
    'Return 429 with `Retry-After` and, where useful, `RateLimit-*` headers.',
    'Decide in advance whether to fail open or closed when Redis is down, and document it.',
    'Apply stricter limits to expensive and security-sensitive endpoints.',
  ],
  interview: [
    { level: 'beginner', question: 'What HTTP status should a rate-limited request receive?', answer: '429 Too Many Requests, ideally with a `Retry-After` header saying when the client may try again.' },
    { level: 'beginner', question: 'Why does an in-memory rate limiter fail once a service has several instances?', answer: 'Each instance counts separately, so the real limit becomes the limit times the number of instances, and counters reset on every restart.' },
    { level: 'intermediate', question: 'What is the weakness of a fixed window counter?', answer: 'A client can send the full limit at the end of one window and again at the start of the next, so up to twice the limit passes in a short span.' },
    { level: 'intermediate', question: 'How does a token bucket allow bursts but still enforce an average rate?', answer: 'The bucket holds up to a capacity of tokens and refills at a fixed rate. A full bucket allows a burst up to its capacity, then requests are limited to the refill rate.' },
    { level: 'advanced', question: 'Why are Lua scripts used for Redis rate limiters?', answer: 'A limiter must read state, decide and write state without another client changing it in between. Redis executes a script atomically, so the whole decision is race-free.' },
    { level: 'scenario', question: 'Many students behind one college network get 429 errors from your API. How do you fix the limiter?', answer: 'Key the main limit by authenticated user or API key instead of IP, keep a much higher IP-level limit for abuse protection, and allow bursts with a token bucket.' },
    { level: 'production', question: 'Redis is down. Should your rate limiter fail open or fail closed?', answer: 'It depends on the endpoint. Most read APIs fail open to stay available, while login, OTP and costly endpoints may fail closed or fall back to a local conservative limiter. Alert either way.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Fixed window', task: 'Limit `/api/search` to 30 requests per minute per user with INCR and EXPIRE.', expected: 'Request 31 returns 429 with Retry-After.' },
    { level: 'intermediate', title: 'Token bucket', task: 'Implement the Lua token bucket and test it from two running instances.', expected: 'The combined rate matches the configured rate.' },
    { level: 'advanced', title: 'Login protection', task: 'Add per-account and per-IP limits to login with different thresholds.', expected: 'A password-spraying script is slowed without blocking a shared office IP.' },
  ],
  quiz: [
    { question: 'Which algorithm naturally allows short bursts?', options: ['Fixed window', 'Token bucket', 'Hard-coded sleep'], answer: 1, explanation: 'Stored tokens can be spent quickly, then refill at the configured rate.' },
    { question: 'Why use a Lua script?', options: ['It is faster to write', 'It runs atomically in Redis', 'It avoids network calls entirely'], answer: 1, explanation: 'Redis runs the script without interleaving other commands, so the logic is race-free.' },
    { question: 'Which header tells a client when to retry?', options: ['Retry-After', 'Cache-Control', 'Location'], answer: 0, explanation: '`Retry-After` gives the delay in seconds or an HTTP date.' },
  ],
  diagrams: [],
};
