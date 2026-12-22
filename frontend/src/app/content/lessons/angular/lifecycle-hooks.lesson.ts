import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'lifecycle-hooks',
  title: 'Lifecycle Hooks',
  level: 'beginner',
  minutes: 30,
  summary: 'The phases in the life of a component, from the constructor to its removal, and which of them you still need with signals.',

  definition: [
    'A component is created, displayed, updated and at some time removed. At these moments, Angular calls certain methods, the lifecycle hooks.',
    'Examples are `ngOnInit` after the first inputs and `ngOnDestroy` before removal.',
  ],
  why: [
    'You need the right moment: inputs are missing in the constructor, and elements of the template exist only after rendering.',
    'Anything that was started, such as a timer or a connection, has to be ended.',
  ],
  internals: [
    'Order at the beginning: constructor, `ngOnChanges` (if inputs are set), `ngOnInit`, `ngDoCheck`, `ngAfterContentInit`, `ngAfterContentChecked`, `ngAfterViewInit`, `ngAfterViewChecked`.',
    'Children are completely initialised before the `ngAfterViewInit` of their parent.',
    'With updates, `ngOnChanges`, `ngDoCheck` and the two `…Checked` hooks run again. `ngOnInit` runs only once.',
    '`afterNextRender` and `afterEveryRender` run after the whole page has been rendered, and only in the browser. They are functions and are called in an injection context.',
    '`effect` and `computed` replace `ngOnChanges`: they react to signals, also to inputs.',
    '`DestroyRef.onDestroy` registers cleanup directly where something is started. It also works in services and directives.',
    'On the server, constructor and `ngOnInit` run, but none of the functions for rendering.',
  ],
  syntax: [
    {
      title: 'Hooks and their modern counterparts',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, DestroyRef, ElementRef, OnDestroy, OnInit, afterNextRender, afterRenderEffect, effect, inject, input, viewChild } from '@angular/core';

@Component({ selector: 'app-demo', template: \`<canvas #canvas></canvas>\` })
export class Demo implements OnInit, OnDestroy {
  readonly id = input.required<number>();
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    // inject(), create signals and effects. Inputs are not yet available here

    effect(() => console.log('id is', this.id()));        // instead of ngOnChanges

    afterNextRender(() => {                               // once, DOM is ready, browser only
      this.canvas().nativeElement.getContext('2d');
    });
    afterRenderEffect(() => {                             // again whenever a signal read here changes
      this.canvas().nativeElement.width = this.id() * 10;
    });

    const timer = setInterval(() => {}, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));   // instead of ngOnDestroy
  }
  ngOnInit(): void { console.log('first id', this.id()); }      // inputs are available
  ngOnDestroy(): void { console.log('removed'); }
}`,
    },
  ],
  examples: [
    {
      title: 'Creation, change and removal',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, OnChanges, OnDestroy, OnInit, SimpleChanges, input, signal } from '@angular/core';

@Component({ selector: 'app-user', template: \`<p>{{ name() }}</p>\` })
export class User implements OnChanges, OnInit, OnDestroy {
  readonly name = input('(not yet set)');

  constructor() { console.log('constructor:', this.name()); }
  ngOnChanges(changes: SimpleChanges): void {
    const change = changes['name'];
    console.log('ngOnChanges:', change?.previousValue, '→', change?.currentValue);
  }
  ngOnInit(): void { console.log('ngOnInit:', this.name()); }
  ngOnDestroy(): void { console.log('ngOnDestroy'); }
}

@Component({
  selector: 'app-root',
  imports: [User],
  template: \`
    @if (visible()) { <app-user [name]="name()" /> }
    <button type="button" (click)="name.set('Ravi')">Rename</button>
    <button type="button" (click)="visible.set(false)">Remove</button>
  \`,
})
export class App {
  protected readonly name = signal('Asha');
  protected readonly visible = signal(true);
}`,
      output: `console: constructor: (not yet set)
console: ngOnChanges: undefined → Asha
console: ngOnInit: Asha
Asha
[Rename] [Remove]
→ click "Rename"
console: ngOnChanges: Asha → Ravi
Ravi
→ click "Remove"
console: ngOnDestroy`,
      runnable: true,
      steps: [
        'In the constructor, the input still has its initial value.',
        'From `ngOnInit` on, the value of the parent is available.',
        'A change calls only `ngOnChanges`, not `ngOnInit`.',
        'When `@if` removes the component, `ngOnDestroy` runs.',
      ],
    },
    {
      title: 'The same with signals: effect and DestroyRef',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';

function createClock(destroyRef: DestroyRef) {
  const ticks = signal(0);
  const timer = setInterval(() => ticks.update((n) => n + 1), 1000);
  destroyRef.onDestroy(() => { clearInterval(timer); console.log('timer stopped'); });
  return ticks.asReadonly();
}

@Component({ selector: 'app-room', template: \`<p>{{ title() }}</p> <p>{{ running() ? 'clock is running' : 'clock starts' }}</p>\` })
export class Room {
  readonly id = input.required<string>();
  protected readonly title = computed(() => 'Room ' + this.id());          // derived: no hook necessary
  private readonly ticks = createClock(inject(DestroyRef));
  protected readonly running = computed(() => this.ticks() > 0);

  constructor() {
    effect((onCleanup) => {
      const id = this.id();
      console.log('connect', id);
      onCleanup(() => console.log('disconnect', id));                      // before the next run and at the end
    });
  }
}

@Component({
  selector: 'app-root',
  imports: [Room],
  template: \`
    @if (open()) { <app-room [id]="id()" /> }
    <button type="button" (click)="id.set('B')">Room B</button>
    <button type="button" (click)="open.set(false)">Leave</button>
  \`,
})
export class App {
  protected readonly id = signal('A');
  protected readonly open = signal(true);
}`,
      output: `console: connect A
Room A
clock starts
[Room B] [Leave]
→ wait 1100 ms
clock is running
→ click "Room B"
console: disconnect A
console: connect B
Room B
→ click "Leave"
console: timer stopped
console: disconnect B`,
      runnable: true,
      steps: [
        '`title` is a `computed`. Formerly, one would have set a field in `ngOnChanges`.',
        'The effect reacts to the input and ends the old connection before it starts the new one.',
        '`createClock` registers its own cleanup. Those who use it cannot forget it.',
        'After "Leave", everything is ended, without `ngOnDestroy`.',
      ],
    },
    {
      title: 'The complete order with a child, and reading the DOM',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ElementRef, afterEveryRender, afterNextRender, inject, input, signal, viewChild } from '@angular/core';

const log = (text: string) => console.log(text);

@Component({ selector: 'app-child', template: \`<p>child {{ value() }}</p>\` })
export class Child {
  readonly value = input.required<number>();
  constructor() { log('child constructor'); afterNextRender(() => log('child afterNextRender')); }
  ngOnInit(): void { log('child ngOnInit'); }
  ngAfterViewInit(): void { log('child ngAfterViewInit'); }
}

@Component({
  selector: 'app-root',
  imports: [Child],
  template: \`
    <app-child [value]="value()" />
    <p #box>{{ text() }}</p>
    <button type="button" (click)="text.set('a longer text'); value.set(2)">Change</button>
  \`,
})
export class App {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  protected readonly text = signal('short');
  protected readonly value = signal(1);

  constructor() {
    log('parent constructor, children: ' + this.host.childElementCount);
    afterEveryRender({ read: () => log('rendered, length ' + this.box().nativeElement.textContent!.length) });
  }
  ngOnInit(): void { log('parent ngOnInit'); }
  ngDoCheck(): void { log('parent ngDoCheck'); }
  ngAfterViewInit(): void { log('parent ngAfterViewInit'); }
}`,
      output: `console: parent constructor, children: 0
console: child constructor
console: parent ngOnInit
console: parent ngDoCheck
console: child ngOnInit
console: child ngAfterViewInit
console: parent ngAfterViewInit
console: child afterNextRender
console: rendered, length 5
child 1
short
[Change]
→ click "Change"
console: parent ngDoCheck
console: rendered, length 13
child 2
a longer text`,
      runnable: true,
      steps: [
        'Constructors run from the outside in, and `ngAfterViewInit` from the inside out.',
        'In the constructor, the component has no content yet.',
        '`afterNextRender` and `afterEveryRender` come last, when the whole page is ready.',
        'With `{ read: … }`, you say that you only read. Angular first carries out all writing and then all reading functions, which avoids repeated layout calculations.',
        '`ngDoCheck` runs at each check of the parent and should do almost nothing.',
      ],
    },
  ],
  lineByLine: [
    { code: 'implements OnInit', note: 'Not necessary but helpful: the compiler checks the spelling.' },
    { code: 'afterNextRender(() => …)', note: 'Once, after rendering, only in the browser.' },
    { code: 'inject(DestroyRef).onDestroy(…)', note: 'Cleanup where something is started.' },
    { code: 'onCleanup(() => …)', note: 'Before each new run of the effect and when removed.' },
  ],
  realWorld: [
    'Chart and map libraries are started in `afterNextRender` and destroyed in `onDestroy`.',
    'In existing code, `ngOnInit` is the usual place for requests. Today `httpResource` or `resource` does this without a hook.',
    'Many memory leaks come from timers and subscriptions that were never ended.',
  ],
  mistakes: [
    { mistake: 'Reading required inputs in the constructor.', fix: 'This throws an error. Use `computed`, `effect` or `ngOnInit`.' },
    { mistake: 'DOM access in `ngOnInit`.', fix: 'The template has not been rendered yet. Use `afterNextRender`.' },
    { mistake: 'Changing state in `ngAfterViewInit`.', fix: 'This leads to "ExpressionChangedAfterItHasBeenChecked". Derive it or set it earlier.' },
    { mistake: '`window` or `localStorage` in the constructor with server rendering.', fix: 'Move it to `afterNextRender`.' },
    { mistake: 'Large work in `ngDoCheck`.', fix: 'It runs very often. Use signals.' },
  ],
  bestPractices: [
    'Derive with `computed`, and react with `effect` only to the outside world.',
    'Register cleanup directly next to the start.',
    'Use `afterNextRender` for the DOM.',
    'Keep constructors small.',
    'Prefer signals to `ngOnChanges`.',
  ],
  interview: [
    { level: 'beginner', question: 'What are lifecycle hooks in Angular?', answer: 'Methods that Angular calls at certain moments in the life of a component: for example `ngOnInit` once after the first inputs, `ngOnChanges` when inputs change, `ngAfterViewInit` after the template has been created, and `ngOnDestroy` before removal. You use them to start, react and clean up.' },
    { level: 'beginner', question: 'What is the difference between the constructor and ngOnInit?', answer: 'The constructor is JavaScript and runs when the object is created. Inputs are not yet set then. `ngOnInit` is called by Angular afterwards, when the inputs of the parent are available. In the constructor, you request services and set up signals and effects. Work that needs inputs belongs in `ngOnInit` or, with signals, in `computed` and `effect`.' },
    { level: 'intermediate', question: 'How do you clean up resources when a component is destroyed?', answer: 'With `inject(DestroyRef).onDestroy(() => …)` directly where something is started, or with the method `ngOnDestroy`. Effects have `onCleanup`. For observables there is `takeUntilDestroyed()`, and the `async` pipe and `toSignal` unsubscribe themselves. Event listeners in templates and `host` are removed by Angular. What must be ended yourself are timers, observers, sockets and objects of foreign libraries.' },
    { level: 'intermediate', question: 'What replaces ngOnChanges when you use signal inputs?', answer: '`computed` for values that are derived from inputs, and `effect` for consequences outside Angular, such as a connection. For state that is to start anew when an input changes but can be changed locally, use `linkedSignal`, and for loading data `resource`. `ngOnChanges` continues to work with signal inputs, but you have to look into the changes yourself, and the names are only texts.' },
    { level: 'advanced', question: 'When do you use afterNextRender instead of ngAfterViewInit?', answer: '`ngAfterViewInit` runs in the middle of rendering, when only this component and its children are ready, and also on the server. State changes there lead to errors. `afterNextRender` runs after the whole page has been rendered and only in the browser, so it is right for measuring, focus and foreign libraries. Its phases `earlyRead`, `write`, `mixedReadWrite` and `read` order the work of all components, so that layouts are not calculated several times. If it should repeat with signals, use `afterRenderEffect`.' },
    { level: 'scenario', question: 'After opening and closing a dialog 20 times, the app is slow and every event is logged 20 times. What happened?', answer: 'Something that the dialog starts is not ended when it closes, for example `document.addEventListener`, an interval or a subscription to a service that lives longer. So 20 copies are still at work. Look in the component for such starts, and register cleanup with `DestroyRef`, or use `host`, `takeUntilDestroyed` or an effect with `onCleanup`. Prove it with a heap snapshot: after closing, no instance of the dialog may remain. Add a test that destroys the component and checks that nothing reacts any more.' },
    { level: 'production', question: 'How would you integrate a third-party chart library into an Angular component correctly?', answer: 'Put it in its own component with the data as an input and events as outputs. Create the chart in `afterNextRender`, as the element then exists and it does not run on the server. Update through an `afterRenderEffect` that reads the data, instead of creating it anew. Destroy it in `onDestroy` with the function of the library. Load the library lazily with `import()` or the component with `@defer`, so that it does not burden the start. For screen readers, offer a table or a description of the data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Log everything', task: 'Write a component that logs all hooks, and predict the order for creating and changing.', expected: 'You explain each deviation from your prediction.' },
    { level: 'intermediate', title: 'Convert', task: 'Replace `ngOnChanges`, `ngOnInit` and `ngOnDestroy` of an old component by signals, effects and `DestroyRef`.', expected: 'The behaviour is the same, and the class has become shorter.' },
    { level: 'advanced', title: 'Find the leak', task: 'Build a component with three leaks, find them with the Memory panel and fix them.', expected: 'After closing, no instance remains in the snapshot.' },
  ],
  quiz: [
    { question: 'When are inputs available for the first time?', options: ['In the constructor', 'In ngOnInit', 'In ngAfterViewInit only', 'Never'], answer: 1, explanation: 'ngOnChanges runs shortly before and also has them.' },
    { question: 'Where is access to rendered elements safe?', options: ['Constructor', 'ngOnInit', 'afterNextRender', 'ngDoCheck'], answer: 2, explanation: 'It runs after rendering and only in the browser.' },
    { question: 'How often does ngOnInit run per instance?', options: ['Once', 'At every change', 'At every check', 'Twice'], answer: 0, explanation: 'Changes of inputs call ngOnChanges.' },
  ],
  diagrams: ['angular-lifecycle'],
};
