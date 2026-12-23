import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'jwt',
  title: 'JWT',
  level: 'advanced',
  minutes: 22,
  summary: 'Implementing JWT authentication in Spring Boot with Spring Security\'s resource server: JWT structure, a login API that issues signed tokens, validation of signature and claims, mapping claims to authorities, short expiration and refresh tokens.',

  definition: [
    'A JSON Web Token is a signed, base64url-encoded set of claims (`header.payload.signature`); Spring Security\'s `oauth2-resource-server` validates bearer tokens with a `JwtDecoder` and builds the `Authentication` from claims.',
  ],
  why: [
    'Stateless APIs consumed by SPAs and mobile apps need a way to authenticate each request without server sessions; JWTs do that if issued and validated correctly.',
  ],
  internals: [
    'Header: algorithm and key id (`alg`, `kid`). Payload: claims such as `sub`, `exp`, `iat`, `iss`, `aud`, `roles`. Signature: HMAC (HS256) or RSA/EC (RS256, ES256).',
    'The payload is only encoded, not encrypted; anyone holding the token can read it.',
    '`BearerTokenAuthenticationFilter` reads `Authorization: Bearer ...`, `JwtDecoder` verifies signature and `exp`/`nbf`, and `JwtAuthenticationConverter` maps claims to authorities.',
    'Access tokens should be short-lived (5–15 minutes); a separate refresh token (stored server-side or hashed, rotated on use, in an HttpOnly cookie) obtains new ones.',
  ],
  syntax: [
    {
      title: 'Decoding a token payload by hand',
      level: 'beginner',
      language: 'text',
      code: `eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiIsInJvbGVzIjpbIkZBQ1VMVFkiXSwiZXhwIjoxNzc0MDAwMDAwfQ.<signature>
payload (base64url decoded): {"sub":"42","roles":["FACULTY"],"exp":1774000000}`,
    },
  ],
  examples: [
    {
      title: 'Issuing tokens at login',
      level: 'beginner',
      language: 'java',
      filename: 'TokenService.java',
      code: `import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import java.time.*;

@Service
class TokenService {
    private final JwtEncoder encoder;
    private final Clock clock;
    TokenService(JwtEncoder encoder, Clock clock) { this.encoder = encoder; this.clock = clock; }

    String issue(Authentication auth) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer("https://api.college.test")
            .audience(java.util.List.of("college-web"))
            .subject(auth.getName())
            .issuedAt(now)
            .expiresAt(now.plus(Duration.ofMinutes(15)))
            .claim("roles", auth.getAuthorities().stream().map(GrantedAuthority::getAuthority)
                                .map(a -> a.replace("ROLE_", "")).toList())
            .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
// Beans (secret from app.jwt.secret, at least 32 bytes):
// @Bean JwtEncoder jwtEncoder(SecretKey key) { return new NimbusJwtEncoder(new ImmutableSecret<>(key)); }
// @Bean JwtDecoder jwtDecoder(SecretKey key) { return NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build(); }`,
      output: `POST /api/v1/auth/login -> 200 {"accessToken":"eyJhbGciOiJIUzI1NiJ9.eyJpc3Mi...(payload).(signature)"}
decoded payload: {"iss":"https://api.college.test","aud":["college-web"],"sub":"ravi@college.test","roles":["FACULTY"],"iat":1774000000,"exp":1774000900}`,
      steps: [
        '`JwtEncoder`/`JwtDecoder` come from `spring-boot-starter-oauth2-resource-server` (Nimbus JOSE + JWT).',
        'The token expires 15 minutes after issue; roles are copied in at issue time.',
        'An injected `Clock` makes expiry testable.',
      ],
    },
    {
      title: 'Validating bearer tokens and mapping roles',
      level: 'intermediate',
      language: 'java',
      filename: 'JwtSecurityConfig.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.*;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class JwtSecurityConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http, JwtAuthenticationConverter converter) throws Exception {
        http.authorizeHttpRequests(a -> a
                .requestMatchers("/api/v1/auth/**").permitAll()
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(converter)))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(c -> c.disable());
        return http.build();
    }

    @Bean
    JwtAuthenticationConverter converter() {
        JwtGrantedAuthoritiesConverter roles = new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("roles");
        roles.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter c = new JwtAuthenticationConverter();
        c.setJwtGrantedAuthoritiesConverter(roles);
        return c;
    }

    @Bean
    OAuth2TokenValidator<Jwt> validator() {
        return new DelegatingOAuth2TokenValidator<>(
            JwtValidators.createDefaultWithIssuer("https://api.college.test"),
            new JwtClaimValidator<java.util.List<String>>("aud", aud -> aud != null && aud.contains("college-web")));
    }
    // jwtDecoder.setJwtValidator(validator()) where the decoder is built
}`,
      output: `GET /api/v1/students  Authorization: Bearer <valid token>      -> 200, authorities [ROLE_FACULTY]
