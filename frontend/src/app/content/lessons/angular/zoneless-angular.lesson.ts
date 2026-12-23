import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'zoneless-angular',
  title: 'Zoneless Angular',
  level: 'advanced',
  minutes: 20,
  summary: 'Working without Zone.js: what triggers updates, what Zone.js used to do, and how to migrate an application step by step.',

  definition: [
    'Zoneless means: Angular no longer observes all asynchronous processes through Zone.js but is informed about changes directly, mainly by signals.',
    'Since Angular 21, this is the default, and new projects no longer contain Zone.js.',
  ],
  why: [
    'Zone.js replaces functions such as `setTimeout`, `Promise` and `addEventListener` with its own versions. After each such process, Angular checked everything, even if nothing had changed.',
    'Without it, the application starts faster, has a smaller bundle, readable call stacks and fewer checks.',
  ],
  internals: [
    'What plans a run: an event in a template, a signal that is read in one, `markForCheck()`, `setInput()`, attaching and removing views.',
    'What no longer does so: timers, requests and promises that only change plain fields.',
    '`provideZonelessChangeDetection()` was needed up to version 20. It is now only necessary to override something else, for example in tests.',
    '`provideZoneChangeDetection()` with `zone.js` in the polyfills brings back the old behaviour.',
    '`NgZone.onStable`, `onMicrotaskEmpty` and `isStable` no longer deliver anything useful. `afterNextRender` and `afterEveryRender` replace them.',
    'In server-side rendering, the server waits for open tasks. `HttpClient`, resources and the router register themselves, other processes do so with `PendingTasks`.',
    '`NgZone.run()` and `runOutsideAngular()` may remain in libraries and do no harm.',
  ],
  syntax: [
    {
      title: 'Configuration',
      level: 'beginner',
      language: 'typescript',
      code: `import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';

export const current: ApplicationConfig = { providers: [] };                                      // Angular 21 and later: zoneless

/** Transition for applications that still depend on it; needs "polyfills": ["zone.js"] in angular.json. */
export const withZone: ApplicationConfig = { providers: [provideZoneChangeDetection({ eventCoalescing: true })] };`,
    },
  ],
  examples: [
    {
      title: 'What still updates',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`<p>field {{ field }}</p><p>signal {{ value() }}</p>
    <button type="button" (click)="start()">Start</button> <button type="button" (click)="nothing()">Other click</button>\`,
})
export class App {
  protected field = 0;
  protected readonly value = signal(0);
  protected start(): void {
    setTimeout(() => this.field++, 100);
    setTimeout(() => this.value.update((n) => n + 1), 300);
  }
  protected nothing(): void {}
}`,
      output: `field 0
signal 0
[Start] [Other click]
→ click "Start"
(no change)
→ wait 100 ms
(no change)
→ wait 200 ms
field 1
signal 1
→ click "Start"
(no change)
→ wait 100 ms
(no change)
→ click "Other click"
field 2`,
      runnable: true,
      steps: [
        'The field changes after 100 ms, but the display stays the same.',
        'Only when the signal triggers a run does the field appear too, by chance. Such errors seem random.',
        'With Zone.js, each timer would have triggered a check.',
      ],
    },
    {
      title: 'Connecting a library',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ChangeDetectorRef, Component, DestroyRef, Service, inject, signal } from '@angular/core';

/** Stands for a map or chart library that knows nothing about Angular. */
@Service()
export class MapLibrary {
  private readonly listeners = new Set<(zoom: number) => void>();
  onZoom(fn: (zoom: number) => void): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  zoomTo(level: number): void { setTimeout(() => this.listeners.forEach((fn) => fn(level)), 50); }
}

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="map.zoomTo(5)">Zoom</button> <p>wrong {{ wrong }}, marked {{ marked }}, signal {{ level() }}</p>\`,
})
export class App {
  protected readonly map = inject(MapLibrary);
  private readonly changes = inject(ChangeDetectorRef);
  protected wrong = 1;
  protected marked = 1;
  protected readonly level = signal(1);

  constructor() {
    const off = this.map.onZoom((zoom) => {
      this.level.set(zoom);                                    // recommended
      this.marked = zoom; this.changes.markForCheck();         // transition for older code
      this.wrong = zoom;                                       // is displayed only because of the two others
    });
    inject(DestroyRef).onDestroy(off);
  }
}`,
      output: `[Zoom]
wrong 1, marked 1, signal 1
→ click "Zoom"
wrong 5, marked 5, signal 5
→ wait 50 ms
(no change)`,
      runnable: true,
      steps: [
        'The callback comes from outside. Angular learns of it only through the signal or `markForCheck()`.',
        '"wrong" is right only by coincidence. If it were alone, it would stay at 1.',
        '`NgZone.run()` is not necessary for this and would not help without Zone.js either.',
      ],
    },
    {
      title: 'Waiting correctly, also on the server',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationRef, Component, ElementRef, PendingTasks, Service, afterNextRender, inject, signal, viewChild, Injector } from '@angular/core';

