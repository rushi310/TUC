import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'modern-io',
  title: 'Modern Component Input/Output APIs',
  level: 'intermediate',
  minutes: 25,
  summary: 'input(), input.required(), transform, alias, output() and the bridges to RxJS: the whole interface of a component with functions instead of decorators.',

  definition: [
    '`input()` and `output()` are functions that declare the inputs and outputs of a component. An input is a read-only signal, and an output is an object with `emit`.',
    '`outputFromObservable` makes an output from an observable, and `outputToObservable` does the reverse.',
  ],
  why: [
    'Types are derived exactly, and required inputs are never `undefined`.',
    'Derived values arise with `computed`, without lifecycle hooks.',
  ],
  internals: [
    'The compiler recognises `input()` and `output()` only as a direct initial value of a class field. They cannot be called in a method.',
    '`input(0)` has the type `InputSignal<number>`. `input<number>()` without an initial value has `number | undefined`.',
    'With `transform`, there are two types: what the parent may write, and what the component reads: `InputSignalWithTransform<boolean, unknown>`.',
    '`transform` must be a pure function, since it runs at each change.',
    '`booleanAttribute` turns the mere presence of an attribute into `true`, and `numberAttribute` turns a text into a number.',
    'Outputs are not signals and have no current value. They end automatically when the component is destroyed.',
  ],
  syntax: [
    {
      title: 'All variants',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, booleanAttribute, input, numberAttribute, output } from '@angular/core';
import { outputFromObservable } from '@angular/core/rxjs-interop';
import { Subject, debounceTime } from 'rxjs';

@Component({ selector: 'app-demo', template: '' })
export class Demo {
  // Inputs
  readonly title = input('Untitled');                                    // with a default value: string
  readonly note = input<string>();                                       // string | undefined
  readonly id = input.required<number>();                                // must be set
  readonly disabled = input(false, { transform: booleanAttribute });     // <app-demo disabled />
  readonly size = input(10, { transform: numberAttribute });             // size="20"
  readonly tags = input([] as string[], { transform: (v: string | string[]) => (typeof v === 'string' ? v.split(',') : v) });
  readonly label = input('', { alias: 'aria-label' });                   // another name outside

  // Outputs
  readonly closed = output<void>();
  readonly selected = output<{ id: number; name: string }>();
  readonly picked = output<string>({ alias: 'itemPicked' });

  // From RxJS
  private readonly typing = new Subject<string>();
  readonly searched = outputFromObservable(this.typing.pipe(debounceTime(300)));
}`,
    },
  ],
  examples: [
    {
      title: 'A progress bar with convenient inputs',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, booleanAttribute, computed, input, numberAttribute, signal } from '@angular/core';

@Component({
  selector: 'app-progress',
  template: \`<p>{{ label() }}: {{ percent() }} %{{ showTotal() ? ' of ' + max() : '' }}</p>\`,
})
export class Progress {
  readonly label = input.required<string>();
  readonly value = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly showTotal = input(false, { transform: booleanAttribute });
  protected readonly percent = computed(() => Math.round((this.value() / this.max()) * 100));
}

@Component({
  selector: 'app-root',
  imports: [Progress],
  template: \`
    <app-progress label="CSS" value="30" />
    <app-progress label="Java" [value]="done()" max="20" showTotal />
    <button type="button" (click)="done.set(15)">Learn</button>
  \`,
})
export class App { protected readonly done = signal(5); }`,
      output: `CSS: 30 %
Java: 25 % of 20
[Learn]
→ click "Learn"
Java: 75 % of 20`,
      runnable: true,
      steps: [
        '`value="30"` is a text. `numberAttribute` makes a number of it, and without it the compiler would report an error.',
        '`showTotal` without a value means `true`, as with HTML attributes.',
        'If `label` were missing, the build would fail.',
        '`percent` depends on two inputs and is always right.',
      ],
    },
    {
      title: 'Transform, alias and typed events',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input, output, signal } from '@angular/core';

interface Choice { readonly id: string; readonly label: string; }

// Pure function: accepts simple texts or complete objects
function toChoices(value: readonly (string | Choice)[]): readonly Choice[] {
  return value.map((v) => (typeof v === 'string' ? { id: v.toLowerCase(), label: v } : v));
}

