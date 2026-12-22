import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-router',
  title: 'Angular Router',
  level: 'intermediate',
  minutes: 25,
  summary: 'How the Angular router connects the address in the browser with components, what happens during a navigation, and how to read its state.',

  definition: [
    'The Angular router is the part of Angular that shows a component depending on the URL, without loading a new page from the server.',
    'This is called client-side routing. The browser loads the application once. Afterwards the router changes the URL and exchanges parts of the page.',
  ],
  why: [
    'Without a router, a single-page application has only one address. Users could not bookmark a product, share a link or use the back button.',
    'A router also gives places for common tasks: checking access, loading data, splitting code and setting the page title.',
  ],
  internals: [
    'A navigation starts with a click on a `routerLink`, a call to `router.navigate()`, or the back and forward buttons.',
    'The steps are: compare the URL with the routes (with redirects and `canMatch`), run the guards, run the resolvers, load lazy components, then activate the new components and update the URL.',
    'The route configuration is tried from top to bottom. The first route that matches wins.',
    'Every step sends an event on `router.events`, for example `NavigationStart`, `NavigationEnd`, `NavigationCancel` and `NavigationError`.',
    'If a new navigation starts while one is running, the old one is cancelled. The last click wins.',
    'If only a parameter changes, the component stays and only its inputs or parameters change. It is not created again.',
    'The router uses the History API of the browser (`pushState`). The server must therefore answer every application URL with `index.html` or with a rendered page.',
  ],
  syntax: [
    {
      title: 'Setting up the router',
      level: 'beginner',
      language: 'typescript',
      code: `import { ApplicationConfig, Component } from '@angular/core';
import { RouterLink, RouterOutlet, Routes, provideRouter, withComponentInputBinding } from '@angular/router';

@Component({ selector: 'app-home', template: \`<h1>Home</h1>\` })
export class Home {}

export const routes: Routes = [{ path: '', component: Home, pathMatch: 'full' }];

// app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes, withComponentInputBinding())],
};

// app.ts
@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<a routerLink="/">Home</a> <main><router-outlet /></main>\`,
})
export class App {}`,
    },
  ],
  examples: [
    {
      title: 'Two pages and a link',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Component({ selector: 'app-home', template: \`<h1>Home</h1>\` })
export class Home {}

@Component({ selector: 'app-courses', template: \`<h1>Courses</h1>\` })
export class Courses {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/">Start</a> | <a routerLink="/courses">All courses</a></nav>
    <router-outlet />
  \`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter([
      { path: '', component: Home, pathMatch: 'full' },
      { path: 'courses', component: Courses },
    ], withHashLocation()),
  ],
};`,
      output: `Start | All courses
Home
→ click "All courses"
Courses
→ click "Start"
Home`,
      runnable: true,
      steps: [
        'At the start the URL is empty, so the router shows `Home` next to `<router-outlet />`.',
        'The click on the link does not load a page. The router intercepts it, changes the URL and replaces `Home` by `Courses`.',
        'The navigation bar is outside the outlet and stays as it is.',
        '`withHashLocation()` writes the path behind a `#`. It is used here only so that the example runs without a server.',
      ],
    },
    {
      title: 'Watching the navigation lifecycle',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel, NavigationEnd, NavigationStart, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation,
} from '@angular/router';

@Component({ selector: 'app-home', template: \`<h1>Home</h1>\` })
export class Home {}

@Component({ selector: 'app-secret', template: \`<h1>Secret</h1>\` })
export class Secret {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/home">To home</a> | <a routerLink="/secret">To secret</a></nav> <router-outlet />\`,
})
export class App {
  constructor() {
    inject(Router).events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) console.log('start', event.url);
      if (event instanceof NavigationEnd) console.log('end', event.urlAfterRedirects);
      if (event instanceof NavigationCancel) console.log('cancelled', event.url);
    });
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter([
      { path: 'home', component: Home },
      { path: 'secret', component: Secret, canActivate: [() => false] },
      { path: '', redirectTo: 'home', pathMatch: 'full' },
    ], withHashLocation()),
  ],
};`,
      output: `console: start /
console: end /home
To home | To secret
Home
→ click "To secret"
console: start /secret
console: cancelled /secret`,
      runnable: true,
      steps: [
        'The first navigation starts at `/`. The redirect leads to `/home`, so `urlAfterRedirects` differs from the first URL.',
        'The guard of `/secret` returns `false`. The navigation ends with `NavigationCancel`, and the page stays as it is.',
        '`takeUntilDestroyed()` ends the subscription together with the component.',
        'The same events are used for page statistics and for a loading bar.',
      ],
    },
    {
      title: 'A loading bar from the router state',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

const wait = (ms: number) => new Promise<boolean>((resolve) => setTimeout(() => resolve(true), ms));

@Component({ selector: 'app-home', template: \`<h1>Home</h1>\` })
export class Home {}

@Component({ selector: 'app-report', template: \`<h1>Report</h1>\` })
export class Report {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/">Start</a> | <a routerLink="/report">Open report</a></nav>
    <p role="status">{{ status() }}</p>
    <router-outlet />
  \`,
})
export class App {
  private readonly router = inject(Router);
  protected readonly status = computed(() => {
    const navigation = this.router.currentNavigation();     // null when nothing is running
    return navigation ? 'Loading ' + navigation.extractedUrl.toString() : 'Ready';
  });
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter([
      { path: '', component: Home, pathMatch: 'full' },
      { path: 'report', component: Report, resolve: { ready: () => wait(300) } },
    ], withHashLocation()),
  ],
};`,
      output: `Start | Open report
Ready
Home
→ click "Open report"
Loading /report
→ wait 300 ms
Ready
Report`,
      runnable: true,
      steps: [
        '`router.currentNavigation()` is a signal. It holds the running navigation or `null`.',
        'The resolver needs 300 ms. During this time the old page stays visible, and the status shows the target.',
        'After the resolver has finished, the new component is activated and the signal becomes `null` again.',
        '`role="status"` lets a screen reader announce the change.',
      ],
    },
  ],
  lineByLine: [
    { code: 'provideRouter(routes)', note: 'Registers the router and the route configuration in the root injector.' },
    { code: '<router-outlet />', note: 'The place next to which the router creates the component.' },
    { code: 'router.events', note: 'A stream of everything that happens during navigations.' },
    { code: 'router.currentNavigation()', note: 'The running navigation as a signal.' },
  ],
  realWorld: [
    'A shop uses the router for the list, the product page and the checkout, so every product has its own link.',
    'Analytics tools count a page view at each `NavigationEnd`, since the browser itself loads the page only once.',
    'Banks use guards and lazy loading, so that the code of the administration is loaded only for permitted users.',
  ],
  mistakes: [
    { mistake: 'Using a normal `<a href="/courses">` for internal links.', fix: 'The whole application is loaded again and its state is lost. Use `routerLink`.' },
    { mistake: 'Forgetting `<router-outlet />` or its import.', fix: 'Without the outlet nothing is displayed. Add `RouterOutlet` to `imports`.' },
    { mistake: 'The page works, but reloading gives 404.', fix: 'Configure the server so that it returns the application for unknown paths.' },
    { mistake: 'Reading parameters only once from the snapshot.', fix: 'The component is reused when only the parameter changes. Use inputs or `paramMap`.' },
  ],
  bestPractices: [
    'Give every page that users may want to share its own URL.',
    'Use `routerLink` for links and `router.navigate()` only as a reaction to an action.',
    'Move the focus to the new heading after a navigation, and set a title for every route.',
    'Load large areas lazily.',
    'Keep `routes` in separate files per feature.',
  ],
  interview: [
    { level: 'beginner', question: 'What is client-side routing?', answer: 'The browser loads the application once. Later changes of the address are handled by JavaScript: the router changes the URL with the History API and exchanges the displayed component. This is fast and keeps the state, but the server has to answer every URL with the application.' },
    { level: 'beginner', question: 'What is the task of RouterOutlet?', answer: 'It marks the place in the template at which the router inserts the component of the active route. The component is created as a sibling after the outlet element and not inside it. Everything outside the outlet stays during navigation.' },
    { level: 'intermediate', question: 'In which order does the router process a navigation?', answer: 'It first recognises the URL: redirects and `canMatch` are evaluated, and lazy configuration is loaded. Then the guards run: `canDeactivate` for pages that are left, followed by `canActivateChild` and `canActivate`. Then the resolvers run and lazy components are loaded. Finally the components are exchanged, the URL is updated and `NavigationEnd` is sent.' },
    { level: 'intermediate', question: 'What happens if the user clicks on a second link while the first page is still loading?', answer: 'The router cancels the first navigation, sends `NavigationCancel` and continues with the second one. The subscriptions to its guards and resolvers are ended. Only the last target becomes active, so an old slow answer cannot overwrite the new page.' },
    { level: 'advanced', question: 'Why is a component not created again when you change from /users/1 to /users/2, and what follows from that?', answer: 'The route is the same and only the parameter differs. The default `RouteReuseStrategy` therefore keeps the component. This saves work, but code in the constructor does not run again. Data must depend on the parameter reactively: an input with `withComponentInputBinding()` together with a `resource` or `computed`, or `paramMap` with `switchMap`.' },
    { level: 'scenario', question: 'Users report that links work, but opening a link from an email shows a 404 page of the web server. What is the cause?', answer: 'With an internal link, the router handles the path in the browser. With a link from an email, the browser asks the server for `/orders/17`, and no such file exists. The server needs a fallback: for a static host a rule that sends unknown paths to `index.html`, with SSR the Node server for all routes. Files such as scripts must be excluded from this rule, otherwise missing scripts return HTML. `withHashLocation()` avoids the problem, but gives worse URLs and prevents server rendering.' },
    { level: 'production', question: 'How do you monitor navigation problems in a running application?', answer: 'Subscribe to the router events in one place. Measure the time between `NavigationStart` and `NavigationEnd`, and report `NavigationError` with the URL and the cause. `withNavigationErrorHandler` can send users to an error page. Pay special attention to chunks that cannot be loaded after a deployment: old pages ask for files that no longer exist, so keep the old files for some time or offer to reload. Remove personal data from URLs before logging.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Small site', task: 'Build an application with the pages Home, Courses and Contact and a navigation bar.', expected: 'All three pages have their own URL, and the back button works.' },
    { level: 'intermediate', title: 'Event log', task: 'Show the last five router events in a list below the page.', expected: 'Redirects and cancelled navigations are visible in the list.' },
    { level: 'advanced', title: 'Progress bar', task: 'Show a progress bar only if a navigation takes longer than 200 ms.', expected: 'Fast navigations show no flickering, slow ones show the bar until the end.' },
  ],
  quiz: [
    { question: 'What does the router do when a new navigation starts during a running one?', options: ['It waits', 'It cancels the old one', 'It shows both', 'It reports an error'], answer: 1, explanation: 'The last navigation wins, the old one ends with `NavigationCancel`.' },
    { question: 'Which event marks a successful navigation?', options: ['NavigationEnd', 'NavigationStart', 'ResolveEnd', 'Scroll'], answer: 0, explanation: 'It is sent after the components and the URL have been updated.' },
    { question: 'Why must the server return the application for all paths?', options: ['For faster styles', 'Because of CORS', 'Because a direct visit asks the server for that path', 'For signals'], answer: 2, explanation: 'On reload or through an external link, the request goes to the server and not to the router.' },
  ],
  diagrams: ['angular-routing'],
};
