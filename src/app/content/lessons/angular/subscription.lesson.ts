import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'subscription',
  title: 'Subscription',
  level: 'intermediate',
  minutes: 20,
  summary: 'The connection between source and receiver: ending it, combining several, cleaning up, and the Angular ways that do this for you.',

  definition: [
    '`subscribe()` returns a `Subscription`. With `unsubscribe()` you end the connection and the source cleans up.',
  ],
  why: [
    'Without ending, a timer runs on, a connection stays open, and components that were removed long ago remain in memory.',
  ],
  internals: [
    'After the end or an error, the subscription is closed automatically. `closed` is then `true`.',
    '`add()` attaches further subscriptions or functions, which are ended together.',
    'Unsubscribing is final. For a restart, subscribe again.',
    'In Angular, `takeUntilDestroyed()`, the `async` pipe and `toSignal()` end automatically.',
    'It is mainly streams without their own end that must be ended: `interval`, `fromEvent`, `valueChanges`, the store and Subjects.',
    'HTTP requests end on their own. Cancelling is nevertheless sensible so that callbacks do not run after the component has been destroyed.',
  ],
  syntax: [
    {
      title: 'Ending',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Subscription, interval } from 'rxjs';

@Component({ selector: 'app-clock', template: \`{{ seconds() }}\` })
export class Clock {
  protected readonly seconds = toSignal(interval(1000), { initialValue: 0 });      // ends automatically

  constructor() {
    interval(1000).pipe(takeUntilDestroyed()).subscribe();                          // in the injection context

    const subscription: Subscription = interval(1000).subscribe();                  // by hand
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Starting and ending',
      level: 'beginner',
      language: 'typescript',
      filename: 'subscription.ts',
      code: `import { interval, of } from 'rxjs';

const subscription = interval(10).subscribe((n) => console.log('tick', n));

setTimeout(() => {
  console.log('closed before:', subscription.closed);
  subscription.unsubscribe();
  console.log('closed after:', subscription.closed);
}, 35);

const finished = of(1).subscribe();
console.log('of() closes itself:', finished.closed);`,
      output: `of() closes itself: true
tick 0
tick 1
tick 2
closed before: false
closed after: true`,
      runnable: true,
      steps: [
        '`interval` would never end. Only `unsubscribe()` stops the timer.',
        '`of(1)` has delivered everything and is closed immediately.',
        'Calling `unsubscribe()` a second time does no harm.',
      ],
    },
    {
      title: 'Ending several together',
      level: 'intermediate',
      language: 'typescript',
      filename: 'group.ts',
      code: `import { Observable, Subscription, interval } from 'rxjs';

const source = (name: string): Observable<never> => new Observable(() => {
  console.log(name, 'opened');
  return () => console.log(name, 'closed');
});

const all = new Subscription();
all.add(source('prices').subscribe());
all.add(source('messages').subscribe());
all.add(() => console.log('own cleanup'));

const child = interval(5).subscribe();
all.add(child);
all.unsubscribe();
console.log('child closed:', child.closed);

all.add(source('too late').subscribe());        // is ended immediately`,
      output: `prices opened
messages opened
prices closed
messages closed
own cleanup
child closed: true
too late opened
too late closed`,
      runnable: true,
      steps: [
        'A `Subscription` can hold others and functions. All are ended together.',
        'If something is added to a group that is already closed, it is ended immediately. So nothing is forgotten.',
        'In Angular components, `takeUntilDestroyed()` is usually shorter.',
      ],
    },
    {
      title: 'Subscriptions in components',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, Service, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Observable, Subscription } from 'rxjs';

@Service()
export class Feed {
  private active = 0;
  connect(name: string): Observable<string> {
    return new Observable<string>((subscriber) => {
      console.log(name, 'open, active', ++this.active);
      subscriber.next('first message');
      return () => console.log(name, 'closed, active', --this.active);
    });
  }
}

@Component({ selector: 'app-panel', template: \`<p>{{ text() }}</p> <button type="button" (click)="start()">Start live</button>\` })
export class Panel {
  private readonly feed = inject(Feed);
  private readonly destroyRef = inject(DestroyRef);
  private live?: Subscription;
  protected readonly text = toSignal(this.feed.connect('toSignal'), { requireSync: true });

  constructor() { this.feed.connect('constructor').pipe(takeUntilDestroyed()).subscribe(); }

  protected start(): void {
    this.live?.unsubscribe();                                    // no second one when clicking again
    this.live = this.feed.connect('click').pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }
}

@Component({
  selector: 'app-root',
  imports: [Panel],
  template: \`<button type="button" (click)="open.set(!open())">Toggle</button> @if (open()) { <app-panel /> }\`,
})
export class App { protected readonly open = signal(false); }`,
      output: `[Toggle]
→ click "Toggle"
console: toSignal open, active 1
console: constructor open, active 2
first message
[Start live]
→ click "Start live"
console: click open, active 3
→ click "Start live"
console: click closed, active 2
console: click open, active 3
→ click "Toggle"
console: toSignal closed, active 2
console: constructor closed, active 1
console: click closed, active 0`,
      runnable: true,
      steps: [
        '`toSignal` and `takeUntilDestroyed` end with the component. At the end, no connection is active.',
        'Outside the constructor there is no injection context. There, `takeUntilDestroyed` needs the `DestroyRef`.',
        'The second click first ends the old subscription. Otherwise two would run in parallel.',
        'Forgotten subscriptions would show a number above 0 after closing.',
      ],
    },
  ],
  lineByLine: [
    { code: 'subscription.unsubscribe()', note: 'Ends and cleans up.' },
    { code: 'subscription.closed', note: 'States whether it has ended.' },
    { code: 'all.add(...)', note: 'Ends together with the group.' },
    { code: 'takeUntilDestroyed(this.destroyRef)', note: 'Ends with the component, also outside the constructor.' },
  ],
  realWorld: [
    'Dashboards end live data when the page is changed.',
    'Games and players end timers on pausing.',
    'Libraries return a function or an object for unsubscribing.',
  ],
  mistakes: [
    { mistake: 'Subscribing in a click handler without ending the previous one.', fix: 'Parallel subscriptions. Use `switchMap` or end the old one.' },
    { mistake: '`takeUntilDestroyed()` without an argument outside the constructor.', fix: 'NG0203. Pass the `DestroyRef`.' },
    { mistake: 'Subscribing within subscribe.', fix: 'Hard to end and to follow. Use `switchMap` and similar operators.' },
    { mistake: 'Calling `complete()` instead of `unsubscribe()` on the source.', fix: 'This ends it for all subscribers.' },
  ],
  bestPractices: [
    'Prefer `toSignal`, the async pipe and `httpResource`.',
    'Use `takeUntilDestroyed()` for manual subscriptions.',
    'Put it as the last operator in the chain.',
    'Avoid lists of subscriptions in fields.',
    'Check with a counter whether everything has been ended.',
  ],
  interview: [
    { level: 'beginner', question: 'What does subscribe() return?', answer: 'A `Subscription` object. It represents the running connection and has the method `unsubscribe()`, which ends it and lets the source clean up, for example stop a timer or cancel a request.' },
    { level: 'beginner', question: 'Do you have to unsubscribe from HTTP requests?', answer: 'For the memory it is usually not necessary, because the Observable completes after the response. It is nevertheless useful: if the component is destroyed before, unsubscribing cancels the request and prevents the callback from running. `takeUntilDestroyed()` does this without effort.' },
    { level: 'intermediate', question: 'How do you end subscriptions automatically in Angular?', answer: 'With `takeUntilDestroyed()` in the pipe, with the `async` pipe in the template or with `toSignal()`. All three are bound to the lifetime of the component. Formerly, a Subject `destroy$` with `takeUntil` and `ngOnDestroy` was used for this.' },
    { level: 'intermediate', question: 'Why are nested subscriptions problematic?', answer: 'The inner subscription is created with each value of the outer one and is not ended when the next value arrives. Requests overlap, errors must be handled on every level, and unsubscribing from the outer one does not end the inner ones. Operators such as `switchMap` or `concatMap` take over this connection and define what happens with overlaps.' },
    { level: 'advanced', question: 'Why should takeUntilDestroyed be the last operator?', answer: 'An operator behind it may create new streams that are not ended. With `takeUntilDestroyed(), switchMap(() => interval(1000))`, the outer stream ends, but the last inner interval continues, since `switchMap` only completes when the inner one is finished. In the last position, the entire chain is ended. An exception are operators that should still react to the end, such as `finalize` or `toArray`, which may come after it. `shareReplay` without `refCount` before it can keep the source alive in spite of this.' },
    { level: 'scenario', question: 'After opening and closing a page ten times, every message appears ten times. Explain the cause and the solution.', answer: 'Each visit subscribes to a long-lived source, such as a service with a Subject or a WebSocket, without ending it. The old components are gone from the screen, but their callbacks continue. Add `takeUntilDestroyed()` or use `toSignal`. Check whether the subscription is started several times in one component, for example in `ngOnChanges` or a click handler. A test creates and destroys the component and checks the number of subscribers with `subject.observed`.' },
    { level: 'production', question: 'How do you find forgotten subscriptions in a large application?', answer: 'Start with usage: open and close the same page twenty times, force the garbage collection, and compare heap snapshots. If the number of component instances grows, the retention path shows who holds them, often a Subject in a service. In addition, search the code for `.subscribe(` without `takeUntilDestroyed`, `take` or `first`, for which lint rules exist. Counters in central services show active connections. After fixing, record the process as an automatic test with a limit for the memory, and prefer `toSignal` in new code.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Stopwatch', task: 'Build a stopwatch with start, pause and reset.', expected: 'Pausing ends the timer, and starting twice does not create two.' },
    { level: 'intermediate', title: 'Grouping', task: 'Collect three subscriptions in one and end them together.', expected: 'A log shows all three cleanups.' },
    { level: 'advanced', title: 'Finding leaks', task: 'Write a test helper that counts active subscribers of a source, and use it for a component.', expected: 'After destroying, the counter is 0.' },
  ],
  quiz: [
    { question: 'Which stream must be ended by hand?', options: ['of(1)', 'interval(1000)', 'http.get() after the response', 'EMPTY'], answer: 1, explanation: 'It has no end of its own.' },
    { question: 'What does closed === true mean?', options: ['The subscription has ended', 'The browser is closed', 'No value ever arrived', 'An error occurred'], answer: 0, explanation: 'By end, error or unsubscribing.' },
    { question: 'What does takeUntilDestroyed need outside the injection context?', options: ['Nothing', 'A Subject', 'A DestroyRef', 'A timer'], answer: 2, explanation: 'Otherwise NG0203 is thrown.' },
  ],
  diagrams: [],
};
