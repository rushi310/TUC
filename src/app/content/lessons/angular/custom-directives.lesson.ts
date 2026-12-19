import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'custom-directives',
  title: 'Custom Directives',
  level: 'beginner',
  minutes: 30,
  summary: 'Writing your own directives with host bindings, inputs and outputs: autofocus, tooltip, and one that loads more when scrolling.',

  definition: [
    'You write your own directive with `@Directive`, a selector and a class. It contains behaviour that is to be used at different elements.',
    'In `host`, you describe how it affects its element: properties, classes, attributes and events.',
  ],
  why: [
    'Instead of copying the same code into ten components, you put an attribute on the element.',
    'DOM work is bundled in one tested place.',
  ],
  internals: [
    'An input with the name of the directive receives the value directly: `[appTooltip]="text"`.',
    '`host` is an object: `"[class.x]"` for bindings, `"(click)"` for events, and `role: "button"` for fixed attributes.',
    '`inject(ElementRef).nativeElement` is the element. During server rendering, it lacks browser functions such as `focus` or measurements.',
    '`afterNextRender` runs only in the browser and after the first display. There, access to the DOM is safe.',
    '`DestroyRef.onDestroy` cleans up observers and timers.',
    '`exportAs` gives the directive a name with which templates can access it: `#tip="appTooltip"`.',
    'Inputs are not yet available in the constructor. Read them in `effect`, `computed`, event handlers or later hooks.',
  ],
  syntax: [
    {
      title: 'The parts of a directive',
      level: 'beginner',
      language: 'typescript',
      code: `import { Directive, ElementRef, afterNextRender, booleanAttribute, inject, input, output, signal } from '@angular/core';

@Directive({
  selector: '[appPress]',
  exportAs: 'appPress',
  host: {
    '[class.pressed]': 'pressed()',           // class
    '[attr.aria-pressed]': 'pressed()',       // attribute
    '(click)': 'toggle($event)',              // event
  },
})
export class Press {
  readonly locked = input(false, { transform: booleanAttribute });   // <button appPress locked>
  readonly pressedChange = output<boolean>();
  readonly pressed = signal(false);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterNextRender(() => console.log(this.element.offsetWidth));   // only in the browser
  }
  protected toggle(event: Event): void {
    if (this.locked()) return;
    this.pressed.update((p) => !p);
    this.pressedChange.emit(this.pressed());
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Setting the focus',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, ElementRef, afterNextRender, inject, signal } from '@angular/core';

@Directive({ selector: '[appAutofocus]' })
export class Autofocus {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => element.focus());
  }
}

@Component({
  selector: 'app-root',
  imports: [Autofocus],
  template: \`
    <button type="button" (click)="open.set(true); report()">Search</button>
    @if (open()) {
      <label for="q">Search for</label> <input id="q" appAutofocus />
    }
  \`,
})
export class App {
  protected readonly open = signal(false);
  protected report(): void { setTimeout(() => console.log('focus is on', document.activeElement?.id)); }
}`,
      output: `[Search]
→ click "Search"
console: focus is on q
[Search] Search for []`,
      runnable: true,
      steps: [
        'The directive is created together with the input field as soon as the condition is true.',
        '`afterNextRender` waits until the element is in the page. Then `focus()` works.',
        'The HTML attribute `autofocus` acts only when the page is loaded and not for later elements.',
        'Use it only after an action of the user. An unexpected change of focus is confusing, especially with screen readers.',
      ],
    },
    {
      title: 'A tooltip that can also be used by keyboard',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, Directive, ElementRef, Renderer2, inject, input } from '@angular/core';

let nextId = 0;

@Directive({
  selector: '[appTooltip]',
  host: {
    '[attr.aria-describedby]': 'id',
    '(mouseenter)': 'show()', '(focus)': 'show()',
    '(mouseleave)': 'hide()', '(blur)': 'hide()', '(keydown.escape)': 'hide()',
  },
})
export class Tooltip {
  readonly appTooltip = input.required<string>();
  protected readonly id = 'tooltip-' + nextId++;

  private readonly renderer = inject(Renderer2);
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  private tip?: HTMLElement;

  constructor() { inject(DestroyRef).onDestroy(() => this.hide()); }

  protected show(): void {
    if (this.tip) return;
    this.tip = this.renderer.createElement('div') as HTMLElement;
    this.renderer.setAttribute(this.tip, 'role', 'tooltip');
    this.renderer.setAttribute(this.tip, 'id', this.id);
    this.renderer.appendChild(this.tip, this.renderer.createText(this.appTooltip()));
    this.renderer.insertBefore(this.element.parentNode, this.tip, this.renderer.nextSibling(this.element));
  }
  protected hide(): void {
    this.tip?.remove();
    this.tip = undefined;
  }
}

@Component({
  selector: 'app-root',
  imports: [Tooltip],
  template: \`<label for="pin">PIN</label> <input id="pin" [appTooltip]="'Four digits'" />\`,
})
export class App {}`,
      output: `PIN []
→ type "12" into "PIN"
PIN [12]
Four digits
→ press "Escape" in "PIN"
(no change)
→ leave "PIN"
(no change)`,
      runnable: true,
      steps: [
        'The text comes in through the input with the same name as the directive.',
        'The hint appears both with the mouse and with the focus. With Escape it disappears.',
        'The text is inserted as a text node, so HTML in it would be harmless.',
        '`role="tooltip"` and `aria-describedby` connect both for screen readers.',
        'If the element is removed, `onDestroy` takes the hint along.',
        'For real projects, use the CDK overlay, which also solves the position at the edge of the screen.',
      ],
    },
    {
      title: 'Loading more when scrolling, with cleanup',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Directive, ElementRef, InjectionToken, afterRenderEffect, inject, input, output, signal, ApplicationConfig } from '@angular/core';

type ObserverFactory = (callback: (visible: boolean) => void, margin: string) => { observe(e: Element): void; disconnect(): void };

// The browser function behind a token: so it can be replaced in tests
export const VISIBILITY = new InjectionToken<ObserverFactory>('VISIBILITY', {
  factory: () => (callback, rootMargin) =>
    new IntersectionObserver((entries) => callback(entries.some((e) => e.isIntersecting)), { rootMargin }),
});

@Directive({ selector: '[appReachedEnd]' })
export class ReachedEnd {
  readonly margin = input('200px');
  readonly active = input(true);
  readonly appReachedEnd = output<void>();

  constructor() {
    const element: HTMLElement = inject(ElementRef).nativeElement;
    const create = inject(VISIBILITY);
    afterRenderEffect((onCleanup) => {
      if (!this.active()) return;
      const observer = create((visible) => { if (visible) this.appReachedEnd.emit(); }, this.margin());
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    });
  }
}

@Component({
  selector: 'app-root',
  imports: [ReachedEnd],
  template: \`
    @for (n of items(); track n) { <p>Item {{ n }}</p> }
    <div (appReachedEnd)="more()" [active]="items().length < 4"></div>
    <button type="button" (click)="simulateScroll()">Scroll to the end</button>
  \`,
})
export class App {
  protected readonly simulateScroll = () => report?.(true);
  protected readonly items = signal([1, 2]);
  protected more(): void { this.items.update((list) => [...list, list.length + 1]); }
}

// Only for the demonstration: a replacement that the button controls. Without it, the real observer is used
let report: ((visible: boolean) => void) | undefined;
export const appConfig: ApplicationConfig = {
  providers: [{
    provide: VISIBILITY,
    useValue: ((callback) => ({
      observe: () => { console.log('observing'); report = callback; },
      disconnect: () => { console.log('stopped'); report = undefined; },
    })) satisfies ObserverFactory,
  }],
};`,
      output: `console: observing
Item 1
Item 2
[Scroll to the end]
→ click "Scroll to the end"
Item 3
→ click "Scroll to the end"
console: stopped
Item 4
→ click "Scroll to the end"
(no change)`,
      runnable: true,
      steps: [
        'The directive reports through an output that the end of the list has come near. What happens then is decided by the component.',
        '`afterRenderEffect` runs only in the browser, after rendering, and again if an input that it read changes.',
        'When `active` becomes false, `onCleanup` ends the observation. The same happens when the element is removed.',
        'The browser function is behind a token. In the example, a button controls a replacement.',
        'The real observer reports only changes. If the new entries do not fill the screen, the end stays visible and no further report comes. So load enough per page.',
        'For long lists, also offer a normal button "Load more". Endless scrolling is difficult for keyboard users and makes the footer unreachable.',
      ],
    },
  ],
  lineByLine: [
    { code: "'(mouseenter)': 'show()'", note: 'An event listener on the own element.' },
    { code: 'input(false, { transform: booleanAttribute })', note: 'So the mere attribute `locked` is enough.' },
    { code: 'afterNextRender(() => element.focus())', note: 'After displaying, only in the browser.' },
    { code: 'onCleanup(() => observer.disconnect())', note: 'Runs before the next time and at the end.' },
  ],
  realWorld: [
    'Typical own directives: autofocus, tooltip, click outside, input masks, permission checks, analytics events.',
    'The Angular CDK contains tested directives for focus traps, drag and drop, copying to the clipboard and more.',
    'Analytics directives such as `appTrack="buy"` keep measuring code out of the components.',
  ],
  mistakes: [
    { mistake: 'Reading an input in the constructor.', fix: 'Use `effect`, `computed` or a later hook. Required inputs otherwise throw an error.' },
    { mistake: 'DOM access during server rendering.', fix: 'Move it to `afterNextRender` or an event handler.' },
    { mistake: 'Observers and listeners without cleanup.', fix: 'Use `host`, `onCleanup` or `DestroyRef`.' },
    { mistake: '`innerHTML` with the value of an input.', fix: 'Use text nodes or a template.' },
    { mistake: '`@HostListener` and `@HostBinding` in new code.', fix: 'Use the `host` object.' },
  ],
  bestPractices: [
    'Small directives with a clear name.',
    'Use `host` first, and `ElementRef` only if it is necessary.',
    'Think of keyboard, touch and screen readers.',
    'Put browser functions behind tokens, so that they can be tested.',
    'Look in the CDK before you write something yourself.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you create a custom attribute directive?', answer: 'A class with `@Directive({ selector: "[appHighlight]" })`. In `host` you describe bindings and events for the element, and inputs supply settings. The component that uses it enters it in `imports` and writes the attribute on an element. `ng generate directive` creates the files.' },
    { level: 'beginner', question: 'How does a directive get access to its element?', answer: 'With `inject(ElementRef).nativeElement`. Often this is not necessary, because classes, attributes and events can be described in `host`. Direct access is needed for functions such as `focus()` or for measurements. Do this after rendering, for example in `afterNextRender`, since the element may not yet be in the page or may not exist in full on the server.' },
    { level: 'intermediate', question: 'Why should you use the host object instead of @HostListener and @HostBinding?', answer: 'All effects on the element are in one place, and the compiler checks the types of the expressions. The decorators exist only for compatibility, and the official guidelines advise against them. They also spread the description over the whole class. The function is the same. Automatic migrations convert existing code.' },
    { level: 'intermediate', question: 'What does exportAs do in a directive?', answer: 'It gives the directive a name, under which a template variable receives the instance: `<div appTooltip #tip="appTooltip">`. The template can then call public methods or read signals, such as `tip.toggle()`. Without the name, `#tip` would refer to the HTML element. Known examples are `#f="ngForm"` and `#rla="routerLinkActive"`.' },
    { level: 'advanced', question: 'How do you write a directive that is safe for server-side rendering?', answer: 'Classes, attributes and events in `host` work everywhere, so prefer these. Access to browser functions belongs in `afterNextRender`, `afterRenderEffect` or event handlers, which do not run on the server. Do not change the DOM structure before hydration, because otherwise it does not match. If content must already be right on the server, it should come from the template. Ids must be the same on both sides. Test by rendering with `renderApplication` or by looking at the HTML without JavaScript.' },
    { level: 'scenario', question: 'A numeric-only directive blocks keys with preventDefault, and users complain that pasting and deleting no longer work. How do you improve it?', answer: 'Blocking keys always misses cases: pasting, autofill, dictation, shortcuts and phone keyboards. Instead react to `input`, and clean the value, or better, allow everything and show a message during validation. Use `inputmode="numeric"`, so that phones show the number keyboard. For formatted values, such as card numbers, use a tested mask library. If the directive stays, it must keep the cursor position and inform the form. Test with pasting and a screen reader.' },
    { level: 'production', question: 'How do you test custom directives?', answer: 'With a small test component that uses the directive as in practice. Check the visible effect: attributes, classes, focus and emitted events, after real events such as `focus` or `keydown`. Also test changing inputs and removal: after that no listener or observer may remain. Browser functions such as `IntersectionObserver` are behind a token and are replaced. What depends on real layout, such as positions, is tested in a real browser with Playwright. An axe check belongs to anything that can be operated.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Highlight', task: 'Write a directive that colours an element while the mouse or the focus is on it.', expected: 'The colour is an input with a default value.' },
    { level: 'intermediate', title: 'Copy', task: 'Write `appCopy`, which copies a text to the clipboard when clicked and reports the success.', expected: 'An error in copying is also reported.' },
    { level: 'advanced', title: 'Long press', task: 'Write a directive that reports pressing for at least 500 ms, with mouse, touch and keyboard.', expected: 'Moving away or leaving cancels it, and no timer remains.' },
  ],
  quiz: [
    { question: 'Where do you describe the events of the own element?', options: ['In template', 'In host', 'In providers', 'In imports'], answer: 1, explanation: 'For example host: { "(click)": "toggle()" }.' },
    { question: 'When does afterNextRender run?', options: ['In the constructor', 'On the server', 'After displaying, only in the browser', 'When destroying'], answer: 2, explanation: 'So access to the DOM is safe there.' },
    { question: 'How does the input of [appTooltip]="text" have to be named?', options: ['text', 'appTooltip', 'value', 'tooltip'], answer: 1, explanation: 'The name must match the attribute, or be given as an alias.' },
  ],
  diagrams: [],
};
