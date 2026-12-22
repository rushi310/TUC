import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'project-structure',
  title: 'Project Structure',
  level: 'beginner',
  minutes: 25,
  summary: 'What each file in a new Angular project does, how to arrange folders by feature, and where configuration belongs.',

  definition: [
    'An Angular workspace contains configuration files in the root and the source code in `src`. Your application is in `src/app`.',
    'A feature folder collects everything that belongs to one subject, such as courses: pages, components, services and routes.',
  ],
  why: [
    'You find code faster if the folders correspond to what the application does.',
    'A feature that lies together can be loaded lazily, tested and removed as a whole.',
  ],
  internals: [
    '`src/index.html` is the only HTML page. It contains `<app-root>`, where Angular inserts the application.',
    '`src/main.ts` starts the application with `bootstrapApplication(App, appConfig)`.',
    '`src/app/app.config.ts` contains the providers for the whole application, such as router and HTTP. `app.routes.ts` contains the routes.',
    'Files in `public/` are copied without change and are available at the root address.',
    'With server rendering there are also `main.server.ts`, `server.ts`, `app.config.server.ts` and `app.routes.server.ts`.',
    'The style guide recommends one concept per file, file names with hyphens, tests next to the code, and folders by feature instead of by type.',
  ],
  syntax: [
    {
      title: 'A new project and its files',
      level: 'beginner',
      language: 'text',
      code: `shop/
├─ angular.json            settings of the CLI: build, server, tests
├─ package.json            dependencies and scripts
├─ tsconfig.json           common TypeScript rules
├─ tsconfig.app.json       … for the application
├─ tsconfig.spec.json      … for the tests
├─ public/                 images, favicon: copied unchanged
└─ src/
   ├─ index.html           the one HTML page with <app-root>
   ├─ main.ts              starts the application
   ├─ styles.scss          global styles
   └─ app/
      ├─ app.ts            the root component
      ├─ app.html          its template
      ├─ app.scss          its styles
      ├─ app.spec.ts       its tests
      ├─ app.config.ts     providers for the whole application
      └─ app.routes.ts     the routes`,
    },
  ],
  examples: [
    {
      title: 'How the first files are connected',
      level: 'beginner',
      language: 'typescript',
      filename: 'main.ts',
      code: `// --- app.routes.ts
import { Routes } from '@angular/router';
export const routes: Routes = [
  { path: '', title: 'Home', loadComponent: () => import('./home.js').then((m) => m.Home) },
];

// --- home.ts
import { Component } from '@angular/core';
@Component({ selector: 'app-home', template: \`<h1>Welcome</h1>\` })
export class Home {}

// --- app.config.ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes.js';
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideRouter(routes)],
};

// --- app.ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<main><router-outlet /></main>\` })
export class App {}

// --- main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app.js';
import { appConfig } from './app.config.js';
bootstrapApplication(App, appConfig).catch((error) => console.error(error));
export { App, appConfig };`,
      output: 'Welcome',
      steps: [
        'The browser loads `index.html`, which loads the translated `main.ts`.',
        '`main.ts` starts `App` with the settings from `app.config.ts`.',
        'The configuration activates the router with the list of routes.',
        'The router finds the route for the empty path, loads `home.ts` and displays `Home` in the outlet.',
        'In real Angular projects, the imports are written without `.js`, since the bundler finds the files.',
      ],
    },
    {
      title: 'Folders by feature',
      level: 'intermediate',
      language: 'text',
      filename: 'src/app',
      code: `src/app/
├─ core/                         once per application
│  ├─ auth/auth.ts               login state
│  ├─ auth/auth-interceptor.ts
│  └─ error-handler.ts
├─ layout/                       frame: header, navigation
│  └─ shell.ts
├─ shared/                       reusable, without knowledge of the subject
│  ├─ ui/button.ts
│  └─ pipes/duration.ts
├─ features/
│  ├─ courses/
│  │  ├─ courses.routes.ts       public entrance of the feature
│  │  ├─ course-list-page.ts
│  │  ├─ course-detail-page.ts
│  │  ├─ course-card.ts          used only here
│  │  ├─ course-store.ts
│  │  └─ course.model.ts
│  └─ profile/
│     ├─ profile.routes.ts
│     └─ profile-page.ts
├─ app.config.ts
├─ app.routes.ts                 only refers to the features
└─ app.ts`,
      output: `Permitted directions:
features → shared, core
core     → shared
shared   → nothing of the application
features → features: no`,
      steps: [
        'Everything about courses lies together. If the feature is removed, you delete one folder.',
        '`shared` contains only what several features really use and what knows nothing about courses or users.',
        '`core` contains what exists once, such as login and error handling.',
        'Features do not import each other. What both need moves to `core` or `shared`.',
        'Small applications do not need all these folders. Begin with features, and add the rest when there is a need.',
      ],
    },
    {
      title: 'Lazy features and configuration at run time',
      level: 'advanced',
      language: 'typescript',
      filename: 'main.ts',
      code: `// --- app-settings.ts
import { InjectionToken } from '@angular/core';
export interface AppSettings { apiUrl: string; features: { chat: boolean }; }
export const APP_SETTINGS = new InjectionToken<AppSettings>('APP_SETTINGS');

export function parseSettings(value: unknown): AppSettings {
  if (typeof value === 'object' && value !== null && 'apiUrl' in value && typeof value.apiUrl === 'string') {
    const chat = 'chat' in value && value.chat === true;
    return { apiUrl: value.apiUrl, features: { chat } };
  }
  throw new Error('settings.json is invalid');
}

// --- courses.routes.ts
import { Component, Service, inject } from '@angular/core';
import { Routes } from '@angular/router';
import { APP_SETTINGS } from './app-settings.js';

@Service()
export class CourseApi { readonly url = inject(APP_SETTINGS).apiUrl + '/courses'; }

@Component({ selector: 'app-course-list-page', template: \`<p>Loading from {{ api.url }}</p>\` })
export class CourseListPage { protected readonly api = inject(CourseApi); }

export const COURSE_ROUTES: Routes = [{ path: '', component: CourseListPage }];

// --- main.ts
import { ApplicationConfig, Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterLink, RouterOutlet, provideRouter } from '@angular/router';
import { APP_SETTINGS, AppSettings, parseSettings } from './app-settings.js';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav aria-label="Main"><a routerLink="/courses">Courses</a></nav> <router-outlet />\`,
})
export class App {}

const createConfig = (settings: AppSettings): ApplicationConfig => ({
  providers: [
    { provide: APP_SETTINGS, useValue: settings },
    provideRouter([
      { path: 'courses', loadChildren: () => import('./courses.routes.js').then((m) => m.COURSE_ROUTES) },
    ]),
  ],
});

// The same build runs in every environment: the server supplies settings.json
fetch('/settings.json')
  .then((response) => response.json())
  .then((json) => bootstrapApplication(App, createConfig(parseSettings(json))))
  .catch((error) => {
    console.error(error);
    document.body.textContent = 'The application could not be started.';
  });`,
      output: `settings.json: { "apiUrl": "https://api.test.example", "chat": true }
/          shows the navigation
/courses   shows "Loading from https://api.test.example/courses"`,
      steps: [
        'The settings are loaded before the start and checked. Wrong ones lead to a clear message.',
        'The token `APP_SETTINGS` makes them available everywhere, with types.',
        'The feature `courses` is loaded as its own file when someone opens the page for the first time.',
        'Test and production use exactly the same files, and only `settings.json` differs.',
        'The file is public. Passwords and keys must never be in it.',
      ],
    },
  ],
  lineByLine: [
    { code: 'bootstrapApplication(App, appConfig)', note: 'Root component and providers of the application.' },
    { code: 'public/', note: '`public/logo.svg` is available at `/logo.svg`.' },
    { code: 'loadChildren: () => import(…)', note: 'Loads the whole feature when needed.' },
    { code: 'provideBrowserGlobalErrorListeners()', note: 'Passes unhandled errors of the page to the `ErrorHandler`.' },
  ],
  realWorld: [
    'This platform uses `core`, `layout`, `shared`, `features` and additionally `content` for the lessons.',
    'In monorepos with Nx, each feature is often a library of its own, with checked dependencies.',
    'New team members find their way most quickly if the folders are named after the menu items of the application.',
  ],
  mistakes: [
    { mistake: 'Folders `components`, `services` and `pipes` for the whole application.', fix: 'Divide by feature. Otherwise each change touches five folders.' },
    { mistake: '`shared` as a collecting point for everything.', fix: 'Only what at least two features use and what knows nothing about the subject.' },
    { mistake: 'Features that import from each other.', fix: 'Move the common part, and forbid it with a linter rule.' },
    { mistake: 'Deep nesting with one file per folder.', fix: 'Keep it flat until it becomes confusing.' },
    { mistake: 'Secrets in environment files.', fix: 'The browser can read everything. Keep them on the server.' },
  ],
  bestPractices: [
    'One concept per file, named after it.',
    'Keep tests next to the code.',
    'Let the routes file be the entrance to a feature.',
    'Begin simply, and divide when there is a reason.',
    'Load configuration at run time if several environments exist.',
  ],
  interview: [
    { level: 'beginner', question: 'What do main.ts and app.config.ts do in an Angular project?', answer: '`main.ts` is the starting point and calls `bootstrapApplication` with the root component. `app.config.ts` contains the providers for the whole application, such as router, HTTP client and error handling. The separation allows, for example, the server rendering to use the same configuration and extend it.' },
    { level: 'beginner', question: 'Where do you put images and other static files?', answer: 'In the folder `public`. The content is copied without change to the output and is available from the root, so `public/logo.svg` is `/logo.svg`. Older projects use `src/assets`. The folders are entered as `assets` in angular.json.' },
    { level: 'intermediate', question: 'Why organise folders by feature instead of by type?', answer: 'A change usually concerns one subject. With feature folders, all files for it lie together, while a division into components and services spreads them over the project. Features can also be loaded lazily, assigned to a team or deleted as a whole. In addition, you see at first glance what the application does.' },
    { level: 'intermediate', question: 'What belongs in core and what in shared?', answer: '`core` contains what exists once for the application: login, error handling, interceptors, settings. `shared` contains reusable display components, directives and pipes without knowledge of the subject, such as a button. Something with the word "order" in its name belongs in neither but in the order feature. Both are conventions and not rules of Angular.' },
    { level: 'advanced', question: 'What are the pros and cons of barrel files (index.ts) in Angular projects?', answer: 'They offer one entrance and hide internal files, which is good for libraries. Within an application, they easily cause circular imports. They also slow down tests and the development server, since the whole collection is loaded for one name, and they can pull lazily loaded code into the main bundle. So use them only at real borders, such as a library, and import directly otherwise.' },
    { level: 'scenario', question: 'You join a project with 400 files in "components" and 150 in "services". How do you improve the structure?', answer: 'Do not move everything at once, because open branches would conflict. Agree on the target with the team and write it down. New code follows it immediately. Then move one feature after the other, best when it is being worked on anyway, using the functions of the editor so that imports are adapted. Keep moves and changes in content in separate commits. A linter rule prevents features from importing each other. Finally load the features lazily, and measure the gain in the start bundle.' },
    { level: 'production', question: 'How do you handle configuration values that differ between environments?', answer: 'The same build should run everywhere, so values are supplied at run time: a `settings.json` loaded before the start, values inserted by the server into the HTML, or environment variables with server rendering. They are checked and provided through an `InjectionToken`. Only public values belong there. If the file is missing, the application should say so clearly. The file itself must not be stored for long by the browser, so set `Cache-Control: no-cache` for it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Explain files', task: 'Create a new project, and explain in one sentence each file in `src`.', expected: 'You know for each what would happen if it were missing.' },
    { level: 'intermediate', title: 'Plan a shop', task: 'Design the folders for a shop with products, cart, orders and login.', expected: 'For each file it is clear where it belongs, and no feature imports another.' },
    { level: 'advanced', title: 'One build', task: 'Change a project with environment files to `settings.json`.', expected: 'The same `dist` folder runs against two different APIs.' },
  ],
  quiz: [
    { question: 'Which file starts the Angular application?', options: ['index.html', 'main.ts', 'app.ts', 'angular.json'], answer: 1, explanation: 'It calls bootstrapApplication.' },
    { question: 'Where does a component belong that only the course pages use?', options: ['shared', 'core', 'In the course feature', 'public'], answer: 2, explanation: 'It moves to shared only when others need it.' },
    { question: 'Which values may be in a settings.json loaded by the browser?', options: ['Database passwords', 'Public values such as the API address', 'Private keys', 'All'], answer: 1, explanation: 'Every visitor can read this file.' },
  ],
  diagrams: ['angular-architecture'],
};
