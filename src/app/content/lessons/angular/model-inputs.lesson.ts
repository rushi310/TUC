import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'model-inputs',
  title: 'Model Inputs',
  level: 'intermediate',
  minutes: 20,
  summary: 'model() for components whose value both sides may change: the contract behind [(value)], local writing, and the limits.',

  definition: [
    '`model()` declares an input that the component itself may also change. Each change is reported to the parent.',
    'It creates two things: the input `value` and the output `valueChange`. With `[(value)]`, the parent uses both together.',
  ],
  why: [
    'Form fields, switches, sliders and dialogs that can be opened have state which belongs to both sides.',
    'Before, it took an input, an output and a local copy that had to be kept in step.',
  ],
  internals: [
    '`model(initial)` returns a `ModelSignal`, which is a writable signal.',
    '`value.set(x)` in the component sets the value at once and sends `valueChange`.',
    'If the parent changes the value, `valueChange` is not sent.',
    'For `[(value)]="signal"`, pass the signal without brackets. Angular connects reading and writing.',
    'With `[value]="x()"` alone, the component can nevertheless change its value. The two sides then differ until the parent sets a new value.',
    'If nothing is bound, the component works with its own value.',
    '`model.required<T>()` demands a binding. A `transform` is not possible.',
    'Setting an equal value sends nothing.',
  ],
  syntax: [
    {
      title: 'Declaring and binding',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, model, signal } from '@angular/core';

@Component({
  selector: 'app-switch',
  template: \`<button type="button" role="switch" [attr.aria-checked]="checked()" (click)="checked.set(!checked())">Switch</button>\`,
})
export class Switch {
  readonly checked = model(false);                 // input "checked" and output "checkedChange"
  readonly size = model.required<number>({ alias: 'switchSize' });
}

@Component({
  selector: 'app-demo',
  imports: [Switch],
  template: \`
    <app-switch [(checked)]="on" [(switchSize)]="size" />                        <!-- both directions -->
    <app-switch [checked]="on()" (checkedChange)="save($event)" [switchSize]="1" />  <!-- taken apart -->
    <app-switch [switchSize]="2" />                                              <!-- on its own -->
  \`,
})
export class Demo {
  protected readonly on = signal(true);
  protected readonly size = signal(1);
  protected save(on: boolean): void { this.on.set(on); }
}`,
    },
  ],
  examples: [
    {
      title: 'A rating that both can change',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, model, signal } from '@angular/core';

@Component({
  selector: 'app-stars',
  template: \`
    @for (n of [1, 2, 3]; track n) {
      <button type="button" [attr.aria-label]="n + ' stars'" [attr.aria-pressed]="n === value()" (click)="value.set(n)">{{ n <= value() ? '★' : '☆' }}</button>
    }
  \`,
})
export class Stars { readonly value = model(0); }

@Component({
  selector: 'app-root',
  imports: [Stars],
  template: \`
    <app-stars [(value)]="rating" />
    <p>Rating: {{ rating() }}</p>
    <button type="button" (click)="rating.set(0)">Reset</button>
  \`,
})
export class App { protected readonly rating = signal(1); }`,
      output: `[★] [☆] [☆]
Rating: 1
[Reset]
→ click "3 stars"
[★] [★] [★]
Rating: 3
→ click "Reset"
[☆] [☆] [☆]
Rating: 0`,
      runnable: true,
      steps: [
        '`value` is a writable signal, so the component sets it directly.',
        '`[(value)]="rating"` connects it with the signal of the parent. Note: without brackets.',
        'A click changes both. "Reset" works in the other direction.',
      ],
    },
    {
      title: 'What is reported, and what is not?',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input, model, signal } from '@angular/core';

@Component({
  selector: 'app-volume',
  template: \`<p>{{ name() }}: {{ level() }}</p> <button type="button" (click)="level.set(level() + 10)">Louder {{ name() }}</button>\`,
})
export class Volume {
  readonly name = input.required<string>();
  readonly level = model(0);
}

@Component({
  selector: 'app-root',
  imports: [Volume],
  template: \`
    <app-volume name="both" [(level)]="both" />
    <app-volume name="one-way" [level]="oneWay()" (levelChange)="log($event)" />
    <app-volume name="checked" [level]="limited()" (levelChange)="limit($event)" />
    <p>parent: {{ both() }} {{ oneWay() }} {{ limited() }}</p>
    <button type="button" (click)="both.set(50); oneWay.set(50)">Set 50</button>
  \`,
})
export class App {
  protected readonly both = signal(20);
  protected readonly oneWay = signal(20);
  protected readonly limited = signal(20);
  protected log(level: number): void { console.log('reported', level); }
  protected limit(level: number): void { this.limited.set(Math.min(level, 25)); }
}`,
      output: `both: 20
[Louder both]
one-way: 20
[Louder one-way]
checked: 20
[Louder checked]
parent: 20 20 20
[Set 50]
→ click "Louder both"
both: 30
parent: 30 20 20
→ click "Louder one-way"
console: reported 30
one-way: 30
→ click "Set 50"
both: 50
one-way: 50
parent: 50 50 20
→ click "Louder checked"
checked: 25
parent: 50 50 25
→ click "Louder checked"
checked: 35`,
      runnable: true,
      steps: [
        'In the second case, the component displays 30 although the parent still has 20. The states differ until the parent sets a new value.',
        '"Set 50" reports nothing, because the change comes from the parent.',
        'In the third case, the parent limits to 25. The first time this works, since its signal changes from 20 to 25.',
        'The second time, the parent sets 25 again. Its signal does not change, so no new value arrives, and the component stays at 35.',
        'If the parent must be able to refuse values, `model` is the wrong tool. Then use `input` and `output`, so the component displays only what the parent passes.',
      ],
    },
    {
      title: 'A dialog with an open state, and validation inside',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, effect, linkedSignal, model, signal } from '@angular/core';

@Component({
  selector: 'app-name-dialog',
  template: \`
    @if (open()) {
      <div role="dialog" aria-label="Name">
        <label for="n">Name</label> <input id="n" #box [value]="draft()" (input)="draft.set(box.value)" />
        @if (!valid()) { <p>At least 2 characters</p> }
        <button type="button" [disabled]="!valid()" (click)="apply()">Apply</button>
        <button type="button" (click)="open.set(false)">Cancel</button>
      </div>
    }
  \`,
})
export class NameDialog {
  readonly open = model(false);
  readonly name = model.required<string>();

  // The draft is private: the parent learns only of confirmed, valid values
  protected readonly draft = linkedSignal({ source: () => ({ open: this.open(), name: this.name() }), computation: (s) => s.name });
  protected readonly valid = computed(() => this.draft().trim().length >= 2);

  protected apply(): void {
    this.name.set(this.draft().trim());
    this.open.set(false);
  }
}

@Component({
  selector: 'app-root',
  imports: [NameDialog],
  template: \`
    <p>Hello {{ name() }}</p>
    <button type="button" (click)="editing.set(true)">Edit</button>
    <app-name-dialog [(open)]="editing" [(name)]="name" />
  \`,
})
export class App {
  protected readonly name = signal('Asha');
  protected readonly editing = signal(false);
  constructor() { effect(() => console.log('name is', this.name())); }
}`,
      output: `console: name is Asha
Hello Asha
[Edit]
→ click "Edit"
Name [Asha] [Apply] [Cancel]
→ type "R" into "Name"
Name [R]
At least 2 characters
[Apply] (disabled) [Cancel]
→ click "Cancel"
(no change)
→ click "Edit"
Name [Asha] [Apply] [Cancel]
→ type "Ravi" into "Name"
Name [Ravi] [Apply] [Cancel]
→ click "Apply"
console: name is Ravi
Hello Ravi`,
      runnable: true,
      steps: [
        '`open` suits `model` well: the parent opens, and the dialog closes itself.',
        'If `name` were bound directly to the field, the parent would see every half-typed name.',
        'The draft starts anew when the dialog is opened again, because `open` is part of the source.',
        'Only "Apply" writes to the model, and only valid values.',
      ],
    },
  ],
  lineByLine: [
    { code: 'readonly value = model(0)', note: 'Input `value`, output `valueChange`, and writable inside.' },
    { code: '[(value)]="rating"', note: 'The signal itself, without brackets.' },
    { code: '(levelChange)="log($event)"', note: 'Only the reported changes.' },
    { code: 'model.required<string>()', note: 'The parent must bind.' },
  ],
  realWorld: [
    'Sliders, calendars, switches, tabs (`selectedIndex`) and expandable areas.',
    'Own form components for Signal Forms offer `value = model(…)`, which fulfils the interface `FormValueControl`.',
    'Vue knows the same as `v-model` and `defineModel`.',
  ],
  mistakes: [
    { mistake: '`[(value)]="rating()"`.', fix: 'Without brackets. The compiler reports it.' },
    { mistake: '`model` for data that is only displayed.', fix: 'Use `input`. Then nobody inside can change it.' },
    { mistake: 'Each half-typed text goes to the parent.', fix: 'Work with a draft in `linkedSignal`.' },
    { mistake: 'Changing the object in the model: `value().name = "x"`.', fix: 'Set a new object, or nobody learns of it.' },
    { mistake: 'Wanting to convert with `transform`.', fix: 'This does not exist for `model`. Convert inside with `computed`.' },
  ],
  bestPractices: [
    'Use `model` only for values that truly belong to both sides.',
    'Name the main value `value`, or `checked` for switches.',
    'Report only complete, valid values.',
    'Let the component also work without a binding.',
    'Use `input` and `output` if the parent has to decide.',
  ],
  interview: [
    { level: 'beginner', question: 'What is model() in Angular?', answer: 'An input that the component itself can change. `readonly value = model(0)` creates the input `value` and the output `valueChange`. If the component calls `value.set(5)`, the parent is informed. With `[(value)]="rating"`, both are connected in one notation. It is meant for components such as form fields or switches.' },
    { level: 'beginner', question: 'How is [(value)]="rating" to be understood when rating is a signal?', answer: 'It is the short form for `[value]` and `(valueChange)` together. You pass the signal itself without brackets, since Angular must both read and write. If the component changes its value, `rating.set` is called. If the parent changes `rating`, the component gets the new value.' },
    { level: 'intermediate', question: 'When is valueChange emitted by a model, and when not?', answer: 'It is sent if the component itself changes the value with `set` or `update` to something different. It is not sent if the parent passes a new value, nor if the same value is set again. So there is no loop between both. At the beginning, nothing is sent either.' },
    { level: 'intermediate', question: 'What happens if the parent binds only [value] to a model input?', answer: 'The component receives the value but can change it locally. Then both sides differ, since the parent does not know of it. The next really new value of the parent overwrites the local one. This may be intended, such as for an initial value. If the parent is to have control, the component should use `input` and `output` instead.' },
    { level: 'advanced', question: 'Why can a parent not reliably reject a value reported by model()?', answer: 'The component has already set its signal when it reports. If the parent does not accept it and keeps its own value, its binding does not change, so Angular passes nothing to the component. This therefore shows the rejected value. React calls the opposite a controlled component. In Angular, you achieve this with `input` for display and `output` for the wish: the component displays only what comes in. Alternatively the component receives the rule, such as `max`, and checks itself before setting.' },
    { level: 'scenario', question: 'Two nested components both use model() and share the value with the page. A change in the innermost one should reach the page. How do you wire it?', answer: 'Each level passes its model on: the page binds `[(value)]="signal"`, and the middle component has `value = model()` and binds in its template `[(value)]="value"` to the inner one. A change inside sets the model of the middle one, which in turn reports to the page. No effects and no handlers are needed. If the middle one wants to change something on the way, take the binding apart into `[value]` and `(valueChange)`. With more than two levels, a shared service for this area is easier to follow.' },
    { level: 'production', question: 'What should a reusable form control built with model() provide for use in real forms?', answer: 'The value as `value = model()`, and the states of the form as inputs: `disabled`, `invalid`, `errors`, `touched`, as the interface `FormValueControl` of Signal Forms provides. It reports leaving the field, so that "touched" is right. It connects label, hint and error through ids and sets `aria-invalid`. For Reactive Forms, also implement `ControlValueAccessor`, as long as these are used. Native elements inside keep keyboard and autofill working. Tests cover value from outside, value from inside, resetting, disabling and axe.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Quantity', task: 'Build a quantity component with plus and minus and a `model`.', expected: 'It works with a binding and without.' },
    { level: 'intermediate', title: 'Page navigation', task: 'Build a page navigation with `[(page)]` and `total` as an input.', expected: 'Impossible pages cannot be set.' },
    { level: 'advanced', title: 'Controlled', task: 'Build a component with `input` and `output` whose parent refuses odd numbers, and compare it with `model`.', expected: 'You demonstrate the difference in behaviour with a test.' },
  ],
  quiz: [
    { question: 'Which output does size = model(1) create?', options: ['sizeOutput', 'sizeChange', 'onSize', 'changeSize'], answer: 1, explanation: 'The name of the input plus "Change".' },
    { question: 'What is right for a signal named rating?', options: ['[(value)]="rating()"', '[(value)]="rating"', '([value])="rating"', '[value]="rating"'], answer: 1, explanation: 'The signal itself is needed for writing.' },
    { question: 'The parent must be able to refuse a value. What fits?', options: ['model()', 'input() and output()', 'viewChild()', 'effect()'], answer: 1, explanation: 'Then the component displays only what the parent passes.' },
  ],
  diagrams: ['angular-signals'],
};
