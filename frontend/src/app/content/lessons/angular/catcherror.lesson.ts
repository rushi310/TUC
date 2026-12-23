import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'catcherror',
  title: 'catchError',
  level: 'intermediate',
  minutes: 15,
  summary: 'Catching errors in the stream: replacement value, passing on, the right position, and why the original stream does not continue.',

  definition: [
    '`catchError` catches an error and continues with another Observable that its function returns.',
  ],
  why: [
    'An error ends the stream. Without treatment, a search is dead after one failed request, and the user sees nothing.',
  ],
  internals: [
    'After an error, the source is finished. `catchError` does not repair it but switches to a replacement.',
    'Possible returns: `of(replacement)`, `EMPTY` (end without a value), `throwError(() => newError)` (pass on) or `caught` (start again).',
    'Inside a flattening operator it protects the outer stream.',
    'It catches only errors that arise before it in the chain.',
    'The type of the error is `unknown` or `any`. Check with `instanceof`.',
    'If the function itself throws an error, this is passed on.',
  ],
  syntax: [
    {
      title: 'Returns',
      level: 'beginner',
      language: 'typescript',
      code: `import { EMPTY, Observable, catchError, of, throwError } from 'rxjs';

declare const data$: Observable<string[]>;

data$.pipe(catchError(() => of([])));                                               // replacement value
data$.pipe(catchError(() => EMPTY));                                                // end quietly
data$.pipe(catchError((e: unknown) => throwError(() => new Error('Loading failed', { cause: e }))));   // translate`,
    },
  ],
  examples: [
    {
      title: 'A replacement',
      level: 'beginner',
      language: 'typescript',
      filename: 'catch-error.ts',
      code: `import { catchError, concat, of, throwError } from 'rxjs';

const source$ = concat(of('a', 'b'), throwError(() => new Error('broken')), of('c'));
source$.pipe(catchError((e: Error) => of('replacement for "' + e.message + '"')))
  .subscribe({ next: (v) => console.log(v), complete: () => console.log('end') });`,
      output: `a
b
replacement for "broken"
end`,
      runnable: true,
      steps: [
        'Values before the error arrive normally.',
        'The source is finished after the error. "c" never arrives.',
        'For the subscriber, the stream ends regularly with `complete`.',
      ],
    },
    {
      title: 'Inside or outside',
      level: 'intermediate',
      language: 'typescript',
      filename: 'position.ts',
      code: `import { Subject, catchError, of, switchMap, throwError } from 'rxjs';

const load = (id: number) => (id === 2 ? throwError(() => new Error('500')) : of('item ' + id));

const outside = new Subject<number>();
outside.pipe(switchMap(load), catchError(() => of('not available')))
  .subscribe({ next: (v) => console.log('outside', v), complete: () => console.log('outside: finished') });

const inside = new Subject<number>();
inside.pipe(switchMap((id) => load(id).pipe(catchError(() => of('not available')))))
  .subscribe((v) => console.log('inside', v));

for (const id of [1, 2, 3]) outside.next(id);
for (const id of [1, 2, 3]) inside.next(id);`,
      output: `outside item 1
outside not available
outside: finished
inside item 1
inside not available
inside item 3`,
      runnable: true,
      steps: [
        'Outside: the error ends the chain. Item 3 is never loaded. In an application, the page seems to be frozen.',
        'Inside: only the one request is affected, and the stream of selections lives on.',
      ],
    },
    {
      title: 'Distinguishing errors',
      level: 'advanced',
      language: 'typescript',
      filename: 'classify.ts',
      code: `import { HttpErrorResponse } from '@angular/common/http';
import { EMPTY, Observable, catchError, defer, of, throwError } from 'rxjs';

type Loaded<T> = { readonly status: 'ok'; readonly data: T } | { readonly status: 'missing' } | { readonly status: 'failed'; readonly message: string };

/** Turns expected errors into values and passes on unexpected ones. */
export function toResult<T>(source$: Observable<T>): Observable<Loaded<T>> {
  return new Observable<Loaded<T>>((subscriber) =>
    source$.subscribe({
      next: (data) => subscriber.next({ status: 'ok', data }),
      error: (e: unknown) => subscriber.error(e),
      complete: () => subscriber.complete(),
    }),
  ).pipe(catchError((error: unknown): Observable<Loaded<T>> => {
    if (!(error instanceof HttpErrorResponse)) return throwError(() => error);             // programming error: do not hide
    if (error.status === 404) return of({ status: 'missing' } as const);
    if (error.status === 0) return of({ status: 'failed', message: 'No connection' } as const);
    return of({ status: 'failed', message: 'Server error ' + error.status } as const);
  }));
}

const http = (status: number) => throwError(() => new HttpErrorResponse({ status }));
const cases: Record<string, Observable<string>> = {
  good: of('data'), missing: http(404), offline: http(0), server: http(503),
  bug: defer(() => of((undefined as unknown as string).trim())),
};
for (const [name, source$] of Object.entries(cases)) {
  toResult(source$).subscribe({ next: (r) => console.log(name, JSON.stringify(r)), error: (e: Error) => console.log(name, 'passed on:', e.name) });
}

// caught: subscribing to the source again
let attempts = 0;
defer(() => (++attempts < 3 ? throwError(() => new Error('again')) : of('attempt ' + attempts)))
  .pipe(catchError((_, caught) => (attempts < 5 ? caught : EMPTY))).subscribe((v) => console.log(v));`,
      output: `good {"status":"ok","data":"data"}
missing {"status":"missing"}
offline {"status":"failed","message":"No connection"}
server {"status":"failed","message":"Server error 503"}
bug passed on: TypeError
attempt 3`,
      runnable: true,
      steps: [
        'Expected cases become values with a type that the template can distinguish.',
        'A `TypeError` is a programming error. It is passed on and arrives at the global error handling.',
        '`caught` is the chain itself. Returning it starts again. Without a limit, this can become an endless loop, so use `retry` instead.',
      ],
    },
  ],
  lineByLine: [
    { code: 'catchError(() => of([]))', note: 'Continues with a replacement value.' },
    { code: 'catchError(() => EMPTY)', note: 'Ends without a value and without an error.' },
    { code: 'throwError(() => error)', note: 'Passes on an error.' },
    { code: '(error, caught) => caught', note: 'Subscribes to the chain again.' },
  ],
  realWorld: [
    'Services translate HTTP errors into understandable types.',
    'Optional parts of a page may be missing.',
    'Local data as a replacement when there is no connection.',
  ],
  mistakes: [
    { mistake: 'Placing it outside the flattening operator.', fix: 'The stream is finished after the first error.' },
    { mistake: 'Returning an empty list without a message.', fix: 'The user believes that there is no data. Distinguish "empty" and "failed".' },
    { mistake: 'Forgetting `return`.', fix: 'RxJS reports that a stream was expected instead of `undefined`.' },
    { mistake: 'Swallowing all errors.', fix: 'Programming errors remain undiscovered. Pass on unknown ones.' },
  ],
  bestPractices: [
    'Catch errors where you can react sensibly to them.',
    'Turn expected errors into values with a type.',
    'Report before replacing, with `tap({ error })`.',
    'Show a way on, such as "Try again".',
    'Test the error path like the success path.',
  ],
  interview: [
    { level: 'beginner', question: 'What does catchError do?', answer: 'It receives an error of the stream and returns a replacement Observable with which the stream continues. The subscriber then sees no error. The original source is not continued.' },
    { level: 'beginner', question: 'What can the function in catchError return?', answer: 'An Observable: `of(value)` for a replacement, `EMPTY` to end without a value, `throwError(...)` to pass on an error, or the second parameter `caught` to subscribe again. A promise or an array is also permitted.' },
    { level: 'intermediate', question: 'What is the difference between catchError and the error callback in subscribe?', answer: '`catchError` is part of the chain and can replace the error, so subsequent operators and subscribers continue with a value. The callback is the last station: it can only react, and the stream has ended. For `toSignal` and the async pipe, there is no callback of your own, so handling is needed in the chain.' },
    { level: 'intermediate', question: 'Which errors should you not turn into a replacement value?', answer: 'Unexpected ones, such as a `TypeError` from your own code, and those on which the user must act, such as "not permitted". If everything becomes an empty list, errors are invisible. Distinguish by type and status, report unexpected ones and pass them on.' },
    { level: 'advanced', question: 'How do catchError, retry and timeout work together, and in which order do you place them?', answer: 'Usually first `timeout`, then `retry`, then `catchError`. `timeout` limits each individual attempt, since each repetition subscribes anew. `retry` repeats on errors and timeouts, and `catchError` handles the final failure. If `catchError` came before `retry`, there would be no error left to repeat. A second `timeout` after `retry` can limit the total time. Finally `finalize` for cleaning up. Repeat only harmless requests.' },
    { level: 'scenario', question: 'A search works until it fails once, and afterwards nothing happens until the page is reloaded. The code has a catchError. Where is the mistake?', answer: 'It is outside the `switchMap`. The error of the inner request ends the outer stream, `catchError` delivers a last replacement, and the stream completes. Further inputs have no subscriber. Move it into the function of `switchMap`. Return a result object, so that the display can distinguish an error from an empty list. Write a test: the first search fails, the second delivers. Check the rest of the application for the same pattern.' },
    { level: 'production', question: 'Support hears about "empty lists", while the monitoring shows nothing. In the services you find catchError(() => of([])) about forty times. What do you do?', answer: 'The errors are hidden from users and developers. First make them visible: an interceptor reports every failed request before the services handle it, so the extent becomes clear immediately. Then replace the pattern step by step, starting with the most important pages: a result type or `httpResource` with `status()`, and a display that distinguishes "empty" and "failed", with a repeat button. Optional parts may keep a replacement, but with a report. Forbid the old pattern with a lint rule. Expect the number of reported errors to rise at first, and explain this to the team.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Position', task: 'Build a selection that survives an error in the middle.', expected: 'Third selection works after the second has failed.' },
    { level: 'intermediate', title: 'Result type', task: 'Convert a service to a result type with success, missing and failed.', expected: 'The template handles all three cases.' },
    { level: 'advanced', title: 'Order', task: 'Combine `timeout`, `retry`, `catchError` and `finalize`, and log each step.', expected: 'You can justify every position.' },
  ],
  quiz: [
    { question: 'What happens to the source after an error caught by catchError?', options: ['It continues', 'It is finished', 'It waits', 'It restarts on its own'], answer: 1, explanation: 'Only the replacement is delivered.' },
    { question: 'What does returning EMPTY do?', options: ['It delivers undefined', 'It repeats', 'It ends without a value', 'It throws an error'], answer: 2, explanation: 'Subscribers receive only `complete`.' },
    { question: 'What should happen to a TypeError from your own code?', options: ['Replace it with an empty list', 'Report it and pass it on', 'Ignore it', 'Repeat the request'], answer: 1, explanation: 'Programming errors must stay visible.' },
  ],
  diagrams: [],
};
