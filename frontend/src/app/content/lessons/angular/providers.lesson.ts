import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'providers',
  title: 'Providers',
  level: 'intermediate',
  minutes: 25,
  summary: 'How Angular learns what to supply for a request: useClass, useValue, useFactory, useExisting, multi providers and the provide functions.',

  definition: [
    'A provider is an instruction to the injector: "if somebody asks for this token, then supply that".',
    'It has the form `{ provide: token, useX: … }`. A class alone is the short form for `{ provide: Class, useClass: Class }`.',
  ],
  why: [
    'So a component can say "I need a logger", without knowing which one. Which one it is, is decided in one place.',
    'In tests, you replace the real server by an imitation without changing the component.',
  ],
  internals: [
    '`useClass`: creates an instance of this class.',
    '`useValue`: supplies a finished value, for example configuration.',
    '`useFactory`: calls a function. In it `inject()` may be used.',
    '`useExisting`: refers to another token. No second instance arises.',
    '`multi: true`: collects all values into an array, instead of the last replacing the previous ones.',
    'If the same token is provided twice in the same injector, the last one applies. Thus defaults can be overwritten.',
    'Places: `appConfig.providers` (application), `providers` of a route, `providers` of a component, and automatically with `@Service()`.',
    'Factories run only when the token is requested for the first time.',
  ],
  syntax: [
    {
      title: 'The five forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { ApplicationConfig, InjectionToken, Service, inject } from '@angular/core';

@Service() export class Logger { log(text: string): void { console.log(text); } }
@Service() export class SilentLogger extends Logger { override log(): void {} }

export const API_URL = new InjectionToken<string>('API_URL');
export const USERS_URL = new InjectionToken<string>('USERS_URL');
export const PLUGIN = new InjectionToken<readonly string[]>('PLUGIN');
export abstract class LogSink { abstract log(text: string): void; }

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: Logger, useClass: SilentLogger },                             // another class
    { provide: API_URL, useValue: '/api/v1' },                               // a value
    { provide: USERS_URL, useFactory: () => inject(API_URL) + '/users' },    // calculated
    { provide: LogSink, useExisting: Logger },                               // an alias
    { provide: PLUGIN, useValue: 'charts', multi: true },                    // several
    { provide: PLUGIN, useValue: 'maps', multi: true },
  ],
};`,
    },
  ],
  examples: [
    {
      title: 'The same component, another logger',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject } from '@angular/core';

@Service()
export class Logger { log(text: string): void { console.log(text); } }

@Service()
export class NumberedLogger extends Logger {
  private count = 0;
  override log(text: string): void { super.log(++this.count + '. ' + text); }
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="work()">Work</button>\` })
export class App {
  private readonly logger = inject(Logger);            // knows only Logger
  protected work(): void { this.logger.log('load'); this.logger.log('save'); }
}

export const appConfig: ApplicationConfig = {
  providers: [{ provide: Logger, useClass: NumberedLogger }],
};`,
      output: `[Work]
→ click "Work"
console: 1. load
console: 2. save`,
      runnable: true,
      steps: [
        'The component asks for `Logger`.',
        'The configuration says that `NumberedLogger` is supplied for it.',
        'Both have the same methods, so the component notices nothing.',
        'If you remove the line in the configuration, the normal logger is used again.',
      ],
    },
    {
      title: 'Factory, alias and multi',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, InjectionToken, Service, inject, signal } from '@angular/core';

// Several rules that different parts of the application contribute
interface PriceRule { readonly name: string; apply(price: number): number; }
export const PRICE_RULES = new InjectionToken<readonly PriceRule[]>('PRICE_RULES');

@Service()
export class Season { readonly discount = 20; }

@Service()
export class Prices {
  private readonly rules = inject(PRICE_RULES);
  final(price: number): number { return this.rules.reduce((p, r) => r.apply(p), price); }
  describe(): string { return this.rules.map((r) => r.name).join(', '); }
}

// Two names for the same object
export const OLD_PRICES = new InjectionToken<Prices>('OLD_PRICES');

