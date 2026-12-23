import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'http-interceptors',
  title: 'HTTP Interceptors',
  level: 'intermediate',
  minutes: 20,
  summary: 'Central treatment of all requests: the chain of interceptors, cloned requests, and the treatment of responses and errors.',

  definition: [
    'An interceptor is a function between the application and the network. It sees every request of the `HttpClient` and every response.',
    'It can change the request, pass it on, answer it itself, or treat the response and errors.',
  ],
  why: [
    'Tokens, language, error messages and time measurement concern all requests. Without interceptors, this code would be in every service.',
  ],
  internals: [
    'Interceptors form a chain. Requests pass through it in the order of registration, responses in the opposite order.',
    '`next(request)` passes on to the next one and returns the Observable of the response.',
    '`HttpRequest` is immutable. Changes are made with `request.clone({ ... })`.',
    'The Observable sends events. For normal requests, first `HttpSentEvent`, then the `HttpResponse`. Check with `event instanceof HttpResponse`.',
    'If `next` is not called, no request is sent, for example when a value comes from a cache.',
    'They apply only to `HttpClient` and `httpResource`, not to a direct `fetch()` or to images.',
    'An interceptor that uses `HttpClient` itself runs through the chain again. This can result in an endless loop.',
  ],
  syntax: [
    {
      title: 'Shape of an interceptor',
      level: 'beginner',
      language: 'typescript',
      code: `import { ApplicationConfig } from '@angular/core';
import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';

export const languageInterceptor: HttpInterceptorFn = (request, next) =>
  next(request.clone({ setHeaders: { 'Accept-Language': 'en' } }));

export const config: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([languageInterceptor]))],
};`,
    },
  ],
  examples: [
    {
      title: 'The order in the chain',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpInterceptorFn, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, Component, inject } from '@angular/core';
import { of, tap } from 'rxjs';

const logger = (name: string): HttpInterceptorFn => (request, next) => {
  console.log(name, 'request');
  return next(request).pipe(tap((event) => { if (event instanceof HttpResponse) console.log(name, 'response', event.status); }));
};

@Component({ selector: 'app-root', template: \`<button type="button" (click)="load()">Load</button>\` })
export class App {
  private readonly http = inject(HttpClient);
  protected load(): void { this.http.get('/api').subscribe(() => console.log('component')); }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([logger('A'), logger('B')])),
    { provide: HttpBackend, useValue: { handle: () => { console.log('network'); return of(new HttpResponse({ status: 200 })); } } },
  ],
};`,
      output: `[Load]
→ click "Load"
console: A request
console: B request
console: network
console: B response 200
console: A response 200
console: component`,
      runnable: true,
      steps: [
        'The request passes through A and then B, the response first B and then A.',
        'Therefore, the order is important. An interceptor for error messages that is outermost sees the result of all others.',
        'The component does not notice the interceptors.',
      ],
    },
    {
      title: 'Changing requests',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, Component, inject } from '@angular/core';
import { of } from 'rxjs';

/** Adds the address of the API to relative paths. */
export const baseUrlInterceptor: HttpInterceptorFn = (request, next) =>
  /^https?:\\/\\//.test(request.url) ? next(request) : next(request.clone({ url: 'https://api.example.com/v1' + request.url }));

export const requestIdInterceptor: HttpInterceptorFn = (request, next) => {
  const id = 'req-' + String(++counter);
  return next(request.clone({ setHeaders: { 'X-Request-Id': id } }));
};
let counter = 0;

@Component({ selector: 'app-root', template: \`<button type="button" (click)="load()">Load</button>\` })
export class App {
  private readonly http = inject(HttpClient);
  protected load(): void {
    const direct = new HttpRequest('GET', '/orders');
    // @ts-expect-error  Cannot assign to 'url' because it is a read-only property
    const tryToChange = () => (direct.url = '/other');
    console.log(typeof tryToChange, direct.url);

    this.http.get('/orders').subscribe();
    this.http.get('https://other.example.com/logo.json').subscribe();
  }
}

const server = {
  handle: (request: HttpRequest<unknown>) => {
    console.log(request.url, request.headers.get('X-Request-Id'));
    return of(new HttpResponse({ status: 200 }));
  },
};
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([baseUrlInterceptor, requestIdInterceptor])), { provide: HttpBackend, useValue: server }],
};`,
      output: `[Load]
→ click "Load"
console: function /orders
console: https://api.example.com/v1/orders req-1
console: https://other.example.com/logo.json req-2`,
      runnable: true,
      steps: [
        '`clone` creates a copy with changes. The original stays as it was, which is important for repetitions.',
        'Complete addresses are not changed.',
        'The second interceptor also sends its header to the foreign server. For a harmless id this is tolerable, for a token it would be a serious error. The address must then be checked.',
        'With the id, a request can be found again in the logs of the server.',
      ],
    },
    {
      title: 'Cache and time measurement',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import {
  HttpBackend, HttpClient, HttpContext, HttpContextToken, HttpInterceptorFn, HttpResponse, provideHttpClient, withInterceptors,
} from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject } from '@angular/core';
import { delay, finalize, of, tap } from 'rxjs';

/** Each request decides for itself how long its response may be reused. */
export const CACHE_MS = new HttpContextToken<number>(() => 0);

@Service()
export class ResponseCache {
  private readonly entries = new Map<string, { readonly response: HttpResponse<unknown>; readonly until: number }>();
  get(url: string): HttpResponse<unknown> | undefined {
    const entry = this.entries.get(url);
    if (entry && entry.until > Date.now()) return entry.response;
    this.entries.delete(url);
    return undefined;
  }
  set(url: string, response: HttpResponse<unknown>, ms: number): void { this.entries.set(url, { response, until: Date.now() + ms }); }
  clear(): void { this.entries.clear(); }
}

export const timingInterceptor: HttpInterceptorFn = (request, next) => {
  const start = performance.now();
  return next(request).pipe(finalize(() => console.log(request.url, Math.round(performance.now() - start), 'ms')));
};

export const cacheInterceptor: HttpInterceptorFn = (request, next) => {
  const ms = request.context.get(CACHE_MS);
  if (request.method !== 'GET' || ms === 0) return next(request);
  const cache = inject(ResponseCache);
  const hit = cache.get(request.urlWithParams);
  if (hit) return of(hit);                                          // next is not called: no request
  return next(request).pipe(tap((event) => { if (event instanceof HttpResponse) cache.set(request.urlWithParams, event, ms); }));
};

@Component({ selector: 'app-root', template: \`<button type="button" (click)="load()">Load countries</button>\` })
export class App {
  private readonly http = inject(HttpClient);
  protected load(): void {
    this.http.get('/api/countries', { context: new HttpContext().set(CACHE_MS, 1000) }).subscribe();
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([timingInterceptor, cacheInterceptor])),
    { provide: HttpBackend, useValue: { handle: () => of(new HttpResponse({ status: 200, body: ['IN'] })).pipe(delay(200)) } },
  ],
};`,
      output: `[Load countries]
→ click "Load countries"
(no change)
→ wait 200 ms
console: /api/countries 200 ms
→ click "Load countries"
console: /api/countries 0 ms
→ wait 1000 ms
(no change)
→ click "Load countries"
(no change)
→ wait 200 ms
console: /api/countries 200 ms`,
      runnable: true,
      steps: [
        '`HttpContextToken` passes settings to interceptors without sending them to the server.',
        'On the second click, the response comes from the cache, so it takes 0 ms.',
        'After one second, the entry has expired and the network is asked again.',
        'The cache contains data of the user, so `clear()` must be called on logout. Often the `Cache-Control` header of the server is the simpler solution.',
      ],
    },
  ],
  lineByLine: [
    { code: 'next(request)', note: 'Passes on to the next interceptor or to the network.' },
    { code: 'request.clone({ setHeaders })', note: 'Changed copy of the immutable request.' },
    { code: 'event instanceof HttpResponse', note: 'Distinguishes the response from other events.' },
    { code: 'new HttpContextToken<number>(() => 0)', note: 'Setting for interceptors, with a default value.' },
  ],
  realWorld: [
    'Almost every application has interceptors for the token and for errors.',
    'Monitoring tools use an interceptor to measure duration and error rate.',
    'In development, an interceptor can simulate missing endpoints.',
  ],
  mistakes: [
    { mistake: 'Forgetting `return next(request)`.', fix: 'The request never arrives. The compiler reports this because of the return type.' },
    { mistake: 'Sending the token to foreign servers.', fix: 'Check the address before adding.' },
    { mistake: 'Calling `HttpClient` in the interceptor without an exception.', fix: 'Endless loop. Mark or exclude the own request.' },
    { mistake: 'Too much logic in one interceptor.', fix: 'One task per interceptor.' },
  ],
  bestPractices: [
    'Use functional interceptors.',
    'Decide the order deliberately and document it.',
    'Give special requests an `HttpContextToken` instead of checking addresses.',
    'Never log tokens and personal data.',
    'Test each interceptor on its own.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an HTTP interceptor?', answer: 'A function that stands between `HttpClient` and the network. It receives each request, can change it, and passes it on with `next()`. It can also treat the response. Typical tasks are adding the token, logging and central error handling.' },
    { level: 'beginner', question: 'Why must a request be cloned to change it?', answer: '`HttpRequest` is immutable. This way, a repetition can send the original again, and interceptors do not influence each other unexpectedly. `request.clone({ setHeaders: {...} })` returns a changed copy.' },
    { level: 'intermediate', question: 'In which order do several interceptors run?', answer: 'In the order in which they are listed in `withInterceptors`. The first sees the request first. The response comes back in the opposite order, so the first sees it last. Example: if a cache is to save the request completely, it must be before the interceptor that adds the token and the one that repeats.' },
    { level: 'intermediate', question: 'How does a single request tell an interceptor to behave differently?', answer: 'With `HttpContext`. You define an `HttpContextToken` with a default value and pass `context: new HttpContext().set(TOKEN, value)` with the request. The interceptor reads it with `request.context.get(TOKEN)`. This information is not sent to the server. Examples are "no loading indicator" or "cache for five minutes".' },
    { level: 'advanced', question: 'What are the pitfalls of a cache interceptor?', answer: 'The key must contain everything that influences the response: address, parameters, language and user. After changes, entries must become invalid. On logout, the cache must be emptied, otherwise the next user sees foreign data. Simultaneous identical requests are still sent twice if only finished responses are stored. The body is a shared object, which consumers must not change. During SSR, a cache that lives longer than one request would mix users. HTTP caching with `ETag` and `Cache-Control` solves many of these problems without own code.' },
    { level: 'scenario', question: 'After introducing a logging interceptor, e-mail addresses and tokens appear in the logs. What do you do?', answer: 'Switch off the logging immediately or reduce it, and delete or lock the affected logs. Tokens that appeared there are regarded as public and must be made invalid. Then change the interceptor: log only method, path without query parameters, status, duration and request id, as a list of permitted fields, not as a list of forbidden ones. The bodies are not logged. The data protection officer must be informed, depending on the case. A test checks that a request with sensitive content does not leave it in the log.' },
    { level: 'production', question: 'Requests fail only in production with CORS errors since an interceptor adds a header. How do you explain this?', answer: 'Own headers such as `X-Request-Id` make a request "not simple". The browser first sends an `OPTIONS` request and checks whether the server permits the header with `Access-Control-Allow-Headers`. In development, a proxy with the same origin is used, so the problem does not appear. Solution: permit the header on the API server, or let frontend and API run under the same origin. Also check whether the header goes to foreign servers unnecessarily, and limit the interceptor to your own API. In future, test against an environment with the same origins as in production.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Logging', task: 'Write an interceptor that outputs method, path, status and duration.', expected: 'Errors are recorded too, without parameters and content.' },
    { level: 'intermediate', title: 'Loading indicator', task: 'Count the running requests in an interceptor and show a bar. Individual requests can opt out.', expected: 'The bar disappears even after errors and cancellations.' },
    { level: 'advanced', title: 'Cache', task: 'Build a cache that combines simultaneous identical requests and is emptied on logout.', expected: 'Ten simultaneous calls lead to one request.' },
  ],
  quiz: [
    { question: 'How do you change a request in an interceptor?', options: ['request.url = "..."', 'request.clone({...})', 'new HttpClient()', 'next().set()'], answer: 1, explanation: 'The request is immutable.' },
    { question: 'With withInterceptors([A, B]), who sees the response first?', options: ['A', 'B', 'Both at once', 'Neither'], answer: 1, explanation: 'Responses pass through the chain backwards.' },
    { question: 'For which requests do interceptors NOT run?', options: ['http.get', 'httpResource', 'http.post', 'A direct fetch()'], answer: 3, explanation: 'They belong to `HttpClient`.' },
  ],
  diagrams: [],
};
