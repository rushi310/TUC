import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'expressjs',
  topicId: 'secure-configuration',
  title: 'Secure Configuration and Secrets',
  level: 'intermediate',
  minutes: 15,
  summary: 'Managing configuration and secrets for Express 5 applications: twelve-factor environment variables, .env files with dotenv or node --env-file, validating configuration at startup, failing fast on missing secrets, separating development and production settings, keeping secrets out of Git, logs and the frontend, and rotating secrets safely.',

  definition: [
    'Secure configuration means supplying environment-specific settings and secrets to an application from outside the code, validating them when it starts, and ensuring they are never exposed in source control, logs, error messages or client bundles.',
  ],
  why: [
    'Leaked secrets in Git history, default passwords and debug settings in production cause real breaches; startup validation turns misconfiguration into an immediate, clear failure instead of a security hole.',
  ],
  internals: [
    'Read configuration from `process.env`; in development load a `.env` file with `node --env-file=.env server.js` (Node 20.6+) or the dotenv package.',
    'Commit a `.env.example` listing every variable with placeholder values; add `.env` to `.gitignore`.',
    'Validate once at startup into a frozen config object: required values, types, URLs, minimum secret lengths and allowed NODE_ENV values; exit with a clear error on failure.',
    'Production differences: `NODE_ENV=production`, secure cookies, strict CORS, no stack traces, trust proxy set, HTTPS only.',
    'Never log the config or secrets; redact them in error messages and health endpoints.',
    'Use a secret manager (cloud secret stores, Vault, CI secrets) in production and rotate secrets with overlap periods, for example by supporting two JWT keys during rotation.',
  ],
  syntax: [
    {
      title: '.env.example and .gitignore',
      level: 'beginner',
      language: 'bash',
      code: `# .env.example  (committed; copy to .env and fill in real values)
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/tuc
JWT_ACCESS_SECRET=change-me-to-at-least-32-random-characters
REFRESH_TOKEN_PEPPER=change-me-too-at-least-32-characters
CORS_ORIGINS=http://localhost:4200

# .gitignore
.env
.env.*
!.env.example

# run with Node's built-in loader (Node 20.6+)
node --env-file=.env src/server.js`,
    },
  ],
  examples: [
    {
      title: 'Validating configuration at startup',
      level: 'beginner',
      language: 'javascript',
      filename: 'config.js',
      code: `function loadConfig(env) {
  const errors = [];
  const required = (name) => {
    const v = env[name];
    if (v === undefined || v === '') errors.push(\`\${name} is required\`);
    return v;
  };
  const nodeEnv = env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) errors.push(\`NODE_ENV must be development, test or production\`);
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push('PORT must be an integer between 1 and 65535');
  const mongoUri = required('MONGODB_URI');
  if (mongoUri && !/^mongodb(\\+srv)?:\\/\\//.test(mongoUri)) errors.push('MONGODB_URI must start with mongodb:// or mongodb+srv://');
  const jwtSecret = required('JWT_ACCESS_SECRET');
  if (jwtSecret && jwtSecret.length < 32) errors.push('JWT_ACCESS_SECRET must be at least 32 characters');
  if (jwtSecret && /change-me/.test(jwtSecret) && nodeEnv === 'production') errors.push('JWT_ACCESS_SECRET still has the example value');
  const corsOrigins = (env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (nodeEnv === 'production' && corsOrigins.some((o) => !o.startsWith('https://'))) errors.push('CORS_ORIGINS must use https in production');

  if (errors.length) throw new Error(\`Invalid configuration:\\n  - \${errors.join('\\n  - ')}\`);
  return Object.freeze({ nodeEnv, port, mongoUri, jwtSecret, corsOrigins, isProd: nodeEnv === 'production' });
}

const good = loadConfig({ MONGODB_URI: 'mongodb://localhost:27017/tuc', JWT_ACCESS_SECRET: 'x'.repeat(40), CORS_ORIGINS: 'http://localhost:4200' });
console.log('dev config ok:', good.nodeEnv, good.port, good.corsOrigins, Object.isFrozen(good));

try {
  loadConfig({ NODE_ENV: 'production', PORT: '80a', JWT_ACCESS_SECRET: 'change-me-to-at-least-32-random-characters', CORS_ORIGINS: 'http://tuc.dev' });
} catch (e) {
  console.log(e.message);
}`,
      output: `dev config ok: development 3000 [ 'http://localhost:4200' ] true
Invalid configuration:
  - PORT must be an integer between 1 and 65535
  - MONGODB_URI is required
  - JWT_ACCESS_SECRET still has the example value
  - CORS_ORIGINS must use https in production`,
      runnable: true,
      steps: [
        'All problems are reported at once, so a deployment can be fixed in one attempt.',
        'The app should call `loadConfig(process.env)` once at startup and exit with code 1 if it throws, before opening any port.',
        'The frozen object prevents code from accidentally changing configuration at runtime.',
      ],
    },
    {
      title: 'Redacting secrets in logs and errors',
      level: 'intermediate',
      language: 'javascript',
      filename: 'redact.js',
      code: `const SECRET_KEYS = /pass(word)?|secret|token|authorization|cookie|api[-_]?key|pepper/i;

function redact(value, depth = 0) {
  if (depth > 5) return '[depth]';
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SECRET_KEYS.test(k) ? '[REDACTED]' : redact(v, depth + 1)]));
  }
  if (typeof value === 'string') return value.replace(/(mongodb(?:\\+srv)?:\\/\\/[^:/]+:)[^@]+@/g, '$1****@');
  return value;
}

const config = {
  port: 3000,
  mongoUri: 'mongodb+srv://tuc_app:Sup3r-Secret@cluster0.example.net/tuc',
  jwtAccessSecret: 'k'.repeat(40),
  cors: { origins: ['https://tuc.dev'] },
};
const requestLog = {
  method: 'POST',
  url: '/api/v1/auth/login',
  headers: { 'content-type': 'application/json', authorization: 'Bearer eyJhbGciOi...', cookie: 'rt=abc' },
  body: { email: 'asha@tuc.dev', password: 'Asha-Pass-1' },
};
console.log(JSON.stringify(redact(config), null, 2));
console.log(JSON.stringify(redact(requestLog)));
const err = new Error('connect failed: mongodb://admin:hunter2@db.internal:27017/tuc');
console.log(redact(err.message));`,
      output: `{
  "port": 3000,
  "mongoUri": "mongodb+srv://tuc_app:****@cluster0.example.net/tuc",
  "jwtAccessSecret": "[REDACTED]",
  "cors": {
    "origins": [
      "https://tuc.dev"
    ]
  }
}
{"method":"POST","url":"/api/v1/auth/login","headers":{"content-type":"application/json","authorization":"[REDACTED]","cookie":"[REDACTED]"},"body":{"email":"asha@tuc.dev","password":"[REDACTED]"}}
connect failed: mongodb://admin:****@db.internal:27017/tuc`,
      runnable: true,
      steps: [
        'Secrets hide in config objects, headers, bodies and even error messages such as connection strings.',
        'Logging libraries such as Pino support redaction paths; this sketch shows the same idea by key name and pattern.',
        'Redaction is a safety net; the first rule is not to log secrets at all.',
      ],
    },
    {
      title: 'Rotating a signing secret without logging users out',
      level: 'advanced',
      language: 'javascript',
      filename: 'secret-rotation.js',
      code: `const { createHmac, timingSafeEqual } = require('node:crypto');

// config supports a current secret and an optional previous one during rotation
function makeSigner({ current, previous }) {
  const mac = (secret, data) => createHmac('sha256', secret).update(data).digest('base64url');
  return {
    sign: (data) => \`\${data}.\${mac(current, data)}\`,
    verify(token) {
      const i = token.lastIndexOf('.');
      const data = token.slice(0, i);
      const given = Buffer.from(token.slice(i + 1));
      for (const [name, secret] of [['current', current], ['previous', previous]]) {
        if (!secret) continue;
        const expected = Buffer.from(mac(secret, data));
        if (expected.length === given.length && timingSafeEqual(expected, given)) return { valid: true, data, signedWith: name };
      }
      return { valid: false };
    },
  };
}

const OLD = 'old-secret-0123456789-0123456789-xx';
const NEW = 'new-secret-9876543210-9876543210-yy';
const before = makeSigner({ current: OLD });
const tokenFromYesterday = before.sign('user:u1');

const during = makeSigner({ current: NEW, previous: OLD });     // step 1: deploy with both
console.log('during rotation, old token:', JSON.stringify(during.verify(tokenFromYesterday)));
const fresh = during.sign('user:u1');
console.log('during rotation, new token:', JSON.stringify(during.verify(fresh)));

const after = makeSigner({ current: NEW });                    // step 2: after max token lifetime, drop OLD
console.log('after rotation, old token:', JSON.stringify(after.verify(tokenFromYesterday)));
console.log('after rotation, new token:', JSON.stringify(after.verify(fresh)));`,
      output: `during rotation, old token: {"valid":true,"data":"user:u1","signedWith":"previous"}
during rotation, new token: {"valid":true,"data":"user:u1","signedWith":"current"}
after rotation, old token: {"valid":false}
after rotation, new token: {"valid":true,"data":"user:u1","signedWith":"current"}`,
      runnable: true,
      steps: [
        'New tokens are always signed with the current secret, while the previous one is accepted only for verification.',
        'Remove the previous secret once every token signed with it has expired, for example after the refresh-token lifetime.',
        'If a secret leaked, skip the overlap: replace it immediately and accept that users must sign in again.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const SECRET = process.env.JWT_SECRET || \'dev-secret\'', note: 'A silent fallback ships a known secret to production; fail when it is missing.' },
    { code: 'console.log(\'config\', config)', note: 'Prints secrets to logs; log only non-secret fields.' },
    { code: 'environment.prod.ts: { jwtSecret: \'...\' }', note: 'Angular bundles are public; secrets belong only on the server.' },
  ],
  realWorld: [
    'TUC\'s API validates MONGODB_URI, JWT_ACCESS_SECRET, REFRESH_TOKEN_PEPPER, CORS_ORIGINS and COOKIE_SECURE at startup; Angular environment files contain only public values such as the API base URL.',
  ],
  mistakes: [
    { mistake: 'Committing .env and deleting it later.', fix: 'The secret stays in Git history; rotate it and purge history if needed.' },
    { mistake: 'Different config code paths scattered across files.', fix: 'Load and validate once in one config module.' },
  ],
  bestPractices: [
    'Validate configuration at startup and fail fast.',
    'Keep .env out of Git and provide .env.example.',
    'Never put backend secrets in Angular environment files.',
  ],
  interview: [
    { level: 'beginner', question: 'Why store configuration in environment variables?', answer: 'It keeps code identical across environments, keeps secrets out of source control, and lets deployment platforms inject different values for development, staging and production, following the twelve-factor approach.' },
    { level: 'beginner', question: 'What belongs in .env.example?', answer: 'Every configuration variable the app reads, with safe placeholder values and short comments, so new developers and deployment pipelines know what to set, while the real .env stays uncommitted.' },
    { level: 'intermediate', question: 'Why validate configuration at startup?', answer: 'Failing fast with clear messages prevents the app from running with missing or weak secrets, wrong URLs or insecure production settings, which would otherwise surface later as security holes or confusing runtime errors.' },
    { level: 'intermediate', question: 'Why must backend secrets never appear in Angular environment files?', answer: 'Angular environment values are compiled into JavaScript bundles downloaded by every visitor, so anything there is public; secrets must stay on the server and be used through API calls.' },
    { level: 'advanced', question: 'How do you rotate a JWT signing secret safely?', answer: 'Deploy with the new secret for signing while still accepting the previous one for verification, ideally identified by a kid, wait until old tokens expire, then remove the previous secret; rotate immediately without overlap if it leaked.' },
    { level: 'scenario', question: 'A teammate committed the production .env to GitHub. What do you do?', answer: 'Treat every secret in it as compromised: rotate database passwords, JWT secrets and API keys immediately, review access logs, remove the file and purge history if appropriate, and add secret scanning to CI.' },
    { level: 'production', question: 'What configuration differences matter between development and production in Express?', answer: 'Production needs NODE_ENV=production, HTTPS with secure cookies, strict CORS origins, trust proxy matched to the infrastructure, no stack traces, real secrets from a secret manager and appropriate logging levels.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Config', task: 'Build a config module that validates all variables and fails fast.', expected: 'Bad config prints all errors.' },
    { level: 'intermediate', title: 'Example', task: 'Write .env.example and .gitignore rules for your project.', expected: 'No secrets committed.' },
    { level: 'advanced', title: 'Rotation', task: 'Implement current and previous secret support for token verification.', expected: 'Old tokens accepted during overlap.' },
  ],
  quiz: [
    { question: 'Where should a JWT signing secret be stored?', options: ['Angular environment.ts', 'Server environment or a secret manager', 'A public Git repository'], answer: 1, explanation: 'Secrets must stay server-side.' },
    { question: 'What should happen if a required secret is missing at startup?', options: ['Use a default', 'Exit with a clear error', 'Log a warning and continue'], answer: 1, explanation: 'Fail fast to avoid insecure operation.' },
    { question: 'What should be committed to Git?', options: ['.env', '.env.example', 'Both'], answer: 1, explanation: 'Only the template without real secrets.' },
  ],
  diagrams: [],
};
