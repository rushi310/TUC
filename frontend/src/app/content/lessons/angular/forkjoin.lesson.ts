import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'forkjoin',
  title: 'forkJoin',
  level: 'intermediate',
  minutes: 10,
  summary: 'Waiting until several streams have ended: parallel requests, errors per request, and why streams without an end never deliver.',

  definition: [
    '`forkJoin` subscribes to several Observables at the same time and delivers once, when all have ended: the last value of each.',
    'It is the counterpart to `Promise.all`.',
  ],
  why: [
    'A page often needs several answers at once, such as user, orders and settings. One after the other would take longer.',
  ],
  internals: [
    'You pass an array or an object. The result has the same order or the same names.',
    'If one stream never ends, nothing ever arrives. `take(1)` helps with a `BehaviorSubject`.',
    'If one ends without a value, the result ends immediately without a value.',
    'If one reports an error, everything ends with this error, and the others are cancelled.',
    'An empty array ends immediately without a value.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { Observable, catchError, forkJoin, of, take } from 'rxjs';

declare const user$: Observable<string>;
declare const orders$: Observable<number[]>;
declare const settings$: Observable<string>;             // never ends

forkJoin([user$, orders$]);                              // [string, number[]]
forkJoin({
  user: user$,
  orders: orders$.pipe(catchError(() => of([]))),        // may be missing
  settings: settings$.pipe(take(1)),                     // first value is sufficient
});`,
    },
  ],
  examples: [
    {
      title: 'Two requests at the same time',
      level: 'beginner',
      language: 'typescript',
      filename: 'fork-join.ts',
      code: `import { delay, forkJoin, of, timer } from 'rxjs';

const started = Date.now();
forkJoin({ user: of('Asha').pipe(delay(30)), orders: of([17, 18]).pipe(delay(20)) }).subscribe({
  next: ({ user, orders }) => console.log(user, 'has', orders.length, 'orders after', Date.now() - started, 'ms'),
  complete: () => console.log('end'),
});
timer(20).subscribe(() => console.log('orders have arrived, still waiting'));`,
      output: `orders have arrived, still waiting
Asha has 2 orders after 30 ms
end`,
      runnable: true,
      steps: [
        'Both start immediately. The duration is that of the slowest, not the sum.',
        'There is exactly one result, then the end.',
      ],
    },
    {
      title: 'Tolerating missing parts',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { Observable, catchError, delay, forkJoin, map, of, switchMap, throwError, timer } from 'rxjs';

const ok = <T>(value: T, ms: number): Observable<T> => of(value).pipe(delay(ms));
const fail = (ms: number): Observable<never> => timer(ms).pipe(switchMap(() => throwError(() => new Error('503'))));

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="load(true)">Tolerant</button> <button type="button" (click)="load(false)">Strict</button> <p>{{ text() }}</p>\`,
})
export class App {
  protected readonly text = signal('-');

  protected load(tolerant: boolean): void {
    const advice$: Observable<string | null> = fail(50);
    forkJoin({
      product: ok('Lamp', 100),                                                        // mandatory
      stock: ok(3, 80),
      advice: tolerant ? advice$.pipe(catchError(() => of(null))) : advice$,           // optional
    }).pipe(
      map(({ product, stock, advice }) => \`\${product}, \${stock} in stock, \${advice ?? 'no advice'}\`),
      catchError((e: Error) => of('everything failed: ' + e.message)),
    ).subscribe((t) => this.text.set(t));
  }
}`,
      output: `[Tolerant] [Strict]
-
→ click "Tolerant"
(no change)
→ wait 100 ms
Lamp, 3 in stock, no advice
→ click "Strict"
everything failed: 503`,
      runnable: true,
      steps: [
        '`catchError` for an individual request makes it optional. The others are kept.',
        'Without it, one error discards all results, even those already received, and cancels the others.',
        'Decide for each request whether the page makes sense without it.',
      ],
    },
    {
      title: 'Cases without a result',
      level: 'advanced',
      language: 'typescript',
      filename: 'pitfalls.ts',
      code: `import { BehaviorSubject, EMPTY, Observable, defaultIfEmpty, delay, forkJoin, of, switchMap, take } from 'rxjs';

const show = (name: string, source$: Observable<unknown>) => {
  let seen = false;
  source$.subscribe({ next: (v) => { seen = true; console.log(name, JSON.stringify(v)); }, complete: () => { if (!seen) console.log(name, 'ended without a value'); } });
};

const settings = new BehaviorSubject('dark');
show('never ends:', forkJoin([of(1), settings]));                       // no output at all
show('with take(1):', forkJoin([of(1), settings.pipe(take(1))]));
show('one is empty:', forkJoin([of(1), EMPTY]));
show('empty list:', forkJoin([]));
show('empty list with default:', forkJoin([] as Observable<number>[]).pipe(defaultIfEmpty([])));

// Dependent requests: first the user, then both others in parallel
const user$ = of({ id: 7, team: 'A' }).pipe(delay(10));
const load = (what: string) => of(what).pipe(delay(10));
show('in stages:', user$.pipe(switchMap((u) => forkJoin({ orders: load('orders of ' + u.id), team: load('team ' + u.team) }))));`,
      output: `with take(1): [1,"dark"]
one is empty: ended without a value
empty list: ended without a value
empty list with default: []
in stages: {"orders":"orders of 7","team":"team A"}`,
      runnable: true,
      steps: [
        'The `BehaviorSubject` never ends. The first line therefore delivers nothing, and there is no error either.',
        'With an empty list, the page would wait forever for a value. `defaultIfEmpty([])` solves this.',
        'In the last case, two dependent stages are linked: what depends on the user waits, the rest runs in parallel.',
      ],
    },
  ],
  lineByLine: [
    { code: 'forkJoin({ a: a$, b: b$ })', note: 'Waits for all and delivers once.' },
    { code: 'take(1)', note: 'Turns an endless stream into a finished one.' },
    { code: 'catchError(() => of(null))', note: 'Makes one part optional.' },
    { code: 'defaultIfEmpty([])', note: 'Value for an empty list.' },
  ],
  realWorld: [
    'Detail pages with several independent requests.',
    'Loading reference data when starting an application.',
    'Deleting several entries and reloading the list afterwards.',
  ],
  mistakes: [
    { mistake: 'Passing a store or a `BehaviorSubject`.', fix: 'Never delivers. Add `take(1)`.' },
    { mistake: 'Passing an empty list.', fix: 'Ends without a value. Use `defaultIfEmpty`.' },
    { mistake: 'No error handling per request.', fix: 'One failure discards everything.' },
    { mistake: 'Hundreds of requests at once.', fix: 'Limit with `mergeMap(fn, 4)`.' },
  ],
  bestPractices: [
    'Use the object form with names.',
    'Decide for each request whether it is mandatory.',
    'Display parts as soon as they arrive if they are independent.',
    'Use several `httpResource` if they do not belong together.',
    'Ask for a combined endpoint with many requests.',
  ],
  interview: [
    { level: 'beginner', question: 'What does forkJoin do?', answer: 'It subscribes to several Observables at the same time and waits until all have ended. Then it delivers once the last value of each, as an array or object, similar to `Promise.all`.' },
    { level: 'beginner', question: 'What happens in forkJoin if one of three requests fails?', answer: 'The entire result ends with this error. Results already received are lost, and the remaining requests are cancelled. If one may be missing, add `catchError` with a replacement value to this one.' },
    { level: 'intermediate', question: 'Why does your forkJoin deliver nothing although all requests were successful?', answer: 'Probably one of the streams does not end, such as a `BehaviorSubject`, the route parameters or a store. `forkJoin` waits for the end. With `take(1)` or `first()`, it ends after the first value. A second cause is a stream that ended without a value.' },
    { level: 'intermediate', question: 'How do you combine dependent and independent requests?', answer: 'Dependent ones are connected with `switchMap`: first load the user, then use their id. Inside, independent ones run together in a `forkJoin`. So as much as possible runs in parallel. If chains become long, the backend should offer a combined endpoint.' },
    { level: 'advanced', question: 'When are several separate resources better than a forkJoin?', answer: 'If the parts of the page are independent. With `forkJoin`, the user waits for the slowest, and an error concerns all. Separate `httpResource` show each part as soon as it is available, with its own loading and error state, and reload individually. `forkJoin` fits if the result only makes sense together, such as for a calculation. The trade-off is movement in the layout, which placeholders of a fixed size prevent.' },
    { level: 'scenario', question: 'A start page loads twelve requests with forkJoin and appears only after eight seconds. How do you improve it?', answer: 'Measure first which request determines the duration. Then load separately what is visible first, and later what is further down, with `@defer (on viewport)`. Give optional parts a time limit. In HTTP/1.1, browsers allow only about six connections per host, so some wait: use HTTP/2 or combine requests. Cache reference data. Look for duplicates. The slow request itself is analysed on the server. Set a target, for example visible content after two seconds, and monitor it.' },
    { level: 'production', question: 'After the deletion of several entries with forkJoin, the interface reports "Error", but some have been deleted. How do you handle partial success?', answer: '`forkJoin` reports only the first error and cancels the rest, whose state is then unknown. Convert each request into a result with `catchError`: id and success or reason. Then the interface shows "8 of 10 deleted" with the reasons and a repetition for the rest, and reloads the list. A single endpoint for several ids that works in one transaction and answers per id is better. Define whether everything or nothing should happen, as this is a question for the business. Repeating must be harmless, so 404 when deleting counts as success.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Detail page', task: 'Load a product, reviews and recommendations in parallel, where the last two may be missing.', expected: 'If the recommendations fail, the page still appears.' },
    { level: 'intermediate', title: 'Partial success', task: 'Delete five entries, of which two fail, and show a summary.', expected: 'The message names successes and failures.' },
    { level: 'advanced', title: 'Stages', task: 'Link three requests, of which one depends on the first.', expected: 'A log proves that the independent ones run in parallel.' },
  ],
  quiz: [
    { question: 'When does forkJoin deliver?', options: ['With every value', 'Once, when all have ended', 'When the first has ended', 'Every second'], answer: 1, explanation: 'It delivers the last values.' },
    { question: 'What is missing in forkJoin([http$, behaviorSubject])?', options: ['startWith', 'share', 'take(1) for the BehaviorSubject', 'Nothing'], answer: 2, explanation: 'Otherwise it never ends.' },
    { question: 'What does forkJoin([]) deliver?', options: ['Nothing, it ends immediately', 'An empty array', 'An error', 'It waits forever'], answer: 0, explanation: '`defaultIfEmpty([])` gives a value.' },
  ],
  diagrams: [],
};
