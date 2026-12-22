import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'route-parameters',
  title: 'Route Parameters',
  level: 'intermediate',
  minutes: 20,
  summary: 'Reading variable parts of the path, such as the id of a product: as component inputs, with paramMap, and with conversion and checks.',

  definition: [
    'A route parameter is a variable segment of the path. In `users/:id`, the address `/users/7` gives the parameter `id` the value `"7"`.',
    'With `withComponentInputBinding()`, the router writes parameters directly into inputs with the same name.',
  ],
  why: [
    'One route serves thousands of products. The address says which one is meant, so it can be shared and reloaded.',
    'With inputs, the component does not need to know the router. It can be used and tested like any other component.',
  ],
  internals: [
    'Parameters are always strings. Convert them with a `transform` of the input, for example `numberAttribute`.',
    'If only the parameter changes, the component stays. The input receives the new value, and everything derived from it is calculated again.',
    '`ActivatedRoute.paramMap` is an Observable of the parameters. `snapshot.paramMap` is only the state at one moment.',
    'In Angular 22, child routes inherit all parameters of their parents by default (`paramsInheritanceStrategy: "always"`). Earlier versions required the setting `"always"` for this.',
    'If a child has a parameter with the same name as the parent, the value of the child wins.',
    'Matrix parameters belong to one segment, such as `/books;sort=title`. They are also found in `paramMap`.',
    'An input without a matching value receives `undefined` from the router, even if it has a default value. Handle this in the `transform`.',
  ],
  syntax: [
    {
      title: 'Ways to read a parameter',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, inject, input, numberAttribute } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

// { path: 'users/:id', component: User }  and  provideRouter(routes, withComponentInputBinding())
@Component({ selector: 'app-user', template: \`{{ id() }}\` })
export class User {
  readonly id = input.required({ transform: numberAttribute });   // recommended

  private readonly route = inject(ActivatedRoute);
  readonly params = toSignal(this.route.paramMap);                // follows changes
  readonly first = this.route.snapshot.paramMap.get('id');        // only the value at creation
}`,
    },
  ],
  examples: [
    {
      title: 'Parameter as an input',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, computed, input, numberAttribute } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

@Component({ selector: 'app-user', template: \`<h1>User {{ id() }}</h1><p>Next: {{ next() }}</p>\` })
export class User {
  readonly id = input.required({ transform: numberAttribute });
  protected readonly next = computed(() => this.id() + 1);
  constructor() { console.log('User created'); }
}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/users/7">Seven</a> | <a routerLink="/users/8">Eight</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'users/:id', component: User },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Seven | Eight
→ click "Seven"
console: User created
User 7
Next: 8
→ click "Eight"
User 8
Next: 9`,
      runnable: true,
      steps: [
        'The name of the input is the same as the name of the parameter. No further connection is needed.',
        '`numberAttribute` converts the text "7" into the number 7. Without it, `id() + 1` would give "71".',
        'On the second click, the component is not created again. The input changes, and `next` follows.',
      ],
    },
    {
      title: 'Snapshot or stream',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';
import { map } from 'rxjs';

@Component({
  selector: 'app-article',
  template: \`<p>snapshot: {{ once }}</p><p>paramMap: {{ live() }}</p>\`,
})
export class Article {
  private readonly route = inject(ActivatedRoute);
  protected readonly once = this.route.snapshot.paramMap.get('slug');
  protected readonly live = toSignal(this.route.paramMap.pipe(map((params) => params.get('slug'))));
}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/articles/signals">First</a> | <a routerLink="/articles/router">Second</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'articles/:slug', component: Article },
  ], withHashLocation())],
};`,
      output: `First | Second
→ click "First"
snapshot: signals
paramMap: signals
→ click "Second"
paramMap: router`,
      runnable: true,
      steps: [
        '`once` is read when the component is created. After the second click it still shows the old article.',
        '`paramMap` sends every new set of parameters, and `toSignal` makes a signal of it.',
        'This mistake is common because it is not noticed if you always return to the list between two articles.',
      ],
    },
    {
      title: 'Checking parameters and loading data',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, Service, inject, input, resource } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

interface Product { readonly id: number; readonly name: string; }

@Service()
export class ProductApi {
  async find(id: number): Promise<Product | null> {
    console.log('loading', id);
    await new Promise((resolve) => setTimeout(resolve, 100));
    return [{ id: 1, name: 'Lamp' }, { id: 2, name: 'Chair' }].find((p) => p.id === id) ?? null;
  }
}

/** Accepts only positive whole numbers. Everything else becomes undefined. */
export function toId(value: string | undefined): number | undefined {
  return value !== undefined && /^[1-9]\\d{0,8}$/.test(value) ? Number(value) : undefined;
}

@Component({
  selector: 'app-product',
  template: \`
    @if (productId() === undefined) { <p>Invalid address</p> }
    @else if (product.isLoading()) { <p>Loading</p> }
    @else if (product.hasValue() && product.value(); as p) { <h1>{{ p.name }}</h1> }
    @else { <p>Product not found</p> }
  \`,
})
export class ProductPage {
  private readonly api = inject(ProductApi);
  readonly productId = input(undefined, { transform: toId });
  protected readonly product = resource({
    params: () => this.productId(),                     // undefined: nothing is loaded
    loader: ({ params }) => this.api.find(params),
  });
}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/products/1">One</a> | <a routerLink="/products/99">Ninety-nine</a> | <a routerLink="/products/abc">Letters</a></nav> <router-outlet />\`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'products/:productId', component: ProductPage },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `One | Ninety-nine | Letters
→ click "One"
console: loading 1
Loading
→ wait 100 ms
Lamp
→ click "Ninety-nine"
console: loading 99
Loading
→ wait 100 ms
Product not found
→ click "Letters"
Invalid address`,
      runnable: true,
      steps: [
        'The user can type anything into the address bar. `toId` lets only valid ids through.',
        'If the id is `undefined`, the resource stays idle and no request is sent.',
        'The page distinguishes between loading, found, not found and invalid.',
        'The check in the browser is for convenience. The server must check the id and the permission again.',
      ],
    },
  ],
  lineByLine: [
    { code: 'path: \'users/:id\'', note: '`:id` is the name of the parameter.' },
    { code: 'input.required({ transform: numberAttribute })', note: 'Receives the parameter and converts it to a number.' },
    { code: 'this.route.paramMap', note: 'A stream with every new set of parameters.' },
    { code: 'snapshot.paramMap.get(\'id\')', note: 'The value at this moment. It does not follow changes.' },
  ],
  realWorld: [
    'Product, article and user pages all work with one route and one parameter.',
    'Readable addresses combine id and name: `/products/17-desk-lamp`. Only the id is used for the search.',
    'Nested addresses such as `/projects/3/tasks/12` show to which project a task belongs.',
  ],
  mistakes: [
    { mistake: 'Comparing the parameter with a number: `id() === 7`.', fix: 'It is a string. Convert it with `numberAttribute`.' },
    { mistake: 'Loading the data once in the constructor or in `ngOnInit`.', fix: 'Use `resource` or `switchMap`, so that a new parameter loads new data.' },
    { mistake: 'The input stays `undefined`.', fix: '`withComponentInputBinding()` is missing, or the names differ.' },
    { mistake: 'Relying on the fact that users can only open their own ids.', fix: 'Ids in URLs can be changed. The server must check the owner.' },
  ],
  bestPractices: [
    'Prefer inputs to `ActivatedRoute`.',
    'Convert and check parameters in one place with `transform`.',
    'Use `resource` with the parameter as `params`.',
    'Show a clear page for data that is not found.',
    'Never put secrets or tokens in the path.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you read a route parameter in a modern Angular application?', answer: 'Activate `withComponentInputBinding()` in `provideRouter` and declare an input with the name of the parameter, for example `id = input.required<string>()`. The router sets the input and updates it with each change. The component does not need `ActivatedRoute` and can be tested by simply setting the input.' },
    { level: 'beginner', question: 'Which type do route parameters have?', answer: 'They are always strings, since they come from the URL. For numbers, use `numberAttribute` as `transform`, which returns `NaN` for invalid text, or write your own function that checks strictly. Never assume that the value is valid.' },
    { level: 'intermediate', question: 'What is the difference between snapshot.paramMap and paramMap?', answer: '`snapshot` is the state at one moment, usually when the component was created. `paramMap` is an Observable that sends every change. Since the component is reused when only the parameter changes, the snapshot becomes outdated. It is right in guards and resolvers, which run for each navigation anyway.' },
    { level: 'intermediate', question: 'How does a child route access the parameter of its parent in Angular 22?', answer: 'Parameters are inherited by default, so the child receives `projectId` from `projects/:projectId` directly as an input or in its `paramMap`. Before version 22, the default was `"emptyOnly"`, and `withRouterConfig({ paramsInheritanceStrategy: "always" })` was needed. When upgrading, pay attention to parameters with the same name on several levels: the value of the child wins.' },
    { level: 'advanced', question: 'How does component input binding treat inputs for which there is no value, and why does this matter?', answer: 'By default the router sets them to `undefined`, so that no old values remain. An input with the default `1` therefore receives `undefined` and not `1`. Solve this with a `transform` that replaces `undefined`, or with the option `unmatchedInputBehavior: "undefinedIfStale"`, which leaves inputs alone that the router has never set. Also note that query parameters, path parameters and route data share the same names. Query parameters can be excluded with `queryParams: false`.' },
    { level: 'scenario', question: 'After changing from one product to another, the page briefly shows the old product with the new price. What is the cause?', answer: 'The component is reused. Some parts depend on the parameter and others were loaded once or arrive at different times. Derive everything from one source: the id as an input, and one `resource` whose value contains name and price. While loading, show a loading state instead of the old values. If there are several requests, show them only together, or cancel old ones with `switchMap`. Check also that `@for` and child components do not keep local state, for example with `linkedSignal`.' },
    { level: 'production', question: 'A security test found that changing the id in /invoices/123 shows invoices of other customers. Which measures do you take?', answer: 'The error is on the server: it must check for every request whether the invoice belongs to the signed-in user, and otherwise answer 404 or 403. This is the most important measure, since an attacker does not need the Angular application. Check all similar endpoints and add tests with two users. Evaluate in the logs whether the gap was used, and inform those responsible. Ids that cannot be guessed, such as UUIDs, are only an additional protection. Guards in Angular improve the experience, but are not a security boundary.' },
  ],
  assignments: [
    { level: 'beginner', title: 'User page', task: 'Build a list and a detail page with `:id` as an input.', expected: 'Switching between users works without creating the component again.' },
    { level: 'intermediate', title: 'Strict checking', task: 'Write a `transform` that accepts only existing categories.', expected: 'Invalid addresses show a message, and no request is sent.' },
    { level: 'advanced', title: 'Nested parameters', task: 'Build `/projects/:projectId/tasks/:taskId` and load the data of both levels.', expected: 'Changing the task does not load the project again.' },
  ],
  quiz: [
    { question: 'Which type does a route parameter have?', options: ['number', 'string', 'It depends on the value', 'unknown'], answer: 1, explanation: 'Everything in a URL is text. Convert it explicitly.' },
    { question: 'What is needed so that parameters arrive as inputs?', options: ['withHashLocation()', 'ActivatedRoute', 'FormsModule', 'withComponentInputBinding()'], answer: 3, explanation: 'The feature is stated in `provideRouter`.' },
    { question: 'Why does the snapshot show an old value after changing from /a/1 to /a/2?', options: ['The component is reused', 'The router is too slow', 'The URL is wrong', 'Parameters are cached for a minute'], answer: 0, explanation: 'The snapshot was read at creation, and no new instance is created.' },
  ],
  diagrams: ['angular-routing'],
};
