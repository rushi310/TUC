import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'resolvers',
  title: 'Resolvers',
  level: 'intermediate',
  minutes: 25,
  summary: 'Loading data before a page opens: ResolveFn, errors and redirects, and the decision between a resolver and a loading state in the component.',

  definition: [
    'A resolver is a function that loads data during the navigation. The page opens only when the data is there.',
    'In the route, `resolve` connects names with resolvers. The component receives the results as inputs or through `ActivatedRoute.data`.',
  ],
  why: [
    'The component does not need a case "data not there yet". Page and data appear together.',
    'If the data does not exist, the resolver can redirect before an empty page is visible.',
  ],
  internals: [
    'Resolvers run after the guards. Several of them on the same route run at the same time.',
    'The resolvers of a child wait for those of the parent, whose results they can read in `route.data`.',
    'The router takes the last value of an Observable and waits for its completion. An Observable that never completes blocks the navigation. Use `take(1)` or `first()`.',
    'During loading, the old page stays visible. Without an indicator, the click seems to have no effect.',
    'A resolver may return a `RedirectCommand` to redirect.',
    'An error leads to `NavigationError`. `withNavigationErrorHandler` handles it centrally.',
    'With `runGuardsAndResolvers` you determine whether a change of query parameters loads again.',
    'Angular 22.2 additionally offers `resources` on routes as a developer preview. The notation may still change.',
  ],
  syntax: [
    {
      title: 'A resolver and its use',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, inject, input, Service } from '@angular/core';
import { ResolveFn, Routes } from '@angular/router';

interface Course { readonly id: string; readonly title: string; }
@Service() export class CourseApi { async get(id: string): Promise<Course> { return { id, title: 'CSS' }; } }

export const courseResolver: ResolveFn<Course> = (route) => inject(CourseApi).get(route.paramMap.get('id') ?? '');

@Component({ selector: 'app-course', template: \`<h1>{{ course().title }}</h1>\` })
export class CoursePage { readonly course = input.required<Course>(); }   // with withComponentInputBinding()

export const routes: Routes = [{ path: 'courses/:id', component: CoursePage, resolve: { course: courseResolver } }];`,
    },
  ],
  examples: [
    {
      title: 'Page and data appear together',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, input } from '@angular/core';
import { ResolveFn, RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

interface Course { readonly title: string; readonly hours: number; }

@Service()
export class CourseApi {
  async get(id: string): Promise<Course> {
    console.log('loading course', id);
    await new Promise((resolve) => setTimeout(resolve, 200));
    return { title: 'Course ' + id, hours: 12 };
  }
}

export const courseResolver: ResolveFn<Course> = (route) => inject(CourseApi).get(route.paramMap.get('id') ?? '');

@Component({ selector: 'app-course', template: \`<h1>{{ course().title }}</h1><p>{{ course().hours }} hours</p>\` })
export class CoursePage { readonly course = input.required<Course>(); }

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/courses/4">Open</a></nav> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'courses/:id', component: CoursePage, resolve: { course: courseResolver } },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Open
→ click "Open"
console: loading course 4
→ wait 200 ms
Course 4
12 hours`,
      runnable: true,
      steps: [
        'The click starts the resolver. Until it is finished, the page stays as it was.',
        'The key `course` in `resolve` corresponds to the name of the input.',
        'The component contains no loading state, since the data is always there.',
      ],
    },
    {
      title: 'Not found and errors',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, input } from '@angular/core';
import {
  RedirectCommand, ResolveFn, Router, RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation, withNavigationErrorHandler,
} from '@angular/router';

interface Order { readonly id: string; readonly total: number; }

@Service()
export class OrderApi {
  async find(id: string): Promise<Order | null> {
    if (id === '500') throw new Error('Server error');
    return id === '1' ? { id, total: 250 } : null;
  }
}

export const orderResolver: ResolveFn<Order> = async (route) => {
  const router = inject(Router);
  const order = await inject(OrderApi).find(route.paramMap.get('id') ?? '');
  return order ?? new RedirectCommand(router.parseUrl('/not-found'), { skipLocationChange: true });
};

@Component({ selector: 'app-order', template: \`<h1>Order {{ order().id }}: {{ order().total }}</h1>\` })
export class OrderPage { readonly order = input.required<Order>(); }
@Component({ selector: 'app-not-found', template: \`<h1>This order does not exist</h1>\` })
export class NotFound {}
@Component({ selector: 'app-error', template: \`<h1>Something went wrong</h1>\` })
export class ErrorPage {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/orders/1">One</a> | <a routerLink="/orders/2">Two</a> | <a routerLink="/orders/500">Five hundred</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'orders/:id', component: OrderPage, resolve: { order: orderResolver } },
    { path: 'not-found', component: NotFound },
    { path: 'error', component: ErrorPage },
  ],
  withHashLocation(), withComponentInputBinding(),
  withNavigationErrorHandler((event) => {
    console.log('navigation failed:', event.url, (event.error as Error).message);
    return new RedirectCommand(inject(Router).parseUrl('/error'), { skipLocationChange: true });
  }))],
};`,
      output: `One | Two | Five hundred
→ click "One"
Order 1: 250
→ click "Two"
This order does not exist
→ click "Five hundred"
console: navigation failed: /orders/500 Server error
Something went wrong`,
      runnable: true,
      steps: [
        'The expected case "does not exist" is handled by the resolver itself with a `RedirectCommand`.',
        'The unexpected error goes to the central handler. Not every resolver needs its own error handling.',
        '`ResolveFn<Order>` allows `Order` or `RedirectCommand`. The component always receives a real order.',
        '`skipLocationChange` keeps the desired address visible.',
      ],
    },
    {
      title: 'Resolver or loading state?',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, input, resource } from '@angular/core';
import { ResolveFn, RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

@Service()
export class Api {
  async product(): Promise<string> { await wait(100); return 'Desk lamp'; }
  async reviews(): Promise<readonly string[]> { await wait(500); return ['Very bright', 'Nice']; }
}

const product: ResolveFn<string> = () => inject(Api).product();
const reviews: ResolveFn<readonly string[]> = () => inject(Api).reviews();

@Component({ selector: 'app-all', template: \`<h1>{{ product() }}</h1><p>{{ reviews().length }} reviews</p>\` })
export class AllResolved {
  readonly product = input.required<string>();
  readonly reviews = input.required<readonly string[]>();
}

@Component({
  selector: 'app-mixed',
  template: \`
    <h1>{{ product() }}</h1>
    @if (reviews.hasValue()) { <p>{{ reviews.value().length }} reviews</p> } @else { <p>Loading reviews</p> }
  \`,
})
export class Mixed {
  private readonly api = inject(Api);
  readonly product = input.required<string>();                              // important: waits
  protected readonly reviews = resource({ loader: () => this.api.reviews() });   // unimportant: follows later
}

@Component({ selector: 'app-root', imports: [RouterLink, RouterOutlet], template: \`<nav><a routerLink="/all">Wait for all</a> | <a routerLink="/mixed">Show early</a></nav> <router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'all', component: AllResolved, resolve: { product, reviews } },
    { path: 'mixed', component: Mixed, resolve: { product } },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Wait for all | Show early
→ click "Wait for all"
(no change)
→ wait 100 ms
(no change)
→ wait 400 ms
Desk lamp
2 reviews
→ click "Show early"
(no change)
→ wait 100 ms
Loading reviews
→ wait 500 ms
2 reviews`,
      runnable: true,
      steps: [
        '"Wait for all": both resolvers run in parallel, but the slowest one determines the waiting time of 500 ms.',
        '"Show early": the important part appears after 100 ms. The reviews follow with their own loading state.',
        'Use a resolver for what the page cannot exist without, and for what decides about a redirect.',
        'Load everything else in the component, where partial errors can also be displayed in place.',
      ],
    },
  ],
  lineByLine: [
    { code: 'resolve: { course: courseResolver }', note: 'Key = name of the input, value = resolver.' },
    { code: 'ResolveFn<Course>', note: 'Function that returns the data, also as a promise or an Observable.' },
    { code: 'new RedirectCommand(...)', note: 'The resolver redirects instead of delivering data.' },
    { code: 'withNavigationErrorHandler(...)', note: 'One place for all failed navigations.' },
  ],
  realWorld: [
    'Detail pages load the main object with a resolver and show a "not found" page otherwise.',
    'The title of the page can be calculated from resolved data.',
    'Dashboards with many tiles load without resolvers, so that every tile appears as soon as it is ready.',
  ],
  mistakes: [
    { mistake: 'A resolver for slow, unimportant data.', fix: 'The whole page waits. Load it in the component.' },
    { mistake: 'No indication during the navigation.', fix: 'Show a loading bar using `router.currentNavigation()`.' },
    { mistake: 'Returning an Observable that never completes, such as from a store.', fix: 'Add `take(1)`.' },
    { mistake: 'Expecting the resolver to keep the data up to date.', fix: 'It runs once per navigation. For live data use a service or a resource.' },
  ],
  bestPractices: [
    'Keep resolvers small: call a service and nothing else.',
    'Handle "not found" in the resolver and errors centrally.',
    'Avoid chains: several resolvers on one route run in parallel.',
    'Reuse resolvers through functions with options.',
    'Decide by the question: is the page useful without this data?',
  ],
  interview: [
    { level: 'beginner', question: 'What is a resolver?', answer: 'A function that the router executes before activating a route to load data. The navigation waits for the result. The component then receives the data as an input or through the route data, so it never has to show an incomplete state.' },
    { level: 'beginner', question: 'How does the component get the resolved data?', answer: 'With `withComponentInputBinding()` through an input with the name of the key in `resolve`. Without it, through `inject(ActivatedRoute).data`, an Observable, or through `snapshot.data`. The input is shorter and makes tests easier.' },
    { level: 'intermediate', question: 'In which order do guards and resolvers run?', answer: 'First all guards. If one refuses, no resolver runs, so no unnecessary data is loaded. Then the resolvers of the parent and then those of the children. Resolvers of the same route run in parallel.' },
    { level: 'intermediate', question: 'Why can a navigation hang because of a resolver?', answer: 'The router waits until the Observable completes and then takes the last value. A stream that stays open, for example from a `BehaviorSubject` or a WebSocket, never completes. `take(1)` or `first()` solves it. Requests with `HttpClient` complete on their own. A time limit protects against a server that does not answer.' },
    { level: 'advanced', question: 'When do you choose a resolver and when a loading state in the component?', answer: 'A resolver suits data without which the page has no meaning, that arrives quickly, or that decides about a redirect. With SSR, it also makes sure the content is in the HTML, although a resource in the component does so too. Disadvantages: the user waits on the old page, and the slowest request determines the time. Loading states in the component let the page appear immediately, allow independent parts and errors per part, and repeating is easy. I usually resolve the main object at most and load the rest in the component.' },
    { level: 'scenario', question: 'After introducing resolvers, users click several times on links because nothing seems to happen. What do you change?', answer: 'The router keeps the old page until the data is there. First show immediately that something is happening: a bar at the top that depends on `router.currentNavigation()`, after a short delay, so that fast pages do not flicker. Announce it for screen readers. Then shorten the time: move slow, secondary data into the component, load in parallel, cache, or prefetch when hovering over the link. Measure the duration between `ResolveStart` and `ResolveEnd` for real users and set a limit above which a resolver is not permitted.' },
    { level: 'production', question: 'A list page uses a resolver. After changing the filter in the URL, the list does not change. How do you solve this in a large project?', answer: 'By default, resolvers run again only when path or matrix parameters change. With `runGuardsAndResolvers: "pathParamsOrQueryParamsChange"` they also react to query parameters. For lists with frequent filtering I would rather abandon the resolver: every change would be a waiting navigation, and the guards would also run each time. A resource whose parameters come from the query inputs loads only the list, shows its own loading state and cancels outdated requests. Establish the rule for the project in writing: resolvers for main objects, resources for lists.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Course page', task: 'Load a course with a resolver and show title and duration.', expected: 'The component contains no case for missing data.' },
    { level: 'intermediate', title: 'Three outcomes', task: 'Handle found, not found and server error for a customer page.', expected: 'Every case shows its own page, and the address stays.' },
    { level: 'advanced', title: 'Comparison', task: 'Build the same page with a resolver and with a resource, with a delay of two seconds.', expected: 'A short text describes the differences that users notice and gives a recommendation.' },
  ],
  quiz: [
    { question: 'When do resolvers run?', options: ['Before the guards', 'After the guards and before the component is created', 'After rendering', 'At the start of the application'], answer: 1, explanation: 'So nothing is loaded if a guard refuses.' },
    { question: 'What determines the waiting time with three resolvers on one route?', options: ['The sum', 'The first', 'The slowest one', 'The number of fields'], answer: 2, explanation: 'They run in parallel.' },
    { question: 'Which data should NOT be in a resolver?', options: ['The main object', 'Data that decides about a redirect', 'The title', 'Slow secondary data'], answer: 3, explanation: 'It would delay the whole page.' },
  ],
  diagrams: [],
};
