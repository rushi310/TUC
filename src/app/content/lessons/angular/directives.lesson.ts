import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'directives',
  title: 'Directives',
  level: 'beginner',
  minutes: 20,
  summary: 'Adding behaviour to existing elements, the three kinds of directives, and combining several of them with hostDirectives.',

  definition: [
    'A directive is a class that Angular connects with an element in order to give it additional behaviour or appearance.',
    'There are three kinds: components (directives with a template), attribute directives (change an existing element) and structural directives (add or remove parts of the page).',
  ],
  why: [
    'Behaviour such as "show a hint" or "set the focus" is needed at many different elements. A directive contains it once.',
    'The element remains what it is: a `button` with a directive is still a real button.',
  ],
  internals: [
    'The selector is usually an attribute: `[appTooltip]`. Angular creates one instance for each matching element.',
    'Directives are entered in `imports` of the component that uses them.',
    'Structural directives work with an `<ng-template>`. The star in `*appIf` is a short form for it. For conditions and loops, the blocks `@if` and `@for` have replaced them.',
    'Any number of directives can be on one element, but only one component.',
    'With `hostDirectives`, a component or directive brings others along. Their inputs and outputs are visible outside only if you list them.',
    'A directive obtains its element with `inject(ElementRef)`, and others on the same element with `inject(OtherDirective)`.',
  ],
  syntax: [
    {
      title: 'Declaring and using directives',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Directive, input } from '@angular/core';

@Directive({
  selector: '[appHighlight]',                        // an attribute
  host: { '[style.background-color]': 'color()' },   // acts on the element
})
export class Highlight {
  readonly color = input('yellow', { alias: 'appHighlight' });
}

@Component({
  selector: 'app-demo',
  imports: [Highlight],
  template: \`
    <p [appHighlight]="'gold'">Important</p>
    <button type="button" appHighlight="lightblue">Also on a button</button>
  \`,
})
export class Demo {}`,
    },
  ],
  examples: [
    {
      title: 'A simple attribute directive',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, input, signal } from '@angular/core';

@Directive({
  selector: '[appRequiredMark]',
  host: { '[attr.data-required]': 'active() ? "yes" : "no"', '[class.required]': 'active()' },
})
export class RequiredMark {
  readonly active = input(true);
}

@Component({
  selector: 'app-root',
  imports: [RequiredMark],
  template: \`
    <p appRequiredMark>Name</p>
    <p appRequiredMark [active]="needsPhone()">Phone</p>
    <button type="button" (click)="needsPhone.set(true); log()">Phone is required</button>
  \`,
})
export class App {
  protected readonly needsPhone = signal(false);

  protected log(): void {
    setTimeout(() => {
      for (const p of document.querySelectorAll('p')) console.log(p.textContent, p.dataset['required'], p.className);
    });
  }
}`,
      output: `Name
Phone
[Phone is required]
→ click "Phone is required"
console: Name yes required
console: Phone yes required`,
      runnable: true,
      steps: [
        'The directive has no template. It only affects the element on which it stands.',
        'The attribute `appRequiredMark` in the template activates it.',
        'Both paragraphs have their own instance, with its own input.',
        'When the signal changes, the directive updates the class and the attribute.',
      ],
    },
    {
      title: 'The three kinds side by side',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, TemplateRef, ViewContainerRef, effect, inject, input, signal } from '@angular/core';

// 1. Component: a directive with a template
@Component({ selector: 'app-tag', template: \`#<ng-content />\` })
export class Tag {}

// 2. Attribute directive
@Directive({ selector: 'a[appExternal]', host: { target: '_blank', rel: 'noopener' } })
export class External {}

// 3. Structural directive: displays its content only with a certain permission
@Directive({ selector: '[appIfRole]' })
export class IfRole {
  readonly appIfRole = input.required<'user' | 'admin'>();
  readonly currentRole = input.required<string>({ alias: 'appIfRoleCurrent' });
  private readonly template = inject(TemplateRef);
  private readonly container = inject(ViewContainerRef);

  constructor() {
    effect(() => {
      this.container.clear();
      if (this.currentRole() === this.appIfRole()) this.container.createEmbeddedView(this.template);
    });
  }
}

@Component({
  selector: 'app-root',
  imports: [Tag, External, IfRole],
  template: \`
    <p><app-tag>css</app-tag> is explained in the <a appExternal href="https://angular.dev">Docs</a></p>
    <p *appIfRole="'admin'; current: role()">Delete users</p>
    <ng-template [appIfRole]="'user'" [appIfRoleCurrent]="role()"><p>My courses</p></ng-template>
    <button type="button" (click)="role.set('admin')">Become admin</button>
  \`,
})
export class App { protected readonly role = signal('user'); }`,
      output: `#css is explained in the Docs
My courses
[Become admin]
→ click "Become admin"
Delete users`,
      runnable: true,
      steps: [
        'The component creates content, the attribute directive adds to a link, and the structural one decides on existence.',
        '`*appIfRole="…; current: role()"` is a short form. The line with `<ng-template>` below shows what it means.',
        'From `current` after the semicolon the input `appIfRoleCurrent` is formed: prefix plus name.',
        'For simple conditions, `@if (role() === "admin")` is clearer. A directive is worthwhile if the rule is used in many places.',
        'Hiding is no protection. The server must check the permission.',
      ],
    },
    {
      title: 'Combining behaviour with hostDirectives',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, inject, input, output, signal } from '@angular/core';

@Directive({
  host: { '[attr.aria-disabled]': 'disabled() || null', '[class.disabled]': 'disabled()' },
})
export class Disabled { readonly disabled = input(false); }

@Directive({ host: { '(click)': 'onClick()' } })
export class ConfirmClick {
  readonly question = input('Again to confirm');
  readonly confirmed = output<void>();
  readonly waiting = signal(false);
  private readonly state = inject(Disabled, { self: true, optional: true });

  protected onClick(): void {
    if (this.state?.disabled()) return;
    if (this.waiting()) this.confirmed.emit();
    this.waiting.update((w) => !w);
  }
}

// The component consists of the abilities and only adds the display
@Component({
  selector: 'button[appDanger]',
  hostDirectives: [
    { directive: Disabled, inputs: ['disabled: locked'] },                       // renamed
    { directive: ConfirmClick, inputs: ['question'], outputs: ['confirmed'] },
  ],
  template: \`@if (confirm.waiting()) { {{ confirm.question() }} } @else { <ng-content /> }\`,
})
export class DangerButton { protected readonly confirm = inject(ConfirmClick); }

@Component({
  selector: 'app-root',
  imports: [DangerButton],
  template: \`
    <button type="button" appDanger question="Really?" [locked]="locked()" (confirmed)="remove()">Delete</button>
    <button type="button" (click)="locked.set(true)">Lock</button>
    <p>{{ items() }} items</p>
  \`,
})
export class App {
  protected readonly locked = signal(false);
  protected readonly items = signal(3);
  protected remove(): void { this.items.update((n) => n - 1); }
}`,
      output: `[Delete] [Lock]
3 items
→ click "Delete"
[Really?] [Lock]
→ click "Really?"
[Delete] [Lock]
2 items
→ click "Lock"
(no change)
→ click "Delete"
(no change)`,
      runnable: true,
      steps: [
        'Each directive has one ability and no selector, since it is used only through `hostDirectives`.',
        'The component lists which inputs and outputs are visible outside. `disabled` is offered as `locked`.',
        '`inject(ConfirmClick)` supplies the instance on the same element.',
        '`ConfirmClick` takes `Disabled` into account, if it is present. `self` limits the search to this element.',
        'So behaviour is combined without inheritance. The Angular CDK and Angular Aria are built in this way.',
      ],
    },
  ],
  lineByLine: [
    { code: "selector: '[appHighlight]'", note: 'Matches every element with this attribute.' },
    { code: "selector: 'a[appExternal]'", note: 'Only links with this attribute.' },
    { code: '*appIfRole="…"', note: 'Short form for an `<ng-template>` with a structural directive.' },
    { code: "inputs: ['disabled: locked']", note: 'Offers an input under another name.' },
  ],
  realWorld: [
    '`RouterLink`, `NgOptimizedImage` and the form directives are attribute directives.',
    'Angular Aria and the CDK supply directives for accessible menus, tabs and drag and drop, without appearance.',
    'Older projects use `*ngIf` and `*ngFor`, which are structural directives.',
  ],
  mistakes: [
    { mistake: 'The directive has no effect.', fix: 'Enter it in `imports`. An unknown attribute without brackets is not reported.' },
    { mistake: 'A component where a directive is enough.', fix: 'Keep the native element, and add the behaviour.' },
    { mistake: 'Own structural directives for simple conditions.', fix: 'Use `@if`.' },
    { mistake: 'Two stars on one element.', fix: 'This is not permitted. Nest them with `<ng-container>` or use blocks.' },
    { mistake: 'Selectors without a prefix.', fix: 'Use `appTooltip`, so that it does not collide with HTML attributes.' },
  ],
  bestPractices: [
    'One ability per directive.',
    'Change the element through `host` and not by direct DOM access.',
    'Prefer composition with `hostDirectives` to inheritance.',
    'Test directives with a small component that uses them.',
    'Document which elements a directive is suitable for, and limit the selector accordingly.',
  ],
  interview: [
    { level: 'beginner', question: 'Which kinds of directives are there in Angular?', answer: 'Components are directives with a template. Attribute directives change the appearance or behaviour of an existing element, such as `routerLink`. Structural directives add or remove parts of the page, such as the older `*ngIf`. For conditions and loops, the blocks `@if` and `@for` are used today.' },
    { level: 'beginner', question: 'What is the difference between a component and an attribute directive?', answer: 'A component has a template and creates its own content. An attribute directive has none and works on an element that exists already. Only one component can be on an element, but several directives. If only behaviour is to be added, for example a tooltip, use a directive.' },
    { level: 'intermediate', question: 'What does the asterisk in *appIfRole mean?', answer: 'It is a short form. Angular wraps the element in an `<ng-template>` and puts the directive on that. The directive receives the template through `TemplateRef` and the place through `ViewContainerRef`, and decides whether and how often it is displayed. Further parts after a semicolon become inputs with the name of the directive as a prefix.' },
    { level: 'intermediate', question: 'What are hostDirectives?', answer: 'A list of directives that a component or directive automatically applies to its own element. So abilities can be combined without users having to know them. Their inputs and outputs are hidden at first and must be listed if they are to be usable, with a new name if desired. They are fixed at compile time.' },
    { level: 'advanced', question: 'How do directives on the same element communicate with each other?', answer: 'Through dependency injection: `inject(Other, { self: true, optional: true })` supplies the instance on the same element. Without `self`, the search continues with the parents, which is useful for groups, for example a tab that finds its tab list. State is offered as signals. For loose coupling, define an `InjectionToken` that several directives can fulfil with `useExisting`. Avoid circular requests by having only one side look for the other.' },
    { level: 'scenario', question: 'Five components each contain the same code for "close on click outside". How do you remove the duplication?', answer: 'Write an attribute directive `appClickOutside` with an output. It listens to `document:click` in `host` and checks with `contains` whether the target is inside its element. Components either use it in the template or bring it along with `hostDirectives`. Think of Escape and of the focus leaving, since not everybody uses a mouse. Then replace the five places one after the other. For menus and dialogs, check whether the CDK already does this.' },
    { level: 'production', question: 'When would you choose a directive over a wrapper component in a design system?', answer: 'For elements that have good native abilities: `button`, `a`, `input`. A directive or a component with the selector `button[appButton]` keeps type, form behaviour, focus and all attributes, without passing them through. A wrapper component is right if the structure consists of several elements, such as a field with label and error text. With directives, users can make mistakes in the structure, so limit the selector and check important conditions in development mode. Both should rely on the same CSS variables.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Uppercase', task: 'Write a directive that displays the text of an element in capitals through CSS.', expected: 'It can be switched on and off with an input.' },
    { level: 'intermediate', title: 'Click outside', task: 'Write the directive `appClickOutside` with an output.', expected: 'It works for two menus on the same page independently.' },
    { level: 'advanced', title: 'Combine abilities', task: 'Build a button from three directives: loading state, confirmation and keyboard shortcut.', expected: 'Each can also be used alone, and each has a test.' },
  ],
  quiz: [
    { question: 'How many components can be on one element?', options: ['None', 'One', 'Two', 'Any number'], answer: 1, explanation: 'Directives, however, can be combined freely.' },
    { question: 'What does an attribute directive not have?', options: ['Inputs', 'A template', 'A selector', 'Outputs'], answer: 1, explanation: 'This distinguishes it from a component.' },
    { question: 'Which replaces *ngIf in modern templates?', options: ['*if', '@if', '[if]', 'ng-if'], answer: 1, explanation: 'The block needs no import and narrows types as well.' },
  ],
  diagrams: [],
};
