import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'security-filters',
  title: 'Security Filters',
  level: 'advanced',
  minutes: 16,
  summary: 'How Spring Security works as a chain of servlet filters: DelegatingFilterProxy and FilterChainProxy, the SecurityFilterChain bean, built-in filter order, multiple chains with securityMatcher, and adding custom filters safely.',

  definition: [
    'Spring Security plugs one servlet filter (`DelegatingFilterProxy` → `FilterChainProxy`) into the container; it selects the first matching `SecurityFilterChain` and runs its ordered list of security filters for each request.',
  ],
  why: [
    'Understanding the chain explains why requests get 401 or 403, where to put custom authentication, and why order mistakes create security holes.',
  ],
  internals: [
    'In Spring Security 6 you configure security by declaring `SecurityFilterChain` beans; `WebSecurityConfigurerAdapter` was removed.',
    'Typical order: `SecurityContextHolderFilter`, `CorsFilter`, `CsrfFilter`, `LogoutFilter`, authentication filters (`UsernamePasswordAuthenticationFilter`, `BearerTokenAuthenticationFilter`), `ExceptionTranslationFilter`, `AuthorizationFilter` (last).',
    '`ExceptionTranslationFilter` turns `AuthenticationException` into 401 (entry point) and `AccessDeniedException` into 403 (access denied handler).',
    '`addFilterBefore/After` positions custom filters relative to known ones; `securityMatcher` limits a chain to some paths, and `@Order` picks which chain is tried first.',
  ],
  syntax: [
    {
      title: 'Turning on the filter list log',
      level: 'beginner',
      language: 'yaml',
      code: `logging:
  level:
    org.springframework.security: DEBUG`,
    },
  ],
  examples: [
    {
      title: 'A basic SecurityFilterChain',
      level: 'beginner',
      language: 'java',
      filename: 'SecurityConfig.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class SecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(a -> a
                .requestMatchers("/api/v1/public/**").permitAll()
                .anyRequest().authenticated())
            .httpBasic(Customizer.withDefaults());
        return http.build();
    }
}`,
      output: `Startup (DEBUG): Will secure any request with filters:
  DisableEncodeUrlFilter, WebAsyncManagerIntegrationFilter, SecurityContextHolderFilter,
  HeaderWriterFilter, CsrfFilter, LogoutFilter, BasicAuthenticationFilter, RequestCacheAwareFilter,
  SecurityContextHolderAwareRequestFilter, AnonymousAuthenticationFilter, ExceptionTranslationFilter,
  AuthorizationFilter
GET /api/v1/public/courses           -> 200
GET /api/v1/students (no credentials) -> 401 WWW-Authenticate: Basic`,
      steps: [
        '`http.build()` produces the ordered filter list printed at startup.',
        '`AuthorizationFilter` comes last, after every authentication filter had a chance to identify the caller.',
        '`AnonymousAuthenticationFilter` gives unauthenticated callers an anonymous token, which `authenticated()` rejects.',
      ],
    },
    {
      title: 'A custom authentication filter',
      level: 'intermediate',
      language: 'java',
      filename: 'ApiKeyFilter.java',
      code: `import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

class ApiKeyFilter extends OncePerRequestFilter {
    private final AuthenticationManager manager;
    ApiKeyFilter(AuthenticationManager manager) { this.manager = manager; }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String key = req.getHeader("X-Api-Key");
        if (key == null) { chain.doFilter(req, res); return; }        // let other mechanisms try
        try {
            var context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(manager.authenticate(new ApiKeyAuthentication(key)));
            SecurityContextHolder.setContext(context);
            chain.doFilter(req, res);
        } catch (AuthenticationException e) {
            SecurityContextHolder.clearContext();
            res.sendError(HttpServletResponse.SC_UNAUTHORIZED);
        }
    }
}
// http.addFilterBefore(new ApiKeyFilter(apiKeyManager), UsernamePasswordAuthenticationFilter.class);
// Created with new, not as @Component, so it runs only inside the security chain.`,
      output: `GET /api/v1/sync (X-Api-Key valid)    -> 200, principal attendance-sync
GET /api/v1/sync (X-Api-Key invalid)  -> 401, request never reaches the controller
GET /api/v1/sync (no header)          -> continues; AuthorizationFilter returns 401 for anonymous`,
      steps: [
        'A missing header is not an error in the filter; authorisation decides later.',
        'An invalid key stops the request immediately.',
        'Declaring the filter as a `@Component` would also register it as a normal servlet filter, running it twice and outside the chain.',
      ],
    },
    {
      title: 'Two chains with securityMatcher',
      level: 'advanced',
      language: 'java',
      filename: 'MultiChainConfig.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class MultiChainConfig {
    @Bean @Order(1)
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        http.securityMatcher("/api/**")
            .authorizeHttpRequests(a -> a.anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(c -> c.disable());                     // stateless bearer tokens, no cookies
        return http.build();
    }

    @Bean @Order(2)
    SecurityFilterChain web(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(a -> a
                .requestMatchers("/admin/**").hasRole("ADMIN")
                .anyRequest().permitAll())
            .formLogin(Customizer.withDefaults());       // session + CSRF protection stay on
        return http.build();
    }
}`,
      output: `GET /api/v1/students with Bearer token -> chain "api": JWT validated, no session created
