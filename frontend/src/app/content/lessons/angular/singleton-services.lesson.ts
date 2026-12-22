import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'singleton-services',
  title: 'Singleton Services',
  level: 'intermediate',
  minutes: 20,
  summary: 'One instance for everybody: how Angular ensures it, by which mistakes several arise, and how to recognise and prevent that.',

  definition: [
    'A singleton is an object that exists exactly once. In Angular, a service is a singleton within the injector in which it is provided.',
    'In `root`, this means: once per application.',
  ],
  why: [
    'A shopping cart, a session or a connection must exist only once, otherwise parts of the page contradict each other.',
    'Accidental second instances are among the most frequent and most puzzling errors.',
  ],
  internals: [
    'Angular does not use a static variable for it. The injector remembers the instance it created and returns it again.',
    'This has an advantage over the classic singleton pattern: tests and the server get a new instance each time.',
    'A second instance arises if the service is listed in `providers` of a component or route in addition to `root`.',
    '`useClass` with the same class under another token creates a second one, `useExisting` does not.',
    'Several calls of `bootstrapApplication`, or a library contained twice in the bundle, also lead to several instances.',
    'On the server, each request creates its own application, so each user has separate root services. Global variables, however, would be shared by all.',
  ],
  syntax: [
    {
      title: 'One instance, and how it is lost',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Injectable, Service, inject } from '@angular/core';

@Service()
export class Cart {}                               // one for the application

@Component({ selector: 'app-header', template: '' })
export class Header { private readonly cart = inject(Cart); }

@Component({
  selector: 'app-mistake',
  providers: [Cart],                               // a second one, only for this component
  template: '',
})
export class Mistake { private readonly cart = inject(Cart); }

// A protection: a class without its own place notices wrong use
@Injectable()
export class PageState {}`,
    },
  ],
  examples: [
    {
      title: 'One cart for the whole page',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, inject, signal } from '@angular/core';

@Service()
export class Cart {
  constructor() { console.log('cart created'); }
  readonly count = signal(0);
  add(): void { this.count.update((n) => n + 1); }
}

@Component({ selector: 'app-header', template: \`<p>Cart: {{ cart.count() }}</p>\` })
export class Header { protected readonly cart = inject(Cart); }

@Component({ selector: 'app-product', template: \`<button type="button" (click)="cart.add()">Buy</button>\` })
export class Product { protected readonly cart = inject(Cart); }

@Component({ selector: 'app-root', imports: [Header, Product], template: \`<app-header /> <app-product />\` })
export class App {}`,
      output: `console: cart created
Cart: 0
[Buy]
→ click "Buy"
Cart: 1`,
      runnable: true,
      steps: [
        'Two components inject the cart, but it is created only once.',
        'The click in the product changes the number in the header, because both have the same object.',
      ],
    },
    {
      title: 'Searching for accidental instances',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, InjectionToken, Service, inject, signal } from '@angular/core';

@Service()
export class Cart {
  private static instances = 0;
  readonly number = ++Cart.instances;                   // makes the error visible
  readonly count = signal(0);
  constructor() { if (this.number > 1) console.warn('Attention: cart number', this.number); }
}

export abstract class CartReader { abstract readonly count: () => number; }
export const CART_ALIAS = new InjectionToken<Cart>('CART_ALIAS');