GET /api/v1/students  token with modified payload             -> 401 WWW-Authenticate: Bearer error="invalid_token", error_description="...Invalid signature"
GET /api/v1/students  token expired 2 minutes ago             -> 401 error_description="Jwt expired at 2026-03-14T10:15:00Z"
GET /api/v1/students  token from another issuer               -> 401 The iss claim is not valid`,
      steps: [
        'The resource server adds `BearerTokenAuthenticationFilter`; no custom JWT filter is needed.',
        'Default validators check `exp` and `nbf` (with 60 seconds clock skew); issuer and audience are added explicitly.',
        'CSRF is disabled only because this chain is stateless and reads tokens from a header, not cookies.',
      ],
    },
    {
      title: 'Refresh tokens with rotation',
      level: 'advanced',
      language: 'java',
      filename: 'RefreshService.java',
      code: `import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.security.SecureRandom;
import java.time.*;
import java.util.Base64;

@Service
class RefreshService {
    private final RefreshTokenRepository store;     // stores SHA-256(token), userId, familyId, expiresAt, usedAt
    private final SecureRandom random = new SecureRandom();
    RefreshService(RefreshTokenRepository store) { this.store = store; }

    @Transactional
    public Issued rotate(String presented, Instant now) {
        RefreshToken current = store.findByHash(Sha256.hex(presented))
            .orElseThrow(InvalidRefresh::new);
        if (current.getUsedAt() != null) {                      // reuse of an old token: likely theft
            store.revokeFamily(current.getFamilyId());
            throw new InvalidRefresh();
        }
        if (current.getExpiresAt().isBefore(now)) throw new InvalidRefresh();
        current.markUsed(now);
        String next = newToken();
        store.save(new RefreshToken(Sha256.hex(next), current.getUserId(), current.getFamilyId(), now.plus(Duration.ofDays(14))));
        return new Issued(current.getUserId(), next);
    }

