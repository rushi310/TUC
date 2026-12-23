import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'openfeign',
  title: 'Inter-service Communication with OpenFeign',
  level: 'advanced',
  minutes: 14,
  summary: 'Call other services through declarative HTTP clients with Spring Cloud OpenFeign: @FeignClient interfaces, discovery and load balancing, timeouts, error decoders, forwarding auth and correlation headers, and when to prefer Spring HTTP interfaces.',

  definition: [
    'OpenFeign turns a Java interface annotated with Spring MVC annotations into an HTTP client. Spring Cloud OpenFeign creates the implementation at runtime.',
    'A `@FeignClient(name = "catalog-service")` resolves the name through discovery and the load balancer, so callers use only the service name.',
  ],
  why: [
    'Writing request building, URL encoding and JSON mapping by hand for every call is repetitive and easy to get wrong.',
    'An interface also documents the remote API in one place and is easy to replace with a stub in tests.',
  ],
  internals: [
    '`@EnableFeignClients` scans for interfaces; each becomes a proxy bean that builds requests from the method annotations.',
    'Non-2xx responses become `FeignException` subclasses unless an `ErrorDecoder` maps them to your own exceptions.',
    'Timeouts are set per client with `spring.cloud.openfeign.client.config.<name>.connect-timeout` and `read-timeout`.',
    'A `RequestInterceptor` adds headers to every outgoing request, such as the caller’s bearer token or a correlation id.',
  ],
  syntax: [
    {
      title: 'A Feign client interface',
      level: 'beginner',
      language: 'java',
      code: `@FeignClient(name = "catalog-service")
public interface CatalogClient {
  @GetMapping("/products/{id}")
  ProductView product(@PathVariable("id") long id);
}`,
    },
  ],
  examples: [
    {
      title: 'Enabling and using a client',
      level: 'beginner',
      language: 'java',
      filename: 'OrderApplication.java',
      code: `@SpringBootApplication
@EnableFeignClients
public class OrderApplication {
  public static void main(String[] args) { SpringApplication.run(OrderApplication.class, args); }
}

@Service
public class PricingService {
  private final CatalogClient catalog;

  public PricingService(CatalogClient catalog) { this.catalog = catalog; }

  public long priceOf(long productId, int quantity) {
    return catalog.product(productId).price() * quantity;
  }
}`,
      output: `GET http://catalog-service/products/42 -> resolved to 10.0.3.17:8082
200 {"id":42,"name":"Keyboard","price":1499,"available":true}`,
      steps: [
        '`@EnableFeignClients` finds the `CatalogClient` interface and creates a bean.',
        'The service injects the interface like any other bean.',
        'Each call resolves `catalog-service` to a live instance and maps the JSON to `ProductView`.',
      ],
    },
    {
      title: 'Timeouts and a custom error decoder',
      level: 'intermediate',
      language: 'java',
      filename: 'CatalogFeignConfig.java',
      code: `# application.yml
# spring.cloud.openfeign.client.config.catalog-service.connect-timeout: 1000
# spring.cloud.openfeign.client.config.catalog-service.read-timeout: 2000

public class CatalogErrorDecoder implements ErrorDecoder {
  private final ErrorDecoder fallback = new ErrorDecoder.Default();

  @Override
  public Exception decode(String methodKey, Response response) {
    return switch (response.status()) {
      case 404 -> new ProductNotFoundException(methodKey);
      case 429, 503 -> new RetryableException(response.status(), "catalog busy",
          response.request().httpMethod(), (Long) null, response.request());
      default -> fallback.decode(methodKey, response);
    };
  }
}

@FeignClient(name = "catalog-service", configuration = CatalogFeignConfig.class)
public interface CatalogClient { /* ... */ }`,
      steps: [
        'Timeouts are explicit: one second to connect, two to read a response.',
        'A 404 becomes a domain exception the caller can turn into its own 404 or 422.',
        'A 429 or 503 is marked retryable so Feign’s retryer, or Resilience4j, may try again.',
      ],
    },
    {
      title: 'Forwarding the caller’s token',
      level: 'advanced',
      language: 'java',
      filename: 'AuthForwardingInterceptor.java',
      code: `@Component
public class AuthForwardingInterceptor implements RequestInterceptor {
  @Override
  public void apply(RequestTemplate template) {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth instanceof JwtAuthenticationToken jwt) {
      template.header(HttpHeaders.AUTHORIZATION, "Bearer " + jwt.getToken().getTokenValue());
    }
    String correlationId = MDC.get("correlationId");
    if (correlationId != null) template.header("X-Correlation-Id", correlationId);
  }
}`,
      steps: [
        'The interceptor runs before every Feign request in this application.',
        'Forwarding the user’s JWT lets the downstream service authorise the same user.',
        'Security context and MDC are thread-bound; calls made on other threads need the context propagated explicitly.',
      ],
    },
  ],
  lineByLine: [
    { code: '@FeignClient(name = "catalog-service")', note: 'Creates an HTTP client bean for the named service.' },
    { code: '@GetMapping("/products/{id}")', note: 'The same annotations as a controller describe the remote endpoint.' },
    { code: 'template.header(HttpHeaders.AUTHORIZATION, ...)', note: 'Adds the header to every outgoing request.' },
  ],
  realWorld: [
    'An order service reading prices and stock from a catalog service.',
    'A backend-for-frontend aggregating several services for one screen.',
  ],
  mistakes: [
    { mistake: 'Leaving default timeouts in place.', fix: 'Set connect and read timeouts per client based on the downstream service’s latency.' },
    { mistake: 'Letting `FeignException` leak to API clients as a 500.', fix: 'Map remote errors with an ErrorDecoder or exception handler to meaningful responses.' },
    { mistake: 'Sharing one DTO jar between all services.', fix: 'Let each consumer define the fields it needs; shared model jars couple deployments.' },
  ],
  bestPractices: [
    'Combine Feign with Resilience4j for retries and circuit breaking.',
    'Retry only idempotent operations, or send an idempotency key.',
    'For new code, also consider Spring HTTP interface clients (`@HttpExchange`) on `RestClient`, which need no extra dependency.',
  ],
  interview: [
    { level: 'beginner', question: 'What is OpenFeign used for in Spring Cloud?', answer: 'Declaring HTTP clients as annotated interfaces. Spring creates the implementation, which builds requests, calls the service through discovery and maps responses to Java types.' },
    { level: 'beginner', question: 'What does @EnableFeignClients do?', answer: 'It scans for `@FeignClient` interfaces and registers a proxy bean for each one.' },
    { level: 'intermediate', question: 'How do you configure timeouts for one Feign client?', answer: 'With `spring.cloud.openfeign.client.config.<client-name>.connect-timeout` and `read-timeout`, or a `Request.Options` bean in that client’s configuration class.' },
    { level: 'intermediate', question: 'What is an ErrorDecoder in Feign?', answer: 'A hook that converts non-2xx responses into exceptions, letting you map statuses such as 404 or 503 to your own exception types or retryable exceptions.' },
    { level: 'advanced', question: 'How do you propagate the authenticated user to a downstream service in Feign?', answer: 'Add a `RequestInterceptor` that copies the bearer token from the security context into the Authorization header. Make sure the context is available on the calling thread.' },
    { level: 'scenario', question: 'A Feign call sometimes hangs for 60 seconds and request threads pile up. What do you change?', answer: 'Set explicit connect and read timeouts, add a circuit breaker and bulkhead around the call, and add a fallback or fast failure so threads are released.' },
    { level: 'production', question: 'Feign retries a POST /payments after a read timeout and customers are charged twice. How do you fix it?', answer: 'Stop retrying non-idempotent calls blindly. Send an idempotency key the payment service stores, so a repeated request returns the first result instead of charging again.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First client', task: 'Create a Feign client for a catalog service and use it from an order service.', expected: 'Orders show product names fetched remotely.' },
    { level: 'intermediate', title: 'Errors and timeouts', task: 'Add timeouts and an ErrorDecoder that maps 404 and 503.', expected: 'A missing product returns 404 from the order API, not 500.' },
    { level: 'advanced', title: 'Token relay', task: 'Forward the user JWT and correlation id; verify both in downstream logs.', expected: 'The downstream service sees the same user and id.' },
  ],
  quiz: [
    { question: 'Where are Feign endpoints described?', options: ['In XML', 'With Spring MVC annotations on an interface', 'In a properties file'], answer: 1, explanation: 'Feign reads `@GetMapping`, `@PathVariable` and similar annotations on interface methods.' },
    { question: 'What adds a header to every Feign request?', options: ['ErrorDecoder', 'RequestInterceptor', 'KeyResolver'], answer: 1, explanation: 'A `RequestInterceptor` can modify every outgoing request template.' },
    { question: 'Which calls are safe to retry automatically?', options: ['Any POST', 'Idempotent calls', 'Only calls that returned 400'], answer: 1, explanation: 'Retrying idempotent calls cannot cause duplicate side effects.' },
  ],
  diagrams: [],
};
