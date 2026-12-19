import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'ng-content',
  title: 'ng-content',
  level: 'intermediate',
  minutes: 20,
  summary: 'The element <ng-content> in detail: the default slot, replacement content when nothing is passed, and the limits you should know.',

  definition: [
    '`<ng-content>` is a placeholder in a template. When compiling, Angular replaces it with instructions that insert the content of the parent.',
    'It is not a real element: it does not appear in the page, and classes or directives on it have no effect.',
  ],
  why: [
    'It is the simplest tool for flexible components, and its limits explain many surprising results.',
    'Replacement content (fallback) saves additional inputs and conditions.',
  ],
  internals: [
    'Content between `<ng-content>` and `</ng-content>` is displayed if nothing was passed for this slot.',
    'An element can be displayed at one place only. If two slots without `select` exist, the last one gets everything.',
    'Content is moved and not copied. Therefore it cannot be repeated in `@for`.',
    'The slots are fixed at compile time. `select` cannot be a binding.',
    'Spaces and line breaks between tags can count as content. Angular removes pure whitespace with line breaks by default, so `<app-x>\\n</app-x>` counts as empty.',
    'If a condition in the parent (`@if`) yields nothing, the slot still counts as filled, and the replacement does not appear.',
  ],
  syntax: [
    {
      title: 'Default slot, named slot, replacement',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: \`
    <ng-content select="[icon]">📭</ng-content>              <!-- replacement if no icon was passed -->
    <p><ng-content>Nothing here yet</ng-content></p>
  \`,
})
export class EmptyState {}

@Component({
  selector: 'app-demo',
  imports: [EmptyState],
  template: \`
    <app-empty-state />
    <app-empty-state><span icon>🛒</span>Your cart is empty</app-empty-state>
  \`,
})
export class Demo {}`,
    },
  ],
  examples: [
    {
      title: 'Buttons with a default text',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, output } from '@angular/core';

@Component({
  selector: 'app-dialog-actions',
  template: \`
    <button type="button" (click)="cancelled.emit()"><ng-content select="[cancelText]">Cancel</ng-content></button>
    <button type="button" (click)="confirmed.emit()"><ng-content>OK</ng-content></button>
  \`,
})
export class DialogActions {
  readonly cancelled = output<void>();
  readonly confirmed = output<void>();
}

@Component({
  selector: 'app-root',
  imports: [DialogActions],
  template: \`
    <app-dialog-actions (confirmed)="log('confirmed 1')" />
    <app-dialog-actions (confirmed)="log('confirmed 2')"><strong>Delete</strong> 3 files</app-dialog-actions>
    <app-dialog-actions (cancelled)="log('back')"><span cancelText>Back</span>Continue</app-dialog-actions>
  \`,
})
export class App { protected log(text: string): void { console.log(text); } }`,
      output: `[Cancel] [OK] [Cancel] [Delete 3 files] [Back] [Continue]
→ click "OK"
console: confirmed 1
→ click "Back"
console: back`,
      runnable: true,
      steps: [
        'Without content, the replacement texts "Cancel" and "OK" appear.',
        'Each slot decides for itself whether its replacement is displayed.',
        'The content can contain markup, in contrast to a text input.',
      ],
    },
    {
      title: 'When is a slot considered empty?',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, contentChild, signal } from '@angular/core';

@Component({ selector: 'app-box', template: '<p>[<ng-content>empty</ng-content>]</p>' })
export class Box {}

// A more exact solution: ask whether a certain part is really there
@Directive({ selector: '[appBoxContent]' })
export class BoxContent {}

@Component({
  selector: 'app-exact-box',
  template: \`<p>[<ng-content />@if (!content()) { empty }]</p>\`,
})
export class ExactBox { protected readonly content = contentChild(BoxContent); }

@Component({
  selector: 'app-root',
  imports: [Box, ExactBox, BoxContent],
  template: \`
    <app-box />
    <app-box>
    </app-box>
    <app-box>text</app-box>
    <app-box>@if (show()) { <b>visible</b> }</app-box>
    <app-exact-box>@if (show()) { <b appBoxContent>visible</b> }</app-exact-box>
    <button type="button" (click)="show.set(true)">Show</button>
  \`,
})
export class App { protected readonly show = signal(false); }`,
      output: `[empty]
[empty]
[text]
[]
[ empty ]
[Show]
→ click "Show"
[visible]
[visible]`,
      runnable: true,
      steps: [
        'The first two boxes are empty. Pure line breaks do not count.',
        'The fourth box contains an `@if` block. For Angular, the slot is thus filled, even if the block displays nothing. So neither content nor replacement appears.',
        'The exact box asks with `contentChild` whether the marked content exists at this moment, and it reacts when that changes.',
        'This difference is a frequent cause of seemingly empty places.',
      ],
    },
    {
      title: 'Limits: only one place, no repetition',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { NgTemplateOutlet } from '@angular/common';
import { Component, Directive, TemplateRef, contentChild, inject, signal } from '@angular/core';

@Component({
  selector: 'app-twice',
  template: \`<p>first: <ng-content /></p> <p>second: <ng-content /></p>\`,
})
export class Twice {}

@Component({
  selector: 'app-loop',
  template: \`@for (n of [1, 2, 3]; track n) { <p>{{ n }}: <ng-content /></p> }\`,
})
export class Loop {}

// Solution: one place in a template that is inserted where it is needed
@Component({
  selector: 'app-responsive',
  imports: [NgTemplateOutlet],
  template: \`
    <ng-template #slot><ng-content /></ng-template>
    @if (wide()) { <p>column: <ng-container [ngTemplateOutlet]="slot" /></p> }
    @else { <p>menu: <ng-container [ngTemplateOutlet]="slot" /></p> }
  \`,
})
export class Responsive { readonly wide = signal(true); }

// Solution for repetition: the parent passes a template
@Directive({ selector: 'ng-template[appItem]' })
export class Item { readonly template = inject(TemplateRef); }

@Component({
  selector: 'app-repeat',
  imports: [NgTemplateOutlet],
  template: \`@for (n of [1, 2]; track n) { <p>{{ n }}: <ng-container [ngTemplateOutlet]="item().template" /></p> }\`,
})
export class Repeat { protected readonly item = contentChild.required(Item); }

@Component({
  selector: 'app-root',
  imports: [Twice, Loop, Responsive, Repeat, Item],
  template: \`
    <app-twice>A</app-twice>
    <app-loop>B</app-loop>
    <app-responsive #r>C</app-responsive>
    <app-repeat><ng-template appItem>D</ng-template></app-repeat>
    <button type="button" (click)="r.wide.set(false)">Narrow</button>
  \`,
})
export class App {}`,
      output: `first:
second: A
1:
2:
3: B
column: C
1: D
2: D
[Narrow]
→ click "Narrow"
menu: C`,
      runnable: true,
      steps: [
        'With two equal slots, only the last gets the content.',
        'In the loop, the content is moved from one round to the next. At the end it is only in the last one.',
        'If the place is to change, put a single `<ng-content>` into an `<ng-template>` and display this at the right place. The content is moved.',
        'If it is to appear several times, the parent must pass a template, from which Angular creates a new copy each time.',
      ],
    },
  ],
  lineByLine: [
    { code: '<ng-content>OK</ng-content>', note: 'With replacement content.' },
    { code: '<ng-content select="[icon]">📭</ng-content>', note: 'Named slot with its own replacement.' },
    { code: '<ng-template #slot><ng-content /></ng-template>', note: 'One slot that can be displayed at different places.' },
    { code: 'contentChild(BoxContent)', note: 'Finds out whether the content currently exists.' },
  ],
  realWorld: [
    'Default texts and icons in component libraries, which can be overwritten.',
    'Page frames in which the navigation is at the side or in a menu depending on the width.',
    'Wrapper components for the design system that only pass content on.',
  ],
  mistakes: [
    { mistake: 'A class on `<ng-content class="big">`.', fix: 'It has no effect. Put an element around it.' },
    { mistake: 'Two `<ng-content />` for phone and desktop.', fix: 'Use one in a template, or change only the layout with CSS.' },
    { mistake: 'A replacement together with `@if` in the parent.', fix: 'The slot counts as filled. Decide in the component with `contentChild`.' },
    { mistake: 'Deciding with `:empty` in CSS.', fix: 'Comments and spaces may disturb it. Check it in the test, or use a query.' },
    { mistake: '`[select]="name()"`.', fix: 'Slots are fixed. Use templates for a dynamic choice.' },
  ],
  bestPractices: [
    'Offer sensible replacement content.',
    'Exactly one slot without `select`.',
    'Change places with CSS instead of moving content.',
    'Use templates for repetition.',
    'Test the component with and without content.',
  ],
  interview: [
    { level: 'beginner', question: 'What does ng-content render if the parent passes nothing?', answer: 'Nothing, if it is empty. If there is something between `<ng-content>` and `</ng-content>`, this replacement content is displayed. Each slot decides for itself. So default texts or icons can be offered that the parent may replace. This has been possible since version 18.' },
    { level: 'beginner', question: 'Can you put a CSS class or a directive on ng-content?', answer: 'No, it has no effect. `<ng-content>` is only a placeholder for the compiler and does not exist in the page. Put an element such as `<div class="body">` around it, and style that. The projected elements themselves carry the styles of the parent.' },
    { level: 'intermediate', question: 'Why does only the last of two identical ng-content slots show the content?', answer: 'The parent creates the content exactly once, and a DOM element can only be at one place. Angular assigns each projected part to a slot, and for equal selectors the last wins. If you need it at alternating places, put a single `<ng-content>` into an `<ng-template>` and display it with `NgTemplateOutlet`. To display it several times, the parent has to pass a template.' },
    { level: 'intermediate', question: 'What is the difference between ng-content, ng-container and ng-template?', answer: '`<ng-content>` is the place for content of the parent. `<ng-container>` is a group without an element in the page, for example as a place for an outlet. `<ng-template>` is content that is not displayed by itself but can be created as often as desired. They are often combined: a template in the content is displayed with `<ng-container [ngTemplateOutlet]>`.' },
    { level: 'advanced', question: 'When does Angular treat a projection slot as empty, and why can fallback content fail to appear?', answer: 'This is decided according to the template of the parent, not according to what is currently displayed. If a node is assigned to the slot, such as a block `@if`, the slot counts as filled, even if the block is empty. Then neither content nor replacement is displayed. Comments do not count, nor does whitespace that is removed by the compiler, though this depends on `preserveWhitespaces`. If it should react to the real state, search with `contentChild` for a marker directive and display the replacement with `@if`.' },
    { level: 'scenario', question: 'A wrapper component should forward content to an inner component that has its own slots. How do you do this?', answer: 'In the template of the wrapper, write `<ng-content>` within the inner component: `<inner><ng-content /></inner>`. For named slots, the attribute has to be on a direct child of the inner one, for example `<ng-content select="[title]" ngProjectAs="[cardTitle]" />`, as the original attribute is not seen across the boundary. The replacement content of the inner slot then no longer appears, since `<ng-content>` counts as content. The wrapper needs its own replacement. Check first whether the wrapper is necessary or whether a directive is enough.' },
    { level: 'production', question: 'How do projected slots interact with server-side rendering and hydration?', answer: 'The server distributes the content just like the browser, so the HTML contains it at the right place, and hydration reuses it. Problems arise if the DOM is changed by hand, for example by moving projected elements with `appendChild`: then the structure does not fit, and Angular reports an error. Content which was projected but is displayed in no slot is missing from the HTML, and Angular creates it in the browser. Invalid HTML, such as a `<div>` in a `<p>` through a slot, is corrected by the browser and also destroys the match. So document which content is allowed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Empty state', task: 'Build a component for empty lists with icon, text and action, each with a replacement.', expected: 'Without content it is already useful.' },
    { level: 'intermediate', title: 'Experiment', task: 'Check for five kinds of content (space, comment, `@if`, `<ng-container>`, text) whether the replacement appears.', expected: 'A table with result and explanation.' },
    { level: 'advanced', title: 'Navigation', task: 'Build a page frame that shows the navigation in a column or a menu, depending on the width, with one slot.', expected: 'The state in the navigation is kept when switching, or you explain why not.' },
  ],
  quiz: [
    { question: 'What does <ng-content>OK</ng-content> display without passed content?', options: ['Nothing', 'OK', 'An error', 'ng-content'], answer: 1, explanation: 'This is the replacement content.' },
    { question: 'How often can projected content appear?', options: ['As often as desired', 'Exactly at one place', 'Once per slot', 'Twice'], answer: 1, explanation: 'For repetition, you need a template.' },
    { question: 'Does <ng-content> appear as an element in the page?', options: ['Yes', 'No', 'Only with select', 'Only in development mode'], answer: 1, explanation: 'It is only a placeholder for the compiler.' },
  ],
  diagrams: [],
};
