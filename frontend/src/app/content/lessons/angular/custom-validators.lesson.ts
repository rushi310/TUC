import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'custom-validators',
  title: 'Custom Validators',
  level: 'intermediate',
  minutes: 20,
  summary: 'Writing your own rules: validator functions, validators with options, useful error objects, and the same in Signal Forms.',

  definition: [
    'A validator is a function that receives a control and returns `null` if everything is in order, or an object with errors.',
    'In Reactive Forms, its type is `ValidatorFn`. In Signal Forms, the same is written in the schema with `validate()`.',
  ],
  why: [
    'The ready-made validators do not know the rules of your company, such as the form of a customer number.',
    'As functions, the rules can be used in many forms and tested without a template.',
  ],
  internals: [
    'The error object has a key per rule, and its value can contain details for the message: `{ tooShort: { min: 12, actual: 5 } }`.',
    'A validator for a format should regard an empty value as valid. Whether the field is required is decided by `Validators.required`.',
    'A validator with options is a function that returns a `ValidatorFn`.',
    'Validators run with every change. They must be fast and without side effects.',
    'If a validator reads values from elsewhere, it does not run again by itself when they change. Call `updateValueAndValidity()`.',
    '`setValidators` replaces the rules at run time, `addValidators` and `removeValidators` change them. Afterwards, `updateValueAndValidity()` is needed.',
    '`Validators.required` regards `"  "` as filled. Trim the text if this is not desired.',
  ],
  syntax: [
    {
      title: 'The three forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function noSpaces(control: AbstractControl<string>): ValidationErrors | null {
  return /\\s/.test(control.value) ? { noSpaces: true } : null;
}

export function maxWords(limit: number): ValidatorFn {
  return (control: AbstractControl<string | null>) => {
    const actual = (control.value ?? '').trim().split(/\\s+/).filter(Boolean).length;
    return actual > limit ? { maxWords: { limit, actual } } : null;
  };
}

// new FormControl('', { validators: [noSpaces, maxWords(50)] })`,
    },
  ],
  examples: [
    {
      title: 'A rule for customer numbers',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { AbstractControl, FormControl, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';

/** Two letters, a hyphen and four digits, for example IN-1234. */
export function customerNumber(control: AbstractControl<string>): ValidationErrors | null {
  if (!control.value) return null;                                // required decides about empty
  return /^[A-Z]{2}-\\d{4}$/.test(control.value) ? null : { customerNumber: true };
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <label>Customer number <input [formControl]="number" /></label>
    @if (number.hasError('required')) { <p>Please enter a number</p> }
    @if (number.hasError('customerNumber')) { <p>Format: IN-1234</p> }
  \`,
})
export class App {
  protected readonly number = new FormControl('', { nonNullable: true, validators: [Validators.required, customerNumber] });
}`,
      output: `Customer number []
Please enter a number
→ type "IN12" into "Customer number"
Customer number [IN12]
Format: IN-1234
→ type "IN-1234" into "Customer number"
Customer number [IN-1234]`,
      runnable: true,
      steps: [
        'The function returns `null` for "in order" and an object otherwise.',
        'The key `customerNumber` connects the rule with the message in the template.',
        'With an empty field, only the message of `required` appears and not both.',
      ],
    },
    {
      title: 'Options and details for the message',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';
import { AbstractControl, FormControl, ReactiveFormsModule, ValidatorFn } from '@angular/forms';

interface PasswordRule { readonly name: string; readonly test: (value: string) => boolean; }
const RULES: readonly PasswordRule[] = [
  { name: 'at least 12 characters', test: (v) => v.length >= 12 },
  { name: 'not your name', test: (v) => !v.toLowerCase().includes('asha') },
];

/** Returns which rules are violated, so that the template can list them. */
export function passwordRules(rules: readonly PasswordRule[]): ValidatorFn {
  return (control: AbstractControl<string>) => {
    if (!control.value) return null;
    const missing = rules.filter((rule) => !rule.test(control.value)).map((rule) => rule.name);
    return missing.length > 0 ? { passwordRules: { missing } } : null;
  };
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <label>Password <input type="password" [formControl]="password" /></label>
    <ul>@for (rule of missing(); track rule) { <li>Missing: {{ rule }}</li> }</ul>
  \`,
})
export class App {
  protected readonly password = new FormControl('', { nonNullable: true, validators: [passwordRules(RULES)] });
  protected missing(): readonly string[] {
    return (this.password.getError('passwordRules') as { missing: string[] } | null)?.missing ?? [];
  }
}`,
      output: `Password []
→ type "asha" into "Password"
Password [asha]
Missing: at least 12 characters
Missing: not your name
→ type "ashaashaasha" into "Password"
Password [ashaashaasha]
Missing: not your name
→ type "green river stone" into "Password"
Password [green river stone]`,
      runnable: true,
      steps: [
        'The outer function receives the rules, the inner one is the validator.',
        'The error object contains data and no finished sentence. This keeps translation in the template possible.',
        'Length is more important for passwords than special characters. The server should also compare with lists of known passwords.',
        'The same rules must be checked on the server.',
      ],
    },
    {
      title: 'The same rule for both kinds of forms',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';
import { AbstractControl, FormControl, ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { FieldValidator, FormField, form, validate } from '@angular/forms/signals';

/** The actual rule: pure, without Angular, easy to test. Luhn check of a card number. */
export function isCardNumber(text: string): boolean {
  const digits = text.replace(/ /g, '');
  if (!/^\\d{12,19}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) { digit *= 2; if (digit > 9) digit -= 9; }
    sum += digit;
  }
  return sum % 10 === 0;
}

// Thin shells for both form systems
export const cardValidator: ValidatorFn = (control: AbstractControl<string>) =>
  !control.value || isCardNumber(control.value) ? null : { card: true };

export const cardRule: FieldValidator<string> = ({ value }) =>
  !value() || isCardNumber(value()) ? undefined : { kind: 'card', message: 'Not a valid card number' };

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, FormField],
  template: \`
    <label>Reactive <input [formControl]="reactive" /></label><p>{{ reactive.hasError('card') ? 'wrong' : 'fine' }}</p>
    <label>Signal <input [formField]="f.card" /></label><p>{{ f.card().errors()[0]?.message ?? 'all right' }}</p>
  \`,
})
export class App {
  protected readonly reactive = new FormControl('', { nonNullable: true, validators: [cardValidator] });
  protected readonly f = form(signal({ card: '' }), (path) => validate(path.card, cardRule));
}`,
      output: `Reactive []
fine
Signal []
all right
→ type "4111 1111 1111 1112" into "Reactive"
Reactive [4111 1111 1111 1112]
wrong
→ type "4111 1111 1111 1111" into "Signal"
Signal [4111 1111 1111 1111]
→ type "1234" into "Signal"
Signal [1234]
Not a valid card number`,
      runnable: true,
      steps: [
        'The rule itself knows neither controls nor signals. It can also be used on the server.',
        'The shells translate the result into the respective error format.',
        'The check digit recognises typing errors, but not whether a card exists.',
        'A real application should not process card numbers itself, but use the fields of a payment provider.',
      ],
    },
  ],
  lineByLine: [
    { code: 'ValidationErrors | null', note: 'Object with errors, or `null` if everything is in order.' },
    { code: '(limit: number): ValidatorFn', note: 'Function with options that creates a validator.' },
    { code: 'control.hasError(\'customerNumber\')', note: 'Asks for a specific error.' },
    { code: 'validate(path.card, cardRule)', note: 'The counterpart in Signal Forms.' },
  ],
  realWorld: [
    'Customer numbers, tax numbers, IBAN and postcodes need their own rules.',
    'A common library with validators is used by all teams of a company.',
    'Rules for the age or for opening hours are validators with options.',
  ],
  mistakes: [
    { mistake: 'Returning `true` or `false`.', fix: 'Angular expects `null` or an object.' },
    { mistake: 'Reporting an empty value as a wrong format.', fix: 'Return `null` and leave it to `required`.' },
    { mistake: 'Changing other controls in the validator.', fix: 'Validators only check. Side effects lead to loops.' },
    { mistake: 'A regular expression such as `/^(a+)+$/` that becomes extremely slow with certain input.', fix: 'Keep patterns simple and limit the length.' },
  ],
  bestPractices: [
    'Write the rule as a pure function and only wrap it.',
    'Return details instead of finished sentences.',
    'Name the error key like the rule.',
    'Test limits: empty, exactly at the limit, just above.',
    'Check on the server as well.',
  ],
  interview: [
    { level: 'beginner', question: 'What does a validator function return?', answer: '`null` if the value is valid, otherwise an object whose keys name the violated rules, for example `{ minAge: { required: 18, actual: 15 } }`. The control stores it in `errors`.' },
    { level: 'beginner', question: 'How do you write a validator with a parameter?', answer: 'As a function that receives the parameter and returns a `ValidatorFn`, such as `maxWords(50)`. The inner function remembers the parameter through a closure. `Validators.min(5)` works in the same way.' },
    { level: 'intermediate', question: 'Why should a format validator accept empty values?', answer: 'So that each rule has only one task. Optional fields may be empty, and for required fields there is `Validators.required`. If the format validator also complained about an empty value, optional fields would be impossible and two messages would appear at once.' },
    { level: 'intermediate', question: 'A validator depends on a setting that changes at run time. How do you make sure it runs again?', answer: 'A validator is executed only when its own control changes or `updateValueAndValidity()` is called. So call this method when the setting changes. If the rule itself changes, replace it with `setValidators()` and then call `updateValueAndValidity()`. In Signal Forms this is not needed: a rule that reads a signal is evaluated again automatically.' },
    { level: 'advanced', question: 'How do you design validators in a company so that they can be used in Angular, in the Node backend and in both form systems?', answer: 'The rule is a pure function in its own package without dependencies: it receives a value and returns a result with a code and details. Thin adapters create from it a `ValidatorFn`, a rule for `validate()` and a check for the API. Messages are determined by the code and the language in the interface. For complete objects, a schema library that supports Standard Schema can be used, which Signal Forms accept through `validateStandardSchema`. The server remains authoritative, and tests with common examples ensure that both sides decide equally.' },
    { level: 'scenario', question: 'A user with a long name with an apostrophe cannot register. What do you check, and what do you change?', answer: 'The validator is presumably too strict, such as `/^[a-zA-Z]+$/`. Names contain apostrophes, hyphens, spaces, accents and other scripts. Do not check names by a pattern, but only for presence and a generous maximum length. Protection against injected code is achieved by escaping on output and by parameterised queries, not by forbidding characters. Check the same rule on the server and in the database, and look in the logs for further refused registrations. Add tests with international names.' },
    { level: 'production', question: 'Support reports that the page freezes after pasting a long text into a field. How do you find and fix the cause?', answer: 'I suspect a validator with a regular expression that runs exponentially, so-called catastrophic backtracking, for example through nested repetitions. Record with the profiler and look for `RegExp` in the validator. Fix: simplify the pattern, use unambiguous parts and limit the length before checking with `maxLength`, placing the cheap check first. Such an expression is even more dangerous on the server, since one request can block the Node process. Search the project for similar patterns, and check them with a tool in the pipeline.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Postcode', task: 'Write a validator for six-digit postcodes that permits empty values.', expected: 'Tests for empty, right, too short and with letters pass.' },
    { level: 'intermediate', title: 'Minimum age', task: 'Write `minAge(years)` for a date field, with the current date as an optional parameter for tests.', expected: 'The day of the birthday itself is treated correctly.' },
    { level: 'advanced', title: 'Common rules', task: 'Create a small package of rules with adapters for Reactive Forms and Signal Forms.', expected: 'The tests check the rules without Angular.' },
  ],
  quiz: [
    { question: 'What does a validator return if the value is valid?', options: ['true', '{}', 'null', 'undefined is required'], answer: 2, explanation: '`null` means "no errors". In Signal Forms, `undefined` is also usual.' },
    { question: 'What is needed after setValidators()?', options: ['updateValueAndValidity()', 'detectChanges()', 'reset()', 'Nothing'], answer: 0, explanation: 'Otherwise the old result remains until the next change.' },
    { question: 'What should a validator not do?', options: ['Read the value', 'Return details', 'Accept options', 'Change other controls'], answer: 3, explanation: 'Validators must be free of side effects.' },
  ],
  diagrams: [],
};
