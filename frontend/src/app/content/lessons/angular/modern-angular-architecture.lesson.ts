import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'modern-angular-architecture',
  title: 'Modern Angular Architecture',
  level: 'advanced',
  minutes: 25,
  summary: 'An application with the means of Angular 22 as a whole: topics, signals for state, functions instead of classes, resources, and clear data flow.',

  definition: [
    'Modern Angular architecture combines: standalone components by topic, signals for state, functional interfaces for configuration, and loading code where it is needed.',
  ],
  why: [
    'The individual parts are simple. The benefit arises only if they follow the same principles in the whole application.',
  ],
  internals: [
    'Data flow: source (server, URL, user) → state (signals, resources) → derived (`computed`) → template → event → method of the store.',
    'Functions instead of classes: guards, resolvers, interceptors, validators and `provideX()` for configuration.',
    'A topic exports routes and perhaps a `provideOrders()` function. Its internals remain hidden.',
    'Read with `httpResource`, write with methods that use `HttpClient` and then reload.',
    'Derived instead of synchronised: `computed` and `linkedSignal`. `effect` is only for things outside Angular, such as storage or logging.',
    'The render mode is chosen per route, and heavy parts are deferred with `@defer`.',
    'Types with exclusive states instead of several flags.',
    'Boundaries are checked automatically, and decisions are recorded briefly (ADR).',
  ],
  syntax: [
    {
      title: 'Principles in code',
      level: 'intermediate',
      language: 'typescript',
      code: `import { EnvironmentProviders, InjectionToken, inject, makeEnvironmentProviders } from '@angular/core';
import { Routes } from '@angular/router';

export interface OrdersConfig { readonly pageSize: number; }
export const ORDERS_CONFIG = new InjectionToken<OrdersConfig>('ORDERS_CONFIG', { factory: () => ({ pageSize: 20 }) });

/** The public interface of a topic: one function for configuration, one list of routes. */
export const provideOrders = (config: Partial<OrdersConfig>): EnvironmentProviders =>
  makeEnvironmentProviders([{ provide: ORDERS_CONFIG, useValue: { pageSize: 20, ...config } }]);

export const ordersRoutes: Routes = [{ path: '', title: 'Orders', children: [] }];
export const pageSize = (): number => inject(ORDERS_CONFIG).pageSize;`,
    },
  ],
  examples: [
    {
      title: 'One direction for data',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, inject, input, output, signal } from '@angular/core';

interface Task { readonly id: number; readonly title: string; readonly done: boolean; }

@Service()
export class TaskStore {                                                             // state
  private readonly tasks = signal<readonly Task[]>([{ id: 1, title: 'Plan', done: false }, { id: 2, title: 'Build', done: false }]);
  readonly all = this.tasks.asReadonly();
  readonly progress = computed(() => \`\${this.tasks().filter((t) => t.done).length} of \${this.tasks().length}\`);      // derived
  toggle(id: number): void { this.tasks.update((all) => all.map((t) => (t.id === id ? { ...t, done: !t.done } : t))); }
}

@Component({ selector: 'app-task', template: \`<button type="button" [attr.aria-pressed]="task().done" (click)="toggled.emit(task().id)">{{ task().title }}{{ task().done ? ' (done)' : '' }}</button>\` })
export class TaskItem { readonly task = input.required<Task>(); readonly toggled = output<number>(); }     // display

@Component({
  selector: 'app-root',
  imports: [TaskItem],
  template: \`<p role="status">{{ store.progress() }}</p> @for (task of store.all(); track task.id) { <app-task [task]="task" (toggled)="store.toggle($event)" /> }\`,
})
export class App { protected readonly store = inject(TaskStore); }                   // connection`,
      output: `0 of 2
[Plan] [Build]
→ click "Plan"
1 of 2
[Plan (done)] [Build]`,
      runnable: true,
      steps: [
        'Data flow downwards through inputs, events upwards through outputs.',
        'The progress is not stored but derived. It can never be wrong.',
        'The display component knows no store and can be used anywhere.',
      ],
    },
    {
      title: 'A topic with resource, URL and writing',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpRequest, HttpResponse, httpResource } from '@angular/common/http';
import { ApplicationConfig, Component, Service, computed, inject, input, signal } from '@angular/core';
import { Router, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { delay, firstValueFrom, of } from 'rxjs';

interface Order { readonly id: number; readonly customer: string; readonly paid: boolean; }

// Imitates the server
let data: Order[] = [{ id: 1, customer: 'Asha', paid: false }, { id: 2, customer: 'Ben', paid: true }];
const handle = (req: HttpRequest<unknown>) => {
  console.log(req.method, req.urlWithParams);
  if (req.method === 'POST') data = data.map((o) => (req.url.includes(\`/\${o.id}/\`) ? { ...o, paid: true } : o));
  const open = req.params.get('open') === 'true';
  return of(new HttpResponse({ body: req.method === 'GET' ? data.filter((o) => !open || !o.paid) : null })).pipe(delay(300));
};

@Service({ autoProvided: false })
export class OrdersStore {
  private readonly http = inject(HttpClient);
  readonly onlyOpen = signal(false);
  private readonly resource = httpResource<readonly Order[]>(() => ({ url: '/api/orders', params: { open: this.onlyOpen() } }), { defaultValue: [] });

  /** One state with exclusive cases for the template. */
  readonly view = computed(() => {
    if (this.resource.error()) return { kind: 'failed' } as const;
    if (this.resource.isLoading() && this.resource.value().length === 0) return { kind: 'loading' } as const;
    return { kind: 'ready', orders: this.resource.value() } as const;
  });
  async pay(id: number): Promise<void> {
    await firstValueFrom(this.http.post(\`/api/orders/\${id}/payment\`, null));
    this.resource.reload();                                                       // the server remains the truth
  }
}

@Component({
  selector: 'app-orders',
  providers: [OrdersStore],
  template: \`
    <button type="button" (click)="filter()">{{ store.onlyOpen() ? 'Show all' : 'Show open' }}</button>
    @let view = store.view();
    @switch (view.kind) {
      @case ('loading') { <p role="status">loading</p> }
      @case ('failed') { <p role="alert">not available</p> }
      @case ('ready') { @for (o of view.orders; track o.id) { <p>{{ o.customer }} @if (o.paid) { paid } @else { <button type="button" (click)="store.pay(o.id)">Pay</button> }</p> } @empty { <p>nothing open</p> } }
    }
  \`,
})
export class Orders {
  readonly open = input<string>();                                                // from the URL
  protected readonly store = inject(OrdersStore);
  private readonly router = inject(Router);
  protected filter(): void {
    const onlyOpen = !this.store.onlyOpen();
    this.store.onlyOpen.set(onlyOpen);
    void this.router.navigate([], { queryParams: { open: onlyOpen || null } });
  }
}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: '', component: Orders }], withHashLocation(), withComponentInputBinding()), { provide: HttpBackend, useValue: { handle } }],
};`,
      output: `console: GET /api/orders?open=false
[Show open]
loading
→ wait 300 ms
Asha [Pay]
Ben paid
→ click "Pay"
console: POST /api/orders/1/payment
→ wait 300 ms
console: GET /api/orders?open=false
→ wait 300 ms
Asha paid
→ click "Show open"
console: GET /api/orders?open=true
[Show all]
loading
→ wait 300 ms
nothing open`,
      runnable: true,
      steps: [
        'Reading is declarative: the resource follows `onlyOpen`. Writing is a method and ends with reloading.',
        'The template knows exactly three states and cannot display "loading" and "error" at the same time.',
        'While reloading, the old list remains visible, which avoids flickering.',
        'The store belongs to the page. When it is left, the store and its requests end.',
      ],
    },
    {
      title: 'Replacing synchronising effects',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, effect, inject, linkedSignal, signal } from '@angular/core';

interface Product { readonly id: number; readonly name: string; readonly sizes: readonly string[]; }
const products: readonly Product[] = [{ id: 1, name: 'Shirt', sizes: ['S', 'M'] }, { id: 2, name: 'Shoe', sizes: ['40', '41'] }];

/** Wrong: effects keep copies in step. Between them, there are contradictory states. */
@Service()
export class SyncedByEffects {
  readonly productId = signal(1);
  readonly product = signal(products[0]);
  readonly size = signal('S');
  constructor() {
    effect(() => { this.product.set(products.find((p) => p.id === this.productId())!); });
    effect(() => { this.size.set(this.product().sizes[0]); });
  }
}

/** Right: one source, the rest is derived. The size may be changed, but resets with the product. */
@Service()
export class Derived {
  readonly productId = signal(1);
  readonly product = computed(() => products.find((p) => p.id === this.productId())!);
  readonly size = linkedSignal(() => this.product().sizes[0]);
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="change()">Other product</button> <p>{{ right.product().name }} {{ right.size() }}</p>\` })
export class App {
  private readonly wrong = inject(SyncedByEffects);
  protected readonly right = inject(Derived);
  constructor() { effect(() => console.log('save in storage:', this.right.size())); }       // a legitimate effect: leaves Angular

  protected change(): void {
    this.right.size.set('M');
    this.wrong.productId.set(2);
    this.right.productId.set(2);
    console.log('effects:', this.wrong.product().name, this.wrong.size());                 // still the old state
    console.log('derived:', this.right.product().name, this.right.size());
  }
}`,
      output: `console: save in storage: S
[Other product]
Shirt S
→ click "Other product"
console: effects: Shirt S
console: derived: Shoe 40
console: save in storage: 40
Shoe 40`,
      runnable: true,
      steps: [
        'With effects, product and size are outdated immediately after the change. Code that reads now calculates with wrong values.',
        'Derived values are right at any time, without additional runs.',
        '`effect` is suitable for leaving Angular: storage, analysis, libraries without signals.',
        'A rule for reviews: an effect that sets a signal needs a justification.',
      ],
    },
  ],
  lineByLine: [
    { code: 'provideOrders({ pageSize: 50 })', note: 'Configuration of a topic as a function.' },
    { code: 'httpResource(() => ...)', note: 'Declarative reading, follows signals.' },
    { code: 'resource.reload()', note: 'After writing, fetch the truth from the server.' },
    { code: 'linkedSignal(() => ...)', note: 'Derived but changeable.' },
  ],
  realWorld: [
    'New projects with Angular 22.',
    'Target picture for the migration of older applications.',
    'This learning platform: signals, standalone, prerendered lessons.',
  ],
  mistakes: [
    { mistake: 'Effects to keep signals in step.', fix: 'Use `computed` or `linkedSignal`.' },
    { mistake: 'A layer for every eventuality.', fix: 'Begin simply and add only with a reason.' },
    { mistake: 'Taking over every new function immediately, even as a preview.', fix: 'Use stable parts in production, encapsulate previews.' },
    { mistake: 'Using signals for events.', fix: 'Use outputs, methods or RxJS.' },
  ],
  bestPractices: [
    'One direction: state, derived, template, event.',
    'Read declaratively, write with methods.',
    'Small public interfaces per topic.',
    'Make impossible states impossible in the type.',
    'Record important decisions with the reason.',
  ],
  interview: [
    { level: 'beginner', question: 'What characterises a modern Angular application?', answer: 'Standalone components without NgModules, signals for state, `input()` and `output()`, the blocks `@if` and `@for`, functions for guards and interceptors, `inject()`, lazily loaded topics and zoneless change detection.' },
    { level: 'beginner', question: 'How does data flow in such an application?', answer: 'State is in signals in services or components. `computed` derives values from it, and the template displays them. Events call methods that change the state. Data goes downwards through inputs and events upwards through outputs. So it is always clear where a change comes from.' },
    { level: 'intermediate', question: 'When is effect() appropriate, and when not?', answer: 'Appropriate for effects outside of the signals: writing to `localStorage`, logging, controlling a library or drawing on a canvas. Not appropriate for setting other signals to derived values, for which `computed` and `linkedSignal` exist. Effects run later, so in between there would be contradictory states, and chains of them are hard to follow.' },
    { level: 'intermediate', question: 'How do you separate reading and writing data?', answer: 'Reading is declarative with `httpResource`: the parameters are signals, and Angular loads, cancels and renews. Writing is an action with a defined moment: a method sends the request with `HttpClient`, handles errors and then reloads the resource or updates it with the answer. A resource is not suitable for writing, since it can be executed repeatedly or cancelled.' },
    { level: 'advanced', question: 'How do you decide whether a new Angular function such as a developer preview should be used in production?', answer: 'I look at the status: stable, developer preview or experimental. The last two can change without a main version. I ask which problem it solves and what the alternative costs. If it is attractive but not stable, I encapsulate it in one place, such as a service with my own interface, so that changes remain local. A good candidate is a small isolated area with tests. I check the announcement of when it will become stable, and whether our update rhythm matches. For central parts such as forms or state management, I wait for stability. I record the decision with a date for review.' },
    { level: 'scenario', question: 'A new application starts with six developers. Which architecture decisions do you make in the first week, and which deliberately later?', answer: 'Early: topics and their boundaries, folder structure with lint rules, strict types, formatting, pipeline with tests, sign-in and error handling, contract with the API with generated types, design system or library, accessibility, and target values for loading time. These are expensive to add later. Later: a state library, micro frontends, SSR if it is not clearly necessary, complicated caching, and own abstractions, because their need only becomes apparent with real requirements. Build one topic completely through all layers as an example, and let others copy it. Write down each decision on half a page with the reason and the condition for reconsidering it.' },
    { level: 'production', question: 'An application was built "modern" with signals, but there are 180 effects, and nobody can explain why values change. How do you bring order into it?', answer: 'Categorise the effects: those that set signals and those that act outwards. The first are the problem. For each, ask: is the value derived? Then `computed`. Can it be changed by the user? Then `linkedSignal`. Is it a reaction to an action of the user? Then the code belongs in the method of the event. Is it loading? Then a resource. Begin with the longest chains, because each removed link simplifies several. Secure the visible behaviour with tests before. Introduce a lint rule or a review rule, and show the decrease in numbers. What finally remains are a few effects with names and comments. Train the team with the examples from your own code.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Building a topic', task: 'Build a topic with routes, store, resource, two display components and a `provideX` function.', expected: 'Outside, only the routes and the function are known.' },
    { level: 'intermediate', title: 'Removing effects', task: 'Find three effects that set signals, in your project or an example, and replace them.', expected: 'The behaviour remains, and intermediate states disappear.' },
    { level: 'advanced', title: 'Architecture decision', task: 'Write a decision record for "signals service or SignalStore" with context, options, decision and consequences.', expected: 'An outsider understands the reason.' },
  ],
  quiz: [
    { question: 'What is effect() suitable for?', options: ['For derived values', 'For effects outside of the signals, such as storage', 'For loading with parameters', 'For templates'], answer: 1, explanation: 'Derived values belong in `computed`.' },
    { question: 'What happens after a successful write?', options: ['Nothing', 'The page is reloaded', 'The resource is reloaded or updated with the answer', 'The store is deleted'], answer: 2, explanation: 'The server remains the truth.' },
    { question: 'What should a topic make public?', options: ['All its files', 'Its store and all types', 'Its routes and a small interface', 'Nothing'], answer: 2, explanation: 'The rest can then be changed freely.' },
  ],
  diagrams: ['angular-architecture'],
};
