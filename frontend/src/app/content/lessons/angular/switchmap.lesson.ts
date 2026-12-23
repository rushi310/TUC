import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'switchmap',
  title: 'switchMap',
  level: 'intermediate',
  minutes: 20,
  summary: 'Switching to the newest inner stream: the previous one is cancelled. Right for searching and loading by id, wrong for saving.',

  definition: [
    '`switchMap` creates an inner Observable for each value and passes on its values. When a new value arrives, the previous inner Observable is cancelled.',
  ],
  why: [
    'While typing, only the answer to the last input counts. Older answers that arrive late must not overwrite it.',
  ],
  internals: [
    'The function must return an Observable, a promise or another iterable source.',
    'First the old inner stream is ended, then the function is called for the new value.',
    'With `HttpClient`, unsubscribing aborts the request in the browser. The server may nevertheless have processed it.',
    'A promise cannot be aborted. `switchMap` then only ignores its result.',
    'The result ends when the outer stream and the last inner stream have ended.',
    'If the inner stream reports an error, the entire chain ends. Therefore `catchError` belongs inside.',
  ],
  syntax: [
    {
      title: 'Pattern',
      level: 'beginner',
      language: 'typescript',
      code: `import { Observable, catchError, of, switchMap } from 'rxjs';

declare const id$: Observable<number>;
declare function load(id: number): Observable<string>;

// outer   -1----2-------|
// load      --a|  --b|
// result  ---a-----b----|      with fast values, a is dropped
const user$ = id$.pipe(switchMap((id) => load(id).pipe(catchError(() => of('not available')))));`,
    },
  ],
  examples: [
    {
      title: 'The last one wins',
      level: 'beginner',
      language: 'typescript',
      filename: 'switch-map.ts',
      code: `import { Observable, Subject, switchMap } from 'rxjs';

function request(id: string, ms: number): Observable<string> {
  return new Observable((subscriber) => {
    let done = false;
    console.log('start', id);
    const timer = setTimeout(() => { done = true; subscriber.next('answer ' + id); subscriber.complete(); }, ms);
    return () => { clearTimeout(timer); if (!done) console.log('cancelled', id); };
  });
}

const selected = new Subject<string>();
selected.pipe(switchMap((id) => request(id, 20))).subscribe((answer) => console.log(answer));

selected.next('A');
setTimeout(() => selected.next('B'), 10);
setTimeout(() => selected.next('C'), 40);`,
      output: `start A
cancelled A
start B
answer B
start C
answer C`,
      runnable: true,
      steps: [
        'After 10 ms, B arrives. The request for A is cancelled, and its answer never appears.',
        'B is finished after 30 ms. Therefore C does not cancel anything.',
      ],
    },
    {
      title: 'Loading details for a selection',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Observable, catchError, delay, filter, map, of, startWith, switchMap, throwError, timer } from 'rxjs';

type State = { status: 'loading' } | { status: 'ready'; text: string } | { status: 'failed' };

const load = (id: number): Observable<string> =>
  id === 3 ? timer(100).pipe(switchMap(() => throwError(() => new Error('500')))) : of('details of ' + id).pipe(delay(id === 1 ? 300 : 100));

@Component({
  selector: 'app-root',
  template: \`
    @for (id of [1, 2, 3]; track id) { <button type="button" (click)="selected.set(id)">Item {{ id }}</button> }
    @let s = state();
    @switch (s?.status) {
      @case ('loading') { <p>loading</p> }
      @case ('ready') { <p>{{ $any(s).text }}</p> }
      @case ('failed') { <p>not available</p> }
    }
  \`,
})
export class App {
  protected readonly selected = signal<number | null>(null);
  protected readonly state = toSignal(
    toObservable(this.selected).pipe(
      filter((id) => id !== null),
      switchMap((id) => load(id).pipe(
        map((text): State => ({ status: 'ready', text })),
        catchError(() => of<State>({ status: 'failed' })),       // inside: the selection stays alive
        startWith<State>({ status: 'loading' }),
      )),
    ),
  );
}`,
      output: `[Item 1] [Item 2] [Item 3]
→ click "Item 1"
loading
→ click "Item 2"
(no change)
→ wait 300 ms
details of 2
→ click "Item 3"
loading
→ wait 100 ms
not available
→ click "Item 2"
loading
→ wait 100 ms
details of 2`,
      runnable: true,
      steps: [
        'Item 1 would need 300 ms. It is cancelled and never overwrites item 2.',
        '`startWith` delivers the loading state with each selection.',
        'After the failure of item 3, item 2 still works, because the error was handled inside.',
        '`httpResource` and `rxResource` do the same with less code and cancel in the same way.',
      ],
    },
    {
      title: 'Where switchMap is dangerous',
      level: 'advanced',
      language: 'typescript',
      filename: 'saving.ts',
      code: `import { Observable, Subject, concatMap, switchMap } from 'rxjs';

const server: string[] = [];

/** The server processes after 10 ms, the answer arrives after 30 ms. */
function save(text: string): Observable<string> {
  return new Observable((subscriber) => {
    setTimeout(() => server.push(text), 10);                                    // is not undone by cancelling
    const timer = setTimeout(() => { subscriber.next(text); subscriber.complete(); }, 30);
    return () => clearTimeout(timer);
  });
}

const first = new Subject<string>();
const confirmedSwitch: string[] = [];
first.pipe(switchMap(save)).subscribe((t) => confirmedSwitch.push(t));
first.next('one');
setTimeout(() => first.next('two'), 20);

setTimeout(() => {
  console.log('switchMap: server has', server.join(', '), '| confirmed', confirmedSwitch.join(', '));
  server.length = 0;
  const second = new Subject<string>();
  const confirmedConcat: string[] = [];
  second.pipe(concatMap(save)).subscribe((t) => confirmedConcat.push(t));
  second.next('one');
  second.next('two');
  setTimeout(() => console.log('concatMap: server has', server.join(', '), '| confirmed', confirmedConcat.join(', ')), 100);
}, 100);`,
      output: `switchMap: server has one, two | confirmed two
concatMap: server has one, two | confirmed one, two`,
      runnable: true,
      steps: [
        'With `switchMap`, "one" was saved, but the client never found out. Messages and lists in the client are then wrong.',
        'If the cancellation arrives before the processing, the data is lost altogether.',
        'Use `concatMap` for saving in sequence and `exhaustMap` against double clicks.',
      ],
    },
  ],
  lineByLine: [
    { code: 'switchMap((id) => load(id))', note: 'New inner stream, old one is cancelled.' },
    { code: 'catchError inside', note: 'An error does not end the outer stream.' },
    { code: 'startWith({ status: \'loading\' })', note: 'First the state, then the result.' },
    { code: 'toObservable(signal)', note: 'Turns a selection in a signal into a stream.' },
  ],
  realWorld: [
    'Search suggestions, details for a selected entry, route parameters.',
    'Live data of a selected share: when changing, the old connection is closed.',
    'Switching a timer on and off: `running$.pipe(switchMap((r) => r ? interval(1000) : EMPTY))`.',
  ],
  mistakes: [
    { mistake: 'Using it for saving, deleting or paying.', fix: 'Use `concatMap` or `exhaustMap`.' },
    { mistake: '`catchError` after `switchMap` at the end.', fix: 'After the first error, the stream is dead. Put it inside.' },
    { mistake: 'Expecting that the server stops too.', fix: 'Only the client stops listening.' },
    { mistake: 'Passing a promise and expecting it to be aborted.', fix: 'Use an Observable or an `AbortSignal`.' },
  ],
  bestPractices: [
    'Use it for reading, if only the newest counts.',
    'Handle errors inside.',
    'Display the loading state for each change.',
    'Combine it with `debounceTime` for inputs.',
    'Consider `httpResource` first.',
  ],
  interview: [
    { level: 'beginner', question: 'What does switchMap do?', answer: 'It starts a new inner Observable for each value and passes on its results. If the next value arrives earlier, the running one is cancelled. So only results for the newest value arrive.' },
    { level: 'beginner', question: 'Give a typical example of switchMap.', answer: 'A search field: each input starts a search, and only the last one is of interest. If the answer for "an" arrives after that for "ang", it is not displayed because the older request was cancelled.' },
    { level: 'intermediate', question: 'What happens to the HTTP request when switchMap cancels it?', answer: 'Unsubscribing aborts it in the browser, and in the network tab it appears as "cancelled". If the server has already received it, it usually processes it completely. For reading requests this is harmless.' },
    { level: 'intermediate', question: 'When does the result stream of switchMap end?', answer: 'When the outer stream has ended and the last inner one too. If only the outer one ends, the running inner stream is still continued. For this reason `takeUntilDestroyed` belongs at the end of the chain and not before `switchMap`.' },
    { level: 'advanced', question: 'How could you implement switchMap yourself?', answer: 'An Observable that subscribes to the outer source and keeps the inner subscription in a variable. With each value: end the inner one, call the function, subscribe to the new one. An error of the outer, the inner or the function is passed on. The end is reported only if the outer one is finished and no inner one is running. The cleanup ends both. The important details are synchronous inner streams and the order, first unsubscribing and then subscribing.' },
    { level: 'scenario', question: 'A dashboard loads data for the selected month. With fast clicking, the totals of the wrong month are displayed sometimes. How do you correct it?', answer: 'The component probably subscribes in the click handler for each month, and the slowest answer wins. Hold the month in a signal and load with `httpResource(() => "/api/report?month=" + month())` or with `toObservable` and `switchMap`. Both cancel older requests. Additionally show the month from the answer, so that heading and totals belong together. A test lets the first answer arrive after the second.' },
    { level: 'production', question: 'Customers report that some of their changes have been lost. The automatic saving uses debounceTime and switchMap. What do you analyse and change?', answer: 'With a new input during saving, `switchMap` cancels the running request. If it contained only the changed field, this change never arrives or is saved without the client knowing. Compare client logs with those of the server. Change to `concatMap`, so that each saving is finished, or always send the complete state with a version number, so that skipping intermediate states does no harm. Display the state "saved" only after the confirmation. Before leaving the page, send open changes. Inform the affected customers, and look for the same combination elsewhere.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Selection', task: 'Build a master-detail view that cancels the previous request when changing.', expected: 'With artificially reversed response times, the right details are displayed.' },
    { level: 'intermediate', title: 'Switchable timer', task: 'Build a stopwatch with `switchMap`, `interval` and `EMPTY`.', expected: 'Pausing really ends the timer.' },
    { level: 'advanced', title: 'Own implementation', task: 'Write `mySwitchMap` and test it against the original.', expected: 'Errors, end and unsubscribing behave identically.' },
  ],
  quiz: [
    { question: 'What does switchMap do with the running inner stream when a new value arrives?', options: ['It waits', 'It cancels it', 'It runs both', 'It ignores the new value'], answer: 1, explanation: 'Only the newest counts.' },
    { question: 'What is switchMap not suitable for?', options: ['Searching', 'Loading details', 'Saving orders', 'Changing route parameters'], answer: 2, explanation: 'Cancelling could lose changes or confirmations.' },
    { question: 'Where does catchError belong in a search chain?', options: ['Inside the switchMap function', 'After subscribe', 'Before debounceTime', 'Nowhere'], answer: 0, explanation: 'Otherwise the first error ends the entire search.' },
  ],
  diagrams: [],
};