@Component({
  selector: 'app-choice-list',
  host: { role: 'group', '[attr.aria-label]': 'name()' },
  template: \`
    @for (c of choices(); track c.id) {
      <button type="button" [attr.aria-pressed]="c.id === value()" (click)="choose(c)">{{ c.label }}</button>
    }
  \`,
})
export class ChoiceList {
  readonly name = input.required<string>({ alias: 'label' });
  readonly choices = input.required({ transform: toChoices });
  readonly value = input<string>();
  readonly chosen = output<Choice>();
  readonly unchanged = output<void>();

  protected choose(choice: Choice): void {
    if (choice.id === this.value()) this.unchanged.emit();
    else this.chosen.emit(choice);
  }
}

@Component({
  selector: 'app-root',
  imports: [ChoiceList],
  template: \`
    <app-choice-list
      label="Level"
      [choices]="['Basic', { id: 'pro', label: 'Professional' }]"
      [value]="level()"
      (chosen)="level.set($event.id); log('chosen ' + $event.label)"
      (unchanged)="log('already chosen')"
    />
    <p>Level: {{ level() }}</p>
  \`,
})
export class App {
  protected readonly level = signal('basic');
  protected log(text: string): void { console.log(text); }
}`,
      output: `[Basic] [Professional]
Level: basic
→ click "Professional"
console: chosen Professional
Level: pro
→ click "Professional"
console: already chosen`,
      runnable: true,
      steps: [
        'The parent may write texts or objects. Inside the component there are only objects.',
        'The type of `$event` is `Choice`, so `$event.id` is checked.',
        'Through the alias, the input is called `label` outside, and `name` inside.',
        'An output without a value has the type `void`.',
        'Use an alias rarely: two names for one thing make searching more difficult.',
      ],
    },
    {
      title: 'Bridges to RxJS',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, afterNextRender, input, signal, viewChild } from '@angular/core';
import { outputFromObservable, outputToObservable, toObservable } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged, filter, map, scan } from 'rxjs';

