import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'event-binding',
  title: 'Event Binding',
  level: 'beginner',
  minutes: 25,
  summary: 'Reacting to clicks, input and keys with round brackets, using $event with types, key filters, and stopping events.',

  definition: [
    'With `(event)="statement"`, a method of the component runs when the event occurs, for example `(click)="save()"`.',
    'It works for all DOM events and for the outputs of components and directives.',
  ],
  why: [
    'Events are the way from the page back to your code.',
    'Angular removes the listeners by itself when the element disappears. You need no `removeEventListener`.',
  ],
  internals: [
    '`$event` is the event. For DOM events it is the event object, and for outputs it is the value sent.',
    'After a handler from a template, Angular marks the component for checking. That is why even normal fields are updated here.',
    'Key filters such as `(keydown.enter)` and `(keydown.control.s)` call the handler only for this key.',
    '`(keydown.enter)` refers to the property `key`. With `code.`, such as `(keydown.code.keya)`, the position on the keyboard applies.',
    'If the handler returns exactly `false`, Angular calls `preventDefault()`. Clearer is an explicit call.',
    'Listeners are called in the order of the template, and then the event moves up to the parents, as usual in the browser.',
  ],
  syntax: [
    {
      title: 'Events and $event',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, output } from '@angular/core';

@Component({ selector: 'app-rating', template: \`<button type="button" (click)="rated.emit(5)">5 stars</button>\` })
export class Rating { readonly rated = output<number>(); }

@Component({
  selector: 'app-demo',
  imports: [Rating],
  template: \`
    <button type="button" (click)="save()">Save</button>
    <button type="button" (click)="show = !show; log('toggled')">several statements</button>
    <input #box (input)="search(box.value)" />                 <!-- typed value -->
    <input (keydown.enter)="log('enter')" (keydown.escape)="log('escape')" />
    <form (submit)="send($event)"><button>Send</button></form>
    <app-rating (rated)="log('rating ' + $event)" />           <!-- output: $event is a number -->
  \`,
})
export class Demo {
  protected show = false;
  protected save(): void {}
  protected search(text: string): void {}
  protected log(text: string): void { console.log(text); }
  protected send(event: SubmitEvent): void { event.preventDefault(); }
}`,
    },
  ],
  examples: [
    {
      title: 'Clicks and typed input',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <label for="text">Message</label>
    <input id="text" #box (input)="length.set(box.value.length)" />
    <p>{{ length() }} of 10 characters</p>
    <button type="button" (click)="clear(box)">Clear</button>
  \`,
})
export class App {
  protected readonly length = signal(0);

  protected clear(box: HTMLInputElement): void {
    box.value = '';
    this.length.set(0);
    box.focus();
  }
}`,
      output: `Message []
0 of 10 characters
[Clear]
→ type "Hello" into "Message"
Message [Hello]
5 of 10 characters
→ click "Clear"
Message []
0 of 10 characters`,
      runnable: true,
      steps: [
        '`(input)` occurs with each change, and `(change)` only when leaving the field.',
        'With the variable `#box`, the type is known: `HTMLInputElement`. No assertion is needed.',
        'The element can also be passed to a method.',
        'After clearing, the focus returns to the field, so the user can go on typing immediately.',
      ],
    },
    {
      title: 'Keys, $event and preventDefault',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <form (submit)="add($event)">
      <label for="tag">Tag</label>
      <input id="tag" name="tag" autocomplete="off" (keydown.escape)="reset($event)" (keydown)="onKey($event)" />
      <button>Add</button>
    </form>
    <p>{{ tags().join(', ') || 'no tags' }}</p>
  \`,
})
export class App {
  protected readonly tags = signal<readonly string[]>([]);

  protected add(event: SubmitEvent): void {
    event.preventDefault();                                  // do not reload the page
    const form = event.target as HTMLFormElement;
    const tag = String(new FormData(form).get('tag') ?? '').trim();
    if (tag && !this.tags().includes(tag)) this.tags.update((list) => [...list, tag]);
    form.reset();
  }
  protected reset(event: Event): void {
    (event.target as HTMLInputElement).value = '';
  }
  protected onKey(event: KeyboardEvent): void {
    const { value } = event.target as HTMLInputElement;
    if (event.key === 'Backspace' && value === '') this.tags.update((list) => list.slice(0, -1));
  }
}`,
      output: `Tag [] [Add]
no tags
→ type "css" into "Tag"
Tag [css] [Add]
→ click "Add"
Tag [] [Add]
css
→ type "java" into "Tag"
Tag [java] [Add]
→ press "Escape" in "Tag"
Tag [] [Add]
→ press "Backspace" in "Tag"
no tags`,
      runnable: true,
      steps: [
        '`(submit)` at the form reacts to the button and to the Enter key alike.',
        'Without `preventDefault()`, the browser would send the form and reload the page.',
        'The filter `.escape` calls `reset` only for this key.',
        '`event.target` has only the general type `EventTarget`. That is why an assertion is necessary. A reference variable avoids it.',
      ],
    },
    {
      title: 'Propagation, outside clicks and frequent events',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, DestroyRef, ElementRef, Renderer2, inject, signal } from '@angular/core';

@Component({
  selector: 'app-menu',
  host: {
    '(document:click)': 'closeIfOutside($event)',
    '(keydown.escape)': 'open.set(false)',
  },
  template: \`
    <button type="button" [attr.aria-expanded]="open()" (click)="open.set(!open())">Menu</button>
    @if (open()) { <p>Profile, Settings</p> }
  \`,
})
export class Menu {
  private readonly element: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly open = signal(false);

  protected closeIfOutside(event: Event): void {
    if (!this.element.contains(event.target as Node)) this.open.set(false);
  }
}

@Component({
  selector: 'app-root',
  imports: [Menu],
  template: \`
    <app-menu />
    <div (click)="log('card')">
      <button type="button" (click)="log('like')">Like</button>
      <button type="button" (click)="remove($event)">Remove</button>
    </div>
  \`,
})
export class App {
  constructor() {
    // passive: the browser may scroll without waiting for the handler
    const stop = inject(Renderer2).listen('window', 'scroll', () => console.log('scroll'), { passive: true });
    inject(DestroyRef).onDestroy(stop);
  }
  protected log(text: string): void { console.log(text); }
  protected remove(event: Event): void {
    event.stopPropagation();
    console.log('remove');
  }
}`,
      output: `[Menu]
[Like] [Remove]
→ click "Like"
console: like
console: card
→ click "Remove"
console: remove
→ click "Menu"
Profile, Settings
→ click "Like"
console: like
console: card`,
      runnable: true,
      steps: [
        'A click moves up from the button to the card. So both handlers run.',
        '`stopPropagation()` ends this. But then the menu does not notice the click either. Use it sparingly.',
        'In `host`, `document:click` listens to the whole page. Angular removes the listener with the component.',
        'The menu closes if the click was outside. The last action shows this: the line "Profile, Settings" has disappeared.',
        'For very frequent events, use `Renderer2.listen` with options, and react only when something really changes. A signal with the same value triggers nothing.',
        'A card with a click handler is not operable by keyboard. In real pages, use a link or button.',
      ],
    },
  ],
  lineByLine: [
    { code: '(click)="save()"', note: 'Calls the method. The brackets are necessary.' },
    { code: '(keydown.enter)', note: 'Only for this key.' },
    { code: '$event', note: 'The event object, or for outputs the value sent.' },
    { code: "'(document:click)': …", note: 'A listener for the whole page in `host`.' },
  ],
  realWorld: [
    'Search fields react to `(input)`, usually with a delay so that not every letter triggers a request.',
    'Keyboard shortcuts such as Ctrl+K open the search in many applications, also in this one.',
    'With server rendering and event replay, Angular remembers clicks before hydration and carries them out afterwards.',
  ],
  mistakes: [
    { mistake: '`(click)="save"` without brackets.', fix: 'Nothing happens. Write `save()`.' },
    { mistake: 'Click handlers on `div` and `span`.', fix: 'Use `button` or `a`, or keyboard users are excluded.' },
    { mistake: 'Form without `preventDefault` or Angular forms.', fix: 'The page reloads. Call it in `(submit)`.' },
    { mistake: '`addEventListener` in the class without removal.', fix: 'Use the template, `host` or `Renderer2.listen` with cleanup.' },
    { mistake: 'Using `keypress`.', fix: 'It is outdated. Use `keydown`.' },
  ],
  bestPractices: [
    'Name handlers by what they do: `save()`, not `onClick()`.',
    'Pass the values needed, not the whole event.',
    'React to `submit`, not to the click on the button.',
    'Keep logic out of the template.',
    'Make everything usable with mouse, touch and keyboard.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you react to a click in an Angular template?', answer: 'With event binding: `<button (click)="save()">`. In the round brackets is the name of the event, and in the quotation marks the statement. With `$event`, you can pass the event object. When the element is removed, Angular removes the listener automatically.' },
    { level: 'beginner', question: 'What is $event in Angular?', answer: 'A special variable in event bindings. For DOM events it contains the browser\'s event object, such as `MouseEvent`. For an output of a component it contains the value that was passed to `emit()`. So `(rated)="save($event)"` receives, for example, a number.' },
    { level: 'intermediate', question: 'How do you handle keyboard shortcuts in a template?', answer: 'With filters: `(keydown.enter)`, `(keydown.escape)` or combinations such as `(keydown.control.s)`. They compare with the `key` of the event. For shortcuts of the whole page, `host: { "(document:keydown.control.k)": "open($event)" }` is suitable, with `preventDefault()` if the browser uses the key itself. Make sure that they do not disturb typing in fields or screen readers.' },
    { level: 'intermediate', question: 'Why is event.target not typed as an input element, and what is a clean solution?', answer: 'The target of an event can be any element, even a child, so the type is `EventTarget`. Without an assertion, `.value` is not available. Cleaner is a reference variable: `<input #box (input)="search(box.value)">`, as its type is known. With forms, use Signal Forms or reactive forms, where no access to the event is necessary.' },
    { level: 'advanced', question: 'What happens in Angular after an event handler from a template has run?', answer: 'The listener created by the compiler marks the view and its parents as to be checked and plans an update. That is why fields that are not signals are also updated. This does not apply to listeners added yourself with `addEventListener`: there, only signals or `markForCheck` inform Angular. The update runs after the handler, so the DOM still has the old state inside it. If you need the new one, use `afterNextRender`.' },
    { level: 'scenario', question: 'Clicking "Delete" in a table row also opens the detail page. How do you solve it?', answer: 'The click moves up from the button to the row, which has its own handler. The quick solution is `stopPropagation()` in the handler of the button. Better is to make the structure clear: not the whole row is clickable, but the name is a real link to the details. Then there is no conflict, and keyboard and screen reader users can reach both. If the row must remain clickable, check there whether the click came from a button.' },
    { level: 'production', question: 'How do you handle scroll and pointer move events without hurting performance?', answer: 'First ask whether the event is necessary: `position: sticky`, scroll animations with CSS and `IntersectionObserver` often replace it. Otherwise register it as passive, so that scrolling does not wait. Do only a little in the handler, and collect work with `requestAnimationFrame`. Set a signal only if something visible changes. Do not read measurements after writing styles, or layouts are calculated repeatedly. Measure in the Performance panel on a slow device and watch the INP value in operation.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Counter with keys', task: 'Change a number with buttons and with the arrow keys.', expected: 'The value stays between 0 and 10.' },
    { level: 'intermediate', title: 'Tag input', task: 'Extend the example by removing single tags with a button.', expected: 'After removing, the focus goes to a sensible place.' },
    { level: 'advanced', title: 'Command palette', task: 'Open a dialog with Ctrl+K and close it with Escape or a click outside.', expected: 'The focus returns to the previous element.' },
  ],
  quiz: [
    { question: 'What is wrong in (click)="save"?', options: ['The quotation marks', 'The missing brackets of the call', 'The name of the event', 'Nothing'], answer: 1, explanation: 'Without brackets, the method is only named and not executed.' },
    { question: 'What does $event contain for an output with emit(5)?', options: ['A MouseEvent', '5', 'undefined', 'The component'], answer: 1, explanation: 'For outputs it is the value sent.' },
    { question: 'Which event occurs at every single character typed?', options: ['change', 'input', 'submit', 'blur'], answer: 1, explanation: 'change only occurs when the field is left.' },
  ],
  diagrams: [],
};
