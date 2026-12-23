import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'signal-forms',
  title: 'Signal Forms',
  level: 'intermediate',
  minutes: 35,
  summary: 'Forms whose data is a signal: the form function, rules in a schema, type-safe access to fields, and submission with server errors.',

  definition: [
    'Signal Forms are the newest form interface of Angular, from `@angular/forms/signals`. They have been stable since Angular 22.',
    'The data is an ordinary signal, the model. `form(model, schema)` creates a tree of fields from it. `[formField]` connects a field with an input element.',
  ],
  why: [
    'With Reactive Forms, the data is in the controls and is often copied to a signal as well. With Signal Forms there is only one place for the data.',
    'All rules, such as required fields, hiding and disabling, are together in one schema and are checked by TypeScript.',
  ],
  internals: [
    'The model belongs to you. Writing to the model changes the form, and typing into the form changes the model.',
    '`f.address.city` is the field, and `f.address.city()` is its state with signals such as `value`, `errors`, `valid`, `touched` and `dirty`.',
    'The schema runs once when the form is created. It connects paths with rules. The functions in it are evaluated again whenever signals that they read change.',
    'Fields must exist in the model from the beginning. Use `""`, `null` or `[]` as start values and not `undefined`.',
    '`[formField]` also sets attributes such as `required`, `min`, `maxlength`, `disabled` and `readonly` on the element.',
    '`submit()` marks all fields as touched, stops if the form is invalid, and otherwise runs the action. Errors returned by the action are assigned to the fields.',
    '`[formRoot]` on the `<form>` element sets `novalidate`, prevents the page from reloading, and calls the `submission` action of the form.',
  ],
  syntax: [
    {
      title: 'Model, schema and template',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, signal } from '@angular/core';
import { FormField, FormRoot, email, form, required } from '@angular/forms/signals';

@Component({
  selector: 'app-contact',
  imports: [FormField, FormRoot],
  template: \`
    <form [formRoot]="f">
      <label>E-mail <input type="email" [formField]="f.email" /></label>
      @if (f.email().touched() && f.email().invalid()) { <p>{{ f.email().errors()[0].message }}</p> }
      <button type="submit">Send</button>
    </form>\`,
})
export class Contact {
  private readonly model = signal({ email: '', text: '' });
  protected readonly f = form(this.model, (path) => {
    required(path.email, { message: 'Please enter an e-mail address' });
    email(path.email, { message: 'This is not an e-mail address' });
  }, { submission: { action: async (field) => console.log('send', field().value()) } });
}`,
    },
  ],
  examples: [
    {
      title: 'One source of data',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { FormField, form, minLength, required } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField],
  template: \`
    <label>Name <input [formField]="f.name" /></label>
    <p>Hello {{ model().name || 'stranger' }}</p>
    @for (error of f.name().errors(); track error.kind) { <p>{{ error.message }}</p> }
    <button type="button" (click)="fill()">Fill in</button>
  \`,
})
export class App {
  protected readonly model = signal({ name: '' });
  protected readonly f = form(this.model, (path) => {
    required(path.name, { message: 'A name is required' });
    minLength(path.name, 3, { message: 'At least 3 characters' });
  });
  protected fill(): void { this.model.set({ name: 'Ravi' }); }
}`,
      output: `Name []
Hello stranger
A name is required
[Fill in]
→ type "Al" into "Name"
Name [Al]
Hello Al
At least 3 characters
→ click "Fill in"
Name [Ravi]
Hello Ravi`,
      runnable: true,
      steps: [
        'The input writes to the model, and the paragraph reads the same signal. Nothing has to be synchronised.',
        'The rules report errors with a `kind`, for example `"required"`, and a message.',
        '`fill()` changes only the model. The field and the errors follow.',
        '`minLength` does not complain about an empty value. Only `required` is responsible for this.',
      ],
    },
    {
      title: 'Conditional rules in the schema',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { FormField, disabled, form, hidden, pattern, required, validate } from '@angular/forms/signals';

interface Order { customer: 'private' | 'company'; vatId: string; quantity: number; code: string; }

@Component({
  selector: 'app-root',
  imports: [FormField],
  template: \`
    <label>Customer
      <select [formField]="f.customer"><option value="private">Private</option><option value="company">Company</option></select>
    </label>
    @if (!f.vatId().hidden()) { <label>VAT number <input [formField]="f.vatId" /></label> }
    <label>Quantity <input type="number" [formField]="f.quantity" /></label>
    <label>Discount code <input [formField]="f.code" /></label>
    <p>{{ f.code().disabledReasons()[0]?.message }}</p>
    <p>valid: {{ f().valid() }}</p>
    <ul>@for (error of f().errorSummary(); track $index) { <li>{{ error.message }}</li> }</ul>
  \`,
})
export class App {
  private readonly model = signal<Order>({ customer: 'private', vatId: '', quantity: 1, code: '' });
  protected readonly f = form(this.model, (path) => {
    hidden(path.vatId, ({ valueOf }) => valueOf(path.customer) !== 'company');
    required(path.vatId, { message: 'VAT number is missing' });
    pattern(path.vatId, /^[A-Z]{2}\\d{6,}$/, { message: 'VAT number: two letters and digits' });
    validate(path.quantity, ({ value }) =>
      Number.isInteger(value()) && value() > 0 ? undefined : { kind: 'quantity', message: 'Quantity must be a positive whole number' });
    disabled(path.code, ({ valueOf }) => valueOf(path.quantity) < 10 ? 'Codes apply from 10 pieces' : false);
  });
}`,
      output: `Customer [Private] Quantity [1] Discount code []
Codes apply from 10 pieces
valid: true
→ choose "Company" in "Customer"
Customer [Company] VAT number [] Quantity [1] Discount code []
valid: false
VAT number is missing
→ type "DE123456" into "VAT number"
Customer [Company] VAT number [DE123456] Quantity [1] Discount code []
valid: true
→ type "12" into "Quantity"
Customer [Company] VAT number [DE123456] Quantity [12] Discount code []`,
      runnable: true,
      steps: [
        '`valueOf(path.customer)` reads another field. The rule is evaluated again as soon as this field changes.',
        'A hidden field does not take part in validation. The template decides with `hidden()` whether it is displayed.',
        '`disabled` may return a text that explains the reason to the user.',
        '`errorSummary()` collects the errors of the form and all fields.',
      ],
    },
    {
      title: 'Submitting and errors from the server',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, inject, signal } from '@angular/core';
import { FormField, FormRoot, email, form, minLength, required, schema } from '@angular/forms/signals';

interface Account { email: string; password: string; }

@Service()
export class AccountApi {
  async register(account: Account): Promise<'ok' | 'email-taken'> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return account.email === 'asha@example.com' ? 'email-taken' : 'ok';
  }
}

/** A schema outside the component can be tested and reused. */
export const accountSchema = schema<Account>((path) => {
  required(path.email, { message: 'E-mail is required' });
  email(path.email, { message: 'E-mail is not valid' });
  minLength(path.password, 12, { message: 'At least 12 characters' });
  required(path.password, { message: 'Password is required' });
});

@Component({
  selector: 'app-root',
  imports: [FormField, FormRoot],
  template: \`
    <form [formRoot]="f">
      <label>E-mail <input type="email" [formField]="f.email" /></label>
      @if (f.email().touched()) { @for (e of f.email().errors(); track $index) { <p>{{ e.message }}</p> } }
      <label>Password <input type="password" [formField]="f.password" /></label>
      @if (f.password().touched()) { @for (e of f.password().errors(); track $index) { <p>{{ e.message }}</p> } }
      <button type="submit" [disabled]="f().submitting()">Create account</button>
    </form>
    <p role="status">{{ message() }}</p>
  \`,
})
export class App {
  private readonly api = inject(AccountApi);
  protected readonly message = signal('');
  private readonly model = signal<Account>({ email: '', password: '' });
  protected readonly f = form(this.model, accountSchema, {
    submission: {
      action: async (field) => {
        const result = await this.api.register(field().value());
        if (result === 'email-taken') return { kind: 'server', message: 'This e-mail is already used', fieldTree: field.email };
        this.message.set('Account created');
        return undefined;
      },
      onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
    },
  });
}`,
      output: `E-mail [] Password [] [Create account]
→ click "Create account"
E-mail []
E-mail is required
Password []
Password is required
[Create account]
→ type "asha@example.com" into "E-mail"
E-mail [asha@example.com] Password []
→ type "correct horse battery" into "Password"
E-mail [asha@example.com] Password [correct horse battery] [Create account]
→ click "Create account"
E-mail [asha@example.com] Password [correct horse battery] [Create account] (disabled)
→ wait 200 ms
E-mail [asha@example.com]
This e-mail is already used
Password [correct horse battery] [Create account]
→ type "ravi@example.com" into "E-mail"
E-mail [ravi@example.com] Password [correct horse battery] [Create account]
→ click "Create account"
E-mail [ravi@example.com] Password [correct horse battery] [Create account] (disabled)
→ wait 200 ms
E-mail [ravi@example.com] Password [correct horse battery] [Create account]
Account created`,
      runnable: true,
      steps: [
        'The first click marks all fields as touched, so the errors become visible. The action does not run.',
        '`onInvalid` puts the focus into the first faulty field. This helps users of keyboards and screen readers.',
        'During the request, `submitting()` is `true`. A second call of `submit` would be refused.',
        'The error of the server is assigned to the e-mail field through `fieldTree`. It disappears when the value is changed.',
        'A real application sends the password only over HTTPS and never writes it to a log.',
      ],
    },
  ],
  lineByLine: [
    { code: 'form(this.model, accountSchema)', note: 'Creates the fields for the model together with the rules.' },
    { code: '[formField]="f.email"', note: 'Connects the field with the input element in both directions.' },
    { code: 'f.email().errors()', note: 'First the field, then its state, then the signal with the errors.' },
    { code: 'valueOf(path.customer)', note: 'Reads another field within a rule.' },
    { code: 'submission: { action }', note: 'What happens when a valid form is submitted.' },
  ],
  realWorld: [
    'New Angular 22 applications use them for registration, profiles and settings.',
    'Complex forms with many conditions profit because the rules are together in one schema.',
    'A step-by-step change from Reactive Forms is possible with `compatForm` from `@angular/forms/signals/compat`.',
  ],
  mistakes: [
    { mistake: '`undefined` as a start value for a field.', fix: 'The field does not exist then. Use `""`, `null` or `[]`.' },
    { mistake: '`f.email.value()` without the brackets after the field.', fix: 'First call the field: `f.email().value()`.' },
    { mistake: 'Combining `[formField]` with `[value]`, `[disabled]` or `[(ngModel)]`.', fix: 'State this in the model and in the schema.' },
    { mistake: 'Copying the model into a second signal.', fix: 'Derive values with `computed` from the model.' },
  ],
  bestPractices: [
    'Keep one schema per data type in its own file and test it.',
    'Set all messages in the schema.',
    'Show errors after the field has been touched or the form has been submitted.',
    'Use a separate form model if it differs from the API model, and convert when loading and sending.',
    'Check everything again on the server.',
  ],
  interview: [
    { level: 'beginner', question: 'What are Signal Forms?', answer: 'An interface for forms in Angular, in which the data is a writable signal. The function `form()` creates a tree of fields with the same structure. Every field offers its value, errors and state as signals. `[formField]` connects a field with an input. They have been stable since Angular 22.' },
    { level: 'beginner', question: 'Where do you write the validation rules of a Signal Form?', answer: 'In the schema, the second argument of `form()`. There, functions such as `required`, `email`, `minLength` and `validate` are applied to paths. Conditions for hiding, disabling and write protection are also there. The template contains only the display.' },
    { level: 'intermediate', question: 'What is the difference between f.email and f.email()?', answer: '`f.email` is the field tree: with it you go deeper to child fields or pass the field to `[formField]`. `f.email()` returns the state of the field, with signals such as `value()`, `errors()`, `touched()` and methods such as `reset()`. The separation prevents names in your data from colliding with names such as `value`.' },
    { level: 'intermediate', question: 'How do server errors get to the right field?', answer: 'The `action` of the submission returns an error object, or a list of them, with `kind`, `message` and `fieldTree`. `fieldTree` states the concerned field; without it, the error belongs to the submitted form. Angular adds it to `errors()` of this field and removes it when the value changes.' },
    { level: 'advanced', question: 'How do Signal Forms differ from Reactive Forms in their structure?', answer: 'In Reactive Forms, the control tree owns the data, and changes are reported with Observables such as `valueChanges`. Rules are attached to the controls, and conditions need imperative code with `setValidators` and `updateValueAndValidity`. In Signal Forms, a signal of your own contains the data and the tree is only a view of it. Rules are declarative functions that react to the signals that they read. The types follow from the model, without `get("name")` with strings. Reactive Forms remain supported, and both can be combined with `compatForm`.' },
    { level: 'scenario', question: 'A form should show a different set of fields depending on the type of contract. How do you build this with Signal Forms?', answer: 'The model contains all fields that may occur, with neutral start values, and the type of contract. In the schema, I hide the fields that do not apply with `hidden(path.x, ({ valueOf }) => …)` and place the rules of one contract type into their own schema, which I apply with `applyWhen`. Hidden fields are not validated. The template checks `hidden()`. Before sending, I convert the model into the matching API type, so that values of hidden fields are not sent. Values stay when switching back and forth, which users usually want.' },
    { level: 'production', question: 'How would you introduce Signal Forms in a large application with hundreds of Reactive Forms?', answer: 'Not all at once. New forms use Signal Forms. Existing ones are converted only when they are changed anyway, beginning with small ones, to gain experience. `compatForm` allows existing `FormControl`s inside the model. Custom controls should implement `FormValueControl`; old ones with `ControlValueAccessor` continue to work. First write tests of the behaviour: errors, submission, payload and keyboard operation. They must pass before and after. Define common rules for messages and the display of errors. Watch differences, for example the conversion of numbers and empty values.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Contact form', task: 'Build a form with name, e-mail and message, and show errors after touching.', expected: 'An invalid form cannot be sent, and the first error receives the focus.' },
    { level: 'intermediate', title: 'Booking', task: 'Build a form with start and end date, where the end must not be before the start, and breakfast can be chosen only for hotels.', expected: 'All conditions are in the schema, not in the template.' },
    { level: 'advanced', title: 'Own control', task: 'Write a star rating that implements `FormValueControl<number>` and works with the keyboard.', expected: 'It can be used with `[formField]` like an input and shows its error.' },
  ],
  quiz: [
    { question: 'Where is the data of a Signal Form?', options: ['In the FormGroup', 'In the DOM', 'In your own writable signal', 'In a service of Angular'], answer: 2, explanation: '`form()` gets the model and creates only a view of it.' },
    { question: 'How do you read the value of the field "email"?', options: ['f.get(\'email\').value', 'f.email().value()', 'f.email.value', 'f().email'], answer: 1, explanation: 'The call returns the state of the field, whose `value` is a signal.' },
    { question: 'What happens when an invalid form is submitted with submit()?', options: ['The action runs anyway', 'The page reloads', 'The model is deleted', 'Fields are marked as touched and the action does not run'], answer: 3, explanation: 'So the errors become visible, and `onInvalid` can set the focus.' },
  ],
  diagrams: ['angular-signals'],
};
