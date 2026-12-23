import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'microservices',
  topicId: 'service-discovery-eureka',
  title: 'Service Discovery with Eureka',
  level: 'advanced',
  minutes: 14,
  summary: 'Let services find each other by name with Spring Cloud Netflix Eureka: the Eureka server, client registration and heartbeats, the registry cache, client-side load balancing with Spring Cloud LoadBalancer, self-preservation and when Kubernetes DNS replaces Eureka.',

  definition: [
    'Service discovery maps a logical service name such as `catalog-service` to the current network addresses of its healthy instances.',
    'Eureka is a registry server from Spring Cloud Netflix. Clients register themselves, renew with heartbeats and fetch the registry to locate other services.',
  ],
  why: [
    'Instances start, stop and move constantly when services scale or redeploy, so hard-coded host names break.',
    'With discovery, callers use a name and a load balancer picks a live instance for each request.',
  ],
  internals: [
    'A client registers on startup and sends a heartbeat every 30 seconds by default. If renewals stop for about 90 seconds the instance is evicted.',
    'Clients cache the registry locally and refresh it every 30 seconds, so calls keep working briefly if the Eureka server is down.',
    'Self-preservation: if many renewals fail at once, Eureka assumes a network problem and stops evicting instances rather than emptying the registry.',
    '`@LoadBalanced` on a `RestClient.Builder` or `WebClient.Builder` makes `http://catalog-service/...` resolve through Spring Cloud LoadBalancer, round-robin by default.',
  ],
  syntax: [
    {
      title: 'Eureka server',
      level: 'beginner',
      language: 'java',
      code: `@SpringBootApplication
@EnableEurekaServer
public class DiscoveryServer {
  public static void main(String[] args) { SpringApplication.run(DiscoveryServer.class, args); }
}`,
    },
  ],
  examples: [
    {
      title: 'Server and client configuration',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `# discovery-server (spring-cloud-starter-netflix-eureka-server)
server:
  port: 8761
eureka:
  client:
    register-with-eureka: false
    fetch-registry: false
---
# catalog-service (spring-cloud-starter-netflix-eureka-client)
spring:
  application:
    name: catalog-service
eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka/`,
      output: `Eureka dashboard http://localhost:8761
Application       Status
CATALOG-SERVICE   UP (2) - host-a:catalog-service:8082, host-b:catalog-service:8082`,
      steps: [
        'The server does not register with itself or fetch a registry.',
        'With the client starter on the classpath, a service registers automatically under its application name.',
        'Two running instances appear under one name.',
      ],
    },
    {
      title: 'Calling by service name',
      level: 'intermediate',
      language: 'java',
      filename: 'CatalogClientConfig.java',
      code: `@Configuration
public class CatalogClientConfig {
  @Bean
  @LoadBalanced
  RestClient.Builder loadBalancedBuilder() { return RestClient.builder(); }

  @Bean
  RestClient catalogRestClient(RestClient.Builder loadBalancedBuilder) {
    return loadBalancedBuilder.baseUrl("http://catalog-service").build();
  }
}

// usage
ProductView p = catalogRestClient.get().uri("/products/{id}", 42)
    .retrieve().body(ProductView.class);`,
      steps: [
        '`@LoadBalanced` adds an interceptor that treats the host as a service name.',
        'For each call, LoadBalancer picks one of the registered instances.',
        'No IP addresses or ports appear in the calling code.',
      ],
    },
    {
      title: 'Round-robin selection and eviction, modelled',
      level: 'advanced',
      language: 'java',
      filename: 'MiniRegistry.java',
      runnable: true,
      code: `import java.util.*;

public class MiniRegistry {
  private final Map<String, Long> lastHeartbeat = new LinkedHashMap<>();
  private int next = 0;

  void heartbeat(String instance, long now) { lastHeartbeat.put(instance, now); }

  List<String> healthy(long now) {
    return lastHeartbeat.entrySet().stream()
        .filter(e -> now - e.getValue() <= 90)
        .map(Map.Entry::getKey).toList();
  }

  String choose(long now) {
    List<String> up = healthy(now);
    return up.get(next++ % up.size());
  }

  public static void main(String[] args) {
    MiniRegistry r = new MiniRegistry();
    r.heartbeat("catalog-a:8082", 0);
    r.heartbeat("catalog-b:8082", 0);
    System.out.println(r.choose(10) + " " + r.choose(10) + " " + r.choose(10));
    r.heartbeat("catalog-a:8082", 60);   // b stops sending heartbeats
    System.out.println("healthy at 100s: " + r.healthy(100));
  }
}`,
      output: `catalog-a:8082 catalog-b:8082 catalog-a:8082
healthy at 100s: [catalog-a:8082]`,
      steps: [
        'Round-robin alternates between the healthy instances.',
        'Instance b last renewed at 0 seconds, so at 100 seconds it is past the 90-second lease and is excluded.',
        'Real Eureka works the same way in spirit, with a lease duration and a local registry cache on each client.',
      ],
    },
  ],
  lineByLine: [
    { code: '@EnableEurekaServer', note: 'Turns the application into a registry with a dashboard on its port.' },
    { code: 'eureka.client.service-url.defaultZone', note: 'Where clients register and fetch the registry.' },
    { code: '@LoadBalanced RestClient.Builder', note: 'Resolves service names to instances on every request.' },
  ],
  realWorld: [
    'Spring Cloud systems on virtual machines where instances scale up and down behind a gateway.',
    'Migrations to Kubernetes, where teams often replace Eureka with Kubernetes Services and DNS.',
  ],
  mistakes: [
    { mistake: 'Running a single Eureka server in production.', fix: 'Run at least two peers that replicate the registry, or use the platform’s discovery.' },
    { mistake: 'Expecting a stopped instance to disappear immediately.', fix: 'Remember the lease and cache delays; combine discovery with retries on another instance.' },
    { mistake: 'Running Eureka on Kubernetes without a reason.', fix: 'Kubernetes already provides discovery through Services and DNS; adding Eureka duplicates it.' },
  ],
  bestPractices: [
    'Register a health check URL so unhealthy instances are marked down, not only dead ones.',
    'Use the application name consistently; it becomes the service identity everywhere.',
    'Keep timeouts and a retry on a different instance for calls through the load balancer.',
  ],
  interview: [
    { level: 'beginner', question: 'What problem does service discovery solve?', answer: 'It lets services call each other by logical name while instance addresses change as services scale, restart or move.' },
    { level: 'beginner', question: 'How does a Spring Boot service register with Eureka?', answer: 'Add the Eureka client starter, set `spring.application.name` and the server URL in `eureka.client.service-url.defaultZone`; it registers at startup and sends heartbeats.' },
    { level: 'intermediate', question: 'What is the difference between client-side and server-side load balancing?', answer: 'Client-side: the caller gets the instance list and chooses one, as with Spring Cloud LoadBalancer. Server-side: the caller sends to one address and a proxy or load balancer chooses.' },
    { level: 'intermediate', question: 'What does the @LoadBalanced annotation do?', answer: 'It marks a `RestClient.Builder`, `RestTemplate` or `WebClient.Builder` so its requests treat the host name as a service id and resolve it to an instance through Spring Cloud LoadBalancer.' },
    { level: 'advanced', question: 'What is Eureka self-preservation mode?', answer: 'When renewals drop below an expected threshold, Eureka stops evicting instances, assuming a network partition rather than mass failure. It avoids wiping the registry but can keep dead instances listed.' },
    { level: 'scenario', question: 'After scaling down, callers get connection refused errors for about a minute. Why, and how do you reduce it?', answer: 'Clients still hold cached registry entries for the removed instances. Deregister on graceful shutdown, shorten cache refresh intervals and retry once on another instance.' },
    { level: 'production', question: 'You are moving Spring Cloud services onto Kubernetes. Do you keep Eureka?', answer: 'Usually not. Kubernetes Services give stable DNS names and load balancing; readiness probes handle health. Keep Eureka only if some services run outside the cluster and need the same registry.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Registry up', task: 'Run a Eureka server and register two instances of a service.', expected: 'Both appear on the dashboard under one name.' },
    { level: 'intermediate', title: 'Call by name', task: 'Call the service through a `@LoadBalanced` RestClient and log which instance answered.', expected: 'Calls alternate between instances.' },
    { level: 'advanced', title: 'Failure drill', task: 'Kill one instance without graceful shutdown and measure how long callers see errors.', expected: 'A written timeline and a configuration change that shortens it.' },
  ],
  quiz: [
    { question: 'What is the default Eureka heartbeat interval?', options: ['5 seconds', '30 seconds', '5 minutes'], answer: 1, explanation: 'Clients renew their lease every 30 seconds by default.' },
    { question: 'What makes http://catalog-service resolve to an instance?', options: ['DNS only', '@LoadBalanced client', 'The Eureka dashboard'], answer: 1, explanation: 'The load-balanced client resolves the service id through Spring Cloud LoadBalancer.' },
    { question: 'What usually replaces Eureka on Kubernetes?', options: ['Kubernetes Services and DNS', 'A shared database', 'Static IPs'], answer: 0, explanation: 'Kubernetes provides discovery and load balancing built in.' },
  ],
  diagrams: [],
};
