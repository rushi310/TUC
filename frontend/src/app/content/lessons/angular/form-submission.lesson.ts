import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'form-submission',
  title: 'Form Submission',
  level: 'intermediate',
  minutes: 25,
  summary: 'Sending a form correctly: showing errors, preventing double sending, waiting for the server, and displaying its errors at the fields.',

  definition: [
    'Submitting means: check the form, send the data, show the progress and deal with success or errors.',
    'Reactive and template-driven forms use `(ngSubmit)`, Signal Forms `[formRoot]` or `submit()`.',
  ],
  why: [
    'This is where most problems become visible: double orders, lost input, or a button that does nothing.',
  ],
  internals: [
    'A button with `type="submit"` and the Enter key trigger the `submit` event of the form. Angular prevents the page from reloading.',
    '`(ngSubmit)` also runs with an invalid form. First check, then `markAllAsTouched()`, so that all errors become visible.',
    'A permanently disabled button gives no explanation of what is missing, and is skipped by the keyboard. Better: leave it active and show errors on clicking.',
    'During sending, prevent a second attempt. For important operations, an idempotency key additionally protects on the server.',
    'Errors from the server are of three kinds: about a field (422 or 409), about the session or permission (401 or 403), and technical ones (500 or no network).',
    'After an error, the input must be kept.',
    '`submit()` of Signal Forms handles marking, the lock against double sending, and the assignment of errors.',
  ],
  syntax: [
    {
      title: 'Flow in a Reactive Form',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-demo',
  imports: [ReactiveFormsModule],
  template: \`<form [formGroup]="form" (ngSubmit)="save()"><button type="submit">Save</button></form>\`,
})
export class Demo {
  protected readonly saving = signal(false);
  protected readonly form = new FormGroup({ name: new FormControl('', { nonNullable: true, validators: [Validators.required] }) });

  protected async save(): Promise<void> {
    if (this.saving()) return;
    this.form.markAllAsTouched();
    if (!this.form.valid) return;
    this.saving.set(true);
    try { await this.send(this.form.getRawValue()); }
    finally { this.saving.set(false); }
  }
  private async send(value: { name: string }): Promise<void> { console.log(value); }
}`,
    },
  ],
  examples: [
    {
      title: 'Showing errors on sending',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="send()">
      <label>Name <input formControlName="name" /></label>
      @if (form.controls.name.touched && form.controls.name.invalid) { <p>Name is required</p> }
      <label>Message <input formControlName="message" /></label>
      @if (form.controls.message.touched && form.controls.message.invalid) { <p>Message is required</p> }
      <button type="submit">Send</button>
    </form>
  \`,
})
export class App {
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    message: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  protected send(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    console.log('sent', JSON.stringify(this.form.getRawValue()));
    this.form.reset();
  }
}`,
      output: `Name [] Message [] [Send]
→ click "Send"
Name []
Name is required
Message []
Message is required
[Send]
→ type "Asha" into "Name"
Name [Asha] Message []
→ type "Hello" into "Message"
Name [Asha] Message [Hello] [Send]
→ press "Enter" in "Message"
console: sent {"name":"Asha","message":"Hello"}
Name [] Message [] [Send]`,
      runnable: true,
      steps: [
        'At the beginning, no errors are shown, since nothing has been touched.',
        'The click on "Send" marks all fields, and the missing details become visible.',
        'The Enter key sends as well, because the button has the type `submit`.',
        'After success, `reset()` clears the fields and their state.',
      ],
    },
    {
      title: 'Waiting, locking, server errors',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpErrorResponse } from '@angular/common/http';
import { Component, Service, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

@Service()
export class AccountApi {
  private attempts = 0;
  async create(email: string): Promise<void> {
    console.log('POST', email);
    await new Promise((resolve) => setTimeout(resolve, 200));
    this.attempts++;
    if (this.attempts === 1) throw new HttpErrorResponse({ status: 0 });
    if (email === 'asha@example.com') throw new HttpErrorResponse({ status: 422, error: { errors: { email: 'Already registered' } } });
  }
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="send()">
      <label>E-mail <input type="email" formControlName="email" /></label>
      @if (form.controls.email.getError('server'); as message) { <p>{{ message }}</p> }
      <button type="submit">{{ saving() ? 'Sending' : 'Register' }}</button>
    </form>
    <p role="alert">{{ problem() }}</p>
    <p role="status">{{ success() }}</p>
  \`,
})
export class App {
  private readonly api = inject(AccountApi);
  protected readonly saving = signal(false);
  protected readonly problem = signal('');
  protected readonly success = signal('');
  protected readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
  });

  protected async send(): Promise<void> {
    if (this.saving()) return;                                   // ignores double clicks
    this.form.markAllAsTouched();
    if (!this.form.valid) return;

    this.saving.set(true);
    this.problem.set('');
    try {
      await this.api.create(this.form.getRawValue().email);
      this.success.set('Please confirm the e-mail we sent you');
    } catch (error) {
      this.show(error);
    } finally {
      this.saving.set(false);
    }
  }

  private show(error: unknown): void {
    if (error instanceof HttpErrorResponse && error.status === 422) {
      for (const [path, message] of Object.entries(error.error.errors as Record<string, string>)) {
        this.form.get(path)?.setErrors({ server: message });     // disappears with the next change
      }
      return;
    }
    this.problem.set('Sending failed. Your input has been kept. Please try again.');
  }
}`,
      output: `E-mail [] [Register]
→ type "asha@example.com" into "E-mail"
E-mail [asha@example.com] [Register]
→ click "Register"
console: POST asha@example.com
E-mail [asha@example.com] [Sending]
→ click "Sending"
(no change)
→ wait 200 ms
E-mail [asha@example.com] [Register]
Sending failed. Your input has been kept. Please try again.
→ click "Register"
console: POST asha@example.com
E-mail [asha@example.com] [Sending]
→ wait 200 ms
E-mail [asha@example.com]
Already registered
[Register]
→ type "ravi@example.com" into "E-mail"
E-mail [ravi@example.com] [Register]
→ click "Register"
console: POST ravi@example.com
E-mail [ravi@example.com] [Sending]
→ wait 200 ms
E-mail [ravi@example.com] [Register]
Please confirm the e-mail we sent you`,
      runnable: true,
      steps: [
        '`saving` ignores the second click. The button stays focusable and shows the state as text.',
        'In the event of a network error, the input is kept, and a general message appears.',
        'With status 422, the error is assigned to the field. It disappears on the next change, since the validators then run again.',
        '`finally` ensures that the form can be used again in every case.',
      ],
    },
    {
      title: 'No double orders',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, min, submit } from '@angular/forms/signals';

/** Server that remembers the key: the same key does not create a second order. */
@Service()
export class OrderApi {
  private readonly orders = new Map<string, number>();
  private lostAnswer = true;
  async create(key: string, quantity: number): Promise<number> {
    if (!this.orders.has(key)) this.orders.set(key, this.orders.size + 1);
    console.log('server has', this.orders.size, 'order(s)');
    if (this.lostAnswer) { this.lostAnswer = false; throw new Error('Connection lost after saving'); }
    return this.orders.get(key) ?? 0;
  }
}

@Component({
  selector: 'app-root',
  imports: [FormField, FormRoot],
  template: \`
    <form [formRoot]="f">
      <label>Quantity <input type="number" [formField]="f.quantity" /></label>
      <button type="submit">Order</button>
    </form>
    <p role="status">{{ message() }}</p>
  \`,
})
export class App {
  private readonly api = inject(OrderApi);
  private key = crypto.randomUUID();                              // one key per order, not per attempt
  protected readonly message = signal('');

  protected readonly f = form(signal({ quantity: 1 }), (path) => min(path.quantity, 1, { message: 'At least 1' }), {
    submission: {
      action: async (field) => {
        try {
          const number = await this.api.create(this.key, field().value().quantity);
          this.message.set('Order number ' + number);
          this.key = crypto.randomUUID();                         // the next order is a new one
          return undefined;
        } catch {
          this.message.set('No answer. You can safely try again.');   // not a form error: see the last step
          return undefined;
        }
      },
    },
  });

  /** The same without a click, for example from a keyboard shortcut. */
  order(): Promise<boolean> { return submit(this.f); }
}`,
      output: `Quantity [1] [Order]
→ click "Order"
console: server has 1 order(s)
No answer. You can safely try again.
→ click "Order"
console: server has 1 order(s)
Order number 1
→ click "Order"
console: server has 2 order(s)
Order number 2`,
      runnable: true,
      steps: [
        'The first attempt arrives at the server, but the answer is lost. The browser cannot know whether the order was saved.',
        'With the same key, the server recognises the repetition and returns the first order.',
        'Only after success is a new key created.',
        'A disabled button does not solve this problem, since it only prevents fast double clicks.',
        'A lost answer is not a validation error. Returned from the action, it would mark the form invalid, and `submit` would refuse the next attempt until the value changes. So it goes into the status message.',
      ],
    },
  ],
  lineByLine: [
    { code: '(ngSubmit)="send()"', note: 'Reacts to the button and the Enter key.' },
    { code: 'form.markAllAsTouched()', note: 'Makes all errors visible.' },
    { code: 'setErrors({ server: message })', note: 'Assigns an error of the server to the field.' },
    { code: 'crypto.randomUUID()', note: 'Key for recognising repetitions.' },
  ],
  realWorld: [
    'Payment interfaces require an idempotency key for each payment.',
    'Registration pages assign "e-mail already used" directly to the field.',
    'Long forms lead to a summary of errors at the top with links to the fields.',
  ],
  mistakes: [
    { mistake: '`(click)` on the button instead of `(ngSubmit)`.', fix: 'The Enter key then does nothing. Use the event of the form.' },
    { mistake: 'Other buttons in the form without `type="button"`.', fix: 'They send the form. State the type.' },
    { mistake: 'Clearing the form before the answer has arrived.', fix: 'On an error, the input is lost. Reset only after success.' },
    { mistake: 'Showing technical messages of the server.', fix: 'Translate them into understandable hints and log the details.' },
  ],
  bestPractices: [
    'Leave the button active and show what is missing.',
    'Put the focus in the first faulty field.',
    'Show progress as text and not only with an icon.',
    'Distinguish field errors, missing permission and technical errors.',
    'Use an idempotency key for payments and orders.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between (submit) and (ngSubmit)?', answer: '`(submit)` is the event of the browser. `(ngSubmit)` comes from the form directive of Angular, after it has updated its state, for example `submitted`. Angular also prevents the reload of the page. Both are also triggered by the Enter key if there is a submit button.' },
    { level: 'beginner', question: 'How do you show all errors if the user sends an incomplete form?', answer: 'By calling `form.markAllAsTouched()`. The messages are usually bound to `touched` and thus appear for all fields. Then put the focus in the first invalid field. In Signal Forms, `submit()` does the marking.' },
    { level: 'intermediate', question: 'Should the submit button be disabled while the form is invalid?', answer: 'Better not. A disabled button does not explain what is missing, has little contrast and cannot be reached with the keyboard. It is more helpful to leave it active and show all errors on clicking. During sending, a second attempt must be prevented, but this can also be done in the code.' },
    { level: 'intermediate', question: 'How do you bring field errors of the API into a Reactive Form?', answer: 'The API returns a structure with paths and messages, usually with status 422. Go through it, find the control with `form.get(path)` and set `setErrors({ server: message })`. Messages without a matching control are shown at the top. The error disappears automatically on the next change, because the validators then recalculate the errors.' },
    { level: 'advanced', question: 'Why is disabling the button not sufficient protection against double orders?', answer: 'It prevents only fast clicks in one tab. If the answer is lost, the user will try again, although the order may be saved. Reloading, a second tab or automatic repetition by an interceptor are further cases. The solution lies on the server: the client creates a key per operation and sends it with each attempt. The server stores the key with a unique index together with the result and returns the same result on a repetition. This is called idempotency.' },
    { level: 'scenario', question: 'After clicking on "Save", nothing visible happens, and users call support. What do you examine?', answer: 'Possibly the form is invalid and the method returns silently. The faulty field may be outside the visible area, in a closed section or a hidden tab, or its error is not displayed. Show a summary at the top and set the focus. Further causes: an unhandled error, an endlessly running asynchronous check, so `PENDING`, or a guard `saving` that was not reset after an error. Log attempts with the names of the invalid fields, without the content, and test sending with every single missing field.' },
    { level: 'production', question: 'How do you handle form submission with an unreliable mobile connection?', answer: 'Every operation gets an idempotency key, so that repetitions are harmless. Set a time limit, and show clearly: is being sent, saved, or not sent. The input stays, and is additionally stored as a draft in the browser, without sensitive data. Repeat automatically only for network errors and 5xx, with growing intervals, and not for 4xx. An offline queue with a background sync is possible for applications such as a field service, but needs rules for conflicts. Never show "saved" before the server has confirmed it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Contact form', task: 'Build a form with errors on sending, focus on the first error and a message after success.', expected: 'It can be operated completely with the keyboard.' },
    { level: 'intermediate', title: 'Simulated server', task: 'Extend it by 422, 403, 500 and a lost connection, each with suitable treatment.', expected: 'In no case is input lost.' },
    { level: 'advanced', title: 'Idempotency', task: 'Build a small server function that stores keys, and test double sending and lost answers.', expected: 'No more than one order arises per key, even with simultaneous requests.' },
  ],
  quiz: [
    { question: 'What makes all errors visible on sending?', options: ['form.reset()', 'form.disable()', 'form.markAllAsTouched()', 'form.value'], answer: 2, explanation: 'The messages are usually bound to `touched`.' },
    { question: 'What protects against a double order after a lost answer?', options: ['An idempotency key on the server', 'A disabled button', 'A loading icon', 'A longer timeout'], answer: 0, explanation: 'The server recognises the repetition.' },
    { question: 'Which type does a button "Cancel" inside a form need?', options: ['submit', 'button', 'reset is always right', 'None'], answer: 1, explanation: 'Without a type, it would send the form.' },
  ],
  diagrams: [],
};