@Component({
  selector: 'app-root',
  template: \`<p>{{ prices.final(1000) }} ({{ prices.describe() }})</p> <p>same instance: {{ same() }}</p>\`,
})
export class App {
  protected readonly prices = inject(Prices);
  protected readonly same = signal(inject(OLD_PRICES) === this.prices);
}

export const appConfig: ApplicationConfig = {
  providers: [
    {
      provide: PRICE_RULES, multi: true,
      useFactory: (): PriceRule => {
        const { discount } = inject(Season);
        console.log('factory runs');
        return { name: 'season', apply: (p) => p * (1 - discount / 100) };
      },
    },
    { provide: PRICE_RULES, multi: true, useValue: { name: 'shipping', apply: (p) => p + 50 } satisfies PriceRule },
    { provide: OLD_PRICES, useExisting: Prices },
  ],
};`,
      output: `console: factory runs
850 (season, shipping)
same instance: true`,
      runnable: true,
      steps: [
        'Both rules are collected in one array, in the order of the providers.',
        'The factory runs once, although the token is needed by `Prices` and by its alias.',
        '`useExisting` supplies the same instance. With `useClass: Prices`, a second would have arisen.',
        'If `multi: true` is missing in one of them, Angular reports an error because both forms are mixed.',
      ],
    },
    {
      title: 'Overwriting defaults, and traps',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Injector, InjectionToken, Service, inject, makeEnvironmentProviders, EnvironmentProviders } from '@angular/core';

interface ToastOptions { readonly duration: number; readonly position: 'top' | 'bottom'; }
const TOAST_OPTIONS = new InjectionToken<ToastOptions>('TOAST_OPTIONS', { factory: () => ({ duration: 3000, position: 'top' }) });

export function provideToasts(options: Partial<ToastOptions> = {}): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: TOAST_OPTIONS, useValue: { duration: 3000, position: 'top', ...options } }]);
}

@Service() export class Counter { value = 0; }
export const COUNTER_ALIAS = new InjectionToken<Counter>('COUNTER_ALIAS');

@Component({ selector: 'app-root', template: '<p>{{ text }}</p>' })
export class App {
  private readonly options = inject(TOAST_OPTIONS);
  protected readonly text = this.options.duration + ' ms, ' + this.options.position;

  constructor() {
    const injector = inject(Injector);

    // 1. The last provider wins
    const twice = Injector.create({ providers: [{ provide: TOAST_OPTIONS, useValue: 'first' }, { provide: TOAST_OPTIONS, useValue: 'second' }] });
    console.log(twice.get(TOAST_OPTIONS));

    // 2. useClass creates a second instance, useExisting does not
    const create = (provider: object) =>
      Injector.create({ parent: injector, providers: [{ provide: COUNTER_ALIAS, deps: [], ...provider } as never] }).get(COUNTER_ALIAS);
    console.log('useClass same:', create({ useClass: Counter }) === inject(Counter), '| useExisting same:', create({ useExisting: Counter }) === inject(Counter));

    // 3. A missing provider
    const MISSING = new InjectionToken<string>('MISSING');
    try { inject(MISSING); } catch (e) { console.log((e as Error).message.split('.')[0]); }
    console.log('optional:', inject(MISSING, { optional: true }));
  }
}

export const appConfig: ApplicationConfig = { providers: [provideToasts({ position: 'bottom' })] };`,
      output: `console: second
