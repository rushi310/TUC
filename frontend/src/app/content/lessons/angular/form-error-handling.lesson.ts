import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'form-error-handling',
  title: 'Form Error Handling',
  level: 'intermediate',
  minutes: 25,
  summary: 'Displaying errors so that everyone understands them: the right moment, accessible connections, a reusable component, and a summary.',

  definition: [
    'Error handling in forms means: telling the user at the right moment, at the right place and in plain words what is wrong and how to correct it.',
  ],
  why: [
    'Unclear errors are the main reason why people abandon forms.',
    'People who use a screen reader or cannot distinguish colours need more than a red frame. WCAG requires this: errors must be identified in text.',
  ],
  internals: [
    '`aria-invalid="true"` marks the field as faulty. `aria-describedby` connects it with the message, so that the screen reader reads it along with the field.',
    'The connection must name an element that exists. Set the attribute only if the message is displayed, or leave an empty container in the DOM.',
    'Show errors after leaving the field or after the attempt to send, not with the first letter.',
    'After a failed attempt, the focus belongs in the first faulty field or on the summary.',
    '`role="alert"` announces new text immediately. Use it only for a few messages, otherwise everything is read out at once.',
    'The messages come from the kind of error and its details. A central list keeps them uniform and translatable.',
    'Colour alone is not sufficient. Use text and an additional symbol, with a contrast of at least 4.5:1.',
  ],
  syntax: [
    {
      title: 'Accessible connection',
      level: 'beginner',
      language: 'html',
      code: `<label for="email">E-mail</label>
<p id="email-hint">We send the invoice to this address.</p>
<input id="email" type="email" formControlName="email" autocomplete="email"
       [attr.aria-invalid]="showError() ? 'true' : null"
       [attr.aria-describedby]="showError() ? 'email-hint email-error' : 'email-hint'" />
@if (showError()) { <p id="email-error">Enter an address such as name@example.com</p> }`,
    },
  ],
  examples: [
    {
      title: 'One field with a correct message',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ElementRef, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <label for="email">E-mail</label>
    <input #field id="email" type="email" [formControl]="email"
           [attr.aria-invalid]="hasError() ? 'true' : null" [attr.aria-describedby]="hasError() ? 'email-error' : null" />
    @if (hasError()) { <p id="email-error">{{ message() }}</p> }
    <button type="button" (click)="inspect()">What does a screen reader get?</button>
  \`,
})
export class App {
  protected readonly email = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] });
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected hasError(): boolean { return this.email.invalid && this.email.touched; }
  protected message(): string {
    return this.email.hasError('required') ? 'Please enter your e-mail address' : 'Enter an address such as name@example.com';
  }
  protected inspect(): void {
    const { nativeElement } = this.field();
    console.log('invalid:', nativeElement.getAttribute('aria-invalid'), '| described by:', nativeElement.getAttribute('aria-describedby'));
  }
}`,
      output: `E-mail [] [What does a screen reader get?]
→ type "asha" into "E-mail"
E-mail [asha] [What does a screen reader get?]
→ click "What does a screen reader get?"
console: invalid: null | described by: null
→ leave "E-mail"
E-mail [asha]
Enter an address such as name@example.com
[What does a screen reader get?]
→ click "What does a screen reader get?"
console: invalid: true | described by: email-error
→ type "asha@example.com" into "E-mail"
E-mail [asha@example.com] [What does a screen reader get?]`,
      runnable: true,
      steps: [
        'During typing, there is no message. It appears only on leaving the field.',
        'As soon as the input is right, the message disappears immediately, without leaving the field again.',
        'The message says how to do it right, and not just "invalid".',
        'Field and message are connected through the id.',
      ],
    },
    {
      title: 'A reusable error component',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, InjectionToken, computed, inject, input, signal } from '@angular/core';
import { FieldTree, FormField, email, form, minLength, required } from '@angular/forms/signals';

type Messages = Readonly<Record<string, (error: object) => string>>;

/** One place for all texts. It can be replaced for another language. */
export const ERROR_MESSAGES = new InjectionToken<Messages>('ERROR_MESSAGES', {
  factory: () => ({
    required: () => 'This field is required',
    email: () => 'Enter an address such as name@example.com',
    minLength: (e) => 'At least ' + ('minLength' in e ? e.minLength : '?') + ' characters',
  }),
});

@Component({
  selector: 'app-errors',
  host: { '[id]': 'id()' },
  template: \`@if (text(); as message) { <p>{{ message }}</p> }\`,
})
export class Errors {
  readonly field = input.required<FieldTree<string>>();
  readonly id = input.required<string>();
  private readonly messages = inject(ERROR_MESSAGES);

  protected readonly text = computed(() => {
    const state = this.field()();
    const error = state.errors()[0];                              // one message at a time
    if (!error || !state.touched()) return '';
    return error.message ?? this.messages[error.kind]?.(error) ?? 'Please check this field';
  });
}

@Component({
  selector: 'app-root',
  imports: [FormField, Errors],
  template: \`
    <label for="mail">E-mail</label>
    <input id="mail" type="email" [formField]="f.mail" aria-describedby="mail-errors" />
    <app-errors id="mail-errors" [field]="f.mail" />
    <label for="nick">Nickname</label>
    <input id="nick" [formField]="f.nick" aria-describedby="nick-errors" />
    <app-errors id="nick-errors" [field]="f.nick" />
  \`,
})
export class App {
  protected readonly f = form(signal({ mail: '', nick: '' }), (path) => {
    required(path.mail);
    email(path.mail);
    minLength(path.nick, 4);
    required(path.nick, { message: 'Choose a nickname' });        // a special text has priority
  });
}`,
      output: `E-mail [] Nickname []
→ leave "E-mail"
E-mail []
This field is required
Nickname []
→ type "x" into "E-mail"
E-mail [x]
Enter an address such as name@example.com
→ type "abc" into "Nickname"
Nickname [abc]
→ leave "Nickname"
At least 4 characters`,
      runnable: true,
      steps: [
        'The component decides when and what is displayed. All forms then behave equally.',
        'The texts come from a token. A translation needs only another provider.',
        'The container with the id always exists, so `aria-describedby` can be fixed. An empty container is not read out.',
        'For unknown kinds of errors there is a general text. So an error is never invisible.',
      ],
    },
    {
      title: 'Summary with links and focus',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { FormField, FormRoot, form, min, required } from '@angular/forms/signals';

@Component({
  selector: 'app-root',
  imports: [FormField, FormRoot],
  template: \`
    <form [formRoot]="f">
      @if (attempted() && problems().length > 0) {
        <section #summary tabindex="-1" aria-labelledby="summary-title">
          <h2 id="summary-title">{{ problems().length }} problems</h2>
          <ul>
            @for (problem of problems(); track problem.message) {
              <li><button type="button" (click)="problem.fieldTree().focusBoundControl()">{{ problem.message }}</button></li>
            }
          </ul>
        </section>
      }
      <label>Name <input [formField]="f.name" /></label>
      <label>Seats <input type="number" [formField]="f.seats" /></label>
      <button type="submit">Book</button>
    </form>
  \`,
})
export class App {
  private readonly injector = inject(Injector);
  private readonly summary = viewChild<ElementRef<HTMLElement>>('summary');
  protected readonly attempted = signal(false);

  protected readonly f = form(signal({ name: '', seats: 0 }), (path) => {
    required(path.name, { message: 'Enter a name' });
    min(path.seats, 1, { message: 'Choose at least 1 seat' });
  }, {
    submission: {
      action: async () => console.log('booked'),
      onInvalid: () => {
        this.attempted.set(true);
        afterNextRender(() => {                                  // the summary must exist first
          this.summary()?.nativeElement.focus();
          console.log('focus on:', document.activeElement?.tagName);
        }, { injector: this.injector });
      },
    },
  });
  protected readonly problems = computed(() => this.f().errorSummary());
}`,
      output: `Name [] Seats [0] [Book]
→ click "Book"
console: focus on: SECTION
2 problems
[Enter a name]
[Choose at least 1 seat]
→ click "Enter a name"
(no change)
→ type "Asha" into "Name"
1 problems
Name [Asha] Seats [0] [Book]
→ type "2" into "Seats"
Name [Asha] Seats [2] [Book]
→ click "Book"
console: booked`,
      runnable: true,
      steps: [
        'After the failed attempt, the focus is on the summary. The screen reader reads the number and the list.',
        'Each entry leads to its field with `focusBoundControl()`. This is valuable in long forms.',
        'The summary is updated live and disappears as soon as everything is right.',
        '`afterNextRender` waits until the section is in the DOM. Before that, there is nothing to focus.',
        'For short forms, the focus in the first faulty field is enough.',
      ],
    },
  ],
  lineByLine: [
    { code: '[attr.aria-invalid]="hasError() ? \'true\' : null"', note: 'Marks the field for assistive technology.' },
    { code: '[attr.aria-describedby]', note: 'Connects the field with the id of the message.' },
    { code: 'errors()[0]', note: 'Shows only the most important error.' },
    { code: 'focusBoundControl()', note: 'Puts the focus in the connected input.' },
  ],
  realWorld: [
    'Public authorities must have accessible forms, often with a summary at the top.',
    'Design systems contain one field component with label, hint and error.',
    'Analyses of which errors occur most often show which questions are unclear.',
  ],
  mistakes: [
    { mistake: 'Only a red frame.', fix: 'People with colour vision deficiency do not notice it. Add text.' },
    { mistake: '"Invalid input" as the message.', fix: 'Say what is expected, with an example.' },
    { mistake: 'Showing errors with the first letter.', fix: 'Wait until the field is left.' },
    { mistake: 'Placeholder as the label.', fix: 'It disappears when typing. Use a real `<label>`.' },
    { mistake: 'Several `role="alert"` at the same time.', fix: 'Use one summary or connect the messages with the fields.' },
  ],
  bestPractices: [
    'One component for errors in the whole project.',
    'Keep texts in one place and translate them.',
    'Show one error per field.',
    'Set the focus after a failed attempt.',
    'Test with a keyboard, a screen reader and axe.',
  ],
  interview: [
    { level: 'beginner', question: 'When should an error message be displayed?', answer: 'Usually after the user has left the field (`touched`) or after trying to send. Earlier is disturbing, since the input is not finished. When correcting, the message should disappear as soon as the value is right.' },
    { level: 'beginner', question: 'How do you connect an error message with its field so that screen readers read it?', answer: 'The message receives an id, and the input refers to it with `aria-describedby`. In addition, `aria-invalid="true"` marks the field as faulty. If there is also a hint, both ids are stated, separated by a space.' },
    { level: 'intermediate', question: 'Why is a red border not enough to show an error?', answer: 'People with colour vision deficiency or low vision may not see it, and a screen reader says nothing. WCAG requires that information is not conveyed only by colour and that errors are described in text. The text should also say how to correct the error.' },
    { level: 'intermediate', question: 'How do you avoid writing the same error texts in every template?', answer: 'With one component that receives a field and decides itself when and which text is displayed. The texts are in a list by the kind of error and can use details such as the minimum length. Through an `InjectionToken`, they can be replaced for other languages. The schema or a single form can override a text for special cases.' },
    { level: 'advanced', question: 'What has to be considered with live regions in forms?', answer: '`role="alert"` interrupts the screen reader and reads the new text immediately. With ten errors at once, a flood arises. Therefore use one region for the result of sending, and connect field errors with `aria-describedby`, so that they are read when the field gets the focus. The region must exist in the DOM before its text changes, otherwise some screen readers say nothing. `role="status"` is politer and fits for successes. Test with real screen readers, since they differ.' },
    { level: 'scenario', question: 'A long form with five collapsible sections contains errors in closed sections. How do you guide the user?', answer: 'On sending, show a summary with the number and a link for each error. A click opens the section, scrolls to the field and sets the focus after rendering. The headings of the sections show in text how many errors they contain, not only with a red dot. Sections with errors can also be opened automatically. Fields in closed sections must remain validated, so hide them with CSS or `hidden` and do not remove them from the form. Announce the change of state with `aria-expanded`.' },
    { level: 'production', question: 'A quarter of users abandon the registration. How do you find out which role errors play?', answer: 'Record per field how often which kind of error occurs and after which error people leave, without storing the input itself. Also measure the time per field and repeated attempts. Then look at the most frequent cases: for passwords often the hidden rules, for phone numbers spaces or the country code. Accept more formats and normalise them, show rules before the input, and remove unnecessary fields. Check the changes with a comparison of two versions and with a few observed users. Check at the same time whether the form can be operated with keyboard and screen reader.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Accessible field', task: 'Build a field with label, hint and error, and check it with a screen reader or the accessibility tree of the browser.', expected: 'Hint and error are read along with the field.' },
    { level: 'intermediate', title: 'Error component', task: 'Write an error component for Reactive Forms with central texts.', expected: 'Three forms use it without their own texts.' },
    { level: 'advanced', title: 'Summary', task: 'Extend a form with ten fields by a summary with links.', expected: 'After a failed attempt, every error can be reached with the keyboard in a few steps, and axe reports no violations.' },
  ],
  quiz: [
    { question: 'Which attribute connects the input with the error text?', options: ['aria-label', 'aria-describedby', 'title', 'for'], answer: 1, explanation: 'It refers to the id of the message.' },
    { question: 'When is an error usually shown for the first time?', options: ['When the page opens', 'With the first letter', 'After leaving the field or trying to send', 'Never'], answer: 2, explanation: 'Before that, the input is not finished.' },
    { question: 'Where should the focus go after a failed attempt?', options: ['To the top of the page', 'It should disappear', 'To the footer', 'To the first faulty field or the summary'], answer: 3, explanation: 'So that users of keyboards and screen readers can correct immediately.' },
  ],
  diagrams: [],
};
