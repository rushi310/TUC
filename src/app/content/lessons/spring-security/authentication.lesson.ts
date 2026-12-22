import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'authentication',
  title: 'Authentication',
  level: 'advanced',
  minutes: 18,
  summary: 'How Spring Security 6 authenticates users: authentication versus authorisation, the Authentication object and SecurityContext, AuthenticationManager and ProviderManager, UserDetailsService, and custom authentication providers.',

  definition: [
    'Authentication proves who a caller is; Spring Security represents the result as an `Authentication` stored in the `SecurityContext`, produced by an `AuthenticationManager` that delegates to `AuthenticationProvider`s.',
  ],
  why: [
    'Every later decision (authorisation, auditing, ownership checks) depends on a correct and trustworthy identity.',
  ],
  internals: [
    'Authentication answers "who are you?"; authorisation answers "what may you do?". They are separate steps.',
    '`ProviderManager` asks each `AuthenticationProvider` that `supports()` the token type; `DaoAuthenticationProvider` loads a `UserDetails` from a `UserDetailsService` and checks the password with a `PasswordEncoder`.',
    'On success, the `Authentication` (principal, authorities, authenticated = true) is placed in the `SecurityContextHolder` for the request thread.',
    'Failures throw `AuthenticationException` subtypes such as `BadCredentialsException`, `DisabledException` and `LockedException`.',
  ],
  syntax: [
    {
      title: 'Reading the current user',
      level: 'beginner',
      language: 'java',
      code: `Authentication auth = SecurityContextHolder.getContext().getAuthentication();
String username = auth.getName();`,
    },
  ],
  examples: [
    {
      title: 'UserDetailsService backed by JPA',
      level: 'beginner',
      language: 'java',
      filename: 'JpaUserDetailsService.java',
      code: `import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

@Service
class JpaUserDetailsService implements UserDetailsService {
    private final AppUserRepository users;
    JpaUserDetailsService(AppUserRepository users) { this.users = users; }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        AppUser u = users.findByEmail(email.trim().toLowerCase())
            .orElseThrow(() -> new UsernameNotFoundException("Bad credentials"));
        return User.withUsername(u.getEmail())
            .password(u.getPasswordHash())
            .authorities(u.getRoles().stream().map(r -> new SimpleGrantedAuthority("ROLE_" + r)).toList())
            .disabled(!u.isActive())
            .accountLocked(u.isLocked())
            .build();
    }
}
// With this bean and a PasswordEncoder bean, Boot configures DaoAuthenticationProvider automatically.`,
      output: `POST /login with correct email and password     -> authenticated, authorities [ROLE_FACULTY]
POST /login with wrong password                 -> BadCredentialsException -> 401
POST /login with unknown email                  -> 401 (same response; UsernameNotFoundException is hidden as bad credentials)
POST /login for a locked account                -> LockedException -> 401`,
      steps: [
        'The service only loads data; the provider compares the password hash.',
        'By default `hideUserNotFoundExceptions` turns an unknown user into "Bad credentials", preventing account enumeration.',
        'Locked and disabled flags are enforced by the provider before the password is accepted.',
      ],
    },
    {
      title: 'Authenticating in a login endpoint',
      level: 'intermediate',
      language: 'java',
      filename: 'AuthController.java',
      code: `import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.*;

record LoginRequest(String email, String password) { }
record LoginResponse(String accessToken) { }

@RestController
class AuthController {
    private final AuthenticationManager authManager;
    private final TokenService tokens;
    AuthController(AuthenticationManager authManager, TokenService tokens) { this.authManager = authManager; this.tokens = tokens; }

    @PostMapping("/api/v1/auth/login")
    ResponseEntity<LoginResponse> login(@RequestBody LoginRequest req) {
        try {
            Authentication auth = authManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(req.email(), req.password()));
            return ResponseEntity.ok(new LoginResponse(tokens.issue(auth)));
        } catch (AuthenticationException e) {
            return ResponseEntity.status(401).build();
        }
    }
}

// configuration
// @Bean AuthenticationManager authenticationManager(UserDetailsService uds, PasswordEncoder enc) {
//     DaoAuthenticationProvider p = new DaoAuthenticationProvider(uds);   // Spring Security 6.3+ constructor
//     p.setPasswordEncoder(enc);
//     return new ProviderManager(p);
// }`,
      output: `POST /api/v1/auth/login {"email":"ravi@college.test","password":"correct"} -> 200 {"accessToken":"eyJ..."}
POST /api/v1/auth/login {"email":"ravi@college.test","password":"wrong"}   -> 401 (no body, no hint)`,
      steps: [
        '`unauthenticated(...)` builds the request token; the manager returns an authenticated token on success.',
        'Every authentication failure becomes the same 401 response.',
        'Rate-limit this endpoint, as covered in secure API development.',
      ],
    },
    {
      title: 'A custom AuthenticationProvider',
      level: 'advanced',
      language: 'java',
      filename: 'ApiKeyAuthenticationProvider.java',
      code: `import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.authority.AuthorityUtils;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

final class ApiKeyAuthentication extends AbstractAuthenticationToken {
    private final String key; private final String client;
    ApiKeyAuthentication(String key) { super(null); this.key = key; this.client = null; }
    ApiKeyAuthentication(String client, boolean ok) {
        super(AuthorityUtils.createAuthorityList("ROLE_INTEGRATION")); this.key = null; this.client = client; setAuthenticated(ok);
    }
    @Override public Object getCredentials() { return key; }
    @Override public Object getPrincipal() { return client; }
}

final class ApiKeyAuthenticationProvider implements AuthenticationProvider {
    private final ApiClientRepository clients;
    ApiKeyAuthenticationProvider(ApiClientRepository clients) { this.clients = clients; }

    @Override
    public Authentication authenticate(Authentication a) throws AuthenticationException {
        String presented = (String) a.getCredentials();
        String prefix = presented.length() > 8 ? presented.substring(0, 8) : "";
        ApiClient c = clients.findByKeyPrefix(prefix).orElseThrow(() -> new BadCredentialsException("Invalid key"));
        byte[] expected = c.keySha256();
        byte[] actual = Sha256.of(presented.getBytes(StandardCharsets.UTF_8));
        if (!MessageDigest.isEqual(expected, actual)) throw new BadCredentialsException("Invalid key");
        return new ApiKeyAuthentication(c.name(), true);
    }

    @Override
    public boolean supports(Class<?> type) { return ApiKeyAuthentication.class.isAssignableFrom(type); }
}`,
      output: `X-Api-Key: sk_live_ab12cd34...valid      -> Authentication(principal="attendance-sync", ROLE_INTEGRATION)
X-Api-Key: sk_live_ab12cd34...tampered   -> BadCredentialsException -> 401
Bearer token request                     -> provider skipped (supports() is false), JWT provider used`,
      steps: [
        '`supports` lets several providers live in one `ProviderManager`.',
        'Only a SHA-256 hash of the key is stored; a prefix finds the row, and `MessageDigest.isEqual` compares in constant time.',
        'A filter (see security filters) extracts the header and calls the manager with the unauthenticated token.',
      ],
    },
  ],
  lineByLine: [
    { code: 'if (user == null) return "No such user"; else return "Wrong password";', note: 'Reveals which emails exist.' },
    { code: 'SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(name, null, List.of()))', note: 'Marks a user as authenticated without checking anything.' },
  ],
  realWorld: [
    'A college portal authenticates staff against its own user table and students through the university identity provider, using two providers in one manager.',
  ],
  mistakes: [
    { mistake: 'Doing authorisation checks inside `UserDetailsService`.', fix: 'It only loads user data; access rules belong elsewhere.' },
    { mistake: 'Storing the raw password in the Authentication after login.', fix: 'Credentials are erased by default; keep it that way.' },
  ],
  bestPractices: [
    'Return the same generic error for unknown user and wrong password.',
    'Load users by a normalised username or email.',
    'Model account status (enabled, locked) in `UserDetails` and let Spring enforce it.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between authentication and authorisation in Spring Security?', answer: 'Authentication establishes the caller\'s identity and produces an `Authentication` with authorities; authorisation then decides, using those authorities and rules, whether that identity may perform a specific request or method.' },
    { level: 'beginner', question: 'What is the role of `AuthenticationManager` and `ProviderManager`?', answer: '`AuthenticationManager` is the single entry point with `authenticate()`. Its usual implementation `ProviderManager` loops through `AuthenticationProvider`s that support the token type until one succeeds or throws.' },
    { level: 'intermediate', question: 'What does `UserDetailsService` do and what does it not do?', answer: 'It loads a user\'s data (username, password hash, authorities, account flags) by username. It does not compare passwords or decide access; the provider and the authorisation layer do that.' },
    { level: 'intermediate', question: 'Where is the authenticated user stored during a request?', answer: 'In the `SecurityContext` held by `SecurityContextHolder`, which is thread-bound by default; filters set it for each request and clear it afterwards.' },
    { level: 'advanced', question: 'Why does Spring hide `UsernameNotFoundException` as bad credentials?', answer: 'To prevent user enumeration: if responses differed, attackers could learn which accounts exist and focus password guessing on them.' },
    { level: 'scenario', question: 'A team wants both database logins for staff and API keys for partner systems. How do you design it in Spring Security?', answer: 'Use separate authentication token types with one provider each (`DaoAuthenticationProvider` and an API key provider), a filter that turns the API key header into an unauthenticated token, and distinct authorities for partners, possibly in a separate filter chain.' },
    { level: 'production', question: 'After a security review you must lock accounts after repeated failures without enabling denial of service against users. What do you implement?', answer: 'Track failures per account and per IP, use temporary, increasing lockouts or CAPTCHAs instead of permanent locks, rate-limit the login endpoint, alert on spikes, and let users unlock through verified email.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Login', task: 'Implement a JPA `UserDetailsService` and a login endpoint.', expected: 'Wrong password and unknown user return the same 401.' },
    { level: 'intermediate', title: 'Account status', task: 'Add locked and disabled flags and prove they block login.', expected: 'Locked accounts cannot authenticate.' },
    { level: 'advanced', title: 'Two providers', task: 'Add an API key provider next to password login.', expected: 'Each request type authenticates with its own provider.' },
  ],
  quiz: [
    { question: 'Which component compares the password hash?', options: ['UserDetailsService', 'DaoAuthenticationProvider', 'SecurityContextHolder'], answer: 1, explanation: 'The provider uses the PasswordEncoder.' },
    { question: 'Where is the current Authentication kept?', options: ['In the HTTP session only', 'In the SecurityContext', 'In a cookie'], answer: 1, explanation: 'SecurityContextHolder holds it per thread.' },
    { question: 'What does supports() decide?', options: ['Which token types a provider handles', 'Which URLs are public', 'Which roles exist'], answer: 0, explanation: 'ProviderManager uses it to pick providers.' },
  ],
  diagrams: [],
};
