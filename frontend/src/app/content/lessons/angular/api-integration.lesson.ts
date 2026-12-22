import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'api-integration',
  title: 'API Integration',
  level: 'intermediate',
  minutes: 25,
  summary: 'Connecting an application cleanly with an API: a service layer, the conversion of DTOs into your own types, and the states loading, empty, error and success.',

  definition: [
    'API integration is the layer between the server and the interface. It knows addresses and formats. The rest of the application works with its own types.',
    'A DTO (data transfer object) is the form in which data is transferred. The model is the form that suits your application.',
  ],
  why: [
    'If the format of the server is used everywhere, a renamed field leads to changes in fifty files. With a conversion, it is one.',
    'Users see more than success: they wait, find nothing or have no connection. All of these states must be planned.',
  ],
  internals: [
    'Three parts have proven themselves: an API service (HTTP and conversion), a store or feature service (state and actions), and components (display).',
    'The conversion turns texts into dates, replaces missing values and gives names in your own style.',
    '`httpResource` with `parse` converts and checks when reading.',
    'States as a union type prevent contradictions such as "loading and error at the same time".',
    'After a change, either load again, or take over the answer of the server, or change immediately and undo on an error (optimistic update).',
    'A development server can pass on API calls with `proxyConfig`, so that no CORS is needed.',
  ],
  syntax: [
    {
      title: 'The layers',
      level: 'beginner',
      language: 'typescript',
      code: `import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

interface CourseDto { readonly course_id: number; readonly display_name: string | null; readonly starts_at: string; }   // server
export interface Course { readonly id: number; readonly name: string; readonly start: Date; }                         // application

export const toCourse = (dto: CourseDto): Course => ({
  id: dto.course_id,
  name: dto.display_name ?? 'Untitled course',
  start: new Date(dto.starts_at),
});

@Service()
export class CourseApi {
  private readonly http = inject(HttpClient);
  list(): Observable<readonly Course[]> {
    return this.http.get<readonly CourseDto[]>('/api/courses').pipe(map((all) => all.map(toCourse)));
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Converting at the edge',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { Observable, map, of } from 'rxjs';

interface ProductDto { readonly prod_nm: string; readonly price_paise: number; readonly stock: number | null; }
interface Product { readonly name: string; readonly price: number; readonly available: boolean; }

const toProduct = (dto: ProductDto): Product => ({
  name: dto.prod_nm.trim(),
  price: dto.price_paise / 100,
  available: (dto.stock ?? 0) > 0,
});

@Service()
export class ProductApi {
  private readonly http = inject(HttpClient);
  list(): Observable<readonly Product[]> {
    return this.http.get<readonly ProductDto[]>('/api/products').pipe(map((dtos) => dtos.map(toProduct)));
  }
}

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="load()">Load</button>
    <ul>@for (p of products(); track p.name) { <li>{{ p.name }}, {{ p.price }}, {{ p.available ? 'available' : 'sold out' }}</li> }</ul>
  \`,
})
export class App {
  private readonly api = inject(ProductApi);
  protected readonly products = signal<readonly Product[]>([]);
  protected load(): void { this.api.list().subscribe((products) => this.products.set(products)); }
}

const body: readonly ProductDto[] = [{ prod_nm: ' Lamp ', price_paise: 49900, stock: 3 }, { prod_nm: 'Chair', price_paise: 120050, stock: null }];
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: { handle: () => of(new HttpResponse({ body })) } }] };`,
      output: `[Load]
→ click "Load"
Lamp, 499, available
Chair, 1200.5, sold out`,
      runnable: true,
      steps: [
        'Only `toProduct` knows the names of the server. The template uses `name` and `price`.',
        'The amount arrives in the smallest unit, which avoids rounding errors in transfer.',
        '`null` for the stock is interpreted once in a fixed place.',
        'If the server renames a field, only the DTO and the conversion change.',
      ],
    },
    {
      title: 'Four states of a page',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpErrorResponse, HttpResponse, httpResource } from '@angular/common/http';
import { ApplicationConfig, Component, computed } from '@angular/core';
import { defer, delay, of, switchMap, throwError, timer } from 'rxjs';

interface Order { readonly id: number; }

type View =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'ready'; readonly orders: readonly Order[] };

