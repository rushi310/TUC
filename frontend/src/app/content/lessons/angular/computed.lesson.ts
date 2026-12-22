import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'computed',
  title: 'computed()',
  level: 'intermediate',
  minutes: 25,
  summary: 'Derived values that are always right: calculated only when needed, remembered until something changes, with dependencies that Angular finds out by itself.',

  definition: [
    '`computed(() => …)` creates a read-only signal whose value is calculated from other signals.',
    'It remembers the result and calculates anew only if one of the signals read has changed and somebody asks.',
  ],
  why: [
    'A stored total must be renewed at every change of the list. This is easily forgotten. A derived total cannot be wrong.',
    'Because the result is remembered, expensive calculations may also be read several times.',
  ],
  internals: [
    'Lazy: the function runs only when the value is read for the first time.',
    'Remembered: further reading returns the stored value as long as nothing has changed.',
    'Dependencies are determined at each run. What is not read, for example because of an `if`, does not count.',
    'If a signal changes, dependent ones are only marked as possibly out of date. Calculation takes place when reading.',
    'If the new result is equal to the old (`Object.is` or an own `equal`), dependents further on do not run.',
    'The function must be pure: no changes to signals, no requests, no DOM. Writing to a signal in it throws an error.',
    'Only what is read synchronously counts. After an `await`, nothing is recorded any more.',
  ],
  syntax: [
    {
      title: 'Deriving values',
      level: 'beginner',
      language: 'typescript',
      code: `import { computed, signal } from '@angular/core';

const items = signal([{ name: 'Pen', price: 20 }, { name: 'Book', price: 300 }]);
const search = signal('');

const total = computed(() => items().reduce((sum, i) => sum + i.price, 0));
const visible = computed(() => items().filter((i) => i.name.toLowerCase().includes(search().toLowerCase())));
const summary = computed(() => {                              // several steps, derived from derived values
  const n = visible().length;
  return n === items().length ? 'all' : n + ' of ' + items().length;
});
const ids = computed(() => items().map((i) => i.name), {      // own comparison
  equal: (a, b) => a.length === b.length && a.every((x, i) => x === b[i]),
});`,
    },
  ],
  examples: [
    {
      title: 'Filter and total without synchronising',
      level: 'beginner',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: \`
    <label for="s">Search</label> <input id="s" #box (input)="search.set(box.value)" />
    @for (c of visible(); track c.title) { <p>{{ c.title }} {{ c.hours }} h</p> }
    <p>{{ visible().length }} courses, {{ hours() }} hours</p>
  \`,
})
export class App {
  private readonly courses = signal([
    { title: 'CSS', hours: 10 }, { title: 'Java', hours: 40 }, { title: 'JavaScript', hours: 30 },
  ]);
  protected readonly search = signal('');
  protected readonly visible = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.courses().filter((c) => c.title.toLowerCase().includes(term));
  });
  protected readonly hours = computed(() => this.visible().reduce((sum, c) => sum + c.hours, 0));
}`,
      output: `Search []
CSS 10 h
Java 40 h
JavaScript 30 h
3 courses, 80 hours
→ type "java" into "Search"
Search [java]
2 courses, 70 hours`,
      runnable: true,
      steps: [
        'Only the courses and the search text are stored. Everything else is derived.',
        '`hours` is based on `visible`, which is also a `computed`.',
        'When typing, you only set `search`. No line of code has to think of the total.',
      ],
    },
    {
      title: 'Lazy, remembered, dynamic',
      level: 'intermediate',
      language: 'typescript',
      filename: 'main.ts',
      code: `import { computed, signal } from '@angular/core';

const a = signal(1);
const b = signal(10);
const useB = signal(false);

const result = computed(() => {
  console.log('  calculating');
  return useB() ? a() + b() : a();
});
console.log('created');
console.log(result(), result());              // calculated once

b.set(20);                                    // b was not read
console.log('after b:', result());
a.set(2);
a.set(3);                                     // twice changed, calculated only when reading
console.log('after a:', result());
useB.set(true);
console.log('with b:', result());
b.set(30);                                    // now b counts
console.log('after b:', result());

// An equal result stops the propagation
const price = signal(101);
const expensive = computed(() => { console.log('  compare'); return price() > 100; });
const badge = computed(() => { console.log('  badge'); return expensive() ? 'premium' : 'basic'; });
console.log(badge());
price.set(150);
console.log(badge());`,
      output: `created
  calculating
1 1
after b: 1
  calculating
after a: 3
  calculating
with b: 23
  calculating
after b: 33
  badge
  compare
premium
  compare
premium`,
      runnable: true,
      steps: [
        'When creating, nothing is calculated.',
        'As long as `useB` is false, `b` is not a dependency.',
        'Two changes in a row cause a single calculation.',
        'In the last part, `expensive` remains `true`. So `badge` need not run again, although the price has changed.',
      ],
    },
    {
      title: 'Errors, parameters and expensive steps',
      level: 'advanced',
      language: 'typescript',
      filename: 'main.ts',
      code: `import { Signal, computed, signal } from '@angular/core';

// 1. Errors are remembered and thrown when reading
const json = signal('{"n": 1}');
const parsed = computed(() => JSON.parse(json()) as { n: number });
const safe = computed(() => {
  try { return { ok: true as const, value: parsed() }; } catch { return { ok: false as const }; }
});
console.log(safe());
json.set('{broken');
console.log(safe());
json.set('{"n": 2}');
console.log(safe());

// 2. Writing is forbidden
const n = signal(1);
const impure = computed(() => { n.set(5); return n(); });
try { impure(); } catch { console.log('writing in a computed is forbidden, n is still', n()); }

// 3. A computed with a parameter: one per key, created when needed
function memoByKey<K, V>(calculate: (key: K) => V): (key: K) => V {
  const cache = new Map<K, Signal<V>>();
  return (key) => {
    let entry = cache.get(key);
    if (!entry) cache.set(key, (entry = computed(() => calculate(key))));
    return entry();
  };
}
const marks = signal([{ name: 'Asha', points: 9 }, { name: 'Ravi', points: 7 }, { name: 'Asha', points: 8 }]);
let runs = 0;
const averageOf = memoByKey((name: string) => {
  runs++;
  const own = marks().filter((m) => m.name === name);
  return own.reduce((s, m) => s + m.points, 0) / own.length;
});
console.log(averageOf('Asha'), averageOf('Ravi'), averageOf('Asha'), 'runs:', runs);

// 4. Better for many keys: calculate a table once
const averages = computed(() => {
  const groups = Map.groupBy(marks(), (m) => m.name);
  return new Map([...groups].map(([name, list]) => [name, list.reduce((s, m) => s + m.points, 0) / list.length]));
});
console.log(averages().get('Asha'), averages().get('Ravi'));`,
      output: `{ ok: true, value: { n: 1 } }
{ ok: false }
{ ok: true, value: { n: 2 } }
writing in a computed is forbidden, n is still 1
8.5 7 8.5 runs: 2
8.5 7`,
      runnable: true,
      steps: [
        'An error in a `computed` occurs at the place of reading, for example in the template. `safe` turns it into a normal value.',
        'After correcting the text, everything recovers by itself.',
        'Writing in a `computed` throws an error. In a running application, its number is NG0600.',
        'A `computed` has no parameters. For some keys you can create one for each. Note that the `Map` grows and is never emptied.',
        'A table (`Map`) from one `computed` is usually simpler and needs only one run through the data.',
      ],
    },
  ],
  lineByLine: [
    { code: 'computed(() => items().length)', note: 'Reading `items()` makes it a dependency.' },
    { code: 'useB() ? a() + b() : a()', note: 'Dependencies may change from run to run.' },
    { code: '{ equal: … }', note: 'Determines when a result counts as unchanged.' },
    { code: 'averages().get(name)', note: 'A table instead of a calculation per row.' },
  ],
  realWorld: [
    'Totals, filters, sorting, validation states, and whether a button is active.',
    'In stores, `computed` corresponds to the selectors of NgRx.',
    'Spreadsheets work on the same principle: a formula is recalculated when a cell it uses changes.',
  ],
  mistakes: [
    { mistake: 'An effect that writes a derived value into a signal.', fix: 'Use `computed`.' },
    { mistake: '`sort()` directly on the array of a signal.', fix: 'This changes the original. Use `toSorted()`.' },
    { mistake: '`async` functions in `computed`.', fix: 'The result would be a promise. Use `resource`.' },
    { mistake: '`Date.now()` or `Math.random()` in `computed`.', fix: 'They are not signals. The value then becomes outdated unnoticed. Put the time into a signal.' },
    { mistake: 'Reading a signal only after an early `return`, and being surprised by missing updates.', fix: 'This is correct behaviour: what did not count for the result is not a dependency.' },
  ],
  bestPractices: [
    'Store as little as possible, and derive the rest.',
    'Several small `computed` with names instead of one large one.',
    'Read signals at the beginning of the function. This makes dependencies visible.',
    'Keep functions pure.',
    'Set `equal` for arrays and objects only if dependents are expensive.',
  ],
  interview: [
    { level: 'beginner', question: 'What is computed() used for?', answer: 'For values that result from other signals, such as a total or a filtered list. You give a function that reads signals, and receive a read-only signal. If a dependency changes, the value is recalculated automatically when it is next read. So it can never contradict its source.' },
    { level: 'beginner', question: 'Is a computed signal recalculated every time it is read?', answer: 'No. It remembers the result and calculates anew only if a signal it has read has changed since. The calculation takes place when reading, and not already at the change. If nobody reads it, it never runs. So it is cheaper than a method in the template, which runs at each check.' },
    { level: 'intermediate', question: 'How does computed() know its dependencies, and can they change?', answer: 'While the function runs, every signal read registers itself. A list of dependencies as in React hooks is not necessary. At each run, the list is determined anew, so branches that were not executed do not count. Only synchronous reading is recorded. With `untracked`, a signal can be read without becoming a dependency.' },
    { level: 'intermediate', question: 'What happens if you write to a signal inside computed()?', answer: 'Angular throws the error NG0600. A calculation must be free of side effects, since it is uncertain when and how often it runs. Writing would lead to contradictory values or endless loops. If a value should be derived but can also be changed, use `linkedSignal`. Consequences outside, such as saving, belong in an effect or, better, in the event handler.' },
    { level: 'advanced', question: 'Explain why signals are glitch-free in a diamond dependency.', answer: 'If `c` depends on `a` and `b`, which both depend on `s`, then a simple notification system would calculate `c` twice and for a moment with a new `a` and an old `b`. Signals separate informing from calculating. A change of `s` only marks `a`, `b` and `c` as possibly outdated. When `c` is read, it first asks its sources to update, compares their versions, and runs at most once with consistent values. If neither result has changed, `c` is not calculated at all. This is called push-pull.' },
    { level: 'scenario', question: 'A dashboard filters and sorts 50,000 rows on each keystroke and becomes slow. How can computed() help, and what else?', answer: 'Divide it into steps: one `computed` sorts (depends on data and order) and a second filters (depends on that and the search text). When typing, sorting no longer runs. Prepare texts in lower case once. Delay the search text with `debounced` or `debounceTime`. Display only the visible rows through pagination or virtual scrolling, as creating the DOM is usually the main cost. If that is not enough, calculate in a web worker or on the server. Measure each step in the Performance panel.' },
    { level: 'production', question: 'When can computed() cause memory or performance problems?', answer: 'If each result creates a large new object or array, dependents always run, because the identity is new. Then `equal` or a finer division helps. Caches per key grow without limit and need to be emptied or tied to a component. A `computed` in a global service holds its last result, possibly a large list, for as long as the service lives. Functions that depend on a frequently changing signal, such as the mouse position, run often, so first round to what matters. Chains of hundreds of tiny `computed` are in contrast usually harmless.' },
  ],
  assignments: [
    { level: 'beginner', title: 'BMI', task: 'Calculate the body mass index and its category from weight and height.', expected: 'Only weight and height are stored.' },
    { level: 'intermediate', title: 'Count runs', task: 'Predict for five changes which of four linked `computed` run, and check with counters.', expected: 'You explain each deviation.' },
    { level: 'advanced', title: 'Table', task: 'Build sorting, filtering and pagination for 20,000 rows as a chain of `computed`.', expected: 'Changing the page neither sorts nor filters, proved by counters.' },
  ],
  quiz: [
    { question: 'When does the function of a computed run for the first time?', options: ['When creating', 'When first read', 'After rendering', 'Immediately after each set'], answer: 1, explanation: 'It is lazy: nobody asks, nothing runs.' },
    { question: 'What replaces an effect that writes a total into a signal?', options: ['A method', 'computed()', 'A timer', 'linkedSignal'], answer: 1, explanation: 'The total is derived and cannot be forgotten.' },
    { question: 'Which array method is safe in a computed?', options: ['sort()', 'reverse()', 'toSorted()', 'push()'], answer: 2, explanation: 'It returns a new array. The others change the source.' },
  ],
  diagrams: ['angular-signals'],
};
