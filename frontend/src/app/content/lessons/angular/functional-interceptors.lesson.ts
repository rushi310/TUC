import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'functional-interceptors',
  title: 'Functional Interceptors',
  level: 'intermediate',
  minutes: 20,
  summary: 'Interceptors as functions: inject(), options, registration for an area, the change from classes, and tests.',

  definition: [
    'A functional interceptor is a function of the type `HttpInterceptorFn`, registered with `withInterceptors([...])`.',
    'It is the recommended form. The older form is a class with the interface `HttpInterceptor`.',
  ],
  why: [
    'Less code, a visible order in one array, and simple creation with options.',
    'The order of class interceptors depends on the order of providers, which is hard to understand in large applications.',
  ],
  internals: [
    'The function runs in an injection context. `inject()` works directly, but not in later callbacks such as `catchError`.',
    'Every request calls the function again. State belongs in a service.',
    'An interceptor with options is a function that returns an `HttpInterceptorFn`.',
    '`withInterceptorsFromDi()` includes existing class interceptors. They run after the functional ones.',
    'With `provideHttpClient` at a route, an area has its own client. `withRequestsMadeViaParent()` afterwards also uses the interceptors of the outer client.',
    'Without `withRequestsMadeViaParent()`, the outer interceptors do not run for this area.',
  ],
  syntax: [
    {
      title: 'From class to function',
      level: 'beginner',
      language: 'typescript',
      code: `import { HttpEvent, HttpHandler, HttpInterceptor, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { Injectable, Service, inject } from '@angular/core';
import { Observable } from 'rxjs';

@Service() export class Settings { readonly language = 'en'; }

// Formerly: class, registered with { provide: HTTP_INTERCEPTORS, useClass: OldInterceptor, multi: true }
@Injectable()
export class OldInterceptor implements HttpInterceptor {
  private readonly settings = inject(Settings);
  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request.clone({ setHeaders: { 'Accept-Language': this.settings.language } }));
  }
}

// Today: function, registered with withInterceptors([languageInterceptor])
export const languageInterceptor: HttpInterceptorFn = (request, next) =>
  next(request.clone({ setHeaders: { 'Accept-Language': inject(Settings).language } }));`,
    },
  ],
  examples: [
    {
      title: 'inject() in the interceptor',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { of } from 'rxjs';

@Service()
export class Settings { readonly language = signal('en'); }

export const languageInterceptor: HttpInterceptorFn = (request, next) => {
  const language = inject(Settings).language();                  // current value for each request
  return next(request.clone({ setHeaders: { 'Accept-Language': language } }));
};

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="load()">Load</button> <button type="button" (click)="settings.language.set('hi')">Hindi</button>\`,
})
export class App {
  protected readonly settings = inject(Settings);
  private readonly http = inject(HttpClient);
  protected load(): void { this.http.get('/api/texts').subscribe(); }
}

const server = {
  handle: (request: HttpRequest<unknown>) => { console.log('language', request.headers.get('Accept-Language')); return of(new HttpResponse({ status: 200 })); },
};
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([languageInterceptor])), { provide: HttpBackend, useValue: server }],
};`,
      output: `[Load] [Hindi]
→ click "Load"
console: language en
→ click "Hindi"
(no change)
→ click "Load"
console: language hi`,
      runnable: true,
      steps: [
        'The function is called for each request, so it reads the current language.',
        '`inject()` is at the beginning of the function. No constructor is necessary.',
        'The service holds the state, the interceptor only uses it.',
      ],
    },
    {
      title: 'Interceptors with options',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, Component, inject } from '@angular/core';
import { of } from 'rxjs';

interface HeaderOptions { readonly name: string; readonly value: () => string; readonly onlyFor: readonly string[]; }

/** Adds a header, but only for the stated beginnings of the address. */
export function headerInterceptor({ name, value, onlyFor }: HeaderOptions): HttpInterceptorFn {
  return (request, next) =>
    onlyFor.some((prefix) => request.url.startsWith(prefix)) ? next(request.clone({ setHeaders: { [name]: value() } })) : next(request);
}

/** Applies an interceptor only if a condition is met. */
export const when = (condition: (request: HttpRequest<unknown>) => boolean, interceptor: HttpInterceptorFn): HttpInterceptorFn =>
  (request, next) => (condition(request) ? interceptor(request, next) : next(request));

const changesOnly = when(
  (request) => request.method !== 'GET',
  headerInterceptor({ name: 'Idempotency-Key', value: () => 'key-1', onlyFor: ['/api/'] }),
);

@Component({ selector: 'app-root', template: \`<button type="button" (click)="run()">Send three</button>\` })
export class App {
  private readonly http = inject(HttpClient);
  protected run(): void {
    this.http.get('/api/orders').subscribe();
    this.http.post('/api/orders', {}).subscribe();
    this.http.post('https://other.example.com/hook', {}).subscribe();
  }
}

const server = {
  handle: (r: HttpRequest<unknown>) => { console.log(r.method, r.url, '| key:', r.headers.get('Idempotency-Key')); return of(new HttpResponse({ status: 200 })); },
};
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([changesOnly])), { provide: HttpBackend, useValue: server }],
};`,
      output: `[Send three]
→ click "Send three"
console: GET /api/orders | key: null
console: POST /api/orders | key: key-1
console: POST https://other.example.com/hook | key: null`,
      runnable: true,
      steps: [
        '`headerInterceptor` receives options and returns the interceptor.',
        '`when` wraps any interceptor with a condition. Because they are functions, they can be combined.',
        'The foreign server does not receive the header.',
        'The fixed key serves only the example. In reality, a new key is created per operation.',
      ],
    },
    {
      title: 'Own interceptors for one area',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import {
  HttpBackend, HttpClient, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors, withRequestsMadeViaParent,
} from '@angular/common/http';
import { ApplicationConfig, Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';
import { of } from 'rxjs';

const mark = (name: string): HttpInterceptorFn => (request, next) =>
  next(request.clone({ setHeaders: { 'X-Path': [request.headers.get('X-Path'), name].filter(Boolean).join(' > ') } }));

@Component({ selector: 'app-page', template: \`<button type="button" (click)="load()">Load</button>\` })
export class Page {
  private readonly http = inject(HttpClient);
  protected load(): void { this.http.get('/api').subscribe(); }
}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/shop">Shop</a> | <a routerLink="/admin">Admin</a> | <a routerLink="/isolated">Isolated</a></nav> <router-outlet />\`,
})
export class App {}

const server = { handle: (r: HttpRequest<unknown>) => { console.log('passed:', r.headers.get('X-Path')); return of(new HttpResponse({ status: 200 })); } };

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([mark('token')])),
    { provide: HttpBackend, useValue: server },
    provideRouter([
      { path: '', children: [], pathMatch: 'full' },
      { path: 'shop', component: Page },
      { path: 'admin', component: Page, providers: [provideHttpClient(withInterceptors([mark('audit')]), withRequestsMadeViaParent())] },
      { path: 'isolated', component: Page, providers: [provideHttpClient(withInterceptors([mark('own')])), { provide: HttpBackend, useValue: server }] },
    ], withHashLocation()),
  ],
};`,
      output: `Shop | Admin | Isolated
→ click "Shop"
[Load]
→ click "Load"
console: passed: token
→ click "Admin"
(no change)
→ click "Load"
console: passed: audit > token
→ click "Isolated"
(no change)
→ click "Load"
console: passed: own`,
      runnable: true,
      steps: [
        'The administration has an additional interceptor. Then the request passes through those of the outer client.',
        'Without `withRequestsMadeViaParent()`, the token interceptor does not run. This is a frequent cause of unexpected 401 errors in lazy areas.',
        'A service in the root injector always uses the outer client, even if it is called from the area.',
        'Use separate clients only if there is a real reason. A condition in the interceptor is easier to follow.',
      ],
    },
  ],
  lineByLine: [
    { code: 'withInterceptors([a, b])', note: 'Order of the array = order of execution.' },
    { code: 'inject(Settings)', note: 'Allowed at the beginning of the function.' },
    { code: 'withInterceptorsFromDi()', note: 'Includes old class interceptors.' },
    { code: 'withRequestsMadeViaParent()', note: 'Additionally uses the interceptors of the outer client.' },
  ],
  realWorld: [
    'New applications use only functional interceptors.',
    'Libraries deliver functions such as `authInterceptor(options)`.',
    'Existing applications mix both forms during the change.',
  ],
  mistakes: [
    { mistake: 'Calling `inject()` in `catchError`.', fix: 'The context has ended by then. Fetch the service at the beginning.' },
    { mistake: 'Providing `HTTP_INTERCEPTORS` without `withInterceptorsFromDi()`.', fix: 'With `provideHttpClient(...)`, class interceptors are otherwise ignored.' },
    { mistake: 'Keeping state in a module variable.', fix: 'With SSR, several users share it. Use a service.' },
    { mistake: '`provideHttpClient()` again in a lazy area.', fix: 'The outer interceptors do not run. Remove it or add `withRequestsMadeViaParent()`.' },
  ],
  bestPractices: [
    'One file and one test per interceptor.',
    'Create variants with options instead of copies.',
    'Keep all registrations in one place.',
    'Fetch services at the beginning of the function.',
    'Convert class interceptors step by step.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you register a functional interceptor?', answer: 'With `provideHttpClient(withInterceptors([myInterceptor]))` in the application configuration. The order in the array is the order of execution. No provider with `HTTP_INTERCEPTORS` is needed.' },
    { level: 'beginner', question: 'Can you use services in a functional interceptor?', answer: 'Yes, with `inject()`, since the function runs in an injection context. The call must be synchronous at the beginning. In operators such as `catchError` or after an `await`, it fails with NG0203. Fetch the service before and use the variable.' },
    { level: 'intermediate', question: 'Why are functional interceptors recommended over class-based ones?', answer: 'They need less code, and their order is visible in a single array. With classes, it depends on the order of the providers across files. Functions can be created with options and combined. They are also easier to test, since you call them directly with a request and a replacement for `next`.' },
    { level: 'intermediate', question: 'How do you use existing class interceptors together with new ones?', answer: '`provideHttpClient(withInterceptors([newOne]), withInterceptorsFromDi())`. The functional ones run first, then those registered through `HTTP_INTERCEPTORS`. So during the change, check whether the order still fits, for example that the token is added before the logging. At the end, `withInterceptorsFromDi()` is removed.' },
    { level: 'advanced', question: 'How do you test a functional interceptor?', answer: 'Either directly: `TestBed.runInInjectionContext(() => interceptor(request, next))`, where `next` is a function that stores the received request and returns a response. Or in interplay: `provideHttpClient(withInterceptors([interceptor]))` and `provideHttpClientTesting()`, then send a request and examine it with `HttpTestingController`. The second way also checks the registration and the error cases through `flush` with a status. I test the decision logic directly and one case in interplay.' },
    { level: 'scenario', question: 'After converting an area to lazy loading, its requests receive 401. What is the probable cause?', answer: 'The area presumably has its own `provideHttpClient()` in the providers of its routes, perhaps taken over from an old module with `HttpClientModule`. This creates a second client without the token interceptor. Remove the additional provider, since one client for the application is enough, or add `withRequestsMadeViaParent()` if the area needs its own interceptors. Search the project for further calls. A test opens the lazy route and checks the header.' },
    { level: 'production', question: 'An interceptor was measured to slow down every request by 50 ms. How do you proceed?', answer: 'Measure the parts: is synchronous work done, such as encrypting or copying large bodies, or is something waited for, such as a token from an asynchronous store? Asynchronous preparations should run once and be kept, not for each request. Limit the interceptor with a condition to the requests that need it, or let requests opt out with an `HttpContextToken`. Expensive evaluation, such as statistics, can take place after the response or in a pause. Then measure again, and keep the measurement as monitoring, so that a regression is noticed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Language', task: 'Write an interceptor that takes the language from a service, with a test.', expected: 'The test checks two languages.' },
    { level: 'intermediate', title: 'Conversion', task: 'Convert a class interceptor to a function, and compare the order before and after.', expected: 'All existing tests pass unchanged.' },
    { level: 'advanced', title: 'Building blocks', task: 'Write `when`, `headerInterceptor` and `timeoutInterceptor`, and combine them.', expected: 'Each part is tested individually, and the configuration reads like a description.' },
  ],
  quiz: [
    { question: 'Where may inject() be called in an interceptor?', options: ['In catchError', 'At the beginning of the function', 'In subscribe', 'Nowhere'], answer: 1, explanation: 'Later callbacks run outside the injection context.' },
    { question: 'What includes old class interceptors?', options: ['withFetch()', 'withXhr()', 'withInterceptorsFromDi()', 'Nothing'], answer: 2, explanation: 'Without this feature, `HTTP_INTERCEPTORS` is ignored in `provideHttpClient(...)`.' },
    { question: 'What happens with provideHttpClient() at a route without further options?', options: ['The outer interceptors do not run there', 'Everything is doubled', 'An error', 'Requests become faster'], answer: 0, explanation: 'The area gets its own, independent client.' },
  ],
  diagrams: [],
};
