import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'actuator',
  title: 'Actuator',
  level: 'advanced',
  minutes: 12,
  summary: 'Spring Boot Actuator for production operations: health, liveness and readiness probes, metrics with Micrometer and Prometheus, custom health indicators, info, and how to expose and secure actuator endpoints safely.',

  definition: [
    'Actuator adds operational endpoints under `/actuator` (health, metrics, info, loggers, env and more) plus Micrometer metrics, through the `spring-boot-starter-actuator` dependency.',
  ],
  why: [
    'Platforms need to know whether an instance is alive and ready, and teams need metrics to detect problems before users report them.',
  ],
  internals: [
    'By default only `/actuator/health` is exposed over HTTP; others are enabled but must be exposed with `management.endpoints.web.exposure.include`.',
    'Health aggregates indicators (db, diskSpace, custom); Kubernetes probes use `/actuator/health/liveness` and `/readiness`.',
    'Micrometer records metrics such as `http.server.requests` with tags; `micrometer-registry-prometheus` adds `/actuator/prometheus`.',
    'Sensitive endpoints (`env`, `heapdump`, `threaddump`, `loggers`) can leak secrets or allow changes and must never be public.',
  ],
  syntax: [
    {
      title: 'Adding Actuator',
      level: 'beginner',
      language: 'xml',
      code: `<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>`,
    },
  ],
  examples: [
    {
      title: 'Health and probes',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `management:
  endpoint:
    health:
      probes:
        enabled: true
      show-details: when-authorized
  endpoints:
    web:
      exposure:
        include: health,info`,
      output: `GET /actuator/health            -> 200 {"status":"UP"}
GET /actuator/health/liveness   -> 200 {"status":"UP"}
GET /actuator/health/readiness  -> 200 {"status":"UP"}
(database down)
GET /actuator/health            -> 503 {"status":"DOWN"}
GET /actuator/env               -> 404 (not exposed)`,
      steps: [
        'Anonymous callers see only the overall status; details are shown to authorised users.',
        'A DOWN status returns 503, which load balancers understand.',
        'Probes are enabled automatically on Kubernetes; the property enables them everywhere.',
      ],
    },
    {
      title: 'A custom health indicator',
      level: 'intermediate',
      language: 'java',
      filename: 'PaymentGatewayHealth.java',
      code: `import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;
import java.time.Duration;

@Component
class PaymentGatewayHealthIndicator implements HealthIndicator {
    private final PaymentGatewayClient client;
    PaymentGatewayHealthIndicator(PaymentGatewayClient client) { this.client = client; }

    @Override
    public Health health() {
        try {
            Duration latency = client.ping(Duration.ofSeconds(2));
            return Health.up().withDetail("latencyMs", latency.toMillis()).build();
        } catch (Exception e) {
            return Health.down().withDetail("error", e.getClass().getSimpleName()).build();
        }
    }
}
// management.endpoint.health.group.readiness.include: readinessState,db,paymentGateway`,
      output: `GET /actuator/health (as admin)
{"status":"UP","components":{"db":{"status":"UP"},"paymentGateway":{"status":"UP","details":{"latencyMs":84}},...}}
gateway unreachable:
{"status":"DOWN","components":{"paymentGateway":{"status":"DOWN","details":{"error":"ConnectException"}},...}}`,
      steps: [
        'The bean name minus `HealthIndicator` becomes the component name `paymentGateway`.',
        'A timeout keeps a slow dependency from hanging the health endpoint.',
        'It is added to readiness, not liveness: restarting the pod would not fix the gateway.',
      ],
    },
    {
      title: 'Metrics and securing actuator',
      level: 'advanced',
      language: 'java',
      filename: 'ActuatorSecurity.java',
      code: `// application.yml
// management:
//   server:
//     port: 8081            # internal only, not exposed by the ingress
//   endpoints.web.exposure.include: health,info,prometheus,metrics
// pom: io.micrometer:micrometer-registry-prometheus

import org.springframework.boot.actuate.autoconfigure.security.servlet.EndpointRequest;
import org.springframework.boot.actuate.health.HealthEndpoint;
import org.springframework.context.annotation.*;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class ActuatorSecurity {
    @Bean @Order(1)
    SecurityFilterChain actuator(HttpSecurity http) throws Exception {
        http.securityMatcher(EndpointRequest.toAnyEndpoint())
            .authorizeHttpRequests(a -> a
                .requestMatchers(EndpointRequest.to(HealthEndpoint.class)).permitAll()
                .anyRequest().hasRole("OPS"))
            .httpBasic(b -> { });
        return http.build();
    }
}`,
      output: `GET :8081/actuator/health                -> 200 (anyone who can reach the internal port)
GET :8081/actuator/prometheus            -> 401 without credentials
GET :8081/actuator/prometheus (OPS user) -> 200
  http_server_requests_seconds_count{method="GET",status="200",uri="/api/v1/students"} 1432.0
GET :8080/actuator/health                -> 404 (management moved to 8081)`,
      steps: [
        'Two layers: a separate internal port and authentication for everything except health.',
        '`uri` tags use the route template, not raw paths, so metrics do not explode with ids.',
        'Prometheus scrapes with a service account; never expose `heapdump` or `env` to the internet.',
      ],
    },
  ],
  lineByLine: [
    { code: 'management.endpoints.web.exposure.include: "*" on a public port', note: 'Exposes env, heapdump and loggers to everyone.' },
    { code: 'Liveness checks the database', note: 'A database outage restarts every pod, making recovery harder.' },
  ],
  realWorld: [
    'Kubernetes restarts a pod whose liveness fails and stops sending traffic to it while readiness fails during a database outage; Grafana alerts on the p99 latency from Prometheus.',
  ],
  mistakes: [
    { mistake: 'Health checks that call slow dependencies without timeouts.', fix: 'The probe times out and the platform kills healthy pods.' },
    { mistake: 'Adding user ids as metric tags.', fix: 'Unbounded tag values exhaust memory in the metrics system.' },
  ],
  bestPractices: [
    'Expose only the endpoints you need.',
    'Run management on a separate port or require an admin role.',
    'Do not put external dependencies in liveness checks.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Spring Boot Actuator?', answer: 'A module that adds production-ready endpoints such as health, info, metrics and loggers plus Micrometer instrumentation, so applications can be monitored and managed.' },
    { level: 'beginner', question: 'Which actuator endpoints are exposed over HTTP by default?', answer: 'Only `health` is exposed over the web by default; others must be listed in `management.endpoints.web.exposure.include`, ideally only those you need.' },
    { level: 'intermediate', question: 'What is the difference between liveness and readiness?', answer: 'Liveness says whether the process is working or should be restarted; readiness says whether it can accept traffic now. A failing dependency should affect readiness, not liveness.' },
    { level: 'intermediate', question: 'How do you create a custom health check?', answer: 'Implement `HealthIndicator` (or `ReactiveHealthIndicator`) as a bean returning `Health.up()` or `Health.down()` with details; add it to a health group if it should affect readiness.' },
    { level: 'advanced', question: 'How does Micrometer relate to Prometheus?', answer: 'Micrometer is a vendor-neutral metrics facade inside the app; the Prometheus registry exposes those metrics in Prometheus format at `/actuator/prometheus` for scraping.' },
    { level: 'scenario', question: 'A penetration test downloads a heap dump from your production API. What went wrong and how do you fix it?', answer: 'All actuator endpoints were exposed publicly without authentication. Restrict exposure, move management to an internal port, require an operations role, rotate any secrets the dump could contain and review logs for abuse.' },
    { level: 'production', question: 'During a database outage, Kubernetes keeps restarting every pod and recovery is slow. What change helps?', answer: 'Remove the database from liveness and keep it in readiness, so pods stay alive but are taken out of rotation, then become ready again when the database returns.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Probes', task: 'Enable liveness and readiness and test them with the database stopped.', expected: 'Readiness turns DOWN, liveness stays UP.' },
    { level: 'intermediate', title: 'Custom indicator', task: 'Add a health indicator for an external API with a timeout.', expected: 'Its details appear for authorised users.' },
    { level: 'advanced', title: 'Lock down', task: 'Move actuator to an internal port and secure everything but health.', expected: 'Unauthenticated requests to metrics get 401.' },
  ],
  quiz: [
    { question: 'Which endpoint is exposed over HTTP by default?', options: ['health', 'env', 'metrics'], answer: 0, explanation: 'By default Spring Boot Actuator exposes only the `health` endpoint over HTTP.' },
    { question: 'Where should a database check go?', options: ['Liveness', 'Readiness', 'Info'], answer: 1, explanation: 'A restart would not fix the database.' },
    { question: 'Why is uri tagged with the route template?', options: ['It is shorter', 'To keep tag values bounded', 'Prometheus requires it'], answer: 1, explanation: 'Raw paths would create a series per id.' },
  ],
  diagrams: [],
};
