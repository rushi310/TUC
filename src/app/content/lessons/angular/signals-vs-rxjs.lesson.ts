import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'signals-vs-rxjs',
  title: 'Signals vs RxJS',
  level: 'intermediate',
  minutes: 25,
  summary: 'State or stream? What each of the two can do better, and how to change between them with toSignal and toObservable.',

  definition: [
    'A signal is a value that is always available now. An observable is a sequence of events over time that you subscribe to.',
    '`toSignal` makes a signal from an observable, and `toObservable` does the reverse. Both are in `@angular/core/rxjs-interop`.',
  ],
  why: [
    'Angular offers both. If you use the wrong one, the code becomes complicated: streams for simple state, or signals for temporal sequences.',
    'Many APIs, such as `HttpClient` and the forms, return observables, while templates and components use signals.',
  ],
  internals: [
    'Signals are synchronous, remember their value, need no subscription and find their dependencies themselves.',
    'Observables may deliver nothing, one or many values, at any time. They can fail, end and be cancelled.',
    'RxJS has operators for time and order: `debounceTime`, `switchMap`, `retry`, `merge`. Signals have nothing comparable.',
    '`toSignal` subscribes immediately and unsubscribes at the end of the component. Until the first value, it returns `undefined` or the `initialValue`.',
    'With `requireSync: true`, `toSignal` expects that the observable delivers a value immediately, such as `BehaviorSubject` does. The type then has no `undefined`.',
    'If the observable fails, reading the signal throws the error.',
    '`toObservable` watches the signal with an effect. Intermediate values within one step are lost, and the first value comes asynchronously.',
    'Both need an injection context or an `injector`.',
  ],
  syntax: [
    {
      title: 'The bridges',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, signal } from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, interval, map, of, switchMap } from 'rxjs';

@Component({ selector: 'app-demo', template: '{{ seconds() }}' })
export class Demo {
  // Observable → signal
  protected readonly seconds = toSignal(interval(1000), { initialValue: 0 });      // Signal<number>
  protected readonly maybe = toSignal(of('x'));                                     // Signal<string | undefined>
  protected readonly sync = toSignal(new BehaviorSubject(5), { requireSync: true });

  // Signal → observable
  protected readonly id = signal(1);
  protected readonly id$ = toObservable(this.id);
  protected readonly name = toSignal(this.id$.pipe(switchMap((id) => of('User ' + id))), { initialValue: '' });

  // Observable as a resource, with loading state and errors
  protected readonly user = rxResource({
    params: () => this.id(),
    stream: ({ params }) => of(params).pipe(map((id) => ({ id, name: 'User ' + id }))),
  });
}`,
    },
  ],
  examples: [
    {
      title: 'The same total in both worlds',
      level: 'beginner',
      language: 'typescript',
      filename: 'main.ts',
      code: `import { computed, signal } from '@angular/core';
import { BehaviorSubject, combineLatest, map } from 'rxjs';

// Signals
const price = signal(100);
const quantity = signal(1);
const total = computed(() => price() * quantity());
console.log('signal', total());
price.set(200);
quantity.set(3);
console.log('signal', total());

// RxJS
const price$ = new BehaviorSubject(100);
const quantity$ = new BehaviorSubject(1);
const total$ = combineLatest([price$, quantity$]).pipe(map(([p, q]) => p * q));
const subscription = total$.subscribe((t) => console.log('stream', t));
price$.next(200);
quantity$.next(3);
subscription.unsubscribe();`,
      output: `signal 100