console: useClass same: false | useExisting same: true
console: NG0201: No provider found for \`InjectionToken MISSING\`
console: optional: null
3000 ms, bottom`,
      runnable: true,
      steps: [
        'The token has a default through its `factory`. `provideToasts` overwrites it, and missing details are completed.',
        '`makeEnvironmentProviders` ensures that such providers can be used only in the application or a route, and not by mistake in a component.',
        'NG0201 names the missing token. With `optional: true` you receive `null` instead.',
        'In your own libraries, offer a function such as `provideToasts()` and not the bare tokens.',
      ],
    },
  ],
  lineByLine: [
    { code: '{ provide: Logger, useClass: NumberedLogger }', note: 'Token and implementation are separate.' },
    { code: 'useFactory: () => …', note: 'In it, `inject()` can be called.' },
    { code: 'multi: true', note: 'Collects instead of replacing.' },
    { code: 'inject(TOKEN, { optional: true })', note: '`null`, if nobody provides it.' },
  ],
  realWorld: [
    '`provideRouter()`, `provideHttpClient()` and `provideClientHydration()` are functions that return providers.',
    'Multi providers: `ENVIRONMENT_INITIALIZER`, `NG_VALIDATORS`, `HTTP_INTERCEPTORS` in older code.',
    'Feature flags, payment services and analytics are often exchanged by a provider.',
  ],
  mistakes: [
    { mistake: '`useClass` where `useExisting` was meant.', fix: 'Otherwise there are two instances with separate state.' },
    { mistake: '`{ provide: X, useValue: new X() }`.', fix: 'X is then created immediately and without injection. Use `useClass` or `useFactory`.' },
    { mistake: 'Providing a service in a component by mistake.', fix: 'Each component then has its own instance. Global state belongs in `root`.' },
    { mistake: '`multi` forgotten in one provider.', fix: 'All for the same token must state it.' },
    { mistake: 'A plain object as a token: `provide: "API_URL"`.', fix: 'Use an `InjectionToken`. Texts collide and have no type.' },
  ],
  bestPractices: [
    'Let services provide themselves with `@Service()`. Write providers only for exceptions.',
    'Bundle the configuration of a feature in a `provideX()` function.',
    'Give tokens sensible defaults.',
    'Check values with `satisfies`, since `useValue` is hardly typed.',
    'Keep `appConfig` short and readable.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a provider?', answer: 'An instruction that tells the injector what it should supply for a token, for example `{ provide: Logger, useClass: FileLogger }`. The token is what is asked for, and the rest describes how the value arises. If a class is marked with `@Service()`, it provides itself, and no entry is necessary.' },
    { level: 'beginner', question: 'When do you use useValue and when useFactory?', answer: '`useValue` for something that already exists, such as a configuration object or an imitation in a test. `useFactory` if the value must be calculated or needs other services. The function is called only on the first request, and you may use `inject()` in it.' },
    { level: 'intermediate', question: 'What is a multi provider, and where does Angular use it?', answer: 'With `multi: true`, all providers for a token are collected in an array. So different parts of the application can contribute something without knowing each other, such as rules, plugins or menu entries. Angular uses this for `ENVIRONMENT_INITIALIZER`, `NG_VALIDATORS` and `NG_VALUE_ACCESSOR`, for example. All providers of the token must state `multi`.' },
    { level: 'intermediate', question: 'What happens if two providers exist for the same token?', answer: 'In the same injector, the last one wins. Therefore an entry after `provideX()` can overwrite its default. In different injectors, the nearest one wins: a component finds its own provider first, then that of its parents, then that of the route and finally `root`. With `multi`, they are collected, but only within one injector.' },
    { level: 'advanced', question: 'Why do libraries return EnvironmentProviders instead of Provider[]?', answer: '`makeEnvironmentProviders` packs the providers in a type that is only allowed in `appConfig`, in routes and in `createEnvironmentInjector`. In `providers` of a component, the compiler reports an error. This prevents a router or HTTP client from being created several times, once per component. In addition, the packing hides the individual tokens, so that the library can change them. Feature functions such as `withInterceptors()` add options in a typed manner and can be removed when building if they are not used.' },
    { level: 'scenario', question: 'You must switch between two payment providers by country, known only after login. How do you solve it with DI?', answer: 'An abstract class or a token `PaymentGateway` describes the interface, with two implementations. As the country is only known later, a fixed `useClass` is not sufficient. Either a factory at the route of the checkout, which is reached only after login: `useFactory: () => inject(Session).country() === "IN" ? inject(Razorpay) : inject(Stripe)`. Or a service that chooses anew at each call if the country can change. With `import()`, only the library needed is loaded. The server decides on the amount and permitted method. Tests replace the token by an imitation.' },
    { level: 'production', question: 'How do you debug "No provider for X" and unexpected instances in a large app?', answer: 'NG0201 names the path of the requests. Check: is the class marked with `@Service()`, is it provided only at another route, or is `provideX()` missing in the configuration or in the test? For unexpected instances, search for the class in all `providers` arrays, and look in the injector tree of the DevTools from which injector it comes. Frequent causes: provided in a component, two versions of a package in `node_modules`, or a library bundled twice. A log in the constructor with a stack trace shows who creates it. Finally, secure it with a test.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Imitation', task: 'Replace a service that accesses a server by an imitation with fixed data through a provider.', expected: 'The component is not changed.' },
    { level: 'intermediate', title: 'Menu entries', task: 'Let three features contribute entries to the main menu through a multi provider.', expected: 'A new feature needs no change in the menu.' },
    { level: 'advanced', title: 'provideAnalytics', task: 'Write `provideAnalytics({ key, enabled })` with a default and a silent variant.', expected: 'In a component, its use is a compile error.' },
  ],
  quiz: [
    { question: 'Which form creates no second instance?', options: ['useClass', 'useExisting', 'useFactory with new', 'A second useClass'], answer: 1, explanation: 'It is an alias for an existing token.' },
    { question: 'What does inject(X, { optional: true }) return without a provider?', options: ['undefined', 'null', 'An error', 'An empty object'], answer: 1, explanation: 'So the type is X | null.' },
    { question: 'Two providers for the same token in appConfig: which applies?', options: ['The first', 'The last', 'Both', 'Neither'], answer: 1, explanation: 'Only with multi are they collected.' },
  ],
  diagrams: ['angular-di'],
};
