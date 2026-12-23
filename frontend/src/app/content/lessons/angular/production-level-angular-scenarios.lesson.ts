import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'production-level-angular-scenarios',
  title: 'Production-level Angular Scenarios',
  level: 'advanced',
  minutes: 30,
  summary: 'Five typical situations from operation with procedure and solution: slow lists, memory leaks, token renewal, large forms and monitoring errors.',

  definition: [
    'This lesson combines the previous topics in problems as they occur in running applications and in interviews.',
  ],
  why: [
    'In production, it is not about syntax but about a procedure: limit the damage, measure, find the cause, correct, prevent.',
  ],
  internals: [
    'Slow list: measure first. Causes are usually recreating (`track`), too many nodes, calculations in the template, or a single large component.',
    'Memory leak: repeat an action, compare heap snapshots, and follow the retainers to the cause.',
    'Token renewal: several requests fail at the same time with 401. Only one renewal may run, and all others wait for it.',
    'Large forms: divide them, validate per section, save drafts, and only create what is visible.',
    'Errors: a global `ErrorHandler`, `provideBrowserGlobalErrorListeners()`, context such as route and version, but no personal data.',
    'After each incident: a test that would have found it, and a short review without blame.',
  ],
  syntax: [
    {
      title: 'Procedure',
      level: 'beginner',
      language: 'typescript',
      code: `export const incident = [
  '1. Effect: who is affected, since when, how badly?',
  '2. Limit the damage: go back, switch off, inform',
  '3. Reproduce and measure, with the production build',
  '4. Find the cause, not only the symptom',
  '5. Correct it with the smallest change, with a test',
  '6. Prevent it: rule, test, alarm',
] as const;`,
    },
  ],
  examples: [
    {
      title: 'Slow list',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, inject, input, signal } from '@angular/core';

const stats = { rows: 0 };

@Service()
export class Prices {
  /** One signal per entry: a new price concerns only one row. */
  private readonly prices = new Map([1, 2, 3].map((id) => [id, signal(id * 10)]));
  price(id: number): number { return this.prices.get(id)?.() ?? 0; }
  change(id: number, price: number): void { this.prices.get(id)?.set(price); }
}

@Component({ selector: 'app-row', template: \`{{ text() }}\` })
export class Row {
  readonly id = input.required<number>();
  private readonly prices = inject(Prices);
  protected readonly text = computed(() => { stats.rows++; return \`#\${this.id()}: \${this.prices.price(this.id())} €\`; });
}

@Component({
  selector: 'app-root',
  imports: [Row],
  template: \`@for (id of ids; track id) { <p><app-row [id]="id" /></p> } <button type="button" (click)="update()">New price</button>\`,
})
export class App {
  private readonly prices = inject(Prices);
  protected readonly ids = [1, 2, 3];
  protected update(): void {
    const before = stats.rows;
    this.prices.change(2, 25);
    setTimeout(() => console.log('rows calculated:', stats.rows - before), 100);
  }
}`,
      output: `#1: 10 €
#2: 20 €
#3: 30 €
[New price]
→ click "New price"
#2: 25 €
→ wait 100 ms
console: rows calculated: 1`,
      runnable: true,
      steps: [
        'With one signal for the whole array, every price would cause the list and all rows to be checked.',
        'With one signal per entry, only one row is calculated, regardless of how many there are.',
        'With thousands of visible nodes, virtual scrolling or pages are added.',
      ],
    },
    {
      title: 'Renewing the token only once',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpErrorResponse, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { Observable, catchError, delay, finalize, forkJoin, of, shareReplay, switchMap, throwError, timer } from 'rxjs';

// Imitates the server: only the token "t2" is valid, each refresh delivers it
const handle = (req: HttpRequest<unknown>): Observable<HttpResponse<unknown>> => {
  console.log(req.method, req.url, req.headers.get('Authorization') ?? '');
  if (req.url === '/api/auth/refresh') return of(new HttpResponse({ body: { accessToken: 't2' } })).pipe(delay(50));
  return req.headers.get('Authorization') === 'Bearer t2'
    ? of(new HttpResponse({ body: 'data of ' + req.url })).pipe(delay(10))
    : timer(10).pipe(switchMap(() => throwError(() => new HttpErrorResponse({ status: 401, url: req.url }))));
};

@Service()
export class Session {
  private readonly http = inject(HttpClient);
  token: string | null = 't1';                                   // only in memory
  private refreshing?: Observable<{ accessToken: string }>;

  /** All simultaneous callers receive the same running renewal. */
  refresh(): Observable<{ accessToken: string }> {
    return (this.refreshing ??= this.http.post<{ accessToken: string }>('/api/auth/refresh', null, { withCredentials: true }).pipe(
      finalize(() => (this.refreshing = undefined)),
      shareReplay({ bufferSize: 1, refCount: false }),
    ));
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.url.startsWith('/api/auth/')) return next(req);         // never renew the renewal itself
  const session = inject(Session);
  const send = () => next(session.token ? req.clone({ setHeaders: { Authorization: 'Bearer ' + session.token } }) : req);
  return send().pipe(catchError((error: unknown) => {
    if (!(error instanceof HttpErrorResponse) || error.status !== 401) return throwError(() => error);
    return session.refresh().pipe(
      catchError((e: unknown) => { session.token = null; return throwError(() => e); }),          // session over: lead to the login
      switchMap(({ accessToken }) => { session.token = accessToken; return send(); }),            // repeat exactly once
    );
  }));
};

@Component({ selector: 'app-root', template: \`<button type="button" (click)="load()">Load</button> <p>{{ text() }}</p>\` })
export class App {
  private readonly http = inject(HttpClient);
  protected readonly text = signal('-');
  protected load(): void {
    forkJoin([this.http.get<string>('/api/a'), this.http.get<string>('/api/b')]).subscribe((all) => this.text.set(all.join(', ')));
  }
}

export const appConfig: ApplicationConfig = { providers: [provideHttpClient(withInterceptors([authInterceptor])), { provide: HttpBackend, useValue: { handle } }] };`,
      output: `[Load]
-
→ click "Load"
console: GET /api/a Bearer t1
console: GET /api/b Bearer t1
console: POST /api/auth/refresh
→ wait 100 ms
console: GET /api/a Bearer t2
console: GET /api/b Bearer t2
data of /api/a, data of /api/b`,
      runnable: true,
      steps: [
        'Both requests fail, but only one renewal is sent. Both are then repeated.',
        'With rotating refresh tokens, two parallel renewals would be dangerous: the second uses a token that has already been used, and the server ends the session as a precaution.',
        'The refresh token is in an `HttpOnly` cookie. The code never sees it.',
        'Several tabs additionally need coordination, for example with the Web Locks API.',
      ],
    },
    {
      title: 'Monitoring errors sensibly',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpErrorResponse } from '@angular/common/http';
import { ApplicationConfig, Component, ErrorHandler, InjectionToken, Service, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { Router, provideRouter, withHashLocation } from '@angular/router';

export interface Report { readonly message: string; readonly kind: string; readonly route: string; readonly version: string; readonly count: number; }
export const SEND = new InjectionToken<(report: Report) => void>('SEND', { factory: () => (r) => console.log('report', r.kind, '|', r.message, '|', r.route, '|', r.version, '| x' + r.count) });

/** Removes what could identify persons. */
export const redact = (text: string): string => text
  .replace(/[\\w.+-]+@[\\w-]+\\.[\\w.]+/g, '<email>')
  .replace(/Bearer\\s+\\S+/g, 'Bearer <token>')
  .replace(/\\b\\d{5,}\\b/g, '<number>');

@Service()
export class ErrorReporter implements ErrorHandler {
  private readonly send = inject(SEND);
  private readonly router = inject(Router);
  private readonly open = new Map<string, number>();

  handleError(error: unknown): void {
    const { kind, message } = this.describe(error);
    if (kind === 'expected') return;
    const key = kind + message;
    const count = (this.open.get(key) ?? 0) + 1;
    this.open.set(key, count);
    if (count > 1) return;                                                 // combine equal errors for one second
    setTimeout(() => {
      this.send({ kind, message, route: this.router.url.split('?')[0], version: '1.4.2', count: this.open.get(key) ?? 1 });
      this.open.delete(key);
    }, 1000);
  }

  private describe(error: unknown): { kind: string; message: string } {
    if (error instanceof HttpErrorResponse) return { kind: error.status === 401 || error.status === 0 ? 'expected' : 'http', message: \`\${error.status} \${redact(error.url ?? '')}\` };
    if (error instanceof Error) return { kind: /dynamically imported module/.test(error.message) ? 'chunk' : error.name, message: redact(error.message) };
    return { kind: 'unknown', message: redact(String(error)) };
  }
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="many()">Many errors</button> <button type="button" (click)="http()">Http</button>\` })
export class App {
  private readonly errors = inject(ErrorHandler);
  protected many(): void { for (let i = 0; i < 50; i++) this.errors.handleError(new TypeError('cannot read x of asha@example.com, customer 1234567')); }
  protected http(): void {
    this.errors.handleError(new HttpErrorResponse({ status: 401, url: '/api/orders' }));
    this.errors.handleError(new HttpErrorResponse({ status: 500, url: '/api/customers/9876543' }));
  }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: '**', children: [] }], withHashLocation()), provideBrowserGlobalErrorListeners(), { provide: ErrorHandler, useExisting: ErrorReporter }],
};`,
      output: `[Many errors] [Http]
→ click "Many errors"
(no change)
→ wait 1000 ms
console: report TypeError | cannot read x of <email>, customer <number> | / | 1.4.2 | x50
→ click "Http"
(no change)
→ wait 1000 ms
console: report http | 500 /api/customers/<number> | / | 1.4.2 | x1`,
      runnable: true,
      steps: [
        '50 equal errors become one report with a number. Otherwise a loop could overload the monitoring.',
        'Expected cases such as 401 or a missing connection are not reported here. Observe them separately as a rate.',
        'Personal data is removed before sending. The address is sent without query parameters.',
        'The version makes it possible to assign errors to a release, and source maps in the monitoring service show the place in the source code.',
        '"chunk" errors after a deployment are recognised separately: their remedy is reloading.',
      ],
    },
  ],
  lineByLine: [
    { code: 'one signal per entry', note: 'Update only affects one row.' },
    { code: 'this.refreshing ??= ...', note: 'One running renewal for all.' },
    { code: 'redact(text)', note: 'Removes personal data before sending.' },
    { code: 'count', note: 'Combines equal errors.' },
  ],
  realWorld: [
    'Trading and dashboard applications with live data.',
    'All applications with short-lived access tokens.',
    'On-call service for applications in operation.',
  ],
  mistakes: [
    { mistake: 'Correcting directly in production without understanding.', fix: 'First go back, then analyse.' },
    { mistake: 'Renewing the token for each 401 individually.', fix: 'Sessions are ended. Share one renewal.' },
    { mistake: 'Reporting every error unfiltered.', fix: 'Flood of messages and personal data. Combine and redact.' },
    { mistake: 'Creating a form with 300 fields at once.', fix: 'Divide it into sections.' },
  ],
  bestPractices: [
    'Define target values and alarms before something happens.',
    'Roll out gradually and have a way back.',
    'Write down for each incident what helped.',
    'Practise the going back.',
    'Record the cause as a test.',
  ],
  interview: [
    { level: 'beginner', question: 'A list is slow. What do you check first?', answer: 'I measure with the performance recording and Angular DevTools. Then I look at whether `track` uses a stable id, whether expensive methods are called in the template, and how many elements are in the DOM. Depending on the result, `computed`, dividing into row components, pages or virtual scrolling help.' },
    { level: 'beginner', question: 'How do you recognise that an application loses memory?', answer: 'The memory rises with repeated use and does not fall again after a garbage collection. I repeat an action several times, compare heap snapshots, and look for classes whose number grows. Frequent causes are subscriptions without an end, timers and listeners on `window`.' },
    { level: 'intermediate', question: 'Why must only one token renewal run at a time?', answer: 'If an access token expires, several requests often fail together. If each renewed it, there would be superfluous requests, and with rotating refresh tokens, the second would use one that has already been replaced. The server regards this as theft and ends the session. Therefore the first creates a shared process for which the others wait.' },
    { level: 'intermediate', question: 'How do you build a form with 200 fields so that it remains fast and usable?', answer: 'Divide it into sections, each as its own component with its own partial form, displayed as steps or opened on demand. Validate when leaving a field or section, and debounce expensive checks. Create long lists only on demand. Save drafts automatically, locally or on the server, with a version. Display an overview of errors with links to the sections. For accessibility, move the focus to the heading when changing steps.' },
    { level: 'advanced', question: 'Which information belongs in an error report from the browser, and which does not?', answer: 'It should contain: type and message, call stack with source maps, version of the application, route without parameters, browser, the last technical steps, a request id that can be found in the server logs, and the frequency. It must not contain: passwords, tokens, contents of forms, names, e-mail addresses or complete answers. A pseudonymous session id is sufficient for grouping. Filter in the browser before sending and again in the service. Consider the legal basis and retention period. Expected errors are observed as rates and not as individual reports. Alarms react to changes compared with the previous release, not to every error.' },
    { level: 'scenario', question: 'Users report that they are signed out several times a day, mostly when they have several tabs open. Where do you look?', answer: 'At the renewal across tabs: each tab has its own memory and renews independently. With rotating refresh tokens, two tabs use the same one almost simultaneously, the second is regarded as reuse, and the server ends the whole session. Confirm this with the server logs: two renewals with the same token within a short time. Solutions: coordinate between the tabs with `navigator.locks.request("refresh", ...)`, and inform the others about the new token with `BroadcastChannel`. On the server, a short tolerance of a few seconds in which the old token still delivers the same result. Also check cookie settings and clock differences. Test with two browser windows and an expiring token.' },
    { level: 'production', question: 'On Monday at 9 a.m., the error rate rises from 0.2 to 8 percent. You are on duty. Describe the first hour.', answer: 'Look at what is affected: which errors, pages, versions, browsers, regions, and since when. Compare with the last changes: a release, a feature switch, a change in the backend, or a third-party script. If a release on Friday only reaches many users on Monday, going back is the fastest measure. At the same time, announce the incident, name one person responsible, and inform support with a text for customers. If it is the backend, pass it on and activate a reduced mode with a clear message. Only when the effect is limited do I analyse it, with the request ids and source maps. I note times and steps. After the correction, I watch the rate for at least an hour. Within a few days, a review follows with concrete measures, such as a gradual release with an automatic stop.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Making a list faster', task: 'Build a list with 2000 entries and live prices, measure it, and improve it in three steps.', expected: 'Every step is proven with a measurement.' },
    { level: 'intermediate', title: 'Session across tabs', task: 'Extend the token renewal by coordination between two tabs.', expected: 'With simultaneous expiry, exactly one renewal is sent.' },
    { level: 'advanced', title: 'Practising an incident', task: 'Let a colleague build an error into a test application, and find it only with monitoring, logs and measurements.', expected: 'You write a one-page report with cause, effect and measures.' },
  ],
  quiz: [
    { question: 'What do you do first in a serious incident after a release?', options: ['Search for the error live', 'Limit the damage, for example by going back', 'Write a new feature', 'Wait'], answer: 1, explanation: 'Analysis follows when users are no longer affected.' },
    { question: 'What happens with two parallel renewals and rotating tokens?', options: ['Nothing', 'Both are faster', 'The server may end the session', 'The password is changed'], answer: 2, explanation: 'The second use looks like theft.' },
    { question: 'What must be removed from error reports?', options: ['The version', 'The route', 'Personal data and tokens', 'The type of error'], answer: 2, explanation: 'They do not belong in the monitoring.' },
  ],
  diagrams: [],
};
