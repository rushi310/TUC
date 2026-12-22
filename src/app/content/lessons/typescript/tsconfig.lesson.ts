import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'tsconfig',
  title: 'tsconfig',
  level: 'advanced',
  minutes: 30,
  summary: 'The options that really matter: target, module and lib, which files are included, paths, and dividing up large projects. Values for TypeScript 6.',

  definition: [
    'The file `tsconfig.json` marks the root of a TypeScript project. It says which files belong to it and how the compiler checks and translates them.',
    'Comments and trailing commas are allowed in it, in contrast to normal JSON.',
  ],
  why: [
    'The settings decide which errors are found and whether the output runs in the target environment.',
    'Many puzzling messages come from a wrong configuration and not from the code.',
  ],
  internals: [
    '`target` determines the JavaScript version of the output. `lib` determines which built-in types are known. Without it, `lib` follows from `target`. Neither adds missing functions (polyfills).',
    'Defaults in TypeScript 6: `strict: true`, `target: es2025`, `types: []`, `esModuleInterop: true`, and `moduleResolution: bundler` unless `module` is a Node variant.',
    'Deprecated in version 6 and to be removed in 7: `target: es5`, `baseUrl`, `outFile`, `moduleResolution: node10`, `module: amd` and others. They now lead to an error.',
    'Files: `include` and `exclude` are patterns, and `files` is a fixed list. `exclude` affects only the search. An excluded file is nevertheless checked if it is imported.',
    '`extends` takes over another configuration, also several or one from a package. Lists such as `types` are replaced, not combined.',
    'Project references (`references`, `composite`) divide large projects. `tsc -b` then builds only changed parts.',
  ],
  syntax: [
    {
      title: 'A sensible basis for Node.js',
      level: 'beginner',
      language: 'jsonc',
      code: `{
  "compilerOptions": {
    // Environment
    "target": "es2024",
    "module": "nodenext",              // resolution follows automatically
    "lib": ["es2024"],                 // add "dom" for the browser
    "types": ["node"],                 // global types, empty by default since TypeScript 6

    // Folders
    "rootDir": "src",
    "outDir": "dist",
    "sourceMap": true,

    // Checks
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,

    // Cooperation with other tools
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true
  },
  "include": ["src"],
  "exclude": ["**/*.test.ts"]
}`,
    },
  ],
  examples: [
    {
      title: 'Which errors does each option find?',
      level: 'beginner',
      language: 'typescript',
      filename: 'options.ts',
      code: `// strict → strictNullChecks
const list = ['a', 'b'];
const found = list.find((x) => x === 'z');
// @ts-expect-error  'found' is possibly 'undefined'
void (() => found.length);

// strict → noImplicitAny
// @ts-expect-error  Parameter 'value' implicitly has an 'any' type
const double = (value) => value * 2;
console.log(double(4));

// noImplicitOverride
class Base { save() { return 'base'; } }
class Child extends Base {
  // @ts-expect-error  This member must have an 'override' modifier
  save() { return 'child'; }
}
console.log(new Child().save());

// Only with noUncheckedIndexedAccess would this be reported:
const third: string = list[2];
console.log(third);`,
      output: `8
child
undefined`,
      runnable: true,
      steps: [
        '`strict` is a collection of options. Two of them are shown here.',
        '`noImplicitOverride` is not part of it and must be switched on separately.',
        'The last part claims to be a `string`, but is `undefined`. Without `noUncheckedIndexedAccess`, the compiler says nothing.',
        'The program runs in all cases, since types do not change the behaviour.',
      ],
    },
    {
      title: 'Application and tests with a common base',
      level: 'intermediate',
      language: 'jsonc',
      filename: 'tsconfig files',
      code: `// tsconfig.base.json – common rules
{
  "compilerOptions": {
    "strict": true,
    "target": "es2024",
    "module": "nodenext",
    "skipLibCheck": true
  }
}

// tsconfig.json – for the editor: everything, without output
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": { "noEmit": true, "types": ["node", "vitest/globals"] },
  "include": ["src", "test"]
}

// tsconfig.build.json – only what is delivered
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": { "rootDir": "src", "outDir": "dist", "declaration": true, "types": ["node"] },
  "include": ["src"],
  "exclude": ["src/**/*.test.ts"]
}

// package.json
{
  "scripts": {
    "typecheck": "tsc --noEmit",
    "build": "tsc -p tsconfig.build.json",
    "show": "tsc --showConfig"
  }
}`,
      output: `npm run typecheck checks the application and tests.
npm run build writes only the application to dist/, without tests.
npm run show prints the final configuration after all "extends".`,
      steps: [
        'Common rules are in one place.',
        'The editor uses the file called `tsconfig.json`. So it must include everything that you open.',
        'For delivery there is a separate file without tests and test types.',
        'Because `types` is replaced and not combined, both lists are written out completely.',
        '`--showConfig` and `--explainFiles` are the best aids if something behaves strangely.',
      ],
    },
    {
      title: 'A monorepo with project references',
      level: 'advanced',
      language: 'jsonc',
      filename: 'references',
      code: `// tsconfig.json in the root: contains only references
{
  "files": [],
  "references": [{ "path": "./packages/shared" }, { "path": "./packages/api" }]
}

// packages/shared/tsconfig.json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "composite": true,                 // makes it referable, creates .d.ts and build information
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src"]
}

// packages/api/tsconfig.json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "composite": true, "rootDir": "src", "outDir": "dist", "types": ["node"] },
  "include": ["src"],
  "references": [{ "path": "../shared" }]
}

// packages/shared/package.json
{
  "name": "@shop/shared",
  "type": "module",
  "exports": { ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" } }
}

// packages/api/package.json – instead of "paths"
{
  "name": "@shop/api",
  "type": "module",
  "imports": { "#config": "./dist/config.js" },
  "dependencies": { "@shop/shared": "workspace:*" }
}`,
      output: `tsc -b            builds shared first, then api
tsc -b (again)    does nothing, because nothing has changed
tsc -b --clean    removes the output`,
      steps: [
        'The root contains no files of its own. `"files": []` prevents everything from being checked twice.',
        '`composite` demands declarations and stores the state in a `.tsbuildinfo` file.',
        '`api` sees only the `.d.ts` files of `shared`, not its source. So borders are clear and checks fast.',
        'Because the packages are found through the workspace and `exports`, no `paths` are necessary, and it also works at run time.',
        '`workspace:*` is the spelling of pnpm and Yarn. With npm you write a version number.',
      ],
    },
  ],
  lineByLine: [
    { code: '"target": "es2024"', note: 'The newest syntax that may appear in the output.' },
    { code: '"lib": ["es2024", "dom"]', note: 'Which built-in types are known.' },
    { code: '"types": ["node"]', note: 'Which packages from @types supply global names.' },
    { code: '"noEmit": true', note: 'Only check. The bundler or Node.js does the rest.' },
  ],
  realWorld: [
    'Angular creates three files: a common one and one each for the application and the tests. It uses `module: "preserve"`, since its builder bundles the code.',
    'With Vite, esbuild and Node.js type stripping, `tsc` only checks, with `noEmit`.',
    'Ready-made bases are offered by the `@tsconfig/…` packages, such as `@tsconfig/node24`.',
  ],
  mistakes: [
    { mistake: 'Lowering `strict` because of an old part of the code.', fix: 'Keep it on and mark single places, or use a separate configuration for the old folder.' },
    { mistake: 'Believing that `target` adds missing functions such as `Array.prototype.toSorted`.', fix: 'It only translates syntax. Functions need a polyfill.' },
    { mistake: 'Using `paths` with Node.js without a bundler.', fix: 'Use `imports` in package.json.' },
    { mistake: 'Silencing deprecations permanently with `ignoreDeprecations`.', fix: 'Use it only as a transition. In version 7 the options are gone.' },
    { mistake: 'Copying 40 options from the internet.', fix: 'Start with `tsc --init`, and know the reason for each addition.' },
  ],
  bestPractices: [
    'Keep the configuration short, and comment on deviations.',
    'Match `module` to what really runs the code.',
    'Use one common base with `extends`.',
    'Run `tsc --noEmit` in CI.',
    'Read the list of changed defaults before each main version.',
  ],
  interview: [
    { level: 'beginner', question: 'How does the compiler know which files and rules belong to a project?', answer: 'From the file `tsconfig.json`. It marks the root of the project and contains the compiler options and the files that belong to it. `tsc` without arguments and the editor both use it, so that everyone checks by the same rules. `tsc --init` creates a starting file.' },
    { level: 'beginner', question: 'What is the difference between target and lib in tsconfig?', answer: '`target` determines which JavaScript syntax is output. `lib` determines which built-in functions and types the compiler knows, such as `Promise` or the DOM. Without its own value, `lib` follows from `target`. Neither brings missing functions into an old browser; polyfills do that.' },
    { level: 'intermediate', question: 'Why is a file from "exclude" still type checked?', answer: '`exclude` only limits which files `include` finds. If another file imports the excluded one, it belongs to the program and is checked. With `tsc --explainFiles` you see why a file is included. If it should really stay out, the import must be removed or the project divided.' },
    { level: 'intermediate', question: 'How does "extends" combine configurations?', answer: 'The values of the base are taken over, and your own overwrite them option by option. Lists such as `types` or `lib` and also `include` and `files` are replaced completely and not combined. Relative paths apply to the file in which they are written. With an array, several bases are possible, where later ones win. `tsc --showConfig` shows the result.' },
    { level: 'advanced', question: 'What do project references bring, and what do they cost?', answer: 'They divide a large code base into projects with defined dependencies. `tsc -b` builds in the right order and skips what is unchanged, and the editor loads only necessary parts. Each project sees only the declarations of the others, so borders are enforced. The price: `composite` with declarations, additional configuration files, and the references must be kept in step with the packages. They pay off from some hundred files or several packages.' },
    { level: 'scenario', question: 'tsc reports no errors, but the deployed application crashes in older browsers with "toSorted is not a function". Why?', answer: '`lib` contains a new version, so the compiler knows `toSorted`. It does not check whether the browser has it. `target` converts syntax, but not missing functions. Determine which browsers must be supported, for example with browserslist. Set `lib` to a matching version, so that the compiler reports newer functions. Where necessary, include polyfills, or write `[...list].sort()`. The linter plugin `eslint-plugin-compat` and a test in the oldest browser secure this.' },
    { level: 'production', question: 'How do you plan the upgrade of a large code base to TypeScript 6?', answer: 'Read the release notes, and try it on a branch. First switch off changed defaults explicitly by writing the old values into the base, such as `types` and `strict`, so that only real changes appear. Replace deprecated options: `baseUrl` by `imports` or complete `paths`, `node10` by `nodenext` or `bundler`. `ignoreDeprecations: "6.0"` helps as a transition, with a date. Check whether framework and linter support the version. Compare the output and checking time. Then adopt the new defaults one by one.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read it', task: 'Explain each line of the tsconfig of an existing project.', expected: 'You can name at least one superfluous option.' },
    { level: 'intermediate', title: 'Separate tests', task: 'Divide a configuration so that test types are not known in the application.', expected: '`describe` in application code is an error, but not in tests.' },
    { level: 'advanced', title: 'References', task: 'Divide a project into `shared` and `app` with references.', expected: 'After a change in `app`, `shared` is not rebuilt, as `tsc -b --verbose` shows.' },
  ],
  quiz: [
    { question: 'Which option decides which built-in functions the compiler knows?', options: ['target only', 'lib', 'module', 'types'], answer: 1, explanation: 'Without its own value it follows from target.' },
    { question: 'What is the default of "types" in TypeScript 6?', options: ['All of @types', 'An empty list', '["node"]', '["dom"]'], answer: 1, explanation: 'Global types must therefore be listed.' },
    { question: 'What does "tsc --noEmit" do?', options: ['Only checks', 'Deletes the output', 'Skips the check', 'Creates only .d.ts files'], answer: 0, explanation: 'Another tool translates the code.' },
  ],
  diagrams: ['ts-compilation'],
};
