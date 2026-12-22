import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'lazy-loading',
  title: 'Lazy Loading',
  level: 'intermediate',
  minutes: 25,
  summary: 'Loading code only when a page is opened: loadComponent, loadChildren, how chunks are created, and how to avoid waiting times.',

  definition: [
    'With lazy loading, the code of a page is not part of the first download. It is loaded when the user opens the page.',
    '`loadComponent` loads one component, `loadChildren` a whole set of child routes.',
  ],
  why: [
    'The larger the first download, the longer users wait, especially on phones. Many never open the administration or the reports.',
    'With lazy loading, the initial size remains almost the same even if the application grows.',
  ],
  internals: [
    '`import("./reports")` with brackets is a dynamic import. The build tool puts this file and everything that only it needs into a separate file, a chunk.',
    'A static `import` of the same file anywhere in the initial code cancels the effect, since the code is then needed at the start.',
    'Code that several chunks need is placed in a common chunk.',
    'The router loads the chunk once. Later visits use the loaded code.',
    'With a `default` export, `.then((m) => m.Reports)` is not necessary.',
    '`canMatch` runs before loading, so the code is not requested without permission. `canActivate` runs after the configuration of `loadChildren` has been loaded.',
    'A waterfall arises if a chunk loads, which then loads another chunk, which then requests data. Each step costs a round trip.',
  ],
  syntax: [
    {
      title: 'Lazy component and lazy area',
      level: 'beginner',
      language: 'text',
      code: `// app.routes.ts
export const routes: Routes = [
  { path: '', component: Home },
  { path: 'about', loadComponent: () => import('./about').then((m) => m.About) },
  { path: 'reports', loadComponent: () => import('./reports') },              // default export
  { path: 'admin', loadChildren: () => import('./admin/admin.routes') },       // default export of a Routes array
];

// admin/admin.routes.ts
export default [
  { path: '', component: AdminHome },
  { path: 'users', loadComponent: () => import('./users').then((m) => m.Users) },
] satisfies Routes;`,
    },
  ],
  examples: [
    {
      title: 'When is the code loaded?',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Component({ selector: 'app-home', template: \`<h1>Home</h1>\` })
export class Home {}

@Component({ selector: 'app-reports', template: \`<h1>Reports</h1>\` })
export class Reports {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/">Start</a> | <a routerLink="/reports">Show reports</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: Home, pathMatch: 'full' },
    {
      path: 'reports',
      // In a project: loadComponent: () => import('./reports').then((m) => m.Reports)
      loadComponent: async () => {
        console.log('chunk requested');
        return Reports;
      },
    },
  ], withHashLocation())],
};`,
      output: `Start | Show reports
Home
→ click "Show reports"
console: chunk requested
Reports
→ click "Start"
Home
→ click "Show reports"
Reports`,
      runnable: true,
      steps: [
        'The function runs only when the route is opened. At the start, nothing is loaded.',
        'On the second visit, the function is not called again. The router keeps the result.',
        'In this single file, the function replaces the real `import()`, so that the moment becomes visible.',
      ],
    },
    {
      title: 'A lazy area with its own routes',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  RouteConfigLoadEnd, RouteConfigLoadStart, Router, RouterLink, RouterOutlet, Routes, provideRouter, withHashLocation,
} from '@angular/router';

@Component({ selector: 'app-admin-home', imports: [RouterLink], template: \`<h1>Administration</h1><a routerLink="users">Users</a>\` })
export class AdminHome {}
@Component({ selector: 'app-users', template: \`<h1>All users</h1>\` })
export class Users {}

// In a project this array is in admin/admin.routes.ts
const adminRoutes: Routes = [
  { path: '', component: AdminHome, pathMatch: 'full' },
  { path: 'users', component: Users },
];

const loadAdmin = (): Promise<Routes> => new Promise((resolve) => setTimeout(() => resolve(adminRoutes), 200));

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/admin">Open admin</a></nav> <router-outlet />\`,
})
export class App {
  constructor() {
    inject(Router).events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof RouteConfigLoadStart) console.log('loading', event.route.path);
      if (event instanceof RouteConfigLoadEnd) console.log('loaded', event.route.path);
    });
  }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'admin', loadChildren: loadAdmin },
  ], withHashLocation())],
};`,
      output: `Open admin
→ click "Open admin"
console: loading admin
→ wait 200 ms
console: loaded admin
Administration
Users
→ click "Users"
All users`,
      runnable: true,
      steps: [
        'The main configuration knows only the path `admin`. All pages below it are in the file of the area.',
        'During loading, the old page stays visible. The events can be used for a loading indicator.',
        'After loading, changing between the pages of the area needs no further download.',
        'A team can change its area without touching the main configuration.',
      ],
    },
    {
      title: 'Protection before loading, and a failed download',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import {
  RedirectCommand, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation, withNavigationErrorHandler,
} from '@angular/router';

@Service() export class Session { readonly isAdmin = signal(false); }

@Component({ selector: 'app-admin', template: \`<h1>Admin</h1>\` })
export class Admin {}
@Component({ selector: 'app-stats', template: \`<h1>Statistics</h1>\` })
export class Stats {}
@Component({ selector: 'app-error', template: \`<h1>The page could not be loaded</h1><p>Please reload the application.</p>\` })
export class LoadError {}
@Component({ selector: 'app-not-found', template: \`<h1>Not found</h1>\` })
export class NotFound {}

let online = false;

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/admin">To admin</a> | <a routerLink="/stats">To statistics</a></nav>
    <button type="button" (click)="session.isAdmin.set(true)">Become admin</button>
    <button type="button" (click)="connect()">Connect</button>
    <router-outlet />
  \`,
})
export class App {
  protected readonly session = inject(Session);
  protected connect(): void { online = true; }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    {
      path: 'admin',
      canMatch: [() => inject(Session).isAdmin()],              // runs before the download
      loadComponent: async () => { console.log('admin chunk'); return Admin; },
    },
    {
      path: 'stats',
      loadComponent: async () => {
        if (!online) throw new Error('Failed to fetch dynamically imported module');
        return Stats;
      },
    },
    { path: 'load-error', component: LoadError },
    { path: '**', component: NotFound },
  ],
  withHashLocation(),
  withNavigationErrorHandler((e) => {
    console.log('failed:', e.url);
    return new RedirectCommand(inject(Router).parseUrl('/load-error'), { skipLocationChange: true });
  }))],
};`,
      output: `To admin | To statistics
[Become admin] [Connect]
→ click "To admin"
Not found
→ click "Become admin"
(no change)
→ click "To admin"
(no change)
→ click "To statistics"
console: failed: /stats
The page could not be loaded
Please reload the application.
→ click "To admin"
console: admin chunk
Admin
→ click "Connect"
(no change)
→ click "To statistics"
Statistics`,
      runnable: true,
      steps: [
        'Without permission, `canMatch` returns `false`. The route is skipped, the code is not requested, and the page "not found" appears.',
        'The second click on the same address does nothing: the router ignores a navigation to the current URL.',
        'A failed download triggers the error handler, which shows a page with help instead of an empty screen.',
        '`skipLocationChange` keeps the desired address, so that reloading tries it again.',
        'After the connection is restored, the next attempt succeeds, since a failed result is not kept.',
      ],
    },
  ],
  lineByLine: [
    { code: 'loadComponent: () => import(\'./about\').then((m) => m.About)', note: 'Loads the file when the route is opened.' },
    { code: 'loadChildren: () => import(\'./admin/admin.routes\')', note: 'Loads a whole area with its routes.' },
    { code: 'export default [...] satisfies Routes', note: 'A default export saves the `.then(...)`.' },
    { code: 'canMatch', note: 'Decides before loading.' },
  ],
  realWorld: [
    'Administration, reports with chart libraries and editors are typical lazy areas.',
    'In large companies, every team owns a lazy area with its own routes file.',
    'After each deployment, the names of the chunks change. Applications therefore need a plan for old open tabs.',
  ],
  mistakes: [
    { mistake: 'Importing the lazy component statically elsewhere, for example in a test helper or an index file.', fix: 'It lands in the initial bundle. Search for further imports.' },
    { mistake: 'Every tiny page as its own chunk with nested lazy areas.', fix: 'Many round trips. Combine pages that are used together.' },
    { mistake: 'The very first page is lazy.', fix: 'It adds a waiting step at the start. Load the page that most users open first directly.' },
    { mistake: '`loadChildren` with a path but without default routes in it.', fix: 'The page stays empty. Add a child with an empty path.' },
  ],
  bestPractices: [
    'Make every feature area lazy, and the start page not.',
    'Check the effect in the output of `ng build`: "Initial" and "Lazy" chunks.',
    'Set budgets in `angular.json`.',
    'Combine lazy loading with preloading.',
    'Show a loading indicator and handle failed downloads.',
  ],
  interview: [
    { level: 'beginner', question: 'What is lazy loading in Angular routing?', answer: 'The code of a route is put into a separate file and loaded only when the route is opened. This makes the first download smaller. In the route, `loadComponent` or `loadChildren` with a dynamic `import()` is used instead of `component`.' },
    { level: 'beginner', question: 'What is the difference between loadComponent and loadChildren?', answer: '`loadComponent` loads a single standalone component for one route. `loadChildren` loads an array of routes, so a whole area with several pages, guards and providers. Both can be combined: an area whose individual large pages are loaded lazily again.' },
    { level: 'intermediate', question: 'How does the build tool decide which code goes into a lazy chunk?', answer: 'It starts at each dynamic `import()` and follows all static imports from there. What can be reached only from this point goes into the chunk. What is also needed at the start goes into the initial bundle, and what several chunks need goes into a common chunk. One careless static import, for example of a constant from the component file, can therefore cancel the effect.' },
    { level: 'intermediate', question: 'Why should canMatch protect lazy routes rather than canActivate?', answer: '`canMatch` runs while recognising the URL, before the code is loaded. If it returns `false`, the browser does not request the chunk, and the router can even use another route with the same path. `canActivate` runs later, after the routes of `loadChildren` have been loaded. The old `canLoad` is deprecated and replaced by `canMatch`. The chunks are still publicly reachable files, so they must contain no secrets.' },
    { level: 'advanced', question: 'What is a network waterfall in lazy loading, and how do you avoid it?', answer: 'The steps depend on each other: first the chunk of the area, then the chunk of the page, then the data, and then perhaps a chunk for a chart. Each step waits for the previous one and costs a round trip. Countermeasures: preload likely areas, combine pages that belong together, start data in a resolver or prefetch it, and use `@defer` with `prefetch`. With SSR, Angular adds `modulepreload` hints for the chunks of the requested page. Measure with a slow connection, since the effect is hardly visible on the developer\'s computer.' },
    { level: 'scenario', question: 'The administration is configured as lazy, but the initial bundle did not become smaller. How do you search for the cause?', answer: 'First look at the output of `ng build`: is there a lazy chunk, and how large is it? If it is missing or tiny, there is another static path to the code. Build with `--stats-json` and look in an analysis for the import chain, or search for imports from the folder. Common causes are an index file that exports everything, a shared service that imports a model from the area, and the same component used in a dialog. Move the shared parts to their own files. A lint rule for forbidden imports between areas prevents a repetition.' },
    { level: 'production', question: 'After each deployment, some users report that clicking a menu entry does nothing. What is behind this, and what do you do?', answer: 'The open tab still has the old version, which asks for chunk names that no longer exist on the server. The import fails, and without handling nothing is visible. Immediate measure: handle the navigation error with `withNavigationErrorHandler` and reload the target once, with protection against an endless loop. Better: keep the files of older versions on the server for some days. `index.html` must not be cached for long, while the chunks with a hash may be. Optionally inform users about a new version with a service worker or a version check. Monitor the number of these errors after each deployment.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First lazy page', task: 'Change one page from `component` to `loadComponent` and compare the output of `ng build`.', expected: 'The page appears as a lazy chunk, and the initial size is smaller.' },
    { level: 'intermediate', title: 'Lazy area', task: 'Move three pages into an area with its own routes file and `loadChildren`.', expected: 'The main configuration contains only one entry for the area.' },
    { level: 'advanced', title: 'Robust loading', task: 'Show a loading indicator after 200 ms and a page with help if the download fails.', expected: 'With the network switched off, the user gets a message and can try again.' },
  ],
  quiz: [
    { question: 'When is a lazy component loaded?', options: ['At the start', 'When its route is opened for the first time', 'On each visit', 'At build time'], answer: 1, explanation: 'The result is kept for later visits, and preloading can move the moment forward.' },
    { question: 'What cancels the effect of lazy loading?', options: ['A guard', 'A title', 'A static import of the same file in the initial code', 'Child routes'], answer: 2, explanation: 'Then the code is needed at the start and lands in the initial bundle.' },
    { question: 'Which guard prevents the download of the code?', options: ['canActivate', 'canDeactivate', 'resolve', 'canMatch'], answer: 3, explanation: 'It is evaluated while the URL is being matched, before loading.' },
  ],
  diagrams: ['angular-routing'],
};
