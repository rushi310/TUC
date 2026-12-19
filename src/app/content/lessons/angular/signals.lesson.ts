import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'signals',
  title: 'Angular Signals',
  level: 'intermediate',
  minutes: 50,
  summary:
    'Signals are Angular’s reactive primitive: values that notify their consumers when they change. They drive fine-grained, zoneless change detection in Angular 22.',

  definition: [
    'A signal is a wrapper around a value that tracks who reads it. You read a signal by calling it as a function (`count()`); writable signals change with `set()` or `update()`. Any template, `computed()` or `effect()` that read the signal is notified when it changes.',
    'Angular provides `signal()` for writable state, `computed()` for derived read-only values, `effect()` for side effects, `linkedSignal()` for writable state that resets when a source changes, and signal-based component APIs: `input()`, `model()`, `viewChild()` and `contentChild()`.',
  ],
  why: [
    'Before signals, Angular relied on Zone.js to detect that "something async happened" and then checked every component in the tree. It worked, but it was coarse: Angular could not know which data changed, so it re-checked bindings everywhere, and Zone.js patched every browser API.',
    'Signals tell Angular precisely which values changed and which views read them. That enables zoneless applications (the default for new Angular projects), smaller bundles without Zone.js, fewer unnecessary checks and simpler mental models: state changes → dependents update. Derived state with `computed()` replaces many manual subscriptions and `ngOnChanges` implementations.',
  ],
  internals: [
    'Signals form a dependency graph. Producers are signals and computeds; consumers are computeds, effects and component templates. When a consumer runs, Angular records every signal it reads during that run as a dependency — no manual subscription lists.',
    'Updates use a push-pull model. Push: when you `set` a signal, Angular synchronously marks all transitive consumers as possibly stale (it only flips flags; nothing recomputes yet). Pull: when a consumer is next read, it checks whether any dependency’s version actually changed and recomputes only then. This makes `computed()` lazy and memoised, and prevents glitches where a view sees half-updated state.',
    'A template is a reactive consumer. When a signal read by a component’s template changes, Angular marks that view (and its ancestors) for refresh and schedules change detection. In zoneless mode this signal notification is what triggers rendering; with OnPush (the default in Angular 22), unrelated components are skipped.',
    'Effects are scheduled, not run synchronously: they run during change detection after the graph settles, so several writes in a row lead to a single effect run with the final value. Signal equality uses `Object.is` by default — setting the same primitive value does not notify anyone; mutating an object in place does not create a new reference, so it will not notify either.',
  ],
  syntax: [
    {
      title: 'Core signal APIs',
      level: 'beginner',
      language: 'typescript',
      code: `import { computed, effect, linkedSignal, signal } from '@angular/core';

const quantity = signal(1);                     // WritableSignal<number>
const price = signal(250);

const total = computed(() => quantity() * price()); // Signal<number>, read-only

quantity.set(3);                                // replace the value
quantity.update((q) => q + 1);                  // derive from the previous value
console.log(total());                           // 1000

effect(() => console.log('Total is', total())); // side effect (in an injection context)

const sizes = signal(['S', 'M', 'L']);
const selectedSize = linkedSignal(() => sizes()[0]); // writable, resets when sizes() changes`,
    },
  ],
  examples: [
    {
      title: 'Counter component with signals',
      level: 'beginner',
      language: 'typescript',
      filename: 'counter.ts',
      code: `import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-counter',
  template: \`
    <p>Count: {{ count() }} (double: {{ double() }})</p>
    <button type="button" (click)="decrement()" [disabled]="count() === 0">−</button>
    <button type="button" (click)="increment()">+</button>
  \`,
})
export class Counter {
  protected readonly count = signal(0);
  protected readonly double = computed(() => this.count() * 2);

  protected increment(): void {
    this.count.update((c) => c + 1);
  }

  protected decrement(): void {
    this.count.update((c) => Math.max(0, c - 1));
  }
}`,
      output: `Initial render:      Count: 0 (double: 0)
After clicking + ×3: Count: 3 (double: 6)`,
      steps: [
        'The template reads `count()` and `double()`, so the view becomes a consumer of both.',
        'Clicking + calls `update`, which stores the new value and marks `double` and the view as stale.',
        'Angular schedules change detection for this component; `double` recomputes lazily when the template reads it.',
        'No Zone.js, `ChangeDetectorRef` or manual subscription is needed.',
      ],
    },
    {
      title: 'Cart with input(), model(), computed() and effect()',
      level: 'intermediate',
      language: 'typescript',
      filename: 'cart-line.ts',
      code: `import { Component, computed, effect, input, model } from '@angular/core';
import { CurrencyPipe } from '@angular/common';

export interface Product {
  id: number;
  name: string;
  price: number;
}

@Component({
  selector: 'app-cart-line',
  imports: [CurrencyPipe],
  template: \`
    <span>{{ product().name }}</span>
    <label>
      Quantity
      <input type="number" min="1" [value]="quantity()" (input)="onQuantity($event)" />
    </label>
    <strong>{{ lineTotal() | currency: 'INR' }}</strong>
  \`,
})
export class CartLine {
  readonly product = input.required<Product>();   // set by the parent
  readonly quantity = model(1);                   // two-way: parent uses [(quantity)]

  protected readonly lineTotal = computed(() => this.product().price * this.quantity());

  constructor() {
    effect(() => {
      // Runs after rendering whenever lineTotal changes; good for logging/analytics, not for state.
      console.log(\`\${this.product().name}: \${this.lineTotal()}\`);
    });
  }

  protected onQuantity(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.quantity.set(Number.isFinite(value) && value > 0 ? value : 1);
  }
}

// Parent template:
// <app-cart-line [product]="laptop" [(quantity)]="laptopQty" />`,
      output: `Laptop: 55000
(after typing 2)  Laptop: 110000`,
      steps: [
        '`input.required<Product>()` is a read-only signal set by the parent; reading it in `computed` tracks it.',
        '`model(1)` is a writable signal whose changes propagate back to the parent’s `[(quantity)]` binding.',
        '`lineTotal` depends on both; it recomputes only when product or quantity changes.',
        'The effect runs after the view updates, once per settled change.',
      ],
    },
    {
      title: 'Signal-based store service with linkedSignal and resource',
      level: 'advanced',
      language: 'typescript',
      filename: 'product-store.ts',
      code: `import { computed, inject, linkedSignal, resource, Service, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
}

@Service()
export class ProductStore {
  private readonly http = inject(HttpClient);

  // Source state
  readonly category = signal('laptops');
  readonly search = signal('');

  // Server state: refetches automatically when category() changes and cancels stale requests
  readonly products = resource({
    params: () => ({ category: this.category() }),
    loader: ({ params, abortSignal }) =>
      fetch(\`/api/products?category=\${encodeURIComponent(params.category)}\`, { signal: abortSignal })
        .then((r) => r.json() as Promise<Product[]>),
  });

  // Derived state
  readonly visible = computed(() => {
    const term = this.search().toLowerCase();
    return (this.products.value() ?? []).filter((p) => p.name.toLowerCase().includes(term));
  });

  // Writable, but resets to the first visible product whenever the list changes
  readonly selected = linkedSignal(() => this.visible()[0]);

  readonly count = computed(() => this.visible().length);

  async save(product: Product): Promise<void> {
    await firstValueFrom(this.http.put<Product>(\`/api/products/\${product.id}\`, product));
    this.products.reload();
  }
}`,
      steps: [
        '`category` and `search` are the only writable sources; everything else is derived.',
        '`resource()` tracks `category()` in `params`; when it changes, the previous request is aborted and a new one starts.',
        '`visible` and `count` are memoised `computed`s — typing in search does not refetch.',
        '`linkedSignal` keeps `selected` writable (the user can pick another product) but resets it when `visible()` changes.',
        'Components inject the store and read signals in templates; no subscriptions to manage.',
      ],
    },
  ],
  lineByLine: [
    { code: 'protected readonly count = signal(0);', note: 'Creates a `WritableSignal<number>`. `readonly` protects the reference, not the value — you still call `set`/`update`.' },
    { code: 'computed(() => this.count() * 2)', note: 'Dependencies are discovered automatically by the reads inside the function.' },
    { code: 'readonly quantity = model(1);', note: 'Model inputs are writable from both sides and enable `[(quantity)]` two-way binding.' },
    { code: 'readonly selected = linkedSignal(() => this.visible()[0]);', note: 'State that depends on another signal but can also be overwritten locally until the source changes.' },
    { code: 'effect(() => { … })', note: 'Effects must be created in an injection context (constructor or field initializer) and are cleaned up with the component.' },
  ],
  realWorld: [
    'Zoneless Angular apps (the default for new Angular 21+/22 projects) rely on signals plus events and the async pipe to know when to render; removing Zone.js reduces bundle size and makes stack traces cleaner.',
    'Teams replace `BehaviorSubject`-based services with signal stores for synchronous UI state (filters, selection, form drafts) while keeping RxJS for event streams such as typeahead search and websockets, bridging with `toSignal()` and `toObservable()`.',
    'Large dashboards use `computed()` to derive totals and chart data from one source of truth so that every widget stays consistent without manual synchronisation.',
  ],
  mistakes: [
    { mistake: 'Mutating objects or arrays in place: `items().push(x)`.', fix: 'Signals compare by reference. Create new values: `items.update(list => [...list, x])`.' },
    { mistake: 'Using `effect()` to copy one signal into another.', fix: 'Use `computed()` for derived values or `linkedSignal()` for resettable writable state. Effects are for side effects (logging, storage, imperative APIs).' },
    { mistake: 'Forgetting the parentheses in templates: `{{ count }}`.', fix: 'Signals are functions; read them with `count()`.' },
    { mistake: 'Reading signals inside `setTimeout` or other async callbacks in a computed and expecting tracking.', fix: 'Only synchronous reads during the computation are tracked.' },
    { mistake: 'Creating effects outside an injection context and getting NG0203.', fix: 'Create effects in a constructor or field initializer, or pass `{ injector }` explicitly.' },
  ],
  bestPractices: [
    'Keep a small number of writable source signals and derive everything else with `computed()`.',
    'Expose read-only state from services with `asReadonly()` or `computed()`, and mutate through methods.',
    'Use `input()`, `model()` and `output()` for component APIs instead of decorators.',
    'Use `linkedSignal()` instead of effects for "reset when X changes" state.',
    'Use `resource()`/`httpResource()` for async data tied to signal parameters; use RxJS for complex event streams.',
    'Treat signal values as immutable.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a signal in Angular?', answer: 'A signal is a reactive value container. You read it by calling it (`count()`), and if it is writable you change it with `set()` or `update()`. Angular tracks where each signal is read — templates, computed signals and effects — and updates exactly those consumers when the value changes.' },
    { level: 'beginner', question: 'Difference between signal() and computed()?', answer: '`signal()` creates writable state that you set directly. `computed()` creates a read-only signal whose value is derived from other signals by a function; it recalculates automatically and lazily when its dependencies change and caches the result in between.' },
    { level: 'intermediate', question: 'When should you use effect()?', answer: 'For side effects that must happen when signals change and that cannot be expressed as derived state — writing to localStorage, logging or analytics, calling imperative third-party APIs such as charts, or manual DOM work. Do not use effects to set other signals for derived state; use `computed()` or `linkedSignal()` instead, because effect-driven state is harder to follow and can cause extra render cycles.' },
    { level: 'intermediate', question: 'Signals vs RxJS — which should you use?', answer: 'Signals are best for synchronous state that always has a current value: UI state, derived values, component inputs. RxJS is best for asynchronous event streams and time-based operations: debouncing user input, cancelling HTTP with switchMap, websockets, combining multiple event sources. They interoperate through `toSignal()` and `toObservable()`, so most apps use both.' },
    { level: 'advanced', question: 'Explain how signal change propagation works (push-pull).', answer: 'When a signal is written, Angular synchronously pushes a "dirty" notification through the graph to all consumers, without recomputing anything. Later, when a consumer is read — for example the template during change detection — it pulls: it checks whether its dependencies’ versions actually changed and only then recomputes. This makes computeds lazy and memoised and avoids inconsistent intermediate states.' },
    { level: 'advanced', question: 'How do signals enable zoneless change detection?', answer: 'Without Zone.js, Angular needs another way to know when to render. Signals provide it: when a signal read by a template changes, Angular marks that view dirty and schedules change detection. Other triggers are template event listeners, the async pipe and `markForCheck`. Because Angular knows which views consumed which signals, it refreshes only those views (OnPush), instead of checking the whole tree after every async event.' },
    { level: 'scenario', question: 'A list component re-renders the whole list on every keystroke in an unrelated search box. How would signals help?', answer: 'Model the search term and the list as separate signals and derive the filtered list with `computed()`. Use OnPush (the default) components, and use `@for` with a proper `track` expression such as `track item.id` so Angular reuses DOM nodes. Only views that read changed signals update, and unchanged rows are not recreated.' },
    { level: 'production', question: 'After migrating to signals, a page shows stale data when an array item is edited. Why?', answer: 'Most likely the code mutates the array or object in place (`list()[i].price = 10` or `push`), so the signal still holds the same reference and `Object.is` reports no change — consumers are not notified. Fix it by producing a new array/object in `update()`, e.g. `list.update(items => items.map(i => i.id === id ? { ...i, price: 10 } : i))`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Temperature converter', task: 'Build a component with a `celsius` signal and a `fahrenheit` computed, plus buttons to increase/decrease.', expected: 'Fahrenheit updates instantly with no subscriptions or lifecycle hooks.' },
    { level: 'intermediate', title: 'Shopping cart', task: 'Create a `CartStore` service with `items` signal, `addItem`, `removeItem`, `total` and `count` computeds, and persist the cart to localStorage with one `effect`.', expected: 'Refreshing the page restores the cart; totals stay consistent across components.' },
    { level: 'advanced', title: 'Product search with resource()', task: 'Build the `ProductStore` from the example against a real Express or Spring Boot API with category filter, client-side search and a resettable selection.', expected: 'Changing category cancels in-flight requests (visible in the Network tab), search never triggers HTTP, and selection resets correctly.' },
  ],
  quiz: [
    { question: 'How do you read a signal named total in a template?', options: ['{{ total }}', '{{ total() }}', '{{ total.value }}', '{{ total | async }}'], answer: 1, explanation: 'Signals are getter functions; calling them registers the dependency.' },
    { question: 'Which API should derive a value from other signals?', options: ['effect()', 'computed()', 'signal() with set in an effect', 'ngOnChanges'], answer: 1, explanation: 'computed() is lazy, memoised and read-only — the right tool for derived state.' },
    { question: 'Why does items().push(x) not update the view?', options: ['push is not allowed in Angular', 'The reference did not change, so no notification is sent', 'Arrays cannot be stored in signals', 'Templates cannot read arrays'], answer: 1, explanation: 'Signals use Object.is equality; in-place mutation keeps the same reference.' },
    { question: 'What does linkedSignal() provide?', options: ['A read-only derived value', 'A writable signal that resets when its source changes', 'An RxJS subject', 'Two-way binding between components'], answer: 1, explanation: 'linkedSignal is writable state linked to a source computation.' },
  ],
  diagrams: ['angular-signals'],
};