@Service()
export class Exchange {
  private readonly tasks = inject(PendingTasks);
  readonly rate = signal(0);
  /** Custom asynchronous work: the server waits with rendering until it is finished. */
  load(): void {
    this.tasks.run(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      this.rate.set(90);
    });
  }
}

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="start()">Load</button> @if (exchange.rate()) { <p #result>rate {{ exchange.rate() }}</p> }\`,
})
export class App {
  protected readonly exchange = inject(Exchange);
  private readonly injector = inject(Injector);
  private readonly app = inject(ApplicationRef);
  private readonly result = viewChild<ElementRef<HTMLElement>>('result');

  protected async start(): Promise<void> {
    this.exchange.load();
    console.log('before', this.result()?.nativeElement.textContent ?? 'no element');
    await this.app.whenStable();                                // replaces waiting for NgZone.onStable
    console.log('stable', this.result()?.nativeElement.textContent);
    this.exchange.rate.set(91);
    afterNextRender(() => console.log('rendered', this.result()?.nativeElement.textContent), { injector: this.injector });
  }
}`,
      output: `[Load]
→ click "Load"
console: before no element
→ wait 100 ms
console: stable rate 90
console: rendered rate 91
rate 91`,
      runnable: true,
      steps: [
        '`PendingTasks.run` registers the work. `whenStable()` waits for it and for the subsequent update.',
        '`afterNextRender` runs when the DOM has been updated, which is the right time to measure or focus something.',
        '`setTimeout(() => ..., 0)` as a trick for waiting is no longer reliable.',
      ],
    },
  ],
  lineByLine: [
    { code: 'signal.set()', note: 'Marks the readers and plans a run.' },
    { code: 'markForCheck()', note: 'The same for code without signals.' },
    { code: 'PendingTasks.run(async () => ...)', note: 'Registers custom asynchronous work.' },
    { code: 'afterNextRender(...)', note: 'After the next update of the DOM.' },
  ],
  realWorld: [
    'New Angular projects contain no `zone.js`.',
    'Micro frontends and Web Components: no global functions are replaced any more.',
    'Tests with `await fixture.whenStable()` instead of `fakeAsync`.',
  ],
  mistakes: [
    { mistake: 'Removing Zone.js without looking at plain fields.', fix: 'Pages update only by chance. Convert the fields first.' },
    { mistake: 'Using `fakeAsync` and `tick` in tests.', fix: 'Both need Zone.js. Use the simulated clock of Vitest and `await fixture.whenStable()`.' },
    { mistake: 'Waiting for `NgZone.onStable`.', fix: 'Use `afterNextRender` or `whenStable()`.' },
    { mistake: 'Forgetting `zone.js` in the polyfills and test settings.', fix: 'It is still loaded. Remove it everywhere.' },
  ],
  bestPractices: [
    'Keep everything that a template displays in signals.',
    'Migrate with `OnPush` as an intermediate step.',
    'Register custom asynchronous work with `PendingTasks` for SSR.',
    'In tests, let Angular decide instead of calling `detectChanges()`.',
    'Check third-party libraries before switching.',
  ],
  interview: [
    { level: 'beginner', question: 'What does zoneless mean in Angular?', answer: 'Angular works without the library Zone.js. Updates are no longer triggered after every asynchronous process but when signals, events or `markForCheck()` report a change. Since version 21, this is the default.' },
    { level: 'beginner', question: 'What did Zone.js do?', answer: 'It replaced asynchronous browser functions such as `setTimeout`, promises and event listeners with its own versions and informed Angular after each of them. Angular then checked the component tree, because something could have changed.' },
    { level: 'intermediate', question: 'Which code must be changed when switching to zoneless?', answer: 'Places where a plain field read in the template is changed asynchronously: in timers, subscriptions, promises and callbacks of libraries. Convert them to signals, or call `markForCheck()`. In addition, the use of `NgZone.onStable` and tests with `fakeAsync`.' },
    { level: 'intermediate', question: 'What are the advantages of zoneless?', answer: 'A smaller bundle and a faster start, fewer unnecessary checks, readable call stacks and no problems with libraries or new browser functions such as native `async/await`, which Zone.js cannot intercept without conversion.' },
    { level: 'advanced', question: 'How do you migrate a large application from Zone.js?', answer: 'First convert the components to `OnPush`, since anything that works under `OnPush` also largely works zoneless. Look for plain fields changed asynchronously and convert them to signals. Replace `onStable` and the like. In the tests, add `provideZonelessChangeDetection()` per file and correct them. Then switch the application, with `provideCheckNoChangesConfig({ exhaustive: true, interval })` in development, which reports hidden differences. Finally, remove `zone.js` from `angular.json`, `polyfills` and `package.json`. Roll it out in stages with a way back.' },
    { level: 'scenario', question: 'In server-side rendering, data of one component is missing in the HTML since Zone.js was removed. Why?', answer: 'The server renders when the application is stable. With Zone.js, every open timer or promise counted. Now only registered tasks count: `HttpClient`, `httpResource` and the router do so on their own. If the component loads with another library or a plain promise, the server does not know about it and finishes too early. Wrap the process with `PendingTasks.run()` or, for an Observable, `pendingUntilEvent()`, or use `resource`. Check the HTML with `curl`, and write a test for it.' },
    { level: 'production', question: 'A third-party grid updates only after a click since the switch. The vendor offers no new version yet. What are your options?', answer: 'First determine the cause: presumably its Angular wrapper sets plain fields in callbacks. As an interim solution, observe its events in your own wrapper component and set a signal or call `markForCheck()` on the right `ChangeDetectorRef`. If that is not sufficient, use the pure JavaScript version of the grid and wrap it yourself. The whole application can go back to `provideZoneChangeDetection()` as long as only this dependency is missing, which costs little if your own code is already ready. Report the error to the vendor with a small example, plan a deadline, and record the decision.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Finding places', task: 'Take a component with a timer, a subscription and a promise, and make it ready for zoneless.', expected: 'All three updates appear without a click.' },
    { level: 'intermediate', title: 'Wrapping a library', task: 'Wrap a library with callbacks in a service that only offers signals.', expected: 'No component needs `markForCheck`.' },
    { level: 'advanced', title: 'Migration plan', task: 'Write a plan for an application with 100 components, with steps, tests and a way back.', expected: 'Each step can be released on its own.' },
  ],
  quiz: [
    { question: 'What triggers an update without Zone.js?', options: ['Every setTimeout', 'Every request', 'A changed signal read in a template', 'Every promise'], answer: 2, explanation: 'Angular must be informed of the change.' },
    { question: 'What replaces NgZone.onStable for work after an update?', options: ['setTimeout', 'afterNextRender', 'ngOnInit', 'zone.run'], answer: 1, explanation: 'It runs after the next update of the DOM.' },
    { question: 'What does the server wait for with SSR without Zone.js?', options: ['All timers', 'Registered tasks such as HttpClient and PendingTasks', 'Nothing', 'Ten seconds'], answer: 1, explanation: 'Other work must be registered.' },
  ],
  diagrams: ['angular-change-detection'],
};
