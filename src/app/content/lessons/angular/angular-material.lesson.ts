import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-material',
  title: 'Angular Material',
  level: 'advanced',
  minutes: 20,
  summary: 'Ready-made components according to Material Design: setting up, theming with CSS variables, accessibility, and when the library fits.',

  definition: [
    'Angular Material is the official component library of the Angular team. It contains buttons, form fields, dialogs, tables, menus and much more.',
    'It builds on the CDK, which provides behaviour without a design.',
  ],
  why: [
    'Good components with keyboard operation, focus management and ARIA are laborious. With a tested library, you concentrate on your application.',
  ],
  internals: [
    'Installation: `ng add @angular/material`. The major version must match that of Angular.',
    'Each component is imported individually, for example `MatButton` from `@angular/material/button`.',
    'The theme is created in SCSS with `mat.theme(...)`. It generates CSS variables such as `--mat-sys-primary`.',
    'Light and dark follow from `color-scheme` and `light-dark()`.',
    'Individual components are adapted with mixins such as `mat.button-overrides(...)`. Internal CSS classes may change with every version and must not be overwritten.',
    'Tests use harnesses, such as `MatButtonHarness`, which hide the internal structure.',
    'The examples in this lesson need the packages `@angular/material` and `@angular/cdk`, which this platform itself does not use.',
  ],
  syntax: [
    {
      title: 'Theme',
      level: 'beginner',
      language: 'scss',
      code: `@use '@angular/material' as mat;

html {
  color-scheme: light dark;                       // follows the system setting
  @include mat.theme((
    color: (primary: mat.$azure-palette, tertiary: mat.$blue-palette),
    typography: Roboto,
    density: 0,
  ));
}

body { background: var(--mat-sys-surface); color: var(--mat-sys-on-surface); }`,
    },
  ],
  examples: [
    {
      title: 'Buttons and icons',
      level: 'beginner',
      language: 'typescript',
      filename: 'toolbar.ts',
      code: `import { Component, output } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'app-toolbar',
  imports: [MatButton, MatIconButton, MatIcon],
  template: \`
    <button matButton="filled" type="button" (click)="saved.emit()">Save</button>
    <button matButton type="button">Cancel</button>
    <button matIconButton type="button" aria-label="Delete"><mat-icon>delete</mat-icon></button>
  \`,
})
export class Toolbar { readonly saved = output<void>(); }`,
      output: `A filled button "Save", a text button "Cancel" and a round button with a bin
Screen reader: "Save, button", "Cancel, button", "Delete, button"`,
      steps: [
        'The directives give ordinary `<button>` elements a look and effects. Events and keyboard operation remain those of the browser.',
        'A button with only an icon needs `aria-label`.',
        'Each import brings only what is used.',
      ],
    },
    {
      title: 'A form with error messages',
      level: 'intermediate',
      language: 'typescript',
      filename: 'sign-up.ts',
      code: `import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';

@Component({
  selector: 'app-sign-up',
  imports: [ReactiveFormsModule, MatButton, MatError, MatFormField, MatHint, MatLabel, MatInput, MatSelect, MatOption],
  template: \`
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-form-field appearance="outline">
        <mat-label>Email</mat-label>
        <input matInput type="email" autocomplete="email" formControlName="email">
        <mat-hint>We only use it for signing in.</mat-hint>
        @if (form.controls.email.hasError('required')) { <mat-error>Please enter your email address.</mat-error> }
        @else if (form.controls.email.hasError('email')) { <mat-error>This is not a valid email address.</mat-error> }
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Country</mat-label>
        <mat-select formControlName="country">
          @for (country of countries(); track country) { <mat-option [value]="country">{{ country }}</mat-option> }
        </mat-select>
      </mat-form-field>

      <button matButton="filled" type="submit">Create account</button>
    </form>
  \`,
})
export class SignUp {
  protected readonly countries = signal(['Germany', 'India']);
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    country: ['India', Validators.required],
  });
  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.valid) console.log(this.form.getRawValue());
  }
}`,
      output: `Empty form, click "Create account":  "Please enter your email address." in red, the field is marked as invalid
Entry "asha@example.com":            the message disappears, the hint appears`,
      steps: [
        '`mat-form-field` connects label, hint and error with the field, including `aria-describedby`.',
        'Error messages appear only after the field has been touched. This is why `markAllAsTouched()` is called.',
        'The `select` can be operated with the arrow keys, typing and Escape without additional code.',
      ],
    },
    {
      title: 'Dialog, adaptation and wrapping',
      level: 'advanced',
      language: 'typescript',
      filename: 'confirm.ts',
      code: `import { Component, Service, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogTitle } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

interface ConfirmData { readonly title: string; readonly text: string; readonly action: string; }

@Component({
  selector: 'app-confirm-dialog',
  imports: [MatButton, MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose],
  template: \`
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>{{ data.text }}</mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" [mat-dialog-close]="false" cdkFocusInitial>Cancel</button>
      <button matButton="filled" type="button" class="danger" [mat-dialog-close]="true">{{ data.action }}</button>
    </mat-dialog-actions>
  \`,
})
export class ConfirmDialog { protected readonly data = inject<ConfirmData>(MAT_DIALOG_DATA); }

/** The application knows only this service. The library can be changed in one place. */
@Service()
export class Confirm {
  private readonly dialog = inject(MatDialog);
  async ask(data: ConfirmData): Promise<boolean> {
    const ref = this.dialog.open<ConfirmDialog, ConfirmData, boolean>(ConfirmDialog, { data, role: 'alertdialog', maxWidth: '30rem' });
    return (await firstValueFrom(ref.afterClosed(), { defaultValue: false })) ?? false;      // Escape: undefined
  }
}

@Component({ selector: 'app-account', template: \`<button type="button" (click)="remove()">Delete account</button>\` })
export class Account {
  private readonly confirm = inject(Confirm);
  protected async remove(): Promise<void> {
    if (await this.confirm.ask({ title: 'Delete account?', text: 'This cannot be undone.', action: 'Delete' })) console.log('deleted');
  }
}`,
      output: `Click "Delete account": dialog opens, the focus is on "Cancel", the rest of the page is not reachable
Escape or "Cancel":      closes, the focus returns to "Delete account", nothing happens
"Delete":                closes, output: deleted`,
      steps: [
        'Focus trap, Escape, returning the focus and ARIA roles are provided by the library.',
        'The focus is initially on the harmless button, so that Enter does not delete anything by accident.',
        'The service wraps the library. Tests replace it with a simple object.',
        'For the red button, use the official mixin: `@include mat.button-overrides((filled-container-color: var(--mat-sys-error)))` for the class `.danger`, not internal class names.',
      ],
    },
  ],
  lineByLine: [
    { code: '@include mat.theme((...))', note: 'Creates the CSS variables of the theme.' },
    { code: 'matButton="filled"', note: 'Directive for a native button.' },
    { code: 'mat-form-field', note: 'Frame with label, hint and error for an input.' },
    { code: 'MatDialog.open(Component, { data })', note: 'Opens a dialog and returns a reference.' },
  ],
  realWorld: [
    'Internal applications, administration interfaces and dashboards.',
    'Prototypes with a solid basis.',
    'Google uses it in many of its products.',
  ],
  mistakes: [
    { mistake: 'Overwriting internal classes such as `.mdc-button__label`.', fix: 'Breaks with updates. Use the mixins and variables.' },
    { mistake: 'Using `::ng-deep`.', fix: 'Affects the whole application. Same remedy.' },
    { mistake: 'Fighting against Material Design in order to get a completely different look.', fix: 'Use the CDK with your own design.' },
    { mistake: 'A different major version than Angular.', fix: 'Errors when installing or building. Update both together.' },
  ],
  bestPractices: [
    'Create the theme once with variables.',
    'Wrap frequently used components in your own ones.',
    'Import individually.',
    'Use harnesses in tests.',
    'Check the contrast of your own colours.',
  ],
  interview: [
    { level: 'beginner', question: 'What is Angular Material?', answer: 'The official library of the Angular team with ready-made components according to Google\'s Material Design, such as buttons, form fields, dialogs and tables. They can be adapted with themes and are prepared for keyboard and screen readers.' },
    { level: 'beginner', question: 'How do you adapt the colours of Angular Material?', answer: 'With a theme in SCSS: `@include mat.theme(...)` with palettes for colour, font and density. It creates CSS variables such as `--mat-sys-primary`, which you can also use in your own styles. Light and dark result from `color-scheme`.' },
    { level: 'intermediate', question: 'What is the difference between Angular Material and the CDK?', answer: 'Material delivers finished components with a design. The CDK (Component Dev Kit) delivers only behaviour, such as overlays, focus traps, drag and drop and virtual scrolling, without a look. If you have your own design system, you build on the CDK.' },
    { level: 'intermediate', question: 'How do you change the appearance of a single Material component?', answer: 'With the official override mixins, for example `mat.card-overrides(...)`, in a selector of your own, or by setting the documented CSS variables. You should not overwrite internal class names and structures, because they are not part of the public interface and change with updates.' },
    { level: 'advanced', question: 'A design department wants its own look that differs greatly from Material. How do you decide between Material, the CDK, another library and your own development?', answer: 'Compare the distance of the design from Material. If it is about colours, shapes and density, themes are sufficient. If structure and behaviour deviate, the constant overriding becomes more expensive than the benefit, and then the CDK or the headless patterns of Angular ARIA with your own look fit. Completely own development only for simple elements, as dialogs, comboboxes and date pickers are very laborious with regard to accessibility. Evaluate another library by maintenance, support for the current Angular version, licence and accessibility. In any case, I wrap the components, so that a change remains possible, and test the decision with the three most difficult components.' },
    { level: 'scenario', question: 'After the update to a new major version, many pages look wrong. The code contains 300 overrides of internal classes. How do you proceed?', answer: 'First create visual comparison tests for the most important pages, so that differences become visible. Then group the overrides: many are the same adjustment in different places and become a central theme with a few variables. What remains is replaced by the official mixins. Superfluous ones are deleted together with the design department. Work component by component, and keep the old version in a branch until the most important pages are right. Then forbid `::ng-deep` and selectors with `.mat-mdc-` through a stylelint rule. Plan updates regularly, since small steps are cheaper.' },
    { level: 'production', question: 'An accessibility audit finds defects although you use Angular Material throughout. How is that possible, and what do you do?', answer: 'The library delivers a good basis, but the use is yours: missing labels on icon buttons, own colours with too little contrast, wrong heading order, error messages that do not say what to do, forms without a focus on the first error, tables without headings and dialogs without a title. Go through the report, correct shared components first, and add automatic axe checks plus tests by keyboard and screen reader for the most important processes. Where the library itself has a defect, look for it in the issue tracker, update or report it. Include accessibility in the definition of done, not only before an audit.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Own theme', task: 'Create a theme with your own colours for light and dark.', expected: 'The contrast is at least 4.5 to 1 in both.' },
    { level: 'intermediate', title: 'Confirmation', task: 'Build the confirmation service and use it in two places.', expected: 'The operation by keyboard works, and the focus returns.' },
    { level: 'advanced', title: 'Adapting', task: 'Change the shape and density of form fields with official means.', expected: 'The code contains neither `::ng-deep` nor internal class names.' },
  ],
  quiz: [
    { question: 'What do you use for your own look with ready-made behaviour?', options: ['Only CSS', 'The CDK', '::ng-deep', 'Zone.js'], answer: 1, explanation: 'It contains behaviour without a design.' },
    { question: 'What must not be overwritten?', options: ['CSS variables of the theme', 'Override mixins', 'Internal class names of the library', 'Your own classes'], answer: 2, explanation: 'They may change with every version.' },
    { question: 'What does an icon button need?', options: ['A tooltip only', 'An accessible name, for example with aria-label', 'A larger icon', 'role="img"'], answer: 1, explanation: 'Otherwise screen readers say only "button".' },
  ],
  diagrams: [],
};
