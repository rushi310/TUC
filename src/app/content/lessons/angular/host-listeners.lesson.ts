import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'host-listeners',
  title: 'Host Listeners',
  level: 'intermediate',
  minutes: 20,
  summary: 'Listening to events on your own element, on the document and the window, with the host object instead of @HostListener, and with the keyboard in mind.',

  definition: [
    'A host listener reacts to events on the element that carries the component or directive. It is declared in `host`: `"(click)": "toggle()"`.',
    'With the prefixes `window:`, `document:` and `body:`, it listens to these global objects.',
  ],
  why: [
    'Components often have to react to clicks, keys or the focus on themselves, without the user writing an event handler.',
    'Angular removes the listener automatically, so no leak arises.',
  ],
  internals: [
    'The expression is evaluated in the component: methods and fields are called without `this`. `$event` is the event.',
    'Keys can be filtered: `(keydown.enter)`, `(keydown.escape)`, `(keydown.control.s)` or `(keydown.code.KeyS)` for the position on the keyboard.',
    'Events that bubble from children also reach the host.',
    'If the expression returns `false`, Angular calls `preventDefault()`. Clearer is to call it yourself.',
    'Each call marks the component for checking. For events such as `scroll` or `mousemove`, this is frequent.',
    'On the server, no events arise. Host listeners cause no problems there. `window:` listeners are only active in the browser.',
    '`@HostListener` does the same as a decorator. The guidelines recommend `host`, since everything is in one place and the compiler checks it.',
  ],
  syntax: [
    {
      title: 'Declaring listeners',
      level: 'beginner',
      language: 'typescript',
      code: `import { Directive, HostListener, output } from '@angular/core';

@Directive({
  selector: '[appShortcuts]',
  host: {
    '(click)': 'onClick($event)',
    '(keydown.enter)': 'confirmed.emit()',
    '(keydown.control.s)': 'save($event)',
    '(document:click)': 'onDocumentClick($event)',
    '(window:resize)': 'onResize()',
  },
})
export class Shortcuts {
  readonly confirmed = output<void>();
  protected onClick(event: MouseEvent): void { console.log(event.clientX); }
  protected save(event: Event): void { event.preventDefault(); }       // do not open the save dialog of the browser
  protected onDocumentClick(event: Event): void { console.log(event.target); }
  protected onResize(): void {}
}

// Old notation: understand it, but do not use it in new code
@Directive({ selector: '[appOld]' })
export class Old {
  @HostListener('click', ['$event']) onClick(event: MouseEvent): void { console.log(event.clientX); }
}`,
    },
  ],
  examples: [
    {
      title: 'A switch that reacts to itself',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, model, signal } from '@angular/core';

@Component({
  selector: 'button[appSwitch]',
  host: {
    type: 'button',
    role: 'switch',
    '[attr.aria-checked]': 'on()',
    '(click)': 'on.set(!on())',
  },
  template: \`<ng-content />: {{ on() ? 'on' : 'off' }}\`,
})
export class Switch { readonly on = model(false); }

@Component({
  selector: 'app-root',
  imports: [Switch],
  template: \`
    <button appSwitch [(on)]="dark">Dark mode</button>
    <p>{{ dark() ? 'dark' : 'light' }}</p>
  \`,
})
export class App { protected readonly dark = signal(false); }`,
      output: `[Dark mode: off]
light
→ click "Dark mode: off"
[Dark mode: on]
dark
→ click "Dark mode: on"
[Dark mode: off]
light`,
      runnable: true,
      steps: [
        'The component handles the click on its own element. The parent only binds the value.',
        'As the host is a real button, Enter and the space bar trigger a click without additional code.',
        'State and semantics (`aria-checked`) are in the same object.',
      ],
    },
    {
      title: 'Closing a menu: click outside and Escape',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-menu',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'close(true)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: \`
    <button #toggle type="button" [attr.aria-expanded]="open()" (click)="open.set(!open())">Menu</button>
    @if (open()) { <button type="button">Profile</button> <button type="button">Sign out</button> }
  \`,
})
export class Menu {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');
  protected readonly open = signal(false);

  protected close(returnFocus: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    if (returnFocus) this.toggle().nativeElement.focus();
    console.log('closed', returnFocus ? 'by Escape' : 'by leaving');
  }
  protected onDocumentClick(event: Event): void {
    if (!this.host.contains(event.target as Node)) this.close(false);
  }
  protected onFocusOut(event: FocusEvent): void {
    if (event.relatedTarget && !this.host.contains(event.relatedTarget as Node)) this.close(false);
  }
}

@Component({
  selector: 'app-root',
  imports: [Menu],
  template: \`<app-menu /> <button type="button">Elsewhere</button> <button type="button" (click)="escape()">Press Escape in the menu</button>\`,
})
export class App {
  protected escape(): void {
    const menu = document.querySelector('app-menu button')!;
    setTimeout(() => {
      (menu as HTMLElement).click();
      setTimeout(() => menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })), 10);
    });
  }
}`,
      output: `[Menu] [Elsewhere] [Press Escape in the menu]
→ click "Menu"
[Menu] [Profile] [Sign out] [Elsewhere] [Press Escape in the menu]
→ click "Profile"
(no change)
→ click "Elsewhere"
console: closed by leaving
[Menu] [Elsewhere] [Press Escape in the menu]
→ click "Press Escape in the menu"
console: closed by Escape
→ wait 50 ms
(no change)`,
      runnable: true,
      steps: [
        'The click on "Profile" is inside, so the menu stays open here.',
        'A click elsewhere reaches the `document` listener, and `contains` finds that it was outside.',
        '`keydown.escape` is on the host: key events of the children bubble up to it.',
        '`focusout` closes the menu if you leave it with Tab. `relatedTarget` is the new element.',
        'After Escape, the focus returns to the button, so keyboard users do not lose their place.',
        'If the component is removed, Angular also removes the listener on `document`.',
      ],
    },
    {
      title: 'Frequent events without unnecessary work',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, Directive, ElementRef, HostListener, afterNextRender, computed, inject, output, signal } from '@angular/core';

let checks = 0;

// Simple but expensive: each event marks the component
@Component({ selector: 'app-simple', template: '<p>simple, wide: {{ wide() }} {{ count() }}</p>' })
export class Simple {
  protected readonly wide = signal(false);
  protected count(): string { checks++; return ''; }
  @HostListener('mousemove', ['$event']) onMove(e: MouseEvent): void { this.wide.set(e.clientX > 100); }
}

// Better: an own listener that reports only real changes
@Directive({ selector: '[appPointerZone]' })
export class PointerZone {
  readonly appPointerZone = output<'left' | 'right'>();
  constructor() {
    const element: HTMLElement = inject(ElementRef).nativeElement;
    const destroyed = new AbortController();
    inject(DestroyRef).onDestroy(() => destroyed.abort());
    let last = '';
    afterNextRender(() => {
      element.addEventListener('mousemove', (e) => {
        const zone = e.clientX > 100 ? 'right' : 'left';
        if (zone !== last) { last = zone; this.appPointerZone.emit(zone); }
      }, { passive: true, signal: destroyed.signal });
    });
  }
}

@Component({
  selector: 'app-root',
  imports: [Simple, PointerZone],
  template: \`
    <app-simple />
    <p id="zone" (appPointerZone)="zones.update(add)">zone changes: {{ changes() }}</p>
    <button type="button" (click)="move('app-simple')">Move over simple</button>
    <button type="button" (click)="move('#zone')">Move over zone</button>
  \`,
})
export class App {
  protected readonly zones = signal(0);
  protected readonly add = (n: number) => n + 1;
  protected readonly changes = computed(() => this.zones());

  protected async move(selector: string): Promise<void> {
    const target = document.querySelector(selector)!;
    checks = 0;
    for (const clientX of [10, 20, 30, 150, 160]) {
      target.dispatchEvent(new MouseEvent('mousemove', { clientX }));
      await new Promise((r) => setTimeout(r, 100));
    }
    console.log(selector, 'template checks of Simple:', checks);
  }
}`,
      output: `simple, wide: false
zone changes: 0
[Move over simple] [Move over zone]
→ click "Move over simple"
(no change)
→ wait 900 ms
console: app-simple template checks of Simple: 5
simple, wide: true
→ click "Move over zone"
zone changes: 1
→ wait 900 ms
console: #zone template checks of Simple: 0
zone changes: 2`,
      runnable: true,
      steps: [
        'In `Simple`, the template is checked at each of the 5 movements, although the value has changed only once.',
        'The directive compares first and emits only at a real change.',
        'A listener registered by hand does not mark any component. Only `emit` and the changed signal do.',
        '`passive: true` promises not to prevent scrolling. It matters for `touchmove` and `wheel`, and host listeners cannot set it.',
        '`AbortController` removes all listeners at once. The same works for several events.',
        'First measure whether it matters. For clicks and keys, `host` is always right.',
      ],
    },
  ],
  lineByLine: [
    { code: "'(click)': 'toggle($event)'", note: 'Event and expression as texts. Both are checked by the compiler.' },
    { code: "'(document:click)': '…'", note: 'A listener on `document`, removed automatically.' },
    { code: "'(keydown.escape)': 'close()'", note: 'Only for this key.' },
    { code: 'this.host.contains(event.target as Node)', note: 'Was the click within the component?' },
  ],
  realWorld: [
    'Menus, dialogs, tooltips, shortcuts and drag and drop.',
    '`(window:beforeunload)` warns of unsaved data when the tab is closed.',
    '`(window:online)` and `(window:offline)` report the state of the connection.',
  ],
  mistakes: [
    { mistake: '`role="button"` with only a `click` listener on a `div`.', fix: 'Use a real button. Otherwise keyboard and focus are missing.' },
    { mistake: 'Global shortcuts that also work while typing in a field.', fix: 'Check whether the target is an input field, and use modifiers.' },
    { mistake: '`addEventListener` without removal.', fix: 'Use `host`, or clean up with `DestroyRef`.' },
    { mistake: '`(window:scroll)` for sticky headers or animations.', fix: 'Use CSS `position: sticky` or `IntersectionObserver`.' },
    { mistake: '`stopPropagation()` to prevent closing.', fix: 'Other listeners then no longer work. Check with `contains`.' },
  ],
  bestPractices: [
    'Declare listeners in `host`.',
    'Think of keyboard, touch and focus for each mouse event.',
    'Put reusable behaviour into directives.',
    'Keep global listeners few, and only active when needed.',
    'Return the focus when something closes.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you listen to events on the host element of a component?', answer: 'With the `host` object in the decorator: `host: { "(click)": "toggle()", "(keydown.escape)": "close()" }`. The expression calls methods of the class, and `$event` is the event. Angular removes the listeners when the component is destroyed. In older code, `@HostListener("click")` does the same.' },
    { level: 'beginner', question: 'How do you react to a key such as Escape in Angular?', answer: 'With a key filter in the event name: `(keydown.escape)="close()"`, in the template or in `host`. Combinations such as `(keydown.control.s)` are possible too. For the whole page use `(document:keydown.escape)`. If the browser has its own action for it, call `$event.preventDefault()`.' },
    { level: 'intermediate', question: 'How do you implement a click-outside behaviour?', answer: 'Listen in `host` to `(document:click)`, and check with `hostElement.contains(event.target)` whether the click was inside. If not, close. In addition Escape and leaving with Tab belong to it, for which `focusout` with `relatedTarget` is suitable. A trap: if the clicked element was removed from the page by the click itself, `contains` returns false. Then `event.composedPath()` helps.' },
    { level: 'intermediate', question: 'Why is @HostListener discouraged in current Angular?', answer: 'It exists only for compatibility. The `host` object shows all bindings and listeners of the element in one place instead of spread over the class. The compiler checks expressions and types in it. The decorators also need an array for arguments, which is easily forgotten. The function is the same, so old code need not be converted immediately.' },
    { level: 'advanced', question: 'What is the change detection cost of a (window:scroll) host listener, and how do you avoid it?', answer: 'Each event calls the Angular listener, which marks the component and its ancestors, and schedules an update. Several events within one frame are combined, but scrolling still causes up to one run per frame, in every instance of the component. Avoid it by registering the listener yourself and only setting a signal if something relevant changes. Setting a signal to the same value triggers nothing. Better still is CSS (`position: sticky`, scroll-driven animations) or `IntersectionObserver`. `passive: true` is also only possible with your own listener.' },
    { level: 'scenario', question: 'Pressing Ctrl+S should save from anywhere on a form page, but not break typing or other pages. How do you build it?', answer: 'In the page component: `host: { "(document:keydown.control.s)": "save($event)", "(document:keydown.meta.s)": "save($event)" }`, the latter for macOS. In the method, call `preventDefault()`, so that the browser dialog does not open, and check that saving is allowed and not already running. As the listener belongs to the page, it disappears when leaving it. While typing, the combination is harmless because of the modifier. Display the shortcut to users, and give feedback that is also announced. If a dialog is open, it should have priority.' },
    { level: 'production', question: 'How would you organise keyboard shortcuts in a large application?', answer: 'Through a central service with one listener on `document`. Components register shortcut, description and action, and are removed automatically through `DestroyRef`. The service knows the context: the topmost dialog has priority, and in text fields only combinations with modifiers apply. It reports duplicates in development mode and creates a help page. Avoid combinations of the browser and of screen readers, and pay attention to different keyboard layouts by choosing between `key` and `code` deliberately. WCAG demands that shortcuts with a single letter can be switched off or changed.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Counter with keys', task: 'Build a component that reacts to the plus and minus keys when it has the focus.', expected: 'It can be reached with Tab and shows its focus.' },
    { level: 'intermediate', title: 'Offline notice', task: 'Show a notice when the connection is lost, with `window:offline` and `window:online`.', expected: 'The initial state is also right, and nothing fails on the server.' },
    { level: 'advanced', title: 'Shortcut directive', task: 'Write `appShortcut="ctrl+k"`, which triggers its button.', expected: 'It considers text fields, macOS and dialogs that are open.' },
  ],
  quiz: [
    { question: 'How do you listen to the window from a component?', options: ["'(window:resize)' in host", "'[window]' in host", 'window.on()', 'Not possible'], answer: 0, explanation: 'document: and body: are also possible.' },
    { question: 'Who removes a listener declared in host?', options: ['You in ngOnDestroy', 'Angular', 'Nobody', 'The browser when reloading'], answer: 1, explanation: 'This is an advantage over addEventListener.' },
    { question: 'How do you recognise a click outside the component?', options: ['event.outside', '!host.contains(event.target)', 'event.target === null', 'With blur only'], answer: 1, explanation: 'The listener is on the document.' },
  ],
  diagrams: [],
};
