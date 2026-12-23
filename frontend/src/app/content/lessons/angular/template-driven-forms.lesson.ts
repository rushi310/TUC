import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'template-driven-forms',
  title: 'Template-driven Forms',
  level: 'intermediate',
  minutes: 20,
  summary: 'Forms that are defined in the template: FormsModule, ngModel, validation through attributes, and the cases for which this approach fits.',

  definition: [
    'In a template-driven form, the form is defined in the HTML. `ngModel` connects an input with a property, and Angular creates the controls itself.',
    'The directives come from `FormsModule`.',
  ],
  why: [
    'For small forms, such as a search or a login, little code is needed.',
    'Knowing this approach is also important because many existing applications use it.',
  ],
  internals: [
    'Every `<form>` automatically receives the directive `NgForm`. It manages a `FormGroup` that contains all fields with `ngModel` and a `name`.',
    'The `name` attribute is the key of the field in the form value. Without it, Angular reports an error inside a form.',
    '`[(ngModel)]` accepts a signal directly: `[(ngModel)]="name"`.',
    'The controls are created while rendering and receive their value asynchronously. In tests, you must therefore wait.',
    'Validators are attributes such as `required`, `minlength`, `pattern` and `email`.',
    '`#f="ngForm"` and `#field="ngModel"` give access to the state in the template.',
    'Angular sets classes such as `ng-invalid` and `ng-touched`, and deactivates the validation messages of the browser.',
  ],
  syntax: [
    {
      title: 'Building blocks',
      level: 'beginner',
      language: 'html',
      code: `<form #f="ngForm" (ngSubmit)="save(f)">
  <label for="name">Name</label>
  <input id="name" name="name" [(ngModel)]="name" required minlength="3" #nameField="ngModel" />
  @if (nameField.touched && nameField.hasError('required')) { <p>Please enter a name</p> }
  <button type="submit">Save</button>
</form>`,
    },
  ],
  examples: [
    {
      title: 'ngModel with a signal',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  template: \`
    <label>Search <input [(ngModel)]="term" /></label>
    <p>{{ found().length }} results: {{ found().join(', ') }}</p>
  \`,
})
export class App {
  private readonly topics = ['HTML', 'CSS', 'JavaScript', 'TypeScript'];
  protected readonly term = signal('');
  protected readonly found = computed(() => this.topics.filter((t) => t.toLowerCase().includes(this.term().toLowerCase())));
}`,
      output: `Search []
4 results: HTML, CSS, JavaScript, TypeScript
→ type "script" into "Search"
Search [script]
2 results: JavaScript, TypeScript`,
      runnable: true,
      steps: [
        '`[(ngModel)]` reads and writes the signal. Brackets after `term` are not used here.',
        'Outside a `<form>`, no `name` is needed.',
        'For such a single field, no form object is needed.',
      ],
    },
    {
      title: 'A form with validation',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  template: \`
    <form #f="ngForm" (ngSubmit)="save(f)">
      <label>Title <input name="title" [(ngModel)]="title" required minlength="5" #t="ngModel" /></label>
      @if (t.invalid && (t.touched || f.submitted)) {
        <p>{{ t.hasError('required') ? 'Title is required' : 'At least 5 characters' }}</p>
      }
      <label>Newsletter <input type="checkbox" name="newsletter" [(ngModel)]="newsletter" /></label>
      <button type="submit">Save</button>
    </form>
  \`,
})
export class App {
  protected readonly title = signal('');
  protected readonly newsletter = signal(true);

  protected save(form: NgForm): void {
    if (form.invalid) { console.log('not saved'); return; }
    console.log('saved', JSON.stringify(form.value));
  }
}`,
      output: `Title [] Newsletter [x] [Save]
→ click "Save"
console: not saved
Title []
Title is required
Newsletter [x] [Save]
→ type "CSS" into "Title"
Title [CSS]
At least 5 characters
→ type "CSS Grid" into "Title"
Title [CSS Grid] Newsletter [x] [Save]
→ click "Save"
console: saved {"title":"CSS Grid","newsletter":true}`,
      runnable: true,
      steps: [
        'The template contains fields, rules and messages. The class contains only the data and the saving.',
        '`f.submitted` is `true` after the first attempt to send. So errors also appear for fields that were not touched.',
        'The keys of the value come from the `name` attributes.',
        '`(ngSubmit)` runs even if the form is invalid. The method must check this.',
      ],
    },
    {
      title: 'An own validator as a directive',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, input, signal } from '@angular/core';
import { AbstractControl, FormsModule, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';

/** <input name="code" ngModel appForbidden="test,admin"> */
@Directive({
  selector: '[appForbidden][ngModel]',
  providers: [{ provide: NG_VALIDATORS, useExisting: Forbidden, multi: true }],
})
export class Forbidden implements Validator {
  readonly words = input.required<string>({ alias: 'appForbidden' });

  validate(control: AbstractControl<string | null>): ValidationErrors | null {
    const value = control.value?.trim().toLowerCase() ?? '';
    const hit = this.words().split(',').find((word) => word === value);
    return hit ? { forbidden: { word: hit } } : null;
  }
}

@Component({
  selector: 'app-root',
  imports: [FormsModule, Forbidden],
  template: \`
    <form>
      <label>User name <input name="user" [(ngModel)]="user" appForbidden="admin,root" #u="ngModel" /></label>
      @if (u.errors?.['forbidden']; as error) { <p>The name {{ error.word }} is not allowed</p> } @else { <p>Name is fine</p> }
    </form>
  \`,
})
export class App { protected readonly user = signal(''); }`,
      output: `User name []
Name is fine
→ type "Root" into "User name"
User name [Root]
The name root is not allowed
→ type "Rohan" into "User name"
User name [Rohan]
Name is fine`,
      runnable: true,
      steps: [
        'A validator for the template is a directive that registers itself with the token `NG_VALIDATORS`.',
        '`multi: true` is important, since several validators can belong to one field.',
        'For the same rule, Reactive Forms need only a function. As soon as several such rules arise, the other approach is easier.',
        'If the list of words changes at run time, the directive must also call the function from `registerOnValidatorChange`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'imports: [FormsModule]', note: 'Provides `ngModel` and `ngForm`.' },
    { code: 'name="title"', note: 'Key of the field in the form value. Required within a form.' },
    { code: '#f="ngForm"', note: 'Reference to the form with value and state.' },
    { code: '(ngSubmit)="save(f)"', note: 'Runs when sending, without reloading the page.' },
  ],
  realWorld: [
    'Search fields, simple filters and login forms in existing applications.',
    'Internal tools with few rules.',
    'Prototypes in which speed matters more than structure.',
  ],
  mistakes: [
    { mistake: '`ngModel` without `FormsModule` in `imports`.', fix: 'The compiler reports that it cannot bind to `ngModel`.' },
    { mistake: 'A field in a form without `name`.', fix: 'Angular reports NG01352. Add a unique name or `[ngModelOptions]="{ standalone: true }"`.' },
    { mistake: 'Complicated conditions in the template.', fix: 'Change to Signal Forms or Reactive Forms.' },
    { mistake: 'Reading the value of a control directly after creating the view.', fix: 'It is set asynchronously. Use the model.' },
  ],
  bestPractices: [
    'Use this approach only for small forms.',
    'Bind to signals.',
    'Connect every field with a label.',
    'Check `form.invalid` when saving.',
    'Use Signal Forms for new larger forms.',
  ],
  interview: [
    { level: 'beginner', question: 'What are template-driven forms?', answer: 'Forms whose structure and rules are in the HTML. The directive `ngModel` connects inputs with data and creates the controls in the background. The class contains only the data and the method for saving. They need `FormsModule`.' },
    { level: 'beginner', question: 'What is the name attribute needed for with ngModel?', answer: 'Inside a `<form>`, Angular registers the field in the form under this name. It is the key in `form.value`. If it is missing, Angular reports an error. For a field that should not belong to the form, use `[ngModelOptions]="{ standalone: true }"`.' },
    { level: 'intermediate', question: 'When would you decide against template-driven forms?', answer: 'As soon as fields are created dynamically, rules depend on other fields, or the logic should be tested without a rendered template. The logic would then be distributed among attributes and directives. Types are also weaker, since `form.value` is of type `any`. Signal Forms or Reactive Forms are then better.' },
    { level: 'intermediate', question: 'How do you show errors only after the user has edited the field?', answer: 'Read the state through a template reference, such as `#t="ngModel"`, and check `t.invalid && t.touched`. In addition, `f.submitted` should count, so that errors also appear after an attempt to send, even for fields that were not touched.' },
    { level: 'advanced', question: 'Why are template-driven forms called asynchronous, and where does this cause problems?', answer: 'The controls are created by directives during rendering, and `NgModel` sets the value in a microtask, to avoid changing state during change detection. Immediately after creating the view, the form is therefore still empty or not completely registered. In tests you have to wait with `await fixture.whenStable()` before checking or typing. Code that reads `form.controls` in `ngOnInit` finds nothing. Reactive Forms create their controls synchronously in the class.' },
    { level: 'scenario', question: 'You take over an old form with ngModel that has grown to 40 fields. What do you do?', answer: 'First secure the behaviour with tests: filling, errors, payload. Then decide by the planned changes. If hardly anything changes, I only clean up: subcomponents per section, with the parent form passed on through `ControlContainer`, and signals as a model. If new conditions are planned, I convert it to Signal Forms: the object that `ngModel` edits becomes the model signal, the attributes become rules in the schema, and `[(ngModel)]` becomes `[formField]`. This works section by section and with the same data structure.' },
    { level: 'production', question: 'In production, some users can send an invalid form. How can that happen, and what do you check?', answer: '`(ngSubmit)` runs regardless of validity, so the method must check `form.invalid`. A disabled button alone is not enough, since Enter or a script can still trigger sending, and a form that is `pending` is neither valid nor invalid. Fields inside an `@if` are not registered while they are hidden and are therefore not checked. Automatically filled values may arrive late. Most important: the server must check all rules itself and return understandable errors that the application assigns to the fields.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Search', task: 'Build a search field with `ngModel` and a signal that filters a list.', expected: 'The list reacts to every input.' },
    { level: 'intermediate', title: 'Feedback form', task: 'Build a form with a topic, a rating and a comment with errors and sending.', expected: 'Sending an invalid form shows all errors.' },
    { level: 'advanced', title: 'Conversion', task: 'Convert the feedback form to Signal Forms and compare both versions.', expected: 'A short comparison of lines, types and testability.' },
  ],
  quiz: [
    { question: 'What does NgForm need as a key for a field?', options: ['id', 'class', 'name', 'label'], answer: 2, explanation: 'The `name` attribute becomes the key in `form.value`.' },
    { question: 'Which import is needed for ngModel?', options: ['FormsModule', 'ReactiveFormsModule', 'CommonModule', 'RouterModule'], answer: 0, explanation: '`FormsModule` contains `NgModel` and `NgForm`.' },
    { question: 'Does (ngSubmit) run if the form is invalid?', options: ['No, never', 'Only with a disabled button', 'Only for the first time', 'Yes, the method must check it'], answer: 3, explanation: 'Angular does not prevent the event.' },
  ],
  diagrams: [],
};
