import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'rest-api',
  topicId: 'jwt',
  title: 'JWT Authentication',
  level: 'intermediate',
  minutes: 55,
  summary:
    'How JSON Web Tokens work, how to issue and verify them in Express and Spring Boot, how Angular sends them, and how to handle expiry, refresh tokens and storage securely.',

  definition: [
    'A JSON Web Token (JWT) is a compact, URL-safe string that carries claims (such as user id and role) and a signature. It has three Base64URL-encoded parts separated by dots: `header.payload.signature`.',
    'In JWT authentication, the server verifies a user’s credentials once, issues a signed access token, and the client sends that token on later requests in the `Authorization: Bearer <token>` header. The server verifies the signature and expiry on each request instead of looking up a session.',
  ],
  why: [
    'With classic server sessions, the server stores session data and the browser sends a session cookie. That works well for a single server-rendered app, but in distributed systems every instance needs access to the session store, and non-browser clients (mobile apps, other services) need a different mechanism.',
    'A signed token is self-contained: any instance that knows the verification key can authenticate the request without a shared session store, which suits stateless REST APIs, horizontal scaling and microservices. The trade-off is that tokens cannot easily be revoked before they expire, so access tokens must be short-lived and paired with a refresh mechanism.',
  ],
  internals: [
    'Header: `{"alg":"HS256","typ":"JWT"}` names the signing algorithm. Payload: registered claims such as `sub` (subject, usually the user id), `iat` (issued at), `exp` (expiry, seconds since epoch), `iss` and `aud`, plus custom claims such as `role`. Both are only Base64URL-encoded — anyone can decode them — so never put secrets or sensitive personal data in a JWT.',
    'Signature: with HS256 the server computes HMAC-SHA256(base64url(header) + "." + base64url(payload), secret). With RS256/ES256 it signs with a private key and anyone with the public key can verify. On each request the server recomputes or verifies the signature; if a single character of the header or payload was changed, verification fails.',
    'Verification must also check `exp` (and `nbf`, `iss`, `aud` when used) and must pin the expected algorithm. Accepting the algorithm from the token header leads to known attacks such as `alg: none` or RS256/HS256 confusion.',
    'Refresh flow: the access token lives minutes (e.g. 15); a refresh token lives days and is stored as an `HttpOnly`, `Secure`, `SameSite` cookie, unreadable by JavaScript. When the API returns 401 for an expired access token, the client calls `/auth/refresh`; the server validates the refresh token (stored hashed in the database so it can be revoked), rotates it — issuing a new one and invalidating the old one — and returns a new access token. Reuse of an old refresh token indicates theft and revokes the whole token family.',
  ],
  syntax: [
    {
      title: 'Anatomy of a JWT',
      level: 'beginner',
      language: 'text',
      code: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc2NjAwMDAwMCwiZXhwIjoxNzY2MDAwOTAwfQ.<signature>

Header  (decoded): { "alg": "HS256", "typ": "JWT" }
Payload (decoded): { "sub": "42", "role": "admin", "iat": 1766000000, "exp": 1766000900 }
Signature        : HMACSHA256(base64url(header) + "." + base64url(payload), secret)

Request header   : Authorization: Bearer eyJhbGciOi...`,
    },
  ],
  examples: [
    {
      title: 'Issuing and verifying tokens in Express',
      level: 'beginner',
      language: 'javascript',
      filename: 'auth.routes.js',
      code: `import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from './user.model.js';

const router = express.Router();
const ACCESS_TTL = '15m';

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  // Same message for unknown email and wrong password: do not reveal which one failed
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  const accessToken = jwt.sign(
    { sub: user.id, role: user.role },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: ACCESS_TTL },
  );
  res.json({ accessToken, expiresIn: 900 });
});

export function authenticate(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer /, '');
  if (!token) return res.status(401).json({ message: 'Missing token' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token';
    res.status(401).json({ message });
  }
}

router.get('/me', authenticate, (req, res) => res.json(req.user));
export { router as authRouter };`,
      output: `POST /auth/login (valid)   → 200 { "accessToken": "eyJ…", "expiresIn": 900 }
