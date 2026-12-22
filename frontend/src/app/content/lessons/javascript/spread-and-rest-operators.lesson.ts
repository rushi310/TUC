import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'spread-and-rest-operators',
  title: 'Spread and Rest Operators',
  level: 'beginner',
  minutes: 25,
  summary: 'Three dots with two meanings: unpacking arrays and objects, and collecting remaining values, with the rules for copying and merging.',

  definition: [
    'Spread unpacks a list or object into single parts: `[...a, 4]`. Rest does the opposite and collects single parts: `function f(...args)`.',
    'Both use three dots. The place decides: where values are created or passed, it is spread. Where names are declared, it is rest.',
  ],
  why: [
    'Copies and merged objects are needed constantly, because shared data should not be changed.',
    'Rest parameters make functions with any number of arguments simple and clear.',
  ],
  internals: [
    'In arrays and calls, spread uses iteration, so it works with arrays, strings, Sets, Maps and generators. `null` causes an error there.',
    'In object literals, spread copies own enumerable properties. `null` and `undefined` are ignored without an error.',
    'Order matters in objects. Later properties overwrite earlier ones with the same name.',
    'The copy is shallow. Nested objects and arrays are still shared.',
    'Getters are executed, and only their result is copied. The prototype is lost, so a spread copy of a class instance is a plain object.',
    'A rest element must come last, and there can be only one. In a function it does not count for `length`.',
  ],
  syntax: [
    {
      title: 'Spread and rest',
      level: 'beginner',
      language: 'javascript',
      code: `// Spread: unpack
const a = [1, 2];
const b = [...a, 3];                    // [1, 2, 3]
Math.max(...b);                         // like Math.max(1, 2, 3)
const letters = [...'abc'];             // ['a', 'b', 'c']
const unique = [...new Set([1, 1, 2])]; // [1, 2]

const base = { color: 'red', size: 'M' };
const shirt = { ...base, size: 'L' };   // size is overwritten

// Rest: collect
function sum(first, ...others) { }      // others is an array
const [head, ...tail] = [1, 2, 3];
const { color, ...remaining } = shirt;

// Add a property only under a condition
const isAdmin = false;
const user = { name: 'Asha', ...(isAdmin && { role: 'admin' }) };`,
    },
  ],
  examples: [
    {
      title: 'Copying and combining',
      level: 'beginner',
      language: 'javascript',
      filename: 'copy.js',
      code: `const morning = ['tea', 'bread'];
const evening = ['rice', 'dal'];

const day = [...morning, 'fruit', ...evening];
console.log(day);

const copy = [...morning];
copy.push('eggs');
console.log(morning.length, copy.length);

function total(...prices) {
  return prices.reduce((sum, p) => sum + p, 0);
}
console.log(total(10, 20), total(), total(...[1, 2, 3]));`,
      output: `[ 'tea', 'bread', 'fruit', 'rice', 'dal' ]
2 3
30 0 6`,
      runnable: true,
      steps: [
        'Both lists are unpacked into a new one, and other items can stand in between.',
        '`copy` is an array of its own. `push` does not affect `morning`.',
        '`...prices` in the definition collects all arguments in an array.',
        'In the last call, the dots unpack an array into separate arguments. The same sign does the opposite.',
      ],
    },
    {
      title: 'Merging settings',
      level: 'intermediate',
      language: 'javascript',
      filename: 'settings.js',
      code: `const defaults = { theme: 'light', pageSize: 20, layout: { sidebar: true, width: 240 } };
const saved = { theme: 'dark', layout: { width: 300 }, pageSize: undefined };

const merged = { ...defaults, ...saved };
console.log(merged);

const careful = {
  ...defaults,
  ...Object.fromEntries(Object.entries(saved).filter(([, value]) => value !== undefined)),
  layout: { ...defaults.layout, ...saved.layout },
};
console.log(careful);

console.log({ ...null, ...undefined, ok: true });
try {
  [...null];
} catch (error) {
  console.log(error.name);
}`,
      output: `{ theme: 'dark', pageSize: undefined, layout: { width: 300 } }
{ theme: 'dark', pageSize: 20, layout: { sidebar: true, width: 300 } }
{ ok: true }
TypeError`,
      runnable: true,
      steps: [
        'In the simple version, the saved `layout` replaces the whole default object, and `sidebar` is lost.',
        'A property with the value `undefined` also overwrites the default.',
        'The careful version removes undefined values and merges `layout` separately.',
        'Object spread ignores `null`, while array spread throws an error.',
      ],
    },
    {
      title: 'Limits of spread',
      level: 'advanced',
      language: 'javascript',
      filename: 'limits.js',
      code: `class Money {
  constructor(amount) { this.amount = amount; }
  format() { return '₹' + this.amount; }
}
const price = new Money(499);
const copy = { ...price };
console.log(copy, copy instanceof Money, typeof copy.format);

const state = { items: [{ id: 1, done: false }, { id: 2, done: false }] };
const next = {
  ...state,
  items: state.items.map((item) => (item.id === 2 ? { ...item, done: true } : item)),
};
console.log(state.items[1].done, next.items[1].done, next.items[0] === state.items[0]);

const many = Array.from({ length: 300_000 }, (_, i) => i);
try {
  Math.max(...many);
  console.log('worked');
} catch (error) {
  console.log(error.name);
}
console.log(many.reduce((m, n) => Math.max(m, n), -Infinity));

const wrap = (fn) => (...args) => fn(...args);
console.log(wrap(Math.min)(4, 2, 8), ((a, ...rest) => rest).length);`,
      output: `{ amount: 499 } false undefined
false true true
RangeError
299999
2 1`,
      runnable: true,
      steps: [
        'A copy of a class instance is a plain object without methods. Create a new instance instead.',
        'For nested data you copy only the way to the change. Item 1 is still the same object in both states.',
        'Each item becomes an argument on the stack. With several hundred thousand items this fails. The exact limit depends on the engine and its settings.',
        '`reduce` has no such limit.',
        '`(...args) => fn(...args)` collects and passes on. This is the basis of wrapper functions.',
      ],
    },
  ],
  lineByLine: [
    { code: '[...morning, "fruit"]', note: 'Spread in an array: a new list.' },
    { code: 'function total(...prices)', note: 'Rest in parameters: a real array.' },
    { code: '{ ...defaults, ...saved }', note: 'The values on the right win.' },
    { code: '...(isAdmin && { role: "admin" })', note: 'If the condition is false, nothing is added.' },
  ],
  realWorld: [
    'State updates in Redux, NgRx and Angular signals consist largely of spread copies.',
    'Component libraries pass on unknown options with rest and spread.',
    'Cloning a request with a small change: `fetch(url, { ...options, method: "POST" })`.',
  ],
  mistakes: [
    { mistake: 'Expecting a deep copy.', fix: 'Copy nested levels too, or use `structuredClone`.' },
    { mistake: 'Putting the defaults last: `{ ...saved, ...defaults }`.', fix: 'The last one wins, so defaults come first.' },
    { mistake: 'Spreading an object into an array: `[...{ a: 1 }]`.', fix: 'Objects are not iterable. Use `Object.values`.' },
    { mistake: 'Spreading in a loop: `list = [...list, item]`.', fix: 'For thousands of items use `push` on a local array.' },
    { mistake: 'Spreading `req.body` into a database record.', fix: 'Choose the allowed fields.' },
  ],
  bestPractices: [
    'Prefer spread to `Object.assign` and `concat`.',
    'Prefer rest parameters to `arguments`.',
    'Keep data flat, so that updates stay short.',
    'Put general values first and special ones last.',
    'Use a helper such as Immer if updates go several levels deep.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between spread and rest?', answer: 'Both are written with three dots. Spread unpacks values, for example in `[...list]` or `f(...args)`. Rest collects values into an array or object, for example in `function f(...args)` or `const [a, ...b] = list`. Rest appears where names are declared.' },
    { level: 'beginner', question: 'How do you copy an array or object with spread?', answer: '`[...list]` and `{ ...object }` create a new array or object with the same items. It is a shallow copy: nested objects are still shared. Changes to the first level of the copy do not affect the original.' },
    { level: 'intermediate', question: 'What happens if two spread objects have the same key?', answer: 'The later one wins, even if its value is `undefined`. For settings, write the defaults first and the special values after them. Nested objects are replaced completely, not merged.' },
    { level: 'intermediate', question: 'What are the differences between Object.assign and object spread?', answer: '`Object.assign(target, source)` changes the target and runs its setters. Spread always creates a new object. `Object.assign({}, a, b)` gives nearly the same result as `{ ...a, ...b }`. Both copy shallowly and only own enumerable properties.' },
    { level: 'advanced', question: 'What is lost when you spread a class instance?', answer: 'The prototype, and with it all methods and `instanceof`. Private `#fields` are not copied, and getters are executed and stored as plain values. If you need a real copy, give the class a method such as `with(changes)` or `clone()` that calls the constructor.' },
    { level: 'scenario', question: 'A user saves only the language setting, and all other nested settings disappear. What is the reason?', answer: 'The code merges with `{ ...current, ...update }`, and the update contains a nested object with only one field, which replaces the old one completely. Merge this level separately, or define the endpoint as PATCH for single fields. In MongoDB, set `"settings.language"` with `$set` instead of replacing the whole object. Add a test for partial updates.' },
    { level: 'production', question: 'What risks do you see in merging untrusted JSON into an object with spread or a deep merge function?', answer: 'Extra fields can overwrite protected ones, such as a role or price. Validate with a schema and copy only known fields. Deep merge functions can also allow prototype pollution through `__proto__` or `constructor.prototype`, so use a maintained library, block those keys, or merge into `Object.create(null)`. Plain spread does not change prototypes, but the key check is still needed. Very large input should be limited in size.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Combine lists', task: 'Join three class lists without duplicates and sort them.', expected: 'The three original arrays are unchanged.' },
    { level: 'intermediate', title: 'Immutable basket', task: 'Write `add`, `remove` and `setQuantity` for a basket without changing the input.', expected: 'All tests run with a deeply frozen basket.' },
    { level: 'advanced', title: 'Merge function', task: 'Write `mergeSettings(defaults, saved)` for nested objects that ignores undefined values.', expected: 'Arrays are replaced and dangerous keys are ignored.' },
  ],
  quiz: [
    { question: 'What is { ...{ a: 1, b: 2 }, a: 3 }?', options: ['{ a: 1, b: 2 }', '{ a: 3, b: 2 }', '{ a: 3 }', 'An error'], answer: 1, explanation: 'The later property overwrites the earlier one.' },
    { question: 'In which place are the three dots rest syntax?', options: ['Math.max(...n)', '[...a]', 'function f(...n) {}', '{ ...o }'], answer: 2, explanation: 'In a parameter list, the arguments are collected.' },
    { question: 'What does [...null] do?', options: ['Returns []', 'Returns [null]', 'Throws a TypeError', 'Returns undefined'], answer: 2, explanation: 'Array spread needs an iterable value.' },
  ],
  diagrams: [],
};
