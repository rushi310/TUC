import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'state-management',
  title: 'State Management',
  level: 'advanced',
  minutes: 25,
  summary: 'Where data lives: local, shared and server state, the URL as state, a store with signals, and when a library is worthwhile.',

  definition: [
    'State is everything that the application must remember: inputs, the open menu, the cart, loaded data.',
    'State management decides where it is located, who may change it and how others learn about it.',
  ],
  why: [
    'Most errors in larger interfaces are contradictions: the same information in two places with different values.',
  ],
  internals: [
    'Four kinds: local (one component), shared (several components), server state (a copy of data that belongs to the server) and URL state (filter, page, selected entry).',
    'Start locally. Move state up only when a second component needs it, and into a service if the path is too long.',
    'Server state is different from the rest: it becomes outdated, must be loaded, cached and renewed. `httpResource` or a library for it helps.',
    'What belongs in the URL should be there: it survives reloading and can be shared.',
    'A store with signals: private writable signals, public `computed` or `asReadonly()`, and methods with a business meaning.',
    'Derive instead of storing twice: the number of entries is a `computed` and not a field of its own.',
    'A library such as NgRx is worthwhile with complex processes, many participants, and the wish for traceability.',
  ],
  syntax: [
    {
      title: 'A store with signals',
      level: 'beginner',
      language: 'typescript',
      code: `import { Service, computed, signal } from '@angular/core';

export interface Item { readonly id: number; readonly name: string; readonly quantity: number; }

@Service()
export class CartStore {
  private readonly state = signal<readonly Item[]>([]);

  readonly items = this.state.asReadonly();                                                       // read
  readonly count = computed(() => this.state().reduce((sum, item) => sum + item.quantity, 0));    // derived

  add(id: number, name: string): void {                                                           // change, with meaning
    this.state.update((items) => items.some((i) => i.id === id)
      ? items.map((i) => (i.id === id ? { ...i, quantity: i.quantity + 1 } : i))
      : [...items, { id, name, quantity: 1 }]);
  }
  remove(id: number): void { this.state.update((items) => items.filter((i) => i.id !== id)); }
}`,
    },
  ],
  examples: [
    {
      title: 'Local or shared',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, inject, signal } from '@angular/core';

@Service()
export class Cart {
  private readonly names = signal<readonly string[]>([]);
  readonly count = computed(() => this.names().length);
  add(name: string): void { this.names.update((all) => [...all, name]); }
}

@Component({
  selector: 'app-product',
  template: \`<button type="button" (click)="open.set(!open())">Info</button> @if (open()) { <p>Oak, 2 kg</p> } <button type="button" (click)="cart.add('lamp')">Buy</button>\`,
})
export class Product {
  protected readonly open = signal(false);          // local: nobody else is interested
  protected readonly cart = inject(Cart);           // shared: the header also needs it
}

@Component({ selector: 'app-header', template: \`<p>Cart: {{ cart.count() }}</p>\` })
export class Header { protected readonly cart = inject(Cart); }

@Component({ selector: 'app-root', imports: [Header, Product], template: \`<app-header /> <app-product />\` })
export class App {}`,
      output: `Cart: 0
[Info] [Buy]
→ click "Info"
[Info]
Oak, 2 kg
[Buy]
→ click "Buy"
Cart: 1`,
      runnable: true,
      steps: [
        '"open" does not belong in a store, since only this component uses it.',
        'The cart is needed in two places that are far apart. Therefore it is in a service.',
        'Nobody can change `names` from outside. The only way is `add`.',
      ],
    },
    {
      title: 'State in the URL',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, computed, inject, input } from '@angular/core';
import { Router, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';

const all = ['Lamp', 'Desk', 'Chair', 'Shelf', 'Ladder'];

@Component({
  selector: 'app-products',
  template: \`
    <button type="button" (click)="change({ q: 'l', page: null })">Filter l</button>
    <button type="button" (click)="change({ page: pageNumber() + 1 })">Next</button>
    <p>{{ visible().join(', ') }} (page {{ pageNumber() }})</p>
  \`,
})
export class Products {
  readonly q = input<string>();                       // from the address
  readonly page = input<string>();
  private readonly router = inject(Router);

  protected readonly pageNumber = computed(() => Math.max(1, Number(this.page()) || 1));        // check, since anyone can edit the address
  private readonly filtered = computed(() => all.filter((p) => p.toLowerCase().includes(this.q() ?? '')));
  protected readonly visible = computed(() => this.filtered().slice((this.pageNumber() - 1) * 2, this.pageNumber() * 2));

  protected change(queryParams: Record<string, unknown>): void {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge' }).then(() => console.log(this.router.url));
  }
}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}

export const appConfig: ApplicationConfig = { providers: [provideRouter([{ path: '', component: Products }], withHashLocation(), withComponentInputBinding())] };`,
      output: `[Filter l] [Next]
Lamp, Desk (page 1)
→ click "Next"
console: /?page=2
Chair, Shelf (page 2)
→ click "Filter l"
console: /?q=l
Lamp, Shelf (page 1)
→ click "Next"
console: /?q=l&page=2
Ladder (page 2)
→ go back
Lamp, Shelf (page 1)`,
      runnable: true,
      steps: [
        'There is no copy of the filter in a signal. The address is the only source.',
        'Reloading, sharing a link and the back button work without additional code.',
        'When the filter changes, the page number is removed, otherwise an empty page could appear.',
      ],
    },
    {
      title: 'Optimistic changes with a way back',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, inject, signal } from '@angular/core';

interface Todo { readonly id: number; readonly text: string; readonly done: boolean; }
interface State { readonly confirmed: readonly Todo[]; readonly pending: ReadonlyMap<number, Partial<Todo>>; readonly error: string | null; }

/** The server rejects changes to entry 2. */
const save = (id: number): Promise<void> => new Promise((resolve, reject) => setTimeout(() => (id === 2 ? reject(new Error('locked')) : resolve()), 100));

@Service()
export class TodoStore {
  private readonly state = signal<State>({
    confirmed: [{ id: 1, text: 'Shop', done: false }, { id: 2, text: 'Cook', done: false }],
    pending: new Map(), error: null,
  });

  /** Confirmed data plus the changes that are still on their way. */
  readonly todos = computed(() => this.state().confirmed.map((t) => ({ ...t, ...this.state().pending.get(t.id), saving: this.state().pending.has(t.id) })));
  readonly error = computed(() => this.state().error);

  async toggle(id: number): Promise<void> {
    const todo = this.todos().find((t) => t.id === id);
    if (!todo || todo.saving) return;
    const change = { done: !todo.done };
    this.setPending(id, change);
    try {
      await save(id);
      this.state.update((s) => ({ ...s, confirmed: s.confirmed.map((t) => (t.id === id ? { ...t, ...change } : t)) }));
    } catch (error) {
      this.state.update((s) => ({ ...s, error: \`\${todo.text}: \${(error as Error).message}\` }));       // the change is simply discarded
    } finally { this.setPending(id, null); }
  }

  private setPending(id: number, change: Partial<Todo> | null): void {
    this.state.update((s) => {
      const pending = new Map(s.pending);
      if (change) pending.set(id, change); else pending.delete(id);
      return { ...s, pending, error: change ? null : s.error };
    });
  }
}

@Component({
  selector: 'app-root',
  template: \`
    @for (t of store.todos(); track t.id) { <button type="button" (click)="store.toggle(t.id)">{{ t.text }} {{ t.done ? 'done' : 'open' }}{{ t.saving ? ' ...' : '' }}</button> }
    @if (store.error(); as error) { <p role="alert">{{ error }}</p> }
  \`,
})
export class App { protected readonly store = inject(TodoStore); }`,
      output: `[Shop open] [Cook open]
→ click "Shop open"
[Shop done ...] [Cook open]
→ wait 100 ms
[Shop done] [Cook open]
→ click "Cook open"
[Shop done] [Cook done ...]
→ wait 100 ms
[Shop done] [Cook open]
Cook: locked`,
      runnable: true,
      steps: [
        'The display changes immediately, before the server has answered.',
        'Confirmed data and open changes are stored separately. On an error, the change is removed, and the old state appears by itself.',
        'A copy of the entire list for going back would overwrite other changes that were made in the meantime.',
        'Anyone who uses many such processes should look at a library for server state.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private readonly state = signal(...)', note: 'Only the store writes.' },
    { code: 'asReadonly(), computed()', note: 'Outside, it is only readable.' },
    { code: 'queryParamsHandling: \'merge\'', note: 'Changes individual parameters of the address.' },
    { code: 'pending', note: 'Changes that have not been confirmed yet.' },
  ],
  realWorld: [
    'Cart, sign-in and settings are shared state.',
    'Filters and pages belong in the URL.',
    'Lists from the server are server state.',
  ],
  mistakes: [
    { mistake: 'Putting everything in a global store.', fix: 'Local things are coupled. Start locally.' },
    { mistake: 'Storing derived values.', fix: 'They become contradictory. Use `computed`.' },
    { mistake: 'Copying server data into a signal by `effect`.', fix: 'Two truths. Use the resource directly or `linkedSignal` for editing.' },
    { mistake: 'Giving out a writable signal.', fix: 'Anyone can change it. Use `asReadonly()`.' },
  ],
  bestPractices: [
    'One source for each piece of information.',
    'Methods with a business meaning instead of `setState`.',
    'Types without impossible combinations.',
    'Provide stores as close as possible to their use.',
    'Use a library only with a concrete reason.',
  ],
  interview: [
    { level: 'beginner', question: 'What is meant by state in an application?', answer: 'All data that it must remember while running and that can change: entries, open areas, the signed-in user, the cart and data loaded from the server. The interface is a representation of this state.' },
    { level: 'beginner', question: 'How do you share state between two components that are far apart?', answer: 'With a service that holds it in a signal. Both inject it. It offers readable signals and methods for changing. If both have the same parent, an input and an output are often sufficient.' },
    { level: 'intermediate', question: 'What is the difference between client state and server state?', answer: 'Client state belongs to the application, such as an open menu, and is always current. Server state is a copy whose original is elsewhere. It can be outdated, must be loaded and renewed, and can fail. It needs loading states, caching and invalidation, for which `httpResource` or a special library is intended.' },
    { level: 'intermediate', question: 'Which state belongs in the URL?', answer: 'What describes the view and should survive reloading or be shared: search term, filter, sorting, page, selected tab or entry. Entries in forms, open menus and sensitive data do not belong in it. The address is then the only source, and the component derives everything from it.' },
    { level: 'advanced', question: 'When is a library such as NgRx worthwhile compared to services with signals?', answer: 'If many processes react to the same events, if processes need to be traced and reproduced, if several teams need a fixed pattern, or if the tools such as the history of actions are of real use. Services with signals suffice for most applications and are easier to understand. The SignalStore lies in between: a structure with extensions, but without actions. I would begin with services, recognise repeated patterns and decide on the basis of concrete problems and not because of the size of the project alone.' },
    { level: 'scenario', question: 'In a form, changes are lost whenever the list in the background is reloaded. The component copies the data into the form by an effect. How do you solve it?', answer: 'Every new version of the server data triggers the effect and overwrites the entries. Separate the original and the draft: the draft is created when editing begins and is only replaced if a different entry is selected, with `linkedSignal` and the id as the source, or with a component that is recreated per id. If the original changes during editing, compare the version and inform the user. When saving, send the version, and the server rejects outdated changes with 409. After success, the resource is reloaded, and the draft discarded. A test reloads during editing.' },
    { level: 'production', question: 'You take over an application in which one global store contains 120 properties, and every change has unexpected effects. How do you proceed?', answer: 'Record who reads and writes which property, which is possible automatically with a search. Then sort: what only one component uses becomes local, derived values become `computed`, filters go into the URL, and copies of server data are replaced by resources. Usually, only a small part remains. Divide this into stores per topic with private state and methods with names. Migrate step by step, with the old store as a facade, and secure the affected processes with tests. Forbid writing from outside first, since this stops further growth. Make the progress visible with the number of remaining properties.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sorting state', task: 'Assign 15 pieces of state of a shop to the four kinds and state the place.', expected: 'Every assignment is justified.' },
    { level: 'intermediate', title: 'Filter in the URL', task: 'Convert a list whose filters are in signals to the address.', expected: 'Reloading and the back button restore the view.' },
    { level: 'advanced', title: 'Own store', task: 'Write a store with optimistic changes, errors and repetition, with tests.', expected: 'Two simultaneous changes do not influence each other.' },
  ],
  quiz: [
    { question: 'Where does the state of an open accordion belong?', options: ['In a global store', 'In the URL', 'In the component', 'On the server'], answer: 2, explanation: 'Only it uses the state.' },
    { question: 'What do you do with a value that can be calculated from others?', options: ['Store it as well', 'Derive it with computed', 'Put it in localStorage', 'Update it with an effect'], answer: 1, explanation: 'Otherwise contradictions arise.' },
    { question: 'What distinguishes server state?', options: ['It never changes', 'It is always local', 'It is a copy that can become outdated', 'It needs no loading state'], answer: 2, explanation: 'The original is elsewhere.' },
  ],
  diagrams: [],
};
