import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'security',
  title: 'Security',
  level: 'advanced',
  minutes: 18,
  summary: 'Securing Node.js 24 applications: dependency auditing with npm audit, validating untrusted input with allowlists, preventing prototype pollution, handling secrets with environment variables and secret stores, constant-time comparison, redacting logs, and the Node permission model.',

  definition: [
    'Node.js security is the set of practices that stop untrusted input, vulnerable dependencies and leaked secrets from letting attackers read data, run code or take over the server.',
  ],
  why: [
    'A typical Node app has hundreds of transitive dependencies and receives input from strangers on the internet; a single unchecked field or leaked key can expose every user\'s data.',
  ],
  internals: [
    'Run `npm audit` and dependency update tools in CI; check advisories for whether the vulnerable code path is actually used, and keep the lockfile committed.',
    'Validate every request field against an allowlist schema (type, length, format, allowed keys) before using it; reject unknown fields.',
    'Prototype pollution: merging untrusted objects with keys like `__proto__` can change behaviour for every object; use schema validation, `Object.create(null)` or Map, and avoid recursive merges of user input.',
    'Secrets come from environment variables or a secret manager, never source code; logs must redact tokens, passwords and keys.',
    'The permission model (`node --permission`, stable in Node 24) restricts file system, child process and worker access for a process as an additional layer of defence.',
  ],
  syntax: [
    {
      title: 'Auditing dependencies',
      level: 'beginner',
      language: 'bash',
      code: `npm audit                       # list known vulnerabilities in installed packages
npm audit --omit=dev            # only what ships to production
npm audit fix                   # apply compatible (non-breaking) fixes
npm outdated                    # see which packages are behind`,
    },
  ],
  examples: [
    {
      title: 'Allowlist validation and prototype pollution',
      level: 'beginner',
      language: 'javascript',
      filename: 'validate.js',
      code: `const ALLOWED = {
  name: (v) => typeof v === 'string' && v.trim().length >= 2 && v.length <= 60,
  email: (v) => typeof v === 'string' && /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v) && v.length <= 254,
  age: (v) => Number.isInteger(v) && v >= 16 && v <= 100,
};

function validateStudent(input) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return { errors: ['body must be an object'] };
  const errors = [];
  for (const key of Object.keys(input)) if (!Object.hasOwn(ALLOWED, key)) errors.push(\`unknown field: \${key}\`);
  for (const [key, check] of Object.entries(ALLOWED)) if (!check(input[key])) errors.push(\`invalid \${key}\`);
  if (errors.length) return { errors };
  return { value: { name: input.name.trim(), email: input.email.toLowerCase(), age: input.age } };
}

const bodies = [
  '{"name":"Asha","email":"Asha@TUC.dev","age":21}',
  '{"name":"A","email":"not-an-email","age":"21"}',
  '{"name":"Ravi","email":"ravi@tuc.dev","age":22,"role":"admin"}',
  '{"name":"Eve","email":"eve@tuc.dev","age":30,"__proto__":{"isAdmin":true}}',
];
for (const body of bodies) console.log(JSON.stringify(validateStudent(JSON.parse(body))));
console.log('global prototype untouched:', ({}).isAdmin === undefined);`,
      output: `{"value":{"name":"Asha","email":"asha@tuc.dev","age":21}}
{"errors":["invalid name","invalid email","invalid age"]}
{"errors":["unknown field: role"]}
{"errors":["unknown field: __proto__"]}
global prototype untouched: true`,
      runnable: true,
      steps: [
        'Only known fields with valid types pass; the string "21" is rejected for age instead of being silently converted.',
        'The extra `role` field is rejected, which prevents mass assignment where a client promotes itself to admin.',
        '`JSON.parse` creates `__proto__` as an ordinary own key; the validator rejects it, so it can never reach a merge function that would pollute `Object.prototype`.',
      ],
    },
    {
      title: 'Comparing secrets safely and redacting logs',
      level: 'intermediate',
      language: 'javascript',
      filename: 'secrets.js',
      code: `const { timingSafeEqual, createHash } = require('node:crypto');

// In production this value comes from process.env or a secret manager, never from source code
const EXPECTED_API_KEY = 'tuc_live_3f9a1c77d2';

function apiKeyMatches(provided) {
  // hash both sides so the buffers have equal length, then compare in constant time
  const a = createHash('sha256').update(String(provided)).digest();
  const b = createHash('sha256').update(EXPECTED_API_KEY).digest();
  return timingSafeEqual(a, b);
}

const SENSITIVE = new Set(['password', 'token', 'authorization', 'apikey', 'secret']);
function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SENSITIVE.has(k.toLowerCase()) ? '[REDACTED]' : redact(v)]));
  }
  return value;
}

console.log('correct key:', apiKeyMatches('tuc_live_3f9a1c77d2'));
console.log('wrong key:', apiKeyMatches('tuc_live_0000000000'));
console.log('missing key:', apiKeyMatches(undefined));
console.log(JSON.stringify(redact({
  email: 'asha@tuc.dev',
  password: 'S3cret!pass',
  headers: { Authorization: 'Bearer eyJhbGciOi...', accept: 'application/json' },
})));`,
      output: `correct key: true
wrong key: false
missing key: false
{"email":"asha@tuc.dev","password":"[REDACTED]","headers":{"Authorization":"[REDACTED]","accept":"application/json"}}`,
      runnable: true,
      steps: [
        'A normal `===` comparison can return earlier for wrong prefixes; `timingSafeEqual` takes the same time regardless of where the inputs differ.',
        '`timingSafeEqual` requires equal-length buffers, so both values are hashed first; this also avoids leaking the key\'s length.',
        'The redactor walks nested objects and replaces sensitive keys case-insensitively before anything is logged.',
      ],
    },
    {
      title: 'Restricting a process with the permission model',
      level: 'advanced',
      language: 'javascript',
      filename: 'permissions.js',
      code: `const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'perm-'));
const allowed = path.join(dir, 'config.txt');
const secret = path.join(dir, 'secret.txt');
fs.writeFileSync(allowed, 'tuc-config');
fs.writeFileSync(secret, 'JWT_SECRET=do-not-read');

// code run inside the restricted child process
const childCode = \`
const fs = require('node:fs');
const read = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch (e) { return e.code; } };
console.log('allowed file:', read(process.env.ALLOWED));
console.log('other file:', read(process.env.SECRET));
console.log('may write files:', process.permission.has('fs.write'));
console.log('may spawn processes:', process.permission.has('child'));
\`;

const output = execFileSync(
  process.execPath,
  ['--permission', \`--allow-fs-read=\${allowed}\`, '-e', childCode],
  { env: { ...process.env, ALLOWED: allowed, SECRET: secret }, encoding: 'utf8' },
);
process.stdout.write(output);
fs.rmSync(dir, { recursive: true, force: true });`,
      output: `allowed file: tuc-config
other file: ERR_ACCESS_DENIED
may write files: false
may spawn processes: false`,
      runnable: true,
      steps: [
        '`--permission` turns on the permission model; everything not granted with `--allow-fs-read`, `--allow-fs-write`, `--allow-child-process` or `--allow-worker` is denied.',
        'The child may read exactly one file; reading its neighbour fails with `ERR_ACCESS_DENIED` even though the operating system would allow it.',
        'The permission model limits damage from a compromised dependency, but it is a second layer: it does not replace input validation or least-privilege OS accounts.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const user = Object.assign({}, defaults, req.body)', note: 'Copies every client-supplied field, including role or isAdmin; pick allowed fields explicitly.' },
    { code: 'if (req.headers[\'x-api-key\'] === process.env.API_KEY)', note: 'Plain comparison of secrets can leak timing information; use crypto.timingSafeEqual on equal-length digests.' },
  ],
  realWorld: [
    'A TUC contributor logged full request bodies while debugging, which wrote passwords into the log service. The team added a redaction function to the logger and a CI check that fails on `console.log(req.body)`.',
  ],
  mistakes: [
    { mistake: 'Logging whole request bodies or headers.', fix: 'Log selected fields and redact secrets.' },
    { mistake: 'Ignoring npm audit output for months.', fix: 'Triage advisories in CI and update promptly.' },
  ],
  bestPractices: [
    'Validate input with allowlists and reject unknown fields.',
    'Keep secrets out of code, logs and responses.',
    'Audit dependencies continuously and pin them with a lockfile.',
  ],
  interview: [
    { level: 'beginner', question: 'Why is input validation the first line of defence in a Node API?', answer: 'Every injection, mass assignment and crash bug starts with unexpected input; checking type, length, format and allowed keys at the boundary stops it before it reaches queries, file paths or business logic.' },
    { level: 'beginner', question: 'What is prototype pollution?', answer: 'An attack where untrusted keys such as __proto__ or constructor.prototype are merged into an object, adding or changing properties on Object.prototype so that every object in the process inherits attacker-controlled values.' },
    { level: 'intermediate', question: 'How should secrets be handled in a Node application?', answer: 'Load them from environment variables or a secret manager at startup, validate they exist, never commit them or send them to the client, redact them from logs and rotate them when exposure is suspected.' },
    { level: 'intermediate', question: 'What does npm audit do and what are its limits?', answer: 'It compares installed package versions with a database of known advisories; it cannot detect unknown or malicious packages, and its findings need triage because a vulnerable function may not be reachable in your code.' },
    { level: 'advanced', question: 'Why use timingSafeEqual for comparing tokens?', answer: 'An ordinary comparison stops at the first differing character, so response timing can reveal how much of a guess was right; a constant-time comparison removes that signal.' },
    { level: 'scenario', question: 'What does the Node permission model protect against?', answer: 'When started with --permission, the process can only access files, child processes and workers explicitly allowed, limiting what a compromised dependency or injected code can reach; it complements rather than replaces other controls.' },
    { level: 'production', question: 'A dependency you use is reported as compromised and sending environment variables to a remote server. What do you do?', answer: 'Remove or pin a safe version immediately, redeploy, rotate every secret the process could read, review logs and outbound traffic for the exposure window, and add lockfile and install-script controls.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Validate', task: 'Write an allowlist validator for a course update payload that rejects unknown fields.', expected: 'Extra fields are rejected.' },
    { level: 'intermediate', title: 'Redact', task: 'Add a redacting wrapper around your logger and prove passwords never appear in logs.', expected: 'Test fails if a password is logged.' },
    { level: 'advanced', title: 'Audit', task: 'Run npm audit on a project, classify each finding as exploitable or not and record actions.', expected: 'Short triage report.' },
  ],
  quiz: [
    { question: 'Which key is a prototype pollution risk when merging user JSON?', options: ['name', '__proto__', 'email'], answer: 1, explanation: 'Merging __proto__ can modify Object.prototype and affect every object.' },
    { question: 'Where should a production database password come from?', options: ['A constant in config.js', 'An environment variable or secret manager', 'The Angular environment file'], answer: 1, explanation: 'Secrets must stay outside source code and outside anything shipped to browsers.' },
    { question: 'What does node --permission deny by default?', options: ['Nothing', 'File system, child process and worker access not explicitly allowed', 'Only network access'], answer: 1, explanation: 'Each capability must be granted with an --allow-* flag.' },
  ],
  diagrams: [],
};
