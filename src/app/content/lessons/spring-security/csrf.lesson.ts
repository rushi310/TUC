import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'csrf',
  title: 'CSRF',
  level: 'advanced',
  minutes: 14,
  summary: 'Cross-site request forgery and Spring Security: when CSRF applies (cookie-based authentication), how synchronizer and cookie-to-header tokens work, configuring CookieCsrfTokenRepository for Angular, SameSite cookies, and why stateless bearer-token APIs do not need CSRF tokens.',

  definition: [
    'CSRF tricks a logged-in user\'s browser into sending a state-changing request to a site where the browser automatically attaches the user\'s cookies; CSRF tokens prove the request came from the real application.',
  ],
  why: [
    'Any API that authenticates with cookies (sessions or refresh tokens) can be forced to transfer money, change emails or delete data from a malicious page.',
  ],
  internals: [
    'Spring Security enables CSRF protection by default for unsafe methods (POST, PUT, PATCH, DELETE).',
    'Synchronizer token: the server stores a token in the session and the page sends it back; cookie-to-header: the server sets a readable `XSRF-TOKEN` cookie and the client copies it into an `X-XSRF-TOKEN` header, which other sites cannot read.',
    'Angular\'s `HttpClient` (with `withXsrfConfiguration` defaults) sends `X-XSRF-TOKEN` automatically for same-origin mutating requests.',
    'APIs that only accept `Authorization: Bearer` tokens from headers are not vulnerable to classic CSRF because browsers do not attach those headers automatically.',
  ],
  syntax: [
    {
      title: 'Default behaviour',
      level: 'beginner',
      language: 'text',
      code: `POST /account/email (session cookie, no CSRF token) -> 403 Forbidden (Invalid CSRF Token)`,
    },
  ],
  examples: [
    {
      title: 'A CSRF attack on a cookie session',
      level: 'beginner',
      language: 'html',
      filename: 'evil-page.html',
      code: `<!-- hosted on https://evil.example, visited by a logged-in student -->
<form id="f" action="https://portal.college.test/account/email" method="POST">
  <input type="hidden" name="email" value="attacker@evil.example">
</form>
<script>document.getElementById('f').submit();</script>`,
      output: `Without CSRF protection: the browser sends the session cookie, the email changes to attacker@evil.example,
                         and the attacker resets the password.
With Spring Security defaults: 403 Invalid CSRF Token; nothing changes.
With SameSite=Lax session cookie: the cross-site POST carries no cookie -> 401/302 to login.`,
      steps: [
        'The attacker never sees the response; they only need the side effect.',
        'The forged form has no way to know the secret CSRF token.',
        'SameSite cookies block this simple case but not every scenario (for example same-site subdomains).',
      ],
    },
    {
      title: 'Cookie CSRF tokens for Angular',
      level: 'intermediate',
      language: 'java',
      filename: 'SpaCsrfConfig.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;

@Configuration
class SpaCsrfConfig {
    @Bean
    SecurityFilterChain spa(HttpSecurity http) throws Exception {
        http.securityMatcher("/api/v1/auth/**")              // cookie-based refresh and logout
            .csrf(c -> c.spa())                               // Spring Security 6.4+: cookie repo + SPA-friendly handler
            .authorizeHttpRequests(a -> a.anyRequest().permitAll());
        return http.build();
    }
}
// Before 6.4:
// .csrf(c -> c.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
//             .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler()))

// Angular (app.config.ts):
// provideHttpClient(withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }))`,
      output: `GET  /api/v1/auth/csrf            -> Set-Cookie: XSRF-TOKEN=8f1c...; Path=/   (readable by JS)
POST /api/v1/auth/refresh  Cookie: refresh_token=..., XSRF-TOKEN=8f1c...  Header: X-XSRF-TOKEN: 8f1c... -> 200
POST /api/v1/auth/refresh  from evil.example (cookie sent, header missing)                          -> 403`,
      steps: [
        'The cookie is readable by your own scripts, but another site cannot read it, so it cannot set the header.',
        'Angular copies the cookie into the header automatically for relative-URL, non-GET requests.',
        'A request without a matching header and cookie is rejected.',
      ],
    },
    {
      title: 'Stateless APIs and a mixed design',
      level: 'advanced',
      language: 'text',
      filename: 'csrf-decision.md',
      code: `Chain                  | Credentials sent by browser automatically? | CSRF protection
-----------------------|--------------------------------------------|---------------------------------
/api/** (Bearer JWT)   | No: token set by code in Authorization     | Disabled (stateless)
/api/v1/auth/refresh   | Yes: HttpOnly refresh cookie               | Enabled: CSRF token, SameSite=Strict, Origin check
/admin/** (form login) | Yes: JSESSIONID                            | Enabled (default)

Review question: "Can a page on another site make this request succeed with the user's credentials?"`,
      output: `/api/v1/students DELETE from evil.example -> no Authorization header -> 401
/api/v1/auth/refresh from evil.example    -> cookie withheld (SameSite=Strict) and token missing -> 403
/admin/settings POST from evil.example    -> 403 Invalid CSRF Token`,
      steps: [
        'The decision depends on how credentials travel, not on whether the app is an "API".',
        'If you ever move the access token into a cookie, CSRF protection must be re-enabled.',
        'XSS defeats CSRF protection entirely, so output encoding and CSP still matter.',
      ],
    },
  ],
  lineByLine: [
    { code: 'http.csrf(c -> c.disable()) on a session-based app', note: 'Every state-changing endpoint becomes forgeable.' },
    { code: '@GetMapping("/account/delete")', note: 'GET must be safe; links and images can trigger it cross-site.' },
  ],
  realWorld: [
    'A refresh endpoint that reads an HttpOnly cookie keeps CSRF protection (or SameSite=Strict plus an Origin check), while JWT-authenticated API calls disable it.',
  ],
  mistakes: [
    { mistake: 'Thinking CORS prevents CSRF.', fix: 'Forms and simple requests are sent without preflight.' },
    { mistake: 'Making the session cookie readable to JavaScript to use it as a CSRF token.', fix: 'Exposes the session to XSS.' },
  ],
  bestPractices: [
    'Disable CSRF only for stateless, header-authenticated chains.',
    'Use SameSite=Lax or Strict cookies as defence in depth, not as the only defence.',
    'Never change state with GET requests.',
  ],
  interview: [
    { level: 'beginner', question: 'What is CSRF and why does it work?', answer: 'An attacker\'s page makes the victim\'s browser send a request to a trusted site; the browser automatically attaches the site\'s cookies, so the request is authenticated even though the user did not intend it.' },
    { level: 'beginner', question: 'When does an application need CSRF protection?', answer: 'When the browser sends credentials automatically, such as session cookies, cookie-held tokens or HTTP basic credentials, and the endpoint changes state.' },
    { level: 'intermediate', question: 'How does the cookie-to-header CSRF pattern work?', answer: 'The server sets a random token in a cookie readable by the site\'s JavaScript; the client copies it into a request header, and the server checks they match. Other origins cannot read the cookie, so they cannot produce the header.' },
    { level: 'intermediate', question: 'Why can stateless APIs using bearer tokens disable CSRF?', answer: 'The browser never adds the `Authorization` header automatically; only the application\'s own code does, so a cross-site page cannot make authenticated requests on the user\'s behalf.' },
    { level: 'advanced', question: 'How do SameSite cookies help against CSRF?', answer: '`SameSite=Lax` or `Strict` stops browsers from sending the cookie on cross-site requests (Lax still allows top-level GET navigations), blocking most CSRF, but tokens remain recommended as a further layer.' },
    { level: 'scenario', question: 'After moving the JWT from memory into an HttpOnly cookie for convenience, a scan reports CSRF. What do you change?', answer: 'Re-enable CSRF protection for those endpoints with cookie-to-header tokens, set SameSite=Strict or Lax, verify Origin headers, and make sure no GET endpoints change state.' },
    { level: 'production', question: 'An Angular POST fails with 403 Invalid CSRF Token after an upgrade to Spring Security 6. What is a likely cause?', answer: 'Spring Security 6 changed the default token handler to an XOR-masked, deferred token, so the raw cookie value no longer matches; use `csrf.spa()` (6.4+) or a SPA token handler and make sure the token cookie is loaded before the first POST.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Attack', task: 'Reproduce a CSRF attack against an app with CSRF disabled in a lab.', expected: 'The forged form changes data, then fails once protection is on.' },
    { level: 'intermediate', title: 'SPA', task: 'Configure cookie CSRF tokens for the refresh endpoint and Angular.', expected: 'Requests without the header return 403.' },
    { level: 'advanced', title: 'Decide', task: 'Write a CSRF decision table for every chain in your app.', expected: 'Each chain\'s choice is justified by how credentials travel.' },
  ],
  quiz: [
    { question: 'When is CSRF protection needed?', options: ['For every API', 'When browsers send credentials automatically', 'Only for GET'], answer: 1, explanation: 'Cookies make forged requests authenticated.' },
    { question: 'Which header does Angular send by default?', options: ['X-CSRF', 'X-XSRF-TOKEN', 'Authorization'], answer: 1, explanation: 'It copies the XSRF-TOKEN cookie.' },
    { question: 'Why are pure bearer-token APIs safe from classic CSRF?', options: ['Tokens are encrypted', 'Browsers do not attach the header automatically', 'CORS blocks all requests'], answer: 1, explanation: 'Only your code sets Authorization.' },
  ],
  diagrams: [],
};
