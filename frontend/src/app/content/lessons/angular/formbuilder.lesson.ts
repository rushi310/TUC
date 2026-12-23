import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'formbuilder',
  title: 'FormBuilder',
  level: 'intermediate',
  minutes: 15,
  summary: 'Shorter notation for Reactive Forms: the service FormBuilder, the variant without null, and the rules of the array notation.',

  definition: [
    '`FormBuilder` is a service with methods that create `FormGroup`, `FormControl` and `FormArray` with less text.',
    '`NonNullableFormBuilder` does the same, but all controls have `nonNullable: true`.',
  ],
  why: [
    'Large forms consist of many repetitions of `new FormControl(...)`. The builder removes them.',
    'The result is the same objects. There is no difference at run time.',
  ],
  internals: [
    'In `fb.group({...})`, a value alone or an array `[value, validators, asyncValidators]` becomes a control.',
    'The validators must be in one array at the second position: `["", [Validators.required, Validators.email]]`.',
    '`fb.control`, `fb.array` and `fb.record` create the other kinds.',
    '`fb.nonNullable` is equivalent to injecting `NonNullableFormBuilder`.',
    'Types are derived from the values. For fixed selections, state the type: `fb.control<Level>("easy")`.',
    'For a list as the value of one control, double brackets are needed: `tags: [["css", "html"]]`.',
  ],
  syntax: [
    {
      title: 'Notation with and without the builder',
      level: 'beginner',
      language: 'typescript',
      code: `import { inject, Component } from '@angular/core';
import { FormControl, FormGroup, NonNullableFormBuilder, Validators } from '@angular/forms';

@Component({ selector: 'app-demo', template: \`\` })
export class Demo {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly short = this.fb.group({ name: ['', [Validators.required]], age: 18 });

  readonly long = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    age: new FormControl(18, { nonNullable: true }),
  });
}`,
    },
  ],
  examples: [
    {
      title: 'Creating a form with the builder',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`
    <form [formGroup]="form" (ngSubmit)="save()">
      <label>Name <input formControlName="name" /></label>
      <label>Age <input type="number" formControlName="age" /></label>
      <button type="submit">Save</button>
      <button type="button" (click)="form.reset()">Reset</button>
    </form>
  \`,
})
export class App {
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly form = this.fb.group({
    name: ['Asha', [Validators.required]],
    age: [18, [Validators.min(18)]],
  });
  protected save(): void { console.log(this.form.valid, JSON.stringify(this.form.getRawValue())); }
}`,
      output: `Name [Asha] Age [18] [Save] [Reset]
→ type "17" into "Age"
Name [Asha] Age [17] [Save] [Reset]
→ click "Save"
console: false {"name":"Asha","age":17}
→ click "Reset"
Name [Asha] Age [18] [Save] [Reset]
→ click "Save"
console: true {"name":"Asha","age":18}`,
      runnable: true,
      steps: [
        'The array consists of the start value and the list of validators.',
        '`reset()` restores the start values, since the builder creates controls without `null`.',
        'The types `string` and `number` follow from the start values.',
      ],
    },
    {
      title: 'Nested structures',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

type Level = 'beginner' | 'advanced';

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: \`<button type="button" (click)="change()">Change</button> <p>{{ form.status }}</p>\`,
})
export class App {
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    title: ['CSS', [Validators.required]],
    level: this.fb.control<Level>('beginner'),           // without the type it would be string
    author: this.fb.group({ name: '', country: 'IN' }),
    chapters: this.fb.array([this.createChapter('Selectors')]),
    tags: [['css', 'design']],                           // one control with a list as its value
  });

  private createChapter(title: string) {
    return this.fb.group({ title: [title, [Validators.required]], minutes: 10 });
  }

  protected change(): void {
    const { level, chapters, author } = this.form.controls;
    level.setValue('advanced');
    // @ts-expect-error  Argument of type '"expert"' is not assignable to parameter of type 'Level'
    if (level.value === 'beginner') level.setValue('expert');
    chapters.push(this.createChapter('Grid'));
    author.controls.name.setValue('Asha');
    console.log(JSON.stringify(this.form.getRawValue()));
  }
}`,
      output: `[Change]
VALID
→ click "Change"
console: {"title":"CSS","level":"advanced","author":{"name":"Asha","country":"IN"},"chapters":[{"title":"Selectors","minutes":10},{"title":"Grid","minutes":10}],"tags":["css","design"]}`,
      runnable: true,
      steps: [
        '`fb.group`, `fb.array` and `fb.control` can be nested at will.',
        'For `level`, the explicit type ensures that only permitted values can be set.',
        '`tags: [["css", "design"]]`: the outer brackets belong to the notation, the inner ones to the value.',
        'A function for a chapter serves for the start and for adding.',
      ],
    },
    {
      title: 'Pitfalls of the array notation',
      level: 'advanced',
      language: 'typescript',
      filename: 'pitfalls.ts',
      code: `import { FormBuilder, Validators } from '@angular/forms';

const fb = new FormBuilder();                // also possible without injection, for example in tests

// 1) Second validator outside the brackets: the third position is for asynchronous validators
const right = fb.group({ email: ['x', [Validators.required, Validators.email]] });
console.log('right:', JSON.stringify(right.controls.email.errors));

// 2) A list without double brackets: only the first entry becomes the value
const loose: { tags: unknown[] } = { tags: ['css'] };
const tags = fb.group(loose);
console.log('tags:', JSON.stringify(tags.getRawValue()));
console.log('tags:', JSON.stringify(fb.group({ tags: [['css']] }).getRawValue()));

// 3) The normal builder creates controls that can be null
const normal = fb.group({ name: 'Asha' });
normal.reset();
const safe = fb.nonNullable.group({ name: 'Asha' });
safe.reset();
console.log(normal.value.name, safe.value.name);

// 4) Validators of the group are options and not another field
const range = fb.nonNullable.group(
  { from: 5, to: 2 },
  { validators: [(group) => (group.value.from > group.value.to ? { range: true } : null)] },
);
console.log(range.status, JSON.stringify(range.errors));`,
      output: `right: {"email":true}
tags: {"tags":"css"}
tags: {"tags":["css"]}
null Asha
INVALID {"range":true}`,
      runnable: true,
      steps: [
        'The positions of the short notation are fixed: value, synchronous validators, asynchronous validators.',
        'With a list as value, the missing outer brackets lead to the loss of the list.',
        '`fb.nonNullable` avoids `null` on resetting.',
        'Anyone who finds the array notation confusing can use `fb.control(value, { validators: [...] })`. It is longer, but unambiguous.',
      ],
    },
  ],
  lineByLine: [
    { code: 'inject(NonNullableFormBuilder)', note: 'Builder whose controls have no `null`.' },
    { code: 'name: [\'\', [Validators.required]]', note: 'Start value and validators.' },
    { code: 'this.fb.control<Level>(\'beginner\')', note: 'Control with an exact type.' },
    { code: 'tags: [[\'css\', \'design\']]', note: 'One control whose value is a list.' },
  ],
  realWorld: [
    'Most existing Angular projects create their forms with `FormBuilder`.',
    'Functions with a builder create recurring sections such as an address.',
    'In tests, the same function creates the form without a component.',
  ],
  mistakes: [
    { mistake: '`["", Validators.required, Validators.email]`.', fix: 'The third position is asynchronous. Put the validators into one array.' },
    { mistake: '`FormBuilder` without `nonNullable`.', fix: 'All types contain `null`. Use `NonNullableFormBuilder`.' },
    { mistake: 'Initialising a property with the builder before `fb` is defined.', fix: 'The order of the fields counts. Define `fb` first.' },
    { mistake: '`fb.group({...}, { validator: fn })`.', fix: 'This old notation is deprecated. Use `validators`.' },
  ],
  bestPractices: [
    'Inject `NonNullableFormBuilder` as a rule.',
    'Always put validators in brackets.',
    'State types for selections.',
    'Move the creation to a function if it is used in several places.',
    'Do not mix styles within one form.',
  ],
  interview: [
    { level: 'beginner', question: 'What is FormBuilder, and is it required?', answer: 'A service that creates controls, groups and arrays with a shorter notation. It is not required: `new FormGroup()` and `new FormControl()` give the same result. It is worthwhile for large forms.' },
    { level: 'beginner', question: 'What does the array ["", [Validators.required]] mean in fb.group?', answer: 'The first position is the start value, the second the synchronous validators, and the third the asynchronous ones. From this, the builder creates a `FormControl`. If there are no rules, the value alone is enough.' },
    { level: 'intermediate', question: 'What is the difference between FormBuilder and NonNullableFormBuilder?', answer: 'Controls from the normal builder can become `null`, since `reset()` sets them to `null`, and their type contains this. `NonNullableFormBuilder` sets `nonNullable: true`, so that `reset()` restores the start value and the type has no `null`. `fb.nonNullable` returns the same.' },
    { level: 'intermediate', question: 'How do you set a limited type such as "beginner" | "advanced" with the builder?', answer: 'TypeScript derives `string` from the start value. Either `fb.control<Level>("beginner")` with a type argument, or a start value with a type assertion such as `"beginner" as Level`. The first is better, since it checks the start value. Otherwise any text could be set, and sending to a typed API would not compile.' },
    { level: 'advanced', question: 'What is a typical error with validators in the short notation, and why is it hard to find?', answer: 'Writing `["", Validators.required, Validators.email]` puts the second validator in the position for asynchronous ones. Angular expects a promise or an Observable there and reports an error at run time, NG1101, as soon as the synchronous validators pass. While the field is empty, nothing is noticed. Typed forms recognise some of these cases at compile time. The explicit form with `{ validators: [...], asyncValidators: [...] }` avoids the problem completely.' },
    { level: 'scenario', question: 'Your team discusses whether FormBuilder should remain after the introduction of Signal Forms. What is your position?', answer: 'For existing Reactive Forms, the builder remains right. It creates the same objects, and there is no reason to rewrite them. For new forms, I would use Signal Forms, where the model is an ordinary object and no builder is needed. Rules are in the schema. During the transition, the team should decide per form and not mix within one form, unless `compatForm` is used deliberately. I would record the decision with examples, and limit the conversion to forms that are changed anyway.' },
    { level: 'production', question: 'How do you test a complex form without rendering the component?', answer: 'Move the creation to a function such as `createOrderForm(fb)`, which receives the builder. In the test, call it with `new FormBuilder().nonNullable`. Then set values with `patchValue`, and check status, errors and the result of `getRawValue()`. Important cases are the start state, every rule at its limits, dependencies between fields and adding to arrays. Such tests run in milliseconds. In addition, a few tests of the component check the connection with the template, the display of errors and sending.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Conversion', task: 'Convert a form with `new FormControl` to `NonNullableFormBuilder`.', expected: 'The types and the result of `getRawValue()` are unchanged.' },
    { level: 'intermediate', title: 'Course editor', task: 'Build a form with a title, level, author group and a list of chapters.', expected: 'All levels are typed, and "level" accepts only permitted values.' },
    { level: 'advanced', title: 'Function with tests', task: 'Move the creation to a function and write five tests without a component.', expected: 'The tests cover start state, limits and the list.' },
  ],
  quiz: [
    { question: 'Where do several validators belong in the short notation?', options: ['One after the other', 'In one array at the second position', 'In a text', 'In the template'], answer: 1, explanation: 'The third position is reserved for asynchronous validators.' },
    { question: 'What does tags: ["a", "b"] create in the group?', options: ['A list with two entries', 'Not the intended list, since the array is read as value and validators', 'Two controls', 'A FormArray'], answer: 1, explanation: 'Double brackets are needed for a list as the value.' },
    { question: 'Which builder creates controls without null?', options: ['FormBuilder', 'FormRecord', 'NonNullableFormBuilder', 'FormsModule'], answer: 2, explanation: '`fb.nonNullable` is the short way to it.' },
  ],
  diagrams: [],
};
