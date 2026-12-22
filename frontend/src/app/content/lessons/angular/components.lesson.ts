import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'components',
  title: 'Components',
  level: 'beginner',
  minutes: 25,
  summary: 'The class, template and styles of a component, the options of @Component, style encapsulation, and the tree that components form.',

  definition: [
    'A component is a part of the page with its own element. It consists of a TypeScript class, an HTML template and styles.',
    'Components contain other components. So a tree arises with one root component at the top.',
  ],
  why: [
    'You can develop, test and reuse a card or a menu on its own.',
    'Each component manages its own state and style. Changes do not have unexpected effects elsewhere.',
  ],
  internals: [
    'Wherever the selector appears in a template, Angular creates an instance of the class. Three elements mean three independent instances.',
    'The element itself, for example `<app-card>`, is called the host element. It remains in the page, and by default it is `display: inline`.',
    'By default, styles apply only to the component. Angular adds an attribute such as `_ngcontent-abc` to the elements and selectors. This is emulated encapsulation.',
    '`ViewEncapsulation.None` makes the styles global, and `ShadowDom` uses the real shadow DOM of the browser.',
    'Members used in the template can be `protected`. `private` is not possible.',
    'When a component is removed, Angular destroys its children, effects and event listeners as well.',
  ],
  syntax: [
    {
      title: 'Options of @Component',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, ViewEncapsulation, input } from '@angular/core';

@Component({
  selector: 'app-card',                     // element name, with a prefix
  imports: [],                              // what the template uses
  template: \`<h2>{{ title() }}</h2>\`,       // or templateUrl: './card.html'
  styles: \`
    :host { display: block; }               /* the element <app-card> itself */
    h2 { color: rebeccapurple; }            /* only h2 in this component */
  \`,                                        // or styleUrl: './card.css'
  host: { class: 'card', role: 'region' },  // attributes on the host element
  providers: [],                            // services for this component and its children
  encapsulation: ViewEncapsulation.Emulated // the default
})
export class Card {
  readonly title = input('Untitled');
}`,
    },
  ],
  examples: [
    {
      title: 'Independent instances',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-counter',
  template: \`
    <p>{{ label() }}: {{ value() }}</p>
    <button type="button" (click)="more()">More {{ label() }}</button>
  \`,
})
export class Counter {
  readonly label = input.required<string>();
  protected readonly value = signal(0);

  protected more(): void {
    this.value.update((v) => v + 1);
  }
}

@Component({
  selector: 'app-root',
  imports: [Counter],
  template: \`<app-counter label="Pens" /> <app-counter label="Books" />\`,
})
export class App {}`,
      output: `Pens: 0
[More Pens]
Books: 0
[More Books]
→ click "More Books"
Books: 1
→ click "More Books"
Books: 2`,
      runnable: true,
      steps: [
        'The template of `App` contains the element twice, so two instances of `Counter` are created.',
        'Each has its own signal `value`. Clicking "Books" does not change "Pens".',
        '`label` comes from outside and makes the component reusable.',
        '`<app-counter … />` may be written as a self-closing element.',
      ],
    },
    {
      title: 'Styles that stay inside',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ElementRef, inject, input } from '@angular/core';

@Component({
  selector: 'app-note',
  template: \`<p>{{ text() }}</p>\`,
  styles: \`
    :host { display: block; border-left: 4px solid teal; }
    :host(.warning) { border-color: orange; }
    p { color: teal; }
  \`,
})
export class Note {
  readonly text = input.required<string>();
}

@Component({
  selector: 'app-root',
  imports: [Note],
  template: \`
    <p>Outside</p>
    <app-note text="Inside" />
    <app-note text="Careful" class="warning" />
    <button type="button" (click)="inspect()">Inspect</button>
  \`,
})
export class App {
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;

  protected inspect(): void {
    for (const p of this.element.querySelectorAll('p')) console.log(p.textContent, getComputedStyle(p).color);
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('');
    console.log(/p\\[_ngcontent-[\\w-]+\\]/.test(css));
  }
}`,
      output: `Outside
Inside
Careful
[Inspect]
→ click "Inspect"
console: Outside rgb(0, 0, 0)
console: Inside rgb(0, 128, 128)
console: Careful rgb(0, 128, 128)
console: true`,
      runnable: true,
      steps: [
        'The rule `p { color: teal }` affects only the paragraph in `Note`, not the one in `App`.',
        'Angular has turned it into `p[_ngcontent-…]`. Only elements of this template have the attribute.',
        '`:host` means the element `<app-note>`. Custom elements are inline, so `display: block` is almost always necessary.',
        '`:host(.warning)` applies if the user of the component has set this class.',
        'Global styles from `styles.css` and inherited properties, such as the font, still reach inside.',
      ],
    },
    {
      title: 'Creation and destruction in the tree',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, Service, effect, inject, input, signal } from '@angular/core';

let count = 0;

@Service({ autoProvided: false })                   // provided by Panel and not for everyone
export class PanelState { readonly id = ++count; }

@Component({ selector: 'app-clock', template: \`<p>{{ name() }} uses state {{ state.id }}</p>\` })
export class Clock {
  readonly name = input.required<string>();
  protected readonly state = inject(PanelState);
  constructor() {
    effect((onCleanup) => {
      const name = this.name();
      console.log('start', name);
      onCleanup(() => console.log('stop', name));
    });
    inject(DestroyRef).onDestroy(() => console.log('destroyed', this.name()));
  }
}

@Component({
  selector: 'app-panel',
  imports: [Clock],
  providers: [PanelState],                          // one instance per panel
  template: \`<app-clock [name]="title() + ' left'" /> <app-clock [name]="title() + ' right'" />\`,
})
export class Panel { readonly title = input.required<string>(); }

@Component({
  selector: 'app-root',
  imports: [Panel],
  template: \`
    <button type="button" (click)="open.set(!open())">Toggle</button>
    <app-panel title="A" />
    @if (open()) { <app-panel title="B" /> }
  \`,
})
export class App { protected readonly open = signal(false); }`,
      output: `console: start A left
console: start A right
[Toggle]
A left uses state 1
A right uses state 1
→ click "Toggle"
console: start B left
console: start B right
B left uses state 2
B right uses state 2
→ click "Toggle"
console: destroyed B left
console: destroyed B right
console: stop B left
console: stop B right`,
      runnable: true,
      steps: [
        'The service is provided by `Panel`. So both clocks in a panel share one instance, and each panel has its own.',
        'When panel B is opened, two new clocks are created, and their effects start.',
        'When it is closed, Angular removes the panel with everything in it. The cleanup functions run by themselves.',
        'Anything that you start yourself, such as a timer, must be stopped in `onCleanup` or `onDestroy`.',
      ],
    },
  ],
  lineByLine: [
    { code: "selector: 'app-card'", note: 'With a hyphen and a prefix, so that it does not collide with HTML elements.' },
    { code: ':host { display: block; }', note: 'Styles the element of the component itself.' },
    { code: 'protected readonly value', note: 'Visible in the template, but not for other classes.' },
    { code: 'providers: [PanelState]', note: 'A separate instance for each occurrence of this component.' },
  ],
  realWorld: [
    'Design systems consist of components such as button, dialog and table, which all applications of a company share.',
    'In the Angular DevTools of the browser, you can look at the component tree and its state.',
    'In this platform, `app-code-block` displays every example and contains copying and highlighting.',
  ],
  mistakes: [
    { mistake: 'A component has no width, or margins have no effect.', fix: 'The host element is inline. Set `:host { display: block; }`.' },
    { mistake: 'Styling children with `::ng-deep`.', fix: 'It is deprecated. Offer CSS variables or inputs instead.' },
    { mistake: 'Selectors without a prefix, such as `card`.', fix: 'Use `app-card`.' },
    { mistake: 'Components with several hundred lines.', fix: 'Divide them by responsibility.' },
    { mistake: '`private` members in the template.', fix: 'Use `protected`.' },
  ],
  bestPractices: [
    'One task per component.',
    'Short templates in the class, longer ones in their own file.',
    'Keep the encapsulation, and offer CSS variables for adaptation.',
    'Make template members `protected` and unchanging ones `readonly`.',
    'Keep the public surface small: inputs and outputs.',
  ],
  interview: [
    { level: 'beginner', question: 'What does an Angular component consist of?', answer: 'A TypeScript class with state and methods, a template that displays it, and optional styles. The decorator `@Component` connects them and states the selector, that is, the element name. Each use of the element creates its own instance.' },
    { level: 'beginner', question: 'What is a selector, and which forms are possible?', answer: 'It determines where Angular inserts the component. Usual is an element name such as `app-card`. Attributes such as `button[appButton]` are also possible, which keeps a real button element with all its abilities. Classes are permitted too but unusual. A prefix avoids collisions.' },
    { level: 'intermediate', question: 'What is view encapsulation, and which modes exist?', answer: 'It determines whether styles of a component remain inside. `Emulated` is the default: attributes limit the selectors to the own template. `None` makes the styles global. `ShadowDom` uses the real separation of the browser, so that global styles do not get in either. Inherited properties and CSS variables work in all modes.' },
    { level: 'intermediate', question: 'Why does a component often need ":host { display: block }"?', answer: 'The browser does not know elements such as `<app-card>` and treats them as inline. Width, height and vertical margins therefore have no effect, and the layout is surprising. With `display: block`, `flex` or `contents` on the host you determine the behaviour. Some projects set it as a default when creating components.' },
    { level: 'advanced', question: 'How does emulated encapsulation work, and where are its limits?', answer: 'The compiler gives each component an id, adds `_ngcontent-id` to the elements of its template, and extends every selector by this attribute. The host receives `_nghost-id`, to which `:host` refers. Limits: HTML inserted by `innerHTML` has no attribute and is not styled. Children are not reached, apart from their host elements. Global styles still get in. Elements created by libraries remain untouched. The remedy is CSS variables, classes on the host or global styles.' },
    { level: 'scenario', question: 'A designer wants the heading inside a shared card component to be larger on one page only. What do you offer?', answer: 'Not `::ng-deep`, because this depends on the inner structure and breaks with each change. Offer an official way: a CSS variable such as `--card-title-size` with a default, which the page sets on `<app-card>`, or an input `size` for variants of the design system. For completely different content, use content projection. Clarify with the designer whether it is really an exception or a missing variant. Document the variable as part of the interface.' },
    { level: 'production', question: 'How do you decide when to split a component, and how do you keep performance in mind?', answer: 'Split when parts change for different reasons, are reused or need their own tests. Signs are many inputs, long templates and unrelated state. A component costs little, but in tables with thousands of rows, each additional one counts, so measure. Smaller ones often even help, because only the affected ones are checked. More important are virtual scrolling, lazy loading with `@defer` and a good `track`. Do not split so far that every click passes through five levels of outputs; then use a service.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Profile card', task: 'Build a card with name, role and picture, and use it three times.', expected: 'The picture has an alternative text, and all data comes through inputs.' },
    { level: 'intermediate', title: 'Adaptable', task: 'Make the colour and spacing of the card adjustable through CSS variables.', expected: 'A page changes both without `::ng-deep`.' },
    { level: 'advanced', title: 'Real button', task: 'Write a component with the selector `button[appButton]` with a loading state.', expected: 'All properties of a real button remain, and the loading state is announced by screen readers.' },
  ],
  quiz: [
    { question: 'How many instances are created by three <app-card /> elements?', options: ['One', 'Three', 'None', 'It depends on the service'], answer: 1, explanation: 'Each element has its own state.' },
    { question: 'What does :host select?', options: ['The body', 'The element of the component itself', 'The first child', 'The parent'], answer: 1, explanation: 'So you style <app-card> from inside.' },
    { question: 'Which encapsulation is the default?', options: ['None', 'Emulated', 'ShadowDom', 'Global'], answer: 1, explanation: 'Angular limits the selectors through attributes.' },
  ],
  diagrams: [],
};
