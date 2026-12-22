import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'host-bindings',
  title: 'Host Bindings',
  level: 'intermediate',
  minutes: 20,
  summary: 'Binding classes, attributes, ARIA states and styles to your own element from within the component, and how they combine with what the parent sets.',

  definition: [
    'A host binding connects a property, an attribute, a class or a style of the host element with an expression of the component: `"[class.open]": "open()"` in `host`.',
    'It corresponds to a binding in the template, only that the component sets it on itself.',
  ],
  why: [
    'State such as "selected", "disabled" or "loading" must be visible on the element, for CSS and for assistive technology.',
    'If the component sets its ARIA attributes itself, users cannot forget them.',
  ],
  internals: [
    'The notation is the same as in templates: `[prop]`, `[attr.name]`, `[class.name]`, `[style.name.unit]`. Without brackets, it is a fixed text.',
    'For attributes, `null` or `undefined` means: remove. `false` becomes the text "false", which is right for `aria-expanded` but wrong for `disabled`.',
    'Fixed classes in `host` and classes of the parent are combined. For single classes and styles, a binding in the parent template has priority.',
    'Static attributes in `host`, such as `role`, are overwritten by an attribute of the same name in the template of the parent.',
    'Host bindings are evaluated after the bindings of the parent. So they may read inputs.',
    '`@HostBinding("class.open")` is the older notation with the same effect.',
  ],
  syntax: [
    {
      title: 'All kinds of host bindings',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, HostBinding, input } from '@angular/core';

@Component({
  selector: 'app-item',
  template: '<ng-content />',
  host: {
    class: 'item',                                       // fixed
    role: 'option',
    '[class.selected]': 'selected()',                    // one class
    '[class]': '"size-" + size()',                       // a calculated class
    '[attr.aria-selected]': 'selected()',                // "true" or "false"
    '[attr.aria-disabled]': 'disabled() || null',        // only present if true
    '[tabIndex]': 'disabled() ? -1 : 0',                 // a DOM property
    '[style.--progress]': 'progress()',                  // a CSS variable
    '[style.width.%]': 'progress()',                     // a style with a unit
  },
})
export class Item {
  readonly selected = input(false);
  readonly disabled = input(false);
  readonly size = input<'s' | 'm'>('m');
  readonly progress = input(0);
}

@Component({ selector: 'app-old-item', template: '' })
export class OldItem {
  @HostBinding('class.selected') selected = false;       // old notation
  @HostBinding('attr.role') readonly role = 'option';
}`,
    },
  ],
  examples: [
    {
      title: 'State as class and ARIA attribute',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'button[appLike]',
  host: {
    type: 'button',
    '[class.liked]': 'liked()',
    '[attr.aria-pressed]': 'liked()',
    '(click)': 'liked.set(!liked())',
  },
  template: \`{{ liked() ? '♥' : '♡' }} Like\`,
  styles: ':host(.liked) { color: crimson; }',
})
export class Like { protected readonly liked = signal(false); }

@Component({
  selector: 'app-root',
  imports: [Like],
  template: \`<button appLike id="like" class="big"></button> <button type="button" (click)="inspect()">Inspect</button>\`,
})
export class App {
  protected inspect(): void {
    const el = document.getElementById('like')!;
    console.log(el.className, '| aria-pressed =', el.getAttribute('aria-pressed'));
  }
}`,
      output: `[♡ Like] [Inspect]
→ click "Inspect"
console: big | aria-pressed = false
→ click "♡ Like"
[♥ Like] [Inspect]
→ click "Inspect"
console: big liked | aria-pressed = true`,
      runnable: true,
      steps: [
        'Both bindings read the same signal, so appearance and semantics can never contradict each other.',
        'The class `big` of the parent is kept.',
        '`aria-pressed="false"` is meaningful: the button is a switch that is currently off. So `false` is not removed here.',
      ],
    },
    {
      title: 'true, false, null: which value for which attribute?',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, booleanAttribute, computed, input, signal } from '@angular/core';

@Directive({
  selector: 'input[appField]',
  host: {
    '[attr.aria-invalid]': 'error() ? true : null',
    '[attr.aria-describedby]': 'error() ? errorId() : null',
    '[attr.data-empty]': 'empty',                        // false becomes the text "false"
    '[disabled]': 'locked()',                            // a property: real boolean
  },
})
export class Field {
  readonly error = input<string>();
  readonly errorId = input.required<string>();
  readonly locked = input(false, { transform: booleanAttribute });
  protected readonly empty = false;
}

