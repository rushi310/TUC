import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'contentchild',
  title: 'ContentChild',
  level: 'intermediate',
  minutes: 25,
  summary: 'Finding content that a parent has passed into your component, with contentChild() and contentChildren(), and building flexible components with it.',

  definition: [
    '`contentChild()` searches for an element, a directive or a component in the content that was written between the tags of your component. `contentChildren()` returns all.',
    'The difference from `viewChild` is the place: `viewChild` searches in your own template, and `contentChild` in what others pass in.',
  ],
  why: [
    'A component can thus find out what it contains, for example whether an icon was passed or how many tabs there are.',
    'It can display passed-in templates several times and at places of its choice.',
  ],
  internals: [
    'The content belongs to the parent: its expressions are evaluated there, and the styles of the parent apply.',
    'Results are available from `ngAfterContentInit` on, and so before `ngAfterViewInit`.',
    '`contentChild` also searches in nested elements by default. `contentChildren` searches only direct children. With `{ descendants: true }`, it searches deeper.',
    'It does not search in the templates of other components that are contained in the content.',
    'Results are signals and change when content in `@if` or `@for` appears.',
    'An `<ng-template>` in the content is not displayed by itself. You find it through a directive and display it with `NgTemplateOutlet`.',
  ],
  syntax: [
    {
      title: 'Queries for content',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Directive, ElementRef, TemplateRef, contentChild, contentChildren, inject } from '@angular/core';

@Directive({ selector: '[appIcon]' })
export class Icon {}

@Directive({ selector: 'ng-template[appRow]' })
export class RowTemplate { readonly template = inject<TemplateRef<{ $implicit: string }>>(TemplateRef); }

@Component({ selector: 'app-card', template: '<ng-content />' })
export class Card {
  readonly icon = contentChild(Icon);                                        // Icon | undefined
  readonly heading = contentChild.required<ElementRef<HTMLElement>>('title');   // by template variable
  readonly row = contentChild(RowTemplate);
  readonly direct = contentChildren(Icon);                                   // only direct children
  readonly all = contentChildren(Icon, { descendants: true });               // also nested
}

@Component({
  selector: 'app-demo',
  imports: [Card, Icon, RowTemplate],
  template: \`
    <app-card>
      <h2 #title>Title</h2>
      <span appIcon>★</span>
      <ng-template appRow let-value>{{ value }}</ng-template>
    </app-card>
  \`,
})
export class Demo {}`,
    },
  ],
  examples: [
    {
      title: 'Reacting to what was passed in',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, computed, contentChild, contentChildren } from '@angular/core';

@Directive({ selector: '[appIcon]' })
export class Icon {}

@Component({ selector: 'app-step', template: '<p><ng-content /></p>' })
export class Step {}

@Component({
  selector: 'app-steps',
  template: \`
    <p>{{ summary() }}</p>
    <ng-content />
  \`,
})
export class Steps {
  private readonly icon = contentChild(Icon);
  private readonly steps = contentChildren(Step);
  protected readonly summary = computed(() => this.steps().length + ' steps, ' + (this.icon() ? 'with' : 'without') + ' icon');
}

@Component({
  selector: 'app-root',
  imports: [Steps, Step, Icon],
  template: \`
    <app-steps><b appIcon>★</b><app-step>Read</app-step><app-step>Practise</app-step></app-steps>
    <app-steps><app-step>Only one</app-step></app-steps>
  \`,
})
export class App {}`,
      output: `2 steps, with icon
★
Read
Practise
1 steps, without icon
Only one`,
      runnable: true,
      steps: [
        'The parent writes the content between the tags.',
        '`contentChildren(Step)` counts the steps, and `contentChild(Icon)` finds out whether an icon is there.',
        'The result can be used in `computed`, like every signal.',
        'The component does not have to ask the user for the number.',
      ],
    },
    {
      title: 'A list with rows of your own design',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { NgTemplateOutlet } from '@angular/common';
import { Component, Directive, TemplateRef, contentChild, inject, input, signal } from '@angular/core';

interface RowContext<T> { $implicit: T; index: number; }

@Directive({ selector: 'ng-template[appRow]' })
export class RowTemplate<T> {
  readonly rows = input.required<readonly T[]>({ alias: 'appRow' });        // only for deriving the type
  readonly template = inject<TemplateRef<RowContext<T>>>(TemplateRef);

  // So the compiler knows the type of let-variables
  static ngTemplateContextGuard<T>(_dir: RowTemplate<T>, _ctx: unknown): _ctx is RowContext<T> { return true; }
}

@Component({
  selector: 'app-data-list',
  imports: [NgTemplateOutlet],
  template: \`
    @for (item of items(); track $index; let i = $index) {
      @if (row(); as r) {
        <ng-container [ngTemplateOutlet]="r.template" [ngTemplateOutletContext]="{ $implicit: item, index: i }" />
      } @else {
        <p>{{ item }}</p>
      }
    } @empty { <p>No entries</p> }
  \`,
})
export class DataList<T> {
  readonly items = input.required<readonly T[]>();
  protected readonly row = contentChild(RowTemplate<T>);
}

@Component({
  selector: 'app-root',
  imports: [DataList, RowTemplate],
  template: \`
    <app-data-list [items]="['simple', 'list']" />
    <app-data-list [items]="users()">
      <ng-template [appRow]="users()" let-user let-i="index">
        <p>{{ i + 1 }}. {{ user.name }} ({{ user.age }})</p>
      </ng-template>
    </app-data-list>
    <button type="button" (click)="users.set([])">Clear</button>
  \`,
})
export class App { protected readonly users = signal([{ name: 'Asha', age: 30 }, { name: 'Ravi', age: 25 }]); }`,
      output: `simple
list
1. Asha (30)
2. Ravi (25)
[Clear]
→ click "Clear"
No entries`,
      runnable: true,
      steps: [
        'The list knows loops and the empty state. The user determines the appearance of a row.',
        'The directive marks the template and gives access to its `TemplateRef`.',
        '`let-user` receives `$implicit`, and `let-i="index"` the value of that name.',
        'Through `ngTemplateContextGuard`, `user.name` is checked. Without it, `user` would be `any`.',
        'If no template was passed, there is a default display.',
      ],
    },
    {
      title: 'Coordinating children: a toolbar with arrow keys',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, ElementRef, computed, contentChildren, inject, input, signal } from '@angular/core';

@Directive({
  selector: 'button[appTool]',
  host: { type: 'button', '[attr.tabindex]': 'bar.isActive(this) ? 0 : -1', '(focus)': 'bar.activate(this)' },
})
export class Tool {
  readonly appTool = input.required<string>();
  protected readonly bar = inject(Toolbar);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  focus(): void { this.element.focus(); }
}

@Component({
  selector: 'app-toolbar',
  host: {
    role: 'toolbar',
    '[attr.aria-label]': 'label()',
    '(keydown.arrowright)': 'move(1)',
    '(keydown.arrowleft)': 'move(-1)',
  },
  template: '<ng-content />',
})
export class Toolbar {
  readonly label = input.required<string>();
  private readonly tools = contentChildren(Tool, { descendants: true });
  private readonly chosen = signal<Tool | undefined>(undefined);

  // If the active tool was removed, the first one takes over
  private readonly active = computed(() => {
    const tools = this.tools();
    const chosen = this.chosen();
    return chosen && tools.includes(chosen) ? chosen : tools[0];
  });
  isActive(tool: Tool): boolean { return this.active() === tool; }
  activate(tool: Tool): void { this.chosen.set(tool); }

  protected move(step: number): void {
    const tools = this.tools();
    const index = tools.indexOf(this.active()!);
    tools[(index + step + tools.length) % tools.length]?.focus();
  }
}

@Component({
  selector: 'app-root',
  imports: [Toolbar, Tool],
  template: \`
    <app-toolbar label="Format">
      <button appTool="bold">Bold</button>
      @if (showItalic()) { <span><button appTool="italic">Italic</button></span> }
      <button appTool="link">Link</button>
    </app-toolbar>
    <button type="button" (click)="report()">Report</button>
    <button type="button" (click)="showItalic.set(false)">Hide italic</button>
  \`,
})
export class App {
  protected readonly showItalic = signal(true);
  protected report(): void {
    const tools = [...document.querySelectorAll<HTMLButtonElement>('[role=toolbar] button')];
    const press = (key: string) => {
      const from = tools.find((t) => t.tabIndex === 0)!;
      from.focus();
      from.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      console.log(key, '→ focus on', document.activeElement?.textContent);
    };
    press('ArrowLeft');
  }
}`,
      output: `[Bold] [Italic] [Link] [Report] [Hide italic]
→ click "Report"
console: ArrowLeft → focus on Link
→ click "Hide italic"
[Bold] [Link] [Report] [Hide italic]
→ click "Report"
console: ArrowLeft → focus on Bold`,
      runnable: true,
      steps: [
        'Only one button can be reached with Tab (`tabindex="0"`). Within the bar, you move with the arrow keys. This is the recommended pattern for toolbars.',
        'The bar knows all its buttons, even those nested in `<span>`, because `descendants: true` is set.',
        'If a button disappears through `@if`, the list changes, and `active` falls back to the first one if necessary.',
        'The order always corresponds to the order in the template.',
        'In practice, use Angular Aria or `FocusKeyManager` from the CDK, which also handle Home, End and right-to-left languages.',
      ],
    },
  ],
  lineByLine: [
    { code: 'contentChildren(Step)', note: 'Only direct children, in the order of the content.' },
    { code: '{ descendants: true }', note: 'Also searches in nested elements.' },
    { code: 'inject(TemplateRef)', note: 'In a directive on `<ng-template>`: the template.' },
    { code: 'ngTemplateContextGuard', note: 'Tells the compiler the types of the `let-` variables.' },
  ],
  realWorld: [
    'Tables of component libraries: columns are defined by templates in the content.',
    'Tabs, accordions, menus and radio groups find their entries in this way.',
    'Form field components find the `input` inside and connect label and error text with it.',
  ],
  mistakes: [
    { mistake: 'Searching with `viewChild` for content passed in.', fix: 'Use `contentChild`.' },
    { mistake: '`contentChildren` does not find nested entries.', fix: 'Set `descendants: true`.' },
    { mistake: 'Searching by a CSS class or tag name.', fix: 'This is not possible. Use a directive or a template variable.' },
    { mistake: 'The directive is missing in `imports` of the parent.', fix: 'Then the query finds nothing, without an error. Export and import them together.' },
    { mistake: 'Reading results in the constructor.', fix: 'They are available from `ngAfterContentInit` on, or in `computed` and effects.' },
  ],
  bestPractices: [
    'Give content that you search for its own directive. This is clearer than a template variable.',
    'Offer a default display if a template is missing.',
    'Type template contexts.',
    'If the children need the parent, let them inject it, instead of writing into them.',
    'Offer directives that belong together as one array for importing.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between viewChild and contentChild?', answer: '`viewChild` searches in the component\'s own template. `contentChild` searches in the content that the parent has written between the tags of the component and that is displayed with `<ng-content>`. Content is available earlier: from `ngAfterContentInit` on, while view results follow from `ngAfterViewInit` on.' },
    { level: 'beginner', question: 'What can you search for with contentChild?', answer: 'For a component or directive class, for a template variable such as `#title`, or for something that is provided at an element, such as a token. Not possible are CSS selectors. If you want to mark any element, write a small empty directive, such as `[appIcon]`, and search for it.' },
    { level: 'intermediate', question: 'What does the descendants option change in contentChildren?', answer: 'By default, `contentChildren` finds only direct children of the component in the content. With `descendants: true`, it also finds those in nested elements, such as a `<div>` for layout. `contentChild` for a single result searches deeply by default. The search never goes into the templates of other components, only through what is written in the parent template.' },
    { level: 'intermediate', question: 'How do you let users of your component define how each row looks?', answer: 'The user passes an `<ng-template>` with a directive. The component finds it with `contentChild`, and displays it per row with `NgTemplateOutlet` and a context: `{ $implicit: item, index }`. In the template, the user receives the values with `let-item`. With `ngTemplateContextGuard` the variables are typed. If the template is missing, a default is shown.' },
    { level: 'advanced', question: 'How do contentChildren results behave with @if and @for, and how do you keep selection state consistent?', answer: 'The result is a signal, which is calculated again when views appear, disappear or move, and the order corresponds to the template. A selection stored as an index then points to the wrong element after a change. So store the identity, the instance or an id, and derive the valid selection with `computed`: if the chosen one is no longer present, take the first. Do not correct it in an effect, because for a short time a wrong state would exist. The children read the derived signal, and all update in one pass.' },
    { level: 'scenario', question: 'Your form field component should link its label to whatever input the user projects. How do you build it?', answer: 'Write a directive with the selector `input[appField], textarea[appField], select[appField]` that creates an id if none exists, and offers signals for the state. The field component finds it with `contentChild.required`, sets `for` at the label and shows error text. The directive sets `aria-describedby` and `aria-invalid` in `host`, by injecting the field component. If the input is missing, a clear error should appear in development mode. Server rendering needs ids that are the same on both sides. Test with a screen reader and axe.' },
    { level: 'production', question: 'When would you choose a configuration input over content queries for a table component?', answer: 'An input such as `columns: ColumnDef[]` is good for simple, uniform tables: it is short, can be created from data and is easily tested. Templates in the content are better if cells contain components, links or actions, since functions that return HTML would be a step backwards. A combination is common: a list of columns for title, sorting and format, plus optional templates for individual columns. Think of the users: each additional way must be documented and kept stable. Start with the simplest that covers the known cases.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Card', task: 'Build a card that displays a line under its footer only if a footer was passed.', expected: 'It reacts when the footer appears through `@if`.' },
    { level: 'intermediate', title: 'Selectable list', task: 'Build a list in which the user determines the row and a text for the empty state by templates.', expected: 'Both are optional, and the row is typed.' },
    { level: 'advanced', title: 'Table with columns', task: 'Build a table whose columns are defined by `<ng-template appColumn="name">`.', expected: 'The order follows the template, and columns can be switched on and off.' },
  ],
  quiz: [
    { question: 'Where does contentChild search?', options: ['In the own template', 'In the content passed in by the parent', 'On the whole page', 'In the service'], answer: 1, explanation: 'For the own template there is viewChild.' },
    { question: 'What does contentChildren find by default?', options: ['All levels', 'Only direct children', 'Only the first', 'Nothing'], answer: 1, explanation: 'Deeper ones are found with descendants: true.' },
    { question: 'How do you display a passed ng-template?', options: ['With innerHTML', 'With NgTemplateOutlet', 'It appears by itself', 'With *ngIf'], answer: 1, explanation: 'You pass it the template and a context.' },
  ],
  diagrams: [],
};
