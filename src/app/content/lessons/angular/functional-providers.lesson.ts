import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'functional-providers',
  title: 'Functional Providers',
  level: 'intermediate',
  minutes: 20,
  summary: 'Configuring with functions such as provideRouter() and provideHttpClient(), and writing such functions with options for your own features.',

  definition: [
    'Functional providers are functions with names like `provideX()`, which return all providers of a feature.',
    'They replace the modules with `forRoot()` from older Angular versions.',
  ],
  why: [
    'The configuration of an application becomes one short, readable list.',
    'Users do not need to know the inner tokens, and options that are not used can be removed from the bundle.',
  ],
  internals: [
    '`provideX(...features)` accepts additional functions `withY()`, each of which contributes providers.',
    'Since `withY` is a separate function, its code is in the bundle only if it is called.',
    '`makeEnvironmentProviders([...])` packs providers so that they are allowed only in the application or a route.',
    '`provideAppInitializer(fn)` runs a function before the start. If it returns a promise or an observable, the start waits for it.',
    '`provideEnvironmentInitializer(fn)` runs when an injector is created, also for a route.',
    'In these functions `inject()` may be used.',
    'The order counts: a later provider for the same token replaces an earlier one.',
  ],
  syntax: [
    {
      title: 'Typical configuration of an application',
      level: 'beginner',
      language: 'typescript',
      code: `import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, Service } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { Routes, provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';

@Service() export class Settings { load(): Promise<void> { return Promise.resolve(); } }
const routes: Routes = [];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withViewTransitions()),
    provideHttpClient(withInterceptors([])),
    provideClientHydration(withEventReplay()),
    provideAppInitializer(() => inject(Settings).load()),      // the start waits for the promise
  ],
};`,
    },
  ],
  examples: [
    {
      title: 'A provide function of your own',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, EnvironmentProviders, InjectionToken, inject, makeEnvironmentProviders } from '@angular/core';

export interface ShopOptions { readonly currency: string; readonly freeShippingFrom: number; }
const DEFAULTS: ShopOptions = { currency: 'INR', freeShippingFrom: 500 };
export const SHOP_OPTIONS = new InjectionToken<ShopOptions>('SHOP_OPTIONS', { factory: () => DEFAULTS });

export function provideShop(options: Partial<ShopOptions> = {}): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: SHOP_OPTIONS, useValue: { ...DEFAULTS, ...options } satisfies ShopOptions }]);
}

@Component({ selector: 'app-root', template: \`<p>Free shipping from {{ options.freeShippingFrom }} {{ options.currency }}</p>\` })
export class App { protected readonly options = inject(SHOP_OPTIONS); }

export const appConfig: ApplicationConfig = { providers: [provideShop({ freeShippingFrom: 999 })] };`,
      output: `Free shipping from 999 INR`,
      runnable: true,
      steps: [
        'The user of the function sees only the options, with types and suggestions in the editor.',
        'Missing details are completed with defaults.',
        'The token can be changed later without users noticing.',
      ],
    },
    {
      title: 'Optional abilities with withX()',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, EnvironmentProviders, InjectionToken, Provider, Service, inject, makeEnvironmentProviders } from '@angular/core';

interface LogSink { write(line: string): void; }
const LOG_SINK = new InjectionToken<readonly LogSink[]>('LOG_SINK');
const LOG_FORMAT = new InjectionToken<(text: string) => string>('LOG_FORMAT', { factory: () => (text) => text });

@Service()
export class Log {
  private readonly sinks = inject(LOG_SINK, { optional: true }) ?? [];
  private readonly format = inject(LOG_FORMAT);
  info(text: string): void { for (const sink of this.sinks) sink.write(this.format(text)); }
}

// The type prevents arbitrary providers from being passed
interface LogFeature { readonly kind: 'console' | 'memory' | 'format'; readonly providers: readonly Provider[]; }

export function provideLog(...features: readonly LogFeature[]): EnvironmentProviders {
  return makeEnvironmentProviders(features.flatMap((f) => f.providers));
}
export function withConsole(): LogFeature {
  return { kind: 'console', providers: [{ provide: LOG_SINK, multi: true, useValue: { write: (l: string) => console.log(l) } satisfies LogSink }] };
}
export const MEMORY = new InjectionToken<string[]>('MEMORY', { factory: () => [] });
export function withMemory(limit: number): LogFeature {
  return {
    kind: 'memory',
    providers: [{
      provide: LOG_SINK, multi: true,
      useFactory: (): LogSink => {
        const memory = inject(MEMORY);
        return { write: (l) => { memory.push(l); if (memory.length > limit) memory.shift(); } };
      },
    }],
  };
}
export function withPrefix(prefix: string): LogFeature {
  return { kind: 'format', providers: [{ provide: LOG_FORMAT, useValue: (text: string) => prefix + ' ' + text }] };
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="run()">Run</button>\` })
export class App {
  private readonly log = inject(Log);
  private readonly memory = inject(MEMORY);
  protected run(): void {
    for (const t of ['one', 'two', 'three']) this.log.info(t);
    console.log('kept:', this.memory.join(' | '));
  }
}

export const appConfig: ApplicationConfig = { providers: [provideLog(withConsole(), withMemory(2), withPrefix('[shop]'))] };`,
      output: `[Run]
→ click "Run"
console: [shop] one
console: [shop] two
console: [shop] three
console: kept: [shop] two | [shop] three`,
      runnable: true,
      steps: [
        'Each ability is a function that returns a small object with providers.',
        'Both outputs are collected through `multi: true`.',
        'Whoever does not call `withMemory()` does not have its code in the bundle.',
        'Through the type `LogFeature`, the compiler reports if something unsuitable is passed.',
        '`provideRouter` and `provideHttpClient` are built in exactly the same way.',
      ],
    },
    {
      title: 'Initialising before the start',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, EnvironmentProviders, Service, inject, makeEnvironmentProviders, provideAppInitializer, provideEnvironmentInitializer, signal } from '@angular/core';

interface Settings { readonly theme: string; readonly language: string; }
const FALLBACK: Settings = { theme: 'light', language: 'en' };

// Stands for a request to /config.json
async function fetchSettings(broken: boolean): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 100));
  if (broken) throw new Error('offline');
  return { theme: 'dark', language: 'hi' };
}
const isSettings = (v: unknown): v is Settings =>
  typeof v === 'object' && v !== null && 'theme' in v && typeof v.theme === 'string' && 'language' in v && typeof v.language === 'string';

