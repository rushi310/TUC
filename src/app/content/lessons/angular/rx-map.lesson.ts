import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'rx-map',
  title: 'map',
  level: 'intermediate',
  minutes: 10,
  summary: 'Transforming every value of a stream with a function, and the difference between map on a stream and map on an array.',

  definition: [
    '`map` applies a function to each value and passes on the result. The number and the moment of the values stay the same.',
  ],
  why: [
    'Sources rarely deliver exactly what the display needs. `map` converts: event to text, DTO to model, object to one field.',
  ],
  internals: [
    '`map((x) => ...)` of RxJS works on the stream. The array method `map` works on a list. With an HTTP answer containing a list, both occur: `map((list) => list.map(...))`.',
    'The function also receives the index of the value as the second argument.',
    'If the function throws an error, it goes to `error` and the stream ends.',
    'If the function returns an Observable, you get a stream of streams. For this, use `switchMap` and similar operators.',
    '`pluck("name")` and `mapTo(x)` are deprecated. Use `map((x) => x.name)` and `map(() => x)`.',
  ],
  syntax: [
    {
      title: 'Forms',
      level: 'beginner',
      language: 'typescript',
      code: `import { map, of } from 'rxjs';

of(1, 2, 3).pipe(map((n) => n * 2));                       // 2, 4, 6
of({ name: 'Asha' }).pipe(map((user) => user.name));       // 'Asha'
of('a', 'b').pipe(map((letter, index) => index + letter)); // '0a', '1b'
of([1, 2, 3]).pipe(map((list) => list.map((n) => n * 2))); // [2, 4, 6], one value`,
    },
  ],
  examples: [
    {
      title: 'Transforming values',
      level: 'beginner',
      language: 'typescript',
      filename: 'map.ts',
      code: `import { map, of } from 'rxjs';

of(10, 20, 30).pipe(map((celsius) => (celsius * 9) / 5 + 32)).subscribe((f) => console.log(f + ' °F'));

of('a', 'b').pipe(map((letter, index) => \`\${index + 1}. \${letter}\`)).subscribe((text) => console.log(text));`,
      output: `50 °F
68 °F
86 °F
1. a
2. b`,
      runnable: true,
      steps: [
        'Each value becomes exactly one new value.',
        'The second argument counts from 0, separately for each subscription.',
      ],
    },
    {
      title: 'Converting an answer',
      level: 'intermediate',
      language: 'typescript',
      filename: 'answer.ts',
      code: `import { Observable, delay, map, of } from 'rxjs';

interface UserDto { readonly first_name: string; readonly last_name: string; readonly born: string | null; }
interface User { readonly name: string; readonly year: number | null; }

const toUser = (dto: UserDto): User => ({
  name: \`\${dto.first_name} \${dto.last_name}\`.trim(),
  year: dto.born ? Number(dto.born.slice(0, 4)) : null,
});

const answer$: Observable<{ items: readonly UserDto[]; total: number }> = of({
  items: [{ first_name: 'Asha', last_name: 'Patil', born: '1998-04-02' }, { first_name: 'Ben', last_name: '', born: null }],
  total: 2,
}).pipe(delay(10));

answer$.pipe(
  map((answer) => answer.items.map(toUser)),          // outside: the stream, inside: the list
).subscribe((users) => {
  for (const user of users) console.log(user.name, user.year ?? 'unknown');
});`,
      output: `Asha Patil 1998
Ben unknown`,
      runnable: true,
      steps: [
        'The outer `map` runs once for the one answer. The inner one runs for each user.',
        '`toUser` is an ordinary function. It can be tested without RxJS.',
        '`pipe(map(...))` in the service means that components never see the names of the server.',
      ],
    },
    {
      title: 'Errors, and Observables as a result',
      level: 'advanced',
      language: 'typescript',
      filename: 'pitfalls.ts',
      code: `import { Observable, catchError, isObservable, map, of, switchMap } from 'rxjs';

const read = (text: string): number => {
  const n = Number(text);
  if (Number.isNaN(n)) throw new TypeError(\`"\${text}" is not a number\`);
  return n;
};

of('1', 'x', '3').pipe(map(read)).subscribe({ next: (n) => console.log(n), error: (e: Error) => console.log('ended:', e.message) });

// Errors as values: the stream continues
type Result = { ok: true; value: number } | { ok: false; reason: string };
const tryRead = (text: string): Result => {
  try { return { ok: true, value: read(text) }; } catch (e) { return { ok: false, reason: (e as Error).message }; }
};
of('1', 'x', '3').pipe(map(tryRead)).subscribe((r) => console.log(r.ok ? r.value : 'skipped ' + r.reason));

// The function returns an Observable: map does not subscribe to it
const load = (id: number): Observable<string> => of('user ' + id);
of(7).pipe(map(load)).subscribe((v) => console.log('map delivers an Observable:', isObservable(v)));
of(7).pipe(switchMap(load), catchError(() => of('replacement'))).subscribe((v) => console.log('switchMap delivers:', v));`,
      output: `1
ended: "x" is not a number
1
skipped "x" is not a number
3
map delivers an Observable: true
switchMap delivers: user 7`,
      runnable: true,
      steps: [
        'An exception in `map` ends the stream. "3" is no longer processed.',
        'If single faulty values may occur, return the error as a value.',
        'With `map(load)`, no request would be sent, since nobody subscribes to the inner Observable. `switchMap` does.',
        'The display "[object Object]" in a template is a typical sign of this mistake.',
      ],
    },
  ],
  lineByLine: [
    { code: 'map((n) => n * 2)', note: 'One new value for each value.' },
    { code: 'map((list) => list.map(toUser))', note: 'Outside the stream, inside the array.' },
    { code: 'map((x, index) => ...)', note: 'The index counts per subscription.' },
    { code: 'switchMap(load)', note: 'Instead of `map` if the function returns an Observable.' },
  ],
  realWorld: [
    'Services convert answers of the server.',
    'Events are converted into values: `map((e) => e.key)`.',
    'Route parameters become numbers.',
  ],
  mistakes: [
    { mistake: '`map` with a function that returns an Observable.', fix: 'Use `switchMap`, `concatMap`, `mergeMap` or `exhaustMap`.' },
    { mistake: 'Changing the object instead of creating a new one.', fix: 'Return `{ ...x, done: true }`.' },
    { mistake: 'Forgetting the `return` with curly brackets.', fix: 'The result is `undefined`.' },
    { mistake: 'Side effects such as saving in `map`.', fix: 'Use `tap` or the subscription.' },
  ],
  bestPractices: [
    'Use small named functions.',
    'Keep the function pure.',
    'Combine several `map` in a row if it stays readable.',
    'State the result type for complicated conversions.',
    'Handle expected errors as values.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the operator map do?', answer: 'It calls a function for each value and passes on its result. The stream has the same number of values at the same moments, but with different content, for example only the name of a user.' },
    { level: 'beginner', question: 'What is the difference between map from RxJS and map of an array?', answer: 'The array method immediately creates a new list from a list. The operator transforms each value of a stream when it arrives. If a stream delivers a list as one value, both are combined: `map((list) => list.map(convert))`.' },
    { level: 'intermediate', question: 'What happens if the function in map throws an error?', answer: 'The error goes to the `error` callback or to the next `catchError`, and the stream ends. Later values are not processed. If individual values may be faulty, catch the error in the function and return a result object.' },
    { level: 'intermediate', question: 'Why do you use map(() => "x") and map((o) => o.name) today instead of mapTo and pluck?', answer: '`mapTo` and `pluck` are deprecated and will be removed in a future version. `pluck` with texts had weak types and concealed typing errors. `map` does the same with complete checking by TypeScript.' },
    { level: 'advanced', question: 'When does a function in map belong in the template or in computed instead?', answer: 'If it derives state from state, `computed` is clearer in Angular: no subscription, cached, and consistent with several sources. If the stream exists anyway, for example an HTTP answer, the conversion belongs in the service with `map`, so that everyone receives the model. Pure display, such as date formats, belongs in pipes. What matters is one place: the same conversion in several components is an error in the structure.' },
    { level: 'scenario', question: 'A template shows "[object Object]" instead of the customer name. The stream contains map((id) => this.http.get(...)). Explain it.', answer: '`map` passes on the return value, here an Observable, and nobody subscribes to it. Therefore no request is sent, and the template displays the object. Replace `map` by `switchMap`, which subscribes to the inner one, passes on its value and cancels an older request. Then select the name with `map((customer) => customer.name)`. TypeScript would have shown the type `Observable<Observable<Customer>>`, so state types of intermediate results and avoid `any`.' },
    { level: 'production', question: 'After a change in the backend, a list is completely empty for some customers, and the console shows a TypeError from a conversion. How do you make it robust?', answer: 'A single faulty record makes the conversion throw, and the entire stream ends. Convert each record individually with error handling, show the valid ones, and report the faulty ones with their id to the monitoring. Show the user a hint that entries are missing, since a silently shortened list can be dangerous, for example with invoices. Check the structure at run time with a schema. Agree with the backend on which fields can be `null`, and add this case to the contract tests.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Temperatures', task: 'Convert a stream of Celsius values into texts in Fahrenheit.', expected: 'The conversion is a tested function of its own.' },
    { level: 'intermediate', title: 'Converting a list', task: 'Convert an HTTP answer with products into your own model, sorted by name.', expected: 'The template contains no names of the server.' },
    { level: 'advanced', title: 'Robust conversion', task: 'Convert a list in which faulty records are skipped and reported.', expected: 'One faulty record does not affect the others.' },
  ],
  quiz: [
    { question: 'What does of(1, 2).pipe(map((n) => n * 10)) deliver?', options: ['30', '10 and 20', '[10, 20]', '1 and 2'], answer: 1, explanation: 'Each value is transformed individually.' },
    { question: 'What do you use if the function returns an Observable?', options: ['map', 'tap', 'filter', 'switchMap or a similar operator'], answer: 3, explanation: '`map` would not subscribe to it.' },
    { question: 'What happens on an exception in map?', options: ['The stream ends with an error', 'The value is skipped', 'Nothing', 'The function is repeated'], answer: 0, explanation: 'Only `catchError` or your own handling helps.' },
  ],
  diagrams: [],
};
