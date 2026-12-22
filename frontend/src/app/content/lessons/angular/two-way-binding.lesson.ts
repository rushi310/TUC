import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'two-way-binding',
  title: 'Two-way Binding',
  level: 'beginner',
  minutes: 20,
  summary: 'Connecting a value in both directions with [( )], writing your own components for it with model(), and using ngModel.',

  definition: [
    'Two-way binding keeps a value in the parent and in the child equal: `[(checked)]="darkMode"`. If one of them changes it, the other follows.',
    'The notation `[( )]` is nicknamed "banana in a box". It is a short form for a property binding and an event binding.',
  ],
  why: [
    'Form-like components such as switches, sliders and star ratings both display and change a value.',
    'Without the short form, you would have to write an input and an output at each place of use.',
  ],
  internals: [
    '`[(value)]="x"` becomes `[value]="x()"` and `(valueChange)="x.set($event)"`.',
    'With `model()`, a component creates both at once: a writable signal, an input and an output with the ending `Change`.',
    'If the child sets its model, the signal of the parent is set. The child does not know who uses it.',
    'You pass the signal itself, without brackets: `[(value)]="volume"`. Normal fields are also possible.',
    '`ngModel` from `FormsModule` provides two-way binding for normal input fields and belongs to template-driven forms.',
    'A `model()` can also be used only as an input or only through its output.',
  ],
  syntax: [
    {
      title: 'model and the short form',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-toggle',
  template: \`<button type="button" role="switch" [attr.aria-checked]="checked()" (click)="checked.set(!checked())">
    <ng-content /></button>\`,
})
export class Toggle {
  readonly checked = model(false);                     // also model.required<boolean>()
}

@Component({
  selector: 'app-settings',
  imports: [Toggle, FormsModule],
  template: \`
    <app-toggle [(checked)]="dark">Dark mode</app-toggle>
    <!-- the same, written out: -->
    <app-toggle [checked]="dark()" (checkedChange)="dark.set($event)">Dark mode</app-toggle>

    <label>Name <input name="name" [(ngModel)]="name" /></label>
  \`,
})
export class Settings {
  protected readonly dark = signal(false);
  protected readonly name = signal('');
}`,
    },
  ],
  examples: [
    {
      title: 'A component with a two-way value',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, model, signal } from '@angular/core';

@Component({
  selector: 'app-stepper',
  template: \`
    <button type="button" (click)="value.set(value() - 1)">−</button>
    {{ value() }}
    <button type="button" (click)="value.set(value() + 1)">+</button>
  \`,
})
export class Stepper {
  readonly value = model(0);
}

@Component({
  selector: 'app-root',
  imports: [Stepper],
  template: \`
    <p><app-stepper [(value)]="amount" /></p>
    <p>Amount in the parent: {{ amount() }}</p>
    <button type="button" (click)="amount.set(10)">Set to 10</button>
  \`,
})
export class App {
  protected readonly amount = signal(1);
}`,
      output: `[−] 1 [+]
Amount in the parent: 1
[Set to 10]
→ click "+"
[−] 2 [+]
Amount in the parent: 2
→ click "Set to 10"
[−] 10 [+]
Amount in the parent: 10`,
      runnable: true,
      steps: [
        '`model(0)` creates a writable signal that is connected with the parent.',
        'The child changes its value, and the parent receives it.',
        'The parent sets 10, and the child displays it.',
        'Both directions work without any further code.',
      ],
    },
    {
      title: 'Input fields with ngModel, and what happens behind it',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  template: \`
    <label for="city">City</label> <input id="city" name="city" [(ngModel)]="city" />
    <label for="zip">Postcode</label>
    <input id="zip" name="zip" [ngModel]="zip()" (ngModelChange)="zip.set(digits($event))" />
    <label for="level">Level</label>
    <select id="level" name="level" [(ngModel)]="level">
      @for (l of levels; track l) { <option [ngValue]="l">{{ l }}</option> }
    </select>
    <p>{{ summary() }}</p>
  \`,
})
export class App {
  protected readonly levels = ['beginner', 'advanced'] as const;
  protected readonly city = signal('Pune');
  protected readonly zip = signal('');
  protected readonly level = signal<(typeof this.levels)[number]>('beginner');
  protected readonly summary = computed(() => [this.city(), this.zip() || 'no postcode', this.level()].join(' / '));

  protected digits(text: string): string { return text.replace(/\\D/g, '').slice(0, 6); }
}`,
      output: `City [Pune] Postcode [] Level [beginner]
Pune / no postcode / beginner
→ type "Mumbai" into "City"
City [Mumbai] Postcode [] Level [beginner]
Mumbai / no postcode / beginner
→ type "41 10 01" into "Postcode"
City [Mumbai] Postcode [411001] Level [beginner]
Mumbai / 411001 / beginner
→ choose "advanced" in "Level"
City [Mumbai] Postcode [411001] Level [advanced]
Mumbai / 411001 / advanced`,
      runnable: true,
      steps: [
        '`[(ngModel)]="city"` connects the field with the signal.',
        'For the postcode, both directions are written separately. So the input can be cleaned in between.',
        '`[ngValue]` can contain any values, also objects. `[value]` would only be text.',
        '`summary` is derived and always follows.',
        'For forms with validation, Signal Forms are the better choice in new code.',
      ],
    },
    {
      title: 'When one-way flow is better',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, input, linkedSignal, model, output, signal } from '@angular/core';

// Good use of model: a control with one value
@Component({
  selector: 'app-stars',
  template: \`
    @for (n of [1, 2, 3]; track n) {
      <button type="button" [attr.aria-pressed]="n <= rating()" [attr.aria-label]="n + ' stars'" (click)="rating.set(n)">
        {{ n <= rating() ? '★' : '☆' }}</button>
    }
  \`,
})
export class Stars { readonly rating = model(0); }

// An editor with "Save": it works on a draft and reports only at the end
interface Review { text: string; rating: number; }

@Component({
  selector: 'app-editor',
  imports: [Stars],
  template: \`
    <app-stars [(rating)]="rating" />
    <p>{{ changed() ? 'not saved' : 'saved' }}</p>
    <button type="button" [disabled]="!changed()" (click)="saved.emit({ text: review().text, rating: rating() })">Save</button>
    <button type="button" (click)="rating.set(review().rating)">Cancel</button>
  \`,
})
export class Editor {
  readonly review = input.required<Review>();
  readonly saved = output<Review>();
  protected readonly rating = linkedSignal(() => this.review().rating);      // local draft
  protected readonly changed = computed(() => this.rating() !== this.review().rating);
}

@Component({
  selector: 'app-root',
  imports: [Editor],
  template: \`<app-editor [review]="review()" (saved)="review.set($event)" /> <p>Stored: {{ review().rating }}</p>\`,
})
export class App { protected readonly review = signal<Review>({ text: 'Good', rating: 1 }); }`,
      output: `[★] [☆] [☆]
saved
[Save] (disabled) [Cancel]
Stored: 1
→ click "3 stars"
[★] [★] [★]
not saved
[Save] [Cancel]
→ click "Cancel"
[★] [☆] [☆]
saved
[Save] (disabled) [Cancel]
→ click "2 stars"
[★] [★] [☆]
not saved
[Save] [Cancel]
→ click "Save"
saved
[Save] (disabled) [Cancel]
Stored: 2`,
      runnable: true,
      steps: [
        '`Stars` is a control: each click is immediately the new value. `model` fits.',
        'The editor, on the other hand, has a draft. The parent should learn of it only after "Save".',
        '`linkedSignal` starts with the stored value and can be changed locally. If a new review arrives, it begins again with that.',
        'With a two-way binding for the whole review, "Cancel" could not simply return to the old state.',
      ],
    },
  ],
  lineByLine: [
    { code: 'readonly value = model(0);', note: 'A writable signal with input `value` and output `valueChange`.' },
    { code: '[(value)]="amount"', note: 'Passes the signal, so without `()`.' },
    { code: '[(ngModel)]="city"', note: 'For normal form elements, with `FormsModule`.' },
    { code: 'linkedSignal(() => this.review().rating)', note: 'A local copy that starts anew when the source changes.' },
  ],
  realWorld: [
    'Components such as slider, switch and date picker in Angular Material offer two-way values.',
    'Dialogs often use `[(open)]`, so that they can close themselves.',
    'Own form controls for Signal Forms implement an interface with `value = model()`.',
  ],
  mistakes: [
    { mistake: '`[(value)]="amount()"`.', fix: 'Pass the signal: `[(value)]="amount"`.' },
    { mistake: '"Can\'t bind to \'ngModel\'".', fix: 'Add `FormsModule` to `imports`.' },
    { mistake: '`ngModel` without `name` within a `form`.', fix: 'Give each field a name.' },
    { mistake: 'Binding large objects two-way and changing them in the child.', fix: 'Pass them as an input and report through an output.' },
    { mistake: 'The output is not called exactly `nameChange`.', fix: 'This ending is required, if you write input and output yourself.' },
  ],
  bestPractices: [
    'Use `model()` for controls with one value.',
    'Use input and output if the parent should decide or confirm.',
    'Keep drafts in a `linkedSignal`.',
    'Bind simple values and not whole objects.',
    'Use Signal Forms for forms.',
  ],
  interview: [
    { level: 'beginner', question: 'What is two-way binding in Angular?', answer: 'A connection in both directions: if the parent changes the value, the child displays it, and if the child changes it, the parent receives it. It is written as `[(value)]="amount"`. It is a short form for `[value]` and `(valueChange)`. Typical uses are input fields and controls.' },
    { level: 'beginner', question: 'What do you need to use ngModel?', answer: 'Import `FormsModule` in the component. Then `<input [(ngModel)]="name">` connects the field with a signal or a normal field. Within a `form` element, the field also needs a `name`. `ngModel` belongs to template-driven forms. For new forms, Signal Forms are recommended.' },
    { level: 'intermediate', question: 'What does the model() function create?', answer: 'A writable signal that is at the same time an input and an output. `readonly checked = model(false)` allows `[checked]`, `(checkedChange)` and `[(checked)]`. If the component calls `checked.set(true)`, the bound signal of the parent is set and the output triggered. `input()`, on the other hand, can only be read.' },
    { level: 'intermediate', question: 'How did you implement two-way binding before model() existed?', answer: 'With an input and an output whose name is the input name plus `Change`: `@Input() value` and `@Output() valueChange = new EventEmitter<number>()`. With each change, the component called `valueChange.emit(…)`. The short form `[(value)]` relies only on this naming rule. That is why old and new components can be used in the same way.' },
    { level: 'advanced', question: 'What are the trade-offs of two-way binding compared with one-way data flow?', answer: 'It saves code for controls and is easy to read there. But it hides who changes a value, and the parent cannot refuse or delay a change. With several levels, each passes the value on, and errors are hard to trace. For rules over several values, confirmations or saving on the server, one-way flow with events is clearer. Because changes in signals are synchronous, two-way bindings between components can also influence each other mutually if both normalise the value.' },
    { level: 'scenario', question: 'A dialog edits a customer with [(customer)], and the list behind it changes while typing, even if the user cancels. How do you fix this?', answer: 'The dialog works directly on the state of the list. Give it the customer as an input and let it create a draft, for example with `linkedSignal` or a form model. Only "Save" reports the new customer through an output, and "Cancel" simply closes. Make sure that the draft is a copy and no nested object is shared. The list is then updated once, best after the server has confirmed. A test changes, cancels and checks that the list is unchanged.' },
    { level: 'production', question: 'How do you design a reusable form control component in Angular 22?', answer: 'With `value = model<T>()` as the core, plus optional inputs such as `disabled`, `errors` and `touched`, which correspond to the interface for controls in Signal Forms. So it can be used both with `[(value)]` and with a form. Inside, use a real form element if possible, with label, error text and `aria-describedby`. Do not convert values silently. Test keyboard use, screen readers and setting from outside. Document whether the value is reported with each key or only when leaving.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Light switch', task: 'Build a switch component, and connect two of them with the same signal.', expected: 'Both always show the same state.' },
    { level: 'intermediate', title: 'Range', task: 'Build a component with two values, `[(from)]` and `[(to)]`.', expected: '`from` can never be larger than `to`.' },
    { level: 'advanced', title: 'Dialog with draft', task: 'Convert an editing dialog from two-way binding to draft and save.', expected: 'Cancelling leaves no traces, which a test proves.' },
  ],
  quiz: [
    { question: 'Which output name belongs to [(size)]?', options: ['size', 'sizeChange', 'onSize', 'changeSize'], answer: 1, explanation: 'The ending Change is fixed.' },
    { question: 'How do you pass a signal in a two-way binding?', options: ['[(value)]="x()"', '[(value)]="x"', '[(value)]="x.set"', '[(value)]="{{ x }}"'], answer: 1, explanation: 'Angular needs the signal itself, in order to write to it.' },
    { question: 'Which function creates input and output in one?', options: ['input()', 'model()', 'signal()', 'computed()'], answer: 1, explanation: 'It also returns a writable signal.' },
  ],
  diagrams: [],
};
