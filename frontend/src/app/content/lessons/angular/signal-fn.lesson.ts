import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'signal-fn',
  title: 'signal()',
  level: 'intermediate',
  minutes: 20,
  summary: 'Creating signals, changing them with set and update, and deciding with an equality function when a change counts as a change.',

  definition: [
    '`signal(value)` creates a container for a value. You read it by calling it, and change it with `set` or `update`.',
    'Whoever reads it in a template, a `computed` or an `effect` is remembered as dependent and informed when it changes.',
  ],
  why: [
    'A normal field can change without anybody noticing. A signal reports its changes.',
    'Therefore Angular updates exactly the places that use the value.',
  ],
  internals: [
    '`set(new)` replaces the value. `update(old => new)` calculates the new from the old.',
    'After `set`, the new value can be read immediately. Only the display follows later, collected in one step.',
    'Before informing, the signal compares the old and new value with `Object.is`. If they are equal, nothing happens.',
    'Objects and arrays are compared by identity. A changed content in the same object is not a change.',
    'With the option `equal`, you determine the comparison yourself.',
    '`debugName` gives the signal a name for error messages and the DevTools. The CLI adds it automatically in development mode.',
    'A signal needs no injection context. You can create it anywhere, also outside classes.',
  ],
  syntax: [
    {
      title: 'Creating, reading, changing',
      level: 'beginner',
      language: 'typescript',
      code: `import { signal } from '@angular/core';

const count = signal(0);                              // WritableSignal<number>
const user = signal<{ name: string } | null>(null);   // state the type if the initial value says too little
const tags = signal<readonly string[]>([]);

count();                                              // read: 0
count.set(5);                                         // replace
count.update((n) => n + 1);                           // calculate from the old value
tags.update((t) => [...t, 'css']);                    // new array instead of push

const position = signal({ x: 0, y: 0 }, { equal: (a, b) => a.x === b.x && a.y === b.y });`,
    },
  ],
  examples: [
    {
      title: 'The life of a value',
      level: 'beginner',
      language: 'typescript',
      filename: 'main.ts',
      code: `import { computed, signal } from '@angular/core';

const price = signal(100);
const label = computed(() => price() + ' ₹');

console.log(label());
price.set(120);
console.log(price(), label());          // immediately up to date
price.update((p) => p * 2);
console.log(label());

// Objects: create a new one with the change
const course = signal({ title: 'CSS', done: false });
course.update((c) => ({ ...c, done: true }));
console.log(course());

// Maps and sets: copy, then change the copy
const scores = signal<ReadonlyMap<string, number>>(new Map([['Asha', 8]]));
scores.update((m) => new Map(m).set('Ravi', 9));
console.log([...scores().keys()].join(', '));`,
      output: `100 ₹
120 120 ₹
240 ₹
{ title: 'CSS', done: true }
Asha, Ravi`,
      runnable: true,
      steps: [
        '`price()` reads the value. Without brackets, you would have the signal itself.',
        '`set` takes effect immediately in the code.',
        '`update` receives the old value. With objects, you create a copy with the change.',
        '`readonly` types prevent changing the content directly by mistake.',
      ],
    },
    {
      title: 'What counts as a change?',
      level: 'intermediate',
      language: 'typescript',
      filename: 'main.ts',
      code: `import { computed, signal } from '@angular/core';

function observe<T>(name: string, read: () => T) {
  let runs = 0;
  const view = computed(() => { runs++; return JSON.stringify(read()); });
  return () => console.log(name.padEnd(14), view(), 'calculations:', runs);
}

const n = signal(1);
const showN = observe('number', n);
showN(); n.set(1); showN(); n.set(2); showN();

const list = signal([1, 2]);
const showList = observe('mutated', list);
showList(); list().push(3); showList();                          // not noticed
list.update((l) => [...l]); showList();                          // a new array

const filter = signal({ text: '' });
const showFilter = observe('same content', filter);
showFilter(); filter.set({ text: '' }); showFilter();            // new object: counts as a change

const smart = signal({ text: '' }, { equal: (a, b) => a.text === b.text });
const showSmart = observe('own equal', smart);
showSmart(); smart.set({ text: '' }); showSmart(); smart.set({ text: 'css' }); showSmart();`,
      output: `number         1 calculations: 1
number         1 calculations: 1
number         2 calculations: 2
mutated        [1,2] calculations: 1
mutated        [1,2] calculations: 1
mutated        [1,2,3] calculations: 2
same content   {"text":""} calculations: 1
same content   {"text":""} calculations: 2
own equal      {"text":""} calculations: 1
own equal      {"text":""} calculations: 1
own equal      {"text":"css"} calculations: 2`,
      runnable: true,
      steps: [
        'The same number is not a change, so nothing is recalculated.',
        '`push` changes the content, but the signal knows nothing about it. The stored result is now wrong.',
        'A new object with the same content counts as a change, because the identity differs.',
        'With `equal`, only the content counts. If the function says "equal", the signal even keeps the old object.',
        'An expensive comparison of large objects can cost more than it saves. Usually the default is right.',
      ],
    },
    {
      title: 'Fine or coarse? Dividing state',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, Signal, WritableSignal, input, signal } from '@angular/core';

interface Todo { readonly id: number; readonly text: WritableSignal<string>; readonly done: WritableSignal<boolean>; }
const createTodo = (id: number, text: string): Todo => ({ id, text: signal(text), done: signal(false) });

let rowChecks = 0;

@Component({
  selector: 'app-row',
  template: \`<button type="button" (click)="todo().done.set(!todo().done())">{{ mark(todo().done) }} {{ todo().text() }}</button>\`,
})
export class Row {
  readonly todo = input.required<Todo>();
  protected mark(done: Signal<boolean>): string { rowChecks++; return done() ? '✓' : '○'; }
}

@Component({
  selector: 'app-root',
  imports: [Row],
  template: \`
    @for (t of todos(); track t.id) { <app-row [todo]="t" /> }
    <button type="button" (click)="add()">Add</button>
    <button type="button" (click)="report()">Report</button>
  \`,
})
export class App {
  // The list is one signal: it changes only when entries are added or removed
  protected readonly todos = signal<readonly Todo[]>(['Read', 'Write', 'Test'].map((t, i) => createTodo(i, t)));
  protected add(): void { this.todos.update((l) => [...l, createTodo(l.length, 'New')]); }
  protected report(): void { console.log('rows checked since last report:', rowChecks); rowChecks = 0; }
}`,
      output: `[○ Read] [○ Write] [○ Test] [Add] [Report]
→ click "Report"
console: rows checked since last report: 3
→ click "○ Write"
[○ Read] [✓ Write] [○ Test] [Add] [Report]
→ click "Report"
console: rows checked since last report: 1
→ click "Add"
[○ Read] [✓ Write] [○ Test] [○ New] [Add] [Report]
→ click "Report"
console: rows checked since last report: 1`,
      runnable: true,
      steps: [
        'Each entry has its own signals for what changes often. Ticking one concerns only its row.',
        'With one signal for the complete list of plain objects, the parent and the changed row would be checked. This is usually fast enough.',
        'Fine division costs: the data can no longer simply be stored as JSON, and copying is more complicated.',
        'Rule: values that always change together belong in one signal, and independent ones in separate signals.',
      ],
    },
  ],
  lineByLine: [
    { code: 'signal<string[]>([])', note: 'Without the type, `signal([])` would be `never[]`.' },
    { code: 'count.update((n) => n + 1)', note: 'Old value in, new value out.' },
    { code: '{ equal: (a, b) => a.id === b.id }', note: 'Own comparison. `true` means: no change.' },
    { code: 'count', note: 'Without brackets: the signal, for example to pass it on.' },
  ],
  realWorld: [
    'State of a component: open or closed, the chosen tab, entered text.',
    'State of a service: the logged-in user, the shopping cart.',
    'TC39 is discussing a standard for signals in JavaScript. The principle is also known from Solid, Vue (`ref`) and Preact.',
  ],
  mistakes: [
    { mistake: '`items().push(x)`.', fix: '`items.update((l) => [...l, x])`.' },
    { mistake: '`count.set(count() + 1)` within an effect.', fix: 'The effect depends on what it changes, and so runs endlessly. Use `update`, or think about the design.' },
    { mistake: 'Checking `if (this.open)`.', fix: 'A function is always true. Write `this.open()`. The linter and the compiler often warn.' },
    { mistake: 'An `equal` that ignores fields which are displayed.', fix: 'Compare everything that is used.' },
    { mistake: 'Everything in one large signal.', fix: 'Divide by what changes together.' },
  ],
  bestPractices: [
    'Declare signals as `readonly` fields: the container never changes.',
    'Types with `readonly` for arrays and objects.',
    'Use `update` if the new value depends on the old.',
    'Store only what cannot be derived.',
    'Set `equal` only for a measured reason.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you create and change a signal?', answer: '`const count = signal(0)` creates it. You read it with `count()`. `count.set(5)` replaces the value, and `count.update(n => n + 1)` calculates it from the old. Objects and arrays are not changed in place, but replaced by a new one with the change.' },
    { level: 'beginner', question: 'What is the difference between set() and update()?', answer: '`set` receives the finished new value. `update` receives a function that gets the old value and returns the new. If the new does not depend on the old, use `set`. Both compare with the old value and inform only if there is a difference. Technically `update` is a convenient form of `set`.' },
    { level: 'intermediate', question: 'How does a signal decide whether its value has changed?', answer: 'With the equality function, by default `Object.is`. For numbers and texts, the content counts, and for objects the identity. If it returns `true`, the old value is kept, and nobody is informed. With `equal`, you can supply your own, for example a comparison by id and version. Be careful: differences that it ignores never appear on the page.' },
    { level: 'intermediate', question: 'When is a new signal value visible in code, and when in the DOM?', answer: 'In code immediately: directly after `set`, reading returns the new value, also in dependent `computed`. The page is updated later: Angular schedules a run and collects all changes until then. So several `set` in succession lead to a single update. Whoever needs the updated element uses `afterNextRender`. Effects also run later, not directly at `set`.' },
    { level: 'advanced', question: 'How granular should signals be in a data model?', answer: 'Values that change together belong in one signal, so that no intermediate state can be seen. Independent ones are separate, so that dependents run less often. One signal per field of each list entry gives the finest updates but makes serialising, copying and comparing with the server more difficult. Usual is one signal with an immutable list, plus `computed` for parts, since a `computed` with an equal result stops the propagation. Finer division is worth it for frequently changed, large lists, such as prices in real time. Measure before.' },
    { level: 'scenario', question: 'A signal holds form settings, and a save request is sent every time the settings page is opened without changes. Why?', answer: 'Probably opening calls `set({...settings})` with a new object of the same content. For `Object.is` this is a change, and a dependent effect saves. Solutions in order: do not set if nothing has changed; save on an action of the user and not in an effect; or give the signal an `equal` that compares the fields. The second is the cleanest, since saving is a consequence of an action and not of a state. A test opens the page and checks that no request is sent.' },
    { level: 'production', question: 'How do you prevent accidental mutation of objects stored in signals across a team?', answer: 'With types: `signal<readonly Item[]>` and `readonly` fields, or a `DeepReadonly` type, so the compiler reports `push` and assignments. Stores give signals out only with `asReadonly()` and offer methods for changes. In development mode, objects can be frozen with `Object.freeze`, so that errors appear immediately. For deeply nested data, flatten the structure or use a library such as Immer. Reviews and an example in the guidelines explain why. Tests check that the old reference is unchanged.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Traffic light', task: 'Build a traffic light with one signal for the colour and a button for the next one.', expected: 'The next colour is calculated with `update`.' },
    { level: 'intermediate', title: 'Undo', task: 'Build a drawing list with undo, in which each state is a new array.', expected: 'Old states are unchanged, which a test proves.' },
    { level: 'advanced', title: 'Compare the division', task: 'Build a table with 1,000 prices, once with one signal and once with one per price, and measure updates.', expected: 'You name the limit from which the fine division is worth it.' },
  ],
  quiz: [
    { question: 'What does signal(1).set(1) trigger?', options: ['An update', 'Nothing', 'An error', 'Two updates'], answer: 1, explanation: 'The value is equal, so nobody is informed.' },
    { question: 'How do you add an entry to a signal with an array?', options: ['items().push(x)', 'items.update(l => [...l, x])', 'items.add(x)', 'items = [...items, x]'], answer: 1, explanation: 'Only a new array counts as a change.' },
    { question: 'When can you read the new value after set()?', options: ['After rendering', 'Immediately', 'In the next effect', 'After a timeout'], answer: 1, explanation: 'Only the display is updated later.' },
  ],
  diagrams: ['angular-signals'],
};
