import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'host-elements',
  title: 'Host Elements',
  level: 'intermediate',
  minutes: 20,
  summary: 'The element that carries a component: styling it with :host, describing it in host, and avoiding unnecessary wrapper divs.',

  definition: [
    'The host element is the element in the page that fits the selector of the component, for example `<app-card>`. The template is displayed inside it.',
    'It is a real element with its own place in the layout. The component can style it with `:host` and describe its attributes in `host`.',
  ],
  why: [
    'Those who do not know it are surprised: margins have no effect, flex layouts break, or the height is wrong.',
    'Those who use it save a wrapper `<div>` per component and receive a flatter page.',
  ],
  internals: [
    'Unknown elements such as `<app-card>` have `display: inline` in the browser. So width, height and vertical margins have no effect until you set `:host { display: block }`.',
    '`:host(.active)` applies if the host has this class. `:host-context(.dark)` applies if any ancestor has it.',
    'The layout of the parent acts on the host: in a grid, `<app-card>` is the cell and not the `<div>` inside.',
    'In `host`, you set classes, attributes, styles and events on this element.',
    'Styles of the parent for the element have priority over `:host` with the same specificity, so a user can adapt the component.',
    'With a selector such as `button[appButton]`, the native element itself is the host.',
  ],
  syntax: [
    {
      title: 'Styling and describing the host',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, input } from '@angular/core';

@Component({
  selector: 'app-card',
  host: {
    class: 'card',                              // fixed class
    role: 'group',                              // fixed attribute
    '[class.selected]': 'selected()',           // binding
    '[attr.aria-label]': 'title()',
  },
  template: \`<h2>{{ title() }}</h2> <ng-content />\`,
  styles: \`
    :host { display: block; padding: 1rem; border: 1px solid var(--border, #ccc); }
    :host(.selected) { border-color: var(--accent, teal); }
    :host([hidden]) { display: none; }          /* otherwise display: block wins over hidden */
    :host-context(.compact) { padding: 0.5rem; }
  \`,
})
export class Card {
  readonly title = input.required<string>();
  readonly selected = input(false);
}`,
    },
  ],
  examples: [
    {
      title: 'What is in the page',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input } from '@angular/core';

@Component({ selector: 'app-wrapped', template: \`<div class="badge">{{ text() }}</div>\` })
export class Wrapped { readonly text = input.required<string>(); }

@Component({ selector: 'app-flat', host: { class: 'badge' }, template: '{{ text() }}', styles: ':host { display: inline-block; }' })
export class Flat { readonly text = input.required<string>(); }

@Component({
  selector: 'app-root',
  imports: [Wrapped, Flat],
  template: \`
    <app-wrapped text="New" /> <app-flat text="Hot" class="large" />
    <button type="button" (click)="inspect()">Inspect</button>
  \`,
})
export class App {
  protected inspect(): void {
    for (const name of ['app-wrapped', 'app-flat']) {
      const el = document.querySelector(name)!;
      console.log(name, '| classes:', el.className || '-', '| inner elements:', el.querySelectorAll('*').length);
    }
  }
}`,
      output: `New
Hot [Inspect]
→ click "Inspect"
console: app-wrapped | classes: - | inner elements: 1
console: app-flat | classes: badge large | inner elements: 0`,
      runnable: true,
      steps: [
        'The first has a host and a `<div>` inside, so two elements for one badge.',
        'The second uses the host itself. One element is enough.',
        'The class `large` of the parent and `badge` of the component are combined.',
        'With hundreds of entries in a list, saved elements are noticeable.',
      ],
    },
    {
      title: 'A native element as host',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, booleanAttribute, input, signal } from '@angular/core';

@Component({
  selector: 'button[appButton], a[appButton]',
  host: {
    class: 'btn',
    '[class.btn-primary]': 'kind() === "primary"',
    '[attr.aria-busy]': 'busy() || null',
    '[attr.aria-disabled]': 'busy() || null',
  },
  template: \`@if (busy()) { … } <ng-content />\`,
})
export class Button {
  readonly kind = input<'plain' | 'primary'>('plain');
  readonly busy = input(false, { transform: booleanAttribute });
}

@Component({
  selector: 'app-root',
  imports: [Button],
  template: \`
    <form (submit)="$event.preventDefault(); save()">
      <button appButton type="submit" kind="primary" [busy]="saving()">Save</button>
      <a appButton href="/help">Help</a>
    </form>
    <button type="button" (click)="inspect()">Inspect</button>
  \`,
})
export class App {
  protected readonly saving = signal(false);
  protected save(): void { if (!this.saving()) { this.saving.set(true); console.log('submitted'); } }
  protected inspect(): void {
    for (const el of document.querySelectorAll('.btn')) {
      console.log(el.tagName, el.className, 'busy:', el.getAttribute('aria-busy'));
    }
  }
}`,
      output: `[Save] Help
[Inspect]
→ click "Save"
console: submitted
[… Save] Help
→ click "Inspect"
console: BUTTON btn btn-primary busy: true
console: A btn busy: null`,
      runnable: true,
      steps: [
        'The selector demands a real button or link. The component adds only appearance and state.',
        'Submitting the form, focus, keyboard and all attributes such as `type` or `href` continue to work, without any input.',
        'With `<app-button>`, a button would be within another element, and each attribute would have to be passed on.',
        'If the value is `null`, the attribute is removed.',
        'During saving, the button stays focusable, and a second click is ignored in the code.',
      ],
    },
    {
      title: 'Roles, layout and access to the host',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ElementRef, HostAttributeToken, computed, inject, input, signal } from '@angular/core';

// The host is the list entry itself: <li app-entry>. So <ul> contains only <li>, as HTML demands
@Component({
  selector: 'li[app-entry]',
  host: { '[style.padding-inline-start.rem]': 'level()', '[attr.aria-current]': 'current() ? "true" : null' },
  template: '<ng-content />',
})
export class Entry {
  readonly level = input(0);
  readonly current = input(false);
}

@Component({
  selector: 'app-heading',
  host: { role: 'heading', '[attr.aria-level]': 'rank', '[id]': 'id()' },
  template: '<ng-content />',
  styles: ':host { display: block; font-weight: 700; }',
})
export class Heading {
  readonly text = input.required<string>();
  protected readonly id = computed(() => this.text().toLowerCase().replaceAll(' ', '-'));
  // A fixed attribute, read once. No input necessary, since it never changes
  protected readonly rank = inject(new HostAttributeToken('rank'), { optional: true }) ?? '2';
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  describe(): string { return this.element.outerHTML.replace(/ _ng\\S+|<!--.*?-->/g, ''); }
}

@Component({
  selector: 'app-root',
  imports: [Entry, Heading],
  template: \`
    <app-heading #h text="Table of contents" rank="3">Contents</app-heading>
    <ul>
      <li app-entry [current]="page() === 1">Introduction</li>
      <li app-entry [level]="1" [current]="page() === 2">Details</li>
    </ul>
    <button type="button" (click)="page.set(2)">Next</button>
    <button type="button" (click)="inspect(h.describe())">Inspect</button>
  \`,
})
export class App {
  protected readonly page = signal(1);
  protected inspect(heading: string): void {
    console.log(heading);
    for (const li of document.querySelectorAll('li')) {
      console.log(li.textContent, '| current:', li.getAttribute('aria-current'), '| padding:', li.style.paddingInlineStart || '-');
    }
  }
}`,
      output: `Contents
Introduction
Details
[Next] [Inspect]
→ click "Next"
(no change)
→ click "Inspect"
console: <app-heading role="heading" text="Table of contents" rank="3" id="table-of-contents" aria-level="3">Contents</app-heading>
console: Introduction | current: null | padding: 0rem
console: Details | current: true | padding: 1rem`,
      runnable: true,
      steps: [
        '`li[app-entry]` keeps the structure valid: a list may contain only `<li>`. The same applies to `tr` and `td` in tables.',
        '`HostAttributeToken` reads a fixed attribute once. It is suited for values that never change.',
        '`role="heading"` with `aria-level` makes a heading of a neutral element. A real `<h3>` would still be better.',
        'The component describes its semantics itself, so users cannot forget them.',
      ],
    },
  ],
  lineByLine: [
    { code: ':host { display: block; }', note: 'Almost always sensible, since the default is `inline`.' },
    { code: ":host(.selected)", note: 'The host with this class.' },
    { code: "host: { class: 'card' }", note: 'A fixed class, combined with classes of the parent.' },
    { code: "selector: 'li[app-entry]'", note: 'The native element is the host.' },
  ],
  realWorld: [
    'Angular Material uses `button[matButton]`, so that a real button remains.',
    'With `:host { display: contents }`, the host disappears from the layout. This helps with grids, but the element then cannot be styled.',
    '`ng generate component --display-block` adds `:host { display: block }` immediately.',
  ],
  mistakes: [
    { mistake: 'Margins or width at the component have no effect.', fix: 'Set `:host { display: block; }`.' },
    { mistake: '`[hidden]` at the component has no effect.', fix: '`display: block` on the host overrides it. Add `:host([hidden]) { display: none; }`.' },
    { mistake: 'A wrapper `<div>` in each template.', fix: 'Use the host.' },
    { mistake: 'Outer margins in `:host`.', fix: 'Distances belong to the parent, for example with `gap`. The component can then be used everywhere.' },
    { mistake: '`<app-row>` in `<table>`.', fix: 'Use `tr[app-row]`. Other elements are not allowed there.' },
  ],
  bestPractices: [
    'Always define `display` for the host.',
    'Semantics and state classes belong in `host`.',
    'Extend native elements instead of wrapping them.',
    'Leave outer distances to the parent.',
    'Offer CSS variables for adapting, instead of `::ng-deep`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the host element of a component?', answer: 'The element in the page that matches the selector, for example `<app-card>`. The template is displayed inside. It is a real element and takes part in the layout of the parent. You style it from the component with `:host` and set attributes, classes and events with `host` in the decorator.' },
    { level: 'beginner', question: 'Why does setting a width on my component have no effect?', answer: 'Elements that the browser does not know have `display: inline`, and width, height and vertical margins have no effect with inline elements. Add `:host { display: block; }` in the styles of the component, or `inline-block` or `flex`, whatever fits. The CLI does it automatically with `--display-block`.' },
    { level: 'intermediate', question: 'What do :host, :host() and :host-context() select?', answer: '`:host` is the element of the component itself. `:host(.active)` also is, but only if it has the class. `:host-context(.dark)` applies if the host or an ancestor has the class, for example for a theme at `body`. For themes, CSS variables are usually better, since they are inherited and the component needs to know nothing about the context.' },
    { level: 'intermediate', question: 'When should a component use an attribute selector on a native element?', answer: 'Whenever a native element offers the right behaviour: `button`, `a`, `input`, `li`, `tr`. With `button[appButton]`, keyboard, focus, form and attributes remain, and the HTML stays valid in lists and tables. An own element such as `<app-dialog>` is right if there is no native counterpart or the component consists of several parts.' },
    { level: 'advanced', question: 'How are conflicts between host styles in the component and styles set by the parent resolved?', answer: 'With emulated encapsulation, `:host` becomes an attribute selector such as `[_nghost-abc]`, and the rule of the parent `app-card` becomes `app-card[_ngcontent-xyz]`, with a higher specificity. So the parent usually wins, which is desired. Inline styles from bindings stand above both, and there the template binding of the parent has priority over `host`. With real shadow DOM, rules of the outer document always win against `:host`, unless `!important` is used inside. So treat `:host` as a default value.' },
    { level: 'scenario', question: 'Cards in a CSS grid have different heights although the grid stretches its cells. What is the cause?', answer: 'The grid stretches its direct children, which are the host elements `<app-card>`. The visible frame, however, is at a `<div class="card">` inside, which is only as high as its content. Put frame, background and padding on `:host`, then the visible card is the cell. Set `:host { display: flex; flex-direction: column }`, and push the footer down with `margin-block-start: auto`. `height: 100%` on the inner `<div>` would also work but treats the symptom. Check it in the grid view of the DevTools.' },
    { level: 'production', question: 'Which host element rules would you set for a design system?', answer: 'Every component defines `display` and handles `[hidden]`. No outer margins. Native elements are extended through attribute selectors. Roles, names and state attributes are set by the component in `host`. Adapting takes place through documented CSS variables, and classes inside are private. Classes of the user on the host must be preserved, so never bind `className` completely. Tests check with axe, in grid, flex and table, as well as long texts and right-to-left. Changing the selector or the `display` value counts as a breaking change.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Remove wrappers', task: 'Remove the outer `<div>` from three components and move its styles to `:host`.', expected: 'The page looks the same and has fewer elements.' },
    { level: 'intermediate', title: 'Link as a card', task: 'Build `a[appCard]`, a card that is a link as a whole.', expected: 'Keyboard, middle mouse button and screen readers work without additional code.' },
    { level: 'advanced', title: 'Table rows', task: 'Build a table with `tr[app-row]`, in which rows can be selected.', expected: 'The HTML is valid, and `aria-selected` is set in `host`.' },
  ],
  quiz: [
    { question: 'Which display value do unknown elements have?', options: ['block', 'inline', 'flex', 'none'], answer: 1, explanation: 'Width and height have no effect then, so set display in :host.' },
    { question: 'What does :host(.open) select?', options: ['Children with the class', 'The host, if it has the class', 'All ancestors', 'The whole page'], answer: 1, explanation: 'For ancestors there is :host-context().' },
    { question: 'Which selector suits a component for list entries?', options: ['app-entry', 'li[app-entry]', '.entry', 'ul'], answer: 1, explanation: 'A list may contain only li elements.' },
  ],
  diagrams: ['html-dom-tree'],
};
