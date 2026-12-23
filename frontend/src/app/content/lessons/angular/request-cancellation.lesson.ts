import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'request-cancellation',
  title: 'Request Cancellation',
  level: 'intermediate',
  minutes: 20,
  summary: 'Cancelling requests whose result nobody needs any more: unsubscribing, switchMap, AbortSignal with resource, and what remains on the server.',

  definition: [
    'Cancelling means that the browser ends a running request and discards the answer.',
    'With `HttpClient`, unsubscribing cancels. With `fetch`, an `AbortSignal` does.',
  ],
  why: [
    'In a fast search, several requests run at once. If an old answer arrives last, it overwrites the right one. This is called a race condition.',
    'Unnecessary requests occupy connections and consume data volume.',
  ],
  internals: [
    'Unsubscribing from a running `HttpClient` Observable calls `abort()` internally.',
    '`switchMap` unsubscribes from the previous inner Observable as soon as a new value arrives.',
    '`takeUntilDestroyed()` unsubscribes when the component is destroyed. The async pipe does the same.',
    '`httpResource` and `resource` cancel automatically when their parameters change or the component is destroyed. In the `loader`, `abortSignal` is available.',
    '`firstValueFrom()` cannot be cancelled without further measures. Combine it with `takeUntil`.',
    'After cancelling, neither `next` nor `error` is called, only `finalize`.',
    'The server usually does not notice, or continues working. A cancelled POST may have been carried out.',
  ],
  syntax: [
    {
      title: 'Ways to cancel',
      level: 'beginner',
      language: 'typescript',
      code: `import { HttpClient } from '@angular/common/http';
import { Component, inject, resource, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';

@Component({ selector: 'app-demo', template: \`\` })
export class Demo {
  private readonly http = inject(HttpClient);
  readonly term = signal('');

  readonly results$ = toObservable(this.term).pipe(switchMap((q) => this.http.get('/api/search', { params: { q } })), takeUntilDestroyed());

  readonly results = resource({
    params: () => this.term(),
    loader: async ({ params, abortSignal }) => (await fetch('/api/search?q=' + encodeURIComponent(params), { signal: abortSignal })).json() as Promise<unknown>,
  });

  private readonly subscription = this.http.get('/api/big').subscribe();
  cancel(): void { this.subscription.unsubscribe(); }
}`,
    },
  ],
  examples: [
    {
      title: 'Cancelling with a button',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, inject, signal } from '@angular/core';
import { Observable, Subscription, finalize } from 'rxjs';

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="start()">Export</button> <button type="button" (click)="cancel()">Cancel</button>
    <p role="status">{{ state() }}</p>
  \`,
})
export class App {
  private readonly http = inject(HttpClient);
  private running?: Subscription;
  protected readonly state = signal('ready');

  protected start(): void {
    this.state.set('running');
    this.running = this.http.get<string>('/api/export').pipe(finalize(() => console.log('finalize')))
      .subscribe((file) => this.state.set('finished: ' + file));
  }
  protected cancel(): void {
    if (this.running?.closed !== false) return;                  // nothing is running
    this.running.unsubscribe();
    this.state.set('cancelled');
  }
}

/** Reports when the connection is cancelled. */
const server = {
  handle: () => new Observable<HttpResponse<string>>((observer) => {
    let done = false;
    const id = setTimeout(() => { done = true; observer.next(new HttpResponse({ body: 'report.pdf' })); observer.complete(); }, 300);
    return () => { clearTimeout(id); if (!done) console.log('connection closed'); };
  }),
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Export] [Cancel]
ready
→ click "Export"
running
→ click "Cancel"
console: connection closed
console: finalize
cancelled
→ click "Export"
running
→ wait 300 ms
console: finalize
finished: report.pdf`,
      runnable: true,
      steps: [
        '`unsubscribe()` ends the connection. No error is triggered.',
        '`finalize` runs in all cases: success, error and cancellation. It is right for ending a loading state.',
        '`closed` states whether the subscription has already ended.',
      ],
    },
    {
      title: 'A race, and its solution',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, delay, mergeMap, of, switchMap } from 'rxjs';

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="type()">Type "a", then "ab"</button>
    <p>Without cancelling: {{ wrong() }}</p><p>With switchMap: {{ right() }}</p>
  \`,
})
export class App {
  private readonly http = inject(HttpClient);
  private readonly terms = new Subject<string>();
  protected readonly wrong = signal('-');
  protected readonly right = signal('-');

  constructor() {
    const search = (q: string) => this.http.get<string>('/api/search', { params: { q } });
    this.terms.pipe(mergeMap(search), takeUntilDestroyed()).subscribe((r) => this.wrong.set(r));
    this.terms.pipe(switchMap(search), takeUntilDestroyed()).subscribe((r) => this.right.set(r));
  }
  protected type(): void { this.terms.next('a'); this.terms.next('ab'); }
}

/** The shorter term has more results and therefore takes longer. */
const server = {
  handle: (r: HttpRequest<unknown>) => {
    const q = r.params.get('q') ?? '';
    return of(new HttpResponse({ body: 'results for ' + q })).pipe(delay(q.length === 1 ? 300 : 100));
  },
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Type "a", then "ab"]
Without cancelling: -
With switchMap: -
→ click "Type "a", then "ab""
(no change)
→ wait 100 ms
Without cancelling: results for ab
With switchMap: results for ab
→ wait 200 ms
Without cancelling: results for a`,
      runnable: true,
      steps: [
        'Both requests run. The answer for "ab" arrives first, the one for "a" 200 ms later.',
        'With `mergeMap`, the old answer overwrites the new one. The display no longer matches the input.',
        'With `switchMap`, the first request is cancelled at the second input.',
        'This error appears only with certain answer times and is therefore hardly noticed during development.',
      ],
    },
    {
      title: 'AbortSignal in a resource, and a time limit',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, resource, signal } from '@angular/core';

