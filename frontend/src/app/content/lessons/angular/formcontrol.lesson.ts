import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'formcontrol',
  title: 'FormControl',
  level: 'intermediate',
  minutes: 20,
  summary: 'The smallest unit of a Reactive Form: creating, nonNullable, reading and setting state, disabling, and when the value is updated.',

  definition: [
    'A `FormControl` manages the value and the state of a single field: the value, its validity, and whether it has been touched or changed.',
    'It can be part of a group or stand alone.',
  ],
  why: [
    'For a single search field, a complete form is unnecessary. One control with `[formControl]` is enough.',
    'The control offers a ready-made state that would otherwise have to be written by hand.',
  ],
  internals: [
    'States in pairs: `valid`/`invalid`, `pristine`/`dirty` (changed by the user), `untouched`/`touched` (left), `enabled`/`disabled`.',
    '`setValue()` in code does not make the control `dirty`. Only input by the user or `markAsDirty()` does.',
    '`errors` is an object such as `{ required: true }` or `null`.',
    'With `updateOn: "blur"` or `"submit"`, value and check are updated later.',
    'A disabled control is neither valid nor invalid. It is not validated and does not appear in the value of the group.',
    'For Reactive Forms, set the state in the class. `[disabled]` in the template triggers a warning.',
    '`defaultValue` is the start value to which a `nonNullable` control returns on `reset()`.',
  ],
  syntax: [
    {
      title: 'Creating controls',
      level: 'beginner',
      language: 'typescript',
      code: `import { FormControl, Validators } from '@angular/forms';

const a = new FormControl('');                                   // string | null
const b = new FormControl('', { nonNullable: true });            // string
const c = new FormControl<'de' | 'en'>('en', { nonNullable: true });
const d = new FormControl({ value: 'fixed', disabled: true });
const e = new FormControl('', { nonNullable: true, validators: [Validators.email], updateOn: 'blur' });

b.setValue('new');
b.reset();                                                       // back to ''
console.log(a.value, b.value, c.value, d.enabled, e.errors);`,
    },
  ],
  examples: [
    {
      title: 'A control on its own',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <label>E-mail <input type="email" [formControl]="email" /></label>
    <p>{{ email.valid ? 'valid' : 'invalid' }}, {{ email.dirty ? 'changed' : 'unchanged' }}, {{ email.touched ? 'visited' : 'not visited' }}</p>
    <button type="button" (click)="email.setValue('ravi@example.com')">Set by code</button>
  \`,
})
export class App {
  protected readonly email = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] });
}`,
      output: `E-mail []
invalid, unchanged, not visited
[Set by code]
→ click "Set by code"
E-mail [ravi@example.com]
valid, unchanged, not visited
→ type "asha" into "E-mail"
E-mail [asha]
invalid, changed, not visited
→ leave "E-mail"
invalid, changed, visited`,
      runnable: true,
      steps: [
        '`[formControl]` connects without a group.',
        'Setting by code changes the value, but the control stays `pristine`. This is useful for loaded data.',
        'Typing sets `dirty`, leaving the field sets `touched`.',
      ],
    },
    {
      title: 'nonNullable and reset',
      level: 'intermediate',
      language: 'typescript',
      filename: 'controls.ts',
      code: `import { FormControl } from '@angular/forms';

const nullable = new FormControl('start');
const nonNullable = new FormControl('start', { nonNullable: true });

nullable.setValue('changed');
nonNullable.setValue('changed');
nullable.reset();
nonNullable.reset();
console.log(nullable.value, '|', nonNullable.value);

// reset with a value also clears dirty and touched
nonNullable.markAsDirty();
nonNullable.markAsTouched();
nonNullable.reset('loaded');
console.log(nonNullable.value, nonNullable.dirty, nonNullable.touched, '| default:', nonNullable.defaultValue);

// The types differ
const length: number = nonNullable.value.length;
try {
  // @ts-expect-error  Object is possibly 'null'
  console.log(nullable.value.length);
} catch (err) {
  console.log(length, '|', (err as Error).name);
}`,
      output: `null | start
loaded false false | default: start
6 | TypeError`,
      runnable: true,
      steps: [
        '`reset()` sets an ordinary control to `null`. Code that calls `value.trim()` then fails.',
        'With `nonNullable`, the start value returns, and the type contains no `null`.',
        '`reset("loaded")` sets a value and clears `dirty` and `touched`. This fits well after loading or saving.',
        'The last part shows that the compiler warns of the possible `null`. At run time, the access throws a `TypeError`.',
      ],
    },
    {
      title: 'Disabling, and the moment of the update',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form">
      <label>Pick up <input type="checkbox" formControlName="pickup" /></label>
      <label>Street <input formControlName="street" /></label>
      <label>Postcode <input formControlName="postcode" /></label>
    </form>
    <p>{{ form.status }} {{ form.controls.postcode.value }}</p>
  \`,
})
export class App {
  protected readonly form = new FormGroup({
    pickup: new FormControl(false, { nonNullable: true }),
    street: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    postcode: new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^\\d{6}$/)], updateOn: 'blur' }),
  });

  constructor() {
    const { pickup, street } = this.form.controls;
    pickup.valueChanges.subscribe((collect) => {
      if (collect) street.disable();                 // not validated and not sent
      else street.enable();
    });
  }
}`,
      output: `Pick up [ ] Street [] Postcode []
INVALID
→ click "Pick up"
Pick up [x] Street [] Postcode []
VALID
→ type "411001" into "Postcode"
Pick up [x] Street [] Postcode [411001]
→ leave "Postcode"
VALID 411001`,
      runnable: true,
      steps: [
        'Without collection, the street is required. With collection, it is disabled, and the form becomes valid.',
        '`updateOn: "blur"` transfers the value only when leaving the field. Before that, the control still has the old value.',
        'The subscription to a control of the same component needs no cleaning up, since both disappear together.',
        'With Signal Forms, the same is a single line in the schema: `disabled(path.street, ...)`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new FormControl(\'\', { nonNullable: true })', note: 'A control whose type has no `null`.' },
    { code: 'control.reset()', note: 'Back to the start, unchanged and not touched.' },
    { code: 'control.disable()', note: 'Takes the control out of validation and value.' },
    { code: 'updateOn: \'blur\'', note: 'Updates the value only when leaving the field.' },
  ],
  realWorld: [
    'A search field above a table is often a single control.',
    'Address fields are disabled when "same as delivery address" is selected.',
    'Number and date fields use `updateOn: "blur"`, so that half inputs are not checked.',
  ],
  mistakes: [
    { mistake: '`[disabled]="..."` together with `formControlName`.', fix: 'Set it in the class with `disable()` and `enable()`.' },
    { mistake: 'Calling `disable()` and wondering why `valueChanges` fires.', fix: 'Both methods send events. Use `{ emitEvent: false }` if it is disturbing.' },
    { mistake: 'Expecting `dirty` after `setValue()`.', fix: 'Only user input counts. Call `markAsDirty()` if needed.' },
    { mistake: 'Comparing `status === "VALID"` for disabled controls.', fix: 'The status is `"DISABLED"`.' },
  ],
  bestPractices: [
    'Use `nonNullable: true` as the rule.',
    'State the type for fixed selections.',
    'Set loaded values with `reset(value)`, so that the control counts as unchanged.',
    'Show errors only when `touched` or after sending.',
    'Use `updateOn` deliberately and not for all fields.',
  ],
  interview: [
    { level: 'beginner', question: 'What does a FormControl manage?', answer: 'The value of one field, its validators and its state: valid or not, changed, visited, enabled. It informs about changes through Observables. The template connects an input element with it through `[formControl]` or `formControlName`.' },
    { level: 'beginner', question: 'What do dirty and touched mean?', answer: '`dirty` means that the user has changed the value. `touched` means that the user has left the field once. Error messages are usually tied to `touched`, and the question about unsaved changes to `dirty`.' },
    { level: 'intermediate', question: 'What does nonNullable change?', answer: 'It changes two things: `reset()` returns to the start value instead of `null`, and the TypeScript type no longer contains `null`. Formerly, the option was called `initialValueIsDefault`. It makes code simpler, since no check for `null` is necessary.' },
    { level: 'intermediate', question: 'What are the effects of disabling a control?', answer: 'It is no longer validated and has the status `DISABLED`. In the `value` of the group, it is missing, but `getRawValue()` contains it. The element in the template receives `disabled`. If all controls of a group are disabled, the group is also disabled. `disable()` and `enable()` trigger events unless `emitEvent: false` is specified.' },
    { level: 'advanced', question: 'When do you use updateOn "blur" or "submit", and what are the disadvantages?', answer: '`"blur"` is useful if the check during typing is disturbing or expensive, for example for a server check or incomplete dates. `"submit"` checks only on sending. Disadvantages: the model is behind the display. Live calculations do not work, and an existing error remains visible until the field is left, although the input is already right. When sending with Enter, the value is updated before sending. The option applies to the control, the group or the array and is inherited by children.' },
    { level: 'scenario', question: 'A customer reports: "I clear the form, and then nothing works any more." The console shows "Cannot read properties of null". What has happened?', answer: '`reset()` has set the controls to `null`, and code such as `value.trim()` or a validator does not expect this. Untyped forms or type assertions have concealed the warning of the compiler. Fix: create the controls with `nonNullable: true` or use `NonNullableFormBuilder`, so that the start value returns. Check your validators for `null`, since a number field also gives `null` when empty. Replace untyped classes so that the compiler finds similar places, and add a test that resets and then continues typing.' },
    { level: 'production', question: 'In your application, users may see a price field but not change it. Is a disabled control enough as protection?', answer: 'No. `disabled` prevents only the operation. With developer tools or by calling the API directly, any value can be sent. The server must calculate the price itself or check the permission to change it, and ignore unexpected fields. In the interface, consider whether a plain text is better than a disabled field, since disabled fields are skipped by the keyboard and often have a low contrast. If the value should be sent for information, use `getRawValue()` or `readonly`, but treat it as untrustworthy.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Display of states', task: 'Show all states of a control live next to the field.', expected: 'The effect of typing, leaving, `setValue` and `reset` is visible.' },
    { level: 'intermediate', title: 'Dependent fields', task: 'Enable a field for the company name only if "Company" is selected.', expected: 'With "Private", the field is neither required nor in the value.' },
    { level: 'advanced', title: 'Own rule set', task: 'Write a function `controlFor(type)` that returns a suitably typed control for text, number and selection.', expected: 'The return types are exact, without `any`.' },
  ],
  quiz: [
    { question: 'What does reset() do with a normal FormControl("a")?', options: ['Sets null', 'Sets "a"', 'Sets ""', 'Deletes the control'], answer: 0, explanation: 'Only with `nonNullable` does the start value return.' },
    { question: 'What makes a control dirty?', options: ['setValue()', 'Leaving the field', 'Input by the user', 'A validator'], answer: 2, explanation: 'Setting by code does not count as a change by the user.' },
    { question: 'Where do you set the disabled state in a Reactive Form?', options: ['With [disabled] in the template', 'In the class with disable()', 'With CSS', 'In the router'], answer: 1, explanation: '`[disabled]` together with the form directive triggers a warning.' },
  ],
  diagrams: [],
};
