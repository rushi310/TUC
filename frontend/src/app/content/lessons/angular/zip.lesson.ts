import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'zip',
  title: 'zip',
  level: 'intermediate',
  minutes: 10,
  summary: 'Connecting values in pairs by their position: first with first, second with second, and how this differs from combineLatest.',

  definition: [
    '`zip` combines the first values of all streams, then the second ones, and so on. It waits until every stream has delivered the value at this position.',
  ],
  why: [
    'Sometimes values belong together by their number, for example a question and its answer, or a value and a beat.',
  ],
  internals: [
    'Faster streams are stored until the others have caught up. With very different speeds, the memory grows.',
    'It ends when one stream has ended and no stored values of it are left.',
    'Surplus values of longer streams are discarded.',
    '`zipWith` is the form for `pipe`.',
    'For lists, RxJS is not needed. A simple `map` with the index is sufficient.',
    'It is rarely needed. Often `combineLatest`, `withLatestFrom` or `forkJoin` is meant.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { interval, of, zip, zipWith } from 'rxjs';

// a       --1-----2--3|
// b       ----x-y------z|
// zip     ----1x--2y---3z|
zip(of(1, 2, 3), of('x', 'y', 'z'));
of(1, 2, 3).pipe(zipWith(interval(1000)));`,
    },
  ],
  examples: [
    {
      title: 'Pairs by position',
      level: 'beginner',
      language: 'typescript',
      filename: 'zip.ts',
      code: `import { of, zip } from 'rxjs';

const names$ = of('Asha', 'Ben', 'Chen');
const points$ = of(10, 20);
zip([names$, points$]).subscribe({ next: ([name, points]) => console.log(name, points), complete: () => console.log('end') });`,
      output: `Asha 10
Ben 20
end`,
      runnable: true,
      steps: [
        'The first name belongs to the first number, and so on.',
        'For "Chen" there is no number. The value is discarded, and the stream ends.',
      ],
    },
    {
      title: 'Compared with combineLatest',
      level: 'intermediate',
      language: 'typescript',
      filename: 'compare.ts',
      code: `import { Subject, combineLatest, zip } from 'rxjs';

const left = new Subject<string>();
const right = new Subject<number>();
zip([left, right]).subscribe(([l, r]) => console.log('zip', l + r));
combineLatest([left, right]).subscribe(([l, r]) => console.log('combineLatest', l + r));

left.next('a');
left.next('b');
left.next('c');
right.next(1);
right.next(2);`,
      output: `zip a1
combineLatest c1
zip b2
combineLatest c2`,
      runnable: true,
      steps: [
        '`zip` stores "a", "b", "c" and connects them in order.',
        '`combineLatest` knows only the latest value "c".',
        '"c" is still waiting in `zip` for a third number.',
      ],
    },
    {
      title: 'Giving out values at a rhythm',
      level: 'advanced',
      language: 'typescript',
      filename: 'pace.ts',
      code: `import { Observable, Subject, concatMap, delay, from, interval, map, of, pairwise, tap, timer, zip } from 'rxjs';

/** Delivers the elements of a list at intervals, the first one immediately. */
const paced = <T>(items: readonly T[], ms: number): Observable<T> => zip([from(items), timer(0, ms)]).pipe(map(([item]) => item));

const start = Date.now();
paced(['ready', 'set', 'go'], 20).subscribe((word) => console.log(Date.now() - start, 'ms', word));

// The same without storing the whole list inside
from(['x', 'y']).pipe(concatMap((v) => of(v).pipe(delay(50)))).subscribe((v) => console.log(Date.now() - start, 'ms', v));

// Neighbouring values: pairwise is more suitable than zip with itself
const price = new Subject<number>();
price.pipe(pairwise(), map(([before, now]) => now - before)).subscribe((d) => console.log('change', d));
[100, 104, 101].forEach((p) => price.next(p));

// Danger: the fast stream accumulates
let stored = 0;
zip([interval(1).pipe(tap(() => stored++)), timer(40)]).subscribe(() => console.log('stored before the first pair: about', Math.round(stored / 10) * 10));`,
      output: `change 4
change -3
0 ms ready
20 ms set
40 ms go
stored before the first pair: about 40
50 ms x
100 ms y`,
      runnable: true,
      steps: [
        '`zip` with a timer gives a rhythm. The stream ends with the list, and the timer is stopped.',
        'For comparing neighbouring values there is `pairwise`.',
        'The last example shows the risk: until the slow stream delivers, all values of the fast one are stored.',
      ],
    },
  ],
  lineByLine: [
    { code: 'zip([a$, b$])', note: 'Connects the values with the same position.' },
    { code: 'timer(0, ms)', note: 'Immediately, and then at fixed intervals.' },
    { code: 'pairwise()', note: 'Previous and current value.' },
  ],
  realWorld: [
    'Displaying slides or animation steps at a rhythm.',
    'Matching requests and answers that arrive in the same order.',
    'Comparing two recordings in tests.',
  ],
  mistakes: [
    { mistake: 'Using it for filters and state.', fix: 'Values wait for a counterpart. Use `combineLatest`.' },
    { mistake: 'Using it for one-off requests.', fix: 'It works, but `forkJoin` expresses it more clearly.' },
    { mistake: 'Streams with very different speeds.', fix: 'The memory grows.' },
    { mistake: 'Relying on the order for matching answers.', fix: 'If one is missing, all following pairs are wrong. Use an id.' },
  ],
  bestPractices: [
    'Use it only if the position really matters.',
    'Match by ids instead of by order.',
    'Comment on why values belong together.',
    'Consider the end of the shorter stream.',
    'For lists, use array methods.',
  ],
  interview: [
    { level: 'beginner', question: 'What does zip do?', answer: 'It connects the values of several streams by position: the first with the first, the second with the second. A pair is delivered only when all have delivered their value for this position.' },
    { level: 'beginner', question: 'How does zip differ from combineLatest?', answer: '`zip` uses each value exactly once and waits for the counterpart. `combineLatest` always uses the latest values, and with each change a new result arises. For state, the second is right, for fixed pairs the first.' },
    { level: 'intermediate', question: 'What happens if the streams have different lengths?', answer: 'The result ends as soon as a stream has ended and no stored value of it is left. Surplus values of the longer stream are discarded. If they are important, this must be handled, for example with a default value after the end.' },
    { level: 'intermediate', question: 'When is zip dangerous for the memory?', answer: 'If one stream delivers much faster than the other. All values without a counterpart are stored. With a sensor delivering a hundred values per second and a click now and then, the memory grows without limit. `withLatestFrom` or `sample` then fit better.' },
    { level: 'advanced', question: 'For which tasks would you really use zip, and what are alternatives?', answer: 'For giving out a list at a rhythm with `zip(from(list), interval(ms))`, although `concatMap` with `delay` does the same and waits for dependent processes. For test comparisons of two sequences. For matching requests and answers, only if the order is guaranteed, otherwise with ids. In everyday applications it is rare, so I would ask in a review whether `forkJoin`, `combineLatest` or `withLatestFrom` is meant.' },
    { level: 'scenario', question: 'In a protocol with a device, commands and answers are connected with zip. After a lost answer, all results are wrong. What do you change?', answer: '`zip` relies on there being an answer for every command. If one is missing, all others shift. Give each command a number that the device returns, and match with `filter` by this number, with a time limit per command. If the device does not support numbers, send only one command at a time with `concatMap`, wait for the answer or the timeout, and discard late answers. Log deviations, and test with lost, duplicated and reordered answers.' },
    { level: 'production', question: 'In the review, you find zip(user$, settings$) in a service with two stores. Users report that settings are sometimes applied late. Explain the problem.', answer: '`zip` waits for a new pair. If the settings change twice while the user stays the same, the second change waits until the user also changes, and then a stored old value is used. What is meant is "always the latest of both", so `combineLatest` or, better, `computed` with signals. Correct it with a test that changes only one of the two sources. Look for further uses of `zip` in the project, because it is often chosen by mistake. Note in the guidelines when which combination operator fits.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Rhythm', task: 'Display the letters of a word one after the other at intervals of 100 ms.', expected: 'The first one appears immediately, and the timer ends with the word.' },
    { level: 'intermediate', title: 'Comparison', task: 'Show with two Subjects the output of `zip`, `combineLatest` and `withLatestFrom`.', expected: 'You predict all three correctly.' },
    { level: 'advanced', title: 'Matching by id', task: 'Match requests and answers that arrive in any order and may be missing.', expected: 'A lost answer affects only its own request.' },
  ],
  quiz: [
    { question: 'What does zip(of(1, 2, 3), of("a", "b")) deliver?', options: ['Three pairs', 'Two pairs', 'One pair', 'Nothing'], answer: 1, explanation: 'The shorter stream determines the end.' },
    { question: 'What does zip do with values without a counterpart?', options: ['It discards them immediately', 'It stores them', 'It repeats them', 'It reports an error'], answer: 1, explanation: 'This can fill the memory.' },
    { question: 'What is usually right for several one-off requests?', options: ['zip', 'forkJoin', 'pairwise', 'interval'], answer: 1, explanation: 'It waits for all and delivers once.' },
  ],
  diagrams: [],
};
