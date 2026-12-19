import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'effect',
  title: 'effect()',
  level: 'intermediate',
  minutes: 25,
  summary: 'Reacting to signals with consequences outside Angular, cleaning up, reading without dependency, and recognising when an effect is the wrong tool.',

  definition: [
    '`effect(() => …)` runs a function once and again whenever a signal it has read has changed.',
    'It is meant for consequences outside the signals: storage, title of the page, foreign libraries, logging.',
  ],
  why: [
    'The world outside Angular does not know signals. An effect is the bridge there.',
    'It is also often misused. For derived values there are better tools.',
  ],
  internals: [
    'An effect runs at least once, and never immediately at `set` but later, collected with other changes.',
    'Effects of a component run during its update, before its template is checked. Those of a service run independently.',
    'It must be created in an injection context, usually in the constructor. Elsewhere, pass `{ injector }`.',
    'It ends automatically with the component or the service. `ref.destroy()` ends it earlier.',
    'With the parameter `onCleanup`, you register a function that runs before the next run and at the end.',
    '`untracked(() => x())` reads a signal without making it a dependency.',
    'Only what is read synchronously counts, so not after `await` or in `setTimeout`.',
    'For work on the DOM after rendering, use `afterRenderEffect`.',
  ],
  syntax: [
    {
      title: 'Creating an effect',
      level: 'beginner',
      language: 'typescript',
      code: `import { Component, Injector, effect, inject, signal, untracked } from '@angular/core';

@Component({ selector: 'app-demo', template: '' })
export class Demo {
  private readonly injector = inject(Injector);
  protected readonly id = signal(1);
  protected readonly user = signal('Asha');

  constructor() {
    effect(() => console.log('id is', this.id()));

    effect((onCleanup) => {
      const timer = setInterval(() => {}, 1000 * this.id());
      onCleanup(() => clearInterval(timer));                   // before each new run and at the end
    });

    effect(() => {
      const id = this.id();                                    // dependency
      untracked(() => console.log(id, this.user()));           // only read
    });
  }

  protected later(): void {
    const ref = effect(() => {}, { injector: this.injector }); // outside the constructor
    ref.destroy();
  }
}`,
    },
  ],
  examples: [
    {
      title: 'Title of the page and storage',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, effect, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <p>Theme: {{ theme() }}, messages: {{ unread() }}</p>
    <button type="button" (click)="theme.set(theme() === 'light' ? 'dark' : 'light')">Theme</button>
    <button type="button" (click)="unread.set(unread() + 1)">New message</button>
  \`,
})
export class App {
  protected readonly theme = signal(localStorage.getItem('theme') ?? 'light');
  protected readonly unread = signal(0);

  constructor() {
    effect(() => {
      localStorage.setItem('theme', this.theme());
      console.log('saved', localStorage.getItem('theme'));
    });
    effect(() => {
      document.title = this.unread() ? '(' + this.unread() + ') Inbox' : 'Inbox';
      console.log('title', document.title);
    });
  }
}`,
      output: `console: saved light
console: title Inbox
Theme: light, messages: 0
[Theme] [New message]
→ click "Theme"
console: saved dark
Theme: dark, messages: 0
→ click "New message"
console: title (1) Inbox
Theme: dark, messages: 1`,
      runnable: true,
      steps: [
        'Both effects run once at the start.',
        'Afterwards, each runs only if its signal changes. The theme does not affect the title.',
        'Storage and title are outside Angular, so an effect is the right tool.',
        'On a server there is no `localStorage`. There, effects of components do run, so the access must be protected or be moved to `afterNextRender`.',
      ],
    },
    {
      title: 'Cleaning up and reading without dependency',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, effect, signal, untracked } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <button type="button" (click)="room.set('java')">Java room</button>
    <button type="button" (click)="muted.set(true)">Mute</button>
    <button type="button" (click)="twice()">Two rooms quickly</button>
  \`,
})
export class App {
  protected readonly room = signal('css');
  protected readonly muted = signal(false);

  constructor() {
    effect((onCleanup) => {
      const room = this.room();
      const sound = untracked(() => (this.muted() ? 'muted' : 'with sound'));
      console.log('join', room, sound);
      const timer = setTimeout(() => console.log('history of', room), 500);

      onCleanup(() => {
        clearTimeout(timer);
        console.log('leave', room);
      });
    });
  }
  protected twice(): void {
    this.room.set('sql');
    this.room.set('git');                 // only the last value counts
  }
}`,
      output: `console: join css with sound
[Java room] [Mute] [Two rooms quickly]
→ click "Java room"
console: leave css
console: join java with sound
→ wait 500 ms
console: history of java
→ click "Mute"
(no change)
→ click "Two rooms quickly"
console: leave java
console: join git muted
→ wait 500 ms
console: history of git`,
      runnable: true,
      steps: [
        'Before the new run, the cleanup of the old one takes place. The history of "css" is therefore never loaded.',
        '`muted` is read with `untracked`. Muting does not join the room again, but at the next join the current value is used.',
        'Two changes in succession lead to one run with the last value. An effect does not see intermediate values. For events where each one counts, use RxJS or outputs.',
      ],
    },
    {
      title: 'When an effect is wrong',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, effect, linkedSignal, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <p>effect: {{ sizes() }} chosen {{ chosenByEffect() }}</p>
    <p>linked: {{ sizes() }} chosen {{ chosen() }}, label {{ label() }}</p>
    <button type="button" (click)="change()">Other product</button>
    <button type="button" (click)="save()">Save</button>
  \`,
})
export class App {
  protected readonly product = signal('shirt');
  protected readonly sizes = computed(() => (this.product() === 'shirt' ? ['S', 'M'] : ['40', '41']));

  // Wrong: between the change of sizes and the effect, the state is contradictory
  protected readonly chosenByEffect = signal('S');
  private readonly sync = effect(() => this.chosenByEffect.set(this.sizes()[0]));

  // Right: derived and nevertheless changeable
  protected readonly chosen = linkedSignal(() => this.sizes()[0]);
  protected readonly label = computed(() => this.product() + ' ' + this.chosen());

  protected change(): void {
    this.product.set('shoe');
    console.log('directly afterwards: effect', this.chosenByEffect(), '| linked', this.chosen());
  }

  // Right: a consequence of an action belongs in the handler of the action
  protected save(): void { console.log('POST', this.label()); }
}`,
      output: `effect: S,M chosen S
linked: S,M chosen S, label shirt S
[Other product] [Save]
→ click "Other product"
console: directly afterwards: effect S | linked 40
effect: 40,41 chosen 40
linked: 40,41 chosen 40, label shoe 40
→ click "Save"
console: POST shoe 40`,
      runnable: true,
      steps: [
        'Directly after the change, the version with the effect still has size "S" for a shoe. Whoever reads now gets nonsense.',
        '`linkedSignal` is right at once, because it is calculated when reading.',
        'Saving is a consequence of a click, so it is in the handler. With an effect, a request would also be sent at the start and at every change.',
        'Order for the decision: `computed`, then `linkedSignal`, then `resource`, then an event handler, and only then `effect`.',
      ],
    },
  ],
  lineByLine: [
    { code: 'effect((onCleanup) => { … })', note: '`onCleanup` registers the cleanup of this run.' },
    { code: 'untracked(() => this.muted())', note: 'Read without dependency.' },
    { code: '{ injector: this.injector }', note: 'Needed outside constructor and field initial values.' },
    { code: 'linkedSignal(() => this.sizes()[0])', note: 'Usually better than an effect that calls `set`.' },
  ],
  realWorld: [
    'Saving drafts in `localStorage`, updating charts, sending analytics for visited pages.',
    'Connecting to a chat room whose id is an input.',
    'In code reviews, each new effect is worth a question: is it a derived value or an action?',
  ],
  mistakes: [
    { mistake: 'Writing derived values in effects.', fix: 'Use `computed` or `linkedSignal`.' },
    { mistake: 'Loading data in an effect and setting a signal.', fix: 'Use `resource`, which also handles cancellation, loading state and errors.' },
    { mistake: 'Reading signals after `await`.', fix: 'Read before, and store in a constant.' },
    { mistake: 'NG0203 when creating in a click handler.', fix: 'Pass `{ injector }`, or create it in the constructor.' },
    { mistake: 'Chains: effect A sets a signal, at which effect B reacts.', fix: 'Derive, or do both in one method.' },
  ],
  bestPractices: [
    'Effects at the edge of the application, not in its core.',
    'One task per effect.',
    'Read dependencies at the beginning, and the rest in `untracked`.',
    'Register cleanup for everything that is started.',
    'In tests, trigger effects with `TestBed.tick()` or `whenStable()`.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an effect in Angular?', answer: 'A function that runs once and again each time a signal it read has changed. It serves consequences outside the signal world, such as writing to `localStorage` or updating a chart. It is created in the constructor and ends with the component. For values derived from signals, use `computed` instead.' },
    { level: 'beginner', question: 'How do you clean up in an effect?', answer: 'The function receives a parameter, usually called `onCleanup`. You pass it a function that ends what was started: `onCleanup(() => clearInterval(timer))`. It runs before each new run and when the effect ends. So no old timer or connection remains.' },
    { level: 'intermediate', question: 'What does untracked() do?', answer: 'It executes a function in which signals read do not count as dependencies. This is useful if an effect needs a value but should not run again because of it, for example the user name when logging a page change. It is also helpful when calling foreign functions whose signal reads you do not know. In `computed` use it rarely, since the result may otherwise become outdated.' },
    { level: 'intermediate', question: 'Why is copying one signal into another with an effect considered an anti-pattern?', answer: 'Effects run later. In the meantime, source and copy contradict each other, and code or templates may read wrong combinations. It also needs an additional update, and chains are hard to follow and can become endless. `computed` is right at once when read. If the value must also be changed by the user, use `linkedSignal`.' },
    { level: 'advanced', question: 'What is the difference between component effects, root effects and afterRenderEffect?', answer: 'An effect created in a component belongs to its view and runs during change detection, before the template of this component is updated. So it sees set inputs, and signals it sets are still taken into account. One created in a service is a root effect and runs independently of any view, before the views are checked. `afterRenderEffect` runs after rendering and only in the browser, with phases for reading and writing the DOM. So: derive nothing, use component effects for the outside world, and `afterRenderEffect` for measuring and libraries.' },
    { level: 'scenario', question: 'An autosave effect sends a request on every keystroke, and also immediately when the page opens. How do you fix it?', answer: 'The effect depends directly on the text and always runs at the beginning. Delay it: use `debounced` or `toObservable(text)` with `debounceTime`, `skip(1)` and `switchMap` or `concatMap`, so that the order of requests is right. Compare with the last saved state and send only differences. Show the states "saving", "saved" and "error", and repeat on failure. When leaving, unsaved changes must be sent or a warning displayed. Alternatively save on leaving the field, which is simpler and often enough.' },
    { level: 'production', question: 'Which rules for effect() would you set in a team?', answer: 'An effect needs a reason in one sentence that names a system outside the signals. No `set` in effects except for documented exceptions. No data loading: `resource` is available. Commands such as saving are in handlers. Cleanup is compulsory for everything that lives on. Dependencies at the beginning, the rest untracked. Not in shared helper functions without this being visible in the name. In tests, check both the first run and repetition. The number of effects per file is a good sign in reviews: more than two deserves a conversation.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Draft', task: 'Save a note in `localStorage`, and restore it after reloading.', expected: 'The first run does not overwrite an existing note.' },
    { level: 'intermediate', title: 'Replace effects', task: 'Take three effects that set signals, and replace them by `computed`, `linkedSignal` or a method.', expected: 'You justify each choice.' },
    { level: 'advanced', title: 'Connection', task: 'Connect to an `EventSource` whose address is an input, with cleanup and reconnection.', expected: 'At no time are there two connections, which a test with a replacement proves.' },
  ],
  quiz: [
    { question: 'When does an effect run after set()?', options: ['Immediately', 'Later, collected', 'Never', 'Only after a click'], answer: 1, explanation: 'Several changes lead to one run.' },
    { question: 'Which is a good use of an effect?', options: ['Calculating a total', 'Writing to localStorage', 'Filtering a list', 'Copying a signal'], answer: 1, explanation: 'Storage lies outside the signals.' },
    { question: 'What does onCleanup do?', options: ['Deletes signals', 'Runs before the next run and at the end', 'Runs only at the start', 'Stops Angular'], answer: 1, explanation: 'So timers and connections are ended.' },
  ],
  diagrams: ['angular-signals'],
};
