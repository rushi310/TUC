import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'service-testing',
  title: 'Service Testing',
  level: 'advanced',
  minutes: 20,
  summary: 'Testing services with TestBed.inject, HTTP requests with HttpTestingController, replacing dependencies, time, and functions such as guards and interceptors.',

  definition: [
    'A service test gets the service from the injector, calls its methods and checks results and effects, without a component.',
    '`HttpTestingController` intercepts requests of `HttpClient`: you check them and determine the answer.',
  ],
  why: [
    'Services contain the rules and access to the server. Tests for them are quick and find most of the errors in logic.',
  ],
  internals: [
    '`provideHttpClientTesting()` replaces the connection. Nothing is sent.',
    '`expectOne(url)` finds exactly one request and fails if there are none or several. `flush(data)` answers it.',
    '`http.verify()` in `afterEach` checks that no unexpected requests remain open.',
    'Errors: `flush(\'text\', { status: 500, statusText: \'Server Error\' })` or `error(new ProgressEvent(\'error\'))` for a missing connection.',
    'Interceptors must be registered in the test as well: `provideHttpClient(withInterceptors([...]))`.',
    'Guards, resolvers and interceptors are functions. `TestBed.runInInjectionContext(() => guard(...))` gives them an injection context.',
    'Dependencies are replaced with `{ provide: X, useValue: ... }`.',
  ],
  syntax: [
    {
      title: 'Basics',
      level: 'beginner',
      language: 'typescript',
      code: `import { HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Service, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';

@Service()
export class Users { private readonly http = inject(HttpClient); byId(id: number) { return this.http.get<{ name: string }>(\`/api/users/\${id}\`); } }

it('loads a user', () => {
  TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
  const names: string[] = [];
  TestBed.inject(Users).byId(7).subscribe((user) => names.push(user.name));
  TestBed.inject(HttpTestingController).expectOne('/api/users/7').flush({ name: 'Asha' });
  expect(names).toEqual(['Asha']);
});`,
    },
  ],
  examples: [
    {
      title: 'A store',
      level: 'beginner',
      language: 'typescript',
      filename: 'favourites.spec.ts',
      code: `import { Service, computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

@Service()
export class Favourites {
  private readonly ids = signal<ReadonlySet<number>>(new Set());
  readonly count = computed(() => this.ids().size);
  has(id: number): boolean { return this.ids().has(id); }
  toggle(id: number): void {
    this.ids.update((ids) => { const next = new Set(ids); if (!next.delete(id)) next.add(id); return next; });
  }
}

describe('Favourites', () => {
  let favourites: Favourites;
  beforeEach(() => { favourites = TestBed.inject(Favourites); });        // new instance for each test

  it('starts empty', () => { expect(favourites.count()).toBe(0); });

  it('adds and removes', () => {
    favourites.toggle(7);
    expect(favourites.has(7)).toBe(true);
    expect(favourites.count()).toBe(1);
    favourites.toggle(7);
    expect(favourites.count()).toBe(0);
  });
});`,
      output: `✓ Favourites > starts empty
✓ Favourites > adds and removes`,
      steps: [
        'Signals and `computed` can be read immediately. Waiting is not necessary.',
        '`TestBed` creates a new injector for each test, so nothing remains from the previous one.',
      ],
    },
    {
      title: 'Requests, errors and an interceptor',
      level: 'intermediate',
      language: 'typescript',
      filename: 'orders.spec.ts',
      code: `import { HttpClient, HttpErrorResponse, HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Service, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

export const tokenInterceptor: HttpInterceptorFn = (req, next) => next(req.url.startsWith('/api/') ? req.clone({ setHeaders: { Authorization: 'Bearer t1' } }) : req);

interface OrderDto { readonly order_id: number; readonly amount_cents: number; }

@Service()
export class Orders {
  private readonly http = inject(HttpClient);
  find(status: string): Observable<readonly { id: number; amount: number }[]> {
    return this.http.get<OrderDto[]>('/api/orders', { params: { status } }).pipe(
      map((list) => list.map((o) => ({ id: o.order_id, amount: o.amount_cents / 100 }))),
      catchError((e: HttpErrorResponse) => (e.status === 404 ? of([]) : throwError(() => new Error('Orders not available')))),
    );
  }
}

describe('Orders', () => {
  let http: HttpTestingController;
  let orders: Orders;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([tokenInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    orders = TestBed.inject(Orders);
  });
  afterEach(() => { http.verify(); });

  function run() {
    const log: unknown[] = [];
    orders.find('open').subscribe({ next: (v) => log.push(v), error: (e: Error) => log.push(e.message) });
    return { log, request: http.expectOne((r) => r.url === '/api/orders' && r.params.get('status') === 'open') };
  }

  it('sends the token and converts the answer', () => {
    const { log, request } = run();
    expect(request.request.headers.get('Authorization')).toBe('Bearer t1');
    request.flush([{ order_id: 1, amount_cents: 4050 }]);
    expect(log).toEqual([[{ id: 1, amount: 40.5 }]]);
  });

  it('treats 404 as an empty list', () => {
    const { log, request } = run();
    request.flush(null, { status: 404, statusText: 'Not Found' });
    expect(log).toEqual([[]]);
  });

  it('translates other errors', () => {
    const { log, request } = run();
    request.error(new ProgressEvent('error'));
    expect(log).toEqual(['Orders not available']);
  });
});`,
      output: `✓ Orders > sends the token and converts the answer
✓ Orders > treats 404 as an empty list
✓ Orders > translates other errors`,
      steps: [
        'The order is important: `provideHttpClient` first, then `provideHttpClientTesting`, which replaces the connection.',
        'The test checks the address, parameters, header and the conversion.',
        '`verify()` finds requests sent twice or by mistake.',
      ],
    },
    {
      title: 'Guard, time and resource',
      level: 'advanced',
      language: 'typescript',
      filename: 'session.spec.ts',
      code: `import { httpResource } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, Service, computed, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CanActivateFn, Router, UrlTree, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

@Service()
export class Session {
  private readonly expiresAt = signal(0);
  private readonly now = signal(Date.now());
  readonly active = computed(() => this.expiresAt() > this.now());
  start(minutes: number): void {
    this.expiresAt.set(Date.now() + minutes * 60_000);
    this.now.set(Date.now());
    setTimeout(() => this.now.set(Date.now()), minutes * 60_000);
  }
}

export const signedIn: CanActivateFn = (_route, state) =>
  inject(Session).active() || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

@Service()
export class Profile {
  readonly id = signal<number | undefined>(undefined);
  readonly user = httpResource<{ name: string }>(() => (this.id() ? \`/api/users/\${this.id()}\` : undefined));
}

describe('session', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: 0 });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClientTesting()] });
  });
  afterEach(() => { vi.useRealTimers(); });

  it('expires after the stated time', () => {
    const session = TestBed.inject(Session);
    session.start(30);
    vi.advanceTimersByTime(30 * 60_000 - 1);
    expect(session.active()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(session.active()).toBe(false);
  });

  it('the guard leads to the login with the return address', () => {
    const run = () => TestBed.runInInjectionContext(() => signedIn({} as never, { url: '/orders' } as never));
    const result = run();
    expect(result).toBeInstanceOf(UrlTree);
    expect(String(result)).toBe('/login?returnUrl=%2Forders');
    TestBed.inject(Session).start(1);
    expect(run()).toBe(true);
  });

  it('loads the profile when the id changes', async () => {
    vi.useRealTimers();
    const profile = TestBed.inject(Profile);
    const http = TestBed.inject(HttpTestingController);
    TestBed.tick();
    http.expectNone(() => true);                                  // without an id there is no request

    profile.id.set(7);
    TestBed.tick();                                               // the resource reacts through an effect
    http.expectOne('/api/users/7').flush({ name: 'Asha' });
    await TestBed.inject(ApplicationRef).whenStable();
    expect(profile.user.value()).toEqual({ name: 'Asha' });
  });
});`,
      output: `✓ session > expires after the stated time
✓ session > the guard leads to the login with the return address
✓ session > loads the profile when the id changes`,
      steps: [
        'The simulated clock lets 30 minutes pass in an instant, and the limit is checked precisely.',
        'The guard is a function. `runInInjectionContext` makes `inject()` possible in it.',
        'For `httpResource`, `TestBed.tick()` executes the effects, after which the request exists.',
        'For guards in interaction with routes, `RouterTestingHarness` is even closer to reality.',
      ],
    },
  ],
  lineByLine: [
    { code: 'TestBed.inject(Service)', note: 'Delivers the service from the test injector.' },
    { code: 'http.expectOne(...)', note: 'Finds exactly one request.' },
    { code: 'request.flush(data, { status })', note: 'Answers it.' },
    { code: 'TestBed.runInInjectionContext(fn)', note: 'Executes functions with `inject()`.' },
  ],
  realWorld: [
    'Every service with access to an API.',
    'Rules about permissions in guards.',
    'Expiry times and repetitions with a simulated clock.',
  ],
  mistakes: [
    { mistake: 'Forgetting `provideHttpClientTesting()`.', fix: 'Real requests are sent. Unit tests must not need a network.' },
    { mistake: 'Forgetting to subscribe.', fix: '`expectOne` finds nothing, since the Observable is cold.' },
    { mistake: '`provideHttpClientTesting()` before `provideHttpClient()`.', fix: 'The real connection wins. Reverse the order.' },
    { mistake: 'Testing only the success.', fix: 'Errors are where the mistakes are. At least one error case per method.' },
  ],
  bestPractices: [
    'Check the request and the conversion of the answer.',
    'Use `verify()` in `afterEach`.',
    'Replace only outer dependencies.',
    'Use a simulated clock instead of waiting.',
    'Test guards as functions plus one test with the router.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you get a service in a test?', answer: 'With `TestBed.inject(MyService)`. The TestBed provides its dependencies, and you can replace them with `TestBed.configureTestingModule({ providers: [...] })`. Each test receives a new instance.' },
    { level: 'beginner', question: 'How do you test HTTP requests without a server?', answer: 'With `provideHttpClientTesting()` and the `HttpTestingController`. It intercepts the requests. With `expectOne()` you get the request and check the address and headers, with `flush()` you determine the answer or an error.' },
    { level: 'intermediate', question: 'What does http.verify() do?', answer: 'It checks at the end of the test whether there are still requests that were not expected or answered. This uncovers requests sent twice or unintentionally. It usually stands in `afterEach`.' },
    { level: 'intermediate', question: 'How do you test a functional guard?', answer: 'Call it within `TestBed.runInInjectionContext(() => guard(route, state))`, so that `inject()` works. Provide the dependencies, such as a session store, in the desired state. Check whether `true` or a `UrlTree` with the right address is returned. Additionally, a test with `RouterTestingHarness` shows whether the guard is registered with the route.' },
    { level: 'advanced', question: 'Why should you be careful when replacing your own services by mocks in service tests?', answer: 'A mock represents your assumption about the service. If the real one changes, the test still passes, although the interaction is broken. Tests also become dependent on which methods are called internally. Therefore I replace only what is outside: HTTP, time, random numbers, browser storage and third parties. Own small services are used for real. If a service is difficult to create, this points to too many dependencies. For mocks that remain, types ensure that they correspond to the real interface, for example `Pick<Service, "load">` or `satisfies`.' },
    { level: 'scenario', question: 'expectOne reports "found 2 requests" although the service is called once. How do you find the cause?', answer: 'The Observable is subscribed to twice, for example once in the test and once within the service, or by `toSignal` and an additional `subscribe`. An interceptor with `retry` can also send again, and a resource may load twice if its parameters change twice. Look at the requests with `http.match(() => true)` and compare the address and time. Frequently, this is a real error that also occurs in production. Correct it with a shared stream or remove the superfluous subscription. Do not change the test to accept two.' },
    { level: 'production', question: 'In production, orders were displayed with an amount 100 times too high, although all tests passed. How could this happen, and what do you change?', answer: 'The tests answered with data that the developers assumed, such as euros, while the backend meanwhile delivers cents. Simulated answers only prove that the code matches the assumption. Immediately correct it and check which customers were affected. Then secure the contract: generate types from the OpenAPI description, check answers at run time with a schema, use recorded real answers as test data, and let contract tests run in both projects. One end-to-end test checks an amount against a known order. Name fields with their unit, such as `amountCents`. Changes to the API are announced and versioned.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Testing a store', task: 'Test a shopping cart store with adding, removing, totals and a limit.', expected: 'Every public method has a success and a boundary case.' },
    { level: 'intermediate', title: 'HTTP service', task: 'Test a service with three methods and two kinds of error each.', expected: 'No test needs a network, and `verify()` is active.' },
    { level: 'advanced', title: 'Token renewal', task: 'Test an interceptor that renews the token on 401 and repeats the request.', expected: 'Several simultaneous 401 answers cause only one renewal.' },
  ],
  quiz: [
    { question: 'What does provideHttpClientTesting() do?', options: ['It tests the server', 'It replaces the connection so that nothing is sent', 'It measures the speed', 'It starts a mock server'], answer: 1, explanation: 'You determine the answers.' },
    { question: 'What is necessary for a guard with inject()?', options: ['A browser', 'A component', 'runInInjectionContext', 'Zone.js'], answer: 2, explanation: 'Otherwise NG0203 occurs.' },
    { question: 'Which error is simulated by request.error(new ProgressEvent("error"))?', options: ['Status 404', 'Status 500', 'A missing connection', 'A type error'], answer: 2, explanation: 'The status is then 0.' },
  ],
  diagrams: [],
};
