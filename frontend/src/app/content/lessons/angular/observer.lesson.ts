import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'observer',
  title: 'Observer',
  level: 'intermediate',
  minutes: 15,
  summary: 'The receiver of an Observable: the callbacks next, error and complete, and what happens if one is missing.',

  definition: [
    'An observer is an object with up to three functions: `next` for each value, `error` for an error and `complete` for the end.',
    'All three are optional. This is called a partial observer.',
  ],
  why: [
    'The source and the processing are separated. The same source can have very different receivers.',
  ],
  internals: [
    '`subscribe(fn)` is the short form for `subscribe({ next: fn })`.',
    'After `error` or `complete`, no function is called any more.',
    'If `error` is missing, RxJS throws the error later, outside the stream. In Angular, it ends up in the global error handling.',
    'An error thrown inside `next` does not go to `error` of the same observer, but is also reported globally.',
    'The notation with several arguments, `subscribe(next, error, complete)`, is deprecated. Use the object.',
    'A `Subject` is an observer itself and can be passed to `subscribe()`.',
    '`complete` does not arrive when unsubscribing. Use `finalize` for work that must always be done.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { Observer, Subject, of } from 'rxjs';

of(1, 2).subscribe((value) => console.log(value));                 // only next
of(1, 2).subscribe({ next: console.log, error: console.error, complete: () => console.log('end') });

const full: Observer<number> = { next: () => {}, error: () => {}, complete: () => {} };
of(1).subscribe(full);

const target = new Subject<number>();
of(1, 2).subscribe(target);                                        // passes everything on`,
    },
  ],
  examples: [
    {
      title: 'Three kinds of messages',
      level: 'beginner',
      language: 'typescript',
      filename: 'observer.ts',
      code: `import { concat, of, throwError } from 'rxjs';

const good$ = of('a', 'b');
const bad$ = concat(of('a'), throwError(() => new Error('broken')), of('never'));

const observer = (name: string) => ({
  next: (value: string) => console.log(name, 'next', value),
  error: (error: Error) => console.log(name, 'error', error.message),
  complete: () => console.log(name, 'complete'),
});

good$.subscribe(observer('good'));
bad$.subscribe(observer('bad'));`,
      output: `good next a
good next b
good complete
bad next a
bad error broken`,
      runnable: true,
      steps: [
        'The good stream ends with `complete`, the faulty one with `error`. Both never occur together.',
        'After the error, "never" is no longer delivered.',
      ],
    },
    {
      title: 'Incomplete observers',
      level: 'intermediate',
      language: 'typescript',
      filename: 'partial.ts',
      code: `import { config, of, throwError, map } from 'rxjs';

// Errors without a receiver: by default RxJS throws them later. Here they are made visible
config.onUnhandledError = (error: Error) => console.log('unhandled:', error.message);

throwError(() => new Error('no error function')).subscribe({ next: () => undefined });

of(1, 2).subscribe({
  next: (n) => { if (n === 1) throw new Error('thrown in next'); console.log('continues with', n); },
  error: () => console.log('is not called'),
});

of('{').pipe(map((text) => JSON.parse(text) as unknown)).subscribe({
  error: (error: Error) => console.log('from the operator:', error.name),
});
console.log('end of the file');`,
      output: `continues with 2
from the operator: SyntaxError
end of the file
unhandled: no error function
unhandled: thrown in next`,
      runnable: true,
      steps: [
        'Without an `error` function, the error is reported globally and later, so after "end of the file".',
        'An error within `next` belongs to the receiver and not to the source. `error` is not responsible for it.',
        'An error in an operator such as `map`, on the other hand, goes to `error` and ends the stream.',
        'Therefore risky work such as `JSON.parse` belongs in an operator.',
      ],
    },
    {
      title: 'finalize, and passing on to a Subject',
      level: 'advanced',
      language: 'typescript',
      filename: 'forward.ts',
      code: `import { BehaviorSubject, Observable, Subject, finalize, interval, take } from 'rxjs';

/** Reports start and end of any stream, whatever the reason for the end is. */
export function withLoading<T>(source$: Observable<T>, loading: BehaviorSubject<boolean>): Observable<T> {
  return new Observable<T>((subscriber) => {
    loading.next(true);
    return source$.pipe(finalize(() => loading.next(false))).subscribe(subscriber);   // passes on next, error, complete
  });
}

const loading = new BehaviorSubject(false);
loading.subscribe((v) => console.log('loading', v));

withLoading(interval(10).pipe(take(2)), loading).subscribe({ next: (n) => console.log('value', n), complete: () => console.log('complete') });

const bus = new Subject<number>();
bus.subscribe({ next: (n) => console.log('bus', n), complete: () => console.log('bus is finished') });
interval(10).pipe(take(1)).subscribe(bus);                       // also passes on complete!
bus.next(99);

const subscription = withLoading(interval(1000), loading).subscribe({ complete: () => console.log('never') });
setTimeout(() => subscription.unsubscribe(), 40);`,
      output: `loading false
loading true
bus 99
loading true
value 0
bus 0
bus is finished
value 1
complete
loading false
loading false`,
      runnable: true,
      steps: [
        '`finalize` runs on completion, on error and on unsubscribing. `complete` would not be called in the last case.',
        'A `Subject` that is passed as an observer also receives `complete`. After that, it can no longer be used.',
        'If the bus is to stay alive, pass only the values: `subscribe((v) => bus.next(v))`.',
        'The simple truth value is not correct with several simultaneous requests. A counter would be better.',
      ],
    },
  ],
  lineByLine: [
    { code: '{ next, error, complete }', note: 'The three possible callbacks.' },
    { code: 'subscribe((value) => ...)', note: 'Short form with only `next`.' },
    { code: 'finalize(() => ...)', note: 'Runs at every end, also on unsubscribing.' },
    { code: 'source$.subscribe(subject)', note: 'Passes on values, error and end.' },
  ],
  realWorld: [
    'HTTP calls use `next` for data and `error` for messages.',
    'Progress of uploads uses `next` for the percentage and `complete` for the end.',
    'Central error monitoring catches errors that no observer handles.',
  ],
  mistakes: [
    { mistake: '`subscribe(a, b, c)` with several functions.', fix: 'Deprecated. Use the object.' },
    { mistake: 'Ending the loading state in `complete`.', fix: 'With an error or cancellation, it remains. Use `finalize`.' },
    { mistake: 'Forgetting the `error` function for requests.', fix: 'The user learns nothing. Handle it or catch it before.' },
    { mistake: 'Passing a shared Subject directly as an observer.', fix: 'It is completed. Pass on only values.' },
  ],
  bestPractices: [
    'Use the object form as soon as more than `next` is needed.',
    'Keep the functions short and move the processing to operators.',
    'Handle errors before subscribing with `catchError`, or in `error`.',
    'Use `finalize` for cleaning up.',
    'Prefer signals or the async pipe to manual subscriptions.',
  ],
  interview: [
    { level: 'beginner', question: 'Which functions can an observer have?', answer: '`next`, which is called for each value, `error`, which receives an error and ends the stream, and `complete`, which reports the regular end. All are optional.' },
    { level: 'beginner', question: 'Can error and complete both be called?', answer: 'No. A stream ends in exactly one way, with an error or regularly, or not at all. After that, no further values arrive.' },
    { level: 'intermediate', question: 'What happens if an error occurs but the observer has no error function?', answer: 'RxJS reports it asynchronously as an unhandled error: it is thrown outside, by default through a timer. In the browser, it appears in the console, and Angular passes it on to the `ErrorHandler`. The stream has ended nevertheless.' },
    { level: 'intermediate', question: 'What is the difference between complete and finalize?', answer: '`complete` is a callback for the regular end only. `finalize` is an operator that runs at each end: regular, error or unsubscribing. It is therefore the right place for ending a loading indicator or releasing a resource.' },
    { level: 'advanced', question: 'Why does an exception thrown in next not reach the error callback of the same observer?', answer: 'The error callback is responsible for errors of the source and the operators. An exception in `next` is an error of the receiver. If it were passed on, one receiver could end the source for others. RxJS therefore reports it separately and goes on. In practice this means: processing that can fail belongs in operators such as `map`, where the error becomes part of the stream and can be handled with `catchError`.' },
    { level: 'scenario', question: 'After a network error, the loading indicator spins endlessly. The code is in the next callback. How do you correct it?', answer: 'In the event of an error, `next` and `complete` are not called. Set the loading state back with `finalize`, so that it also works with errors and cancellation. Add an `error` function with a message for the user. Better still, use `httpResource`, whose `isLoading()` takes care of this itself. Check other places with the same pattern, and write a test that answers with an error.' },
    { level: 'production', question: 'The monitoring shows thousands of "Unhandled error" reports without a useful origin. How do you proceed?', answer: 'They come from subscriptions without an `error` function, reported asynchronously, so the call stack no longer shows the place. Group by message and address, and look for the calls concerned. Introduce handling at the sources: services translate errors, an interceptor adds method, path and request id. A lint rule can require an error handling. `config.onUnhandledError` can collect remaining cases. Distinguish expected cases such as 401 and cancellation, which should not be reported. Afterwards watch whether the number falls.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Three outcomes', task: 'Write three streams: regular end, error, and one that never ends, with a common observer.', expected: 'The log shows the possible sequences.' },
    { level: 'intermediate', title: 'Loading indicator', task: 'Write an operator that counts running streams and shows an indicator as long as at least one is running.', expected: 'Errors and cancellation reduce the counter correctly.' },
    { level: 'advanced', title: 'Central treatment', task: 'Combine `config.onUnhandledError` with a report that contains no personal data.', expected: 'Unhandled errors are collected with their context.' },
  ],
  quiz: [
    { question: 'Which function is called on unsubscribing?', options: ['complete', 'error', 'next', 'None of the three'], answer: 3, explanation: 'Only the cleanup and `finalize` run.' },
    { question: 'Where does an error from map go?', options: ['To error of the observer', 'To complete', 'It is ignored', 'To next'], answer: 0, explanation: 'It becomes part of the stream and ends it.' },
    { question: 'Which form is deprecated?', options: ['subscribe(fn)', 'subscribe({ next })', 'subscribe(next, error, complete)', 'subscribe()'], answer: 2, explanation: 'Use an object for several functions.' },
  ],
  diagrams: ['rxjs-observable'],
};
