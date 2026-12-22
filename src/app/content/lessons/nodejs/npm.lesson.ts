import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'npm',
  title: 'npm',
  level: 'beginner',
  minutes: 14,
  summary: 'npm, the Node.js package manager bundled with Node 24: installing, updating and removing packages, npm run scripts, npm ci for reproducible installs, semantic versioning and version ranges, npx, npm audit, and the basics of publishing a package.',

  definition: [
    'npm is the command-line tool and public registry used to install third-party JavaScript packages into a project, record them in package.json and package-lock.json, and run project scripts.',
  ],
  why: [
    'Almost every Node backend depends on packages such as Express, Mongoose and bcrypt; understanding how npm resolves versions explains "works on my machine" bugs and supply-chain risks.',
  ],
  internals: [
    '`npm install <pkg>` adds a runtime dependency, `npm install -D <pkg>` a development-only one, and plain `npm install` installs everything listed.',
    'Semantic versioning: MAJOR.MINOR.PATCH, where a major bump may break the API, a minor bump adds features, and a patch fixes bugs.',
    'Range `^4.18.2` accepts any 4.x.y at or above 4.18.2; `~4.18.2` accepts only 4.18.x; for 0.x versions `^` is stricter because 0.x minors may break.',
    '`npm ci` deletes node_modules and installs exactly the lockfile, failing if package.json and the lockfile disagree; use it in CI and Docker builds.',
    '`npx <tool>` runs a package\'s binary without a global install; `npm audit` reports known vulnerabilities in the dependency tree.',
  ],
  syntax: [
    {
      title: 'Everyday npm commands',
      level: 'beginner',
      language: 'bash',
      code: `npm init -y                 # create package.json
npm install express         # runtime dependency
npm install -D vitest       # development dependency
npm run test                # run the "test" script
npm uninstall express       # remove a package
npm outdated                # list newer versions`,
    },
  ],
  examples: [
    {
      title: 'Installing a package',
      level: 'beginner',
      language: 'bash',
      filename: 'install.sh',
      code: `mkdir grades-app && cd grades-app
npm init -y
npm install dayjs
cat package.json
ls node_modules`,
      output: `package.json now contains "dependencies": { "dayjs": "^1.x.y" } (the version installed today)
node_modules/ contains the dayjs folder
package-lock.json records the exact version and an integrity hash`,
      steps: [
        '`npm init -y` writes a package.json with default values.',
        '`npm install dayjs` downloads the package, saves a caret range to package.json and pins the exact version in package-lock.json.',
        'node_modules is generated output: add it to .gitignore and recreate it with npm install or npm ci.',
      ],
    },
    {
      title: 'How caret and tilde ranges match',
      level: 'intermediate',
      language: 'javascript',
      filename: 'ranges.js',
      code: `function parse(v) {
  const [major, minor, patch] = v.split('.').map(Number);
  return { major, minor, patch };
}
function compare(a, b) {
  return a.major - b.major || a.minor - b.minor || a.patch - b.patch;
}
// Simplified semver: supports ^, ~ and exact versions only
function satisfies(version, range) {
  const v = parse(version);
  if (range.startsWith('^')) {
    const base = parse(range.slice(1));
    if (compare(v, base) < 0) return false;
    if (base.major > 0) return v.major === base.major;
    if (base.minor > 0) return v.major === 0 && v.minor === base.minor;
    return v.major === 0 && v.minor === 0 && v.patch === base.patch;
  }
  if (range.startsWith('~')) {
    const base = parse(range.slice(1));
    return compare(v, base) >= 0 && v.major === base.major && v.minor === base.minor;
  }
  return compare(v, parse(range)) === 0;
}

const cases = [
  ['^4.18.2', '4.21.1'], ['^4.18.2', '5.0.0'], ['~4.18.2', '4.18.9'],
  ['~4.18.2', '4.19.0'], ['^0.3.1', '0.3.9'], ['^0.3.1', '0.4.0'], ['4.18.2', '4.18.2'],
];
for (const [range, version] of cases) {
  console.log(\`\${range} accepts \${version}: \${satisfies(version, range)}\`);
}`,
      output: `^4.18.2 accepts 4.21.1: true
^4.18.2 accepts 5.0.0: false
~4.18.2 accepts 4.18.9: true
~4.18.2 accepts 4.19.0: false
^0.3.1 accepts 0.3.9: true
^0.3.1 accepts 0.4.0: false
4.18.2 accepts 4.18.2: true`,
      runnable: true,
      steps: [
        'Caret allows new minor and patch versions but never a new major version.',
        'Tilde allows only new patch versions.',
        'Below 1.0.0 caret treats the minor number as breaking, so `^0.3.1` stays on 0.3.x; the real `semver` package handles many more range forms.',
      ],
    },
    {
      title: 'Triage audit findings',
      level: 'advanced',
      language: 'javascript',
      filename: 'triage.js',
      code: `function parse(v) { const [a, b, c] = v.split('.').map(Number); return [a, b, c]; }
function less(x, y) {
  const [p, q] = [parse(x), parse(y)];
  for (let i = 0; i < 3; i++) if (p[i] !== q[i]) return p[i] < q[i];
  return false;
}
// a caret range on a 1.x+ version allows any later version with the same major
function caretAllows(range, version) {
  const base = range.slice(1);
  return parse(version)[0] === parse(base)[0] && !less(version, base);
}

// Sample data shaped like \`npm audit --json\` output, simplified
const installed = [
  { name: 'express', range: '^4.18.2', version: '4.18.2', fixedIn: '4.20.0' },
  { name: 'jsonwebtoken', range: '^8.5.1', version: '8.5.1', fixedIn: '9.0.0' },
  { name: 'lodash', range: '^4.17.21', version: '4.17.21', fixedIn: '4.17.21' },
];

for (const dep of installed) {
  if (!less(dep.version, dep.fixedIn)) {
    console.log(\`\${dep.name} \${dep.version}: ok\`);
  } else if (caretAllows(dep.range, dep.fixedIn)) {
    console.log(\`\${dep.name} \${dep.version}: vulnerable, fix \${dep.fixedIn} is inside \${dep.range} -> npm update \${dep.name}\`);
  } else {
    console.log(\`\${dep.name} \${dep.version}: vulnerable, fix \${dep.fixedIn} is outside \${dep.range} -> major upgrade, read the changelog\`);
  }
}`,
      output: `express 4.18.2: vulnerable, fix 4.20.0 is inside ^4.18.2 -> npm update express
jsonwebtoken 8.5.1: vulnerable, fix 9.0.0 is outside ^8.5.1 -> major upgrade, read the changelog
lodash 4.17.21: ok`,
      runnable: true,
      steps: [
        'A fix inside the declared range only needs `npm update`, which rewrites the lockfile.',
        'A fix in a new major version can break the API, so it needs code changes and tests, not `npm audit fix --force`.',
        'The versions here are sample data; always read the actual advisory before deciding.',
      ],
    },
  ],
  lineByLine: [
    { code: 'npm install -g nodemon', note: 'Global tools differ between machines; add it as a devDependency and run it through an npm script or npx.' },
    { code: 'npm audit fix --force', note: 'It may install breaking major versions without review.' },
  ],
  realWorld: [
    'The TUC backend\'s CI job runs `npm ci`, then `npm run lint`, `npm test` and `npm audit --audit-level=high`, so every build uses the exact reviewed dependency versions.',
  ],
  mistakes: [
    { mistake: 'Running npm install in CI.', fix: 'Use npm ci so the build uses exactly the lockfile.' },
    { mistake: 'Committing node_modules.', fix: 'Ignore it and commit package-lock.json.' },
  ],
  bestPractices: [
    'Commit package-lock.json and use npm ci in automation.',
    'Review what a new dependency pulls in before adding it.',
    'Prefer npm scripts and npx over globally installed tools.',
  ],
  interview: [
    { level: 'beginner', question: 'What is npm and what does it give a Node project?', answer: 'npm is the package manager shipped with Node.js: a CLI plus the public registry that downloads dependencies into node_modules, records them in package.json and the lockfile, and runs project scripts.' },
    { level: 'beginner', question: 'Explain semantic versioning.', answer: 'A version is MAJOR.MINOR.PATCH: increase MAJOR for incompatible API changes, MINOR for backwards-compatible features, and PATCH for backwards-compatible bug fixes, so ranges can safely accept compatible updates.' },
    { level: 'intermediate', question: 'What is the difference between ^1.4.2 and ~1.4.2?', answer: 'Caret accepts any version from 1.4.2 below 2.0.0, so new minors and patches; tilde accepts only versions from 1.4.2 below 1.5.0, so only new patches.' },
    { level: 'intermediate', question: 'When do you use npm ci instead of npm install?', answer: 'In CI pipelines, Docker builds and deployments: npm ci installs exactly what package-lock.json records, removes existing node_modules first, never edits the lockfile and fails if it disagrees with package.json.' },
    { level: 'advanced', question: 'What does npx do?', answer: 'npx runs the executable of a package, using the project\'s local node_modules/.bin copy if present or downloading it temporarily, so tools like create scripts or linters need no global install.' },
    { level: 'scenario', question: 'npm audit reports a high-severity issue in a transitive dependency of a package you use. What do you do?', answer: 'Check whether the vulnerable code path is reachable, update the parent package if a fixed release exists, otherwise use an `overrides` entry for the transitive version and test, and track it if no fix exists yet.' },
    { level: 'production', question: 'How do you reduce supply-chain risk from npm packages in production?', answer: 'Commit the lockfile and use npm ci, review new dependencies and their maintainers, run npm audit in CI, disable install scripts where possible, use a private registry or proxy, and keep the dependency count small.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Setup', task: 'Create a project with npm init, install a runtime and a dev dependency, and add a test script.', expected: 'npm test runs.' },
    { level: 'intermediate', title: 'Ranges', task: 'Extend the range checker to support >= and < comparators.', expected: 'Matches npm\'s results for 10 cases.' },
    { level: 'advanced', title: 'Audit', task: 'Run npm audit on a project, classify each finding as patch, minor or major fix, and write the upgrade plan.', expected: 'A reviewed plan.' },
  ],
  quiz: [
    { question: 'Which command installs exactly what the lockfile says?', options: ['npm install', 'npm ci', 'npm update'], answer: 1, explanation: 'npm ci never changes the lockfile and fails when it is out of sync with package.json.' },
    { question: 'Does ^2.3.0 accept 3.0.0?', options: ['Yes', 'No', 'Only with --force'], answer: 1, explanation: 'A caret range never crosses a major version, because majors may break the API.' },
    { question: 'What does -D in npm install -D save to?', options: ['dependencies', 'devDependencies', 'peerDependencies'], answer: 1, explanation: 'Development tools like test runners belong in devDependencies and are skipped by production installs.' },
  ],
  diagrams: [],
};
