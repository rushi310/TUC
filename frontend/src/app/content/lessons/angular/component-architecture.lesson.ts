import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'component-architecture',
  title: 'Component Architecture',
  level: 'intermediate',
  minutes: 30,
  summary: 'How to divide a page into components: those that know about data, those that only display, and how to design an interface that others like to use.',

  definition: [
    'Component architecture is the decision about which components exist, what each is responsible for, and how they talk to each other.',
    'A common division: container components (smart) obtain data and make decisions, and presentational components only receive inputs and report events.',
  ],
  why: [
    'A component with 800 lines that loads, filters, displays and saves can hardly be tested or reused.',
    'With clear responsibilities, you know where a change belongs.',
  ],
  internals: [
    'A container injects services, knows the route and passes data on. There is often one per page.',
    'A presentational component has no services for data. The same inputs always give the same display.',
    'Data flows down through inputs and events flow up through outputs. So there is one place where state is changed.',
    'The interface of a component consists of inputs, outputs, slots (`<ng-content>`), public methods and CSS variables. Everything else is private.',
    'With signals, the boundary costs little: only the component whose input has changed is checked again.',
    'The division is a guideline. A small page with one component is not wrong.',
  ],
  syntax: [
    {
      title: 'Container and presentation',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Service, computed, inject, input, output, signal } from '@angular/core';

export interface Course { readonly id: number; readonly title: string; }

@Service()
export class CourseStore {
  private readonly list = signal<readonly Course[]>([]);
  readonly courses = this.list.asReadonly();
  remove(id: number): void { this.list.update((l) => l.filter((c) => c.id !== id)); }
}

// Presentational: knows no service
@Component({
  selector: 'app-course-list',
  template: \`
    @for (c of courses(); track c.id) {
      <p>{{ c.title }} <button type="button" (click)="removed.emit(c.id)">Remove</button></p>
    }
  \`,
})
export class CourseList {
  readonly courses = input.required<readonly Course[]>();
  readonly removed = output<number>();
}

// Container: connects the service with the display
@Component({
  selector: 'app-course-page',
  imports: [CourseList],
  template: \`
    <h1>Courses ({{ count() }})</h1>
    <app-course-list [courses]="store.courses()" (removed)="store.remove($event)" />
  \`,
})
export class CoursePage {
  protected readonly store = inject(CourseStore);
  protected readonly count = computed(() => this.store.courses().length);
}`,
    },
  ],
  examples: [
    {
      title: 'Splitting a page into two parts',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-search-box',
  template: \`
    <label for="q">Search</label>
    <input id="q" [value]="term()" (input)="termChange.emit(q.value)" #q />
  \`,
})
export class SearchBox {
  readonly term = input('');
  readonly termChange = output<string>();
}

@Component({
  selector: 'app-result-list',
  template: \`
    @for (name of names(); track name) { <p>{{ name }}</p> }
    @empty { <p>Nothing found</p> }
  \`,
})
export class ResultList { readonly names = input.required<readonly string[]>(); }

@Component({
  selector: 'app-root',
  imports: [SearchBox, ResultList],
  template: \`
    <app-search-box [term]="term()" (termChange)="term.set($event)" />
    <app-result-list [names]="hits()" />
  \`,
})
export class App {
  private readonly all = ['Angular', 'Java', 'JavaScript'];
  protected readonly term = signal('');
  protected readonly hits = computed(() => this.all.filter((n) => n.toLowerCase().includes(this.term().toLowerCase())));
}`,
      output: `Search []
Angular
Java
JavaScript
→ type "java" into "Search"
Search [java]
→ type "php" into "Search"
Search [php]
Nothing found`,
      runnable: true,
      steps: [
        'The search box knows nothing about courses. It displays a text and reports changes.',
        'The list knows nothing about searching. It displays what it gets.',
        'Only `App` connects both and holds the state.',
        'Search box and list can be used on every other page.',
      ],
    },
    {
      title: 'Container with loading, error and data',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, InjectionToken, inject, input, output, resource } from '@angular/core';

interface Order { readonly id: number; readonly customer: string; readonly total: number; }
interface OrderSource { load(): Promise<readonly Order[]>; }
export const ORDERS = new InjectionToken<OrderSource>('ORDERS');

// One component for all lists: it knows the states but not the content
@Component({
  selector: 'app-load-state',
  template: \`
    @if (loading()) { <p role="status">Loading…</p> }
    @else if (error()) { <p role="alert">{{ error() }}</p> <button type="button" (click)="retry.emit()">Try again</button> }
    @else { <ng-content /> }
  \`,
})
export class LoadState {
  readonly loading = input(false);
  readonly error = input<string>();
  readonly retry = output<void>();
}

@Component({ selector: 'app-order-row', template: \`<p>#{{ order().id }} {{ order().customer }}: {{ order().total }} €</p>\` })
export class OrderRow { readonly order = input.required<Order>(); }

@Component({
  selector: 'app-root',
  imports: [LoadState, OrderRow],
  template: \`
    <h1>Orders</h1>
    <app-load-state [loading]="orders.isLoading()" [error]="orders.error()?.message" (retry)="orders.reload()">
      @if (orders.hasValue()) {
        @for (o of orders.value(); track o.id) { <app-order-row [order]="o" /> } @empty { <p>No orders yet</p> }
      }
    </app-load-state>
  \`,
})
export class App {
  private readonly source = inject(ORDERS);
  protected readonly orders = resource({ loader: () => this.source.load() });
}

let attempt = 0;
export const appConfig: ApplicationConfig = {
  providers: [{
    provide: ORDERS,
    useValue: {
      load: async () => {
        if (++attempt === 1) throw new Error('Server not reachable');
        return [{ id: 7, customer: 'Asha', total: 120 }, { id: 8, customer: 'Ravi', total: 45 }];
      },
    } satisfies OrderSource,
  }],
};`,
      output: `Orders
Server not reachable
[Try again]
→ click "Try again"
#7 Asha: 120 €
#8 Ravi: 45 €`,
      runnable: true,
      steps: [
        '`App` is the container: it loads and decides what happens when trying again.',
        '`LoadState` displays the three states in the same way for the whole application. The content comes through `<ng-content>`.',
        '`OrderRow` gets a finished order and displays it.',
        'The source is behind a token. In the test and in this example, it is replaced, and no component has to be changed.',
        '`hasValue()` protects `value()`, which throws an error in the error state.',
      ],
    },
    {
      title: 'Designing the interface of a component',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, booleanAttribute, computed, input, model, signal } from '@angular/core';

/* Bad: each new wish is a further boolean, and many combinations are senseless
   <app-alert [isError]="true" [isWarning]="true" [showIcon]="true" [hideClose]="false" text="…" /> */

type AlertTone = 'info' | 'warning' | 'error';

@Component({
  selector: 'app-alert',
  host: { '[attr.role]': 'role()', '[attr.data-tone]': 'tone()', '[hidden]': '!open()' },
  template: \`
    <strong>{{ symbol() }}</strong> <ng-content />
    @if (dismissible()) { <button type="button" [attr.aria-label]="'Close message'" (click)="open.set(false)">×</button> }
  \`,
})
export class Alert {
  readonly tone = input<AlertTone>('info');          // one value instead of three booleans
  readonly dismissible = input(false, { transform: booleanAttribute });
  readonly open = model(true);                       // controllable from outside, but not compulsory

  private static readonly SYMBOLS: Record<AlertTone, string> = { info: 'i', warning: '!', error: '✗' };
  protected readonly symbol = computed(() => Alert.SYMBOLS[this.tone()]);
  protected readonly role = computed(() => (this.tone() === 'error' ? 'alert' : 'status'));
}

@Component({
  selector: 'app-root',
  imports: [Alert],
  template: \`
    <app-alert>Saved</app-alert>
    <app-alert tone="error" dismissible [(open)]="errorOpen">Payment <em>refused</em></app-alert>
    <p>error open: {{ errorOpen() }}</p>
  \`,
})
export class App { protected readonly errorOpen = signal(true); }`,
      output: `iSaved✗Payment refused [×]
error open: true
→ click "Close message"
iSaved
error open: false`,
      runnable: true,
      steps: [
        'One input with fixed values excludes senseless combinations.',
        'Sensible defaults: the simplest use needs no input at all.',
        'The content is a slot and not a text input. So emphasis and links are possible.',
        '`model` permits both uses: with a binding or completely without.',
        'Accessibility is part of the component: the role results from the tone, and the button has a name.',
      ],
    },
  ],
  lineByLine: [
    { code: 'readonly courses = input.required<readonly Course[]>()', note: 'Data comes in. `readonly` prevents changes to the list.' },
    { code: 'readonly removed = output<number>()', note: 'Reports what happened and does not decide what follows.' },
    { code: '(removed)="store.remove($event)"', note: 'The container connects the event with the service.' },
    { code: "input<AlertTone>('info')", note: 'A limited choice with a default.' },
  ],
  realWorld: [
    'Design systems consist only of presentational components. The business logic remains in the applications.',
    'Tools such as Storybook display presentational components in all states, without a server.',
    'Teams often arrange folders by subject: `orders/order-page.ts` (container) and `orders/ui/order-row.ts`.',
  ],
  mistakes: [
    { mistake: 'Passing inputs through five levels that do not need them.', fix: 'Use projection, so that the parent creates the deep component directly, or a service for this area.' },
    { mistake: 'Every little part becomes a component.', fix: 'Split by responsibility, reuse or size, not by principle.' },
    { mistake: 'A button component that saves orders itself.', fix: 'It reports the click. The page saves.' },
    { mistake: 'Passing on a whole object, although only the name is needed.', fix: 'Small inputs make components more widely usable.' },
    { mistake: 'Changing an object received as an input.', fix: 'Report the wish through an output.' },
  ],
  bestPractices: [
    'One sentence without "and" should describe the component.',
    'Prefer one input with a union to several booleans.',
    'Name outputs after what has happened: `removed`, not `onClickRemoveButton`.',
    'Begin with one component, and split when it becomes unclear.',
    'State belongs in the lowest common parent of those who need it.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between smart and presentational components?', answer: 'Smart components, also called containers, obtain data from services, know the route and decide what happens on events. Presentational ones receive everything through inputs, report events through outputs and know no services for data. So they are easy to test and can be reused. A page typically consists of one container and several presentational components.' },
    { level: 'beginner', question: 'When should you split a component into smaller ones?', answer: 'If it has several tasks, if a part is needed elsewhere, if a part has its own state, or if it has become hard to read. The number of lines is only a hint. A sign is that you need "and" to describe it. Too many tiny components are also a disadvantage, since you then have to jump through many files.' },
    { level: 'intermediate', question: 'What makes a good component API?', answer: 'Few inputs with clear names and sensible defaults, so that the simplest case is short. Impossible combinations are excluded by types, for example a union instead of several booleans. Outputs say what has happened. Content is passed in as a slot and not as text. Accessibility is built in. Inner details such as CSS classes are not part of it, since users would otherwise depend on them and every change would break something.' },
    { level: 'intermediate', question: 'What is prop drilling, and how do you avoid it in Angular?', answer: 'Passing inputs through components that do not need them themselves. A change then affects many files. Solutions: content projection, where the upper component creates the inner one directly and passes it in; a service provided at the component that all in this area can inject; or a different division. Two levels are not a problem yet, and explicit inputs are easier to follow than hidden dependencies.' },
    { level: 'advanced', question: 'Do signals make the smart and presentational distinction obsolete?', answer: 'No, but they shift the reasons. Formerly, the division also served performance, as OnPush components needed new references. With signals, every component knows exactly what it reads. Still important are testability, reuse and a clear place for decisions. The strict rule "only the page may inject" is less useful today: a component for a complete feature, such as a comment area, may have its own resource. What matters is that general building blocks stay free of business knowledge.' },
    { level: 'scenario', question: 'You inherit a 1,200-line component for an order page. How do you refactor it without breaking it?', answer: 'First record the behaviour with tests through the interface, such as Playwright or Testing Library. Then take small steps: move calculations into pure functions, and data access into a service. Then cut out presentational parts, for example the row and the total, with inputs and outputs, each in its own commit. State remains in the page at first. Finally, replace fields by signals and `computed`. Publish between the steps, and do not add functions at the same time. What is rarely changed may stay as it is.' },
    { level: 'production', question: 'How do you manage shared UI components used by several teams?', answer: 'As a library with a small public interface in `public-api.ts`, with versions according to semver and a changelog. Breaking changes are announced, with a transition period and ideally a schematic. Each component has documentation with examples of all states, tests and an axe check. New wishes are first built in the application and only taken over if a second team needs them. One group is responsible, but contributions from others are welcome. Measure which components are actually used, and remove old ones.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Draw', task: 'Divide the page of a shop into components on paper. Mark containers and presentational ones.', expected: 'For each component, inputs and outputs are listed.' },
    { level: 'intermediate', title: 'Split', task: 'Divide a component that loads, filters and displays into one container and two presentational ones.', expected: 'The presentational ones are tested without a service.' },
    { level: 'advanced', title: 'Redesign an interface', task: 'Take a component with more than eight inputs and design a better interface.', expected: 'Senseless combinations are compile errors, and the simplest use is one line.' },
  ],
  quiz: [
    { question: 'What does a presentational component not do?', options: ['Display data', 'Load data from a service', 'Report events', 'Have inputs'], answer: 1, explanation: 'The container loads and passes the data in.' },
    { question: 'Which name suits an output best?', options: ['onClick', 'removed', 'doRemove', 'removeFn'], answer: 1, explanation: 'It says what has happened, not what should be done.' },
    { question: 'Three booleans isInfo, isWarning, isError: what is better?', options: ['Three outputs', 'One input with a union type', 'A service', 'Three components'], answer: 1, explanation: 'Contradictory combinations are then impossible.' },
  ],
  diagrams: ['angular-signals'],
};
