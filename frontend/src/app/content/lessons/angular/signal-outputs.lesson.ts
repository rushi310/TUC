import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'signal-outputs',
  title: 'Signal Outputs',
  level: 'intermediate',
  minutes: 20,
  summary: 'output() and its OutputEmitterRef: sending typed events, subscribing in code, and why an output is not a signal although it belongs to the same family.',

  definition: [
    '`output()` declares an event of a component. It returns an `OutputEmitterRef` with `emit` and `subscribe`.',
    'The name "signal output" only says that it belongs to the newer function-based interface. An output has no value that can be read.',
  ],
  why: [
    'State and events are different things. "The quantity is 3" is state, and "was deleted" is an event.',
    'Compared with `EventEmitter`, `output()` is smaller, strictly typed and independent of RxJS.',
  ],
  internals: [
    '`emit(value)` calls all listeners immediately, in the order of registration.',
    'With `output<string>()`, `emit()` without a value is an error. With `output<void>()`, it is right.',
    '`subscribe` returns a reference with `unsubscribe`. If the component is destroyed, all subscriptions end automatically.',
    'After destruction, `emit` sends nothing and writes the warning NG0953 to the console. `subscribe` throws an error with the same number.',
    'While listeners run, reading signals does not create dependencies, so an `emit` in an effect does not bring in additional ones.',
    'Outputs do not bubble. Only the direct parent in whose template the component is can listen.',
    '`model()` creates an output automatically: `value` and `valueChange`.',
  ],
  syntax: [
    {
      title: 'Declaring, sending, listening',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, output, viewChild } from '@angular/core';

type CloseReason = 'saved' | 'cancelled';

@Component({ selector: 'app-editor', template: '<button type="button" (click)="save()">Save</button>' })
export class Editor {
  readonly opened = output<void>();
  readonly closed = output<CloseReason>();
  readonly moved = output<{ x: number; y: number }>();

  protected save(): void { this.closed.emit('saved'); }
}

@Component({
  selector: 'app-demo',
  imports: [Editor],
  template: \`<app-editor (closed)="onClosed($event)" />\`,
})
export class Demo {
  private readonly editor = viewChild.required(Editor);
  protected onClosed(reason: CloseReason): void { console.log(reason); }

  // In code, for example for dynamically created components
  protected listen(): void {
    const subscription = this.editor().closed.subscribe((reason) => console.log(reason));
    subscription.unsubscribe();
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Reporting what has happened',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-file-row',
  template: \`
    {{ name() }}
    <button type="button" [attr.aria-label]="'Open ' + name()" (click)="opened.emit()">Open</button>
    <button type="button" [attr.aria-label]="'Rename ' + name()" (click)="renamed.emit(name() + ' (copy)')">Rename</button>
  \`,
})
export class FileRow {
  readonly name = input.required<string>();
  readonly opened = output<void>();
  readonly renamed = output<string>();
}

@Component({
  selector: 'app-root',
  imports: [FileRow],
  template: \`
    @for (f of files(); track $index; let i = $index) {
      <p><app-file-row [name]="f" (opened)="log('open ' + f)" (renamed)="rename(i, $event)" /></p>
    }
  \`,
})
export class App {
  protected readonly files = signal(['a.txt', 'b.txt']);
  protected log(text: string): void { console.log(text); }
  protected rename(index: number, name: string): void { this.files.update((f) => f.with(index, name)); }
}`,
      output: `a.txt [Open] [Rename]
b.txt [Open] [Rename]
→ click "Open a.txt"
console: open a.txt
→ click "Rename b.txt"
b.txt (copy) [Open] [Rename]`,
      runnable: true,
      steps: [
        'The row only reports. Which file is meant the parent knows from its loop.',
        '`$event` has the type of the output, here `string`.',
        '`output<void>()` sends without data.',
        'The parent decides whether the new name is accepted.',
      ],
    },
    {
      title: 'Subscribing in code',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, ViewContainerRef, inject, output, signal } from '@angular/core';

@Component({
  selector: 'app-question',
  template: \`<p>Really?</p> <button type="button" (click)="answered.emit(true)">Yes</button> <button type="button" (click)="answered.emit(false)">No</button>\`,
})
export class Question { readonly answered = output<boolean>(); }

@Component({
  selector: 'app-root',
  template: \`<button type="button" (click)="ask()">Ask</button> <p>Answer: {{ answer() }}</p>\`,
})
export class App {
  private readonly container = inject(ViewContainerRef);
  protected readonly answer = signal('–');

  protected ask(): void {
    const ref = this.container.createComponent(Question);
    const first = ref.instance.answered.subscribe((yes) => console.log('first listener', yes));
    ref.instance.answered.subscribe((yes) => {
      this.answer.set(yes ? 'yes' : 'no');
      ref.destroy();                                   // ends all subscriptions too
      ref.instance.answered.emit(false);               // too late: only a warning
    });
    ref.instance.answered.emit(true);                  // both listeners run immediately
    console.log('behind emit');
    void first;
  }
}`,
      output: `[Ask]
Answer: –
→ click "Ask"
console: first listener true
console: NG0953: Unexpected emit for destroyed \`OutputRef\`. The owning directive/component is destroyed.
console: behind emit
Answer: yes`,
      runnable: true,
      steps: [
        'The component is created in code, so there is no template in which to listen.',
        '`emit` works synchronously: both listeners have run before the line behind it.',
        'Destroying ends the subscriptions, so `unsubscribe` is not necessary here.',
        'Sending after destruction reaches nobody, and Angular warns. Typical cause: a timer or request that answers later.',
        'For new code, `outputBinding` in `createComponent` is shorter.',
      ],
    },
    {
      title: 'Output, model or callback?',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, input, model, output, signal } from '@angular/core';

// 1. Event: the parent decides what happens
@Component({ selector: 'app-delete', template: \`<button type="button" (click)="requested.emit()">Delete</button>\` })
export class Delete { readonly requested = output<void>(); }

// 2. State in both directions: model()
@Component({ selector: 'app-stepper', template: \`<button type="button" (click)="value.set(value() + 1)">Step {{ value() }}</button>\` })
export class Stepper { readonly value = model(0); }

// 3. The component needs the result: a function as an input
@Component({
  selector: 'app-async-button',
  template: \`<button type="button" [disabled]="busy()" (click)="run()">{{ busy() ? 'Saving…' : state() }}</button>\`,
})
export class AsyncButton {
  readonly action = input.required<() => Promise<void>>();
  protected readonly busy = signal(false);
  protected readonly state = signal('Save');
  protected async run(): Promise<void> {
    this.busy.set(true);
    try { await this.action()(); this.state.set('Saved'); }
    catch { this.state.set('Failed, try again'); }
    finally { this.busy.set(false); }
  }
}

@Component({
  selector: 'app-root',
  imports: [Delete, Stepper, AsyncButton],
  template: \`
    <app-delete (requested)="log('delete requested')" />
    <app-stepper [(value)]="step" /> <app-async-button [action]="save" />
    <p>step {{ step() }}</p>
  \`,
})
export class App {
  protected readonly step = signal(1);
  private attempts = 0;
  protected log(text: string): void { console.log(text); }
  protected readonly save = async (): Promise<void> => {
    await new Promise((r) => setTimeout(r, 300));
    if (++this.attempts === 1) throw new Error('offline');
  };
}`,
      output: `[Delete] [Step 1] [Save]
step 1
→ click "Delete"
console: delete requested
→ click "Step 1"
[Delete] [Step 2] [Save]
step 2
→ click "Save"
[Delete] [Step 2] [Saving…] (disabled)
→ wait 400 ms
[Delete] [Step 2] [Failed, try again]
→ click "Failed, try again"
[Delete] [Step 2] [Saving…] (disabled)
→ wait 400 ms
[Delete] [Step 2] [Saved]`,
      runnable: true,
      steps: [
        'An output gives no answer. The component does not learn whether deleting succeeded.',
        '`model` is right if the value belongs to both.',
        'If the component must wait for the result, a function as an input is sensible. It is written as an arrow function so that `this` is right.',
        'Alternatively the parent passes the state in: `[busy]="saving()"`. This is more explicit but requires more code per use.',
      ],
    },
  ],
  lineByLine: [
    { code: 'output<CloseReason>()', note: 'Only values of this type can be sent.' },
    { code: "this.closed.emit('saved')", note: 'Informs all listeners immediately.' },
    { code: 'ref.instance.answered.subscribe(…)', note: 'Listening without a template.' },
    { code: 'input.required<() => Promise<void>>()', note: 'A function as an input if an answer is needed.' },
  ],
  realWorld: [
    'Dialogs report the reason for closing, tables the selected row, and file fields the chosen files.',
    'The migration `ng generate @angular/core:output-migration` converts `@Output` with `EventEmitter`.',
    'React passes functions as props for all events. In Angular, outputs are the usual way.',
  ],
  mistakes: [
    { mistake: 'Calling `closed()` like a signal.', fix: 'An output has no value. Use `model` or a signal.' },
    { mistake: '`emit` after the component has been destroyed.', fix: 'Cancel timers and requests with `DestroyRef`.' },
    { mistake: '`emit` in an effect at each change of a signal.', fix: 'Emit where the event arises, or use `model`.' },
    { mistake: 'Using `pipe` on an output.', fix: 'It is not an observable. Convert with `outputToObservable`.' },
    { mistake: 'Expecting the event in the grandparent.', fix: 'Outputs do not bubble. Pass them on, or use a service.' },
  ],
  bestPractices: [
    'Names in the past: `saved`, `closed`, `itemSelected`.',
    'Send the data the parent needs, not the DOM event.',
    'Use a union for reasons and kinds.',
    'Do not send events for changes that the parent itself triggered.',
    'Document when and how often the event occurs.',
  ],
  interview: [
    { level: 'beginner', question: 'Is an output() a signal?', answer: 'No. It returns an `OutputEmitterRef` for sending events and has no current value that could be read. The term "signal output" comes from the fact that it belongs to the newer function-based interface with `input()` and `model()`. For state that others should read, you use a signal or `model()`.' },
    { level: 'beginner', question: 'How does the parent get the data of an output?', answer: 'In the template through `$event`: `(renamed)="rename($event)"`. The variable contains the value passed to `emit` and has the type of the output. If the output has no data, it is `undefined`. In code, the value comes as a parameter of the function passed to `subscribe`.' },
    { level: 'intermediate', question: 'What are the differences between output() and EventEmitter?', answer: 'Both are used in the same way in the template. `output()` is not an RxJS subject: it has no `pipe`, `next` or `error`. `emit` needs a value if the type demands one, whereas `EventEmitter.emit` accepts `undefined`. Subscriptions end with the component. There is no asynchronous variant. `output()` is also clearly intended for components, so misuse in services is less likely.' },
    { level: 'intermediate', question: 'When do you need to unsubscribe from an output?', answer: 'In the template never, since Angular does it. With `subscribe` in code, the subscription ends when the component that owns the output is destroyed. You only have to unsubscribe yourself if the listener should end earlier or if it lives shorter than the component, for example a component that listens to a longer-living one. Then call `unsubscribe` in `DestroyRef.onDestroy`.' },
    { level: 'advanced', question: 'Why do outputs not bubble like DOM events, and when would you dispatch a real CustomEvent instead?', answer: 'Outputs are part of the typed interface between a component and the template that uses it. Bubbling would allow distant ancestors to react without this being visible or checked. A `CustomEvent` with `bubbles: true` suits directives or components whose users are not Angular, for example with Angular Elements, or if a container should react to any content. It is then heard by `(app-select)="…"` in templates too, but `$event` is untyped. Within an Angular application, a service or a parent found through injection is usually the better choice.' },
    { level: 'scenario', question: 'A save button component should show a spinner until the parent has finished saving. How do you design this?', answer: 'An output alone is not enough, as it gives no answer. Option 1: the parent passes the state: `[busy]="saving()"` and `(clicked)="save()"`. This is simple, explicit and testable, and suits most cases. Option 2: a function as an input that returns a promise. The button then manages spinner, errors and double clicks itself, which saves code if it is used in many places. Decide on one for the whole design system. In both cases, the button must announce the state, for example with `aria-busy`, and must not lose the focus when disabled.' },
    { level: 'production', question: 'Which problems do you look for when reviewing outputs of shared components?', answer: 'Names that describe the interface (`buttonClicked`) instead of the meaning. Outputs that send the DOM event, since users then depend on the inner structure. Events triggered by changes of inputs, which can lead to loops. Missing information, for example the reason for closing. `any` as a type. Names equal to native events such as `change`, which may then arrive twice. Pairs of input and output that should be a `model`. And a missing description of when the event occurs, in particular whether before or after an action, and whether it can be prevented.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Colour choice', task: 'Build a colour choice that reports the chosen colour and "cancelled".', expected: 'The colour is a union type, and `$event` is typed.' },
    { level: 'intermediate', title: 'Choose the tool', task: 'Decide for six examples between output, model, input function and service.', expected: 'Each with a reason in one sentence.' },
    { level: 'advanced', title: 'Upload', task: 'Build an upload component with outputs for progress, success and error as one discriminated union.', expected: 'After destruction, nothing is sent any more, which a test proves.' },
  ],
  quiz: [
    { question: 'What does output() return?', options: ['A signal', 'An OutputEmitterRef', 'An observable', 'A promise'], answer: 1, explanation: 'It has emit and subscribe, but no value.' },
    { question: 'When do the listeners run after emit()?', options: ['In the next frame', 'Immediately', 'After rendering', 'Randomly'], answer: 1, explanation: 'emit is synchronous and calls them one after the other.' },
    { question: 'The component needs the result of the action. What fits?', options: ['output()', 'A function as an input', 'model()', 'viewChild()'], answer: 1, explanation: 'An output gives no answer.' },
  ],
  diagrams: [],
};
