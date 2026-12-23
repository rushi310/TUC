import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'default-vs-onpush',
  title: 'Default vs OnPush',
  level: 'advanced',
  minutes: 15,
  summary: 'The two strategies of a component: always check or only when marked, what marks an OnPush view, and why OnPush is the default since version 22.',

  definition: [
    '`OnPush`: a view is checked only if it is marked as changed. Since Angular 22, this is the default.',
    '`Eager` (formerly `Default`, also called CheckAlways): the view is checked whenever the walk reaches it.',
  ],
  why: [
    'Most components do not change in most runs. With `OnPush`, Angular skips them with their entire subtree.',
  ],
  internals: [
    'An `OnPush` view is marked by: a new input value, an event in its template, a signal read in it, `markForCheck()` and the async pipe.',
    'Inputs are compared with `Object.is`. An object changed in place is the same value, so nothing is marked.',
    '`Eager` does not mean that the component triggers runs. If its parent is skipped, it is skipped as well.',
    'The name `ChangeDetectionStrategy.Default` is deprecated and means the same as `Eager`.',
    '`ng update` to version 22 explicitly writes the old strategy into existing components without a statement, so that their behaviour stays the same.',
    'In new code, you do not state a strategy.',
  ],
  syntax: [
    {
      title: 'Declaring',
      level: 'beginner',
      language: 'typescript',
      code: `import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({ selector: 'app-new', template: \`\` })                                                   // Angular 22: OnPush
export class New {}

@Component({ selector: 'app-old', template: \`\`, changeDetection: ChangeDetectionStrategy.Eager })    // old behaviour
export class Old {}`,
    },
  ],
  examples: [
    {
      title: 'Skipped or checked',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ChangeDetectionStrategy, Component, Directive, DoCheck, input } from '@angular/core';

@Directive({ selector: '[probe]' })
export class Probe implements DoCheck {
  readonly probe = input.required<string>();
  ngDoCheck(): void { console.log('check', this.probe()); }
}

@Component({ selector: 'app-eager', imports: [Probe], template: \`<i probe="eager"></i>\`, changeDetection: ChangeDetectionStrategy.Eager })
export class EagerChild {}

@Component({ selector: 'app-on-push', imports: [Probe], template: \`<i probe="onpush"></i>\` })
export class OnPushChild {}

@Component({ selector: 'app-root', imports: [EagerChild, OnPushChild], template: \`<button type="button" (click)="nothing()">Click</button><app-eager /><app-on-push />\` })
export class App { protected nothing(): void {} }`,
      output: `console: check eager
console: check onpush
[Click]
→ click "Click"
console: check eager
→ click "Click"
console: check eager`,
      runnable: true,
      steps: [
        'The click marks only the root. During its check, Angular comes across both children.',
        '`Eager` is checked every time, although nothing has changed.',
        '`OnPush` is skipped, because nothing in it was marked.',
      ],
    },
    {
      title: 'Objects changed in place',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ChangeDetectionStrategy, Component, input } from '@angular/core';

interface User { name: string; }

@Component({ selector: 'app-eager', template: \`<p>eager: {{ user().name }}</p>\`, changeDetection: ChangeDetectionStrategy.Eager })
export class EagerChild { readonly user = input.required<User>(); }

@Component({ selector: 'app-on-push', template: \`<p>onpush: {{ user().name }}</p>\` })
export class OnPushChild { readonly user = input.required<User>(); }

@Component({
  selector: 'app-root',
  imports: [EagerChild, OnPushChild],
  template: \`<button type="button" (click)="mutate()">Mutate</button> <button type="button" (click)="replace()">Replace</button><app-eager [user]="user" /><app-on-push [user]="user" />\`,
})
export class App {
  protected user: User = { name: 'Asha' };
  protected mutate(): void { this.user.name = 'Ben'; }
  protected replace(): void { this.user = { name: 'Chen' }; }
}`,
      output: `[Mutate] [Replace]
eager: Asha
onpush: Asha
→ click "Mutate"
eager: Ben
→ click "Replace"
eager: Chen
onpush: Chen`,
      runnable: true,
      steps: [
        'After "Mutate", both children have the same object with the name "Ben", but the `OnPush` child does not notice it.',
        'The new object is a new value of the input and marks the child.',
        'Therefore the rule is: create new objects instead of changing existing ones.',
      ],
    },
    {
      title: 'What wakes an OnPush view',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { ChangeDetectorRef, Component, Directive, DoCheck, inject, input, signal } from '@angular/core';

@Directive({ selector: '[probe]' })
export class Probe implements DoCheck {
  readonly probe = input.required<string>();
  ngDoCheck(): void { console.log('check', this.probe()); }
}

@Component({
  selector: 'app-child',
  imports: [Probe],
  template: \`<i probe="child"></i><p>plain {{ plain }}, signal {{ value() }}</p>
    <button type="button" (click)="later('plain')">Plain later</button>
    <button type="button" (click)="later('mark')">Mark later</button>
    <button type="button" (click)="later('signal')">Signal later</button>\`,
})
export class Child {
  private readonly changes = inject(ChangeDetectorRef);
  protected plain = 0;
  protected readonly value = signal(0);

  protected later(how: string): void {
    setTimeout(() => {
      console.log('timer', how);
      if (how === 'signal') { this.value.update((n) => n + 1); return; }
      this.plain++;
      if (how === 'mark') this.changes.markForCheck();
    }, 200);
  }
}

@Component({ selector: 'app-root', imports: [Child], template: \`<app-child />\` })
export class App {}`,
      output: `console: check child
plain 0, signal 0
[Plain later] [Mark later] [Signal later]
→ click "Plain later"
console: check child
→ wait 200 ms
console: timer plain
→ click "Mark later"
console: check child
plain 1, signal 0
→ wait 200 ms
console: timer mark
console: check child
plain 2, signal 0
→ click "Signal later"
console: check child
→ wait 200 ms
console: timer signal
console: check child
plain 2, signal 1`,
      runnable: true,
      steps: [
        'After "Plain later", the field is 1, but nobody was informed. The value appears only with the next click, by chance.',
        '`markForCheck()` and the signal both lead to a check.',
        'With the signal, nothing can be forgotten. That is why it is the recommended way.',
      ],
    },
  ],
  lineByLine: [
    { code: 'ChangeDetectionStrategy.Eager', note: 'Check whenever the walk reaches the component.' },
    { code: 'no statement', note: '`OnPush` since Angular 22.' },
    { code: '[user]="user"', note: 'New reference marks the child.' },
    { code: 'markForCheck()', note: 'Marks by hand, for code without signals.' },
  ],
  realWorld: [
    'Libraries state no strategy and work in both cases if they use signals.',
    'Older projects carry `Eager` in many components after the update and remove it step by step.',
    'Large tables benefit most, because whole subtrees are skipped.',
  ],
  mistakes: [
    { mistake: 'Writing `OnPush` into every component in Angular 22.', fix: 'Superfluous, since it is the default.' },
    { mistake: 'Setting `Eager` because something is not updated.', fix: 'It hides a missing notification. Use a signal.' },
    { mistake: 'Changing arrays with `push`.', fix: 'The input keeps the same reference. Create a new array.' },
    { mistake: 'Believing that `Eager` triggers checks.', fix: 'It only means "do not skip me".' },
  ],
  bestPractices: [
    'Use the default and signals.',
    'Treat data as immutable and declare it `readonly`.',
    'Remove `Eager` after an update, component by component.',
    'Start with leaf components.',
    'Test updates that come from outside.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between OnPush and Eager?', answer: 'With `OnPush`, Angular checks a component only if it was marked, for example by a new input, an event in it or a signal. With `Eager`, it is checked in every run that reaches it, whether something has changed or not.' },
    { level: 'beginner', question: 'Which strategy do components have in Angular 22 without a statement?', answer: '`OnPush`. Before version 22 it was `Default`, which is now called `Eager`. When updating, the schematic writes the old strategy into existing components so that nothing changes in their behaviour.' },
    { level: 'intermediate', question: 'Why does an OnPush child not show a change if you change a property of the object that was passed?', answer: 'The input is compared by reference. The object is the same, so from Angular\'s point of view the input has not changed, and the child is not marked. Create a new object, for example `{ ...user, name: "Ben" }`.' },
    { level: 'intermediate', question: 'Which five things mark an OnPush component?', answer: 'A new reference at an input, an event in its own template or host, a change to a signal read in the template, a call of `markForCheck()`, and a new value of an async pipe, which itself calls `markForCheck()`.' },
    { level: 'advanced', question: 'Can an Eager component within an OnPush parent become outdated?', answer: 'Yes. If the parent is not marked, Angular skips it together with its whole subtree, and the `Eager` component is not reached. So changing a plain field in it has no effect until something else causes a check of the parent. This explains why a mixture of both strategies leads to errors that are hard to reproduce. If the `Eager` component itself has an event, all ancestors are marked, and it is reached.' },
    { level: 'scenario', question: 'After the update to Angular 22, a colleague deletes all Eager statements at once, and several pages no longer update. How do you proceed?', answer: 'Restore them and remove them step by step. For each component, look at which fields in the template are not signals and are changed asynchronously, and whether inputs are changed in place. Convert these, then remove the statement, and test. Start with leaf components that have only inputs, since they are safe. During development, `provideCheckNoChangesConfig({ exhaustive: true })` reports hidden differences. Agree that new components never contain a strategy.' },
    { level: 'production', question: 'A central table component with 80 uses is to be converted to OnPush. Several teams pass arrays that they change in place. How do you do this without surprises?', answer: 'First determine the extent: declare the inputs as `readonly T[]`, so that at least changes through this type become visible, and in development freeze the arrays or compare the content between two runs and output a warning. Announce the requirement with examples of how to create new arrays. Offer the new behaviour as a separate version or option for a transition period. Convert the callers with the teams, secured by tests that add and change a row. Then change the default and remove the option. Measure the gain, so that the effort is justified.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Comparing', task: 'Build two lists with the same content, one `Eager`, one `OnPush`, and count the checks for ten clicks beside them.', expected: 'The numbers match your explanation.' },
    { level: 'intermediate', title: 'Repairing', task: 'Find the error in a component with `push` on an input array, and correct it in the parent.', expected: 'The child updates without `markForCheck`.' },
    { level: 'advanced', title: 'Migration', task: 'Convert an `Eager` component with three plain fields to signals and remove the statement.', expected: 'All updates, including those from timers, work.' },
  ],
  quiz: [
    { question: 'What is the default in Angular 22?', options: ['Eager', 'OnPush', 'Default', 'None'], answer: 1, explanation: 'Angular 22 switched the default change detection strategy to OnPush.' },
    { question: 'What does not mark an OnPush component?', options: ['A click in its template', 'A signal read in the template', 'A changed property of the same input object', 'markForCheck()'], answer: 2, explanation: 'The reference remains the same.' },
    { question: 'What does Eager mean?', options: ['The view is checked whenever the walk reaches it', 'The view triggers runs itself', 'The view is never checked', 'The view is loaded first'], answer: 0, explanation: 'It is not skipped but does not trigger anything either.' },
  ],
  diagrams: [],
};
