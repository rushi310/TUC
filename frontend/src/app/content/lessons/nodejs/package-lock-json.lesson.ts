import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'package-lock-json',
  title: 'package-lock.json',
  level: 'beginner',
  minutes: 10,
  summary: 'package-lock.json in npm 10+ and Node.js 24: why lockfiles exist, lockfileVersion 3 structure, resolved URLs and integrity hashes, deterministic installs with npm ci, committing the lockfile, and resolving merge conflicts in it.',

  definition: [
    'package-lock.json is the file npm generates to record the exact version, download URL and integrity hash of every package in the installed dependency tree, so every machine installs identical code.',
  ],
  why: [
    'package.json only stores ranges like ^5.1.0; without a lockfile two installs a week apart can get different versions, which causes "works on my machine" bugs and lets a compromised release slip in unnoticed.',
  ],
  internals: [
    'The lockfile records the full tree, including transitive dependencies you never listed yourself, keyed by their path in node_modules.',
    'Each entry has `version`, `resolved` (the tarball URL) and `integrity` (a SHA-512 hash, base64-encoded), which npm verifies after download.',
    '`npm install` may update the lockfile to satisfy package.json; `npm ci` never changes it and fails if the two disagree.',
    'Applications should commit the lockfile; libraries also commit it for their own CI, although consumers never use a library\'s lockfile.',
  ],
  syntax: [
    {
      title: 'A lockfile entry',
      level: 'beginner',
      language: 'json',
      code: `{
  "lockfileVersion": 3,
  "packages": {
    "node_modules/express": {
      "version": "5.1.0",
      "resolved": "https://registry.npmjs.org/express/-/express-5.1.0.tgz",
      "integrity": "sha512-...",
      "dependencies": { "body-parser": "^2.2.0" }
    }
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Exact versions versus ranges',
      level: 'beginner',
      language: 'javascript',
      filename: 'lock-vs-range.js',
      code: `const manifest = { dependencies: { express: '^5.1.0', dayjs: '^1.11.0' } };
const lock = {
  lockfileVersion: 3,
  packages: {
    '': { dependencies: manifest.dependencies },
    'node_modules/express': { version: '5.1.0' },
    'node_modules/dayjs': { version: '1.11.13' },
    'node_modules/body-parser': { version: '2.2.0' },
  },
};

for (const [name, range] of Object.entries(manifest.dependencies)) {
  console.log(\`\${name}: package.json says \${range}, lockfile installs \${lock.packages['node_modules/' + name].version}\`);
}
const all = Object.keys(lock.packages).filter((key) => key !== '');
const direct = Object.keys(manifest.dependencies).length;
console.log(\`packages in tree: \${all.length} (direct: \${direct}, transitive: \${all.length - direct})\`);`,
      output: `express: package.json says ^5.1.0, lockfile installs 5.1.0
dayjs: package.json says ^1.11.0, lockfile installs 1.11.13
packages in tree: 3 (direct: 2, transitive: 1)`,
      runnable: true,
      steps: [
        'package.json holds acceptable ranges; the lockfile holds the one version actually installed.',
        'The empty key `\'\'` describes the root project itself.',
        'Transitive packages like body-parser appear only in the lockfile.',
      ],
    },
    {
      title: 'How the integrity hash protects downloads',
      level: 'intermediate',
      language: 'javascript',
      filename: 'integrity.js',
      code: `const { createHash } = require('node:crypto');

function integrityOf(bytes) {
  return 'sha512-' + createHash('sha512').update(bytes).digest('base64');
}

const tarball = Buffer.from('pretend this is express-5.1.0.tgz');
const recorded = integrityOf(tarball);           // stored in the lockfile at install time

const downloadedOk = Buffer.from('pretend this is express-5.1.0.tgz');
const downloadedTampered = Buffer.from('pretend this is express-5.1.0.tgz + malware');

console.log('format:', recorded.startsWith('sha512-'), 'hash length:', recorded.length - 'sha512-'.length);
console.log('identical download accepted:', integrityOf(downloadedOk) === recorded);
console.log('tampered download accepted:', integrityOf(downloadedTampered) === recorded);`,
      output: `format: true hash length: 88
identical download accepted: true
tampered download accepted: false`,
      runnable: true,
      steps: [
        'A SHA-512 digest is 64 bytes, which is 88 characters in base64.',
        'npm recomputes the hash of every downloaded tarball and aborts with EINTEGRITY if it differs from the lockfile.',
        'The hash ties the lockfile to exact bytes, so a republished or tampered package cannot be installed silently.',
      ],
    },
    {
      title: 'Detect lockfile drift in CI',
      level: 'advanced',
      language: 'javascript',
      filename: 'drift.js',
      code: `function satisfiesCaret(version, range) {
  const [vMaj, vMin, vPat] = version.split('.').map(Number);
  const [bMaj, bMin, bPat] = range.slice(1).split('.').map(Number);
  if (vMaj !== bMaj) return false;
  return vMin > bMin || (vMin === bMin && vPat >= bPat);
}

function checkDrift(manifest, lock) {
  const issues = [];
  for (const [name, range] of Object.entries(manifest.dependencies)) {
    const entry = lock.packages['node_modules/' + name];
    if (!entry) issues.push(\`\${name}: missing from lockfile\`);
    else if (!satisfiesCaret(entry.version, range)) issues.push(\`\${name}: lock has \${entry.version}, package.json wants \${range}\`);
    else if (!entry.resolved?.startsWith('https://registry.npmjs.org/')) issues.push(\`\${name}: resolved from unexpected host\`);
  }
  return issues;
}

const manifest = { dependencies: { express: '^5.1.0', mongoose: '^8.9.0', zod: '^3.24.0' } };
const lock = { packages: {
  'node_modules/express': { version: '5.1.0', resolved: 'https://registry.npmjs.org/express/-/express-5.1.0.tgz' },
  'node_modules/mongoose': { version: '7.6.3', resolved: 'https://registry.npmjs.org/mongoose/-/mongoose-7.6.3.tgz' },
} };

const issues = checkDrift(manifest, lock);
issues.forEach((issue) => console.log(issue));
console.log(issues.length ? 'npm ci would fail: run npm install and commit the lockfile' : 'lockfile in sync');`,
      output: `mongoose: lock has 7.6.3, package.json wants ^8.9.0
zod: missing from lockfile
npm ci would fail: run npm install and commit the lockfile`,
      runnable: true,
      steps: [
        'Drift happens when someone edits package.json without running npm install, or forgets to commit the updated lockfile.',
        'npm ci detects this and stops instead of guessing, which is exactly what CI should do.',
        'Checking the resolved host is a cheap guard against a lockfile pointing at an unexpected registry.',
      ],
    },
  ],
  lineByLine: [
    { code: 'git checkout --theirs package-lock.json', note: 'Taking one side of a conflicted lockfile can drop the other branch\'s packages; resolve package.json, then run npm install.' },
    { code: 'echo package-lock.json', note: '.gitignore >> Without a committed lockfile, installs are not reproducible.' },
  ],
  realWorld: [
    'A pull request that only changes package-lock.json is reviewed carefully at TUC: a changed `resolved` host or integrity hash without a version change could indicate a tampered registry.',
  ],
  mistakes: [
    { mistake: 'Deleting the lockfile to "fix" install errors.', fix: 'It silently upgrades every transitive package; fix the actual conflict instead.' },
    { mistake: 'Ignoring large lockfile diffs in code review.', fix: 'Check which packages changed and why.' },
  ],
  bestPractices: [
    'Commit package-lock.json in every project.',
    'Install in CI with npm ci.',
    'Regenerate the lockfile with npm install after a merge conflict instead of editing it by hand.',
  ],
  interview: [
    { level: 'beginner', question: 'Why does package-lock.json exist?', answer: 'To make installs reproducible: it pins the exact version, tarball URL and integrity hash of every direct and transitive package, so every developer, CI run and server gets byte-identical dependencies.' },
    { level: 'beginner', question: 'Should package-lock.json be committed to version control?', answer: 'Yes for applications and also for libraries\' own development; without it CI and production may resolve different versions than the ones you tested.' },
    { level: 'intermediate', question: 'What does the integrity field contain?', answer: 'A Subresource Integrity string, usually `sha512-` followed by the base64 SHA-512 digest of the package tarball, which npm verifies after each download to detect corruption or tampering.' },
    { level: 'intermediate', question: 'How does npm ci behave differently from npm install with respect to the lockfile?', answer: 'npm install may modify the lockfile to satisfy package.json ranges; npm ci treats the lockfile as read-only truth and exits with an error if it does not match package.json.' },
    { level: 'advanced', question: 'Does a library\'s package-lock.json affect projects that install the library?', answer: 'No. npm ignores lockfiles inside dependencies; consumers resolve the library\'s ranges against their own lockfile, which is why libraries should keep ranges accurate.' },
    { level: 'scenario', question: 'You get a merge conflict in package-lock.json. How do you resolve it?', answer: 'Resolve any conflict in package.json first, then run npm install so npm regenerates a consistent lockfile from both branches\' dependencies, run the tests, and commit the regenerated file.' },
    { level: 'production', question: 'A pull request changes only package-lock.json, with new resolved URLs on an unfamiliar host. What do you do?', answer: 'Block it and investigate: it could be a misconfigured registry or a lockfile injection attack. Confirm the expected registry, regenerate the lockfile in a clean environment and review who made the change.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Inspect', task: 'Open your project\'s lockfile and find one transitive dependency and its integrity hash.', expected: 'Explained in writing.' },
    { level: 'intermediate', title: 'Drift', task: 'Break a project by editing package.json only, then observe npm ci fail.', expected: 'Error explained.' },
    { level: 'advanced', title: 'Guard', task: 'Add a CI step that fails if a lockfile resolved URL is not the official registry.', expected: 'Step fails on a bad host.' },
  ],
  quiz: [
    { question: 'Which command never modifies package-lock.json?', options: ['npm install', 'npm ci', 'npm update'], answer: 1, explanation: 'npm ci installs exactly what the lockfile says and fails instead of editing it.' },
    { question: 'What does the integrity field verify?', options: ['The licence', 'The downloaded tarball\'s bytes', 'The author'], answer: 1, explanation: 'npm hashes each download and compares it with the recorded SHA-512 digest.' },
    { question: 'What should you do after a lockfile merge conflict?', options: ['Delete it', 'Run npm install to regenerate it', 'Edit it by hand'], answer: 1, explanation: 'Regenerating keeps the dependency tree consistent with package.json from both branches.' },
  ],
  diagrams: [],
};
