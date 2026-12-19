import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'resource-api',
  title: 'Resource API',
  level: 'intermediate',
  minutes: 35,
  summary: 'Loading asynchronous data as signals with resource() and httpResource(): value, state, errors, reloading, and automatic cancellation.',

  definition: [
    'A resource loads data asynchronously and offers it as signals: `value`, `status`, `error` and `isLoading`.',
    '`resource()` takes any function that returns a promise. `httpResource()` is the special form for HTTP requests with `HttpClient`.',
  ],
  why: [
    'Loading by hand needs three signals, cancellation of old requests, error handling and cleanup. A resource does all that.',
    'When its parameters change, it loads by itself. So the display always fits the choice.',
  ],
  internals: [
    '`params` is a reactive function. If its result changes, the loader runs again, and the old run is cancelled through `abortSignal`.',
    'If `params` returns `undefined`, nothing is loaded. The state is `idle`.',
    'States: `idle`, `loading`, `reloading`, `resolved`, `error`, and `local` after `value.set(…)`.',
    '`value()` throws an error in the state `error`. So check `hasValue()` first, which also narrows the type.',
    'When the parameters change, `value()` becomes `undefined` (or the `defaultValue`) during loading. With `reload()`, it is kept.',
    'The loader runs outside the tracking: signals read in it are not dependencies.',
    '`httpResource` uses interceptors, loads with GET by default and has further functions for text, blobs and array buffers. With `parse` you check the answer.',
    'Resources are for reading. For POST, PUT and DELETE, use `HttpClient` directly, since a cancelled write request may nevertheless have taken effect.',
  ],
  syntax: [
    {
      title: 'resource and httpResource',
      level: 'beginner',
      language: 'typescript',
      code: `import { httpResource } from '@angular/common/http';
import { Component, resource, signal } from '@angular/core';

interface User { readonly id: number; readonly name: string; }

@Component({ selector: 'app-demo', template: '' })
export class Demo {
  protected readonly id = signal<number | undefined>(undefined);
  protected readonly page = signal(1);

  // Any asynchronous function
  protected readonly user = resource({
    params: () => this.id(),                                   // undefined: do not load
    loader: async ({ params, abortSignal }): Promise<User> => {
      const response = await fetch('/api/users/' + params, { signal: abortSignal });
      if (!response.ok) throw new Error('HTTP ' + response.status);   // fetch does not do this itself
      return response.json();
    },
  });

  // HTTP with interceptors
  protected readonly one = httpResource<User>(() => '/api/users/' + this.id());
  protected readonly list = httpResource<User[]>(
    () => ({ url: '/api/users', params: { page: this.page() }, headers: { Accept: 'application/json' } }),
    { defaultValue: [] },
  );

  protected refresh(): void { this.list.reload(); }
  protected renameLocally(): void { this.user.update((u) => u && { ...u, name: 'New' }); }   // state "local"
}`,
    },
  ],
  examples: [
    {
      title: 'Loading, success and error',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, resource, signal } from '@angular/core';

const COURSES: Record<number, string> = { 1: 'CSS Grid', 2: 'Signals' };
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Component({
  selector: 'app-root',
  template: \`
    @if (course.isLoading()) { <p role="status">Loading…</p> }
    @else if (course.error(); as error) {
      <p role="alert">{{ error.message }}</p>
      <button type="button" (click)="course.reload()">Try again</button>
    }
    @else if (course.hasValue()) { <h2>{{ course.value().title }}</h2> }
    <button type="button" (click)="id.set(id() + 1)">Next course</button>
  \`,
})
export class App {
  protected readonly id = signal(1);
  protected readonly course = resource({
    params: () => ({ id: this.id() }),
    loader: async ({ params }) => {
      await delay(300);
      const title = COURSES[params.id];
      if (!title) throw new Error('Course ' + params.id + ' does not exist');
      return { title };
    },
  });
}`,
      output: `Loading…
[Next course]
→ wait 300 ms
CSS Grid
→ click "Next course"
Loading…
→ wait 300 ms
Signals
→ click "Next course"
Loading…
→ wait 300 ms
Course 3 does not exist
[Try again] [Next course]`,
      runnable: true,
      steps: [
        'The component only says on what the data depends and how it is loaded.',
        'When `id` changes, loading begins again without any call.',
        'In the template, the three states are handled one after the other. `hasValue()` guarantees that `value()` has a value.',
        'An error thrown in the loader arrives in `error()`.',
      ],
    },
    {
      title: 'HTTP with checking, cancellation and reloading',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpErrorResponse, HttpRequest, HttpResponse, httpResource, provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, Component, computed, signal } from '@angular/core';
import { Observable } from 'rxjs';

interface Course { readonly id: number; readonly title: string; }
function parseCourses(data: unknown): readonly Course[] {
  if (!Array.isArray(data) || data.some((c) => typeof c?.title !== 'string')) throw new TypeError('Unexpected answer');
  return data;
}

@Component({
  selector: 'app-root',
  template: \`
    <label for="q">Search</label> <input id="q" #box (input)="search.set(box.value)" />
    <button type="button" (click)="courses.reload()">Reload</button>
    <p>{{ courses.status() }}: {{ text() }}</p>
  \`,
})
export class App {
  protected readonly search = signal('');
  protected readonly courses = httpResource(
    () => (this.search() ? { url: '/api/courses', params: { q: this.search() } } : undefined),
    { parse: parseCourses, defaultValue: [] },
  );
  protected readonly text = computed(() => {
    const error = this.courses.error();
    if (error instanceof HttpErrorResponse) return 'server error ' + error.status;
    if (error) return error.message;
    return this.courses.value().map((c) => c.title).join(', ') || '–';
  });
}

// A replacement for the server, so that the example runs without a network
const server = {
  handle: (req: HttpRequest<unknown>) => new Observable<HttpResponse<unknown>>((observer) => {
    console.log('GET', req.urlWithParams);
    const q = req.params.get('q');
    let answered = false;
    const timer = setTimeout(() => {
      answered = true;
      if (q === 'fail') return observer.error(new HttpErrorResponse({ status: 503, url: req.url }));
      observer.next(new HttpResponse({ body: q === 'odd' ? { wrong: true } : [{ id: 1, title: q + ' basics' }] }));
      observer.complete();
    }, 300);
    return () => { clearTimeout(timer); if (!answered) console.log('cancelled', q); };
  }),
};
export const appConfig: ApplicationConfig = { providers: [provideHttpClient(), { provide: HttpBackend, useValue: server }] };`,
      output: `Search [] [Reload]
idle: –
→ type "ja" into "Search"
console: GET /api/courses?q=ja
Search [ja] [Reload]
loading: –
→ type "java" into "Search"
console: cancelled ja
console: GET /api/courses?q=java
Search [java] [Reload]
→ wait 400 ms
resolved: java basics
→ click "Reload"
console: GET /api/courses?q=java
reloading: java basics
→ wait 400 ms
resolved: java basics
→ type "fail" into "Search"
console: GET /api/courses?q=fail
Search [fail] [Reload]
loading: –
→ wait 400 ms
error: server error 503
→ type "odd" into "Search"
console: GET /api/courses?q=odd
Search [odd] [Reload]
loading: –
→ wait 400 ms
error: Unexpected answer`,
      runnable: true,
      steps: [
        'Without a search text, the function returns `undefined`, so nothing is sent.',
        'When typing on quickly, the first request is cancelled.',
        'When reloading, the old value remains visible, and the state is `reloading`.',
        'HTTP errors are `HttpErrorResponse` with a status. Errors from `parse` arrive in the same place.',
        '`parse` checks the answer. The type parameter alone would only be a claim.',
        'In the example, `HttpBackend` is replaced. In tests you use `provideHttpClientTesting()`.',
      ],
    },
    {
      title: 'Keeping old data, waiting before loading, writing',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ResourceRef, Signal, debounced, linkedSignal, resource, signal } from '@angular/core';

const delay = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason); });
  });

