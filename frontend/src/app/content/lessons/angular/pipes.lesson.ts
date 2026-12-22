import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'pipes',
  title: 'Pipes',
  level: 'beginner',
  minutes: 25,
  summary: 'Formatting values in templates with |: dates, numbers, currencies and more, with parameters, chains, and the difference between pure and impure.',

  definition: [
    'A pipe converts a value for display: `{{ price | currency: "INR" }}`. The value itself is not changed.',
    'It is written with the sign `|`. Parameters follow after colons.',
  ],
  why: [
    'Formatting does not belong in the data. The same price can be displayed in different ways.',
    'The built-in pipes know the rules of many languages for dates, numbers and currencies.',
  ],
  internals: [
    'Pipes must be in `imports`: `DatePipe`, `CurrencyPipe` and so on, from `@angular/common`.',
    'A pure pipe is called only if the value or a parameter has changed, compared by identity. This is the default.',
    'An impure pipe runs at every check. `async`, `json`, `keyvalue` and `slice` are impure, because their result may change without a new reference.',
    'The language follows `LOCALE_ID`, by default `en-US`. Other languages must be registered with `registerLocaleData`, or the CLI does it when translating.',
    'Several pipes are carried out from left to right.',
    '`|` has a low priority. In conditions, use brackets: `(price | currency) ?? "–"`.',
  ],
  syntax: [
    {
      title: 'The most important built-in pipes',
      level: 'beginner',
      language: 'typescript',
      code: `import { AsyncPipe, CurrencyPipe, DatePipe, DecimalPipe, JsonPipe, KeyValuePipe, PercentPipe, SlicePipe, TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-demo',
  imports: [AsyncPipe, CurrencyPipe, DatePipe, DecimalPipe, JsonPipe, KeyValuePipe, PercentPipe, SlicePipe, TitleCasePipe, UpperCasePipe],
  template: \`
    {{ start | date }}                        <!-- Jan 5, 2026 -->
    {{ start | date: 'dd.MM.yyyy HH:mm' }}    <!-- 05.01.2026 09:30 -->
    {{ 1234.5 | number: '1.2-2' }}            <!-- 1,234.50 -->
    {{ 499 | currency: 'INR' }}               <!-- ₹499.00 -->
    {{ 0.256 | percent: '1.0-1' }}            <!-- 25.6% -->
    {{ 'css grid' | titlecase }}              <!-- Css Grid -->
    {{ 'css' | uppercase }}                   <!-- CSS -->
    {{ 'typescript' | slice: 0 : 4 }}         <!-- type -->
    {{ { a: 1 } | json }}                     <!-- for debugging -->
    {{ result | async }}                      <!-- value of a promise or observable -->
    @for (entry of { a: 1 } | keyvalue; track entry.key) { {{ entry.key }} }
  \`,
})
export class Demo {
  protected readonly start = new Date(2026, 0, 5, 9, 30);
  protected readonly result = Promise.resolve('done');
}`,
    },
  ],
  examples: [
    {
      title: 'Formatting an order',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { CurrencyPipe, DatePipe, DecimalPipe, TitleCasePipe } from '@angular/common';
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, TitleCasePipe],
  template: \`
    <p>Customer: {{ 'asha rao' | titlecase }}</p>
    <p>Date: {{ date | date: 'd MMMM yyyy' }}</p>
    <p>Weight: {{ 2.5 | number: '1.2-2' }} kg</p>
    <p>Price: {{ price() | currency: 'INR' }}</p>
    <p>Rounded: {{ price() | currency: 'INR' : 'symbol' : '1.0-0' }}</p>
    <button type="button" (click)="price.set(99.5)">Reduce</button>
  \`,
})
export class App {
  protected readonly date = new Date(2026, 11, 25);
  protected readonly price = signal(1499);
}`,
      output: `Customer: Asha Rao
Date: 25 December 2026
Weight: 2.50 kg
Price: ₹1,499.00
Rounded: ₹1,499
[Reduce]
→ click "Reduce"
Price: ₹99.50
Rounded: ₹100`,
      runnable: true,
      steps: [
        'The raw values in the class remain numbers and dates.',
        'In `1.2-2` the numbers mean: at least 1 digit before the decimal point, and at least 2 and at most 2 after it.',
        'In the date format, `MMMM` is the month written out, and `MM` the number. Pay attention to capital letters: `mm` are minutes.',
        'When the signal changes, the pipes run again.',
      ],
    },
    {
      title: 'Languages, chains and missing values',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { CurrencyPipe, DatePipe, DecimalPipe, I18nPluralPipe, UpperCasePipe, registerLocaleData } from '@angular/common';
import localeDe from '@angular/common/locales/de';
import localeHi from '@angular/common/locales/hi';
import { ApplicationConfig, Component, LOCALE_ID, signal } from '@angular/core';

registerLocaleData(localeDe);
registerLocaleData(localeHi);

@Component({
  selector: 'app-root',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, I18nPluralPipe, UpperCasePipe],
  template: \`
    <p>{{ 1234567.891 | number }}</p>
    <p>{{ 1234567.891 | number: '1.0-0' : 'en' }} / {{ 1234567.891 | number: '1.0-0' : 'hi' }}</p>
    <p>{{ 49.9 | currency: 'EUR' }}</p>
    <p>{{ date | date: 'EEEE' : 'UTC' | uppercase }}</p>
    <p>{{ date | date: 'HH:mm' : 'UTC' }} UTC, {{ date | date: 'HH:mm' : '+0530' }} in India</p>
    <p>{{ (missing | date) ?? 'no date' }}</p>
    <p>{{ count() | i18nPlural: plural }}</p>
    <button type="button" (click)="count.set(1)">One</button>
  \`,
})
export class App {
  protected readonly date = new Date('2026-12-25T18:30:00Z');
  protected readonly missing: Date | undefined = undefined;
  protected readonly count = signal(3);
  protected readonly plural = { '=0': 'no courses', '=1': 'one course', other: '# courses' };
}

export const appConfig: ApplicationConfig = { providers: [{ provide: LOCALE_ID, useValue: 'de' }] };`,
      output: `1.234.567,891
1,234,568 / 12,34,568
49,90 €
FREITAG
18:30 UTC, 00:00 in India
no date
3 courses
[One]
→ click "One"
one course`,
      runnable: true,
      steps: [
        '`LOCALE_ID` is set to German, so a point separates thousands and a comma the decimals.',
        'The third parameter overrides the language for one place. Indian numbers are grouped differently.',
        'In the chain, the date becomes a text first, which is then written in capitals.',
        'The same moment is displayed in two time zones. Without information, the zone of the device applies, and then even the weekday may differ: in India it is already Saturday.',
        'For missing values, pipes return `null`. `??` gives a replacement, and the brackets are necessary.',
      ],
    },
    {
      title: 'Pure and impure pipes, and async',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { AsyncPipe, KeyValuePipe } from '@angular/common';
import { Component, Pipe, PipeTransform, signal } from '@angular/core';
import { Subject, map, scan, startWith } from 'rxjs';

@Pipe({ name: 'total' })
export class TotalPipe implements PipeTransform {
  transform(prices: readonly number[]): number {
    console.log('total runs');
    return prices.reduce((a, b) => a + b, 0);
  }
}

@Component({
  selector: 'app-root',
  imports: [AsyncPipe, KeyValuePipe, TotalPipe],
  template: \`
    <p>Total: {{ prices() | total }}</p>
    <p>Clicks: {{ clicks$ | async }}</p>
    @for (entry of stock | keyvalue; track entry.key) { <p>{{ entry.key }}: {{ entry.value }}</p> }
    <button type="button" (click)="click$.next()">Click</button>
    <button type="button" (click)="push()">Push</button>
    <button type="button" (click)="replace()">Replace</button>
  \`,
})
export class App {
  protected readonly prices = signal<number[]>([10, 20]);
  protected readonly stock: Record<string, number> = { pen: 3, book: 1 };
  protected readonly click$ = new Subject<void>();
  protected readonly clicks$ = this.click$.pipe(scan((n) => n + 1, 0), startWith(0), map((n) => n + 'x'));

  protected push(): void { this.prices().push(5); this.stock['cup'] = 7; }
  protected replace(): void { this.prices.update((p) => [...p]); }
}`,
      output: `console: total runs
Total: 30
Clicks: 0x
book: 1
pen: 3
[Click] [Push] [Replace]
→ click "Click"
Clicks: 1x
→ click "Push"
cup: 7
→ click "Replace"
console: total runs
Total: 35`,
      runnable: true,
      steps: [
        '`total` is pure. After "Click" it does not run again, because the array is the same.',
        '"Push" changes the content of the same array. The pure pipe does not notice it, and the total stays wrong.',
        '`keyvalue` is impure and therefore finds the new entry "cup". In return it compares at every check. It sorts by key.',
        '"Replace" creates a new array, so the total is correct again. So the rule here is also: never change data in place.',
        '`async` subscribes, displays the latest value and unsubscribes when the component is removed.',
      ],
    },
  ],
  lineByLine: [
    { code: "price | currency: 'INR' : 'symbol' : '1.0-0'", note: 'Parameters are separated by colons.' },
    { code: "date: 'HH:mm' : 'UTC'", note: 'Format and time zone.' },
    { code: "(missing | date) ?? 'no date'", note: 'Brackets, because `|` binds weakly.' },
    { code: 'clicks$ | async', note: 'The latest value of an observable or promise.' },
  ],
  realWorld: [
    'Shops, banking and reports use `currency`, `number` and `date` on almost every page.',
    'In applications with many languages, the CLI creates one version per language, with `LOCALE_ID` set.',
    'In code outside templates, the functions `formatDate` and `formatCurrency` or the `Intl` API do the same.',
  ],
  mistakes: [
    { mistake: '"No pipe found with name \'date\'".', fix: 'Add `DatePipe` to `imports`.' },
    { mistake: '`yyyy-mm-dd`.', fix: '`mm` are minutes. Write `yyyy-MM-dd`.' },
    { mistake: 'Filtering and sorting lists with pipes.', fix: 'Use `computed`. Angular deliberately offers no such pipes.' },
    { mistake: 'Several `| async` on the same observable.', fix: 'Each subscribes separately. Store it with `@let` or `toSignal`.' },
    { mistake: 'Storing formatted texts in the data.', fix: 'Store raw values, and format when displaying.' },
  ],
  bestPractices: [
    'Format at the latest possible moment, in the template.',
    'Set the language once for the whole application.',
    'State the time zone where it matters.',
    'Keep pipes pure.',
    'Use `json` only for debugging.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a pipe in Angular?', answer: 'A function for templates that converts a value for display, written with `|`, for example `{{ date | date: "dd.MM.yyyy" }}`. The original value stays unchanged. Built-in ones format dates, numbers, currencies and texts. You can write your own with `@Pipe`.' },
    { level: 'beginner', question: 'How do you pass parameters to a pipe, and how do you chain pipes?', answer: 'Parameters follow after colons: `{{ price | currency: "INR" : "symbol" : "1.0-0" }}`. Pipes are put one behind the other, and each receives the result of the previous: `{{ date | date: "EEEE" | uppercase }}`. They are carried out from left to right.' },
    { level: 'intermediate', question: 'What is the difference between a pure and an impure pipe?', answer: 'A pure pipe runs only if the input value or a parameter is a new value, compared by identity. An impure one runs at each check of the component. Pure is the default and fast, but does not notice changes inside an array or object. `async` and `keyvalue` are impure. Own impure pipes should be avoided.' },
    { level: 'intermediate', question: 'What does the async pipe do, and what happens when the component is destroyed?', answer: 'It subscribes to an observable or waits for a promise, returns the latest value and marks the component to be checked for new ones. Until the first value, it returns `null`. When the component is removed or another observable is passed, it unsubscribes automatically, which prevents leaks. With signals, `toSignal` is the alternative.' },
    { level: 'advanced', question: 'Why does Angular not provide filter or sort pipes?', answer: 'They would have to be impure to notice changes within the list, and would then run at each check, with the cost of sorting each time. As pure pipes they would seem faulty to many. In addition, the result would be available only in the template, for example not for the number of hits. Better is a `computed` that derives the visible list from data, search text and order. It is stored, testable and usable several times.' },
    { level: 'scenario', question: 'Users in India see delivery dates one day earlier than users in Germany. Where do you look?', answer: 'Probably a moment is displayed in the time zone of the device, or a pure date such as "2026-12-25" was interpreted as midnight UTC. Look at the raw value of the API. A delivery date is a calendar day and not a moment, so transfer it as a text without time, and display it with time zone "UTC", or use `Temporal.PlainDate` if available. Real moments are stored in UTC and displayed in the local zone, with the zone stated. Test with several zones in the browser settings.' },
    { level: 'production', question: 'How do you support several locales for numbers, dates and currencies in an Angular application?', answer: 'Either one build per language with the i18n of Angular, where the language data and translated texts are compiled in, or switching at run time with a translation library. In both cases set `LOCALE_ID`, register the data and use only pipes, no self-made formats. The currency belongs to the amount and is not derived from the language. With server rendering, the language must be known from the address or the header, so that the server and browser format equally. Tests check important formats in each language.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Invoice', task: 'Display an invoice with date, amounts, tax in percent and total.', expected: 'All raw values are numbers or dates.' },
    { level: 'intermediate', title: 'Two languages', task: 'Display the same page in English and Hindi with the right formats.', expected: 'Only `LOCALE_ID` and the texts differ.' },
    { level: 'advanced', title: 'Replace filter pipes', task: 'Replace an impure filter pipe by `computed`, and measure the number of calls.', expected: 'When typing in an unrelated field, the filter no longer runs.' },
  ],
  quiz: [
    { question: 'Does a pipe change the value in the class?', options: ['Yes', 'No, only the display', 'Only if it is pure', 'Only with async'], answer: 1, explanation: 'The raw value remains available for calculations.' },
    { question: 'Which format gives 2026-12-25?', options: ['yyyy-mm-dd', 'yyyy-MM-dd', 'YYYY-DD-MM', 'dd-MM-yyyy'], answer: 1, explanation: 'MM are months, and mm are minutes.' },
    { question: 'When does a pure pipe run again?', options: ['At each check', 'If the reference of the input or a parameter changes', 'Every second', 'Never'], answer: 1, explanation: 'Changes inside the same array are not noticed.' },
  ],
  diagrams: [],
};
