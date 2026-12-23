import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'cross-field-validation',
  title: 'Cross-field Validation',
  level: 'intermediate',
  minutes: 20,
  summary: 'Rules that concern several fields at once: validators on the group, password confirmation, date ranges, and the display at the right field.',

  definition: [
    'With cross-field validation, the result depends on several fields, such as "end after start" or "both passwords are equal".',
    'In Reactive Forms, such a validator belongs to the common group. In Signal Forms, a rule reads other fields with `valueOf`.',
  ],
  why: [
    'A single field cannot decide this: if the start date changes, the end date can become wrong without being touched.',
  ],
  internals: [
    'A validator of the group receives the `FormGroup` and returns an error object for the group.',
    'It runs with each change of any child.',
    'The error is at the group: `form.hasError("range")`, not at the field.',
    'During the group check, the group\'s `value` contains no disabled controls. Read the individual controls or `getRawValue()` if needed.',
    'A validator at one field that reads a neighbour does not run when the neighbour changes. This is the most frequent error.',
    'In Signal Forms, `validate(path.end, ({ valueOf }) => …)` depends automatically on all fields it reads, and the error is at the right field.',
    '`validateTree` can report errors for several fields at the same time.',
  ],
  syntax: [
    {
      title: 'Validator on the group',
      level: 'beginner',
      language: 'typescript',
      code: `import { AbstractControl, FormControl, FormGroup, ValidationErrors } from '@angular/forms';

export function endAfterStart(group: AbstractControl): ValidationErrors | null {
  const { start, end } = group.value as { start: string; end: string };
  return start && end && end < start ? { range: true } : null;
}

export const trip = new FormGroup(
  { start: new FormControl('', { nonNullable: true }), end: new FormControl('', { nonNullable: true }) },
  { validators: [endAfterStart] },
);`,
    },
  ],
  examples: [
    {
      title: 'Repeating the password',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';

export function samePasswords(group: AbstractControl): ValidationErrors | null {
  const first = group.get('password')?.value;
  const second = group.get('repeat')?.value;
  return second && first !== second ? { different: true } : null;      // silent while the second is empty
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form">
      <label>Password <input type="password" formControlName="password" /></label>
      <label>Repeat <input type="password" formControlName="repeat" /></label>
      @if (form.hasError('different')) { <p>The passwords differ</p> }
    </form>
    <p>{{ form.valid ? 'ready' : 'not ready' }}</p>
  \`,
})
export class App {
  protected readonly form = new FormGroup({
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    repeat: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  }, { validators: [samePasswords] });
}`,
      output: `Password [] Repeat []
not ready
→ type "green river" into "Password"
Password [green river] Repeat []
→ type "green" into "Repeat"
Password [green river] Repeat [green]
The passwords differ
→ type "green river" into "Repeat"
Password [green river] Repeat [green river]
ready
→ type "blue river" into "Password"
Password [blue river] Repeat [green river]
The passwords differ
not ready`,
      runnable: true,
      steps: [
        'The validator belongs to the group and sees both fields.',
        'The last step is the important one: changing the first field makes the form invalid again.',
        'If the second field is empty, the validator is silent. `required` is responsible for this.',
        'A button "show password" is often better for users than the repetition.',
      ],
    },
    {
      title: 'Showing the error at the right field',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { FormField, form, required, validate } from '@angular/forms/signals';

interface Trip { start: string; end: string; }

@Component({
  selector: 'app-root',
  imports: [FormField],
  template: \`
    <label>Start <input type="date" [formField]="f.start" /></label>
    <label>End <input type="date" [formField]="f.end" [attr.aria-describedby]="f.end().invalid() ? 'end-error' : null" /></label>
    <p id="end-error">{{ f.end().errors()[0]?.message }}</p>
  \`,
})
export class App {
  protected readonly f = form(signal<Trip>({ start: '2026-05-10', end: '2026-05-12' }), (path) => {
    required(path.start, { message: 'Start is missing' });
    required(path.end, { message: 'End is missing' });
    validate(path.end, ({ value, valueOf }) => {
      const start = valueOf(path.start);                       // makes the rule depend on the start
      return start && value() && value() < start ? { kind: 'range', message: 'The end is before the start' } : undefined;
    });
  });
}`,
      output: `Start [2026-05-10] End [2026-05-12]
→ type "2026-05-20" into "Start"
Start [2026-05-20] End [2026-05-12]
The end is before the start
→ type "2026-05-21" into "End"
Start [2026-05-20] End [2026-05-21]`,
      runnable: true,
      steps: [
        'The rule belongs to the field `end` and reads `start`. If the start changes, it is evaluated again.',
        'The error is therefore directly at the field at which it is displayed.',
        'Dates in the form `YYYY-MM-DD` can be compared as text.',
        'In Reactive Forms, the same would need a validator on the group and a separate display.',
      ],
    },
    {
      title: 'One rule, errors at several fields',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { FormField, applyEach, form, validateTree } from '@angular/forms/signals';

interface Share { person: string; percent: number; }

@Component({
  selector: 'app-root',
  imports: [FormField],
  template: \`
    @for (share of f.shares; track share; let i = $index) {
      <div><label>{{ share.person().value() }} <input type="number" [formField]="share.percent" /></label>
      <span> {{ share.percent().errors()[0]?.message }}</span></div>
    }
    <p>{{ f.shares().errors()[0]?.message ?? 'The sum is right' }}</p>
  \`,
})
export class App {
  protected readonly f = form(
    signal<{ shares: Share[] }>({ shares: [{ person: 'Asha', percent: 60 }, { person: 'Ravi', percent: 40 }, { person: 'Noor', percent: 0 }] }),
    (path) => {
      validateTree(path.shares, ({ value, fieldTree }) => {
        const shares = value();
        const sum = shares.reduce((total, share) => total + share.percent, 0);
        const errors: { kind: string; message: string; fieldTree?: (typeof fieldTree)[number]['percent'] }[] = [];
        if (sum !== 100) errors.push({ kind: 'sum', message: 'The sum is ' + sum + ' instead of 100' });
        shares.forEach((share, i) => {
          if (share.percent < 0) errors.push({ kind: 'negative', message: 'must not be negative', fieldTree: fieldTree[i].percent });
        });
        return errors;
      });
    },
  );
}`,
      output: `Asha [60]
Ravi [40]
Noor [0]
The sum is right
→ type "70" into "Asha"
Asha [70]
The sum is 110 instead of 100
→ type "-10" into "Noor"
Noor [-10] must not be negative
The sum is right
→ type "30" into "Ravi"
Ravi [30]
The sum is 90 instead of 100`,
      runnable: true,
      steps: [
        '`validateTree` sees the whole list and can assign each error to a place with `fieldTree`.',
        'Errors without `fieldTree` belong to the list itself, such as the sum.',
        'For money, calculate in whole cents and not with decimal fractions, since `0.1 + 0.2` is not exactly `0.3`.',
        'The rule of the sum cannot name a "guilty" field, so the message is below the list.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new FormGroup({...}, { validators: [samePasswords] })', note: 'Validator for the whole group.' },
    { code: 'form.hasError(\'different\')', note: 'The error is at the group.' },
    { code: 'valueOf(path.start)', note: 'Reads another field and creates the dependency.' },
    { code: 'fieldTree: fieldTree[i].percent', note: 'Assigns the error to a specific field.' },
  ],
  realWorld: [
    'Bookings check arrival and departure, and the number of persons against the size of the room.',
    'Payment forms check the card number against the chosen card type.',
    'Distributions of budget or inheritance must add up to 100 percent.',
  ],
  mistakes: [
    { mistake: 'The validator is at one field and reads the other through `control.parent`.', fix: 'It does not run when the other changes. Put it on the group.' },
    { mistake: 'Setting errors on the child from the group validator with `setErrors`.', fix: 'It overwrites other errors. Display the group error at the field instead.' },
    { mistake: 'Reporting an error as soon as one of the fields is still empty.', fix: 'Wait until both are filled.' },
    { mistake: 'Comparing dates as text in the format 12.05.2026.', fix: 'Use the ISO format or real dates.' },
  ],
  bestPractices: [
    'Put the rule at the smallest common group.',
    'Show the message at the field that the user should correct.',
    'Connect message and field with `aria-describedby`.',
    'Name clearly what is wrong and how it can be corrected.',
    'Check the same rule on the server.',
  ],
  interview: [
    { level: 'beginner', question: 'What is cross-field validation?', answer: 'A check whose result depends on several fields. Examples are equal passwords, an end date after the start date, or a minimum amount depending on the country. In Reactive Forms, the validator is placed on the group that contains the fields.' },
    { level: 'beginner', question: 'Where is the error if a group validator fails?', answer: 'At the group, so `form.errors` or `form.hasError("name")`. The individual controls remain valid. The template must therefore ask the group and can display the message at the suitable field.' },
    { level: 'intermediate', question: 'Why is a validator at the field "repeat" that reads the field "password" not sufficient?', answer: 'Validators run only when their own control changes. If the user first fills in both equally and then changes the password, the check at "repeat" does not run again, and the form stays valid by mistake. Put the validator on the group or call `updateValueAndValidity()` for the other field.' },
    { level: 'intermediate', question: 'How do Signal Forms simplify such rules?', answer: 'A rule belongs to the field where the error should appear and reads other fields with `valueOf(path.other)`. Since these are signals, the rule is evaluated again as soon as one of them changes. No validator on the group and no manual update are needed. With `validateTree`, one rule can return errors for several fields.' },
    { level: 'advanced', question: 'How do you validate dependencies over several levels, such as the total of all items against a credit limit of the customer?', answer: 'In Reactive Forms, the validator belongs to the lowest common group, here the whole form, since it needs the customer and the items. It must be cheap, because it runs with each change. The limit comes from the server and can change, so it may be passed as a function or signal, and `updateValueAndValidity()` follows a change. In Signal Forms, a rule on the path of the items reads the customer with `valueOf` and, if necessary, a signal from a service. The final decision is made by the server in a transaction, since other orders can use up the limit at the same time.' },
    { level: 'scenario', question: 'Users complain that the message "end before start" appears as soon as they choose the start date, although they have not yet come to the end. What do you change?', answer: 'The rule itself is right, but the time of display is wrong. Show the message only if both fields have been filled in and the end field was touched, or after an attempt to send. Better still, help: if the new start is after the end, move the end along while keeping the duration, or limit the calendar of the end field with `min`. Then the error hardly occurs. Announce automatic changes, so that users of screen readers notice them.' },
    { level: 'production', question: 'In production there are bookings whose end is before the start, although the form checks this. How can that be?', answer: 'The check in the browser can be bypassed or be incomplete: calls of the API by other clients, an old version of the application, disabled fields that are missing in `value`, or time zones that shift the date when converting. Look at the affected records: source, version, time of day. Then add the check on the server and, as a last protection, a constraint in the database such as `CHECK (end_date >= start_date)`. Transfer pure dates as `YYYY-MM-DD` and not as a point in time. Correct the existing records with the department.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Two passwords', task: 'Build password and repetition with a rule on the group.', expected: 'A later change of the first field is noticed.' },
    { level: 'intermediate', title: 'Opening hours', task: 'Check opening and closing time per day, with the possibility "closed".', expected: 'On closed days, the times are not checked.' },
    { level: 'advanced', title: 'Budget', task: 'Distribute an amount over any number of departments with the exact sum.', expected: 'The remaining amount is displayed, and decimal errors do not occur.' },
  ],
  quiz: [
    { question: 'Where does a validator for two fields belong in a Reactive Form?', options: ['On the first field', 'On the second field', 'On the common group', 'In the template'], answer: 2, explanation: 'Only the group is checked when either of them changes.' },
    { question: 'How does a rule in Signal Forms read another field?', options: ['document.querySelector', 'control.parent', 'get("name")', 'valueOf(path.name)'], answer: 3, explanation: 'This also creates the dependency, so the rule runs again.' },
    { question: 'What should the rule do while one of the two fields is empty?', options: ['Report nothing', 'Report an error', 'Fill the field', 'Disable the form'], answer: 0, explanation: 'The rule `required` is responsible for empty fields.' },
  ],
  diagrams: [],
};
