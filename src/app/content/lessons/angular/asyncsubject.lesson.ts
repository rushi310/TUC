import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'asyncsubject',
  title: 'AsyncSubject',
  level: 'intermediate',
  minutes: 10,
  summary: 'The Subject that delivers only the last value, and only at the end: behaviour, the relation to promises, and why it is rarely needed.',

  definition: [
    'An `AsyncSubject` delivers nothing until `complete()` is called. Then every subscriber receives the last value.',
    'Subscribers who come later also receive this value immediately.',
  ],
  why: [
    'It fits processes whose intermediate results do not matter, only the final result, which is to be available to everyone.',
  ],
  internals: [
    'Without `complete()`, nobody ever receives anything.',
    'If it ends without a value, subscribers receive only the end.',
    'With `error()`, they receive only the error, even if values were sent before.',
    'It behaves similarly to a promise: one result, which stays available.',
    'For a single Observable, the operators `last()`, `takeLast(1)` and `shareReplay(1)` usually do the same.',
  ],
  syntax: [
    {
      title: 'Creating',
      level: 'beginner',
      language: 'typescript',
      code: `import { AsyncSubject } from 'rxjs';

const result = new AsyncSubject<number>();
result.next(1);
result.next(2);
result.complete();                       // only now is 2 delivered
result.subscribe((n) => console.log(n));`,
    },
  ],
  examples: [
    {
      title: 'Only the last value',
      level: 'beginner',
      language: 'typescript',
      filename: 'async-subject.ts',
      code: `import { AsyncSubject } from 'rxjs';

const calculation = new AsyncSubject<string>();
calculation.subscribe({ next: (v) => console.log('early', v), complete: () => console.log('early end') });

calculation.next('10 %');
calculation.next('50 %');
calculation.next('result 42');
console.log('nothing delivered yet');
calculation.complete();

calculation.subscribe((v) => console.log('late', v));`,
      output: `nothing delivered yet
early result 42
early end
late result 42`,
      runnable: true,
      steps: [
        'The intermediate values are discarded.',
        '`complete()` triggers the delivery.',
        'A late subscriber receives the same result immediately.',
      ],
    },
    {
      title: 'Loading once for everyone',
      level: 'intermediate',
      language: 'typescript',
      filename: 'once.ts',
      code: `import { AsyncSubject, Observable, defer, delay, of } from 'rxjs';

const load$ = defer(() => { console.log('request'); return of({ version: 3 }).pipe(delay(20)); });

/** The first caller starts the request, all others receive the same result. */
export class ConfigService {
  private result?: AsyncSubject<{ version: number }>;
  get(): Observable<{ version: number }> {
    if (!this.result) {
      this.result = new AsyncSubject();
      load$.subscribe(this.result);              // passes on value, end and error
    }
    return this.result.asObservable();
  }
}

const config = new ConfigService();
config.get().subscribe((c) => console.log('A', c.version));
config.get().subscribe((c) => console.log('B', c.version));
setTimeout(() => config.get().subscribe((c) => console.log('late', c.version)), 40);`,
      output: `request
A 3
B 3
late 3`,
      runnable: true,
      steps: [
        'The request is sent once. The `AsyncSubject` distributes the result.',
        'A finished request delivers exactly one value and then the end, which fits this class exactly.',
        'If it fails, the error is stored as well, and each caller receives it. A repetition then needs a new `AsyncSubject`.',
        'The same in one line: `readonly config$ = load$.pipe(shareReplay(1))`.',
      ],
    },
    {
      title: 'Comparing with the alternatives',
      level: 'advanced',
      language: 'typescript',
      filename: 'compare.ts',
      code: `import { AsyncSubject, Observable, concat, firstValueFrom, from, last, of, shareReplay, throwError } from 'rxjs';

const show = (name: string, source$: Observable<unknown>) =>
  source$.subscribe({ next: (v) => console.log(name, 'value', v), error: (e: Error) => console.log(name, 'error', e.message), complete: () => console.log(name, 'end') });

const into = <T>(source$: Observable<T>): AsyncSubject<T> => { const s = new AsyncSubject<T>(); source$.subscribe(s); return s; };

show('async, values', into(of(1, 2, 3)));
show('async, empty', into(of()));
show('async, error after value', into(concat(of(1), throwError(() => new Error('broken')))));

show('last()', of(1, 2, 3).pipe(last()));
show('shareReplay', of(1, 2, 3).pipe(shareReplay(1)));          // delivers all three to the first subscriber

// With a promise, the result is also kept
const promise = firstValueFrom(of('once'));
show('promise', from(promise));`,
      output: `async, values value 3
async, values end
async, empty end
async, error after value error broken
last() value 3
last() end
shareReplay value 1
shareReplay value 2
shareReplay value 3
shareReplay end
promise value once
promise end`,
      runnable: true,
      steps: [
        'An error discards the values already sent. No partial result is delivered.',
        '`last()` delivers only the last value, but each subscription runs the source again.',
        '`shareReplay(1)` delivers intermediate values to early subscribers and only the last to late ones.',
        'For a single result, a promise is often the clearest choice.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new AsyncSubject<number>()', note: 'Waits for the end and delivers the last value.' },
    { code: 'result.complete()', note: 'Triggers the delivery.' },
    { code: 'load$.subscribe(this.result)', note: 'Connects a source with the Subject.' },
  ],
  realWorld: [
    'Earlier versions of libraries used it to cache a single result.',
    'Initialisations that happen once and on which many parts wait.',
    'In modern code, `shareReplay(1)`, promises and `resource` have mostly replaced it.',
  ],
  mistakes: [
    { mistake: 'Forgetting `complete()`.', fix: 'No subscriber ever receives anything.' },
    { mistake: 'Expecting intermediate values.', fix: 'Use `Subject` or `BehaviorSubject`.' },
    { mistake: 'Keeping an error forever.', fix: 'Create a new instance for a new attempt.' },
    { mistake: 'Using it only because it exists.', fix: 'Usually `shareReplay(1)` is better known and shorter.' },
  ],
  bestPractices: [
    'Know it in order to understand existing code.',
    'Prefer `shareReplay`, promises or `resource`.',
    'Always think about the error case.',
    'Document why it is used.',
    'Limit the lifetime of cached results.',
  ],
  interview: [
    { level: 'beginner', question: 'When does an AsyncSubject deliver its value?', answer: 'Only when `complete()` is called, and then only the last value sent. Later subscribers also receive it immediately. If it never completes, nothing arrives.' },
    { level: 'beginner', question: 'What is the difference between AsyncSubject and ReplaySubject(1)?', answer: '`ReplaySubject(1)` delivers each value immediately and additionally remembers the last. `AsyncSubject` delivers nothing during the process and only the last value at the end.' },
    { level: 'intermediate', question: 'What happens if an AsyncSubject ends with an error?', answer: 'Subscribers receive only the error and none of the values sent before. This also applies to later subscribers. For a new attempt, a new instance is necessary.' },
    { level: 'intermediate', question: 'What does an AsyncSubject have in common with a promise?', answer: 'Both have exactly one result that is available from a certain moment and is delivered to everyone, including late ones. Differences: the promise always delivers asynchronously, the `AsyncSubject` synchronously, and a promise cannot be rejected after a partial result either. With `AsyncSubject`, RxJS operators can be used directly.' },
    { level: 'advanced', question: 'Would you use an AsyncSubject in a new Angular application?', answer: 'Hardly ever. For loading once, `shareReplay({ bufferSize: 1, refCount: false })`, a promise that is kept, or `resource` in a service is more common and shows the intention better. It can be useful when an imperative interface with several progress messages is wrapped and only the last one matters, but there `last()` is also possible. In a review I would ask for a reason. Understanding it is nevertheless useful for existing code and for how earlier sharing operators work.' },
    { level: 'scenario', question: 'Several parts of the application wait at the start for an initialisation that is not finished because of an AsyncSubject. How do you look for the error?', answer: 'Waiting without an error points to a missing `complete()`. Check whether the source ends: a `BehaviorSubject` or a WebSocket never completes, an HTTP request does. Add `take(1)` or `first()` before the connection. Check whether an error is passed on or swallowed. Temporarily use `tap({ next, complete, error })` for the log. Then set a time limit with `timeout`, so that a message appears instead of waiting endlessly.' },
    { level: 'production', question: 'A configuration service caches its result in an AsyncSubject. After a short network failure at the start, the application remains unusable until it is reloaded. How do you improve this?', answer: 'The error is stored and delivered to every caller, although the network works again. Remove the instance on an error, so that the next call tries again, and add a few automatic repetitions with growing intervals. With `shareReplay`, errors are not cached, so the next subscription starts anew, or use a `resource` with `reload()`. Show a page with "Try again" instead of a blank one. A default configuration for unimportant values increases robustness. Test with a failure of the first request.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Observing the behaviour', task: 'Send five values and end once with `complete()` and once with `error()`.', expected: 'The log proves when which value arrives.' },
    { level: 'intermediate', title: 'Caching with a restart', task: 'Extend `ConfigService` so that an error is not kept.', expected: 'After a failed call, the next one triggers a new request.' },
    { level: 'advanced', title: 'Replacement', task: 'Replace an `AsyncSubject` in a service by `shareReplay` and by a promise.', expected: 'The tests pass for all three variants, and you state which you prefer and why.' },
  ],
  quiz: [
    { question: 'What does an AsyncSubject deliver without complete()?', options: ['The first value', 'The last value', 'Nothing', 'All values'], answer: 2, explanation: 'It waits for the end.' },
    { question: 'Which values arrive after next(1), next(2), complete()?', options: ['1 and 2', 'Only 2', 'Only 1', 'None'], answer: 1, explanation: 'Only the last value before the end.' },
    { question: 'What is the usual alternative in modern code?', options: ['shareReplay(1), a promise or resource', 'setInterval', 'EventEmitter', 'BehaviorSubject without a value'], answer: 0, explanation: 'They are better known and cover the same cases.' },
  ],
  diagrams: [],
};
