import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'preloading-strategies',
  title: 'Preloading Strategies',
  level: 'intermediate',
  minutes: 20,
  summary: 'Loading lazy areas in advance, so that the click responds immediately: ready-made and custom strategies, and consideration for the connection.',

  definition: [
    'Preloading loads lazy code in the background after the first page has been displayed.',
    'A preloading strategy decides which routes are loaded in advance and when.',
  ],
  why: [
    'Lazy loading makes the start fast, but the first click into an area then has to wait. Preloading removes this waiting time.',
    'Not everything should be preloaded: on slow or expensive connections, this costs money and slows down more important things.',
  ],
  internals: [
    'The default is `NoPreloading`. `PreloadAllModules` loads everything. Both are passed to `withPreloading()`.',
    'After each `NavigationEnd`, the router goes through the configuration and asks the strategy for every lazy route that has not been loaded.',
    'A strategy is a class with `preload(route, load)`. It returns `load()` to load, or `of(null)` not to.',
    'Nested lazy routes are only considered after their parent has been loaded.',
    'Routes with `canLoad` are not preloaded. Routes with `canMatch` are: the guard does not run during preloading.',
    'Preloading loads only code and no data.',
    'The name `PreloadAllModules` is historical. It also applies to `loadComponent`.',
  ],
  syntax: [
    {
      title: 'Activating a strategy',
      level: 'beginner',
      language: 'typescript',
      code: `import { ApplicationConfig, Service } from '@angular/core';
import { PreloadAllModules, PreloadingStrategy, Route, provideRouter, withPreloading } from '@angular/router';
import { Observable, of } from 'rxjs';

export const all: ApplicationConfig = { providers: [provideRouter([], withPreloading(PreloadAllModules))] };

@Service()
export class PreloadMarked extends PreloadingStrategy {
  override preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    return route.data?.['preload'] === true ? load() : of(null);
  }
}
export const marked: ApplicationConfig = { providers: [provideRouter([], withPreloading(PreloadMarked))] };`,
    },
  ],
  examples: [
    {
      title: 'Loading everything in advance',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component } from '@angular/core';
import { PreloadAllModules, RouterLink, RouterOutlet, provideRouter, withHashLocation, withPreloading } from '@angular/router';

@Component({ selector: 'app-home', template: \`<h1>Home</h1>\` })
export class Home { constructor() { console.log('Home displayed'); } }
@Component({ selector: 'app-reports', template: \`<h1>Reports</h1>\` })
export class Reports {}

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/reports">To reports</a></nav> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: Home, pathMatch: 'full' },
    { path: 'reports', loadComponent: async () => { console.log('reports chunk loaded'); return Reports; } },
  ], withHashLocation(), withPreloading(PreloadAllModules))],
};`,
      output: `console: Home displayed
console: reports chunk loaded
To reports
Home
→ click "To reports"
Reports`,
      runnable: true,
      steps: [
        'First the start page is displayed, then the code of the reports is loaded without a click.',
        'On the click, the code is already there. Nothing more is loaded.',
        'For an application with few, small areas this strategy is often sufficient.',
      ],
    },
    {
      title: 'Only marked routes, with a delay',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service } from '@angular/core';
import { PreloadingStrategy, Route, RouterLink, RouterOutlet, provideRouter, withHashLocation, withPreloading } from '@angular/router';
import { Observable, of, switchMap, timer } from 'rxjs';

@Service()
export class DelayedPreloading extends PreloadingStrategy {
  override preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    const delay: unknown = route.data?.['preloadAfter'];
    return typeof delay === 'number' ? timer(delay).pipe(switchMap(() => load())) : of(null);
  }
}

@Component({ selector: 'app-page', template: \`<h1>Page</h1>\` })
export class Page {}

const chunk = (name: string) => async () => { console.log('loaded', name); return Page; };

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/admin">Administration</a></nav> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'cart', loadComponent: chunk('cart'), data: { preloadAfter: 500 } },
    { path: 'orders', loadComponent: chunk('orders'), data: { preloadAfter: 2000 } },
    { path: 'admin', loadComponent: chunk('admin') },            // only on click
  ], withHashLocation(), withPreloading(DelayedPreloading))],
};`,
      output: `Administration
→ wait 500 ms
console: loaded cart
→ wait 1500 ms
console: loaded orders
→ click "Administration"
console: loaded admin
Page`,
      runnable: true,
      steps: [
        'The data of the route states whether and when to preload. The strategy contains no names of pages.',
        'The delay leaves the connection free for images and data of the first page.',
        'The administration is not marked and is loaded only when someone opens it.',
      ],
    },
    {
      title: 'Consideration for the connection and a stated intention',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Directive, InjectionToken, Service, inject, input } from '@angular/core';
import { PreloadingStrategy, Route, RouterLink, RouterOutlet, provideRouter, withHashLocation, withPreloading } from '@angular/router';
import { EMPTY, Observable, Subject, filter, firstValueFrom, take, switchMap } from 'rxjs';

interface NetworkInfo { readonly saveData: boolean; readonly effectiveType: string; }

/** navigator.connection is not available in every browser, so there is a default value. */
export const NETWORK = new InjectionToken<NetworkInfo>('NETWORK', {
  factory: () => (globalThis.navigator as { connection?: NetworkInfo } | undefined)?.connection ?? { saveData: false, effectiveType: '4g' },
});

@Service()
export class OnDemandPreloading extends PreloadingStrategy {
  private readonly network = inject(NETWORK);
  private readonly wanted = new Subject<string>();

  /** Called as soon as the user shows interest in a page. */
  request(path: string): void { this.wanted.next(path); }

  override preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    if (this.network.saveData || this.network.effectiveType.includes('2g')) return EMPTY;
    return this.wanted.pipe(filter((path) => path === route.path), take(1), switchMap(() => load()));
  }
}

@Directive({ selector: 'a[appPreload]', host: { '(pointerenter)': 'start()', '(focus)': 'start()' } })
export class PreloadOnIntent {
  readonly appPreload = input.required<string>();
  private readonly strategy = inject(OnDemandPreloading);
  protected start(): void { this.strategy.request(this.appPreload()); }
}

@Component({ selector: 'app-page', template: \`<h1>Statistics</h1>\` })
export class Page {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet, PreloadOnIntent],
  template: \`
    <nav><a routerLink="/stats" appPreload="stats">Numbers</a></nav>
    <button type="button" (click)="hover()">Simulate hovering</button>
    <router-outlet />
  \`,
})
export class App {
  private readonly strategy = inject(OnDemandPreloading);
  protected hover(): void { this.strategy.request('stats'); }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'stats', loadComponent: async () => { console.log('statistics loaded'); return Page; } },
  ], withHashLocation(), withPreloading(OnDemandPreloading))],
};`,
      output: `Numbers
[Simulate hovering]
→ click "Simulate hovering"
console: statistics loaded
→ click "Simulate hovering"
(no change)
→ click "Numbers"
Statistics`,
      runnable: true,
      steps: [
        'The strategy loads only when the user approaches the link with the mouse or the keyboard.',
        'Between hovering and clicking there are often a few hundred milliseconds. That is enough for a small chunk.',
        'With activated data saving or a very slow connection, nothing is loaded in advance.',
        'The network information is a token with a default value, since Safari and Firefox do not offer `navigator.connection`. It can also be replaced in tests.',
      ],
    },
  ],
  lineByLine: [
    { code: 'withPreloading(PreloadAllModules)', note: 'Loads all lazy routes in the background.' },
    { code: 'preload(route, load)', note: 'Decides per route. `load()` starts the download.' },
    { code: 'return of(null)', note: 'Does not preload this route.' },
    { code: 'route.data?.[\'preload\']', note: 'A marking in the route configuration.' },
  ],
  realWorld: [
    'Shops preload the cart and the checkout, but not the help pages.',
    'Internal applications in a fast company network often use `PreloadAllModules`.',
    'Libraries exist that preload all links visible on the screen.',
  ],
  mistakes: [
    { mistake: '`PreloadAllModules` in an application with dozens of large areas.', fix: 'Users download megabytes they never need. Choose selectively.' },
    { mistake: 'Marking a nested lazy route without its parent.', fix: 'The router does not know the child before the parent has been loaded.' },
    { mistake: 'Expecting that data is also loaded.', fix: 'Only code is preloaded. Prefetch data yourself if it is worthwhile.' },
    { mistake: 'Believing that `canMatch` prevents preloading.', fix: 'The guard is not asked. Exclude such routes in the strategy.' },
  ],
  bestPractices: [
    'Preload what most users will open next.',
    'Wait until the first page is complete.',
    'Respect data saving and slow connections.',
    'Decide with usage figures and not by feeling.',
    'Check in the network tab with a throttled connection.',
  ],
  interview: [
    { level: 'beginner', question: 'What does preloading do in the Angular router?', answer: 'After the first page has been displayed, the router loads the code of lazy routes in the background. The start remains fast, and the later click responds immediately. By default, nothing is preloaded.' },
    { level: 'beginner', question: 'How do you activate PreloadAllModules?', answer: 'In the configuration with `provideRouter(routes, withPreloading(PreloadAllModules))`. From then on, the router loads all routes with `loadComponent` or `loadChildren` one after the first navigation. The name comes from the time of NgModules, but the strategy also applies to standalone components.' },
    { level: 'intermediate', question: 'How do you write your own preloading strategy?', answer: 'Write a class that extends `PreloadingStrategy` and implements `preload(route, load)`. For routes to be preloaded, it returns `load()`, possibly after a delay, and otherwise `of(null)` or `EMPTY`. The decision is often based on `route.data`. Because it is a service, it can inject other services, such as the role of the user.' },
    { level: 'intermediate', question: 'What is the difference between preloading and prefetching with @defer?', answer: 'Preloading concerns routes and is decided by a strategy for the whole application. `@defer (…; prefetch …)` concerns a part of a template on the current page. Both load code before it is needed. They complement each other: the route is preloaded, and a large diagram on it is loaded when it becomes visible.' },
    { level: 'advanced', question: 'What role do permissions play in preloading?', answer: 'During preloading, the router does not execute `canMatch`, since there is no navigation. The code of an administration area would therefore be loaded by all users. This is not a security problem in itself, since chunks are public files, but unnecessary traffic, and it reveals internal functions. The strategy should therefore check the role and skip the route. Routes with the deprecated `canLoad` are not preloaded at all. After a change of role, the strategy is asked again after the next navigation.' },
    { level: 'scenario', question: 'After activating PreloadAllModules, the first page became slower on phones. Why, and what do you do?', answer: 'Preloading starts after the first navigation, but at this point images, fonts and data of the page are often still loading. The chunks compete for the connection, and their evaluation occupies the processor. Measure with a throttled device. Then delay the start, for example with a timer or an idle callback, and limit the selection to two or three likely areas. Skip it when data saving is on. Compare the metrics LCP and INP of real users before and after.' },
    { level: 'production', question: 'How do you decide for a production application which routes to preload?', answer: 'With figures: the analysis shows which page follows on which, for example "70 percent go from the product to the cart". Preload routes with a high probability and a moderate size. Large, rare areas are loaded on intent, when hovering over the link, or on click. Define a maximum amount in kilobytes. Put the marking in the route configuration so that it is visible in the review. After the release, check whether the waiting time on clicks has fallen and whether the transferred amount is acceptable, and repeat the check at intervals.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Comparison', task: 'Measure an application with three lazy areas without preloading, with `PreloadAllModules` and with a throttled connection.', expected: 'A table shows the transferred size and the waiting time on the click.' },
    { level: 'intermediate', title: 'Marked routes', task: 'Write a strategy that preloads only routes with `preload: true`.', expected: 'The network tab shows only the marked chunks.' },
    { level: 'advanced', title: 'By role', task: 'Extend the strategy so that administration routes are preloaded only for administrators.', expected: 'For normal users, the chunk is never requested.' },
  ],
  quiz: [
    { question: 'What is the default for preloading?', options: ['Everything is loaded', 'Nothing is loaded in advance', 'Only the first route', 'Only marked routes'], answer: 1, explanation: '`NoPreloading` is the default.' },
    { question: 'What does a strategy return if a route is NOT to be loaded?', options: ['false', 'load()', 'of(null) or EMPTY', 'An error'], answer: 2, explanation: 'The method must return an Observable.' },
    { question: 'What is loaded in advance?', options: ['Only the code', 'Code and data', 'Only images', 'The HTML of the page'], answer: 0, explanation: 'Data would have to be prefetched by your own code.' },
  ],
  diagrams: [],
};
