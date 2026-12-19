import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'property-binding',
  title: 'Property Binding',
  level: 'beginner',
  minutes: 25,
  summary: 'Setting properties, attributes, classes and styles with square brackets, and the difference between a DOM property and an HTML attribute.',

  definition: [
    'With `[name]="expression"`, you set a property of an element, a component input or a directive input to the value of an expression.',
    'Special forms are `[attr.name]` for attributes, `[class.name]` for single classes and `[style.name]` for single styles.',
  ],
  why: [
    'Values keep their type: a boolean remains a boolean, and an object remains an object. Interpolation only creates text.',
    'Classes and styles follow the state without code in the class.',
  ],
  internals: [
    'An attribute stands in the HTML text and gives the initial value. A property belongs to the element object in memory and has the current value. `<input value="a">` starts with "a", but after typing only the property changes.',
    'Angular first looks for an input with this name on components and directives, and then for a DOM property. If neither exists, there is a compile error.',
    'Names sometimes differ: the attribute `for` corresponds to `htmlFor`, `colspan` to `colSpan`, and `class` to `className`. Angular accepts `[for]`, `[class]` and `[colspan]`.',
    'ARIA attributes can be written as `[aria-label]` or `[attr.aria-label]`.',
    'With `[attr.x]`, `null` and `undefined` remove the attribute.',
    '`[class]` and `[style]` accept texts and objects. They complement fixed classes and do not replace them.',
    'For `[innerHTML]`, `[href]` and `[src]`, Angular checks the value and removes dangerous content.',
  ],
  syntax: [
    {
      title: 'All forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-demo',
  template: \`
    <button type="button" [disabled]="busy()">Save</button>             <!-- DOM property -->
    <td [attr.colspan]="3" [attr.data-id]="id()"></td>                  <!-- attribute -->
    <button type="button" [attr.aria-expanded]="open()">Menu</button>

    <p [class.active]="open()" class="text">one class</p>
    <p [class]="{ active: open(), busy: busy() }">several classes</p>
    <p [class]="'level level-' + id()">text with classes</p>

    <div [style.width.%]="progress()">with unit</div>
    <div [style.--accent]="color()">CSS variable</div>
    <div [style]="{ color: color(), 'font-weight': 600 }">several</div>

    <img src="/fixed.svg" alt="" />                                     <!-- fixed: no brackets -->
  \`,
})
export class Demo {
  protected readonly busy = signal(false);
  protected readonly open = signal(true);
  protected readonly id = signal(7);
  protected readonly progress = signal(40);
  protected readonly color = signal('teal');
}`,
    },
  ],
  examples: [
    {
      title: 'Disabling a button and setting classes',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <p id="status" class="box" [class.full]="full()" [title]="seats() + ' seats left'">
      {{ full() ? 'Fully booked' : 'Seats: ' + seats() }}
    </p>
    <button type="button" [disabled]="full()" (click)="book()">Book</button>
  \`,
})
export class App {
  protected readonly seats = signal(2);
  protected readonly full = computed(() => this.seats() === 0);

  protected book(): void {
    this.seats.update((n) => n - 1);
    setTimeout(() => {
      const p = document.getElementById('status')!;
      console.log(p.className, '|', p.title);
    });
  }
}`,
      output: `Seats: 2
[Book]
→ click "Book"
console: box | 1 seats left
Seats: 1
→ click "Book"
console: box full | 0 seats left
Fully booked
[Book] (disabled)`,
      runnable: true,
      steps: [
        '`[disabled]="full()"` passes a real boolean.',
        '`[class.full]` adds the class or removes it. The fixed class `box` remains.',
        '`[title]` combines text and value in an expression.',
        'Reading the element in `setTimeout` is only for demonstration: the DOM is updated shortly after the method.',
      ],
    },
    {
      title: 'Attribute and property are not the same',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <label for="f">Name</label> <input id="f" value="Asha" />
    <button type="button" (click)="inspect()">Inspect</button>
    <button type="button" id="menu" [attr.aria-expanded]="open()" [attr.aria-controls]="open() ? 'list' : null"
      (click)="open.set(!open())">Menu</button>
  \`,
})
export class App {
  protected readonly open = signal(false);

  protected inspect(): void {
    const input = document.querySelector<HTMLInputElement>('#f')!;
    console.log('attribute:', input.getAttribute('value'), '| property:', input.value);
    const menu = document.getElementById('menu')!;
    console.log(menu.getAttribute('aria-expanded'), menu.hasAttribute('aria-controls'));
  }
}`,
      output: `Name [Asha] [Inspect] [Menu]
→ click "Inspect"
console: attribute: Asha | property: Asha
console: false false
→ type "Ravi" into "Name"
Name [Ravi] [Inspect] [Menu]
→ click "Menu"
(no change)
→ click "Inspect"
console: attribute: Asha | property: Ravi
console: true true`,
      runnable: true,
      steps: [
        'After typing, the attribute still contains the initial value. Only the property knows the current text.',
        'That is why Angular binds to properties by default.',
        '`aria-expanded` must be present with "true" or "false". `[attr.…]="false"` writes the text "false".',
        'With `null`, `aria-controls` is removed completely, as long as the list does not exist.',
      ],
    },
    {
      title: 'Objects, order of priority and safety',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, input, signal } from '@angular/core';

@Component({
  selector: 'app-bar',
  host: { class: 'bar', '[class.done]': 'value() >= max()', '[style.--part]': 'part()', role: 'progressbar',
    '[attr.aria-valuenow]': 'value()', '[attr.aria-valuemax]': 'max()', 'aria-valuemin': '0' },
  template: \`{{ value() }} of {{ max() }}\`,
})
export class Bar {
  readonly value = input.required<number>();
  readonly max = input(100);
  protected readonly part = computed(() => (this.value() / this.max()).toFixed(2));
}

@Component({
  selector: 'app-root',
  imports: [Bar],
  template: \`
    <app-bar class="wide" [value]="steps()" [max]="3" />
    <p id="text" [class]="classes()" [class.big]="true" [style.color]="null" style="color: red">Text</p>
    <div id="html" [innerHTML]="html"></div>
    <a id="link" [href]="url">Link</a>
    <button type="button" (click)="steps.set(3)">Finish</button>
    <button type="button" (click)="inspect()">Inspect</button>
  \`,
})
export class App {
  protected readonly steps = signal(1);
  protected readonly classes = computed(() => ({ info: true, big: false }));
  protected readonly html = '<b>bold</b><img src="x" onerror="alert(1)">';
  protected readonly url = 'javascript:alert(1)';

  protected inspect(): void {
    const bar = document.querySelector<HTMLElement>('app-bar')!;
    console.log(bar.className, '|', bar.style.getPropertyValue('--part'), '|', bar.getAttribute('aria-valuenow'));
    console.log(document.getElementById('text')!.className);
    console.log(document.getElementById('html')!.innerHTML);
    console.log(document.getElementById('link')!.getAttribute('href'));
  }
}`,
      output: `console: WARNING: sanitizing HTML stripped some content, see https://angular.dev/best-practices/security#preventing-cross-site-scripting-xss
console: WARNING: sanitizing unsafe URL value javascript:alert(1) (see https://angular.dev/best-practices/security#preventing-cross-site-scripting-xss)
1 of 3
Text
bold(image: )
Link [Finish] [Inspect]
→ click "Finish"
3 of 3
→ click "Inspect"
console: bar wide done | 1.00 | 3
console: info big
console: <b>bold</b><img src="x">
console: unsafe:javascript:alert(1)`,
      runnable: true,
      steps: [
        'In `host`, the component binds properties of its own element. Classes from outside are added.',
        'The CSS variable `--part` passes the value to the stylesheet, which draws the bar from it.',
        '`[class.big]="true"` is more specific than the object in `[class]` and therefore wins.',
        'For `innerHTML`, Angular removed `onerror`. Bold text is allowed.',
        'The dangerous address was marked as "unsafe:" and thus made ineffective.',
      ],
    },
  ],
  lineByLine: [
    { code: '[disabled]="full()"', note: 'A property with a boolean.' },
    { code: '[attr.aria-expanded]="open()"', note: 'An attribute. `null` would remove it.' },
    { code: '[class.active]="open()"', note: 'One class, depending on a condition.' },
    { code: '[style.width.%]="progress()"', note: 'A style with a unit.' },
  ],
  realWorld: [
    '`ngClass` and `ngStyle` are no longer necessary. `[class]` and `[style]` can do the same and need no import.',
    'For static images, `NgOptimizedImage` with `ngSrc` is recommended instead of `src`.',
    'Themes are often switched by setting CSS variables through `[style.--name]`.',
  ],
  mistakes: [
    { mistake: '"Can\'t bind to \'x\' since it isn\'t a known property".', fix: 'Import the component, correct the name, or use `[attr.x]`.' },
    { mistake: '`[disabled]="false"` as `disabled="false"`.', fix: 'Without brackets, every value counts as set.' },
    { mistake: '`[class.a-b]` with a typing error: nothing happens.', fix: 'Class names are not checked. Compare with the stylesheet.' },
    { mistake: '`[attr.hidden]="false"`.', fix: 'This writes hidden="false", and the element stays hidden. Use `[hidden]` or `null`.' },
    { mistake: 'Creating a new object for an input in every expression: `[options]="{ a: 1 }"`.', fix: 'This is fine for constants, since Angular stores them. Use `computed` for calculated ones.' },
  ],
  bestPractices: [
    'Use brackets only if the value is an expression.',
    'Bind to properties. Use attributes for ARIA, `data-` and SVG.',
    'Prefer single classes to single styles.',
    'Pass measured values through CSS variables.',
    'Trust the check of Angular, and do not bypass it.',
  ],
  interview: [
    { level: 'beginner', question: 'What is property binding in Angular?', answer: 'With `[property]="expression"`, Angular sets a property of an element, component or directive to the value of the expression and updates it after changes. For example, `[disabled]="busy()"`. In contrast to interpolation, the type is kept, so booleans, numbers and objects can be passed.' },
    { level: 'beginner', question: 'How do you add a CSS class conditionally in Angular?', answer: 'With `[class.active]="open()"` for a single class or with `[class]="{ active: open(), big: size() > 3 }"` for several. Fixed classes in `class="…"` are kept. `ngClass` did the same earlier but is no longer recommended.' },
    { level: 'intermediate', question: 'What is the difference between an HTML attribute and a DOM property?', answer: 'The attribute stands in the HTML and is always text. The property belongs to the element in memory and has a type. At the beginning, many properties take their value from the attribute, but then develop separately: after typing, `input.value` is new, while the attribute keeps the old one. Angular binds to properties, and with `[attr.name]` to attributes.' },
    { level: 'intermediate', question: 'When do you need [attr.name] instead of [name]?', answer: 'If there is no corresponding property: `data-…`, most SVG attributes such as `viewBox`, or `colspan` if you want the attribute itself. Also if the attribute should disappear completely: `null` removes it. ARIA attributes work in both notations in current versions. With `[attr.x]="false"` the text "false" is written, which is right for `aria-expanded` but wrong for `hidden`.' },
    { level: 'advanced', question: 'In which order does Angular apply competing class and style bindings?', answer: 'More specific ones win: `[class.big]` before `[class]="{…}"`, and both before fixed `class="…"`. Bindings in the template of the user win over those of a directive on the element, and these over the `host` bindings of the component. With `null` or `undefined`, a binding gives up its claim, and the next one applies. For different classes there is no conflict: all are combined.' },
    { level: 'scenario', question: 'A screen reader does not announce whether a menu is open, although [attr.aria-expanded]="open() || null" is set. What is wrong?', answer: 'When closed, the expression gives `null`, and the attribute is removed. Then the screen reader does not know that the button opens anything. `aria-expanded` must always be present, with "true" or "false": `[attr.aria-expanded]="open()"`. Also make sure that it is on the button and not on the menu, and that `aria-controls` refers to an existing id. Check it with a screen reader and an axe test.' },
    { level: 'production', question: 'What does Angular sanitise in property bindings, and what remains your responsibility?', answer: 'For `innerHTML`, scripts, event attributes and other dangerous content are removed, and for addresses, `javascript:` is neutralised. Resource addresses, such as `iframe src`, are refused completely unless you trust them explicitly. Responsibility remains for `bypassSecurityTrust…`, direct DOM access, content from libraries and links to foreign sites. Clean HTML from users on the server as well, set a Content Security Policy with Trusted Types, and search for the bypass functions in reviews.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Progress bar', task: 'Build a bar whose width and colour depend on a number.', expected: 'From 100 % on it is green, and the values are available to screen readers.' },
    { level: 'intermediate', title: 'Replace ngClass', task: 'Replace `ngClass` and `ngStyle` in a template by bindings.', expected: 'The appearance is unchanged, and `CommonModule` is no longer needed.' },
    { level: 'advanced', title: 'Accessible switch', task: 'Build a switch with `role="switch"` and all necessary attributes.', expected: 'It works with the keyboard, and axe reports nothing.' },
  ],
  quiz: [
    { question: 'What does [attr.title]="null" do?', options: ['Sets the text "null"', 'Removes the attribute', 'Reports an error', 'Sets an empty text'], answer: 1, explanation: 'null and undefined remove an attribute.' },
    { question: 'Which notation adds a class only if open() is true?', options: ['class="open()"', '[class.active]="open()"', '(class)="open()"', '{{ class.active }}'], answer: 1, explanation: 'The class is removed again if the value is false.' },
    { question: 'Which type does [disabled]="busy()" pass?', options: ['Text', 'The type of the expression', 'Always a number', 'None'], answer: 1, explanation: 'Interpolation, on the other hand, would always create text.' },
  ],
  diagrams: [],
};
