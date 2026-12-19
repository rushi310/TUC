import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'viewchild',
  title: 'ViewChild',
  level: 'intermediate',
  minutes: 25,
  summary: 'Access from the class to elements and components of your own template with viewChild() and viewChildren(), and when they are available.',

  definition: [
    '`viewChild()` searches for an element, a component or a directive in the template of the component and returns it as a signal. `viewChildren()` returns all matches as a list.',
    'The older notation is `@ViewChild` and `@ViewChildren` with a `QueryList`.',
  ],
  why: [
    'Sometimes you need the real element: for the focus, for measuring, for a canvas or a foreign library.',
    'Sometimes a method of a child is to be called.',
  ],
  internals: [
    'You search by a template variable (`"name"`) or by a class (`Child`).',
    'For a normal element, the result is an `ElementRef`, and for a component its instance. With `{ read: ElementRef }` you choose something else.',
    '`viewChild("x")` can be `undefined`, for example within `@if`. `viewChild.required` promises that it is always there, and otherwise throws an error.',
    'Results are available only after the template has been created: in `ngAfterViewInit`, `afterNextRender`, `effect` and event handlers, but not in the constructor.',
    'As the result is a signal, it changes when an element appears or disappears in `@if` or `@for`.',
    'Only the own template is searched. Content that is projected is found with `contentChild`.',
  ],
  syntax: [
    {
      title: 'The kinds of queries',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, ElementRef, ViewContainerRef, viewChild, viewChildren } from '@angular/core';

@Component({ selector: 'app-item', template: '' })
export class Item { reset(): void {} }

@Component({
  selector: 'app-demo',
  imports: [Item],
  template: \`
    <input #box />
    <app-item #first /> <app-item />
    <ng-container #slot />
  \`,
})
export class Demo {
  // Element through a template variable
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  // Component through its class (the first)
  private readonly item = viewChild(Item);                                    // Item | undefined
  // All
  private readonly items = viewChildren(Item);                                // readonly Item[]
  // The host element of a component instead of the instance
  private readonly itemElement = viewChild('first', { read: ElementRef });
  // A place at which components can be created
  private readonly slot = viewChild.required('slot', { read: ViewContainerRef });
}`,
    },
  ],
  examples: [
    {
      title: 'Setting the focus after an action',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ElementRef, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <label for="task">Task</label>
    <input id="task" #task (keydown.enter)="add()" />
    <button type="button" (click)="add()">Add</button>
    @for (t of tasks(); track $index) { <p>{{ t }}</p> }
  \`,
})
export class App {
  private readonly task = viewChild.required<ElementRef<HTMLInputElement>>('task');
  protected readonly tasks = signal<readonly string[]>([]);

  protected add(): void {
    const field = this.task().nativeElement;
    if (field.value.trim()) this.tasks.update((list) => [...list, field.value.trim()]);
    field.value = '';
    field.focus();
    console.log('focus on', document.activeElement?.id);
  }
}`,
      output: `Task [] [Add]
→ type "Read" into "Task"
Task [Read] [Add]
→ click "Add"
console: focus on task
Task [] [Add]
Read`,
      runnable: true,
      steps: [
        '`#task` gives the element a name, and `viewChild.required("task")` finds it.',
        'In an event handler, the template has long been created, so the access is safe.',
        '`.nativeElement` is the real `input` element with `value` and `focus()`.',
        'After adding, you can type on immediately.',
      ],
    },
    {
      title: 'Elements that come and go',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ElementRef, effect, signal, viewChild, viewChildren } from '@angular/core';

@Component({ selector: 'app-timer', template: \`<p>{{ seconds() }} s</p>\` })
export class Timer {
  readonly seconds = signal(0);
  add(n: number): void { this.seconds.update((s) => s + n); }
}

@Component({
  selector: 'app-root',
  imports: [Timer],
  template: \`
    @if (editing()) { <label for="name">Name</label> <input id="name" #name /> }
    @for (id of ids(); track id) { <app-timer /> }
    <button type="button" (click)="editing.update(flip)">Edit</button>
    <button type="button" (click)="ids.set([1, 2, 3])">Third timer</button>
    <button type="button" (click)="addToAll()">Add 5 s to all</button>
  \`,
})
export class App {
  protected readonly editing = signal(false);
  protected readonly ids = signal([1, 2]);
  protected readonly flip = (v: boolean) => !v;

  private readonly name = viewChild<ElementRef<HTMLInputElement>>('name');
  private readonly timers = viewChildren(Timer);

  constructor() {
    console.log('constructor: timers', this.timers().length);
    effect(() => {
      const field = this.name()?.nativeElement;
      field?.focus();
      console.log(field ? 'field is there and has the focus' : 'no field');
    });
    effect(() => console.log('timers:', this.timers().length));
  }
  protected addToAll(): void { for (const t of this.timers()) t.add(5); }
}`,
      output: `console: constructor: timers 0
console: no field
console: timers: 0
console: timers: 2
0 s
0 s
[Edit] [Third timer] [Add 5 s to all]
→ click "Edit"
console: field is there and has the focus
Name []
→ click "Edit"
console: no field
→ click "Third timer"
console: timers: 3
0 s
→ click "Add 5 s to all"
5 s
5 s
5 s`,
      runnable: true,
      steps: [
        'In the constructor, the list is still empty. Even at the first run of the effect, `@for` has not yet created anything, so it reports 0 and immediately afterwards 2.',
        'The query is a signal. The effect runs again as soon as the field appears or disappears.',
        'Since the field may be missing, the type contains `undefined`, and `?.` is necessary.',
        '`viewChildren` follows the list in the order of the template.',
        'The method of the child is called directly. For data, an input would be better.',
      ],
    },
    {
      title: 'Measuring, a canvas, and the old notation',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { AfterViewInit, Component, ElementRef, QueryList, ViewChild, ViewChildren, afterNextRender, afterRenderEffect, computed, signal, viewChild } from '@angular/core';

type Draw = (element: HTMLElement, values: readonly number[]) => void;
const drawBars: Draw = (element, values) => {          // stands for a chart library
  element.textContent = values.map((v) => '▁▂▃▄▅▆▇█'[Math.min(7, v)]).join('');
};

@Component({
  selector: 'app-chart',
  template: \`<p #target></p> <p>max {{ max() }}</p>\`,
})
export class Chart {
  readonly values = signal<readonly number[]>([1, 3, 5]);
  protected readonly max = computed(() => Math.max(...this.values()));
  private readonly target = viewChild.required<ElementRef<HTMLElement>>('target');

  constructor() {
    afterNextRender(() => console.log('target exists:', this.target().nativeElement.tagName));
    afterRenderEffect({ write: () => drawBars(this.target().nativeElement, this.values()) });
  }
}

@Component({ selector: 'app-legacy', template: \`<p #line>a</p> <p #line>b</p>\` })
export class Legacy implements AfterViewInit {
  @ViewChild('line') first?: ElementRef<HTMLElement>;
  @ViewChildren('line') lines!: QueryList<ElementRef<HTMLElement>>;
  ngAfterViewInit(): void {
    console.log('old:', this.first?.nativeElement.textContent, 'and', this.lines.length, 'lines');
  }
}

@Component({
  selector: 'app-root',
  imports: [Chart, Legacy],
  template: \`
    <app-chart #chart /> <app-legacy />
    <button type="button" (click)="chart.values.set([7, 2, 6, 4])">New values</button>
  \`,
})
export class App {}`,
      output: `console: old: a and 2 lines
console: target exists: P
▂▄▆
max 5
a
b
[New values]
→ click "New values"
█▃▇▅
max 7`,
      runnable: true,
      steps: [
        'A foreign library needs the real element. The component hides this detail from the rest of the application.',
        '`afterRenderEffect` runs after rendering and again when `values` changes. `write` says that it writes to the DOM.',
        'It does not run on the server, where there is no layout.',
        'In the old notation, the results are normal fields, available from `ngAfterViewInit` on. For changes, you subscribe to `lines.changes`.',
        'Within `<p #target>` Angular displays nothing itself, so nobody disturbs the library.',
      ],
    },
  ],
  lineByLine: [
    { code: "viewChild.required<ElementRef<HTMLInputElement>>('box')", note: 'The type says which element it is.' },
    { code: 'viewChildren(Timer)', note: 'All timers of the own template.' },
    { code: '{ read: ElementRef }', note: 'The element instead of the component.' },
    { code: 'this.name()?.nativeElement', note: 'Absent as long as `@if` is false.' },
  ],
  realWorld: [
    'Setting the focus on the first incorrect field of a form after submitting.',
    'Maps, charts and editors that expect a DOM element.',
    'Opening a native `<dialog>` with `showModal()`.',
  ],
  mistakes: [
    { mistake: 'Reading the query in the constructor or in `ngOnInit`.', fix: 'Use `effect`, `afterNextRender` or an event handler.' },
    { mistake: '`viewChild.required` for something in `@if`.', fix: 'Use `viewChild` and handle `undefined`.' },
    { mistake: 'Changing classes and texts through `nativeElement`.', fix: 'Use bindings. Angular otherwise knows nothing about it.' },
    { mistake: 'Searching projected content with `viewChild`.', fix: 'Use `contentChild`.' },
    { mistake: 'Passing data to the child through the instance.', fix: 'Use inputs.' },
  ],
  bestPractices: [
    'Check first whether a binding or a template variable is enough.',
    'Keep queries `private`.',
    'Encapsulate foreign libraries in one component.',
    'Use `afterRenderEffect` for work on the DOM that depends on signals.',
    'Never insert untrusted HTML through `nativeElement.innerHTML`, as this bypasses the protection.',
  ],
  interview: [
    { level: 'beginner', question: 'What is viewChild used for?', answer: 'To access an element, component or directive of your own template from the class, for example to set the focus or to call a method. You search by a template variable or a class: `viewChild("box")` or `viewChild(Child)`. The result is a signal. For normal elements, you reach the DOM element with `.nativeElement`.' },
    { level: 'beginner', question: 'When is the result of a viewChild query available?', answer: 'After the template has been created for the first time, so in `ngAfterViewInit`, in `afterNextRender`, in effects and in event handlers. In the constructor and in `ngOnInit`, `viewChild()` returns `undefined`, and `viewChild.required()` throws an error. Elements in `@if` are available only while the condition is true.' },
    { level: 'intermediate', question: 'What is the difference between @ViewChild and viewChild()?', answer: 'The decorator fills a normal field, and you need `ngAfterViewInit` or a setter to know when. The function returns a signal, so `computed` and effects react if the result changes. `viewChild.required` gives a type without `undefined`. `viewChildren()` returns a normal read-only array instead of a `QueryList`. The option `static` no longer exists, since it is unnecessary with signals.' },
    { level: 'intermediate', question: 'What does the read option of a query do?', answer: 'It determines what is returned for the found node. For a component, the standard is its instance, and with `{ read: ElementRef }` you receive its host element. With `{ read: ViewContainerRef }`, you get the place at which components can be created dynamically. You can also read a directive or a service that is provided at the same element.' },
    { level: 'advanced', question: 'Why is direct DOM manipulation through ElementRef discouraged, and when is it justified?', answer: 'Angular does not know about such changes. A later binding may overwrite them, hydration can fail due to differences, and on the server many functions are missing. With `innerHTML`, you also bypass the cleaning and open the way to XSS. It is justified for what has no binding: focus, selection, scrolling, measuring, canvas, media and foreign libraries. Then do it after rendering with `afterNextRender` or `afterRenderEffect`, separate reading and writing, and encapsulate it in a small directive or component.' },
    { level: 'scenario', question: 'ExpressionChangedAfterItHasBeenChecked appears after measuring an element in ngAfterViewInit. What do you do?', answer: 'The template has already been checked when you measure and then change state that it displays. Better: measure in `afterNextRender` or in the phase `read` of `afterRenderEffect`, and write the result into a signal. This starts a new update instead of changing the current one. Check whether measuring is necessary at all: often CSS such as flex, `aspect-ratio` or container queries solves it. For sizes that change later, use a `ResizeObserver` with cleanup. Do not use `setTimeout`, which only hides the error.' },
    { level: 'production', question: 'How do you integrate a rich text editor library that needs a DOM node and manages its own state?', answer: 'In a component of its own with an empty element that Angular does not touch. Create it in `afterNextRender`, loaded with `import()`, so that it burdens neither the start nor the server. Value in and out through `model()` or the interface for forms. When writing from outside, compare first, so that the cursor does not jump. Destroy it with `DestroyRef`. Clean the HTML it supplies on the server before storing, and when displaying it use `[innerHTML]`, which Angular sanitises. Test keyboard operation and labels, as these often are missing in such libraries.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Dialog', task: 'Open and close a native `<dialog>` with `viewChild`.', expected: 'After closing, the focus is on the button again.' },
    { level: 'intermediate', title: 'First error', task: 'Set the focus on the first incorrect field when submitting a form.', expected: 'It also works if fields are displayed with `@if`.' },
    { level: 'advanced', title: 'Adapt to width', task: 'Measure the width of an element with `ResizeObserver`, and display fewer columns if it is narrow.', expected: 'You then compare the solution with a container query in CSS.' },
  ],
  quiz: [
    { question: 'What does viewChild("box") return for a normal input element?', options: ['The text', 'An ElementRef in a signal', 'The component', 'A promise'], answer: 1, explanation: 'You reach the element with .nativeElement.' },
    { question: 'Where must you not read a required query?', options: ['In an event handler', 'In an effect', 'In the constructor', 'In afterNextRender'], answer: 2, explanation: 'The template does not exist yet.' },
    { question: 'What finds all components of a class in the template?', options: ['viewChild', 'viewChildren', 'contentChild', 'querySelector'], answer: 1, explanation: 'It returns a signal with a list.' },
  ],
  diagrams: [],
};
