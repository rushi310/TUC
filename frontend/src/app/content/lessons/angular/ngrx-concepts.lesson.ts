import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'ngrx-concepts',
  title: 'NgRx Concepts',
  level: 'advanced',
  minutes: 25,
  summary: 'The Redux pattern in Angular: store, actions, reducers, selectors and effects, plus the simpler SignalStore, and when which one fits.',

  definition: [
    'NgRx is a family of libraries for state. The classic store follows Redux: one state tree, changed only by actions that a pure function (reducer) processes.',
    'SignalStore is the newer, lighter variant: a store made of signals with building blocks.',
  ],
  why: [
    'In large applications, it must be traceable why a state changed. With actions, there is a log of every event.',
  ],
  internals: [
    'Action: describes what happened, such as "[Cart] Product added". It is an object with a type and data.',
    'Reducer: a pure function `(state, action) => newState`. No requests, no random numbers, no changes in place.',
    'Selector: a function that reads and derives state, with a stored result.',
    'Effect: reacts to actions, does asynchronous work and sends new actions.',
    'The cycle: component sends an action, reducer changes the state, selectors deliver new values, the component is updated.',
    'With `store.selectSignal(selector)`, you get a signal.',
    'The Redux DevTools show every action and allow jumping back in time.',
    'The examples with `@ngrx/...` need these packages, which this platform does not use. The runnable example rebuilds the idea without a library.',
  ],
  syntax: [
    {
      title: 'SignalStore',
      level: 'intermediate',
      language: 'typescript',
      code: `import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

interface Item { readonly id: number; readonly price: number; }

export const CartStore = signalStore(
  { providedIn: 'root' },
  withState({ items: [] as readonly Item[], discount: 0 }),
  withComputed(({ items, discount }) => ({ total: computed(() => items().reduce((sum, i) => sum + i.price, 0) - discount()) })),
  withMethods((store) => ({
    add(item: Item): void { patchState(store, (state) => ({ items: [...state.items, item] })); },
    setDiscount(discount: number): void { patchState(store, { discount }); },
  })),
);`,
    },
  ],
  examples: [
    {
      title: 'The pattern without a library',
      level: 'beginner',
      language: 'typescript',
      filename: 'redux.ts',
      code: `import { computed, signal } from '@angular/core';

type Action = { type: '[Cart] Added'; name: string; price: number } | { type: '[Cart] Cleared' } | { type: '[Offer] Discount granted'; percent: number };
interface State { readonly items: readonly { name: string; price: number }[]; readonly percent: number; }

const initial: State = { items: [], percent: 0 };

/** Pure: the same inputs always give the same result. */
export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case '[Cart] Added': return { ...state, items: [...state.items, { name: action.name, price: action.price }] };
    case '[Cart] Cleared': return { ...state, items: [] };
    case '[Offer] Discount granted': return { ...state, percent: action.percent };
  }
}

const state = signal(initial);
const history: Action[] = [];
const dispatch = (action: Action): void => { history.push(action); state.update((s) => reducer(s, action)); };
const total = computed(() => state().items.reduce((sum, i) => sum + i.price, 0) * (1 - state().percent / 100));

dispatch({ type: '[Cart] Added', name: 'lamp', price: 40 });
dispatch({ type: '[Cart] Added', name: 'desk', price: 160 });
dispatch({ type: '[Offer] Discount granted', percent: 10 });
console.log('total', total());

// Because the reducer is pure, every earlier state can be recalculated
history.forEach((_, i) => {
  const s = history.slice(0, i + 1).reduce(reducer, initial);
  console.log(i + 1, history[i].type, '->', s.items.length, 'items,', s.percent, '%');
});`,
      output: `total 180
1 [Cart] Added -> 1 items, 0 %
2 [Cart] Added -> 2 items, 0 %
3 [Offer] Discount granted -> 2 items, 10 %`,
      runnable: true,
      steps: [
        'The component only says what has happened. The reducer decides what follows from it.',
        'The history explains every state. On this, the time travel of the DevTools is based.',
        'For a cart alone, this would be too much effort. The benefit comes with many processes and participants.',
      ],
    },
    {
      title: 'Classic store with effects',
      level: 'intermediate',
      language: 'typescript',
      filename: 'products.store.ts',
      code: `import { Component, Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store, createActionGroup, createFeature, createReducer, createSelector, emptyProps, on, props } from '@ngrx/store';
import { catchError, map, of, switchMap } from 'rxjs';

interface Product { readonly id: number; readonly name: string; readonly price: number; }
type Status = 'idle' | 'loading' | 'ready' | 'failed';

export const ProductActions = createActionGroup({
  source: 'Products',
  events: {
    Opened: emptyProps(),
    Loaded: props<{ products: readonly Product[] }>(),
    'Load Failed': props<{ message: string }>(),
  },
});

const initialState: { products: readonly Product[]; status: Status } = { products: [], status: 'idle' };

export const productsFeature = createFeature({
  name: 'products',
  reducer: createReducer(
    initialState,
    on(ProductActions.opened, (state) => ({ ...state, status: 'loading' as const })),
    on(ProductActions.loaded, (state, { products }) => ({ ...state, products, status: 'ready' as const })),
    on(ProductActions.loadFailed, (state) => ({ ...state, status: 'failed' as const })),
  ),
  extraSelectors: ({ selectProducts }) => ({
    selectCheap: createSelector(selectProducts, (products) => products.filter((p) => p.price < 50)),
  }),
});

export const loadProducts = createEffect(
  (actions = inject(Actions), http = inject(HttpClient)) => actions.pipe(
    ofType(ProductActions.opened),
    switchMap(() => http.get<Product[]>('/api/products').pipe(
      map((products) => ProductActions.loaded({ products })),
      catchError((error: Error) => of(ProductActions.loadFailed({ message: error.message }))),     // inside: the effect lives on
    )),
  ),
  { functional: true },
);

@Component({
  selector: 'app-products',
  template: \`<p role="status">{{ status() }}</p> @for (p of cheap(); track p.id) { <p>{{ p.name }}</p> }\`,
})
export class Products {
  private readonly store = inject(Store);
  protected readonly cheap = this.store.selectSignal(productsFeature.selectCheap);
  protected readonly status = this.store.selectSignal(productsFeature.selectStatus);
  constructor() { this.store.dispatch(ProductActions.opened()); }
}
export { Service };`,
      output: `Redux DevTools:
  [Products] Opened        status: loading
  [Products] Loaded        status: ready, products: 12
The component displays "ready" and the cheap products`,
      steps: [
        'Set up in the route: `providers: [provideState(productsFeature), provideEffects({ loadProducts })]`, plus `provideStore()` in the application.',
        'The component knows neither `HttpClient` nor the structure of the state. It sends events and reads selectors.',
        '`createFeature` creates a selector for each property by itself.',
        'Actions are named after events ("Opened") and not after commands ("Set Loading"), so that several reducers and effects can react to them.',
      ],
    },
    {
      title: 'SignalStore with loading and a feature of your own',
      level: 'advanced',
      language: 'typescript',
      filename: 'orders.store.ts',
      code: `import { computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { patchState, signalStore, signalStoreFeature, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { debounceTime, pipe, switchMap, tap } from 'rxjs';

interface Order { readonly id: number; readonly customer: string; }

/** Reusable: loading state for any store. */
export function withRequestStatus() {
  return signalStoreFeature(
    withState<{ status: 'idle' | 'loading' | 'ready' | { error: string } }>({ status: 'idle' }),
    withComputed(({ status }) => ({
      loading: computed(() => status() === 'loading'),
      error: computed(() => { const s = status(); return typeof s === 'object' ? s.error : null; }),
    })),
  );
}

export const OrdersStore = signalStore(
  withState({ orders: [] as readonly Order[], query: '' }),
  withRequestStatus(),
  withComputed(({ orders }) => ({ count: computed(() => orders().length) })),
  withMethods((store, http = inject(HttpClient)) => ({
    setQuery(query: string): void { patchState(store, { query }); },
    load: rxMethod<string>(pipe(
      debounceTime(300),
      tap(() => patchState(store, { status: 'loading' })),
      switchMap((query) => http.get<Order[]>('/api/orders', { params: { q: query } }).pipe(
        tapResponse({
          next: (orders) => patchState(store, { orders, status: 'ready' }),
          error: (error: Error) => patchState(store, { status: { error: error.message } }),
        }),
      )),
    )),
  })),
  withHooks({ onInit: (store) => store.load(store.query) }),       // a signal: loads with every change
);`,
      output: `setQuery('asha')   ->  after 300 ms: loading() = true, GET /api/orders?q=asha
Answer             ->  orders() with 2 entries, count() = 2, loading() = false
Error              ->  error() = "...", the store keeps working`,
      steps: [
        'The state is divided into signals, so a component is only updated by what it reads.',
        '`patchState` is the only way to change. From outside, the store is protected by default.',
        '`withRequestStatus` can be used in every store. Such building blocks are the main advantage over your own service.',
        'Without `providedIn: \'root\'`, the store is provided in a component or route and lives as long as that does.',
      ],
    },
  ],
  lineByLine: [
    { code: 'createActionGroup', note: 'Defines related actions.' },
    { code: 'createReducer, on', note: 'Determines the new state for each action.' },
    { code: 'createEffect', note: 'Asynchronous work as a reaction to actions.' },
    { code: 'signalStore(withState(), withMethods())', note: 'Store made of building blocks.' },
  ],
  realWorld: [
    'Administration interfaces of banks and insurers with many dependent processes.',
    'Applications with undo or a traceable history.',
    'SignalStore for a store per topic in medium-sized applications.',
  ],
  mistakes: [
    { mistake: 'Using the classic store for every checkbox.', fix: 'Much code without benefit. Local state stays local.' },
    { mistake: 'Changing state in the reducer in place.', fix: 'Selectors do not notice it. Create new objects.' },
    { mistake: 'Commands as actions, such as "Set Products".', fix: 'You lose the meaning. Name events.' },
    { mistake: '`catchError` outside `switchMap` in the effect.', fix: 'The effect is dead after the first error.' },
  ],
  bestPractices: [
    'First check whether services with signals are sufficient.',
    'Keep actions, reducers, effects and selectors per topic together.',
    'Derive in selectors, do not store.',
    'Test reducers and selectors as pure functions.',
    'Switch on the DevTools only in development.',
  ],
  interview: [
    { level: 'beginner', question: 'What are actions, reducers and selectors?', answer: 'An action describes an event, for example "product added". A reducer is a function that calculates the new state from the old one and the action. A selector reads a part of the state or derives something from it. Together, they make changes traceable.' },
    { level: 'beginner', question: 'What is an effect in NgRx for?', answer: 'For side effects, above all requests. It listens to actions, does the work and sends a new action with the result. The reducer remains a pure function, and the component does not need to know about the request. It should not be confused with `effect()` from Angular.' },
    { level: 'intermediate', question: 'Why must a reducer be pure?', answer: 'So that the same sequence of actions always leads to the same state. Only then do time travel, reproducible error reports and simple tests work. Requests, random numbers and the current time therefore belong in effects or in the data of the action.' },
    { level: 'intermediate', question: 'How does the SignalStore differ from the classic store?', answer: 'It has no actions, reducers or global tree but consists of signals with methods that change the state directly with `patchState`. It needs less code, can be provided per component or route and extended by building blocks. The classic store offers the event log and the decoupling between the sender and those who react.' },
    { level: 'advanced', question: 'What does it mean that actions should be events and not commands?', answer: '"[Products Page] Opened" says what happened. Several reducers and effects can react to it, and the log reads like a story. With "Set Loading" and "Load Products", the component determines the process, sends several actions in a row, intermediate states arise, and the store becomes a complicated setter. A good sign is when the component sends exactly one action per user interaction. Actions then have their source in the name, which helps in the search, and are not reused in different places.' },
    { level: 'scenario', question: 'A team wants to introduce NgRx into an application with 15 components "so that it is professional". What do you advise?', answer: 'Ask which problem is to be solved. For 15 components, services with signals and `httpResource` are usually enough and can be understood without training. NgRx means additional concepts, files and dependencies that must be updated with every Angular version. If there are patterns that recur, such as a loading state, the SignalStore is a moderate step. The classic store is worthwhile if events affect many parts or a history is needed. I would build one feature in both variants and compare code, tests and comprehensibility with the team. The architecture with stores per topic allows a later switch.' },
    { level: 'production', question: 'In a large NgRx application, every change of an input is slow. The DevTools show 40 actions per second. How do you proceed?', answer: 'Determine where the actions come from: presumably every keystroke goes into the store. Form entries belong locally in the form, and only the confirmed result is sent. Look for effects that trigger each other, and for loops. Then check the selectors: those that create new arrays with every call or work on the entire state cause updates everywhere. Divide them so that they depend only on the parts needed. Large lists in the store as an entity map instead of an array. DevTools with large states also slow things down, so measure without them. Afterwards compare the number of actions and checks per input, and set a guideline for what belongs in the store.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Own reducer', task: 'Write a reducer for a to-do list with adding, completing and undoing, plus tests.', expected: 'Every test is a simple function call.' },
    { level: 'intermediate', title: 'Comparing', task: 'Build the same loading process with a service, a SignalStore and the classic store.', expected: 'A table compares lines, files and tests.' },
    { level: 'advanced', title: 'Feature building block', task: 'Write a building block for the SignalStore that saves the state in `localStorage`.', expected: 'It works on the server too, and unreadable data do no harm.' },
  ],
  quiz: [
    { question: 'What is a reducer?', options: ['A request', 'A pure function from state and action to new state', 'A component', 'A database'], answer: 1, explanation: 'It has no side effects.' },
    { question: 'Where do requests belong in the classic store?', options: ['In the reducer', 'In the selector', 'In an effect', 'In the action'], answer: 2, explanation: 'It sends a new action with the result.' },
    { question: 'Which name fits an action?', options: ['setLoading', 'doIt', '[Products Page] Opened', 'update'], answer: 2, explanation: 'Actions describe events and their source.' },
  ],
  diagrams: [],
};
