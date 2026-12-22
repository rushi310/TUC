import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'observable',
  title: 'Observable',
  level: 'intermediate',
  minutes: 25,
  summary: 'The basic building block of RxJS: a lazy source that can deliver any number of values over time, with the difference between cold and hot.',

  definition: [
    'An Observable describes a source of values. It delivers zero, one or many values over time, and may end with success or an error.',
    'It is lazy: without a subscriber, nothing happens.',
  ],
  why: [
    'A function returns one value immediately, a promise one value later. For clicks, messages or progress, a type is needed that delivers many values later.',
    'Values from all these sources can be processed with the same operators.',
  ],
  internals: [
    '`subscribe()` runs the function with which the Observable was created. Each subscriber starts its own run. This is called cold.',
    'With a hot source, the values arise independently of the subscribers, for example mouse clicks or a `Subject`. Whoever subscribes later misses the earlier ones.',
    'The order is: any number of `next`, then at most one `error` or one `complete`. Nothing follows after that.',
    'An Observable can deliver synchronously or asynchronously. `of(1, 2)` delivers during the call of `subscribe()`.',
    'The function returns what has to be cleaned up, for example stopping a timer.',
    'Variables that hold Observables often get a `$` at the end by convention.',
  ],
  syntax: [
    {
      title: 'Creating Observables',
      level: 'beginner',
      language: 'typescript',
      code: `import { EMPTY, Observable, defer, from, fromEvent, interval, of, throwError, timer } from 'rxjs';

const a = of(1, 2, 3);                          // these values, then end
const b = from([1, 2, 3]);                      // from a list, a promise or an iterable
const c = interval(1000);                       // 0, 1, 2 ... every second
const d = timer(500);                           // one value after 500 ms
const e = defer(() => of(Date.now()));          // created anew for each subscriber
const f = throwError(() => new Error('no'));    // only an error
const g = EMPTY;                                // ends immediately
const h = (button: HTMLElement) => fromEvent(button, 'click');
const i = new Observable<number>((subscriber) => { subscriber.next(1); subscriber.complete(); });`,
    },
  ],
  examples: [
    {
      title: 'Nothing happens without a subscriber',
      level: 'beginner',
      language: 'typescript',
      filename: 'observable.ts',
      code: `import { Observable } from 'rxjs';

const numbers$ = new Observable<number>((subscriber) => {
  console.log('start');
  subscriber.next(1);
  subscriber.next(2);
  subscriber.complete();
  subscriber.next(3);                    // has no effect after the end
});

console.log('created');
numbers$.subscribe({ next: (n) => console.log('A', n), complete: () => console.log('A end') });
numbers$.subscribe((n) => console.log('B', n));
console.log('after subscribing');`,
      output: `created
start
A 1
A 2
A end
start
B 1
B 2
after subscribing`,
      runnable: true,
      steps: [
        'Creating the Observable does not run the function.',
        'Each subscriber starts it anew: "start" appears twice.',
        'This source delivers synchronously, so "after subscribing" comes last.',
        'After `complete()`, further values are ignored.',
      ],
    },
    {
      title: 'Cold and hot',
      level: 'intermediate',
      language: 'typescript',
      filename: 'cold-hot.ts',
      code: `import { Observable, Subject, share, timer } from 'rxjs';

// Cold: each subscriber triggers its own request
const request$ = new Observable<string>((subscriber) => {
  console.log('request sent');
  const id = setTimeout(() => { subscriber.next('data'); subscriber.complete(); }, 10);
  return () => clearTimeout(id);
});
request$.subscribe((v) => console.log('first', v));
request$.subscribe((v) => console.log('second', v));

// Made hot: one request for all current subscribers
const shared$ = request$.pipe(share());
shared$.subscribe((v) => console.log('shared one', v));
shared$.subscribe((v) => console.log('shared two', v));

// Hot from the start: late subscribers miss earlier values
const news = new Subject<string>();
news.subscribe((v) => console.log('early reader', v));
news.next('monday');
news.subscribe((v) => console.log('late reader', v));
news.next('tuesday');
timer(20).subscribe(() => console.log('done'));`,
      output: `request sent
request sent
request sent
early reader monday
early reader tuesday
late reader tuesday
first data
second data
shared one data
shared two data
done`,
      runnable: true,
      steps: [
        'The two direct subscribers cause two requests, the two shared ones together only one.',
        '`Subject` is hot: "monday" had already been sent when the late reader subscribed.',
        '`HttpClient` delivers cold Observables. Two `async` pipes on the same one send two requests.',
      ],
    },
    {
      title: 'An own source with cleaning up',
      level: 'advanced',
      language: 'typescript',
      filename: 'source.ts',
      code: `import { Observable, retry, take } from 'rxjs';

interface Socket { onmessage?: (text: string) => void; onerror?: (e: Error) => void; close(): void; }

/** Plays a connection that sends every 10 ms and breaks once. */
let connections = 0;
function connect(): Socket {
  const number = ++connections;
  console.log('connection', number, 'opened');
  let count = 0;
  const socket: Socket = { close: () => { clearInterval(id); console.log('connection', number, 'closed'); } };
  const id = setInterval(() => {
    count++;
    if (number === 1 && count === 2) socket.onerror?.(new Error('interrupted'));
    else socket.onmessage?.(\`\${number}.\${count}\`);
  }, 10);
  return socket;
}

export function messages(): Observable<string> {
  return new Observable<string>((subscriber) => {
    const socket = connect();
    socket.onmessage = (text) => subscriber.next(text);
    socket.onerror = (error) => subscriber.error(error);
    return () => socket.close();              // on unsubscribing, error and end
  });
}

messages().pipe(retry(1), take(3)).subscribe({ next: (m) => console.log('message', m), complete: () => console.log('end') });`,
      output: `connection 1 opened
message 1.1
connection 1 closed
connection 2 opened
message 2.1
message 2.2
end
connection 2 closed
→ wait 50 ms
(no change)`,
      runnable: true,
      steps: [
        'The connection is opened on subscribing and not when calling `messages()`.',
        'After the error, `retry` subscribes again. This creates a new connection because the source is cold.',
        'The returned function closes the connection in all cases. Without it, it would remain open.',
        '`take(3)` ends after three messages and thereby triggers the cleaning up.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new Observable((subscriber) => { ... })', note: 'The function runs for each subscriber.' },
    { code: 'subscriber.next(value)', note: 'Sends a value.' },
    { code: 'return () => socket.close()', note: 'Cleans up when the subscription ends.' },
    { code: 'share()', note: 'Several subscribers share one run.' },
  ],
  realWorld: [
    '`HttpClient`, the router and Reactive Forms deliver Observables.',
    'WebSocket messages and sensor values are streams without a fixed end.',
    'Server-Sent Events can be wrapped in an own Observable.',
  ],
  mistakes: [
    { mistake: 'Expecting that calling a function that returns an Observable does something.', fix: 'Only subscribing starts it.' },
    { mistake: 'Subscribing several times to a cold source.', fix: 'Each time, the work is done again. Share it with `share` or store the result.' },
    { mistake: 'An own Observable without cleaning up.', fix: 'Timers and connections continue. Return a function.' },
    { mistake: 'Assuming that everything is asynchronous.', fix: '`of` and `from` with a list deliver synchronously.' },
  ],
  bestPractices: [
    'Use ready-made creation functions before `new Observable`.',
    'Always return a cleanup function.',
    'Name streams consistently, for example with `$`.',
    'Convert to a signal at the edge of the component.',
    'State whether a source completes.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an Observable?', answer: 'A description of a source that can deliver several values over time. It becomes active only when somebody subscribes. It informs the subscriber about values, about an error or about the end.' },
    { level: 'beginner', question: 'What is the difference between an Observable and a promise?', answer: 'A promise starts immediately, delivers exactly one result and cannot be cancelled. An Observable starts on subscribing, can deliver any number of values, can be cancelled by unsubscribing and has operators for processing.' },
    { level: 'intermediate', question: 'What do cold and hot mean?', answer: 'With a cold Observable, each subscriber starts its own run and receives all values, for example an HTTP request. With a hot one, the source exists independently, for example clicks, and subscribers receive only values from the moment of subscribing. `share()` turns a cold into a shared one.' },
    { level: 'intermediate', question: 'When do you write new Observable yourself?', answer: 'If an interface with callbacks has no suitable creation function, for example a library for maps or a WebSocket. It is important to pass on errors with `error`, report the end with `complete` and return a function for cleaning up. For DOM events there is `fromEvent`, for promises `from`.' },
    { level: 'advanced', question: 'Is an Observable synchronous or asynchronous, and where does this matter?', answer: 'It depends on the source. `of(1)` delivers during `subscribe()`, a timer later. If code relies on the assignment `const sub = obs.subscribe(() => sub.unsubscribe())`, it fails with a synchronous source, since `sub` does not exist yet. `take(1)` is safe. Another example is `toSignal(obs, { requireSync: true })`, which demands a synchronous first value, as a `BehaviorSubject` delivers. `observeOn` or `delay(0)` force later delivery.' },
    { level: 'scenario', question: 'A colleague\'s function saveOrder() returns an Observable. Calling it has no effect, but there is also no error. What do you tell them?', answer: 'The Observable is only a description, and nobody subscribes. In the component, it must be subscribed to, or converted with `firstValueFrom` and awaited. Explain the difference from a promise, which starts immediately. To avoid this in the team, there is a lint rule that reports Observables that are not used, or the service returns a promise for actions that deliver exactly one result. Also note that two subscriptions would save twice.' },
    { level: 'production', question: 'In production, the number of open connections on the server grows until it fails. The frontend uses a self-written Observable for Server-Sent Events. What do you check?', answer: 'First, whether the function returns a cleanup that calls `close()` on the `EventSource`. Then whether each component subscribes and unsubscribes when destroyed, and whether several components open their own connection because the source is cold. Solution: `takeUntilDestroyed()`, and in a central service `share()` or `shareReplay` with `refCount: true`. With repetition after errors, the old connection must be closed first. Measure open connections per user before and after, and limit them on the server.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Countdown', task: 'Write an Observable that counts down from 5 to 0 and ends.', expected: 'Unsubscribing stops the timer.' },
    { level: 'intermediate', title: 'Wrapping an interface', task: 'Wrap `navigator.geolocation.watchPosition` with an error path and cleaning up.', expected: 'After unsubscribing, `clearWatch` is called.' },
    { level: 'advanced', title: 'Shared source', task: 'Build a service that shares one connection among all subscribers and closes it with the last one.', expected: 'Ten subscribers lead to exactly one connection.' },
  ],
  quiz: [
    { question: 'What happens when an Observable is created?', options: ['The request is sent', 'Nothing, until somebody subscribes', 'It delivers the first value', 'It waits a second'], answer: 1, explanation: 'It is only a description.' },
    { question: 'How many requests do two subscriptions to http.get() cause?', options: ['0', '1', '2', 'It depends on the browser'], answer: 2, explanation: 'The Observable is cold, so each subscription starts its own run.' },
    { question: 'What can follow after complete?', options: ['Nothing', 'Further values', 'An error', 'Another complete'], answer: 0, explanation: 'The stream is finished.' },
  ],
  diagrams: ['rxjs-observable'],
};