/** Works like fetch: ends with an error as soon as the signal is triggered. */
function slowJob(name: string, ms: number, signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    const id = setTimeout(() => resolve(name + ' finished'), ms);
    signal.addEventListener('abort', () => {
      clearTimeout(id);
      console.log(name, 'cancelled');
      reject(new DOMException('Aborted', 'AbortError'));
    }, { once: true });
  });
}

function withTimeLimit(outer: AbortSignal, ms: number): { signal: AbortSignal; done: () => void } {
  const own = new AbortController();
  const id = setTimeout(() => own.abort(), ms);
  outer.addEventListener('abort', () => own.abort(), { once: true });
  return { signal: own.signal, done: () => clearTimeout(id) };
}

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="job.set({ name: 'small', ms: 100 })">Small</button>
    <button type="button" (click)="job.set({ name: 'large', ms: 900 })">Large</button>
    <p>{{ result.isLoading() ? 'working' : result.hasValue() ? result.value() : result.error() ? 'took too long' : 'idle' }}</p>
  \`,
})
export class App {
  protected readonly job = signal<{ name: string; ms: number } | undefined>(undefined);
  protected readonly result = resource({
    params: () => this.job(),
    loader: async ({ params, abortSignal }) => {
      const limit = withTimeLimit(abortSignal, 500);               // whichever comes first
      try { return await slowJob(params.name, params.ms, limit.signal); } finally { limit.done(); }
    },
  });
}`,
      output: `[Small] [Large]
idle
→ click "Large"
working
→ click "Small"
console: large cancelled
→ wait 100 ms
small finished
→ click "Large"
working
→ wait 500 ms
console: large cancelled
took too long`,
      runnable: true,
      steps: [
        'When the parameters change, the resource triggers `abortSignal`. The old job ends, and its result is ignored.',
        'The time limit is a second reason for cancelling. Both are combined in one signal.',
        'In modern browsers, `AbortSignal.any([abortSignal, AbortSignal.timeout(500)])` does the same in one line.',
        'With `HttpClient`, the option `timeout` is simpler.',
      ],
    },
  ],
  lineByLine: [
    { code: 'subscription.unsubscribe()', note: 'Ends the request.' },
    { code: 'switchMap(search)', note: 'Cancels the previous request with each new value.' },
    { code: 'finalize(() => ...)', note: 'Also runs on cancellation.' },
    { code: 'loader: ({ params, abortSignal }) => ...', note: 'The signal is triggered when the result is no longer needed.' },
  ],
  realWorld: [
    'Search suggestions cancel with each letter.',
    'When leaving a page, its running requests are ended.',
    'Exports and uploads offer a button "Cancel".',
  ],
  mistakes: [
    { mistake: 'Believing that a cancelled POST did not take place.', fix: 'The server may have processed it. Load the state again.' },
    { mistake: '`mergeMap` for a search.', fix: 'Old answers can overwrite new ones. Use `switchMap`.' },
    { mistake: '`switchMap` for saving.', fix: 'A fast second click cancels the first saving process. Use `concatMap` or `exhaustMap`.' },
    { mistake: 'Treating an `AbortError` as an error.', fix: 'Cancelling is intended. Do not display or report it.' },
  ],
  bestPractices: [
    'Cancel reading requests as soon as nobody needs the result.',
    'Do not cancel writing requests, or check the state afterwards.',
    'Use `httpResource`, which cancels on its own.',
    'Pass `abortSignal` on to every `fetch`.',
    'Set time limits.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you cancel a running request with HttpClient?', answer: 'By unsubscribing: `subscription.unsubscribe()`. Operators do this automatically, for example `switchMap` with a new value or `takeUntilDestroyed()` when the component is destroyed. The browser then closes the connection.' },
    { level: 'beginner', question: 'What is a race condition in a search, and how do you avoid it?', answer: 'Two requests run at the same time, and the answer of the older one arrives last and overwrites the newer result. `switchMap` avoids this because it cancels the older request. `httpResource` behaves in the same way. Without RxJS, you can number the requests and ignore outdated answers.' },
    { level: 'intermediate', question: 'What is the AbortSignal in the loader of a resource used for?', answer: 'Angular triggers it as soon as the result is no longer needed, for example because the parameters have changed or the component has been destroyed. If you pass it to `fetch`, the browser ends the request. Without passing it on, the result is ignored, but the request continues and consumes resources.' },
    { level: 'intermediate', question: 'Which callbacks run when you unsubscribe?', answer: 'Neither `next` nor `error` nor `complete`. Only the cleanup functions and `finalize` run. A loading indicator that is ended in `complete` or `error` would therefore remain visible. It belongs in `finalize`.' },
    { level: 'advanced', question: 'What happens on the server if the client cancels?', answer: 'The connection is closed. Whether the server notices depends on the technology. Node provides an event on the request, Java usually notices it only when writing the response. Database queries generally continue. A writing operation may therefore be complete, although the client never received an answer. For expensive reading operations, it is worthwhile to react to the closed connection and cancel the query. For writing ones, use transactions and idempotency keys, and let the client ask about the state.' },
    { level: 'scenario', question: 'When users save quickly twice in a row, sometimes the first change is missing. The code uses switchMap. Explain and correct it.', answer: '`switchMap` cancels the first request when the second arrives. If the first one contained other fields, its change is possibly lost, depending on whether the server had already processed it. For saving, `concatMap` is right: it sends one after the other and keeps the order. `exhaustMap` fits if a second click is to be ignored during saving, as for "Order". For automatic saving, first collect with `debounceTime` and then send the complete current state with `concatMap`.' },
    { level: 'production', question: 'The backend team complains about many requests that are cancelled within milliseconds. How do you reduce them?', answer: 'Cancelled requests also cost work on the server. Look for the source in the network tab, usually a search without a delay. Set `debounceTime(300)`, a minimum length and `distinctUntilChanged`. For repeated terms, use a short cache. Check components that are created and destroyed quickly, for example in lists, with a request in each. Combine their data into one request. Redirects when starting can also load pages twice. Measure the proportion of cancelled requests before and after, and agree on limits with the backend team.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Cancel button', task: 'Build a long process with start, cancel and a time limit.', expected: 'After cancelling, a new start is possible immediately.' },
    { level: 'intermediate', title: 'Demonstrating the race', task: 'Simulate different answer times and show the error with `mergeMap` and the solution with `switchMap`.', expected: 'A test proves both with simulated time.' },
    { level: 'advanced', title: 'Passing on the signal', task: 'Write a function that loads three pages one after the other with `fetch` and can be cancelled at any time.', expected: 'After cancelling, no further page is requested.' },
  ],
  quiz: [
    { question: 'How is an HttpClient request cancelled?', options: ['With http.abort()', 'By unsubscribing', 'With complete()', 'Not at all'], answer: 1, explanation: '`unsubscribe()` closes the connection.' },
    { question: 'Which operator fits for a search with changing terms?', options: ['mergeMap', 'concatMap', 'switchMap', 'map'], answer: 2, explanation: 'It ends the outdated request.' },
    { question: 'What does a cancelled POST mean?', options: ['Nothing was saved', 'It is unclear whether the server processed it', 'The server cancels everything', 'It is repeated automatically'], answer: 1, explanation: 'Only the connection was closed.' },
  ],
  diagrams: [],
};
