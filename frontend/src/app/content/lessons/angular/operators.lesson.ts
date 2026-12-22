import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'operators',
  title: 'Operators',
  level: 'intermediate',
  minutes: 25,
  summary: 'Functions that turn one stream into another: pipe, reading marble diagrams, finding the right operator, and writing your own.',

  definition: [
    'An operator is a function that receives an Observable and returns a new one. The original stays unchanged.',
    'Operators are connected in `pipe()` and run from top to bottom.',
  ],
  why: [
    'Instead of variables, timers and conditions in callbacks, the steps are described one after the other.',
  ],
  internals: [
    'Creation functions such as `of`, `from`, `interval` and `combineLatest` create streams. Pipeable operators such as `map` and `filter` change them.',
    'Nothing runs until somebody subscribes. Then the subscription passes through the chain from bottom to top to the source, and the values flow from top to bottom.',
    'In a marble diagram, time runs from left to right: `a`, `b` are values, `|` is the end, `#` is an error, `-` is a unit of time.',
    'Since RxJS 7.2, all operators are imported directly from `rxjs`.',
    'Groups: transforming (`map`, `scan`), selecting (`filter`, `take`), time (`debounceTime`), combining (`combineLatest`), flattening (`switchMap`), errors (`catchError`, `retry`), sharing (`shareReplay`).',
    'An own operator is usually a function that returns a `pipe` of ready-made ones. Its type is `OperatorFunction<In, Out>`.',
  ],
  syntax: [
    {
      title: 'Chain and marble diagram',
      level: 'beginner',
      language: 'typescript',
      code: `import { filter, map, of } from 'rxjs';

// source           1--2--3--4|
// filter(even)     ---2-----4|
// map(x * 10)      ---20----40|
of(1, 2, 3, 4).pipe(
  filter((n) => n % 2 === 0),
  map((n) => n * 10),
).subscribe((n) => console.log(n));`,
    },
  ],
  examples: [
    {
      title: 'Following a chain',
      level: 'beginner',
      language: 'typescript',
      filename: 'pipe.ts',
      code: `import { filter, map, of, take, tap } from 'rxjs';

of(1, 2, 3, 4, 5, 6).pipe(
  tap((n) => console.log('source', n)),
  filter((n) => n % 2 === 0),
  map((n) => n * n),
  take(2),
).subscribe({ next: (n) => console.log('  result', n), complete: () => console.log('end') });`,
      output: `source 1
source 2
  result 4
source 3
source 4
  result 16
end`,
      runnable: true,
      steps: [
        'Each value passes through the whole chain before the next one comes. No intermediate lists arise, unlike with arrays.',
        'After two results, `take(2)` ends the stream. 5 and 6 are not even requested.',
        '`tap` does not change anything and is suitable for observing.',
      ],
    },
    {
      title: 'Collecting over time',
      level: 'intermediate',
      language: 'typescript',
      filename: 'scan.ts',
      code: `import { Subject, distinctUntilChanged, map, merge, scan, startWith } from 'rxjs';

const plus = new Subject<void>();
const minus = new Subject<void>();
const reset = new Subject<void>();

// Each stream delivers a function that changes the state
const count$ = merge(
  plus.pipe(map(() => (n: number) => n + 1)),
  minus.pipe(map(() => (n: number) => Math.max(0, n - 1))),
  reset.pipe(map(() => () => 0)),
).pipe(
  scan((count, change) => change(count), 0),
  startWith(0),
  distinctUntilChanged(),
);

count$.subscribe((n) => console.log('count', n));
plus.next();
plus.next();
minus.next();
minus.next();
minus.next();          // stays 0, is not reported again
plus.next();
reset.next();`,
      output: `count 0
count 1
count 2
count 1
count 0
count 1
count 0`,
      runnable: true,
      steps: [
        '`merge` combines three sources into one stream.',
        '`scan` works like `reduce`, but delivers every intermediate state.',
        '`startWith` gives the start value, and `distinctUntilChanged` suppresses equal neighbours.',
        'For such a simple counter, a signal is easier. `scan` is worthwhile if the events come from different streams.',
      ],
    },
    {
      title: 'Own operators',
      level: 'advanced',
      language: 'typescript',
      filename: 'custom-operators.ts',
      code: `import { MonoTypeOperatorFunction, Observable, OperatorFunction, filter, map, of, pipe, tap } from 'rxjs';

/** From ready-made parts: removes null and undefined, also from the type. */
export function notNull<T>(): OperatorFunction<T, NonNullable<T>> {
  return filter((value): value is NonNullable<T> => value !== null && value !== undefined);
}

/** Several steps as one, with pipe(). */
export const parseNumbers = (): OperatorFunction<string, number> =>
  pipe(map((text: string) => Number(text.trim())), filter((n) => !Number.isNaN(n)));

/** With options, for debugging. Does not change the values. */
export function debug<T>(name: string, enabled = true): MonoTypeOperatorFunction<T> {
  return enabled ? tap({ next: (v) => console.log(name, v), complete: () => console.log(name, 'end') }) : (source) => source;
}

/** From scratch: groups values in pairs (previous, current). State belongs in the inner function. */
export function withPrevious<T>(): OperatorFunction<T, { previous: T | undefined; current: T }> {
  return (source) => new Observable((subscriber) => {
    let previous: T | undefined;                          // one per subscription
    return source.subscribe({
      next: (current) => { subscriber.next({ previous, current }); previous = current; },
      error: (e: unknown) => subscriber.error(e),
      complete: () => subscriber.complete(),
    });
  });
}

const numbers$ = of('1', null, ' 22 ', 'x', undefined, '3').pipe(notNull(), parseNumbers(), debug('number'), withPrevious());
numbers$.subscribe(({ previous, current }) => console.log(previous, '->', current));
console.log('second subscription');
numbers$.pipe(map((p) => p.previous)).subscribe((p) => console.log('previous', p));`,
      output: `number 1
undefined -> 1
number 22
1 -> 22
number 3
22 -> 3
number end
second subscription
number 1
previous undefined
number 22
previous 1
number 3
previous 22
number end`,
      runnable: true,
      steps: [
        '`notNull` is only a typed `filter`. After that, TypeScript knows that `null` is excluded.',
        'The free function `pipe` combines several operators into a new one.',
        '`withPrevious` was written from scratch. Errors, end and unsubscribing must be passed on.',
        'The variable `previous` is inside `new Observable`. If it were outside, all subscriptions would share it, and the second would begin with a wrong value.',
      ],
    },
  ],
  lineByLine: [
    { code: 'source$.pipe(a(), b(), c())', note: 'Connects operators. The source stays unchanged.' },
    { code: 'scan((state, event) => ..., start)', note: 'Collects and delivers every state.' },
    { code: 'OperatorFunction<In, Out>', note: 'Type of an operator.' },
    { code: '(source) => new Observable(...)', note: 'Basic shape of an own operator.' },
  ],
  realWorld: [
    'Searches combine `debounceTime`, `distinctUntilChanged` and `switchMap`.',
    'Teams collect their operators such as `notNull` in a common file.',
    'The website rxmarbles.com and the operator decision tree of the RxJS documentation help with choosing.',
  ],
  mistakes: [
    { mistake: 'Calling an operator without `pipe`: `source$.map(...)`.', fix: 'This was the notation of RxJS 5. Use `pipe`.' },
    { mistake: 'Ignoring the return value of `pipe()`.', fix: 'It does not change the source. Use the result.' },
    { mistake: 'Importing from `rxjs/operators`.', fix: 'Deprecated since version 7.2. Import from `rxjs`.' },
    { mistake: 'State outside the inner function in an own operator.', fix: 'Subscriptions influence each other.' },
  ],
  bestPractices: [
    'Prefer ready-made operators to own ones.',
    'One operator per line.',
    'Keep functions in operators free of side effects, except in `tap`.',
    'Choose flattening operators deliberately.',
    'Draw a marble diagram in difficult cases.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an RxJS operator?', answer: 'A function that creates a new Observable from an existing one, for example with changed, filtered or delayed values. Operators are combined in `pipe()`. The source remains unchanged, and nothing runs before subscribing.' },
    { level: 'beginner', question: 'In which order do operators in pipe() run?', answer: 'From top to bottom, in the order in which they are listed. Each value passes through the chain individually. The order is important: `take(2)` before `filter` takes the first two values, after it the first two matching ones.' },
    { level: 'intermediate', question: 'How do you read a marble diagram?', answer: 'Time runs from left to right. Each circle or letter is a value, a vertical line is the end, and a cross is an error. Below the source line is the operator, and below that the result. So you see, for example, that `debounceTime` drops values that follow each other quickly.' },
    { level: 'intermediate', question: 'What is the difference between scan and reduce?', answer: 'Both combine values with a function. `reduce` delivers only one result when the source has completed. `scan` delivers the intermediate state with each value. For streams without an end, such as clicks, `reduce` would never deliver anything.' },
    { level: 'advanced', question: 'How do you write an own operator, and what do you pay attention to?', answer: 'In most cases as a function that returns `pipe(...)` of existing operators, with precise types. If that is not enough, as `(source) => new Observable((subscriber) => source.subscribe({...}))`. It must pass on `error` and `complete`, return the subscription for unsubscribing, catch exceptions of user functions and pass them on as an error, and keep state per subscription. Tests with the `TestScheduler` and marble diagrams check values, time, errors and unsubscribing.' },
    { level: 'scenario', question: 'You have to explain a chain of fourteen operators that nobody understands any more. How do you proceed?', answer: 'First understand: add a `tap` or `debug` after each step and run typical cases. Draw a marble diagram. Then divide: groups with a meaning become named operators or intermediate streams, such as `searchTerm$` and `results$`. Remove superfluous steps, such as double `distinctUntilChanged`. Consider whether parts can be replaced by signals and `computed`, because only state is derived there. Before changing, record the behaviour with tests, especially errors and fast consecutive inputs. At the end, the reader should understand the purpose from the names.' },
    { level: 'production', question: 'Your application uses three different versions of the same own operators in several projects. How do you organise it?', answer: 'Compare the versions and their deviations, since some contain corrected errors. Decide which are still necessary: many have meanwhile been replaced by RxJS or Angular, such as `takeUntilDestroyed`. The rest goes into a small internal package with documentation, marble tests and semantic versioning, with `rxjs` as a peer dependency. The projects change over step by step, with a lint rule that forbids the old imports. The package gets an owner and clear rules on what belongs in it, so that it does not become a collection of everything.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Chain', task: 'Take numbers, keep the even ones, square them and stop after three.', expected: 'You can predict the output, including the order.' },
    { level: 'intermediate', title: 'Operator notNull', task: 'Write it with correct types, and use it for a list with gaps.', expected: 'After it, TypeScript no longer requires a check.' },
    { level: 'advanced', title: 'Marble tests', task: 'Test an own operator with the `TestScheduler`, including error and unsubscribing.', expected: 'The tests run without real waiting time.' },
  ],
  quiz: [
    { question: 'What does pipe() change about the source?', options: ['It deletes it', 'Nothing, it returns a new Observable', 'It starts it', 'It ends it'], answer: 1, explanation: 'The result must be used.' },
    { question: 'Which operator delivers every intermediate sum?', options: ['reduce', 'map', 'scan', 'last'], answer: 2, explanation: '`reduce` delivers only at the end.' },
    { question: 'Where does the state of an own operator belong?', options: ['In a global variable', 'In the function that runs per subscription', 'In localStorage', 'In the component'], answer: 1, explanation: 'Otherwise subscriptions influence each other.' },
  ],
  diagrams: ['rxjs-observable'],
};
