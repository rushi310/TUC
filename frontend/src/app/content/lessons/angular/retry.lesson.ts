import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'retry',
  title: 'Retry',
  level: 'intermediate',
  minutes: 20,
  summary: 'Repeating failed requests automatically: the retry operator, growing waiting times, and the question of when a repetition is allowed.',

  definition: [
    '`retry` is an RxJS operator. It subscribes again after an error, so the request is sent again.',
    'A good strategy states how often, after what waiting time, and for which errors.',
  ],
  why: [
    'Many errors are short: a lost connection, a restarting server. A second attempt a second later often succeeds without the user noticing anything.',
  ],
  internals: [
    '`retry(3)` repeats immediately up to three times, so there are at most four attempts.',
    '`retry({ count, delay })` waits. `delay` is a number in milliseconds, or a function that receives the error and the number of the attempt and returns an Observable.',
    'If this Observable reports an error, the repetition ends and the error is passed on. This way, you can exclude certain errors.',
    'With exponential backoff, the waiting time doubles: 1 s, 2 s, 4 s. This gives an overloaded server time to recover.',
    'Jitter is a random share. It prevents thousands of clients from asking at the same moment.',
    'Only idempotent operations may be repeated without precautions. A repeated POST can create two orders.',
    '4xx errors should not be repeated, except 408 and 429. The header `Retry-After` states the waiting time.',
  ],
  syntax: [
    {
      title: 'Simple and with options',
      level: 'beginner',
      language: 'typescript',
      code: `import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { retry, throwError, timer } from 'rxjs';

@Service()
export class NewsApi {
  private readonly http = inject(HttpClient);
  readonly simple = this.http.get('/api/news').pipe(retry(2));

  readonly careful = this.http.get('/api/news').pipe(
    retry({
      count: 3,
      delay: (error: HttpErrorResponse, attempt) =>
        error.status === 0 || error.status >= 500 ? timer(1000 * 2 ** (attempt - 1)) : throwError(() => error),
    }),
  );
}`,
    },
  ],
  examples: [
    {
      title: 'A second attempt helps',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { ApplicationConfig, Component, inject, signal } from '@angular/core';
import { defer, of, retry, throwError } from 'rxjs';

@Component({ selector: 'app-root', template: \`<button type="button" (click)="load()">Load</button> <p>{{ text() }}</p>\` })
export class App {
  private readonly http = inject(HttpClient);
  protected readonly text = signal('-');
  protected load(): void {
    this.http.get<string>('/api/news').pipe(retry(2)).subscribe({
      next: (news) => this.text.set(news),
      error: () => this.text.set('given up'),
    });
  }
}

let attempt = 0;
const server = {
  handle: () => defer(() => {
    console.log('attempt', ++attempt);
    return attempt < 3 ? throwError(() => new HttpErrorResponse({ status: 503 })) : of(new HttpResponse({ status: 200, body: 'Good news' }));
  }),
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Load]
-
→ click "Load"
console: attempt 1
console: attempt 2
console: attempt 3
Good news`,
      runnable: true,
      steps: [
        '`retry(2)` means two repetitions after the first attempt.',
        'The user sees only the final result.',
        'The repetitions follow without a pause. For a real server, this is too fast.',
      ],
    },
    {
      title: 'Growing waiting times',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpClient, HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { ApplicationConfig, Component, inject } from '@angular/core';
import { MonoTypeOperatorFunction, defer, retry, throwError, timer } from 'rxjs';

const TEMPORARY = new Set([0, 408, 429, 500, 502, 503, 504]);

/** Repeats only temporary errors, with waiting times of 1, 2, 4 ... times the start value. */
export function retryWithBackoff<T>({ count = 3, startMs = 1000, maxMs = 10_000 } = {}): MonoTypeOperatorFunction<T> {
  return retry({
    count,
    delay: (error: unknown, attempt) => {
      if (!(error instanceof HttpErrorResponse) || !TEMPORARY.has(error.status)) return throwError(() => error);
      const ms = Math.min(startMs * 2 ** (attempt - 1), maxMs);
      console.log('waiting', ms);
      return timer(ms);
    },
  });
}

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="load(503)">Overloaded</button> <button type="button" (click)="load(404)">Missing</button>\`,
})
export class App {
  private readonly http = inject(HttpClient);
  protected load(status: number): void {
    this.http.get('/api/' + status).pipe(retryWithBackoff({ count: 2, startMs: 100 }))
      .subscribe({ error: (e: HttpErrorResponse) => console.log('failed with', e.status) });
  }
}

const server = {
  handle: (r: HttpRequest<unknown>) => defer(() => { console.log('request', r.url); return throwError(() => new HttpErrorResponse({ status: Number(r.url.split('/').at(-1)) })); }),
};
export const appConfig: ApplicationConfig = { providers: [{ provide: HttpBackend, useValue: server }] };`,
      output: `[Overloaded] [Missing]
→ click "Missing"
console: request /api/404
console: failed with 404
→ click "Overloaded"
console: request /api/503
console: waiting 100
→ wait 100 ms
console: request /api/503
console: waiting 200
→ wait 200 ms
console: request /api/503
console: failed with 503`,
      runnable: true,
      steps: [
        'A 404 is not repeated: the entry will not exist in a second either.',
        'With 503, the operator waits 100 and then 200 ms. After two repetitions it gives up.',
        'The operator is a function and can be used at any request.',
        'A random share is missing here, so that the output stays the same. Add it for real use.',
      ],
    },
    {
      title: 'Repeating according to the method, with Retry-After',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import {
  HttpBackend, HttpClient, HttpErrorResponse, HttpHeaders, HttpInterceptorFn, HttpRequest, HttpResponse, provideHttpClient, withInterceptors,
} from '@angular/common/http';
import { ApplicationConfig, Component, InjectionToken, inject } from '@angular/core';
import { defer, of, retry, throwError, timer } from 'rxjs';

export const RANDOM = new InjectionToken<() => number>('RANDOM', { factory: () => Math.random });

const mayRepeat = (request: HttpRequest<unknown>): boolean =>
  ['GET', 'HEAD', 'PUT', 'DELETE'].includes(request.method) || request.headers.has('Idempotency-Key');

export const retryInterceptor: HttpInterceptorFn = (request, next) => {
  if (!mayRepeat(request)) return next(request);
  const random = inject(RANDOM);
  return next(request).pipe(retry({
    count: 2,
    delay: (error: HttpErrorResponse, attempt) => {
      if (![0, 429, 502, 503, 504].includes(error.status)) return throwError(() => error);
      const stated = Number(error.headers?.get('Retry-After'));                   // seconds
      const ms = stated > 0 ? stated * 1000 : random() * 500 * 2 ** attempt;      // full jitter
      console.log('again in', Math.round(ms), 'ms');
      return timer(ms);
    },
  }));
};

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="order()">Order without key</button>
    <button type="button" (click)="order('abc')">Order with key</button>
    <button type="button" (click)="limited()">Limited</button>
  \`,
})
export class App {
  private readonly http = inject(HttpClient);
  private readonly log = { next: (v: unknown) => console.log('result', v), error: (e: HttpErrorResponse) => console.log('error', e.status) };
  protected order(key?: string): void {
    this.http.post('/api/orders', {}, { headers: key ? { 'Idempotency-Key': key } : {} }).subscribe(this.log);
  }
  protected limited(): void { this.http.get('/api/limited').subscribe(this.log); }
}

const calls = new Map<string, number>();
const server = {
  handle: (r: HttpRequest<unknown>) => defer(() => {
    const key = r.url + (r.headers.get('Idempotency-Key') ?? '');
    const n = (calls.get(key) ?? 0) + 1;
    calls.set(key, n);
    console.log(r.method, r.url, 'attempt', n);
    if (n > 1) return of(new HttpResponse({ status: 200, body: 'ok' }));
    return throwError(() => r.url.endsWith('limited')
      ? new HttpErrorResponse({ status: 429, headers: new HttpHeaders({ 'Retry-After': '2' }) })
      : new HttpErrorResponse({ status: 503 }));
  }),
};
export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([retryInterceptor])), { provide: HttpBackend, useValue: server }, { provide: RANDOM, useValue: () => 0.5 }],
};`,
      output: `[Order without key] [Order with key] [Limited]
→ click "Order without key"
console: POST /api/orders attempt 1
console: error 503
→ click "Order with key"
console: POST /api/orders attempt 1
console: again in 500 ms
→ wait 500 ms
console: POST /api/orders attempt 2
console: result ok
→ click "Limited"
console: GET /api/limited attempt 1
console: again in 2000 ms
→ wait 2000 ms
console: GET /api/limited attempt 2
console: result ok`,
      runnable: true,
      steps: [
        'The order without a key is not repeated, since it might already have been saved.',
        'With an idempotency key, the server recognises the repetition, so it is safe.',
        'With `Retry-After`, the server determines the waiting time.',
        'The random share comes from a token, so that it can be fixed in tests.',
      ],
    },
  ],
  lineByLine: [
    { code: 'retry(2)', note: 'Two further attempts after the first.' },
    { code: 'delay: (error, attempt) => ...', note: 'Decides about waiting or giving up.' },
    { code: 'timer(1000 * 2 ** (attempt - 1))', note: '1, 2, 4 seconds.' },
    { code: 'throwError(() => error)', note: 'Ends the repetition.' },
  ],
  realWorld: [
    'Mobile applications repeat reading requests after a dead spot.',
    'Payment services permit repetitions only with a key.',
    'Cloud services recommend exponential backoff with jitter.',
  ],
  mistakes: [
    { mistake: '`retry(10)` without waiting.', fix: 'It puts an overloaded server under even more load. Use a few attempts with growing intervals.' },
    { mistake: 'Repeating every POST.', fix: 'Double orders. Repeat only with an idempotency key.' },
    { mistake: 'Repeating 401 or 422.', fix: 'The result stays the same. Exclude them.' },
    { mistake: '`retry` after `catchError`.', fix: 'The error is already replaced, so nothing is repeated. Place `retry` before it.' },
  ],
  bestPractices: [
    'At most two to three repetitions.',
    'Waiting time with doubling, an upper limit and a random share.',
    'Respect `Retry-After`.',
    'Show the user that it is taking longer, and allow cancelling.',
    'Repeat at one level only: in the interceptor or in the service.',
  ],
  interview: [
    { level: 'beginner', question: 'What does retry(3) do?', answer: 'After an error, it subscribes to the Observable again, at most three times. With HTTP, this means up to four requests. If the last one also fails, the error is passed on. Values that have already arrived are not withdrawn.' },
    { level: 'beginner', question: 'Which HTTP errors are worth repeating?', answer: 'Temporary ones: status 0 (no connection), 408, 429 and 502 to 504, often also 500. Errors such as 400, 401, 403, 404 and 422 do not change on repetition, so the user has to do something.' },
    { level: 'intermediate', question: 'What is exponential backoff, and why is it better than fixed intervals?', answer: 'The waiting time doubles with each attempt, for example 1, 2, 4 seconds. Short faults are bridged quickly, and with longer ones the load on the server decreases. Fixed short intervals can keep an overloaded server from recovering.' },
    { level: 'intermediate', question: 'Where must retry be in relation to catchError?', answer: '`retry` comes before `catchError`. If `catchError` came first, it would replace the error by a value, and `retry` would see no error. In the right order, `catchError` is used only when all attempts have failed.' },
    { level: 'advanced', question: 'What is a retry storm, and how do you prevent it?', answer: 'If a service fails, all clients repeat their requests. If several levels repeat, the attempts multiply: three in the browser, three in the gateway and three in the service give 27 requests. The service cannot recover. Countermeasures: repeat at one level only, few attempts, backoff with jitter, a limit for the proportion of repetitions, and a circuit breaker that stops sending for a while after many errors. The server helps with 429 or 503 and `Retry-After`.' },
    { level: 'scenario', question: 'A customer was charged twice. The log shows two identical requests one second apart. What happened, and how do you prevent it?', answer: 'Probably the answer to the first request was lost or took too long, and an automatic repetition or the user sent it again. The server treated both as new. Refund the amount first. Then: the client creates an idempotency key per payment and uses it in every attempt. The server stores it with a unique index together with the result and returns the same result on repetition, also if the first one is still running. Automatic repetition of POST without a key is switched off. A test simulates a lost answer.' },
    { level: 'production', question: 'How do you determine whether the repetitions in your application are helpful?', answer: 'Record per request the number of attempts and the final result, without personal data. Useful figures are: how many succeeded only because of a repetition, how much longer it took, and how much additional load arises. If hardly any second attempt succeeds, the repetition only delays the error message. If many do, there is a deeper problem that should be fixed instead of hidden. Set an alarm on the proportion of first attempts that fail, since the repetition would otherwise conceal the fault.' },
  ],
  assignments: [
    { level: 'beginner', title: 'First repetition', task: 'Simulate a server that fails twice, and use `retry`.', expected: 'The log shows three attempts and a success.' },
    { level: 'intermediate', title: 'Own operator', task: 'Write `retryWithBackoff` with a maximum waiting time, random share and a list of codes, with tests.', expected: 'The tests use simulated time and take no seconds.' },
    { level: 'advanced', title: 'Interceptor', task: 'Build a repetition that considers method, key and `Retry-After`, and can be switched off per request.', expected: 'A POST without a key is proven to be sent only once.' },
  ],
  quiz: [
    { question: 'How many requests does retry(2) send at most?', options: ['1', '2', '3', '4'], answer: 2, explanation: 'The first attempt and two repetitions.' },
    { question: 'Which request may not be repeated without precautions?', options: ['GET', 'POST', 'PUT', 'HEAD'], answer: 1, explanation: 'It is not idempotent and can create something twice.' },
    { question: 'What is jitter for?', options: ['So that not all clients ask again at the same moment', 'For faster answers', 'For encryption', 'For sorting'], answer: 0, explanation: 'The random share distributes the load.' },
  ],
  diagrams: [],
};
