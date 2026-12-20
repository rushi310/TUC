import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'rx-tap',
  title: 'tap',
  level: 'intermediate',
  minutes: 10,
  summary: 'Observing a stream without changing it: debugging, side effects in the right place, and the additional callbacks of tap.',

  definition: [
    '`tap` runs a function for each value and passes the value on unchanged.',
    'It is intended for side effects, such as logging or setting a loading state.',
  ],
  why: [
    'You want to see what happens in a chain without taking it apart.',
    'Side effects are visible in one place, and the other operators stay pure.',
  ],
  internals: [
    'The return value of the function is ignored.',
    '`tap` also accepts an object: `next`, `error`, `complete`, and additionally `subscribe`, `unsubscribe` and `finalize`.',
    'It runs only when somebody subscribes, and once per subscription.',
    'If the function throws an error, the stream ends with it.',
    'Objects are passed on by reference. Whoever changes them in `tap` also changes them for everybody after it.',
    '`tap` does not wait for asynchronous functions.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { of, tap } from 'rxjs';

of(1, 2).pipe(
  tap((n) => console.log('value', n)),
  tap({ subscribe: () => console.log('started'), error: (e: unknown) => console.log(e), complete: () => console.log('end') }),
);`,
    },
  ],
  examples: [
    {
      title: 'Looking into a chain',
      level: 'beginner',
      language: 'typescript',
      filename: 'tap.ts',
      code: `import { filter, map, of, tap } from 'rxjs';

of(1, 2, 3).pipe(
  tap((n) => console.log('in', n)),
  map((n) => n * 10),
  filter((n) => n > 10),
  tap((n) => n + 1000),                 // the return value has no effect
).subscribe((n) => console.log('  out', n));`,
      output: `in 1
in 2
  out 20
in 3
  out 30`,
      runnable: true,
      steps: [
        '`tap` shows every value before conversion, including those that are filtered later.',
        'The second `tap` returns something, but this is ignored.',
      ],
    },
    {
      title: 'Setting a loading state',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { Observable, catchError, delay, finalize, of, switchMap, tap, throwError, timer } from 'rxjs';

const load = (ok: boolean): Observable<string> =>
  ok ? of('data').pipe(delay(100)) : timer(100).pipe(switchMap(() => throwError(() => new Error('no connection'))));

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="run(true)">Good</button> <button type="button" (click)="run(false)">Bad</button>
    <p>{{ loading() ? 'loading' : 'idle' }}, {{ text() }}</p>
  \`,
})
export class App {
  protected readonly loading = signal(false);
  protected readonly text = signal('-');

  protected run(ok: boolean): void {
    load(ok).pipe(
      tap({ subscribe: () => this.loading.set(true), error: (e: Error) => console.log('report:', e.message) }),
      catchError(() => of('replacement')),
      finalize(() => this.loading.set(false)),
    ).subscribe((v) => this.text.set(v));
  }
}`,
      output: `[Good] [Bad]
idle, -
→ click "Good"
loading, -
→ wait 100 ms
idle, data
→ click "Bad"
loading, data
→ wait 100 ms
console: report: no connection
idle, replacement`,
      runnable: true,
      steps: [
        '`subscribe` in `tap` runs at the start of the subscription.',
        '`tap({ error })` reports the error and passes it on. Only `catchError` replaces it.',
        'The order is important: after `catchError`, `tap` would no longer see an error.',
        '`httpResource` offers loading and error state without these lines.',
      ],
    },
    {
      title: 'When tap goes wrong',
      level: 'advanced',
      language: 'typescript',
      filename: 'pitfalls.ts',
      code: `import { concatMap, map, of, shareReplay, tap, toArray } from 'rxjs';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// 1) Changing objects affects everyone
const original = { name: 'Lamp', price: 40 };
of(original).pipe(tap((p) => { p.price = 0; })).subscribe((p) => console.log('changed:', p.price, '| original:', original.price));

// 2) tap does not wait
of('a', 'b').pipe(tap(async (v) => { await wait(10); console.log('saved', v); }), toArray())
  .subscribe((all) => console.log('tap: continues immediately with', all.join()));

// 3) concatMap waits
of('c', 'd').pipe(concatMap(async (v) => { await wait(10); console.log('saved', v); return v; }), toArray())
  .subscribe((all) => console.log('concatMap: finished with', all.join()));

// 4) Once per subscription, unless the stream is shared
let runs = 0;
const value$ = of(1).pipe(tap(() => runs++), map((n) => n + 1));
value$.subscribe();
value$.subscribe();
const shared$ = value$.pipe(shareReplay(1));
shared$.subscribe();
shared$.subscribe();
console.log('runs', runs);`,
      output: `changed: 0 | original: 0
tap: continues immediately with a,b
runs 3
saved a
saved b
saved c
saved d
concatMap: finished with c,d`,
      runnable: true,
      steps: [
        'The change in `tap` also affects the original. Use `map` with a new object for changes.',
        'An `async` function in `tap` runs alongside. The stream does not wait, and its errors are lost.',
        'If something must be finished before continuing, use `concatMap`.',
        'The side effect ran for each direct subscription, with `shareReplay` only once for both.',
      ],
    },
  ],
  lineByLine: [
    { code: 'tap((n) => console.log(n))', note: 'Observes the value and passes it on.' },
    { code: 'tap({ subscribe, error, complete })', note: 'Reacts to start, error and end.' },
    { code: 'finalize(...)', note: 'Runs at every end.' },
    { code: 'concatMap(async ...)', note: 'If the stream has to wait.' },
  ],
  realWorld: [
    'Logging and measuring duration in interceptors.',
    'Writing an answer into a cache.',
    'Debugging complicated chains during development.',
  ],
  mistakes: [
    { mistake: 'Changing data in `tap`.', fix: 'Use `map` and return a new object.' },
    { mistake: 'Business logic hidden in several `tap`.', fix: 'Do it in the subscription or a method.' },
    { mistake: 'Leaving `console.log` in the code.', fix: 'Remove it, or use a switchable `debug` operator.' },
    { mistake: 'Asynchronous work in `tap`.', fix: 'Use `concatMap`.' },
  ],
  bestPractices: [
    'Use `tap` only for side effects, and as few as possible.',
    'One purpose per `tap`.',
    'Never write sensitive data to the log.',
    'Use `finalize` for cleaning up.',
    'Place it deliberately before or after `catchError`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the operator tap for?', answer: 'For side effects that do not change the stream: logging, measuring, setting a loading state. The function receives each value, its return value is ignored, and the value continues unchanged.' },
    { level: 'beginner', question: 'What is the difference between tap and map?', answer: '`map` replaces each value by the result of the function. `tap` leaves the value unchanged and only does something with it. If you forget `return` in `map`, the result is `undefined`, whereas in `tap` it plays no role.' },
    { level: 'intermediate', question: 'Why is nothing logged although tap is in the chain?', answer: 'Because nobody subscribes. Operators run only with an active subscription. Further causes: a `filter` before it drops the values, the source has not delivered anything yet, or an error ended the stream before.' },
    { level: 'intermediate', question: 'What does tap({ error }) do compared to catchError?', answer: '`tap({ error })` observes the error, for example to report it, and passes it on. The stream ends with an error. `catchError` replaces the error by another Observable, so that subscribers see no error. Often both are combined: first report, then replace.' },
    { level: 'advanced', question: 'When is a side effect in tap right, and when does it belong in subscribe?', answer: 'In `subscribe` belongs the actual purpose of the stream, such as "display the result". In `tap` belong accompanying effects that concern the stream itself and should work for every subscriber, such as filling a cache in the service or a measurement. A stream with many `tap` calls that write to different places is hard to follow, because only subscribing triggers the effects, possibly several times. In Angular, state is better derived from a signal than set by `tap`.' },
    { level: 'scenario', question: 'A list is stored in the cache with tap. After editing one entry in the form, the cached list is also changed, although nothing was saved. Why?', answer: 'The cache and the form use the same object, because `tap` passes on references and does not copy. The form changes the object in place. Give the form a copy, for example `{ ...entry }` or `structuredClone`, and only write the confirmed answer back to the cache. Use `readonly` types, so that the compiler reports changes, and freeze objects during development with `Object.freeze`. A test edits without saving and compares the cache.' },
    { level: 'production', question: 'During an audit, personal data was found in the browser log and in the monitoring. It came from tap(console.log). How do you proceed?', answer: 'Remove the calls and check since when the data has been sent and who has access. Have the stored entries deleted at the monitoring service and inform the data protection officer. Then prevent it: a lint rule against `console`, a logging service with levels that sends only permitted fields, and filtering in the monitoring before sending. In production builds, debug output is switched off. Check other channels such as error messages with complete answers. Record the rule in the guidelines and in the review checklist.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Observing', task: 'Put a `tap` after each step of a chain with `filter` and `map`, and predict the output.', expected: 'Prediction and output match.' },
    { level: 'intermediate', title: 'Measuring time', task: 'Write an operator `measure(name)` that states the duration until the first value and until the end.', expected: 'Errors and cancellation are measured too.' },
    { level: 'advanced', title: 'Debug operator', task: 'Write `debug(name)` that can be switched off centrally and hides certain fields.', expected: 'In the production build, nothing is output.' },
  ],
  quiz: [
    { question: 'What happens to the return value in tap?', options: ['It becomes the new value', 'It is ignored', 'It is logged', 'It causes an error'], answer: 1, explanation: '`tap` passes on the original value.' },
    { question: 'Where must tap({ error }) be in order to see an error?', options: ['Before catchError', 'After catchError', 'After subscribe', 'The position does not matter'], answer: 0, explanation: '`catchError` replaces the error.' },
    { question: 'What do you use if the stream has to wait for an asynchronous step?', options: ['tap', 'map', 'filter', 'concatMap'], answer: 3, explanation: '`tap` does not wait for promises.' },
  ],
  diagrams: [],
};
