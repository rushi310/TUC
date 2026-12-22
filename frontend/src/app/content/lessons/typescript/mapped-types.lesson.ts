import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'mapped-types',
  title: 'Mapped Types',
  level: 'advanced',
  minutes: 25,
  summary: 'A loop over the keys of a type: changing every property, adding or removing readonly and ?, and renaming keys with as.',

  definition: [
    'A mapped type goes through a set of keys and creates a property for each: `{ [K in keyof T]: … }`.',
    'You can read it like a loop: for each K in the keys of T, make a property with this type.',
  ],
  why: [
    'Types such as "all fields optional" or "one error message per field" follow from the original automatically.',
    '`Partial`, `Readonly`, `Pick` and `Record` are mapped types of one line each.',
  ],
  internals: [
    'If the keys come from `keyof T`, the modifiers `?` and `readonly` are taken over.',
    'With `-?` and `-readonly` you remove them, and with `?` or `readonly` you add them.',
    '`as` after the key renames it. If it becomes `never`, the property disappears. So you can filter.',
    'Arrays and tuples remain arrays and tuples if you map over a type parameter. Only the items are changed.',
    'The keys can also come from a union: `{ [K in "a" | "b"]: number }`.',
    'Methods are treated as properties. Accessors and private members of classes are not taken over as such.',
  ],
  syntax: [
    {
      title: 'Form and modifiers',
      level: 'beginner',
      language: 'typescript',
      code: `interface Course { readonly id: number; title: string; teacher?: string; }

type Nullable<T> = { [K in keyof T]: T[K] | null };
type Optional<T> = { [K in keyof T]?: T[K] };          // = Partial
type Complete<T> = { [K in keyof T]-?: T[K] };         // = Required
type Mutable<T> = { -readonly [K in keyof T]: T[K] };

type Flags<K extends string> = { [P in K]: boolean };  // from a union
type Access = Flags<'read' | 'write'>;

// Rename and filter with "as"
type Getters<T> = { [K in keyof T & string as \`get\${Capitalize<K>}\`]: () => T[K] };
type WithoutId<T> = { [K in keyof T as K extends 'id' ? never : K]: T[K] };`,
    },
  ],
  examples: [
    {
      title: 'One error message per field',
      level: 'beginner',
      language: 'typescript',
      filename: 'errors.ts',
      code: `interface Registration { email: string; age: number; city?: string; }

type Errors<T> = { [K in keyof T]?: string };
type Touched<T> = { [K in keyof T]-?: boolean };

function validate(values: Registration): Errors<Registration> {
  const errors: Errors<Registration> = {};
  if (!values.email.includes('@')) errors.email = 'Please enter a valid email';
  if (values.age < 18) errors.age = 'You must be at least 18';
  // @ts-expect-error  Property 'phone' does not exist
  void (() => { errors.phone = 'x'; });
  return errors;
}
console.log(validate({ email: 'asha', age: 20 }));

const touched: Touched<Registration> = { email: true, age: false, city: false };
console.log(Object.values(touched).filter(Boolean).length);`,
      output: `{ email: 'Please enter a valid email' }
1`,
      runnable: true,
      steps: [
        '`Errors` has the same keys as the form, but texts as values, all optional.',
        '`Touched` needs a boolean for each field, also for the optional `city`. `-?` ensures this.',
        'If a field is added to `Registration`, both types grow with it, and `touched` is reported as incomplete.',
      ],
    },
    {
      title: 'A table of functions for each field',
      level: 'intermediate',
      language: 'typescript',
      filename: 'rules.ts',
      code: `interface Course { title: string; price: number; startsAt: Date; }

// Each rule receives exactly the type of its field
type Formatters<T> = { [K in keyof T]: (value: T[K]) => string };
const format: Formatters<Course> = {
  title: (value) => value.toUpperCase(),
  price: (value) => '₹' + value.toFixed(2),
  startsAt: (value) => value.toISOString().slice(0, 10),
};

function formatField<K extends keyof Course>(course: Course, key: K): string {
  return format[key](course[key]);
}
const course: Course = { title: 'css', price: 499, startsAt: new Date(0) };
const KEYS = ['title', 'price', 'startsAt'] as const;
console.log(KEYS.map((key) => formatField(course, key)).join(' | '));

// Convert dates to text, as JSON does
type Serialized<T> = T extends Date ? string
  : T extends object ? { [K in keyof T]: Serialized<T[K]> } : T;
const received = JSON.parse(JSON.stringify({ items: [course] })) as Serialized<{ items: Course[] }>;
console.log(received.items[0]?.startsAt.slice(0, 4));
// @ts-expect-error  Property 'getTime' does not exist on type 'string'
void (() => received.items[0]?.startsAt.getTime());`,
      output: `CSS | ₹499.00 | 1970-01-01
1970`,
      runnable: true,
      steps: [
        '`(value: T[K]) => string` gives each function the right parameter type. No annotations are necessary.',
        'A missing or additional function is reported.',
        '`formatField` connects key, value and function through the generic `K`.',
        '`Serialized` describes honestly what comes out of JSON: dates have become texts. `items` is still an array.',
      ],
    },
    {
      title: 'Renaming and filtering keys',
      level: 'advanced',
      language: 'typescript',
      filename: 'remap.ts',
      code: `interface State { count: number; theme: 'light' | 'dark'; }

// "count" becomes "onCountChange"
type ChangeHandlers<T> = {
  [K in keyof T & string as \`on\${Capitalize<K>}Change\`]?: (value: T[K], previous: T[K]) => void;
};

function createStore<T extends object>(initial: T, handlers: ChangeHandlers<T>) {
  const state = { ...initial };
  return {
    get: <K extends keyof T>(key: K): T[K] => state[key],
    set<K extends keyof T & string>(key: K, value: T[K]): void {
      const previous = state[key];
      if (Object.is(previous, value)) return;
      state[key] = value;
      const name = 'on' + key[0]!.toUpperCase() + key.slice(1) + 'Change';
      const handler = (handlers as Record<string, ((a: T[K], b: T[K]) => void) | undefined>)[name];
      handler?.(value, previous);
    },
  };
}
const store = createStore<State>({ count: 0, theme: 'light' }, {
  onCountChange: (value, previous) => console.log('count', previous, '→', value.toFixed(0)),
});
store.set('count', 1);
store.set('count', 1);
store.set('theme', 'dark');
console.log(store.get('theme'));
// @ts-expect-error  'onCuntChange' does not exist
void (() => createStore<State>({ count: 0, theme: 'light' }, { onCuntChange: () => {} }));

// Filter by value type
type Methods<T> = { [K in keyof T as T[K] extends (...args: never[]) => unknown ? K : never]: T[K] };
type Data<T> = { [K in keyof T as T[K] extends (...args: never[]) => unknown ? never : K]: T[K] };
class Course { title = 'CSS'; price = 499; print() { return this.title; } }
const data: Data<Course> = { title: 'Java', price: 5 };
const methods: (keyof Methods<Course>)[] = ['print'];
console.log(Object.keys(data), methods);

// Tuples stay tuples
type Promised<T> = { [K in keyof T]: Promise<T[K]> };
const pair: Promised<[number, string]> = [Promise.resolve(1), Promise.resolve('a')];
console.log((await Promise.all(pair)).length);`,
      output: `count 0 → 1
dark
[ 'title', 'price' ] [ 'print' ]
2`,
      runnable: true,
      steps: [
        '`as` creates new names from the old ones, together with a template literal type.',
        'The handler gets the right type for each field. The type is stated with `createStore<State>`, since it cannot be inferred from the composed names. Inside, the name is composed as text, so one assertion is necessary.',
        'Setting the same value again does not trigger anything.',
        'If a key becomes `never`, the property disappears. So methods and data can be separated.',
        '`Promised` over a tuple gives a tuple again. The declaration of `Promise.all` uses this.',
      ],
    },
  ],
  lineByLine: [
    { code: '[K in keyof T]', note: 'For each key of T.' },
    { code: '-?', note: 'Removes optional, and with it `undefined`.' },
    { code: 'as `on${Capitalize<K>}Change`', note: 'Renames the key.' },
    { code: 'as T[K] extends … ? K : never', note: 'Filters keys by their value.' },
  ],
  realWorld: [
    'Form libraries derive errors, touched fields and controls from one model type.',
    'ORMs create types for selecting, inserting and updating from the table definition.',
    'Vue and Svelte derive event handlers such as `onUpdate:…` from component types.',
  ],
  mistakes: [
    { mistake: 'Writing additional properties into a mapped type.', fix: 'This is not possible. Combine with `&`.' },
    { mistake: 'Using an interface for a mapped type.', fix: 'Only `type` can do this.' },
    { mistake: 'Deep mapping over dates, Maps and functions.', fix: 'Treat them as exceptions, or their methods are changed too.' },
    { mistake: 'Forgetting `& string` with template names.', fix: '`keyof T` can also contain numbers and symbols.' },
    { mistake: 'Building your own version of `Partial` or `Pick`.', fix: 'Use the built-in ones.' },
  ],
  bestPractices: [
    'Use mapped types if several types must have the same keys.',
    'Derive from one main type.',
    'Give the result a name that explains its purpose.',
    'Combine them with functions that keep the connection through a generic `K`.',
    'Test filters and renaming with examples.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a mapped type?', answer: 'A type that creates a property for each key of a set: `{ [K in keyof T]: boolean }` has the same keys as `T`, but booleans as values. So new types are derived from existing ones. `Partial` and `Readonly` are built in this way.' },
    { level: 'beginner', question: 'How would you write Partial yourself?', answer: '`type MyPartial<T> = { [K in keyof T]?: T[K] }`. It goes through all keys, makes each optional with `?`, and takes over the value type with `T[K]`. It works only on the first level, like the original.' },
    { level: 'intermediate', question: 'What do -? and -readonly do?', answer: 'They remove a modifier. `{ [K in keyof T]-?: T[K] }` makes all properties required and also removes `undefined` that came from the question mark. `{ -readonly [K in keyof T]: T[K] }` makes them changeable again. Without a sign or with `+`, the modifier is added.' },
    { level: 'intermediate', question: 'How can a mapped type rename or remove keys?', answer: 'With an `as` clause: `[K in keyof T as NewName]`. Together with template literals, `get${Capitalize<K>}` arises, for example. If the expression results in `never`, the key disappears, which makes it a filter, such as for all properties whose value is a function.' },
    { level: 'advanced', question: 'What is a homomorphic mapped type, and why does it matter?', answer: 'It has the form `[K in keyof T]` with a type parameter `T`. TypeScript then knows the connection with the original and keeps the modifiers, the documentation in the editor, and arrays and tuples as such. Primitive types are passed through unchanged. If the keys come from another source, such as `[K in "a" | "b"]`, this does not apply. `Pick` is also treated as homomorphic because its keys are limited by `keyof T`.' },
    { level: 'scenario', question: 'A form has 25 fields, and error texts, touched state and labels are maintained in four separate types. How do you clean up?', answer: 'Take the model type as the source. Derive `Errors<T>`, `Touched<T>` and `Labels<T>` as mapped types, with `Record<keyof T, string>` for required labels. Replace the copies one by one; the compiler shows fields that have been forgotten up to now. Then change functions so that they use a generic key. Check whether the form library already provides this, as with Angular forms, and use that instead of your own types.' },
    { level: 'production', question: 'Your API returns JSON, but the shared types contain Date and Map. How do you represent this correctly?', answer: 'The type before sending and the one after receiving differ. Either define the transfer type explicitly, with ISO texts and arrays, and convert at both ends, or derive it with a mapped type such as `Serialized<T>` that turns `Date` into `string`. The first is clearer and more stable for a public API. Check the data at the border with a schema that also converts dates. A test that sends a real object through JSON and compares it reveals deviations.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Stringify', task: 'Write a type that makes all values of an object type `string`.', expected: 'Optional fields remain optional.' },
    { level: 'intermediate', title: 'Validators', task: 'Write a typed table of checking functions for a form and a function that runs them all.', expected: 'A check for the wrong type is reported.' },
    { level: 'advanced', title: 'Event names', task: 'Create from `{ open: Dialog; close: undefined }` a type with `onOpen` and `onClose`.', expected: '`onClose` receives no parameter.' },
  ],
  quiz: [
    { question: 'What does { [K in "a" | "b"]: number } create?', options: ['An array', '{ a: number; b: number }', '"a" | "b"', 'An index signature'], answer: 1, explanation: 'One property per member of the union.' },
    { question: 'How do you remove readonly in a mapped type?', options: ['!readonly', '-readonly', 'mutable', 'writable'], answer: 1, explanation: 'The minus sign removes a modifier.' },
    { question: 'What happens if a key is mapped to never with "as"?', options: ['An error', 'The property disappears', 'The value becomes never', 'It is called "never"'], answer: 1, explanation: 'So mapped types can filter.' },
  ],
  diagrams: [],
};