@Component({
  selector: 'app-search',
  template: \`<label for="s">Search</label> <input id="s" #box (input)="typing.next(box.value)" />\`,
})
export class Search {
  readonly minLength = input(2);
  protected readonly typing = new Subject<string>();

  // The pipeline is the output. No subscription, no cleanup
  readonly searched = outputFromObservable(
    this.typing.pipe(
      map((t) => t.trim()),
      debounceTime(300),
      distinctUntilChanged(),
      filter((t) => t.length >= this.minLength()),
    ),
  );
}

@Component({
  selector: 'app-root',
  imports: [Search],
  template: \`
    <app-search [minLength]="min()" (searched)="log('search ' + $event)" />
    <button type="button" (click)="min.set(1)">Allow one letter</button>
  \`,
})
export class App {
  protected readonly min = signal(2);
  private readonly search = viewChild.required(Search);

  constructor() {
    toObservable(this.min).subscribe((n) => console.log('minimum', n));      // signal → observable
    afterNextRender(() => {
      outputToObservable(this.search().searched)                             // output → observable
        .pipe(scan((n) => n + 1, 0))
        .subscribe((n) => console.log('searches so far', n));
    });
  }
  protected log(text: string): void { console.log(text); }
}`,
      output: `console: minimum 2
Search [] [Allow one letter]
→ type "a" into "Search"
Search [a] [Allow one letter]
→ wait 600 ms
(no change)
→ type "angular" into "Search"
Search [angular] [Allow one letter]
→ wait 600 ms
console: search angular
console: searches so far 1
→ type "angular " into "Search"
Search [angular ] [Allow one letter]
→ wait 600 ms
(no change)
→ click "Allow one letter"
console: minimum 1
→ type "a" into "Search"
Search [a] [Allow one letter]
→ wait 600 ms
console: search a
console: searches so far 2`,
      runnable: true,
      steps: [
        '`outputFromObservable` subscribes as soon as the parent listens, and ends with the component.',
        'One letter is too short, so nothing is reported.',
        '"angular " with a space is the same after `trim`, and `distinctUntilChanged` holds it back.',
        'The minimum length is an input, read as a signal within `filter`.',
        '`outputToObservable` is for the rare cases in which an output is to be processed further in code.',
      ],
    },
  ],
  lineByLine: [
    { code: 'input.required<number>()', note: 'No initial value, and therefore no `undefined`.' },
    { code: '{ transform: booleanAttribute }', note: 'The attribute alone means true.' },
    { code: 'readonly closed = output<void>()', note: 'An event without data: `closed.emit()`.' },
    { code: 'outputFromObservable(…)', note: 'Each value of the observable is emitted.' },
  ],
  realWorld: [
    'Angular Material and the CDK use `booleanAttribute`, so `<button matButton disabled>` works without a value.',
    'The router can write route parameters directly into inputs with `withComponentInputBinding()`.',
    'Since the types are public, editors suggest inputs and outputs in templates.',
  ],
  mistakes: [
    { mistake: 'Calling `this.value.set(…)` on an input.', fix: 'Inputs are read-only. Use `model()` or `linkedSignal`.' },
    { mistake: 'Reading a required input in a field that is calculated immediately.', fix: 'Put it into `computed`, which is calculated only when read.' },
    { mistake: '`input()` in the constructor or in a helper function.', fix: 'It must be directly at the field.' },
    { mistake: 'Side effects in `transform`.', fix: 'It must be pure. Use `effect` for consequences.' },
    { mistake: 'Forgetting brackets: `{{ title }}`.', fix: 'Inputs are signals: `title()`. The compiler warns.' },
  ],
  bestPractices: [
    'Write all inputs and outputs `readonly`, at the beginning of the class.',
    'Choose required for everything without a sensible default.',
    'Accept convenient forms with `transform`, but keep one form inside.',
    'Avoid aliases, except for directives.',
    'Put debouncing in the component that knows about typing.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you declare a required input with the new API?', answer: 'With `readonly id = input.required<number>()`. If the parent does not set it, compiling fails. The type does not contain `undefined`. Inside, you read it as a signal with `id()`, but not before the component has been initialised, or an error occurs.' },
    { level: 'beginner', question: 'What does output() return, and how do you use it?', answer: 'An `OutputEmitterRef` with the method `emit`. In the component you call `this.saved.emit(value)`, and the parent listens with `(saved)="…"`. It is not a signal, as an event has no current value. When the component is destroyed, it is ended automatically.' },
    { level: 'intermediate', question: 'What is an input transform, and what is it good for?', answer: 'A pure function that converts the value passed before the component reads it. Examples: `booleanAttribute`, so that the mere attribute `disabled` is sufficient, or `numberAttribute` for texts. This makes the component convenient outside and strict inside. The type for writing may differ from the one for reading. The function runs again at every change of the binding.' },
    { level: 'intermediate', question: 'When would you use outputFromObservable?', answer: 'If the events already arise as an observable, for example from a `valueChanges` of a form or a typed text with `debounceTime`. The stream becomes the output directly, without `subscribe` and `emit` by hand and without cleanup. The parent does not notice any difference. For single events, `output()` with `emit` remains simpler.' },
    { level: 'advanced', question: 'Why must input() be called in a property initializer, and can you abstract it?', answer: 'The AOT compiler reads the interface of a component from the source code without executing it. It searches for fields whose initial value is a direct call of `input`, `output`, `model` or a query. In a helper function, it would not see name, type and alias. Abstraction is possible differently: with a base class or directive that declares the inputs, or with `hostDirectives` that offer theirs. What can be moved into functions is the logic that receives the input signal as an argument.' },
    { level: 'scenario', question: 'A date picker should accept a Date, an ISO string or null. How do you design the input?', answer: 'With a transform: `input(null, { transform: (v: Date | string | null) => … })`, so that inside there is only `Date | null`. Invalid texts become `null` or an error with a clear message in development mode. Watch out for time zones: `"2026-12-25"` is interpreted as UTC, so decompose the parts yourself. If the value is to be changed too, `model()` is needed, which has no transform. Then use one type for both directions, ideally the ISO text, and convert inside with `computed`.' },
    { level: 'production', question: 'What should you consider when changing inputs or outputs of a component used by other teams?', answer: 'They are a public interface. Adding optional inputs is harmless. Renaming, removing, changing to required or narrowing the type breaks others and needs a major version. For a transition, offer both names: the new input and the old one marked with `@deprecated`, combined by `computed`. A schematic can convert templates. Note the changed default values as well, because they alter behaviour without a compile error. Emitting an event more often or earlier can also disturb users.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Badge', task: 'Build a badge with the inputs text (required), count (number) and hidden (boolean attribute).', expected: 'It works with attributes as text as well as with bindings.' },
    { level: 'intermediate', title: 'Flexible tags', task: 'Accept tags as a list or as a text with commas through a transform.', expected: 'Spaces and empty entries are removed, proved with tests.' },
    { level: 'advanced', title: 'Scroll output', task: 'Offer the scroll position of a container as an output, at most every 100 ms.', expected: 'With `outputFromObservable`, without a subscription of your own.' },
  ],
  quiz: [
    { question: 'What is the type of input<string>() when read?', options: ['string', 'string | undefined', 'string | null', 'unknown'], answer: 1, explanation: 'Without an initial value, undefined is possible.' },
    { question: 'What does booleanAttribute make of <app-x disabled>?', options: ['false', 'true', "''", 'undefined'], answer: 1, explanation: 'The attribute is present, so the value is true.' },
    { question: 'Does an output have a current value?', options: ['Yes', 'No, it only sends events', 'Only with void', 'Only the last'], answer: 1, explanation: 'For state, use a signal or model().' },
  ],
  diagrams: [],
};
