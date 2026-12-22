import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'angular-with-spring-boot',
  title: 'Angular with Spring Boot',
  level: 'intermediate',
  minutes: 16,
  summary: 'How to connect an Angular 22 front end to a Spring Boot 3 API: proxy /api in development, configure CORS through Spring Security when origins differ, attach JWTs with a functional interceptor, map Spring\'s ProblemDetail errors to user messages, and agree on a pagination contract for Page results.',

  definition: [
    'Integrating Angular with Spring Boot means agreeing on URLs, authentication, error format and paging between two independently built applications, and configuring both sides so browsers allow the traffic in development and production.',
  ],
  why: [
    'Angular and Spring are each easy on their own; most integration bugs come from the seams: CORS rejected by Spring Security, tokens not attached, 400 errors shown as raw JSON, or tables broken by a changed page format after an upgrade.',
  ],
  internals: [
    'Development proxy: ng serve can forward /api to http://localhost:8080 with a proxy configuration, so the browser sees one origin and no CORS is needed while developing.',
    'CORS in Spring: when origins really differ, enable http.cors() in the SecurityFilterChain and expose a CorsConfigurationSource bean; configuring only @CrossOrigin or WebMvcConfigurer often fails because Spring Security rejects the preflight first.',
    'Authentication: Spring Security as an OAuth2 resource server validates Bearer JWTs; Angular adds them in an HttpInterceptorFn and handles 401 by refreshing or redirecting to login.',
    'Errors: Spring Boot 3 can return RFC 9457 ProblemDetail bodies (type, title, status, detail, instance plus custom properties); the Angular side maps them once into user-facing messages.',
    'Paging: Spring Data returns Page<T>; since Spring Data 3.3 the stable shape is enabled with @EnableSpringDataWebSupport(pageSerializationMode = VIA_DTO), producing content plus a page object with size, number, totalElements and totalPages. Pages are zero-based.',
  ],
  syntax: [
    {
      title: 'A functional interceptor that adds the Spring JWT',
      level: 'intermediate',
      language: 'typescript',
      code: `export const springAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(SessionService).accessToken();
  if (!token || !req.url.startsWith('/api/')) return next(req);
  return next(req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }));
};

// app.config.ts
provideHttpClient(withFetch(), withInterceptors([springAuthInterceptor]));`,
    },
  ],
  examples: [
    {
      title: 'Proxying /api to Spring Boot during development',
      level: 'beginner',
      language: 'json',
      filename: 'proxy.conf.json',
      code: `{
  "/api": {
    "target": "http://localhost:8080",
    "secure": false,
    "changeOrigin": false,
    "logLevel": "info"
  }
}`,
      output: `$ ng serve --proxy-config proxy.conf.json
Application bundle generation complete.
  ➜  Local:   http://localhost:4200/
[HPM] Proxy created: /api  -> http://localhost:8080

Browser:   GET http://localhost:4200/api/v1/lessons?page=0&size=20   (same origin, no preflight)
Proxied:   GET http://localhost:8080/api/v1/lessons?page=0&size=20  -> 200`,
      steps: [
        'Save proxy.conf.json next to angular.json and run `ng serve --proxy-config proxy.conf.json`, or set "proxyConfig" in the serve target options so `ng serve` always uses it; the console output is illustrative.',
        'Angular code calls relative URLs such as /api/v1/lessons; the dev server forwards them to Spring on port 8080, so the browser never sees a second origin.',
        'The proxy only exists in development; production needs a reverse proxy, a gateway or one server serving both the built Angular files and the API.',
      ],
    },
    {
      title: 'CORS and JWT validation in Spring Security',
      level: 'intermediate',
      language: 'java',
      filename: 'SecurityConfig.java',
      code: `@Configuration
@EnableWebSecurity
class SecurityConfig {

  @Bean
  SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .cors(Customizer.withDefaults())                 // uses the CorsConfigurationSource bean below
        .csrf(csrf -> csrf.disable())                    // stateless Bearer tokens, no session cookies
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(HttpMethod.GET, "/api/v1/domains/**", "/api/v1/topics/**").permitAll()
            .requestMatchers("/api/v1/auth/**").permitAll()
            .anyRequest().authenticated())
        .oauth2ResourceServer(rs -> rs.jwt(Customizer.withDefaults()))
        .build();
  }

  @Bean
  CorsConfigurationSource corsConfigurationSource(@Value("\${tuc.cors-origins}") List<String> origins) {
    CorsConfiguration config = new CorsConfiguration();
    config.setAllowedOrigins(origins);                   // exact origins from configuration
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
    config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
    config.setExposedHeaders(List.of("Location", "ETag"));
    config.setMaxAge(Duration.ofMinutes(10));
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", config);
    return source;
  }
}`,
      output: `OPTIONS /api/v1/progress/jwt  Origin: https://tuc.example.com  Access-Control-Request-Method: PUT
-> 200  Access-Control-Allow-Origin: https://tuc.example.com  Access-Control-Allow-Methods: GET,POST,PUT,PATCH,DELETE  Access-Control-Max-Age: 600

OPTIONS /api/v1/progress/jwt  Origin: https://evil.example
-> 403  Invalid CORS request`,
      steps: [
        'Requires spring-boot-starter-security and spring-boot-starter-oauth2-resource-server with spring.security.oauth2.resourceserver.jwt settings; the HTTP exchange is illustrative of Spring Security 6 behaviour.',
        'cors(...) inside the filter chain lets the CorsFilter answer preflights before authentication, which is why a preflight without a token is not rejected with 401.',
        'CSRF protection is disabled only because this API is stateless and reads tokens from the Authorization header; if the API used session or refresh cookies for state-changing calls, keep CSRF protection on for those endpoints.',
      ],
    },
    {
      title: 'Mapping Spring pages and ProblemDetail errors for Angular',
      level: 'advanced',
      language: 'javascript',
      filename: 'spring-contract.js',
      code: `// Spring Data VIA_DTO shape: { content, page: { size, number, totalElements, totalPages } }
// The legacy PageImpl shape puts those fields at the top level next to content.
function toPage(body) {
  const meta = body.page ?? body;
  return { items: body.content, pageIndex: meta.number, pageSize: meta.size, total: meta.totalElements, hasNext: meta.number + 1 < meta.totalPages };
}

function toUserMessage(status, problem) {
  if (status === 0) return 'Cannot reach the server. Check your connection and try again.';
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 400 && Array.isArray(problem?.errors)) return problem.errors.map((e) => \`\${e.field}: \${e.message}\`).join('; ');
  if (status < 500 && problem?.detail) return problem.detail;
  return \`Something went wrong on our side (reference \${problem?.errorId ?? 'unknown'}).\`;
}

const viaDto = { content: [{ id: 'jwt' }, { id: 'oauth2' }], page: { size: 2, number: 0, totalElements: 5, totalPages: 3 } };
const legacy = { content: [{ id: 'sql-joins' }], number: 2, size: 2, totalElements: 5, totalPages: 3, pageable: { pageNumber: 2 }, sort: { sorted: false } };
console.log(JSON.stringify(toPage(viaDto)));
console.log(JSON.stringify(toPage(legacy)));

const responses = [
  [400, { type: 'about:blank', title: 'Bad Request', status: 400, detail: 'Invalid request content.', errors: [{ field: 'percent', message: 'must be between 0 and 100' }, { field: 'topicId', message: 'must not be blank' }] }],
  [404, { type: 'about:blank', title: 'Not Found', status: 404, detail: 'Lesson nope not found' }],
  [401, null],
  [500, { title: 'Internal Server Error', status: 500, detail: 'Unexpected error', errorId: '7f3c9a' }],
  [0, null],
];
for (const [status, problem] of responses) console.log(\`\${status}: \${toUserMessage(status, problem)}\`);`,
      output: `{"items":[{"id":"jwt"},{"id":"oauth2"}],"pageIndex":0,"pageSize":2,"total":5,"hasNext":true}
{"items":[{"id":"sql-joins"}],"pageIndex":2,"pageSize":2,"total":5,"hasNext":false}
400: percent: must be between 0 and 100; topicId: must not be blank
404: Lesson nope not found
401: Your session has expired. Please sign in again.
500: Something went wrong on our side (reference 7f3c9a).
0: Cannot reach the server. Check your connection and try again.`,
      runnable: true,
      steps: [
        'Run with `node spring-contract.js`; the same two functions translate directly into a TypeScript mapper used by an Angular service.',
        'toPage accepts both Spring page shapes, so an upgrade that switches to VIA_DTO does not break the lesson table. Spring pages are zero-based, so hasNext compares number + 1 with totalPages.',
        'Order matters in toUserMessage: status 0 is HttpClient\'s code for a request that never got an HTTP response (offline, DNS failure or a CORS block), so it is checked first; validation errors list every field, 4xx problems show their detail, and 5xx errors show only a reference id that support can find in the server logs.',
      ],
    },
  ],
  lineByLine: [
    { code: '"target": "http://localhost:8080"', note: 'The dev server forwards /api calls to Spring.' },
    { code: '.cors(Customizer.withDefaults())', note: 'Lets Spring Security answer preflights with the CORS bean.' },
    { code: 'const meta = body.page ?? body;', note: 'Accepts both the VIA_DTO and legacy page shapes.' },
  ],
  realWorld: [
    'A Spring version of the TUC API would expose /api/v1/lessons?page=0&size=20 returning the VIA_DTO page shape, which the Angular lesson table maps to a simple Page model consumed by signals.',
  ],
  mistakes: [
    { mistake: 'Adding @CrossOrigin but leaving Spring Security unconfigured.', fix: 'Enable cors() in the SecurityFilterChain.' },
    { mistake: 'Treating Spring pages as one-based.', fix: 'Send and read zero-based page numbers.' },
    { mistake: 'Showing raw error JSON to users.', fix: 'Map ProblemDetail responses to messages in one place.' },
  ],
  bestPractices: [
    'Use the dev proxy instead of loosening CORS.',
    'Configure CORS in Spring Security, not only in MVC.',
    'Map errors and pages in one place on the client.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you avoid CORS while developing Angular against Spring Boot?', answer: 'Run ng serve with a proxy configuration that forwards /api to the Spring port, call relative URLs from Angular, and let the browser see a single origin.' },
    { level: 'beginner', question: 'Why might a CORS configuration in WebMvcConfigurer not work when Spring Security is present?', answer: 'Spring Security\'s filters run before Spring MVC and may reject the unauthenticated preflight; enabling cors() in the SecurityFilterChain with a CorsConfigurationSource bean handles it first.' },
    { level: 'intermediate', question: 'How does Angular attach a JWT for a Spring resource server?', answer: 'A functional HttpInterceptorFn reads the token from an in-memory session signal and clones the request with an Authorization Bearer header, skipping external URLs.' },
    { level: 'intermediate', question: 'What is ProblemDetail in Spring Boot 3?', answer: 'A built-in representation of RFC 9457 problem details with type, title, status, detail and instance plus custom properties, which controllers and @RestControllerAdvice can return as application/problem+json.' },
    { level: 'advanced', question: 'What changed in Spring Data page serialization and how should Angular cope?', answer: 'Serializing PageImpl directly is discouraged since Spring Data 3.3; VIA_DTO nests size, number, totalElements and totalPages in a page object, so the client should map pages in one adapter that can accept both shapes.' },
    { level: 'scenario', question: 'Users report that saving a lesson shows "Http failure response for /api/v1/progress: 0 Unknown Error". What do you check?', answer: 'Status 0 means the browser blocked or never received a response: check CORS headers and the preflight in Spring Security, mixed content, the server being down, and the proxy or gateway configuration.' },
    { level: 'production', question: 'How would you deploy Angular and Spring Boot together in production?', answer: 'Either serve the Angular build as static resources from Spring Boot or put both behind a reverse proxy on one origin, keep CORS for genuine cross-origin clients only, and configure caching headers for hashed assets.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Proxy', task: 'Configure a dev proxy from Angular to Spring Boot.', expected: 'Calls succeed without CORS headers.' },
    { level: 'intermediate', title: 'Security', task: 'Configure Spring Security CORS and JWT validation.', expected: 'Preflights pass and anonymous writes get 401.' },
    { level: 'advanced', title: 'Mapping', task: 'Write one mapper for pages and ProblemDetail errors.', expected: 'UI shows friendly messages.' },
  ],
  quiz: [
    { question: 'Where should CORS be enabled when Spring Security is used?', options: ['Only with @CrossOrigin', 'In the SecurityFilterChain', 'In Angular'], answer: 1, explanation: 'Security filters must allow the preflight.' },
    { question: 'What page index does Spring Data use first?', options: ['1', '0', '-1'], answer: 1, explanation: 'Spring Data pages are zero-based.' },
    { question: 'What does HttpClient status 0 usually indicate?', options: ['A 200 without body', 'The request failed or was blocked before a response', 'A validation error'], answer: 1, explanation: 'No HTTP response reached the application.' },
  ],
  diagrams: [],
};
