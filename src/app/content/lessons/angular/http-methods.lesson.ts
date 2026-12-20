import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'http-methods',
  title: 'HTTP Methods in Angular',
  level: 'intermediate',
  minutes: 20,
  summary: 'GET, POST, PUT, PATCH and DELETE with HttpClient, query parameters and headers, and the other forms of the response.',

  definition: [
    'Each HTTP method has a method of the same name in `HttpClient`. It expresses what is to happen: read, create, replace, change or delete.',
    'Options such as `params`, `headers` and `observe` determine the details of the request and the response.',
  ],
  why: [
    'The method is a promise to everyone in between: GET may be cached and repeated, POST may not.',
    'If the method is chosen correctly, browsers, proxies and automatic repetitions behave correctly.',
  ],
  internals: [
    '`get(url, options)` and `delete(url, options)` have no body as an argument. `post`, `put` and `patch` have it as the second one.',
    'Objects as a body are automatically sent as JSON with the matching `Content-Type`. `FormData` is sent unchanged.',
    '`HttpParams` and `HttpHeaders` are immutable: `set` and `append` return a new object.',
    'Usually a simple object is sufficient: `params: { page: 2 }`.',
    '`observe: "response"` returns the whole response with status and headers, `"events"` the progress.',
    'PUT replaces the whole resource and is idempotent: several identical calls have the same effect as one. PATCH changes parts. POST usually creates something new and is not idempotent.',
    'Special options of `fetch` such as `timeout`, `credentials`, `priority` and `keepalive` can be passed on.',
  ],
  syntax: [
    {
      title: 'All methods',
      level: 'beginner',
      language: 'typescript',
      code: `import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';

interface Task { readonly id: number; title: string; done: boolean; }

@Service()
export class TaskApi {
  private readonly http = inject(HttpClient);
  list(page: number)                          { return this.http.get<Task[]>('/api/tasks', { params: { page } }); }
  create(title: string)                       { return this.http.post<Task>('/api/tasks', { title }); }
  replace(task: Task)                         { return this.http.put<Task>('/api/tasks/' + task.id, task); }
  change(id: number, part: Partial<Task>)     { return this.http.patch<Task>('/api/tasks/' + id, part); }
  remove(id: number)                          { return this.http.delete<void>('/api/tasks/' + id); }
}`,
    },
  ],
  examples: [
    {
      title: 'Managing tasks',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, inject, signal } from '@angular/core';
import { of } from 'rxjs';

interface Task { readonly id: number; readonly title: string; readonly done: boolean; }

@Component({
  selector: 'app-root',
  template: \`
    <ul>@for (t of tasks(); track t.id) { <li>{{ t.title }}: {{ t.done ? 'done' : 'open' }}</li> }</ul>
    <button type="button" (click)="create()">Create</button>
    <button type="button" (click)="finish()">Finish first</button>
    <button type="button" (click)="remove()">Delete first</button>
  \`,
})
export class App {
  private readonly http = inject(HttpClient);
  protected readonly tasks = signal<readonly Task[]>([]);

  protected create(): void {
    this.http.post<Task>('/api/tasks', { title: 'Write tests' }).subscribe((task) => this.tasks.update((all) => [...all, task]));
  }
  protected finish(): void {
    const id = this.tasks()[0].id;
    this.http.patch<Task>('/api/tasks/' + id, { done: true })
      .subscribe((task) => this.tasks.update((all) => all.map((t) => (t.id === id ? task : t))));
  }
  protected remove(): void {
    const id = this.tasks()[0].id;
    this.http.delete<void>('/api/tasks/' + id).subscribe(() => this.tasks.update((all) => all.filter((t) => t.id !== id)));
  }
}

const server = {
  handle: (request: HttpRequest<{ title?: string; done?: boolean }>) => {
    console.log(request.method, request.url, JSON.stringify(request.body));
    if (request.method === 'DELETE') return of(new HttpResponse({ status: 204 }));
    return of(new HttpResponse({ status: 200, body: { id: 1, title: 'Write tests', done: false, ...request.body } }));
  },
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Create] [Finish first] [Delete first]
→ click "Create"
console: POST /api/tasks {"title":"Write tests"}
Write tests: open
→ click "Finish first"
console: PATCH /api/tasks/1 {"done":true}
Write tests: done
→ click "Delete first"
console: DELETE /api/tasks/1 null`,
      runnable: true,
      steps: [
        'POST sends the new data. The server determines the id and returns the finished task.',
        'PATCH contains only the changed field.',
        'DELETE often answers with 204, without content. Therefore the type `void`.',
        'The list is changed only after the confirmation of the server.',
      ],
    },
    {
      title: 'Parameters and headers',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpHeaders, HttpParams, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, inject } from '@angular/core';
import { of } from 'rxjs';

interface Filter { readonly q: string; readonly page: number; readonly tags: readonly string[]; readonly level?: string; }

/** Leaves out empty values, so that the address stays short. */
export function toParams(filter: Filter): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(filter) as [string, unknown][]) {
    if (value === undefined || value === '') continue;
    if (Array.isArray(value)) for (const entry of value) params = params.append(key, String(entry));
    else params = params.set(key, String(value));              // the result must be assigned
  }
  return params;
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="search()">Search</button>\` })
export class App {
  private readonly http = inject(HttpClient);
  protected search(): void {
    const lost = new HttpParams();
    lost.set('q', 'css');                                       // wrong: the new object is thrown away
    console.log('lost:', lost.toString() || '(empty)');

    this.http.get('/api/courses', {
      params: toParams({ q: 'c++ & c#', page: 1, tags: ['web', 'basics'], level: undefined }),
      headers: new HttpHeaders({ 'Accept-Language': 'en' }),
    }).subscribe();
  }
}

const server = {
  handle: (request: HttpRequest<unknown>) => {
    console.log(request.urlWithParams);
    console.log('language:', request.headers.get('accept-language'));
    return of(new HttpResponse({ status: 200, body: [] }));
  },
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Search]
→ click "Search"
console: lost: (empty)
console: /api/courses?q=c%2B%2B%20%26%20c%23&page=1&tags=web&tags=basics
console: language: en`,
      runnable: true,
      steps: [
        '`HttpParams` is immutable. Whoever does not assign the result loses the change.',
        'Special characters are encoded. Joined as text, `&` and `#` would have destroyed the address.',
        '`append` allows several values with the same name, `set` replaces.',
        'The names of headers are case-insensitive.',
      ],
    },
    {
      title: 'The whole response, and a safe repetition',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';

interface Page<T> { readonly items: readonly T[]; readonly total: number; }
interface Doc { readonly title: string; readonly version: string; }

@Service()
export class DocApi {
  private readonly http = inject(HttpClient);

  /** The total number is in a header. */
  list(): Observable<Page<string>> {
    return this.http.get<string[]>('/api/docs', { observe: 'response' }).pipe(
      map((response) => ({ items: response.body ?? [], total: Number(response.headers.get('X-Total-Count') ?? 0) })),
    );
  }
  load(): Observable<Doc> {
    return this.http.get<{ title: string }>('/api/docs/1', { observe: 'response' }).pipe(
      map((r) => ({ title: r.body?.title ?? '', version: r.headers.get('ETag') ?? '' })),
    );
  }
  /** PUT with If-Match: is refused if somebody else has changed the document. */
  save(doc: Doc, title: string): Observable<number> {
    return this.http.put('/api/docs/1', { title }, { headers: { 'If-Match': doc.version }, observe: 'response', timeout: 5000 })
      .pipe(map((r) => r.status));
  }
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="run()">Run</button>\` })
export class App {
  private readonly api = inject(DocApi);
  protected run(): void {
    this.api.list().subscribe((page) => console.log(page.items.length, 'of', page.total));
    this.api.load().subscribe((doc) => {
      console.log('version', doc.version);
      this.api.save(doc, 'New title').subscribe((status) => console.log('saved with status', status));
    });
  }
}

const server = {
  handle: (request: HttpRequest<unknown>) => {
    if (request.method === 'PUT') return of(new HttpResponse({ status: request.headers.get('If-Match') === '"v7"' ? 204 : 412 }));
    return of(request.url.endsWith('/1')
      ? new HttpResponse({ status: 200, body: { title: 'Old title' }, headers: new HttpHeaders({ ETag: '"v7"' }) })
      : new HttpResponse({ status: 200, body: ['A', 'B'], headers: new HttpHeaders({ 'X-Total-Count': '57' }) }));
  },
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Run]
→ click "Run"
console: 2 of 57
console: version "v7"
console: saved with status 204`,
      runnable: true,
      steps: [
        'With `observe: "response"`, you receive status and headers in addition to the body.',
        'For requests to another domain, the server must release headers with `Access-Control-Expose-Headers`, otherwise they cannot be read.',
        '`If-Match` prevents two people from overwriting each other\'s changes. If the version is outdated, the server answers 412.',
        '`timeout` ends the request after five seconds with an error.',
      ],
    },
  ],
  lineByLine: [
    { code: 'http.post<Task>(url, body)', note: 'Creates something. The body is the second argument.' },
    { code: '{ params: { page } }', note: 'Query parameters as a simple object.' },
    { code: 'params = params.set(key, value)', note: 'The result must be assigned because the object is immutable.' },
    { code: 'observe: \'response\'', note: 'Delivers status and headers as well.' },
  ],
  realWorld: [
    'Every administration with lists uses all five methods.',
    'Uploads send `FormData` with POST.',
    'Exports are loaded with `responseType: "blob"` and offered as a download.',
  ],
  mistakes: [
    { mistake: 'Deleting or changing with GET.', fix: 'Crawlers and prefetching can trigger it. Use POST, PATCH or DELETE.' },
    { mistake: 'Passing options as the second argument of `post`.', fix: 'The second is the body. Use `post(url, null, { params })`.' },
    { mistake: 'Calling PUT with only some of the fields.', fix: 'The others can be lost. Use PATCH.' },
    { mistake: 'Setting `Content-Type` yourself with `FormData`.', fix: 'The boundary is then missing. Leave it out.' },
  ],
  bestPractices: [
    'Choose the method by the meaning.',
    'Let Angular encode parameters.',
    'State the type of the response, also `void`.',
    'Use conditional requests for shared documents.',
    'Keep addresses in one service.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between PUT and PATCH?', answer: 'PUT replaces the entire resource with the sent content. Fields that are missing can be deleted. PATCH changes only the sent fields. PUT is idempotent by definition, PATCH not necessarily.' },
    { level: 'beginner', question: 'How do you send query parameters with HttpClient?', answer: 'With the option `params`, for example `http.get(url, { params: { page: 2, q: "css" } })`. Angular encodes special characters. For several values with the same name, an array or `HttpParams` with `append` is suitable.' },
    { level: 'intermediate', question: 'Why has a call of params.set() no effect?', answer: '`HttpParams` is immutable. `set()` does not change the object but returns a new one. The result must be assigned, `params = params.set("page", 2)`, or the calls are chained. The same applies to `HttpHeaders`.' },
    { level: 'intermediate', question: 'How do you read a response header such as the total number of results?', answer: 'With `observe: "response"`, the Observable returns an `HttpResponse` with `body`, `status` and `headers`. Then `response.headers.get("X-Total-Count")`. With a request to another origin, the browser shows only a few headers. The server must list further ones in `Access-Control-Expose-Headers`.' },
    { level: 'advanced', question: 'What does idempotent mean, and why does it play a role in the frontend?', answer: 'An operation is idempotent if repeating it does not change the result further. GET, PUT and DELETE are supposed to be, POST is not. This decides about repetitions: after a connection error, a GET can be sent again without hesitation, a POST could create a second order. For such cases, the client sends an idempotency key. The method is only an agreement, so the server must also implement it. A DELETE that answers 404 on the second attempt is still idempotent, since the state remains the same.' },
    { level: 'scenario', question: 'You want to upload a file with a progress display. How do you proceed in Angular 22?', answer: 'By default, `HttpClient` uses `fetch`, which does not report upload progress. So I provide the client for this area with `provideHttpClient(withXhr())` and send `FormData` with `reportProgress: true` and `observe: "events"`. The events of the type `UploadProgress` contain `loaded` and `total`. I check size and type before sending, offer cancelling by unsubscribing, and show errors with the possibility to repeat. For very large files, uploading in parts directly to the storage with a signed address is better. The server checks type, size and permission again.' },
    { level: 'production', question: 'Two employees edit the same customer, and changes disappear. Which HTTP means solve this?', answer: 'The last one to save wins at the moment. The server delivers a version with each record, for example as an `ETag`. When saving, the client sends it as `If-Match`. If the record has changed in the meantime, the server answers 412, and the application shows the difference with the choice to take over, merge or discard. PATCH with only the changed fields reduces conflicts but does not avoid them. The comparison of the version must take place in the same database operation as the change, otherwise there is a gap. An automatic test simulates two simultaneous changes.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Task list', task: 'Build creating, changing and deleting with a simulated server.', expected: 'The log shows the right methods and bodies.' },
    { level: 'intermediate', title: 'Filter parameters', task: 'Write `toParams` for a filter object with optional values, lists and dates, with tests.', expected: 'Empty values do not appear, and special characters are encoded.' },
    { level: 'advanced', title: 'Safe saving', task: 'Implement ETag and If-Match with a conflict display.', expected: 'Two simulated users cannot overwrite each other unnoticed.' },
  ],
  quiz: [
    { question: 'Which method changes only single fields?', options: ['PUT', 'GET', 'PATCH', 'DELETE'], answer: 2, explanation: 'PUT replaces the whole resource.' },
    { question: 'What does HttpParams.set() do?', options: ['It returns a new object', 'It changes the object', 'It sends the request', 'It deletes all values'], answer: 0, explanation: 'The object is immutable.' },
    { question: 'Which method may be repeated after a connection error without further precautions?', options: ['POST', 'GET', 'Every method', 'None'], answer: 1, explanation: 'Reading does not change anything on the server.' },
  ],
  diagrams: [],
};
