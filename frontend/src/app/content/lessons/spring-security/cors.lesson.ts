import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'cors',
  title: 'CORS',
  level: 'advanced',
  minutes: 12,
  summary: 'Cross-origin resource sharing for a Spring Boot API used by an Angular app: the same-origin policy, simple and preflight requests, configuring CorsConfigurationSource with Spring Security, credentials, and using the Angular dev proxy instead of CORS in development.',

  definition: [
    'CORS is a browser mechanism that lets a server tell browsers which other origins may read its responses, through headers such as `Access-Control-Allow-Origin`.',
  ],
  why: [
    'An Angular app at `http://localhost:4200` calling an API at `http://localhost:8080` is cross-origin; without correct CORS the browser blocks the response, and wrong CORS opens the API to any website.',
  ],
  internals: [
    'An origin is scheme + host + port; any difference makes it cross-origin.',
    'Non-simple requests (JSON content type, Authorization header, PUT/DELETE) trigger a preflight `OPTIONS` request first.',
    'With Spring Security, CORS must be enabled in the filter chain (`http.cors(...)`) so preflight requests are handled before authentication.',
    '`allowCredentials(true)` cannot be combined with a wildcard origin; credentials mean cookies or HTTP authentication.',
  ],
  syntax: [
    {
      title: 'The error in the browser console',
      level: 'beginner',
      language: 'text',
      code: `Access to fetch at 'http://localhost:8080/api/v1/courses' from origin 'http://localhost:4200'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource.`,
    },
  ],
  examples: [
    {
      title: 'CORS with Spring Security',
      level: 'beginner',
      language: 'java',
      filename: 'CorsConfig.java',
      code: `import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.web.cors.*;
import java.time.Duration;
import java.util.List;

@Configuration
class CorsConfig {
    @Bean
    CorsConfigurationSource corsConfigurationSource(@Value("\${app.cors.allowed-origins}") List<String> origins) {
        CorsConfiguration c = new CorsConfiguration();
        c.setAllowedOrigins(origins);                       // e.g. https://app.college.test
        c.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
        c.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Correlation-Id"));
        c.setExposedHeaders(List.of("Location", "X-Correlation-Id"));
        c.setAllowCredentials(true);
        c.setMaxAge(Duration.ofHours(1));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", c);
        return source;
    }
}
// In the SecurityFilterChain: http.cors(Customizer.withDefaults())  -> uses the bean above`,
      output: `OPTIONS /api/v1/students  Origin: https://app.college.test  Access-Control-Request-Method: POST
-> 200 Access-Control-Allow-Origin: https://app.college.test
       Access-Control-Allow-Credentials: true
       Access-Control-Allow-Methods: GET,POST,PUT,PATCH,DELETE
       Access-Control-Max-Age: 3600
OPTIONS /api/v1/students  Origin: https://evil.example
-> 403 Invalid CORS request`,
      steps: [
        '`http.cors()` makes the `CorsFilter` run early, so preflights succeed without a token.',
        'Origins come from configuration and differ per environment.',
        '`Max-Age` lets browsers cache the preflight result for an hour.',
      ],
    },
    {
      title: 'The Angular dev proxy',
      level: 'intermediate',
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
Angular calls /api/v1/courses (same origin: http://localhost:4200)
[HPM] GET /api/v1/courses -> http://localhost:8080
No CORS headers needed; the browser sees a same-origin request.`,
      steps: [
        'The dev server forwards `/api` requests to the backend, so the browser never makes a cross-origin call.',
        'The Angular code uses relative URLs (`/api/v1/...`), which also work in production behind a gateway.',
        'Add `"proxyConfig": "proxy.conf.json"` to the serve options in angular.json to avoid the flag.',
      ],
    },
    {
      title: 'Why wildcard and reflection are dangerous',
      level: 'advanced',
      language: 'text',
      filename: 'cors-review.md',
      code: `Insecure configuration found in review:
  c.setAllowedOriginPatterns(List.of("*"));
  c.setAllowCredentials(true);
Effect: Spring reflects any Origin back with Allow-Credentials: true.

Attack:
  1. A logged-in user visits https://evil.example.
  2. Its script calls fetch('https://api.college.test/api/v1/profile', {credentials:'include'}).
  3. The browser sends the session cookie; the API replies with
     Access-Control-Allow-Origin: https://evil.example, Allow-Credentials: true.
  4. The script reads the user's profile and sends it to the attacker.

Fix: exact allow-list from configuration; patterns only for controlled subdomains
     (https://*.college.test), and no credentials unless cookies are really needed.`,
      output: `Before fix: evil.example reads /api/v1/profile -> 200 with data
After fix:  evil.example -> preflight rejected, browser blocks the response`,
      steps: [
        'Plain `allowedOrigins("*")` with credentials is rejected by Spring, but origin patterns can reproduce the problem.',
        'Reflecting any origin with credentials turns CORS into a data leak.',
        'Bearer tokens in memory are not sent automatically, which is one reason they reduce this risk compared with cookies.',
      ],
    },
  ],
  lineByLine: [
    { code: '@CrossOrigin(origins = "*") on every controller', note: 'Scattered, permissive configuration.' },
    { code: 'Adding CORS in WebMvcConfigurer only while Spring Security is enabled', note: 'Preflights may be rejected before MVC; configure http.cors().' },
  ],
  realWorld: [
    'Production serves Angular and the API from the same origin behind one gateway, so CORS is only needed for a partner\'s dashboard on another domain.',
  ],
  mistakes: [
    { mistake: 'Thinking CORS protects the API from curl or other servers.', fix: 'It only instructs browsers.' },
    { mistake: 'Debugging CORS by disabling browser security.', fix: 'Fix the server headers or use the proxy.' },
  ],
  bestPractices: [
    'Allow-list exact origins per environment from configuration.',
    'Prefer same-origin deployment or the Angular dev proxy.',
    'Remember CORS is not access control for non-browser clients; it protects users\' browsers only.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the same-origin policy that Spring Security\'s CORS support relaxes?', answer: 'A browser rule that a page from one origin (scheme, host, port) may not read responses from another origin unless that origin allows it via CORS.' },
    { level: 'beginner', question: 'What is a preflight request and when is it sent?', answer: 'An `OPTIONS` request the browser sends before a non-simple cross-origin request (for example JSON body, custom headers or PUT/DELETE) to ask which methods, headers and origins are allowed.' },
    { level: 'intermediate', question: 'How do you configure CORS in a Spring Boot app that uses Spring Security?', answer: 'Define a `CorsConfigurationSource` bean with allowed origins, methods and headers, and enable it in the chain with `http.cors(Customizer.withDefaults())` so the CORS filter handles preflights before authentication.' },
    { level: 'intermediate', question: 'Why can\'t `allowCredentials(true)` be used with a wildcard origin?', answer: 'Browsers refuse `Access-Control-Allow-Origin: *` with credentials, and allowing every site to make credentialed reads would expose users\' data to any website.' },
    { level: 'advanced', question: 'Why use the Angular dev proxy during development?', answer: 'It makes API calls same-origin through the dev server, so no CORS configuration is needed locally and the app uses the same relative URLs as in production.' },
    { level: 'scenario', question: 'The Angular app works locally but production shows CORS errors after moving the frontend to a CDN domain. What do you check?', answer: 'That the new origin (exact scheme and host) is in the production allow-list, that preflight OPTIONS reaches the app and is not blocked by a gateway or security rule, and that required headers like Authorization are allowed.' },
    { level: 'production', question: 'A security scan reports "CORS origin reflection with credentials". How do you assess and fix it?', answer: 'Confirm the API echoes arbitrary origins with Allow-Credentials true, which lets any site read user data with cookies. Replace it with an exact allow-list, avoid credentials if not needed, and add a test for an untrusted origin.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Configure', task: 'Add CORS for the production frontend origin from configuration.', expected: 'Preflight from that origin succeeds and from others fails.' },
    { level: 'intermediate', title: 'Proxy', task: 'Use the Angular dev proxy for local development.', expected: 'No CORS headers are needed locally.' },
    { level: 'advanced', title: 'Review', task: 'Find and fix an origin reflection issue.', expected: 'Untrusted origins can no longer read responses.' },
  ],
  quiz: [
    { question: 'Which parts define an origin?', options: ['Host only', 'Scheme, host and port', 'Path and host'], answer: 1, explanation: 'All three must match.' },
    { question: 'Which method does a preflight use?', options: ['HEAD', 'GET', 'OPTIONS'], answer: 2, explanation: 'The browser sends OPTIONS.' },
    { question: 'Who enforces CORS?', options: ['The browser', 'The database', 'The API for all clients'], answer: 0, explanation: 'Non-browser clients ignore it.' },
  ],
  diagrams: [],
};