@Component({ selector: 'app-header', template: \`<p>header cart #{{ cart.number }}: {{ cart.count() }}</p>\` })
export class Header { protected readonly cart = inject(Cart); }

@Component({ selector: 'app-sidebar', providers: [Cart], template: \`<p>sidebar cart #{{ cart.number }}: {{ cart.count() }}</p>\` })
export class Sidebar { protected readonly cart = inject(Cart); }

@Component({
  selector: 'app-root',
  imports: [Header, Sidebar],
  template: \`
    <app-header /> <app-sidebar />
    <p>alias #{{ alias.number }}, reader sees {{ reader.count() }}</p>
    <button type="button" (click)="cart.count.set(5)">Set to 5</button>
  \`,
})
export class App {
  protected readonly cart = inject(Cart);
  protected readonly alias = inject(CART_ALIAS);
  protected readonly reader = inject(CartReader);
}

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: CART_ALIAS, useExisting: Cart },         // right: the same object
    { provide: CartReader, useClass: Cart },            // wrong: one more
  ],
};`,
      output: `console: Attention: cart number 2
console: Attention: cart number 3
header cart #1: 0
sidebar cart #3: 0
alias #1, reader sees 0
[Set to 5]
→ click "Set to 5"
header cart #1: 5`,
      runnable: true,
      steps: [
        'The numbers show which component has which instance.',
        'The sidebar has its own because of `providers: [Cart]` and stays at 0.',
        '`useExisting` supplies the same one, whereas `useClass` creates another.',
        'In practice, you find such places by searching for the class name in all `providers`, and in the injector tree of the DevTools.',
      ],
    },
    {
      title: 'Why not simply a global variable?',
      level: 'advanced',
      language: 'typescript',
      filename: 'main.ts',
      code: `import { EnvironmentInjector, Service, createEnvironmentInjector, inject, signal, Injector, runInInjectionContext } from '@angular/core';

// The classic pattern: one object for the process
class GlobalSession {
  private static instance?: GlobalSession;
  static get(): GlobalSession { return (this.instance ??= new GlobalSession()); }
  user = 'guest';
}

@Service({ autoProvided: false })
export class Session { readonly user = signal('guest'); }

// An injector per "application": this is what happens for each request on the server and for each test
function createApplication(name: string): Injector {
  const root = Injector.create({ providers: [] }) as EnvironmentInjector;
  return createEnvironmentInjector([Session], root, name);
}

const requestA = createApplication('request of Asha');
const requestB = createApplication('request of Ravi');

requestA.get(Session).user.set('Asha');
GlobalSession.get().user = 'Asha';

console.log('DI:     ', requestA.get(Session).user(), '|', requestB.get(Session).user());
console.log('global: ', GlobalSession.get().user, '|', GlobalSession.get().user, '← Ravi sees the data of Asha');
console.log('still one per application:', requestA.get(Session) === requestA.get(Session));

// Replacing in a test
const test = createEnvironmentInjector([{ provide: Session, useValue: { user: signal('Test user') } }], requestA as EnvironmentInjector);
runInInjectionContext(test, () => console.log('test:', inject(Session).user()));`,
      output: `DI:      Asha | guest
global:  Asha | Asha ← Ravi sees the data of Asha
still one per application: true
test: Test user`,
      runnable: true,
      steps: [
        'A server handles many users in one process. A global object would be a serious data protection error.',
        'With dependency injection, each request has its own injector and thus its own instances.',
        'In tests too, each begins afresh, and the service can be replaced.',
        'So "singleton" always means: one per injector.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Service()', note: 'One instance in the root injector.' },
    { code: 'providers: [Cart]', note: 'A further instance for this component.' },
    { code: 'useExisting: Cart', note: 'Another name for the same instance.' },
    { code: 'readonly number = ++Cart.instances', note: 'Aid for searching for errors. Remove it afterwards.' },
  ],
  realWorld: [
    'Session, cart, notifications, theme, WebSocket connection and analytics are typical singletons.',
    'In older projects, modules with `forRoot()` ensured that providers existed only once.',
    'In Spring, beans are also singletons by default, per application context.',
  ],
  mistakes: [
    { mistake: 'Copying `providers: [Cart]` from an old example.', fix: 'Remove it. With `@Service()` it is unnecessary and harmful.' },
    { mistake: 'State in module variables or static fields.', fix: 'Use services. Otherwise users on the server and tests share the state.' },
    { mistake: 'Importing a shared module with providers in lazily loaded modules.', fix: 'Each lazy module creates its own instance. Use `providedIn: "root"`.' },
    { mistake: 'Making everything a singleton.', fix: 'State of a page should end with the page.' },
    { mistake: 'Never resetting singletons when logging out.', fix: 'Make the state depend on the user, or reload the page.' },
  ],
  bestPractices: [
    'Global services never in `providers` of components.',
    'Aliases always with `useExisting`.',
    'Document which services hold state.',
    'In tests, check that state is empty at the beginning.',
    'Remember that each browser tab has its own application. For exchange between tabs use `BroadcastChannel` or storage.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a singleton service in Angular?', answer: 'A service of which only one instance exists, shared by all who inject it. This is the case if it is provided in `root`, so with `@Service()` or `@Injectable({ providedIn: "root" })`. It is created on first use. More exactly, it is one instance per injector.' },
    { level: 'beginner', question: 'How can you accidentally create two instances of a service?', answer: 'Mostly by entering it additionally in `providers` of a component or route. That part then gets its own instance and sees changes of the others no longer. Others are `useClass` instead of `useExisting` for an alias, and `new Cart()` in the code. The sign is that two parts of the page show different states.' },
    { level: 'intermediate', question: 'How does a DI singleton differ from the classic singleton pattern with a static instance?', answer: 'With the static pattern, the class itself ensures that there is only one, for the entire process. It cannot be replaced, tests influence each other, and on the server all users share it. With dependency injection, the class knows nothing about its number. The injector remembers the instance. So there is one per application, it can be replaced and is destroyed with the injector.' },
    { level: 'intermediate', question: 'What was the purpose of forRoot() in NgModules?', answer: 'A module with providers imported by several lazily loaded modules created several instances. `forRoot()` therefore returned the module with providers and was to be called only once in the root module, while the others imported the module without providers. With `providedIn: "root"` and functions such as `provideRouter()`, this is no longer necessary. You still meet it in older libraries, and the rule "only once in the root" applies there.' },
    { level: 'advanced', question: 'Are root services shared between users during server-side rendering?', answer: 'No. For each request, the server starts its own application with its own root injector, so the services are separate. What is shared is everything outside the injector: variables at the top level of files, static fields, caches in modules. User data must never be there. The platform injector is also more long-lived. A check is to render two requests with different users at the same time and compare the results. A shared cache for public data is permitted but must not contain anything personal.' },
    { level: 'scenario', question: 'Notifications appear twice since a new feature module was added. How do you find the cause?', answer: 'Two possibilities: two instances of the service each listen to the connection, or one instance was subscribed twice. Log in the constructor with a counter and stack trace. If it is created twice, search for `providers` with this class in the new module, in its components and in an imported library with `forRoot`. In the DevTools, the injector tree shows the origin. Remove the second provider. If it is only one instance, look for the second subscription, for example in a component that does not unsubscribe. Secure it with a test that counts the connections.' },
    { level: 'production', question: 'Multiple browser tabs each have their own singleton. How do you keep session state consistent across tabs?', answer: 'Each tab is its own application, so a signal in one changes nothing in the other. For logging out and changes of user, use `BroadcastChannel`: one tab sends "logged out", and the others clear their state. Alternatively the `storage` event reports changes in `localStorage`, without storing secrets there. The authoritative state is on the server, with the session in an HttpOnly cookie, and a 401 leads to logging out everywhere. When returning to a tab (`visibilitychange`), check the session. When renewing tokens, the tabs must coordinate, for example with the Web Locks API, so that not all renew at the same time.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Count', task: 'Count the instances of a service used in five components.', expected: 'You then provoke a second one and explain it.' },
    { level: 'intermediate', title: 'Find the error', task: 'Search an application for services that are provided in `root` and additionally in a component.', expected: 'For each place you decide: intended or error.' },
    { level: 'advanced', title: 'Tabs', task: 'Synchronise logging out between tabs with `BroadcastChannel`.', expected: 'The channel is closed when the application ends, and a test with a replacement exists.' },
  ],
  quiz: [
    { question: 'One per what is a singleton in Angular?', options: ['Computer', 'Injector', 'Component', 'File'], answer: 1, explanation: 'In root this means one per application.' },
    { question: 'Which alias keeps the single instance?', options: ['useClass', 'useExisting', 'useFactory: () => new X()', 'useValue: new X()'], answer: 1, explanation: 'It refers to the token that already exists.' },
    { question: 'What do all users share on the server?', options: ['Root services', 'Variables at the top level of a file', 'Component state', 'Signals in services'], answer: 1, explanation: 'So user data never belongs there.' },
  ],
  diagrams: ['angular-di'],
};