signal 600
stream 100
stream 200
stream 600`,
      runnable: true,
      steps: [
        'With signals, you ask for the value when you need it. With RxJS, you are informed of each change.',
        'The stream also delivers the intermediate state 200, which is not desired here.',
        'With signals, there is neither a subscription nor anything to end.',
        'For derived state, signals are clearly simpler.',
      ],
    },
    {
      title: 'Where RxJS is stronger: time and order',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, catchError, debounceTime, delay, distinctUntilChanged, finalize, map, of, startWith, switchMap, throwError } from 'rxjs';

type State = { kind: 'idle' | 'loading' } | { kind: 'done'; hits: string } | { kind: 'error' };

function search(term: string): Observable<string> {
  console.log('request', term);
  if (term === 'boom') return throwError(() => new Error('500'));
  return of(term + ' course').pipe(delay(300), finalize(() => console.log('finished or cancelled', term)));
}

@Component({
  selector: 'app-root',
  template: \`
    <label for="q">Search</label> <input id="q" #box (input)="term.set(box.value)" />
    @let s = state();
    <p>{{ s.kind === 'done' ? s.hits : s.kind }}</p>
  \`,
})
export class App {
  protected readonly term = signal('');                              // state: signal
  protected readonly state = toSignal(                               // sequence in time: RxJS
    toObservable(this.term).pipe(
      map((t) => t.trim()),
      debounceTime(200),
      distinctUntilChanged(),
      switchMap((t): Observable<State> =>
        t === '' ? of({ kind: 'idle' }) : search(t).pipe(
          map((hits): State => ({ kind: 'done', hits })),
          startWith<State>({ kind: 'loading' }),
          catchError(() => of<State>({ kind: 'error' })),            // inside, so that the stream lives on
        )),
    ),
    { initialValue: { kind: 'idle' } satisfies State as State },     // result: signal again
  );
}`,
      output: `Search []
idle
→ type "c" into "Search"
Search [c]
→ type "css" into "Search"
Search [css]
→ wait 200 ms
console: request css
loading
→ type "java" into "Search"
Search [java]
→ wait 200 ms
console: finished or cancelled css
console: request java
→ wait 400 ms
console: finished or cancelled java
java course
→ type "boom" into "Search"
Search [boom]
→ wait 250 ms
console: request boom
error
→ type "git" into "Search"
Search [git]
→ wait 600 ms
console: request git
console: finished or cancelled git
git course`,
      runnable: true,
      steps: [
        'Input and result are signals. In between there is a stream that regulates time.',
        '`debounceTime` waits for a pause, and `switchMap` cancels the old request.',
        '`catchError` is in the inner stream. Outside it would end the whole search after the first error.',
        'A `resource` with a delayed signal would also solve this case. The more complicated the sequence, the more RxJS pays off.',
      ],
    },
    {
      title: 'Traps at the transitions',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, Subject } from 'rxjs';

const cold$ = new Observable<number>((o) => { console.log('request sent'); o.next(1); });

