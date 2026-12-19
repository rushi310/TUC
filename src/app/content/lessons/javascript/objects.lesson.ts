import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'objects',
  title: 'Objects',
  level: 'beginner',
  minutes: 35,
  summary: 'Grouping data under names, reading and changing properties, going through an object, and making shallow and deep copies.',

  definition: [
    'An object is a collection of properties. Each property has a key (its name) and a value, such as `name: "Asha"`.',
    'A value can be anything, including other objects and functions. A function that belongs to an object is called a method.',
  ],
  why: [
    'Things in the real world have several properties. One object `student` is easier to handle than three loose variables.',
    'Nearly everything in JavaScript is built on objects: data from an API, settings, DOM elements.',
  ],
  internals: [
    'Keys are strings or symbols. A number used as a key becomes a string: `obj[1]` and `obj["1"]` are the same.',
    'Keys that look like whole numbers come first, in ascending order. The others keep the order in which they were added.',
    'Reading a missing property gives `undefined`. The search continues in the prototype first, which is why `toString` exists on nearly every object.',
    'A variable holds a reference. `{ ...obj }` creates a new object with copied first-level values. Nested objects are still shared. This is a shallow copy.',
    '`structuredClone(obj)` makes a deep copy. It handles dates, Maps, Sets and circular references, but not functions or DOM nodes, and it loses the class of an object.',
    'Each property has hidden attributes: `writable`, `enumerable` and `configurable`. `Object.freeze` sets the first and last to false.',
  ],
  syntax: [
    {
      title: 'Working with properties',
      level: 'beginner',
      language: 'javascript',
      code: `const name = 'Asha';
const student = {
  name,                              // short for name: name
  age: 21,
  'home town': 'Pune',               // quotes for unusual keys
  greet() { return 'Hi, ' + this.name; },
};

student.age;                         // read
student['home town'];                // brackets for unusual or dynamic keys
student.age = 22;                    // change
student.email = 'a@example.com';     // add
delete student.email;                // remove

'age' in student;                    // true, includes inherited keys
Object.hasOwn(student, 'age');       // true, own keys only

Object.keys(student);                // keys
Object.values(student);              // values
Object.entries(student);             // pairs

const field = 'score';
const result = { [field]: 90 };      // a calculated key`,
    },
  ],
  examples: [
    {
      title: 'A student object',
      level: 'beginner',
      language: 'javascript',
      filename: 'student.js',
      code: `const student = { name: 'Asha', marks: 82 };

console.log(student.name);
student.marks = 85;
student.city = 'Pune';
console.log(student);

const key = 'marks';
console.log(student[key], student.key);

for (const [property, value] of Object.entries(student)) {
  console.log(property + ':', value);
}`,
      output: `Asha
{ name: 'Asha', marks: 85, city: 'Pune' }
85 undefined
name: Asha
marks: 85
city: Pune`,
      runnable: true,
      steps: [
        'The dot form is used if you know the name of the property.',
        'An assignment changes a property or creates it.',
        'With brackets, the content of the variable `key` is used. `student.key` looks for a property that is really called "key".',
        '`Object.entries` gives key and value as pairs, which the loop takes apart.',
      ],
    },
    {
      title: 'Shallow and deep copies',
      level: 'intermediate',
      language: 'javascript',
      filename: 'copy.js',
      code: `const original = { title: 'CSS', tags: ['web'], created: new Date(0) };

const same = original;
const shallow = { ...original };
const deep = structuredClone(original);
const viaJson = JSON.parse(JSON.stringify(original));

original.title = 'HTML';
original.tags.push('new');

console.log('same:   ', same.title, same.tags);
console.log('shallow:', shallow.title, shallow.tags);
console.log('deep:   ', deep.title, deep.tags);
console.log('dates:', deep.created instanceof Date, typeof viaJson.created);

const loop = { name: 'loop' };
loop.self = loop;
const copy = structuredClone(loop);
console.log(copy.self === copy, copy === loop);`,
      output: `same:    HTML [ 'web', 'new' ]
shallow: CSS [ 'web', 'new' ]
deep:    CSS [ 'web' ]
dates: true string
true false`,
      runnable: true,
      steps: [
        '`same` is not a copy, only a second name.',
        'The shallow copy has its own title, but shares the array `tags` with the original.',
        'The deep copy is completely independent.',
        'The old trick with JSON turns the date into text, and it drops `undefined` and functions.',
        '`structuredClone` also copes with an object that refers to itself.',
      ],
    },
    {
      title: 'Changing without mutating, and safe keys',
      level: 'advanced',
      language: 'javascript',
      filename: 'immutable.js',
      code: `const state = { user: { name: 'Asha', address: { city: 'Pune', zip: '411001' } }, theme: 'dark' };

const next = {
  ...state,
  user: { ...state.user, address: { ...state.user.address, city: 'Mumbai' } },
};
console.log(state.user.address.city, '→', next.user.address.city);
console.log('unchanged part is shared:', next.theme === state.theme, '| user is new:', next.user !== state.user);

// Transform an object through its entries
const prices = { pen: 10, book: 250 };
const withTax = Object.fromEntries(Object.entries(prices).map(([k, v]) => [k, v * 1.2]));
console.log(withTax);

// Counting words: some keys already exist on every normal object
const words = ['a', 'constructor', 'a'];
const bad = {};
for (const w of words) bad[w] = (bad[w] || 0) + 1;
console.log(bad.a, typeof bad.constructor);

const good = new Map();
for (const w of words) good.set(w, (good.get(w) ?? 0) + 1);
console.log(good);

console.log(Object.keys({ b: 1, 2: 1, a: 1, 1: 1 }));`,
      output: `Pune → Mumbai
unchanged part is shared: true | user is new: true
{ pen: 12, book: 300 }
2 string
Map(2) { 'a' => 2, 'constructor' => 1 }
[ '1', '2', 'b', 'a' ]`,
      runnable: true,
      steps: [
        'Only the objects on the way to the change are copied. Everything else is shared.',
        'Angular and React compare references, so they notice the new `user`.',
        '`Object.entries`, `map` and `Object.fromEntries` together change all values.',
        'With `bad`, "constructor" is found in the prototype, and the count becomes a useless text.',
        'A `Map` has no inherited keys. Use it whenever keys come from outside.',
        'The last line shows the order: whole numbers first, then the rest as added.',
      ],
    },
  ],
  lineByLine: [
    { code: 'student[key]', note: 'Uses the value of the variable as the property name.' },
    { code: '{ ...state, theme: "light" }', note: 'A copy with one changed property. Later ones win.' },
    { code: 'Object.hasOwn(obj, key)', note: 'The safe check, even for objects without a prototype.' },
    { code: 'structuredClone(obj)', note: 'A deep copy, available in browsers and in Node.js since version 17.' },
  ],
  realWorld: [
    'MongoDB documents and JSON responses are objects, and you read them with the dot.',
    'State management relies on new objects instead of changed ones, so that changes are easy to detect and undo.',
    'Frozen objects are used for fixed settings.',
  ],
  mistakes: [
    { mistake: 'Believing that spread makes a deep copy.', fix: 'Copy each level that you change, or use `structuredClone`.' },
    { mistake: 'Writing `user.address.city` when `address` may be missing.', fix: 'Use `user.address?.city`.' },
    { mistake: 'Testing with `if (obj[key])`.', fix: '0 and "" are falsy. Use `Object.hasOwn` or `=== undefined`.' },
    { mistake: 'Using objects as dictionaries for outside keys.', fix: 'Use a `Map` or `Object.create(null)`.' },
    { mistake: 'Comparing objects with `===`.', fix: 'It compares references. Compare the fields.' },
  ],
  bestPractices: [
    'Give all objects of one kind the same properties.',
    'Return new objects from functions.',
    'Keep nesting shallow.',
    'Use `Map` for collections that grow, and objects for fixed fields.',
    'Never copy keys from untrusted input without checking them.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between dot and bracket notation?', answer: '`user.name` is for names you know when writing. `user[key]` takes the name from a variable or expression, and it is also needed for keys with spaces or special characters, such as `user["home town"]`.' },
    { level: 'beginner', question: 'How do you go through all properties of an object?', answer: 'With `Object.keys`, `Object.values` or `Object.entries` and a `for...of` loop. `Object.entries` gives both key and value. `for...in` also works but includes inherited properties.' },
    { level: 'intermediate', question: 'What is the difference between a shallow and a deep copy?', answer: 'A shallow copy, made with spread or `Object.assign`, copies only the first level. Nested objects are shared, so changing them affects both. A deep copy, made with `structuredClone`, copies everything. Deep copies cost more, so in state updates you usually copy only the changed path.' },
    { level: 'intermediate', question: 'When do you use a Map instead of an object?', answer: 'When keys are dynamic, not strings, or come from users, when you add and remove entries often, or when you need the size. A Map keeps the order of insertion, allows any type of key and has no inherited keys. Objects suit fixed, known fields and JSON.' },
    { level: 'advanced', question: 'What are property descriptors?', answer: 'They describe a property: `value` or `get` and `set`, plus `writable`, `enumerable` and `configurable`. `Object.defineProperty` sets them, with false as the default. A non-enumerable property does not appear in `Object.keys` or JSON. `Object.freeze` makes all own properties non-writable and non-configurable.' },
    { level: 'scenario', question: 'After editing a user in a dialog and pressing Cancel, the list still shows the changes. Why?', answer: 'The dialog works on the same object as the list, because only the reference was passed. Give the dialog a copy: `{ ...user }` for flat data or `structuredClone(user)` for nested data. Write the result back only on Save. Signal-based or immutable state makes such mistakes visible early.' },
    { level: 'production', question: 'What is mass assignment, and how do you prevent it when updating an object from a request?', answer: 'If you copy the whole request body into a record, as in `Object.assign(user, req.body)`, an attacker can send fields such as `role: "admin"`. Pick the allowed fields explicitly, or validate with a schema that removes or rejects unknown keys. Also block `__proto__`, `constructor` and `prototype` in functions that merge deeply. Test with additional fields, and log rejected attempts.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Product card', task: 'Create a product object with five properties and a method that returns a short description.', expected: 'After a price change, the method returns the new text.' },
    { level: 'intermediate', title: 'pick and omit', task: 'Write `pick(obj, keys)` and `omit(obj, keys)`.', expected: 'Both return new objects and ignore missing keys.' },
    { level: 'advanced', title: 'Safe deep merge', task: 'Merge two nested settings objects without changing either.', expected: 'Arrays are replaced, and `__proto__` in the input has no effect.' },
  ],
  quiz: [
    { question: 'What does { ...a } share with a?', options: ['Nothing', 'Everything', 'Nested objects', 'Only the keys'], answer: 2, explanation: 'Spread copies the first level, and nested references stay the same.' },
    { question: 'What does user["na" + "me"] read?', options: ['An error', 'The property "name"', 'The property "na"', 'undefined always'], answer: 1, explanation: 'The expression in brackets is evaluated and gives the key.' },
    { question: 'Which check ignores inherited properties?', options: ['"x" in obj', 'obj.x !== undefined', 'Object.hasOwn(obj, "x")', 'typeof obj.x'], answer: 2, explanation: 'The in operator and normal access also look in the prototype.' },
  ],
  diagrams: [],
};
