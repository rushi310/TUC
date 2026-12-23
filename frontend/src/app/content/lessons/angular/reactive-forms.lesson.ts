import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'reactive-forms',
  title: 'Reactive Forms',
  level: 'intermediate',
  minutes: 25,
  summary: 'Forms that are created in the class: ReactiveFormsModule, typed controls, and reacting to changes of value and status.',

  definition: [
    'In a Reactive Form, the form is built as a tree of objects in the class: `FormGroup`, `FormControl` and `FormArray`.',
    'The template only connects elements with these objects, with `[formGroup]` and `formControlName`.',
  ],
  why: [
    'The complete logic is in TypeScript. It can be tested without a template and extended at run time.',
    'Very many existing applications use them. They remain fully supported next to Signal Forms.',
  ],
  internals: [
    'The controls exist immediately and synchronously, unlike in template-driven forms.',
    'Since Angular 14, they are typed. The type follows from the start value: `new FormControl("")` has the type `string | null`, because `reset()` sets `null`.',
    '`nonNullable: true` makes `reset()` return to the start value, so the type has no `null`.',
    '`value` does not contain disabled controls. `getRawValue()` contains all.',
    '`valueChanges` and `statusChanges` are Observables. `events` combines value, status, touched, pristine, submit and reset.',
    'Every change runs up through the tree: the control, the group, the root. Validators of each level are executed.',
    'The status is `VALID`, `INVALID`, `PENDING` (asynchronous check running) or `DISABLED`.',
  ],
  syntax: [
    {
      title: 'Class and template',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="save()">
      <label>Name <input formControlName="name" /></label>
      <button type="submit">Save</button>
    </form>\`,
})
export class Profile {
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  protected save(): void { if (this.form.valid) console.log(this.form.getRawValue().name); }
}`,
    },
  ],
  examples: [
    {
      title: 'A first form',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="save()">
      <label>Title <input formControlName="title" /></label>
      <label>Hours <input type="number" formControlName="hours" /></label>
      <button type="submit">Save</button>
    </form>
    <p>{{ form.status }}</p>
  \`,
})
export class App {
  protected readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    hours: new FormControl(10, { nonNullable: true, validators: [Validators.min(1)] }),
  });
  protected save(): void {
    console.log(this.form.valid ? 'saved ' + JSON.stringify(this.form.getRawValue()) : 'please check the form');
  }
}`,
      output: `Title [] Hours [10] [Save]
INVALID
→ click "Save"
console: please check the form
→ type "CSS" into "Title"
Title [CSS] Hours [10] [Save]
VALID
→ type "0" into "Hours"
Title [CSS] Hours [0] [Save]
INVALID
→ type "12" into "Hours"
Title [CSS] Hours [12] [Save]
VALID
→ click "Save"
console: saved {"title":"CSS","hours":12}`,
      runnable: true,
      steps: [
        'The form is built in the class. `formControlName` connects by name.',
        'With `type="number"`, the control receives a number and not a text.',
        'A number field that has been emptied gives `null` at run time, although the type says `number`. Check for this when it matters.',
        '`status` summarises all controls.',
      ],
    },
    {
      title: 'Reacting to changes',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, map, startWith } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form">
      <label>Price <input type="number" formControlName="price" /></label>
      <label>Quantity <input type="number" formControlName="quantity" /></label>
    </form>
    <p>Total: {{ total() }}</p>
  \`,
})
export class App {
  protected readonly form = new FormGroup({
    price: new FormControl(100, { nonNullable: true }),
    quantity: new FormControl(1, { nonNullable: true }),
  });

  // Observable to signal: the template can use computed values
  private readonly value = toSignal(
    this.form.valueChanges.pipe(startWith(null), map(() => this.form.getRawValue())),
    { requireSync: true },
  );
  protected readonly total = computed(() => this.value().price * this.value().quantity);

  constructor() {
    this.form.valueChanges.pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe((value) => console.log('draft', JSON.stringify(value)));
  }
}`,
      output: `Price [100] Quantity [1]
Total: 100
→ type "3" into "Quantity"
Price [100] Quantity [3]
Total: 300
→ type "50" into "Price"
Price [50] Quantity [3]
Total: 150
→ wait 300 ms
console: draft {"price":50,"quantity":3}`,
      runnable: true,
      steps: [
        '`valueChanges` sends the new value with each change, but not the start value. `startWith` adds a first round.',
        'The total is derived and is not a field of the form.',
        '`debounceTime` waits for a pause, so only one draft is saved.',
        '`takeUntilDestroyed()` ends the subscription together with the component.',
      ],
    },
    {
      title: 'value, getRawValue and unified events',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl, FormGroup, PristineChangeEvent, ReactiveFormsModule, StatusChangeEvent, TouchedChangeEvent, Validators, ValueChangeEvent,
} from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form">
      <label>City <input formControlName="city" /></label>
      <label>Country <input formControlName="country" /></label>
    </form>
    <button type="button" (click)="compare()">Compare</button>
  \`,
})
export class App {
  protected readonly form = new FormGroup({
    city: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    country: new FormControl({ value: 'India', disabled: true }, { nonNullable: true }),
  });

  constructor() {
    this.form.controls.city.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof ValueChangeEvent) console.log('value', event.value);
      if (event instanceof StatusChangeEvent) console.log('status', event.status);
      if (event instanceof PristineChangeEvent) console.log('pristine', event.pristine);
      if (event instanceof TouchedChangeEvent) console.log('touched', event.touched);
    });
  }

  protected compare(): void {
    console.log('value      ', JSON.stringify(this.form.value));
    console.log('getRawValue', JSON.stringify(this.form.getRawValue()));
  }
}`,
      output: `City [] Country [India]
[Compare]
→ type "Pune" into "City"
console: pristine false
console: value Pune
console: status VALID
City [Pune] Country [India]
→ leave "City"
console: touched true
→ click "Compare"
console: value       {"city":"Pune"}
console: getRawValue {"city":"Pune","country":"India"}`,
      runnable: true,
      steps: [
        'The country is disabled, so it is missing in `value`. This is a frequent cause of missing data on the server.',
        'Because of disabled controls, the type of `value` is partial: each property may be `undefined`.',
        '`events` delivers all kinds of changes in one stream. Formerly, changes of `touched` could not be observed.',
        'A disabled field is shown to the user, but it can be changed in the browser. The server must not trust it.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new FormGroup({ ... })', note: 'Creates the group with typed controls.' },
    { code: '[formGroup]="form"', note: 'Connects the form element with the group.' },
    { code: 'formControlName="city"', note: 'Connects the input with the control of this name.' },
    { code: 'form.valueChanges', note: 'Observable with each new value.' },
    { code: 'form.getRawValue()', note: 'All values, including those of disabled controls.' },
  ],
  realWorld: [
    'Large business applications with many rules are often built with Reactive Forms.',
    'Autosaving of drafts uses `valueChanges` with a delay.',
    'Libraries with form components usually support the `ControlValueAccessor` interface.',
  ],
  mistakes: [
    { mistake: '`formControlName` without a surrounding `[formGroup]`.', fix: 'Angular reports NG01050. Connect the group with the form element.' },
    { mistake: 'Sending `form.value` although controls are disabled.', fix: 'Use `getRawValue()` if their values are needed.' },
    { mistake: 'Changing the same form in a `valueChanges` subscription.', fix: 'An endless loop. Use `{ emitEvent: false }` or derive the value.' },
    { mistake: 'Using `UntypedFormGroup` in new code.', fix: 'This is only for migration. Use the typed classes.' },
  ],
  bestPractices: [
    'Use `nonNullable: true` for fields that always have a value.',
    'Derive values with signals instead of writing them back.',
    'End subscriptions with `takeUntilDestroyed()`.',
    'Move large groups to subcomponents with the group as an input.',
    'Check new forms for whether Signal Forms fit.',
  ],
  interview: [
    { level: 'beginner', question: 'What distinguishes Reactive Forms from template-driven forms?', answer: 'In Reactive Forms, the form is created in the class, and the template is only connected with it. The structure is known immediately, typed and testable without a template. In template-driven forms, directives create the controls from the HTML. Reactive Forms are better suited for dynamic and complex forms.' },
    { level: 'beginner', question: 'How do you access the value of a single control in a typed way?', answer: 'Through `form.controls.name.value`. TypeScript knows the names and types. `form.get("name")` also works and is typed for fixed texts, but returns a type that may be `null` and is not found in the case of a typing error.' },
    { level: 'intermediate', question: 'What is the difference between value and getRawValue()?', answer: '`value` contains only enabled controls, so its type is partial. `getRawValue()` returns all, including disabled ones, with the complete type. If a field is disabled because it must only be displayed, its value is missing when sending `value`.' },
    { level: 'intermediate', question: 'Why does a FormControl("") have the type string | null?', answer: 'Because `reset()` without an argument sets the value to `null`. With `{ nonNullable: true }`, `reset()` returns to the start value, and the type is `string`. `NonNullableFormBuilder` creates all controls in this way.' },
    { level: 'advanced', question: 'How do events, valueChanges and statusChanges relate to each other?', answer: '`valueChanges` sends values and `statusChanges` the status, separately. `events`, available since Angular 18, is one stream with typed event objects: value, status, touched, pristine, and for forms also submit and reset. Each event names its `source`, so you can see which control triggered it. On a group, the events of the children arrive as well. The order is also relevant: in `valueChanges` of a control, the group already has its new status only after the propagation, so read dependent values at the group.' },
    { level: 'scenario', question: 'When an input changes, your form freezes the browser. How do you search?', answer: 'Probably a subscription on `valueChanges` changes the form again and triggers itself. Set a breakpoint or a log in the subscription and look at the call stack. Solution: derive values instead of writing them back, or use `{ emitEvent: false }`, and compare with `distinctUntilChanged`. If there is no loop, the amount may be the reason: hundreds of controls, expensive synchronous validators, or heavy calculations per key press. Then use `updateOn: "blur"`, `debounceTime` and a division into sections.' },
    { level: 'production', question: 'How do you migrate untyped forms from the time before Angular 14 in a large project?', answer: 'The migration of `ng update` replaced the classes with `UntypedFormGroup` and others, so everything kept working. Go through it module by module: replace by the typed classes, set `nonNullable` where `null` makes no sense, and replace `get("x")!.value` by `controls.x.value`. The compiler then shows real errors, such as typing errors in names or numbers that are text. `getRawValue()` and API types should match. Protect each step with tests of the payload. Prohibit the untyped classes with a lint rule as soon as an area is finished.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Course form', task: 'Create a form with title, level and duration, with validation and typed output.', expected: 'The compiler reports wrong names.' },
    { level: 'intermediate', title: 'Live calculation', task: 'Calculate the instalment of a loan while typing, with a delay for saving the draft.', expected: 'The result is derived, and no subscription writes to the form.' },
    { level: 'advanced', title: 'Event log', task: 'Show all `events` of a form in a list, with the name of the control.', expected: 'Typing, leaving, resetting and sending are recognisable.' },
  ],
  quiz: [
    { question: 'What does form.value not contain?', options: ['Numbers', 'Empty texts', 'Disabled controls', 'Nested groups'], answer: 2, explanation: '`getRawValue()` contains them.' },
    { question: 'Which directive connects an input with a control in the group?', options: ['ngModel', 'formControlName', 'formField', '[value]'], answer: 1, explanation: 'It is located inside an element with `[formGroup]`.' },
    { question: 'Which status does a form have during an asynchronous check?', options: ['PENDING', 'INVALID', 'DISABLED', 'LOADING'], answer: 0, explanation: 'Only after the answer does it become VALID or INVALID.' },
  ],
  diagrams: [],
};
