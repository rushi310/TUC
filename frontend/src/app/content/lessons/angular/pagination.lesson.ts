import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'pagination',
  title: 'Pagination',
  level: 'intermediate',
  minutes: 20,
  summary: 'Loading long lists in pages: page numbers from the server, the page in the URL, the cursor method, and accessible controls.',

  definition: [
    'With pagination, the server delivers only a section of the list, for example 20 entries, together with information about the rest.',
    'There are two methods: page number with page size (offset), and a cursor that marks the last entry.',
  ],
  why: [
    'Nobody reads 50,000 rows. Loading them all costs time, memory and data volume.',
    'With the page in the URL, a certain place in the list can be shared and reloaded.',
  ],
  internals: [
    'With the offset method, the server skips `(page - 1) * size` entries. For high page numbers this becomes slow, since the database still reads the skipped ones.',
    'If an entry is added in the meantime, the offset method shifts the list: an entry appears twice or is missing.',
    'With a cursor, the server asks "everything after entry X". This is stable and fast, but does not allow jumping to page 17.',
    'The total number is needed for "page 3 of 12". Counting can be expensive for very large tables.',
    'If the filter or the sorting changes, the page must go back to 1.',
    'The sorting needs a unique last criterion, such as the id. Otherwise the order of equal entries is undefined.',
    'The server limits the maximum page size.',
  ],
  syntax: [
    {
      title: 'Answer of the server and request',
      level: 'beginner',
      language: 'typescript',
      code: `import { httpResource } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';

export interface Page<T> { readonly items: readonly T[]; readonly total: number; readonly page: number; readonly size: number; }

@Component({ selector: 'app-list', template: \`{{ pages() }}\` })
export class List {
  readonly page = input(1, { transform: (v: unknown) => Math.max(1, Math.floor(Number(v)) || 1) });      // from ?page=
  readonly result = httpResource<Page<{ id: number }>>(() => ({ url: '/api/items', params: { page: this.page(), size: 20 } }));
  readonly pages = computed(() => (this.result.hasValue() ? Math.ceil(this.result.value().total / this.result.value().size) : 0));
}`,
    },
  ],
  examples: [
    {
      title: 'Forward and back',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <ul>@for (name of visible(); track $index) { <li>{{ name }}</li> }</ul>
    <nav aria-label="Pages">
      <button type="button" [disabled]="page() === 1" (click)="page.update(previous)">Back</button>
      <span aria-live="polite">Page {{ page() }} of {{ pages() }}</span>
      <button type="button" [disabled]="page() === pages()" (click)="page.update(next)">Next</button>
    </nav>
  \`,
})
export class App {
  private readonly size = 2;
  private readonly names = ['Asha', 'Ben', 'Chen', 'Dina', 'Emil'];
  protected readonly page = signal(1);
  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.names.length / this.size)));
  protected readonly visible = computed(() => this.names.slice((this.page() - 1) * this.size, this.page() * this.size));
  protected readonly next = (page: number): number => page + 1;
  protected readonly previous = (page: number): number => page - 1;
}`,
      output: `Asha
Ben
[Back] (disabled) Page 1 of 3 [Next]
→ click "Next"
Chen
Dina
[Back] Page 2 of 3 [Next]
→ click "Next"
Emil
[Back] Page 3 of 3 [Next] (disabled)`,
      runnable: true,
      steps: [
        'Here all data is in the browser. This is sufficient for short lists.',
        'The section and the number of pages are derived from the page number.',
        '`aria-live="polite"` announces the new page to screen readers.',
        '`Math.ceil` rounds up, so that the last incomplete page counts.',
        '`track $index` reuses the rows of plain text on every page. Tracking by name would recreate all of them, and Angular warns about that (NG0956).',
      ],
    },
    {
      title: 'Pages from the server, with the URL as state',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpRequest, HttpResponse, httpResource } from '@angular/common/http';
import { ApplicationConfig, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { delay, of } from 'rxjs';

interface Page { readonly items: readonly string[]; readonly total: number; }
const SIZE = 3;

@Component({
  selector: 'app-list',
  imports: [RouterLink],
  template: \`
    <p>{{ shown()?.items?.join(', ') ?? 'Loading' }}{{ result.isLoading() && shown() ? ' (updating)' : '' }}</p>
    <nav aria-label="Pages">
      @for (n of numbers(); track n) {
        <a [routerLink]="[]" [queryParams]="{ page: n === 1 ? null : n }" queryParamsHandling="merge"
           [attr.aria-current]="n === page() ? 'page' : null" [attr.aria-label]="'Page ' + n">{{ n }}</a>
      }
    </nav>
    <button type="button" (click)="show()">Show URL</button>
  \`,
})
export class List {
  private readonly router = inject(Router);
  readonly page = input(1, { transform: (v: string | undefined) => Math.max(1, Math.floor(Number(v)) || 1) });
  protected readonly result = httpResource<Page>(() => ({ url: '/api/names', params: { page: this.page(), size: SIZE } }));

  /** Keeps the last page while the next one is loading, so that the layout does not jump. */
  protected readonly shown = linkedSignal<Page | undefined, Page | undefined>({
    source: () => (this.result.hasValue() ? this.result.value() : undefined),
    computation: (value, previous) => value ?? previous?.value,
  });
  protected readonly numbers = computed(() => Array.from({ length: Math.ceil((this.shown()?.total ?? 0) / SIZE) }, (_, i) => i + 1));
  protected show(): void { console.log(this.router.url); }
}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}

const NAMES = ['Asha', 'Ben', 'Chen', 'Dina', 'Emil', 'Fay', 'Gita'];
const server = {
  handle: (r: HttpRequest<unknown>) => {
    const page = Number(r.params.get('page')), size = Math.min(Number(r.params.get('size')), 50);
    return of(new HttpResponse({ body: { items: NAMES.slice((page - 1) * size, page * size), total: NAMES.length } })).pipe(delay(200));
  },
};
export const appConfig: ApplicationConfig = {
  providers: [{ provide: HttpBackend, useValue: server }, provideRouter([{ path: '', component: List }], withHashLocation(), withComponentInputBinding())],
};`,
      output: `Loading
[Show URL]
→ wait 200 ms
Asha, Ben, Chen
123
→ click "Page 3"
Asha, Ben, Chen (updating)
→ wait 200 ms
Gita
→ click "Show URL"
console: /?page=3
→ click "Page 1"
Gita (updating)
→ wait 200 ms
Asha, Ben, Chen`,
      runnable: true,
      steps: [
        'The page is in the URL. The component receives it as an input and has no state of its own for it.',
        'The pages are links. They can be opened in a new tab, and "back" works.',
        '`linkedSignal` keeps the last result during loading. Otherwise the list would disappear for a moment.',
        'Page 1 is not written to the URL, since it is the default.',
        'The server limits `size`, so that nobody requests a million entries.',
      ],
    },
    {
      title: 'Loading more with a cursor',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpRequest, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, Service, inject, signal } from '@angular/core';
import { firstValueFrom, of } from 'rxjs';

interface Message { readonly id: number; readonly text: string; }
interface Slice { readonly items: readonly Message[]; readonly nextCursor: string | null; }

@Service()
export class MessageStore {
  private readonly http = inject(HttpClient);
  private readonly state = signal<readonly Message[]>([]);
  private cursor: string | null = '';
  private loading = false;
  readonly messages = this.state.asReadonly();
  readonly hasMore = signal(true);

  async loadMore(): Promise<number> {
    if (this.loading || this.cursor === null) return 0;                   // no double loading
    this.loading = true;
    try {
      const slice = await firstValueFrom(this.http.get<Slice>('/api/messages', { params: { after: this.cursor, limit: 2 } }));
      const known = new Set(this.state().map((m) => m.id));
      const fresh = slice.items.filter((m) => !known.has(m.id));
      this.state.update((all) => [...all, ...fresh]);
      this.cursor = slice.nextCursor;
      this.hasMore.set(slice.nextCursor !== null);
      return fresh.length;
    } finally { this.loading = false; }
  }
}

@Component({
  selector: 'app-root',
  template: \`
    <ol>@for (m of store.messages(); track m.id) { <li>{{ m.text }}</li> }</ol>
    @if (store.hasMore()) { <button type="button" (click)="more()">Load more</button> } @else { <p>End of the list</p> }
    <p role="status">{{ note() }}</p>
  \`,
})
export class App {
  protected readonly store = inject(MessageStore);
  protected readonly note = signal('');
  constructor() { void this.store.loadMore(); }
  protected async more(): Promise<void> { this.note.set(await this.store.loadMore() + ' more loaded'); }
}

// Newest first. After the first request, a new message is added at the top
const data: Message[] = [5, 4, 3, 2, 1].map((id) => ({ id, text: 'Message ' + id }));
const server = {
  handle: (r: HttpRequest<unknown>) => {
    const after = r.params.get('after'), limit = Number(r.params.get('limit'));
    const rest = after ? data.filter((m) => m.id < Number(after)) : data;
    const items = rest.slice(0, limit);
    if (!after) data.unshift({ id: 6, text: 'Message 6' });
    return of(new HttpResponse({ body: { items, nextCursor: rest.length > limit ? String(items.at(-1)?.id) : null } }));
  },
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `Message 5
Message 4
[Load more]
→ click "Load more"
Message 3
Message 2
2 more loaded
→ click "Load more"
Message 1
End of the list
1 more loaded`,
      runnable: true,
      steps: [
        'The cursor is the id of the last displayed message. "After 4" means 3 and older, no matter what was added at the top.',
        'With the offset method, "skip 2" would have returned message 4 again because of the new message 6.',
        'The button is better than automatic loading while scrolling: the footer stays reachable, and keyboard users keep control.',
        '`known` additionally protects against duplicates.',
      ],
    },
  ],
  lineByLine: [
    { code: '(page - 1) * size', note: 'Number of skipped entries with the offset method.' },
    { code: 'queryParams: { page: n }', note: 'The page is in the URL.' },
    { code: 'nextCursor: string | null', note: 'Where to continue. `null` means the end.' },
    { code: 'aria-current="page"', note: 'Marks the current page for screen readers.' },
  ],
  realWorld: [
    'Tables in administrations use page numbers.',
    'Feeds and chats use a cursor.',
    'Shops often combine: page numbers for search engines, "Load more" for phones.',
  ],
  mistakes: [
    { mistake: 'Loading everything and dividing it in the browser.', fix: 'Fine for 200 entries, not for 20,000. Let the server do it.' },
    { mistake: 'Not resetting the page when the filter changes.', fix: 'Users see an empty page 7. Go back to page 1.' },
    { mistake: 'Sorting only by date.', fix: 'Equal values change their order between pages. Add the id.' },
    { mistake: 'Infinite scrolling with a footer.', fix: 'It can never be reached. Use a button.' },
  ],
  bestPractices: [
    'Put the page and the filter in the URL.',
    'Limit the size on the server.',
    'Keep the old content during loading.',
    'Use links for pages.',
    'Choose the cursor for lists that change quickly.',
  ],
  interview: [
    { level: 'beginner', question: 'What is pagination, and why does the server do it?', answer: 'A long list is delivered in sections. If the browser received everything and divided it itself, the first loading would already be slow and memory-intensive. The server sends only the requested section and the information needed for navigation, such as the total number.' },
    { level: 'beginner', question: 'What should happen to the page number when the user changes a filter?', answer: 'It must go back to 1, since the new result may have fewer pages, and the user expects the beginning. If the page is in the URL, it is removed in the same navigation in which the filter is set.' },
    { level: 'intermediate', question: 'What is the difference between offset and cursor pagination?', answer: 'Offset: "skip 40, give 20". Simple and with access to any page, but slow for high numbers and unstable when data changes. Cursor: "give 20 after entry X". Stable and equally fast everywhere with a suitable index, but only forwards and backwards. For tables with page numbers, offset fits; for feeds, the cursor.' },
    { level: 'intermediate', question: 'Why do entries sometimes appear twice on consecutive pages?', answer: 'Either an entry was added or deleted in the meantime, which shifts the offset, or the sorting is not unique. With several entries of the same date, the database may deliver them in any order. Remedy: a unique last sorting criterion such as the id, and a cursor for changing lists. In the client, duplicates can also be removed by id.' },
    { level: 'advanced', question: 'How do you implement cursor pagination with a sort order that is not unique, for example by price?', answer: 'The cursor contains all sorting criteria: price and id of the last entry. The condition is "price greater, or price equal and id greater", and the index covers exactly (price, id). The cursor is encoded, for example as Base64, so that clients treat it as unreadable, and it can be signed. It is only valid for the same filter and sorting, so this is included or checked. If the price of the entry changes, the cursor still works, since it contains values and not a position. For going back, the direction is reversed.' },
    { level: 'scenario', question: 'The last pages of an order table with ten million rows take 20 seconds. What do you propose?', answer: 'With an offset of nine million, the database reads and discards all the rows before it. First ask whether anyone needs page 450,000: usually they want to find something, so filters by date, customer and number help more. Technically, the cursor method with an index on the sorting columns is the solution. If page numbers are required, limit the number of reachable pages and display "more than 10,000 results". The total number can be estimated or cached. Measure with the execution plan of the database.' },
    { level: 'production', question: 'After switching to infinite scrolling, support receives complaints, and the conversion rate falls. What could be the reasons?', answer: 'Users lose their position when they open a product and return. The footer with contact and delivery information cannot be reached. The address does not show the position, so links cannot be shared. Keyboard and screen reader users get stuck. The memory grows with each loaded page. Remedy: a button "Load more", the position in the URL or in the history, restoring the scroll position including the loaded data, and links to real pages for search engines. Decide with a comparison test and with users, not only with the number of viewed products.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Page component', task: 'Build a reusable component with page numbers, back and next, as links.', expected: 'It is fully usable with the keyboard, and the current page is announced.' },
    { level: 'intermediate', title: 'Table with the URL', task: 'Combine page, size and filter in the URL, with resetting the page on changes.', expected: 'Every state can be opened again through its address.' },
    { level: 'advanced', title: 'Cursor', task: 'Build a feed with "Load more", in which new entries are added at the top in the meantime.', expected: 'No entry is missing or appears twice.' },
  ],
  quiz: [
    { question: 'How many entries are skipped for page 4 with size 25?', options: ['100', '75', '25', '4'], answer: 1, explanation: 'Skip is (page - 1) * size, so page 4 with size 25 skips (4 - 1) * 25 = 75 entries.' },
    { question: 'What fits for a feed that changes constantly?', options: ['Offset', 'Loading everything', 'A cursor', 'Random order'], answer: 2, explanation: 'It continues after a certain entry and not after a number.' },
    { question: 'What happens to the page when the filter changes?', options: ['It is set back to 1', 'It stays the same', 'It is doubled', 'It becomes the last page'], answer: 0, explanation: 'The new result may have fewer pages.' },
  ],
  diagrams: [],
};
