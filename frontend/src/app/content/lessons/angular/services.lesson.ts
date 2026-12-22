import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'services',
  title: 'Services',
  level: 'intermediate',
  minutes: 25,
  summary: 'Classes for logic, data and state outside components: @Service and @Injectable, one responsibility per service, and stateless versus stateful services.',

  definition: [
    'A service is a class that Angular creates and passes to those who need it. It contains logic that does not belong to the display.',
    'Since Angular 22, `@Service()` marks such a class. `@Injectable({ providedIn: "root" })` is the older form and remains valid.',
  ],
  why: [
    'Components should display and react. Calculating prices, accessing the server or checking permissions should be possible without a component.',
    'What lies in a service can be used by many and tested without a page.',
  ],
  internals: [
    'Angular creates a service only when it is requested for the first time. Afterwards everybody receives the same instance.',
    'A service that is never requested is removed from the bundle when building.',
    '`@Service()` provides in `root` by itself. With `@Service({ autoProvided: false })`, you provide it yourself, for example in a component.',
    '`@Injectable` has further options such as `useFactory` and `providedIn: "platform"`, and permits injection through the constructor.',
    'Stateless services contain only functions, such as formatting or access to an API. Stateful ones hold data, usually in signals.',
    'In a service, `inject()` works in field initial values and in the constructor, but not in ordinary methods.',
    'Services implement `OnDestroy` or use `DestroyRef` if they have to clean up.',
  ],
  syntax: [
    {
      title: 'Declaring and using',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Injectable, Service, inject, signal } from '@angular/core';

@Service()                                            // one instance for the application
export class Clock {
  now(): Date { return new Date(); }
}

@Service({ autoProvided: false })                     // must be provided by somebody
export class Selection { readonly id = signal<number | null>(null); }

@Injectable({ providedIn: 'root' })                   // older form with the same effect as @Service()
export class LegacyClock {}

@Component({ selector: 'app-demo', providers: [Selection], template: '' })
export class Demo {
  private readonly clock = inject(Clock);
  protected readonly selection = inject(Selection);   // own instance of this component
}`,
    },
  ],
  examples: [
    {
      title: 'Taking logic out of a component',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, inject, signal } from '@angular/core';

@Service()
export class PriceCalculator {                        // stateless: same input, same result
  private readonly taxRate = 0.18;
  gross(net: number, quantity = 1): number {
    if (net < 0 || quantity < 1) throw new RangeError('Invalid price or quantity');
    return Math.round(net * quantity * (1 + this.taxRate) * 100) / 100;
  }
}

@Component({
  selector: 'app-root',
  template: \`
    <p>{{ quantity() }} pieces: {{ calculator.gross(99.99, quantity()) }} ₹</p>
    <button type="button" (click)="quantity.set(quantity() + 1)">More</button>
  \`,
})
export class App {
  protected readonly calculator = inject(PriceCalculator);
  protected readonly quantity = signal(1);
}`,
      output: `1 pieces: 117.99 ₹
[More]
→ click "More"
2 pieces: 235.98 ₹`,
      runnable: true,
      steps: [
        'The service knows the tax and checks the input. The component only displays.',
        'It can be tested with `new PriceCalculator().gross(100)`, entirely without Angular.',
        'A further page with prices uses the same rule.',
        'For a function without dependencies, a normal exported function would also be enough. A service is useful as soon as something is to be injected or replaced.',
      ],
    },
    {
      title: 'Dividing a service that does too much',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, Service, computed, inject, signal } from '@angular/core';

interface User { readonly name: string; readonly roles: readonly string[]; }

// 1. Access to the server: stateless
@Service()
export class AuthApi {
  async login(name: string, password: string): Promise<User> {
    await new Promise((r) => setTimeout(r, 100));
    if (password !== 'secret') throw new Error('Wrong name or password');
    return { name, roles: name === 'Asha' ? ['admin'] : [] };
  }
}

// 2. State: who is logged in?
@Service()
export class Session {
  private readonly current = signal<User | null>(null);
  readonly user = this.current.asReadonly();
  readonly isAdmin = computed(() => this.current()?.roles.includes('admin') ?? false);
  start(user: User): void { this.current.set(user); }
  end(): void { this.current.set(null); }
}

// 3. Process: combines both
@Service()
export class Login {
  private readonly api = inject(AuthApi);
  private readonly session = inject(Session);
  readonly error = signal('');
  async run(name: string, password: string): Promise<void> {
    this.error.set('');
    try { this.session.start(await this.api.login(name, password)); }
    catch (e) { this.error.set((e as Error).message); }
  }
}

