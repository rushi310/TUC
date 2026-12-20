import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'route-data',
  title: 'Route Data',
  level: 'intermediate',
  minutes: 15,
  summary: 'Fixed values at a route: settings such as breadcrumbs or a layout, read as inputs or centrally for the active route.',

  definition: [
    '`data` is an object at a route with fixed values. The router passes it to the component and to guards.',
    'Route data does not change at run time. Data that must be loaded belongs in `resolve`.',
  ],
  why: [
    'One component can be used for several routes and behave differently, depending on the data.',
    'Common parts such as breadcrumbs, menus and statistics can read information about the page from the configuration.',
  ],
  internals: [
    'With `withComponentInputBinding()`, every key of `data` is written to an input with the same name.',
    'If a name occurs several times, the order of priority is: route data (including resolved data), then path and matrix parameters, then query parameters.',
    'In Angular 22, children inherit the data of their parents. Equal keys of the child overwrite those of the parent.',
    'Results of `resolve` and the `title` are merged into the same object.',
    'The type `Data` is an open object with `any` values. Give it your own interface, so that typing errors are noticed.',
    'Route configuration is part of the delivered code. Everything in `data` is publicly visible.',
  ],
  syntax: [
    {
      title: 'Defining and reading',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, inject, input } from '@angular/core';
import { ActivatedRoute, Routes } from '@angular/router';

@Component({ selector: 'app-list', template: \`{{ heading() }}\` })
export class List {
  readonly heading = input.required<string>();                            // with withComponentInputBinding()
  readonly fromRoute = inject(ActivatedRoute).snapshot.data['heading'] as string;
}

export const routes: Routes = [
  { path: 'open', component: List, data: { heading: 'Open tickets' } },
  { path: 'closed', component: List, data: { heading: 'Closed tickets' } },
];`,
    },
  ],
  examples: [
    {
      title: 'One component, two routes',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, computed, input } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

type Status = 'open' | 'closed';
const TICKETS = [{ id: 1, status: 'open' }, { id: 2, status: 'closed' }, { id: 3, status: 'open' }] as const;

@Component({
  selector: 'app-tickets',
  template: \`<h1>{{ heading() }}</h1><p>{{ tickets().length }} tickets</p>\`,
})
export class Tickets {
  readonly heading = input.required<string>();
  readonly status = input.required<Status>();
  protected readonly tickets = computed(() => TICKETS.filter((t) => t.status === this.status()));
}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/open">To do</a> | <a routerLink="/archive">Archive</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'open', component: Tickets, data: { heading: 'Open tickets', status: 'open' } },
    { path: 'archive', component: Tickets, data: { heading: 'Closed tickets', status: 'closed' } },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `To do | Archive
→ click "To do"
Open tickets
2 tickets
→ click "Archive"
Closed tickets
1 tickets`,
      runnable: true,
      steps: [
        'Both routes use the same component. The data states the difference.',
        'The inputs have the same names as the keys in `data`.',
        'The component does not know where the values come from. In a test, you set the inputs directly.',
      ],
    },
    {
      title: 'Breadcrumbs from the active route',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';
import { filter, map } from 'rxjs';

interface Crumb { readonly label: string; readonly url: string; }

/** Goes from the root to the active page and collects every route that defines its own label. */
function crumbsOf(root: ActivatedRouteSnapshot): readonly Crumb[] {
  const crumbs: Crumb[] = [];
  let url = '';
  for (let route: ActivatedRouteSnapshot | null = root; route; route = route.firstChild) {
    for (const segment of route.url) url += '/' + segment.path;
    const label: unknown = route.routeConfig?.data?.['breadcrumb'];      // own data, not the inherited one
    if (typeof label === 'string') crumbs.push({ label, url });
  }
  return crumbs;
}

@Component({
  selector: 'app-breadcrumbs',
  template: \`<nav aria-label="Breadcrumb">{{ path() }}</nav>\`,
})
export class Breadcrumbs {
  private readonly router = inject(Router);
  private readonly crumbs = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => crumbsOf(this.router.routerState.snapshot.root)),
    ),
    { initialValue: [] },
  );
  protected readonly path = computed(() => this.crumbs().map((c) => c.label + ' (' + c.url + ')').join(' > '));
}

@Component({ selector: 'app-shop', imports: [RouterLink], template: \`<a routerLink="/shop/lamps/desk">Desk lamps</a>\` })
export class Shop {}
@Component({ selector: 'app-lamps', template: \`<h1>Lamps</h1>\` })
export class Lamps {}

@Component({ selector: 'app-root', imports: [RouterOutlet, Breadcrumbs], template: \`<app-breadcrumbs /><router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', redirectTo: 'shop', pathMatch: 'full' },
    {
      path: 'shop',
      data: { breadcrumb: 'Shop' },
      children: [
        { path: '', component: Shop, pathMatch: 'full' },
        { path: 'lamps', data: { breadcrumb: 'Lamps' }, children: [{ path: 'desk', component: Lamps, data: { breadcrumb: 'Desk' } }] },
      ],
    },
  ], withHashLocation())],
};`,
      output: `Shop (/shop)
Desk lamps
→ click "Desk lamps"
Shop (/shop) > Lamps (/shop/lamps) > Desk (/shop/lamps/desk)
Lamps`,
      runnable: true,
      steps: [
        'The component knows no page. It evaluates only the chain of active routes after each navigation.',
        'It reads `routeConfig.data` and not `data`, because the inherited label of the parent would otherwise appear twice.',
        'A real breadcrumb renders a list of links and marks the last entry with `aria-current="page"`.',
        'For names that depend on data, such as a product, use a resolver instead of a fixed text.',
      ],
    },
    {
      title: 'Typed route data',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Route, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

/** All permitted data keys of this application. A typing error becomes a compile error. */
interface PageData {
  readonly permission?: 'orders.read' | 'orders.write';
  readonly trackAs?: string;
}
type PageRoute = Omit<Route, 'data' | 'children'> & { data?: PageData; children?: PageRoute[] };

const definePages = (routes: PageRoute[]): Route[] => routes;
const pageData = (route: ActivatedRouteSnapshot): PageData => route.data;

@Service()
export class Session { readonly permissions = signal<readonly string[]>(['orders.read']); }

const permissionGuard: CanActivateFn = (route) => {
  const { permission, trackAs } = pageData(route);
  const allowed = permission === undefined || inject(Session).permissions().includes(permission);
  console.log(trackAs ?? 'unnamed', allowed ? 'allowed' : 'needs ' + permission);
  return allowed || inject(Router).parseUrl('/denied');
};

@Component({ selector: 'app-page', template: \`<h1>Orders</h1>\` })
export class Page {}
@Component({ selector: 'app-denied', template: \`<h1>No permission</h1>\` })
export class Denied {}

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/orders">Read</a> | <a routerLink="/orders/new">Write</a></nav> <router-outlet />\` })
export class App {}

export const pages = definePages([
  { path: '', children: [], pathMatch: 'full' },
  { path: 'orders', component: Page, canActivate: [permissionGuard], data: { permission: 'orders.read', trackAs: 'order list' } },
  { path: 'orders/new', component: Page, canActivate: [permissionGuard], data: { permission: 'orders.write', trackAs: 'new order' } },
  // @ts-expect-error  Type '"orders.wirte"' is not assignable
  { path: 'typo', component: Page, data: { permission: 'orders.wirte' } },
  { path: 'denied', component: Denied },
]);

export const appConfig: ApplicationConfig = { providers: [provideRouter(pages, withHashLocation())] };`,
      output: `Read | Write
→ click "Read"
console: order list allowed
Orders
→ click "Write"
console: new order needs orders.write
No permission`,
      runnable: true,
      steps: [
        '`Data` from Angular allows every key. `PageData` limits them to the known ones.',
        '`definePages` changes nothing at run time. It only makes TypeScript check the array.',
        'One guard serves all routes and reads the rule from the data. A guard with options, such as `requires("orders.write")`, is the shorter alternative.',
        'The data names a permission, but contains no secret. The server checks it again.',
      ],
    },
  ],
  lineByLine: [
    { code: 'data: { heading: \'Open tickets\' }', note: 'Fixed values at the route.' },
    { code: 'readonly heading = input.required<string>()', note: 'Receives the value with the same name.' },
    { code: 'route.routeConfig?.data', note: 'Only the route\'s own data, without inheritance.' },
    { code: 'route.data', note: 'Own data, inherited data and resolved data together.' },
  ],
  realWorld: [
    'Breadcrumbs, page names for analytics and required permissions are typical route data.',
    'Some applications state in the data whether a page is shown with or without a side menu.',
    'A key for the animation of page changes can be stored there.',
  ],
  mistakes: [
    { mistake: 'Storing changeable values in `data`.', fix: 'It is fixed configuration. Use a service or signal.' },
    { mistake: 'The data comes as an input, but the query parameter has the same name.', fix: 'Route data wins. Choose unique names.' },
    { mistake: '`route.data["breadcrum"]` with a typing error.', fix: 'It returns `undefined` without an error. Define an interface.' },
    { mistake: 'Keys or passwords in the route data.', fix: 'Everything in the bundle is public.' },
  ],
  bestPractices: [
    'Define an interface for the permitted keys.',
    'Read the data as inputs.',
    'Use guards with options if only guards need the value.',
    'Use `title` for the title and not your own key.',
    'Keep the data small. Content does not belong there.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the data property of a route for?', answer: 'It stores fixed values that belong to the route, such as a heading, a label for breadcrumbs or a required permission. Guards, the component and common parts of the layout can read them. It is not intended for data that changes or must be loaded.' },
    { level: 'beginner', question: 'How does a component receive route data?', answer: 'With `withComponentInputBinding()` through an input with the name of the key. Otherwise through `ActivatedRoute`, as the Observable `data` or as `snapshot.data`. The input is preferable, since the component then does not depend on the router.' },
    { level: 'intermediate', question: 'What is the difference between data and resolve?', answer: '`data` contains fixed values from the configuration and is available immediately. `resolve` contains functions that load values during the navigation. Both results end up in the same object, so they must not use the same key.' },
    { level: 'intermediate', question: 'Which value wins if a path parameter, a query parameter and route data have the same name?', answer: 'With component input binding, route data has the highest priority, then path and matrix parameters, then query parameters. This is useful: a user cannot overwrite a fixed setting by adding a query parameter. Still, clear, different names are better.' },
    { level: 'advanced', question: 'How do you make route data type-safe?', answer: 'Angular types `data` as an object with any keys. Define an interface with the permitted keys and create the routes through a small function or with `satisfies` and a derived type that replaces `data`. Reading also happens through one function that returns this interface. So typing errors are found while compiling. For values that cannot be trusted, check at run time, but route data comes from your own code.' },
    { level: 'scenario', question: 'The marketing department wants a different banner per page, which it can change itself. Is route data the right place?', answer: 'No. Route data is part of the program code, so every change would need a new build and deployment. At most a stable key such as `bannerId` or the page name belongs in the route. The content comes from a CMS or an API and is loaded with this key. Consider a default if the CMS does not answer, caching, and sanitising of HTML. This way, the route remains stable configuration and the content can be changed at any time.' },
    { level: 'production', question: 'After the upgrade to Angular 22, some pages have wrong breadcrumbs and a wrong layout. What is the probable cause?', answer: 'The default for inheritance changed from `"emptyOnly"` to `"always"`. Children now receive the data and parameters of all their parents. Code that concluded from a missing key that "this page has no breadcrumb" now finds the value of the parent. As a quick measure, set `paramsInheritanceStrategy: "emptyOnly"` with `withRouterConfig`. Then correct the evaluation: read `routeConfig.data` for the route\'s own values, or set the key explicitly in the child. Tests for breadcrumbs with nested routes prevent a repetition.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Two lists, one component', task: 'Show active and archived users with the same component and route data.', expected: 'The component contains no comparison with the URL.' },
    { level: 'intermediate', title: 'Breadcrumb with links', task: 'Extend the breadcrumb component to a list of links with correct ARIA attributes.', expected: 'The last entry is not a link and has `aria-current="page"`.' },
    { level: 'advanced', title: 'Checked configuration', task: 'Write a test that goes through all routes and checks that every page has a title and a name for analytics.', expected: 'A new page without these details makes the test fail.' },
  ],
  quiz: [
    { question: 'What belongs in the data of a route?', options: ['The shopping cart', 'A fixed label for the breadcrumb', 'The API key', 'The loaded product'], answer: 1, explanation: 'Route data is fixed, public configuration.' },
    { question: 'What wins with the same name: route data or query parameter?', options: ['Route data', 'Query parameter', 'The longer value', 'An error occurs'], answer: 0, explanation: 'So settings cannot be overwritten through the address.' },
    { question: 'How do you read only the route\'s own data without inherited values?', options: ['route.params', 'route.data', 'route.routeConfig?.data', 'router.url'], answer: 2, explanation: 'In Angular 22, `route.data` contains the data of all parents.' },
  ],
  diagrams: [],
};
