import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'formarray',
  title: 'FormArray',
  level: 'intermediate',
  minutes: 20,
  summary: 'Lists of any length in a form: adding, removing and moving entries, checking the list, and stable tracking in the template.',

  definition: [
    'A `FormArray` manages an ordered list of controls of the same kind. Its value is an array.',
    'The entries are controls or groups, such as the items of an invoice.',
  ],
  why: [
    'The user decides how many phone numbers or items there are. A fixed group cannot represent this.',
  ],
  internals: [
    '`push`, `insert`, `removeAt`, `clear` and `at` change or read the list. Since Angular 20, `push` and `removeAt` also accept many entries or options such as `{ emitEvent: false }`.',
    'In the template, `formArrayName` connects the list and the index as `[formControlName]` or `[formGroupName]` the entry.',
    'Validators of the array see the whole list, for example for a minimum number or duplicates.',
    'In `@for`, track the control object itself (`track item`). With `$index`, the wrong element would be reused after deleting in the middle.',
    '`setValue` requires exactly the same length. Adjust the number first if loaded data has a different length.',
    '`array.controls` is an ordinary array and no signal. The view is updated because events of the template or signals trigger it.',
  ],
  syntax: [
    {
      title: 'Creating and changing',
      level: 'beginner',
      language: 'typescript',
      code: `import { FormArray, FormControl } from '@angular/forms';

const phones = new FormArray([new FormControl('', { nonNullable: true })]);
phones.push(new FormControl('020 123', { nonNullable: true }));
phones.insert(0, new FormControl('first', { nonNullable: true }));
phones.removeAt(1);
console.log(phones.length, phones.value, phones.at(0).value);`,
    },
  ],
  examples: [
    {
      title: 'Phone numbers',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

const phone = () => new FormControl('', { nonNullable: true });

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form">
      <fieldset formArrayName="phones">
        <legend>Phone numbers</legend>
        @for (control of phones.controls; track control; let i = $index) {
          <div>
            <label>Phone {{ i + 1 }} <input [formControlName]="i" /></label>
            <button type="button" (click)="phones.removeAt(i)">Remove phone {{ i + 1 }}</button>
          </div>
        }
      </fieldset>
      <button type="button" (click)="add()">Add phone</button>
    </form>
    <p>{{ phones.value.join(', ') }}</p>
  \`,
})
export class App {
  protected readonly phones = new FormArray([phone()]);
  protected readonly form = new FormGroup({ phones: this.phones });
  protected add(): void { this.phones.push(phone()); }
}`,
      output: `Phone numbers
Phone 1 [] [Remove phone 1]
[Add phone]
→ type "111" into "Phone 1"
Phone 1 [111] [Remove phone 1]
111
→ click "Add phone"
Phone 2 [] [Remove phone 2]
111,
→ type "222" into "Phone 2"
Phone 2 [222] [Remove phone 2]
111, 222
→ click "Remove phone 1"
Phone 1 [222] [Remove phone 1]
222`,
      runnable: true,
      steps: [
        'The entries have no name, only a position. Therefore `[formControlName]="i"` with square brackets.',
        '`track control` connects each row with its control. After removing the first row, the second stays with its text and focus.',
        'Each button has an accessible name that says which entry it removes.',
      ],
    },
    {
      title: 'Invoice items with a total',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { map, startWith } from 'rxjs';

type ItemForm = FormGroup<{ text: FormControl<string>; price: FormControl<number> }>;

const createItem = (text = '', price = 0): ItemForm => new FormGroup({
  text: new FormControl(text, { nonNullable: true, validators: [Validators.required] }),
  price: new FormControl(price, { nonNullable: true, validators: [Validators.min(0)] }),
});

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form">
      <ul formArrayName="items">
        @for (item of items.controls; track item; let i = $index) {
          <li [formGroupName]="i">
            <label>Text {{ i + 1 }} <input formControlName="text" /></label>
            <label>Price {{ i + 1 }} <input type="number" formControlName="price" /></label>
          </li>
        }
      </ul>
    </form>
    <button type="button" (click)="items.push(createItem())">New item</button>
    <p>Total {{ total() }}, {{ form.valid ? 'valid' : 'invalid' }}</p>
  \`,
})
export class App {
  protected readonly createItem = createItem;
  protected readonly items = new FormArray<ItemForm>([createItem('Desk', 200)], { validators: [Validators.minLength(1)] });
  protected readonly form = new FormGroup({ items: this.items });

  private readonly value = toSignal(this.items.valueChanges.pipe(startWith(null), map(() => this.items.getRawValue())), { requireSync: true });
  protected readonly total = computed(() => this.value().reduce((sum, item) => sum + item.price, 0));
}`,
      output: `Text 1 [Desk] Price 1 [200]
[New item]
Total 200, valid
→ click "New item"
Text 2 [] Price 2 [0]
Total 200, invalid
→ type "Lamp" into "Text 2"
Text 2 [Lamp] Price 2 [0]
Total 200, valid
→ type "50" into "Price 2"
Text 2 [Lamp] Price 2 [50]
Total 250, valid`,
      runnable: true,
      steps: [
        'Every entry is a group. `[formGroupName]="i"` selects it.',
        'A new empty item makes the whole form invalid, since its text is required.',
        'The total is derived from the values and needs no field of its own.',
        '`Validators.minLength(1)` on the array requires at least one item.',
      ],
    },
    {
      title: 'Checking for duplicates, moving and loading',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { AbstractControl, FormArray, FormControl, ReactiveFormsModule, ValidationErrors } from '@angular/forms';

const tag = (value = '') => new FormControl(value, { nonNullable: true });

/** Reports the first value that occurs twice, independent of upper and lower case. */
export function uniqueValues(control: AbstractControl): ValidationErrors | null {
  const seen = new Set<string>();
  for (const entry of (control as FormArray<FormControl<string>>).getRawValue()) {
    const key = entry.trim().toLowerCase();
    if (key && seen.has(key)) return { duplicate: entry };
    seen.add(key);
  }
  return null;
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <ol>
      @for (control of tags.controls; track control; let i = $index, first = $first) {
        <li><label>Tag {{ i + 1 }} <input [formControl]="control" /></label>
          <button type="button" [disabled]="first" (click)="moveUp(i)">Up {{ i + 1 }}</button></li>
      }
    </ol>
    <button type="button" (click)="load(['rxjs', 'signals'])">Load</button>
    <p>{{ tags.hasError('duplicate') ? tags.getError('duplicate') + ' occurs twice' : tags.value.join(' ') }}</p>
  \`,
})
export class App {
  protected readonly tags = new FormArray([tag('css'), tag('html'), tag('js')], { validators: [uniqueValues] });

  protected moveUp(index: number): void {
    const control = this.tags.at(index);
    this.tags.removeAt(index, { emitEvent: false });       // one event is enough
    this.tags.insert(index - 1, control);
  }
  /** Adjusts the length, since setValue expects exactly the same number. */
  protected load(values: readonly string[]): void {
    this.tags.clear({ emitEvent: false });
    for (const value of values) this.tags.push(tag(value), { emitEvent: false });
    this.tags.updateValueAndValidity();
  }
}`,
      output: `Tag 1 [css] [Up 1] (disabled)
Tag 2 [html] [Up 2]
Tag 3 [js] [Up 3]
[Load]
css html js
→ click "Up 3"
Tag 2 [js] [Up 2]
Tag 3 [html] [Up 3]
css js html
→ type "CSS" into "Tag 3"
Tag 3 [CSS] [Up 3]
CSS occurs twice
→ click "Load"
Tag 1 [rxjs] [Up 1] (disabled)
Tag 2 [signals] [Up 2]
rxjs signals`,
      runnable: true,
      steps: [
        'The validator belongs to the array because only the array knows all entries.',
        'When moving, the same control object is inserted at the new position, so its text and state stay.',
        '`emitEvent: false` prevents several events during one operation. At the end, one update follows.',
        'Moving with buttons also works with the keyboard. Drag and drop may only be an addition.',
      ],
    },
  ],
  lineByLine: [
    { code: 'formArrayName="phones"', note: 'Connects the list.' },
    { code: '[formControlName]="i"', note: 'The entry at position i.' },
    { code: 'track control', note: 'Stable assignment of row and control.' },
    { code: 'new FormArray([...], { validators: [uniqueValues] })', note: 'A rule for the whole list.' },
  ],
  realWorld: [
    'Invoices, orders and surveys contain lists with items that can be added.',
    'Contact data with several addresses and phone numbers.',
    'Editors for navigation menus use nested arrays.',
  ],
  mistakes: [
    { mistake: '`track $index`.', fix: 'After removing, text and focus are in the wrong row. Track the control.' },
    { mistake: '`formControlName="i"` without brackets.', fix: 'It then looks for a control named "i". Write `[formControlName]="i"`.' },
    { mistake: '`setValue` with a list of a different length.', fix: 'It throws an error. First adjust the number of controls.' },
    { mistake: 'Replacing the array with a new one.', fix: 'Subscriptions refer to the old one. Change the existing one or use `setControl` on the group.' },
  ],
  bestPractices: [
    'Write a function that creates an entry.',
    'Set a maximum number, also on the server.',
    'After adding, put the focus in the new field, and after removing, on a sensible neighbour.',
    'Give buttons unique names.',
    'Use separate components for rows with many fields.',
  ],
  interview: [
    { level: 'beginner', question: 'What do you use a FormArray for?', answer: 'For lists whose length changes at run time, such as phone numbers or invoice items. The entries have no names but positions, and the value is an array. Every entry can be a single control or a group.' },
    { level: 'beginner', question: 'How do you add an entry and remove one?', answer: '`array.push(new FormControl(""))` appends one at the end, `insert(index, control)` adds it at a position, and `removeAt(index)` removes it. Afterwards the array recalculates value and validity and sends events.' },
    { level: 'intermediate', question: 'Why should you not track the index in @for with a FormArray?', answer: 'With `track $index`, the DOM element belongs to the position. If the first entry is removed, Angular reuses its element for the second one and removes the last. Focus, cursor, animations and states of child components are then in the wrong row. With `track control`, each row stays connected to its control.' },
    { level: 'intermediate', question: 'How do you load a list from the server into a FormArray?', answer: '`setValue` and `patchValue` do not create new entries. So empty the array with `clear()`, create one control or group per entry and add it. With `{ emitEvent: false }` and a final `updateValueAndValidity()`, only one event arises. Alternatively, build a new array and set it with `form.setControl("items", array)`.' },
    { level: 'advanced', question: 'Where do you put a validator that compares several rows, and how do you mark the affected row?', answer: 'On the array, since only it sees all rows. The error is then at the array. In order to mark the row, the error can contain the indices of the affected entries, such as `{ duplicate: [0, 3] }`, and the template compares the index. Setting errors on the children from within the validator with `setErrors` is problematic: it overwrites their own errors and may trigger endless updates. With Signal Forms, `validateTree` offers a clean solution, since errors can be assigned to individual fields.' },
    { level: 'scenario', question: 'A form with 500 invoice items is very slow when typing. What do you do?', answer: 'First measure where the time is lost. Every key press recalculates the array, all its validators and the total, and renders the rows. Measures: `updateOn: "blur"` for the rows, so that the list is only recalculated when leaving the field. A component per row, so that only the changed one is checked. Cheap validators for the list. Show only the visible rows with virtual scrolling, or edit one row at a time in a dialog, with the rest as text. Often the real question is whether anyone has to edit 500 rows at once, or whether a CSV import would be better.' },
    { level: 'production', question: 'Two people edit the same list of items. The second one overwrites the changes of the first. How do you prevent this?', answer: 'Positions are not a safe identification. Every entry needs an id that is kept in the form, and new ones get a temporary id. Send the version of the document, for example as an `If-Match` header. If it has changed, the server answers 409 or 412, and the application shows the difference instead of overwriting. Better than sending the complete list is sending only the changes: added, changed and deleted ids. The server must check whether the ids belong to this document. A test simulates two sessions.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Hobbies', task: 'Build a list of text fields that can be extended and shortened, with at least one and at most five entries.', expected: 'The buttons are disabled at the limits, and the focus goes to the new field.' },
    { level: 'intermediate', title: 'Recipe', task: 'Build ingredients with amount, unit and name, including loading an existing recipe.', expected: 'Recipes with any number of ingredients load correctly.' },
    { level: 'advanced', title: 'Sortable list', task: 'Allow moving with buttons and the keyboard, and announce the new position to screen readers.', expected: 'After moving, the focus stays on the moved entry.' },
  ],
  quiz: [
    { question: 'What does @for track with a FormArray?', options: ['$index', 'The value', 'The control object', 'Nothing'], answer: 2, explanation: 'It stays the same even if the position changes.' },
    { question: 'What does removeAt(0) do?', options: ['It removes the first entry', 'It removes all', 'It sets the value to null', 'It disables the entry'], answer: 0, explanation: 'The following entries move up by one.' },
    { question: 'What happens with setValue if the length differs?', options: ['Entries are added', 'The rest is ignored', 'An error is thrown', 'Nothing'], answer: 2, explanation: 'The structure must be adjusted first.' },
  ],
  diagrams: [],
};
