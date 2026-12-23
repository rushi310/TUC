import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'backend',
  topicId: 'configuration-management',
  title: 'Configuration Management',
  level: 'intermediate',
  minutes: 14,
  summary: 'How to configure backends the twelve-factor way: keep config in the environment, validate it at startup and fail fast, separate profiles for development, test and production, never commit secrets, load secrets from files or a secrets manager, and never put backend secrets into the Angular bundle.',

  definition: [
    'Configuration management is the practice of supplying everything that varies between deployments, such as URLs, ports, credentials, feature flags and limits, outside the code, and loading it in a validated, typed and secure way.',
  ],
  why: [
    'The same build should run in every environment; when values are hard-coded or secrets are committed, deployments become risky, credentials leak through Git history, and misconfiguration is discovered by users instead of at startup.',
  ],
  internals: [
    'Twelve-factor rule III: store config in environment variables, strictly separated from code; one build artifact plus different config produces each deployment.',
    'Validate early: parse types, apply defaults, check ranges and required values, and refuse to start with a clear list of errors. Expose config as a frozen, typed object rather than reading process.env all over the code.',
    'Profiles: Spring Boot loads application.yml plus application-{profile}.yml and binds them with @ConfigurationProperties and @Validated; Node apps use .env files only for local development (node --env-file=.env in Node 20.6 and later) and real environment variables elsewhere.',
    'Secrets: inject them at runtime from Docker or Kubernetes secrets (often as mounted files, the *_FILE convention), Vault, AWS Secrets Manager or Azure Key Vault; rotate them, redact them in logs, and commit only a .env.example with placeholder values.',
    'Frontend boundary: Angular environment files are compiled into public JavaScript, so they may contain API base URLs and public keys but never database passwords or signing secrets.',
  ],
  syntax: [
    {
      title: 'Validated configuration',
      level: 'beginner',
      language: 'javascript',
      code: `const Config = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number().int().default(3000),
  MONGODB_URI: z.string().url(),
  JWT_SECRET: z.string().min(32),
})
export const config = Config.parse(process.env)   // fail fast at startup`,
    },
  ],
  examples: [
    {
      title: 'Loading and validating environment configuration',
      level: 'beginner',
      language: 'javascript',
      filename: 'config.js',
      code: `function loadConfig(env) {
  const errors = [];
  const required = (name) => {
    const value = env[name];
    if (value === undefined || value === '') errors.push(\`\${name} is required\`);
    return value;
  };
  const integer = (name, fallback, min, max) => {
    const value = Number(env[name] ?? fallback);
    if (!Number.isInteger(value) || value < min || value > max) errors.push(\`\${name} must be an integer between \${min} and \${max}\`);
    return value;
  };

  const config = Object.freeze({
    nodeEnv: env.NODE_ENV ?? 'development',
    port: integer('PORT', 3000, 1, 65535),
    mongoUri: required('MONGODB_URI'),
    jwtSecret: required('JWT_ACCESS_SECRET'),
    corsOrigins: (env.CORS_ORIGINS ?? 'http://localhost:4200').split(',').map((o) => o.trim()).filter(Boolean),
  });
  if (config.jwtSecret && config.jwtSecret.length < 32) errors.push('JWT_ACCESS_SECRET must be at least 32 characters');
  if (config.nodeEnv === 'production' && config.corsOrigins.some((o) => o === '*' || o.startsWith('http://'))) {
    errors.push('CORS_ORIGINS must list https origins in production');
  }
  if (errors.length) throw new Error(\`Invalid configuration:\\n\${errors.map((e) => \`* \${e}\`).join('\\n')}\`);
  return config;
}

const redact = (config) => ({ ...config, mongoUri: config.mongoUri.replace(/\\/\\/[^@]*@/, '//***@'), jwtSecret: '***' });

const developmentEnv = { MONGODB_URI: 'mongodb://tuc:s3cret@localhost:27017/tuc', JWT_ACCESS_SECRET: 'x'.repeat(48) };
console.log(JSON.stringify(redact(loadConfig(developmentEnv))));

const brokenProductionEnv = { NODE_ENV: 'production', PORT: '99999', JWT_ACCESS_SECRET: 'short', CORS_ORIGINS: 'http://tuc.example.com' };
try {
  loadConfig(brokenProductionEnv);
} catch (err) {
  console.log(err.message);
}`,
      output: `{"nodeEnv":"development","port":3000,"mongoUri":"mongodb://***@localhost:27017/tuc","jwtSecret":"***","corsOrigins":["http://localhost:4200"]}
Invalid configuration:
* PORT must be an integer between 1 and 65535
* MONGODB_URI is required
* JWT_ACCESS_SECRET must be at least 32 characters
* CORS_ORIGINS must list https origins in production`,
      runnable: true,
      steps: [
        'Run with `node config.js`; in a real app call `loadConfig(process.env)` once at startup and import the frozen result everywhere else.',
        'The loader collects every problem before failing, so an operator fixes all four mistakes in one deploy instead of discovering them one restart at a time.',
        'redact() is used whenever the config is logged: the password inside the connection string and the signing secret never reach log storage.',
      ],
    },
    {
      title: 'Typed configuration with Spring Boot profiles',
      level: 'intermediate',
      language: 'java',
      filename: 'TucProperties.java',
      code: `// src/main/resources/application.yml
// tuc:
//   cors-origins: http://localhost:4200
//   access-token-ttl: 15m
//   refresh-token-ttl: 7d
// spring:
//   data.mongodb.uri: \${MONGODB_URI}
//
// src/main/resources/application-prod.yml
// tuc:
//   cors-origins: https://tuc.example.com

@ConfigurationProperties(prefix = "tuc")
@Validated
public record TucProperties(
    @NotEmpty List<@Pattern(regexp = "https?://[^*]+") String> corsOrigins,
    @NotNull @DurationMin(minutes = 1) @DurationMax(hours = 1) Duration accessTokenTtl,
    @NotNull Duration refreshTokenTtl,
    @NotBlank @Size(min = 32) String jwtSecret) {}

@SpringBootApplication
@ConfigurationPropertiesScan
public class TucApplication {
  public static void main(String[] args) {
    SpringApplication.run(TucApplication.class, args);
  }
}

// Run with: SPRING_PROFILES_ACTIVE=prod TUC_JWTSECRET=... MONGODB_URI=... java -jar tuc.jar`,
      output: `***************************
APPLICATION FAILED TO START
***************************

Description:

Binding to target com.tuc.config.TucProperties failed:

    Property: tuc.jwt-secret
    Value: "short"
    Reason: size must be between 32 and 2147483647

Action:

Update your application's configuration`,
      steps: [
        'Put the YAML in src/main/resources, enable the record with @ConfigurationPropertiesScan, and activate the prod profile with SPRING_PROFILES_ACTIVE; the failure output is illustrative of Spring Boot 3\'s startup report. @DurationMin and @DurationMax come from Hibernate Validator.',
        'Relaxed binding maps the environment variable TUC_JWTSECRET to tuc.jwt-secret (Spring removes dashes when converting property names to environment variables), so secrets come from the environment while non-secret defaults live in YAML.',
        'Duration fields accept values like 15m and 7d, and @Validated makes invalid values stop the application at startup instead of failing on the first request.',
      ],
    },
    {
      title: 'Reading secrets from mounted files',
      level: 'advanced',
      language: 'javascript',
      filename: 'secrets.js',
      code: `const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

function readSecret(env, name) {
  const file = env[\`\${name}_FILE\`];
  if (file) return { value: fs.readFileSync(file, 'utf8').trim(), source: \`\${name}_FILE\` };
  if (env[name]) return { value: env[name], source: name };
  throw new Error(\`\${name} or \${name}_FILE must be set\`);
}
const fingerprint = (value) => crypto.createHash('sha256').update(value).digest('hex').slice(0, 12);
const describe = (name, { value, source }) => \`\${name} from \${source}: \${value.length} chars, sha256 \${fingerprint(value)}\`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tuc-secrets-'));
const secretFile = path.join(dir, 'jwt_access_secret');
fs.writeFileSync(secretFile, 'k8s-mounted-secret-value-0123456789abcdef\\n', { mode: 0o600 });

try {
  const mounted = { JWT_ACCESS_SECRET_FILE: secretFile, JWT_ACCESS_SECRET: 'ignored-when-file-is-set' };
  console.log(describe('JWT_ACCESS_SECRET', readSecret(mounted, 'JWT_ACCESS_SECRET')));
  const local = { JWT_ACCESS_SECRET: 'dev-only-secret' };
  console.log(describe('JWT_ACCESS_SECRET', readSecret(local, 'JWT_ACCESS_SECRET')));
  readSecret({}, 'MONGODB_PASSWORD');
} catch (err) {
  console.log(\`startup aborted: \${err.message}\`);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}`,
      output: `JWT_ACCESS_SECRET from JWT_ACCESS_SECRET_FILE: 41 chars, sha256 5a28a2c1c7f4
JWT_ACCESS_SECRET from JWT_ACCESS_SECRET: 15 chars, sha256 a012f2e0f97f
startup aborted: MONGODB_PASSWORD or MONGODB_PASSWORD_FILE must be set`,
      runnable: true,
      steps: [
        'Run with `node secrets.js`; it writes a temporary file to imitate a Docker or Kubernetes secret mounted into the container, then deletes it.',
        'The *_FILE variable wins over the plain variable, so orchestrators can mount secrets as files that never appear in `docker inspect` or process listings, while local development keeps using a simple variable.',
        'The program logs a length and a short SHA-256 fingerprint instead of the value, which lets operators confirm that a rotated secret was picked up without exposing it. The trailing newline that editors add to secret files is trimmed.',
      ],
    },
  ],
  lineByLine: [
    { code: 'Object.freeze({ port: integer(\'PORT\', 3000, 1, 65535), ... })', note: 'Builds one validated, read-only config object.' },
    { code: '@ConfigurationProperties(prefix = "tuc") @Validated', note: 'Binds and validates typed settings in Spring Boot.' },
    { code: 'readSecret(env, \'JWT_ACCESS_SECRET\')', note: 'Prefers a mounted *_FILE secret over a plain variable.' },
  ],
  realWorld: [
    'TUC\'s backend plan reads MONGODB_URI, JWT secrets, cookie settings and CORS origins from the environment, documents them in .env.example, and refuses to start in production with insecure values.',
  ],
  mistakes: [
    { mistake: 'Reading process.env throughout the code base.', fix: 'Load and validate config once, then inject it.' },
    { mistake: 'Committing .env files with real credentials.', fix: 'Commit .env.example and use a secrets store.' },
    { mistake: 'Putting backend secrets in Angular environment files.', fix: 'Keep secrets on the server; the bundle is public.' },
  ],
  bestPractices: [
    'Validate configuration at startup and fail fast.',
    'Keep secrets out of Git and out of logs.',
    'Commit a .env.example with placeholders only.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the twelve-factor app say about configuration?', answer: 'Configuration that varies between deploys must live in the environment, strictly separated from code, so one build can run anywhere and the repository could be open-sourced without leaking credentials.' },
    { level: 'beginner', question: 'Why should an application validate its configuration at startup?', answer: 'Failing fast with a complete list of problems is safer than starting with bad values and failing on the first request, and it turns misconfiguration into a visible deployment error.' },
    { level: 'intermediate', question: 'How do Spring Boot profiles work?', answer: 'Spring loads application.yml plus application-{profile}.yml for each active profile, later sources override earlier ones, and environment variables and command-line arguments override files.' },
    { level: 'intermediate', question: 'Where should production secrets be stored?', answer: 'In a secrets manager or the orchestrator\'s secret store, injected at runtime as environment variables or mounted files, with access control, auditing and rotation, never in Git or images.' },
    { level: 'advanced', question: 'Why must backend secrets never go into Angular environment files?', answer: 'Angular environment files are compiled into JavaScript shipped to every browser, so anything inside them is public; they may only hold public values such as API base URLs.' },
    { level: 'scenario', question: 'A secret was accidentally committed to a public repository. What do you do?', answer: 'Revoke and rotate it immediately, check logs for misuse, remove it from history only as a secondary step, add secret scanning to CI and pre-commit hooks, and document the incident.' },
    { level: 'production', question: 'How do you change configuration safely across many running instances?', answer: 'Treat config changes like code: version them, roll them out gradually with health checks, keep the previous values for rollback, and use feature flags for behaviour that must change without a redeploy.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Load', task: 'Write a config loader that validates types, ranges and required values.', expected: 'Startup fails with all errors listed.' },
    { level: 'intermediate', title: 'Profiles', task: 'Configure Spring Boot profiles with validated properties.', expected: 'Bad values stop startup.' },
    { level: 'advanced', title: 'Secrets', task: 'Support *_FILE secrets and log only fingerprints.', expected: 'No secret value appears in logs.' },
  ],
  quiz: [
    { question: 'Where does twelve-factor keep config?', options: ['In code', 'In the environment', 'In the database'], answer: 1, explanation: 'Config lives in environment variables.' },
    { question: 'What may Angular environment files contain?', options: ['Database passwords', 'Public API base URLs', 'JWT signing secrets'], answer: 1, explanation: 'The Angular bundle is public to every visitor.' },
    { question: 'What should be committed for local setup?', options: ['.env', '.env.example', 'secrets.json'], answer: 1, explanation: 'Commit placeholders, never real secrets.' },
  ],
  diagrams: [],
};
