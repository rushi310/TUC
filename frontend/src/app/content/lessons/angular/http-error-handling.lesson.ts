import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'http-error-handling',
  title: 'HTTP Error Handling',
  level: 'intermediate',
  minutes: 25,
  summary: 'Recognising and treating errors of requests: HttpErrorResponse, the right place for catchError, understandable messages, and central handling.',

  definition: [
    'If a request fails, the Observable sends an error of the type `HttpErrorResponse`.',
    'There are two groups: the server has answered with an error (status 4xx or 5xx), or no answer arrived (status 0).',
  ],
  why: [
    'Networks fail, sessions expire, servers are overloaded. An application that does not handle this shows empty pages or stops reacting.',
  ],
  internals: [
    '`status` is the code, `error` the body of the response, `url` the address. With status 0, `error` contains the technical cause.',
    'After an error, the Observable is finished. No further values arrive.',
    '`catchError` receives the error and returns a replacement Observable, or throws again with `throwError`.',
    'The position decides: in an inner Observable, for example within `switchMap`, the outer stream survives. Outside, it ends.',
    'Status 0 occurs with no network, blocked CORS, a refused certificate or a cancelled connection. The browser does not reveal the exact cause.',
    'Uncaught errors end up in the `ErrorHandler`. An own `ErrorHandler` can report them.',
    'The message for users comes from your application and not from the server.',
  ],
  syntax: [
    {
      title: 'Treating an error',
      level: 'beginner',
      language: 'typescript',
      code: `import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, catchError, of, throwError } from 'rxjs';

@Service()
export class ProfileApi {
  private readonly http = inject(HttpClient);

  /** 404 is an expected case here, everything else is not. */
  find(id: string): Observable<{ name: string } | null> {
    return this.http.get<{ name: string }>('/api/profiles/' + encodeURIComponent(id)).pipe(
      catchError((error: HttpErrorResponse) => (error.status === 404 ? of(null) : throwError(() => error))),
    );
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Which error is it?',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { ApplicationConfig, Component, inject, signal } from '@angular/core';
import { throwError } from 'rxjs';

export function describe(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Something went wrong. Please try again.';
  switch (error.status) {
    case 0: return 'No connection. Please check your network.';
    case 401: return 'Please sign in again.';
    case 403: return 'You have no permission for this.';
    case 404: return 'This entry no longer exists.';
    case 429: return 'Too many requests. Please wait a moment.';
    default: return error.status >= 500 ? 'The service is not available at the moment.' : 'The request could not be processed.';
  }
}

@Component({
  selector: 'app-root',
  template: \`
    @for (status of [0, 404, 503]; track status) { <button type="button" (click)="load(status)">Status {{ status }}</button> }
    <p role="alert">{{ message() }}</p>
  \`,
})
export class App {
  private readonly http = inject(HttpClient);
  protected readonly message = signal('');
  protected load(status: number): void {
    this.http.get('/api/' + status).subscribe({ error: (error: unknown) => this.message.set(describe(error)) });
  }
}

const server = { handle: (r: HttpRequest<unknown>) => throwError(() => new HttpErrorResponse({ status: Number(r.url.split('/').at(-1)), url: r.url })) };
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Status 0] [Status 404] [Status 503]
→ click "Status 0"
No connection. Please check your network.
→ click "Status 404"
This entry no longer exists.
→ click "Status 503"
The service is not available at the moment.`,
      runnable: true,
      steps: [
        '`describe` translates status codes into sentences that help the user.',
        '`error.message` of Angular contains address and code. This is for developers and not for users.',
        '`role="alert"` announces the message to screen readers.',
      ],
    },
    {
      title: 'The right place for catchError',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap, throwError } from 'rxjs';

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="ids.next('1')">Good</button>
    <button type="button" (click)="ids.next('bad')">Bad</button>
  \`,
})
export class App {
  protected readonly ids = new Subject<string>();
  private readonly http = inject(HttpClient);

  constructor() {
    const load = (id: string) => this.http.get<string>('/api/' + id);

    // Outside: the first error ends the stream, and later clicks have no effect
    this.ids.pipe(switchMap(load), catchError(() => of('replacement')), takeUntilDestroyed())
      .subscribe({ next: (v) => console.log('outside:', v), complete: () => console.log('outside: finished') });

    // Inside: only this one request ends
    this.ids.pipe(switchMap((id) => load(id).pipe(catchError(() => of('replacement')))), takeUntilDestroyed())
      .subscribe((v) => console.log('inside:', v));
  }
}

const server = {
  handle: (r: HttpRequest<unknown>) => r.url.endsWith('bad') ? throwError(() => new HttpErrorResponse({ status: 500 })) : of(new HttpResponse({ body: 'value' })),
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Good] [Bad]
→ click "Good"
console: outside: value
console: inside: value
→ click "Bad"
console: outside: replacement
console: outside: finished
console: inside: replacement
→ click "Good"
console: inside: value`,
      runnable: true,
      steps: [
        'With `catchError` outside, the replacement Observable takes the place of the whole stream. After that, it is complete.',
        'With `catchError` inside, the stream of clicks stays alive.',
        'This error is hard to find in practice: "The search works until an error occurs once. After that nothing happens."',
      ],
    },
    {
      title: 'Central and local handling together',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import {
  HttpBackend, HttpClient, HttpContext, HttpContextToken, HttpErrorResponse, HttpInterceptorFn, HttpRequest, provideHttpClient, withInterceptors,
} from '@angular/common/http';
import { ApplicationConfig, Component, ErrorHandler, Service, inject, signal } from '@angular/core';
import { catchError, throwError } from 'rxjs';

/** The caller shows the error itself, so the central message is not displayed. */
export const HANDLED_LOCALLY = new HttpContextToken<readonly number[]>(() => []);

@Service() export class Toasts { readonly text = signal(''); show(text: string): void { this.text.set(text); } }

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const toasts = inject(Toasts);
  const errorHandler = inject(ErrorHandler);
  return next(request).pipe(catchError((error: unknown) => {
    const status = error instanceof HttpErrorResponse ? error.status : -1;
    if (status === -1 || status >= 500) errorHandler.handleError(error);      // for monitoring
    if (!request.context.get(HANDLED_LOCALLY).includes(status)) toasts.show('Request failed (' + status + ')');
    return throwError(() => error);                                          // the caller still learns of it
  }));
};

