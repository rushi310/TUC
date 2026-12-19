import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'javascript',
  topicId: 'nullish-coalescing',
  title: 'Nullish Coalescing',
  level: 'beginner',
  minutes: 20,
  summary: 'Default values with ?? that respect 0, false and empty text, and the short assignments ??=, ||= and &&=.',

  definition: [
    'The operator `??` returns its right side if the left side is `null` or `undefined`, and otherwise the left side.',
    'These two values together are called "nullish". The operator is used to give default values.',
  ],
  why: [
    'For a long time `||` was used for defaults. It also replaces 0, "" and false, although these are often valid.',
    'A volume of 0, an empty note or a switched-off option must not turn into a default.',
  ],
  internals: [
    'The right side is evaluated only if it is needed.',
    '`a ?? b` corresponds to `a !== null && a !== undefined ? a : b`, with `a` evaluated once.',
    'It has a low precedence, below `+` and comparisons. `count ?? 0 + 1` is read as `count ?? (0 + 1)`.',
    'It cannot be mixed with `&&` or `||` without brackets. The language forbids it, because the meaning would be unclear.',
    '`x ??= y` assigns only if `x` is nullish. If not, no assignment takes place, so setters do not run.',
    '`NaN` is not nullish. A failed calculation is not caught by `??`.',
  ],
  syntax: [
    {
      title: 'Default values and assignments',
      level: 'beginner',
      language: 'javascript',
      code: `null ?? 'default';         // 'default'
undefined ?? 'default';    // 'default'
0 ?? 10;                   // 0
'' ?? 'text';              // ''
false ?? true;             // false

const size = undefined ?? null ?? 'M';   // several steps

let cache;
cache ??= new Map();       // only if null or undefined
let title = '';
title ||= 'Untitled';      // if falsy
let user = { name: ' Asha ' };
user.name &&= user.name.trim();          // only if truthy

(null || undefined) ?? 'x';              // brackets are required when mixing`,
    },
  ],
  examples: [
    {
      title: 'The difference from ||',
      level: 'beginner',
      language: 'javascript',
      filename: 'compare.js',
      code: `const values = [undefined, null, 0, '', false, NaN, 'text'];

const show = (value) => (typeof value === 'string' ? \`"\${value}"\` : String(value));
for (const value of values) {
  console.log(show(value).padEnd(10), '||', show(value || 'default').padEnd(10), '??', show(value ?? 'default'));
}`,
      output: `undefined  || "default"  ?? "default"
null       || "default"  ?? "default"
0          || "default"  ?? 0
""         || "default"  ?? ""
false      || "default"  ?? false
NaN        || "default"  ?? NaN
"text"     || "text"     ?? "text"`,
      runnable: true,
      steps: [
        'For `undefined` and `null`, both operators give the default.',
        '0, the empty string and `false` are kept by `??`.',
        'In the fourth line, `??` keeps the empty string, which may be exactly what the user wanted.',
        'NaN is kept too. Check numbers with `Number.isNaN` or `Number.isFinite`.',
      ],
    },
    {
      title: 'Settings with several sources',
      level: 'intermediate',
      language: 'javascript',
      filename: 'settings.js',
      code: `const defaults = { volume: 50, subtitles: true, speed: 1 };
const saved = { volume: 0, subtitles: false, speed: null };
const fromUrl = { speed: 1.5 };

const setting = (key) => fromUrl[key] ?? saved[key] ?? defaults[key];

console.log(setting('volume'), setting('subtitles'), setting('speed'));

const wrong = (key) => fromUrl[key] || saved[key] || defaults[key];
console.log(wrong('volume'), wrong('subtitles'), wrong('speed'));

const user = { profile: { age: 0 } };
console.log(user.profile?.age ?? 'unknown', user.contact?.phone ?? 'unknown');`,
      output: `0 false 1.5
50 true 1.5
0 unknown`,
      runnable: true,
      steps: [
        'The sources are asked in order. The first that is not nullish wins.',
        'The user has muted the sound and switched off subtitles. `??` respects both.',
        'The version with `||` ignores these wishes.',
        '`?.` and `??` fit together: the first reads safely, and the second gives the default.',
      ],
    },
    {
      title: 'Logical assignments',
      level: 'advanced',
      language: 'javascript',
      filename: 'assignment.js',
      code: `const groups = {};
for (const { city, name } of [{ city: 'Pune', name: 'Asha' }, { city: 'Delhi', name: 'Ravi' }, { city: 'Pune', name: 'Meera' }]) {
  (groups[city] ??= []).push(name);
}
console.log(groups);

let created = 0;
const cache = new Map();
function getConfig(key) {
  let config = cache.get(key);
  config ??= { key, number: ++created };     // the right side runs only if needed
  cache.set(key, config);
  return config;
}
getConfig('a');
getConfig('a');
console.log('created:', created);

const account = {
  writes: 0,
  _limit: 0,
  get limit() { return this._limit; },
  set limit(value) { this.writes++; this._limit = value; },
};
account.limit ??= 100;
console.log(account.limit, 'writes:', account.writes);
account.limit ||= 100;
console.log(account.limit, 'writes:', account.writes);

try {
  new Function('return null || undefined ?? 1')();
} catch (error) {
  console.log(error.name);
}
const count = null;
console.log(count ?? 0 + 1, (count ?? 0) + 1);`,
      output: `{ Pune: [ 'Asha', 'Meera' ], Delhi: [ 'Ravi' ] }
created: 1
0 writes: 0
100 writes: 1
SyntaxError
1 1`,
      runnable: true,
      steps: [
        '`groups[city] ??= []` creates the list at the first use and returns it.',
        'In `getConfig`, the object is created only once. The second call finds it.',
        'The limit is 0, so `??=` writes nothing, and the setter does not run.',
        '`||=` regards 0 as missing and writes 100.',
        'Mixing `||` and `??` without brackets is refused already while parsing.',
        'In the last line both results are 1, but for different reasons. With `count = 5`, they would be 5 and 6.',
      ],
    },
  ],
  lineByLine: [
    { code: 'saved[key] ?? defaults[key]', note: 'The default applies only if nothing has been saved.' },
    { code: 'config ??= createConfig()', note: 'Short for `config ?? (config = createConfig())`.' },
    { code: '(count ?? 0) + 1', note: 'Brackets are needed, because `+` binds more tightly.' },
    { code: "(a || b) ?? 'x'", note: 'When mixing, brackets are compulsory.' },
  ],
  realWorld: [
    'Server settings: `const port = process.env.PORT ?? 3000`. An empty variable is "" and is kept, so for environment variables `||` may be the right choice.',
    'The pattern `cache ??= …` creates expensive objects only at first use.',
    'In SQL the function `COALESCE` does the same with NULL.',
  ],
  mistakes: [
    { mistake: 'Replacing every `||` with `??` automatically.', fix: 'Check each place. An empty text may be meant to get a default.' },
    { mistake: 'Forgetting brackets in calculations.', fix: 'Write `(a ?? 0) + b`.' },
    { mistake: 'Expecting a default for NaN.', fix: 'Check with `Number.isFinite`.' },
    { mistake: 'Setting defaults far away from where data comes in.', fix: 'Fill them in once, at the edge.' },
    { mistake: 'Hiding errors with a default, such as `price ?? 0`.', fix: 'A missing price is an error. Report it.' },
  ],
  bestPractices: [
    'Use `??` for default values.',
    'Use `||` only if every falsy value should be replaced.',
    'Use default parameters in functions.',
    'Choose defaults that do no harm.',
    'Enable the rule `prefer-nullish-coalescing` from typescript-eslint.',
  ],
  interview: [
    { level: 'beginner', question: 'What does the ?? operator do?', answer: 'It returns the right value if the left one is `null` or `undefined`. In all other cases it returns the left one, also for 0, "" and false. It is used for default values.' },
    { level: 'beginner', question: 'What is the result of 0 ?? 5 and 0 || 5?', answer: '`0 ?? 5` is 0, since 0 is neither null nor undefined. `0 || 5` is 5, since 0 is falsy. That is the main difference between the two operators.' },
    { level: 'intermediate', question: 'What is the difference between ??=, ||= and &&=?', answer: '`x ??= y` assigns if `x` is null or undefined, `x ||= y` assigns if it is falsy, and `x &&= y` assigns if it is truthy. In the other case nothing is assigned and the right side is not evaluated.' },
    { level: 'intermediate', question: 'Why is "a || b ?? c" a syntax error?', answer: 'The language designers forbade mixing `??` with `||` or `&&` without brackets, because readers would not agree on the order. Write `(a || b) ?? c` or `a || (b ?? c)`, which have different results.' },
    { level: 'advanced', question: 'How do default parameters and ?? differ?', answer: 'A default parameter applies only to `undefined`, while `??` also applies to `null`. So `function f(x = 1)` called with `null` keeps null, and `x ?? 1` gives 1. This matters with JSON and databases, which know `null` but not `undefined`.' },
    { level: 'scenario', question: 'Users who set their font size offset to 0 always see the default of 2 after a reload. Why?', answer: 'Somewhere the saved value is read with `saved || 2`. 0 is falsy and is replaced. Use `saved ?? 2`. Also check how it is stored: `localStorage` returns strings or `null`, so `Number(localStorage.getItem("offset") ?? 2)` is right, while `Number(null)` would be 0. Add a test for 0.' },
    { level: 'production', question: 'How would you read configuration from environment variables safely?', answer: 'Do it in one module at start-up. Environment variables are strings or undefined, and an empty string usually means "not set". Convert types, check ranges, and give harmless defaults only for optional values. Required ones such as secrets must stop the start with a clear message and never receive a default. Export a frozen object with types, so nothing else reads `process.env`, and do not log secrets.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Defaults', task: 'Write a function for a label with text, colour and size, each with a default.', expected: 'An empty text and a size of 0 are kept.' },
    { level: 'intermediate', title: 'Check every ||', task: 'Go through a project, list all uses of `||` as a default and decide which should be `??`.', expected: 'A reason for each, with at least one that stays `||`.' },
    { level: 'advanced', title: 'Lazy cache', task: 'Write `lazy(create)` that runs the function at first access and then returns the stored value.', expected: 'Also works if the created value is null, and you can explain why `??=` alone is not enough.' },
  ],
  quiz: [
    { question: 'What is false ?? true?', options: ['true', 'false', 'undefined', 'An error'], answer: 1, explanation: 'false is not nullish, so it is kept.' },
    { question: 'When does x ??= 5 assign?', options: ['Always', 'If x is falsy', 'If x is null or undefined', 'If x is a number'], answer: 2, explanation: '||= would react to all falsy values.' },
    { question: 'What is null ?? 1 + 2?', options: ['3', '1', 'null', 'NaN'], answer: 0, explanation: '+ binds more tightly, so the right side is 3.' },
  ],
  diagrams: [],
};
