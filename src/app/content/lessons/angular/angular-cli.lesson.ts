import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-cli',
  title: 'Angular CLI',
  level: 'beginner',
  minutes: 25,
  summary: 'Creating, starting, building, testing and updating Angular projects from the command line, and what angular.json controls.',

  definition: [
    'The Angular CLI is the command line tool `ng`. It creates projects and files, starts the development server, builds for production, runs tests and carries out updates.',
    'CLI stands for command line interface.',
  ],
  why: [
    'A modern web project needs a compiler, bundler, server and test runner. The CLI configures all of them to fit each other.',
    'With `ng update`, it not only raises versions but also adapts your code automatically.',
  ],
  internals: [
    'The CLI belongs to the project as a development dependency. `npx ng …` and npm scripts use this local version, a global one only passes on to it.',
    '`ng serve` and `ng build` use the builder `@angular/build:application`. It translates with the Angular compiler and bundles with esbuild. The development server is based on Vite.',
    'Files are created by schematics. They are also what `ng add` and the migrations of `ng update` use.',
    'A target in angular.json, such as `build`, has a builder, options and configurations. `ng build` uses the configuration named in `defaultConfiguration`, normally `production`.',
    'The production build minifies, gives files a hash in their name and checks size limits (budgets).',
    '`ng serve` is only for development. It is neither secure nor fast enough for real operation.',
  ],
  syntax: [
    {
      title: 'The most important commands',
      level: 'beginner',
      language: 'bash',
      code: `npm install -g @angular/cli        # once, for "ng" everywhere
ng new shop                        # new project, asks a few questions
cd shop

ng serve --open                    # development server at http://localhost:4200
ng build                           # production build into dist/
ng test                            # unit tests with Vitest

ng generate component cart         # short: ng g c cart
ng generate service core/cart-store
ng generate component cart --dry-run   # only show what would happen

ng add @angular/material           # install and set up a package
ng update                          # what can be updated?
ng update @angular/core @angular/cli
ng version                         # versions for error reports
ng build --help                    # all options`,
    },
  ],
  examples: [
    {
      title: 'From an empty folder to a running application',
      level: 'beginner',
      language: 'bash',
      filename: 'terminal',
      code: `# Without a global installation
npx @angular/cli@22 new shop --style=scss --ssr=false
cd shop

npx ng generate component product-list
# creates src/app/product-list/product-list.ts, .html, .scss and .spec.ts

npm start
# open http://localhost:4200, change src/app/app.html and watch the page

npm run build
ls dist/shop/browser`,
      output: `CREATE src/app/product-list/product-list.ts
CREATE src/app/product-list/product-list.html
CREATE src/app/product-list/product-list.scss
CREATE src/app/product-list/product-list.spec.ts
...
Application bundle generation complete.
dist/shop/browser: index.html  main-<hash>.js  styles-<hash>.css  favicon.ico`,
      steps: [
        '`npx` runs the stated version without installing it globally.',
        'Options such as `--style` answer the questions in advance. This is useful for scripts.',
        'Since version 20, names have no suffix: the class is called `ProductList`, and the file `product-list.ts`.',
        '`npm start` calls `ng serve`. After each save, the page is updated.',
        'The folder `dist/shop/browser` is what you put on a web server.',
      ],
    },
    {
      title: 'Configurations in angular.json',
      level: 'intermediate',
      language: 'jsonc',
      filename: 'angular.json (extract)',
      code: `{
  "projects": {
    "shop": {
      "prefix": "shop",                              // selectors begin with <shop-…>
      "schematics": {
        "@schematics/angular:component": { "style": "scss", "inlineTemplate": true }
      },
      "architect": {
        "build": {
          "builder": "@angular/build:application",
          "options": {
            "browser": "src/main.ts",
            "tsConfig": "tsconfig.app.json",
            "assets": [{ "glob": "**/*", "input": "public" }],
            "styles": ["src/styles.scss"]
          },
          "configurations": {
            "production": {
              "outputHashing": "all",
              "budgets": [
                { "type": "initial", "maximumWarning": "500kB", "maximumError": "1MB" }
              ]
            },
            "development": { "optimization": false, "sourceMap": true },
            "staging": {
              "fileReplacements": [
                { "replace": "src/environments/environment.ts", "with": "src/environments/environment.staging.ts" }
              ]
            }
          },
          "defaultConfiguration": "production"
        },
        "serve": {
          "builder": "@angular/build:dev-server",
          "configurations": {
            "development": { "buildTarget": "shop:build:development", "proxyConfig": "proxy.conf.json" }
          },
          "defaultConfiguration": "development"
        }
      }
    }
  }
}`,
      output: `ng build                                   → production
ng build --configuration production,staging → both, the later one wins
ng serve                                   → development, with proxy for /api`,
      steps: [
        '`schematics` sets your wishes for new files, so that you need not type options each time.',
        '`options` always apply. A configuration overwrites parts of them.',
        'Several configurations can be combined. The order counts.',
        '`budgets` let the build fail if the application becomes too large.',
        '`proxy.conf.json` passes requests such as `/api` on to your back end during development, so no CORS problems arise.',
      ],
    },
    {
      title: 'Updating a main version safely',
      level: 'advanced',
      language: 'bash',
      filename: 'terminal',
      code: `# 1. Clean state on its own branch
git switch -c update-angular-22
git status --short                  # must be empty
npx ng version

# 2. One main version at a time
npx ng update @angular/core@22 @angular/cli@22
# each migration can be a commit of its own:
npx ng update @angular/core@22 --create-commits

# 3. Check
npm run build && npx ng test --watch=false

# 4. Optional modernisation, separate from the update
npx ng generate @angular/core:control-flow
npx ng generate @angular/core:signal-input-migration
npx ng generate @angular/core:inject

# In CI: reproducible and without questions
npm ci
npx ng build --configuration production
npx ng test --watch=false`,
      output: `The update lists every changed file and the migrations that have run.
The build and tests must pass before the optional migrations begin.`,
      steps: [
        '`ng update` refuses to work if there are uncommitted changes. So you can always go back.',
        'Skipping main versions is not supported: from 20 to 22 you go via 21.',
        'Migrations change your code, for example renamed functions.',
        'Optional migrations are ordinary schematics. Look through their changes as with any other commit.',
        'In CI, `npm ci` installs exactly the versions of the lock file.',
      ],
    },
  ],
  lineByLine: [
    { code: 'ng g c cart', note: 'Short form of `ng generate component cart`.' },
    { code: '"buildTarget": "shop:build:development"', note: 'Project, target and configuration, separated by colons.' },
    { code: '"outputHashing": "all"', note: 'The file name contains a hash of the content, so browsers may store files permanently.' },
    { code: '--dry-run', note: 'Only shows which files would be created.' },
  ],
  realWorld: [
    'CI pipelines call the same commands as you do on your computer.',
    'Companies write their own schematics, so that new features always begin with the same structure.',
    'The CLI also contains an MCP server (`ng mcp`), with which AI assistants can query project information and documentation.',
  ],
  mistakes: [
    { mistake: 'Using `ng serve` in production.', fix: 'Use `ng build` and a web server, or the generated Node.js server with SSR.' },
    { mistake: 'Raising Angular versions by hand in package.json.', fix: 'Use `ng update`, or the migrations are missing.' },
    { mistake: 'Publishing the folder `dist/shop` instead of `dist/shop/browser`.', fix: 'The browser files are in `browser`.' },
    { mistake: 'Secrets in `environment.ts`.', fix: 'Everything in the bundle is public.' },
    { mistake: '"ng: command not found".', fix: 'Use `npx ng` or an npm script.' },
  ],
  bestPractices: [
    'Use the version in the project with `npx ng` or npm scripts.',
    'Set defaults for new files in angular.json.',
    'Keep budgets, and tighten them after improvements.',
    'Separate updates from new features.',
    'Commit angular.json and the lock file.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the Angular CLI?', answer: 'The official command line tool `ng`. It creates projects and files, starts the development server, builds optimised bundles, runs tests and updates the project together with the code. It configures the compiler, bundler and test runner, so that you do not have to do it yourself.' },
    { level: 'beginner', question: 'What is the difference between ng serve and ng build?', answer: '`ng serve` starts a local server for development, keeps the result in memory and updates the page after each change. `ng build` creates optimised files in the `dist` folder for delivery. `ng serve` must not be used in production, since it is not designed for it.' },
    { level: 'intermediate', question: 'What is angular.json for?', answer: 'It describes the projects of the workspace: which builder carries out `build`, `serve` and `test`, with which options. Configurations such as `production` or `staging` overwrite parts of them. Assets, global styles, budgets, proxy and defaults for schematics are also there. TypeScript settings, however, are in the tsconfig files.' },
    { level: 'intermediate', question: 'What are schematics in Angular?', answer: 'Programs that create or change code in a project. `ng generate` uses them for new files, `ng add` to set up packages, and `ng update` for migrations. They work on a virtual file tree, so changes are only written if everything succeeds, and `--dry-run` can display them in advance. Teams can write their own.' },
    { level: 'advanced', question: 'What does the application builder do differently from the older webpack builder?', answer: 'It bundles with esbuild instead of webpack, and the development server uses Vite. Builds are much faster, and the output consists of ES modules. Browser and server code come from one build, including prerendering. webpack-specific configuration no longer works, so for special cases there are options such as `define` and `loader` or esbuild plugins through additional packages. New projects use it automatically, and older ones can switch with a migration.' },
    { level: 'scenario', question: 'The build fails in CI with "bundle initial exceeded maximum budget", but it was green yesterday. How do you react?', answer: 'Do not simply raise the limit. Build locally with `ng build --stats-json`, and look at the bundle with an analysis tool such as esbuild\'s analyzer. Compare with the previous commit: usually a large package or a direct import of a lazily loaded component has been added. Load it lazily, import only what is needed, or choose a smaller package. If the growth is justified, raise the limit slightly and write down the reason.' },
    { level: 'production', question: 'How would you set up environments such as test and production with the CLI?', answer: 'Build once and deploy the same files everywhere, because then exactly what was tested goes live. Values that differ, such as the API address, are loaded at the start from a small configuration file or come from the server. `fileReplacements` requires one build per environment and is suitable only for a few cases. Secrets belong in neither, because the browser can read everything. The pipeline uses `npm ci`, tests and the production build, and keeps the result as an artifact.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First project', task: 'Create a project, generate two components and display both.', expected: 'The build runs without warnings.' },
    { level: 'intermediate', title: 'Proxy', task: 'Set up a proxy for `/api` to a local server on port 3000.', expected: 'Requests appear in the server without a CORS message.' },
    { level: 'advanced', title: 'Own schematic', task: 'Write a schematic that creates a feature folder with page, store and routes.', expected: '`ng g ./tools:feature orders` creates compiling files.' },
  ],
  quiz: [
    { question: 'Which command creates the files for production?', options: ['ng serve', 'ng build', 'ng deploy-all', 'ng start'], answer: 1, explanation: 'By default it uses the production configuration.' },
    { question: 'What does "ng update" do in addition to npm update?', options: ['Nothing', 'It adapts the code through migrations', 'It deletes node_modules', 'It publishes the app'], answer: 1, explanation: 'Renamed or changed functions are converted automatically.' },
    { question: 'What does --dry-run do?', options: ['Builds without tests', 'Only shows the planned changes', 'Deletes the output', 'Starts offline'], answer: 1, explanation: 'No file is written to the disk.' },
  ],
  diagrams: [],
};
