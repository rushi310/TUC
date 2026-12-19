import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'default-parameters',
  title: 'Default Parameters',
  level: 'beginner',
  minutes: 20,
  summary: 'Values for arguments that are left out, how their type is inferred, when defaults apply, and defaults that depend on others.',

  definition: [
    'A default parameter gets a value with `=` if the argument is missing: `function page(size = 20)`.',
    'For callers it is optional. Inside the function it always has a value, so no check is needed.',
  ],
  why: [
    'Most calls use the same value. They should not have to repeat it.',
    'In contrast to a `?` parameter, the function body stays free of checks for `undefined`.',
  ],
  internals: [
    'The type is inferred from the default: `size = 20` gives `number`. An annotation is necessary if more should be allowed than the default shows, such as `sort: "asc" | "desc" = "asc"`.',
    'The default applies if the argument is missing or `undefined`. With `null`, 0 or "" it does not apply.',
    'The expression is evaluated anew at each call, not once at the definition. So `list = []` is safe, unlike in Python.',
    'Later defaults can use earlier parameters: `(width, height = width)`.',
    'A default parameter may stand before a required one. But then callers must pass `undefined` to get the default.',
    'Defaults are normal JavaScript and remain after translation, whereas `?` disappears.',
  ],
  syntax: [
    {
      title: 'Defaults and their types',
      level: 'beginner',
      language: 'typescript',
      code: `function list(page = 1, size = 20): string {               // both number
  return 'page ' + page + ', size ' + size;
}
list();
list(2);
list(undefined, 50);                                       // default for page

function sort(order: 'asc' | 'desc' = 'asc') { return order; }
function rectangle(width: number, height = width) { return width * height; }

// In an options object
function connect({ host = 'localhost', port = 3000 }: { host?: string; port?: number } = {}) {
  return host + ':' + port;
}
connect();
connect({ port: 8080 });`,
    },
  ],
  examples: [
    {
      title: 'Pages of a list',
      level: 'beginner',
      language: 'typescript',
      filename: 'pages.ts',
      code: `function pageOf(items: readonly string[], page = 1, size = 2): string[] {
  const start = (page - 1) * size;
  return items.slice(start, start + size);
}
const courses = ['HTML', 'CSS', 'JS', 'TS', 'Java'];

console.log(pageOf(courses));
console.log(pageOf(courses, 2));
console.log(pageOf(courses, undefined, 3));

// @ts-expect-error  Argument of type 'string' is not assignable to parameter of type 'number'
void (() => pageOf(courses, '2'));`,
      output: `[ 'HTML', 'CSS' ]
[ 'JS', 'TS' ]
[ 'HTML', 'CSS', 'JS' ]`,
      runnable: true,
      steps: [
        'Without arguments, page 1 with two entries is used.',
        'TypeScript has inferred `number` for `page` and `size` from the defaults.',
        '`undefined` as a placeholder leads to the default for the page.',
        'A text is refused, although no type was written.',
      ],
    },
    {
      title: 'When does the default apply?',
      level: 'intermediate',
      language: 'typescript',
      filename: 'when.ts',
      code: `const show = (text: string | null = 'default') => JSON.stringify(text);
console.log(show(), show(undefined), show(null), show(''));

// Evaluated anew at each call
let created = 0;
const nextId = () => ++created;
const entry = (title: string, id = nextId(), tags: string[] = []) => ({ id, title, tags });
const a = entry('A');
const b = entry('B');
a.tags.push('new');
console.log(a.id, b.id, b.tags.length);
entry('C', 99);
console.log('created:', created);

// Defaults can depend on earlier parameters
const slug = (title: string, separator = '-', result = title.toLowerCase().split(' ').join(separator)) => result;
console.log(slug('My First Course'), slug('My First Course', '_'));

// The inferred type can be too narrow or too wide
function load(status = 'open') { return status; }                   // string: accepts everything
function loadStrict(status: 'open' | 'closed' = 'open') { return status; }
console.log(load('opne'));
// @ts-expect-error  Argument of type '"opne"' is not assignable
void (() => loadStrict('opne'));`,
      output: `"default" "default" null ""
1 2 0
created: 2
my-first-course my_first_course
opne`,
      runnable: true,
      steps: [
        'Only a missing argument and `undefined` trigger the default. `null` and "" remain.',
        'Each entry gets its own id and its own array.',
        'If an id is passed, `nextId()` is not called at all.',
        'A default may use parameters that stand before it.',
        '`status = "open"` is inferred as `string`. With an annotation, typing mistakes are found.',
      ],
    },
    {
      title: 'Merging settings in a typed way',
      level: 'advanced',
      language: 'typescript',
      filename: 'settings.ts',
      code: `interface Settings {
  theme: 'light' | 'dark';
  pageSize: number;
  notifications: { email: boolean; push: boolean };
}
const DEFAULTS: Readonly<Settings> = {
  theme: 'light',
  pageSize: 20,
  notifications: { email: true, push: false },
};

type SettingsInput = Partial<Omit<Settings, 'notifications'>> & {
  notifications?: Partial<Settings['notifications']>;
};

function createSettings(input: SettingsInput = {}): Settings {
  const { theme = DEFAULTS.theme, pageSize = DEFAULTS.pageSize, notifications = {} } = input;
  return { theme, pageSize, notifications: { ...DEFAULTS.notifications, ...notifications } };
}

console.log(createSettings());
console.log(createSettings({ pageSize: 50, notifications: { push: true } }));
console.log(createSettings().notifications === DEFAULTS.notifications);

// A trap: spread takes over "undefined", destructuring does not
const careless: Settings = { ...DEFAULTS, ...({ pageSize: undefined } as Partial<Settings>) };
console.log(careless.pageSize, createSettings({ pageSize: undefined }).pageSize);

// Time as a default makes functions testable
const isExpired = (until: Date, now = new Date()) => now > until;
console.log(isExpired(new Date('2026-01-01'), new Date('2026-06-01')));`,
      output: `{
  theme: 'light',
  pageSize: 20,
  notifications: { email: true, push: false }
}
{
  theme: 'light',
  pageSize: 50,
  notifications: { email: true, push: true }
}
false
undefined 20
true`,
      runnable: true,
      steps: [
        '`Settings` is complete, and `SettingsInput` allows gaps. So inside the app no checks are necessary.',
        'Nested settings are merged separately. Otherwise `email` would be lost.',
        'Each call gets new objects, so nobody can change the defaults by accident.',
        'With spread, an explicit `undefined` overwrites the default. The type of `careless` says `number` nevertheless.',
        'A default such as `now = new Date()` lets a test pass its own time.',
      ],
    },
  ],
  lineByLine: [
    { code: 'size = 20', note: 'Type `number`, inferred from the default.' },
    { code: "order: 'asc' | 'desc' = 'asc'", note: 'An annotation, because `string` would be too wide.' },
    { code: 'height = width', note: 'Uses the parameter before it.' },
    { code: '}: Options = {}', note: 'So the function can be called without an argument.' },
  ],
  realWorld: [
    'In Angular, `input(20)` gives an input a default. The type `number` is inferred in the same way.',
    'Functions such as `structuredClone(value, options)` and `fetch(url, options)` use option objects with defaults.',
    'Passing time, random numbers or `fetch` as a default is a simple form of dependency injection.',
  ],
  mistakes: [
    { mistake: 'Combining `?` and a default: `size?: number = 20`.', fix: 'This is an error. The default already makes it optional.' },
    { mistake: 'Expecting a default for `null`.', fix: 'Use `??` in the body.' },
    { mistake: 'A default before a required parameter.', fix: 'Put it at the end.' },
    { mistake: 'Returning the shared default object itself.', fix: 'Create a copy, otherwise callers change it for everyone.' },
    { mistake: 'Hiding required information with a default.', fix: 'A missing currency or user should be reported.' },
  ],
  bestPractices: [
    'Use a default instead of `?` if there is a sensible value.',
    'Annotate defaults with limited values.',
    'Choose the safe variant as the default.',
    'Keep defaults in one place.',
    'Changing a default changes behaviour for all callers. Treat it as a breaking change.',
  ],
  interview: [
    { level: 'beginner', question: 'What are default parameters?', answer: 'Parameters with an initial value: `function page(size = 20)`. If the argument is missing or `undefined`, the default is used. They are optional for callers, and TypeScript infers the type from the value.' },
    { level: 'beginner', question: 'What is the difference between an optional parameter and a default parameter?', answer: 'Both may be left out. With `size?: number` the value in the function can be `undefined` and must be checked. With `size = 20` there is always a number. If there is a sensible default, the second form is better.' },
    { level: 'intermediate', question: 'When is a default value evaluated in JavaScript and TypeScript?', answer: 'At each call in which the argument is missing, from left to right. So `tags = []` creates a new array each time, and `now = new Date()` is always current. In Python, by contrast, the default is evaluated once at definition. If the argument is given, the expression is not executed.' },
    { level: 'intermediate', question: 'Why can it be useful to annotate a parameter although it has a default?', answer: 'The inferred type is often too general: `order = "asc"` gives `string` and accepts every text. With `order: "asc" | "desc" = "asc"` only the right values are allowed. Likewise if `null` should be possible, or for an empty list, whose item type cannot be recognised.' },
    { level: 'advanced', question: 'How do you type a function that fills in missing settings, including nested ones?', answer: 'Use two types: the complete one for the result and one with optional fields for the input, built with `Partial` and separately for nested parts. Merge each nested level on its own, as spread copies only the first. Destructuring with defaults ignores `undefined`, while spread takes it over. A general `DeepPartial` is possible, but makes arrays and dates difficult.' },
    { level: 'scenario', question: 'All users suddenly see the dark theme after one user changed it. The code uses a DEFAULTS object. What has happened?', answer: 'The function returned the shared object itself instead of a copy, and someone changed it. On a server this affects all requests. Return a new object, also for nested levels, declare the defaults as `Readonly` and freeze them with `Object.freeze`, so that a change fails immediately. Add a test that calls the function twice, changes the first result and checks the second.' },
    { level: 'production', question: 'You want to change the default page size of an API client from 100 to 20. What do you consider?', answer: 'The signature stays the same, so the compiler warns nobody, but behaviour changes: callers without pages suddenly get only 20 entries. Treat it as a breaking change with a new main version and a note. Before that, look for calls without an explicit size, and offer a setting for the old value. Check that the result shows whether more entries exist. Watch the number of requests and errors after the release.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Countdown', task: 'Write `countdown(from = 10, step = 1)` that returns a list.', expected: 'All four combinations of given and missing arguments work.' },
    { level: 'intermediate', title: 'Testable time', task: 'Change a function that uses `new Date()` inside so that tests can pass a time.', expected: 'Existing calls remain unchanged.' },
    { level: 'advanced', title: 'Settings with types', task: 'Extend the settings example by a list and a nested level.', expected: 'Lists are replaced, objects are merged, and the result type has no optional fields.' },
  ],
  quiz: [
    { question: 'Which type does size have in "function f(size = 20)"?', options: ['20', 'number', 'number | undefined', 'any'], answer: 1, explanation: 'Parameters can take other values, so the literal is widened.' },
    { question: 'What does f(null) give with "function f(x: string | null = \'a\')" returning x?', options: ['"a"', 'null', 'undefined', 'An error'], answer: 1, explanation: 'Only undefined or a missing argument triggers the default.' },
    { question: 'Is the array in "function f(list: string[] = [])" shared between calls?', options: ['Yes', 'No', 'Only in strict mode', 'Only with const'], answer: 1, explanation: 'The default is evaluated anew at each call.' },
  ],
  diagrams: [],
};
