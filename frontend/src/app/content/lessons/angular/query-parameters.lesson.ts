import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'query-parameters',
  title: 'Query Parameters',
  level: 'intermediate',
  minutes: 20,
  summary: 'Optional settings in the address after the question mark: reading, setting, merging and preserving them, and the fragment.',

  definition: [
    'Query parameters are optional values behind `?` in the URL, such as `/products?sort=price&page=2`.',
    'The fragment is the part behind `#`. It points to a place on the page.',
  ],
  why: [
    'Filters, sorting and page numbers in the URL survive a reload, can be shared, and work with the back button.',
    'They are independent of the route. The same page works with and without them.',
  ],
  internals: [
    'All values are strings. If a name occurs several times, `getAll("tag")` returns all values.',
    'By default, a navigation removes the existing query parameters. `queryParamsHandling: "merge"` combines them, and `"preserve"` keeps them unchanged.',
    'With `"merge"`, the value `null` removes a parameter.',
    '`replaceUrl: true` replaces the entry in the browser history. Use it for changes such as typing in a search field.',
    'Guards and resolvers do not run again if only query parameters change. `runGuardsAndResolvers` can change this.',
    'With `withComponentInputBinding()`, query parameters are also written to inputs with the same name.',
  ],
  syntax: [
    {
      title: 'Links and navigation',
      level: 'beginner',
      language: 'html',
      code: `<a routerLink="/products" [queryParams]="{ sort: 'price', page: 1 }">Cheapest first</a>
<a [routerLink]="[]" [queryParams]="{ page: 2 }" queryParamsHandling="merge">Page 2</a>
<a [routerLink]="[]" [queryParams]="{ sort: null }" queryParamsHandling="merge">Remove sorting</a>
<a routerLink="/help" fragment="payment">Help on payment</a>`,
    },
  ],
  examples: [
    {
      title: 'Reading parameters as inputs',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, input } from '@angular/core';
import { RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

type Sort = 'name' | 'price';
const toSort = (value: string | undefined): Sort => (value === 'price' ? 'price' : 'name');

@Component({ selector: 'app-products', template: \`<p>Sorted by {{ sort() }}</p>\` })
export class Products {
  readonly sort = input('name' as Sort, { transform: toSort });
}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`
    <nav>
      <a routerLink="/products">Default</a> | <a routerLink="/products" [queryParams]="{ sort: 'price' }">By price</a> |
      <a routerLink="/products" [queryParams]="{ sort: 'nonsense' }">Invalid</a>
    </nav>
    <router-outlet />
  \`,
})
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([
    { path: '', children: [], pathMatch: 'full' },
    { path: 'products', component: Products },
  ], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Default | By price | Invalid
→ click "Default"
Sorted by name
→ click "By price"
Sorted by price
→ click "Invalid"
Sorted by name`,
      runnable: true,
      steps: [
        '`sort` is a query parameter, so it does not appear in the route configuration.',
        'Without the parameter, the router passes `undefined`. The `transform` turns it into the default value.',
        'Unknown values also become the default value. Values from the address must always be checked.',
      ],
    },
    {
      title: 'Merging, removing and preserving',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, inject } from '@angular/core';
import { Params, Router, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';

@Component({ selector: 'app-products', template: \`\` })
export class Products {}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: \`
    <button type="button" (click)="change({ sort: 'price' })">Sort</button>
    <button type="button" (click)="change({ page: 2 })">Page 2</button>
    <button type="button" (click)="change({ sort: null })">Remove sorting</button>
    <button type="button" (click)="replace({ q: 'lamp' })">New search</button>
    <router-outlet />
  \`,
})
export class App {
  private readonly router = inject(Router);

  protected async change(queryParams: Params): Promise<void> {
    await this.router.navigate([], { queryParams, queryParamsHandling: 'merge' });
    console.log(this.router.url);
  }
  protected async replace(queryParams: Params): Promise<void> {
    await this.router.navigate([], { queryParams });          // without handling: the others are removed
    console.log(this.router.url);
  }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: '', component: Products }], withHashLocation())],
};`,
      output: `[Sort] [Page 2] [Remove sorting] [New search]
→ click "Sort"
console: /?sort=price
→ click "Page 2"
console: /?sort=price&page=2
→ click "Remove sorting"
console: /?page=2
→ click "New search"
console: /?q=lamp`,
      runnable: true,
      steps: [
        'An empty array of commands means "stay on this route" and change only the parameters.',
        '`merge` keeps the other parameters. `null` removes one of them.',
        'Without `queryParamsHandling`, only the new parameters remain. For a new search this is right, since page 2 of the old search has no meaning.',
      ],
    },
    {
      title: 'The URL as the only state of a filter',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, computed, inject, input } from '@angular/core';
import { Router, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

const COURSES = [
  { name: 'CSS Grid', level: 'beginner' }, { name: 'CSS Animations', level: 'advanced' },
  { name: 'Angular Forms', level: 'beginner' }, { name: 'Angular SSR', level: 'advanced' },
] as const;

const text = (value: string | undefined): string => (value ?? '').slice(0, 50);

@Component({
  selector: 'app-courses',
  template: \`
    <label>Search <input #box [value]="q()" (input)="update({ q: box.value || null })" /></label>
    <label>Level
      <select #levels (change)="update({ level: levels.value || null })">
        @for (option of options; track option.value) {
          <option [value]="option.value" [selected]="option.value === level()">{{ option.label }}</option>
        }
      </select>
    </label>
    <p role="status">{{ found().length }} found</p>
    <ul>@for (course of found(); track course.name) { <li>{{ course.name }}</li> }</ul>
  \`,
})
export class Courses {
  private readonly router = inject(Router);
  readonly q = input('', { transform: text });
  readonly level = input('', { transform: text });
  protected readonly options = [{ value: '', label: 'All' }, { value: 'beginner', label: 'Beginner' }, { value: 'advanced', label: 'Advanced' }];

  protected readonly found = computed(() =>
    COURSES.filter((c) => c.name.toLowerCase().includes(this.q().toLowerCase()) && (!this.level() || c.level === this.level())));

  protected async update(queryParams: { q?: string | null; level?: string | null }): Promise<void> {
    await this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: 'q' in queryParams });
    console.log(this.router.url);
  }
}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: '', component: Courses }], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Search [] Level [All]
4 found
CSS Grid
CSS Animations
Angular Forms
Angular SSR
→ type "css" into "Search"
console: /?q=css
Search [css] Level [All]
2 found
→ choose "Advanced" in "Level"
console: /?q=css&level=advanced
Search [css] Level [Advanced]
1 found`,
      runnable: true,
      steps: [
        'The component has no own state for the filter. The fields write to the URL, and the inputs read from it.',
        'A copied address therefore shows the same result, and a reload changes nothing.',
        'While typing, `replaceUrl` prevents every letter from becoming an entry in the history. A change of the level creates one, so that "back" works.',
        'The text is limited in length. For server requests, add a delay with `debounceTime`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'queryParamsHandling="merge"', note: 'Combines new and existing parameters.' },
    { code: '{ sort: null }', note: 'Removes the parameter when merging.' },
    { code: 'replaceUrl: true', note: 'No new entry in the history.' },
    { code: 'fragment="payment"', note: 'Adds `#payment` to the address.' },
  ],
  realWorld: [
    'Shops write all filters into the address, so customers can send a link with their selection.',
    'Campaign links carry parameters such as `utm_source`, which the application reads for statistics.',
    'After signing in, `returnUrl` as a query parameter leads back to the desired page.',
  ],
  mistakes: [
    { mistake: 'Setting the page without `merge`.', fix: 'The filter disappears. Merge, or state all parameters.' },
    { mistake: 'Keeping the same filter both in a signal and in the URL.', fix: 'Two sources drift apart. Take the URL as the only source.' },
    { mistake: 'Joining the query with strings: `"/search?q=" + text`.', fix: 'Use `queryParams`, which encodes special characters.' },
    { mistake: 'Tokens or personal data in query parameters.', fix: 'They appear in logs and in the history. Use headers or the request body.' },
  ],
  bestPractices: [
    'Use path parameters for "which object" and query parameters for "how it is shown".',
    'Check every value and replace invalid ones with defaults.',
    'Leave default values out of the URL.',
    'When the filter changes, set the page back to 1.',
    'Use `replaceUrl` for frequent changes.',
  ],
  interview: [
    { level: 'beginner', question: 'When do you use a query parameter and when a path parameter?', answer: 'The path states which resource is meant, such as `/products/17`, and is required. Query parameters are optional settings of the view, such as sorting, filter and page. Without them the page still works with default values.' },
    { level: 'beginner', question: 'How do you keep the query parameters during a navigation?', answer: 'With `queryParamsHandling: "preserve"`, the current ones stay unchanged. With `"merge"`, new ones are added and existing ones overwritten. Without the option, they are removed. It is available on `routerLink` and in `router.navigate()`.' },
    { level: 'intermediate', question: 'How do you remove a single query parameter?', answer: 'Navigate with `queryParamsHandling: "merge"` and set the parameter to `null`. The router then removes it and keeps the others. An empty array of commands keeps the route.' },
    { level: 'intermediate', question: 'Why should filter changes sometimes use replaceUrl?', answer: 'Every navigation normally creates an entry in the history. If each typed letter does this, the user must press "back" many times to leave the page. `replaceUrl: true` replaces the current entry. For deliberate steps such as changing the page, a new entry makes sense.' },
    { level: 'advanced', question: 'What are the advantages and limits of the URL as a state store?', answer: 'The state survives reloading, can be shared and works with the history, without any additional code. There is one source of truth. Limits: only text, so every value must be converted and checked. Very long URLs can be rejected by servers. The content is public, so it is unsuitable for private data. Each change is a navigation, which is slower than a signal. I therefore store in it what describes the view, and keep fleeting state such as open menus in the component.' },
    { level: 'scenario', question: 'The back button seems broken on the search page: the address changes, but the result list stays. What do you check?', answer: 'Probably the component reads the parameters only once from the snapshot, or the form has its own state and only writes to the URL. Derive the results from inputs or from `queryParamMap`, so that every change of the address, including by "back", loads again. The form fields must also be filled from the URL. Avoid a loop: the form writes to the URL and the URL writes to the form with `emitEvent: false` or through signals. A test navigates, goes back and compares the list.' },
    { level: 'production', question: 'Server logs contain e-mail addresses and session tokens from URLs. How do you remedy this?', answer: 'Query parameters land in access logs, in the history, in analysis tools and in the `Referer` header. First invalidate the affected tokens and clean or lock the logs. Then change the places: tokens go into an `HttpOnly` cookie or the `Authorization` header, searches for personal data are sent with POST. One-time links in e-mails can hardly avoid a token. It should be short-lived, valid once and immediately removed from the address with `replaceUrl`. Set a `Referrer-Policy`, filter the parameters in logging, and add a check in the code review.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sorting by link', task: 'Build a list that is sorted by name or price through a query parameter.', expected: 'Reloading keeps the order, and invalid values lead to the default.' },
    { level: 'intermediate', title: 'Filter with page', task: 'Combine a search, a category and a page number in the URL.', expected: 'A new search sets the page back to 1 but keeps the category.' },
    { level: 'advanced', title: 'Several values', task: 'Support several tags at once: `?tag=css&tag=html`.', expected: 'Tags can be added and removed individually, and the address can be shared.' },
  ],
  quiz: [
    { question: 'What happens to existing query parameters in a normal navigation?', options: ['They are kept', 'They are removed', 'They are moved to the path', 'An error occurs'], answer: 1, explanation: 'Only `preserve` or `merge` keep them.' },
    { question: 'How is a parameter removed when merging?', options: ['With an empty object', 'With "delete"', 'With the value null', 'Not at all'], answer: 2, explanation: '`null` takes the parameter out of the address.' },
    { question: 'What belongs in the path rather than in the query?', options: ['The id of the product', 'The sorting', 'The page number', 'The filter'], answer: 0, explanation: 'The path identifies the object, the query describes the view.' },
  ],
  diagrams: [],
};
