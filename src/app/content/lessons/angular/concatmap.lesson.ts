import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'concatmap',
  title: 'concatMap',
  level: 'intermediate',
  minutes: 15,
  summary: 'Processing one after the other in order: nothing is cancelled and nothing overtakes. Right for saving, with the risk of a growing queue.',

  definition: [
    '`concatMap` starts the next inner Observable only when the previous one has ended. The order is preserved.',
  ],
  why: [
    'With changes to the same data, the order matters: first create, then change, then delete.',
  ],
  internals: [
    'Waiting values are kept in a queue in memory.',
    'The function is called only when it is the value\'s turn, so the request is not created earlier.',
    'If an inner stream never ends, everything after it waits forever.',
    'If an inner one reports an error, the stream ends, and waiting values are lost. `catchError` inside prevents this.',
    'If values arrive faster than they are processed, the queue grows.',
    '`concat(a$, b$)` does the same with fixed streams.',
  ],
  syntax: [
    {
      title: 'Pattern',
      level: 'beginner',
      language: 'typescript',
      code: `import { Observable, catchError, concatMap, of } from 'rxjs';

declare const changes$: Observable<string>;
declare function save(text: string): Observable<string>;

changes$.pipe(
  concatMap((text) => save(text).pipe(catchError(() => of('failed: ' + text)))),
).subscribe();`,
    },
  ],
  examples: [
    {
      title: 'One after the other',
      level: 'beginner',
      language: 'typescript',
      filename: 'concat-map.ts',
      code: `import { Observable, concatMap, defer, delay, from, of } from 'rxjs';

const durations: Record<string, number> = { A: 30, B: 10, C: 20 };
const work = (id: string): Observable<string> => defer(() => { console.log('start', id); return of('finished ' + id).pipe(delay(durations[id])); });

from(['A', 'B', 'C']).pipe(concatMap(work)).subscribe({ next: (v) => console.log(v), complete: () => console.log('all') });`,
      output: `start A
finished A
start B
finished B
start C
finished C
all`,
      runnable: true,
      steps: [
        'B starts only after A has ended, although all three values were there from the beginning.',
        'The results have the same order as the inputs. The total duration is the sum, here 60 ms.',
      ],
    },
    {
      title: 'A queue for saving',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, concatMap, map, of, switchMap, throwError, timer } from 'rxjs';

const save = (text: string): Observable<string> =>
  timer(100).pipe(switchMap(() => (text === 'bad' ? throwError(() => new Error('rejected')) : of('saved ' + text))));

@Component({
  selector: 'app-root',
  template: \`
    @for (t of ['one', 'bad', 'two']; track t) { <button type="button" (click)="add(t)">{{ t }}</button> }
    <p>open: {{ open() }}</p>
    @for (line of log(); track $index) { <p>{{ line }}</p> }
  \`,
})
export class App {
  private readonly queue = new Subject<string>();
  protected readonly open = signal(0);
  protected readonly log = signal<readonly string[]>([]);

  constructor() {
    this.queue.pipe(
      concatMap((text) => save(text).pipe(catchError((e: Error) => of(\`\${text} \${e.message}\`)), map((line) => line))),
      takeUntilDestroyed(),
    ).subscribe((line) => { this.open.update((n) => n - 1); this.log.update((all) => [...all, line]); });
  }

  protected add(text: string): void { this.open.update((n) => n + 1); this.queue.next(text); }
}`,
      output: `[one]
[bad]
[two]
open: 0
→ click "one"
open: 1
→ click "bad"
open: 2
→ wait 100 ms
open: 1
saved one
→ click "two"
open: 2
→ wait 200 ms
open: 0
bad rejected
saved two`,
      runnable: true,
      steps: [
        'Saving continues in the background while new tasks are added.',
        'The failed task does not stop the queue, because the error is handled inside.',
        'The number of open tasks shows the user that work is still in progress. Warn before closing as long as it is above 0.',
        'If the page is left, waiting tasks are lost. For this case, the queue belongs in a service or in storage.',
      ],
    },
    {
      title: 'Waiting forever, and a growing queue',
      level: 'advanced',
      language: 'typescript',
      filename: 'queue-problems.ts',
      code: `import { NEVER, Observable, Subject, concatMap, defer, delay, from, interval, map, merge, of, take, timeout, catchError, bufferTime, filter } from 'rxjs';

// 1) A task without an end blocks everything. A time limit helps
const tasks: Record<string, Observable<string>> = { a: of('a done'), hangs: NEVER, b: of('b done') };
from(['a', 'hangs', 'b']).pipe(
  concatMap((name) => tasks[name].pipe(timeout(20), catchError(() => of(name + ' gave up')))),
).subscribe((v) => console.log(v));

// 2) Values every 5 ms, processing 20 ms: the queue grows
let waiting = 0;
let highest = 0;
interval(5).pipe(take(12), map((n) => { highest = Math.max(highest, ++waiting); return n; }),
  concatMap((n) => defer(() => of(n).pipe(delay(20)))),
).subscribe({ next: () => waiting--, complete: () => console.log('individually: highest number waiting', highest) });

// 3) Combining into packets
const packets: number[] = [];
const source = new Subject<number>();
source.pipe(bufferTime(30), filter((packet) => packet.length > 0), concatMap((packet) => of(packet.length).pipe(delay(20))))
  .subscribe((size) => packets.push(size));
merge(interval(5).pipe(take(12))).subscribe((n) => source.next(n));
setTimeout(() => console.log('in packets:', packets.length < 12, '| values', packets.reduce((a, b) => a + b, 0)), 400);
setTimeout(() => source.complete(), 410);`,
      output: `a done
hangs gave up
b done
individually: highest number waiting 9
in packets: true | values 12`,
      runnable: true,
      steps: [
        '`timeout` limits every task. Without it, "b" would never begin.',
        'If the source is permanently faster than the processing, memory and delay grow without limit.',
        '`bufferTime` collects values and processes them in one request. All twelve values are processed, with fewer requests.',
        'Alternatives: keep only the newest (`switchMap`, `auditTime`) or run several in parallel (`mergeMap`).',
      ],
    },
  ],
  lineByLine: [
    { code: 'concatMap(save)', note: 'Starts the next one only when the previous one has finished.' },
    { code: 'catchError inside', note: 'The queue continues after an error.' },
    { code: 'timeout(20)', note: 'Limits the waiting time for one task.' },
    { code: 'bufferTime(30)', note: 'Collects values over a period of time.' },
  ],
  realWorld: [
    'Automatic saving of a document.',
    'Animations or steps of an installation in sequence.',
    'Synchronising changes made offline.',
  ],
  mistakes: [
    { mistake: 'Using it for a search.', fix: 'Outdated requests are still processed. Use `switchMap`.' },
    { mistake: 'Passing an inner stream without an end.', fix: 'Everything after it waits. Use `take` or `timeout`.' },
    { mistake: '`catchError` only outside.', fix: 'The waiting tasks are lost.' },
    { mistake: 'Independent tasks in sequence.', fix: 'Unnecessarily slow. Use `mergeMap` with a limit.' },
  ],
  bestPractices: [
    'Use it when the order matters.',
    'Display open tasks.',
    'Handle errors per task.',
    'Limit the length of the queue.',
    'Make saving repeatable, with an id or version.',
  ],
  interview: [
    { level: 'beginner', question: 'What does concatMap do?', answer: 'It processes the values in order. For each one, an inner Observable is started, and the next one begins only after it has ended. Nothing is cancelled, and the results have the order of the inputs.' },
    { level: 'beginner', question: 'What is the difference between concatMap and mergeMap?', answer: '`concatMap` processes one after the other and keeps the order. `mergeMap` starts all immediately and delivers in the order of completion. The first takes longer, but is right for dependent steps.' },
    { level: 'intermediate', question: 'Why is concatMap suitable for saving changes?', answer: 'Each change is transferred completely, and in the right order. With `mergeMap`, an older change could overtake a newer one and overwrite it, and with `switchMap` a running one would be cancelled.' },
    { level: 'intermediate', question: 'What happens to the waiting values if an inner stream fails?', answer: 'Without error handling inside, the entire stream ends, and the waiting values are discarded without a message. With `catchError` inside the function, the queue continues. Failed tasks should be kept and displayed so that they can be repeated.' },
    { level: 'advanced', question: 'What is backpressure, and how do you deal with it in RxJS?', answer: 'Values arise faster than they can be processed. RxJS has no mechanism to slow down the source, as streams in Node.js have. With `concatMap`, the queue grows without limit. Strategies: discard intermediate values with `auditTime`, `throttleTime` or `switchMap`, combine them with `bufferTime` or `bufferCount`, process several in parallel with a limit, or request the next values only when the previous ones are finished, for example with `expand` or an iterator. Which is right depends on whether every value counts.' },
    { level: 'scenario', question: 'A user clicks quickly on "Up" five times to move an entry. The final order is sometimes wrong. How do you solve it?', answer: 'Parallel requests overtake each other. `concatMap` sends them in order. It is even better to send the resulting target order after a short pause, with `debounceTime` and the whole state, since the intermediate steps do not matter. The interface changes immediately and is corrected with the answer of the server. A version number recognises changes by other users. Test with responses in a random order.' },
    { level: 'production', question: 'An application for field staff saves changes made offline in a queue. After a faulty entry, nothing is synchronised any more. How do you improve it?', answer: 'The first task is rejected permanently and blocks the rest. Distinguish errors: without a network, wait and repeat, with 400 or 422, take the task out of the queue and present it to the user for correction, with 409 resolve the conflict. Tasks that depend on the faulty one, such as changes to an entry that was not created, must wait as well, so order the queues per record. Each task has an id, so that repeating creates no duplicates. Store the queue persistently in IndexedDB. Display the open and faulty ones, and report growing queues to the monitoring.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Order', task: 'Process five tasks with different durations in sequence, and measure the total time.', expected: 'It corresponds to the sum of the durations.' },
    { level: 'intermediate', title: 'Saving queue', task: 'Build a queue in a service with a display of open and failed tasks, and a repetition.', expected: 'A failed task does not block the others.' },
    { level: 'advanced', title: 'Comparison', task: 'Run the same inputs through `concatMap`, `mergeMap`, `switchMap` and `exhaustMap`.', expected: 'You predict the four outputs correctly.' },
  ],
  quiz: [
    { question: 'When does concatMap start the next inner stream?', options: ['Immediately', 'After one second', 'After the previous one has ended', 'When the user clicks'], answer: 2, explanation: 'Thereby the order is preserved.' },
    { question: 'What happens with concatMap if an inner stream never ends?', options: ['Everything after it waits', 'It is skipped', 'An error arises immediately', 'It is cancelled'], answer: 0, explanation: 'Use `timeout` or `take`.' },
    { question: 'What fits for saves that must not overtake each other?', options: ['switchMap', 'mergeMap', 'concatMap', 'debounceTime alone'], answer: 2, explanation: 'Each is completed, in order.' },
  ],
  diagrams: [],
};