@Component({
  selector: 'app-root',
  imports: [Field],
  template: \`
    <label for="mail">Email</label>
    <input id="mail" appField #box errorId="mail-error" [error]="error()" (input)="value.set(box.value)" />
    @if (error(); as text) { <p id="mail-error">{{ text }}</p> }
    <button type="button" (click)="inspect(box)">Inspect</button>
  \`,
})
export class App {
  protected readonly value = signal('');
  protected readonly error = computed(() => (this.value() && !this.value().includes('@') ? 'An @ is missing' : undefined));
  protected inspect(el: HTMLElement): void {
    console.log(['aria-invalid', 'aria-describedby', 'data-empty', 'disabled'].map((a) => a + '=' + el.getAttribute(a)).join(' '));
  }
}`,
      output: `Email [] [Inspect]
→ click "Inspect"
console: aria-invalid=null aria-describedby=null data-empty=false disabled=null
→ type "asha" into "Email"
Email [asha]
An @ is missing
[Inspect]
→ click "Inspect"
console: aria-invalid=true aria-describedby=mail-error data-empty=false disabled=null
→ type "asha@example.com" into "Email"
Email [asha@example.com] [Inspect]`,
      runnable: true,
      steps: [
        'Without an error, `aria-invalid` and `aria-describedby` are completely absent.',
        'With an error, the field refers to the text, and screen readers read it out.',
        '`data-empty` shows the trap: `false` stands there as a text. A CSS selector `[data-empty]` would match.',
        '`[disabled]` is a property, for which a real boolean is right.',
      ],
    },
    {
      title: 'Priority: parent, component, directive',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, computed, input, signal } from '@angular/core';

@Directive({ selector: '[appDim]', host: { '[style.opacity]': '0.5', '[class.dim]': 'true', '[style.color]': '"gray"' } })
export class Dim {}

@Component({
  selector: 'app-tag',
  template: '<ng-content />',
  host: {
    class: 'tag',
    title: 'from component',
    '[class]': 'toneClass()',
    '[class.round]': 'true',
    '[style.opacity]': '1',
    '[style.color]': '"teal"',
  },
})
export class Tag {
  readonly tone = input<'info' | 'error'>('info');
  protected readonly toneClass = computed(() => ({ info: 'bg-blue', error: 'bg-red bold' })[this.tone()]);
}

@Component({
  selector: 'app-root',
  imports: [Tag, Dim],
  template: \`
    <app-tag>one</app-tag>
    <app-tag class="own" title="from parent" [class.round]="false" [tone]="tone()">two</app-tag>
    <app-tag appDim [style.opacity]="0.9">three</app-tag>
    <button type="button" (click)="tone.set('error')">Error</button>
    <button type="button" (click)="inspect()">Inspect</button>
  \`,
})
export class App {
  protected readonly tone = signal<'info' | 'error'>('info');
  protected inspect(): void {
    for (const el of document.querySelectorAll<HTMLElement>('app-tag')) {
      console.log(el.textContent, '|', [...el.classList].sort().join(' '), '|', el.title, '|', el.style.opacity, el.style.color);
    }
  }
}`,
      output: `onetwothree [Error] [Inspect]
→ click "Inspect"
console: one | bg-blue round tag | from component | 1 teal
console: two | bg-blue own tag | from parent | 1 teal
console: three | bg-blue dim round tag | from component | 0.9 gray
→ click "Error"
(no change)
→ click "Inspect"
console: one | bg-blue round tag | from component | 1 teal
console: two | bg-red bold own tag | from parent | 1 teal
console: three | bg-blue dim round tag | from component | 0.9 gray`,
      runnable: true,
      steps: [
        'Classes from all sources are added together. Only for the same class is there a competition.',
        '`[class.round]="false"` in the parent wins against `true` in the component.',
        'The fixed `title` of the parent replaces that of the component.',
        'At the third tag, the binding of the parent wins for the opacity. For the colour there is none, so the directive wins against the component.',
        'The order is therefore: template of the parent, directives, component. So a component supplies defaults that can be overwritten.',
      ],
    },
  ],
  lineByLine: [
    { code: "'[attr.aria-expanded]': 'open()'", note: 'Must be "true" or "false" here, not absent.' },
    { code: "'[attr.aria-disabled]': 'disabled() || null'", note: 'Absent if false.' },
    { code: "'[style.--progress]': 'progress()'", note: 'The stylesheet uses the variable.' },
    { code: "'[class]': 'toneClass()'", note: 'One or several classes as text.' },
  ],
  realWorld: [
    'Component libraries set state classes and roles on the host so that themes can refer to them.',
    'Data attributes such as `data-state="open"` are a popular interface for CSS.',
    'CSS variables on the host transport values from JavaScript into styles without creating rules.',
  ],
  mistakes: [
    { mistake: '`"[attr.disabled]": "disabled()"` with `false`.', fix: 'The attribute `disabled="false"` still disables. Use the property `[disabled]`, or `|| null`.' },
    { mistake: 'Forgotten inner quotation marks: `"[style.color]": "red"`.', fix: '`red` would be a field of the class. Write `\'"red"\'`, or a fixed `style`.' },
    { mistake: 'Binding `className`.', fix: 'This overwrites classes of the parent. Use `[class]`.' },
    { mistake: 'Roles without behaviour, such as `role="button"` on a `div`.', fix: 'The role promises keyboard operation. Use native elements.' },
    { mistake: 'Complicated expressions in `host`.', fix: 'Calculate them in `computed` with a name.' },
  ],
  bestPractices: [
    'Derive class and ARIA attribute from the same signal.',
    'Set roles and states in the component, not by the user.',
    'Think about each attribute: "false" or absent?',
    'Treat host values as defaults.',
    'Prefer CSS variables to many style bindings.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a host binding?', answer: 'A binding that a component or directive sets on its own element, for example `host: { "[class.open]": "open()" }`. If the signal changes, Angular updates the class. Possible are classes, styles, attributes and properties. The older notation is the decorator `@HostBinding`.' },
    { level: 'beginner', question: 'How do you set an ARIA attribute on the host element?', answer: 'With `"[attr.aria-expanded]": "open()"` in the `host` object. `attr.` is necessary because it is an attribute. For states such as `aria-expanded` or `aria-pressed`, the values "true" and "false" are both meaningful. For others, such as `aria-describedby`, return `null` if it should be absent.' },
    { level: 'intermediate', question: 'What is the difference between binding false and null to an attribute?', answer: '`null` and `undefined` remove the attribute. `false` is converted into the text "false", and the attribute is present. For ARIA states this is often desired. For boolean HTML attributes such as `disabled` or `hidden`, their mere presence counts, so `disabled="false"` would disable. Use the property, such as `[disabled]`, or `value || null`.' },
    { level: 'intermediate', question: 'Do host classes overwrite the classes set by the parent?', answer: 'No, different classes are combined: fixed ones from the template, fixed ones from `host` and all bound ones. Only if the same class is controlled by several sources does the order count, and there the binding in the parent template wins over directives, and these over the component. A binding to `className` would be different, as it replaces everything, so it should be avoided.' },
    { level: 'advanced', question: 'Explain the precedence of style and class bindings between parent template, directives and component.', answer: 'For each single property or class, Angular goes through the sources from high to low: template bindings of the parent, first the specific one such as `[style.color]` and then `[style]`; then host bindings of the directives; then those of the component; finally the static values. The first source with a value other than `undefined` wins. `null` counts as a decision to remove. So the result does not depend on the order in time. A consequence for authors: return `undefined` if you have no opinion, and `null` only if the value is really to disappear.' },
    { level: 'scenario', question: 'An accessibility audit reports that custom checkboxes are announced as plain text. How do you fix the component?', answer: 'Best is to use a native `<input type="checkbox">`, visually adapted with CSS, or the host `input[appCheckbox]`. Then role, state, keyboard and form are right. If this is not possible, `host` needs: `role="checkbox"`, `[attr.aria-checked]` with "true", "false" or "mixed", `tabindex="0"`, `[attr.aria-disabled]`, a space bar listener with `preventDefault` and a visible focus. The label must be connected through content or `aria-labelledby`. Then test with a screen reader, the keyboard and axe, and record the role in a component test.' },
    { level: 'production', question: 'How do you expose component state to consumers for styling without coupling them to your internals?', answer: 'Through documented signs on the host: data attributes such as `data-state="open"` or a few state classes, in addition to the ARIA attributes. For values, use CSS variables with a fixed prefix. These names are a public interface with versioning. Inner elements and classes remain private, and `::ng-deep` is not supported. Larger changes to appearance are made possible through slots or variants as an input. Tests check that the attributes are set, so that a refactoring does not remove them unnoticed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Selectable card', task: 'Build a card that receives class and `aria-pressed` when selected, all in `host`.', expected: 'It is a real button and can be operated by keyboard.' },
    { level: 'intermediate', title: 'Progress bar', task: 'Build a progress bar that is controlled only by a CSS variable on the host, with `role="progressbar"`.', expected: 'The value, minimum and maximum are announced.' },
    { level: 'advanced', title: 'Priorities', task: 'Predict class and style for six combinations of parent, directive and component, and check them.', expected: 'A table with prediction and result.' },
  ],
  quiz: [
    { question: 'What does "[attr.aria-label]": "null" do?', options: ['Writes "null"', 'Removes the attribute', 'Throws an error', 'Writes an empty text'], answer: 1, explanation: 'undefined has the same effect.' },
    { question: 'Who wins for [style.color]?', options: ['The component', 'The directive', 'The template of the parent', 'The last one set'], answer: 2, explanation: 'So users can overwrite defaults.' },
    { question: 'Where do you declare host bindings in new code?', options: ['@HostBinding', 'In the host object', 'In styles', 'In providers'], answer: 1, explanation: 'The decorators exist only for compatibility.' },
  ],
  diagrams: [],
};
