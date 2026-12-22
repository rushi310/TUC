import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'migration-concepts',
  title: 'Migration Concepts',
  level: 'advanced',
  minutes: 20,
  summary: 'Updating Angular safely: ng update version by version, the conversion schematics, and a gradual change to the new notation.',

  definition: [
    'A migration brings an existing application to a newer version or notation without changing its behaviour.',
    'There are two separate tasks: updating the version, and modernising the notation. Do not do them at the same time.',
  ],
  why: [
    'Old versions receive no security corrections. Small regular steps are cheaper than one large jump every few years.',
  ],
  internals: [
    '`ng update` shows what is possible. `ng update @angular/core@22 @angular/cli@22` updates the packages and executes conversions.',
    'Only one main version at a time. Other packages of Angular, such as Material, are updated together.',
    'The working directory must be clean, so that the changes can be checked. `--create-commits` creates a commit for each conversion.',
    'Schematics for the notation: `ng generate @angular/core:standalone`, `:control-flow`, `:inject`, `:signal-input-migration`, `:output-migration`, `:signal-queries-migration`, `:route-lazy-loading`, `:cleanup-unused-imports`, `:self-closing-tag`.',
    'The guide on angular.dev/update-guide lists the steps for each start and target version.',
    'Each version requires certain versions of Node, TypeScript and RxJS.',
    'For zoneless and OnPush, there is guidance but no fully automatic conversion, because the behaviour can change.',
  ],
  syntax: [
    {
      title: 'Commands',
      level: 'beginner',
      language: 'bash',
      code: `npx ng version                                              # what is installed?
npx ng update                                               # what can be updated?
npx ng update @angular/core@15 @angular/cli@15 --create-commits
npx ng generate @angular/core:standalone                    # three runs, build and test in between
npx ng generate @angular/core:control-flow --path src/app/orders
npx ng generate @angular/core:inject
npx ng generate @angular/core:signal-input-migration --path src/app/orders`,
    },
  ],
  examples: [
    {
      title: 'One version up',
      level: 'beginner',
      language: 'bash',
      filename: 'terminal',
      code: `git switch -c update-angular-22
git status --short                                    # must be empty
npx ng update @angular/core@22 @angular/cli@22 --create-commits
npx ng build
npx ng test --no-watch
git log --oneline -4`,
      output: `Using package manager: npm
Package "@angular/core" will be updated from 21.2.0 to 22.3.4
** Executing migrations of package '@angular/core' **
  UPDATE src/app/legacy/legacy-table.ts
  Migration completed (1 file modified).

a1b2c3d Angular migration: explicit Eager change detection
d4e5f6a build: update Angular to 22.3.4`,
      steps: [
        'Its own branch and a clean state make it possible to go back at any time.',
        'Each automatic conversion is a separate commit. In the review, it is recognisable what the tool did.',
        'Build and tests follow immediately. Only then comes the next version.',
        'The output is shortened. The names of the conversions differ by version.',
      ],
    },
    {
      title: 'Converting the notation folder by folder',
      level: 'intermediate',
      language: 'typescript',
      filename: 'order-filter.ts',
      code: `import { Component, Input, computed, input, linkedSignal } from '@angular/core';

// Before: the schematic recognises that the input is only read, and converts it
@Component({ selector: 'app-order-title', template: \`<h2>{{ title() }}</h2>\` })
export class OrderTitle {
  readonly number = input.required<number>();                 // formerly: @Input({ required: true }) number!: number;
  protected readonly title = computed(() => 'Order ' + this.number());
}

// This input is written to within the component. The schematic skips it and leaves a hint
@Component({ selector: 'app-order-filter-old', template: \`<button type="button" (click)="text = ''">Clear {{ text }}</button>\` })
export class OrderFilterOld {
  @Input() text = '';
}

// After checking by hand: the own state is separated from the input
@Component({ selector: 'app-order-filter', template: \`<button type="button" (click)="draft.set('')">Clear {{ draft() }}</button>\` })
export class OrderFilter {
  readonly text = input('');
  protected readonly draft = linkedSignal(() => this.text());   // follows the input but may be changed
}`,
      output: `npx ng generate @angular/core:signal-input-migration --path src/app/orders
  Successfully migrated to signal inputs
    -> Migrated 41/48 inputs.
  7 inputs were skipped (inputs that are written to, or used in a way that could not be converted)`,
      steps: [
        'The tool converts safe cases and leaves uncertain ones. `--best-effort-mode` converts more, but then requires more checking.',
        'The seven remaining places need a decision by people: should the component change its input at all?',
        'One folder per pull request keeps the changes checkable.',
      ],
    },
    {
      title: 'Changing over gradually with a switch',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { NgComponentOutlet } from '@angular/common';
import { Component, InjectionToken, Service, computed, inject, signal } from '@angular/core';

/** Percentage of users with the new page, for example from /config.json. */
export const ROLLOUT = new InjectionToken<Record<string, number>>('ROLLOUT', { factory: () => ({ orders: 30 }) });

/** The same user always sees the same variant. */
export function bucket(userId: string): number {
  let hash = 0;
  for (const char of userId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 100;
}

@Service()
export class Features {
  private readonly rollout = inject(ROLLOUT);
  readonly user = signal('a');
  isOn(name: string): boolean { return bucket(this.user()) < (this.rollout[name] ?? 0); }
}

@Component({ selector: 'app-orders-old', template: \`<p>old orders page</p>\` }) export class OrdersOld {}
@Component({ selector: 'app-orders-new', template: \`<p>new orders page</p>\` }) export class OrdersNew {}

@Component({
  selector: 'app-root',
  imports: [NgComponentOutlet],
  template: \`@for (u of ['a', 'b', 'asha']; track u) { <button type="button" (click)="features.user.set(u)">User {{ u }}</button> } <ng-container *ngComponentOutlet="page()" />\`,
})
export class App {
  protected readonly features = inject(Features);
  protected readonly page = computed(() => (this.features.isOn('orders') ? OrdersNew : OrdersOld));
  constructor() { console.log('buckets', ['a', 'b', 'asha'].map((u) => u + '=' + bucket(u)).join(' ')); }
}`,
      output: `console: buckets a=97 b=98 asha=63
[User a]
[User b]
[User asha]
old orders page`,
      runnable: true,
      steps: [
        'A page that is built anew is first displayed to a few users. In the event of errors, the percentage is set to 0, without a deployment.',
        'The decision depends on the user, so nobody switches back and forth.',
        'All three example users are above 30 and see the old page.',
        'After the complete changeover, the old page and the switch must be deleted. Plan a date for this.',
      ],
    },
  ],
  lineByLine: [
    { code: 'ng update ... --create-commits', note: 'Updates and creates a commit for each conversion.' },
    { code: 'ng generate @angular/core:control-flow', note: 'Converts `*ngIf` and similar to blocks.' },
    { code: '--path', note: 'Limits the conversion to a folder.' },
    { code: 'linkedSignal(() => this.text())', note: 'Changeable copy of an input.' },
  ],
  realWorld: [
    'Companies plan two updates per year.',
    'Nx workspaces update with `nx migrate`.',
    'Large pages are replaced route by route.',
  ],
  mistakes: [
    { mistake: 'Updating several main versions at once.', fix: 'Conversions are skipped. One after the other.' },
    { mistake: 'Update and redesign in the same pull request.', fix: 'Nobody can check it. Separate them.' },
    { mistake: 'Using `--force` because of conflicts between packages.', fix: 'Hides incompatible versions. Resolve the conflict.' },
    { mistake: 'Accepting converted code without checking.', fix: 'Read it, build it, test it.' },
  ],
  bestPractices: [
    'Update regularly, and at the latest before support ends.',
    'Before the update, secure the important processes with tests.',
    'Automatic conversions as separate commits.',
    'Release each step.',
    'Remove transitional solutions after the changeover.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you update an Angular application?', answer: 'With `ng update @angular/core@X @angular/cli@X`, one main version after the other. The command updates the packages and executes automatic conversions. Then build, test and look at the changes. The guide on angular.dev lists further steps.' },
    { level: 'beginner', question: 'Why should you not skip main versions?', answer: 'The conversions of each version expect the state of the previous one. If you skip one, its conversions are missing, and removed functions lead to errors whose cause is hard to find. Deprecated functions are also usually removed only after two versions, so there is time to replace them step by step.' },
    { level: 'intermediate', question: 'Which automatic conversions for the notation are there?', answer: 'Among others for standalone components, the control flow blocks, `inject()`, signal inputs, outputs, signal queries, lazy routes and removing unused imports. They are started with `ng generate @angular/core:<name>` and can be limited to a folder.' },
    { level: 'intermediate', question: 'Why do you separate the update of the version from modernising the notation?', answer: 'Both have different risks. With the update, the behaviour should remain exactly the same, and errors come from the framework. When modernising, your own code changes. If both happen together, it is unclear where an error comes from, the pull request is too large, and going back loses both. The update is also urgent because of security, while modernising can be done gradually.' },
    { level: 'advanced', question: 'How do you estimate the effort for an update across five versions?', answer: 'Not from the number of lines alone. I do a trial update in a branch without claiming quality, and note every obstacle: packages without a compatible version, own builders or webpack settings, removed functions, strict types. Third-party packages are usually the largest item. Then I look at the test coverage, since without tests, checking by hand must be included. From this follows an estimate per step with a range and the largest risks, and a suggestion for the order. I plan reserves for surprises in production. The estimate is refined after the first real step.' },
    { level: 'scenario', question: 'During the update, ng update stops with a message about incompatible peer dependencies of a chart library. What do you do?', answer: 'Read which version of Angular it supports, and look for a newer one. If there is one, update it beforehand or in the same step, and check its change log. If not, look at the state of the project: is support announced, is there a successor or a fork? Options: postpone for a short time, replace the library, use its pure JavaScript core with your own wrapper, or as a temporary solution an entry in `overrides`, after checking that it really works. `--force` without checking only postpones the error to run time. Record the decision with a date for review.' },
    { level: 'production', question: 'The management demands that the application with 500 components be converted to signals and zoneless "by the end of the quarter". How do you respond and plan?', answer: 'First clarify the aim: if it is about security, updating the version is enough. For speed, a measurement must show where it is slow. Zoneless does not require every component to use signals, only that changes are reported. Then suggest an order by benefit: automatic conversions for control flow, inject and inputs with a low risk, then the pages with the most changes and the worst performance, and the rest when it is touched. Switch to zoneless when the diagnosis shows no missing reports. Show an example with measurements before and after. State what will be finished by the end of the quarter and what will not, and which product work is postponed for it. Make progress visible with numbers per folder.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Trial update', task: 'Update a small project by one main version with separate commits.', expected: 'You explain every automatic change.' },
    { level: 'intermediate', title: 'Converting a folder', task: 'Run the conversions for control flow and inputs for one folder, and decide on the skipped places.', expected: 'Every decision is justified.' },
    { level: 'advanced', title: 'Plan', task: 'Write a migration plan for an application of an older version with risks, steps, tests and a way back.', expected: 'Each step is releasable by itself.' },
  ],
  quiz: [
    { question: 'How many main versions do you update at a time?', options: ['All', 'Two', 'One', 'It does not matter'], answer: 2, explanation: 'The conversions build on each other.' },
    { question: 'What does --create-commits do?', options: ['It pushes to the server', 'It creates a commit for each conversion', 'It deletes old commits', 'It merges the branch'], answer: 1, explanation: 'This makes the review easier.' },
    { question: 'What should not be combined in one pull request?', options: ['Code and its test', 'Version update and redesign', 'Update and automatic conversion', 'Documentation and code'], answer: 1, explanation: 'Otherwise it cannot be checked.' },
  ],
  diagrams: [],
};
