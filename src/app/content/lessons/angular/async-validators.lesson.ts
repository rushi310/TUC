import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'async-validators',
  title: 'Async Validators',
  level: 'intermediate',
  minutes: 25,
  summary: 'Rules that only the server can check, such as a free user name: delay, the PENDING state, errors of the network, and the same in Signal Forms.',

  definition: [
    'An asynchronous validator returns a promise or an Observable with `null` or an error object.',
    'While it is running, the control has the status `PENDING`.',
  ],
  why: [
    'Whether a user name is taken is known only to the server. The user should learn this while typing and not only after sending.',
  ],
  internals: [
    'Asynchronous validators run only if all synchronous ones have passed. This saves requests.',
    'With every new change, Angular cancels the previous check by unsubscribing. With an Observable from `HttpClient`, this also cancels the request.',
    'The validator is called with every change. Create the delay with `timer(300).pipe(switchMap(...))`. `debounceTime` has no effect here, since each call creates a new Observable.',
    'The Observable must complete. With several values, the last one counts.',
    'If the Observable reports an error, the control stays incomplete. Catch errors and decide what applies.',
    '`updateOn: "blur"` checks only when leaving the field.',
    'In Signal Forms, there are `validateHttp` and `validateAsync` for this, with the option `debounce`.',
    'The answer is only a hint. Between the check and sending, somebody else can take the name. The final decision is made by the database.',
  ],
  syntax: [
    {
      title: 'Function with a service',
      level: 'beginner',
      language: 'typescript',
      code: `import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AsyncValidatorFn } from '@angular/forms';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';

@Service()
export class UserApi {
  private readonly http = inject(HttpClient);
  isFree(name: string): Observable<boolean> { return this.http.get<boolean>('/api/names/free', { params: { name } }); }
}

export function nameIsFree(api: UserApi): AsyncValidatorFn {
  return (control) => timer(300).pipe(
    switchMap(() => api.isFree(String(control.value))),
    map((free) => (free ? null : { nameTaken: true })),
    catchError(() => of(null)),                          // the server checks again when sending
  );
}`,
    },
  ],
  examples: [
    {
      title: 'A free user name',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { AsyncValidatorFn, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

const taken = ['asha', 'ravi'];

/** Simulates a server that answers after 100 ms. */
const nameIsFree: AsyncValidatorFn = async (control) => {
  console.log('checking', control.value);
  await new Promise((resolve) => setTimeout(resolve, 100));
  return taken.includes(control.value) ? { nameTaken: true } : null;
};

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <label>User name <input [formControl]="name" /></label>
    <p role="status">{{ text() }}</p>
  \`,
})
export class App {
  protected readonly name = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(3)],
    asyncValidators: [nameIsFree],
  });
  protected text(): string {
    if (this.name.pending) return 'Checking';
    if (this.name.hasError('nameTaken')) return 'Already taken';
    return this.name.valid ? 'Available' : 'At least 3 characters';
  }
}`,
      output: `User name []
At least 3 characters
→ type "as" into "User name"
User name [as]
→ type "asha" into "User name"
console: checking asha
User name [asha]
Checking
→ wait 100 ms
Already taken
→ type "asha7" into "User name"
console: checking asha7
User name [asha7]
Checking
→ wait 100 ms
Available`,
      runnable: true,
      steps: [
        'With "as", the server is not asked, since the synchronous rule already fails.',
        'During the check, the control is neither valid nor invalid, but `pending`.',
        '`role="status"` announces the result to screen readers.',
      ],
    },
    {
      title: 'Delay and cancellation',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, inject } from '@angular/core';
import { AsyncValidatorFn, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Observable, catchError, delay, map, of, switchMap, throwError, timer } from 'rxjs';

@Service()
export class CouponApi {
  check(code: string): Observable<boolean> {
    console.log('request', code);
    if (code === 'ERROR') return throwError(() => new Error('Network'));
    return of(code === 'SAVE10').pipe(delay(100));
  }
}

export function validCoupon(api: CouponApi): AsyncValidatorFn {
  return (control) => {
    if (!control.value) return of(null);
    return timer(300).pipe(                                   // waits; a new input cancels the waiting
      switchMap(() => api.check(control.value)),
      map((valid) => (valid ? null : { coupon: 'invalid' })),
      catchError(() => of({ coupon: 'unknown' })),            // never let the error through
    );
  };
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`<label>Coupon <input [formControl]="code" /></label> <p>{{ code.status }} {{ code.getError('coupon') }}</p>\`,
})
export class App {
  protected readonly code = new FormControl('', { nonNullable: true, asyncValidators: [validCoupon(inject(CouponApi))] });
}`,
      output: `Coupon []
VALID
→ type "SAV" into "Coupon"
Coupon [SAV]
PENDING
→ type "SAVE" into "Coupon"
Coupon [SAVE]
→ type "SAVE10" into "Coupon"
Coupon [SAVE10]
→ wait 300 ms
console: request SAVE10
→ wait 100 ms
VALID
→ type "ERROR" into "Coupon"
Coupon [ERROR]
PENDING
→ wait 300 ms
console: request ERROR
INVALID unknown`,
      runnable: true,
      steps: [
        'Each input calls the validator anew. Angular unsubscribes from the previous Observable, so its `timer` never fires.',
        'Only the last state is sent to the server: one request instead of three.',
        'A network error becomes its own result. Here the form is blocked with "unknown". Often it is better to let the input pass, since the server decides when sending.',
        'The service is passed to the function. The validator itself is not in an injection context later.',
      ],
    },
    {
      title: 'Server check in Signal Forms',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpRequest, HttpResponse, provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, Component, signal } from '@angular/core';
import { FormField, form, minLength, validateHttp } from '@angular/forms/signals';
import { delay, of } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [FormField],
  template: \`
    <label>Project name <input [formField]="f.name" /></label>
    <p role="status">{{ f.name().pending() ? 'Checking' : f.name().errors()[0]?.message ?? 'Fine' }}</p>
  \`,
})
export class App {
  protected readonly f = form(signal({ name: '' }), (path) => {
    minLength(path.name, 3, { message: 'At least 3 characters' });
    validateHttp(path.name, {
      request: ({ value }) => value() ? '/api/projects/free?name=' + encodeURIComponent(value()) : undefined,
      debounce: 300,
      onSuccess: (free: boolean) => free ? undefined : { kind: 'taken', message: 'This name is already used' },
      onError: () => ({ kind: 'unreachable', message: 'The name could not be checked' }),
    });
  });
}

const fakeServer = {
  handle: (request: HttpRequest<unknown>) => {
    console.log('GET', request.urlWithParams);
    return of(new HttpResponse({ status: 200, body: !request.urlWithParams.endsWith('shop') })).pipe(delay(100));
  },
};

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(), { provide: HttpBackend, useValue: fakeServer }],
};`,
      output: `Project name []
Fine
→ type "sh" into "Project name"
Project name [sh]
At least 3 characters
→ type "shop" into "Project name"
Project name [shop]
Checking
→ wait 400 ms
console: GET /api/projects/free?name=shop
This name is already used
→ type "shop 2" into "Project name"
Project name [shop 2]
Checking
→ wait 400 ms
console: GET /api/projects/free?name=shop%202
Fine`,
      runnable: true,
      steps: [
        '`request` returns the address or `undefined` if there is nothing to check.',
        'The check runs only if the synchronous rules pass. `debounce` waits for a pause.',
        '`onSuccess` translates the answer into an error or into "in order". `onError` must be stated, so that the case is not forgotten.',
        '`encodeURIComponent` protects the address from special characters in the input.',
      ],
    },
  ],
  lineByLine: [
    { code: 'asyncValidators: [nameIsFree]', note: 'Run after the synchronous validators.' },
    { code: 'timer(300).pipe(switchMap(...))', note: 'Waits before the request.' },
    { code: 'catchError(() => of(null))', note: 'An error of the network must not block the control forever.' },
    { code: 'control.pending', note: '`true` while the check is running.' },
  ],
  realWorld: [
    'Registration pages check whether the e-mail address or name is free.',
    'Shops check coupon codes and postcodes against a delivery area.',
    'Banks check whether an account number belongs to a known bank.',
  ],
  mistakes: [
    { mistake: '`debounceTime` in the validator.', fix: 'It only delays the one value and the request has often already started. Use `timer` before `switchMap`.' },
    { mistake: 'The Observable does not complete.', fix: 'The control stays `PENDING`. Add `first()` or `take(1)`.' },
    { mistake: 'Sending while the form is `PENDING`.', fix: '`form.invalid` is then `false`. Check `form.valid` or wait.' },
    { mistake: 'Relying on the check in the browser.', fix: 'A unique index in the database decides.' },
  ],
  bestPractices: [
    'Check with a delay of 300 to 500 ms or on leaving the field.',
    'Check cheap rules first.',
    'Decide what applies if the server is not reachable.',
    'Show the running check.',
    'Limit the number of requests on the server.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an asynchronous validator?', answer: 'A validator whose result arrives later, as a promise or an Observable. It is used for checks on the server, such as whether a name is free. Until the answer arrives, the control has the status `PENDING`.' },
    { level: 'beginner', question: 'When are asynchronous validators executed?', answer: 'Only when all synchronous validators of the control have passed. This way, the server is not asked about inputs that are obviously wrong. With every further change, the check starts anew, and the previous one is cancelled.' },
    { level: 'intermediate', question: 'How do you avoid one request per key press?', answer: 'Start the Observable with `timer(300)` and then switch to the request with `switchMap`. Since Angular unsubscribes from the previous Observable with each change, the waiting begins anew. Alternatively `updateOn: "blur"`, so that the check runs only on leaving the field.' },
    { level: 'intermediate', question: 'What has to be considered when sending a form with asynchronous checks?', answer: 'During the check, the form is `PENDING`, so neither `valid` nor `invalid`. A check with `if (form.invalid) return` lets it pass. Use `if (!form.valid)`, or wait with `statusChanges.pipe(filter((s) => s !== "PENDING"), take(1))` and then decide. In Signal Forms, the option `ignoreValidators` of the submission determines how running checks are treated.' },
    { level: 'advanced', question: 'Why is a check in the browser not sufficient for unique values, and what does a complete solution look like?', answer: 'Between check and saving, another user can take the value: a race. Only the database can guarantee uniqueness with a unique index. The server catches the violation and answers 409 with the name of the field. The application assigns this error to the field, just like the one from the check. The asynchronous validator remains an aid for the user. The index should also consider upper and lower case, for example with a normalised column.' },
    { level: 'scenario', question: 'The registration page allows anybody to find out whether an e-mail address has an account. Is this a problem, and what do you do?', answer: 'It can be one: attackers collect valid addresses for phishing or attempts with stolen passwords, and for sensitive services the existence of an account is itself confidential. Countermeasure: do not check the address while typing. After sending, always show the same message "We have sent you an e-mail". The e-mail then contains either the confirmation or the hint that an account already exists. Answer times should also be equal. If the direct check is desired for usability, limit the number of requests per address and session. For public user names, the check is usually acceptable.' },
    { level: 'production', question: 'After a partial failure of the checking service, nobody could register any more. How do you make this more robust?', answer: 'The validator treated an error as "invalid" or never ended. Set a time limit with `timeout`, catch errors and let the input pass in this case, since the server checks finally when saving. Show a hint such as "We will check this when sending". Differentiate: for a coupon with influence on the price, "unknown" must not be treated as valid. Measure the error rate and the duration of the check, and raise an alarm. A test simulates a slow and a failing service.' },
  ],
  assignments: [
    { level: 'beginner', title: 'User name', task: 'Build the check with a delay, a display of the state and protection against network errors.', expected: 'Fast typing triggers only one request.' },
    { level: 'intermediate', title: 'Sending during the check', task: 'Let the user send immediately after typing, and wait for the result of the check.', expected: 'The form is sent only if the check succeeds, without a second click.' },
    { level: 'advanced', title: 'Both worlds', task: 'Build the same check with Reactive Forms and with `validateHttp`, with tests for success, taken and failure.', expected: 'Both behave identically in all three cases.' },
  ],
  quiz: [
    { question: 'Which status applies during the asynchronous check?', options: ['INVALID', 'PENDING', 'VALID', 'DISABLED'], answer: 1, explanation: 'So `form.invalid` is `false`, although nothing has been confirmed.' },
    { question: 'What is the right way to delay in the validator?', options: ['debounceTime after the request', 'setInterval', 'timer(300) and then switchMap', 'await in the template'], answer: 2, explanation: 'Each change cancels the old timer.' },
    { question: 'Who finally guarantees unique names?', options: ['The validator', 'The router', 'The button', 'A unique index in the database'], answer: 3, explanation: 'Only there is there no gap between check and saving.' },
  ],
  diagrams: [],
};
