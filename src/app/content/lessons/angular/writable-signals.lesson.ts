import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'writable-signals',
  title: 'Writable Signals',
  level: 'intermediate',
  minutes: 20,
  summary: 'WritableSignal and Signal as types, asReadonly(), and how to encapsulate state so that it is changed at one place only.',

  definition: [
    '`WritableSignal<T>` can be read and changed. `Signal<T>` can only be read.',
    '`asReadonly()` returns a read-only view of the same state. It is not a copy.',
  ],
  why: [
    'If every component can call `cart.set([])`, you cannot find out who has emptied the cart.',
    'With a private writable signal and a public read-only one, all changes go through methods with names.',
  ],
  internals: [
    '`signal()`, `linkedSignal()` and `model()` return writable signals. `computed()`, `input()`, queries and `toSignal()` return read-only ones.',
    '`WritableSignal<T>` is a subtype of `Signal<T>`. You can therefore pass a writable one wherever a read-only one is required.',
    'A `Signal<T>` as a type only protects when compiling. `asReadonly()` also protects at run time, since the object has no `set`.',
    '`asReadonly()` always returns the same object for a signal, so it can be called as often as desired.',
    'Read-only refers to the container. An array in it can still be changed if its type is not `readonly`.',
    '`isSignal(x)` and `isWritableSignal(x)` check at run time.',
  ],
  syntax: [
    {
      title: 'Writable inside, readable outside',
      level: 'beginner',
      language: 'typescript',
      code: `import { Service, Signal, WritableSignal, computed, signal } from '@angular/core';

@Service()
export class Session {
  private readonly currentUser = signal<string | null>(null);      // writable, private

  readonly user: Signal<string | null> = this.currentUser.asReadonly();
  readonly loggedIn = computed(() => this.currentUser() !== null); // read-only by nature

  login(name: string): void { this.currentUser.set(name); }
  logout(): void { this.currentUser.set(null); }
}

// Functions: ask only for what you need
const format = (value: Signal<number>) => value().toFixed(2);       // only reads
const reset = (value: WritableSignal<number>) => value.set(0);      // also writes`,
    },
  ],
  examples: [
    {
      title: 'What is allowed and what is not',
      level: 'beginner',
      language: 'typescript',
      filename: 'main.ts',
      code: `import { Signal, computed, isSignal, isWritableSignal, signal } from '@angular/core';

const count = signal(1);
const view = count.asReadonly();
const typed: Signal<number> = count;             // only the type is restricted

count.set(2);
console.log(view(), typed());                    // the same state

// @ts-expect-error  a Signal has no set
const attempt = () => view.set(3);
try { attempt(); } catch (e) { console.log('asReadonly():', (e as Error).name); }

console.log('set' in view, 'set' in typed);      // the type alone hides it only
console.log(view === count.asReadonly());
console.log(isSignal(view), isWritableSignal(view), isWritableSignal(count), isWritableSignal(computed(() => 1)));`,
      output: `2 2
asReadonly(): TypeError
false true
true
true false true false`,
      runnable: true,
      steps: [
        '`view` always shows the current value of `count`.',
        'The compiler forbids `set` on both. With `asReadonly()`, the method is also really missing.',
        '`typed` is the same object, so its methods still exist at run time.',
        'For state in services, use `asReadonly()`.',
      ],
    },
    {
      title: 'A store with clear changes',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, inject, signal } from '@angular/core';

interface CartItem { readonly id: number; readonly name: string; readonly price: number; readonly quantity: number; }

@Service()
export class Cart {
  private readonly state = signal<readonly CartItem[]>([]);
  readonly items = this.state.asReadonly();
  readonly total = computed(() => this.state().reduce((sum, i) => sum + i.price * i.quantity, 0));

  add(product: { id: number; name: string; price: number }): void {
    this.state.update((items) =>
      items.some((i) => i.id === product.id)
        ? items.map((i) => (i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...items, { ...product, quantity: 1 }],
    );
  }
  setQuantity(id: number, quantity: number): void {
    if (!Number.isInteger(quantity) || quantity < 0) throw new RangeError('Invalid quantity: ' + quantity);
    this.state.update((items) => (quantity === 0 ? items.filter((i) => i.id !== id) : items.map((i) => (i.id === id ? { ...i, quantity } : i))));
  }
}

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="cart.add({ id: 1, name: 'Pen', price: 20 })">Add pen</button>
    @for (i of cart.items(); track i.id) {
      <p>{{ i.quantity }} × {{ i.name }} <button type="button" (click)="cart.setQuantity(i.id, 0)">Remove</button></p>
    }
    <p>Total {{ cart.total() }}</p>
  \`,
})
export class App { protected readonly cart = inject(Cart); }`,
      output: `[Add pen]
Total 0
→ click "Add pen"
1 × Pen [Remove]
Total 20
→ click "Add pen"
2 × Pen [Remove]
Total 40
→ click "Remove"
Total 0`,
      runnable: true,
      steps: [
        'The rules are in the service: the same product increases the number, and a quantity of 0 removes it.',
        'No component can produce an invalid state.',
        'The total is derived and not stored.',
        'If something is wrong, there are only two methods to look at. A breakpoint there finds every change.',
      ],
    },
    {
      title: 'A reusable state building block',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Signal, computed, signal } from '@angular/core';

export interface History<T> {
  readonly value: Signal<T>;
  readonly canUndo: Signal<boolean>;
  readonly canRedo: Signal<boolean>;
  set(value: T): void;
  undo(): void;
  redo(): void;
}

// A function returns a small interface. The writable signals stay in the closure
export function createHistory<T>(initial: T, limit = 50): History<T> {
  const state = signal<{ past: readonly T[]; present: T; future: readonly T[] }>({ past: [], present: initial, future: [] });
  return {
    value: computed(() => state().present),
    canUndo: computed(() => state().past.length > 0),
    canRedo: computed(() => state().future.length > 0),
    set: (value) =>
      state.update((s) => (Object.is(s.present, value) ? s : { past: [...s.past, s.present].slice(-limit), present: value, future: [] })),
    undo: () =>
      state.update((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past.at(-1)!, future: [s.present, ...s.future] } : s)),
    redo: () =>
      state.update((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s)),
  };
}

