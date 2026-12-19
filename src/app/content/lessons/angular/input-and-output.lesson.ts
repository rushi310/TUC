import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'input-and-output',
  title: 'Input and Output',
  level: 'intermediate',
  minutes: 25,
  summary: 'The decorators @Input and @Output, which you will find in almost every existing project: how they work, their traps, and how to convert them.',

  definition: [
    '`@Input()` marks a field that a parent may set through the template. `@Output()` marks an `EventEmitter` with which the component reports events.',
    'They are the older notation. New code uses the functions `input()` and `output()`, which have their own lesson.',
  ],
  why: [
    'Most existing Angular code uses the decorators. You have to be able to read and maintain it.',
    'Whoever knows the differences can convert safely.',
  ],
  internals: [
    'An `@Input` is a normal field. Angular writes the value into it before `ngOnInit` and after every change in the parent.',
    'To react to changes, there are `ngOnChanges` with a `SimpleChanges` object, or a setter.',
    '`{ required: true }` demands the input when compiling. `{ transform: fn }` converts the value, and `{ alias: "name" }` changes the name outside.',
    '`EventEmitter` is based on the `Subject` of RxJS. `emit` informs synchronously.',
    'Angular compares references. If the parent changes an object in place, neither `ngOnChanges` nor a setter is called.',
    'The field can also be overwritten in the component itself. This is an error source, since the next change from the parent overwrites it.',
  ],
  syntax: [
    {
      title: 'Old and new notation',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, EventEmitter, Input, Output, booleanAttribute, input, output } from '@angular/core';

// Old
@Component({ selector: 'app-old', template: '' })
export class Old {
  @Input() title = '';
  @Input({ required: true }) id!: number;
  @Input({ transform: booleanAttribute }) disabled = false;
  @Input({ alias: 'appTone' }) tone = 'info';
  @Output() removed = new EventEmitter<number>();
}

// New: the template of the parent stays the same
@Component({ selector: 'app-new', template: '' })
export class New {
  readonly title = input('');
  readonly id = input.required<number>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly tone = input('info', { alias: 'appTone' });
  readonly removed = output<number>();
}

@Component({
  selector: 'app-demo',
  imports: [Old, New],
  template: \`
    <app-old [id]="1" title="A" disabled appTone="error" (removed)="log($event)" />
    <app-new [id]="1" title="A" disabled appTone="error" (removed)="log($event)" />
  \`,
})
export class Demo { protected log(id: number): void { console.log(id); } }`,
    },
  ],
  examples: [
    {
      title: 'Rating with the decorators',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, EventEmitter, Input, Output, signal } from '@angular/core';

@Component({
  selector: 'app-rating',
  template: \`
    <p>{{ label }}: {{ '★'.repeat(value) }}{{ '☆'.repeat(5 - value) }}</p>
    <button type="button" [disabled]="value === 5" (click)="valueChange.emit(value + 1)">Better</button>
  \`,
})
export class Rating {
  @Input({ required: true }) label!: string;
  @Input() value = 0;
  @Output() valueChange = new EventEmitter<number>();
}

@Component({
  selector: 'app-root',
  imports: [Rating],
  template: \`<app-rating label="Course" [value]="stars()" (valueChange)="stars.set($event)" />\`,
})
export class App { protected readonly stars = signal(3); }`,
      output: `Course: ★★★☆☆
[Better]
→ click "Better"
Course: ★★★★☆
→ click "Better"
Course: ★★★★★
[Better] (disabled)`,
      runnable: true,
      steps: [
        'The parent sets `label` and `value`. In the component these are normal fields, so they are read without brackets.',
        'On a click, the component reports the desired value and does not change its own field.',
        'The parent sets its signal, and the new value comes back as an input.',
        'The pair `value` and `valueChange` also permits `[(value)]`.',
      ],
    },
    {
      title: 'Reacting to changes: ngOnChanges and setters',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Input, OnChanges, SimpleChanges, signal } from '@angular/core';

interface User { name: string; }

@Component({ selector: 'app-card', template: \`<p>{{ initials }} {{ user.name }}, page {{ page }}</p>\` })
export class Card implements OnChanges {
  @Input({ required: true }) user!: User;
  protected initials = '';
  protected page = 1;

  private currentFilter = '';
  @Input() set filter(value: string) {                 // a setter for a single input
    console.log('setter filter', JSON.stringify(value));
    this.currentFilter = value;
    this.page = 1;
  }
  get filter(): string { return this.currentFilter; }

  ngOnChanges(changes: SimpleChanges): void {          // for several inputs together
    console.log('changed:', Object.keys(changes).join(', '));
    if (changes['user']) this.initials = this.user.name.split(' ').map((p) => p[0]).join('');
  }
}

@Component({
  selector: 'app-root',
  imports: [Card],
  template: \`
    <app-card [user]="user()" [filter]="filter()" />
    <button type="button" (click)="mutate()">Mutate</button>
    <button type="button" (click)="replace()">Replace</button>
    <button type="button" (click)="filter.set('css')">Filter</button>
  \`,
})
export class App {
  protected readonly user = signal<User>({ name: 'Asha Rao' });
  protected readonly filter = signal('');
  protected mutate(): void { this.user().name = 'Meera Iyer'; }
  protected replace(): void { this.user.set({ name: 'Ravi Kumar' }); }
}`,
      output: `console: setter filter ""
console: changed: user, filter
AR Asha Rao, page 1
[Mutate] [Replace] [Filter]
→ click "Mutate"
(no change)
→ click "Replace"
console: changed: user
RK Ravi Kumar, page 1
→ click "Filter"
console: setter filter "css"
console: changed: filter`,
      runnable: true,
      steps: [
        'At the beginning, the setter runs first and then `ngOnChanges` with all inputs that were set.',
        '"Mutate" changes the name inside the same object. Nobody is informed, and the display stays old.',
        '"Replace" passes a new object, so `ngOnChanges` runs, and the initials fit.',
        'The names in `SimpleChanges` are texts. A spelling mistake is not noticed.',
        'With signal inputs, `initials` would be a `computed`, and hook and setter would be unnecessary.',
      ],
    },
    {
      title: 'Converting an old component step by step',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, EventEmitter, Input, OnChanges, Output, computed, input, linkedSignal, output, signal } from '@angular/core';

// Before
@Component({
  selector: 'app-cart-old',
  template: \`<p>old: {{ draft }} × {{ price }} = {{ total }}</p>
    <button type="button" (click)="add()">Old plus</button> <button type="button" (click)="saved.emit(draft)">Old save</button>\`,
})
export class CartOld implements OnChanges {
  @Input() price = 0;
  @Input() quantity = 1;
  @Output() saved = new EventEmitter<number>();
  draft = 1;
  total = 0;
  ngOnChanges(): void { this.draft = this.quantity; this.update(); }
  add(): void { this.draft++; this.update(); }          // forgetting update() would be an error
  private update(): void { this.total = this.draft * this.price; }
}

// After: the template of the parent needs no change
@Component({
  selector: 'app-cart-new',
  template: \`<p>new: {{ draft() }} × {{ price() }} = {{ total() }}</p>
    <button type="button" (click)="add()">New plus</button> <button type="button" (click)="saved.emit(draft())">New save</button>\`,
})
export class CartNew {
  readonly price = input(0);
  readonly quantity = input(1);
  readonly saved = output<number>();
  protected readonly draft = linkedSignal(this.quantity);
  protected readonly total = computed(() => this.draft() * this.price());
  protected add(): void { this.draft.update((n) => n + 1); }
}

@Component({
  selector: 'app-root',
  imports: [CartOld, CartNew],
  template: \`
    <app-cart-old [price]="price()" [quantity]="2" (saved)="log('old', $event)" />
    <app-cart-new [price]="price()" [quantity]="2" (saved)="log('new', $event)" />
    <button type="button" (click)="price.set(20)">Raise price</button>
  \`,
})
export class App {
  protected readonly price = signal(10);
  protected log(source: string, n: number): void { console.log(source, 'saved', n); }
}`,
      output: `old: 2 × 10 = 20
[Old plus] [Old save]
new: 2 × 10 = 20
[New plus] [New save] [Raise price]
→ click "Old plus"
old: 3 × 10 = 30
→ click "New plus"
new: 3 × 10 = 30
→ click "Raise price"
old: 2 × 20 = 40
new: 3 × 20 = 60
→ click "New save"
console: new saved 3`,
      runnable: true,
      steps: [
        'Both behave the same at the start and after "plus".',
        'After raising the price, the old version loses the quantity entered: `ngOnChanges` runs at each input and resets `draft`. This is a typical error.',
        '`linkedSignal` resets only if `quantity` itself changes.',
        '`total` is derived and cannot be forgotten.',
        'The schematics `ng generate @angular/core:signal-input-migration` and `output-migration` do the mechanical part. The logic in `ngOnChanges` you have to convert yourself.',
      ],
    },
  ],
  lineByLine: [
    { code: '@Input({ required: true }) id!: number', note: 'The `!` tells TypeScript that Angular sets the value.' },
    { code: 'new EventEmitter<number>()', note: 'Create it immediately. Without it, `emit` fails.' },
    { code: "changes['user']", note: 'Present only if this input has changed.' },
    { code: 'linkedSignal(this.quantity)', note: 'Starts anew when the input changes, and can be changed locally.' },
  ],
  realWorld: [
    'Component libraries often still offer decorators. For users, there is no difference in the template.',
    'Schematics convert inputs, outputs and queries automatically in most cases.',
    'Both notations may be mixed in an application, and even in a component.',
  ],
  mistakes: [
    { mistake: 'Changing an input field within the component.', fix: 'Report the change through an output, or keep a local copy.' },
    { mistake: 'Changing objects in place and expecting `ngOnChanges`.', fix: 'Create a new object.' },
    { mistake: 'Reading the input in the constructor.', fix: 'It is set only before `ngOnInit`.' },
    { mistake: 'Naming an output like a native event, such as `click` or `change`.', fix: 'The parent may then receive two events. Choose another name.' },
    { mistake: 'Using `EventEmitter` in services.', fix: 'Use a signal or a `Subject`.' },
  ],
  bestPractices: [
    'Write new components with `input()` and `output()`.',
    'Convert component by component, with tests.',
    'Mark necessary inputs as required.',
    'Declare outputs as `readonly`.',
    'Derive values instead of storing them in `ngOnChanges`.',
  ],
  interview: [
    { level: 'beginner', question: 'What are @Input and @Output used for?', answer: '`@Input` lets a parent pass a value into a component: `<app-card [user]="user" />`. `@Output` is an `EventEmitter` through which the component reports events: `(removed)="remove($event)"`. So data flows down and events flow up. In new code, the functions `input()` and `output()` do this.' },
    { level: 'beginner', question: 'What does EventEmitter do, and where should it be used?', answer: 'It sends events from a component to its parent: `this.saved.emit(value)`. The parent receives the value as `$event`. It is intended only for outputs. In services, use a signal for state or a `Subject` for events, because `EventEmitter` may be changed internally.' },
    { level: 'intermediate', question: 'How do you react to a changed @Input, and what are the options?', answer: 'With `ngOnChanges`, which receives all inputs changed together with old and new values, or with a setter for a single input. A setter is short, but the order among several inputs is not certain. For derived values, a getter is often enough. If you convert to signal inputs, you use `computed` for values and `effect` for consequences outside.' },
    { level: 'intermediate', question: 'Why is ngOnChanges not called when I push into an array input?', answer: 'Angular compares the binding with the previous value by identity. With `push`, the array remains the same, so there is no change for Angular. Create a new array: `this.items = [...this.items, item]`. This also fits OnPush and signals. `ngDoCheck` with your own comparison would be possible but expensive and hard to maintain.' },
    { level: 'advanced', question: 'What are the technical differences between @Input fields and signal inputs?', answer: 'A decorator input is a writable field. Angular assigns it and marks an OnPush component for checking. A signal input is a read-only signal: the component cannot overwrite it, and templates, `computed` and effects depend exactly on it. Required signal inputs throw an error when read too early, whereas fields are silently `undefined`. With signals, the type with transform is expressed for writing and reading. Compatibility with the parent template is complete. Not compatible are code that writes to the field, and tests that set it directly instead of through `setInput`.' },
    { level: 'scenario', question: 'A form component resets the text the user is typing whenever an unrelated input changes. What is wrong?', answer: 'Probably `ngOnChanges` copies the input into a local field without checking which input has changed. Each change, for example of a loading state, overwrites the draft. Quick correction: `if (changes["user"])`. Also check whether the parent creates a new object at each update, since the reference then also changes for the same content. A better solution is a signal input with `linkedSignal`, with a comparison by id if needed. A test sets the other input and checks that the text stays.' },
    { level: 'production', question: 'How would you plan the migration of 400 components from decorators to signal inputs?', answer: 'Use the schematics folder by folder, beginning with components without children of their own. They skip inputs that are written to in the code, and leave a note with the reason. Correct these by hand: report through an output, or `linkedSignal`. Templates of the parents do not change, so you can publish between the steps. Tests must use `setInput`. Convert `ngOnChanges` separately, as there the logic changes. A lint rule prevents new decorators. There is no pressure: the decorators are not deprecated, so begin where work is being done anyway.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Counter', task: 'Build a counter with `@Input() value` and `@Output() valueChange`, and use it with `[(value)]`.', expected: 'Two counters with the same signal run in step.' },
    { level: 'intermediate', title: 'Find the changes', task: 'Log `SimpleChanges` for three inputs, and change them individually and together.', expected: 'You explain when `firstChange` is true.' },
    { level: 'advanced', title: 'Convert', task: 'Convert a component with `ngOnChanges`, setter and EventEmitter to signals.', expected: 'The tests of the behaviour are the same before and after.' },
  ],
  quiz: [
    { question: 'When does Angular call ngOnChanges?', options: ['At every event', 'If the reference of a bound input changes', 'If a field in the object changes', 'Once'], answer: 1, explanation: 'Changes within an object are not noticed.' },
    { question: 'How does the output have to be called so that [(size)] works?', options: ['onSize', 'sizeChange', 'changeSize', 'sizeOut'], answer: 1, explanation: 'The name of the input plus "Change".' },
    { question: 'What is an EventEmitter not intended for?', options: ['Outputs', 'Communication in services', 'Sending values', 'Reporting to the parent'], answer: 1, explanation: 'Use signals or a Subject there.' },
  ],
  diagrams: [],
};
