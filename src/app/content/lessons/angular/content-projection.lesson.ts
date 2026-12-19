import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'content-projection',
  title: 'Content Projection',
  level: 'intermediate',
  minutes: 25,
  summary: 'Passing content into a component: one or several slots, select, ngProjectAs, and templates for content that should only exist under a condition.',

  definition: [
    'Content projection means that a component takes over content from its parent and displays it at a place of its choice.',
    'The place is marked with `<ng-content>`. With several such places and `select`, parts of the content are distributed.',
  ],
  why: [
    'Frames such as cards, dialogs and page layouts are the same everywhere, while the content is different.',
    'With inputs alone you could only pass texts, but no buttons, links or components.',
  ],
  internals: [
    'The content is created by the parent and belongs to it: bindings and events refer to the parent.',
    'It is created even if the component does not display it, for example because `<ng-content>` is in an `@if` that is false. It then exists but is not in the page.',
    '`select` accepts simple CSS selectors: element, attribute, class or a combination. What fits no slot lands in the one without `select`.',
    'Only direct children of the component are distributed. A nested element cannot be selected.',
    '`ngProjectAs` lets an element, usually `<ng-container>`, count as something else for the choice.',
    'For content that should really be created only when needed, or several times, the parent passes an `<ng-template>`.',
  ],
  syntax: [
    {
      title: 'One and several slots',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component } from '@angular/core';

@Component({
  selector: 'app-card',
  template: \`
    <header><ng-content select="[cardTitle]" /></header>
    <div class="body"><ng-content /></div>                    <!-- everything else -->
    <footer><ng-content select="[cardActions]" /></footer>
  \`,
})
export class Card {}

@Component({
  selector: 'app-demo',
  imports: [Card],
  template: \`
    <app-card>
      <h2 cardTitle>CSS Grid</h2>
      <p>Layout in two dimensions.</p>
      <button type="button" cardActions>Start</button>
      <ng-container ngProjectAs="[cardActions]"> or <a href="/more">more</a></ng-container>
    </app-card>
  \`,
})
export class Demo {}`,
    },
  ],
  examples: [
    {
      title: 'A frame for different content',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-panel',
  template: \`
    <h2>{{ heading() }}</h2>
    <ng-content />
    <p>— end of {{ heading() }} —</p>
  \`,
})
export class Panel { readonly heading = input.required<string>(); }

@Component({
  selector: 'app-root',
  imports: [Panel],
  template: \`
    <app-panel heading="Counter">
      <p>Count: {{ count() }}</p>
      <button type="button" (click)="count.set(count() + 1)">Plus</button>
    </app-panel>
    <app-panel heading="Note"><p>Only text</p></app-panel>
  \`,
})
export class App { protected readonly count = signal(0); }`,
      output: `Counter
Count: 0
[Plus]
— end of Counter —
Note
Only text
— end of Note —
→ click "Plus"
Count: 1`,
      runnable: true,
      steps: [
        'Everything between `<app-panel>` and `</app-panel>` appears at the place of `<ng-content />`.',
        '`count()` and the click belong to `App`, although they are displayed within the panel.',
        'The panel knows nothing of the counter and can be used for anything.',
      ],
    },
    {
      title: 'Several slots and ngProjectAs',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component } from '@angular/core';

@Component({
  selector: 'app-message',
  template: \`
    <p>TITLE: <ng-content select="h3" /></p>
    <p>TEXT: <ng-content /></p>
    <p>ACTIONS: <ng-content select="[action]" /></p>
  \`,
})
export class Message {}

@Component({
  selector: 'app-root',
  imports: [Message],
  template: \`
    <app-message>
      <button type="button" action>Repeat</button>
      <span>The payment failed.</span>
      <h3>Error</h3>
      <div><button type="button" action>Nested</button></div>
      <ng-container ngProjectAs="[action]"><a href="/help">Help</a></ng-container>
    </app-message>
  \`,
})
export class App {}`,
      output: `TITLE:
Error
TEXT: The payment failed.
[Nested]
ACTIONS: [Repeat] Help`,
      runnable: true,
      steps: [
        'The order in the parent does not matter. The component determines the places.',
        'The title is chosen by its element, and the actions by an attribute.',
        'The nested button stands in a `<div>`, so it is not a direct child. The whole `<div>` lands in the standard slot.',
        '`<ng-container ngProjectAs="[action]">` brings a link to the actions without needing an additional element or the attribute.',
      ],
    },
    {
      title: 'Content only when it is needed',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { NgTemplateOutlet } from '@angular/common';
import { Component, Directive, TemplateRef, contentChild, inject, input, signal } from '@angular/core';

@Component({ selector: 'app-expensive', template: '<p>statistics</p>' })
export class Expensive {
  constructor() { console.log('created'); }
  ngOnDestroy(): void { console.log('destroyed'); }
}

// With ng-content: the content always exists
@Component({
  selector: 'app-fold-content',
  template: \`
    <button type="button" (click)="open.set(!open())">{{ label() }}</button>
    @if (open()) { <ng-content /> }
  \`,
})
export class FoldContent {
  readonly label = input.required<string>();
  protected readonly open = signal(false);
}

// With a template: the content arises only when opened
@Directive({ selector: 'ng-template[appLazy]' })
export class Lazy { readonly template = inject(TemplateRef); }

@Component({
  selector: 'app-fold-template',
  imports: [NgTemplateOutlet],
  template: \`
    <button type="button" (click)="open.set(!open())">{{ label() }}</button>
    @if (open()) { <ng-container [ngTemplateOutlet]="content().template" /> }
  \`,
})
export class FoldTemplate {
  readonly label = input.required<string>();
  protected readonly content = contentChild.required(Lazy);
  protected readonly open = signal(false);
}

@Component({
  selector: 'app-root',
  imports: [FoldContent, FoldTemplate, Lazy, Expensive],
  template: \`
    <app-fold-content label="Content"><app-expensive /></app-fold-content>
    <app-fold-template label="Template"><ng-template appLazy><app-expensive /></ng-template></app-fold-template>
  \`,
})
export class App {}`,
      output: `console: created
[Content] [Template]
→ click "Content"
[Content]
statistics
[Template]
→ click "Content"
[Content] [Template]
→ click "Template"
console: created
statistics
→ click "Template"
console: destroyed`,
      runnable: true,
      steps: [
        '"created" is logged at the start, before anything is open. This is the projected component.',
        'Opening and closing the first one creates and destroys nothing. The state is kept.',
        'In the second, the component arises when opening and is destroyed when closing.',
        'So choose a template if the content is expensive, sends requests or is to begin anew each time.',
        'For tabs and dialogs, this difference is decisive.',
      ],
    },
  ],
  lineByLine: [
    { code: '<ng-content select="[cardTitle]" />', note: 'A slot for elements with this attribute.' },
    { code: '<ng-content />', note: 'Everything that fits no other slot.' },
    { code: 'ngProjectAs="[cardActions]"', note: 'Counts as if it had this attribute.' },
    { code: 'contentChild.required(Lazy)', note: 'Finds the passed template.' },
  ],
  realWorld: [
    'Cards, dialogs, page frames and form fields of every component library use slots.',
    'Angular Material: `<mat-card-title>` and `<mat-dialog-actions>` are selectors for slots.',
    'In React, `children` does the same, and in web components it is `<slot>`.',
  ],
  mistakes: [
    { mistake: 'Believing that projected content is created only when displayed.', fix: 'It always exists. Use a template with a directive, or `@defer` in the parent.' },
    { mistake: 'Selecting nested elements.', fix: 'Only direct children count. Put the attribute on the outer element.' },
    { mistake: 'Wrapping content in `@if` and losing the slot.', fix: 'Angular warns if a block with several root elements fits no slot. Put one element in the block, or use `ngProjectAs`.' },
    { mistake: 'Styling projected content from the component.', fix: 'It carries the styles of the parent. Style the frame around it, or pass CSS variables.' },
    { mistake: 'Duplicating `<ng-content />` in `@if` and `@else`.', fix: 'Content exists only once, so it appears only at one place. Use a template.' },
  ],
  bestPractices: [
    'Use slots as soon as more than a plain text is needed.',
    'Choose selectors with attributes and a prefix.',
    'Keep the number of slots small, and document them.',
    'Offer defaults for empty slots.',
    'Templates for content that is expensive or repeated.',
  ],
  interview: [
    { level: 'beginner', question: 'What is content projection in Angular?', answer: 'A component takes over content that the parent writes between its tags and displays it at the place of `<ng-content>`. So frames such as cards or dialogs can be built for any content. The content remains under the control of the parent: its bindings and events refer to the parent.' },
    { level: 'beginner', question: 'How do you create multiple slots in a component?', answer: 'With several `<ng-content select="…">`. `select` contains a simple CSS selector, such as `[cardTitle]`, `h2` or `.actions`. Elements of the parent that match it are displayed there. Everything else goes into the `<ng-content>` without `select`, and if there is none, it is not displayed.' },
    { level: 'intermediate', question: 'What is ngProjectAs for?', answer: 'It determines for which selector an element counts during distribution. This is needed for `<ng-container>`, which has no own attribute in the page, or if several elements without a wrapper are to be put into one slot: `<ng-container ngProjectAs="[actions]">…</ng-container>`. The value must correspond to the selector and is fixed, not a binding.' },
    { level: 'intermediate', question: 'Is projected content created when ng-content sits inside an @if that is false?', answer: 'Yes. The parent creates the content regardless of whether the component displays it. Components in it run through their constructor and `ngOnInit` and may send requests. Only their elements are not in the page. If it is to arise only when needed, pass an `<ng-template>` and display it with `NgTemplateOutlet`.' },
    { level: 'advanced', question: 'Compare content projection, template outlets and dynamic components for building a dialog.', answer: 'Projection is the simplest: the dialog is in the template of the parent, and the content has access to its state. It exists all the time, though. A template is created only when opening, keeps the access to the parent and may receive a context. Dynamic components suit dialogs that are opened from a service, without any place in a template: content and data are passed in code, with less type checking in the template. Libraries often support all three. For a dialog in a single page, projection in a native `<dialog>` with `@if` at the parent is enough.' },
    { level: 'scenario', question: 'A tab component sends the requests of all ten tabs when the page opens. Explain why and fix it.', answer: 'The contents are projected with `<ng-content>`, so all are created immediately, including their components and resources, even if hidden. Solution: pass each content as an `<ng-template>` that the tab displays only when active. If the state should be kept after the first opening, create it the first time and then hide it with `hidden`. Alternatively the parent can use `@defer (when active)`. In the Network panel, check that only one request remains at the start. Consider also preloading on hovering.' },
    { level: 'production', question: 'How do you document and protect slots in a shared component library?', answer: 'Slots are part of the public interface: name, permitted content, behaviour if empty. Offer small directives instead of bare attributes, so that the compiler reports a missing import and editors suggest them. In development mode, the component can check with `contentChild` whether a necessary part is missing and warn. Examples show the normal case and the empty one. Renaming a slot is a breaking change that no compiler notices, so keep the old selector for a time: `select="[title], [cardTitle]"`. Visual tests cover long texts and missing parts.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Page frame', task: 'Build a frame with slots for heading, content and a side column.', expected: 'Two pages use it with different content.' },
    { level: 'intermediate', title: 'Dialog', task: 'Build a dialog with the slots title, content and actions, on the basis of `<dialog>`.', expected: 'Several elements come into the actions through `ngProjectAs`.' },
    { level: 'advanced', title: 'Lazy tabs', task: 'Build tabs whose content is created only at the first opening and then kept.', expected: 'You prove it with console output in the constructor.' },
  ],
  quiz: [
    { question: 'To whom do bindings in projected content belong?', options: ['To the component with ng-content', 'To the parent that wrote it', 'To the root component', 'To nobody'], answer: 1, explanation: 'Only the place of display is determined by the component.' },
    { question: 'Which elements can select distribute?', options: ['All nested ones', 'Only direct children', 'Only components', 'Only text'], answer: 1, explanation: 'Nested elements move together with their outer element.' },
    { question: 'How is content created only when it is displayed?', options: ['ng-content in @if', 'An ng-template with NgTemplateOutlet', 'hidden', 'ngProjectAs'], answer: 1, explanation: 'Projected content always exists, whether visible or not.' },
  ],
  diagrams: [],
};