@Component({
  selector: 'app-root',
  template: \`
    <p>{{ a() }} {{ b() }} broken: {{ read() }}</p>
    <button type="button" (click)="threeTimes()">Three values</button>
    <button type="button" (click)="failing.error(failure)">Fail</button>
  \`,
})
export class App {
  // 1. Each toSignal is a separate subscription
  protected readonly a = toSignal(cold$);
  protected readonly b = toSignal(cold$);

  // 2. toObservable sees only the last value of a step
  private readonly n = signal(0);
  private readonly events = new Subject<number>();
  constructor() {
    toObservable(this.n).subscribe((v) => console.log('from signal', v));
    this.events.subscribe((v) => console.log('from subject', v));
  }
  protected threeTimes(): void {
    for (const v of [1, 2, 3]) { this.n.set(v); this.events.next(v); }
  }

  // 3. An error in the stream is thrown when reading
  protected readonly failure = new Error('connection lost');
  protected readonly failing = new Subject<string>();
  private readonly message = toSignal(this.failing, { initialValue: 'fine' });
  protected read(): string {
    try { return this.message(); } catch (e) { return (e as Error).message; }
  }
}`,
      output: `console: request sent
console: request sent
console: from signal 0
1 1 broken: fine
[Three values] [Fail]
→ click "Three values"
console: from subject 1
console: from subject 2
console: from subject 3
console: from signal 3
→ click "Fail"
1 1 broken: connection lost`,
      runnable: true,
      steps: [
        'Two `toSignal` on a cold observable send two requests. Call it once, and use the signal several times.',
        'The signal passes on only the 3, and the subject all three values. Where every event counts, such as clicks or messages, a signal is the wrong transport.',
        'After an error, the stream has ended, and every reading throws. Handle errors before with `catchError`.',
        'Never call `toSignal` in a `computed` or a method of the template: every call would create a new subscription.',
      ],
    },
  ],
  lineByLine: [
    { code: 'toSignal(source$, { initialValue: 0 })', note: 'No `undefined`, as there is a value at once.' },
    { code: 'toObservable(this.term)', note: 'Every settled value of the signal as a stream.' },
    { code: 'switchMap((t) => search(t))', note: 'Only the last request counts.' },
    { code: 'rxResource({ params, stream })', note: 'Resource for an observable.' },
  ],
  realWorld: [
    'Usual division: signals for state in components and stores, RxJS for HTTP sequences, WebSockets and complicated events.',
    'Forms: `toSignal(form.valueChanges)` brings values into `computed`.',
    'The Angular team makes RxJS optional step by step. Simple applications do without it.',
  ],
  mistakes: [
    { mistake: '`BehaviorSubject` for simple component state.', fix: 'Use `signal`.' },
    { mistake: 'Signals as an event bus.', fix: 'Equal and quickly successive values get lost. Use `output` or `Subject`.' },
    { mistake: '`toSignal` in a method.', fix: 'Once as a field.' },
    { mistake: 'Rebuilding `switchMap` with effects and flags.', fix: 'Use `resource` or RxJS.' },
    { mistake: 'Converting back and forth several times.', fix: 'One change at the edge is enough.' },
  ],
  bestPractices: [
    'Question 1: is there always a current value? Then use a signal.',
    'Question 2: do time, order or cancellation matter? Then use RxJS or `resource`.',
    'Convert at the edge: observable inside the service, signal outside.',
    'Handle errors before `toSignal`.',
    'Mark observables with `$` at the end of the name.',
  ],
  interview: [
    { level: 'beginner', question: 'When do you use a signal and when an observable?', answer: 'A signal for state that always has a current value: opened or closed, a list, a total. An observable for events over time: typing with a delay, messages of a server, several requests in a certain order. Often both work together: the result of a stream is converted to a signal for the template with `toSignal`.' },
    { level: 'beginner', question: 'What does toSignal() do?', answer: 'It subscribes to an observable and returns a signal with the latest value. When the component is destroyed, it unsubscribes by itself. Until the first value, the signal is `undefined`, unless you specify an `initialValue`. So you can use data from `HttpClient` in templates and `computed` without the async pipe.' },
    { level: 'intermediate', question: 'Why may toObservable() not emit every value that was set on a signal?', answer: 'It observes the signal with an effect, and effects run later and only once for several changes. If a signal is set to 1, 2 and 3 in succession, only the 3 is seen. For state this is desired, because only the final result counts. For events, where each one is important, use a `Subject` or an output.' },
    { level: 'intermediate', question: 'What is requireSync in toSignal?', answer: 'It says that the observable delivers a value immediately upon subscribing, as `BehaviorSubject`, `of` or streams with `startWith` do. The type then contains no `undefined`, and no initial value is necessary. If no value comes immediately, Angular throws an error. With `toObservable`, it does not work, because that delivers asynchronously.' },
    { level: 'advanced', question: 'What is a glitch, and how do signals and combineLatest behave in that regard?', answer: 'A glitch is a short-lived contradictory intermediate state. With `combineLatest`, every source triggers its own emission: if two change in succession, a combination of new and old appears in between, and dependent requests are possibly sent twice. One helps oneself with `debounceTime(0)` or a common source. Signals only mark dependents as outdated and calculate when reading, so always with consistent values. In return, they cannot represent intermediate states if you need them, such as for a log of all changes.' },
    { level: 'scenario', question: 'A chat shows messages from a WebSocket. Which parts are signals and which are RxJS?', answer: 'The connection is a stream: receiving, reconnecting with increasing waiting time (`retry`), heartbeat, ending. This is done by RxJS in a service. The list of messages is state: a private signal to which each message is added with `update` in a `subscribe` with `takeUntilDestroyed`. Do not use `toSignal` directly on the stream, since with quick messages only the latest would be seen, not all. `scan` before `toSignal` would be right, as it collects. The state of the connection is also a signal. "Is typing" needs `debounceTime` and `switchMap`. The component sees only signals and methods.' },
    { level: 'production', question: 'How would you migrate a codebase that uses BehaviorSubjects everywhere to signals?', answer: 'Step by step, from the edge. First in components: replace `async` pipes and `subscribe` for pure display by `toSignal`. Then replace local `BehaviorSubject` by `signal` and `combineLatest` with `map` by `computed`. In services, offer both for a transition: the signal as the source and `toObservable` for old users. Streams with time logic remain. Watch out for differences: equal values no longer trigger anything, and changes are collected. Tests that expect every emission must be adapted. The goal is not zero RxJS, but the right tool at each place.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Assign', task: 'Decide for ten cases between signal, observable and resource.', expected: 'Each with a reason: current value, time, or loading.' },
    { level: 'intermediate', title: 'Form total', task: 'Show the total of a reactive form with `toSignal` and `computed`.', expected: 'It is right even before the first input.' },
    { level: 'advanced', title: 'Live prices', task: 'Build a service that receives prices as a stream, combines them every 500 ms and offers them as a signal.', expected: 'At 100 messages per second, the page updates at most twice per second.' },
  ],
  quiz: [
    { question: 'Which tool delays typing by 300 ms most naturally?', options: ['computed', 'debounceTime', 'linkedSignal', 'asReadonly'], answer: 1, explanation: 'Time is the strength of RxJS.' },
    { question: 'What does toSignal(x$) return before the first value?', options: ['null', 'undefined', 'An error', 'An empty text'], answer: 1, explanation: 'Unless you specify initialValue.' },
    { question: 'Three set() in a row: how many values does toObservable deliver?', options: ['3', '1', '0', 'It is random'], answer: 1, explanation: 'Only the settled value is passed on.' },
  ],
  diagrams: ['angular-signals'],
};
