import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-security',
  topicId: 'oauth2',
  title: 'OAuth2',
  level: 'advanced',
  minutes: 18,
  summary: 'OAuth 2.0 and OpenID Connect with Spring Security: roles in an OAuth flow, the authorization code flow with PKCE, configuring a resource server against an identity provider\'s JWKs, and adding login with an identity provider via oauth2Login.',

  definition: [
    'OAuth 2.0 is a delegation framework where an authorisation server issues access tokens to clients so they can call resource servers on a user\'s behalf; OpenID Connect adds an ID token for login.',
  ],
  why: [
    'Organisations centralise identity (Keycloak, Okta, Entra ID, Google) so applications do not store passwords and users get single sign-on and MFA.',
  ],
  internals: [
    'Roles: resource owner (user), client (app), authorisation server (identity provider), resource server (API).',
    'Authorization code with PKCE is the recommended flow for web and mobile apps; the implicit and password grants are deprecated in OAuth 2.1 guidance.',
    'A resource server needs only the issuer URI: Spring Security fetches the discovery document and JWK set to verify token signatures.',
    '`oauth2Login()` makes a server-side web app an OIDC client that redirects to the provider and creates a session from the ID token.',
  ],
  syntax: [
    {
      title: 'Resource server configuration',
      level: 'beginner',
      language: 'yaml',
      code: `spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://login.college.test/realms/college`,
    },
  ],
  examples: [
    {
      title: 'The authorization code flow with PKCE',
      level: 'beginner',
      language: 'text',
      filename: 'flow.md',
      code: `1. Angular creates code_verifier (random) and code_challenge = BASE64URL(SHA256(verifier)).
2. Browser -> GET https://login.college.test/.../auth?response_type=code&client_id=college-web
      &redirect_uri=https://app.college.test/callback&scope=openid profile grades.read
      &code_challenge=...&code_challenge_method=S256&state=xyz
3. User logs in at the identity provider (password + MFA), consents.
4. Provider -> redirect https://app.college.test/callback?code=AUTH_CODE&state=xyz
5. Angular -> POST /token  grant_type=authorization_code, code, redirect_uri, code_verifier
6. Provider -> {"access_token":"eyJ...","id_token":"eyJ...","expires_in":300,"refresh_token":"..."}
7. Angular -> GET https://api.college.test/api/v1/grades  Authorization: Bearer <access_token>`,
      output: `The college API never sees the user's password.
An attacker who steals AUTH_CODE from the redirect cannot redeem it without code_verifier.
state=xyz returned unchanged proves the redirect belongs to this login attempt.`,
      steps: [
        'PKCE replaces the client secret for public clients such as SPAs and mobile apps.',
        'The access token is for the API; the ID token tells the client who logged in.',
        'Libraries such as angular-oauth2-oidc implement these steps; do not write them by hand.',
      ],
    },
    {
      title: 'Resource server with provider roles',
      level: 'intermediate',
      language: 'java',
      filename: 'ResourceServerConfig.java',
      code: `import org.springframework.context.annotation.*;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import java.util.*;

@Configuration
class ResourceServerConfig {
    @Bean
    SecurityFilterChain api(HttpSecurity http) throws Exception {
        JwtAuthenticationConverter conv = new JwtAuthenticationConverter();
        conv.setJwtGrantedAuthoritiesConverter(realmRoles());
        http.authorizeHttpRequests(a -> a
                .requestMatchers("/api/v1/grades/**").hasAuthority("SCOPE_grades.read")
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(j -> j.jwtAuthenticationConverter(conv)));
        return http.build();
    }

    // Keycloak puts roles in {"realm_access":{"roles":[...]}} and scopes in "scope".
    static Converter<Jwt, Collection<GrantedAuthority>> realmRoles() {
        return jwt -> {
            List<GrantedAuthority> out = new ArrayList<>();
            for (String s : Optional.ofNullable(jwt.getClaimAsString("scope")).orElse("").split(" "))
                if (!s.isBlank()) out.add(new SimpleGrantedAuthority("SCOPE_" + s));
            Map<String, Object> realm = jwt.getClaimAsMap("realm_access");
            if (realm != null && realm.get("roles") instanceof List<?> roles)
                roles.forEach(r -> out.add(new SimpleGrantedAuthority("ROLE_" + r.toString().toUpperCase())));
            return out;
        };
    }
}`,
      output: `Startup: fetched https://login.college.test/realms/college/.well-known/openid-configuration, JWK set cached
Token {"scope":"openid grades.read","realm_access":{"roles":["student"]}}
  GET /api/v1/grades/me    -> 200 (SCOPE_grades.read)
  GET /api/v1/admin/users  -> 403 (no ROLE_ADMIN)
Token signed by an unknown key -> 401 invalid_token`,
      steps: [
        '`issuer-uri` gives the JWK set and enforces the `iss` claim automatically.',
        'Providers place roles in different claims, so a converter maps them to Spring authorities.',
        'Scopes describe what the client may do; roles describe what the user may do; you may require both.',
      ],
    },
    {
      title: 'Login with an identity provider',
      level: 'advanced',
      language: 'yaml',
      filename: 'application.yml',
      code: `spring:
  security:
    oauth2:
      client:
        registration:
          college:
            client-id: staff-portal
            client-secret: \${OIDC_CLIENT_SECRET}
            scope: openid,profile,email
            authorization-grant-type: authorization_code
            redirect-uri: "{baseUrl}/login/oauth2/code/{registrationId}"
        provider:
          college:
            issuer-uri: https://login.college.test/realms/college

# SecurityConfig
# http.authorizeHttpRequests(a -> a.requestMatchers("/", "/public/**").permitAll().anyRequest().authenticated())
#     .oauth2Login(Customizer.withDefaults())
#     .logout(l -> l.logoutSuccessHandler(oidcLogoutSuccessHandler));   // RP-initiated logout`,
      output: `GET /reports (not logged in) -> 302 /oauth2/authorization/college
                             -> 302 https://login.college.test/.../auth?response_type=code&client_id=staff-portal&state=...&nonce=...
User logs in                 -> 302 /login/oauth2/code/college?code=...&state=...
Spring exchanges the code server-side (client secret stays on the server), validates the ID token, creates a session
GET /reports                 -> 200, principal = OidcUser(sub=..., email=ravi@college.test)`,
      steps: [
        'This is the confidential-client flow for server-rendered apps; the secret comes from the environment.',
        'Spring validates the ID token\'s signature, issuer, audience and nonce.',
        'Sessions with cookies mean CSRF protection must stay enabled for this app.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Using the implicit flow (tokens in the URL fragment) for a new SPA', note: 'Deprecated; use code flow with PKCE.' },
    { code: 'Accepting any token signed by the provider without checking audience', note: 'A token issued for another app works on your API.' },
  ],
  realWorld: [
    'The college API accepts tokens issued by the university\'s Keycloak; the Angular app logs in there with PKCE and calls the API with the access token.',
  ],
  mistakes: [
    { mistake: 'Treating the ID token as an API access token.', fix: 'APIs accept access tokens; ID tokens are for the client.' },
    { mistake: 'Hard-coding the provider\'s public key.', fix: 'Use the JWK set URI so key rotation works.' },
  ],
  bestPractices: [
    'Let the identity provider handle passwords and MFA.',
    'Validate issuer and audience in the resource server.',
    'Request only the scopes you need.',
  ],
  interview: [
    { level: 'beginner', question: 'What are the four roles in OAuth 2.0?', answer: 'The resource owner (user), the client application, the authorisation server that authenticates the user and issues tokens, and the resource server (API) that accepts the tokens.' },
    { level: 'beginner', question: 'What problem does PKCE solve?', answer: 'It binds the authorisation code to the client that started the flow: only the holder of the original code verifier can redeem the code, protecting public clients without a secret from intercepted codes.' },
    { level: 'intermediate', question: 'In Spring Security, how do OAuth 2.0 and OpenID Connect differ?', answer: 'OAuth 2.0 grants access to APIs with access tokens; OIDC is a layer on top that standardises login, adding the ID token, the userinfo endpoint and standard claims about the user.' },
    { level: 'intermediate', question: 'How does a Spring resource server verify tokens from an identity provider?', answer: 'With `issuer-uri` it reads the provider\'s discovery document, downloads and caches the JWK set, verifies the signature by `kid`, and validates `iss`, `exp` and `nbf`; audience validation can be added.' },
    { level: 'advanced', question: 'What is the difference between scopes and roles?', answer: 'Scopes limit what a client application was allowed to do on behalf of the user; roles describe the user\'s own privileges. Sensitive operations often require both.' },
    { level: 'scenario', question: 'The identity provider rotated its signing keys and your API now rejects all tokens. What went wrong?', answer: 'The API probably used a hard-coded public key or a cache that never refreshed. Configure `jwk-set-uri`/`issuer-uri` so Spring refetches keys when it sees an unknown `kid`.' },
    { level: 'production', question: 'A partner wants a machine-to-machine integration with your API. Which flow do you use and how do you secure it?', answer: 'The client credentials grant: the partner gets a client id and secret (or a private key) from the identity provider, receives tokens with limited scopes, and your resource server authorises by scope and audits client ids.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Flow', task: 'Draw the authorization code with PKCE flow for your Angular app.', expected: 'Each request and parameter is explained.' },
    { level: 'intermediate', title: 'Resource server', task: 'Configure the API with a provider issuer and map roles.', expected: 'Tokens with the right scope get 200.' },
    { level: 'advanced', title: 'Login', task: 'Add oauth2Login to a staff portal with a secret from the environment.', expected: 'Unauthenticated users are redirected to the provider.' },
  ],
  quiz: [
    { question: 'Which flow is recommended for SPAs?', options: ['Implicit', 'Password', 'Authorization code with PKCE'], answer: 2, explanation: 'PKCE protects public clients.' },
    { question: 'What does issuer-uri give a resource server?', options: ['A client secret', 'Discovery and the JWK set', 'User passwords'], answer: 1, explanation: 'It finds the signing keys.' },
    { question: 'Which token should an API accept?', options: ['The ID token', 'The access token', 'The refresh token'], answer: 1, explanation: 'ID tokens are for the client.' },
  ],
  diagrams: [],
};
