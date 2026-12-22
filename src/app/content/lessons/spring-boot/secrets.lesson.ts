import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'spring-boot',
  topicId: 'secrets',
  title: 'Secrets and Environment Configuration',
  level: 'advanced',
  minutes: 12,
  summary: 'Managing secrets in Spring Boot: reading them from environment variables and secret stores, Boot\'s relaxed binding, keeping them out of Git and logs, failing fast when they are missing, and rotating them.',

  definition: [
    'A secret is configuration that grants access, such as a database password, JWT signing key or API key; it must be supplied at runtime by the environment, never stored in source code.',
  ],
  why: [
    'Secrets committed to Git are effectively public: they stay in history, forks and CI logs, and attackers scan public repositories for them within minutes.',
  ],
  internals: [
    'Spring Boot reads environment variables and binds `SPRING_DATASOURCE_PASSWORD` to `spring.datasource.password` (relaxed binding).',
    'Placeholders such as `${JWT_SECRET}` without a default make startup fail if the variable is missing.',
    '`spring.config.import=optional:configtree:/run/secrets/` reads Kubernetes or Docker secret files as properties.',
    'Secret managers (Vault, AWS Secrets Manager, Azure Key Vault) add access control, audit and rotation.',
  ],
  syntax: [
    {
      title: 'Referencing a secret',
      level: 'beginner',
      language: 'yaml',
      code: `spring:
  datasource:
    password: \${DB_PASSWORD}`,
    },
  ],
  examples: [
    {
      title: 'Environment variables and relaxed binding',
      level: 'beginner',
      language: 'yaml',
      filename: 'application.yml',
      code: `spring:
  datasource:
    url: \${DB_URL:jdbc:mysql://localhost:3306/students}
    username: \${DB_USER:students}
    password: \${DB_PASSWORD}
app:
  jwt:
    secret: \${JWT_SECRET}

# .gitignore
# .env
# .env.example (committed, no real values)
# DB_URL=jdbc:mysql://localhost:3306/students
# DB_USER=students
# DB_PASSWORD=
# JWT_SECRET=`,
      output: `$ ./mvnw spring-boot:run          # DB_PASSWORD not set
Could not resolve placeholder 'DB_PASSWORD' in value "\${DB_PASSWORD}"
APPLICATION FAILED TO START
$ DB_PASSWORD=dev-only JWT_SECRET=$(openssl rand -base64 48) ./mvnw spring-boot:run
Started StudentsApplication in 2.3 seconds`,
      steps: [
        'Non-secret values may have safe local defaults; secrets have none, so a missing one fails fast.',
        '`.env.example` documents the names; `.env` with real values is ignored by Git.',
        'Spring Boot does not read `.env` files by itself; your shell, IDE or Docker Compose loads them.',
      ],
    },
    {
      title: 'Validated secret properties',
      level: 'intermediate',
      language: 'java',
      filename: 'JwtProperties.java',
      code: `import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import java.time.Duration;

@Validated
@ConfigurationProperties("app.jwt")
public record JwtProperties(@NotBlank @Size(min = 32) String secret, Duration accessTtl) {
    public JwtProperties {
        if (accessTtl == null) accessTtl = Duration.ofMinutes(15);
    }

    @Override
    public String toString() { return "JwtProperties[secret=****, accessTtl=" + accessTtl + "]"; }
}
// enable with @ConfigurationPropertiesScan on the application class
// JWT_SECRET=short`,
      output: `Binding to target JwtProperties failed:
    Property: app.jwt.secret
    Reason: size must be between 32 and 2147483647
APPLICATION FAILED TO START`,
      steps: [
        'A weak secret is rejected before the application serves any request.',
        'The overridden `toString` keeps the secret out of logs and error messages.',
        'Actuator\'s `/env` and `/configprops` mask values whose keys look sensitive, but do not expose them publicly anyway.',
      ],
    },
    {
      title: 'A secret leaked to Git',
      level: 'advanced',
      language: 'text',
      filename: 'incident-runbook.md',
      code: `Situation: a developer pushed application-prod.yml with the real DB password to GitHub.

1. Rotate first: create a new DB password, deploy it, revoke the old one.
2. Check access logs for use of the old credential since the push time.
3. Remove the file from the latest commit and add it to .gitignore.
4. History still contains it: rewriting history (git filter-repo) is optional
   cleanup and needs team coordination; it does NOT make the secret safe again.
5. Enable secret scanning and push protection; add a pre-commit scanner (gitleaks).
6. Write a short post-incident note: cause, impact, fixes.`,
      output: `Result: the leaked password no longer works (rotated within 20 minutes),
logs show no unknown connections, and push protection blocks the next attempt:
  remote: error: GH013: Repository rule violations found ... Push cannot contain secrets`,
      steps: [
        'Rotation is the real fix because copies of the history cannot be recalled.',
        'Removing the secret from Git without rotating leaves the credential valid.',
        'Prevention tools catch the next mistake before it leaves the developer\'s machine.',
      ],
    },
  ],
  lineByLine: [
    { code: 'password: Pr0dPa55! in application-prod.yml', note: 'A real secret in Git. Use ${DB_PASSWORD}.' },
    { code: 'log.info("Config: {}", jwtProperties) with a default toString', note: 'Prints the secret.' },
  ],
  realWorld: [
    'The production database password lives in the cloud secret manager, is injected as an environment variable at deploy time and is rotated every 90 days.',
  ],
  mistakes: [
    { mistake: 'Sharing one secret across dev, staging and prod.', fix: 'A dev leak compromises production.' },
    { mistake: 'Putting backend secrets in Angular environment files.', fix: 'Everything in the frontend bundle is public.' },
  ],
  bestPractices: [
    'Commit `.env.example` with names only and ignore `.env`.',
    'Validate required secrets at startup with `@ConfigurationProperties` and `@Validated`.',
    'Use different secrets per environment and rotate them, especially after people leave.',
  ],
  interview: [
    { level: 'beginner', question: 'How does Spring Boot read secrets from environment variables?', answer: 'It includes environment variables as a property source and uses relaxed binding, so `DB_PASSWORD` resolves `${DB_PASSWORD}` and `SPRING_DATASOURCE_PASSWORD` sets `spring.datasource.password` directly.' },
    { level: 'beginner', question: 'Why should a missing secret fail startup instead of using a default?', answer: 'A default secret is either insecure or wrong in production; failing fast makes misconfiguration obvious at deploy time instead of causing auth bypasses or confusing errors later.' },
    { level: 'intermediate', question: 'What files should be committed and ignored for environment configuration?', answer: 'Commit `.env.example` with variable names and safe example values; ignore `.env` and any file with real secrets. Keep production secrets in a secret manager or the deployment platform.' },
    { level: 'intermediate', question: 'What is a configtree and when is it useful?', answer: '`configtree:` imports a directory where each file name is a property and its content the value, matching how Kubernetes and Docker mount secrets as files.' },
    { level: 'advanced', question: 'Why is rewriting Git history not enough after a secret leak?', answer: 'Clones, forks, CI caches and attackers may already have it, so the secret must be rotated or revoked; history rewriting only reduces future exposure.' },
    { level: 'scenario', question: 'A new developer asks for the production database password to debug a problem. How do you respond?', answer: 'Do not share it. Give access to logs, metrics or a sanitised copy of the data, use a staging environment, or grant temporary audited access through the proper process if production access is truly needed.' },
    { level: 'production', question: 'How would you rotate a JWT signing key without logging out every user?', answer: 'Support several verification keys identified by a `kid` header: sign new tokens with the new key, keep accepting the old key until existing tokens expire, then remove it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'No secrets in Git', task: 'Replace every secret in configuration with environment placeholders and add `.env.example`.', expected: 'A scan finds no secrets in the repository.' },
    { level: 'intermediate', title: 'Fail fast', task: 'Validate the JWT secret length with `@ConfigurationProperties`.', expected: 'A short secret stops startup.' },
    { level: 'advanced', title: 'Runbook', task: 'Write a leak response runbook for your team.', expected: 'It starts with rotation.' },
  ],
  quiz: [
    { question: 'Which variable sets spring.datasource.password?', options: ['spring-datasource-password', 'SPRING_DATASOURCE_PASSWORD', 'DATASOURCE.PASSWORD'], answer: 1, explanation: 'Relaxed binding maps it.' },
    { question: 'What is the first action after a secret leaks?', options: ['Delete the repository', 'Rewrite history', 'Rotate the secret'], answer: 2, explanation: 'Only rotation makes the leaked value useless.' },
    { question: 'Where must a backend secret never be stored?', options: ['A secret manager', 'The Angular environment file', 'A deployment variable'], answer: 1, explanation: 'Frontend bundles are public.' },
  ],
  diagrams: [],
};
