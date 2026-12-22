import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'distinctuntilchanged',
  title: 'distinctUntilChanged',
  level: 'intermediate',
  minutes: 10,
  summary: 'Dropping equal neighbours: comparison by reference, your own comparison functions, and the difference from distinct.',

  definition: [
    '`distinctUntilChanged` passes on a value only if it differs from the previous one.',
  ],
  why: [
    'Equal values in a row cause unnecessary requests, calculations and updates.',
  ],
  internals: [
    'The comparison uses `===`. Two objects with the same content are different.',
    'You can state your own comparison: `distinctUntilChanged((a, b) => a.id === b.id)`. `true` means "equal, do not deliver".',
    'With a second argument, you select the part to be compared: `distinctUntilChanged(undefined, (u) => u.id)`.',
    'Only neighbours are compared. `1, 2, 1` is passed on completely.',
    '`distinct()` remembers all values ever seen. With long streams, the memory grows.',
    '`distinctUntilKeyChanged("id")` compares one property.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { distinct, distinctUntilChanged, distinctUntilKeyChanged, of } from 'rxjs';

of(1, 1, 2, 2, 1).pipe(distinctUntilChanged());                        // 1, 2, 1
of(1, 1, 2, 2, 1).pipe(distinct());                                    // 1, 2
of({ id: 1 }, { id: 1 }).pipe(distinctUntilKeyChanged('id'));          // one value
of({ id: 1 }, { id: 1 }).pipe(distinctUntilChanged((a, b) => a.id === b.id));`,
    },
  ],
  examples: [
    {
      title: 'Equal neighbours',
      level: 'beginner',
      language: 'typescript',
      filename: 'distinct.ts',
      code: `import { distinct, distinctUntilChanged, of, toArray } from 'rxjs';

const values$ = of('on', 'on', 'off', 'off', 'on');
values$.pipe(distinctUntilChanged(), toArray()).subscribe((all) => console.log('neighbours:', all.join(' ')));
values$.pipe(distinct(), toArray()).subscribe((all) => console.log('all:', all.join(' ')));`,
      output: `neighbours: on off on
all: on off`,
      runnable: true,
      steps: [
        'The last "on" is a change compared to "off" and is therefore passed on.',
        '`distinct` has already seen it and drops it.',
      ],
    },
    {
      title: 'Comparing objects',
      level: 'intermediate',
      language: 'typescript',
      filename: 'objects.ts',
      code: `import { BehaviorSubject, distinctUntilChanged, map } from 'rxjs';

interface State { readonly user: { readonly id: number; readonly name: string }; readonly clicks: number; }
const state = new BehaviorSubject<State>({ user: { id: 1, name: 'Asha' }, clicks: 0 });

state.pipe(map((s) => s.user), distinctUntilChanged()).subscribe((u) => console.log('by reference', u.name));
state.pipe(map((s) => ({ name: s.user.name })), distinctUntilChanged()).subscribe((u) => console.log('new object every time', u.name));
state.pipe(distinctUntilChanged((a, b) => a.user.id === b.user.id)).subscribe((s) => console.log('by id', s.user.id, s.user.name));

state.next({ ...state.value, clicks: 1 });                                  // user unchanged
state.next({ ...state.value, user: { id: 1, name: 'Asha Patil' } });        // same id, new name`,
      output: `by reference Asha
new object every time Asha
by id 1 Asha
new object every time Asha
by reference Asha Patil
new object every time Asha Patil`,
      runnable: true,
      steps: [
        'With the click, the user stays the same object. The first subscription is silent.',
        'The second creates a new object in `map` each time. The comparison therefore never takes effect.',
        'The third compares only the id and misses the new name. A comparison that is too coarse hides changes.',
        'The order is important: first select, then compare.',
      ],
    },
    {
      title: 'Changed objects and a deep comparison',
      level: 'advanced',
      language: 'typescript',
      filename: 'deep.ts',
      code: `import { Subject, distinctUntilChanged, map } from 'rxjs';

interface Filter { text: string; tags: string[]; }

// 1) Changing in place: the same reference, the change is invisible
const filter: Filter = { text: 'a', tags: [] };
const broken = new Subject<Filter>();
broken.pipe(distinctUntilChanged()).subscribe((f) => console.log('broken', f.text));
broken.next(filter);
filter.text = 'b';
broken.next(filter);

// 2) Comparing by content, specifically for this type
const sameFilter = (a: Filter, b: Filter): boolean =>
  a.text === b.text && a.tags.length === b.tags.length && a.tags.every((tag, i) => tag === b.tags[i]);

const filters = new Subject<Filter>();
filters.pipe(distinctUntilChanged(sameFilter)).subscribe((f) => console.log('request with', f.text, f.tags.join('+') || '-'));
filters.next({ text: 'lamp', tags: ['new'] });
filters.next({ text: 'lamp', tags: ['new'] });            // same content
filters.next({ text: 'lamp', tags: ['new', 'sale'] });

// 3) NaN is not equal to itself
const numbers = new Subject<number>();
numbers.pipe(distinctUntilChanged()).subscribe((n) => console.log('strict', n));
numbers.pipe(distinctUntilChanged(Object.is), map((n) => n)).subscribe((n) => console.log('Object.is', n));
numbers.next(NaN);
numbers.next(NaN);`,
      output: `broken a
request with lamp new
request with lamp new+sale
strict NaN
Object.is NaN
strict NaN`,
      runnable: true,
      steps: [
        'Whoever changes objects in place makes the comparison useless. New objects solve this.',
        'A comparison function for the type is faster and clearer than `JSON.stringify`, which depends on the order of the properties.',
        '`NaN === NaN` is `false`, so equal values are delivered twice. Signals use `Object.is` by default.',
      ],
    },
  ],
  lineByLine: [
    { code: 'distinctUntilChanged()', note: 'Compares with `===` to the previous value.' },
    { code: 'distinctUntilChanged((a, b) => ...)', note: '`true` means equal, so do not deliver.' },
    { code: 'distinctUntilKeyChanged(\'id\')', note: 'Compares one property.' },
    { code: 'distinct()', note: 'Compares with all earlier values.' },
  ],
  realWorld: [
    'Searches do not repeat the same term.',
    'Stores deliver only if the selected part has changed.',
    'Sensors report a state only when it changes.',
  ],
  mistakes: [
    { mistake: 'Creating a new object in `map` before it.', fix: 'The comparison never takes effect. Compare by content.' },
    { mistake: 'Comparison function with reversed meaning.', fix: '`true` means "equal".' },
    { mistake: 'Comparison only by id.', fix: 'Changed content is missed.' },
    { mistake: '`distinct()` on an endless stream.', fix: 'The memory grows. Use the second argument to empty it, or another operator.' },
  ],
  bestPractices: [
    'Compare simple values or unchanged references.',
    'Put it after `map` or `debounceTime`.',
    'Write comparison functions for each type.',
    'Do not change data in place.',
    'For state, use signals, which compare on their own.',
  ],
  interview: [
    { level: 'beginner', question: 'What does distinctUntilChanged do?', answer: 'It compares each value with the previously delivered one and passes it on only if it is different. So equal values directly after one another are removed.' },
    { level: 'beginner', question: 'What is the difference between distinct and distinctUntilChanged?', answer: '`distinct` remembers all values and delivers each only once in the entire stream. `distinctUntilChanged` compares only with the direct predecessor, so a value can appear again later. The second needs hardly any memory.' },
    { level: 'intermediate', question: 'Why does distinctUntilChanged seem to have no effect with objects?', answer: 'Because it compares with `===`, so by reference. If every value is a new object, for example from `map` or an HTTP answer, they all count as different. State a comparison function, or select a simple value such as the id.' },
    { level: 'intermediate', question: 'Conversely, why can an actual change be swallowed?', answer: 'If the object was changed in place, the reference is the same, and the comparison reports "equal". Also a comparison function that looks only at some properties misses changes to the others. Create new objects for changes, and compare everything that is relevant for the display.' },
    { level: 'advanced', question: 'How do signals deal with equal values, and what does this mean for a conversion from RxJS?', answer: '`signal` and `computed` compare with `Object.is` and do not inform dependants about equal values. So `distinctUntilChanged` is built in. An own `equal` function can be stated. In a conversion, this means: streams from a `BehaviorSubject` that deliver the same value again have an effect, signals do not. Anyone who uses repetitions as an event, such as "load again", must model this differently, for example with a counter or a method.' },
    { level: 'scenario', question: 'A list is reloaded with every click, although the filter has not changed. The chain contains distinctUntilChanged. What do you check?', answer: 'Probably the filter is created as a new object with each click. Look at the values with `tap` before and after the operator, and compare the references. Solutions: a comparison function for the content, or derive a stable text as the key, such as the sorted query parameters. Also check whether there are several subscriptions and whether the click triggers the loading in another way. If the user is to be able to reload deliberately, provide a separate "refresh" path that is not filtered.' },
    { level: 'production', question: 'After an optimisation with a comparison by id, users see outdated prices. How do you repair it and prevent a repetition?', answer: 'The comparison `a.id === b.id` hides changes to other fields. Roll back immediately, or compare the version or the change date that the server delivers, which changes with every modification. For this, a convention with the backend is needed. Write tests that change each displayed field and expect an update. In the review, comparison functions must be justified: what may be ignored, and what does it bring? Measure whether the optimisation was noticeable at all, since a superfluous update of a small component costs almost nothing.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Switch states', task: 'Reduce a sensor stream to real changes and count the dropped values.', expected: 'Six equal values in a row lead to one output.' },
    { level: 'intermediate', title: 'Filter comparison', task: 'Write a comparison function for a filter with text, categories and price range.', expected: 'Same contents trigger no request, and each individual change does.' },
    { level: 'advanced', title: 'Finding errors', task: 'Find the error in a chain in which `map` creates new objects before the comparison.', expected: 'You correct it in two different ways.' },
  ],
  quiz: [
    { question: 'What does of(1, 1, 2, 1).pipe(distinctUntilChanged()) deliver?', options: ['1, 2', '1, 2, 1', '1, 1, 2, 1', '2'], answer: 1, explanation: 'Only neighbours are compared.' },
    { question: 'What does true mean in the comparison function?', options: ['Deliver the value', 'The values are equal, do not deliver', 'An error', 'End the stream'], answer: 1, explanation: 'It answers the question whether both are the same.' },
    { question: 'Why is distinct() risky on an endless stream?', options: ['It is synchronous', 'It ends the stream', 'It remembers all values', 'It sorts'], answer: 2, explanation: 'The memory grows with each new value.' },
  ],
  diagrams: [],
};
