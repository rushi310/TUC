import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'nodejs',
  topicId: 'package-json',
  title: 'package.json',
  level: 'beginner',
  minutes: 12,
  summary: 'The package.json manifest in Node.js 24 projects: name, version, type, main and exports, scripts and lifecycle hooks, dependencies versus devDependencies versus peerDependencies, engines, private, and the overrides field.',

  definition: [
    'package.json is the JSON manifest at the root of every Node project or package that describes it, lists its dependencies with version ranges and defines the scripts used to run, test and build it.',
  ],
  why: [
    'Every tool in the ecosystem reads it: npm installs from it, Node uses `type` and `exports` to load modules, hosting platforms run its `start` script, and reviewers check it to understand a project quickly.',
  ],
  internals: [
    '`scripts` define named commands run with `npm run <name>`; `start` and `test` also work as `npm start` and `npm test`, and `pre`/`post` scripts run around them.',
    '`dependencies` are needed at run time; `devDependencies` only for building and testing; `peerDependencies` declare a host package the consumer must provide, such as a plugin\'s framework.',
    '`engines` documents the supported Node versions; `"private": true` prevents accidental publishing.',
    '`exports` defines exactly which files a package exposes and which file to use for `import` versus `require`; anything not listed cannot be imported.',
    '`overrides` forces a specific version of a transitive dependency, for example to apply a security fix.',
  ],
  syntax: [
    {
      title: 'A typical API package.json',
      level: 'beginner',
      language: 'json',
      code: `{
  "name": "tuc-api",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "engines": { "node": ">=24" },
  "scripts": {
    "dev": "node --watch --env-file=.env src/server.js",
    "start": "node src/server.js",
    "test": "node --test"
  },
  "dependencies": { "express": "^5.1.0" },
  "devDependencies": { "eslint": "^9.0.0" }
}`,
    },
  ],
  examples: [
    {
      title: 'Scripts and how npm runs them',
      level: 'beginner',
      language: 'jsonc',
      filename: 'package.json',
      code: `{
  "scripts": {
    // npm run build runs prebuild first, then build, then postbuild
    "prebuild": "node scripts/clean.js",
    "build": "tsc -p tsconfig.json",
    "postbuild": "node scripts/copy-assets.js",
    // npm start and npm test need no "run"
    "start": "node dist/server.js",
    "test": "node --test",
    // pass extra arguments after --
    "test:watch": "npm test -- --watch"
  }
}`,
      output: `npm run build      -> runs prebuild, build, postbuild in that order
npm start          -> node dist/server.js
npm run test:watch -> node --test --watch`,
      steps: [
        'npm adds node_modules/.bin to PATH while a script runs, so `tsc` resolves to the project\'s local TypeScript.',
        '`pre<name>` and `post<name>` scripts run automatically around `<name>`.',
        'Real package.json files cannot contain comments; they are shown here only to explain each line.',
      ],
    },
    {
      title: 'Review a manifest automatically',
      level: 'intermediate',
      language: 'javascript',
      filename: 'review-manifest.js',
      code: `const pkg = JSON.parse(\`{
  "name": "tuc-api",
  "version": "1.0.0",
  "scripts": { "start": "node src/server.js" },
  "dependencies": { "express": "^5.1.0", "nodemon": "^3.1.0", "typescript": "^5.9.0" },
  "devDependencies": { "mongoose": "^8.9.0" }
}\`);

const devOnly = new Set(['nodemon', 'typescript', 'eslint', 'vitest', 'jest']);
const runtime = new Set(['express', 'mongoose', 'bcrypt', 'jsonwebtoken']);
const problems = [];

if (pkg.private !== true) problems.push('not marked private: npm publish could leak the app');
if (!pkg.engines?.node) problems.push('engines.node missing: supported Node version unknown');
if (!pkg.scripts?.test) problems.push('no test script');
for (const name of Object.keys(pkg.dependencies ?? {})) {
  if (devOnly.has(name)) problems.push(\`\${name} should be a devDependency\`);
}
for (const name of Object.keys(pkg.devDependencies ?? {})) {
  if (runtime.has(name)) problems.push(\`\${name} is needed at run time: move it to dependencies\`);
}
problems.forEach((p, i) => console.log(\`\${i + 1}. \${p}\`));`,
      output: `1. not marked private: npm publish could leak the app
2. engines.node missing: supported Node version unknown
3. no test script
4. nodemon should be a devDependency
5. typescript should be a devDependency
6. mongoose is needed at run time: move it to dependencies`,
      runnable: true,
      steps: [
        '`npm ci --omit=dev` in a production image skips devDependencies, so a runtime package listed there crashes the server on start.',
        'Development tools in dependencies bloat production images and widen the attack surface.',
        'Checks like these can run in CI as a small script.',
      ],
    },
    {
      title: 'How the exports field resolves imports',
      level: 'advanced',
      language: 'javascript',
      filename: 'exports-map.js',
      code: `const pkg = {
  name: '@tuc/grades',
  exports: {
    '.': { import: './dist/index.js', require: './dist/index.cjs' },
    './utils': './dist/utils.js',
    './package.json': './package.json',
  },
};

// Simplified version of Node's resolution for an exports map
function resolveExport(manifest, subpath, conditions) {
  const target = manifest.exports[subpath];
  if (target === undefined) {
    const err = new Error(\`Package subpath '\${subpath}' is not defined by "exports" in \${manifest.name}\`);
    err.code = 'ERR_PACKAGE_PATH_NOT_EXPORTED';
    throw err;
  }
  if (typeof target === 'string') return target;
  for (const [condition, file] of Object.entries(target)) {
    if (condition === 'default' || conditions.includes(condition)) return file;
  }
  throw new Error(\`No matching condition for \${subpath}\`);
}

console.log("import '@tuc/grades'   ->", resolveExport(pkg, '.', ['import', 'node']));
console.log("require('@tuc/grades') ->", resolveExport(pkg, '.', ['require', 'node']));
console.log("'@tuc/grades/utils'    ->", resolveExport(pkg, './utils', ['import', 'node']));
try {
  resolveExport(pkg, './dist/internal.js', ['import', 'node']);
} catch (err) {
  console.log("'@tuc/grades/dist/internal.js' ->", err.code);
}`,
      output: `import '@tuc/grades'   -> ./dist/index.js
require('@tuc/grades') -> ./dist/index.cjs
'@tuc/grades/utils'    -> ./dist/utils.js
'@tuc/grades/dist/internal.js' -> ERR_PACKAGE_PATH_NOT_EXPORTED`,
      runnable: true,
      steps: [
        'Conditions are checked in object order, so put the most specific ones first and `default` last.',
        'Files not listed in `exports` are private: consumers cannot deep-import internals, which lets the author refactor safely.',
        'Node\'s real algorithm also supports `*` patterns and nested conditions.',
      ],
    },
  ],
  lineByLine: [
    { code: '"dependencies": { "jest": "^30.0.0" }', note: 'Test tools are dev-only; production installs then download them for nothing.' },
    { code: '"start": "nodemon server.js"', note: 'Production should run node directly; nodemon is a development watcher.' },
  ],
  realWorld: [
    'The TUC API\'s package.json sets `"type": "module"`, `"engines": { "node": ">=24" }`, scripts for dev, start, test and lint, keeps Vitest and ESLint in devDependencies, and is marked private.',
  ],
  mistakes: [
    { mistake: 'Forgetting "type": "module" and then using import syntax in .js files.', fix: 'Set the type field or use .mjs.' },
    { mistake: 'Editing package-lock.json by hand to change a version.', fix: 'Change package.json or run npm install pkg@version.' },
  ],
  bestPractices: [
    'Mark applications "private": true.',
    'Keep build and test tools in devDependencies.',
    'Use scripts as the single documented entry point for common tasks.',
  ],
  interview: [
    { level: 'beginner', question: 'What is package.json used for?', answer: 'It is the project manifest: it names and versions the project, declares dependency ranges, defines npm scripts, and sets module options like `type`, `main` and `exports` that Node and tools read.' },
    { level: 'beginner', question: 'What is the difference between dependencies and devDependencies?', answer: 'dependencies are required when the application runs, like Express; devDependencies are only for development and builds, like test runners and linters, and are skipped by `npm ci --omit=dev`.' },
    { level: 'intermediate', question: 'What are peerDependencies?', answer: 'Packages a library expects the consuming project to install itself, such as a Mongoose plugin declaring mongoose, so only one shared copy exists instead of the plugin bundling its own version.' },
    { level: 'intermediate', question: 'What do the main and exports fields do?', answer: 'main names the single entry file used by older resolution; exports, when present, takes precedence and defines every public entry point, with conditions for import and require, blocking access to unlisted files.' },
    { level: 'advanced', question: 'What is the engines field and is it enforced?', answer: 'It declares supported Node and npm versions; npm only warns by default unless `engine-strict` is set, so CI should also check the version or use a .nvmrc file.' },
    { level: 'scenario', question: 'A production container crashes on start with "Cannot find package \'mongoose\'" but works locally. Why?', answer: 'The image installs with `--omit=dev` and mongoose was saved in devDependencies; locally all dependencies were installed. Move it to dependencies and rebuild.' },
    { level: 'production', question: 'How do you apply a security fix to a vulnerable transitive dependency when the parent package has not released an update?', answer: 'Add an `overrides` entry in package.json pinning the fixed version, run npm install to update the lockfile, run the tests to confirm compatibility, and remove the override once the parent updates.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Create', task: 'Write a package.json for an Express API with dev, start, test and lint scripts.', expected: 'npm run dev starts the server.' },
    { level: 'intermediate', title: 'Review', task: 'Extend the manifest reviewer to check scripts for "nodemon" in start.', expected: 'It flags the problem.' },
    { level: 'advanced', title: 'Library', task: 'Publish-ready manifest with exports for import and require and a files list.', expected: 'npm pack shows only intended files.' },
  ],
  quiz: [
    { question: 'Where should a test runner be listed?', options: ['dependencies', 'devDependencies', 'peerDependencies'], answer: 1, explanation: 'Test runners are only used in development and CI, never by the running server.' },
    { question: 'What does "private": true prevent?', options: ['Installing', 'Publishing to the registry', 'Running scripts'], answer: 1, explanation: 'npm refuses to publish private packages, protecting application code from accidental release.' },
    { question: 'When does npm run prestart?', options: ['Never', 'Automatically before start', 'After start'], answer: 1, explanation: 'npm runs pre<name> and post<name> scripts around any script with that name.' },
  ],
  diagrams: [],
};
