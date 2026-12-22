import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'angular-best-practices',
  title: 'Angular Best Practices',
  level: 'advanced',
  minutes: 20,
  summary: 'The most important rules for Angular 22: naming and structure according to the style guide, small components, signals, strict checking, linting and formatting.',

  definition: [
    'Best practices are agreements that have proven themselves. The official basis is the Angular style guide, which was substantially shortened in 2025.',
    'The most important rule in it: consistency within a project is more important than any single rule.',
  ],
  why: [
    'Code is read far more often than written. Uniform code can be understood faster, and discussions about taste disappear.',
  ],
  internals: [
    'Files are named with hyphens after their content: `user-profile.ts`, `user-profile.html`, `user-profile.spec.ts`. The suffix `.component` has not been used since version 20.',
    'One concept per file, related files in the same folder, sorted by topic and not by type.',
    'In the class: first Angular things such as `inject`, inputs, outputs and queries, then state and methods. `readonly` for inputs, outputs and queries, `protected` for what only the template uses.',
    'New code: standalone, `inject()`, `input()`/`output()`/`model()`, signals, native control flow, `host` object, no `NgClass` and `NgStyle`.',
    '`strict` and `strictTemplates` stay active. `any` is avoided in favour of `unknown`.',
    'ESLint with `angular-eslint` finds errors, Prettier formats. Both run before the commit and in the pipeline.',
    '`ng update` for each version, since small steps are easier than large ones.',
  ],
  syntax: [
    {
      title: 'A component according to the rules',
      level: 'beginner',
      language: 'typescript',
      code: `// user-card.ts
import { Component, Service, computed, inject, input, output, signal } from '@angular/core';

export interface User { readonly id: string; readonly name: string; readonly active: boolean; }

@Service()
export class UserActions { remove(id: string): void { console.log('remove', id); } }

@Component({
  selector: 'app-user-card',
  template: \`
    <h2>{{ user().name }}</h2>
    @if (expanded()) { <p>{{ status() }}</p> }
    <button type="button" (click)="toggle()">Details</button>
    <button type="button" (click)="remove()">Remove</button>
  \`,
  host: { '[class.active]': 'user().active' },
})
export class UserCard {
  private readonly actions = inject(UserActions);       // dependencies

  readonly user = input.required<User>();               // public interface
  readonly removed = output<string>();

  protected readonly expanded = signal(false);          // state for the template
  protected readonly status = computed(() => (this.user().active ? 'active' : 'inactive'));

  protected toggle(): void { this.expanded.update((v) => !v); }
  protected remove(): void { this.actions.remove(this.user().id); this.removed.emit(this.user().id); }
}`,
    },
  ],
  examples: [
    {
      title: 'From old to new',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, input, output, signal } from '@angular/core';

// Formerly:
//   @Component({ selector: 'app-rating', templateUrl: ..., changeDetection: ChangeDetectionStrategy.OnPush })
//   export class RatingComponent implements OnChanges {
//     @Input() value = 0;  @Output() changed = new EventEmitter<number>();  stars: string = '';
//     ngOnChanges() { this.stars = '*'.repeat(this.value); }
//   }
@Component({
  selector: 'app-rating',
  template: \`<span role="img" [attr.aria-label]="value() + ' of 5 stars'">{{ stars() }}</span> <button type="button" (click)="changed.emit(value() + 1)" [disabled]="value() === 5">Better</button>\`,
})
export class Rating {
  readonly value = input(0);
  readonly changed = output<number>();
  protected readonly stars = computed(() => '*'.repeat(this.value()).padEnd(5, '-'));
}

@Component({ selector: 'app-root', imports: [Rating], template: \`<app-rating [value]="rating()" (changed)="rating.set($event)" />\` })
export class App { protected readonly rating = signal(3); }`,
      output: `***-- [Better]
→ click "Better"
****- [Better]
→ click "Better"
***** [Better] (disabled)`,
      runnable: true,
      steps: [
        '`computed` replaces `ngOnChanges` and the additional field.',
        'The strategy, `standalone` and the suffix "Component" are no longer necessary.',
        'The public interface is recognisable at first glance: one input, one output.',
      ],
    },
    {
      title: 'Automatic rules',
      level: 'intermediate',
      language: 'javascript',
      filename: 'eslint.config.js',
      code: `import angular from 'angular-eslint';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.strictTypeChecked, ...angular.configs.tsRecommended],
    languageOptions: { parserOptions: { projectService: true } },
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'app', style: 'kebab-case' }],
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/no-empty-lifecycle-method': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
    rules: { '@angular-eslint/template/prefer-control-flow': 'error', '@angular-eslint/template/no-any': 'error' },
  },
);`,
      output: `src/app/orders/order-list.html
  4:3   error  Use built-in control flow instead of directive ngFor            @angular-eslint/template/prefer-control-flow
  9:5   error  click must be accompanied by either keyup, keydown or keypress   @angular-eslint/template/click-events-have-key-events
src/app/orders/order-list.ts
  21:5  error  Promises must be awaited, or explicitly ignored with "void"      @typescript-eslint/no-floating-promises`,
      steps: [
        '`ng add angular-eslint` sets up the basis. The packages are not part of this platform.',
        'Rules replace discussions in the review. There, the topic is then content rather than form.',
        'The accessibility rules for templates find missing labels and clickable `div` elements.',
        'Formatting is the task of Prettier. Do not let both tools regulate the same thing.',
      ],
    },
    {
      title: 'Dividing a component that is too large',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Service, computed, inject, input, output, signal } from '@angular/core';

export interface Order { readonly id: number; readonly customer: string; readonly total: number; readonly paid: boolean; }

/** Rules without Angular: simple to test. */
export const openAmount = (orders: readonly Order[]): number => orders.filter((o) => !o.paid).reduce((sum, o) => sum + o.total, 0);

/** State and processes. */
@Service()
export class OrderStore {
  private readonly all = signal<readonly Order[]>([{ id: 1, customer: 'Asha', total: 40, paid: false }, { id: 2, customer: 'Ben', total: 15, paid: false }]);
  readonly orders = this.all.asReadonly();
  readonly open = computed(() => openAmount(this.all()));
  pay(id: number): void { this.all.update((list) => list.map((o) => (o.id === id ? { ...o, paid: true } : o))); }
}

/** Display only: data in, event out. */
@Component({ selector: 'app-order-row', template: \`{{ order().customer }}: {{ order().total }} € @if (order().paid) { paid } @else { <button type="button" (click)="pay.emit()" [attr.aria-label]="'Pay order of ' + order().customer">Pay {{ order().customer }}</button> }\` })
export class OrderRow { readonly order = input.required<Order>(); readonly pay = output<void>(); }

/** The page connects the parts. */
@Component({
  selector: 'app-root',
  imports: [OrderRow],
  template: \`@for (o of store.orders(); track o.id) { <p><app-order-row [order]="o" (pay)="store.pay(o.id)" /></p> } <p>open: {{ store.open() }} €</p>\`,
})
export class App { protected readonly store = inject(OrderStore); }`,
      output: `Asha: 40 € [Pay Asha]
Ben: 15 € [Pay Ben]
open: 55 €
→ click "Pay Asha"
Asha: 40 € paid
open: 15 €`,
      runnable: true,
      steps: [
        'Four parts, each with one task: rule, state, display and page.',
        '`openAmount` can be tested without Angular, `OrderRow` without a store.',
        'The division is worthwhile when a component has several reasons to change. A component with 40 lines does not need it.',
        'Do not divide mechanically by number of lines, but by tasks.',
      ],
    },
  ],
  lineByLine: [
    { code: 'readonly user = input.required<User>()', note: 'Public interface, not reassignable.' },
    { code: 'protected', note: 'Only for the template and the class.' },
    { code: 'host: { \'[class.active]\': ... }', note: 'Instead of `@HostBinding`.' },
    { code: 'projectService: true', note: 'Rules with type information.' },
  ],
  realWorld: [
    'This platform follows these rules (see `CLAUDE.md` in the repository).',
    'Teams record deviations in a short document.',
    'Migration schematics convert old notations automatically.',
  ],
  mistakes: [
    { mistake: 'Enforcing new rules in the whole project in one day.', fix: 'Huge pull requests and conflicts. Proceed step by step.' },
    { mistake: 'Comments on formatting in the review.', fix: 'Let Prettier do it.' },
    { mistake: 'Switching off `strict` for convenience.', fix: 'Errors move to production.' },
    { mistake: 'Following rules without knowing the reason.', fix: 'Justify them, and permit exceptions with a reason.' },
  ],
  bestPractices: [
    'Follow the official style guide, and deviate only deliberately.',
    'Small components with one task.',
    'Keep logic outside of components.',
    'Let tools check what tools can check.',
    'Update Angular regularly.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the Angular style guide?', answer: 'The official collection of recommendations for naming, structure and style of Angular code. It was shortened in 2025 to the essential points. The most important rule is to be consistent within a project.' },
    { level: 'beginner', question: 'How do you name files and classes in current Angular projects?', answer: 'Files with hyphens after their content, such as `user-profile.ts`, with the template `user-profile.html` and the test `user-profile.spec.ts`. The class is called `UserProfile`. The suffixes `.component` and `Component` are no longer usual since version 20, but existing projects may keep them consistently.' },
    { level: 'intermediate', question: 'Why do you use protected for members that the template uses?', answer: 'It shows that they do not belong to the public interface of the component. Others cannot use them by accident, and they can be changed without affecting anybody. `private` would not be possible, since the template would not have access. Inputs and outputs remain public.' },
    { level: 'intermediate', question: 'Which tools support consistent code?', answer: 'TypeScript in strict mode with `strictTemplates` for types, ESLint with `angular-eslint` for errors and patterns including accessibility, and Prettier for formatting. They run in the editor, before the commit and in the pipeline, so that nothing is merged without being checked.' },
    { level: 'advanced', question: 'When is it right to break a best practice?', answer: 'If its reason does not apply or the disadvantage is greater. Example: separating display and logic makes a small form with one use more complicated. Or code is repeated deliberately because two topics are to remain independent. The requirement is that you can name the reason for the rule and for the deviation and record it, so that the next person does not "correct" it. If exceptions accumulate, the rule itself should be reconsidered. Security, accessibility and type safety are exceptions to this: there, I would set the bar very high.' },
    { level: 'scenario', question: 'You join a team whose project contains three styles: modules with decorators, standalone with decorators, and signals. How do you suggest proceeding?', answer: 'Agree on the target together and write it down on one page with examples. New and changed components follow the target. For the existing ones, use the official schematics, topic by topic, each in a separate pull request without other changes. Lint rules prevent the old style in folders that have already been converted. Order by benefit: first frequently changed areas, while stable old ones may wait. Show the progress with a number. Mixed forms work technically, so there is no need to hurry, and product work continues in parallel.' },
    { level: 'production', question: 'After switching on strictTypeChecked, the lint run reports 4,800 errors. Management asks whether this is worth it. What do you answer and do?', answer: 'Take a sample of 50 reports and determine how many are real errors, such as unawaited promises or wrong `null` assumptions, and compare with recent incidents. This gives a comprehensible reason. Then do not block: record the current state as a baseline, forbid new violations, and reduce the old ones gradually. Order the rules by benefit: `no-floating-promises` and `no-unsafe-*` first, matters of style later or not at all. Correct automatically what is possible. Each team reduces a fixed number per week in the files it touches. After a month, compare the number of errors in production and report it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Checking a component', task: 'Check one of your components against ten rules from this lesson.', expected: 'For every deviation, there is a correction or a reason.' },
    { level: 'intermediate', title: 'Dividing', task: 'Divide a component with more than 300 lines into rule, state and display.', expected: 'The rule is tested without `TestBed`.' },
    { level: 'advanced', title: 'Setting up tools', task: 'Set up ESLint and Prettier with a check in the pipeline and a baseline for old violations.', expected: 'New violations stop the merge, old ones do not.' },
  ],
  quiz: [
    { question: 'What is the most important rule of the style guide?', options: ['Always use signals', 'Consistency within the project', 'No file over 100 lines', 'Always write tests first'], answer: 1, explanation: 'Uniform code is more important than any single rule.' },
    { question: 'How is the file of a component called today?', options: ['UserProfile.component.ts', 'userProfile.ts', 'user-profile.ts', 'component-user.ts'], answer: 2, explanation: 'With hyphens, without a suffix.' },
    { question: 'Who takes care of the formatting?', options: ['The review', 'Angular', 'Prettier', 'TypeScript'], answer: 2, explanation: 'Then nobody has to discuss it.' },
  ],
  diagrams: [],
};
