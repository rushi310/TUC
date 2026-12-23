import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'rx-retry',
  title: 'retry',
  level: 'intermediate',
  minutes: 15,
  summary: 'Subscribing again after an error: number, waiting time with growing intervals, conditions, and repeat for successful streams.',

  definition: [
    '`retry` subscribes to the source again when an error occurs. `retry(3)` permits up to three repetitions after the first attempt.',
  ],
  why: [
    'Many errors are temporary: a short network interruption or an overloaded server. A second attempt often succeeds.',
  ],
  internals: [
    'The options are `count`, `delay` and `resetOnSuccess`. `delay` is a number in milliseconds or a function `(error, attempt) => Observable`.',
    'If the function delivers a value, there is a new attempt. If it reports an error, this is passed on. If it only ends, the stream ends too.',
    'Only cold sources are executed again. A shared result or an already created promise is not.',
    'Without a number, it repeats endlessly.',
    '`retryWhen` is deprecated. `delay` with a function replaces it.',
    '`repeat` subscribes again after a regular end, for example for polling.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { Observable, repeat, retry, throwError, timer } from 'rxjs';

declare const data$: Observable<string>;
declare function isTemporary(error: unknown): boolean;

data$.pipe(retry(2));                                                        // immediately, two more times
data$.pipe(retry({ count: 3, delay: 1000 }));                                // after one second each
data$.pipe(retry({ count: 4, delay: (_, attempt) => timer(2 ** attempt * 250) }));                     // 500, 1000, 2000 ...
data$.pipe(retry({ count: 3, delay: (e) => (isTemporary(e) ? timer(500) : throwError(() => e)) }));    // only some
data$.pipe(repeat({ delay: 5000 }));                                         // again after success`,
    },
  ],
  examples: [
    {
      title: 'Trying again',
      level: 'beginner',
      language: 'typescript',
      filename: 'retry.ts',
      code: `import { defer, of, retry, throwError } from 'rxjs';

let attempt = 0;
const unstable$ = defer(() => {
  attempt++;
  console.log('attempt', attempt);
  return attempt < 3 ? throwError(() => new Error('interrupted')) : of('data');
});

unstable$.pipe(retry(2)).subscribe((v) => console.log('received', v));

attempt = -10;
unstable$.pipe(retry(1)).subscribe({ error: (e: Error) => console.log('gave up:', e.message) });`,
      output: `attempt 1
attempt 2
attempt 3
received data
attempt -9
attempt -8
gave up: interrupted`,
      runnable: true,
      steps: [
        '`retry(2)` means two repetitions, so at most three attempts.',
        'If all fail, the last error reaches the subscriber.',
        '`defer` ensures that each attempt really starts again.',
      ],
    },
    {
      title: 'Growing intervals',
      level: 'intermediate',
      language: 'typescript',
      filename: 'backoff.ts',
      code: `import { defer, of, retry, tap, throwError, timer } from 'rxjs';

const start = Date.now();
const log = (text: string) => console.log(\`\${Date.now() - start} ms: \${text}\`);

let attempt = 0;
defer(() => {
  log('attempt ' + ++attempt);
  return attempt <= 3 ? throwError(() => new Error('503')) : of('ok');
}).pipe(
  retry({
    count: 5,
    delay: (error: Error, retryCount) => {
      const wait = Math.min(100 * 2 ** (retryCount - 1), 1000);       // 100, 200, 400, ... at most 1000
      log(\`\${error.message}, wait \${wait}\`);
      return timer(wait);
    },
  }),
  tap((v) => log(v)),
).subscribe();`,
      output: `0 ms: attempt 1
0 ms: 503, wait 100
→ wait 800 ms
100 ms: attempt 2
100 ms: 503, wait 200
300 ms: attempt 3
300 ms: 503, wait 400
700 ms: attempt 4
700 ms: ok`,
      runnable: true,
      steps: [
        'The interval doubles. An overloaded server gets time to recover.',
        '`Math.min` limits the waiting time.',
        'In practice, add a random share (jitter), so that thousands of clients do not come back at the same moment.',
      ],
    },
    {
      title: 'Only the right errors, and a lasting connection',
      level: 'advanced',
      language: 'typescript',
      filename: 'connection.ts',
      code: `import { Observable, defer, of, repeat, retry, share, take, throwError, timer, concat, delay } from 'rxjs';

class HttpError extends Error { constructor(readonly status: number, readonly retryAfter?: number) { super('status ' + status); } }
const temporary = new Set([0, 408, 429, 502, 503, 504]);

/** Repeats temporary errors and respects the waiting time demanded by the server. */
export function retryTemporary<T>(count: number) {
  return (source$: Observable<T>): Observable<T> => source$.pipe(retry({
    count,
    delay: (error: unknown, n) =>
      error instanceof HttpError && temporary.has(error.status) ? timer(error.retryAfter ?? 10 * 2 ** n) : throwError(() => error),
  }));
}

const sequence = (name: string, results: readonly (HttpError | string)[]) => {
  let i = 0;
  return defer(() => { const r = results[i++]; console.log(name, typeof r === 'string' ? r : r.message); return typeof r === 'string' ? of(r) : throwError(() => r); });
};
const ignore = { error: (e: Error) => console.log('final error:', e.message) };
sequence('A', [new HttpError(503), 'ok']).pipe(retryTemporary(3)).subscribe(ignore);
sequence('B', [new HttpError(422), 'never']).pipe(retryTemporary(3)).subscribe(ignore);          // wrong input: no repetition

// A lasting connection: the counter starts again after each success
setTimeout(() => {
  let connection = 0;
  const live$ = defer(() => { connection++; return concat(of('message ' + connection), throwError(() => new Error('closed')).pipe(delay(0))); });
  live$.pipe(retry({ count: 1, resetOnSuccess: true, delay: 5 }), take(4)).subscribe({ next: (m) => console.log(m), ...ignore });

  // repeat: again after a regular end
  let poll = 0;
  defer(() => of('poll ' + ++poll)).pipe(repeat({ count: 3, delay: 50 }), share()).subscribe((v) => console.log(v));
}, 200);`,
      output: `A status 503
B status 422
final error: status 422
A ok
→ wait 400 ms
message 1
poll 1
message 2
message 3
message 4
poll 2
poll 3`,
      runnable: true,
      steps: [
        '422 means a wrong input. Repeating would change nothing, so the error is passed on immediately.',
        '`retryAfter` lets the server determine the waiting time.',
        'With `resetOnSuccess`, the count applies to errors in a row. Without it, the connection would be given up after the second interruption.',
        '`repeat` is for the regular end, `retry` for the error.',
      ],
    },
  ],
  lineByLine: [
    { code: 'retry(2)', note: 'Two further attempts, immediately.' },
    { code: 'retry({ count, delay: (error, n) => timer(...) })', note: 'Waiting time depending on error and number.' },
    { code: 'throwError(() => error) in delay', note: 'No further attempts.' },
    { code: 'repeat({ delay: 5000 })', note: 'Again after success.' },
  ],
  realWorld: [
    'Reading requests in unstable mobile networks.',
    'Re-establishing a WebSocket connection.',
    'Regular queries with `repeat` until a job is finished.',
  ],
  mistakes: [
    { mistake: 'Repeating every error.', fix: '400, 401, 403, 404 and 422 do not get better. Check the status.' },
    { mistake: 'Repeating immediately and often.', fix: 'This increases the overload. Use growing intervals with a random share.' },
    { mistake: 'Repeating writing requests without a key.', fix: 'Double orders. Use an idempotency key.' },
    { mistake: '`retry` after `shareReplay` or with a finished promise.', fix: 'Nothing is executed again. Use `defer` and the right position.' },
  ],
  bestPractices: [
    'Limit the number and the total time.',
    'Repeat only temporary errors.',
    'Respect `Retry-After`.',
    'Show the user that another attempt is being made.',
    'Let only one layer repeat, otherwise the attempts multiply.',
  ],
  interview: [
    { level: 'beginner', question: 'What does retry do?', answer: 'It subscribes to the source again after an error, up to the stated number. Only when all attempts have failed does the error reach the subscriber. For an HTTP request, this means that it is sent again.' },
    { level: 'beginner', question: 'How many requests does retry(3) send at most?', answer: 'Four: the first attempt plus at most three repetitions. If one of them succeeds, the remaining retries are skipped.' },
    { level: 'intermediate', question: 'What is the difference between retry and repeat?', answer: '`retry` reacts to an error, `repeat` to the regular end. With `repeat({ delay: 5000 })` you query regularly, with `retry` you bridge interruptions. Both subscribe to the source anew and can be combined.' },
    { level: 'intermediate', question: 'How do you repeat only certain errors with growing waiting times?', answer: 'With the function in `delay`: it receives the error and the number of the attempt. For temporary errors return `timer(duration)`, where the duration doubles, for others `throwError(() => error)`. Add an upper limit and a random share.' },
    { level: 'advanced', question: 'How can RxJS retries cause a retry storm, and how do you avoid one?', answer: 'If a service is overloaded, all clients repeat their requests and thereby multiply the load, so that it cannot recover. If several layers repeat, the numbers multiply: three attempts each in the browser, gateway and service make 27. Measures: growing intervals with jitter, few attempts, a budget for repetitions, repeating in one layer only, a circuit breaker that pauses after many errors, and respecting `Retry-After`. The server itself should reject early with 429 or 503.' },
    { level: 'scenario', question: 'retry(3) is in the chain, but in the network tab you see only one request. What could be the reason?', answer: 'The source is not cold: `from(fetch(url))` creates the promise once, and each new subscription receives the same result. Use `defer(() => fetch(url))`. Another reason: `catchError` before `retry` has already replaced the error, or `shareReplay` is before it. The server may also have answered with 200 and an error in the content, so that for RxJS there was no error. Check with `tap({ subscribe, error })` directly before `retry`.' },
    { level: 'production', question: 'After a short failure of the backend, it does not recover because of the load from the browsers. The interceptor repeats every request five times without a pause. What do you do?', answer: 'First relieve: limit requests at the gateway, answer quickly with 503 and `Retry-After`, and roll out an interceptor without repetition, or switch it off with a configuration. Then design it properly: at most two repetitions for GET, only for temporary errors, with growing, randomly scattered intervals, and a pause for all requests after several errors in a row. Check other layers that also repeat. Regular queries stop when the tab is not visible. Test the recovery under load, and monitor the share of repeated requests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Backoff', task: 'Write an operator with growing intervals, an upper limit and a random share.', expected: 'A test with a simulated clock checks the limits of the intervals.' },
    { level: 'intermediate', title: 'Polling', task: 'Query the state of a job every second until it is finished, at most 60 times.', expected: 'Errors are bridged, and the end stops the queries.' },
    { level: 'advanced', title: 'Live connection', task: 'Re-establish a connection after interruptions, and show the state to the user.', expected: 'After a success, the counter begins again.' },
  ],
  quiz: [
    { question: 'How many attempts does retry(2) allow in total?', options: ['1', '2', '3', 'Unlimited'], answer: 2, explanation: 'The first and two repetitions.' },
    { question: 'Which status is not worth repeating?', options: ['503', '429', '504', '422'], answer: 3, explanation: 'The input is wrong, and repeating changes nothing.' },
    { question: 'What do you use to query again after success?', options: ['retry', 'repeat', 'catchError', 'finalize'], answer: 1, explanation: '`retry` reacts only to errors.' },
  ],
  diagrams: [],
};
