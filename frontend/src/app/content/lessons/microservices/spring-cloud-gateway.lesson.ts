import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'spring-cloud-gateway',
  title: 'Spring Cloud Gateway',
  level: 'advanced',
  minutes: 15,
  summary: 'Put one entry point in front of your services with Spring Cloud Gateway: routes, predicates and filters, lb:// URIs with discovery, path rewriting, central JWT validation, request rate limiting with Redis and custom global filters.',

  definition: [
    'An API gateway is a single entry point that receives client requests and routes them to backend services, applying shared concerns such as authentication, rate limiting and CORS on the way.',
    'Spring Cloud Gateway builds this on Spring. A route has an id, a destination URI, predicates that decide whether a request matches and filters that change the request or response.',
  ],
  why: [
    'Clients should not know how many services exist or where they run; the gateway gives them one stable host.',
    'Cross-cutting rules are written once at the edge instead of being repeated, and possibly forgotten, in every service.',
  ],
  internals: [
    'The classic gateway runs on Spring WebFlux and Netty (`spring-cloud-starter-gateway`); a Spring MVC variant also exists. Do not mix blocking code into the reactive one.',
    'Predicates match on path, host, method, headers, query parameters or time. The first matching route wins.',
    'A `lb://catalog-service` URI resolves the service through discovery and the load balancer.',
    '`RequestRateLimiter` uses a Redis token bucket keyed by a `KeyResolver` bean, for example the user id.',
  ],
  syntax: [
    {
      title: 'A route in YAML',
      level: 'beginner',
      language: 'yaml',
      code: `spring:
  cloud:
    gateway:
      routes:
        - id: catalog
          uri: lb://catalog-service
          predicates:
            - Path=/api/catalog/**
          filters:
            - StripPrefix=2`,
    },
  ],
  examples: [
    {
      title: 'Routing two services',
      level: 'beginner',
      language: 'yaml',
      filename: 'gateway/application.yml',
      code: `spring:
  cloud:
    gateway:
      routes:
        - id: catalog
          uri: lb://catalog-service
          predicates:
            - Path=/api/catalog/**
          filters:
            - StripPrefix=2
        - id: orders
          uri: lb://order-service
          predicates:
            - Path=/api/orders/**
            - Method=GET,POST
          filters:
            - StripPrefix=1`,
      output: `GET  /api/catalog/products/42 -> catalog-service  GET /products/42
POST /api/orders              -> order-service    POST /orders
DELETE /api/orders/7          -> 404 (no route matches the method)`,
      steps: [
        '`StripPrefix=2` removes `/api/catalog`, so the catalog service sees its own paths.',
        'The orders route also matches on method; a DELETE matches no route.',
        '`lb://` hands instance selection to the load balancer and discovery.',
      ],
    },
    {
      title: 'Central JWT validation and rate limiting',
      level: 'intermediate',
      language: 'java',
      filename: 'GatewaySecurity.java',
      code: `@Configuration
@EnableWebFluxSecurity
public class GatewaySecurity {
  @Bean
  SecurityWebFilterChain security(ServerHttpSecurity http) {
    return http
        .csrf(ServerHttpSecurity.CsrfSpec::disable)
        .authorizeExchange(ex -> ex
            .pathMatchers("/api/catalog/**").permitAll()
            .anyExchange().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
        .build();
  }

  @Bean
  KeyResolver userKey() {
    return exchange -> exchange.getPrincipal().map(Principal::getName).defaultIfEmpty("anonymous");
  }
}

# route filter in application.yml
#   - name: RequestRateLimiter
#     args:
#       redis-rate-limiter.replenishRate: 10
#       redis-rate-limiter.burstCapacity: 20
#       key-resolver: "#{@userKey}"`,
      steps: [
        'The gateway validates JWTs once at the edge using the reactive security DSL.',
        'Catalog browsing is public; everything else needs a valid token.',
        'The rate limiter keys buckets by user name and stores them in Redis, so all gateway instances share them.',
        'Backend services should still check authorization for their own data; the gateway is not the only line of defence.',
      ],
    },
    {
      title: 'A global filter that adds a correlation id',
      level: 'advanced',
      language: 'java',
      filename: 'CorrelationIdFilter.java',
      code: `@Component
public class CorrelationIdFilter implements GlobalFilter, Ordered {
  private static final String HEADER = "X-Correlation-Id";

  @Override
  public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
    String id = Optional.ofNullable(exchange.getRequest().getHeaders().getFirst(HEADER))
        .orElse(UUID.randomUUID().toString());
    ServerWebExchange mutated = exchange.mutate()
        .request(r -> r.header(HEADER, id))
        .build();
    mutated.getResponse().getHeaders().add(HEADER, id);
    return chain.filter(mutated);
  }

  @Override
  public int getOrder() { return Ordered.HIGHEST_PRECEDENCE; }
}`,
      output: `request:  GET /api/orders            (no header)
upstream: GET /orders  X-Correlation-Id: 3f2c9a1e-...
response: 200          X-Correlation-Id: 3f2c9a1e-...`,
      steps: [
        'Global filters run for every route; this one runs first because of its order.',
        'An incoming id is kept so a client can trace its own request; otherwise a new one is created.',
        'Every downstream log line can include the id, which ties one request together across services.',
      ],
    },
  ],
  lineByLine: [
    { code: 'uri: lb://catalog-service', note: 'Route to whichever healthy instance discovery returns.' },
    { code: '- Path=/api/catalog/**', note: 'A predicate: the route applies only when the path matches.' },
    { code: '- StripPrefix=2', note: 'Remove the first two path segments before forwarding.' },
  ],
  realWorld: [
    'Mobile and web clients calling one `api.example.com` host that fans out to many services.',
    'Per-customer rate limits and API-key checks for a public developer API.',
  ],
  mistakes: [
    { mistake: 'Calling blocking JDBC or `RestTemplate` code inside a reactive gateway filter.', fix: 'Keep gateway filters non-blocking, or use the Spring MVC gateway variant if blocking code is unavoidable.' },
    { mistake: 'Putting business logic in the gateway.', fix: 'Keep the gateway to routing and cross-cutting concerns; business rules belong in services.' },
    { mistake: 'Trusting that only the gateway can reach backend services.', fix: 'Restrict network access to services and still authorise requests inside each service.' },
  ],
  bestPractices: [
    'Run at least two gateway instances behind a load balancer; it is on every request path.',
    'Set route timeouts and circuit breaker filters so one slow service cannot exhaust the gateway.',
    'Propagate a correlation id and trace context through every route.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an API gateway responsible for?', answer: 'Being the single entry point: routing requests to services and applying shared concerns such as authentication, rate limiting, CORS, logging and request rewriting.' },
    { level: 'beginner', question: 'What are routes, predicates and filters in Spring Cloud Gateway?', answer: 'A route maps matching requests to a destination URI. Predicates decide if a request matches the route. Filters modify the request before forwarding or the response after.' },
    { level: 'intermediate', question: 'What does the lb:// scheme mean in a gateway route URI?', answer: 'The host is a service id. The gateway resolves it through discovery and Spring Cloud LoadBalancer to a live instance for each request.' },
    { level: 'intermediate', question: 'How does the RequestRateLimiter filter decide which bucket a request uses?', answer: 'A `KeyResolver` bean returns a key such as the user name, API key or IP. Each key gets its own Redis token bucket with the configured replenish rate and burst capacity.' },
    { level: 'advanced', question: 'Why must Spring Cloud Gateway filters avoid blocking calls?', answer: 'The reactive gateway runs on a small number of Netty event-loop threads. A blocking call holds one of them, so a few slow calls can stall all traffic through the gateway.' },
    { level: 'scenario', question: 'One slow backend makes the whole gateway slow for every route. What do you add?', answer: 'Per-route response timeouts, a circuit breaker filter with a fallback for that route, connection pool limits, and check that no filter blocks the event loop.' },
    { level: 'production', question: 'Should backend services trust user identity headers set by the gateway?', answer: 'Only if services are unreachable except through the gateway and the gateway strips client-supplied copies of those headers. Safer is forwarding the signed JWT so each service verifies it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Two routes', task: 'Route `/api/catalog/**` and `/api/orders/**` to two services through discovery.', expected: 'Both work through the gateway port only.' },
    { level: 'intermediate', title: 'Edge security', task: 'Validate JWTs at the gateway and rate-limit authenticated users with Redis.', expected: 'Unauthenticated order requests get 401; bursts over the limit get 429.' },
    { level: 'advanced', title: 'Correlation ids', task: 'Add the global filter and log the id in two downstream services.', expected: 'One id links the gateway and service logs for a request.' },
  ],
  quiz: [
    { question: 'What does StripPrefix=1 do to /api/orders/7?', options: ['/orders/7', '/api/7', '/7'], answer: 0, explanation: 'It removes the first path segment, `/api`.' },
    { question: 'Which bean decides the rate-limit key?', options: ['KeyResolver', 'RouteLocator', 'GlobalFilter'], answer: 0, explanation: 'The `KeyResolver` returns the key for each request.' },
    { question: 'Which runtime does the classic Spring Cloud Gateway use?', options: ['Servlet and Tomcat', 'WebFlux and Netty', 'Jakarta EE EJB'], answer: 1, explanation: 'The classic gateway is reactive, built on WebFlux and Netty.' },
  ],
  diagrams: [],
};
