import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'rx-filter',
  title: 'filter',
  level: 'intermediate',
  minutes: 10,
  summary: 'Letting only matching values pass, narrowing the type, and related operators such as take, skip and first.',

  definition: [
    '`filter` passes on a value only if a function returns `true` for it. All others are dropped.',
  ],
  why: [
    'Not every value is interesting: empty inputs, `null` before loading, or events of a different kind.',
  ],
  internals: [
    'The values themselves are not changed.',
    'With a type guard, the type also changes: `filter((x): x is User => x !== null)`. Modern TypeScript recognises simple conditions such as `x !== null` itself.',
    '`filter(Boolean)` removes `null`, but also `0`, `""` and `false`. This is often not intended.',
    'If no value matches, the stream delivers nothing, and only the end.',
    'Related: `take(n)`, `takeWhile`, `skip(n)`, `first(condition)`, `distinctUntilChanged`.',
    '`first()` reports an error (`EmptyError`) if nothing arrives. `take(1)` simply ends.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { filter, first, of, skip, take, takeWhile } from 'rxjs';

of(1, 2, 3, 4).pipe(filter((n) => n > 2));          // 3, 4
of(1, 2, 3, 4).pipe(take(2));                       // 1, 2
of(1, 2, 3, 4).pipe(skip(2));                       // 3, 4
of(1, 2, 3, 1).pipe(takeWhile((n) => n < 3));       // 1, 2, then end
of(1, 2, 3, 4).pipe(first((n) => n > 2));           // 3, then end`,
    },
  ],
  examples: [
    {
      title: 'Selecting values',
      level: 'beginner',
      language: 'typescript',
      filename: 'filter.ts',
      code: `import { filter, of, takeWhile } from 'rxjs';

const temperatures$ = of(18, 25, 31, 22, 35);
temperatures$.pipe(filter((t) => t > 30)).subscribe((t) => console.log('warning', t));
temperatures$.pipe(takeWhile((t) => t <= 30)).subscribe({ next: (t) => console.log('normal', t), complete: () => console.log('stopped') });`,
      output: `warning 31
warning 35
normal 18
normal 25
stopped`,
      runnable: true,
      steps: [
        '`filter` checks every value and keeps going.',
        '`takeWhile` ends with the first value that does not match. 22 is therefore no longer displayed.',
      ],
    },
    {
      title: 'Selecting a kind of event',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ApplicationConfig, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';
import { filter, map } from 'rxjs';

@Component({ selector: 'app-page', template: \`\` })
export class Page {}

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav><a routerLink="/shop">Shop</a> | <a routerLink="/help">Help</a></nav> <p>{{ visits().join(', ') }}</p> <router-outlet />\`,
})
export class App {
  protected readonly visits = signal<readonly string[]>([]);
  constructor() {
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd),     // the type is now NavigationEnd
      map((event) => event.urlAfterRedirects),
      filter((url) => url !== '/'),
      takeUntilDestroyed(),
    ).subscribe((url) => this.visits.update((all) => [...all, url]));
  }
}

export const appConfig: ApplicationConfig = {
  providers: [provideRouter([{ path: '', component: Page }, { path: 'shop', component: Page }, { path: 'help', component: Page }], withHashLocation())],
};`,
      output: `Shop | Help
→ click "Shop"
/shop
→ click "Help"
/shop, /help`,
      runnable: true,
      steps: [
        'The router sends many kinds of events. `filter` selects one.',
        'TypeScript derives from `instanceof` that only `NavigationEnd` remains. Therefore `urlAfterRedirects` is known.',
        'In older TypeScript versions, the type guard had to be written: `filter((e): e is NavigationEnd => ...)`.',
      ],
    },
    {
      title: 'Traps when filtering',
      level: 'advanced',
      language: 'typescript',
      filename: 'pitfalls.ts',
      code: `import { BehaviorSubject, EmptyError, filter, first, of, take } from 'rxjs';

const stock$ = of(5, 0, null, 3, undefined);
stock$.pipe(filter(Boolean)).subscribe((n) => console.log('Boolean:', n));                         // 0 is missing!
stock$.pipe(filter((n) => n != null)).subscribe((n) => console.log('not null:', n.toFixed(1)));   // type number

// Waiting for the first real value
const user = new BehaviorSubject<{ name: string } | null>(null);
user.pipe(filter((u) => u !== null), take(1)).subscribe({ next: (u) => console.log('signed in:', u.name), complete: () => console.log('waited enough') });
user.next({ name: 'Asha' });
user.next({ name: 'Ravi' });

// The order decides
of(1, 2, 3, 4).pipe(take(2), filter((n) => n > 2)).subscribe({ next: (n) => console.log('take first:', n), complete: () => console.log('take first: nothing') });
of(1, 2, 3, 4).pipe(filter((n) => n > 2), take(2)).subscribe((n) => console.log('filter first:', n));

// first() and take(1) with an empty stream
of<number>().pipe(take(1)).subscribe({ complete: () => console.log('take(1): end') });
of<number>().pipe(first()).subscribe({ error: (e) => console.log('first(): EmptyError', e instanceof EmptyError) });
of<number>().pipe(first(null, -1)).subscribe((n) => console.log('first with a default:', n));`,
      output: `Boolean: 5
Boolean: 3
not null: 5.0
not null: 0.0
not null: 3.0
signed in: Asha
waited enough
take first: nothing
filter first: 3
filter first: 4
take(1): end
first(): EmptyError true
first with a default: -1`,
      runnable: true,
      steps: [
        '`filter(Boolean)` also removes the 0. With stock numbers, this is an error in content.',
        '`filter` together with `take(1)` waits for the first suitable value, for example in a guard.',
        '`take(2)` before the filter ends the stream before a suitable value arrives.',
        '`first()` is strict: if nothing arrives, this is an error. This is useful if a value is mandatory.',
      ],
    },
  ],
  lineByLine: [
    { code: 'filter((t) => t > 30)', note: 'Passes on only matching values.' },
    { code: 'filter((e) => e instanceof NavigationEnd)', note: 'Selects and narrows the type.' },
    { code: 'filter((u) => u !== null), take(1)', note: 'Waits for the first real value.' },
    { code: 'first(condition, default)', note: 'First matching value, otherwise the default.' },
  ],
  realWorld: [
    'Search fields ignore terms with fewer than two letters.',
    'Guards wait until the session has been loaded.',
    'Message streams are divided by type.',
  ],
  mistakes: [
    { mistake: '`filter(Boolean)` for numbers or texts.', fix: '`0` and `""` disappear. Check for `null` explicitly.' },
    { mistake: 'Using `filter` to select from a list within a value.', fix: 'Use `map((list) => list.filter(...))`.' },
    { mistake: 'Waiting for a value that never matches.', fix: 'The stream hangs. Add `timeout` or a default.' },
    { mistake: 'Side effects in the condition.', fix: 'Only check there.' },
  ],
  bestPractices: [
    'Write conditions as named functions.',
    'Put cheap filters at the beginning of the chain.',
    'Use type guards for unions.',
    'Choose `first` if a value is mandatory, otherwise `take(1)`.',
    'Drop nothing silently that the user should know about.',
  ],
  interview: [
    { level: 'beginner', question: 'What does filter do in RxJS?', answer: 'It calls a function for each value and passes the value on only if the function returns `true`. The values are not changed. If none matches, only the end arrives.' },
    { level: 'beginner', question: 'How do you filter the elements of a list that arrives as one value?', answer: 'Not with the operator alone, as this would let the whole list pass or not. Combine `map` with the array method: `map((users) => users.filter((u) => u.active))`.' },
    { level: 'intermediate', question: 'What is the difference between filter and takeWhile?', answer: '`filter` checks every value and continues to the end. `takeWhile` ends the stream as soon as the condition is false for the first time. With `takeWhile(condition, true)`, this last value is still delivered.' },
    { level: 'intermediate', question: 'How does the type change with filter((x) => x !== null)?', answer: 'Since TypeScript 5.5, the compiler recognises such simple conditions as type guards, so the result has the type without `null`. Before that, the guard had to be written: `(x): x is User => x !== null`. With `filter(Boolean)`, RxJS provides its own type that excludes all falsy values.' },
    { level: 'advanced', question: 'What distinguishes first(), take(1), single() and find(), and when do you use which?', answer: '`take(1)` delivers the first value or simply ends if there is none. `first()` reports an `EmptyError` in this case, unless a default is stated. `single()` additionally reports an error if more than one matching value arrives. `find(condition)` delivers the first match or `undefined`. In a guard, I use `first` when a missing value would be a programming error, and `take(1)` when "nothing" is permitted. With `firstValueFrom`, the same strictness applies: an empty stream rejects the promise.' },
    { level: 'scenario', question: 'A guard uses user$.pipe(map(Boolean)) and lets signed-in users through only after a second click. What do you change?', answer: '`user$` first delivers `null`, because it is still being loaded, and the router takes the first value, so it refuses. On the second click, the user is there. "Unknown" and "signed out" must be distinguished: the store delivers `undefined` while loading, and the guard filters it with `filter((u) => u !== undefined)`, then `take(1)` and `map((u) => u !== null || loginUrl)`. A time limit prevents endless waiting when the server does not answer. A test covers a slow answer.' },
    { level: 'production', question: 'In an inventory application, articles with stock 0 are missing in the list, and they are therefore not reordered. How do you find and prevent this?', answer: 'I suspect `filter(Boolean)` or `if (stock)` in the chain, which treats 0 like a missing value. Compare the answer of the server with the display, and search the project for `filter(Boolean)` and for checks of truthiness for numbers. Replace them by `value != null`. The lint rule `strict-boolean-expressions` reports such places. Add tests with 0, an empty text and `null`. Inform the department which articles were affected, since orders may have to be made up for.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Warnings', task: 'Show only temperatures above 30, and end after the third warning.', expected: 'The order of the operators is justified.' },
    { level: 'intermediate', title: 'Waiting for the session', task: 'Write a function that waits for the first known session state, at most five seconds.', expected: 'Success, "signed out" and time limit are tested.' },
    { level: 'advanced', title: 'Dividing messages', task: 'Divide a stream of a union type into typed partial streams.', expected: 'Each partial stream has the exact type of its messages.' },
  ],
  quiz: [
    { question: 'What does filter(Boolean) also remove besides null?', options: ['Nothing else', '0, "" and false', 'Only undefined', 'All objects'], answer: 1, explanation: 'It removes all falsy values.' },
    { question: 'What happens with first() on an empty stream?', options: ['An EmptyError', 'undefined is delivered', 'Nothing at all', 'It waits forever'], answer: 0, explanation: '`take(1)` would simply end.' },
    { question: 'How do you filter the elements of a list in a stream?', options: ['filter(list)', 'map((list) => list.filter(...))', 'take(list)', 'tap'], answer: 1, explanation: 'The list is one single value for the operator.' },
  ],
  diagrams: [],
};