    private String newToken() {
        byte[] b = new byte[32]; random.nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    static ResponseCookie cookie(String token) {
        return ResponseCookie.from("refresh_token", token).httpOnly(true).secure(true)
            .sameSite("Strict").path("/api/v1/auth/refresh").maxAge(Duration.ofDays(14)).build();
    }
}`,
      output: `POST /api/v1/auth/refresh (cookie R1) -> 200 new access token, Set-Cookie: refresh_token=R2; HttpOnly; Secure; SameSite=Strict
POST /api/v1/auth/refresh (cookie R2) -> 200, cookie R3
POST /api/v1/auth/refresh (cookie R1 again, stolen copy) -> 401, whole family revoked; R3 also stops working`,
      steps: [
        'Refresh tokens are random values stored hashed, so they can be revoked, unlike stateless JWT access tokens.',
        'Each refresh returns a new token; reuse of an old one signals theft and revokes the whole family.',
        'The cookie is HttpOnly (no JavaScript access), Secure, SameSite=Strict and sent only to the refresh path.',
      ],
    },
  ],
  lineByLine: [
    { code: 'localStorage.setItem(\'token\', jwt) in the frontend', note: 'Any XSS can steal it; keep the access token in memory and the refresh token in an HttpOnly cookie.' },
    { code: 'JwtDecoder that accepts alg "none" or any algorithm in the header', note: 'Pin the expected algorithm.' },
  ],
  realWorld: [
    'The Angular frontend keeps the access token in memory, and the refresh token lives in an HttpOnly, Secure, SameSite cookie scoped to the refresh endpoint.',
  ],
  mistakes: [
    { mistake: '24-hour access tokens with no revocation.', fix: 'A stolen token works all day; keep them short and use refresh rotation.' },
    { mistake: 'Using a short, guessable HMAC secret.', fix: 'Attackers can brute-force it offline and forge tokens.' },
  ],
  bestPractices: [
    'Use Spring\'s resource server instead of hand-written JWT filters.',
    'Validate issuer and audience as well as signature and expiry.',
    'Do not put personal or secret data in claims.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the three parts of a JWT that Spring Security validates?', answer: 'The header (algorithm, type, key id), the payload with claims such as `sub`, `exp` and roles, and the signature over the first two parts, all base64url-encoded and separated by dots.' },
    { level: 'beginner', question: 'Is the content of a JWT secret?', answer: 'No. A signed JWT (JWS) is only encoded, so anyone can read the payload; the signature only prevents tampering. Do not put sensitive data in claims unless you use encrypted JWE.' },
    { level: 'intermediate', question: 'How does Spring Security validate a bearer JWT?', answer: 'The resource server\'s `BearerTokenAuthenticationFilter` extracts the token, the `JwtDecoder` verifies the signature with the configured key and runs validators for `exp`, `nbf`, issuer and audience, and a converter turns claims into authorities.' },
    { level: 'intermediate', question: 'Why should access tokens be short-lived?', answer: 'A self-contained JWT cannot easily be revoked before it expires, so a short lifetime limits how long a stolen token is useful; refresh tokens, which can be revoked, extend sessions.' },
    { level: 'advanced', question: 'How do HS256 and RS256 differ in practice?', answer: 'HS256 uses one shared secret for signing and verification, so every verifier could also forge tokens; RS256 signs with a private key and verifies with a public key, suitable when many services verify tokens from one issuer.' },
    { level: 'scenario', question: 'A user changes their password, but their old JWTs keep working for 15 minutes. Is that acceptable and how could you shorten it?', answer: 'Often acceptable given the short lifetime, but for sensitive systems revoke refresh tokens immediately and add a token version or `iat` check against a per-user "valid after" timestamp so older access tokens are rejected.' },
    { level: 'production', question: 'Logs show tokens being accepted from a staging environment in production. What is wrong and how do you fix it?', answer: 'Both environments share a signing key and production does not validate the issuer or audience. Use different keys per environment and add issuer and audience validators.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Issue', task: 'Implement login that issues a 15-minute JWT with roles.', expected: 'The decoded payload shows iss, aud, sub, roles and exp.' },
    { level: 'intermediate', title: 'Validate', task: 'Configure the resource server with issuer, audience and role mapping.', expected: 'Tampered, expired and foreign tokens return 401.' },
    { level: 'advanced', title: 'Refresh', task: 'Implement rotating refresh tokens in an HttpOnly cookie with reuse detection.', expected: 'Reusing an old token revokes the family.' },
  ],
  quiz: [
    { question: 'Who can read a JWT payload?', options: ['Only the server', 'Anyone with the token', 'Only the issuer'], answer: 1, explanation: 'It is base64url-encoded, not encrypted.' },
    { question: 'Which filter handles Bearer tokens in the resource server?', options: ['UsernamePasswordAuthenticationFilter', 'BearerTokenAuthenticationFilter', 'CsrfFilter'], answer: 1, explanation: 'It is added by oauth2ResourceServer.' },
    { question: 'What should happen when an already used refresh token is presented again?', options: ['Issue a new one', 'Ignore it', 'Revoke the token family'], answer: 2, explanation: 'Reuse of a rotated refresh token suggests it was stolen, so the whole token family is revoked.' },
  ],
  diagrams: [],
};