/** Shows the last value while the next one is loading. */
function keepPrevious<T>(source: ResourceRef<T | undefined>): Signal<T | undefined> {
  return linkedSignal<T | undefined, T | undefined>({
    source: () => (source.hasValue() ? source.value() : undefined),
    computation: (value, previous) => value ?? previous?.value,
  }).asReadonly();
}

@Component({
  selector: 'app-root',
  template: \`
    <label for="s">Search</label> <input id="s" #box [value]="search()" (input)="search.set(box.value)" />
    <p [attr.aria-busy]="hits.isLoading()">{{ shown() }} {{ hits.isLoading() ? '(updating)' : '' }}</p>
    <button type="button" [disabled]="saving()" (click)="add()">Add</button>
  \`,
})
export class App {
  private readonly database = ['css', 'cssom', 'java'];
  protected readonly search = signal('css');
  private readonly calm = debounced(this.search, 200);

  protected readonly hits = resource({
    params: () => (this.calm.hasValue() ? this.calm.value() : undefined),
    loader: async ({ params, abortSignal }) => {
      console.log('load', params);
      await delay(300, abortSignal);
      return this.database.filter((e) => e.startsWith(params)).join(', ') || 'nothing';
    },
  });
  protected readonly shown = keepPrevious(this.hits);

  // Writing does not belong in a resource: an own method with its own state
  protected readonly saving = signal(false);
  protected async add(): Promise<void> {
    this.saving.set(true);
    try {
      await delay(100, new AbortController().signal);
      this.database.push('cssnext');
      this.hits.reload();
    } finally { this.saving.set(false); }
  }
}`,
      output: `console: load css
Search [css]
(updating)
[Add]
→ wait 400 ms
css, cssom
→ type "j" into "Search"
Search [j]
→ type "ja" into "Search"
Search [ja]
→ wait 250 ms
console: load ja
css, cssom (updating)
→ wait 300 ms
java
→ type "css" into "Search"
Search [css]
→ wait 600 ms
console: load css
css, cssom
→ click "Add"
[Add] (disabled)
→ wait 600 ms
console: load css
css, cssom, cssnext
[Add]`,
      runnable: true,
      steps: [
        '`debounced` makes a resource from a signal whose value follows only after 200 ms of silence. So "j" is never loaded.',
        '`keepPrevious` prevents flickering: the old result stays until the new one is there.',
        'Writing is a method of its own. Afterwards `reload()` gets the new state.',
        '`debounced` is marked as experimental in Angular 22, and its form may still change. The alternative is `toObservable` with `debounceTime`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'params: () => ({ id: this.id() })', note: 'On what the request depends.' },
    { code: 'loader: ({ params, abortSignal }) => …', note: 'Pass on `abortSignal`, so that cancelling also ends the request.' },
    { code: '@else if (course.hasValue())', note: 'Safe access to `value()`.' },
    { code: 'httpResource(() => undefined)', note: 'No request, state `idle`.' },
  ],
  realWorld: [
    'Detail pages, search, dependent selection fields, dashboards.',
    'With server rendering, data from `httpResource` is transferred, so the browser does not load it again.',
    'For cache across pages, automatic renewal and similar, there is TanStack Query, also for Angular.',
  ],
  mistakes: [
    { mistake: 'Reading `value()` without `hasValue()`.', fix: 'It throws in the error state and destroys the display.' },
    { mistake: 'Sending POST with a resource.', fix: 'Use `HttpClient.post` in a method.' },
    { mistake: 'Reading a signal only in the loader.', fix: 'It is no dependency there. Put it into `params`.' },
    { mistake: '`fetch` without checking `response.ok`.', fix: '404 and 500 are not errors for `fetch`. Throw yourself, or use `httpResource`.' },
    { mistake: 'Not passing on `abortSignal`.', fix: 'The result is ignored, but the request continues to run.' },
  ],
  bestPractices: [
    'Handle all states visibly, including "empty".',
    'Check answers with `parse`, for example with Zod.',
    'Keep old data visible when filtering and turning pages.',
    'Put resources used several times into a service.',
    'Delay search texts.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the resource API do?', answer: 'It loads asynchronous data and offers it as signals: `value()`, `isLoading()`, `error()` and `status()`. You state on which signals the request depends and how it is loaded. If a dependency changes, it loads again automatically and cancels the old request. The template only has to display the states.' },
    { level: 'beginner', question: 'What is the difference between resource() and httpResource()?', answer: '`resource()` takes any function with a promise, for example with `fetch` or a database in the browser. `httpResource()` is specialised for HTTP: you only state the URL or a request object. It uses `HttpClient` with its interceptors, delivers status and headers, and checks errors by itself. For requests to your own API, it is usually the better choice.' },
    { level: 'intermediate', question: 'How are race conditions handled when parameters change quickly?', answer: 'At each change, the resource cancels the running load: it triggers the `abortSignal` and ignores its result, even if it still arrives. So an old answer can never overwrite a newer one. For the request to be really ended, the loader must pass on the signal, for example to `fetch`. `httpResource` does this itself. In RxJS, `switchMap` corresponds to it.' },
    { level: 'intermediate', question: 'Why should you check hasValue() before reading value()?', answer: 'In the state `error`, reading `value()` throws the error. In a template, this would interrupt the display. `hasValue()` is false in the error state and while there is no value yet, and it narrows the type, so that `undefined` is excluded. With `defaultValue`, the second case is omitted, but the error must still be handled.' },
    { level: 'advanced', question: 'Why are resources not suited to mutations?', answer: 'A resource runs if its parameters change and cancels the previous run. With a write request, it would then be unclear whether the server has already processed it. It would also be repeated when reloading, and it would start without an action of the user. Writing is an event with its own states and belongs in a method with `HttpClient`. For the order, `concatMap` or a lock against double clicks is suitable. Afterwards reload the affected resource, or set its value locally with the answer.' },
    { level: 'scenario', question: 'The product list flashes empty each time the user changes the filter. How do you improve the experience?', answer: 'When the parameters change, the value becomes empty during loading. Keep the last one with a `linkedSignal` that uses `previous.value` as long as the new one is missing, and mark the list with `aria-busy` and reduced opacity. Show a loading display only at the first time, or if it takes longer than about 300 ms. Delay text filters. Alternatively, with resource snapshots, a resource of your own can be composed that keeps the state. Make sure that old data cannot be confused with the new filter, and that errors are visible.' },
    { level: 'production', question: 'How do you share and cache server data between several components with resources?', answer: 'Put the resource into a service that is provided at the feature or in `root`. All components read the same signals, and there is only one request. Parameters are signals of the service or of the URL. After writing, call `reload()`. But consider: there is one resource per service, not one per key, so for many details a `Map` or a library is necessary. There is no automatic expiry, so reload when returning to the page or after a time. For caching with keys, deduplication and renewal in the background, TanStack Query is the more complete solution. HTTP caching with `ETag` complements both.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Weather', task: 'Load the weather for a chosen city with `httpResource`.', expected: 'Loading, error and success are visible, and nothing is loaded without a choice.' },
    { level: 'intermediate', title: 'Dependent loading', task: 'Load first a user and then their orders with a second resource.', expected: 'The second one waits, because its `params` are `undefined`.' },
    { level: 'advanced', title: 'Search page', task: 'Build a search with delay, checking by schema, kept results and page number.', expected: 'Tests prove cancellation and the treatment of faulty answers.' },
  ],
  quiz: [
    { question: 'What does params returning undefined mean?', options: ['An error', 'Nothing is loaded', 'It loads with no parameters', 'It loads endlessly'], answer: 1, explanation: 'The state is then idle.' },
    { question: 'What does value() do in the error state?', options: ['Returns undefined', 'Throws the error', 'Returns the old value', 'Returns null'], answer: 1, explanation: 'So check hasValue() before.' },
    { question: 'With what do you send a POST request?', options: ['resource()', 'httpResource()', 'HttpClient.post()', 'computed()'], answer: 2, explanation: 'Resources are intended for reading.' },
  ],
  diagrams: ['rest-request-lifecycle', 'angular-signals'],
};