@Service({ autoProvided: false })
export class ReportingErrorHandler implements ErrorHandler {
  handleError(error: unknown): void {
    console.log('report:', error instanceof HttpErrorResponse ? error.status + ' ' + error.url : String(error));
  }
}

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="load('500')">Overview</button> <button type="button" (click)="saveName()">Save name</button>
    <p>Message: {{ toasts.text() }}</p><p>Field: {{ fieldError() }}</p>
  \`,
})
export class App {
  protected readonly toasts = inject(Toasts);
  protected readonly fieldError = signal('');
  private readonly http = inject(HttpClient);

  protected load(id: string): void { this.http.get('/api/' + id).subscribe({ error: () => undefined }); }
  protected saveName(): void {
    this.http.post('/api/409', {}, { context: new HttpContext().set(HANDLED_LOCALLY, [409]) })
      .subscribe({ error: (e: HttpErrorResponse) => { if (e.status === 409) this.fieldError.set('This name is taken'); } });
  }
}

const server = { handle: (r: HttpRequest<unknown>) => throwError(() => new HttpErrorResponse({ status: Number(r.url.split('/').at(-1)), url: r.url })) };
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([errorInterceptor])),
    { provide: ErrorHandler, useClass: ReportingErrorHandler },
    { provide: HttpBackend, useValue: server },
  ],
};`,
      output: `[Overview] [Save name]
Message:
Field:
→ click "Save name"
Field: This name is taken
→ click "Overview"
console: report: 500 /api/500
Message: Request failed (500)`,
      runnable: true,
      steps: [
        'The interceptor is the safety net: every error leads to a message, even if a component forgets it.',
        'A request that handles 409 itself says so through the context. Then no double message appears.',
        'Only unexpected errors are reported. 404 and 409 are part of normal operation.',
        'The error is thrown again, so that the component can end its loading state.',
      ],
    },
  ],
  lineByLine: [
    { code: 'error.status === 0', note: 'No answer: network, CORS or certificate.' },
    { code: 'catchError(() => of(null))', note: 'Replaces the error by a value.' },
    { code: 'throwError(() => error)', note: 'Passes the error on.' },
    { code: '{ provide: ErrorHandler, useClass: ... }', note: 'Place for all uncaught errors.' },
  ],
  realWorld: [
    'Shops show a saved state when the recommendation service fails, and not an error page.',
    'Applications in the field display "offline" and keep the input.',
    'Monitoring services collect errors with release version and request id.',
  ],
  mistakes: [
    { mistake: '`catchError(() => EMPTY)` everywhere.', fix: 'Errors disappear silently. Show or report them.' },
    { mistake: 'Displaying `error.message` to the user.', fix: 'It contains technical details. Translate it.' },
    { mistake: '`catchError` outside of `switchMap`.', fix: 'The stream ends. Put it inside.' },
    { mistake: 'Forgetting to end the loading state on an error.', fix: 'Use `finalize` or a resource.' },
  ],
  bestPractices: [
    'Distinguish expected and unexpected errors.',
    'Offer a next step: try again, sign in, go back.',
    'Show errors in the part that is affected, and let the rest keep working.',
    'Send a request id and show it for support.',
    'Test each important page with 500 and without a network.',
  ],
  interview: [
    { level: 'beginner', question: 'What information does HttpErrorResponse contain?', answer: '`status` with the HTTP code, `statusText`, `url`, the headers and `error` with the body of the response. If there was no answer at all, `status` is 0 and `error` contains the technical cause. `message` is a text for developers.' },
    { level: 'beginner', question: 'What does catchError do for a failed HTTP request?', answer: 'It catches an error in the stream and continues with another Observable. This can be a replacement value with `of(...)`, an empty result or a renewed error with `throwError`. Without it, the error ends up in the error callback of `subscribe` or, if this is missing, in the global error handling.' },
    { level: 'intermediate', question: 'What does status 0 mean, and why can you not tell the user the exact cause?', answer: 'The browser received no usable answer. Possible are a missing network, a server that is not reachable, a CORS block, a certificate error or a browser extension that blocked the request. For security reasons, the browser does not tell the script the reason. It is shown only in the developer tools. The message should therefore be general and offer a repetition.' },
    { level: 'intermediate', question: 'Why must catchError be placed inside switchMap for a search?', answer: 'An error ends the stream in which it occurs. If `catchError` is outside, the replacement continues the whole stream, and afterwards it is complete, so that further inputs have no effect. Inside, it concerns only the one request, and the stream of inputs remains.' },
    { level: 'advanced', question: 'How do you divide error handling between interceptor, service and component?', answer: 'The interceptor deals with what applies everywhere: session expiry, reporting of unexpected errors and a general message as a safety net. The service translates technical errors into the language of the application, for example 404 into `null` or 409 into "name taken". The component decides about the display: at the field, in the area or as a page. Each level passes on what it does not handle. With an `HttpContextToken`, the request announces which errors it handles itself, to avoid double messages. Uncaught errors end up in the `ErrorHandler`.' },
    { level: 'scenario', question: 'The start page loads five services. If one fails, the whole page shows an error. How do you improve this?', answer: 'Presumably `forkJoin` is used, which fails as soon as one of them fails. Treat each part separately: either an own `httpResource` per area with its own loading and error state, or `catchError` for each inner request with a replacement value. Unimportant parts such as recommendations can be left out, and important ones get a message with "Try again". Set time limits, so that a slow service does not hold up the page. Use saved data with a note of its age. Test the failure of each individual service.' },
    { level: 'production', question: 'The monitoring reports 10,000 errors with status 0 per day. How do you deal with that?', answer: 'Status 0 includes harmless cases: a closed tab, leaving the page during a request, a changing mobile network. First divide by browser, version, address, region and time. A jump after a deployment points to CORS, a certificate or a wrong address. A single address points to an ad blocker that blocks names such as "analytics" or "ads". Do not report requests that were cancelled by the page being left. Define an alarm on the proportion and not on the number, and compare with the server logs, since requests that never arrive are missing there.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Understandable messages', task: 'Write `describe` for all codes your application can receive, with tests.', expected: 'No message contains a status code or an address.' },
    { level: 'intermediate', title: 'Resilient page', task: 'Build a page with three independent areas, one of which always fails.', expected: 'The other two work, and the faulty one can be repeated.' },
    { level: 'advanced', title: 'Central handling', task: 'Build an interceptor with a message, reporting and local exceptions.', expected: 'No error is displayed twice, and none disappears.' },
  ],
  quiz: [
    { question: 'Which status does an error without any answer have?', options: ['404', '500', '0', '-1'], answer: 2, explanation: 'For example without a network or with blocked CORS.' },
    { question: 'Where does catchError belong in a search with switchMap?', options: ['In the inner Observable', 'After subscribe', 'At the very end', 'In the template'], answer: 0, explanation: 'Otherwise the first error ends the entire search.' },
    { question: 'Which errors belong in the monitoring?', options: ['All 404', 'Unexpected ones such as 5xx and exceptions', 'Only 401', 'None'], answer: 1, explanation: 'Expected cases are part of normal operation and would hide the important ones.' },
  ],
  diagrams: [],
};
