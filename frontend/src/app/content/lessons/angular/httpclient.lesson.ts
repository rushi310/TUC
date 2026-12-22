import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'httpclient',
  title: 'HttpClient',
  level: 'intermediate',
  minutes: 25,
  summary: 'The HTTP service of Angular: configuration, typed responses, what happens when subscribing, and httpResource for reading data.',

  definition: [
    '`HttpClient` is the Angular service for requests to a server. Its methods return Observables.',
    '`httpResource` builds on it and offers the response as signals. It has been stable since Angular 22.',
  ],
  why: [
    '`fetch` alone does not know interceptors, does not throw an error on status 404 and cannot be replaced easily in tests. `HttpClient` solves this.',
    'Requests can be cancelled, repeated and combined with RxJS operators.',
  ],
  internals: [
    'In Angular 22, `HttpClient` is available without any setup. `provideHttpClient(...)` is needed only for options such as interceptors.',
    'By default, the browser function `fetch` is used. `withFetch()` is deprecated because it is no longer needed. `withXhr()` switches to the older technique, for example for the progress of uploads.',
    'A request starts only when somebody subscribes. Two subscriptions send two requests.',
    'The Observable sends one value and completes. Unsubscribing cancels the request.',
    'The response is read as JSON by default. `responseType` changes this to `"text"`, `"blob"` or `"arraybuffer"`.',
    '`http.get<User>()` is only a statement for the compiler. Nobody checks at run time whether the server really returns this.',
    'With SSR, responses of GET requests are passed on to the browser, so that it does not ask again.',
  ],
  syntax: [
    {
      title: 'Reading and configuring',
      level: 'beginner',
      language: 'typescript',
      code: `import { HttpClient, httpResource, provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, Service, inject } from '@angular/core';
import { Observable } from 'rxjs';

interface Course { readonly id: number; readonly title: string; }

@Service()
export class CourseApi {
  private readonly http = inject(HttpClient);
  list(): Observable<readonly Course[]> { return this.http.get<readonly Course[]>('/api/courses'); }

  readonly courses = httpResource<readonly Course[]>(() => '/api/courses', { defaultValue: [] });
}

export const config: ApplicationConfig = { providers: [provideHttpClient(withInterceptors([]))] };   // only for options`,
    },
  ],
  examples: [
    {
      title: 'Loading a list',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, inject, signal } from '@angular/core';
import { of } from 'rxjs';

interface Course { readonly id: number; readonly title: string; }

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="load()">Load courses</button>
    <ul>@for (course of courses(); track course.id) { <li>{{ course.title }}</li> }</ul>
  \`,
})
export class App {
  private readonly http = inject(HttpClient);
  protected readonly courses = signal<readonly Course[]>([]);

  protected load(): void {
    const request = this.http.get<readonly Course[]>('/api/courses');
    console.log('nothing sent yet');
    request.subscribe((courses) => this.courses.set(courses));
  }
}

/** Stands in for a server, so that the example runs alone. */
const server = {
  handle: (request: HttpRequest<unknown>) => {
    console.log('server received', request.method, request.url);
    return of(new HttpResponse({ status: 200, body: [{ id: 1, title: 'CSS' }, { id: 2, title: 'Angular' }] }));
  },
};

export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Load courses]
→ click "Load courses"
console: nothing sent yet
console: server received GET /api/courses
CSS
Angular`,
      runnable: true,
      steps: [
        '`http.get()` only describes the request. It is sent by `subscribe()`.',
        'The type argument states what is expected, so `course.title` is known in the template.',
        'The replacement `HttpBackend` takes the place of the network. In a project, this entry does not exist.',
        'No cleaning up is necessary, since the Observable completes after the response. If the component is destroyed earlier, `takeUntilDestroyed()` would also cancel the request.',
      ],
    },
    {
      title: 'Reading with httpResource',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpErrorResponse, HttpRequest, HttpResponse, httpResource } from '@angular/common/http';
import { ApplicationConfig, Component, signal } from '@angular/core';
import { delay, of, throwError, timer, switchMap } from 'rxjs';

