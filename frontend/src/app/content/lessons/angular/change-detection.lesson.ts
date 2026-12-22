import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'change-detection',
  title: 'Change Detection',
  level: 'advanced',
  minutes: 25,
  summary: 'How Angular finds out what must be updated in the page: marking, scheduling, the walk through the views, and what signals change about it.',

  definition: [
    'Change detection is the process with which Angular compares the values in the templates with the last displayed ones and updates the DOM where they differ.',
    'It runs per view. Each component has a view, and the views form a tree.',
  ],
  why: [
    'The DOM is slow compared with JavaScript. Angular therefore changes only the places whose value is really different.',
    'Whoever understands what triggers a check can explain why something is not updated or why a page is slow.',
  ],
  internals: [
    'Step 1, marking: an event in the template, a changed input, `markForCheck()` or a changed signal marks a view as outdated.',
    'Step 2, scheduling: in zoneless applications, the marking itself plans a run. Several changes are combined into one.',
    'Step 3, checking: Angular walks from the root downwards and skips views that are not marked.',
    'An event in the template marks the component and all its ancestors. A changed signal marks only the views that read it. The ancestors are merely passed through.',
    'In development, Angular checks afterwards whether a value has changed during the check, and reports NG0100 in that case.',
    'Checking a view means: evaluating its expressions and comparing the results with `Object.is`. Only the differences go into the DOM.',
    'Since version 21, zoneless is the default, and since 22 `OnPush` is the default strategy.',
  ],
  syntax: [
    {
      title: 'What marks a view',
      level: 'beginner',
      language: 'typescript',
      code: `import { ChangeDetectorRef, Component, inject, input, signal } from '@angular/core';

@Component({ selector: 'app-demo', template: \`<button type="button" (click)="save()">{{ label() }} {{ count() }}</button>\` })
export class Demo {
  readonly label = input('');                 // new value from the parent: marks this component
  protected readonly count = signal(0);       // change: marks every view that reads it
  private readonly changes = inject(ChangeDetectorRef);
  protected save(): void {}                   // event in the template: marks the component and its ancestors
  fromOutside(): void { this.changes.markForCheck(); }   // by hand, for code without signals
}`,
    },
  ],
  examples: [
    {
      title: 'Which views are checked',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, DoCheck, input } from '@angular/core';

/** Logs each time the view that contains it is checked. */
@Directive({ selector: '[probe]' })
export class Probe implements DoCheck {
  readonly probe = input.required<string>();
  ngDoCheck(): void { console.log('check', this.probe()); }
}

@Component({ selector: 'app-left', imports: [Probe], template: \`<i probe="left"></i><button type="button" (click)="clicked()">Left</button>\` })
export class Left { protected clicked(): void { console.log('clicked'); } }

@Component({ selector: 'app-right', imports: [Probe], template: \`<i probe="right"></i><button type="button">Right</button>\` })
export class Right {}

@Component({ selector: 'app-root', imports: [Probe, Left, Right], template: \`<i probe="root"></i><app-left /><app-right />\` })
export class App {}`,
      output: `console: check root
console: check left
console: check right
[Left]
[Right]
→ click "Left"
console: clicked
console: check root
console: check left`,
      runnable: true,
      steps: [
        'At the start, every view is created and checked.',
        'The click marks "left" and its ancestors, so "root" and "left" are checked.',
        '"right" is not marked and is skipped, including everything below it.',
      ],
    },
    {
      title: 'A signal checks only its readers',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, DoCheck, Service, inject, input, signal } from '@angular/core';

@Directive({ selector: '[probe]' })
export class Probe implements DoCheck {
  readonly probe = input.required<string>();
  ngDoCheck(): void { console.log('check', this.probe()); }
}

@Service()
export class Stock {
  readonly amount = signal(3);
  constructor() { setTimeout(() => this.amount.set(2), 200); }       // for example a message from the server
}

@Component({ selector: 'app-amount', imports: [Probe], template: \`<i probe="amount"></i><p>{{ stock.amount() }} left</p>\` })
export class Amount { protected readonly stock = inject(Stock); }

@Component({ selector: 'app-page', imports: [Probe, Amount], template: \`<i probe="page"></i><app-amount />\` })
export class Page {}

@Component({ selector: 'app-root', imports: [Probe, Page], template: \`<i probe="root"></i><app-page />\` })
export class App {}`,
      output: `console: check root
console: check page
console: check amount
3 left
→ wait 200 ms
console: check amount
2 left`,
      runnable: true,
      steps: [
        'The signal knows which view reads it. Only "amount" is checked.',
        '"root" and "page" are passed through without evaluating their expressions.',
        'The deeper the state is read, the less work a change causes. Therefore pass on signals or services instead of reading everything at the top.',
      ],
    },
    {
      title: 'Combined changes',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, DoCheck, afterEveryRender, computed, input, signal } from '@angular/core';

@Directive({ selector: '[probe]' })
export class Probe implements DoCheck {
  readonly probe = input.required<string>();
  ngDoCheck(): void { console.log('check', this.probe()); }
}

@Component({
  selector: 'app-root',
  imports: [Probe],
  template: \`<i probe="root"></i><button type="button" (click)="change()">Change</button> <button type="button" (click)="same()">Same</button> <p>{{ total() }}</p>\`,
})
export class App {
  private readonly price = signal(10);
  private readonly quantity = signal(1);
  protected readonly total = computed(() => { console.log('calculate'); return this.price() * this.quantity(); });

  constructor() { afterEveryRender(() => console.log('rendered')); }

  protected change(): void {
    setTimeout(async () => {
      this.price.set(20);
      this.quantity.set(2);
      await Promise.resolve();                     // microtasks still belong to the same run
      this.quantity.set(3);
    });
  }
  protected same(): void { setTimeout(() => this.price.set(this.price())); }        // equal value: nothing to do
}`,
      output: `console: check root
console: calculate
console: rendered
[Change] [Same]
10
→ click "Change"
console: check root
console: rendered
console: check root
console: calculate
console: rendered
60
→ click "Same"
console: check root
console: rendered`,
      runnable: true,
      steps: [
        'The click itself marks the component, hence the first check without a calculation.',
        'The three changes to signals lead to one single run and one calculation.',
        'Setting an equal value triggers nothing. After the click on "Same", there is only the check caused by the click.',
        '`computed` is calculated only when a source has changed, regardless of how often the template is checked.',
      ],
    },
  ],
  lineByLine: [
    { code: '(click)="clicked()"', note: 'Event: marks the component and its ancestors.' },
    { code: 'signal read in the template', note: 'Registers the view as a reader.' },
    { code: 'ngDoCheck()', note: 'Runs when the surrounding view is checked.' },
    { code: 'afterEveryRender(...)', note: 'Runs after each run, in the browser only.' },
  ],
  realWorld: [
    'Live prices: only the cells with a new value are updated.',
    'Profiling slow pages with Angular DevTools shows how often which component was checked.',
    'Wrapped libraries report changes outside Angular and must set a signal.',
  ],
  mistakes: [
    { mistake: 'Changing a plain field in a timer and expecting an update.', fix: 'Nothing is marked. Use a signal.' },
    { mistake: 'Reading all state in the root component.', fix: 'Each change checks a large view. Read it where it is displayed.' },
    { mistake: 'Changing state in a getter or a template function.', fix: 'NG0100 or endless runs. Templates only read.' },
    { mistake: 'Fixing missing updates with `detectChanges()`.', fix: 'This conceals the cause. Look for the missing signal.' },
  ],
  bestPractices: [
    'Keep state in signals.',
    'Read signals as deep in the tree as possible.',
    'Calculate with `computed` and not with methods in the template.',
    'Keep templates free of side effects.',
    'Measure before optimising.',
  ],
  interview: [
    { level: 'beginner', question: 'What is change detection in Angular?', answer: 'The process that compares the values in templates with those displayed and updates the changed places in the DOM. It runs through the tree of views from the root downwards and skips what is not marked.' },
    { level: 'beginner', question: 'What triggers a check in a zoneless application?', answer: 'Events bound in templates or host, changed signals that a template reads, changed inputs, `markForCheck()`, for example through the async pipe, and attaching or removing views. A plain timer or request that changes only an ordinary field does not trigger anything.' },
    { level: 'intermediate', question: 'What is the difference between an event and a signal in terms of marking?', answer: 'An event in a template marks the component and all its ancestors up to the root, so all of these are checked. A signal marks only the views that read it. Angular walks through the ancestors to reach them, without evaluating their expressions.' },
    { level: 'intermediate', question: 'What does NG0100 "Expression has changed after it was checked" mean?', answer: 'In development, Angular checks the expressions a second time after the run. If one delivers a different value, something changed state during the check, for example a getter that creates new values or a hook that changes the parent. The display would then be inconsistent. The solution is a clear data flow: derive values with `computed` and change state only in events or effects.' },
    { level: 'advanced', question: 'How are signals and views technically connected?', answer: 'The template of a view runs in a reactive context, a consumer like an effect. Each signal read registers it as a dependency. If the signal changes, the consumer is marked and the ancestors receive a note that there is something to update further down. The scheduler plans a run. On the way down, Angular evaluates only the marked views, and dependencies are recorded again. Because dependencies arise when reading, a signal in a branch of `@if` that is not displayed does not count.' },
    { level: 'scenario', question: 'A list with 2000 rows jerks although only one price per second changes. What do you look at?', answer: 'With Angular DevTools, check which components are evaluated. Probably the list component reads an array that is replaced completely with each price, so the entire template with all rows is evaluated. Give each row its own component that reads only its price, for example from a map of signals, so that only one view is checked. Check `track` with a stable id, so that rows are not recreated, and look for methods in the template. With many rows, virtual scrolling is added. Measure the duration per run before and after.' },
    { level: 'production', question: 'After the change to zoneless, customers report that one page only updates when they move the mouse or click. Explain and solve it.', answer: 'Some state is changed outside of what Angular recognises, for example in a callback of a library that sets a plain field. With Zone.js, every asynchronous event triggered a check. Now the new value only becomes visible when something else triggers a run, such as a click. Find the place: fields that are read in the template and are not signals. Convert them to signals, or call `markForCheck()` as a transition. For finding further cases, `provideCheckNoChangesConfig({ exhaustive: true, interval: 1000 })` helps during development. Add a test that waits for the update without an event.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Observing checks', task: 'Build a tree with five components and the probe directive, and predict the output for an event at each place.', expected: 'Your prediction matches the log.' },
    { level: 'intermediate', title: 'Moving state down', task: 'Take a component that reads ten signals and distribute the reading to child components.', expected: 'With one change, only one child is checked.' },
    { level: 'advanced', title: 'Finding a missing update', task: 'Build a component that stores the result of a library in a plain field, and repair it.', expected: 'The display updates without any click.' },
  ],
  quiz: [
    { question: 'Which views does a changed signal mark?', options: ['All views', 'The root only', 'Those that read it', 'The component in which it was created'], answer: 2, explanation: 'The place of reading counts.' },
    { question: 'How often is the template evaluated if three signals change one after the other in one function?', options: ['Three times', 'Once', 'Not at all', 'Six times'], answer: 1, explanation: 'The changes are combined into one run.' },
    { question: 'What triggers nothing in a zoneless application?', options: ['A click with (click)', 'A changed signal in the template', 'markForCheck()', 'Changing a plain field in setTimeout'], answer: 3, explanation: 'Angular does not learn of it.' },
  ],
  diagrams: ['angular-signals', 'angular-change-detection'],
};
