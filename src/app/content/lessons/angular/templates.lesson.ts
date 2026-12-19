import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'templates',
  title: 'Templates',
  level: 'beginner',
  minutes: 25,
  summary: 'The HTML of a component with Angular syntax: expressions, template variables, @let, and safe access to values that may be missing.',

  definition: [
    'A template is the HTML of a component, extended by Angular syntax such as `{{ }}`, `[ ]`, `( )` and blocks such as `@if`.',
    'It describes how the page looks for a certain state. Angular derives from it what has to be changed.',
  ],
  why: [
    'You describe the result and not the single steps. This is called declarative.',
    'The compiler checks the template together with the class. Misspelled names and wrong types are found when building.',
  ],
  internals: [
    'Names in expressions refer to the members of the component class. Global objects such as `window` or `Date` are not available.',
    'Expressions may calculate, compare and call methods, but not assign, use `new` or contain several statements. Assignments are allowed in event bindings.',
    'A template reference variable `#box` refers to the HTML element or, at a component, to its instance.',
    '`@let total = price() * amount();` gives an intermediate result a name. It is read-only and applies from this line on in the same view.',
    '`?.` gives `undefined` if the left side is missing. Up to version 21 it was `null`.',
    'Angular removes superfluous spaces and line breaks between elements, unless `preserveWhitespaces` is set.',
  ],
  syntax: [
    {
      title: 'Overview of the syntax',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-overview',
  template: \`
    <h1>{{ title }}</h1>                                   <!-- text -->
    <img [src]="image()" [alt]="title" />                 <!-- property -->
    <button type="button" (click)="like()">Like</button>  <!-- event -->

    @let count = likes();                                 <!-- name for a value -->
    @if (count > 0) { <p>{{ count }} likes</p> }          <!-- condition -->
    @for (tag of tags(); track tag) { <span>{{ tag }}</span> }

    <input #search />                                     <!-- reference variable -->
    <button type="button" (click)="find(search.value)">Search</button>

    <p>{{ teacher()?.name ?? 'no teacher' }}</p>          <!-- value may be missing -->
  \`,
})
export class Overview {
  protected readonly title = 'CSS';
  protected readonly image = signal('/css.svg');
  protected readonly likes = signal(0);
  protected readonly tags = signal(['web', 'style']);
  protected readonly teacher = signal<{ name: string } | undefined>(undefined);
  protected like(): void { this.likes.update((n) => n + 1); }
  protected find(text: string): void { console.log(text); }
}`,
    },
  ],
  examples: [
    {
      title: 'Template variables',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <label for="city">City</label> <input id="city" #city />
    <button type="button" (click)="save(city.value); city.value = ''; city.focus()">Save</button>
    <p>Saved: {{ saved() }}</p>
  \`,
})
export class App {
  protected readonly saved = signal('nothing');

  protected save(value: string): void {
    this.saved.set(value.trim() || 'nothing');
  }
}`,
      output: `City [] [Save]
Saved: nothing
→ type "Pune" into "City"
City [Pune] [Save]
→ click "Save"
City [] [Save]
Saved: Pune`,
      runnable: true,
      steps: [
        '`#city` names the input element. In the template, `city` is then this `HTMLInputElement`.',
        'The button passes its current text to the method.',
        'An event binding may contain several statements, separated by semicolons.',
        'The component class needs no access to the DOM.',
        'For real forms use Signal Forms. Template variables suit small cases.',
      ],
    },
    {
      title: '@let and missing values',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { CurrencyPipe } from '@angular/common';
import { Component, signal } from '@angular/core';

interface Order { customer?: { name: string; address?: { city: string } }; prices: number[]; }

@Component({
  selector: 'app-root',
  imports: [CurrencyPipe],
  template: \`
    <button type="button" (click)="next()">Next</button>
    @let current = order();
    @let total = sum(current.prices);
    @let city = current.customer?.address?.city;

    <p>Customer: {{ current.customer?.name ?? 'guest' }}</p>
    @if (city) { <p>Deliver to {{ city.toUpperCase() }}</p> } @else { <p>Address is missing</p> }
    <p>Total: {{ total | currency: 'INR' : 'symbol' : '1.0-0' }} {{ total > 400 ? '(free delivery)' : '' }}</p>
  \`,
})
export class App {
  private readonly orders: Order[] = [
    { prices: [100, 50] },
    { customer: { name: 'Asha', address: { city: 'Pune' } }, prices: [499] },
  ];
  protected readonly order = signal(this.orders[0]!);

  protected next(): void { this.order.set(this.orders[1]!); }
  protected sum(prices: number[]): number { return prices.reduce((a, b) => a + b, 0); }
}`,
      output: `[Next]
Customer: guest
Address is missing
Total: ₹150
→ click "Next"
Customer: Asha
Deliver to PUNE
Total: ₹499 (free delivery)`,
      runnable: true,
      steps: [
        '`@let current = order()` reads the signal once. The short name makes the rest easier to read.',
        'With `?.`, the access stops if `customer` or `address` is missing.',
        '`@if (city)` narrows the type. Inside, `city` is certainly a string.',
        '`sum()` is called at every check of the template. For large lists, use `computed` in the class.',
        'A `@let` variable cannot be assigned. It follows the signal automatically.',
      ],
    },
    {
      title: 'What templates can do, and what they cannot',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal, viewChild, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

type State = { kind: 'loading' } | { kind: 'ready'; items: string[] };

@Component({
  selector: 'app-root',
  imports: [NgTemplateOutlet],
  template: \`
    @let s = state();
    @switch (s.kind) {
      @case ('loading') { <p>Loading…</p> }
      @case ('ready') { <p>{{ s.items.length }} items</p> }
    }
    <p>{{ \\\`\\\${user.first} \\\${user.last}\\\` }}</p>
    <p>{{ typeof limit === 'number' ? limit ** 2 : 'none' }}</p>
    <p>{{ 'first' in user ? 'has a first name' : '' }}</p>

    <ng-template #row let-text let-n="number"><li>{{ n }}. {{ text }}</li></ng-template>
    <ul>
      @for (item of items(); track item) {
        <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: item, number: $index + 1 }" />
      }
    </ul>
    <button type="button" (click)="load()">Load</button>
  \`,
})
export class App {
  protected readonly state = signal<State>({ kind: 'loading' });
  protected readonly items = computed(() => { const s = this.state(); return s.kind === 'ready' ? s.items : []; });
  protected readonly user = { first: 'Asha', last: 'Rao' };
  protected readonly limit: number | undefined = 4;
  protected readonly row = viewChild.required<TemplateRef<unknown>>('row');

  protected load(): void { this.state.set({ kind: 'ready', items: ['HTML', 'CSS'] }); }
}`,
      output: `Loading…
Asha Rao
16
has a first name
[Load]
→ click "Load"
2 items
1. HTML
2. CSS`,
      runnable: true,
      steps: [
        '`@switch` narrows discriminated unions. In the case "ready", `s.items` is known.',
        'Template literals, `typeof`, `in` and `**` are allowed in expressions.',
        '`<ng-template>` describes a piece that is not displayed by itself. `NgTemplateOutlet` inserts it with data.',
        '`let-text` takes the value `$implicit` and `let-n="number"` the property `number`.',
        'Not allowed are assignments outside events, `new`, and access to `window` or `Math`. Make such things available through the class.',
      ],
    },
  ],
  lineByLine: [
    { code: '#city', note: 'A name for this element, valid within the same view.' },
    { code: '@let total = sum(prices);', note: 'An intermediate result, ending with a semicolon.' },
    { code: "customer?.name ?? 'guest'", note: 'Safe access with a replacement.' },
    { code: '<ng-template>', note: 'A reusable piece that is displayed only on request.' },
  ],
  realWorld: [
    'The editor with the Angular Language Service completes names in templates and displays errors immediately.',
    'Tables of component libraries receive templates for cells, so that you determine their content.',
    'Templates over about 50 lines are usually moved to their own HTML file.',
  ],
  mistakes: [
    { mistake: 'Using `Math.max(…)` or `window` in the template.', fix: 'Offer the result as a member or `computed` in the class.' },
    { mistake: 'Forgetting the brackets of a signal: `{{ count }}`.', fix: 'Write `{{ count() }}`. The compiler warns about it.' },
    { mistake: 'Long calculations in expressions.', fix: 'Move them to `computed`.' },
    { mistake: 'Forgetting the semicolon after `@let`.', fix: 'It ends the declaration and is compulsory.' },
    { mistake: 'Using `#box` outside the `@if` block in which it stands.', fix: 'Variables apply only within their block and the blocks inside.' },
  ],
  bestPractices: [
    'Keep templates simple: display, and no business rules.',
    'Use `computed` for derived values and `@let` for short names.',
    'Write semantic HTML. Angular does not replace it.',
    'Handle missing values visibly, with a text instead of an empty place.',
    'Divide a long template into components.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a template reference variable?', answer: 'A name that you give an element with `#name`. In the template, it then refers to the HTML element, or at a component to its instance. For example, `<input #box>` allows `(click)="add(box.value)"`. It applies only within the same template block.' },
    { level: 'beginner', question: 'What happens in a template with user?.name if user is missing?', answer: 'The expression gives `undefined`, and Angular displays nothing, without an error. Without the question mark there would be an error at run time, and with strict checking already at compile time. With `??` you add a replacement text: `user?.name ?? "Guest"`.' },
    { level: 'intermediate', question: 'What is @let used for in templates?', answer: 'It gives an expression a name within the template, such as `@let user = currentUser();`. This saves repetition, allows narrowing of types for signals and keeps expressions short. The value is updated automatically but cannot be assigned. It applies from the declaration in the same block. For logic, `computed` in the class is better.' },
    { level: 'intermediate', question: 'Which restrictions apply to expressions in Angular templates?', answer: 'They can read only members of the class, template variables and `@let`, and no global objects. Assignments, `new`, `++` and several statements are not allowed, apart from assignments and several statements in event bindings. The reason is that expressions may be evaluated often and should have no side effects. Complicated things belong in the class.' },
    { level: 'advanced', question: 'What is the difference between ng-template and ng-container?', answer: '`<ng-template>` is a description that is not displayed until something inserts it, such as `NgTemplateOutlet` or a component that receives it. It can receive data through `let-` variables. `<ng-container>` is displayed immediately, but without an element of its own in the DOM. It groups content or carries a directive where an additional `div` would disturb, for example in a table.' },
    { level: 'scenario', question: 'A template contains {{ calculateTotal() }} in a table with 500 rows, and typing in a field has become slow. Why?', answer: 'The method is executed for each row at every check of the component, and typing triggers a check. Calculate the values once in a `computed`, for example a list of rows with their total, and display only the field. The calculation then runs only if the data changes. Put the input field and table into separate components, so that typing does not check the table. Measure with the Angular DevTools, and consider paging or virtual scrolling.' },
    { level: 'production', question: 'How do strict templates help, and how do you deal with their errors in an older project?', answer: 'They check types of inputs, events and variables in templates, as TypeScript does in code. So many errors are noticed when building, such as a missing value or a renamed property. In an old project, switch them on and group the messages by cause: often inputs are typed too strictly or API data incompletely. Correct types at the source, and narrow with `@if`. `$any()` remains a last resort with a reason. If there are too many, switch on single options one after the other.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Business card', task: 'Display a person whose telephone number may be missing.', expected: 'Without a number there is a text, and no error occurs.' },
    { level: 'intermediate', title: 'Tidy up', task: 'Simplify a template with three repeated expressions through `@let` and `computed`.', expected: 'You justify which of the two is used where.' },
    { level: 'advanced', title: 'List with own rows', task: 'Build a list component that receives a template for its rows.', expected: 'Two pages use it with completely different rows.' },
  ],
  quiz: [
    { question: 'What does #box in <input #box> refer to?', options: ['The text', 'The input element', 'The component class', 'A signal'], answer: 1, explanation: 'You then get the text with box.value.' },
    { question: 'Which expression is allowed in {{ }}?', options: ['new Date()', 'count = 5', 'price() * 2', 'window.name'], answer: 2, explanation: 'Expressions may calculate, but not assign, create or use global objects.' },
    { question: 'Does <ng-template> display its content immediately?', options: ['Yes', 'No, only when it is inserted', 'Only on the server', 'Only with a selector'], answer: 1, explanation: 'ng-container, on the other hand, displays its content without an element of its own.' },
  ],
  diagrams: [],
};