GET /api/v1/students with session cookie only -> 401 (api chain ignores sessions)
GET /admin/reports without login        -> 302 to /login (chain "web")
POST /admin/settings without CSRF token -> 403`,
      steps: [
        '`FilterChainProxy` uses the first chain whose matcher fits, in `@Order` order.',
        'The chain without `securityMatcher` matches everything, so it must have the highest order number.',
        'CSRF stays enabled for the cookie-based admin pages and is disabled only for the bearer-token API.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Component class JwtFilter extends OncePerRequestFilter (also added with addFilterBefore)', note: 'Registered twice; add a FilterRegistrationBean with setEnabled(false) or create it with new.' },
    { code: 'Catch-all chain with @Order(1)', note: 'It matches first and the specific chains never run.' },
  ],
  realWorld: [
    'An application uses one chain for `/api/**` (stateless, JWT) and one for `/admin/**` (form login, session), each with different rules.',
  ],
  mistakes: [
    { mistake: 'Throwing exceptions from a custom filter and expecting @ControllerAdvice to handle them.', fix: 'Filters run before MVC; write the response or use the entry point.' },
    { mistake: 'Forgetting to call chain.doFilter.', fix: 'The request silently ends with an empty response.' },
  ],
  bestPractices: [
    'Extend `OncePerRequestFilter` for custom filters and keep them small.',
    'Do not register security filters as plain `@Component`s without disabling automatic servlet registration.',
    'Log `FilterChainProxy` at DEBUG while learning to see the actual chain.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Spring Security integrate with the servlet container?', answer: 'Through one servlet filter: `DelegatingFilterProxy` delegates to the `FilterChainProxy` bean, which picks a matching `SecurityFilterChain` and runs its security filters before the request reaches the `DispatcherServlet`.' },
    { level: 'beginner', question: 'What is a `SecurityFilterChain` bean?', answer: 'A configured, ordered list of security filters plus a request matcher, built from `HttpSecurity`. Since Spring Security 6 it replaces extending `WebSecurityConfigurerAdapter`.' },
    { level: 'intermediate', question: 'Which filter produces 401 or 403 responses?', answer: '`ExceptionTranslationFilter` catches security exceptions from later filters: an `AuthenticationException` or anonymous access-denied goes to the authentication entry point (401), an `AccessDeniedException` for an authenticated user goes to the access denied handler (403).' },
    { level: 'intermediate', question: 'How do you add a custom filter in the correct place?', answer: 'Create it, typically as a `OncePerRequestFilter`, and register it with `http.addFilterBefore/After(filter, KnownFilter.class)`, for example before `UsernamePasswordAuthenticationFilter` for token authentication.' },
    { level: 'advanced', question: 'When would you use more than one `SecurityFilterChain`?', answer: 'When parts of the app need different mechanisms, such as stateless JWT for `/api/**` and session form login for `/admin/**`; each chain has a `securityMatcher` and an `@Order`.' },
    { level: 'scenario', question: 'Requests to the API sometimes run your JWT filter twice and once outside security. What is the cause?', answer: 'The filter is a `@Component`, so Boot registers it as a regular servlet filter too. Create it without component scanning or disable its automatic registration with a `FilterRegistrationBean`.' },
    { level: 'production', question: 'A new endpoint is unexpectedly public in production. How do you find why?', answer: 'Enable security DEBUG logging, check which chain matched and the order of `requestMatchers` rules (a broad `permitAll` earlier wins), and add a test with MockMvc asserting 401 for anonymous access.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Inspect', task: 'Print the filter list for your application and explain each filter.', expected: 'You can name the role of every filter.' },
    { level: 'intermediate', title: 'Custom filter', task: 'Add an API key filter before the username/password filter.', expected: 'Valid keys authenticate and invalid keys return 401.' },
    { level: 'advanced', title: 'Two chains', task: 'Configure stateless API and session-based admin chains.', expected: 'Tests prove the different behaviours.' },
  ],
  quiz: [
    { question: 'Which filter runs last in the chain?', options: ['CsrfFilter', 'ExceptionTranslationFilter', 'AuthorizationFilter'], answer: 2, explanation: 'It decides after authentication.' },
    { question: 'How is the chain selected for a request?', options: ['Randomly', 'First matching securityMatcher by order', 'All chains run'], answer: 1, explanation: 'Only one chain handles a request.' },
    { question: 'Why not annotate a security filter with @Component?', options: ['It will not compile', 'It gets registered as a servlet filter too', 'It disables CSRF'], answer: 1, explanation: 'It would run outside the chain.' },
  ],
  diagrams: [],
};
