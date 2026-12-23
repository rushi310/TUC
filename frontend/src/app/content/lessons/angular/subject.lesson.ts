import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'subject',
  title: 'Subject',
  level: 'intermediate',
  minutes: 20,
  summary: 'Source and receiver in one: sending values by hand, distributing them to many subscribers, use as an event bus, and its limits.',

  definition: [
    'A `Subject` is an Observable into which you can send values yourself with `next()`.',
    'All subscribers receive the same value at the same time. This is called multicasting.',
  ],
  why: [
    'Sometimes there is no ready-made source: a click handler, a method of a service or a message from outside should start a stream.',
  ],
  internals: [
    'A `Subject` has no memory. Whoever subscribes later receives only future values.',
    '`next()` delivers synchronously to all subscribers, in the order in which they subscribed.',
    'After `complete()` or `error()`, the Subject is finished. Late subscribers receive the end or the error immediately.',
    '`asObservable()` gives out a view without `next()`, so that only the owner can send.',
    '`observed` states whether there is at least one subscriber.',
    'For state, a signal or a `BehaviorSubject` fits better. A Subject fits for events.',
  ],
  syntax: [
    {
      title: 'Sending and receiving',
      level: 'beginner',
      language: 'typescript',
      code: `import { Service } from '@angular/core';
import { Subject } from 'rxjs';

@Service()
export class Notifications {
  private readonly messages = new Subject<string>();
  readonly messages$ = this.messages.asObservable();      // outside: only read
  send(text: string): void { this.messages.next(text); }
}`,
    },
  ],
  examples: [
    {
      title: 'One value for many',
      level: 'beginner',
      language: 'typescript',
      filename: 'subject.ts',
      code: `import { Subject } from 'rxjs';

const clicks = new Subject<string>();
clicks.next('nobody hears this');

clicks.subscribe((v) => console.log('A', v));
clicks.next('first');
clicks.subscribe((v) => console.log('B', v));
clicks.next('second');

clicks.complete();
clicks.next('ignored');
clicks.subscribe({ next: (v) => console.log('C', v), complete: () => console.log('C: already finished') });`,
      output: `A first
A second
B second
C: already finished`,
      runnable: true,
      steps: [
        'The first value is lost because nobody has subscribed.',
        'B receives only values from the moment of its subscription.',
        'After `complete()`, nothing is sent any more.',
      ],
    },
    {
      title: 'An action stream in a component',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, delay, exhaustMap, of, tap } from 'rxjs';

@Service()
export class OrderApi {
  place(item: string): Observable<string> { console.log('POST', item); return of('order for ' + item).pipe(delay(200)); }
}

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="buy.next('lamp')">Buy</button> <p>{{ state() }}</p>\`,
})
export class App {
  private readonly api = inject(OrderApi);
  protected readonly buy = new Subject<string>();
  protected readonly state = signal('ready');

  constructor() {
    this.buy.pipe(
      tap(() => console.log('click')),
      exhaustMap((item) => this.api.place(item)),              // ignores clicks while a request is running
      takeUntilDestroyed(),
    ).subscribe((result) => this.state.set(result));
  }
}`,
      output: `[Buy]
ready
→ click "Buy"
console: click
console: POST lamp
→ click "Buy"
console: click
→ wait 200 ms
order for lamp`,
      runnable: true,
      steps: [
        'The Subject turns clicks into a stream. This allows operators such as `exhaustMap`.',
        'The second click arrives, but does not trigger another request.',
        'Without such operators, a simple method would be sufficient. Not every click needs a Subject.',
      ],
    },
    {
      title: 'A typed event bus, and its traps',
      level: 'advanced',
      language: 'typescript',
      filename: 'bus.ts',
      code: `import { Observable, Subject, filter, map } from 'rxjs';

interface Events { 'user.signedOut': { reason: string }; 'cart.changed': { count: number }; }
type Name = keyof Events;

export class EventBus {
  private readonly events = new Subject<{ [K in Name]: { name: K; data: Events[K] } }[Name]>();
  emit<K extends Name>(name: K, data: Events[K]): void { this.events.next({ name, data } as never); }
  on<K extends Name>(name: K): Observable<Events[K]> {
    return this.events.pipe(filter((e) => e.name === name), map((e) => e.data as Events[K]));
  }
}

const bus = new EventBus();
bus.on('cart.changed').subscribe(({ count }) => console.log('header shows', count));
bus.on('user.signedOut').subscribe(() => bus.emit('cart.changed', { count: 0 }));     // an event triggers another
bus.emit('cart.changed', { count: 2 });
bus.emit('user.signedOut', { reason: 'timeout' });
// @ts-expect-error  Property 'count' is missing
const wrong = () => bus.emit('cart.changed', {});
console.log(typeof wrong);

// Sending within a receiver: the second subscriber sees the values in reverse order
const numbers = new Subject<number>();
numbers.subscribe((n) => { if (n === 1) numbers.next(2); });
numbers.subscribe((n) => console.log('second subscriber', n));
numbers.next(1);`,
      output: `header shows 2
header shows 0
function
second subscriber 2
second subscriber 1`,
      runnable: true,
      steps: [
        'The interface connects each name with its data. Wrong names and data are reported when compiling.',
        'Because `next()` is synchronous, a nested `next()` runs before the first value has reached all. The second subscriber sees 2 before 1.',
        'An event bus makes it hard to recognise who reacts to what. Use it for few, truly global events.',
        'A service with clear methods and signals is usually easier to understand.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new Subject<string>()', note: 'Source without a start value and without memory.' },
    { code: 'subject.next(value)', note: 'Sends to all current subscribers.' },
    { code: 'asObservable()', note: 'Hides `next()` from others.' },
    { code: 'exhaustMap(...)', note: 'Processes the events of the Subject with a clear rule.' },
  ],
  realWorld: [
    'Click streams for saving, searching and ordering.',
    'Messages from a WebSocket are distributed to many components.',
    'Dialogs return their result through a Subject.',
  ],
  mistakes: [
    { mistake: 'Using a Subject for state.', fix: 'Late subscribers see nothing. Use a signal or a `BehaviorSubject`.' },
    { mistake: 'Making the Subject public.', fix: 'Every component can send or end it. Give out `asObservable()`.' },
    { mistake: 'Calling `error()` on a shared Subject.', fix: 'It is finished for all. Send the error as a value.' },
    { mistake: 'Subject plus subscribe only to call a method.', fix: 'Call the method directly.' },
  ],
  bestPractices: [
    'Keep the Subject private.',
    'Name it after the event, such as `saveClicked`.',
    'Use it if operators or several receivers are necessary.',
    'Use signals for state.',
    'Complete it when its owner ends.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a Subject?', answer: 'An Observable that is also an observer. With `next()` you send values yourself, and all subscribers receive them. It connects code without streams, such as a click handler, with RxJS.' },
    { level: 'beginner', question: 'Does a new subscriber receive earlier values of a Subject?', answer: 'No. A simple `Subject` has no memory. If the last value is to be delivered, use `BehaviorSubject`, for several earlier ones `ReplaySubject`.' },
    { level: 'intermediate', question: 'How do you prevent other classes from sending values into your Subject?', answer: 'Keep it `private` and give out only `subject.asObservable()`, or a signal from `toSignal`. Outside, only subscribing is then possible. Values are sent through methods of the owner, which can check and log.' },
    { level: 'intermediate', question: 'What is the difference between multicast and unicast?', answer: 'With unicast, each subscriber has its own run of the source, as with `of` or an HTTP request. With multicast, all share one run and receive the same value. A Subject is multicast. Operators such as `share` internally use a Subject to distribute a cold source.' },
    { level: 'advanced', question: 'What problems arise when next() is called again within a subscriber?', answer: '`next()` is synchronous, so the inner call runs completely before the outer one has reached all subscribers. Later subscribers then see the values in a different order. Cycles can lead to endless recursion. Solutions: avoid sending back, derive values instead of sending events, or deliver later with `observeOn(asapScheduler)`, which changes the timing. In Angular, signals with `computed` avoid such orders because the state is always consistent.' },
    { level: 'scenario', question: 'An application uses a global event bus with eighty event names, and nobody understands the flows any more. What do you suggest?', answer: 'Do not rebuild everything at once. First make it visible: log who sends and who receives. Group the events by topic. Those that actually transport state, such as "cartChanged", are replaced by a service with signals, which anyone can read at any time. Requests such as "saveNow" become method calls. Only true events with several independent receivers remain, typed and in the respective topic. New names need a reason in the review. Remove unused ones, and secure the important flows with tests before.' },
    { level: 'production', question: 'After some time, saving no longer works until the page is reloaded. The save clicks run through a Subject. What is the likely cause?', answer: 'An error in the chain has ended the stream. `catchError` is missing or is outside the inner request, so after the first failed saving, the subscription is closed, and further clicks have no effect. Put `catchError` inside `concatMap` or `exhaustMap`, and return a result object or `EMPTY`. Also check whether the Subject itself was ended by `error()` or by passing it directly as an observer. A test lets the first saving fail and expects the second to work. Report such errors to the monitoring.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Message service', task: 'Build a service that sends short messages, with a component that displays them for three seconds.', expected: 'Outside, nobody can call `next()`.' },
    { level: 'intermediate', title: 'Save button', task: 'Process save clicks with `exhaustMap`, including an error in the first attempt.', expected: 'After the error, saving works again.' },
    { level: 'advanced', title: 'Typed bus', task: 'Extend the event bus by `once()` and by a log of all events during development.', expected: 'Wrong names and data do not compile.' },
  ],
  quiz: [
    { question: 'What does a late subscriber of a Subject receive?', options: ['All values', 'The last value', 'Only future values', 'An error'], answer: 2, explanation: 'A plain Subject keeps no previous values, so a late subscriber only sees values emitted after it subscribes.' },
    { question: 'How do you give out a Subject safely?', options: ['With asObservable()', 'With public', 'With clone()', 'With complete()'], answer: 0, explanation: 'Then nobody outside can send.' },
    { question: 'What happens after subject.error(...)?', options: ['It continues', 'It is finished for all subscribers', 'Only one subscriber is affected', 'It restarts'], answer: 1, explanation: 'Further `next()` calls have no effect.' },
  ],
  diagrams: ['rxjs-observable'],
};
