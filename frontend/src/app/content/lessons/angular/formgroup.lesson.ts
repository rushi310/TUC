import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'formgroup',
  title: 'FormGroup',
  level: 'intermediate',
  minutes: 20,
  summary: 'Combining several controls: nested groups, typed access, common state, and adding or removing controls at run time.',

  definition: [
    'A `FormGroup` combines controls under names. Its value is an object, and its state summarises that of the children.',
    'Groups can contain groups. So the form has the same structure as the data.',
  ],
  why: [
    'The complete form can be checked, reset and sent at once.',
    'A section such as an address can be reused as a separate group with its own component.',
  ],
  internals: [
    'The group is valid only if all enabled children and its own validators are satisfied.',
    'It is `dirty` or `touched` as soon as one child is.',
    '`controls` gives typed access to the children. `get("address.city")` uses a path, also with numbers for arrays.',
    '`addControl`, `removeControl` and `setControl` change the structure. TypeScript allows this only for optional controls or for a `FormRecord`.',
    '`FormRecord` is a group with any number of keys but the same type of control.',
    'In the template, `formGroupName` goes one level deeper. `[formGroup]` connects a group object directly.',
    '`updateValueAndValidity()` runs automatically from the changed control to the root.',
  ],
  syntax: [
    {
      title: 'Nested groups',
      level: 'beginner',
      language: 'typescript',
      code: `import { FormControl, FormGroup, FormRecord } from '@angular/forms';

const text = (value = '') => new FormControl(value, { nonNullable: true });

const form = new FormGroup({
  name: text(),
  address: new FormGroup({ street: text(), city: text('Pune') }),
});

console.log(form.controls.address.controls.city.value);   // typed
console.log(form.get('address.city')?.value);             // path as text

const flags = new FormRecord<FormControl<boolean>>({});   // any keys, same type
flags.addControl('newsletter', new FormControl(true, { nonNullable: true }));`,
    },
  ],
  examples: [
    {
      title: 'A group with an address',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="show()">
      <label>Name <input formControlName="name" /></label>
      <fieldset formGroupName="address">
        <legend>Address</legend>
        <label>Street <input formControlName="street" /></label>
        <label>City <input formControlName="city" /></label>
      </fieldset>
      <button type="submit">Show value</button>
    </form>
    <p>Address {{ form.controls.address.valid ? 'complete' : 'incomplete' }}, form {{ form.valid ? 'complete' : 'incomplete' }}</p>
  \`,
})
export class App {
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    address: new FormGroup({
      street: new FormControl('', { nonNullable: true }),
      city: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    }),
  });
  protected show(): void { console.log(JSON.stringify(this.form.getRawValue())); }
}`,
      output: `Name []
Address
Street [] City []
[Show value]
Address incomplete, form incomplete
→ type "Pune" into "City"
Street [] City [Pune]
Address complete, form incomplete
→ type "Asha" into "Name"
Name [Asha]
Address complete, form complete
→ click "Show value"
console: {"name":"Asha","address":{"street":"","city":"Pune"}}`,
      runnable: true,
      steps: [
        '`formGroupName` connects the section with the inner group.',
        'Every group has its own state. This allows a mark "complete" per section.',
        'The value has the same nested structure as the form.',
        '`<fieldset>` and `<legend>` also show the grouping to screen readers.',
      ],
    },
    {
      title: 'An address component for several places',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

export type AddressForm = FormGroup<{ street: FormControl<string>; city: FormControl<string> }>;

export function createAddress(city = ''): AddressForm {
  return new FormGroup({
    street: new FormControl('', { nonNullable: true }),
    city: new FormControl(city, { nonNullable: true, validators: [Validators.required] }),
  });
}

@Component({
  selector: 'app-address',
  imports: [ReactiveFormsModule],
  template: \`
    <fieldset [formGroup]="group()">
      <legend>{{ legend() }}</legend>
      <label>{{ legend() }} street <input formControlName="street" /></label>
      <label>{{ legend() }} city <input formControlName="city" /></label>
    </fieldset>
  \`,
})
export class AddressFields {
  readonly group = input.required<AddressForm>();
  readonly legend = input.required<string>();
}

@Component({
  selector: 'app-root',
  imports: [AddressFields],
  template: \`
    <app-address [group]="form.controls.delivery" legend="Delivery" />
    <app-address [group]="form.controls.billing" legend="Billing" />
    <button type="button" (click)="copy()">Use delivery address</button>
    <p>{{ form.valid ? 'ready' : 'not ready' }}</p>
  \`,
})
export class App {
  protected readonly form = new FormGroup({ delivery: createAddress('Pune'), billing: createAddress() });
  protected copy(): void { this.form.controls.billing.setValue(this.form.controls.delivery.getRawValue()); }
}`,
      output: `Delivery
Delivery street [] Delivery city [Pune]
Billing
Billing street [] Billing city []
[Use delivery address]
not ready
→ type "Station Road 5" into "Delivery street"
Delivery street [Station Road 5] Delivery city [Pune]
→ click "Use delivery address"
Billing street [Station Road 5] Billing city [Pune]
ready`,
      runnable: true,
      steps: [
        'The function creates the group with its rules. The component displays it. Both can be used several times.',
        'The parent has the complete form. The child receives only its part as a typed input.',
        '`setValue` copies the values. The two groups remain independent.',
        'The label contains the name of the section, so both fields "city" can be distinguished by screen readers.',
      ],
    },
    {
      title: 'Controls that are added at run time',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, FormRecord, ReactiveFormsModule, Validators } from '@angular/forms';

interface Account { name: FormControl<string>; vat?: FormControl<string>; }     // vat may be missing

const text = (required = false) => new FormControl('', { nonNullable: true, validators: required ? [Validators.required] : [] });

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form">
      <label>Name <input formControlName="name" /></label>
      @if (form.controls.vat) { <label>VAT <input formControlName="vat" /></label> }
    </form>
    <button type="button" (click)="toggleCompany()">Company</button>
    <fieldset [formGroup]="interests">
      <legend>Interests</legend>
      @for (topic of topics(); track topic) { <label>{{ topic }} <input type="checkbox" [formControlName]="topic" /></label> }
    </fieldset>
    <button type="button" (click)="add('Angular')">Add topic</button>
    <button type="button" (click)="show()">Show</button>
  \`,
})
export class App {
  protected readonly form = new FormGroup<Account>({ name: text(true) });
  protected readonly interests = new FormRecord<FormControl<boolean>>({});
  protected readonly topics = signal<readonly string[]>([]);

  constructor() { this.add('CSS'); }

  protected toggleCompany(): void {
    if (this.form.controls.vat) this.form.removeControl('vat');
    else this.form.addControl('vat', text(true));
  }
  protected add(topic: string): void {
    this.interests.addControl(topic, new FormControl(false, { nonNullable: true }));
    this.topics.set(Object.keys(this.interests.controls));
  }
  protected show(): void {
    const chosen = Object.entries(this.interests.getRawValue()).filter(([, on]) => on).map(([topic]) => topic);
    console.log(JSON.stringify(this.form.getRawValue()), 'interests:', chosen.join(', ') || 'none');
  }
}`,
      output: `Name []
[Company]
Interests
CSS [ ]
[Add topic] [Show]
→ click "Company"
Name [] VAT []
→ type "IN123" into "VAT"
Name [] VAT [IN123]
→ click "Add topic"
CSS [ ] Angular [ ]
→ click "Angular"
CSS [ ] Angular [x]
→ click "Show"
console: {"name":"","vat":"IN123"} interests: Angular`,
      runnable: true,
      steps: [
        'An optional control is marked with `?` in the type. Only then does TypeScript permit `removeControl`.',
        '`FormRecord` fits for a list of keys that is known only at run time, such as topics from the server.',
        'The signal `topics` triggers the rendering of the new checkboxes.',
        'Adding is only one way. Often `disable()` is simpler, since the value is then kept.',
      ],
    },
  ],
  lineByLine: [
    { code: 'formGroupName="address"', note: 'Goes into the inner group.' },
    { code: 'form.controls.address.controls.city', note: 'Typed access to a nested control.' },
    { code: 'new FormRecord<FormControl<boolean>>({})', note: 'Group with variable keys of the same type.' },
    { code: 'form.removeControl(\'vat\')', note: 'Only possible for controls marked as optional.' },
  ],
  realWorld: [
    'Orders contain groups for customer, delivery and payment.',
    'Wizards have one group per step and activate "Next" if it is valid.',
    'Permission settings from the server are displayed with a `FormRecord`.',
  ],
  mistakes: [
    { mistake: '`get("adress.city")` with a typing error.', fix: 'It returns `null`. Prefer `controls`.' },
    { mistake: 'Both `[formGroup]` and `formGroupName` on the same element.', fix: 'One is enough. `formGroupName` needs a surrounding group.' },
    { mistake: 'Creating the group in the template or in a getter.', fix: 'A new group arises each time, and input is lost. Create it once.' },
    { mistake: 'One huge group for a page with 60 fields.', fix: 'Divide it into groups with components.' },
  ],
  bestPractices: [
    'Let the form mirror the data structure.',
    'Write functions that create groups.',
    'Pass groups as typed inputs to child components.',
    'Use `FormRecord` for unknown keys.',
    'Use `fieldset` and `legend` for groups.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a FormGroup?', answer: 'A combination of several controls under names. Its value is an object with the values of the children. It is valid only if all children are valid. With it, the entire form can be checked, reset or sent.' },
    { level: 'beginner', question: 'How do you display a nested group in the template?', answer: 'The outer element has `[formGroup]="form"`. An inner element with `formGroupName="address"` goes to the nested group, and inside it, `formControlName` applies to its controls. Alternatively, a child component receives the inner group and binds it with `[formGroup]`.' },
    { level: 'intermediate', question: 'What is the difference between form.controls.x and form.get("x")?', answer: '`controls.x` is checked by TypeScript and returns the exact type. `get("x")` accepts a path as text, can go several levels deep and may return `null`. With variable paths, for example for errors of the server such as `"address.city"`, `get` is useful, otherwise `controls`.' },
    { level: 'intermediate', question: 'When do you use FormRecord instead of FormGroup?', answer: 'If the keys are not known when writing, but all values have the same type, for example one checkbox per permission from the server. A `FormGroup` has fixed, individually typed keys. With `FormRecord`, `addControl` and `removeControl` are allowed for any key.' },
    { level: 'advanced', question: 'How are validity and value propagated within a tree of groups?', answer: 'After a change, the control first calculates its own value and status and then calls the parent, up to the root. Every level sets its value together, runs its validators and sends events. The parent is `INVALID` if one child is, `PENDING` if one is being checked, and `DISABLED` if all are disabled. With `onlySelf: true` the propagation stops, with `emitEvent: false` no events are sent. For many changes at once, `setValue` or `patchValue` on the group is cheaper than many individual calls.' },
    { level: 'scenario', question: 'In a wizard with four steps, entries from step 1 disappear when the user goes back. What is the reason?', answer: 'Probably every step creates its own group in the component, which is destroyed when changing. The form must live longer than the steps. Create the whole group in the parent component of the wizard or in a service provided there, and pass the respective inner group to the steps. Alternatively, keep all steps in the DOM and only hide them. If a reload should also be survived, save the draft. Check with a test that goes forward and back.' },
    { level: 'production', question: 'The API returns errors such as { "path": "items.2.price", "message": "too high" }. How do you bring them to the fields?', answer: '`form.get(path)` understands exactly such paths, also through arrays. For each error, look for the control and set `setErrors({ server: message })`, and mark it as touched. If no control is found, show the message at the top and log it, since the names then differ. Put this in one common function for all forms. Note that `setErrors` replaces existing errors and that the next change of the value removes it, which is desired. Move the focus to the first faulty field. Display messages as text and not as HTML.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Profile with address', task: 'Build a form with a nested address group and a status per section.', expected: 'Each section shows whether it is complete.' },
    { level: 'intermediate', title: 'Reusable address', task: 'Use one address component for delivery and billing, with the option "same as delivery".', expected: 'With the option set, the billing address is disabled and not required.' },
    { level: 'advanced', title: 'Generic server errors', task: 'Write `applyServerErrors(form, errors)` for any form.', expected: 'Nested paths work, and unknown paths are returned.' },
  ],
  quiz: [
    { question: 'When is a FormGroup valid?', options: ['If one child is valid', 'If all enabled children and its own validators are satisfied', 'If it was sent', 'If it is dirty'], answer: 1, explanation: 'Disabled children are not considered.' },
    { question: 'What fits for checkboxes whose names come from the server?', options: ['FormControl', 'FormGroup with fixed keys', 'FormRecord', 'FormBuilder'], answer: 2, explanation: 'It allows any keys with the same type of control.' },
    { question: 'What does form.get("nothing.there") return?', options: ['null', 'undefined', 'An error', 'An empty control'], answer: 0, explanation: 'Therefore the typed access through `controls` is preferable.' },
  ],
  diagrams: [],
};