// 4. Cleanup in a service
@Service()
export class IdleTimer {
  private readonly session = inject(Session);
  constructor() {
    const timer = setInterval(() => { if (this.session.user()) { console.log('idle: session ended'); this.session.end(); } }, 5000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}

@Component({
  selector: 'app-root',
  template: \`
    <p>{{ session.user()?.name ?? 'guest' }} {{ session.isAdmin() ? '(admin)' : '' }}</p>
    @if (login.error(); as e) { <p role="alert">{{ e }}</p> }
    <button type="button" (click)="login.run('Asha', 'wrong')">Wrong password</button>
    <button type="button" (click)="login.run('Asha', 'secret')">Sign in</button>
  \`,
})
export class App {
  protected readonly session = inject(Session);
  protected readonly login = inject(Login);
  constructor() { inject(IdleTimer); }               // requesting it starts it
}`,
      output: `guest
[Wrong password] [Sign in]
→ click "Wrong password"
(no change)
→ wait 100 ms
Wrong name or password
→ click "Sign in"
(no change)
→ wait 100 ms
Asha (admin)
→ wait 5000 ms
console: idle: session ended
guest`,
      runnable: true,
      steps: [
        'The access to the server, the state and the process have different reasons to change, so they are three services.',
        'A header component needs only `Session` and not the login process.',
        '`IdleTimer` is created only because somebody requests it. Its timer ends with the application.',
        'The checking of the password naturally takes place on the server. Here the function replaces it.',
      ],
    },
    {
      title: 'Where inject() may be called',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, EnvironmentInjector, Service, inject, runInInjectionContext, signal } from '@angular/core';

@Service()
export class Logger { log(text: string): void { console.log('[log]', text); } }

@Service()
export class Reports {
  private readonly injector = inject(EnvironmentInjector);          // right: field

  wrong(): void { inject(Logger).log('never reached'); }            // wrong: later, in a method

  // Right, if it must be decided later
  later(): void { runInInjectionContext(this.injector, () => inject(Logger).log('later, with a context')); }
  alsoLater(): void { this.injector.get(Logger).log('direct access to the injector'); }

  async afterAwait(): Promise<void> {
    await Promise.resolve();
    inject(Logger);                                                 // the context is lost after await
  }
}

// A reusable function: callable only where inject() is allowed
export function injectLog(prefix: string): (text: string) => void {
  const logger = inject(Logger);
  return (text) => logger.log(prefix + ': ' + text);
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="run()">Run</button> {{ done() }}\` })
export class App {
  private readonly reports = inject(Reports);
  private readonly log = injectLog('App');
  protected readonly done = signal('');

  protected async run(): Promise<void> {
    this.log('start');
    try { this.reports.wrong(); } catch (e) { console.log((e as Error).message.slice(0, 6)); }
    this.reports.later();
    this.reports.alsoLater();
    await this.reports.afterAwait().catch((e: Error) => console.log('after await:', e.message.slice(0, 6)));
    this.done.set('done');
  }
}`,
      output: `[Run]
→ click "Run"
console: [log] App: start
console: NG0203
console: [log] later, with a context
console: [log] direct access to the injector
console: after await: NG0203
[Run] done`,
      runnable: true,
      steps: [
        'NG0203 means: `inject()` was called outside an injection context.',
        'Allowed are constructor, field initial values, factories of providers, and functions such as guards and interceptors, always only until the first `await`.',
        'A helper such as `injectLog` combines `inject` with logic. By convention its name begins with `inject`.',
        'The simplest solution is nearly always: inject at the beginning and store in a field.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Service()', note: 'Available everywhere, created on first use.' },
    { code: 'private readonly api = inject(AuthApi)', note: 'Dependencies as fields at the beginning of the class.' },
    { code: 'readonly user = this.current.asReadonly()', note: 'State can be read but not changed.' },
    { code: 'inject(DestroyRef).onDestroy(…)', note: 'Cleanup in a service too.' },
  ],
  realWorld: [
    'Typical: API access, session, shopping cart, notifications, permissions, analytics, local storage.',
    'Spring (`@Service`) and NestJS (`@Injectable`) work on the same principle on the server.',
    'Feature folders often contain `orders-api.ts`, `orders-store.ts` and the pages.',
  ],
  mistakes: [
    { mistake: 'A `CommonService` or `UtilsService` with 60 methods.', fix: 'Divide by subject. Pure functions need no service.' },
    { mistake: 'Creating with `new`: `new AuthApi()`.', fix: 'Then everybody has their own instance, and replacing in tests does not work. Use `inject`.' },
    { mistake: 'A service that knows components or the DOM.', fix: 'Services offer state and methods. Components display.' },
    { mistake: '`inject()` in a method or after `await`.', fix: 'Inject in a field.' },
    { mistake: 'Subscriptions in global services without cleanup.', fix: 'They live as long as the application. Create them deliberately, and only once.' },
  ],
  bestPractices: [
    'A service has one reason to change.',
    'Keep access to the server and state separate.',
    'Keep state private, and expose signals for reading.',
    'Name services by their task: `OrderStore`, `PriceCalculator`.',
    'New singletons with `@Service()`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a service in Angular, and what is it for?', answer: 'A class with logic, data access or shared state, created and passed on by dependency injection. Components obtain it with `inject(OrderApi)`. So components remain small, logic can be used several times and tested without a page. Usually there is one instance for the whole application.' },
    { level: 'beginner', question: 'What is the difference between @Service() and @Injectable()?', answer: '`@Service()` exists since Angular 22 and is the short form for the most frequent case: a singleton in `root` whose dependencies come with `inject()`. `@Injectable({ providedIn: "root" })` has the same effect. `@Injectable` additionally supports other scopes, factories such as `useFactory`, and dependencies through the constructor. Existing code need not be changed.' },
    { level: 'intermediate', question: 'What is the difference between stateless and stateful services?', answer: 'A stateless service contains only functions: the result depends on the parameters. It may exist once or several times without any difference. A stateful one holds data, so it matters how many instances there are and how long they live. State for the entire application belongs in `root`, state of a page in the providers of the route or component. Stateful services should keep their data private and tests should create a fresh instance each time.' },
    { level: 'intermediate', question: 'Where can inject() be called?', answer: 'In an injection context: in the constructor and in field initial values of classes created by Angular, in factories of providers and tokens, and in functional guards, resolvers and interceptors. Not in event handlers, lifecycle hooks, callbacks or after an `await`, where NG0203 is thrown. If it is needed later, store the injector and use `runInInjectionContext`. Usually, injecting into a field is the better solution.' },
    { level: 'advanced', question: 'How do you decide whether logic belongs in a plain function, a service or a component?', answer: 'Does it need neither dependencies nor state, then a pure function is enough: simplest to test and removable when building. Does it need other services, configuration or state, or must it be replaceable, then a service. Does it concern only the display of one component, such as opened or closed, it remains there. For logic repeated in components that needs signals and cleanup, a function such as `injectPagination()` is suitable. The mistake in both directions is dogma: a service for `add(a, b)` is as wrong as business rules in a click handler.' },
    { level: 'scenario', question: 'A UserService has 900 lines: HTTP calls, the current user, permissions, avatar upload and settings. How do you split it?', answer: 'First group the methods by what changes together and who uses them. Then create `UserApi` (HTTP only), `Session` (current user as a signal), `Permissions` (derived from the session) and `AvatarUpload`. The old `UserService` first remains and passes calls on, marked with `@deprecated`, so users can be converted one by one. Avoid cycles: `Session` knows nothing of `Permissions`. Move the tests along. Finally, remove the old one when nobody uses it. Work in small commits, and do not change behaviour at the same time.' },
    { level: 'production', question: 'What do you pay attention to in services with regard to server-side rendering?', answer: 'For each request, the server creates an own application with own instances of the root services, so state is separate, as long as nothing lies in global variables. `window`, `localStorage` and timers do not exist or prevent the rendering from finishing: move access to `afterNextRender` or behind an abstraction. Intervals must be started only in the browser. Cookies and headers of the request come through tokens such as `REQUEST`. Data loaded on the server is transferred to the browser through `TransferState` or the HTTP cache, so that it is not requested twice. Nothing secret may be in it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Extract', task: 'Move the calculation of a component into a service and test it without a component.', expected: 'The test needs no page and covers edge cases.' },
    { level: 'intermediate', title: 'Divide', task: 'Divide a service that loads, stores and formats into three.', expected: 'For each, you can name the task in one sentence without "and".' },
    { level: 'advanced', title: 'Online status', task: 'Write a service with a signal `online`, which cleans up and works on the server.', expected: 'Tests cover change and destruction.' },
  ],
  quiz: [
    { question: 'When is a root service created?', options: ['When the application starts', 'When it is first requested', 'When building', 'For every component'], answer: 1, explanation: 'If nobody requests it, it is never created.' },
    { question: 'What does NG0203 report?', options: ['A missing provider', 'inject() outside an injection context', 'A circular dependency', 'A missing import'], answer: 1, explanation: 'For example in a method or after an await.' },
    { question: 'A pure function without dependencies: what is enough?', options: ['A service', 'An exported function', 'A component', 'A pipe'], answer: 1, explanation: 'Nothing needs to be injected or replaced there.' },
  ],
  diagrams: ['angular-di'],
};
