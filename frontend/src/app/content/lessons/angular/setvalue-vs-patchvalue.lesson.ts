import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'setvalue-vs-patchvalue',
  title: 'setValue vs patchValue',
  level: 'intermediate',
  minutes: 15,
  summary: 'Filling a form by code: complete or partial, with or without events, and resetting correctly.',

  definition: [
    '`setValue()` sets all values of a group. The object must have exactly the same structure.',
    '`patchValue()` sets only the stated fields and ignores the rest.',
    '`reset()` sets the values and additionally clears the states `dirty` and `touched`.',
  ],
  why: [
    'Forms are filled with loaded data, drafts or templates. The choice of method decides whether errors in the data are noticed.',
  ],
  internals: [
    '`setValue` throws an error if a key is missing (NG01002) or is superfluous (NG01001). With typed forms, the compiler also reports this.',
    '`patchValue` ignores unknown keys silently at run time.',
    'On a single `FormControl`, both do the same.',
    'With a `FormArray`, `patchValue` sets only existing positions. No method creates entries.',
    'Both trigger `valueChanges`. `{ emitEvent: false }` prevents this, but validation still runs.',
    '`{ onlySelf: true }` prevents the parent from being updated.',
    '`reset(value)` sets missing fields to their default value or `null`.',
    'With Signal Forms, you simply write to the model signal: `model.set(...)` or `model.update(...)`.',
  ],
  syntax: [
    {
      title: 'The three methods',
      level: 'beginner',
      language: 'typescript',
      code: `import { FormControl, FormGroup } from '@angular/forms';

const form = new FormGroup({
  name: new FormControl('', { nonNullable: true }),
  city: new FormControl('', { nonNullable: true }),
});

form.setValue({ name: 'Asha', city: 'Pune' });        // everything
form.patchValue({ city: 'Mumbai' });                  // only the city
form.reset({ name: 'Ravi', city: 'Delhi' });          // everything, and unchanged again
form.patchValue({ city: 'Goa' }, { emitEvent: false });
console.log(form.getRawValue());`,
    },
  ],
  examples: [
    {
      title: 'Complete or partial',
      level: 'beginner',
      language: 'typescript',
      filename: 'values.ts',
      code: `import { FormControl, FormGroup } from '@angular/forms';

const form = new FormGroup({
  name: new FormControl('', { nonNullable: true }),
  city: new FormControl('Pune', { nonNullable: true }),
});

form.patchValue({ name: 'Asha' });
console.log('patchValue:', JSON.stringify(form.value));

form.setValue({ name: 'Ravi', city: 'Delhi' });
console.log('setValue:  ', JSON.stringify(form.value));

try {
  // @ts-expect-error  Property 'city' is missing
  form.setValue({ name: 'Noor' });
} catch (error) {
  console.log('incomplete: an error was thrown:', error instanceof Error);
}
console.log('afterwards:', JSON.stringify(form.value));`,
      output: `patchValue: {"name":"Asha","city":"Pune"}
setValue:   {"name":"Ravi","city":"Delhi"}
incomplete: an error was thrown: true
afterwards: {"name":"Ravi","city":"Delhi"}`,
      runnable: true,
      steps: [
        '`patchValue` leaves the city unchanged.',
        '`setValue` requires all fields. The missing one is reported by the compiler and additionally at run time.',
        'The check happens before setting, so nothing is half changed.',
      ],
    },
    {
      title: 'Loading, editing, discarding',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

interface User { readonly name: string; readonly city: string; }

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form">
      <label>Name <input formControlName="name" /></label>
      <label>City <input formControlName="city" /></label>
    </form>
    <button type="button" (click)="load()">Load</button>
    <button type="button" (click)="form.reset(saved())">Discard</button>
    <p>{{ form.dirty ? 'unsaved changes' : 'unchanged' }}</p>
  \`,
})
export class App {
  protected readonly saved = signal<User>({ name: '', city: '' });
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    city: new FormControl('', { nonNullable: true }),
  });
  protected load(): void {
    this.saved.set({ name: 'Asha', city: 'Pune' });
    this.form.reset(this.saved());                       // values and clean state in one step
  }
}`,
      output: `Name [] City []
[Load] [Discard]
unchanged
→ click "Load"
Name [Asha] City [Pune]
→ type "Goa" into "City"
Name [Asha] City [Goa]
unsaved changes
→ click "Discard"
Name [Asha] City [Pune]
unchanged`,
      runnable: true,
      steps: [
        '`reset(value)` is the best choice after loading: the values are set, and the form counts as unchanged.',
        '"Discard" returns to the last saved state, not to the empty form.',
        'After successful saving, `saved` should be updated and `reset` be called again.',
      ],
    },
    {
      title: 'Events, loops and unknown fields',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

/** Sets only known keys and returns the others, so that nothing disappears silently. */
export function patchKnown(form: FormGroup, data: Readonly<Record<string, unknown>>): readonly string[] {
  const unknown = Object.keys(data).filter((key) => !(key in form.controls));
  form.patchValue(data);
  return unknown;
}

const positive = (control: AbstractControl<number>) => (control.value > 0 ? null : { positive: true });

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form">
      <label>Net <input type="number" formControlName="net" /></label>
      <label>Gross <input type="number" formControlName="gross" /></label>
    </form>
    <button type="button" (click)="load()">Load record</button>
  \`,
})
export class App {
  protected readonly form = new FormGroup({
    net: new FormControl(100, { nonNullable: true, validators: [positive] }),
    gross: new FormControl(118, { nonNullable: true }),
  });

  constructor() {
    const { net, gross } = this.form.controls;
    // Each field calculates the other. Without emitEvent: false they would call each other endlessly
    net.valueChanges.pipe(takeUntilDestroyed()).subscribe((v) => gross.setValue(Math.round(v * 1.18), { emitEvent: false }));
    gross.valueChanges.pipe(takeUntilDestroyed()).subscribe((v) => net.setValue(Math.round(v / 1.18), { emitEvent: false }));
  }

  protected load(): void {
    const unknown = patchKnown(this.form, { net: 0, nett: 50 });
    console.log('unknown:', unknown.join(), '| status:', this.form.status);
  }
}`,
      output: `Net [100] Gross [118]
[Load record]
→ type "200" into "Net"
Net [200] Gross [236]
→ type "59" into "Gross"
Net [50] Gross [59]
→ click "Load record"
console: unknown: nett | status: INVALID
Net [0] Gross [0]`,
      runnable: true,
      steps: [
        '`emitEvent: false` prevents the two subscriptions from triggering each other.',
        'Validation runs anyway: the form is invalid with `net: 0`.',
        '`patchValue` would ignore the typing error `nett` silently. The helper function makes it visible.',
        'With Signal Forms, `linkedSignal` or a derived value would be the better solution than two subscriptions.',
      ],
    },
  ],
  lineByLine: [
    { code: 'form.setValue({...})', note: 'All fields, with a check of the structure.' },
    { code: 'form.patchValue({...})', note: 'Only the stated fields.' },
    { code: '{ emitEvent: false }', note: 'No `valueChanges` and no `statusChanges`.' },
    { code: 'form.reset(saved)', note: 'Values plus clean state.' },
  ],
  realWorld: [
    'Edit pages fill the form with the loaded record.',
    '"Use last address" sets only the address fields with `patchValue`.',
    'A draft from the browser is restored with `patchValue` because it may come from an older version.',
  ],
  mistakes: [
    { mistake: '`patchValue` for a complete record of the API.', fix: 'A renamed field is not noticed. Use `setValue` or `reset` with a typed object.' },
    { mistake: 'After loading, the form asks about unsaved changes.', fix: 'Only user input sets `dirty`, but code with `markAsDirty` or custom controls does as well. Load with `reset(value)`.' },
    { mistake: 'Setting a list with more entries in a `FormArray`.', fix: 'First create the controls.' },
    { mistake: 'Calling `setValue` in a loop for each control.', fix: 'Set the group at once, so that only one event arises.' },
  ],
  bestPractices: [
    'Use `setValue` or `reset` for complete data, and `patchValue` for intentional partial changes.',
    'Convert API data to the form type in one function.',
    'Use `emitEvent: false` sparingly and with a comment.',
    'After saving, call `reset` with the answer of the server.',
    'Let the compiler check the types, without `as any`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between setValue and patchValue?', answer: '`setValue` requires a value for each control and reports missing or superfluous keys. `patchValue` sets only what is stated and leaves the rest as it is. For a single control, there is no difference.' },
    { level: 'beginner', question: 'What does reset() do in addition to setting values?', answer: 'It sets the controls to `pristine` and `untouched` and restores the default values, or the passed ones. Error messages that depend on `touched` therefore disappear. It does not change the validators.' },
    { level: 'intermediate', question: 'When is patchValue dangerous?', answer: 'If complete data is expected. A renamed or misspelled field is ignored silently, the form keeps the old value, and it is later saved. `setValue` reports such differences. Even with typed forms, the danger remains when the data was cast with `as`, or comes from the server without a check.' },
    { level: 'intermediate', question: 'What does { emitEvent: false } cause, and what does it not prevent?', answer: '`valueChanges`, `statusChanges` and `events` send nothing. The value is set, the display in the input is updated, and the validators run. Asynchronous validators are started, but their result is not reported by event either. Displays that depend only on the Observables are therefore outdated afterwards.' },
    { level: 'advanced', question: 'How do you load a record with a variable-length list into a form?', answer: '`setValue` and `patchValue` work only on the existing structure. First bring the `FormArray` to the right length: `clear()` and add one group per entry, or remove and add the difference, in order to keep the focus. Use `emitEvent: false` in between. Then set all values with one `reset(value)` on the form, so that one event arises and the state is clean. A function `toForm(record)` handles this and the conversion, for example of dates and `null`. With Signal Forms, all of this is `model.set(toForm(record))`.' },
    { level: 'scenario', question: 'After saving, the form jumps back to the old values. What has gone wrong?', answer: 'Typically `reset()` is called without arguments, so the start values return, or with the record loaded at the beginning. Another possibility: the saved data is loaded again from a cache and arrives after the reset. Call `reset(answer)` with the answer of the server, since it may also contain normalised values, and update the saved state for "Discard". While saving, either lock the input or treat changes that the user makes in the meantime as unsaved. A test saves and compares the fields.' },
    { level: 'production', question: 'An edit page refreshes its data every 30 seconds and overwrites what the user is typing. How do you solve it?', answer: 'Never write server data into a form that is being edited without asking. Load updates into a separate signal and compare. If the form is unchanged, `reset(newData)` may be called. If it is `dirty`, show a hint "The record was changed by someone else" with the choice to load or to compare. Fields the user has not changed can be updated individually with `patchValue`, as long as this does not create contradictory combinations. When saving, the version is sent along, and the server refuses outdated versions with 409. Test with two sessions.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Loading and discarding', task: 'Build an edit page with "Load", "Discard" and a display of unsaved changes.', expected: 'After loading and after discarding, the form counts as unchanged.' },
    { level: 'intermediate', title: 'Strict loading', task: 'Write a function that compares a record of type `unknown` with the form and reports all differences.', expected: 'Missing and superfluous keys are listed, also nested ones.' },
    { level: 'advanced', title: 'Merging', task: 'Merge a server update into a form that is being edited.', expected: 'Changed fields of the user are kept, others are updated, and conflicts are displayed.' },
  ],
  quiz: [
    { question: 'Which method reports missing fields?', options: ['patchValue', 'setValue', 'reset', 'markAsDirty'], answer: 1, explanation: 'It checks the structure strictly.' },
    { question: 'What fits best after loading a record?', options: ['reset(record)', 'patchValue(record)', 'setValue for each control', 'disable()'], answer: 0, explanation: 'It sets the values and clears `dirty` and `touched`.' },
    { question: 'What still happens with emitEvent: false?', options: ['valueChanges sends', 'statusChanges sends', 'Nothing at all', 'The validators run'], answer: 3, explanation: 'Only the events are suppressed.' },
  ],
  diagrams: [],
};
