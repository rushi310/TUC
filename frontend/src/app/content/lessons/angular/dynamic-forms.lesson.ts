import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'dynamic-forms',
  title: 'Dynamic Forms',
  level: 'intermediate',
  minutes: 25,
  summary: 'Creating forms from a description: fields as data, controls from metadata, the display by type, and the limits of the approach.',

  definition: [
    'A dynamic form is not written field by field. A description, for example from the server, states which fields there are, and the code creates the controls and the display from it.',
  ],
  why: [
    'Surveys, product configurators and settings change often. New questions should not require a new version of the application.',
    'Many similar forms can share one component.',
  ],
  internals: [
    'The description is data: key, label, type, rules, options. A function creates the control for each entry.',
    'A common type for all fields with a distinguishing property (`type`) lets TypeScript check each case in `@switch`.',
    'Since the keys are known only at run time, `FormRecord` is the right group.',
    'Conditions such as "show only if" must be data as well, not program code. Never execute code from the server with `eval`.',
    'The description from the server is external input. Check it before use.',
    'The server must know the same description and check the answers against it.',
  ],
  syntax: [
    {
      title: 'The description',
      level: 'beginner',
      language: 'typescript',
      code: `interface Base { readonly key: string; readonly label: string; readonly required?: boolean; }
export type FieldConfig =
  | (Base & { readonly type: 'text'; readonly maxLength?: number })
  | (Base & { readonly type: 'number'; readonly min?: number })
  | (Base & { readonly type: 'select'; readonly options: readonly string[] })
  | (Base & { readonly type: 'checkbox' });

export const survey: readonly FieldConfig[] = [
  { type: 'text', key: 'name', label: 'Name', required: true },
  { type: 'select', key: 'level', label: 'Level', options: ['beginner', 'advanced'] },
];`,
    },
  ],
  examples: [
    {
      title: 'From a list to a form',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { FormControl, FormRecord, ReactiveFormsModule, Validators } from '@angular/forms';

interface Field { readonly key: string; readonly label: string; readonly required: boolean; }

const FIELDS: readonly Field[] = [
  { key: 'name', label: 'Name', required: true },
  { key: 'city', label: 'City', required: false },
];

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="send()">
      @for (field of fields; track field.key) {
        <label>{{ field.label }} <input [formControlName]="field.key" /></label><br />
      }
      <button type="submit">Send</button>
    </form>
  \`,
})
export class App {
  protected readonly fields = FIELDS;
  protected readonly form = new FormRecord<FormControl<string>>({});

  constructor() {
    for (const field of FIELDS) {
      this.form.addControl(field.key, new FormControl('', { nonNullable: true, validators: field.required ? [Validators.required] : [] }));
    }
  }
  protected send(): void { console.log(this.form.valid ? JSON.stringify(this.form.value) : 'incomplete'); }
}`,
      output: `Name []
City []
[Send]
→ click "Send"
console: incomplete
→ type "Asha" into "Name"
Name [Asha]
→ click "Send"
console: {"name":"Asha","city":""}`,
      runnable: true,
      steps: [
        'The list describes the fields. A loop creates the controls, and a second loop displays them.',
        'A further question needs only one more entry in the list.',
        'The same list serves for control and display, so both always fit together.',
      ],
    },
    {
      title: 'Display depending on the type',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input } from '@angular/core';
import { FormControl, FormRecord, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';

interface Base { readonly key: string; readonly label: string; readonly required?: boolean; }
type Field =
  | (Base & { readonly type: 'text' })
  | (Base & { readonly type: 'number'; readonly min: number })
  | (Base & { readonly type: 'select'; readonly options: readonly string[] });

type Value = string | number | null;

export function createControl(field: Field): FormControl<Value> {
  const validators: ValidatorFn[] = field.required ? [Validators.required] : [];
  if (field.type === 'number') validators.push(Validators.min(field.min));
  return new FormControl<Value>(field.type === 'number' ? null : '', { validators });
}

@Component({
  selector: 'app-field',
  imports: [ReactiveFormsModule],
  template: \`
    @let f = field();
    <label [attr.for]="f.key">{{ f.label }}</label>
    @switch (f.type) {
      @case ('text') { <input [id]="f.key" [formControl]="control()" /> }
      @case ('number') { <input type="number" [id]="f.key" [min]="f.min" [formControl]="control()" /> }
      @case ('select') {
        <select [id]="f.key" [formControl]="control()">
          <option value="">Please choose</option>
          @for (option of f.options; track option) { <option [value]="option">{{ option }}</option> }
        </select>
      }
      @default never(f);
    }
    @if (control().touched && control().invalid) { <span> Please check</span> }
  \`,
})
export class DynamicField {
  readonly field = input.required<Field>();
  readonly control = input.required<FormControl<Value>>();
}

@Component({
  selector: 'app-root',
  imports: [DynamicField],
  template: \`
    @for (field of fields; track field.key) { <div><app-field [field]="field" [control]="form.controls[field.key]" /></div> }
    <button type="button" (click)="send()">Send</button>
  \`,
})
export class App {
  protected readonly fields: readonly Field[] = [
    { type: 'text', key: 'name', label: 'Name', required: true },
    { type: 'number', key: 'seats', label: 'Seats', min: 1, required: true },
    { type: 'select', key: 'room', label: 'Room', options: ['Small', 'Large'] },
  ];
  protected readonly form = new FormRecord<FormControl<Value>>(Object.fromEntries(this.fields.map((f) => [f.key, createControl(f)])));

  protected send(): void {
    this.form.markAllAsTouched();
    console.log(this.form.valid ? JSON.stringify(this.form.value) : 'invalid');
  }
}`,
      output: `Name []
Seats []
Room [Please choose]
[Send]
→ click "Send"
console: invalid
Name [] Please check
Seats [] Please check
→ type "Asha" into "Name"
Name [Asha]
→ type "4" into "Seats"
Seats [4]
→ choose "Large" in "Room"
Room [Large]
→ click "Send"
console: {"name":"Asha","seats":4,"room":"Large"}`,
      runnable: true,
      steps: [
        '`type` distinguishes the variants. In each `@case`, TypeScript knows the matching properties, such as `options`.',
        '`@default never(f)` reports an error when compiling if a new type was forgotten.',
        'One component is responsible for a field, and `createControl` for its rules.',
        'The connection of label and field through `for` and `id` also applies to generated fields.',
      ],
    },
    {
      title: 'Conditions and a checked description from the server',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';
import { FormField, applyEach, form, hidden, validate } from '@angular/forms/signals';

interface Question { readonly key: string; readonly label: string; readonly required: boolean; readonly showIf?: { readonly key: string; readonly equals: string }; }

/** Checks external data and skips what is not understood. */
export function parseQuestions(data: unknown): readonly Question[] {
  if (!Array.isArray(data)) return [];
  return data.filter((q): q is Question => {
    const ok = typeof q === 'object' && q !== null && /^[a-z]\\w{0,30}$/.test(q.key) && typeof q.label === 'string' && typeof q.required === 'boolean';
    if (!ok) console.log('skipped', JSON.stringify(q));
    return ok;
  });
}

const fromServer: unknown = JSON.parse(\`[
  { "key": "pet", "label": "Do you have a pet?", "required": true },
  { "key": "petName", "label": "Name of the pet", "required": true, "showIf": { "key": "pet", "equals": "yes" } },
  { "key": "__proto__", "label": "Attack", "required": false }
]\`);

interface Answer { readonly key: string; value: string; }

@Component({
  selector: 'app-root',
  imports: [FormField],
  template: \`
    @for (answer of f.answers; track answer; let i = $index) {
      @if (!answer().hidden()) {
        <div><label>{{ questions[i].label }} <input [formField]="answer.value" /></label>
        @for (e of answer.value().errors(); track e.kind) { <span> {{ e.message }}</span> }</div>
      }
    }
    <p>{{ result() }}</p>
  \`,
})
export class App {
  protected readonly questions = parseQuestions(fromServer);
  private readonly byKey = new Map(this.questions.map((q) => [q.key, q]));
  private readonly model = signal({ answers: this.questions.map((q): Answer => ({ key: q.key, value: '' })) });

  protected readonly f = form(this.model, (path) => {
    applyEach(path.answers, (answer) => {
      hidden(answer, ({ valueOf }) => {
        const rule = this.byKey.get(valueOf(answer.key))?.showIf;
        return rule !== undefined && valueOf(path.answers).find((a) => a.key === rule.key)?.value !== rule.equals;
      });
      validate(answer.value, ({ value, valueOf }) =>
        this.byKey.get(valueOf(answer.key))?.required && !value().trim() ? { kind: 'required', message: 'required' } : undefined);
    });
  });

  protected readonly result = computed(() => {
    const visible = this.f().value().answers.filter((_, i) => !this.f.answers[i]().hidden());
    return (this.f().valid() ? 'complete ' : 'incomplete ') + visible.map((a) => a.key + '=' + a.value).join(', ');
  });
}`,
      output: `console: skipped {"key":"__proto__","label":"Attack","required":false}
Do you have a pet? [] required
incomplete pet=
→ type "yes" into "Do you have a pet?"
Do you have a pet? [yes]
Name of the pet [] required
incomplete pet=yes, petName=
→ type "Bruno" into "Name of the pet"
Name of the pet [Bruno]
complete pet=yes, petName=Bruno
→ type "no" into "Do you have a pet?"
Do you have a pet? [no]
complete pet=no`,
      runnable: true,
      steps: [
        'The answers are a list, so no object with unknown keys is needed. This also avoids dangerous keys such as `__proto__`.',
        'The condition is data (`showIf`), and the code interprets it. Nothing from the server is executed.',
        '`hidden` takes the question out of the validation. The result contains only visible answers.',
        'The value of the hidden question stays in the model. If the user changes back to "yes", it is still there.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new FormRecord(Object.fromEntries(...))', note: 'Creates all controls from the description.' },
    { code: '@switch (f.type)', note: 'Chooses the display per field type.' },
    { code: '@default never(f);', note: 'The compiler reports missing cases.' },
    { code: 'hidden(answer, ...)', note: 'Condition from data instead of fixed code.' },
  ],
  realWorld: [
    'Survey tools and patient questionnaires receive their questions from the server.',
    'Insurance companies change questions per product without a new version of the application.',
    'Administration pages for settings are often generated.',
  ],
  mistakes: [
    { mistake: 'Making every form dynamic.', fix: 'For a fixed form with five fields, normal code is shorter and safer.' },
    { mistake: '`eval` or `new Function` for conditions from the server.', fix: 'This allows foreign code. Use limited, checked rules.' },
    { mistake: 'Displaying labels with `innerHTML`.', fix: 'Show them as text.' },
    { mistake: 'A description language that can do more and more.', fix: 'It becomes a programming language without tools. Set limits.' },
  ],
  bestPractices: [
    'Type the description with a union of variants.',
    'Separate creation of controls, display and description.',
    'Check external descriptions with a schema.',
    'Assign a version to descriptions, so that old answers remain readable.',
    'Give every field a stable key that is independent of the label.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a dynamic form?', answer: 'A form that is created at run time from a description, for example a JSON list with key, label, type and rules. The code goes through the list, creates a control for each entry and displays the matching input. New fields need only new data.' },
    { level: 'beginner', question: 'Which class fits for a group whose keys are not known in advance?', answer: '`FormRecord`. It permits adding and removing any keys, with all controls having the same type. A `FormGroup` with fixed types would not allow this.' },
    { level: 'intermediate', question: 'How do you display different input elements depending on the field?', answer: 'With `@switch` on the type of the field in one component, with a case per type. If the description is a discriminated union, TypeScript knows the matching properties in each case, and `@default never(field);` reports forgotten types. For many or extensible types, a table of components with `NgComponentOutlet` is suitable.' },
    { level: 'intermediate', question: 'What advantages and disadvantages do dynamic forms have compared with normal ones?', answer: 'Advantages: changes without deployment, less repetition, uniform appearance. Disadvantages: fewer checks by TypeScript, since the keys are only known at run time. Special wishes for individual fields make the description complicated. Errors are harder to find, and tests must cover many combinations. It is worthwhile for many similar or frequently changing forms.' },
    { level: 'advanced', question: 'How do you design conditions such as "show question 5 if question 2 is yes and the age is over 18" safely?', answer: 'As data with a limited number of operators: `{ all: [{ key, op: "equals", value }, { key, op: "gt", value }] }`. An interpreter evaluates exactly these operators and refuses unknown ones. The description is checked by a schema, with a limit for the nesting depth, and tested for cycles. The same interpreter, best as a shared package, runs on the server, which checks required answers again and discards answers to hidden questions. Program text from the description is never executed. An editor with a preview helps the authors.' },
    { level: 'scenario', question: 'A survey is changed while users are filling it in. What has to be considered?', answer: 'Every description gets a version that does not change after publication. The form saves the version with the answers, and the server checks against exactly this version. A running session remains on its version. If a change is mandatory, the draft is transferred: matching keys are taken over, new required questions are shown, and dropped answers are discarded. Stable keys are important, not positions or labels. Evaluations must be able to combine several versions.' },
    { level: 'production', question: 'An administrator can define forms in your product. Which risks do you see, and how do you limit them?', answer: 'The definition is displayed to other users, so it is untrustworthy input. Labels and hints must be displayed as text, otherwise there is stored XSS. Links are limited to `https`. Regular expressions from the definition can block the browser or server, so use ready-made rules or an engine without backtracking. Keys such as `__proto__` are refused. Limit the number and size of the fields. A form could also be misused to ask for passwords of other services. Therefore log changes, separate customers strictly from each other, and check permissions on the server.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Contact from a list', task: 'Create a form from a description with five text fields.', expected: 'A sixth field is added only in the data.' },
    { level: 'intermediate', title: 'Field types', task: 'Extend it by selection, date and checkbox, with a compile error for forgotten types.', expected: 'Every type has the right input element and the right value type.' },
    { level: 'advanced', title: 'Questionnaire with conditions', task: 'Build a questionnaire with two levels of conditions and checked JSON.', expected: 'Hidden answers are not sent, and faulty entries are skipped with a message.' },
  ],
  quiz: [
    { question: 'Which class fits for unknown keys?', options: ['FormGroup', 'FormRecord', 'FormControl', 'FormBuilder'], answer: 1, explanation: 'It allows any number of keys with the same type of control.' },
    { question: 'What must never be done with a description from the server?', options: ['Displaying it', 'Checking it', 'Executing parts of it as code', 'Saving it'], answer: 2, explanation: 'This would be a way for foreign code.' },
    { question: 'What does @default never(field); achieve?', options: ['A compile error for forgotten types', 'Faster rendering', 'A default field', 'Hiding fields'], answer: 0, explanation: 'TypeScript checks that all variants are handled.' },
  ],
  diagrams: [],
};
