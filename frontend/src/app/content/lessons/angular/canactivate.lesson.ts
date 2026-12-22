import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'canactivate',
  title: 'CanActivate',
  level: 'intermediate',
  minutes: 20,
  summary: 'Protecting a route before it opens: a guard for signed-in users, waiting for the session, and repeated checks.',

  definition: [
    '`canActivate` is an array of guards at a route. The route is opened only if all of them return `true`.',
    'The guard receives the future route with its parameters and data, and the state with the complete future URL.',
  ],
  why: [
    'A page with private content should not open for visitors who are not signed in. They should get to the login instead.',
    'The check is at the route, so the component can rely on a signed-in user.',
  ],
  internals: [
    'The guard runs before the resolvers and before the component is created. No part of the page flashes up.',
    'If the route has a parent, its `canActivate` runs first. The parent protects all its children.',
    'If only a parameter changes, the guard runs again (`runGuardsAndResolvers: "paramsChange"`). With a change of query parameters it does not.',
    '`route.paramMap` and `route.data` contain the values of the target. `router.url` is still the old address in the guard.',
    'With server rendering, the guard also runs on the server. `localStorage` does not exist there.',
    'After a guard has been passed, it does not run again by itself if the session ends. The HTTP layer must react to 401.',
  ],
  syntax: [
    {
      title: 'Shape of the guard',
      level: 'beginner',
      language: 'typescript',
      code: `import { inject, Service, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

@Service() export class Auth { readonly user = signal<{ name: string } | null>(null); }

export const authGuard: CanActivateFn = (route, state) =>
  inject(Auth).user() !== null
    ? true
    : inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

// { path: 'account', component: Account, canActivate: [authGuard] }`,
    },
  ],
  examples: [
    {
      title: 'A login guard',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { CanActivateFn, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Service()
export class Auth { readonly user = signal<string | null>(null); }

export const authGuard: CanActivateFn = () => inject(Auth).user() !== null || inject(Router).parseUrl('/login');

@Component({ selector: 'app-account', template: \`<h1>Account of {{ user() }}</h1>\` })
export class Account { protected readonly user = inject(Auth).user; }

@Component({ selector: 'app-login', template: \`<h1>Please sign in</h1><button type="button" (click)="auth.user.set('Asha')">Sign in</button>\` })
export class Login { protected readonly auth = inject(Auth); }

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/account">My account</a></nav> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'account', component: Account, canActivate: [authGuard] },
    { path: 'login', component: Login },
  ], withHashLocation())],
};`,
      output: `My account
→ click "My account"
Please sign in
[Sign in]
→ click "Sign in"
(no change)
→ click "My account"
Account of Asha`,
      runnable: true,
      steps: [
        'Without a user, the guard returns the address of the login page. The account component is not created.',
        'After signing in, the same link leads to the account, since the guard reads the current value.',
        'The example keeps the user only in memory. A real login gets the user from the server.',
      ],
    },
    {
      title: 'Waiting until the session is known',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject } from '@angular/core';
import { CanActivateFn, Router, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

interface User { readonly name: string; }

@Service()
export class Auth {
  private session?: Promise<User | null>;

  /** Asks the server only once, no matter how many guards call this. */
  currentUser(): Promise<User | null> {
    return (this.session ??= this.load());
  }
  private async load(): Promise<User | null> {
    console.log('GET /me');
    await new Promise((resolve) => setTimeout(resolve, 200));
    return { name: 'Asha' };
  }
}

export const authGuard: CanActivateFn = async (route, state) => {
  const router = inject(Router);
  const user = await inject(Auth).currentUser();
  console.log('guard for', state.url, user ? 'allows' : 'redirects');
  return user !== null || router.parseUrl('/login');
};

@Component({ selector: 'app-area', imports: [RouterOutlet], template: \`<header>Internal area</header><router-outlet />\` })
export class Area {}
@Component({ selector: 'app-orders', template: \`<h1>Orders</h1>\` })
export class Orders {}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', redirectTo: 'orders', pathMatch: 'full' },
    { path: 'orders', component: Area, canActivate: [authGuard], children: [{ path: '', component: Orders, canActivate: [authGuard] }] },
  ], withHashLocation())],
};`,
      output: `console: GET /me
→ wait 200 ms
console: guard for /orders allows
console: guard for /orders allows
Internal area
Orders`,
      runnable: true,
      steps: [
        'After a reload, the application does not yet know whether the user is signed in. The guard waits instead of redirecting too early.',
        'The service keeps the promise and not only the result. So a second call during loading shares the same request.',
        'Both guards run, but only one request is sent.',
        'The second guard at the child is superfluous here, since the parent protects it already. It shows only the sharing.',
      ],
    },
    {
      title: 'Checking the concrete object, and repeating the check',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, input } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router, RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

@Service()
export class Projects {
  private readonly mine = new Set(['1', '2']);
  async mayOpen(id: string): Promise<boolean> { console.log('check project', id); return this.mine.has(id); }
}

export const projectAccess: CanActivateFn = async (route) => {
  const projects = inject(Projects);
  const router = inject(Router);
  const id = route.paramMap.get('id') ?? '';              // the parameter of the target
  if (await projects.mayOpen(id)) return true;
  // Shows the page without changing the desired address
  return new RedirectCommand(router.parseUrl('/not-found'), { skipLocationChange: true });
};

@Component({
  selector: 'app-project',
  imports: [RouterLink],
  template: \`<h1>Project {{ id() }}</h1> <a [routerLink]="[]" [queryParams]="{ tab: 'team' }">Team tab</a>\`,
})
export class Project { readonly id = input.required<string>(); }

@Component({ selector: 'app-not-found', template: \`<h1>Project not found</h1>\` })
export class NotFound {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/projects/1">P1</a> | <a routerLink="/projects/2">P2</a> | <a routerLink="/projects/9">P9</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'projects/:id', component: Project, canActivate: [projectAccess] },
    { path: 'not-found', component: NotFound },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `P1 | P2 | P9
→ click "P1"
console: check project 1
Project 1
Team tab
→ click "Team tab"
(no change)
→ click "P2"
console: check project 2
Project 2
→ click "P9"
console: check project 9
Project not found`,
      runnable: true,
      steps: [
        'The guard checks the concrete project with the parameter from `route`, not from the current URL.',
        'A change of the query parameters does not trigger the check again. A change of the path parameter does.',
        '"Not found" instead of "forbidden" does not reveal whether project 9 exists.',
        'The server still has to check every request for project data. This guard only prevents an empty page.',
      ],
    },
  ],
  lineByLine: [
    { code: 'canActivate: [authGuard]', note: 'Array of guards. All must allow the route.' },
    { code: 'state.url', note: 'The complete address the user wants to reach.' },
    { code: 'route.paramMap.get(\'id\')', note: 'The parameter of the target route.' },
    { code: 'this.session ??= this.load()', note: 'Starts the request once and shares the promise.' },
  ],
  realWorld: [
    'Every application with accounts protects its internal area with a guard at a common parent route.',
    'Checkout pages check whether the shopping cart contains items.',
    'A guard can require the acceptance of new terms before other pages open.',
  ],
  mistakes: [
    { mistake: 'Reading `router.url` in the guard to find the target.', fix: 'This is still the old address. Use `state.url`.' },
    { mistake: 'Treating "not yet loaded" as "not signed in".', fix: 'After a reload, users are sent to the login. Wait for the session.' },
    { mistake: 'Reading `localStorage` in the guard with SSR.', fix: 'It does not exist on the server. Use cookies or render private pages only in the browser.' },
    { mistake: 'Hiding a link and omitting the guard.', fix: 'The address can be typed. Hide and protect.' },
  ],
  bestPractices: [
    'Protect a parent route instead of every page.',
    'Pass on the desired address to the login.',
    'Share the request for the session.',
    'Render private areas in the browser (`RenderMode.Client`) or handle cookies on the server.',
    'Handle 401 responses centrally in an interceptor.',
  ],
  interview: [
    { level: 'beginner', question: 'What is canActivate used for?', answer: 'It decides before opening a route whether it may be displayed. A typical case is the login guard: without a signed-in user, it redirects to the login page. The component and its resolvers are not started if the guard refuses.' },
    { level: 'beginner', question: 'Which arguments does a CanActivateFn receive?', answer: 'The `ActivatedRouteSnapshot` of the future route, with parameters, query parameters and data, and the `RouterStateSnapshot` with the complete future URL in `state.url`. Services are fetched with `inject()`.' },
    { level: 'intermediate', question: 'Does a guard on a parent route protect the children as well?', answer: 'Yes. The chain is activated from the outside to the inside, and if the parent refuses, the children are not opened. When moving between children, however, the guard of the parent does not run again. If every change must be checked, use `canActivateChild`.' },
    { level: 'intermediate', question: 'When does canActivate run again although the same route is already active?', answer: 'By default when path or matrix parameters change. `runGuardsAndResolvers` controls it: `"always"` for each navigation, `"paramsOrQueryParamsChange"` also for query parameters, or a function of your own. With a click on the link of the current URL, nothing happens by default, since `onSameUrlNavigation` is `"ignore"`.' },
    { level: 'advanced', question: 'How does an auth guard behave with server rendering, and how do you deal with it?', answer: 'With `RenderMode.Server`, the guard runs on the server for each request. There is no `localStorage` and no token in memory, so the user would always be redirected. Options: render private routes with `RenderMode.Client`, which is simple and sensible because search engines should not see them. Or use a cookie that the server reads through the `REQUEST` token and passes on to the API. In no case may a prerendered page contain private data. Responses with personal content must not be cached by shared caches.' },
    { level: 'scenario', question: 'Customers report that after a reload they see the login page for a moment and then their account. How do you explain and solve it?', answer: 'At the start, the application does not yet know the user. The guard takes the initial value `null` for "not signed in" and redirects. Then the session is loaded, and other code navigates back. Distinguish three states: unknown, signed in, not signed in. The guard waits for the first clear answer, for example with a shared promise for `/me`. Alternatively load the session in `provideAppInitializer`, which delays the start for everyone, including public pages. Set a time limit and show an error page if the server does not answer.' },
    { level: 'production', question: 'How do you test guards, and what do you check?', answer: 'Pure logic can be tested with `TestBed.runInInjectionContext(() => authGuard(route, state))` and simple replacements for the services. More important is the interplay, so `RouterTestingHarness` with the real configuration: without a user, `/account?tab=2` leads to the login with the correct `returnUrl`; with a user, it opens. Further cases: reload with a session that is loading, an error of the server, a missing role, and a direct address of a child page. One end-to-end test checks the real login. Separately, tests of the API prove that data is refused without permission, since the guard provides no security.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Protected account', task: 'Build login, account and a guard. After logging out, the account must not be reachable with the back button.', expected: 'The guard runs on every return and redirects to the login.' },
    { level: 'intermediate', title: 'Session at the start', task: 'Simulate a server that takes one second for `/me`.', expected: 'After a reload there is neither a login page nor an empty screen, but a loading indicator.' },
    { level: 'advanced', title: 'Check of ownership', task: 'Write a guard that opens an order only for its owner and distinguishes "not found" and "server error".', expected: 'Both cases show different pages, and the address stays unchanged.' },
  ],
  quiz: [
    { question: 'What does state.url contain in the guard?', options: ['The current address', 'The address of the target', 'The address of the server', 'Only the parameters'], answer: 1, explanation: '`router.url` still has the old address.' },
    { question: 'Does the guard run when only a query parameter changes?', options: ['Not by default', 'Always', 'Only on the server', 'Only with canMatch'], answer: 0, explanation: '`runGuardsAndResolvers: "paramsOrQueryParamsChange"` changes this.' },
    { question: 'What really protects private data?', options: ['The guard', 'A hidden link', 'Lazy loading', 'The check on the server'], answer: 3, explanation: 'Everything in the browser can be bypassed.' },
  ],
  diagrams: [],
};
