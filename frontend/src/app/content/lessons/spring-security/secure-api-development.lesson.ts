import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'secure-api-development',
  title: 'Secure API Development',
  level: 'advanced',
  minutes: 20,
  summary: 'Building secure Spring Boot APIs end to end: the OWASP API Security Top 10 (2023) applied to Spring, object-level and property-level authorisation, rate limiting login and expensive endpoints, security headers, input limits, dependency scanning and a pre-release review checklist.',

  definition: [
    'Secure API development is the practice of designing, coding, testing and operating APIs so that the common attack classes in the OWASP API Security Top 10 are prevented or limited.',
  ],
  why: [
    'Most real API breaches come from simple, repeated mistakes such as missing ownership checks or unlimited login attempts, not from exotic attacks.',
  ],
  internals: [
    'OWASP API Top 10 2023 includes broken object level authorisation (API1), broken authentication (API2), broken object property level authorisation (API3), unrestricted resource consumption (API4), broken function level authorisation (API5) and security misconfiguration (API8).',
    'Rate limiting can live in a gateway (Nginx, cloud API gateway) or in the application with a token bucket library such as Bucket4j keyed by user or IP.',
    'Spring Security writes security headers by default (X-Content-Type-Options, X-Frame-Options, Cache-Control, HSTS on HTTPS); CSP can be added.',
    'Tools: OWASP Dependency-Check or Dependabot for libraries, spotbugs/find-sec-bugs or Semgrep for code, and ZAP for running applications.',
  ],
  syntax: [
    {
      title: 'Request size limits',
      level: 'beginner',
      language: 'yaml',
      code: `server:
  tomcat:
    max-swallow-size: 2MB
spring:
  servlet:
    multipart:
      max-file-size: 5MB
      max-request-size: 5MB`,
    },
  ],
  examples: [
    {
      title: 'Fixing broken object property level authorisation',
      level: 'beginner',
      language: 'java',
      filename: 'ProfileController.java',
      code: `import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

// VULNERABLE: binds the entity, so {"role":"ADMIN","verified":true} is accepted
// @PutMapping("/api/v1/me") AppUser update(@RequestBody AppUser body) { return users.save(body); }

record UpdateProfile(@NotBlank @Size(max = 100) String displayName,
                     @Size(max = 280) String bio) { }
record ProfileView(String displayName, String bio) { }

@RestController
class ProfileController {
    private final ProfileService profiles;
    ProfileController(ProfileService profiles) { this.profiles = profiles; }

    @PutMapping("/api/v1/me")
    ProfileView update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateProfile body) {
        return profiles.update(jwt.getSubject(), body);   // id from the token, never from the body
    }
}`,
      output: `PUT /api/v1/me {"displayName":"Asha","role":"ADMIN"}
VULNERABLE version: role becomes ADMIN (mass assignment)
FIXED version:      200 {"displayName":"Asha","bio":null}; "role" is ignored, nothing else changes`,
      steps: [
        'The input DTO lists only the fields a user may change.',
        'The output DTO omits internal fields such as password hash and roles.',
        'The user id comes from the verified token, so the caller cannot edit someone else.',
      ],
    },
    {
      title: 'Rate limiting the login endpoint',
      level: 'intermediate',
      language: 'java',
      filename: 'LoginRateLimitFilter.java',
      code: `import io.github.bucket4j.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;

class LoginRateLimitFilter extends OncePerRequestFilter {
    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();

    private Bucket newBucket() {
        return Bucket.builder()
            .addLimit(Bandwidth.builder().capacity(5).refillIntervally(5, Duration.ofMinutes(1)).build())
            .build();
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        return !("POST".equals(req.getMethod()) && "/api/v1/auth/login".equals(req.getRequestURI()));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String key = req.getRemoteAddr();                 // behind a proxy: use the trusted forwarded address
        ConsumptionProbe probe = buckets.computeIfAbsent(key, k -> newBucket()).tryConsumeAndReturnRemaining(1);
        if (probe.isConsumed()) { chain.doFilter(req, res); return; }
        res.setStatus(429);
        res.setHeader("Retry-After", String.valueOf(Math.max(1, probe.getNanosToWaitForRefill() / 1_000_000_000)));
        res.setContentType("application/problem+json");
        res.getWriter().write("{\\"title\\":\\"Too Many Requests\\",\\"status\\":429}");
    }
}`,
      output: `Attempts 1-5 within a minute from 203.0.113.7 -> 401 or 200 as usual
Attempt 6                                      -> 429 Retry-After: 48
Another IP                                     -> unaffected`,
      steps: [
        'A token bucket allows five attempts per minute per address.',
        'An in-memory map works for one instance; several instances need a shared store (Redis via Bucket4j\'s proxy manager) or a gateway limit.',
        'Combine with per-account limits so attackers rotating IPs still cannot guess one user\'s password quickly.',
      ],
    },
    {
      title: 'A pre-release security checklist',
      level: 'advanced',
      language: 'text',
      filename: 'SECURITY-CHECKLIST.md',
      code: `Authentication
[ ] Passwords hashed with bcrypt/argon2; login rate-limited; generic error messages
[ ] Access tokens <= 15 min; refresh tokens rotated, hashed, revocable
Authorisation
[ ] Access matrix test covers every endpoint x role
[ ] Every id from the client is checked for ownership (API1)
[ ] Input/output DTOs only; no entity binding (API3)
Resource consumption
[ ] Page size capped; request size limits; timeouts on outbound calls (API4)
Configuration
[ ] Actuator restricted; Swagger UI off in prod; CORS allow-list; CSRF where cookies are used
[ ] Secrets from environment/secret manager; none in Git (scanner in CI)
[ ] Error responses contain no stack traces; logs contain no tokens or passwords
Dependencies and testing
[ ] Dependency scan with no unresolved critical findings
[ ] ZAP baseline scan reviewed`,
      output: `Release 2.3 review results:
  12 of 13 items passed.
  Failed: "page size capped" on /api/v1/audit-log -> fixed with max-page-size and @Max(100) before release.
  Remaining risk documented: rate limits are per instance until Redis-backed buckets ship in 2.4.`,
      steps: [
        'Each item maps to an OWASP API Top 10 category or a lesson in this domain.',
        'A failed item blocks the release or is recorded as an accepted, owned risk.',
        'A checklist does not prove the API is secure; it catches repeated mistakes. Penetration tests and reviews still matter.',
      ],
    },
  ],
  lineByLine: [
    { code: 'return userRepository.findById(id) in GET /api/v1/users/{id}', note: 'No ownership check (BOLA): any user reads any profile.' },
    { code: '@ExceptionHandler returning e.toString()', note: 'Leaks class names, SQL and stack details.' },
  ],
  realWorld: [
    'Before each release, the college API team runs dependency scans in CI, an access matrix test suite and a ZAP baseline scan, and walks through a short checklist.',
  ],
  mistakes: [
    { mistake: 'Relying only on hiding endpoints from the UI.', fix: 'Attackers call the API directly.' },
    { mistake: 'Treating a passed scan as proof of security.', fix: 'Scanners miss logic flaws such as missing ownership checks.' },
  ],
  bestPractices: [
    'Check ownership for every id from the client.',
    'Use DTOs for input and output so clients cannot set or see fields they should not.',
    'Limit request size, page size, rate and execution time.',
  ],
  interview: [
    { level: 'beginner', question: 'What is broken object level authorisation (BOLA) and how do you prevent it in Spring?', answer: 'An API returns or changes an object by an id from the client without checking that the caller may access it. Prevent it with ownership checks in services or method security, or by querying with both the id and the caller\'s id.' },
    { level: 'beginner', question: 'What is mass assignment and how do DTOs prevent it?', answer: 'Binding request JSON directly to entities lets clients set fields like `role` or `verified`. Input DTOs that list only editable fields ensure everything else is ignored.' },
    { level: 'intermediate', question: 'Why does rate limiting matter for APIs and where can you implement it?', answer: 'It slows brute-force and credential stuffing, limits scraping and protects resources from overload. It can be enforced in a gateway or reverse proxy, or in the app with libraries like Bucket4j backed by a shared store.' },
    { level: 'intermediate', question: 'Which security headers does Spring Security add by default?', answer: '`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, cache-control headers for authenticated responses, `X-XSS-Protection: 0` and `Strict-Transport-Security` on HTTPS requests; Content-Security-Policy must be configured explicitly.' },
    { level: 'advanced', question: 'How do you keep third-party dependencies secure?', answer: 'Use Dependabot or OWASP Dependency-Check in CI, update Spring Boot patch releases promptly, remove unused libraries and track advisories for critical components.' },
    { level: 'scenario', question: 'A partner reports they could download every student\'s record by incrementing ids. What is your incident response and fix?', answer: 'Treat it as a breach: confirm scope from logs, disable or patch the endpoint, add ownership checks and tests, notify according to policy and law, and review all similar endpoints for the same flaw.' },
    { level: 'production', question: 'Your login endpoint faces credential stuffing from thousands of IPs. Per-IP limits do not help. What do you add?', answer: 'Per-account throttling with increasing delays, breached-password checks, MFA, bot detection or CAPTCHA after failures, monitoring for unusual success rates, and notifying users of suspicious logins.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Property authorisation', task: 'Replace entity binding with input and output DTOs for the profile endpoint.', expected: 'Extra fields such as role are ignored.' },
    { level: 'intermediate', title: 'Rate limit', task: 'Add a login rate limit returning 429 with Retry-After.', expected: 'The sixth attempt in a minute is rejected.' },
    { level: 'advanced', title: 'Checklist', task: 'Run the security checklist against the Student Management API and fix failures.', expected: 'Each failed item is fixed or documented as an accepted risk.' },
  ],
  quiz: [
    { question: 'Which OWASP API risk is an unchecked id in the URL?', options: ['Broken object level authorization', 'Security misconfiguration', 'SSRF'], answer: 0, explanation: 'An unchecked id in the URL is Broken Object Level Authorization, the API1:2023 risk in the OWASP API Top 10.' },
    { question: 'What prevents mass assignment?', options: ['Longer passwords', 'Input DTOs with only editable fields', 'HTTPS'], answer: 1, explanation: 'Clients cannot bind fields that do not exist in the DTO.' },
    { question: 'Which status code signals rate limiting?', options: ['403', '429', '503'], answer: 1, explanation: '429 Too Many Requests.' },
  ],
  diagrams: [],
};
