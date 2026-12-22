import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'sharereplay',
  title: 'shareReplay',
  level: 'intermediate',
  minutes: 15,
  summary: 'Sharing one result among several subscribers: caching, the difference from share, refCount, and the trap of sources that never end.',

  definition: [
    '`shareReplay(1)` subscribes to the source once, distributes the values to all subscribers and gives late ones the last value.',
  ],
  why: [
    'Two places in the template or in several components should not send the same request twice.',
  ],
  internals: [
    'The first subscription starts the source. All further ones receive the stored value and the following ones.',
    'If the source ends, the result stays stored. For HTTP requests, this is a simple cache.',
    'An error is not stored. The next subscription starts the source again.',
    'With `shareReplay(1)`, `refCount` is `false`: the subscription to the source is kept even if nobody is listening any more. For `interval` or a WebSocket, this is a leak.',
    '`shareReplay({ bufferSize: 1, refCount: true })` ends the source when the last subscriber leaves, as long as it has not yet ended.',
    '`share()` distributes without memory.',
    'The stream must be stored, for example in a field. If a method creates a new one with each call, nothing is shared.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { interval, map, shareReplay } from 'rxjs';

@Service()
export class Reference {
  private readonly http = inject(HttpClient);
  readonly countries$ = this.http.get<string[]>('/api/countries').pipe(shareReplay(1));                       // ends on its own
  readonly clock$ = interval(1000).pipe(map(() => Date.now()), shareReplay({ bufferSize: 1, refCount: true })); // never ends
}`,
    },
  ],
  examples: [
    {
      title: 'One request for all',
      level: 'beginner',
      language: 'typescript',
      filename: 'share-replay.ts',
      code: `import { defer, delay, of, shareReplay } from 'rxjs';

const request$ = defer(() => { console.log('GET /countries'); return of(['IN', 'DE']).pipe(delay(10)); });
const countries$ = request$.pipe(shareReplay(1));

countries$.subscribe((c) => console.log('A', c.join()));
countries$.subscribe((c) => console.log('B', c.join()));
setTimeout(() => countries$.subscribe((c) => console.log('late', c.join())), 50);`,
      output: `GET /countries
A IN,DE
B IN,DE
late IN,DE`,
      runnable: true,
      steps: [
        'The request is sent once, although there are three subscriptions.',
        'The late subscriber immediately receives the stored result.',
      ],
    },
    {
      title: 'The effect of refCount',
      level: 'intermediate',
      language: 'typescript',
      filename: 'ref-count.ts',
      code: `import { Observable, share, shareReplay } from 'rxjs';

const source = (name: string): Observable<number> => new Observable((subscriber) => {
  console.log(name, 'on');
  let n = 0;
  const id = setInterval(() => subscriber.next(++n), 10);
  return () => { clearInterval(id); console.log(name, 'off'); };
});

const keeps$ = source('keeps').pipe(shareReplay(1));                                        // refCount: false
const ends$ = source('ends').pipe(shareReplay({ bufferSize: 1, refCount: true }));
const plain$ = source('share').pipe(share());

for (const s of [keeps$, ends$, plain$]) {
  const subscription = s.subscribe();
  setTimeout(() => subscription.unsubscribe(), 25);
}
setTimeout(() => {
  console.log('new subscribers');
  keeps$.subscribe((v) => { if (v < 6) console.log('keeps', v); });
  const e = ends$.subscribe((v) => console.log('ends', v));
  setTimeout(() => e.unsubscribe(), 15);
}, 45);`,
      output: `keeps on
ends on
share on
ends off
share off
new subscribers
keeps 4
ends on
keeps 5
ends 1
ends off`,
      runnable: true,
      steps: [
        '`keeps` is never switched off. The new subscriber immediately receives the value 4, because the source continued running.',
        '`ends` was switched off and starts again at 1.',
        'For requests that end on their own, the difference hardly matters. For all others, use `refCount: true`.',
      ],
    },
    {
      title: 'A cache with expiry and reloading',
      level: 'advanced',
      language: 'typescript',
      filename: 'cache.ts',
      code: `import { Observable, Subject, defer, delay, of, shareReplay, startWith, switchMap, throwError, timer, share, ReplaySubject, catchError } from 'rxjs';

let version = 0;
const load$ = defer(() => { console.log('request', ++version); return version === 3 ? throwError(() => new Error('503')) : of('version ' + version).pipe(delay(10)); });

/** Keeps the result for a time. After that, the next subscription loads again. */
export function cacheFor<T>(ms: number) {
  return (source$: Observable<T>): Observable<T> => source$.pipe(share({
    connector: () => new ReplaySubject<T>(1),
    resetOnComplete: () => timer(ms),
    resetOnError: true,                         // do not store errors
    resetOnRefCountZero: false,
  }));
}

const cached$ = load$.pipe(cacheFor(100));
const read = (name: string, at: number) =>
  setTimeout(() => cached$.pipe(catchError((e: Error) => of('error ' + e.message))).subscribe((v) => console.log(name, v)), at);
read('0 ms', 0);
read('50 ms', 50);
read('150 ms', 150);          // expired
read('300 ms', 300);          // fails
read('320 ms', 320);          // tries again immediately

// Reload on demand
const reload = new Subject<void>();
let count = 0;
const list$ = reload.pipe(startWith(undefined), switchMap(() => of('list ' + ++count)), shareReplay({ bufferSize: 1, refCount: true }));
list$.subscribe((v) => console.log('one:', v));
list$.subscribe((v) => console.log('two:', v));
reload.next();`,
      output: `one: list 1
two: list 1
one: list 2
two: list 2
request 1
0 ms version 1
→ wait 400 ms
50 ms version 1
request 2
150 ms version 2
request 3
300 ms error 503
request 4
320 ms version 4`,
      runnable: true,
      steps: [
        '`share` with options is the more general form. `shareReplay` is a preset of it.',
        '`resetOnComplete: () => timer(ms)` keeps the result for a limited time.',
        'Errors are not kept, so the next call tries again.',
        '`reload` triggers a new request for all current subscribers.',
      ],
    },
  ],
  lineByLine: [
    { code: 'shareReplay(1)', note: 'Shares and remembers the last value.' },
    { code: '{ bufferSize: 1, refCount: true }', note: 'Ends the source when nobody is listening.' },
    { code: 'share()', note: 'Shares without memory.' },
    { code: 'share({ resetOnComplete: () => timer(ms) })', note: 'Cache with an expiry.' },
  ],
  realWorld: [
    'Reference data such as countries and currencies.',
    'Configuration that is read in many places.',
    'A live connection that several components use together.',
  ],
  mistakes: [
    { mistake: '`shareReplay(1)` on `interval`, a WebSocket or a store.', fix: 'The source is never ended. Use `refCount: true`.' },
    { mistake: 'Creating the stream in a method for each call.', fix: 'Nothing is shared. Store it in a field or a map.' },
    { mistake: 'Caching data of a user and keeping it after a logout.', fix: 'Empty the cache.' },
    { mistake: 'Operators that depend on the subscriber before `shareReplay`.', fix: 'They apply to all. Place them after it.' },
  ],
  bestPractices: [
    'Always state `refCount` explicitly.',
    'Plan when the cache expires or is renewed.',
    'Use HTTP caching in addition.',
    'Consider a service with a resource or signal as a simpler store.',
    'Test that only one request is sent.',
  ],
  interview: [
    { level: 'beginner', question: 'What is shareReplay used for?', answer: 'Several subscribers should use the same result without executing the source again, and late ones should immediately receive the last value. A typical example is a request for reference data that many components need.' },
    { level: 'beginner', question: 'What is the difference between share and shareReplay?', answer: 'Both share one subscription to the source. `share` has no memory, so late subscribers receive only future values. `shareReplay(1)` additionally delivers the last value, even if the source has already ended.' },
    { level: 'intermediate', question: 'What does refCount mean?', answer: 'The number of current subscribers is counted. With `refCount: true`, the subscription to the source is ended when the number reaches zero. With `false`, it remains until the source itself ends. For endless sources, `true` is important so that timers and connections do not continue.' },
    { level: 'intermediate', question: 'What happens with shareReplay when the source fails?', answer: 'All current subscribers receive the error. It is not stored, so the next subscription starts the source anew. This is desirable for a cache: a temporary error does not block permanently. To try automatically, place `retry` before `shareReplay`.' },
    { level: 'advanced', question: 'Design a cache for requests with parameters with RxJS. What must be considered?', answer: 'A `Map` from the key to the shared Observable: if it is missing, create it with `shareReplay({ bufferSize: 1, refCount: false })`. So simultaneous calls with the same key share one request. Consider: an expiry, an upper limit for the number of entries, removal on error, targeted invalidation after changes, emptying on logout, and that the key contains all parameters in a fixed order. Nobody may change the delivered objects. It is often simpler to use the HTTP cache with `ETag`, or a library for server state, instead of building all this yourself.' },
    { level: 'scenario', question: 'In the network tab, the same request appears three times although the service method uses shareReplay. Why?', answer: 'The method `getCountries()` creates a new chain at each call, and each has its own memory. Store the Observable once in a field, or per parameter in a map, and return the same one. Another reason would be an error in the first attempt, which is not cached, or several instances of the service because of `providers` in components. Check with a log in the constructor and with a test that calls the method twice and expects one request.' },
    { level: 'production', question: 'After opening a trading page many times, the browser sends more and more messages over the live connection. In the code, there is shareReplay(1). Analyse it.', answer: '`shareReplay(1)` keeps the subscription to the source, even when all components have unsubscribed. If each visit creates a new stream, for example because the service is provided in the component or depends on parameters, the old ones continue. Change to `refCount: true`, and share one stream in the root service. With fast switching, a short delay for ending is useful: `share({ resetOnRefCountZero: () => timer(5000) })`. Check the number of open subscriptions on the server, limit them per user, and write a test that opens and closes and counts the active sources.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Reference data', task: 'Build a service that loads countries once, and use it in three components.', expected: 'Exactly one request is sent.' },
    { level: 'intermediate', title: 'Cache with parameters', task: 'Build a cache per id with an expiry and targeted invalidation.', expected: 'Tests prove sharing, expiry and behaviour after errors.' },
    { level: 'advanced', title: 'Live connection', task: 'Share a connection that closes five seconds after the last subscriber.', expected: 'Quick switching does not create a new connection.' },
  ],
  quiz: [
    { question: 'What does shareReplay(1) do with an interval when nobody is listening any more?', options: ['It pauses', 'The interval keeps running', 'It ends', 'It starts again'], answer: 1, explanation: 'Without `refCount: true`, the subscription is kept.' },
    { question: 'Is an error stored by shareReplay?', options: ['Yes, forever', 'No, the next subscription starts again', 'Only for one minute', 'Only with refCount'], answer: 1, explanation: 'A temporary error therefore does not block permanently.' },
    { question: 'Why does shareReplay in a method called several times not help?', options: ['It is deprecated', 'Each call creates its own stream', 'It works only in components', 'It needs a timer'], answer: 1, explanation: 'Store the stream once.' },
  ],
  diagrams: [],
};
