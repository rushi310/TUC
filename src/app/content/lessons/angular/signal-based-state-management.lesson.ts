import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'signal-based-state-management',
  title: 'Signal-based State Management',
  level: 'intermediate',
  minutes: 30,
  summary: 'Managing the state of a feature in a service with signals: structure, immutable updates, facades, and the step to a signal store.',

  definition: [
    'State management determines where state lies, who may change it and how others read it.',
    'With signals, an ordinary service is enough for this: private writable signals, public read-only ones, and methods for changes.',
  ],
  why: [
    'Several components need the same data. Without a common place, it exists several times and diverges.',
    'Libraries such as NgRx solve this too but bring additional concepts. Often they are not needed.',
  ],
  internals: [
    'Kinds of state: local (one component), shared (a feature), global (user, theme), server (copies of server data) and URL (filter, page).',
    'A store has three parts: state (signals), derived values (`computed`) and actions (methods).',
    'Changes are immutable: a new object instead of changing the old one.',
    'Many entities are easier to handle as a `Map` or as an object by id than as an array, since changes by id are quick.',
    'A facade is a service that hides several stores and sources behind a simple interface for components.',
    'NgRx SignalStore offers the same pattern as a function, with building blocks such as `withState`, `withComputed`, `withMethods` and `withEntities`.',
  ],
  syntax: [
    {
      title: 'The basic form of a store',
      level: 'beginner',
      language: 'typescript',
      code: `import { Service, computed, signal } from '@angular/core';

export interface Task { readonly id: number; readonly text: string; readonly done: boolean; }
interface TaskState { readonly tasks: readonly Task[]; readonly filter: 'all' | 'open'; }

@Service()
export class TaskStore {
  // 1. State: private
  private readonly state = signal<TaskState>({ tasks: [], filter: 'all' });

  // 2. Derived: public, read-only
  readonly filter = computed(() => this.state().filter);
  readonly visible = computed(() => {
    const { tasks, filter } = this.state();
    return filter === 'all' ? tasks : tasks.filter((t) => !t.done);
  });
  readonly openCount = computed(() => this.state().tasks.filter((t) => !t.done).length);

  // 3. Actions: names from the subject area
  add(text: string): void { this.patch((s) => ({ tasks: [...s.tasks, { id: Date.now(), text, done: false }] })); }
  toggle(id: number): void { this.patch((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })); }
  show(filter: TaskState['filter']): void { this.patch(() => ({ filter })); }

  private patch(change: (state: TaskState) => Partial<TaskState>): void {
    this.state.update((s) => ({ ...s, ...change(s) }));
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Two components, one store',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, inject, signal } from '@angular/core';

@Service()
export class FavoriteStore {
  private readonly ids = signal<ReadonlySet<string>>(new Set());
  readonly count = computed(() => this.ids().size);
  has(id: string): boolean { return this.ids().has(id); }
  toggle(id: string): void {
    this.ids.update((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }
}

@Component({ selector: 'app-badge', template: \`<p>Favourites: {{ store.count() }}</p>\` })
export class Badge { protected readonly store = inject(FavoriteStore); }

@Component({
  selector: 'app-course-list',
  template: \`@for (c of ['CSS', 'Java']; track c) { <button type="button" (click)="store.toggle(c)">{{ c }} {{ store.has(c) ? '♥' : '♡' }}</button> }\`,
})
export class CourseList { protected readonly store = inject(FavoriteStore); }

@Component({ selector: 'app-root', imports: [Badge, CourseList], template: \`<app-badge /> <app-course-list />\` })
export class App {}`,
      output: `Favourites: 0
[CSS ♡] [Java ♡]
→ click "CSS ♡"
Favourites: 1
[CSS ♥] [Java ♡]
→ click "Java ♡"
Favourites: 2
[CSS ♥] [Java ♥]
→ click "CSS ♥"
Favourites: 1
[CSS ♡] [Java ♥]`,
      runnable: true,
      steps: [
        'Badge and list do not know each other. Both read the same store.',
        '`has(id)` is a method that reads a signal. In the template, the dependency is recorded nevertheless.',
        'For each change, a new `Set` is created, so that the signal notices it.',
      ],
    },
    {
      title: 'Entities by id, loading state and errors',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, InjectionToken, Service, computed, inject, signal } from '@angular/core';

interface Product { readonly id: number; readonly name: string; readonly stock: number; }
interface ProductApi { all(): Promise<Product[]>; sell(id: number): Promise<Product>; }
export const PRODUCT_API = new InjectionToken<ProductApi>('PRODUCT_API');

type Request = { kind: 'idle' } | { kind: 'busy' } | { kind: 'failed'; message: string };

@Service()
export class ProductStore {
  private readonly api = inject(PRODUCT_API);
  private readonly entities = signal<ReadonlyMap<number, Product>>(new Map());
  private readonly requestState = signal<Request>({ kind: 'idle' });

  readonly request = this.requestState.asReadonly();
  readonly products = computed(() => [...this.entities().values()].sort((a, b) => a.name.localeCompare(b.name)));
  readonly soldOut = computed(() => this.products().filter((p) => p.stock === 0).length);

  load(): Promise<void> {
    return this.run(async () => {
      const products = await this.api.all();
      this.entities.set(new Map(products.map((p) => [p.id, p])));
    });
  }
  sell(id: number): Promise<void> {
    return this.run(async () => {
      const product = await this.api.sell(id);
      this.entities.update((m) => new Map(m).set(id, product));
    });
  }
  private async run(action: () => Promise<void>): Promise<void> {
    if (this.requestState().kind === 'busy') return;                 // no double click
    this.requestState.set({ kind: 'busy' });
    try { await action(); this.requestState.set({ kind: 'idle' }); }
    catch (e) { this.requestState.set({ kind: 'failed', message: e instanceof Error ? e.message : 'Unknown error' }); }
  }
}

@Component({
  selector: 'app-root',
  template: \`
    @let r = store.request();
    <button type="button" (click)="store.load()">Load</button>
    @for (p of store.products(); track p.id) {
      <p>{{ p.name }}: {{ p.stock }} <button type="button" [disabled]="r.kind === 'busy'" (click)="store.sell(p.id)">Sell {{ p.name }}</button></p>
    }
    <p>sold out: {{ store.soldOut() }} @if (r.kind === 'failed') { <span role="alert">({{ r.message }})</span> }</p>
  \`,
})
export class App { protected readonly store = inject(ProductStore); }

const data = new Map([[1, { id: 1, name: 'Pen', stock: 1 }], [2, { id: 2, name: 'Book', stock: 5 }]]);
const wait = () => new Promise((r) => setTimeout(r, 200));
export const appConfig: ApplicationConfig = {
  providers: [{
    provide: PRODUCT_API,
    useValue: {
      all: async () => { await wait(); return [...data.values()]; },
      sell: async (id) => {
        await wait();
        const old = data.get(id)!;
        if (old.stock === 0) throw new Error(old.name + ' is sold out');
        const next = { ...old, stock: old.stock - 1 };
        data.set(id, next);
        return next;
      },
    } satisfies ProductApi,
  }],
};`,
      output: `[Load]
sold out: 0
→ click "Load"
(no change)
→ wait 200 ms
Book: 5 [Sell Book]
Pen: 1 [Sell Pen]
→ click "Sell Pen"
Book: 5 [Sell Book] (disabled)
Pen: 1 [Sell Pen] (disabled)
→ wait 200 ms
Book: 5 [Sell Book]
Pen: 0 [Sell Pen]
sold out: 1
→ click "Sell Pen"
Book: 5 [Sell Book] (disabled)
Pen: 0 [Sell Pen] (disabled)
→ wait 200 ms
Book: 5 [Sell Book]
Pen: 0 [Sell Pen]
sold out: 1 (Pen is sold out)`,
      runnable: true,
      steps: [
        'With a `Map`, one product can be replaced by its id without searching the list.',
        'The sorted list and the number of sold-out products are derived.',
        '`Request` describes the states as a union, so "busy and failed at the same time" is impossible.',
        '`run` contains loading state, errors and protection against double clicks for all actions.',
        'The API is behind a token. In tests you pass a replacement and need no server.',
      ],
    },
    {
      title: 'A facade and a small store function',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, Signal, computed, inject, signal } from '@angular/core';

// A general function instead of a base class: state in, read-only signals and "patch" out
type Slices<S> = { readonly [K in keyof S]: Signal<S[K]> };
export function createState<S extends object>(initial: S) {
  const state = signal(initial);
  const slices = Object.fromEntries(
    Object.keys(initial).map((key) => [key, computed(() => state()[key as keyof S])]),
  ) as Slices<S>;
  return {
    slices,
    patch: (change: Partial<S> | ((s: S) => Partial<S>)) =>
      state.update((s) => ({ ...s, ...(typeof change === 'function' ? change(s) : change) })),
    reset: () => state.set(initial),
  };
}

@Service()
export class CartStore {
  private readonly state = createState({ items: [] as readonly { name: string; price: number }[], coupon: '' });
  readonly items = this.state.slices.items;
  readonly coupon = this.state.slices.coupon;
  add(name: string, price: number): void { this.state.patch((s) => ({ items: [...s.items, { name, price }] })); }
  useCoupon(coupon: string): void { this.state.patch({ coupon }); }
  clear(): void { this.state.reset(); }
}

@Service()
export class UserStore { readonly premium = signal(false); }

// The facade combines several stores for the checkout page
@Service()
export class CheckoutFacade {
  private readonly cart = inject(CartStore);
  private readonly user = inject(UserStore);
  readonly discount = computed(() => (this.user.premium() ? 10 : 0) + (this.cart.coupon() === 'SAVE5' ? 5 : 0));
  readonly total = computed(() => {
    const sum = this.cart.items().reduce((s, i) => s + i.price, 0);
    return Math.round(sum * (1 - this.discount() / 100));
  });
  addCourse(): void { this.cart.add('Course', 1000); }
  redeem(code: string): void { this.cart.useCoupon(code.trim().toUpperCase()); }
  becomePremium(): void { this.user.premium.set(true); }
  cancel(): void { this.cart.clear(); }
}

@Component({
  selector: 'app-root',
  template: \`
    <p>Total {{ checkout.total() }}, discount {{ checkout.discount() }} %</p>
    <button type="button" (click)="checkout.addCourse()">Add course</button>
    <button type="button" (click)="checkout.redeem(' save5 ')">Coupon</button>
    <button type="button" (click)="checkout.becomePremium()">Premium</button>
    <button type="button" (click)="checkout.cancel()">Cancel</button>
  \`,
})
export class App { protected readonly checkout = inject(CheckoutFacade); }`,
      output: `Total 0, discount 0 %
[Add course] [Coupon] [Premium] [Cancel]
→ click "Add course"
Total 1000, discount 0 %
→ click "Coupon"
Total 950, discount 5 %
→ click "Premium"
Total 850, discount 15 %
→ click "Cancel"
Total 0, discount 10 %`,
      runnable: true,
      steps: [
        '`createState` contains the repeated part: single signals for each field and a `patch`.',
        'Each field is a `computed`, so a change of `coupon` does not affect those who only read `items`.',
        'The facade knows the rules of the checkout. The page knows only `total`, `discount` and four actions.',
        'Cancelling empties the cart, but premium is kept, since it lies in another store.',
        'If such a function keeps growing, it is time for a library such as NgRx SignalStore.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private readonly state = signal<TaskState>(…)', note: 'One object, if the parts belong together.' },
    { code: 'new Map(m).set(id, product)', note: 'Copy, then change the copy.' },
    { code: 'readonly request = this.requestState.asReadonly()', note: 'Readable for all, changeable only here.' },
    { code: 'type Request = { kind: \'idle\' } | …', note: 'Impossible combinations are excluded.' },
  ],
  realWorld: [
    'Shopping cart, login, notifications, filters of a search page, multi-step forms.',
    'Many teams begin with service stores and add a library only for complex areas.',
    'This learning platform also stores progress and bookmarks in a service with signals.',
  ],
  mistakes: [
    { mistake: 'Everything in one global store.', fix: 'Keep state as close as possible to its use.' },
    { mistake: 'Server data copied and then maintained by hand.', fix: 'Let a `resource` hold it, and reload after writing.' },
    { mistake: 'Storing derived values.', fix: 'Use `computed`.' },
    { mistake: 'Stores that call each other in a circle.', fix: 'Put a facade above them.' },
    { mistake: 'Filter and page only in the store.', fix: 'Put them into the URL, so that reloading and sharing work.' },
  ],
  bestPractices: [
    'Decide for every state first which kind it is.',
    'Private state, public `computed`, actions with names of the subject.',
    'Provide stores at the route if they belong to one area.',
    'Put accesses to the server behind their own service.',
    'Test stores without components.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you share state between components with signals?', answer: 'In a service with a signal. The components inject the service, read the signal and call its methods. If it changes, all who read it are updated. The writable signal remains private, and outside there is a read-only view. For state of a single component, a field in the component is enough.' },
    { level: 'beginner', question: 'Why do you update state immutably with signals?', answer: 'A signal recognises a change by a new reference. If you change an array or object in place, it does not notice, and the display stays old. With `[...list, x]` or `{ ...object, name }` something new arises. In addition, old states can be compared or restored, and nobody is surprised by changed data.' },
    { level: 'intermediate', question: 'What are the parts of a signal store service?', answer: 'State in private writable signals, derived values as public `computed` (selectors), and methods for changes (actions). For asynchronous things, there is a state for loading and errors. The components read and call methods, and know nothing about the inner structure. Access to the server is in another service, so that the store can be tested.' },
    { level: 'intermediate', question: 'What is a facade in front of stores, and when is it worthwhile?', answer: 'A service that combines several stores, resources and rules, and offers a component only what it needs. It is worthwhile if a page would otherwise inject five services and combine them itself, or if the technology behind should be exchangeable. For a single simple store, it would be an additional layer without benefit. It contains no state of its own if possible.' },
    { level: 'advanced', question: 'When would you move from hand-written signal services to NgRx SignalStore or the classic NgRx store?', answer: 'SignalStore is worthwhile if the same building blocks recur: entities, loading state, synchronising with storage, hooks. They can be combined as features, and the team gets a uniform form. The classic store with actions and reducers is suited if many parts react to the same event, if every change must be traceable in the DevTools, or if complex processes need to be controlled. The price is more code and more concepts. Decide per area and not for the entire application, and do not start with it because it "belongs to it".' },
    { level: 'scenario', question: 'After logging out and in as another user, data of the previous user is still visible. How do you prevent this systematically?', answer: 'Stores in `root` live as long as the page. Solutions: make the state depend on the user, for example a `resource` whose `params` contains the user id, or `linkedSignal` with the user as the source, so it resets by itself. Provide stores at the route of the protected area, so that they are destroyed when leaving. Or reload the whole page when logging out, which is simple and surely clears everything in memory. Also empty `localStorage` and caches. Above all, the server must check authorisation at each request. A test logs in two users one after the other.' },
    { level: 'production', question: 'How do you debug and monitor state changes in a signal-based application?', answer: 'As all changes go through methods, a breakpoint or log there is enough. A small wrapper can record the name of the action, the old and the new state in development mode. The Angular DevTools show the signal graph with names. For errors in production, the last actions are sent along with the report, without personal data. Tests of the store describe the expected changes. Effects that write state make debugging difficult, so avoid them. For the recording of complete sequences, the Redux DevTools with NgRx are stronger.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Notifications', task: 'Build a store for notifications with adding, reading and the number of unread ones.', expected: 'Two components display the same state.' },
    { level: 'intermediate', title: 'Classify', task: 'Assign ten states of an application to the kinds local, shared, global, server and URL.', expected: 'For each, you name the place and the tool.' },
    { level: 'advanced', title: 'Store with undo', task: 'Extend a task store with undo and saving in the browser, as separate functions.', expected: 'Both functions can be used in another store unchanged.' },
  ],
  quiz: [
    { question: 'What should a store not make public?', options: ['Derived values', 'Its writable signal', 'Methods', 'Types'], answer: 1, explanation: 'Otherwise everybody can change the state uncontrolled.' },
    { question: 'Where does the current page of a table belong?', options: ['In a global store', 'In the URL', 'In localStorage', 'In a cookie'], answer: 1, explanation: 'Then reloading, sharing and going back work.' },
    { question: 'What is a facade?', options: ['A component', 'A simple interface in front of several services', 'A type of signal', 'A decorator'], answer: 1, explanation: 'It hides how the data comes about.' },
  ],
  diagrams: ['angular-signals', 'angular-di'],
};