@Service()
export class SettingsService {
  private readonly state = signal(FALLBACK);
  readonly settings = this.state.asReadonly();
  async load(broken: boolean): Promise<void> {
    try {
      const data = await Promise.race([
        fetchSettings(broken),
        new Promise((_, reject) => setTimeout(() => reject(new Error('too slow')), 2000)),
      ]);
      if (isSettings(data)) this.state.set(data);
    } catch (e) {
      console.warn('settings: using defaults,', (e as Error).message);       // the start must not fail because of this
    }
    console.log('settings loaded');
  }
}

export function provideSettings(options: { broken?: boolean } = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => console.log('injector created')),
    provideAppInitializer(() => inject(SettingsService).load(options.broken ?? false)),
  ]);
}

@Component({ selector: 'app-root', template: \`<p>{{ s.settings().theme }}, {{ s.settings().language }}</p>\` })
export class App {
  protected readonly s = inject(SettingsService);
  constructor() { console.log('App created'); }
}

export const appConfig: ApplicationConfig = { providers: [provideSettings()] };`,
      output: `console: injector created
console: settings loaded
console: App created
dark, hi`,
      runnable: true,
      steps: [
        'The environment initialiser runs immediately, and the application initialiser before the first component.',
        'The start waits for the promise. So `App` already sees the right settings.',
        'During this time, the user sees only the static HTML. Load only what is indispensable, and limit the waiting time.',
        'An error in the initialiser would prevent the start completely. Therefore it is caught, and defaults apply.',
        'Several initialisers run at the same time and not one after the other.',
      ],
    },
  ],
  lineByLine: [
    { code: 'provideRouter(routes, withComponentInputBinding())', note: 'Basis plus chosen abilities.' },
    { code: 'makeEnvironmentProviders([...])', note: 'Not usable in `providers` of a component.' },
    { code: 'provideAppInitializer(() => …)', note: 'Runs before the start. A promise is waited for.' },
    { code: 'features.flatMap((f) => f.providers)', note: 'Combines the abilities.' },
  ],
  realWorld: [
    '`provideRouter`, `provideHttpClient`, `provideClientHydration`, `provideServerRendering` and `provideStore` of NgRx.',
    'Design systems offer `provideDesignSystem(withTheme(...))`.',
    'Features of an application can have `provideOrders()` for their route.',
  ],
  mistakes: [
    { mistake: 'Calling `provideHttpClient()` twice with different interceptors.', fix: 'The last one wins. Call it once with all options.' },
    { mistake: 'Using `provideRouter` in the providers of a component.', fix: 'It belongs in `appConfig`. The compiler reports this.' },
    { mistake: 'Slow requests in `provideAppInitializer`.', fix: 'Load in the page with a loading display, and only the indispensable before the start.' },
    { mistake: 'Unhandled errors in an initialiser.', fix: 'Catch them, otherwise the page stays empty.' },
    { mistake: '`importProvidersFrom(SomeModule)` for everything.', fix: 'Only for libraries that do not have a provide function yet.' },
  ],
  bestPractices: [
    'One `provideX()` per feature with typed options.',
    'Optional things as `withY()`.',
    'Defaults for everything that is possible.',
    'Initialisers fast, with a time limit and replacement.',
    'Keep the `appConfig` so short that you can read it at a glance.',
  ],
  interview: [
    { level: 'beginner', question: 'What is provideRouter(), and where do you call it?', answer: 'A function that returns all providers for the router. You call it in `providers` of the application configuration and pass it the routes: `provideRouter(routes)`. Additional abilities come as further arguments, such as `withComponentInputBinding()`. It replaces `RouterModule.forRoot()` of older versions.' },
    { level: 'beginner', question: 'Why does Angular use provideX() functions instead of modules?', answer: 'They are simpler: one function call instead of a class with a decorator. The options are typed and suggested by the editor. Abilities that are not used are not in the bundle, as each is a function of its own. And the entire configuration is in one place, in `app.config.ts`.' },
    { level: 'intermediate', question: 'What does makeEnvironmentProviders do?', answer: 'It packs an array of providers in the type `EnvironmentProviders`. This can be used only where environment injectors arise: in the configuration of the application and in `providers` of routes. In a component, the compiler reports an error. So a library prevents its services from being created several times by mistake. It also hides the inner structure.' },
    { level: 'intermediate', question: 'How do you run code before the application starts?', answer: 'With `provideAppInitializer(() => …)`. `inject()` can be used in the function. If it returns a promise or an observable, the start waits until it is finished. Typical are the configuration or the language. It should be fast and catch its errors, because otherwise the page remains empty. Before version 19, `APP_INITIALIZER` was used as a multi provider.' },
    { level: 'advanced', question: 'How is the withX() feature pattern implemented, and why is it good for bundle size?', answer: 'Each `withX()` returns an object with a kind and providers. `provideY(...features)` combines them and can check combinations through the kind, for example features that exclude each other, partly already in the type. Good for the size is that the main function does not refer to the features: only who imports and calls `withX` pulls its code in. With an options object `{ preloading: true }`, the main function would have to contain an `if` and the code for all cases, and nothing could be removed.' },
    { level: 'scenario', question: 'The start of the app takes four seconds because five initializers load data. What do you do?', answer: 'First classify: what does the first page really need? Usually only a small configuration. This can be delivered in the HTML or as a small file with preload. Permissions and user data are loaded in the guard or the page, with a loading display. Master data such as countries is loaded lazily on first use. The remaining initialisers run at the same time but get a time limit and a replacement. Check whether one waits for another. With server rendering, the user already sees content. Measure LCP before and after, and set an alarm for it.' },
    { level: 'production', question: 'How would you design the configuration API of an internal Angular library?', answer: 'One entry `provideLibrary(config, ...features)`, returned as `EnvironmentProviders`. Only indispensable things are required in `config`, all else has defaults. Optional abilities are `withX()` functions. Tokens remain internal and are not exported, and replaceable parts are offered as an interface with `withCustomX(…)`. Check the configuration in development mode with helpful messages. Document one complete example. A testing entry point offers `provideLibraryTesting()`. Changes follow semver, and deprecated options keep working for one major version.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Read the configuration', task: 'Explain each line in the `app.config.ts` of a project, and remove one option as a test.', expected: 'For each, you can name what no longer works.' },
    { level: 'intermediate', title: 'provideAnalytics', task: 'Write `provideAnalytics(withConsole(), withSampling(0.1))`.', expected: 'Unsuitable arguments are compile errors.' },
    { level: 'advanced', title: 'Safe start', task: 'Load the configuration before the start, with checking, time limit and replacement.', expected: 'Tests cover success, error, slow and invalid answers.' },
  ],
  quiz: [
    { question: 'Where do EnvironmentProviders belong?', options: ['In component providers', 'In appConfig or a route', 'In imports', 'In the template'], answer: 1, explanation: 'In a component, the compiler reports an error.' },
    { question: 'What does withComponentInputBinding() do to the bundle if not called?', options: ['It is included anyway', 'Its code is missing', 'An error', 'It is loaded later'], answer: 1, explanation: 'Each ability is a separate function.' },
    { question: 'What happens if an app initializer fails without handling?', options: ['Nothing', 'The application does not start', 'It is repeated', 'Only a warning'], answer: 1, explanation: 'So catch errors, and use defaults.' },
  ],
  diagrams: ['angular-di'],
};