interface Course { readonly id: number; readonly title: string; }

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="id.set(1)">Course 1</button>
    <button type="button" (click)="id.set(9)">Course 9</button>
    @if (course.isLoading()) { <p>Loading</p> }
    @else if (course.error()) { <p>Could not be loaded ({{ course.statusCode() ?? 'no status' }})</p> }
    @else if (course.hasValue()) { <h1>{{ course.value().title }}</h1> }
    @else { <p>Please choose</p> }
  \`,
})
export class App {
  protected readonly id = signal<number | undefined>(undefined);
  // undefined: no request. A new id: a new request, and the old one is cancelled
  protected readonly course = httpResource<Course>(() => (this.id() === undefined ? undefined : \`/api/courses/\${this.id()}\`));
}

const server = {
  handle: (request: HttpRequest<unknown>) => request.url.endsWith('/1')
    ? of(new HttpResponse({ status: 200, body: { id: 1, title: 'CSS' } })).pipe(delay(100))
    : timer(100).pipe(switchMap(() => throwError(() => new HttpErrorResponse({ status: 404, url: request.url })))),
};

export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Course 1] [Course 9]
Please choose
→ click "Course 1"
Loading
→ wait 100 ms
CSS
→ click "Course 9"
Loading
→ wait 100 ms
Could not be loaded (404)`,
      runnable: true,
      steps: [
        '`httpResource` sends the request itself and again whenever a signal that it reads changes.',
        'State, error and value are signals, so no own variables are needed.',
        '`hasValue()` must be checked first, since `value()` throws an error in the error state.',
        'Use it only for reading. Changes such as creating or deleting belong in `http.post()` and others.',
      ],
    },
    {
      title: 'Checking the response at run time',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { Observable, map, of } from 'rxjs';

export interface Course { readonly id: number; readonly title: string; readonly start: Date; }

/** Turns unknown data into a course or throws an error that names the field. */
export function parseCourse(data: unknown): Course {
  const record = data as Partial<Record<'id' | 'title' | 'start', unknown>> | null;
  if (typeof record?.id !== 'number') throw new TypeError('course.id is not a number');
  if (typeof record.title !== 'string') throw new TypeError('course.title is not a text');
  const start = new Date(String(record.start));
  if (Number.isNaN(start.getTime())) throw new TypeError('course.start is not a date');
  return { id: record.id, title: record.title, start };
}

@Service()
export class CourseApi {
  private readonly http = inject(HttpClient);
  find(id: string): Observable<Course> {
    return this.http.get<unknown>('/api/courses/' + encodeURIComponent(id)).pipe(map(parseCourse));
  }
}

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="load('good')">Good</button> <button type="button" (click)="load('bad')">Bad</button>
    <p>{{ text() }}</p>
  \`,
})
export class App {
  private readonly api = inject(CourseApi);
  protected readonly text = signal('-');
  protected load(id: string): void {
    this.api.find(id).subscribe({
      next: (course) => this.text.set(course.title + ' starts in ' + course.start.getUTCFullYear()),
      error: (error: Error) => this.text.set('Unexpected answer: ' + error.message),
    });
  }
}

const server = {
  handle: (request: HttpRequest<unknown>) => of(new HttpResponse({
    status: 200,
    body: request.url.endsWith('good') ? { id: 1, title: 'CSS', start: '2026-03-01T00:00:00Z' } : { id: '1', title: 'CSS' },
  })),
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Good] [Bad]
-
→ click "Good"
CSS starts in 2026
→ click "Bad"
Unexpected answer: course.id is not a number`,
      runnable: true,
      steps: [
        'JSON knows no date. `start` arrives as text, even if the interface says `Date`.',
        '`get<unknown>` is honest: the type is established only by the check.',
        'The error appears at the edge of the application with a clear name and not later as "undefined is not a function".',
        'In projects, a schema library such as Zod is often used. With `httpResource`, the option `parse` accepts the same function.',
      ],
    },
  ],
  lineByLine: [
    { code: 'inject(HttpClient)', note: 'The service is available without configuration.' },
    { code: 'http.get<readonly Course[]>(url)', note: 'Describes a request with the expected type.' },
    { code: '.subscribe(...)', note: 'Sends the request.' },
    { code: 'httpResource<Course>(() => url)', note: 'Reads data as signals and reacts to changes.' },
  ],
  realWorld: [
    'Every application with a server uses it, usually in services per topic.',
    'Interceptors add tokens, language and error handling to all requests.',
    'During tests, `provideHttpClientTesting()` takes the place of the network.',
  ],
  mistakes: [
    { mistake: 'Forgetting to subscribe.', fix: 'Nothing is sent. Subscribe, use `firstValueFrom`, the async pipe or `httpResource`.' },
    { mistake: 'Subscribing to the same Observable twice in the template.', fix: 'Two requests. Store the result in a signal or use `shareReplay`.' },
    { mistake: 'Trusting `get<Course>()`.', fix: 'It is not a check. Validate important responses.' },
    { mistake: 'Calling `HttpClient` in every component.', fix: 'Put it in a service.' },
  ],
  bestPractices: [
    'One service per topic, without knowledge of the display.',
    '`httpResource` for reading, methods of `HttpClient` for changes.',
    'Use relative addresses or a configured base address.',
    'Encode parameters, or pass them with `params`.',
    'Convert responses at one place.',
  ],
  interview: [
    { level: 'beginner', question: 'What is HttpClient?', answer: 'The Angular service for HTTP requests. It has methods such as `get`, `post` and `delete`, which return Observables. It parses JSON, treats error status codes as errors, supports interceptors and can be replaced in tests.' },
    { level: 'beginner', question: 'Why is no request sent although you have called http.get()?', answer: 'The Observable is cold: it only describes the request. It starts with a subscription, for example through `subscribe()`, the `async` pipe or `firstValueFrom()`. Each subscription sends its own request.' },
    { level: 'intermediate', question: 'Is provideHttpClient() still needed in Angular 22?', answer: 'Not for the basic functions, since `HttpClient` is provided in the root injector by default. It is needed as soon as options are used, such as `withInterceptors`, `withXsrfConfiguration` or `withXhr`. `withFetch()` is deprecated, since `fetch` is the default.' },
    { level: 'intermediate', question: 'What is the difference between http.get and httpResource?', answer: '`http.get` returns an Observable that you subscribe to, with all possibilities of RxJS. `httpResource` starts the request automatically, repeats it when signals change, cancels outdated ones, and offers value, status and error as signals. It is intended for reading. For actions such as saving, `http.post` is right, because an automatic repetition would be dangerous.' },
    { level: 'advanced', question: 'How does HttpClient work together with server-side rendering?', answer: 'On the server, the same services run and make real requests. The responses of GET and HEAD requests are stored in the HTML page as transfer state, and the browser takes them from there during hydration instead of asking again. Requests with an `Authorization` header or with credentials are excluded by default, since their content is personal. Addresses must be absolute on the server or be resolved, and cookies of the user are not passed on automatically. `withHttpTransferCacheOptions` adjusts the behaviour.' },
    { level: 'scenario', question: 'A page loads the same list three times. How do you find and fix it?', answer: 'The network tab shows the three requests and, through "Initiator", where they come from. A typical cause is the same Observable with several `async` pipes in the template, or several components that each load the list. Solution: subscribe once and keep the result in a signal, or put one `httpResource` in a common service. `shareReplay({ bufferSize: 1, refCount: true })` is an alternative for Observables. Also clarify how long the data may be used and when it is loaded again. A test with `HttpTestingController` expects exactly one request.' },
    { level: 'production', question: 'After a backend deployment, the application shows "undefined" in many places, but no error. How do you prevent this in future?', answer: 'A field was renamed, and the types in the frontend are only statements without a check. Short term: adapt the conversion at one place. Long term: generate the types from the OpenAPI description, check responses at run time with a schema at least for important data, and report deviations to the monitoring. A contract test in the pipeline of the backend shows breaking changes before deployment. The API should only add fields, and changes that break something need a new version.' },
  ],
  assignments: [
    { level: 'beginner', title: 'List from an API', task: 'Load a list from a public test API and display it with loading and error states.', expected: 'All three states can be shown.' },
    { level: 'intermediate', title: 'Search with httpResource', task: 'Build a search whose term is a signal, with at least three letters.', expected: 'With fewer letters, no request is sent, and old requests are cancelled.' },
    { level: 'advanced', title: 'Checked responses', task: 'Write a check for a nested response with dates and test it with wrong data.', expected: 'Every error names the exact path of the field.' },
  ],
  quiz: [
    { question: 'When is a request sent?', options: ['When calling http.get()', 'When subscribing', 'When the service starts', 'After one second'], answer: 1, explanation: 'The Observable only describes the request.' },
    { question: 'What does get<Course>() check at run time?', options: ['Nothing', 'All fields', 'Only the types', 'Only required fields'], answer: 0, explanation: 'The type exists only for the compiler.' },
    { question: 'What is httpResource intended for?', options: ['Deleting', 'Uploading files', 'Reading data that depends on signals', 'WebSockets'], answer: 2, explanation: 'It repeats requests automatically, which would be dangerous for changes.' },
  ],
  diagrams: ['rest-request-lifecycle'],
};
