import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'debouncetime',
  title: 'debounceTime',
  level: 'intermediate',
  minutes: 15,
  summary: 'Waiting until it is quiet: passing on only the last value after a pause, and the differences from throttleTime, auditTime and sampleTime.',

  definition: [
    '`debounceTime(300)` passes on a value only when no further one has arrived for 300 milliseconds.',
  ],
  why: [
    'Each keystroke would trigger a request. The user is interested only in the result after typing.',
  ],
  internals: [
    'Each new value restarts the waiting time. With a continuous stream, nothing may arrive for a long time.',
    'If the source ends, the waiting value is delivered immediately.',
    '`throttleTime(300)` passes on the first value immediately and then ignores all for 300 ms.',
    '`auditTime(300)` starts a period with the first value and delivers the newest at its end.',
    '`sampleTime(300)` checks at fixed intervals and delivers the newest value if there was a new one.',
    '`debounce(fn)` determines the waiting time for each value, for example none for an empty field.',
    'In Signal Forms, `debounce(path, 300)` does this for a field.',
  ],
  syntax: [
    {
      title: 'In comparison',
      level: 'beginner',
      language: 'typescript',
      code: `import { auditTime, debounceTime, sampleTime, throttleTime } from 'rxjs';

export const byPurpose = {
  'typing is finished': debounceTime(300),
  'react immediately, then pause': throttleTime(300),
  'newest value at most every 300 ms': auditTime(300),
  'measure at fixed intervals': sampleTime(300),
};`,
    },
  ],
  examples: [
    {
      title: 'Waiting for the pause',
      level: 'beginner',
      language: 'typescript',
      filename: 'debounce.ts',
      code: `import { Subject, debounceTime } from 'rxjs';

const input = new Subject<string>();
input.pipe(debounceTime(30)).subscribe((text) => console.log('search for', text));

const keys: [number, string][] = [[0, 'a'], [10, 'an'], [20, 'ang'], [100, 'angu'], [110, 'angular']];
for (const [time, text] of keys) setTimeout(() => { console.log(time + ' ms:', text); input.next(text); }, time);`,
      output: `0 ms: a
10 ms: an
20 ms: ang
search for ang
100 ms: angu
110 ms: angular
search for angular`,
      runnable: true,
      steps: [
        'Between the keystrokes there are only 10 ms, so the waiting time starts anew each time.',
        '30 ms after "ang", it is quiet, and the value is passed on.',
        'Five inputs become two searches.',
      ],
    },
    {
      title: 'Four operators, the same source',
      level: 'intermediate',
      language: 'typescript',
      filename: 'rate.ts',
      code: `import { MonoTypeOperatorFunction, auditTime, debounceTime, interval, map, sampleTime, take, throttleTime, toArray } from 'rxjs';

// 1 to 10, one value every 10 ms
const source$ = interval(10).pipe(take(10), map((n) => n + 1));
const run = (name: string, operator: MonoTypeOperatorFunction<number>) =>
  source$.pipe(operator, toArray()).subscribe((all) => console.log(name.padEnd(13), all.join(' ')));

run('debounceTime', debounceTime(35));
run('throttleTime', throttleTime(35));
run('auditTime', auditTime(35));
run('sampleTime', sampleTime(35));`,
      output: `debounceTime  10
throttleTime  1 5 9
sampleTime    3 7
auditTime     4 8 10`,
      runnable: true,
      steps: [
        '`debounceTime` delivers only the last value, because there was never a pause. It comes with the end of the source.',
        '`throttleTime` takes the first of each period, `auditTime` the last one.',
        '`sampleTime` checks at 35 and 70 ms, independently of the values.',
        'At the end of the source, `auditTime` still holds back 10. It waits for its running period, delivers the value and so finishes last.',
      ],
    },
    {
      title: 'Search field with special cases',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Subject, catchError, debounce, delay, distinctUntilChanged, map, merge, of, startWith, switchMap, timer } from 'rxjs';

const search = (term: string) => { console.log('GET', term); return of('2 results for ' + term).pipe(delay(50)); };

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <label for="q">Search</label> <input id="q" [formControl]="term" (keydown.enter)="now.next(term.value)">
    <p role="status">{{ result() }}</p>
  \`,
})
export class App {
  protected readonly term = new FormControl('', { nonNullable: true });
  protected readonly now = new Subject<string>();

  protected readonly result = toSignal(
    merge(
      this.term.valueChanges.pipe(debounce((text) => (text === '' ? of(0) : timer(300)))),   // empty: immediately
      this.now,                                                                               // Enter: immediately
    ).pipe(
      map((text) => text.trim()),
      distinctUntilChanged(),
      switchMap((text) => (text.length < 2 ? of('type at least 2 letters') : search(text).pipe(catchError(() => of('search not available'))))),
      startWith('ready'),
    ),
    { requireSync: true },
  );
}`,
      output: `Search []
ready
→ type "an" into "Search"
Search [an]
→ type "angular" into "Search"
Search [angular]
→ press "Enter" in "Search"
console: GET angular
2 results for angular
→ wait 300 ms
(no change)
→ type "" into "Search"
Search []
type at least 2 letters`,
      runnable: true,
      steps: [
        '"an" is never searched for, since the next input came within 300 ms.',
        'Enter searches immediately. The delayed value afterwards is the same and is dropped by `distinctUntilChanged`.',
        'With an empty field, there is no waiting: `of(0)` emits at once, and `debounce` passes on the value. `EMPTY` would not work, because `debounce` drops a value whose duration ends without emitting.',
        '`switchMap` remains necessary, because answers can overtake each other even with a pause.',
      ],
    },
  ],
  lineByLine: [
    { code: 'debounceTime(300)', note: 'Passes on after 300 ms of quiet.' },
    { code: 'throttleTime(300)', note: 'First value immediately, then a pause.' },
    { code: 'auditTime(300)', note: 'The newest at the end of each period.' },
    { code: 'debounce((v) => ...)', note: 'Waiting time depending on the value.' },
  ],
  realWorld: [
    'Search fields and automatic saving.',
    'Reacting to a changed window size.',
    'Filters with sliders that trigger a request.',
  ],
  mistakes: [
    { mistake: 'Using it for a save button.', fix: 'The reaction is delayed, and double clicks are nevertheless possible later. Use `exhaustMap`.' },
    { mistake: '`debounceTime` for a continuous stream such as scrolling.', fix: 'Nothing arrives until it stops. Use `auditTime` or `throttleTime`.' },
    { mistake: 'Creating a new chain with each keystroke.', fix: 'Then the waiting time never takes effect. Build the chain once.' },
    { mistake: 'Assuming it replaces `switchMap`.', fix: 'It reduces requests, but does not prevent overtaking.' },
  ],
  bestPractices: [
    '200 to 400 ms are common for inputs.',
    'Display the input itself immediately, and delay only the consequence.',
    'Let Enter work immediately.',
    'Combine it with `distinctUntilChanged`.',
    'Test with a simulated clock.',
  ],
  interview: [
    { level: 'beginner', question: 'What does debounceTime do?', answer: 'It holds back each value for a certain time. If another one arrives during this time, the old one is discarded and the waiting starts again. Only after a pause is the last value passed on.' },
    { level: 'beginner', question: 'What is the difference between debounceTime and throttleTime?', answer: '`debounceTime` waits for quiet and delivers the last value. `throttleTime` delivers the first value immediately and then ignores all others for the time. The first fits for typing, the second for events that should react immediately but not too often.' },
    { level: 'intermediate', question: 'Why is the order debounceTime, distinctUntilChanged, switchMap common for a search?', answer: 'First the typing pause reduces the values, then equal neighbours are removed, for example after deleting and typing the same letter again, and only then does the request begin. The other way round, the comparison would work on the intermediate values, and an unchanged final term would trigger a new search.' },
    { level: 'intermediate', question: 'When does auditTime fit better than debounceTime?', answer: 'With continuous events where intermediate states should be displayed, such as scrolling or dragging. `debounceTime` would deliver nothing until the movement stops. `auditTime(16)` delivers the newest value regularly, about once per image.' },
    { level: 'advanced', question: 'How do you test a chain with debounceTime without real waiting?', answer: 'With a simulated clock: `vi.useFakeTimers()` in Vitest and `vi.advanceTimersByTime(300)`, or the `TestScheduler` of RxJS with marble diagrams, in which `300ms` is a virtual duration. Check the limit: after 299 ms nothing, after 300 ms the value. Further cases are a new value during the waiting time, the end of the source and unsubscribing. Passing the time as a parameter is also helpful, but does not replace the check of the real value.' },
    { level: 'scenario', question: 'The automatic saving with debounceTime(2000) loses the last changes when the page is left. How do you solve it?', answer: 'The waiting value is discarded when the component is destroyed and the subscription ends. Options: before leaving, send the open change immediately, for example in a guard, or let the saving run in a service that lives longer than the component. When closing the tab, `visibilitychange` with `fetch` and `keepalive: true` helps, for small amounts of data. Additionally store the draft locally and offer it when opening again. Display "not saved yet" during the waiting time. Test: type, change the page immediately, check the server.' },
    { level: 'production', question: 'The product team wants "instant" search results, the operations team fewer requests. How do you find a good value for debounceTime?', answer: 'Measure instead of guessing: the distribution of the times between keystrokes and the response time of the search. For many people, the intervals are below 200 ms, so 250 ms are often a good compromise. Reduce requests in other ways: a minimum length, a cache for terms already searched for, cancelling with `switchMap`, and HTTP caching. Make the wait feel shorter by immediately displaying the input and a loading state. Compare two values in an A/B test with the number of requests, the time to the click and the abandonment rate. Consider that people with motor impairments type more slowly.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Search field', task: 'Build a search with 300 ms, a minimum length of two and an immediate start with Enter.', expected: 'A quick input of ten letters causes one request.' },
    { level: 'intermediate', title: 'Comparison', task: 'Display the output of all four operators for mouse movements.', expected: 'You can explain for each one when it is suitable.' },
    { level: 'advanced', title: 'Saving without loss', task: 'Build automatic saving whose last change arrives even when the page is changed.', expected: 'A test changes the page during the waiting time.' },
  ],
  quiz: [
    { question: 'When does debounceTime(300) deliver a value?', options: ['Immediately', 'Every 300 ms', '300 ms after the last value', '300 ms after the first value'], answer: 2, explanation: 'Every new value restarts the waiting time.' },
    { question: 'Which operator delivers the first value immediately?', options: ['debounceTime', 'throttleTime', 'auditTime', 'sampleTime'], answer: 1, explanation: 'Then it ignores the following ones for a while.' },
    { question: 'What does debounceTime not prevent?', options: ['Requests for each keystroke', 'Superfluous intermediate values', 'Answers overtaking each other', 'Many events'], answer: 2, explanation: 'This requires `switchMap`.' },
  ],
  diagrams: [],
};
