import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'rxjs-vs-signals',
  title: 'RxJS vs. Signals',
  level: 'intermediate',
  minutes: 20,
  summary: 'State or event: when signals, when RxJS, how both are connected with toSignal and toObservable, and how to convert code.',

  definition: [
    'A signal is a value that always exists and can be read at any time. An Observable is a sequence of events over time.',
    'Rule of thumb: state in signals, processes over time in RxJS.',
  ],
  why: [
    'Angular supports both. Whoever uses one for everything either writes superfluous subscriptions or builds timers with effects.',
  ],
  internals: [
    'Signals are synchronous, always have a current value, recognise dependencies by themselves and have no intermediate states.',
    'RxJS has operators for time, cancelling, repeating, order and combining.',
    '`toSignal(obs)` subscribes immediately and ends with the context. `toObservable(signal)` delivers asynchronously, through an effect, and combines several changes to one.',
    'Signals skip values: if a signal is changed three times before it is read, the consumers see only the last state. For events that all count, such as clicks, this is wrong.',
    '`resource`, `httpResource` and `rxResource` connect both: the parameters are signals, the process is asynchronous.',
    'Signals are not a replacement for RxJS. `HttpClient`, the router and Reactive Forms continue to deliver Observables.',
  ],
  syntax: [
    {
      title: 'Connecting both',
      level: 'beginner',
      language: 'typescript',
      code: `import { signal } from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, debounceTime, switchMap } from 'rxjs';

declare function search(term: string): Observable<string[]>;

export class Demo {
  readonly term = signal('');
  readonly results = toSignal(toObservable(this.term).pipe(debounceTime(300), switchMap(search)), { initialValue: [] });
  readonly viaResource = rxResource({ params: () => this.term() || undefined, stream: ({ params }) => search(params), defaultValue: [] });
}`,
    },
  ],
  examples: [
    {
      title: 'The same counter twice',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { AsyncPipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { BehaviorSubject, map } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [AsyncPipe],
  template: \`
    <button type="button" (click)="add()">Add</button>
    <p>RxJS: {{ count$ | async }}, double {{ double$ | async }}</p>
    <p>Signals: {{ count() }}, double {{ double() }}</p>
  \`,
})
export class App {
  protected readonly count$ = new BehaviorSubject(0);
  protected readonly double$ = this.count$.pipe(map((n) => n * 2));

  protected readonly count = signal(0);
  protected readonly double = computed(() => this.count() * 2);

  protected add(): void { this.count$.next(this.count$.value + 1); this.count.update((n) => n + 1); }
}`,
      output: `[Add]
RxJS: 0, double 0
Signals: 0, double 0
→ click "Add"
RxJS: 1, double 2
Signals: 1, double 2`,
      runnable: true,
      steps: [
        'For pure state, both do the same. Signals need no pipe, no subscription and no operators.',
        'For this reason, signals are the first choice for state in Angular.',
      ],
    },
    {
      title: 'Division of work in a search',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, delay, distinctUntilChanged, of, switchMap } from 'rxjs';

const data = ['Lamp', 'Ladder', 'Desk', 'Label'];
const find = (term: string) => { console.log('GET', term); return of(data.filter((d) => d.toLowerCase().startsWith(term))).pipe(delay(50)); };

@Component({
  selector: 'app-root',
  template: \`
    <label for="q">Search</label> <input id="q" [value]="term()" (input)="term.set($any($event.target).value)">
    <button type="button" (click)="descending.set(!descending())">Sort</button>
    <p>{{ view() }}</p>
  \`,
})
export class App {
  // State: signals
  protected readonly term = signal('');
  protected readonly descending = signal(false);

  // Process over time: RxJS
  private readonly hits = toSignal(
    toObservable(this.term).pipe(debounceTime(200), distinctUntilChanged(), switchMap((t) => (t ? find(t).pipe(catchError(() => of([]))) : of([])))),
    { initialValue: [] as string[] },
  );

  // Derived: computed
  protected readonly view = computed(() => {
    const sorted = [...this.hits()].sort();
    return (this.descending() ? sorted.reverse() : sorted).join(', ') || 'no hits';
  });
}`,
      output: `Search [] [Sort]
no hits
→ type "la" into "Search"
Search [la] [Sort]
→ wait 250 ms
console: GET la
Label, Ladder, Lamp
→ click "Sort"
Lamp, Ladder, Label`,
      runnable: true,
      steps: [
        'Input and sorting are state, therefore signals.',
        'Pausing, cancelling and errors are processes, therefore RxJS.',
        'Sorting triggers no request, since it is only a `computed`.',
      ],
    },
    {
      title: 'Where they behave differently',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Injector, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Subject, combineLatest, map, scan } from 'rxjs';

@Component({ selector: 'app-root', template: \`<button type="button" (click)="values()">Values</button> <button type="button" (click)="glitch()">Glitch</button> <button type="button" (click)="events()">Events</button> <p>clicks {{ clickCount() }}</p>\` })
export class App {
  private readonly injector = inject(Injector);
  private readonly n = signal(0);
  private readonly n$ = toObservable(this.n);
  private readonly subject = new BehaviorSubject(0);

  constructor() {
    this.n$.subscribe((v) => console.log('signal as stream', v));
    this.subject.subscribe((v) => console.log('subject', v));
  }

  /** The signal combines changes, the subject delivers every one. */
  protected values(): void { for (const v of [1, 2, 3]) { this.n.set(v); this.subject.next(v); } }

  protected glitch(): void {
    const a = new BehaviorSubject(1);
    const viaRx: string[] = [];
    combineLatest([a, a.pipe(map((x) => x * 10))]).subscribe((v) => viaRx.push(v.join('/')));
    a.next(2);
    const s = signal(1);
    const viaSignals = computed(() => \`\${s()}/\${s() * 10}\`);
    const seen = [viaSignals()];
    s.set(2);
    seen.push(viaSignals());
    console.log('RxJS', viaRx.join(' '), '| signals', seen.join(' '));
  }

  /** Events that all count stay a stream; only the result becomes a signal. */
  private readonly clicks = new Subject<number>();
  protected readonly clickCount = toSignal(this.clicks.pipe(scan((sum, x) => sum + x, 0)), { initialValue: 0 });
  protected events(): void { for (const x of [1, 1, 1]) this.clicks.next(x); }

  protected readonly unused = this.injector;
}`,
      output: `console: subject 0
console: signal as stream 0
[Values] [Glitch] [Events]
clicks 0
→ click "Values"
console: subject 1
console: subject 2
console: subject 3
console: signal as stream 3
→ click "Glitch"
console: RxJS 1/10 2/10 2/20 | signals 1/10 2/20
→ click "Events"
clicks 3`,
      runnable: true,
      steps: [
        '`toObservable` delivers only the final state 3. The intermediate values 1 and 2 are lost. For state this is right, for events wrong.',
        'RxJS shows the intermediate state "2/10", which never existed. Signals do not.',
        'The three events are all counted, because they run through a Subject and `scan`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'toSignal(source$, { initialValue })', note: 'Stream to signal, ends automatically.' },
    { code: 'toObservable(signal)', note: 'Signal to stream, asynchronous, only the latest value.' },
    { code: 'rxResource({ params, stream })', note: 'Signals as parameters, an Observable as the process.' },
    { code: 'computed()', note: 'Replaces `combineLatest` and `map` for state.' },
  ],
  realWorld: [
    'New Angular applications keep state in signals and use RxJS in a few places.',
    'Existing services keep their Observables, and new components read them with `toSignal`.',
    'Live data, drag and drop and typeahead remain the strength of RxJS.',
  ],
  mistakes: [
    { mistake: 'Building `effect` chains that set further signals.', fix: 'Use `computed`, or RxJS for processes.' },
    { mistake: 'Sending events through a signal.', fix: 'Values in between are lost. Use a Subject or an output.' },
    { mistake: 'Calling `toSignal` in a method repeatedly.', fix: 'Each call creates a new subscription. Use a field.' },
    { mistake: 'Converting everything at once.', fix: 'Convert step by step, with bridges.' },
  ],
  bestPractices: [
    'Ask: does it have a current value at any time? Then a signal.',
    'Ask: does it need time, cancelling or order? Then RxJS.',
    'Connect them at one clear place.',
    'Use `httpResource` for reading with parameters.',
    'Keep the number of operators small.',
  ],
  interview: [
    { level: 'beginner', question: 'How do a signal and an Observable differ?', answer: 'A signal holds exactly one current value, which you read synchronously. An Observable delivers values over time, possibly none, many or an error, and you must subscribe. Signals suit state, Observables events and asynchronous processes.' },
    { level: 'beginner', question: 'What do toSignal and toObservable do?', answer: '`toSignal` turns an Observable into a signal with its last value and ends the subscription automatically. `toObservable` turns a signal into an Observable that delivers the value after changes. With them, both worlds are connected.' },
    { level: 'intermediate', question: 'Name a task for which RxJS is better suited than signals.', answer: 'A search with a pause when typing, cancelling older requests and repeating after errors. With `debounceTime`, `switchMap` and `retry` these are three lines. With signals and effects, you would have to build timers and cancellation yourself.' },
    { level: 'intermediate', question: 'Why is it wrong to pass on clicks or messages through a signal?', answer: 'A signal represents a state. If it changes several times before consumers read it, they see only the last value, and equal values are not reported at all. Two identical messages in a row would appear as one. Events belong in an output, a Subject or a direct method call.' },
    { level: 'advanced', question: 'Which timing differences must be considered when replacing a BehaviorSubject by a signal with toObservable?', answer: 'The `BehaviorSubject` delivers synchronously during `next()` and each value. `toObservable` uses an effect: the first delivery is asynchronous, several changes are combined, and equal values are omitted. Code that expects a result immediately after `set()`, or a guard that reads the first value synchronously, can fail. Within the component, read the signal directly. In tests, the effects must have run, for example with `TestBed.tick()` or `await fixture.whenStable()`.' },
    { level: 'scenario', question: 'A new colleague wants to remove RxJS from the project completely. How do you respond?', answer: 'First clarify the aim: less complexity is good, and much can indeed be replaced: state, combinations and simple requests. But the router, `HttpClient` and Reactive Forms deliver Observables, so RxJS stays in the bundle to a large extent. Processes over time would have to be rewritten with more code and more errors. I suggest a rule: signals as a default, RxJS for time, cancelling and streams, with a bridge at the edge. We then convert the places where it simplifies the code, and look at the result together using three examples.' },
    { level: 'production', question: 'You are to convert an application with 200 components from RxJS state to signals. How do you plan it without risking production?', answer: 'Record the aim and guidelines first, with examples. Begin with new code and with leaf components: replace async pipes by `toSignal`, inputs by `input()`. Then convert the services: state as a private signal, and the previous Observable is kept with `toObservable` as a bridge for old consumers, taking the different timing into account. Remove the bridges when no one uses them any more. Process streams stay. Work in small steps per topic with tests and feature flags, use the migration schematics of Angular, and measure the number of change detections and errors. No stop for the product development, and no complete rewrite.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Assigning', task: 'Decide for ten cases, such as theme, typing, cart, live prices, whether signal or RxJS, and give reasons.', expected: 'Each reason names state or process.' },
    { level: 'intermediate', title: 'Conversion', task: 'Convert a component with `combineLatest` and three async pipes to signals.', expected: 'The behaviour is the same, and the code is shorter.' },
    { level: 'advanced', title: 'Search', task: 'Build a search once with `toObservable` and once with `httpResource` and a debounced signal.', expected: 'You compare code, cancelling and error handling.' },
  ],
  quiz: [
    { question: 'What fits for state that always has a value?', options: ['Subject', 'signal', 'interval', 'AsyncSubject'], answer: 1, explanation: 'It can be read at any time.' },
    { question: 'What happens to intermediate values with toObservable?', options: ['All are delivered', 'Only the latest one is delivered', 'They cause an error', 'They are delivered later'], answer: 1, explanation: 'Several changes are combined.' },
    { question: 'What replaces combineLatest and map for state?', options: ['effect', 'setTimeout', 'computed', 'toObservable'], answer: 2, explanation: 'Without subscriptions and intermediate states.' },
  ],
  diagrams: [],
};
