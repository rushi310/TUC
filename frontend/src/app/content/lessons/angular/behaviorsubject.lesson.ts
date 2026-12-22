import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'behaviorsubject',
  title: 'BehaviorSubject',
  level: 'intermediate',
  minutes: 20,
  summary: 'A Subject with a current value: start value, immediate delivery, use as a small store, and the comparison with signals.',

  definition: [
    'A `BehaviorSubject` always has a current value. New subscribers receive it immediately.',
    'It needs a start value when it is created.',
  ],
  why: [
    'For state such as the signed-in user or the cart, the question "what applies now?" must always have an answer.',
  ],
  internals: [
    '`getValue()` or `value` reads the current value synchronously.',
    'Each `next()` delivers, even if the value is the same. `distinctUntilChanged()` filters this.',
    'Changes are made with new objects. If the object is changed in place, nobody notices.',
    'Derived values arise with `map` and `combineLatest`.',
    'After `complete()`, new subscribers receive no value but only the end.',
    'In new Angular code, `signal()` does the same more simply: current value, no subscription, no cleaning up. `toSignal` and `toObservable` connect both worlds.',
  ],
  syntax: [
    {
      title: 'Creating and using',
      level: 'beginner',
      language: 'typescript',
      code: `import { BehaviorSubject, distinctUntilChanged, map } from 'rxjs';

interface State { readonly count: number; readonly open: boolean; }
const state = new BehaviorSubject<State>({ count: 0, open: false });

state.next({ ...state.value, count: 1 });                                         // new object
export const count$ = state.pipe(map((s) => s.count), distinctUntilChanged());    // only when the number changes`,
    },
  ],
  examples: [
    {
      title: 'The current value for everyone',
      level: 'beginner',
      language: 'typescript',
      filename: 'behavior.ts',
      code: `import { BehaviorSubject } from 'rxjs';

const theme = new BehaviorSubject('light');
theme.subscribe((v) => console.log('A', v));
theme.next('dark');
theme.subscribe((v) => console.log('B', v));       // receives 'dark' immediately
console.log('now:', theme.value);
theme.next('dark');                                // the same value is delivered again`,
      output: `A light
A dark
B dark
now: dark
A dark
B dark`,
      runnable: true,
      steps: [
        'A receives the start value immediately, B the last one sent.',
        '`value` can be read without a subscription.',
        'The repeated value is delivered as well. For comparison: a signal would not report an equal value.',
      ],
    },
    {
      title: 'A small store',
      level: 'intermediate',
      language: 'typescript',
      filename: 'store.ts',
      code: `import { BehaviorSubject, Observable, combineLatest, distinctUntilChanged, map } from 'rxjs';

interface Item { readonly name: string; readonly price: number; readonly quantity: number; }

export class CartStore {
  private readonly state = new BehaviorSubject<{ items: readonly Item[]; discount: number }>({ items: [], discount: 0 });

  readonly items$ = this.select((s) => s.items);
  readonly discount$ = this.select((s) => s.discount);
  readonly total$ = combineLatest([this.items$, this.discount$]).pipe(
    map(([items, discount]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0) - discount),
    distinctUntilChanged(),
  );

  add(name: string, price: number): void {
    const { items } = this.state.value;
    const known = items.some((i) => i.name === name);
    this.patch({ items: known ? items.map((i) => (i.name === name ? { ...i, quantity: i.quantity + 1 } : i)) : [...items, { name, price, quantity: 1 }] });
  }
  setDiscount(discount: number): void { this.patch({ discount }); }

  private patch(part: Partial<{ items: readonly Item[]; discount: number }>): void { this.state.next({ ...this.state.value, ...part }); }
  private select<T>(read: (s: { items: readonly Item[]; discount: number }) => T): Observable<T> {
    return this.state.pipe(map(read), distinctUntilChanged());
  }
}

const cart = new CartStore();
cart.items$.subscribe((items) => console.log('items', items.map((i) => i.quantity + 'x ' + i.name).join(', ') || 'none'));
cart.total$.subscribe((total) => console.log('total', total));
cart.add('lamp', 40);
cart.add('lamp', 40);
cart.setDiscount(10);`,
      output: `items none
total 0
items 1x lamp
total 40
items 2x lamp
total 80
total 70`,
      runnable: true,
      steps: [
        'The state is private. Outside there are only Observables for reading and methods for changing.',
        '`select` delivers only if the selected part has changed. The discount therefore does not trigger `items$`.',
        'The total is derived and cannot contradict the items.',
        'The same store with signals needs no operators: `computed` for the total and no subscriptions.',
      ],
    },
    {
      title: 'Changed in place, and the bridge to signals',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, distinctUntilChanged } from 'rxjs';

interface Settings { readonly language: string; readonly size: number; }

/** An existing service with RxJS. New code reads it as a signal. */
@Service()
export class SettingsService {
  private readonly state = new BehaviorSubject<Settings>({ language: 'en', size: 14 });
  readonly settings$ = this.state.pipe(distinctUntilChanged());
  wrong(): void { (this.state.value as { size: number }).size++; this.state.next(this.state.value); }   // same object
  right(): void { this.state.next({ ...this.state.value, size: this.state.value.size + 1 }); }
}

@Component({
  selector: 'app-root',
  template: \`
    <p>{{ label() }}</p>
    <button type="button" (click)="service.wrong()">Change in place</button>
    <button type="button" (click)="service.right()">New object</button>
  \`,
})
export class App {
  protected readonly service = inject(SettingsService);
  private readonly settings = toSignal(this.service.settings$, { requireSync: true });
  protected readonly label = computed(() => \`\${this.settings().language}, \${this.settings().size}px\`);
}`,
      output: `en, 14px
[Change in place] [New object]
→ click "Change in place"
(no change)
→ click "New object"
en, 16px`,
      runnable: true,
      steps: [
        '"Change in place" changes the object, but the reference stays the same. `distinctUntilChanged` and the signal see no difference.',
        'With the new object, the display is updated, and the earlier, lost change suddenly becomes visible too: 16 instead of 15.',
        '`requireSync: true` is possible because a `BehaviorSubject` delivers immediately. The type then contains no `undefined`.',
        'This way, an application can be converted to signals step by step.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new BehaviorSubject(\'light\')', note: 'Needs a start value.' },
    { code: 'subject.value', note: 'Current value without a subscription.' },
    { code: 'this.state.next({ ...this.state.value, ...part })', note: 'New object instead of a change in place.' },
    { code: 'toSignal(obs, { requireSync: true })', note: 'Signal without `undefined`, since the source delivers immediately.' },
  ],
  realWorld: [
    'Many existing Angular applications keep user, language and cart in it.',
    'Simple stores without a library are built on it.',
    'Form libraries report their current state with it.',
  ],
  mistakes: [
    { mistake: 'Giving out the `BehaviorSubject` itself.', fix: 'Everybody can call `next()`. Give out Observables.' },
    { mistake: 'Changing the object in place.', fix: 'Create a new one.' },
    { mistake: 'Reading `value` everywhere instead of subscribing.', fix: 'The display does not follow. Only use it inside the store.' },
    { mistake: 'A meaningless start value such as `{} as User`.', fix: 'Use `null` and handle it, or a `ReplaySubject(1)`.' },
  ],
  bestPractices: [
    'Use signals for new state.',
    'Keep the state private, with methods for changing.',
    'Use `distinctUntilChanged` for parts.',
    'Derive values and do not store them twice.',
    'Type "not yet loaded" honestly.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between Subject and BehaviorSubject?', answer: 'A `BehaviorSubject` has a start value and remembers the last value. New subscribers receive it immediately, and it can be read with `value`. A `Subject` has neither. The first is suitable for state, the second for events.' },
    { level: 'beginner', question: 'Why does a BehaviorSubject need a start value?', answer: 'Because it promises that there is always a current value. If no sensible one is known, for example before the user has been loaded, either use `null` as an explicit "unknown" or a `ReplaySubject(1)`, which delivers only when a value has been sent.' },
    { level: 'intermediate', question: 'How do you change the state in a BehaviorSubject correctly?', answer: 'With a new object: `state.next({ ...state.value, count: 1 })`. If the existing object is changed, comparison operators, signals and OnPush components do not recognise a change, and earlier values are changed afterwards as well.' },
    { level: 'intermediate', question: 'How do BehaviorSubject and signal differ?', answer: 'Both hold a current value. A signal is read by a simple call, dependencies arise automatically, and no unsubscribing is needed. It reports equal values only once and calculates derived values without intermediate states. The `BehaviorSubject` offers the RxJS operators for time and asynchronous processes. In new Angular code, state is kept in signals, and RxJS is used for events over time.' },
    { level: 'advanced', question: 'What is the diamond problem with combineLatest, and how do signals avoid it?', answer: 'If two derived streams come from the same source, `combineLatest` delivers twice for one change: first with a new left and an old right value, then with both new. In between, there is a contradictory state, a glitch, and expensive calculations run twice. Remedy: derive both in one `map`, or `auditTime(0)`, which shifts the delivery. Signals first mark all dependants as outdated and calculate on reading. Therefore `computed` always sees a consistent state and runs once.' },
    { level: 'scenario', question: 'A user store with BehaviorSubject<User | null>(null) sends signed-in users to the login page after a reload. How do you solve it?', answer: 'The guard subscribes and immediately receives `null`, the start value, which means "not signed in" here, although loading is still in progress. "Unknown" and "signed out" must be distinguished: `undefined` as the start value or a status. The guard waits with `filter((u) => u !== undefined)` and `take(1)`. Alternatively, use a `ReplaySubject(1)`. Errors when loading must also lead to a value, otherwise the guard waits forever. A test covers the reload with a slow answer.' },
    { level: 'production', question: 'How would you convert an application with thirty BehaviorSubject stores to signals without stopping the work on it?', answer: 'Store by store, from the inside out. First replace the private state by a `signal` and keep the existing Observables with `toObservable`, so that consumers remain unchanged. Note that `toObservable` delivers asynchronously and combines several changes, whereas the `BehaviorSubject` delivered each immediately. Check places that rely on this. Then convert consumers to signals and remove the Observables when nobody uses them any more. Tests per store secure the behaviour. Streams with time, such as debouncing, stay with RxJS. New stores are written with signals immediately.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Theme service', task: 'Build a service for light and dark with a `BehaviorSubject`, and then the same with a signal.', expected: 'Both behave identically, and the comparison shows the saved code.' },
    { level: 'intermediate', title: 'Filter store', task: 'Build a store with search text, sorting and a derived list without double calculations.', expected: 'A counter proves one calculation per change.' },
    { level: 'advanced', title: 'Conversion', task: 'Convert an existing store to signals while its Observables remain.', expected: 'All existing tests pass unchanged.' },
  ],
  quiz: [
    { question: 'What does a new subscriber of a BehaviorSubject receive?', options: ['Nothing', 'The current value immediately', 'All earlier values', 'Only the start value'], answer: 1, explanation: 'It always has a current value.' },
    { question: 'How do you read the value without subscribing?', options: ['subject.next()', 'subject.last', 'subject.value', 'subject()'], answer: 2, explanation: '`getValue()` also works.' },
    { question: 'What fits best for new state in Angular 22?', options: ['signal()', 'Subject', 'AsyncSubject', 'A global variable'], answer: 0, explanation: 'It is simpler, consistent and needs no cleaning up.' },
  ],
  diagrams: [],
};