POST /auth/login (invalid) → 401 { "message": "Invalid email or password" }
GET  /auth/me (Bearer …)   → 200 { "id": "665f…", "role": "admin" }
GET  /auth/me (expired)    → 401 { "message": "Token expired" }`,
      steps: [
        'The password is compared against the stored bcrypt hash; bcrypt extracts the salt from the hash and compares in constant time.',
        '`jwt.sign` creates header and payload, adds `iat` and `exp`, and signs with the secret.',
        '`jwt.verify` checks the signature with the pinned algorithm and rejects expired tokens with `TokenExpiredError`.',
        'On success the middleware attaches the user to the request for later handlers.',
      ],
    },
    {
      title: 'Angular functional interceptor with one-time refresh',
      level: 'intermediate',
      language: 'typescript',
      filename: 'auth.interceptor.ts',
      code: `import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const withToken = (req: HttpRequest<unknown>, token: string | null) =>
  token ? req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }) : req;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);

  // Never attach tokens to third-party origins or to the refresh call itself
  if (!req.url.startsWith('/api') || req.url.endsWith('/auth/refresh')) {
    return next(req);
  }

  return next(withToken(req, auth.accessToken())).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        // refresh() posts to /api/auth/refresh with { withCredentials: true }
        // so the browser sends the HttpOnly refresh cookie, and stores the new access token
        return auth.refresh().pipe(switchMap((token) => next(withToken(req, token))));
      }
      return throwError(() => error);
    }),
  );
};

