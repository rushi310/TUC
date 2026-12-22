import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'installation-and-configuration',
  title: 'Installation and Configuration',
  level: 'beginner',
  minutes: 25,
  summary: 'Setting up TypeScript in a project, the first tsconfig.json, checking and watching, and three ways to run the code with Node.js.',

  definition: [
    'TypeScript is an npm package. It contains the compiler `tsc` and the language service that editors use.',
    'The file `tsconfig.json` in the project folder says which files belong to the project and how they are checked.',
  ],
  why: [
    'Everyone in the team, the editor and the build server should use the same version and rules. So both belong in the project and not on the individual computer.',
    'Without `strict`, TypeScript overlooks many errors.',
  ],
  internals: [
    '`npx tsc` uses the version from `node_modules`. Without a local version, `npx` would load another package, so install TypeScript first.',
    'If you give `tsc` file names, it ignores `tsconfig.json`. Version 6 reports an error in this case if such a file exists. So normally call `tsc` without names or with `-p`.',
    'Since TypeScript 6, `strict` is on by default, `target` is a current standard, and `types` is empty. Packages such as `@types/node` must be named in `types`.',
    'Node.js removes simple types itself since version 22.18 (and 23.6), so `node file.ts` works. It checks nothing and does not support enums or parameter properties.',
    '`tsx` is a tool for running TypeScript with all syntax features and a watch mode. It does not check types either.',
    'VS Code brings its own TypeScript version. Choose "Use Workspace Version" so that editor and build agree.',
  ],
  syntax: [
    {
      title: 'Setting up a project',
      level: 'beginner',
      language: 'bash',
      code: `mkdir my-app && cd my-app
npm init -y
npm install --save-dev typescript @types/node

npx tsc --version
npx tsc --init          # creates tsconfig.json with comments

npx tsc                 # check and translate
npx tsc --noEmit        # only check
npx tsc --watch         # again at each change

node src/main.ts        # Node.js 22.18 or newer: removes the types and runs it`,
    },
    {
      title: 'A tsconfig.json for a Node.js project',
      level: 'beginner',
      language: 'json',
      code: `{
  "compilerOptions": {
    "target": "es2023",
    "module": "nodenext",
    "types": ["node"],
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmitOnError": true,
    "sourceMap": true
  },
  "include": ["src"]
}`,
    },
  ],
  examples: [
    {
      title: 'The first program',
      level: 'beginner',
      language: 'typescript',
      filename: 'src/main.ts',
      code: `interface Task {
  title: string;
  done: boolean;
}

const tasks: Task[] = [
  { title: 'Install TypeScript', done: true },
  { title: 'Write a program', done: false },
];

const open = tasks.filter((task) => !task.done);
console.log(open.length + ' of ' + tasks.length + ' tasks are open');
for (const task of open) console.log('-', task.title);`,
      output: `1 of 2 tasks are open
- Write a program`,
      runnable: true,
      steps: [
        'Save the file as `src/main.ts`.',
        '`npx tsc` creates `dist/main.js`. Look at it: the interface and all annotations are gone.',
        'Run it with `node dist/main.js`, or directly with `node src/main.ts`.',
        'Change `done: false` to `done: "no"` and call `npx tsc` again to see an error message.',
      ],
    },
    {
      title: 'Useful scripts in package.json',
      level: 'intermediate',
      language: 'json',
      filename: 'package.json',
      code: `{
  "name": "my-app",
  "type": "module",
  "engines": { "node": ">=22.18" },
  "scripts": {
    "dev": "node --watch src/main.ts",
    "typecheck": "tsc --noEmit",
    "build": "tsc",
    "start": "node dist/main.js",
    "test": "node --test \\"src/**/*.test.ts\\""
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "typescript": "~6.0.0"
  }
}`,
      output: `npm run dev        starts the program and restarts it after each change
npm run typecheck  reports type errors, without writing files
npm run build      writes JavaScript to dist/`,
      steps: [
        '`"type": "module"` switches the project to ES modules.',
        'For development, Node.js runs the source directly. This is fast, but it checks no types.',
        'So `typecheck` runs in addition, in the editor and in CI.',
        'TypeScript does not follow semantic versioning: a minor version can report new errors. With `~` only patch versions are installed automatically.',
        '`@types/node` should match the main version of Node.js that you use.',
      ],
    },
    {
      title: 'Using the compiler from a program',
      level: 'advanced',
      language: 'typescript',
      filename: 'compiler.ts',
      code: `// Shows what the compiler does. Needs the package "typescript".
import { createRequire } from 'node:module';
import type * as TypeScript from 'typescript';

// In your own project you simply write: import ts from 'typescript';
const projectFolder = process.env['TS_PROJECT'] ?? process.cwd() + '/';
let ts: typeof TypeScript;
try {
  ts = createRequire(projectFolder + 'package.json')('typescript');
} catch {
  console.log('Install the package "typescript" in this folder first.');
  process.exit();
}

const source = 'interface A { x: number }\\nconst a: A = { x: 1 };\\nexport const b = a.x as number;\\n';
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
});
console.log(outputText.trim());`,
      output: `In a project with TypeScript installed:
const a = { x: 1 };
export const b = a.x;`,
      steps: [
        '`transpileModule` translates a single file without checking types across files. Build tools work in a similar way.',
        'The interface, the annotation `: A` and `as number` have disappeared.',
        '`import type` is removed as well. It only tells the compiler where the types come from.',
        'This interface is used by tools such as linters, code generators and the Angular compiler.',
      ],
    },
  ],
  lineByLine: [
    { code: 'npm install --save-dev typescript', note: 'Only needed for development, so under `devDependencies`.' },
    { code: '"types": ["node"]', note: 'Makes `process`, `node:fs` and others known to the compiler.' },
    { code: '"noEmitOnError": true', note: 'Writes no JavaScript if there are type errors.' },
    { code: '"include": ["src"]', note: 'Which files belong to the project.' },
  ],
  realWorld: [
    'Angular, Next.js and Vite create a suitable configuration themselves. You seldom begin from zero.',
    'In CI, `tsc --noEmit` runs as a separate step next to the linter and tests.',
    'The TypeScript Playground on the official website is ideal for trying out small pieces, with a view of the JavaScript created.',
  ],
  mistakes: [
    { mistake: 'Installing TypeScript only globally.', fix: 'Install it in the project, so that everyone has the same version.' },
    { mistake: 'Calling `tsc src/main.ts` and wondering about missing settings.', fix: 'Call `tsc` without file names.' },
    { mistake: 'Believing that `node file.ts` or `tsx` checks types.', fix: 'Run `tsc --noEmit` as well.' },
    { mistake: 'Committing the folder `dist`.', fix: 'Add it to `.gitignore`.' },
    { mistake: 'Copying a `tsconfig.json` from the internet.', fix: 'Start with `tsc --init` or a template from `@tsconfig/…`, and know each line.' },
  ],
  bestPractices: [
    'Keep `strict` on.',
    'Fix the TypeScript version with `~` and update it deliberately.',
    'Check types in CI.',
    'Use the workspace version in the editor.',
    'Keep the configuration short, and explain unusual options in a comment.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you add TypeScript to a project?', answer: 'Install it with `npm install --save-dev typescript`, create a `tsconfig.json` with `npx tsc --init`, and add `@types` packages where necessary. Then `npx tsc` checks and translates the project. A script in `package.json` makes the call the same for everyone.' },
    { level: 'beginner', question: 'What is tsconfig.json for?', answer: 'It marks the root of a TypeScript project and contains the options of the compiler: which files belong to it, for which JavaScript version code is created, how strictly it is checked, and where the output goes. The editor reads it too.' },
    { level: 'intermediate', question: 'What is the difference between type checking and transpiling?', answer: 'Checking compares types across all files and reports errors. Transpiling removes the types and creates JavaScript, file by file, which is very fast. `tsc` can do both. esbuild, SWC and Node.js only transpile, so checking must run separately, for example with `tsc --noEmit`.' },
    { level: 'intermediate', question: 'Which ways do you know to run TypeScript in Node.js?', answer: 'Translate with `tsc` and run the JavaScript, which is usual in production. Directly with `node file.ts` in newer versions, which only removes types and refuses syntax that creates code. Or with `tsx`, which supports everything. None of the direct ways checks the types.' },
    { level: 'advanced', question: 'What does the option isolatedModules or erasableSyntaxOnly achieve?', answer: '`isolatedModules` reports code that cannot be translated file by file, such as re-exporting a type without `type`. `erasableSyntaxOnly` forbids syntax that creates JavaScript code: enums, namespaces with values, parameter properties. Then all types can simply be deleted, which the direct execution in Node.js requires. Both make the project independent of a particular tool.' },
    { level: 'scenario', question: 'The editor shows no errors, but the build in CI fails with type errors. What do you check?', answer: 'Compare the versions: the editor may use its built-in version rather than that of the project. Check whether the file belongs to the same `tsconfig.json`, since tests often have their own. Look at whether `package-lock.json` is committed and CI uses `npm ci`. On Windows, wrong upper and lower case in import paths is often the reason, because Linux distinguishes it. Run the same command locally that CI uses.' },
    { level: 'production', question: 'How do you update TypeScript in a large project safely?', answer: 'Read the release notes, especially "breaking changes", and check whether the framework supports the version, since Angular only allows certain ranges. Update in a separate branch, run the check and collect the new errors. Correct real ones and mark others with `@ts-expect-error` and a ticket. Do not combine the update with other changes. Then compare the size and behaviour of the output and let all tests run.' },
  ],
  assignments: [
    { level: 'beginner', title: 'From zero', task: 'Set up a project with `src`, `dist` and three scripts.', expected: '`npm run build` and `npm start` work, and an intended type error stops the build.' },
    { level: 'intermediate', title: 'Compare the output', task: 'Translate the same file for `es2015` and `es2023`.', expected: 'You can name three differences in the JavaScript.' },
    { level: 'advanced', title: 'Two configurations', task: 'Set up separate configurations for source and tests with a common base.', expected: 'Test functions such as `describe` are unknown in the source files.' },
  ],
  quiz: [
    { question: 'Which command checks the types without writing files?', options: ['tsc --init', 'tsc --noEmit', 'tsc --watch', 'node --check'], answer: 1, explanation: 'It is used in CI and together with other build tools.' },
    { question: 'Does "node main.ts" report type errors?', options: ['Yes', 'No', 'Only in strict mode', 'Only as warnings'], answer: 1, explanation: 'Node.js removes the types without checking them.' },
    { question: 'In which section of package.json does typescript belong?', options: ['dependencies', 'devDependencies', 'scripts', 'engines'], answer: 1, explanation: 'It is needed for development and building, but not while running.' },
  ],
  diagrams: [],
};
