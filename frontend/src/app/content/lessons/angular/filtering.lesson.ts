import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'filtering',
  title: 'Filtering',
  level: 'intermediate',
  minutes: 20,
  summary: 'Narrowing down lists: filtering in the browser or on the server, waiting while typing, filters in the URL, and displaying active filters.',

  definition: [
    'Filtering shows only the entries that meet certain conditions, such as a search text, a category or a price range.',
  ],
  why: [
    'The right filters lead to the goal faster than any scrolling.',
    'Filters in the URL make results shareable and survive a reload.',
  ],
  internals: [
    'In the browser: `computed` with `filter()`. Suitable if all data has been loaded, up to about a thousand entries.',
    'On the server: the filter is sent as parameters. Necessary for large amounts or paged lists, since otherwise only the current page would be searched.',
    '`debounceTime` waits until the user pauses. `distinctUntilChanged` ignores repetitions.',
    '`switchMap` or `httpResource` cancels outdated requests.',
    'For comparing texts, use the same form on both sides: lower case, and `normalize("NFD")` to ignore accents.',
    'Several filters are usually connected with AND, and several values of the same filter with OR.',
    'The number of results should be announced, and an empty result needs a way out, such as "Reset filters".',
  ],
  syntax: [
    {
      title: 'In the browser and on the server',
      level: 'beginner',
      language: 'typescript',
      code: `import { httpResource } from '@angular/common/http';
import { Component, computed, signal } from '@angular/core';

interface Course { readonly title: string; readonly level: string; }

@Component({ selector: 'app-demo', template: \`\` })
export class Demo {
  readonly q = signal('');
  readonly level = signal<string | null>(null);
  private readonly all = signal<readonly Course[]>([]);

  readonly local = computed(() => this.all().filter((c) =>
    c.title.toLowerCase().includes(this.q().trim().toLowerCase()) && (this.level() === null || c.level === this.level())));

  readonly remote = httpResource<readonly Course[]>(() => ({
    url: '/api/courses',
    params: { ...(this.q() ? { q: this.q() } : {}), ...(this.level() ? { level: this.level()! } : {}) },
  }));
}`,
    },
  ],
  examples: [
    {
      title: 'Filtering in the browser',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

const COURSES = [
  { title: 'CSS Grid', level: 'beginner' }, { title: 'CSS Animations', level: 'advanced' }, { title: 'Résumé writing', level: 'beginner' },
] as const;

/** Lower case and without accents, so that "resume" finds "Résumé". */
export const normalise = (text: string): string => text.normalize('NFD').replace(/\\p{Diacritic}/gu, '').toLowerCase().trim();

@Component({
  selector: 'app-root',
  template: \`
    <label>Search <input #q [value]="query()" (input)="query.set(q.value)" /></label>
    <label>Only beginner <input #b type="checkbox" [checked]="beginner()" (change)="beginner.set(b.checked)" /></label>
    <p role="status">{{ found().length }} of {{ total }}</p>
    <ul>@for (c of found(); track c.title) { <li>{{ c.title }}</li> } @empty { <li>Nothing found</li> }</ul>
  \`,
})
export class App {
  protected readonly total = COURSES.length;
  protected readonly query = signal('');
  protected readonly beginner = signal(false);
  protected readonly found = computed(() => {
    const query = normalise(this.query());
    return COURSES.filter((c) => normalise(c.title).includes(query) && (!this.beginner() || c.level === 'beginner'));
  });
}`,
      output: `Search [] Only beginner [ ]
3 of 3
CSS Grid
CSS Animations
Résumé writing
→ type "css" into "Search"
Search [css] Only beginner [ ]
2 of 3
→ click "Only beginner"
Search [css] Only beginner [x]
1 of 3
→ type "resume" into "Search"
Search [resume] Only beginner [x]
Résumé writing
→ type "xyz" into "Search"
Search [xyz] Only beginner [x]
0 of 3
Nothing found`,
      runnable: true,
      steps: [
        'The filter values are signals. The result is derived and not stored.',
        'Both conditions must be met (AND).',
        '`normalise` makes the search tolerant of capital letters and accents.',
        '`@empty` shows a text instead of an empty list.',
      ],
    },
    {
      title: 'Waiting while typing, searching on the server',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpRequest, HttpResponse, httpResource } from '@angular/common/http';
import { ApplicationConfig, Component, computed, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, map, of, delay } from 'rxjs';

@Component({
  selector: 'app-root',
  template: \`
    <label>City <input #q [value]="text()" (input)="text.set(q.value)" /></label>
    <p role="status">{{ message() }}</p>
  \`,
})
export class App {
  protected readonly text = signal('');
  private readonly term = toSignal(
    toObservable(this.text).pipe(map((t) => t.trim()), debounceTime(300), distinctUntilChanged()), { initialValue: '' });

  protected readonly cities = httpResource<readonly string[]>(() =>
    this.term().length < 2 ? undefined : { url: '/api/cities', params: { q: this.term() } });

  protected readonly message = computed(() => {
    if (this.term().length < 2) return 'Enter at least 2 letters';
    if (this.cities.isLoading()) return 'Searching';
    if (!this.cities.hasValue()) return 'The search is not available';
    return this.cities.value().join(', ') || 'No city found';
  });
}

const CITIES = ['Pune', 'Mumbai', 'Nagpur', 'Nashik'];
const server = {
  handle: (r: HttpRequest<unknown>) => {
    const q = (r.params.get('q') ?? '').toLowerCase();
    console.log('request', q);
    return of(new HttpResponse({ body: CITIES.filter((c) => c.toLowerCase().includes(q)) })).pipe(delay(100));
  },
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `City []
Enter at least 2 letters
→ type "n" into "City"
City [n]
→ type "na" into "City"
City [na]
→ type "na " into "City"
City [na ]
→ wait 300 ms
console: request na
Searching
→ wait 100 ms
Nagpur, Nashik
→ type "xx" into "City"
City [xx]
→ wait 400 ms
console: request xx
No city found`,
      runnable: true,
      steps: [
        'The field reacts immediately, the search only after 300 ms without input.',
        'Three inputs lead to one request. The space at the end changes nothing, because it is trimmed first.',
        'With fewer than two letters, `httpResource` sends nothing because the function returns `undefined`.',
        'Errors and "nothing found" have different messages.',
      ],
    },
    {
      title: 'Active filters in the URL',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, computed, inject, input } from '@angular/core';
import { Params, Router, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

const PRODUCTS = [
  { name: 'Desk lamp', colour: 'black', price: 40 }, { name: 'Floor lamp', colour: 'white', price: 90 },
  { name: 'Chair', colour: 'black', price: 120 }, { name: 'Shelf', colour: 'oak', price: 150 },
] as const;
const COLOURS = ['black', 'white', 'oak'] as const;

/** A single parameter arrives as text, a repeated one as a list. Unknown values are dropped. */
export const toColours = (value: string | readonly string[] | undefined): readonly string[] =>
  [value ?? []].flat().filter((v) => (COLOURS as readonly string[]).includes(v));
export const toPrice = (value: string | undefined): number | null => (value && Number(value) >= 0 ? Number(value) : null);

@Component({
  selector: 'app-shop',
  template: \`
    @for (c of allColours; track c) { <button type="button" [attr.aria-pressed]="colour().includes(c)" (click)="toggle(c)">{{ c }}</button> }
    <button type="button" (click)="change({ max: 100 })">Up to 100</button>
    @if (active().length > 0) {
      <p>Active: {{ active().join(', ') }}</p>
      <button type="button" (click)="reset()">Reset filters</button>
    }
    <p role="status">{{ found().length }} products: {{ found().join(', ') }}</p>
  \`,
})
export class Shop {
  private readonly router = inject(Router);
  protected readonly allColours = COLOURS;
  readonly colour = input<readonly string[], string | readonly string[] | undefined>([], { transform: toColours });
  readonly max = input<number | null, string | undefined>(null, { transform: toPrice });

  protected readonly active = computed(() => [...this.colour(), ...(this.max() === null ? [] : ['up to ' + this.max()])]);
  protected readonly found = computed(() => PRODUCTS
    .filter((p) => this.colour().length === 0 || this.colour().includes(p.colour))      // OR within the colours
    .filter((p) => this.max() === null || p.price <= (this.max() ?? 0))                 // AND with the price
    .map((p) => p.name));

  protected toggle(colour: string): void {
    const next = this.colour().includes(colour) ? this.colour().filter((c) => c !== colour) : [...this.colour(), colour];
    void this.change({ colour: next.length > 0 ? next : null });
  }
  protected async change(queryParams: Params): Promise<void> {
    await this.router.navigate([], { queryParams: { ...queryParams, page: null }, queryParamsHandling: 'merge' });
    console.log(this.router.url);
  }
  protected reset(): void { void this.router.navigate([], { queryParams: {} }); }
}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}
export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: '', component: Shop }], withHashLocation(), withComponentInputBinding())],
};`,
      output: `[black] [white] [oak] [Up to 100]
4 products: Desk lamp, Floor lamp, Chair, Shelf
→ click "black"
console: /?colour=black
Active: black
[Reset filters]
2 products: Desk lamp, Chair
→ click "white"
console: /?colour=black&colour=white
Active: black, white
3 products: Desk lamp, Floor lamp, Chair
→ click "Up to 100"
console: /?colour=black&colour=white&max=100
Active: black, white, up to 100
2 products: Desk lamp, Floor lamp
→ click "Reset filters"
4 products: Desk lamp, Floor lamp, Chair, Shelf`,
      runnable: true,
      steps: [
        'The URL is the only state. Inputs, the buttons and the result are derived from it.',
        '`transform` handles a single value, several values and nonsense in the address.',
        'Colours are connected with OR among each other, and colour and price with AND. This corresponds to the expectation of users.',
        'Active filters are displayed and can be reset. When the filter changes, `page` is removed.',
        '`aria-pressed` tells screen readers which colours are selected.',
      ],
    },
  ],
  lineByLine: [
    { code: 'debounceTime(300)', note: 'Waits for a pause of 300 ms.' },
    { code: 'distinctUntilChanged()', note: 'Ignores a value that is the same as the previous one.' },
    { code: 'queryParamsHandling: \'merge\'', note: 'Keeps the other filters.' },
    { code: '.normalize(\'NFD\')', note: 'Separates letters and accents, so that accents can be removed.' },
  ],
  realWorld: [
    'Shops filter by category, colour, price and availability.',
    'Administrations combine text search, status and period.',
    'Search engines such as Elasticsearch also deliver the number of hits per filter.',
  ],
  mistakes: [
    { mistake: 'Filtering only the loaded page.', fix: 'Hits on other pages are missing. Filter on the server.' },
    { mistake: 'A request per key press.', fix: 'Wait with `debounceTime`.' },
    { mistake: 'Inserting filter values into a database query as text.', fix: 'Danger of injection. Use parameters on the server and check permitted fields.' },
    { mistake: 'An empty result without an explanation.', fix: 'Show active filters and "Reset".' },
  ],
  bestPractices: [
    'Keep filters in the URL.',
    'Show the number of results and announce it.',
    'Show active filters and make them individually removable.',
    'Debounce text fields, but apply checkboxes immediately.',
    'Limit the length of the search text.',
  ],
  interview: [
    { level: 'beginner', question: 'When do you filter in the browser and when on the server?', answer: 'In the browser if the complete list has been loaded and is small, for example a few hundred entries. This is immediate and needs no request. On the server as soon as the list is paged or large, since the browser does not know the remaining entries, or if the rules for permissions apply.' },
    { level: 'beginner', question: 'What does debounceTime do in a search?', answer: 'It passes on a value only when no new one has arrived for a certain time. Thus a request is sent only after the user pauses, and not for each letter. 200 to 400 ms are usual.' },
    { level: 'intermediate', question: 'Why is debounceTime alone not enough for a search on the server?', answer: 'It reduces the number of requests, but does not prevent two from running at the same time if the answer takes longer than the pause. An older answer can arrive later and overwrite the newer one. `switchMap` or `httpResource` cancels the outdated request. `distinctUntilChanged` also prevents repeating the same term.' },
    { level: 'intermediate', question: 'How do you combine several filter groups logically?', answer: 'Usually, values within a group are connected with OR, and the groups with AND: (black OR white) AND up to 100. Users who select two colours want to see both. For properties that a product can have several of, such as equipment, AND can also be right within the group. What applies should be recognisable and agreed with the department.' },
    { level: 'advanced', question: 'How do you calculate the hit numbers beside the filters ("black (12)") correctly?', answer: 'For each group, count with all other filters but without the group itself. If "black" is selected, the number for "white" should show how many would be added, not zero. With a database, this needs one query per group or suitable window functions, and search engines offer facets with "post filter" for it. The numbers must belong to the same state as the list, so deliver both in one answer. For very large amounts, estimates or omitting them are possible. Options with zero are shown disabled rather than hidden, so that the layout does not jump.' },
    { level: 'scenario', question: 'Users report: "I search, open a result, go back, and everything is gone." How do you solve it?', answer: 'The filter was only in the component, which was destroyed when leaving. Put search text, filter and page in the query parameters, and derive the state from them. Then "back" restores everything, and the page loads the list again. For an immediate display, the last result can be kept in a service for a short time. The scroll position is restored by `withInMemoryScrolling({ scrollPositionRestoration: "enabled" })` if the content is there quickly enough. During typing, use `replaceUrl`, so that the history does not fill with letters. An end-to-end test covers the way there and back.' },
    { level: 'production', question: 'The free text search puts a heavy load on the database in production. Which measures do you take in frontend and backend?', answer: 'Frontend: a pause of 300 ms, a minimum length of two or three letters, no repeated requests, cancelling, and a short cache. Backend: a suitable index, since `LIKE "%text%"` reads the whole table, that is full text or trigram index, or a search engine. Limit results and running time, limit requests per user, and cache frequent terms. Look at the slowest queries and at the most frequent search terms, some of which can become fixed filters. Pay attention to attacks: long texts and special characters must be checked. Measure before and after with realistic data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'List with two filters', task: 'Filter a list in the browser by text and category, with the number and an empty state.', expected: 'The search ignores capitals and accents.' },
    { level: 'intermediate', title: 'Server search', task: 'Build a search with a pause, cancellation and a minimum length, with a simulated slow server.', expected: 'A test with simulated time proves one request for five letters.' },
    { level: 'advanced', title: 'Filter bar', task: 'Build a filter bar with several values per group in the URL and individually removable active filters.', expected: 'Every state can be shared, and invalid values in the address are ignored.' },
  ],
  quiz: [
    { question: 'When must the server filter?', options: ['Always with fewer than 100 entries', 'When the list is delivered in pages', 'Never', 'Only for numbers'], answer: 1, explanation: 'The browser knows only the current page.' },
    { question: 'What does distinctUntilChanged prevent?', options: ['Fast typing', 'A repeated request with the same term', 'Errors', 'Empty results'], answer: 1, explanation: 'It passes on only changed values.' },
    { question: 'How are several colours usually connected?', options: ['With AND', 'With NOT', 'Not at all', 'With OR'], answer: 3, explanation: 'Users want to see products in any of the selected colours.' },
  ],
  diagrams: [],
};
