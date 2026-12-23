import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'mergemap',
  title: 'mergeMap',
  level: 'intermediate',
  minutes: 15,
  summary: 'Running all inner streams at the same time, with a limited number, unordered results, and the typical use for independent work.',

  definition: [
    '`mergeMap` starts an inner Observable for each value immediately. All run in parallel, and each result is passed on when it arrives.',
    'The old name `flatMap` is deprecated.',
  ],
  why: [
    'Several independent tasks, for example loading ten files, should not wait for each other.',
  ],
  internals: [
    'The results come in the order in which they are finished, not in the order of the inputs.',
    'The second argument limits the number running at the same time: `mergeMap(load, 3)`. Further values wait.',
    'Without a limit, a thousand values start a thousand requests.',
    '`mergeMap(fn, 1)` corresponds to `concatMap`.',
    'An error in one inner stream ends everything, including the others still running.',
    'If the function returns a stream without an end, such as `interval`, more and more accumulate.',
  ],
  syntax: [
    {
      title: 'Pattern',
      level: 'beginner',
      language: 'typescript',
      code: `import { from, mergeMap, Observable } from 'rxjs';

declare function upload(file: string): Observable<string>;

from(['a.png', 'b.png', 'c.png']).pipe(
  mergeMap((file) => upload(file), 2),       // at most two at the same time
).subscribe();`,
    },
  ],
  examples: [
    {
      title: 'All at the same time',
      level: 'beginner',
      language: 'typescript',
      filename: 'merge-map.ts',
      code: `import { delay, from, mergeMap, of, tap } from 'rxjs';

const durations: Record<string, number> = { A: 30, B: 10, C: 20 };

from(['A', 'B', 'C']).pipe(
  tap((id) => console.log('start', id)),
  mergeMap((id) => of('finished ' + id).pipe(delay(durations[id]))),
).subscribe({ next: (v) => console.log(v), complete: () => console.log('all') });`,
      output: `start A
start B
start C
finished B
finished C
finished A
all`,
      runnable: true,
      steps: [
        'All three start immediately.',
        'The fastest delivers first. If you need the original order, it must be restored.',
        'The end comes only after the last one.',
      ],
    },
    {
      title: 'Limiting, keeping the order, tolerating errors',
      level: 'intermediate',
      language: 'typescript',
      filename: 'limited.ts',
      code: `import { Observable, catchError, defer, delay, from, map, mergeMap, of, switchMap, throwError, timer, toArray } from 'rxjs';

let active = 0;
let highest = 0;
const load = (id: number): Observable<string> => defer(() => {
  highest = Math.max(highest, ++active);
  return timer((6 - id) * 10).pipe(
    switchMap(() => { active--; return id === 3 ? throwError(() => new Error('404')) : of('item ' + id); }),
  );
});

from([1, 2, 3, 4, 5]).pipe(
  mergeMap((id, index) => load(id).pipe(
    catchError((e: Error) => of('missing ' + e.message)),         // one error does not stop the others
    map((value) => ({ index, value })),
  ), 2),
  toArray(),
  map((all) => all.sort((a, b) => a.index - b.index).map((x) => x.value)),
  delay(0),
).subscribe((list) => { console.log(list.join(' | ')); console.log('at most', highest, 'at the same time'); });`,
      output: `item 1 | item 2 | missing 404 | item 4 | item 5
at most 2 at the same time`,
      runnable: true,
      steps: [
        'The number 2 spares the server and the browser.',
        'The index is carried along, and the list is sorted by it at the end.',
        '`catchError` inside turns the error into a value, so the remaining requests finish.',
        'If the number of requests is known and small, `forkJoin` is shorter and keeps the order.',
      ],
    },
    {
      title: 'Independent events per entry',
      level: 'advanced',
      language: 'typescript',
      filename: 'per-entry.ts',
      code: `import { Observable, Subject, exhaustMap, groupBy, map, mergeMap, timer } from 'rxjs';

interface Click { readonly id: string; readonly time: number; }

const remove = (id: string): Observable<string> => timer(30).pipe(map(() => 'removed ' + id));

const clicks = new Subject<string>();
clicks.pipe(
  groupBy((id) => id, { duration: () => timer(100) }),            // one stream per entry, removed after 100 ms
  mergeMap((entry$) => entry$.pipe(
    exhaustMap((id) => { console.log('DELETE', id); return remove(id); }),   // per entry: ignore double clicks
  )),
).subscribe((v) => console.log(v));

clicks.next('a');
clicks.next('a');                                                  // double click: ignored
setTimeout(() => clicks.next('b'), 10);                            // another entry: runs in parallel
setTimeout(() => clicks.next('a'), 60);                            // later again: permitted

export type { Click };`,
      output: `DELETE a
DELETE b
removed a
removed b
DELETE a
removed a`,
      runnable: true,
      steps: [
        '`groupBy` divides the stream by entry, and `mergeMap` runs the groups in parallel.',
        'Within a group, `exhaustMap` ignores the second click. Different entries do not block each other.',
        '`exhaustMap` alone would have ignored the click on "b", because "a" was still running.',
        '`duration` removes groups. Otherwise one would remain in memory for each id ever used.',
      ],
    },
  ],
  lineByLine: [
    { code: 'mergeMap(fn)', note: 'Starts an inner stream for each value, all in parallel.' },
    { code: 'mergeMap(fn, 2)', note: 'At most two at the same time.' },
    { code: 'groupBy((x) => x.id)', note: 'One stream per key.' },
    { code: 'toArray()', note: 'Collects everything until the end.' },
  ],
  realWorld: [
    'Uploading several files with a limited number.',
    'Deleting several list entries independently of each other.',
    'Loading further information for many results.',
  ],
  mistakes: [
    { mistake: 'No limit for large lists.', fix: 'Overload and error 429. Set the second argument.' },
    { mistake: 'Relying on the order.', fix: 'Carry the index along, or use `concatMap`.' },
    { mistake: 'Using it for a search.', fix: 'Old answers overwrite new ones. Use `switchMap`.' },
    { mistake: 'One error ends all.', fix: '`catchError` inside.' },
  ],
  bestPractices: [
    'Always limit the number.',
    'Use it for tasks that do not depend on each other.',
    'Prefer one endpoint for several ids to many individual requests.',
    'Display the progress for longer processes.',
    'Collect errors and offer a repetition for them.',
  ],
  interview: [
    { level: 'beginner', question: 'What does mergeMap do?', answer: 'It starts an inner Observable for each value and lets all run at the same time. Results are passed on as soon as they arrive. Nothing is cancelled and nothing waits, unless a limit is stated.' },
    { level: 'beginner', question: 'Does mergeMap keep the order of the results?', answer: 'No. The order depends on how long each inner stream takes. If the order is important, use `concatMap`, which waits, or carry the index along and sort at the end.' },
    { level: 'intermediate', question: 'How do you limit the number of parallel requests?', answer: 'With the second argument: `mergeMap(load, 4)`. If four are running, further values wait in a queue until one is finished. This protects the server and prevents your own requests from blocking each other in the browser.' },
    { level: 'intermediate', question: 'When do you use mergeMap and when forkJoin?', answer: '`forkJoin` starts a fixed number of Observables and delivers all last values together in the original order. `mergeMap` processes a stream whose number need not be known, delivers results individually and can limit how many run. For twenty or more requests, `mergeMap` with a limit is better.' },
    { level: 'advanced', question: 'What does groupBy in combination with mergeMap achieve, and what must be observed?', answer: '`groupBy` creates a stream per key, for example per article. With `mergeMap`, all groups run in parallel, and inside, each has its own rule such as `switchMap` or `exhaustMap`. This way, changes of one article are processed in order without blocking others. Groups stay in memory until the source ends or `duration` ends them. With `switchMap` outside, the next group would cancel the previous one, and with `concatMap` the second would never begin.' },
    { level: 'scenario', question: 'You have to upload 500 photos from the browser. Describe the solution.', answer: 'A stream of files with `mergeMap(upload, 3)`. Each upload reports progress, repeats temporary errors with growing intervals and, after the final failure, delivers a result object instead of an error. The interface shows the overall progress and a list of failed ones with "Try again". Cancelling unsubscribes from everything. Before sending, check the type and size, and reduce the images in a web worker if permitted. A client-generated id prevents duplicates when repeating. For very large files, upload in parts directly to the object storage. Test with a slow network and an interruption.' },
    { level: 'production', question: 'After a release, the API reports many 429 responses. A list of 200 customers loads the status of each with mergeMap. What do you do?', answer: 'As an immediate measure, limit the number to a few and observe `Retry-After`. Then remove the cause: 200 individual requests for one page are the N+1 problem over the network. Ask for an endpoint that delivers the status for several ids, or include it in the list answer. Load only visible rows, with pages or virtual scrolling, and cache results briefly. Check why this was not noticed before: test data with few customers. Add a limit for requests per page to the monitoring.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Parallel loading', task: 'Load ten items with at most three at the same time, and log the active number.', expected: 'The number never exceeds three.' },
    { level: 'intermediate', title: 'Order', task: 'Extend the first task so that the results appear in the order of the inputs.', expected: 'This also works if the first one is the slowest.' },
    { level: 'advanced', title: 'Per entry', task: 'Save changes to list entries so that each entry is processed in sequence, but different ones in parallel.', expected: 'A log with times proves both.' },
  ],
  quiz: [
    { question: 'In which order do results arrive with mergeMap?', options: ['In the order of the inputs', 'In the order in which they are finished', 'Alphabetically', 'In reverse'], answer: 1, explanation: 'mergeMap runs the inner Observables in parallel and emits each result as soon as it finishes, not in source order.' },
    { question: 'What does mergeMap(load, 3) mean?', options: ['Three attempts', 'Three seconds', 'At most three at the same time', 'Only three values'], answer: 2, explanation: 'The second argument limits concurrency: at most three inner Observables run at once and the rest wait in a queue.' },
    { question: 'What corresponds to mergeMap(fn, 1)?', options: ['concatMap', 'switchMap', 'exhaustMap', 'map'], answer: 0, explanation: 'One after the other, without cancelling.' },
  ],
  diagrams: [],
};
