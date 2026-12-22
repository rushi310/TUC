import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'optional-parameters',
  title: 'Optional Parameters',
  level: 'beginner',
  minutes: 20,
  summary: 'Arguments that may be left out with ?, the rule about their order, the difference from "or undefined", and options objects.',

  definition: [
    'A parameter with a question mark may be left out when calling: `function greet(name: string, title?: string)`.',
    'Inside the function, its type is `string | undefined`, so you must handle the missing case.',
  ],
  why: [
    'In JavaScript every parameter can be left out. TypeScript demands all of them unless you say otherwise.',
    'Optional parameters show callers what is necessary and what is extra.',
  ],
  internals: [
    'Optional parameters must come after the required ones. Otherwise it would not be clear which argument is meant.',
    '`title?: string` and `title: string | undefined` differ: the first may be left out, and the second must be passed, even if it is `undefined`.',
    'For optional properties, both writing `undefined` and leaving out are allowed. With `exactOptionalPropertyTypes`, only leaving out is allowed.',
    'A rest parameter `...items: T[]` is automatically optional and must be the last.',
    'To leave out a middle parameter, you must pass `undefined`. This is a sign that an options object would be better.',
    'In a callback type, a question mark rarely makes sense, because callbacks can ignore parameters anyway.',
  ],
  syntax: [
    {
      title: 'Optional parameters and properties',
      level: 'beginner',
      language: 'typescript',
      code: `function greet(name: string, title?: string): string {
  return title ? title + ' ' + name : name;
}
greet('Asha');
greet('Asha', 'Dr.');

// @ts-expect-error  A required parameter cannot follow an optional parameter
function wrong(a?: number, b: number) {}

interface Options {
  limit?: number;
  sort?: 'title' | 'price';
}
function search(text: string, options: Options = {}): string {
  return text + ' ' + (options.limit ?? 20) + ' ' + (options.sort ?? 'title');
}
search('css');
search('css', { sort: 'price' });`,
    },
  ],
  examples: [
    {
      title: 'A greeting with an optional title',
      level: 'beginner',
      language: 'typescript',
      filename: 'greet.ts',
      code: `function greet(name: string, title?: string): string {
  // @ts-expect-error  'title' is possibly 'undefined'
  const unsafe = () => title.toUpperCase();

  if (title === undefined) return 'Hello ' + name;
  return 'Hello ' + title.toUpperCase() + ' ' + name;
}

console.log(greet('Asha'));
console.log(greet('Asha', 'dr.'));
console.log(greet.length);

// @ts-expect-error  Expected 1-2 arguments, but got 0
void (() => greet());`,
      output: `Hello Asha
Hello DR. Asha
2`,
      runnable: true,
      steps: [
        '`title?` can be left out.',
        'Without a check, TypeScript does not allow access to `title`.',
        'After the check with `=== undefined`, the type is `string`.',
        'The question mark disappears in JavaScript. So `greet.length` still counts both parameters.',
      ],
    },
    {
      title: 'From many parameters to an options object',
      level: 'intermediate',
      language: 'typescript',
      filename: 'options.ts',
      code: `// Hard to read: what do undefined and true mean?
function createUserOld(name: string, email?: string, admin?: boolean, active?: boolean) {
  return { name, email, admin: admin ?? false, active: active ?? true };
}
console.log(createUserOld('Asha', undefined, true));

interface CreateUserOptions {
  email?: string;
  admin?: boolean;
  active?: boolean;
}
function createUser(name: string, { email, admin = false, active = true }: CreateUserOptions = {}) {
  return { name, email, admin, active };
}
console.log(createUser('Asha', { admin: true }));
console.log(createUser('Ravi').active);

// @ts-expect-error  'amdin' does not exist in type 'CreateUserOptions'. Did you mean 'admin'?
createUser('Meera', { amdin: true });`,
      output: `{ name: 'Asha', email: undefined, admin: true, active: true }
{ name: 'Asha', email: undefined, admin: true, active: true }
true`,
      runnable: true,
      steps: [
        'In the old version, `undefined` must be passed as a placeholder.',
        'With an object, every value has a name, and the order does not matter.',
        '`= {}` at the end makes the whole object optional.',
        'Typing mistakes in option names are reported, with a suggestion.',
      ],
    },
    {
      title: 'Missing, undefined, or depending on each other',
      level: 'advanced',
      language: 'typescript',
      filename: 'precise.ts',
      code: `// Must be passed deliberately, even if it is undefined
function log(message: string, userId: string | undefined): string {
  return message + ' by ' + (userId ?? 'anonymous');
}
console.log(log('login', undefined));
// @ts-expect-error  Expected 2 arguments, but got 1
void (() => log('login'));

// "Not given" and "set to undefined" are different in an update
interface UserUpdate { name?: string; phone?: string | null; }
const user = { name: 'Asha', phone: '98' as string | null };

const careless = { ...user, ...({ name: undefined } as UserUpdate) };
console.log(careless.name);

function update(target: typeof user, change: UserUpdate): typeof user {
  return {
    name: change.name ?? target.name,
    phone: change.phone === undefined ? target.phone : change.phone,   // null deletes it
  };
}
console.log(update(user, { name: undefined }), update(user, { phone: null }));

// Two fields that belong together: a union instead of two question marks
type Delivery = { kind: 'pickup' } | { kind: 'address'; street: string; city: string };
const describe = (d: Delivery) => (d.kind === 'pickup' ? 'pick up' : d.street + ', ' + d.city);
console.log(describe({ kind: 'address', street: 'MG Road', city: 'Pune' }));
// @ts-expect-error  Property 'city' is missing
void (() => describe({ kind: 'address', street: 'MG Road' }));

// An argument that is only sometimes necessary
type Routes = { home: void; course: { id: number } };
function go<K extends keyof Routes>(route: K, ...args: Routes[K] extends void ? [] : [params: Routes[K]]): string {
  return route + JSON.stringify(args);
}
console.log(go('home'), go('course', { id: 7 }));
// @ts-expect-error  Expected 2 arguments, but got 1
void (() => go('course'));`,
      output: `login by anonymous
undefined
{ name: 'Asha', phone: '98' } { name: 'Asha', phone: null }
MG Road, Pune
home[] course[{"id":7}]`,
      runnable: true,
      steps: [
        'With `string | undefined` without a question mark, nobody can forget the argument by accident.',
        'When merging with spread, a property with the value `undefined` overwrites the old one.',
        '`update` distinguishes between "not given" (keep) and `null` (delete).',
        'If fields only make sense together, a union describes this exactly. With `street?` and `city?` half an address would be possible.',
        'The last part uses a conditional rest parameter. It is practical for libraries such as routers, but too much for normal functions.',
      ],
    },
  ],
  lineByLine: [
    { code: 'title?: string', note: 'May be left out. Type inside: `string | undefined`.' },
    { code: 'userId: string | undefined', note: 'Must be passed, but may be `undefined`.' },
    { code: '{ admin = false }: Options = {}', note: 'Default for the field, and default for the whole object.' },
    { code: '...args: [] | [params: P]', note: 'Either no further argument or exactly one.' },
  ],
  realWorld: [
    'Most library functions have the form `(required, options?)`, for example `fetch(url, options)`.',
    'In Angular, `input<string>()` without a default has the type `string | undefined`, and `input.required<string>()` forces the parent to pass it.',
    'In REST, PATCH with missing fields means "leave unchanged", and `null` means "delete".',
  ],
  mistakes: [
    { mistake: 'Checking with `if (count)` when 0 is valid.', fix: 'Check for `undefined` or use `??`.' },
    { mistake: 'An optional parameter before a required one.', fix: 'Change the order or use an object.' },
    { mistake: 'Making everything optional to be flexible.', fix: 'Then each use needs a check. Demand what is necessary.' },
    { mistake: 'Several booleans one after another: `save(true, false, true)`.', fix: 'Use an options object with names.' },
    { mistake: 'Using `title!` instead of handling the missing case.', fix: 'Give a default or return early.' },
  ],
  bestPractices: [
    'At most one or two optional positional parameters.',
    'Use an options object for more.',
    'Use a default value if there is a sensible one.',
    'Describe dependent fields with a union.',
    'Consider `exactOptionalPropertyTypes` for new projects.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you make a parameter optional in TypeScript?', answer: 'With a question mark after the name: `function f(a: string, b?: number)`. When calling, `b` may be left out. In the function its type is `number | undefined`, so you check it or give a default with `??`.' },
    { level: 'beginner', question: 'Why must optional parameters come last?', answer: 'Arguments are assigned by position. If an optional one came first, `f(5)` would not make clear whether 5 belongs to the first or second. TypeScript therefore reports a required parameter after an optional one. With an options object, the order plays no role.' },
    { level: 'intermediate', question: 'What is the difference between "x?: string" and "x: string | undefined"?', answer: 'With the question mark, the argument or property may be missing altogether. Without it, it must be given, even if the value is `undefined`. The second form forces callers to make a decision. For properties the difference shows in `"x" in obj` and when merging with spread.' },
    { level: 'intermediate', question: 'When do you prefer an options object to several optional parameters?', answer: 'As soon as there are more than two, if several have the same type, or if further ones are to be expected. The call then shows the names, the order does not matter, and additions do not break existing calls. With destructuring and defaults, the function stays short.' },
    { level: 'advanced', question: 'What does exactOptionalPropertyTypes change?', answer: 'Normally `{ name?: string }` also accepts `{ name: undefined }`. With this option, the property must either be missing or contain a string. If `undefined` is to be permitted, you must write it. This prevents errors when merging with spread and in updates where "missing" and "undefined" have different meanings. Some libraries are not prepared for it, so check that before switching it on.' },
    { level: 'scenario', question: 'A settings form deletes the phone number whenever only the name is changed. The type is { name?: string; phone?: string }. What is wrong?', answer: 'The form probably sends `phone: undefined` or "", and the server or a spread overwrites the existing value with it. Distinguish three cases clearly: missing means unchanged, `null` means delete, a text means set. Send only changed fields, and on the server take over only those that are really contained. `exactOptionalPropertyTypes` would have reported the place. Write a test for a partial update.' },
    { level: 'production', question: 'How do you extend a public function without breaking existing callers?', answer: 'Add new settings as optional properties of an options object with a default that keeps the previous behaviour. Never make an optional field required, and never change the meaning of a default. If the positional form exists, offer the object as an overload for a transition period, and mark the old one with `@deprecated`. Run type tests with typical calls, and state it in the change log. Really required additions need a new main version.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Price label', task: 'Write `label(price, currency?, note?)` with sensible behaviour for missing values.', expected: 'A price of 0 is displayed correctly.' },
    { level: 'intermediate', title: 'Rebuild', task: 'Change a function with six positional parameters to an options object.', expected: 'All calls are more readable, and the compiler finds forgotten ones.' },
    { level: 'advanced', title: 'PATCH', task: 'Write a typed `applyPatch` that distinguishes missing, `null` and values.', expected: 'Required fields cannot be set to `null`, which is checked by the type.' },
  ],
  quiz: [
    { question: 'What is the type of b inside "function f(b?: number)"?', options: ['number', 'number | undefined', 'number | null', 'any'], answer: 1, explanation: 'A missing argument is undefined.' },
    { question: 'Which declaration is an error?', options: ['f(a: string, b?: number)', 'f(a?: string, b: number)', 'f(a?: string, b?: number)', 'f(...a: string[])'], answer: 1, explanation: 'A required parameter must not follow an optional one.' },
    { question: 'May "x: string | undefined" be left out when calling?', options: ['Yes', 'No', 'Only as the last one', 'Only with ??'], answer: 1, explanation: 'Without a question mark, the argument must be passed.' },
  ],
  diagrams: [],
};
