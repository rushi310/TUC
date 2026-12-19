import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'linked-signals',
  title: 'Linked Signals',
  level: 'intermediate',
  minutes: 20,
  summary: 'linkedSignal() for state that has a default from elsewhere but can be changed by the user, and that adapts when its source changes.',

  definition: [
    '`linkedSignal` is a writable signal whose value is calculated from other signals. When the source changes, it is calculated anew.',
    'In between, you can set it like a normal signal.',
  ],
  why: [
    'Typical: a chosen size that has to start anew for another product, or a draft of a loaded record.',
    '`computed` cannot be set, and `signal` does not follow its source. An effect that does both leads to contradictory states.',
  ],
  internals: [
    'Short form: `linkedSignal(() => options()[0])`. Every change of a signal read resets the value.',
    'Long form: `linkedSignal({ source, computation })`. `computation` receives the new source and, from the second time on, `previous` with `source` and `value`.',
    'With `previous.value` you can keep the choice of the user if it is still valid.',
    'It is lazy like `computed`: calculation takes place when reading.',
    'A value that was set with `set` applies until the source changes. `source` is compared with `Object.is`, so a new object counts as a change.',
    'Two `set` before the next reading: only the last counts, as with every signal.',
    'With the short form there is no access to the previous value.',
  ],
  syntax: [
    {
      title: 'Short and long form',
      level: 'beginner',
      language: 'typescript',
      code: `import { linkedSignal, signal } from '@angular/core';

const options = signal(['Standard', 'Express']);

// Always the first when the options change
const simple = linkedSignal(() => options()[0]);

// Keep the choice if it still exists
const careful = linkedSignal<string[], string>({
  source: options,
  computation: (now, previous) => (previous && now.includes(previous.value) ? previous.value : now[0]),
});

simple.set('Express');
careful.update((v) => v.toUpperCase());
const view = careful.asReadonly();`,
    },
  ],
  examples: [
    {
      title: 'A page that starts anew with the search',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, linkedSignal, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <label for="q">Search</label> <input id="q" #box (change)="search.set(box.value)" />
    <p>"{{ search() }}" page {{ page() }}</p>
    <button type="button" (click)="page.set(page() + 1)">Next page</button>
  \`,
})
export class App {
  protected readonly search = signal('');
  protected readonly page = linkedSignal({ source: this.search, computation: () => 1 });
}`,
      output: `Search []
"" page 1
[Next page]
→ click "Next page"
"" page 2
→ click "Next page"
"" page 3
→ type "css" into "Search"
Search [css]
"css" page 1`,
      runnable: true,
      steps: [
        '`page` is a normal, writable signal for turning pages.',
        'Its source is the search text. With a new text, it starts at 1 again.',
        'Nobody must think of resetting it, no matter from where the search is changed.',
      ],
    },
    {
      title: 'Keeping a choice if it still fits',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, linkedSignal, signal } from '@angular/core';

const SIZES: Record<string, readonly string[]> = { shirt: ['S', 'M', 'L'], jacket: ['M', 'L', 'XL'], shoe: ['40', '41'] };

@Component({
  selector: 'app-root',
  template: \`
    @for (p of products; track p) { <button type="button" (click)="product.set(p)">{{ p }}</button> }
    <p>{{ product() }}: simple {{ simple() }}, careful {{ careful() }}</p>
    <button type="button" (click)="simple.set('L'); careful.set('L')">Choose L</button>
  \`,
})
export class App {
  protected readonly products = Object.keys(SIZES);
  protected readonly product = signal('shirt');

  protected readonly simple = linkedSignal(() => SIZES[this.product()][0]);

  protected readonly careful = linkedSignal<readonly string[], string>({
    source: () => SIZES[this.product()],
    computation: (sizes, previous) => (previous && sizes.includes(previous.value) ? previous.value : sizes[0]),
  });
}`,
      output: `[shirt] [jacket] [shoe]
shirt: simple S, careful S
[Choose L]
→ click "Choose L"
shirt: simple L, careful L
→ click "jacket"
jacket: simple M, careful L
→ click "shoe"
shoe: simple 40, careful 40`,
      runnable: true,
      steps: [
        'After "Choose L" both have L, set by the user.',
        'The jacket also has L. The careful version keeps it, and the simple one starts from the beginning.',
        'The shoe has no L, so both fall back to the first size.',
        'The types in `linkedSignal<Source, Value>` must usually be stated if `previous` is used.',
      ],
    },
    {
      title: 'Edit a server record, without losing the draft',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, linkedSignal, signal } from '@angular/core';

interface Note { readonly id: number; readonly version: number; readonly text: string; }
interface Draft { readonly id: number; readonly base: Note; readonly text: string; }

@Component({
  selector: 'app-root',
  template: \`
    <label for="n">Note</label> <input id="n" #box [value]="draft().text" (input)="edit(box.value)" />
    <p>{{ status() }}</p>
    <button type="button" (click)="serverSends({ id: 1, version: 2, text: 'milk, eggs' })">Server update</button>
    <button type="button" (click)="serverSends({ id: 2, version: 1, text: 'call Ravi' })">Other note</button>
    <button type="button" (click)="discard()">Discard</button>
  \`,
})
export class App {
  private readonly server = signal<Note>({ id: 1, version: 1, text: 'milk' });

  protected readonly draft = linkedSignal<Note, Draft>({
    source: this.server,
    computation: (note, previous) => {
      const old = previous?.value;
      const edited = old?.id === note.id && old.text !== old.base.text;
      return edited ? old : { id: note.id, base: note, text: note.text };     // keep only real changes
    },
  });
  protected readonly status = computed(() => {
    const d = this.draft();
    if (d.text === d.base.text) return 'saved';
    return d.base.version === this.server().version ? 'changed' : 'changed, but there is a newer version on the server';
  });

  protected edit(text: string): void { this.draft.update((d) => ({ ...d, text })); }
  protected discard(): void { const note = this.server(); this.draft.set({ id: note.id, base: note, text: note.text }); }
  protected serverSends(note: Note): void { this.server.set(note); }
}`,
      output: `Note [milk]
saved
[Server update] [Other note] [Discard]
→ type "milk, tea" into "Note"
Note [milk, tea]
changed
→ click "Server update"
changed, but there is a newer version on the server
→ click "Discard"
Note [milk, eggs]
saved
→ type "x" into "Note"
Note [x]
changed
→ click "Other note"
Note [call Ravi]
saved`,
      runnable: true,
      steps: [
        'The draft remembers on which version it is based.',
        'If the server supplies a new version while somebody is typing, the text is kept, and a conflict is visible.',
        'If nothing was changed, the new version is taken over without asking.',
        'Another note always replaces the draft. A real application would ask before.',
        'All rules are in one function without side effects, which can be tested alone.',
      ],
    },
  ],
  lineByLine: [
    { code: 'linkedSignal(() => options()[0])', note: 'Starts anew at every change of the options.' },
    { code: 'source: this.search', note: 'Only a change of this signal resets.' },
    { code: 'previous?.value', note: 'The last value, also one set by the user. Missing at the first time.' },
    { code: 'linkedSignal<Source, Value>', note: 'State the types if `previous` is used.' },
  ],
  realWorld: [
    'Choice in dependent selection fields, such as country and region.',
    'Number of the page, opened entries or the selection after filtering.',
    'Optimistic updates: show the desired value until the server responds.',
  ],
  mistakes: [
    { mistake: 'Using `computed` and wondering why `set` is missing.', fix: 'If the user may change the value: `linkedSignal`.' },
    { mistake: 'Passing new objects with the same content as a source.', fix: 'Compare ids in `computation`, or give the source an `equal`.' },
    { mistake: 'Calling `set` in an effect when the source changes.', fix: 'This is exactly the job of `linkedSignal`.' },
    { mistake: 'Side effects in `computation`.', fix: 'It must be pure, as with `computed`.' },
    { mistake: 'Using it for values that nobody sets.', fix: 'Use `computed`, which cannot be changed by mistake.' },
  ],
  bestPractices: [
    'Name exactly what is to reset the value in `source`.',
    'Read further signals that should not reset with `untracked`.',
    'Consider whether a lost entry would annoy the user.',
    'Extract complicated computations as functions and test them.',
    'Hand it out with `asReadonly()` from services.',
  ],
  interview: [
    { level: 'beginner', question: 'What is linkedSignal, and how does it differ from computed?', answer: 'Both calculate their value from other signals. `computed` is read-only. `linkedSignal` can also be set, and the set value applies until the source changes. Then it is calculated anew. Example: the chosen delivery method begins with the first option, can be changed, and starts anew when the options change.' },
    { level: 'beginner', question: 'Give a typical use case for linkedSignal.', answer: 'The number of the page in a table: the user turns pages, and it should go back to 1 if the filter changes. `linkedSignal({ source: this.filter, computation: () => 1 })`. Other cases are the chosen size of a product or the draft of a form that is filled from a loaded record.' },
    { level: 'intermediate', question: 'What is the previous argument in the computation function for?', answer: 'It contains the last source and the last value, also one set by the user. So you can decide whether the value should be kept, for example if the chosen option still exists in the new list. At the first calculation it is `undefined`. Because the type refers to itself, you usually have to write the type parameters explicitly.' },
    { level: 'intermediate', question: 'Why is linkedSignal better than an effect that resets a signal?', answer: 'The effect runs later. Between the change of the source and the effect there is a contradictory state, such as page 7 of a search with one page, and possibly a useless request is sent. `linkedSignal` is calculated when reading and is therefore right immediately. The relation is also visible in the declaration, and there are no loops.' },
    { level: 'advanced', question: 'How would you implement optimistic updates with linkedSignal and a resource?', answer: 'A `linkedSignal` with the value of the resource as its source serves as the displayed state. At an action, set the expected value immediately and send the request. On success, reload the resource or set its value, and the source change synchronises the display. On failure, set it back to the value of the server and display a message. Considerations: during a running request, a reload from elsewhere may overwrite the optimistic value, so mark pending changes and combine them in `computation`. With several parallel changes, a list of open operations that is applied to the server state with `computed` is more robust.' },
    { level: 'scenario', question: 'Users complain that their typed text vanishes whenever the app refreshes data in the background. How do you solve this?', answer: 'The draft probably resets at every new object of the source. Compare in `computation` the id of the record: if it is the same and the user has changed something, keep the draft. If nothing was changed, take over the new data. Remember the base version to recognise conflicts and show a hint "there is a newer version". When saving, send the version, so that the server can refuse with 409. Write tests for the three cases: unchanged, changed, other record.' },
    { level: 'production', question: 'What do you check when you see linkedSignal in a code review?', answer: 'Is the value really set by somebody? If not, `computed` is better. What exactly is the source, and can it supply new objects with equal content? Does a change in the background destroy what the user has entered? Is `computation` free of side effects? Are signals read in it that should not reset? Is the writable signal public, although only the component should set it? And is the state in the right place: things such as page and filter often belong in the URL, where they survive reloading and can be shared.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Country and city', task: 'Build two selection fields in which the city starts anew with another country.', expected: 'No effect is used.' },
    { level: 'intermediate', title: 'Keep the selection', task: 'Build a list with filter in which the selected entry is kept as long as it is visible.', expected: 'Otherwise the first visible one is selected.' },
    { level: 'advanced', title: 'Optimistic like', task: 'Build a like button that reacts immediately and goes back on an error.', expected: 'Quick double clicks lead to the right final state.' },
  ],
  quiz: [
    { question: 'What happens to a set value when the source changes?', options: ['It remains', 'It is calculated anew', 'An error occurs', 'It becomes undefined'], answer: 1, explanation: 'With previous you can keep it deliberately.' },
    { question: 'Nobody ever sets the value. What is better?', options: ['linkedSignal', 'computed', 'signal', 'effect'], answer: 1, explanation: 'It is read-only and shows the intention.' },
    { question: 'When is previous undefined?', options: ['Always', 'At the first calculation', 'After set', 'Never'], answer: 1, explanation: 'Then no earlier value exists yet.' },
  ],
  diagrams: ['angular-signals'],
};