@Component({
  selector: 'app-root',
  template: \`
    <label for="t">Title</label> <input id="t" #box [value]="title.value()" (change)="title.set(box.value)" />
    <button type="button" [disabled]="!title.canUndo()" (click)="title.undo()">Undo</button>
    <button type="button" [disabled]="!title.canRedo()" (click)="title.redo()">Redo</button>
    <p>{{ title.value() }}</p>
  \`,
})
export class App { protected readonly title = createHistory('CSS'); }`,
      output: `Title [CSS] [Undo] (disabled) [Redo] (disabled)
CSS
→ type "CSS Grid" into "Title"
Title [CSS Grid] [Undo] [Redo] (disabled)
CSS Grid
→ click "Undo"
Title [CSS] [Undo] (disabled) [Redo]
CSS
→ click "Redo"
Title [CSS Grid] [Undo] [Redo] (disabled)
CSS Grid`,
      runnable: true,
      steps: [
        'Past, present and future are in one signal, so an inconsistent intermediate state is never visible.',
        'Returning the same object `s` means "no change".',
        'Outside, only signals for reading and three methods exist.',
        'The building block needs neither a class nor dependency injection and can be tested directly.',
      ],
    },
  ],
  lineByLine: [
    { code: 'private readonly state = signal(…)', note: 'Only this class can write.' },
    { code: 'this.state.asReadonly()', note: 'A view without `set` and `update`.' },
    { code: 'Signal<number>', note: 'The right type for parameters that are only read.' },
    { code: 'ReturnType<typeof createHistory<string>>', note: 'The type of a building block, if there is no interface.' },
  ],
  realWorld: [
    'Almost every store with signals follows this pattern. NgRx SignalStore protects its state in the same way.',
    'Libraries return only `Signal`, so that users cannot disturb their state.',
    'In the router, `router.currentNavigation` is a read-only signal.',
  ],
  mistakes: [
    { mistake: 'A public writable signal in a service.', fix: 'Make it private and offer methods.' },
    { mistake: '`asReadonly()` on mutable arrays: `cart.items().push(…)` still compiles.', fix: 'Use the type `readonly Item[]`.' },
    { mistake: 'A method `setState(partial)` that permits everything.', fix: 'Name methods after actions: `add`, `setQuantity`.' },
    { mistake: 'A copy instead of a view: `readonly items = signal(this.state())`.', fix: 'The copy does not follow. Use `asReadonly()` or `computed`.' },
    { mistake: 'Encapsulating everything, even in small components.', fix: 'There, `protected readonly open = signal(false)` is enough.' },
  ],
  bestPractices: [
    'Write in one place, read everywhere.',
    'Parameters as `Signal<T>` if you only read.',
    'Check rules in the methods.',
    'Values that must fit together in one signal.',
    'Extract reusable state as a function.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between Signal and WritableSignal?', answer: '`WritableSignal` has `set`, `update` and `asReadonly` in addition to reading. `Signal` can only be read. `signal()` supplies a writable one, whereas `computed()` and `input()` supply read-only ones. A writable signal can be used wherever a read-only one is expected, but not the reverse.' },
    { level: 'beginner', question: 'What does asReadonly() return?', answer: 'A read-only signal that shows the same state. It is a view and not a copy: if the writable signal changes, the view changes too, and templates and `computed` react. It has no methods for writing, even at run time. It is mainly used in services to make state readable but not changeable.' },
    { level: 'intermediate', question: 'Why expose read-only signals from a service instead of the writable ones?', answer: 'Then all changes go through methods of the service. There you can check rules, keep several values consistent, and save or log. When debugging, there are few places at which the state can change. The inner structure can be altered later without touching components. The price is a little additional code, which is not worth it for local state of a single component.' },
    { level: 'intermediate', question: 'Does a read-only signal guarantee immutability of its content?', answer: 'No. It only prevents the container from being replaced. An object or array in it can be changed, and no one would be informed. Therefore type the content with `readonly`, such as `Signal<readonly Item[]>`. In development mode, `Object.freeze` can help. At run time, TypeScript types no longer exist, so discipline and tests are also needed.' },
    { level: 'advanced', question: 'How would you implement a two-way signal that maps to part of a larger state object?', answer: 'For example a `computed` for reading plus a method for writing that updates the large signal. If an interface such as `WritableSignal` is required, for instance for `[(ngModel)]` or `model`, you can assign `set`, `update` and `asReadonly` to the computed signal: `Object.assign(computed(() => state().name), { set: … })`. The state stays at one place, and no effects for synchronising are needed. `linkedSignal` would be wrong, because it would hold its own copy. Signal Forms solves the same task with fields that refer to parts of a model.' },
    { level: 'scenario', question: 'The shopping cart sometimes contains negative quantities, and nobody knows where they come from. How do you proceed?', answer: 'Find out who can write: probably the signal is public, and components call `set` or `update`. Make it private and let the compiler show all places that break. Replace them by methods such as `setQuantity`, which check the value and reject invalid ones. For the search, log wrong values with a stack trace in the method. Check data at the boundary too: from `localStorage` or from the server. The server must check anyway, since the browser can be manipulated. Finally add tests for the limits.' },
    { level: 'production', question: 'How do you structure a feature store with signals so that it stays maintainable?', answer: 'One service per subject area, provided at the route if it applies only there. Private signals for the raw state, public `computed` and views for reading, and methods with names of the subject for changes. Data from the server lies in a `resource`, separate from the state of the interface. Derived values are never stored. The store knows no components and no DOM, so tests need only the class. If it becomes larger than about 200 lines, divide it by subject. If several people need fixed rules, tools or plugins, consider NgRx SignalStore.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Theme service', task: 'Build a service with the theme light or dark that can only be changed with `toggle()`.', expected: 'An attempt to call `set` from outside is a compile error.' },
    { level: 'intermediate', title: 'Selection', task: 'Build `createSelection<T>()` with `toggle`, `clear`, `isSelected` and `count`.', expected: 'It is used in two different lists.' },
    { level: 'advanced', title: 'Saved state', task: 'Build `persistedSignal(key, initial, isValid)`, which saves in `localStorage`.', expected: 'Invalid or missing content leads to the initial value, and it does not fail on the server.' },
  ],
  quiz: [
    { question: 'Which function returns a writable signal?', options: ['computed()', 'input()', 'linkedSignal()', 'toSignal()'], answer: 2, explanation: 'signal() and model() do so as well.' },
    { question: 'Is asReadonly() a copy of the value?', options: ['Yes', 'No, a view of the same state', 'Only for objects', 'Only in tests'], answer: 1, explanation: 'It always shows the current value.' },
    { question: 'Which type should a parameter have that is only read?', options: ['WritableSignal<T>', 'Signal<T>', 'any', 'T[]'], answer: 1, explanation: 'So every kind of signal can be passed.' },
  ],
  diagrams: ['angular-signals'],
};
