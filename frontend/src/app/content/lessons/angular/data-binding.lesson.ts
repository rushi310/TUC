import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'data-binding',
  title: 'Data Binding',
  level: 'beginner',
  minutes: 20,
  summary: 'The four kinds of connection between class and template, in which direction each works, and how to choose the right one.',

  definition: [
    'Data binding connects the state of a component with its template. If one side changes, the other follows.',
    'There are two directions: from the class to the page (interpolation and property binding) and from the page to the class (event binding). Two-way binding combines both.',
  ],
  why: [
    'Without binding, you would have to find elements and change them after every change of data.',
    'The direction is visible in the notation, so you recognise in the template where data comes from and where it goes.',
  ],
  internals: [
    '`{{ value }}` inserts text. `[property]="expression"` sets a property of an element, component or directive. `(event)="statement"` reacts to an event.',
    '`[(value)]="signal"` is the short form for `[value]` and `(valueChange)`.',
    'Without square brackets, an attribute is fixed text: `title="name"` sets the word "name".',
    'Angular remembers the last value of each binding and changes the DOM only if the new one is different.',
    'Comparison is by `Object.is`. If you change the content of the same array, nothing is noticed. So create a new one.',
    'Data flows from parents to children through inputs, and messages flow back through outputs. This one-way flow makes the state traceable.',
  ],
  syntax: [
    {
      title: 'The four kinds',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, model, signal } from '@angular/core';

@Component({ selector: 'app-stepper', template: \`<button type="button" (click)="value.set(value() + 1)">+</button>\` })
export class Stepper { readonly value = model(0); }

@Component({
  selector: 'app-demo',
  imports: [Stepper],
  template: \`
    <p>{{ name() }}</p>                                        <!-- 1. class → page: text -->
    <input [value]="name()" [disabled]="locked()" />           <!-- 2. class → page: property -->
    <button type="button" (click)="locked.set(true)">Lock</button>  <!-- 3. page → class -->
    <app-stepper [(value)]="amount" />                         <!-- 4. both directions -->

    <p title="name">fixed text "name"</p>
    <p [title]="name()">value of the signal</p>
  \`,
})
export class Demo {
  protected readonly name = signal('Asha');
  protected readonly locked = signal(false);
  protected readonly amount = signal(1);
}`,
    },
  ],
  examples: [
    {
      title: 'All directions in one component',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <label for="name">Name</label>
    <input id="name" [value]="name()" (input)="name.set($any($event.target).value)" />
    <p>Hello {{ name() || 'stranger' }}</p>
    <button type="button" [disabled]="!valid()" (click)="send()">Send</button>
    <p>{{ message() }}</p>
  \`,
})
export class App {
  protected readonly name = signal('');
  protected readonly valid = computed(() => this.name().trim().length >= 2);
  protected readonly message = signal('');

  protected send(): void { this.message.set('Sent: ' + this.name()); }
}`,
      output: `Name []
Hello stranger
[Send] (disabled)
→ type "Asha" into "Name"
Name [Asha]
Hello Asha
[Send]
→ click "Send"
Sent: Asha`,
      runnable: true,
      steps: [
        '`[value]="name()"` writes the state into the field.',
        '`(input)` writes what is typed back to the state.',
        'Text and button depend on the state and update themselves.',
        'The state is in exactly one place: the signal `name`.',
        '`$any` switches off the type check for the event target. The lesson on event binding shows a typed version.',
      ],
    },
    {
      title: 'Why a change is not noticed',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <p>{{ count() }} courses: {{ names() }}</p>
    <button type="button" (click)="wrong()">Add wrong</button>
    <button type="button" (click)="right()">Add right</button>
  \`,
})
export class App {
  protected readonly courses = signal<string[]>(['HTML']);
  protected readonly count = computed(() => this.courses().length);
  protected readonly names = computed(() => this.courses().join(', '));

  protected wrong(): void {
    this.courses.update((list) => {
      list.push('CSS');                         // changes the old array …
      return list;                              // … and returns the same one
    });
    console.log('real length', this.courses().length);
  }
  protected right(): void {
    this.courses.update((list) => [...list, 'Java']);
  }
}`,
      output: `1 courses: HTML
[Add wrong] [Add right]
→ click "Add wrong"
console: real length 2
→ click "Add right"
3 courses: HTML, CSS, Java`,
      runnable: true,
      steps: [
        'In `wrong`, the array is changed, but it remains the same object. For the signal, nothing has changed, so nothing is updated.',
        'The state and the page now contradict each other: two entries exist, and one is displayed.',
        'In `right`, a new array is created. Signal, `computed` and template update.',
        'Only now does "CSS" also appear. Such errors are confusing because they show themselves later.',
        'If you declare the signal as `signal<readonly string[]>`, the compiler forbids `push`.',
      ],
    },
    {
      title: 'One-way flow between components',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, input, output, signal } from '@angular/core';

interface Item { readonly id: number; readonly name: string; readonly amount: number; }

@Component({
  selector: 'app-cart-line',
  template: \`
    <p>{{ item().name }}: {{ item().amount }}</p>
    <button type="button" [attr.aria-label]="'Less ' + item().name" [disabled]="item().amount === 0"
      (click)="amountChange.emit(item().amount - 1)">−</button>
    <button type="button" [attr.aria-label]="'More ' + item().name"
      (click)="amountChange.emit(item().amount + 1)">+</button>
  \`,
})
export class CartLine {
  readonly item = input.required<Item>();
  readonly amountChange = output<number>();      // a wish, not a change
}

@Component({
  selector: 'app-root',
  imports: [CartLine],
  template: \`
    @for (item of items(); track item.id) {
      <app-cart-line [item]="item" (amountChange)="setAmount(item.id, $event)" />
    }
    <p>Total: {{ total() }} of at most {{ max }}</p>
  \`,
})
export class App {
  protected readonly max = 3;
  protected readonly items = signal<readonly Item[]>([{ id: 1, name: 'Pen', amount: 1 }, { id: 2, name: 'Book', amount: 1 }]);
  protected readonly total = computed(() => this.items().reduce((n, i) => n + i.amount, 0));

  protected setAmount(id: number, amount: number): void {
    const next = this.items().map((i) => (i.id === id ? { ...i, amount } : i));
    const total = next.reduce((n, i) => n + i.amount, 0);
    if (total > this.max) return;                // the parent decides
    this.items.set(next);
  }
}`,
      output: `Pen: 1
[−] [+]
Book: 1
[−] [+]
Total: 2 of at most 3
→ click "More Pen"
Pen: 2
Total: 3 of at most 3
→ click "More Book"
(no change)`,
      runnable: true,
      steps: [
        'The line displays what it receives, and reports wishes. It does not change its input itself.',
        'The rule "at most 3" concerns all lines, so only the parent can check it.',
        'If the parent refuses, the display simply remains correct, because it always follows the state.',
        'With two-way binding, each line would change its number itself, and the rule would be harder to enforce.',
      ],
    },
  ],
  lineByLine: [
    { code: '[disabled]="!valid()"', note: 'Property: the expression is evaluated.' },
    { code: 'title="name"', note: 'Without brackets: the fixed text "name".' },
    { code: '(input)="…"', note: 'Runs at every key press.' },
    { code: '[(value)]="amount"', note: 'Passes the signal itself, without brackets of a call.' },
  ],
  realWorld: [
    'Display components in design systems use only inputs and outputs. Forms use two-way binding.',
    'React knows only the one-way flow. There, `value` and `onChange` are written separately.',
    'In the Angular DevTools you can see which values each binding currently has.',
  ],
  mistakes: [
    { mistake: 'Changing arrays and objects in signals directly.', fix: 'Create new ones with spread, `map` or `filter`.' },
    { mistake: '`[title]="Hello"` for fixed text.', fix: 'Write `title="Hello"` or `[title]="\'Hello\'"`.' },
    { mistake: 'Brackets in two-way binding: `[(value)]="amount()"`.', fix: 'Pass the signal: `[(value)]="amount"`.' },
    { mistake: 'Copying an input to a second field and then changing both.', fix: 'Keep one source. Use `computed` or `linkedSignal`.' },
    { mistake: 'A child that changes the object of its input.', fix: 'Report the wish through an output.' },
  ],
  bestPractices: [
    'Keep each piece of state in one place.',
    'Data down, events up.',
    'Use two-way binding only for form-like components.',
    'Treat all values as immutable.',
    'Derive instead of copying.',
  ],
  interview: [
    { level: 'beginner', question: 'Which types of data binding exist in Angular?', answer: 'Interpolation `{{ value }}` for text, property binding `[property]` for properties, event binding `(event)` for reactions, and two-way binding `[(value)]` as a combination. The first two go from the class to the page, and the third from the page to the class.' },
    { level: 'beginner', question: 'What is the difference between title="name" and [title]="name"?', answer: 'Without brackets, the attribute receives the fixed text "name". With square brackets, "name" is an expression: Angular reads the member `name` of the class and sets its value. If the text comes from a signal, you write `[title]="name()"`.' },
    { level: 'intermediate', question: 'Why is the view not updated after pushing into an array stored in a signal?', answer: 'A signal compares the old and the new value with `Object.is`. After `push` it is still the same array, so nothing counts as changed. Create a new array: `items.update((list) => [...list, item])`. A type such as `readonly Item[]` prevents the error, since `push` is then not available.' },
    { level: 'intermediate', question: 'What is meant by unidirectional data flow in Angular?', answer: 'State flows from parent to child components through inputs. Children do not change it themselves but report events through outputs, and the owner of the state decides. During an update, Angular goes through the tree from top to bottom. So it is always clear where a value comes from, and circular updates are avoided.' },
    { level: 'advanced', question: 'What causes ExpressionChangedAfterItHasBeenCheckedError?', answer: 'In development mode, Angular can check bindings a second time to find mistakes. If a value has changed in between, something has altered the state while rendering, for example a child changing data of the parent in `ngAfterViewInit`, or a getter that returns a new object each time. The display would then be outdated. Derive the value with `computed`, set it earlier, or change it in an event. Do not hide it with `setTimeout`. With consistent use of signals the error rarely appears.' },
    { level: 'scenario', question: 'Two components show the cart count, but after adding a product only one is updated. How do you find the cause?', answer: 'Check whether both read the same state. Probably one has copied the number when created, or each has its own instance of the service because it is provided in a component. Another possibility is a changed array without a new reference. Look in the DevTools at which injector supplies the service. The solution is one service for the whole application with a private signal, and a `computed` for the number that both read.' },
    { level: 'production', question: 'What guidelines would you set for state and binding in a large Angular code base?', answer: 'Every piece of state has one owner. State for one view is in the component, and shared state in a store service with private signals and readonly access. Data is immutable, supported by `readonly` types. Display components have only inputs and outputs. `model()` is limited to form controls. Derived values are `computed` and never stored additionally. Effects are only for things outside Angular. The linter and reviews check this, and examples in the project show it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Colour chooser', task: 'Let the user choose a colour, and display it as text and as background.', expected: 'Only one signal holds the colour.' },
    { level: 'intermediate', title: 'Find the error', task: 'Write three versions of a list that is not updated, and correct them.', expected: 'You explain for each why Angular does not notice the change.' },
    { level: 'advanced', title: 'Rule in the parent', task: 'Build a form for dividing 100 % among several people.', expected: 'The sum can never exceed 100, and the lines know nothing about each other.' },
  ],
  quiz: [
    { question: 'In which direction does [value]="name()" work?', options: ['Page to class', 'Class to page', 'Both', 'Neither'], answer: 1, explanation: 'The property of the element follows the state.' },
    { question: 'What is [(value)]="x" short for?', options: ['[value] and (valueChange)', 'Two properties', '{{ x }}', '(value) twice'], answer: 0, explanation: 'The child reports new values through the output valueChange.' },
    { question: 'How does a signal decide whether its value has changed?', options: ['By comparing the content', 'With Object.is', 'With JSON', 'It always updates'], answer: 1, explanation: 'The same array with other content therefore counts as unchanged.' },
  ],
  diagrams: ['angular-signals'],
};
