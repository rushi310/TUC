import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'takeuntil',
  title: 'takeUntil',
  level: 'intermediate',
  minutes: 10,
  summary: 'Ending a stream when another one reports: cancelling, dragging, time limits, and the correct position in the chain.',

  definition: [
    '`takeUntil(stop$)` passes on values until `stop$` delivers its first value. Then the stream completes.',
  ],
  why: [
    'The end often depends on another event: the user clicks "Cancel", releases the mouse, or leaves the page.',
  ],
  internals: [
    'The subscription to the source is ended, so requests are cancelled and timers stopped.',
    'Subscribers receive `complete`, unlike with `unsubscribe()`.',
    'If `stop$` ends without a value, the main stream simply continues.',
    'If `stop$` delivers immediately, nothing is delivered at all.',
    'For the end of a component, `takeUntilDestroyed()` is intended. The pattern with `destroy$` and `ngOnDestroy` is found in older code.',
    'Related: `takeWhile(condition)` decides by the value, `take(n)` by the number.',
  ],
  syntax: [
    {
      title: 'Patterns',
      level: 'beginner',
      language: 'typescript',
      code: `import { Observable, Subject, fromEvent, interval, switchMap, takeUntil, timer } from 'rxjs';

declare const stop$: Subject<void>;
interval(1000).pipe(takeUntil(stop$));                  // until stopped
interval(1000).pipe(takeUntil(timer(5000)));            // five seconds

export const drag = (element: HTMLElement): Observable<PointerEvent> =>
  fromEvent<PointerEvent>(element, 'pointerdown').pipe(
    switchMap(() => fromEvent<PointerEvent>(document, 'pointermove').pipe(takeUntil(fromEvent(document, 'pointerup')))),
  );`,
    },
  ],
  examples: [
    {
      title: 'Stopping',
      level: 'beginner',
      language: 'typescript',
      filename: 'take-until.ts',
      code: `import { Subject, interval, takeUntil } from 'rxjs';

const stop = new Subject<void>();
interval(10).pipe(takeUntil(stop)).subscribe({ next: (n) => console.log('tick', n), complete: () => console.log('stopped') });

setTimeout(() => stop.next(), 35);`,
      output: `tick 0
tick 1
tick 2
stopped`,
      runnable: true,
      steps: [
        'As soon as `stop` delivers a value, the stream completes and the timer is stopped.',
        'The value itself does not matter, only its arrival.',
      ],
    },
    {
      title: 'Cancelling a running request',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, endWith, map, switchMap, take, takeUntil, takeWhile, timer } from 'rxjs';

/** Reports the progress in steps. */
const exportFile = (): Observable<number> => timer(100, 100).pipe(map((n) => (n + 1) * 25), take(4));

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="start.next()">Export</button> <button type="button" (click)="cancel.next()">Cancel</button>
    <p role="status">{{ text() }}</p>
  \`,
})
export class App {
  protected readonly start = new Subject<void>();
  protected readonly cancel = new Subject<void>();
  protected readonly text = signal('ready');

  constructor() {
    this.start.pipe(
      switchMap(() => {
        let last = 0;
        return exportFile().pipe(
          map((percent) => { last = percent; return percent + ' %'; }),
          takeUntil(this.cancel),
          endWith(''),
          map((line) => line || (last === 100 ? 'finished' : 'cancelled at ' + last + ' %')),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe((line) => this.text.set(line));
  }
}

export { takeWhile };`,
      output: `[Export] [Cancel]
ready
→ click "Export"
(no change)
→ wait 100 ms
25 %
→ click "Cancel"
cancelled at 25 %
→ click "Export"
(no change)
→ wait 400 ms
finished`,
      runnable: true,
      steps: [
        '`takeUntil` is inside, so it ends only the current export. Afterwards, a new one can be started.',
        'Because the stream completes regularly, `endWith` can add a final value.',
        'After cancelling, no further progress arrives.',
      ],
    },
    {
      title: 'The position decides',
      level: 'advanced',
      language: 'typescript',
      filename: 'position.ts',
      code: `import { EMPTY, NEVER, Subject, finalize, interval, of, switchMap, take, takeUntil } from 'rxjs';

const run = (name: string, build: (stop: Subject<void>) => import('rxjs').Observable<number>) => {
  const stop = new Subject<void>();
  let count = 0;
  const subscription = build(stop).pipe(finalize(() => console.log(name, 'ended'))).subscribe(() => count++);
  setTimeout(() => { stop.next(); }, 25);
  setTimeout(() => { console.log(name, 'values', count, 'still open', !subscription.closed); subscription.unsubscribe(); }, 55);
};

// Wrong: the inner interval continues
run('before', (stop) => of(1).pipe(takeUntil(stop), switchMap(() => interval(10))));
// Right: the last operator ends everything before it
run('after', (stop) => of(1).pipe(switchMap(() => interval(10)), takeUntil(stop)));

// The end of the signal stream is not a signal
interval(10).pipe(takeUntil(EMPTY), take(2)).subscribe({ next: (n) => console.log('EMPTY does not stop', n) });
interval(10).pipe(takeUntil(of(1))).subscribe({ complete: () => console.log('of(1) stops immediately') });
interval(10).pipe(takeUntil(NEVER), take(1)).subscribe((n) => console.log('NEVER does not stop', n));`,
      output: `of(1) stops immediately
EMPTY does not stop 0
NEVER does not stop 0
EMPTY does not stop 1
after ended
before values 5 still open true
before ended
after values 2 still open false`,
      runnable: true,
      steps: [
        'In the first variant, the outer stream ends, but `switchMap` keeps the inner interval alive. This is a common memory leak.',
        'In the second, `takeUntil` is last and ends the entire chain.',
        '`takeUntil` reacts only to a value. The end of the signal stream without a value has no effect.',
      ],
    },
  ],
  lineByLine: [
    { code: 'takeUntil(stop$)', note: 'Completes with the first value of `stop$`.' },
    { code: 'takeUntil(timer(5000))', note: 'Ends after five seconds.' },
    { code: 'endWith(x)', note: 'Adds a value at the end.' },
    { code: 'takeWhile(condition)', note: 'Ends depending on the value.' },
  ],
  realWorld: [
    'Cancel buttons for exports and uploads.',
    'Drag and drop: move until the pointer is released.',
    'Older Angular components with `destroy$`.',
  ],
  mistakes: [
    { mistake: '`takeUntil` before `switchMap` or `mergeMap`.', fix: 'Inner streams continue. Put it at the end.' },
    { mistake: 'Forgetting to call `destroy$.next()`.', fix: 'Nothing ends. `takeUntilDestroyed()` does it on its own.' },
    { mistake: 'Only calling `complete()` on the signal Subject.', fix: 'This does not stop. A value is necessary.' },
    { mistake: 'Using it as error handling for timeouts.', fix: 'It completes without an error. Use `timeout` if an error is wanted.' },
  ],
  bestPractices: [
    'Put it at the end of the chain, unless it should end only an inner stream.',
    'Use `takeUntilDestroyed()` for components.',
    'Name the signal after its purpose, such as `cancel`.',
    'Show the user that something was cancelled.',
    'Test that no values arrive after the stop.',
  ],
  interview: [
    { level: 'beginner', question: 'What does takeUntil do?', answer: 'It passes on values until a second Observable delivers a value. Then the stream completes, and the source is unsubscribed from. This way, for example, a cancel button can stop a timer or a request.' },
    { level: 'beginner', question: 'What is the difference between takeUntil and takeWhile?', answer: '`takeUntil` reacts to another stream, regardless of the own values. `takeWhile` checks each own value with a condition and ends as soon as it is no longer met.' },
    { level: 'intermediate', question: 'Why does takeUntil belong at the end of the chain?', answer: 'It ends only what comes before it. If operators follow that start inner streams, such as `switchMap(() => interval(1000))`, these continue, because the operator completes only when the inner one has ended. At the end, it covers everything. If only one inner stream is to be ended, it belongs inside.' },
    { level: 'intermediate', question: 'What is the pattern with destroy$ in older Angular code, and what has replaced it?', answer: 'A `Subject` as a field, `takeUntil(this.destroy$)` in each chain, and in `ngOnDestroy` the calls `next()` and `complete()`. Since Angular 16, `takeUntilDestroyed()` does the same without a field and without a method, so nothing can be forgotten. In addition, `toSignal` and the async pipe make many subscriptions superfluous.' },
    { level: 'advanced', question: 'How do takeUntil, unsubscribe and an AbortSignal differ in cancelling?', answer: '`unsubscribe()` ends from outside; subscribers receive no message. `takeUntil` ends declaratively within the chain and reports `complete`, so that `endWith`, `toArray` or `concat` can react. An `AbortSignal` is the standard of the platform for `fetch` and other functions and leads to an error (`AbortError`). With `HttpClient`, both RxJS ways abort the request. To connect both worlds, `fromEvent(signal, "abort")` serves as the stop stream.' },
    { level: 'scenario', question: 'A drawing area continues to draw when the mouse is released outside the window. How do you solve it?', answer: '`pointerup` was only registered on the element or does not arrive outside the window. Use `setPointerCapture` at `pointerdown`, so that all further events of this pointer go to the element, and end with `takeUntil(merge(pointerup, pointercancel, lostpointercapture))`. `pointercancel` is important for touch devices, if the browser takes over scrolling. Additionally check `event.buttons === 0` with `takeWhile`. Offer an operation by keyboard. Tests simulate each end.' },
    { level: 'production', question: 'In an older application with 300 components and destroy$, memory is still leaking. How do you find the places and migrate?', answer: 'Search for typical errors: a missing `ngOnDestroy`, a missing `next()`, `takeUntil` before `switchMap` or before `shareReplay`, and subscriptions without it. Lint rules from `eslint-plugin-rxjs-x` report unsafe positions. Heap snapshots show which components really stay. First correct the confirmed cases, then migrate step by step to `takeUntilDestroyed()` or `toSignal`, preferably automatically with a codemod for the simple pattern. A base class with `destroy$` can remain at first. Measure the memory before and after, and forbid the old pattern for new code.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Stopwatch', task: 'Build a stopwatch that can be stopped with `takeUntil` and started again.', expected: 'Nothing runs after stopping.' },
    { level: 'intermediate', title: 'Drag', task: 'Build a movable element with pointer events.', expected: 'Every way of releasing ends the movement, and it can also be operated with the keyboard.' },
    { level: 'advanced', title: 'Finding the position', task: 'Look for a chain with `takeUntil` before `switchMap`, prove the leak and correct it.', expected: 'A test counts the values after the stop.' },
  ],
  quiz: [
    { question: 'What does takeUntil(stop$) react to?', options: ['To the end of stop$', 'To the first value of stop$', 'To an error of the source', 'To the time'], answer: 1, explanation: 'The mere end without a value has no effect.' },
    { question: 'Where does takeUntil usually belong?', options: ['At the beginning', 'At the end of the chain', 'In subscribe', 'The position does not matter'], answer: 1, explanation: 'Otherwise inner streams continue.' },
    { question: 'What do subscribers receive when takeUntil ends the stream?', options: ['complete', 'error', 'Nothing', 'undefined as a value'], answer: 0, explanation: 'takeUntil completes the stream normally, so subscribers get `complete` and not an error.' },
  ],
  diagrams: [],
};
