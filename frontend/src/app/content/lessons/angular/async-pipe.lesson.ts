import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'async-pipe',
  title: 'async Pipe',
  level: 'intermediate',
  minutes: 15,
  summary: 'Displaying Observables and promises directly in the template: automatic subscription and cleaning up, null at the start, and the comparison with toSignal.',

  definition: [
    'The `async` pipe subscribes to an Observable or a promise in the template, displays the last value and unsubscribes when the element is removed.',
  ],
  why: [
    'Without it, a component would have to subscribe, store the value, inform the change detection and unsubscribe.',
  ],
  internals: [
    'Before the first value, it delivers `null`. The type is therefore `T | null`.',
    'Each use creates its own subscription. `data$ | async` in two places means two requests.',
    'With `@if (data$ | async; as data)` you subscribe once and use the value inside.',
    'If the Observable reports an error, the pipe throws it, and Angular passes it to the global error handling. Handle errors in the stream before.',
    'If the reference to the Observable changes, it unsubscribes from the old one and subscribes to the new one.',
    'It must be imported: `imports: [AsyncPipe]`.',
    'In new code, `toSignal` is usually preferable: one subscription, a defined start value, usable with `computed`.',
  ],
  syntax: [
    {
      title: 'Use',
      level: 'beginner',
      language: 'html',
      code: `<!-- imports: [AsyncPipe] -->
<p>{{ name$ | async }}</p>

@if (user$ | async; as user) {
  <h2>{{ user.name }}</h2>
} @else {
  <p>Loading</p>
}

@for (item of items$ | async; track item.id) { <li>{{ item.name }}</li> }`,
    },
  ],
  examples: [
    {
      title: 'Displaying a stream',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { AsyncPipe } from '@angular/common';
import { Component } from '@angular/core';
import { interval, map, take } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [AsyncPipe],
  template: \`<p>{{ (countdown$ | async) ?? 'ready' }}</p>\`,
})
export class App {
  protected readonly countdown$ = interval(100).pipe(take(3), map((n) => ['3', '2', 'go'][n]));
}`,
      output: `ready
→ wait 60 ms
3
→ wait 100 ms
2
→ wait 100 ms
go`,
      runnable: true,
      steps: [
        'Before the first value, the pipe delivers `null`, which is replaced by "ready".',
        'With each value, the view is updated. The component contains no subscription.',
      ],
    },
    {
      title: 'Subscribing once',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { AsyncPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { defer, delay, of } from 'rxjs';

let requests = 0;
const user$ = defer(() => { console.log('request', ++requests); return of({ name: 'Asha', city: 'Pune' }).pipe(delay(100)); });

@Component({
  selector: 'app-root',
  imports: [AsyncPipe],
  template: \`
    <button type="button" (click)="mode.set('twice')">Twice</button> <button type="button" (click)="mode.set('once')">Once</button>
    @if (mode() === 'twice') { <p>{{ (user$ | async)?.name }} from {{ (user$ | async)?.city }}</p> }
    @if (mode() === 'once') {
      @if (user$ | async; as user) { <p>{{ user.name }} from {{ user.city }}</p> } @else { <p>loading</p> }
    }
  \`,
})
export class App {
  protected readonly mode = signal('');
  protected readonly user$ = user$;
}`,
      output: `[Twice] [Once]
→ click "Twice"
console: request 1
console: request 2
from
→ wait 100 ms
Asha from Pune
→ click "Once"
console: request 3
loading
→ wait 100 ms
Asha from Pune`,
      runnable: true,
      steps: [
        'Two pipes mean two subscriptions and thus two requests.',
        'With `as user`, there is only one. In addition, the type inside the block is without `null`.',
        'Alternatively, `shareReplay` in the service or `toSignal` in the component.',
      ],
    },
    {
      title: 'Values that are falsy, errors, and toSignal',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { AsyncPipe } from '@angular/common';
import { ApplicationConfig, Component, ErrorHandler, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable, catchError, delay, map, of, startWith, switchMap, throwError, timer } from 'rxjs';

type View = { status: 'loading' } | { status: 'ready'; count: number } | { status: 'failed' };
const count$ = of(0).pipe(delay(100));
const broken$: Observable<number> = timer(100).pipe(switchMap(() => throwError(() => new Error('503'))));
const toView = (source$: Observable<number>): Observable<View> => source$.pipe(
  map((count): View => ({ status: 'ready', count })), catchError(() => of<View>({ status: 'failed' })), startWith<View>({ status: 'loading' }));

@Component({
  selector: 'app-root',
  imports: [AsyncPipe],
  template: \`
    <p>naive: @if (count$ | async; as n) { {{ n }} messages } @else { loading }</p>
    @if (good$ | async; as view) {
      <p>with state: @switch (view.status) { @case ('loading') { loading } @case ('ready') { {{ $any(view).count }} messages } @default { failed } }</p>
    }
    <p>as a signal: {{ text() }}</p>
    <button type="button" (click)="showBroken.set(true)">Broken</button>
    @if (showBroken()) { <p>unhandled: {{ (broken$ | async) ?? 'nothing' }}</p> }
  \`,
})
export class App {
  protected readonly count$ = count$;
  protected readonly good$ = toView(count$);
  protected readonly broken$ = broken$;
  protected readonly showBroken = signal(false);
  private readonly count = toSignal(count$);                                  // number | undefined
  protected readonly text = () => (this.count() === undefined ? 'loading' : this.count() + ' messages');
}

export class Reporter implements ErrorHandler { handleError(e: unknown): void { console.log('global:', (e as Error).message); } }
export const appConfig: ApplicationConfig = { providers: [{ provide: ErrorHandler, useClass: Reporter }] };`,
      output: `naive: loading
with state: loading
as a signal: loading
[Broken]
→ wait 100 ms
with state: 0 messages
as a signal: 0 messages
→ click "Broken"
unhandled: nothing
→ wait 100 ms
console: global: 503`,
      runnable: true,
      steps: [
        'The naive variant shows "loading" forever, because 0 is falsy. With `as`, the condition checks the value itself.',
        'An object with a state is always truthy and distinguishes loading, ready and failed.',
        'An unhandled error goes to the `ErrorHandler`, and the display stays as it was. The user learns nothing.',
        '`toSignal` delivers `undefined` before the first value. The component can use it in further calculations.',
      ],
    },
  ],
  lineByLine: [
    { code: '{{ value$ | async }}', note: 'Subscribes and displays the last value.' },
    { code: '@if (user$ | async; as user)', note: 'One subscription, value without `null` inside.' },
    { code: 'imports: [AsyncPipe]', note: 'Makes the pipe available.' },
    { code: 'toSignal(value$)', note: 'The alternative in the class.' },
  ],
  realWorld: [
    'Existing Angular applications use it on almost every page.',
    'Components with OnPush used it to be updated automatically.',
    'Small displays such as a clock or a connection state.',
  ],
  mistakes: [
    { mistake: 'Using it several times for the same request.', fix: 'Several requests. Use `as` or `toSignal`.' },
    { mistake: 'Calling a method in the template: `load() | async`.', fix: 'Each check creates a new Observable and thus a new request. Use a field.' },
    { mistake: '`@if (count$ | async; as n)` with 0 or an empty text.', fix: 'Counts as missing. Use an object with a state.' },
    { mistake: 'Not handling errors.', fix: 'The display stays in the loading state. Use `catchError`.' },
  ],
  bestPractices: [
    'Prefer `toSignal` or `httpResource` in new code.',
    'Subscribe once per stream in the template.',
    'Always pass fields and not method calls.',
    'Represent loading, error and empty explicitly.',
    'Import only `AsyncPipe` and not `CommonModule`.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the async pipe do?', answer: 'It subscribes to an Observable or a promise, delivers the last value for the display, informs Angular about new values and unsubscribes automatically when the part of the template is removed.' },
    { level: 'beginner', question: 'What does the async pipe deliver before the first value?', answer: '`null`. Therefore, the type is `T | null`, and the template must handle this case, for example with `@if (...; as value)` and `@else` or with `?? "loading"`.' },
    { level: 'intermediate', question: 'Why does using the async pipe twice for one request cause two HTTP calls?', answer: 'Each pipe subscribes separately, and an HTTP Observable is cold. Subscribe once with `@if (data$ | async; as data)`, share the stream with `shareReplay`, or turn it into a signal with `toSignal`.' },
    { level: 'intermediate', question: 'What is the advantage of toSignal over the async pipe?', answer: 'The signal exists in the class and can be used in `computed`, in methods and several times in the template, with only one subscription. The start value can be chosen, and with `requireSync` the type is without `undefined`. The async pipe, by contrast, subscribes only when the part of the template is displayed, which can be useful for rarely visible areas.' },
    { level: 'advanced', question: 'How does the async pipe behave with changing references and with OnPush?', answer: 'On each check, it compares the reference. If it is another Observable, it ends the old subscription, starts the new one and delivers `null` until the first value. For this reason, a method call in the template that creates a new one each time is harmful: the value never becomes visible, and requests may arise endlessly. With a new value, it marks the view with `markForCheck()`, so it also works with OnPush and without Zone.js.' },
    { level: 'scenario', question: 'A page shows "Loading" permanently when a customer has 0 orders. Where do you look?', answer: 'At `@if (orderCount$ | async; as count)`. The condition checks the value, and 0 is falsy, so the else branch is displayed. The same happens with an empty text and `false`. Deliver an object with a state, such as `{ count }`, or use a signal and compare with `undefined`. Search for the same pattern with numbers. A test with 0 belongs to each display of numbers.' },
    { level: 'production', question: 'After a release, the server is flooded with requests from one page. In the template you find getUser(id) | async. Explain and fix it.', answer: 'The method creates a new Observable at each change detection. The pipe recognises a new reference, unsubscribes and subscribes again. The answer triggers the next change detection, and the cycle continues. Immediately roll back, or correct it: one field with `toSignal(toObservable(this.id).pipe(switchMap(...)))` or `httpResource(() => "/api/users/" + this.id())`. A lint rule or a review rule forbids method calls that return Observables in templates. Add an alarm for the number of requests per session, and a test that expects exactly one request.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Displaying once', task: 'Show a user with three properties, with one request.', expected: 'The network tab shows one entry.' },
    { level: 'intermediate', title: 'All states', task: 'Build a display for loading, error, empty and data with one state object.', expected: '0 entries are not displayed as "loading".' },
    { level: 'advanced', title: 'Conversion', task: 'Convert a component with four async pipes to signals.', expected: 'The number of requests does not increase, and the behaviour remains the same.' },
  ],
  quiz: [
    { question: 'What does the async pipe deliver before the first value?', options: ['undefined', 'null', 'An empty string', 'An error'], answer: 1, explanation: 'Therefore the type is `T | null`.' },
    { question: 'What is wrong with {{ load() | async }}?', options: ['Nothing', 'async needs a promise', 'Each check can create a new Observable', 'load must be private'], answer: 2, explanation: 'Each change detection run calls `load()` again and gets a new Observable, so the pipe resubscribes; bind a stored field instead.' },
    { question: 'Why does @if (count$ | async; as n) not display the value 0?', options: ['0 counts as false', '0 is null', 'async removes it', 'It needs track'], answer: 0, explanation: 'The condition checks the value itself.' },
  ],
  diagrams: [],
};
