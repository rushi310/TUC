import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'signals-in-production-applications',
  title: 'Signals in Production Applications',
  level: 'intermediate',
  minutes: 30,
  summary: 'What matters when signals are used in a large application: structure of state, no chains of effects, finding errors, and measuring performance.',

  definition: [
    'This lesson is about rules and habits that keep applications with signals understandable and fast over years.',
    'The main idea: little real state, much derived, and effects only at the edge.',
  ],
  why: [
    'Signals are easy to begin with. Without rules, however, a network arises in which nobody knows why something changes.',
    'Errors in production must be found without access to the computer of the user.',
  ],
  internals: [
    'Picture a graph: at the beginning are sources (`signal`, inputs, resources), in the middle `computed`, at the end templates and effects. Arrows point in one direction only.',
    'An effect that sets a signal creates an arrow back. Several of these form a chain whose order is difficult to see.',
    'In a template, only the component whose signals have changed is checked again.',
    'The Angular DevTools show components, their signals and the graph of dependencies. `debugName` makes it readable.',
    'Memory: a `computed` holds its last value as long as it is reachable. Effects end with their owner.',
    'Signals work on the server as usual. But do not create them outside a service or a component: global state on the server is shared by all users.',
  ],
  syntax: [
    {
      title: 'A structure that has proved itself',
      level: 'beginner',
      language: 'typescript',
      code: `import { Injectable, computed, inject, linkedSignal, resource, signal, InjectionToken } from '@angular/core';

interface Order { readonly id: number; readonly status: 'open' | 'paid'; readonly total: number; }
const ORDER_API = new InjectionToken<{ list(status: string, signal: AbortSignal): Promise<Order[]> }>('ORDER_API');

@Injectable()                                                       // provided at the route of the feature
export class OrderPageState {
  private readonly api = inject(ORDER_API);

  // 1. Sources: what the user decides
  readonly status = signal<'open' | 'paid'>('open', { debugName: 'orderStatus' });

  // 2. Data from the server depends on them
  private readonly orders = resource({
    params: () => ({ status: this.status() }),
    loader: ({ params, abortSignal }) => this.api.list(params.status, abortSignal),
  });
  readonly loading = this.orders.isLoading;
  readonly error = this.orders.error;

  // 3. Derived: no copy, no effect
  readonly rows = computed(() => (this.orders.hasValue() ? this.orders.value() : []));
  readonly sum = computed(() => this.rows().reduce((s, o) => s + o.total, 0));

  // 4. State with a default from the data
  readonly selected = linkedSignal(() => this.rows().at(0)?.id);

  // 5. Actions
  refresh(): void { this.orders.reload(); }
}`,
    },
  ],
  examples: [
    {
      title: 'Replacing a chain of effects',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, effect, signal } from '@angular/core';

let updates = 0;

@Component({ selector: 'app-chain', template: \`<p>chain: {{ total() }} {{ label() }}</p>\` })
export class Chain {
  readonly price = signal(100);
  private readonly tax = signal(0);
  readonly total = signal(0);
  protected readonly label = signal('');
  constructor() {
    effect(() => { updates++; this.tax.set(this.price() * 0.2); });
    effect(() => { updates++; this.total.set(this.price() + this.tax()); });
    effect(() => { updates++; this.label.set(this.total() > 200 ? 'expensive' : 'cheap'); });
  }
}

@Component({ selector: 'app-derived', template: \`<p>derived: {{ total() }} {{ label() }}</p>\` })
export class Derived {
  readonly price = signal(100);
  private readonly tax = computed(() => this.price() * 0.2);
  readonly total = computed(() => this.price() + this.tax());
  protected readonly label = computed(() => (this.total() > 200 ? 'expensive' : 'cheap'));
}

@Component({
  selector: 'app-root',
  imports: [Chain, Derived],
  template: \`<app-chain #c /> <app-derived #d /> <button type="button" (click)="change(c, d)">Price 300</button>\`,
})
export class App {
  protected change(c: Chain, d: Derived): void {
    updates = 0;
    c.price.set(300); d.price.set(300);
    console.log('immediately: chain', c.total(), '| derived', d.total());
    setTimeout(() => console.log('effects executed:', updates));
  }
}`,
      output: `chain: 120 cheap
derived: 120 cheap
[Price 300]
→ click "Price 300"
console: immediately: chain 120 | derived 360
console: effects executed: 3
chain: 360 expensive
derived: 360 expensive`,
      runnable: true,
      steps: [
        'Both show the same in the end.',
        'Directly after the change, however, the chain still has the old total. Whoever saves now saves something wrong.',
        'The derived version needs no effects and is right at once.',
        'The chain also must be read in full to know where `label` comes from.',
      ],
    },
    {
      title: 'Making changes traceable',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, InjectionToken, Service, computed, inject, isDevMode, signal } from '@angular/core';

interface LogEntry { readonly action: string; readonly time: string; }

@Service()
export class ActionLog {
  private readonly entries = signal<readonly LogEntry[]>([]);
  readonly recent = this.entries.asReadonly();
  record(action: string): void {
    this.entries.update((e) => [...e, { action, time: new Date().toISOString() }].slice(-20));   // limited
  }
}

// A named signal whose changes can be logged
export const TRACE = new InjectionToken<(name: string, before: unknown, after: unknown) => void>('TRACE', {
  factory: () => {
    const log = inject(ActionLog);
    return (name, before, after) => {
      log.record(name);                                                    // only the name: no personal data
      if (isDevMode()) console.log(name + ':', JSON.stringify(before), '→', JSON.stringify(after));
    };
  },
});

@Service()
export class SettingsStore {
  private readonly trace = inject(TRACE);
  private readonly state = signal({ theme: 'light', size: 14 }, { debugName: 'settings' });
  readonly theme = computed(() => this.state().theme);
  readonly size = computed(() => this.state().size);

  toggleTheme(): void { this.apply('settings/toggleTheme', (s) => ({ ...s, theme: s.theme === 'light' ? 'dark' : 'light' })); }
  enlarge(): void { this.apply('settings/enlarge', (s) => ({ ...s, size: Math.min(s.size + 2, 18) })); }

  private apply(name: string, change: (s: { theme: string; size: number }) => { theme: string; size: number }): void {
    const before = this.state();
    this.state.update(change);
    this.trace(name, before, this.state());
  }
}

@Component({
  selector: 'app-root',
  template: \`
    <p>{{ store.theme() }} {{ store.size() }}</p>
    <button type="button" (click)="store.toggleTheme()">Theme</button> <button type="button" (click)="store.enlarge()">Larger</button>
    <button type="button" (click)="report()">Report an error</button>
  \`,
})
export class App {
  protected readonly store = inject(SettingsStore);
  private readonly log = inject(ActionLog);
  protected report(): void { console.log('sent with the report:', this.log.recent().map((e) => e.action).join(' > ')); }
}`,
      output: `light 14
[Theme] [Larger] [Report an error]
→ click "Theme"
console: settings/toggleTheme: {"theme":"light","size":14} → {"theme":"dark","size":14}
dark 14
→ click "Larger"
console: settings/enlarge: {"theme":"dark","size":14} → {"theme":"dark","size":16}
dark 16
→ click "Report an error"
console: sent with the report: settings/toggleTheme > settings/enlarge`,
      runnable: true,
      steps: [
        'All changes go through one private method with a name.',
        'In development mode you see before and after in the console.',
        'In production, the last 20 names are kept and sent along with an error report. So you know what happened before.',
        'The contents are deliberately not stored, as they may contain personal data.',
      ],
    },
    {
      title: 'Measuring which components are updated',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Signal, computed, input, signal } from '@angular/core';

const checks = new Map<string, number>();
const count = (name: string) => { checks.set(name, (checks.get(name) ?? 0) + 1); return ''; };

interface Price { readonly symbol: string; readonly value: number; }

@Component({ selector: 'app-cell', template: \`{{ price().symbol }}={{ price().value }}{{ mark() }} \` })
export class Cell {
  readonly price = input.required<Price>();
  protected mark(): string { return count('cell'); }
}

@Component({ selector: 'app-total', template: \`<p>rounded total {{ total() }}{{ mark() }}</p>\` })
export class Total {
  readonly prices = input.required<readonly Price[]>();
  protected readonly total: Signal<number> = computed(() => Math.round(this.prices().reduce((s, p) => s + p.value, 0) / 100) * 100);
  protected mark(): string { return count('total'); }
}

@Component({ selector: 'app-legend', template: \`<p>Prices in ₹{{ mark() }}</p>\` })
export class Legend { protected mark(): string { return count('legend'); } }

@Component({
  selector: 'app-root',
  imports: [Cell, Total, Legend],
  template: \`
    <p>@for (p of prices(); track p.symbol) { <app-cell [price]="p" /> }</p>
    <app-total [prices]="prices()" /> <app-legend />
    <button type="button" (click)="change(2)">One price</button>
    <button type="button" (click)="copyAll()">Copy all</button>
    <button type="button" (click)="report()">Report</button>
  \`,
})
export class App {
  protected readonly prices = signal<readonly Price[]>([
    { symbol: 'A', value: 100 }, { symbol: 'B', value: 200 }, { symbol: 'C', value: 300 },
  ]);
  protected change(index: number): void {
    this.prices.update((list) => list.with(index, { ...list[index], value: list[index].value + 1 }));
  }
  protected copyAll(): void { this.prices.update((list) => list.map((p) => ({ ...p }))); }
  protected report(): void {
    console.log([...checks].map(([name, n]) => name + ' ' + n).join(', ') || 'nothing');
    checks.clear();
  }
}`,
      output: `A=100 B=200 C=300
rounded total 600
Prices in ₹
[One price] [Copy all] [Report]
→ click "Report"
console: cell 3, total 1, legend 1
→ click "One price"
A=100 B=200 C=301
→ click "Report"
console: cell 1, total 1
→ click "Copy all"
(no change)
→ click "Report"
console: cell 3, total 1`,
      runnable: true,
      steps: [
        'At the start, everything is checked once.',
        'With one changed price, only its cell and the total are checked. The other cells have the same object, and the legend has no input.',
        '"Copy all" creates new objects with the same content. So all cells are checked, although nothing is different. This is what often happens when reloading from the server.',
        'In a real project, you measure with the profiler of the Angular DevTools and the Performance panel, not with counters.',
      ],
    },
  ],
  lineByLine: [
    { code: "{ debugName: 'orderStatus' }", note: 'Name in the DevTools.' },
    { code: 'list.with(index, …)', note: 'A copy with one changed place. The other objects stay the same.' },
    { code: '.slice(-20)', note: 'A log must not grow without limit.' },
    { code: '@Injectable()', note: 'Without `root`: provided at the route, and destroyed with it.' },
  ],
  realWorld: [
    'YouTube uses the signal library of Angular in its web application for televisions, and has reported shorter reaction times to inputs since then.',
    'The DevTools of Angular can display the graph of a component since version 20.',
    'Error services such as Sentry store "breadcrumbs", which are exactly such names of actions.',
  ],
  mistakes: [
    { mistake: 'Signals at the top level of a file as a global store.', fix: 'On the server, all users would share them, and in tests all tests. Use a service.' },
    { mistake: 'Optimising without measuring.', fix: 'Profile first. Usually the cost lies in the DOM or in a request.' },
    { mistake: 'New objects for unchanged data after each loading.', fix: 'Compare by id and version, or track with `@for` and accept it if it is quick enough.' },
    { mistake: 'Complete state in error reports.', fix: 'Only names of actions and technical data.' },
    { mistake: 'One giant store because "signals are fast".', fix: 'Structure is about people, not about speed.' },
  ],
  bestPractices: [
    'Draw the graph: sources, derived, edge.',
    'At most a few effects per feature, each with a reason.',
    'Changes only through named actions.',
    'State in the URL if it describes a place.',
    'Budgets and measurements in CI, so that slowness is noticed early.',
  ],
  interview: [
    { level: 'beginner', question: 'What is meant by "store little, derive much"?', answer: 'Only what cannot be calculated from anything else is kept in writable signals, for example the list and the search text. Filtered list, number and total are `computed`. So there is no second truth that must be updated. Errors such as "total does not fit the list" become impossible.' },
    { level: 'beginner', question: 'What can you see about signals in Angular DevTools?', answer: 'In the component tree you see the components with their inputs and signals and current values. The signal graph shows which signals depend on which others. The profiler records which components were checked in an update and how long it took. Names are taken from the fields or `debugName`. They work in development mode.' },
    { level: 'intermediate', question: 'What is an effect chain, and why is it a problem?', answer: 'An effect sets a signal, to which a second effect reacts, which sets a further one. Between the steps, the state is contradictory, additional updates run, and the order can be recognised only by reading all effects. In the worst case, an endless loop arises. The solution is to derive values with `computed` or `linkedSignal`, or to do all changes in one method.' },
    { level: 'intermediate', question: 'Why are module-level signals dangerous with server-side rendering?', answer: 'The server handles many users in one process, and a file is loaded only once. A signal at the top level is thus shared by all requests, so data of one user could appear for another. In services, each request has its own instance, because an own application is created for it. Tests would also influence each other. So state belongs in services or components.' },
    { level: 'advanced', question: 'How do you keep reference stability when the server returns a full list on every poll?', answer: 'Compare the new list with the old by id and version or `updatedAt`, and reuse the old object if nothing has changed. If all are the same, keep the old array too, and the signal triggers nothing. This can be done in `computation` of a `linkedSignal` with `previous`, or with `equal` in the resource. So only rows with real changes are checked. It is worth it for long lists and frequent polling. Better still is to transfer only changes, through server-sent events or with `ETag` and 304.' },
    { level: 'scenario', question: 'In production a page freezes for seconds after selecting a filter. How do you investigate a signal-based app?', answer: 'Reproduce it with similar amounts of data, and record in the Performance panel with the Angular track. Distinguish: calculation in `computed`, creation of the DOM, layout, or a blocked request. The profiler of the DevTools shows which components were checked and how often. Look for an endless loop through effects, for `track` with changing keys, and for methods in templates. Typical corrections: display fewer rows (pages, virtual scrolling), divide calculation steps, move work into a worker. Then measure again, and secure with a budget or a test with a large data set.' },
    { level: 'production', question: 'What guidelines would you write down for a team adopting signals in a large existing app?', answer: 'New components use `input`, `output` and signals. Local state as a `protected readonly` signal, shared in stores with private writable signals. Derive with `computed`, start anew with `linkedSignal`, load with `resource`, and `effect` only for systems outside, with a comment. RxJS for time and sequences, converted at the edge. No global signals outside services. Immutable types. Existing code is converted when it is touched anyway, with schematics. Each rule has an example, and lint rules check what can be checked. After three months, the rules are reviewed with real cases.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Draw the graph', task: 'Draw the signals of an existing component as a graph with sources, derived values and edge.', expected: 'You mark arrows that go backwards.' },
    { level: 'intermediate', title: 'Remove effects', task: 'Reduce a component with five effects to at most one.', expected: 'The tests are unchanged and pass.' },
    { level: 'advanced', title: 'Profile', task: 'Examine a table with 2,000 rows that is renewed every second, and improve it.', expected: 'A short report with measurements before and after, and the cause.' },
  ],
  quiz: [
    { question: 'What belongs in a writable signal?', options: ['Everything', 'Only what cannot be derived', 'Totals', 'Filtered lists'], answer: 1, explanation: 'The rest is computed and cannot become wrong.' },
    { question: 'Why no signals at the top level of a file?', options: ['It is not allowed', 'On the server all users would share them', 'They are slow', 'They cannot be read'], answer: 1, explanation: 'Services have one instance per request there.' },
    { question: 'What should an error report contain?', options: ['The complete state', 'Names of the last actions', 'Passwords', 'Nothing'], answer: 1, explanation: 'So the sequence is visible without personal data.' },
  ],
  diagrams: ['angular-signals'],
};
