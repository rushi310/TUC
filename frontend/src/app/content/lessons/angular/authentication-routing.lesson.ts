import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'authentication-routing',
  title: 'Authentication Routing',
  level: 'intermediate',
  minutes: 30,
  summary: 'The interplay of login and routing: redirect to the login, safe return to the desired page, roles, logging out, and an expired session.',

  definition: [
    'Authentication routing means that the navigation takes into account whether somebody is signed in and what they may do.',
    'It consists of guards for the routes, a login page that leads back to the desired target, and a reaction to expired sessions.',
  ],
  why: [
    'A link from an e-mail leads to an order. If the user has to sign in first, they should then land on exactly this order.',
    'Clear rules in one place prevent pages from being left unprotected or users from ending up in a loop.',
  ],
  internals: [
    'The guard passes on the desired address as the query parameter `returnUrl`. After the login, the page navigates there.',
    '`returnUrl` comes from the address bar and cannot be trusted. Only internal paths may be used, otherwise a link could lead to a foreign page (open redirect).',
    '`router.navigateByUrl()` handles only addresses within the application. Dangerous is above all `location.href = returnUrl`.',
    'After the login, use `replaceUrl: true`, so that "back" does not lead to the login form again.',
    'A second guard keeps signed-in users away from the login page.',
    'If the server answers 401, an interceptor ends the local session and redirects to the login.',
    'Guards control the display. Protection of the data takes place only on the server.',
  ],
  syntax: [
    {
      title: 'The parts',
      level: 'beginner',
      language: 'typescript',
      code: `import { Service, inject, signal } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';

@Service() export class Auth {
  readonly user = signal<{ name: string; roles: readonly string[] } | null>(null);
}

export const signedIn: CanActivateFn = (route, state) =>
  inject(Auth).user() !== null || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

export const signedOut: CanActivateFn = () => inject(Auth).user() === null || inject(Router).parseUrl('/');

export const hasRole = (role: string): CanMatchFn => () => inject(Auth).user()?.roles.includes(role) ?? false;`,
    },
  ],
  examples: [
    {
      title: 'Login with return to the desired page',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, input, signal } from '@angular/core';
import { CanActivateFn, Router, RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

@Service()
export class Auth { readonly user = signal<string | null>(null); }

export const signedIn: CanActivateFn = (route, state) =>
  inject(Auth).user() !== null || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

@Component({ selector: 'app-login', template: \`<h1>Login</h1><button type="button" (click)="login()">Sign in as Asha</button>\` })
export class Login {
  readonly returnUrl = input<string>();                         // from the query parameter
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected login(): void {
    this.auth.user.set('Asha');                                 // in reality after the answer of the server
    void this.router.navigateByUrl(this.returnUrl() ?? '/', { replaceUrl: true });
  }
}

@Component({ selector: 'app-order', template: \`<h1>Order {{ id() }}</h1>\` })
export class Order { readonly id = input.required<string>(); }

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/orders/17">Link from the e-mail</a></nav> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'orders/:id', component: Order, canActivate: [signedIn] },
    { path: 'login', component: Login },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Link from the e-mail
→ click "Link from the e-mail"
Login
[Sign in as Asha]
→ click "Sign in as Asha"
Order 17`,
      runnable: true,
      steps: [
        'The guard redirects to `/login?returnUrl=%2Forders%2F17`.',
        'The login page receives the address as an input and navigates there after signing in.',
        '`replaceUrl` replaces the login page in the history.',
        'The next example adds a check of `returnUrl`.',
      ],
    },
    {
      title: 'Checking the return address and roles',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

interface User { readonly name: string; readonly roles: readonly string[]; }

@Service()
export class Auth { readonly user = signal<User | null>(null); }

/** Permits only paths within the application. Everything else leads to the start page. */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || /^\\/[\\/\\\\]/.test(value)) return '/';
  return value.startsWith('/login') ? '/' : value;               // no loop
}

export const signedOut: CanActivateFn = () => inject(Auth).user() === null || inject(Router).parseUrl('/');
export const hasRole = (role: string): CanMatchFn => () => inject(Auth).user()?.roles.includes(role) ?? false;

@Component({ selector: 'app-home', template: \`<h1>Home</h1>\` })
export class Home {}
@Component({ selector: 'app-login', template: \`<h1>Login</h1>\` })
export class Login {}
@Component({ selector: 'app-admin', template: \`<h1>Administration</h1>\` })
export class Admin {}
@Component({ selector: 'app-not-found', template: \`<h1>Page not found</h1>\` })
export class NotFound {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav><a routerLink="/admin">To admin</a> | <a routerLink="/login">To login</a></nav>
    <button type="button" (click)="auth.user.set({ name: 'Asha', roles: ['admin'] })">Sign in as admin</button>
    <button type="button" (click)="check()">Check addresses</button>
    <router-outlet />
  \`,
})
export class App {
  protected readonly auth = inject(Auth);
  protected check(): void {
    for (const url of ['/orders/17?tab=2', 'https://evil.example', '//evil.example', '/\\\\evil.example', '/login', undefined]) {
      console.log(url, '->', safeReturnUrl(url));
    }
  }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: Home, pathMatch: 'full' },
    { path: 'login', component: Login, canActivate: [signedOut] },
    { path: 'admin', component: Admin, canMatch: [hasRole('admin')] },
    { path: '**', component: NotFound },
  ], withHashLocation())],
};`,
      output: `To admin | To login
[Sign in as admin] [Check addresses]
Home
→ click "Check addresses"
console: /orders/17?tab=2 -> /orders/17?tab=2
console: https://evil.example -> /
console: //evil.example -> /
console: /\\evil.example -> /
console: /login -> /
console: undefined -> /
→ click "To admin"
Page not found
→ click "Sign in as admin"
(no change)
→ click "To login"
Home
→ click "To admin"
Administration`,
      runnable: true,
      steps: [
        '`safeReturnUrl` accepts only paths that begin with exactly one slash. `//evil.example` is a complete foreign address for the browser.',
        'Without the role, `canMatch` lets the page look as if it did not exist. The lazy code of the area would not be loaded.',
        '`signedOut` sends signed-in users from the login to the start page.',
        'All these checks serve convenience. The server checks role and ownership for every request.',
      ],
    },
    {
      title: 'Expired session and logout',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpErrorResponse, HttpInterceptorFn, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { CanActivateFn, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';
import { catchError, of, throwError } from 'rxjs';

@Service()
export class Auth {
  private readonly router = inject(Router);
  private readonly userState = signal<string | null>('Asha');
  readonly user = this.userState.asReadonly();

  signIn(name: string): void { this.userState.set(name); }

  /** The only place that ends the local session. */
  async endSession(reason: 'logout' | 'expired'): Promise<void> {
    if (this.userState() === null) return;                        // several 401 answers: react only once
    this.userState.set(null);
    const returnUrl = reason === 'expired' ? this.router.url : null;
    await this.router.navigate(['/login'], { queryParams: { reason, returnUrl } });
  }
}

export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  return next(request).pipe(catchError((error: unknown) => {
    if (error instanceof HttpErrorResponse && error.status === 401 && !request.url.endsWith('/login')) void auth.endSession('expired');
    return throwError(() => error);
  }));
};

export const signedIn: CanActivateFn = (route, state) =>
  inject(Auth).user() !== null || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

@Component({ selector: 'app-orders', template: \`<h1>Orders</h1><button type="button" (click)="refresh()">Refresh</button>\` })
export class Orders {
  private readonly http = inject(HttpClient);
  protected refresh(): void {
    for (const url of ['/api/orders', '/api/messages']) {
      this.http.get(url).subscribe({ error: (e: HttpErrorResponse) => console.log(url, e.status) });
    }
  }
}
@Component({ selector: 'app-login', template: \`<h1>Login</h1>\` })
export class Login {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/orders">To orders</a></nav> <button type="button" (click)="show()">Show URL</button> <router-outlet />\`,
})
export class App {
  private readonly router = inject(Router);
  protected show(): void { console.log(this.router.url); }
}

/** Plays a server whose session has expired. */
const expiredServer = { handle: (request: { url: string }) => (request.url.startsWith('/api')
  ? throwError(() => new HttpErrorResponse({ status: 401, url: request.url }))
  : of(new HttpResponse({ status: 200 }))) };

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([sessionInterceptor])),
    { provide: HttpBackend, useValue: expiredServer },
    provideRouter([
      { path: '', children: [], pathMatch: 'full' },
      { path: 'orders', component: Orders, canActivate: [signedIn] },
      { path: 'login', component: Login },
    ], withHashLocation()),
  ],
};`,
      output: `To orders
[Show URL]
→ click "To orders"
Orders
[Refresh]
→ click "Refresh"
console: /api/orders 401
console: /api/messages 401
Login
→ click "Show URL"
console: /login?reason=expired&returnUrl=%2Forders`,
      runnable: true,
      steps: [
        'The guard let the user pass since a user was known locally. Only the server notices that the session has expired.',
        'Two requests fail at the same time. `endSession` reacts only to the first, so there is only one redirect.',
        '`reason` lets the login page explain why the user is here.',
        'A complete solution first tries to renew the session with a refresh token and redirects only if this fails.',
        'With "logout", the server must additionally be told to invalidate the session.',
      ],
    },
  ],
  lineByLine: [
    { code: 'queryParams: { returnUrl: state.url }', note: 'Passes on the desired page.' },
    { code: 'safeReturnUrl(value)', note: 'Lets only internal paths through.' },
    { code: 'canMatch: [hasRole(\'admin\')]', note: 'The area does not exist for others.' },
    { code: 'error.status === 401', note: 'The server no longer recognises the session.' },
  ],
  realWorld: [
    'Every application with accounts needs this flow: guard, login, return, expiry and logout.',
    'With single sign-on, the login is on a foreign page. The target is kept in the `state` parameter or in `sessionStorage`.',
    'Banks end the session after a few minutes of inactivity and warn beforehand.',
  ],
  mistakes: [
    { mistake: 'Using `returnUrl` unchecked.', fix: 'Attackers can link to your login and then redirect to a fake page. Permit only internal paths.' },
    { mistake: 'The login page itself is protected by the guard.', fix: 'An endless redirect. Keep the login outside the protected group.' },
    { mistake: 'Deleting only the token in the browser on logout.', fix: 'Also invalidate the session on the server and clear loaded data.' },
    { mistake: 'Storing access tokens in `localStorage`.', fix: 'Every injected script can read them. Better is an HttpOnly cookie, with the access token only in memory.' },
  ],
  bestPractices: [
    'Put all protected pages below one parent with the guard.',
    'Keep one service that alone starts and ends the session.',
    'Show a reason for redirects to the login.',
    'Distinguish 401 (not signed in) and 403 (no permission).',
    'Clear all caches and stores with user data on logout.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you bring users back to the desired page after the login?', answer: 'The guard adds the desired address `state.url` as the query parameter `returnUrl` when redirecting. After a successful login, the page checks it and navigates there with `navigateByUrl`, with `replaceUrl: true`. If the parameter is missing or invalid, the start page opens.' },
    { level: 'beginner', question: 'What is the difference between the status codes 401 and 403 for the navigation?', answer: '401 means that the server does not know the user, for example because the session has expired. The application leads to the login. 403 means that the user is known but has no permission. A new login does not help, so a page with an explanation is displayed.' },
    { level: 'intermediate', question: 'How do you prevent signed-in users from seeing the login page?', answer: 'With a second guard at the login route that returns `true` only if nobody is signed in, and otherwise redirects to the start page. It must be ensured that the session has already been loaded at this point, otherwise the login page flashes up after a reload.' },
    { level: 'intermediate', question: 'What is an open redirect, and how does it concern returnUrl?', answer: 'An attacker sends a link to the real login page with `returnUrl=https://evil.example`. After the login, the application sends the user to a fake page that asks for the password again. The user trusts it because the link looked real. Remedy: accept only paths with exactly one slash at the beginning, or compare with a list of permitted targets. `//host` and `/\\host` must also be refused, since browsers treat them as foreign addresses.' },
    { level: 'advanced', question: 'Where do you store the session state, and how does this affect guards and SSR?', answer: 'Recommended is a refresh token in an `HttpOnly`, `Secure` and `SameSite` cookie and a short-lived access token in memory. Scripts cannot read the cookie. After a reload, the memory is empty, so the application asks the server for a new access token, and the guard waits for the answer. With SSR, the server receives the cookie, but should not write private content into cacheable pages, therefore private routes are usually rendered in the browser. Cookies require protection against CSRF. `localStorage` would be simpler, but readable for any injected script.' },
    { level: 'scenario', question: 'Users who open the application in several tabs remain visibly signed in in the other tabs after logging out. What do you do?', answer: 'Every tab has its own memory. Inform the others on logout, for example with a `BroadcastChannel` or a `storage` event without secret content. On receiving it, each tab ends its local session, clears the data and opens the login. Also handle the case that a tab was asleep: on `visibilitychange`, check the session with the server. Independently of this, the server invalidates the session, so that further requests get 401. Test it with two pages in one browser context in Playwright.' },
    { level: 'production', question: 'After a deployment, support reports an endless loop between login and start page. How do you analyse and fix it?', answer: 'Determine which two rules contradict each other: typically the guard of the start page says "not signed in", and the guard of the login says "signed in". Cause: they use different sources, for example one reads an old value from storage and the other asks the server. Or the cookie is not sent because domain, path or `SameSite` changed with the deployment. Look at the navigation events and the request to `/me`. Immediate measure: roll back. Then let both guards read the same state from one service, treat "unknown" separately, and remove an invalid session completely. Add a limit that shows an error page after several redirects, and a test of the login against the deployed environment.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Complete flow', task: 'Build login, protected area, return and logout with a simulated server.', expected: 'A direct link to a subpage leads back to exactly this page after the login.' },
    { level: 'intermediate', title: 'Safe addresses', task: 'Write tests for `safeReturnUrl` with at least ten inputs, including encoded ones and those with spaces.', expected: 'No foreign address is accepted, and internal ones with query parameters are kept.' },
    { level: 'advanced', title: 'Renewing the session', task: 'Extend the interceptor so that it renews the session once on 401 and repeats the request.', expected: 'Five simultaneous requests trigger only one renewal, and if it fails, there is only one redirect.' },
  ],
  quiz: [
    { question: 'Why must returnUrl be checked?', options: ['Because it can be too long', 'Because it could lead to a foreign page', 'Because of signals', 'For better SEO'], answer: 1, explanation: 'An unchecked redirect helps attackers with fake login pages.' },
    { question: 'What does the application do on 403?', options: ['Redirect to the login', 'Reload', 'Explain that the permission is missing', 'Delete the account'], answer: 2, explanation: 'The user is already signed in, so a new login does not help.' },
    { question: 'What does replaceUrl: true achieve after the login?', options: ['The back button does not lead to the login again', 'The password is deleted', 'The page is reloaded', 'The URL becomes shorter'], answer: 0, explanation: 'The entry of the login page in the history is replaced.' },
  ],
  diagrams: ['angular-routing'],
};
