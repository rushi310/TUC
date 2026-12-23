import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'functional-guards',
  title: 'Functional Guards',
  level: 'intermediate',
  minutes: 25,
  summary: 'Guards are plain functions that decide whether a navigation may continue. Kinds, results, redirects and reusable guards with options.',

  definition: [
    'A guard is a function that the router calls during a navigation. It returns whether the navigation may continue.',
    'There are four kinds: `CanActivateFn`, `CanActivateChildFn`, `CanDeactivateFn` and `CanMatchFn`.',
  ],
  why: [
    'Rules such as "only for signed-in users" should be stated at the route and not in every component.',
    'Functions are shorter than the former guard classes, can be combined and can receive options.',
  ],
  internals: [
    'A guard returns `true`, `false`, a `UrlTree`, a `RedirectCommand`, or one of these as a promise or an Observable.',
    '`false` cancels the navigation. A `UrlTree` cancels it and starts a new one to the given address.',
    'Guards run in an injection context, so `inject()` works. After an `await` it no longer does. Fetch services at the beginning.',
    'All `canActivate` guards of a route are started at the same time. If several do not allow the navigation, the first in the array has priority.',
    'From an Observable, only the first value is used. If it never sends one, the navigation hangs.',
    '`canMatch` decides whether the route is considered at all. With `false`, the search continues with the next route.',
    'Class-based guards (`implements CanActivate`) are deprecated. `mapToCanActivate` helps with migration.',
  ],
  syntax: [
    {
      title: 'The kinds of guards',
      level: 'beginner',
      language: 'typescript',
      code: `import { inject, Service } from '@angular/core';
import { CanActivateFn, CanMatchFn, RedirectCommand, Router } from '@angular/router';

@Service() export class Auth { isSignedIn(): boolean { return false; } }

export const signedIn: CanActivateFn = () => inject(Auth).isSignedIn() || inject(Router).parseUrl('/login');

export const onlyNumbers: CanMatchFn = (route, segments) => /^\\d+$/.test(segments.at(-1)?.path ?? '');

export const maintenance: CanActivateFn = () =>
  new RedirectCommand(inject(Router).parseUrl('/maintenance'), { skipLocationChange: true });`,
    },
  ],
  examples: [
    {
      title: 'Allow, refuse, redirect',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, inject } from '@angular/core';
import { CanActivateFn, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

const allow: CanActivateFn = () => true;
const refuse: CanActivateFn = () => false;
const toLogin: CanActivateFn = () => inject(Router).parseUrl('/login');

@Component({ selector: 'app-open', template: \`<h1>Open page</h1>\` })
export class Open {}
@Component({ selector: 'app-login', template: \`<h1>Login page</h1>\` })
export class Login {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/a">Allowed</a> | <a routerLink="/b">Refused</a> | <a routerLink="/c">Redirected</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'a', component: Open, canActivate: [allow] },
    { path: 'b', component: Open, canActivate: [refuse] },
    { path: 'c', component: Open, canActivate: [toLogin] },
    { path: 'login', component: Login },
  ], withHashLocation())],
};`,
      output: `Allowed | Refused | Redirected
→ click "Refused"
(no change)
→ click "Allowed"
Open page
→ click "Redirected"
Login page`,
      runnable: true,
      steps: [
        'With `false`, nothing visible happens. For users this looks like a broken link, so redirect or explain.',
        '`parseUrl` creates a `UrlTree`. The router starts a new navigation to it.',
        'The guard should return the redirect and not call `router.navigate()` itself. Otherwise two navigations compete.',
      ],
    },
    {
      title: 'Guards with options',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { CanActivateFn, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

type Role = 'reader' | 'editor' | 'admin';

@Service()
export class Session { readonly role = signal<Role>('reader'); }

/** Creates a guard that lets only the given roles pass. */
export function hasRole(...allowed: readonly Role[]): CanActivateFn {
  return (route, state) => {
    const role = inject(Session).role();
    console.log(state.url, role, allowed.includes(role) ? 'ok' : 'denied');
    return allowed.includes(role) || inject(Router).createUrlTree(['/denied'], { queryParams: { from: state.url } });
  };
}

@Component({ selector: 'app-page', template: \`<h1>Protected page</h1>\` })
export class Page {}
@Component({ selector: 'app-denied', template: \`<h1>No permission</h1>\` })
export class Denied {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/edit">To editing</a> | <a routerLink="/users">To users</a></nav>
    <button type="button" (click)="session.role.set('editor')">Become editor</button>
    <router-outlet />
  \`,
})
export class App { protected readonly session = inject(Session); }

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'edit', component: Page, canActivate: [hasRole('editor', 'admin')] },
    { path: 'users', component: Page, canActivate: [hasRole('admin')] },
    { path: 'denied', component: Denied },
  ], withHashLocation())],
};`,
      output: `To editing | To users
[Become editor]
→ click "To editing"
console: /edit reader denied
No permission
→ click "Become editor"
(no change)
→ click "To editing"
console: /edit editor ok
Protected page
→ click "To users"
console: /users editor denied
No permission`,
      runnable: true,
      steps: [
        '`hasRole` is a function that creates a guard. The route shows readably who is allowed.',
        'The inner function is the actual guard. `inject()` must be called there, at run time and not when configuring.',
        'The page "No permission" receives the original address and can offer help.',
        'The role in the browser controls only the display. The server checks the role for every request.',
      ],
    },
    {
      title: 'Asynchronous guards and canMatch',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, input } from '@angular/core';
import {
  CanActivateFn, CanMatchFn, Router, RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation,
} from '@angular/router';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

@Service()
export class Api {
  async features(): Promise<readonly string[]> { await wait(100); return ['new-dashboard']; }
  async orderExists(id: string): Promise<boolean> {
    await wait(100);
    if (id === '500') throw new Error('Server not reachable');
    return id === '1';
  }
}

const feature = (name: string): CanMatchFn => async () => (await inject(Api).features()).includes(name);

const orderExists: CanActivateFn = async (route) => {
  const api = inject(Api);                          // before the first await
  const router = inject(Router);
  try {
    return (await api.orderExists(route.paramMap.get('id') ?? '')) || router.parseUrl('/missing');
  } catch {
    return router.parseUrl('/try-later');           // decide deliberately what happens on an error
  }
};

@Component({ selector: 'app-page', template: \`<h1>{{ text() }}</h1>\` })
export class Page { readonly text = input.required<string>(); }   // filled from the route's data

const page = (text: string) => ({ component: Page, data: { text } });

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav>
      <a routerLink="/dashboard">Board</a> | <a routerLink="/orders/1">First</a> | <a routerLink="/orders/2">Second</a> |
      <a routerLink="/orders/500">Broken</a>
    </nav>
    <router-outlet />
  \`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'dashboard', ...page('New dashboard'), canMatch: [feature('new-dashboard')] },
    { path: 'dashboard', ...page('Old dashboard') },           // used if the feature is switched off
    { path: 'orders/:id', ...page('Order'), canActivate: [orderExists] },
    { path: 'missing', ...page('Order not found') },
    { path: 'try-later', ...page('Please try again later') },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Board | First | Second | Broken
→ click "Board"
(no change)
→ wait 100 ms
New dashboard
→ click "First"
(no change)
→ wait 100 ms
Order
→ click "Second"
(no change)
→ wait 100 ms
Order not found
→ click "Broken"
(no change)
→ wait 100 ms
Please try again later`,
      runnable: true,
      steps: [
        'Two routes have the same path. `canMatch` chooses between them, for example for a gradual introduction.',
        'Services are fetched before the first `await`. Afterwards the injection context has ended, and `inject()` throws NG0203.',
        'On an error, the guard decides itself. Without `try/catch`, the navigation would fail with `NavigationError`.',
        'Until the answer arrives, the old page stays visible. Cache answers that are needed often.',
      ],
    },
  ],
  lineByLine: [
    { code: 'CanActivateFn = (route, state) => ...', note: 'Receives the future route and the future state of the router.' },
    { code: 'inject(Router).parseUrl(\'/login\')', note: 'Returns a `UrlTree` for the redirect.' },
    { code: 'canMatch: [feature(\'new-dashboard\')]', note: 'Decides whether the route counts as a match.' },
    { code: 'new RedirectCommand(tree, { skipLocationChange: true })', note: 'Redirect with additional options.' },
  ],
  realWorld: [
    'Guards check login, role, subscription, switched-on features and completed previous steps.',
    'With `canMatch`, a company shows the new page to ten percent of its users under the same address.',
    '`canDeactivate` warns about unsaved changes in editors.',
  ],
  mistakes: [
    { mistake: 'Calling `router.navigate()` in the guard and returning `false`.', fix: 'Return a `UrlTree`. The router then handles everything in one sequence.' },
    { mistake: '`inject()` after an `await`.', fix: 'Fetch all services at the beginning.' },
    { mistake: 'A guard that returns an Observable without an end and without a value.', fix: 'The navigation waits forever. Make sure a value arrives, for example with a filter on the loaded state and a time limit.' },
    { mistake: 'Regarding guards as security.', fix: 'Code and data in the browser can be manipulated. The server must check.' },
  ],
  bestPractices: [
    'Return redirects instead of navigating.',
    'Keep guards small, with one rule each.',
    'Create guards with options through functions such as `hasRole("admin")`.',
    'Avoid requests in every guard. Cache the result.',
    'Handle errors in asynchronous guards.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a guard in the Angular router?', answer: 'A function that is called during a navigation and decides whether it continues. It can allow, cancel or redirect. Typical tasks are checking the login before opening a page and a question about unsaved changes when leaving.' },
    { level: 'beginner', question: 'What can a guard return?', answer: '`true` to allow, `false` to cancel, a `UrlTree` or a `RedirectCommand` to redirect. All of these can also arrive asynchronously as a promise or an Observable. With an Observable, the first value counts.' },
    { level: 'intermediate', question: 'Why are functional guards preferred to guard classes?', answer: 'They need no class, no decorator and no interface. They use `inject()`, can be written directly at the route, and can be created with options, such as `hasRole("admin")`. Several can be combined easily. Class-based guards are deprecated, and existing ones can be wrapped with `mapToCanActivate` or with `() => inject(MyGuard).canActivate()`.' },
    { level: 'intermediate', question: 'What is the difference between canActivate and canMatch?', answer: '`canMatch` runs when the URL is being matched. With `false`, the route is treated as if it did not exist, and the router tries the next one, and lazy code is not loaded. `canActivate` runs after the route has been chosen. With `false`, the navigation is cancelled, and no other route is tried. Use `canMatch` for lazy areas and variants of a page, and `canActivate` if the route exists but the access depends on the concrete data.' },
    { level: 'advanced', question: 'In which order do guards run, and what applies to several guards on one route?', answer: 'First, `canMatch` while recognising. Then `canDeactivate` of the routes that are left, from the inside to the outside. Then `canActivateChild` and `canActivate` from the outside to the inside. The guards of one array are started together. The router waits for the results and uses the one with the highest priority, that is the first in the array that is not `true`. A later guard may therefore already have sent requests although an earlier one refuses. If one must run after the other, combine them in one function.' },
    { level: 'scenario', question: 'After the login, the user ends up on the login page again, although the login was successful. What can be the cause?', answer: 'The guard is executed before the state is updated, for example because `navigate()` is called before the response was processed, or because the guard waits for a value that was loaded at the start and cached as "not signed in". Check the order in the log. Navigate only after the session has been set, and let the guard read the current signal and not an old promise. If the state is being loaded at the start, the guard should wait for it instead of taking "unknown" for "not signed in". Also check the cookie settings if the server does not recognise the session.' },
    { level: 'production', question: 'Page changes have become slow since every route checks permissions on the server. How do you improve this?', answer: 'Load the permissions once after the login and keep them in a service, so that guards answer synchronously. Refresh them at intervals, after changes of role or when the server answers 403. Parallel guards should share one running request, for example with a promise in the service. The server still checks every request, so a brief outdated state in the browser is harmless. Measure the time between `GuardsCheckStart` and `GuardsCheckEnd`, and prevent repeated requests from coming back with a test.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First guard', task: 'Protect a page with a guard that redirects to a page with an explanation.', expected: 'The protected page is never briefly visible.' },
    { level: 'intermediate', title: 'Guard with options', task: 'Write `requiresStep(n)`, which opens step n of a process only if the previous ones are complete.', expected: 'Directly entering the address of step 3 leads to the first incomplete step.' },
    { level: 'advanced', title: 'Two variants', task: 'Show a new or an old page under the same address with `canMatch`, depending on a setting.', expected: 'The code of the unused variant is not loaded.' },
  ],
  quiz: [
    { question: 'What should a guard return for a redirect?', options: ['false and then navigate()', 'A UrlTree or RedirectCommand', 'A text', 'An error'], answer: 1, explanation: 'This way, the router knows the target and handles the redirect itself.' },
    { question: 'What happens if canMatch returns false?', options: ['The navigation is cancelled', 'The page is displayed empty', 'The router tries the next route', 'The application reloads'], answer: 2, explanation: 'The route is treated as not matching.' },
    { question: 'Where must inject() be called in an asynchronous guard?', options: ['Before the first await', 'After the last await', 'In the route', 'In the constructor'], answer: 0, explanation: 'After an `await`, the injection context no longer exists.' },
  ],
  diagrams: ['angular-routing'],
};
