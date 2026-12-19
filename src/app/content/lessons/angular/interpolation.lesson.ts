import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'interpolation',
  title: 'Interpolation',
  level: 'beginner',
  minutes: 15,
  summary: 'Showing values as text with {{ }}, what is allowed in such expressions, how values are converted, and why HTML in them is harmless.',

  definition: [
    'Interpolation inserts the value of an expression as text into the page: `<p>Hello {{ name() }}</p>`.',
    'Between the double curly brackets stands an expression that refers to the component class.',
  ],
  why: [
    'It is the simplest way of displaying state.',
    'Text is always inserted as text. A user cannot smuggle in HTML or scripts through it.',
  ],
  internals: [
    'Angular updates only the affected text node, not the whole element.',
    '`null` and `undefined` are displayed as empty text. `false` and `0` appear as "false" and "0".',
    'Objects appear as "[object Object]". Use the pipe `json` for debugging or display single fields.',
    'Interpolation is also possible in attributes: `alt="Photo of {{ name() }}"`. It always results in a text.',
    'The expression can be evaluated often. It should be fast and change nothing.',
    'In order to display curly brackets themselves, write `{{ "{" }}`, or put `ngNonBindable` on the element.',
  ],
  syntax: [
    {
      title: 'Expressions',
      level: 'beginner',
      language: 'typescript',
      code: `import { DatePipe, JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-demo',
  imports: [DatePipe, JsonPipe],
  template: \`
    <p>{{ title }}</p>                              <!-- field -->
    <p>{{ price() }}</p>                            <!-- signal: with brackets -->
    <p>{{ price() * 2 + 1 }}</p>                    <!-- calculation -->
    <p>{{ price() > 100 ? 'expensive' : 'cheap' }}</p>
    <p>{{ title.toUpperCase() }}</p>                <!-- method -->
    <p>{{ start | date: 'dd.MM.yyyy' }}</p>         <!-- pipe -->
    <img src="/css.svg" alt="Course {{ title }}" /> <!-- inside an attribute -->
    <p ngNonBindable>{{ this is not evaluated }}</p>
    <pre>{{ { a: 1 } | json }}</pre>
  \`,
})
export class Demo {
  protected readonly title = 'CSS';
  protected readonly price = signal(499);
  protected readonly start = new Date(2026, 0, 5);
}`,
    },
  ],
  examples: [
    {
      title: 'Values as text',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <h1>{{ name }}</h1>
    <p>{{ price() }} rupees, with tax {{ price() * 1.18 }}</p>
    <p>{{ stock() > 0 ? 'in stock' : 'sold out' }}</p>
    <button type="button" (click)="sell()">Sell ({{ stock() }})</button>
  \`,
})
export class App {
  protected readonly name = 'Pen';
  protected readonly price = signal(100);
  protected readonly stock = signal(1);

  protected sell(): void { this.stock.update((n) => n - 1); this.price.set(50); }
}`,
      output: `Pen
100 rupees, with tax 118
in stock
[Sell (1)]
→ click "Sell (1)"
50 rupees, with tax 59
sold out
[Sell (0)]`,
      runnable: true,
      steps: [
        '`{{ name }}` reads a field, and `{{ price() }}` a signal.',
        'Calculations and conditions are possible directly in the expression.',
        'After the click, every place that uses `stock` or `price` is updated.',
        'The heading is not touched, since nothing in it depends on the signals.',
      ],
    },
    {
      title: 'What is displayed for which value?',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { JsonPipe } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  imports: [JsonPipe],
  template: \`
    <p>null: "{{ nothing }}"</p>
    <p>undefined: "{{ missing }}"</p>
    <p>zero: "{{ 0 }}", false: "{{ false }}"</p>
    <p>list: "{{ list }}"</p>
    <p>object: "{{ user }}"</p>
    <p>json: {{ user | json }}</p>
    <p>number: {{ 0.1 + 0.2 }}</p>
    <p>html: {{ html }}</p>
  \`,
})
export class App {
  protected readonly nothing = null;
  protected readonly missing = undefined;
  protected readonly list = ['a', 'b'];
  protected readonly user = { name: 'Asha' };
  protected readonly html = '<img src=x onerror=alert(1)> <b>bold</b>';
}`,
      output: `null: ""
undefined: ""
zero: "0", false: "false"
list: "a,b"
object: "[object Object]"
json: { "name": "Asha" }
number: 0.30000000000000004
html: <img src=x onerror=alert(1)> <b>bold</b>`,
      runnable: true,
      steps: [
        'Missing values do not disturb the page but may leave a strange gap. Better is `{{ name ?? "unknown" }}`.',
        'Lists and objects are converted with `String()`. This is almost never what you want to display.',
        'Numbers need a format, for example with the pipe `number`.',
        'The HTML appears as visible text. No image is created, and no script runs.',
      ],
    },
    {
      title: 'Functions in expressions, and how often they run',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <p>Method: {{ total() }}</p>
    <p>Computed: {{ totalComputed() }}</p>
    <p>Open: {{ open() }}</p>
    <button type="button" (click)="open.set(!open())">Open/close</button>
    <button type="button" (click)="add()">Add</button>
  \`,
})
export class App {
  protected readonly prices = signal<readonly number[]>([100, 200]);
  protected readonly open = signal(false);

  protected total(): number {
    console.log('method runs');
    return this.prices().reduce((a, b) => a + b, 0);
  }
  protected readonly totalComputed = computed(() => {
    console.log('computed runs');
    return this.prices().reduce((a, b) => a + b, 0);
  });
  protected add(): void { this.prices.update((p) => [...p, 50]); }
}`,
      output: `console: method runs
console: computed runs
Method: 300
Computed: 300
Open: false
[Open/close] [Add]
→ click "Open/close"
console: method runs
Open: true
→ click "Add"
console: method runs
console: computed runs
Method: 350
Computed: 350`,
      runnable: true,
      steps: [
        'At the first display, both run once.',
        'The click on "Open/close" has nothing to do with prices. Nevertheless, the method runs again.',
        'The `computed` value is calculated only if a price has changed. Otherwise the stored result is returned.',
        'For cheap expressions the difference does not matter. For lists, sorting and formatting it does.',
      ],
    },
  ],
  lineByLine: [
    { code: '{{ price() * 1.18 }}', note: 'The expression is calculated and inserted as text.' },
    { code: '{{ user | json }}', note: 'Displays an object readably, good for debugging.' },
    { code: 'alt="Course {{ title }}"', note: 'Text and value mixed in an attribute.' },
    { code: 'ngNonBindable', note: 'Angular leaves the content of this element untouched.' },
  ],
  realWorld: [
    'Pipes such as `date`, `currency` and `number` format values according to the language of the application.',
    'User-generated content such as comments is safely displayed by interpolation.',
    'In translated applications, texts contain placeholders that are marked with `i18n`.',
  ],
  mistakes: [
    { mistake: '`{{ count }}` with a signal.', fix: 'Write `{{ count() }}`. Angular warns about the missing call.' },
    { mistake: 'Interpolation for booleans: `disabled="{{ locked() }}"`.', fix: 'This is the text "false", which still counts as set. Use `[disabled]="locked()"`.' },
    { mistake: 'Displaying prices without a format.', fix: 'Use the pipe `currency`.' },
    { mistake: 'Expecting HTML to be interpreted.', fix: 'This is deliberate. For checked HTML there is `[innerHTML]`.' },
    { mistake: 'Functions with side effects in expressions.', fix: 'Only read and calculate there.' },
  ],
  bestPractices: [
    'Keep expressions short.',
    'Format with pipes.',
    'Use `computed` for anything that costs time.',
    'Give a replacement text for missing values.',
    'Use property binding for everything that is not a text.',
  ],
  interview: [
    { level: 'beginner', question: 'What is interpolation in Angular?', answer: 'The notation `{{ expression }}` in a template. Angular evaluates the expression, converts the result into text and inserts it. If the state changes, the text is updated. It is possible in text and within attributes, for example `alt="Photo of {{ name() }}"`.' },
    { level: 'beginner', question: 'What does Angular display for null or undefined in an interpolation?', answer: 'Nothing, so an empty text. Other falsy values, such as `0` and `false`, are displayed. To avoid a gap, state a replacement with `{{ name ?? "unknown" }}`. If you access a property of a missing object, you additionally need `?.`.' },
    { level: 'intermediate', question: 'Why should you avoid method calls in interpolation?', answer: 'Angular calls the method at each check of the component, even if nothing it depends on has changed. Expensive calculations therefore slow down every input. A `computed` stores the result and recalculates only when needed. Calling a signal is, of course, fine, since this only reads a value.' },
    { level: 'intermediate', question: 'Why does disabled="{{ false }}" not work as expected?', answer: 'Interpolation always creates text, and the property receives the text "false". Every non-empty text counts as true for a boolean property. With strict templates the compiler reports the wrong type. The right way is property binding: `[disabled]="locked()"` passes a real boolean.' },
    { level: 'advanced', question: 'How does interpolation protect against XSS?', answer: 'Angular writes the value into a text node through the DOM and not into HTML. So `<script>` or `onerror` appear as characters and are never parsed. In attributes, the value is set as a property, and for dangerous ones such as `href`, Angular checks the address and replaces `javascript:`. The protection ends where you bypass it: with `bypassSecurityTrust…`, direct access to `innerHTML` of the DOM, or templates composed from user input at run time.' },
    { level: 'scenario', question: 'A page shows "[object Object]" instead of the customer name. What do you do?', answer: 'An object was inserted instead of its text. Look with `{{ customer | json }}` at what is really in it. Then display the right field, such as `{{ customer.name }}`. Check why the type did not warn: probably it is `any` or wrongly declared. Correct the type of the API response, so that the compiler would report similar cases. Remove the `json` output again.' },
    { level: 'production', question: 'How do you display numbers, prices and dates for users in different countries?', answer: 'With the pipes `number`, `currency` and `date`, which follow the `LOCALE_ID`. Register the language data, and set the language when building or at the start. Do not compose formats yourself, because separators, order and currency sign differ. State the currency explicitly, since it belongs to the amount and not to the language. Store times in UTC and display them in the time zone of the user. With server rendering, the server and browser must use the same zone and language, or hydration shows differences.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Product page', task: 'Display name, price, availability and a text for a missing description.', expected: 'No gap and no "undefined" appear.' },
    { level: 'intermediate', title: 'Prediction', task: 'Predict the display of ten different values, and check it.', expected: 'You can explain each deviation.' },
    { level: 'advanced', title: 'Count the calls', task: 'Replace three method calls in a template by `computed`, and compare the number of calls.', expected: 'A short table before and after.' },
  ],
  quiz: [
    { question: 'How do you read a signal in a template?', options: ['{{ count }}', '{{ count() }}', '{{ count.value }}', '{{ $count }}'], answer: 1, explanation: 'A signal is a function that returns its value.' },
    { question: 'What does {{ "<b>Hi</b>" }} display?', options: ['Bold text', 'The characters <b>Hi</b>', 'Nothing', 'An error'], answer: 1, explanation: 'Interpolation inserts text and never HTML.' },
    { question: 'What is displayed for {{ undefined }}?', options: ['undefined', 'null', 'Nothing', '0'], answer: 2, explanation: 'Missing values become an empty text.' },
  ],
  diagrams: [],
};
