import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'exhaustmap',
  title: 'exhaustMap',
  level: 'intermediate',
  minutes: 15,
  summary: 'Ignoring new values as long as one is running: protection against double clicks, plus an overview of all four flattening operators.',

  definition: [
    '`exhaustMap` starts an inner Observable and ignores all further values until it has ended.',
  ],
  why: [
    'Impatient users click "Pay" several times. Only the first click should have an effect.',
  ],
  internals: [
    'Ignored values are lost and are not made up for.',
    'After the end of the inner stream, the next value is accepted again.',
    'If the inner stream never ends, all further values are ignored. A time limit is therefore useful.',
    'It protects only within this subscription. A second tab or a repetition by the network is not recognised by it.',
    'Overview: `switchMap` cancels the old one, `concatMap` waits, `mergeMap` runs in parallel, `exhaustMap` ignores the new one.',
  ],
  syntax: [
    {
      title: 'Choosing',
      level: 'beginner',
      language: 'typescript',
      code: `import { concatMap, exhaustMap, mergeMap, switchMap } from 'rxjs';

// A new value arrives while one is still running:
export const choice = {
  'only the newest counts (search, details)': switchMap,
  'each one, in order (saving)': concatMap,
  'each one, independently (uploads)': mergeMap,
  'not twice at the same time (pay, sign in)': exhaustMap,
};`,
    },
  ],
  examples: [
    {
      title: 'Ignoring double clicks',
      level: 'beginner',
      language: 'typescript',
      filename: 'exhaust-map.ts',
      code: `import { Subject, delay, exhaustMap, of } from 'rxjs';

const clicks = new Subject<number>();
clicks.pipe(
  exhaustMap((n) => { console.log('paying, click', n); return of('receipt ' + n).pipe(delay(20)); }),
).subscribe((v) => console.log(v));

clicks.next(1);
clicks.next(2);                                  // ignored
setTimeout(() => clicks.next(3), 10);            // ignored
setTimeout(() => clicks.next(4), 30);            // accepted again`,
      output: `paying, click 1
receipt 1
paying, click 4
receipt 4`,
      runnable: true,
      steps: [
        'Clicks 2 and 3 fall into the duration of the first payment and are ignored.',
        'After the end, click 4 is accepted.',
      ],
    },
    {
      title: 'All four in comparison',
      level: 'intermediate',
      language: 'typescript',
      filename: 'compare.ts',
      code: `import { Observable, concatMap, delay, exhaustMap, map, mergeMap, of, switchMap, timer, take, toArray } from 'rxjs';

// A at 0 ms, B at 10 ms, C at 20 ms. Durations: A 25 ms, B 5 ms, C 10 ms
const inputs = ['A', 'B', 'C'];
const durations = [25, 5, 10];
const source$ = timer(0, 10).pipe(take(3));
const work = (i: number): Observable<string> => of(inputs[i]).pipe(delay(durations[i]));

const report = (name: string, result$: Observable<string>) =>
  result$.pipe(toArray(), map((all) => all.join(' '))).subscribe((text) => console.log(name.padEnd(10), text));

report('switchMap', source$.pipe(switchMap(work)));
report('concatMap', source$.pipe(concatMap(work)));
report('mergeMap', source$.pipe(mergeMap(work)));
report('exhaustMap', source$.pipe(exhaustMap(work)));`,
      output: `exhaustMap A
switchMap  B C
mergeMap   B A C
concatMap  A B C`,
      runnable: true,
      steps: [
        '`switchMap` cancels A when B arrives. B is finished before C arrives.',
        '`concatMap` delivers everything in order, but is the last to be finished.',
        '`mergeMap` delivers everything, the faster B before A.',
        '`exhaustMap` accepts only A, since B and C arrive during it. It is finished first.',
      ],
    },
    {
      title: 'Paying safely',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, defer, exhaustMap, finalize, map, of, switchMap, throwError, timeout, timer } from 'rxjs';

let attempts = 0;
/** The first attempt hangs, the second one answers. The server recognises repetitions by the key. */
const pay = (key: string): Observable<string> => defer(() => {
  console.log('POST /payments', key);
  return ++attempts === 1 ? timer(10_000).pipe(switchMap(() => throwError(() => new Error('late')))) : timer(100).pipe(map(() => 'paid'));
});

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" [attr.aria-disabled]="busy()" (click)="clicks.next()">Pay</button>
    <p role="status">{{ busy() ? 'Please wait' : text() }}</p>
  \`,
})
export class App {
  protected readonly clicks = new Subject<void>();
  protected readonly busy = signal(false);
  protected readonly text = signal('');
  private readonly key = 'order-17';                         // stays the same for this order

  constructor() {
    this.clicks.pipe(
      exhaustMap(() => {
        this.busy.set(true);
        return pay(this.key).pipe(
          timeout(1000),
          catchError(() => of('No answer. Please try again.')),
          finalize(() => this.busy.set(false)),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe((text) => this.text.set(text));
  }
}`,
      output: `[Pay]
→ click "Pay"
console: POST /payments order-17
Please wait
→ click "Pay"
(no change)
→ wait 1000 ms
No answer. Please try again.
→ click "Pay"
console: POST /payments order-17
Please wait
→ wait 100 ms
paid`,
      runnable: true,
      steps: [
        'The second click during the process has no effect.',
        'Without `timeout`, the hanging request would block every further click.',
        'After a timeout, it is unknown whether the payment has been made. The same key lets the server recognise the repetition.',
        '`aria-disabled` keeps the focus on the button, unlike `disabled`. The protection itself comes from `exhaustMap`.',
        'The final protection is on the server: a unique key per order.',
      ],
    },
  ],
  lineByLine: [
    { code: 'exhaustMap(() => pay())', note: 'Ignores clicks while one is running.' },
    { code: 'timeout(1000)', note: 'Prevents permanent blocking.' },
    { code: 'finalize(() => busy.set(false))', note: 'Releases the button in every case.' },
    { code: 'key', note: 'Idempotency key, which stays the same when repeating.' },
  ],
  realWorld: [
    'Sign-in and payment buttons.',
    'Loading further entries when scrolling: no second request while one is running.',
    'Renewing a token only once at the same time.',
  ],
  mistakes: [
    { mistake: 'Using it for a search.', fix: 'The last input is ignored. Use `switchMap`.' },
    { mistake: 'Relying only on the frontend.', fix: 'The server must recognise duplicates itself.' },
    { mistake: 'No time limit.', fix: 'A hanging request blocks the button permanently.' },
    { mistake: 'Expecting ignored clicks to be made up for.', fix: 'They are lost. If they count, use `concatMap`.' },
  ],
  bestPractices: [
    'Use it for actions that must not run twice at the same time.',
    'Show that something is running.',
    'Combine it with an idempotency key.',
    'Handle errors inside the function.',
    'Choose the operator by asking what happens to a new value while one is running.',
  ],
  interview: [
    { level: 'beginner', question: 'What does exhaustMap do with values that arrive while an inner stream is running?', answer: 'It ignores them. Only after the inner stream has ended is the next arriving value processed. This makes it suitable for buttons that must not trigger anything twice.' },
    { level: 'beginner', question: 'Name the four flattening operators with one sentence each.', answer: '`switchMap` cancels the running one and starts the new one. `concatMap` queues the new one. `mergeMap` starts the new one in parallel. `exhaustMap` ignores the new one while one is running.' },
    { level: 'intermediate', question: 'Why is disabling the button not sufficient against double submission?', answer: 'Between the click and the update of the display, a second click can occur, and other ways such as the Enter key or a second tab are not covered. The disabled button also loses the focus. `exhaustMap` catches this in the code, and a unique key on the server catches the rest.' },
    { level: 'intermediate', question: 'What happens with exhaustMap if the inner request never answers?', answer: 'All further values are ignored, and the button seems dead. Therefore limit the duration with `timeout` and handle the error, so that the inner stream ends. A button "Cancel" can also end it with `takeUntil`.' },
    { level: 'advanced', question: 'Which flattening operator do you choose for a token refresh that is requested by several simultaneous requests, and why is the operator alone not enough?', answer: 'If a stream of 401 responses existed, `exhaustMap` would be right: one refresh, the others are ignored. But the ignored requests need the new token too, so they must wait for the result. The usual solution is a shared Observable or promise: the first request creates it, all others subscribe to the same one with `shareReplay(1)`, and it is removed at the end. So the question is not only "how often does it run?", but also "who gets the result?".' },
    { level: 'scenario', question: 'In an endless list, the same page is loaded several times when scrolling quickly. How do you correct it?', answer: 'The scroll event arises many times before the first answer arrives. `exhaustMap` ignores further requests while one is running. The next page is taken from the current state only when the request starts, so that the number is not outdated. Entries are tracked with their id, so duplicates would be noticed. Use an `IntersectionObserver` instead of the scroll event. After an answer, check whether the end marker is still visible, because the ignored event does not come again, and load the next page in this case. The end of the list is determined by the server.' },
    { level: 'production', question: 'Accounting finds double payments although the frontend uses exhaustMap. Explain possible causes and measures.', answer: '`exhaustMap` protects only one subscription in one tab. Double payments arise through a repetition after a time limit although the first was processed, through automatic repetition by a proxy or an interceptor, through a reload with resubmission, a second tab, or a double subscription to the click stream. The remedy belongs on the server: an idempotency key per order with a unique index in the database, and a check of the order status in a transaction. The client creates the key once per order. Reimburse customers, reconstruct the sequences from the logs, and test with a lost answer. Add a warning for two payments for one order.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Sign-in button', task: 'Build a sign-in with `exhaustMap`, a time limit and an error message.', expected: 'Ten quick clicks cause one request.' },
    { level: 'intermediate', title: 'Comparison program', task: 'Extend the comparison so that the times of each result are displayed.', expected: 'You can explain every time.' },
    { level: 'advanced', title: 'Endless list', task: 'Load further pages when scrolling, without loading any page twice.', expected: 'A log shows each page number once.' },
  ],
  quiz: [
    { question: 'Which value does exhaustMap process if three arrive while one is running?', options: ['The newest of the three', 'All three', 'None of the three', 'The first of the three afterwards'], answer: 2, explanation: 'They are ignored and not made up for.' },
    { question: 'What fits for a search while typing?', options: ['exhaustMap', 'switchMap', 'concatMap', 'mergeMap'], answer: 1, explanation: 'The newest input counts.' },
    { question: 'What ultimately protects against double payments?', options: ['A disabled button', 'exhaustMap', 'debounceTime', 'A unique key checked by the server'], answer: 3, explanation: 'Only the server sees all requests.' },
  ],
  diagrams: [],
};
