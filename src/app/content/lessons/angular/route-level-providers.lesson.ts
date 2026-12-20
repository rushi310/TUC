import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'route-level-providers',
  title: 'Route-level Providers',
  level: 'intermediate',
  minutes: 20,
  summary: 'Services that exist only for one area of the application: providers on routes, their lifetime, and different settings per area.',

  definition: [
    'A route can have a `providers` array. The services in it are available to this route and its children, but not to the rest of the application.',
    'Angular creates an environment injector of its own for such a route.',
  ],
  why: [
    'Services of an area do not burden the rest and cannot be used there by mistake.',
    'One area can use a different setting or implementation than the others.',
  ],
  internals: [
    'The injector of the route lies between that of the components and the root injector. Guards, resolvers and components of the route use it.',
    'It is created when the route is matched for the first time, and is kept by default, even after leaving. The state of its services therefore survives.',
    'Since Angular 22.2, `withAutoCleanupInjectors()` together with a `RouteReuseStrategy` whose `shouldDestroyInjector` returns `true` can destroy unused ones.',
    'If the service should end on leaving, provide it in the layout component of the area.',
    'A service with `providedIn: "root"` that is additionally listed at the route has two instances: one for the area and one for the rest.',
    'Functions such as `provideHttpClient()` may also be used here. `withRequestsMadeViaParent()` passes requests on to the outer client.',
    '`provideEnvironmentInitializer` runs a function when the area is opened for the first time.',
  ],
  syntax: [
    {
      title: 'Providers on a route',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Injectable, InjectionToken } from '@angular/core';
import { Routes } from '@angular/router';

@Component({ selector: 'app-page', template: \`\` }) export class Page {}
@Injectable() export class ReportService {}
export const PAGE_SIZE = new InjectionToken<number>('PAGE_SIZE');

// reports/reports.routes.ts, loaded with loadChildren
export default [
  {
    path: '',
    providers: [ReportService, { provide: PAGE_SIZE, useValue: 50 }],
    children: [{ path: '', component: Page }, { path: ':id', component: Page }],
  },
] satisfies Routes;`,
    },
  ],
  examples: [
    {
      title: 'A service only for one area',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Injectable, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Injectable()
export class ReportFilter { readonly year = signal(2026); }

@Component({ selector: 'app-sales', template: \`<p>Sales {{ filter.year() }}</p><button type="button" (click)="filter.year.set(2025)">Previous year</button>\` })
export class Sales { protected readonly filter = inject(ReportFilter); }

@Component({ selector: 'app-costs', template: \`<p>Costs {{ filter.year() }}</p>\` })
export class Costs { protected readonly filter = inject(ReportFilter); }

@Component({ selector: 'app-home', template: \`<p>Filter here: {{ filter === null ? 'none' : 'available' }}</p>\` })
export class Home { protected readonly filter = inject(ReportFilter, { optional: true }); }

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/">Start</a> | <a routerLink="/reports/sales">To sales</a> | <a routerLink="/reports/costs">To costs</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', component: Home, pathMatch: 'full' },
    { path: 'reports', providers: [ReportFilter], children: [{ path: 'sales', component: Sales }, { path: 'costs', component: Costs }] },
  ], withHashLocation())],
};`,
      output: `Start | To sales | To costs
Filter here: none
→ click "To sales"
Sales 2026
[Previous year]
→ click "Previous year"
Sales 2025
→ click "To costs"
Costs 2025`,
      runnable: true,
      steps: [
        'The service is provided at the route `reports`. Both report pages share the same instance.',
        'The start page does not find it. With `optional: true`, it receives `null` instead of an error.',
        'The change to 2025 is therefore visible on the costs page.',
      ],
    },
    {
      title: 'Different settings per area',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, InjectionToken, inject } from '@angular/core';
import { RouterLink, RouterOutlet, Routes, provideRouter, withHashLocation } from '@angular/router';

export interface CatalogConfig { readonly title: string; readonly pageSize: number; }
export const CATALOG = new InjectionToken<CatalogConfig>('CATALOG');

@Component({ selector: 'app-catalog', template: \`<h1>{{ config.title }}</h1><p>{{ config.pageSize }} per page</p>\` })
export class Catalog { protected readonly config = inject(CATALOG); }

/** The same feature for several areas. */
export function catalogRoutes(config: CatalogConfig): Routes {
  return [{ path: '', component: Catalog, providers: [{ provide: CATALOG, useValue: config }] }];
}

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/books">To books</a> | <a routerLink="/films">To films</a></nav> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'books', children: catalogRoutes({ title: 'Books', pageSize: 20 }) },
    { path: 'films', children: catalogRoutes({ title: 'Films', pageSize: 12 }) },
  ], withHashLocation())],
};`,
      output: `To books | To films
→ click "To books"
Books
20 per page
→ click "To films"
Films
12 per page`,
      runnable: true,
      steps: [
        '`catalogRoutes` creates the routes of the feature together with its configuration.',
        'Every area has its own injector with its own value for the token.',
        'Deeply nested components and services of the feature can also inject `CATALOG`, without passing on inputs.',
        'For a single value that only the page needs, route `data` is simpler.',
      ],
    },
    {
      title: 'Lifetime: route or layout component',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, DestroyRef, Injectable, inject, provideEnvironmentInitializer } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Injectable()
export class RouteScoped { count = 0; }

@Injectable()
export class LayoutScoped {
  count = 0;
  constructor() { inject(DestroyRef).onDestroy(() => console.log('layout service destroyed')); }
}

@Component({ selector: 'app-visit', template: \`<p>route {{ route.count }}, layout {{ layout.count }}</p>\` })
export class Visit {
  protected readonly route = inject(RouteScoped);
  protected readonly layout = inject(LayoutScoped);
  constructor() { this.route.count++; this.layout.count++; }
}

@Component({ selector: 'app-layout', imports: [RouterOutlet], providers: [LayoutScoped], template: \`<router-outlet />\` })
export class Layout {}

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/">Start</a> | <a routerLink="/area">To area</a></nav> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    {
      path: 'area',
      component: Layout,
      providers: [RouteScoped, provideEnvironmentInitializer(() => console.log('area opened for the first time'))],
      children: [{ path: '', component: Visit }],
    },
  ], withHashLocation())],
};`,
      output: `Start | To area
→ click "To area"
console: area opened for the first time
route 1, layout 1
→ click "Start"
console: layout service destroyed
→ click "To area"
route 2, layout 1`,
      runnable: true,
      steps: [
        'The service of the route is kept after leaving. On the second visit it counts on.',
        'The service of the layout component is destroyed together with the component and begins anew.',
        'The initializer runs only once, when the injector of the route is created.',
        'Choose by lifetime: cache and connection at the route, form state and selection at the layout component.',
      ],
    },
  ],
  lineByLine: [
    { code: 'providers: [ReportFilter]', note: 'Valid for this route and everything below it.' },
    { code: '{ provide: CATALOG, useValue: config }', note: 'A different value per area.' },
    { code: 'provideEnvironmentInitializer(...)', note: 'Runs when the area is opened for the first time.' },
    { code: '{ optional: true }', note: 'Returns `null` outside the area.' },
  ],
  realWorld: [
    'Feature libraries export their routes together with their providers.',
    'An administration area uses its own API address or its own interceptor.',
    'State libraries register the state of a feature at its route.',
  ],
  mistakes: [
    { mistake: 'Expecting that the state is deleted on leaving.', fix: 'The injector is kept by default. Provide the service in the layout component or reset it.' },
    { mistake: 'Listing a root service additionally at the route.', fix: 'Two instances arise. Decide for one place.' },
    { mistake: 'Injecting the service in a dialog or a root service.', fix: 'They use a different injector. Pass the injector to the dialog, or provide the service higher up.' },
    { mistake: 'Providing the same service in each child route.', fix: 'Every child gets its own instance. Provide it at the common parent.' },
  ],
  bestPractices: [
    'Provide services of an area at its topmost route.',
    'Use `@Injectable()` without `providedIn` for them, so that wrong use is noticed.',
    'Use a root service if the state applies to the whole application.',
    'Note the desired lifetime in a comment.',
    'Export features as a function that returns routes.',
  ],
  interview: [
    { level: 'beginner', question: 'What do providers on a route do?', answer: 'They make services available for this route and its children. Angular creates a separate injector for this. The rest of the application does not find these services. This limits their use to the area for which they are intended.' },
    { level: 'beginner', question: 'Why would you provide a service on a route instead of in root?', answer: 'Because it belongs to one area: its state has no meaning elsewhere, or the area needs its own configuration. It is also visible from the code who uses it. For the size of the bundle, this is usually not the reason, since root services are also placed in lazy chunks.' },
    { level: 'intermediate', question: 'How long does a service that was provided on a route live?', answer: 'From the first use until the application ends, because the router keeps the injector of the route. Leaving the page does not destroy it. If a shorter lifetime is needed, the service is provided in the layout component. Since version 22.2, the router can also destroy unused injectors with `withAutoCleanupInjectors()` and a suitable `RouteReuseStrategy`.' },
    { level: 'intermediate', question: 'In which order does Angular search when a routed component injects a service?', answer: 'First in the element injectors: the component itself and its surrounding components, including the layout component. Then in the environment injectors: that of the route, then those of the parent routes, and finally the root injector. The first match wins. So a provider on the route covers the root service of the same name.' },
    { level: 'advanced', question: 'How do you give one area its own HTTP interceptor?', answer: 'List `provideHttpClient(withInterceptors([...]), withRequestsMadeViaParent())` in the providers of the route. This creates a separate `HttpClient` for the area with its own interceptors. `withRequestsMadeViaParent()` makes the requests then pass through the interceptors of the outer client, so login and error handling remain effective. Note that a root service that the area uses still has the outer client, since it was created in the root injector. Often, an interceptor with a condition on the URL is simpler.' },
    { level: 'scenario', question: 'In a checkout with providers on the route, the old address appears on the second order. How do you solve it?', answer: 'The injector of the route is kept, and with it the state service. The cleanest solution is to move the service into the `providers` of the layout component of the checkout. It is then destroyed on leaving, and each checkout begins empty. If guards or resolvers of the route need the service, this does not work, since they have no access to the component injector. In that case add a method `reset()` and call it after completion and on entering. A test runs through the checkout twice and checks for empty fields.' },
    { level: 'production', question: 'How do you use route-level providers to keep a large application with several teams maintainable?', answer: 'Every team delivers a function such as `provideOrders()` or a routes file with its providers, and the main application only includes it. Services without `providedIn` stay internal: if another team injects them, it gets an error immediately. For intentional exchange there is a small public interface, for example an `InjectionToken` in a shared library. Lint rules prohibit deep imports. Check with two instances of the same service whether something is provided twice, which often happens with root services in route arrays.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Area filter', task: 'Build three report pages that share a filter. The rest of the application must not have access to it.', expected: 'The filter is kept when changing between the reports and is not found on the start page.' },
    { level: 'intermediate', title: 'Feature used twice', task: 'Use the same list feature for customers and suppliers with different texts and addresses of the API.', expected: 'There is only one set of components, and the difference is in the configuration.' },
    { level: 'advanced', title: 'Choosing the lifetime', task: 'Build a checkout whose state ends on leaving, and a cache that stays.', expected: 'A log proves both lifetimes.' },
  ],
  quiz: [
    { question: 'Who can use a service from the providers of a route?', options: ['The whole application', 'Only the component of the route', 'The route and its children', 'Only guards'], answer: 2, explanation: 'The injector of the route lies below the root injector.' },
    { question: 'What happens to the service when the user leaves the area?', options: ['It is kept by default', 'It is always destroyed', 'It is moved to root', 'An error occurs'], answer: 0, explanation: 'The router keeps the injector of the route.' },
    { question: 'Where do you provide a service that should end on leaving the area?', options: ['In root', 'At the route', 'In main.ts', 'In the layout component of the area'], answer: 3, explanation: 'It is destroyed together with the component.' },
  ],
  diagrams: [],
};
