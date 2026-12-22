import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'dependency-injection',
  title: 'Dependency Injection in Angular',
  level: 'intermediate',
  minutes: 45,
  summary:
    'How Angular creates and hands out services: providers, the injector hierarchy, inject(), injection tokens, scoping and why DI makes code testable.',

  definition: [
    'Dependency injection (DI) is a design pattern where a class receives the objects it depends on from the outside instead of creating them itself. In Angular, the framework’s injectors create services and supply them to components, directives, pipes, other services, guards and interceptors.',
    'You ask for a dependency with `inject(SomeService)`. A provider tells an injector how to create the value for a token (a class or an `InjectionToken`). Services decorated with `@Service()` (Angular 22) or `@Injectable({ providedIn: "root" })` provide themselves in the root injector automatically.',
  ],
  why: [
    'If a component did `new ProductApi(new HttpClient(...))`, it would be tightly coupled to concrete classes, every component would create its own copies, and tests could not substitute a fake API. DI separates "what I need" from "how it is built and shared".',
    'DI gives you sharing (one `CartService` instance for the whole app), scoping (a separate `FormStateService` per editor component), configuration (inject an `API_URL` token) and testability (swap `ProductApi` for a fake in `TestBed` with one provider override).',
  ],
  internals: [
    'Angular has two injector hierarchies. Environment injectors: the platform injector, the root environment injector created by `bootstrapApplication`, and child environment injectors created for lazy-loaded routes that declare `providers`. Element injectors: one per component/directive node that has `providers` or `viewProviders`, following the DOM/component tree.',
    'Resolution: when code calls `inject(Token)`, Angular first walks up the element-injector tree from the requesting node. If no element injector provides the token, it continues with the environment injectors — nearest route injector, then root, then platform. If nothing provides it, the NullInjector throws NG0201 "No provider found". Modifiers change the walk: `{ optional: true }` returns null instead of throwing, `{ self: true }` looks only locally, `{ skipSelf: true }` starts at the parent, `{ host: true }` stops at the host component.',
    'Instances are created lazily on first request and cached per injector. A root service is therefore a singleton for the app; a service listed in a component’s `providers` gets one instance per component instance and is destroyed with it (`DestroyRef`/`ngOnDestroy` run).',
    '`inject()` only works in an injection context: constructors, field initializers, factory functions of providers, and functional guards/resolvers/interceptors. Root-provided services are tree-shakable: if nothing injects them, the bundler removes them.',
  ],
  syntax: [
    {
      title: 'Services, providers and tokens',
      level: 'beginner',
      language: 'typescript',
      code: `import { InjectionToken, Provider, inject, Service } from '@angular/core';

// 1. Root singleton (Angular 22): available everywhere, tree-shakable
@Service()
export class CartService {}

// 2. Injecting it
export class CheckoutPage {
  private readonly cart = inject(CartService);
}

// 3. A token for non-class values
export const API_URL = new InjectionToken<string>('API_URL');

// 4. Providing values
abstract class Logger { abstract log(text: string): void; }
class ConsoleLogger extends Logger { log(text: string) { console.log(text); } }
abstract class OldLogger extends Logger {}
class Clock { constructor(readonly timeZone = 'UTC') {} }

export const providers: Provider[] = [
  { provide: API_URL, useValue: 'https://api.example.com' },
  { provide: Logger, useClass: ConsoleLogger },                     // create this class instead
  { provide: Clock, useFactory: () => new Clock('Asia/Kolkata') },  // call a function
  { provide: OldLogger, useExisting: Logger },                      // the same instance under another name
];`,
    },
  ],
  examples: [
    {
      title: 'A shared service injected into two components',
      level: 'beginner',
      language: 'typescript',
      filename: 'cart.service.ts',
      code: `import { Component, computed, inject, Service, signal } from '@angular/core';

@Service()
export class CartService {
  readonly #items = signal<string[]>([]);
  readonly items = this.#items.asReadonly();
  readonly count = computed(() => this.#items().length);

  add(item: string): void {
    this.#items.update((list) => [...list, item]);
  }
}

@Component({
  selector: 'app-product',
  template: \`<button type="button" (click)="cart.add('Angular book')">Add to cart</button>\`,
})
export class ProductCard {
  protected readonly cart = inject(CartService);
}

@Component({
  selector: 'app-header',
  template: \`<span>Cart ({{ cart.count() }})</span>\`,
})
export class Header {
  protected readonly cart = inject(CartService);
}`,
      output: `Header shows "Cart (0)"; after clicking "Add to cart" twice it shows "Cart (2)".`,
      steps: [
        '`@Service()` registers `CartService` in the root environment injector.',
        'Both components call `inject(CartService)`; Angular finds no element provider and resolves from root.',
        'They receive the same instance, so a change made by `ProductCard` is visible in `Header`.',
      ],
    },
    {
      title: 'Configuration with an InjectionToken and environment-specific values',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.config.ts',
      code: `import { ApplicationConfig, InjectionToken, inject, Service } from '@angular/core';
import { HttpClient, provideHttpClient, withFetch } from '@angular/common/http';

export interface AppConfig {
  apiUrl: string;
  pageSize: number;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withFetch()),
    { provide: APP_CONFIG, useValue: { apiUrl: '/api/v1', pageSize: 20 } },
  ],
};

@Service()
export class StudentApi {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  list(page = 0) {
    return this.http.get<unknown[]>(\`\${this.config.apiUrl}/students\`, {
      params: { page, size: this.config.pageSize },
    });
  }
}`,
      steps: [
        '`InjectionToken<AppConfig>` gives a typed key for a plain object (interfaces do not exist at runtime, so they cannot be tokens).',
        'The value is provided once in `appConfig`; tests or other environments can provide a different value.',
        '`StudentApi` depends on the token, not on a hard-coded URL.',
      ],
    },
    {
      title: 'Scoped providers and testing with overrides',
      level: 'advanced',
      language: 'typescript',
      filename: 'editor.ts',
      code: `import { Component, inject, Service, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

/** Not provided in root: each editor gets its own draft state. */
@Service({ autoProvided: false })
export class DraftState {
  readonly text = signal('');
  readonly dirty = signal(false);
  edit(value: string) {
    this.text.set(value);
    this.dirty.set(true);
  }
}

@Component({
  selector: 'app-editor',
  providers: [DraftState], // one instance per <app-editor>, destroyed with it
  template: \`<textarea [value]="draft.text()" (input)="onInput($event)"></textarea>
             @if (draft.dirty()) { <span>Unsaved changes</span> }\`,
})
export class Editor {
  protected readonly draft = inject(DraftState);
  protected onInput(e: Event) {
    this.draft.edit((e.target as HTMLTextAreaElement).value);
  }
}

// Test: replace the dependency with a fake
describe('Editor', () => {
  it('shows the unsaved flag', async () => {
    const fake = { text: signal('hi'), dirty: signal(true), edit: () => {} };
    TestBed.overrideComponent(Editor, {
      set: { providers: [{ provide: DraftState, useValue: fake }] },
    });
    const fixture = TestBed.createComponent(Editor);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Unsaved changes');
  });
});`,
      steps: [
        '`autoProvided: false` stops `DraftState` from being registered in root.',
        '`providers: [DraftState]` on the component creates an element injector, so two editors on the page have independent drafts.',
        'Child components of an editor that inject `DraftState` get that editor’s instance (resolution stops at the nearest provider).',
        'In the test, overriding the component’s providers swaps in a fake without touching the component code.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private readonly cart = inject(CartService);', note: '`inject()` in a field initializer runs in the injection context during construction. Prefer it over constructor parameters in modern Angular.' },
    { code: "new InjectionToken<AppConfig>('APP_CONFIG')", note: 'The description string helps error messages; the generic types what `inject()` returns.' },
    { code: '{ provide: Logger, useClass: ConsoleLogger }', note: 'Consumers ask for `Logger` but receive a `ConsoleLogger` — depending on an abstraction.' },
    { code: 'providers: [DraftState]', note: 'Component-level provider: new instance per component, scoped to its subtree.' },
  ],
  realWorld: [
    'HTTP: `provideHttpClient(withInterceptors([authInterceptor]))` registers HttpClient and functional interceptors; each interceptor uses `inject(AuthService)` to read the token.',
    'Feature isolation: a lazy `admin` route declares `providers: [AdminApi, AdminStore]`, creating a route environment injector so these services are only created when the admin area loads.',
    'Testing at scale: `TestBed.configureTestingModule({ providers: [{ provide: StudentApi, useValue: fakeApi }] })` lets thousands of component tests run without a backend.',
  ],
  mistakes: [
    { mistake: 'Adding a root service to a component’s `providers` array by habit.', fix: 'That creates a second, separate instance for that component tree. Only list providers on a component when you want a scoped instance.' },
    { mistake: 'Calling `inject()` inside a method, `setTimeout` or `ngOnInit` and getting NG0203.', fix: 'Call it in a field initializer or constructor, or use `runInInjectionContext(injector, …)`.' },
    { mistake: 'Using an interface as a token: `inject(AppConfig)`.', fix: 'Interfaces are erased at runtime. Use an `InjectionToken<AppConfig>` or an abstract class.' },
    { mistake: 'Circular dependencies (A injects B and B injects A) causing NG0200.', fix: 'Extract the shared logic into a third service or rethink responsibilities.' },
  ],
  bestPractices: [
    'Use `@Service()` (or `providedIn: "root"`) for app-wide singletons; it is tree-shakable.',
    'Use `inject()` rather than constructor parameters for clearer, inheritance-friendly code.',
    'Use `InjectionToken` for configuration and non-class values.',
    'Scope stateful services to the component or route that owns the state.',
    'Depend on abstractions (abstract classes or tokens) where you expect multiple implementations or test fakes.',
    'Write `provideFeature()` functions to bundle related providers for consumers.',
  ],
  interview: [
    { level: 'beginner', question: 'What is dependency injection and why does Angular use it?', answer: 'Dependency injection means a class receives its dependencies from an external system instead of creating them. Angular’s injector creates services and gives them to components and other classes that ask with `inject()`. This makes code loosely coupled, lets one instance be shared across the app, allows different scopes, and makes testing easy because dependencies can be replaced with fakes.' },
    { level: 'beginner', question: "What does providedIn: 'root' (or @Service()) mean?", answer: 'It registers the service with the application’s root environment injector, so there is a single shared instance for the whole app, created lazily the first time it is injected. It is also tree-shakable: if no code injects it, it is removed from the bundle.' },
    { level: 'intermediate', question: 'Explain the injector hierarchy.', answer: 'There are element injectors, created for components and directives that declare providers, and environment injectors: root, child injectors for lazy routes with providers, and the platform injector. Resolution starts at the requesting element and walks up element injectors; if not found, it walks up environment injectors to root and platform; if still not found it throws NG0201. The nearest provider wins.' },
    { level: 'intermediate', question: 'Difference between useClass, useValue, useFactory and useExisting?', answer: '`useClass` creates an instance of a (possibly different) class for the token. `useValue` provides a ready-made value such as a config object. `useFactory` calls a function (which may use `inject()`) to compute the value. `useExisting` makes a token an alias of another token, so both resolve to the same instance.' },
    { level: 'advanced', question: 'How do you give each instance of a component its own service instance?', answer: 'List the service in the component’s `providers` array (and do not auto-provide it in root, e.g. `@Service({ autoProvided: false })`). Angular creates an element injector for each component instance, so each gets a separate service instance that is shared with its children and destroyed with the component.' },
    { level: 'scenario', question: 'Two parts of the app show different cart counts even though both inject CartService. What happened?', answer: 'There are two instances. Most likely CartService is listed in the `providers` of a component or a lazy route, which creates a separate instance for that subtree, while the rest of the app uses the root instance. Remove the extra provider so everything resolves to the root singleton, and check for duplicate registrations in route configs.' },
    { level: 'production', question: 'How would you provide different implementations per environment, e.g. a real payment gateway in production and a mock in development?', answer: 'Define an abstract class or `InjectionToken<PaymentGateway>` and provide it with `useFactory` or `useClass` based on build-time environment configuration, e.g. in `app.config.ts`: `{ provide: PaymentGateway, useClass: environment.production ? StripeGateway : MockGateway }`. Consumers only inject `PaymentGateway`, so no component changes. Keep secrets on the server, never in the Angular bundle.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Shared notification service', task: 'Create a `NotificationService` with a `messages` signal and `push(message)`. Show messages in a toast component and push from two different components.', expected: 'Both components affect the same list, proving the singleton.' },
    { level: 'intermediate', title: 'Config token', task: 'Introduce an `APP_CONFIG` InjectionToken with `apiUrl` and use it in an API service. Provide a different value in a unit test.', expected: 'The test asserts requests go to the test URL using `HttpTestingController`.' },
    { level: 'advanced', title: 'Scoped state', task: 'Build a page with three independent "todo list" widgets, each using its own `TodoState` provided at component level, plus a shared root `StatsService` that counts all todos.', expected: 'Widgets have independent lists while the global stat counts across all of them.' },
  ],
  quiz: [
    { question: 'Where does Angular look first when a component calls inject(X)?', options: ['The root injector', 'The component’s own element injector', 'The platform injector', 'The NullInjector'], answer: 1, explanation: 'Resolution starts at the requesting node and walks up.' },
    { question: 'Which provider makes one token an alias for another?', options: ['useValue', 'useClass', 'useExisting', 'useFactory'], answer: 2, explanation: 'useExisting resolves to the instance of the target token.' },
    { question: 'Why can’t an interface be an injection token?', options: ['Interfaces are erased at runtime', 'Interfaces cannot have methods', 'Angular forbids interfaces', 'Tokens must be strings'], answer: 0, explanation: 'Use an InjectionToken or abstract class instead.' },
  ],
  diagrams: ['angular-di'],
};