@Component({
  selector: 'app-root',
  template: \`
    <section [attr.aria-busy]="view().kind === 'loading'">
      @let v = view();
      @switch (v.kind) {
        @case ('loading') { <p>Orders are being loaded</p> }
        @case ('error') { <p role="alert">The orders could not be loaded.</p> }
        @case ('empty') { <p>You have no orders yet.</p> }
        @case ('ready') { <p>{{ v.orders.length }} orders</p> }
        @default never(v);
      }
    </section>
    <button type="button" (click)="orders.reload()">Load again</button>
  \`,
})
export class App {
  protected readonly orders = httpResource<readonly Order[]>(() => '/api/orders');
  protected readonly view = computed<View>(() => {
    if (this.orders.isLoading()) return { kind: 'loading' };
    if (!this.orders.hasValue()) return { kind: 'error' };
    const orders = this.orders.value();
    return orders.length === 0 ? { kind: 'empty' } : { kind: 'ready', orders };
  });
}

let call = 0;
const server = {
  handle: () => defer(() => {
    call++;
    if (call === 1) return timer(100).pipe(switchMap(() => throwError(() => new HttpErrorResponse({ status: 503 }))));
    return of(new HttpResponse({ body: call === 2 ? [] : [{ id: 1 }, { id: 2 }] })).pipe(delay(100));
  }),
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `Orders are being loaded
[Load again]
→ wait 100 ms
The orders could not be loaded.
→ click "Load again"
Orders are being loaded
→ wait 100 ms
You have no orders yet.
→ click "Load again"
Orders are being loaded
→ wait 100 ms
2 orders`,
      runnable: true,
      steps: [
        'The union type allows exactly one state. `orders` exists only in the case "ready".',
        '"Empty" is a state of its own. A blank area would look like an error.',
        '`@default never(v)` reports an error if a new state is not handled.',
        'When reloading, it is often better to leave the old data visible. `orders.status() === "reloading"` distinguishes both cases.',
      ],
    },
    {
      title: 'Changing immediately, undoing on an error',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { Observable, delay, firstValueFrom, of, switchMap, throwError, timer } from 'rxjs';

interface Article { readonly id: number; readonly title: string; readonly liked: boolean; }

@Service()
export class ArticleApi {
  private readonly http = inject(HttpClient);
  setLiked(id: number, liked: boolean): Observable<void> { return this.http.put<void>(\`/api/articles/\${id}/like\`, { liked }); }
}

@Service()
export class ArticleStore {
  private readonly api = inject(ArticleApi);
  private readonly state = signal<readonly Article[]>([{ id: 1, title: 'Signals', liked: false }, { id: 2, title: 'Broken', liked: false }]);
  readonly articles = this.state.asReadonly();
  readonly message = signal('');

  async toggle(id: number): Promise<void> {
    const before = this.state().find((a) => a.id === id);
    if (!before) return;
    this.message.set('');
    this.patch(id, { liked: !before.liked });                           // visible immediately
    try {
      await firstValueFrom(this.api.setLiked(id, !before.liked));
    } catch {
      this.patch(id, { liked: before.liked });                          // undo only this article
      this.message.set('"' + before.title + '" could not be changed');
    }
  }
  private patch(id: number, part: Partial<Article>): void {
    this.state.update((all) => all.map((a) => (a.id === id ? { ...a, ...part } : a)));
  }
}

@Component({
  selector: 'app-root',
  template: \`
    @for (a of store.articles(); track a.id) {
      <button type="button" [attr.aria-pressed]="a.liked" (click)="store.toggle(a.id)">{{ a.title }}: {{ a.liked ? 'liked' : 'not liked' }}</button>
    }
    <p role="status">{{ store.message() }}</p>
  \`,
})
export class App { protected readonly store = inject(ArticleStore); }

const server = {
  handle: (r: HttpRequest<unknown>) => r.url.includes('/2/')
    ? timer(200).pipe(switchMap(() => throwError(() => new HttpErrorResponse({ status: 500 }))))
    : of(new HttpResponse({ status: 204 })).pipe(delay(200)),
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Signals: not liked] [Broken: not liked]
→ click "Signals: not liked"
[Signals: liked] [Broken: not liked]
→ wait 200 ms
(no change)
→ click "Broken: not liked"
[Signals: liked] [Broken: liked]
→ wait 200 ms
[Signals: liked] [Broken: not liked]
"Broken" could not be changed`,
      runnable: true,
      steps: [
        'The interface reacts immediately. The server is asked in the background.',
        'On an error, only the affected article is reset. If the whole old list were restored, other changes made in the meantime would be lost.',
        'PUT with the desired state is idempotent. A request "toggle" would give a wrong result when repeated.',
        'Optimistic updates fit for small, easily reversible actions. For payments, wait for the confirmation.',
      ],
    },
  ],
  lineByLine: [
    { code: 'const toCourse = (dto: CourseDto): Course => ...', note: 'The only place that knows the format of the server.' },
    { code: 'type View = ...', note: 'Exactly one state at a time.' },
    { code: 'orders.reload()', note: 'Loads again without changing the parameters.' },
    { code: 'this.patch(id, { liked: before.liked })', note: 'Undoes the optimistic change.' },
  ],
  realWorld: [
    'Types and services are often generated from an OpenAPI description, and your own conversion lies above it.',
    'Messenger applications show sent messages immediately with the note "is being sent".',
    'Teams work with a simulated API until the real one is finished.',
  ],
  mistakes: [
    { mistake: 'Using DTOs in templates.', fix: 'Convert them at the edge.' },
    { mistake: 'Forgetting the empty state.', fix: 'A white area looks like an error. Show a text and a next step.' },
    { mistake: 'One service for the whole API with a hundred methods.', fix: 'Divide by topic.' },
    { mistake: 'Optimistic updates without undoing.', fix: 'The display shows something that the server does not know.' },
  ],
  bestPractices: [
    'Layers: API service, state, display.',
    'Test conversions with real example responses.',
    'Show loading, empty, error and success for each area.',
    'Agree on the contract with the backend as OpenAPI.',
    'Switch off caches after changes or update them specifically.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a DTO, and why do you convert it into your own model?', answer: 'A DTO describes the data as the server sends it. Your own model suits the application: good names, real dates, no unnecessary fields. Through the conversion at one place, changes of the API do not spread through the application, and special cases such as `null` are handled once.' },
    { level: 'beginner', question: 'Which states should a page that loads data be able to display?', answer: 'Loading, error with the possibility of repeating, empty and success. In addition, refreshing while old data is visible, and partial errors with several sources. The empty state should explain why nothing is there and what can be done.' },
    { level: 'intermediate', question: 'Why should HTTP calls not be in components?', answer: 'Components should display and react to input. If they know addresses and formats, the code cannot be reused, is harder to test, and is repeated in several places. A service can be replaced in tests, and several components share its data. The component then only calls `api.list()` or reads a signal.' },
    { level: 'intermediate', question: 'What is an optimistic update, and when is it suitable?', answer: 'The interface shows the result immediately and sends the request in the background. If it fails, the change is undone and a message appears. It is suitable for frequent, small and reversible actions with a high success rate, such as liking or marking as read. It is unsuitable for payments, for actions with consequences or when the server often refuses.' },
    { level: 'advanced', question: 'How do you deal with several optimistic changes that overlap?', answer: 'Never store a copy of the whole state for undoing, but undo specifically what this one action changed, or keep a list of open changes that is applied to the last confirmed state. Requests for the same object run one after the other with `concatMap` per id, or only the last desired state is sent. Answers must not overwrite newer local changes, so compare versions. In the event of an error, it can be simplest to load the object again. Libraries for server state offer such mechanisms ready-made.' },
    { level: 'scenario', question: 'The backend will be ready only in four weeks, but your team should begin today. How do you work?', answer: 'Agree on the contract first: an OpenAPI file with endpoints, types, error formats and examples, approved by both teams. From it, generate types and a simulated server, for example with Mock Service Worker or Prism. The application uses the real services and only the source is simulated. Also simulate slow answers, errors and empty lists. Contract tests in both pipelines later check that the real API fits the description. Plan time for the connection, since details such as CORS, login and paging only become apparent then.' },
    { level: 'production', question: 'The API is being changed to version 2 with a different format, and both must run in parallel for three months. How do you organise this?', answer: 'Since only the API services know the format, I write a second implementation with its own DTOs and conversion into the same model. An `InjectionToken` or a switch decides per endpoint or user group which one is used. Components and stores remain unchanged. Tests with the same expectations run against both. Introduce the new version gradually, compare error rates and measured values, and keep the possibility of switching back. After the changeover, the old implementation and the switch are deleted, for which a date is planned.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Conversion', task: 'Write DTO, model and conversion for an API with unsuitable names, with tests for `null` and dates.', expected: 'No template contains a name of the server.' },
    { level: 'intermediate', title: 'All states', task: 'Build a list with loading, empty, error and success, which can be switched for demonstration.', expected: 'Every state has a text and a sensible next step.' },
    { level: 'advanced', title: 'Optimistic list', task: 'Build adding and deleting with an immediate display and undoing.', expected: 'Several simultaneous actions with individual errors lead to the right final state.' },
  ],
  quiz: [
    { question: 'Where is the conversion from DTO to model located?', options: ['In the template', 'In the API service at the edge of the application', 'In every component', 'In the router'], answer: 1, explanation: 'So only one place knows the format of the server.' },
    { question: 'Which state is most often forgotten?', options: ['Success', 'Loading', 'Empty', 'Error 500'], answer: 2, explanation: 'An empty list needs an explanation.' },
    { question: 'What is part of every optimistic update?', options: ['Undoing in the event of an error', 'A reload of the page', 'A WebSocket', 'A dialog'], answer: 0, explanation: 'Otherwise the display shows a wrong state.' },
  ],
  diagrams: ['rest-request-lifecycle'],
};