// app.config.ts
// provideHttpClient(withFetch(), withInterceptors([authInterceptor]))`,
      steps: [
        'The access token is kept in memory (a signal in `AuthService`), not in localStorage, reducing exposure to XSS.',
        'Requests to the API get the `Authorization` header; third-party requests never receive the token.',
        'On 401 the interceptor calls `refresh()` once, then retries the original request with the new token.',
        'In a real app, `refresh()` should share one in-flight request (e.g. with `shareReplay`) so ten parallel 401s cause one refresh, and should log out if refresh fails.',
      ],
    },
    {
      title: 'Stateless JWT security in Spring Boot (resource server)',
      level: 'advanced',
      language: 'java',
      filename: 'SecurityConfig.java',
      code: `package com.tuc.ims.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        return http
            .csrf(csrf -> csrf.disable()) // stateless API using Authorization headers, not cookies
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .oauth2ResourceServer(rs -> rs.jwt(jwt -> jwt.jwtAuthenticationConverter(rolesFromClaim())))
            .build();
    }

    @Bean
    JwtDecoder jwtDecoder(AppSecurityProperties props) {
        var key = new SecretKeySpec(props.jwtSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        return NimbusJwtDecoder.withSecretKey(key).build(); // verifies signature and exp
    }

    private JwtAuthenticationConverter rolesFromClaim() {
        var authorities = new JwtGrantedAuthoritiesConverter();
        authorities.setAuthoritiesClaimName("role");
        authorities.setAuthorityPrefix("ROLE_");
        var converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authorities);
        return converter;
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}

// In a controller:
// @PreAuthorize("hasRole('FACULTY') or hasRole('ADMIN')")
// @GetMapping("/api/students/{id}") public StudentDto get(@PathVariable Long id) { … }`,
      steps: [
        'The filter chain is stateless: no HTTP session is created; every request must carry a token.',
        'CSRF protection is disabled only because authentication uses the Authorization header, which browsers do not send automatically. Keep CSRF on for cookie-based auth.',
        '`oauth2ResourceServer().jwt()` installs a `BearerTokenAuthenticationFilter` that extracts the token and uses the `JwtDecoder` to verify signature and expiry.',
        'The converter maps the `role` claim (e.g. "ADMIN") to the authority `ROLE_ADMIN`, so `hasRole("ADMIN")` and `@PreAuthorize` work.',
        'The secret comes from configuration properties (environment variables), never from source code; it must be at least 256 bits for HS256.',
      ],
    },
  ],
  lineByLine: [
    { code: "{ algorithm: 'HS256', expiresIn: '15m' }", note: 'Short-lived access tokens limit the damage if one leaks, because JWTs cannot easily be revoked.' },
    { code: "jwt.verify(token, secret, { algorithms: ['HS256'] })", note: 'Always pin accepted algorithms; never trust the `alg` field from the token.' },
    { code: 'req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })', note: 'HTTP requests are immutable in Angular; interceptors clone them to add headers.' },
    { code: '.sessionCreationPolicy(SessionCreationPolicy.STATELESS)', note: 'Spring Security will not create or use an HttpSession; identity comes only from the token.' },
  ],
  realWorld: [
    'The TUC capstones (Spring Boot + MySQL and Node.js + MongoDB) both require JWT authentication with Admin/Faculty/Student roles, password hashing with BCrypt and protected routes — the exact pieces shown here.',
    'Identity providers such as Keycloak, Auth0, Okta and Azure AD issue RS256-signed JWTs via OAuth2/OpenID Connect; APIs verify them with the provider’s public keys (JWKS) and never see user passwords.',
    'Microservices propagate the user’s access token (or exchange it) so downstream services can authorise requests without calling the auth service each time.',
  ],
  mistakes: [
    { mistake: 'Storing sensitive data (passwords, card numbers) in the payload.', fix: 'The payload is only encoded, not encrypted. Store just identifiers and roles.' },
    { mistake: 'Long-lived access tokens (days or weeks).', fix: 'Keep access tokens short (5–15 minutes) and use rotating refresh tokens.' },
    { mistake: 'Keeping tokens in localStorage.', fix: 'Any XSS can read localStorage. Keep the access token in memory and the refresh token in an HttpOnly, Secure, SameSite cookie.' },
    { mistake: 'Not pinning the algorithm or skipping `exp` checks.', fix: 'Use a vetted library, specify allowed algorithms and validate exp, iss and aud.' },
    { mistake: 'Hard-coding or committing the signing secret.', fix: 'Load it from environment variables or a secrets manager and rotate it periodically.' },
    { mistake: 'Revealing whether the email or the password was wrong.', fix: 'Return one generic message and add rate limiting to the login endpoint.' },
  ],
  bestPractices: [
    'Use HTTPS everywhere; tokens are bearer credentials.',
    'Short-lived access tokens + rotating refresh tokens with reuse detection.',
    'Hash refresh tokens in the database so they can be revoked (logout, password change).',
    'Validate signature, algorithm, exp, iss and aud on every request.',
    'Prefer RS256/ES256 with a key-rotation strategy when several services verify tokens.',
    'Rate-limit login and refresh endpoints and log authentication failures.',
    'Authorise on the server for every request; hiding buttons in Angular is not security.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a JWT and what are its parts?', answer: 'A JWT is a signed token used to prove identity between a client and a server. It has three Base64URL parts separated by dots: the header (token type and signing algorithm), the payload (claims such as `sub`, `role`, `iat` and `exp`), and the signature, computed over the header and payload with a secret or private key. The signature lets the server detect any tampering.' },
    { level: 'beginner', question: 'Authentication vs authorization?', answer: 'Authentication answers "who are you?" — verifying identity, for example by checking a password and issuing a token. Authorization answers "what are you allowed to do?" — checking permissions, such as allowing only ADMIN users to delete students. A request can be authenticated (valid token, 401 otherwise) but still not authorized (403 Forbidden).' },
    { level: 'intermediate', question: 'Is a JWT encrypted? Can a user change their role in the token?', answer: 'A standard signed JWT (JWS) is not encrypted; anyone can decode the payload. A user can edit the payload, but then the signature no longer matches, and the server rejects the token during verification — as long as the server verifies signatures with a pinned algorithm and keeps the key secret. If confidentiality is needed, use encrypted tokens (JWE) or keep data server-side.' },
    { level: 'intermediate', question: 'Access token vs refresh token?', answer: 'The access token is short-lived and sent with every API request; if it leaks the window of misuse is small. The refresh token is long-lived, sent only to the refresh endpoint, stored in an HttpOnly cookie, and used to obtain new access tokens. Refresh tokens are stored (hashed) server-side so they can be revoked and rotated on each use.' },
    { level: 'advanced', question: 'How do you log out or revoke a JWT?', answer: 'An access JWT stays valid until it expires because the server does not store it. Practical approaches: keep access tokens very short; revoke the refresh token on logout (delete it from the database and clear the cookie) so no new access tokens can be issued; for immediate revocation, maintain a denylist of token ids (`jti`) in Redis until their expiry, or store a per-user token version that is checked on each request.' },
    { level: 'advanced', question: 'Where should a browser app store tokens?', answer: 'localStorage and sessionStorage are readable by any script, so an XSS bug exposes the token. A common secure pattern is: keep the short-lived access token in memory in the Angular app and store the refresh token in an HttpOnly, Secure, SameSite=Strict/Lax cookie scoped to the refresh path. Alternatively use a backend-for-frontend that keeps tokens server-side and uses a session cookie. Either way, mitigate CSRF for cookie-based endpoints and harden against XSS with CSP.' },
    { level: 'scenario', question: 'Users are logged out randomly every 15 minutes while actively using the app. How would you fix it?', answer: 'The access token expires after 15 minutes and the client does not refresh it. Implement the refresh flow: an HTTP interceptor catches 401 responses, calls the refresh endpoint once (sharing a single in-flight refresh among parallel requests), stores the new access token and retries the original request. Only if refresh fails should the user be redirected to login. Optionally refresh proactively shortly before `exp`.' },
    { level: 'production', question: 'Your API is moving from one service to ten microservices. How should JWT verification work?', answer: 'Use asymmetric signing (RS256/ES256): the auth server signs with a private key and publishes public keys at a JWKS endpoint. Each service verifies tokens locally with the public keys — no shared secret to leak and no call to the auth server per request. Include `iss` and `aud` claims and validate them per service, support key rotation via `kid`, keep tokens short-lived, and put coarse checks at the API gateway with fine-grained authorization in each service.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Decode and tamper', task: 'Generate a token with `jsonwebtoken`, decode its parts with `Buffer.from(part, "base64url")`, change the role in the payload, re-encode it and try to verify it.', expected: 'Verification fails with "invalid signature", and you can explain why.' },
    { level: 'intermediate', title: 'Role-based auth API', task: 'Complete the TUC Week 5 machine test: registration, login, bcrypt hashing, JWT generation, authentication middleware, and Admin-only, Faculty-only and Student-only routes with proper 401/403 responses.', expected: 'Supertest tests cover valid, missing, invalid and expired tokens and every role combination.' },
    { level: 'advanced', title: 'Refresh token rotation', task: 'Add refresh tokens stored hashed in MongoDB or MySQL, rotation on every use, reuse detection that revokes the token family, and an Angular interceptor that refreshes once and retries.', expected: 'Reusing an old refresh token logs the user out on all devices; parallel 401s trigger exactly one refresh request.' },
  ],
  quiz: [
    { question: 'Which part of a JWT prevents tampering?', options: ['Header', 'Payload', 'Signature', 'The Bearer prefix'], answer: 2, explanation: 'Changing the header or payload invalidates the signature.' },
    { question: 'Anyone who intercepts a signed JWT can…', options: ['Nothing — it is encrypted', 'Read its payload', 'Change the role and keep it valid', 'Recover the secret instantly'], answer: 1, explanation: 'JWS payloads are only Base64URL-encoded. That is why HTTPS and short expiry matter.' },
    { question: 'What status code fits a valid token with insufficient role?', options: ['400', '401', '403', '404'], answer: 2, explanation: '401 means not authenticated; 403 means authenticated but not allowed.' },
    { question: 'Best place for a refresh token in a browser app?', options: ['localStorage', 'A JavaScript variable', 'HttpOnly, Secure, SameSite cookie', 'The URL query string'], answer: 2, explanation: 'HttpOnly cookies cannot be read by scripts, limiting XSS impact.' },
  ],
  diagrams: ['jwt-auth', 'rest-request-lifecycle'],
};
