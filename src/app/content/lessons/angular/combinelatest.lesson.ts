import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'combinelatest',
  title: 'combineLatest',
  level: 'intermediate',
  minutes: 15,
  summary: 'Combining the latest values of several streams: the condition for the first value, intermediate states, and when computed is better.',

  definition: [
    '`combineLatest` subscribes to several streams. As soon as each has delivered at least one value, it delivers the latest values of all with every change.',
  ],
  why: [
    'A result often depends on several things: a list on search text, filter and page.',
  ],
  internals: [
    'It waits for the first value of every stream. If one remains silent, nothing is delivered at all. `startWith` helps.',
    'You pass an array or an object. With an object, the result has the same names.',
    'It ends when all have ended. If one ends without a value, it ends immediately, without ever having delivered.',
    'An error in one stream ends everything.',
    'If two values change at the same time, it delivers twice, with an inconsistent intermediate state.',
    '`withLatestFrom` reacts only to the main stream and takes along the others.',
    'For state, `computed()` is simpler and has no intermediate states.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { Observable, combineLatest, map, startWith, withLatestFrom } from 'rxjs';

declare const search$: Observable<string>;
declare const page$: Observable<number>;
declare const click$: Observable<void>;

combineLatest([search$, page$]);                                             // [string, number]
combineLatest({ search: search$, page: page$ });                             // { search, page }
combineLatest([search$.pipe(startWith('')), page$.pipe(startWith(1))]);      // delivers immediately
click$.pipe(withLatestFrom(search$), map(([, text]) => text));               // only on a click`,
    },
  ],
  examples: [
    {
      title: 'The latest of each',
      level: 'beginner',
      language: 'typescript',
      filename: 'combine.ts',
      code: `import { Subject, combineLatest } from 'rxjs';

const price = new Subject<number>();
const quantity = new Subject<number>();
combineLatest([price, quantity]).subscribe(([p, q]) => console.log(\`\${p} x \${q} = \${p * q}\`));

price.next(10);            // nothing yet: the quantity is missing
price.next(20);
quantity.next(2);          // now both are known
quantity.next(3);
price.next(5);`,
      output: `20 x 2 = 40
20 x 3 = 60
5 x 3 = 15`,
      runnable: true,
      steps: [
        'The price 10 never appears, because no quantity was known at that time.',
        'Then each change of either stream delivers a new result.',
      ],
    },
    {
      title: 'Filtering a list',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { combineLatest, delay, map, of, startWith } from 'rxjs';

const products$ = of([{ name: 'Lamp', sale: true }, { name: 'Desk', sale: false }, { name: 'Ladder', sale: false }]).pipe(delay(100));

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="text.set('la')">Text la</button> <button type="button" (click)="sale.set(!sale())">Sale</button>
    <p>RxJS: {{ viaRx() }}</p>
    <p>Signals: {{ viaSignals() }}</p>
  \`,
})
export class App {
  protected readonly text = signal('');
  protected readonly sale = signal(false);

  protected readonly viaRx = toSignal(
    combineLatest({ list: products$.pipe(startWith(null)), text: toObservable(this.text), sale: toObservable(this.sale) }).pipe(
      map(({ list, text, sale }) => list?.filter((p) => p.name.toLowerCase().includes(text) && (!sale || p.sale)).map((p) => p.name).join(', ') ?? 'loading'),
    ), { initialValue: 'loading' },
  );

  private readonly products = toSignal(products$);
  protected readonly viaSignals = computed(() =>
    this.products()?.filter((p) => p.name.toLowerCase().includes(this.text()) && (!this.sale() || p.sale)).map((p) => p.name).join(', ') ?? 'loading');
}`,
      output: `[Text la] [Sale]
RxJS: loading
Signals: loading
→ wait 100 ms
RxJS: Lamp, Desk, Ladder
Signals: Lamp, Desk, Ladder
→ click "Text la"
RxJS: Lamp, Ladder
Signals: Lamp, Ladder
→ click "Sale"
RxJS: Lamp
Signals: Lamp`,
      runnable: true,
      steps: [
        'Both variants do the same. The second needs no names for streams and no operators.',
        '`startWith(null)` ensures that something is delivered before the products have arrived.',
        'Rule: combine state with `computed`, and streams over time with `combineLatest`.',
      ],
    },
    {
      title: 'Intermediate states and withLatestFrom',
      level: 'advanced',
      language: 'typescript',
      filename: 'glitch.ts',
      code: `import { BehaviorSubject, Subject, auditTime, combineLatest, map, of, startWith, throwError, catchError, withLatestFrom, EMPTY } from 'rxjs';

// 1) Two derivations of the same source: an inconsistent intermediate state
const n = new BehaviorSubject(1);
const double$ = n.pipe(map((x) => x * 2));
const square$ = n.pipe(map((x) => x * x));
combineLatest([n, double$, square$]).subscribe((v) => console.log('direct', v.join(' ')));
n.next(3);

// 2) One derivation: always consistent
n.pipe(map((x) => [x, x * 2, x * x])).subscribe((v) => console.log('map', v.join(' ')));

// 3) withLatestFrom: only the click triggers
const save = new Subject<void>();
const text = new BehaviorSubject('a');
save.pipe(withLatestFrom(text)).subscribe(([, t]) => console.log('save', t));
text.next('b');
text.next('c');
save.next();

// 4) One silent, one empty and one faulty stream
combineLatest([of(1), EMPTY]).subscribe({ next: () => console.log('never'), complete: () => console.log('ends without a value') });
combineLatest([of('data'), throwError(() => new Error('x')).pipe(catchError(() => of('replacement')))]).subscribe((v) => console.log(v.join(' + ')));
combineLatest([of('a'), new Subject<string>().pipe(startWith('default'))]).subscribe((v) => console.log(v.join(' + ')));

// 5) Combining changes that come at the same time
combineLatest([n, double$]).pipe(auditTime(0)).subscribe((v) => console.log('auditTime', v.join(' ')));
n.next(5);`,
      output: `direct 1 2 1
direct 3 2 1
direct 3 6 1
direct 3 6 9
map 3 6 9
save c
ends without a value
data + replacement
a + default
direct 5 6 9
direct 5 10 9
direct 5 10 25
map 5 10 25
auditTime 5 10`,
      runnable: true,
      steps: [
        'With the change to 3, `combineLatest` delivers three times. "3 2 1" and "3 6 1" never existed in reality.',
        'A single `map` calculates everything consistently.',
        '`withLatestFrom` reacts only to `save`. With `combineLatest`, each keystroke would save.',
        '`auditTime(0)` combines the changes of one moment, but delivers later.',
        'With signals and `computed`, such intermediate states do not occur.',
      ],
    },
  ],
  lineByLine: [
    { code: 'combineLatest([a$, b$])', note: 'The latest values as an array.' },
    { code: 'combineLatest({ a: a$, b: b$ })', note: 'The latest values with names.' },
    { code: 'startWith(x)', note: 'Prevents everything from waiting for this stream.' },
    { code: 'withLatestFrom(b$)', note: 'Reacts only to the main stream.' },
  ],
  realWorld: [
    'Filtered and sorted lists.',
    'Dashboards that combine several live sources.',
    'Permissions from user and settings.',
  ],
  mistakes: [
    { mistake: 'Nothing arrives.', fix: 'One stream has not delivered yet. Use `startWith` or `tap` to look for it.' },
    { mistake: 'Using it for one-off requests.', fix: '`forkJoin` expresses this better.' },
    { mistake: 'Triggering a save with it.', fix: 'It also runs on other changes. Use `withLatestFrom`.' },
    { mistake: 'Two derivations of the same source.', fix: 'Intermediate states. Use one `map` or `computed`.' },
  ],
  bestPractices: [
    'Use the object form from three streams on.',
    'Use `computed` for state in components.',
    'Give each source a start value or explain the waiting.',
    'Handle errors per source.',
    'Avoid expensive work behind it without `auditTime` or `debounceTime`.',
  ],
  interview: [
    { level: 'beginner', question: 'What does combineLatest deliver, and when for the first time?', answer: 'The latest values of all streams together, as an array or object. For the first time, when each stream has delivered at least one value. After that, with every further value of any stream.' },
    { level: 'beginner', question: 'Why does combineLatest deliver nothing in your component?', answer: 'At least one of the streams has not yet delivered a value, for example a Subject or `valueChanges`, which have no start value. With `startWith` you give a first value. With `tap` per source, you find out which one is silent.' },
    { level: 'intermediate', question: 'What is the difference between combineLatest and withLatestFrom?', answer: '`combineLatest` reacts to every source. `withLatestFrom` belongs to one main stream: only its values trigger something, and the latest values of the others are added. For a click on "Save" that needs the current form, the second is right.' },
    { level: 'intermediate', question: 'What is the difference between combineLatest and forkJoin?', answer: '`forkJoin` waits until all streams have ended and then delivers once the last values. `combineLatest` delivers again and again with every change. For several one-off requests, use `forkJoin`, for ongoing streams `combineLatest`.' },
    { level: 'advanced', question: 'How do you combine ten filters and a request without superfluous requests?', answer: 'First bring the filters together in one state, for example a form group or a signal with an object, so that a joint change delivers only once. Then `debounceTime`, a comparison by content with `distinctUntilChanged`, and `switchMap` for the request. If separate streams are necessary, `auditTime(0)` after `combineLatest` combines simultaneous changes. When a filter changes, the page number should be reset to 1 within the same change, otherwise two requests arise, one of them wrong. With signals: `computed` for the parameters and `httpResource`, which does all this without intermediate states.' },
    { level: 'scenario', question: 'When resetting filters, the server briefly receives requests with mixed old and new values. Explain the cause.', answer: '"Reset" changes several sources one after the other, and `combineLatest` delivers after each change. The first request contains the new text and the old category. `switchMap` cancels the older ones, but they are sent nevertheless. Change the filters together: one object in one signal or `BehaviorSubject`, or `form.reset()`, which delivers once. As a quick improvement, insert `auditTime(0)` or `debounceTime`. A test resets and expects exactly one request with the default values.' },
    { level: 'production', question: 'A dashboard combines six live sources with combineLatest. Since one of them is occasionally unavailable, the whole page stays empty. How do you make it robust?', answer: '`combineLatest` waits for all and ends with an error of one. Give each source its own state: `startWith({ status: "loading" })` and `catchError(() => of({ status: "failed" }))`, plus repetition with growing intervals. Then the page immediately shows everything available, and one tile shows its error. It is often even better to separate the sources completely, one component per tile, since they need not know each other. Combine only where a calculation needs several. Show the age of the data, and measure the availability per source.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Price calculator', task: 'Calculate the total from price, quantity and discount, with sensible start values.', expected: 'Something is displayed from the beginning.' },
    { level: 'intermediate', title: 'Filter', task: 'Build a filtered list once with `combineLatest` and once with `computed`.', expected: 'Both show the same, and you name the differences.' },
    { level: 'advanced', title: 'Proving intermediate states', task: 'Show the inconsistent state with two derived streams, and remove it in three ways.', expected: 'The log contains only consistent lines afterwards.' },
  ],
  quiz: [
    { question: 'When does combineLatest deliver its first value?', options: ['Immediately', 'When the first stream delivers', 'When every stream has delivered at least once', 'When all have ended'], answer: 2, explanation: 'A silent stream holds everything up.' },
    { question: 'What do you use if only the click should trigger?', options: ['combineLatest', 'withLatestFrom', 'zip', 'forkJoin'], answer: 1, explanation: 'The other streams only contribute their latest values.' },
    { question: 'What avoids inconsistent intermediate states in Angular?', options: ['More Subjects', 'setTimeout', 'computed()', 'BehaviorSubject'], answer: 2, explanation: 'Signals calculate with a consistent state.' },
  ],
  diagrams: [],
};
