import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'takeuntildestroyed',
  title: 'takeUntilDestroyed',
  level: 'intermediate',
  minutes: 15,
  summary: 'Ending streams automatically with the component: injection context, passing a DestroyRef, the position, and when toSignal is better.',

  definition: [
    '`takeUntilDestroyed()` from `@angular/core/rxjs-interop` ends a stream when the surrounding component, directive or service is destroyed.',
  ],
  why: [
    'Forgotten subscriptions keep components in memory and let callbacks run that nobody needs any more.',
  ],
  internals: [
    'Without an argument, the function needs an injection context: the constructor, a field initialiser or a factory.',
    'Elsewhere, for example in `ngOnInit` or a click handler, pass a `DestroyRef` that was obtained with `inject(DestroyRef)`.',
    'In a root service, `DestroyRef` belongs to the application. The stream then ends only with it.',
    'In a route guard or resolver, the context belongs to the injector of the route.',
    'The stream completes. `complete` and `finalize` run.',
    'It is a stable part of Angular since version 19, introduced in 16.',
  ],
  syntax: [
    {
      title: 'Two variants',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({ selector: 'app-demo', template: \`\` })
export class Demo {
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    interval(1000).pipe(takeUntilDestroyed()).subscribe();                   // context is available
  }
  start(): void {
    interval(1000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();    // outside: pass it
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Ending with the component',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({ selector: 'app-ticker', template: \`<p>ticker is visible</p>\` })
export class Ticker {
  constructor() {
    interval(100).pipe(takeUntilDestroyed()).subscribe({ next: (n) => console.log('tick', n), complete: () => console.log('ended') });
  }
}

@Component({
  selector: 'app-root',
  imports: [Ticker],
  template: \`<button type="button" (click)="show.set(!show())">Toggle</button> @if (show()) { <app-ticker /> }\`,
})
export class App { protected readonly show = signal(false); }`,
      output: `[Toggle]
→ click "Toggle"
ticker is visible
→ wait 150 ms
console: tick 0
console: tick 1
→ click "Toggle"
console: ended
→ wait 300 ms
(no change)`,
      runnable: true,
      steps: [
        'When the component is removed, the stream completes.',
        'Afterwards there are no further ticks, even after 300 ms.',
        'For comparison: without the operator, "tick" would continue until the page is closed.',
      ],
    },
    {
      title: 'Outside the constructor',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, Service, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, map, timer } from 'rxjs';

@Service()
export class Downloads {
  /** Takes the caller's DestroyRef: the stream lives as long as the component, not as long as the service. */
  watch(name: string, destroyRef: DestroyRef): Observable<string> {
    return timer(0, 100).pipe(map((n) => \`\${name} \${n * 10} %\`), takeUntilDestroyed(destroyRef));
  }
}

@Component({ selector: 'app-root', template: \`<button type="button" (click)="start()">Start</button> <button type="button" (click)="wrong()">Wrong</button> <p>{{ text() }}</p>\` })
export class App {
  private readonly downloads = inject(Downloads);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly text = signal('-');

  protected start(): void { this.downloads.watch('file', this.destroyRef).subscribe((t) => this.text.set(t)); }

  protected wrong(): void {
    try { takeUntilDestroyed(); } catch (error) { this.text.set((error as Error).message.slice(0, 6)); }
  }
}`,
      output: `[Start] [Wrong]
-
→ click "Wrong"
NG0203
→ click "Start"
file 0 %
→ wait 100 ms
file 10 %`,
      runnable: true,
      steps: [
        'In a click handler there is no injection context, hence NG0203.',
        '`DestroyRef` is fetched once in a field and then passed.',
        'If the service called `takeUntilDestroyed()` with its own context, the stream would end only with the application.',
      ],
    },
    {
      title: 'Destroying while something is running',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { outputToObservable, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Observable, Subject, interval, map, shareReplay, switchMap } from 'rxjs';

let active = 0;
const source = (name: string): Observable<string> => new Observable((subscriber) => {
  active++;
  const id = setInterval(() => subscriber.next(name), 100);
  return () => { active--; clearInterval(id); };
});

@Component({ selector: 'app-child', template: \`<p>child {{ value() }}</p>\` })
export class Child implements OnInit {
  readonly kind = input.required<string>();
  private readonly destroyRef = inject(DestroyRef);
  protected readonly value = signal('-');
  private readonly select = new Subject<string>();

  constructor() {
    // Last in the chain: also ends the inner stream
    this.select.pipe(switchMap(source), takeUntilDestroyed()).subscribe((v) => this.value.set(v));
  }
  ngOnInit(): void {                                       // only here is the input available
    source('init').pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.select.next(this.kind());
  }
}

// Without refCount, the shared source keeps running although nobody is listening
const shared$ = source('shared').pipe(shareReplay({ bufferSize: 1, refCount: false }));

@Component({ selector: 'app-leaky', template: \`<p>leaky</p>\` })
export class Leaky { constructor() { shared$.pipe(takeUntilDestroyed()).subscribe(); } }

@Component({
  selector: 'app-root',
  imports: [Child, Leaky],
  template: \`
    <button type="button" (click)="child.set(!child())">Child</button> <button type="button" (click)="leaky.set(!leaky())">Leaky</button> <button type="button" (click)="count()">Count</button>
    @if (child()) { <app-child kind="prices" /> } @if (leaky()) { <app-leaky /> }
  \`,
})
export class App {
  protected readonly child = signal(false);
  protected readonly leaky = signal(false);
  protected count(): void { console.log('active sources', active); }
}

export { interval, map, outputToObservable, toSignal };`,
      output: `[Child] [Leaky] [Count]
→ click "Child"
child -
→ click "Count"
console: active sources 2
child prices
→ click "Child"
(no change)
→ click "Count"
console: active sources 0
→ click "Leaky"
leaky
→ click "Leaky"
(no change)
→ click "Count"
console: active sources 1`,
      runnable: true,
      steps: [
        'The child opens two sources. Both end with it, including the inner one from `switchMap`.',
        'Required inputs are not yet available in the constructor. Therefore the second subscription is in `ngOnInit`, with the `DestroyRef`.',
        'With `refCount: false`, the shared source remains active, although the component has ended its subscription. The operator is not to blame here.',
        'For values in the template, `toSignal` would be the shorter form.',
      ],
    },
  ],
  lineByLine: [
    { code: 'takeUntilDestroyed()', note: 'In the constructor or field, uses the current context.' },
    { code: 'takeUntilDestroyed(this.destroyRef)', note: 'Everywhere else.' },
    { code: 'inject(DestroyRef).onDestroy(fn)', note: 'For cleaning up without RxJS.' },
    { code: 'toSignal(source$)', note: 'Ends on its own and delivers a signal.' },
  ],
  realWorld: [
    'Components subscribe to router events and form changes.',
    'Directives listen to DOM events.',
    'Services with a limited lifetime, for example provided in a component.',
  ],
  mistakes: [
    { mistake: 'Calling it without an argument in `ngOnInit`.', fix: 'NG0203. Pass the `DestroyRef`.' },
    { mistake: 'Placing it before `switchMap`.', fix: 'The inner stream continues. Put it at the end.' },
    { mistake: 'Using it in a root service and expecting an end with the component.', fix: 'It ends with the application.' },
    { mistake: 'Using it for critical savings.', fix: 'When the page is changed, the request is cancelled. Run such things in a service.' },
  ],
  bestPractices: [
    'Prefer `toSignal`, the async pipe or a resource.',
    'Put it as the last operator.',
    'Fetch `DestroyRef` as a field if needed.',
    'Check with lint rules that no subscription is without an end.',
    'Decide whether cancelling is really wanted.',
  ],
  interview: [
    { level: 'beginner', question: 'What is takeUntilDestroyed for?', answer: 'It ends a stream automatically when the component, directive or service is destroyed. So you do not have to store subscriptions or write `ngOnDestroy`, and no subscription is forgotten.' },
    { level: 'beginner', question: 'Where can you call takeUntilDestroyed without an argument?', answer: 'Only in an injection context: in the constructor, when initialising a field or in a factory. In methods such as `ngOnInit` or a click handler, you pass a `DestroyRef` that you previously obtained with `inject(DestroyRef)`.' },
    { level: 'intermediate', question: 'What is a DestroyRef?', answer: 'A service that represents the lifetime of the current component, directive or injector. With `onDestroy(fn)` you register a function that runs when it is destroyed. The method returns a function to remove the registration. `takeUntilDestroyed` uses it internally.' },
    { level: 'intermediate', question: 'What happens if you use takeUntilDestroyed in a service with providedIn root?', answer: 'The context is that of the application, so the stream ends only when the application is destroyed, or in server-side rendering at the end of the request, and in tests after the test. If it should end with a component, the component must subscribe or pass its `DestroyRef`.' },
    { level: 'advanced', question: 'When do you deliberately not want to end a subscription with the component?', answer: 'For actions that must be completed although the user leaves the page, such as saving a form, uploading or an important message to the analysis. If you end the subscription, the browser cancels the request, and it is uncertain whether the server has processed it. Such processes belong in a service with a longer life that manages the state and shows the result globally. The component only starts and observes. For closing the tab, `fetch` with `keepalive` is added.' },
    { level: 'scenario', question: 'The test of a component fails with "NG0203: inject() must be called from an injection context" after a colleague moved code from the constructor to ngOnInit. Explain and solve it.', answer: '`takeUntilDestroyed()` and `toSignal()` call `inject()` internally if no argument is stated. The constructor has an injection context, `ngOnInit` does not. Either leave the code in the constructor, if it does not need inputs, or fetch `DestroyRef` as a field and pass it. Often neither is necessary: if the move was only made because of an input, use `toObservable(this.input)` in a field, which also reacts to later changes. `runInInjectionContext` is possible, but less clear.' },
    { level: 'production', question: 'Users complain that changes are sometimes not saved if they change the page immediately after clicking "Save". What happened, and how do you handle it?', answer: 'The saving contains `takeUntilDestroyed()`. When changing the page, the component is destroyed and the request cancelled. Move the saving to a service that subscribes itself and is independent of the component, and show the success as a global message. Alternatively let the page wait until the answer has arrived before navigating. Search the project for the same combination with writing requests and define the rule: end reading requests, complete writing ones. A test clicks "Save" and navigates immediately. Check with the log of the server how often cancelled requests occurred.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Live display', task: 'Build a component with three streams that all end when it is destroyed.', expected: 'A counter of active sources is 0 afterwards.' },
    { level: 'intermediate', title: 'Helper in a service', task: 'Write a service method that takes a `DestroyRef` and watches an element with an `IntersectionObserver`.', expected: 'The observer is disconnected with the component.' },
    { level: 'advanced', title: 'Conversion', task: 'Convert three components with `destroy$` to `takeUntilDestroyed` or `toSignal`.', expected: 'There is no `ngOnDestroy` left, and the tests pass.' },
  ],
  quiz: [
    { question: 'What do you need in a click handler?', options: ['Nothing', 'A Subject', 'takeUntilDestroyed(this.destroyRef)', 'A new component'], answer: 2, explanation: 'There is no injection context there.' },
    { question: 'When does the stream end in a root service?', options: ['When the application is destroyed', 'When the first component is destroyed', 'Immediately', 'After one minute'], answer: 0, explanation: 'The context is that of the application.' },
    { question: 'What is often shorter for values in the template?', options: ['A field with subscribe', 'toSignal()', 'setInterval', 'ngOnDestroy'], answer: 1, explanation: 'It ends on its own and delivers a signal.' },
  ],
  diagrams: [],
};
