import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'es6-features',
  title: 'ES6 Features',
  level: 'intermediate',
  minutes: 35,
  summary: 'The big update of 2015 in overview, with a closer look at Set, Map, Symbol, iterators and generators, and what has been added every year since.',

  definition: [
    'ES6 is the version of JavaScript from 2015, officially called ECMAScript 2015. It brought more new features than any other version.',
    'Since then a new version appears each year in June, named by the year: ES2016, ES2017 and so on.',
  ],
  why: [
    'Nearly all modern JavaScript is based on these features: `let`, arrow functions, classes, modules, promises.',
    'If you know which version brought what, you can judge whether an older browser or Node.js version understands your code.',
  ],
  internals: [
    'The standard is written by the committee TC39. Proposals go through stages up to 4. Only stage 4 features are included in the next version.',
    'New syntax, such as `?.`, cannot be read by old engines at all. It must be translated by a tool. New functions, such as `Array.prototype.at`, can be added by a polyfill.',
    'A `Set` holds each value once, and a `Map` connects keys of any type with values. Both find entries in about constant time and keep the order of insertion.',
    'A `Symbol` is a unique value, mostly used as a property key that cannot collide with others. Well-known symbols such as `Symbol.iterator` define how an object behaves in the language.',
    'An object is iterable if it has a method `[Symbol.iterator]`. It returns an iterator, whose `next()` gives `{ value, done }`.',
    'A generator function (`function*`) creates such iterators. It pauses at each `yield`.',
  ],
  syntax: [
    {
      title: 'ES2015 at a glance',
      level: 'beginner',
      language: 'javascript',
      code: `let a = 1; const b = 2;                          // block scope
const add = (x, y = 1) => x + y;                 // arrow function, default value
const text = \`Sum: \${add(a, b)}\`;               // template literal
const [first, ...rest] = [1, 2, 3];              // destructuring, rest
const copy = [...rest, 4];                       // spread
const user = { a, ['key' + b]: 1, hi() {} };     // short forms, calculated keys
for (const n of copy) { }                        // for...of
class Animal { }                                 // classes
const p = Promise.resolve(1);                    // promises

const set = new Set([1, 1, 2]);                  // { 1, 2 }
const map = new Map([['a', 1]]);                 // any type of key
const id = Symbol('id');                         // unique key

function* ids() { let i = 1; while (true) yield i++; }   // generator`,
    },
  ],
  examples: [
    {
      title: 'Set and Map',
      level: 'beginner',
      language: 'javascript',
      filename: 'set-map.js',
      code: `const tags = new Set(['css', 'html', 'css']);
tags.add('js').add('html');
console.log(tags.size, [...tags], tags.has('js'));

const seats = new Map([['CSS', 20], ['Java', 5]]);
seats.set('Java', seats.get('Java') - 1);
for (const [course, free] of seats) {
  console.log(course, free);
}
console.log(seats.get('Python'), seats.size);

const asha = { name: 'Asha' };
const grades = new Map([[asha, 'A']]);
console.log(grades.get(asha), grades.get({ name: 'Asha' }));

const a = new Set([1, 2, 3]), b = new Set([2, 3, 4]);
console.log([...a.intersection(b)], [...a.union(b)], [...a.difference(b)]);`,
      output: `3 [ 'css', 'html', 'js' ] true
CSS 20
Java 4
undefined 2
A undefined
[ 2, 3 ] [ 1, 2, 3, 4 ] [ 1 ]`,
      runnable: true,
      steps: [
        'A `Set` ignores values that it already has.',
        'A `Map` is read with `get` and written with `set`. `for...of` gives pairs.',
        'Objects can be keys. They are compared by identity, so an equal object is not found.',
        'The set operations in the last line were added in ES2025.',
      ],
    },
    {
      title: 'Iterators and generators',
      level: 'intermediate',
      language: 'javascript',
      filename: 'generators.js',
      code: `const iterator = ['a', 'b'][Symbol.iterator]();
console.log(iterator.next(), iterator.next(), iterator.next());

function* range(start, end, step = 1) {
  for (let i = start; i < end; i += step) yield i;
}
console.log([...range(0, 10, 3)]);

function* fibonacci() {
  let [a, b] = [0, 1];
  while (true) {
    yield a;
    [a, b] = [b, a + b];
  }
}
const firstBig = fibonacci().find((n) => n > 100);
console.log(firstBig, fibonacci().take(8).toArray().join(' '));

const tree = { value: 1, children: [{ value: 2, children: [{ value: 3 }] }, { value: 4 }] };
function* walk(node) {
  yield node.value;
  for (const child of node.children ?? []) yield* walk(child);
}
console.log([...walk(tree)]);`,
      output: `{ value: 'a', done: false } { value: 'b', done: false } { value: undefined, done: true }
[ 0, 3, 6, 9 ]
144 0 1 1 2 3 5 8 13
[ 1, 2, 3, 4 ]`,
      runnable: true,
      steps: [
        '`for...of` and spread use this `next()` in the background.',
        'A generator calculates the next value only when asked for it.',
        'So even an endless series is possible. `find` and `take` simply stop asking. These iterator helpers belong to ES2025.',
        '`yield*` passes on all values of another generator. A tree becomes a simple list.',
      ],
    },
    {
      title: 'Symbols, and a tour through the later years',
      level: 'advanced',
      language: 'javascript',
      filename: 'later.js',
      code: `const internal = Symbol('internal');
class Temperature {
  constructor(value) { this.value = value; this[internal] = true; }
  get [Symbol.toStringTag]() { return 'Temperature'; }
  static [Symbol.hasInstance](x) { return typeof x?.value === 'number'; }
}
const t = new Temperature(21);
console.log(String(t), Object.keys(t), { value: 5 } instanceof Temperature);

const results = {
  es2016: [2 ** 10, [1, NaN].includes(NaN)],
  es2017: ['7'.padStart(3, '0'), Object.entries({ a: 1 })],
  es2019: [[1, [2]].flat(), Object.fromEntries([['a', 1]])],
  es2020: [null ?? 'x', 2n ** 64n],
  es2021: ['a-b-c'.replaceAll('-', '+'), 1_000],
  es2022: [[1, 2].at(-1), Object.hasOwn({ a: 1 }, 'a')],
  es2023: [[3, 1].toSorted(), [1, 2, 3].findLast((n) => n < 3)],
  es2024: [Object.keys(Object.groupBy([1, 2], (n) => 'k' + n))],
  es2025: [new Set([1]).isSubsetOf(new Set([1, 2]))],
};
for (const [year, values] of Object.entries(results)) console.log(year, ...values);

const supports = (code) => {
  try { new Function(code); return true; } catch { return false; }
};
console.log(supports('a?.b'), supports('class A { #x; }'), supports('a ?!. b'));`,
      output: `[object Temperature] [ 'value' ] true
es2016 1024 true
es2017 007 [ [ 'a', 1 ] ]
es2019 [ 1, 2 ] { a: 1 }
es2020 x 18446744073709551616n
es2021 a+b+c 1000
es2022 2 true
es2023 [ 1, 3 ] 2
es2024 [ 'k1', 'k2' ]
es2025 true
true true false`,
      runnable: true,
      steps: [
        'A symbol as a key does not appear in `Object.keys`, and it cannot collide with other names. It is not secret, though.',
        '`Symbol.toStringTag` and `Symbol.hasInstance` change how the object behaves with built-in functions.',
        'The list shows one or two useful additions per year.',
        '`new Function` can test whether the engine understands a syntax. In practice, build tools and the site caniuse.com do this work.',
      ],
    },
  ],
  lineByLine: [
    { code: 'new Set(list)', note: 'Each value once. The order is kept.' },
    { code: 'grades.get(asha)', note: 'Objects as keys are compared by identity.' },
    { code: 'function* range(…) { yield i; }', note: 'The asterisk makes the function a generator.' },
    { code: '[Symbol.iterator]', note: 'Makes an object usable in `for...of`.' },
  ],
  realWorld: [
    'Build tools translate new syntax according to a list of target browsers (Browserslist). Angular does this automatically.',
    'Redux-Saga uses generators for control flow, and Node.js streams are asynchronous iterables: `for await (const chunk of stream)`.',
    '`Map` and `Set` are the standard tools for fast look-up.',
  ],
  mistakes: [
    { mistake: 'Saving a `Map` or `Set` directly as JSON.', fix: 'The result is `{}`. Convert it: `[...map]`.' },
    { mistake: 'Reading a Map with `map.key` or `map["key"]`.', fix: 'Use `map.get("key")`.' },
    { mistake: 'Going through a generator twice.', fix: 'It is used up after one pass. Call the function again.' },
    { mistake: 'Using new functions without checking the target browsers.', fix: 'Translation alone does not add functions. Add a polyfill if necessary.' },
    { mistake: 'Spreading an endless generator.', fix: 'Limit it with `take` or `break`.' },
  ],
  bestPractices: [
    'Use the modern forms consistently.',
    'Set the target browsers explicitly in the project.',
    'Use `Set` for membership and `Map` for assignments.',
    'Use generators for series that are calculated step by step.',
    'Read once a year what is new, but use only what helps.',
  ],
  interview: [
    { level: 'beginner', question: 'Which important features did ES6 bring?', answer: '`let` and `const`, arrow functions, template literals, destructuring, default parameters, rest and spread, classes, modules, promises, `for...of`, and the types `Map`, `Set` and `Symbol`, as well as generators.' },
    { level: 'beginner', question: 'What is the difference between a Set and an array?', answer: 'A `Set` contains each value only once and has no indexes. `has` is fast even with many values, while `includes` on an array goes through the list. An array keeps duplicates and gives access by position. `[...new Set(list)]` removes duplicates.' },
    { level: 'intermediate', question: 'What are iterables and iterators?', answer: 'An iterable has a method `[Symbol.iterator]()` that returns an iterator. The iterator has a method `next()`, which returns `{ value, done }`. Arrays, strings, Maps and Sets are iterable, so `for...of`, spread and destructuring work with them. You can make your own objects iterable in the same way.' },
    { level: 'intermediate', question: 'What is a generator function?', answer: 'A function with `function*` that can pause at `yield` and continue later with all its variables. A call returns a generator object, which is an iterator. Uses are endless series, walking through trees and processing large data step by step, because values are created only on demand.' },
    { level: 'advanced', question: 'What is the difference between transpiling and a polyfill?', answer: 'Transpiling rewrites new syntax into old syntax, such as classes into functions. A polyfill adds a missing function at run time, such as `Array.prototype.at`. Syntax cannot be added by a polyfill, because the file could not even be parsed. Some features, such as `Proxy`, can be replaced completely by neither.' },
    { level: 'scenario', question: 'After an update, a page stays white in an older company browser: "Unexpected token \'?\'". What do you do?', answer: 'The browser does not know the syntax `?.` or `??`. Find out which browsers must be supported, and set the target in the Browserslist or TypeScript configuration. Check whether a package in `node_modules` contains the new syntax, because these are often not translated. Test with the oldest supported version, and display a clear message for unsupported browsers.' },
    { level: 'production', question: 'How do you decide which JavaScript features you may use in a large project?', answer: 'Determine the target browsers from real visitor data and contracts, for example with "Baseline widely available". Set them in one configuration that the compiler, CSS tools and linter use. `eslint-plugin-compat` reports functions that are missing. Load polyfills only where necessary, since they enlarge the bundle for everyone. On the server, the Node.js version decides, so pin it in `engines`, CI and the container.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Modernise', task: 'Rewrite a 50-line script from 2012 with ES6 features.', expected: 'The output is the same, and `var` and `+` for joining text have disappeared.' },
    { level: 'intermediate', title: 'Pages as a generator', task: 'Write a generator that divides a list into pages of n items.', expected: 'The last page may be shorter, and an empty list gives no page.' },
    { level: 'advanced', title: 'MultiMap', task: 'Write a class `MultiMap` with several values per key, iterable and with `toJSON`.', expected: 'It works in `for...of`, with spread and with `JSON.stringify`.' },
  ],
  quiz: [
    { question: 'What is the official name of ES6?', options: ['ECMAScript 6.0', 'ECMAScript 2015', 'JavaScript 2', 'ES Modules'], answer: 1, explanation: 'Since 2015 the versions are named by year.' },
    { question: 'What does new Set([1, 1, 2]).size return?', options: ['3', '2', '1', 'undefined'], answer: 1, explanation: 'Duplicate values are stored once.' },
    { question: 'What does a generator do at yield?', options: ['It ends', 'It gives out a value and pauses', 'It starts again', 'It throws an error'], answer: 1, explanation: 'It continues with the next call of next().' },
  ],
  diagrams: [],
};
