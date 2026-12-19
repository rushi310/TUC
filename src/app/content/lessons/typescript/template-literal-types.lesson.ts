import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'template-literal-types',
  title: 'Template Literal Types',
  level: 'advanced',
  minutes: 25,
  summary: 'Types for texts with a pattern, combining unions of literals, changing upper and lower case, and typed event names.',

  definition: [
    'A template literal type describes texts by a pattern: `` `${number}px` `` accepts "12px" but not "wide".',
    'It looks like a template literal in JavaScript but stands in a type position and is evaluated by the compiler.',
  ],
  why: [
    'Many texts have a fixed structure: CSS lengths, event names, keys of translations, paths. With `string`, the compiler checks nothing.',
    'New names can be derived from existing ones, such as `onClick` from `click`.',
  ],
  internals: [
    'If unions are inserted, all combinations arise. Three sizes and four colours give twelve texts.',
    'More than about 100,000 combinations lead to an error. Even far fewer slow down the editor.',
    '`${string}`, `${number}` and `${boolean}` are placeholders for patterns. They are checked only for literals. A value of type `string` does not fit.',
    'Four built-in types change the case: `Uppercase`, `Lowercase`, `Capitalize` and `Uncapitalize`.',
    'With `infer`, texts can be taken apart. The first placeholder takes as little as possible, and the last the rest.',
    '`${number}` accepts everything that can be written as a number, such as "1.5", "1e3" and even "12 " with a space.',
  ],
  syntax: [
    {
      title: 'Patterns and combinations',
      level: 'beginner',
      language: 'typescript',
      code: `type Pixels = \`\${number}px\`;
const width: Pixels = '12px';
// @ts-expect-error  Type '"wide"' is not assignable
const wrong: Pixels = 'wide';

type Side = 'top' | 'bottom';
type Margin = \`margin-\${Side}\`;                       // 'margin-top' | 'margin-bottom'

type EventName = 'click' | 'focus';
type Handler = \`on\${Capitalize<EventName>}\`;          // 'onClick' | 'onFocus'

type Route = \`/\${string}\`;                            // begins with a slash
type Version = \`v\${number}.\${number}\`;

type Split<S extends string> = S extends \`\${infer Head}-\${infer Tail}\` ? [Head, ...Split<Tail>] : [S];
type Parts = Split<'a-b-c'>;                           // ['a', 'b', 'c']`,
    },
  ],
  examples: [
    {
      title: 'Typed CSS values',
      level: 'beginner',
      language: 'typescript',
      filename: 'css.ts',
      code: `type Unit = 'px' | 'rem' | '%';
type Length = 0 | \`\${number}\${Unit}\`;

function setWidth(value: Length): string {
  return 'width: ' + value;
}
console.log(setWidth('12px'), '|', setWidth('1.5rem'), '|', setWidth(0));

// @ts-expect-error  Argument of type '"12"' is not assignable to parameter of type 'Length'
void (() => setWidth('12'));
// @ts-expect-error  Argument of type '"widepx"' is not assignable
void (() => setWidth('widepx'));
void (() => setWidth('12 px'));            // accepted, although it is invalid CSS

// A composed text keeps the pattern with "as const"
const size = 4;
console.log(setWidth(\`\${size * 4}px\` as const));

// Values from outside must be checked
const isLength = (value: string): value is Exclude<Length, 0> => /^-?\\d+(\\.\\d+)?(px|rem|%)$/.test(value);
const input: string = '50%';
console.log(isLength(input) ? setWidth(input) : 'invalid');`,
      output: `width: 12px | width: 1.5rem | width: 0
width: 16px
width: 50%`,
      runnable: true,
      steps: [
        '`Length` is the number 0 or a number with a unit.',
        'A missing unit is reported while writing. A space is not: `${number}` accepts every text that `Number()` can convert, and "12 " is one of them.',
        'A template literal in the code has the type `string`. If a pattern is expected or `as const` stands there, the pattern is kept.',
        'A normal `string` does not fit, even if it has the right form. So a check at run time is needed.',
      ],
    },
    {
      title: 'Typed event names',
      level: 'intermediate',
      language: 'typescript',
      filename: 'events.ts',
      code: `interface Course { title: string; price: number; }

type ChangeEvent<T> = \`\${keyof T & string}Changed\`;
type Listener<T, E> = E extends \`\${infer K}Changed\` ? (K extends keyof T ? (value: T[K]) => void : never) : never;

function watch<T extends object>(object: T) {
  const listeners = new Map<string, ((value: never) => void)[]>();
  const proxy = new Proxy(object, {
    set(target, key, value, receiver) {
      const done = Reflect.set(target, key, value, receiver);
      for (const listener of listeners.get(String(key) + 'Changed') ?? []) listener(value as never);
      return done;
    },
  });
  return {
    value: proxy,
    on<E extends ChangeEvent<T>>(event: E, listener: Listener<T, E>): void {
      listeners.set(event, [...(listeners.get(event) ?? []), listener as (value: never) => void]);
    },
  };
}

const course = watch<Course>({ title: 'CSS', price: 499 });
course.on('priceChanged', (price) => console.log('new price', price.toFixed(2)));
course.on('titleChanged', (title) => console.log('new title', title.toUpperCase()));
course.value.price = 399;
course.value.title = 'css grid';

// @ts-expect-error  '"priceChange"' is not assignable to '"titleChanged" | "priceChanged"'
void (() => course.on('priceChange', () => {}));`,
      output: `new price 399.00
new title CSS GRID`,
      runnable: true,
      steps: [
        '`ChangeEvent<Course>` is `"titleChanged" | "priceChanged"`.',
        '`Listener` takes the name out of the event with `infer` and looks up the type of the property.',
        'So `price` is a number and `title` a text, without any annotation.',
        'A typing mistake in the event name would never fire in JavaScript. Here it is reported.',
      ],
    },
    {
      title: 'Taking apart and converting texts',
      level: 'advanced',
      language: 'typescript',
      filename: 'convert.ts',
      code: `type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const expectTrue = <T extends true>(): T | void => {};

// snake_case → camelCase, for names and whole objects
type Camel<S extends string> = S extends \`\${infer Head}_\${infer Tail}\` ? \`\${Head}\${Capitalize<Camel<Tail>>}\` : S;
type CamelKeys<T> = T extends readonly (infer E)[] ? CamelKeys<E>[]
  : T extends object ? { [K in keyof T as K extends string ? Camel<K> : K]: CamelKeys<T[K]> } : T;

expectTrue<Equal<Camel<'created_at'>, 'createdAt'>>();
expectTrue<Equal<Camel<'is_very_long_name'>, 'isVeryLongName'>>();

const toCamel = (text: string) => text.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
function camelKeys<T>(value: T): CamelKeys<T> {
  const convert = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(convert)
    : typeof v === 'object' && v !== null
      ? Object.fromEntries(Object.entries(v).map(([key, inner]) => [toCamel(key), convert(inner)]))
      : v;
  return convert(value) as CamelKeys<T>;
}
const user = camelKeys({ user_name: 'asha', last_orders: [{ order_id: 7 }] });
console.log(user, user.lastOrders[0]?.orderId);

// Numbers out of texts
type ToNumber<S extends string> = S extends \`\${infer N extends number}\` ? N : never;
expectTrue<Equal<ToNumber<'42'>, 42>>();

// The number of combinations grows quickly
type Tone = 'info' | 'warning' | 'error'; type Size = 'sm' | 'md' | 'lg'; type State = 'on' | 'off';
type ClassName = \`badge-\${Tone}-\${Size}-\${State}\`;            // 3 × 3 × 2 = 18
const name: ClassName = 'badge-info-sm-on';
console.log(name.split('-').length);`,
      output: `{ userName: 'asha', lastOrders: [ { orderId: 7 } ] } 7
4`,
      runnable: true,
      steps: [
        '`Camel` cuts at the first underscore, capitalises the rest and calls itself again.',
        '`CamelKeys` applies this to all keys, also in nested objects and lists.',
        'The function `camelKeys` does the same at run time. Type and code must agree, which only tests can secure.',
        '`infer N extends number` converts the text "42" to the number type 42.',
        'Such types suit a general API layer. For a few fields, a conversion by hand is clearer.',
      ],
    },
  ],
  lineByLine: [
    { code: '`${number}px`', note: 'Any number followed by "px".' },
    { code: 'Capitalize<EventName>', note: 'Changes the first letter to a capital.' },
    { code: 'E extends `${infer K}Changed`', note: 'Cuts off the ending and names the rest.' },
    { code: 'keyof T & string', note: 'Only text keys, since templates accept no symbols.' },
  ],
  realWorld: [
    'Types for Tailwind-like variants, CSS variables (`--${string}`) and test ids use such patterns.',
    'Typed routers derive the parameters from "/users/:id".',
    'Node.js and other libraries describe event names and identifiers such as `node:${string}` in this way.',
  ],
  mistakes: [
    { mistake: 'Describing complicated formats such as email addresses completely.', fix: 'Use a check at run time and a branded type.' },
    { mistake: 'Multiplying large unions.', fix: 'Use `${string}` for parts that need no check.' },
    { mistake: 'Passing a `string` where a pattern is expected.', fix: 'Check it with a type guard.' },
    { mistake: 'Believing that the type converts the text.', fix: '`Uppercase<"a">` only changes the type. At run time `toUpperCase()` is necessary.' },
    { mistake: 'Deep recursion over long texts.', fix: 'The depth is limited. Keep such types for short names.' },
  ],
  bestPractices: [
    'Use them for names with a simple, fixed structure.',
    'Keep the number of combinations small.',
    'Place type and conversion function directly next to each other.',
    'Test both with the same examples.',
    'Prefer an object with fields to a text that must be taken apart.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a template literal type?', answer: 'A type that describes texts by a pattern, such as `` `${number}px` `` or `` `on${Capitalize<Event>}` ``. The compiler checks literals against it. With unions, all combinations arise. It has no effect at run time.' },
    { level: 'beginner', question: 'Which built-in types change the case of string literals?', answer: '`Uppercase`, `Lowercase`, `Capitalize` and `Uncapitalize`. `Capitalize<"click">` is `"Click"`. They change only types. For the value itself, you still need functions such as `toUpperCase()`.' },
    { level: 'intermediate', question: 'What happens when you insert unions into a template literal type?', answer: 'All combinations are formed: `` `${"a" | "b"}-${"x" | "y"}` `` gives four texts. This is practical for variants, but the number multiplies with each part. Very large unions slow down the compiler or lead to an error. Then replace a part with `${string}`.' },
    { level: 'intermediate', question: 'Why is a variable of type string not assignable to `${number}px`?', answer: '`string` can contain any text, so the compiler cannot guarantee the pattern. Only literals and values with a suitable pattern type fit. A text from outside must be checked with a type guard, for example with a regular expression, whose result type is `value is ...`.' },
    { level: 'advanced', question: 'How does inference work in template literal types with several placeholders?', answer: 'In `${infer A}-${infer B}`, `A` takes the text up to the first separator, as short as possible, and `B` the entire rest. If two placeholders stand directly next to each other, the first takes exactly one character. With recursion over the rest, texts can be divided completely. With `infer N extends number`, the part is converted to a number literal if the spelling is exactly reversible.' },
    { level: 'scenario', question: 'Event handlers named "onPriceChnage" were never called, and nobody noticed for weeks. How do types help here?', answer: 'Derive the permitted names from the data: `` type Handlers<T> = { [K in keyof T & string as `on${Capitalize<K>}Change`]?: (value: T[K]) => void } ``. The compiler then reports the typing mistake and gives the parameter the right type. Let objects with handlers be passed directly or check them with `satisfies`, so that unknown names are noticed. In addition write a test that triggers the event. For templates in Angular, `output()` already does this.' },
    { level: 'production', question: 'Would you type an API client so that snake_case keys are converted to camelCase in the types?', answer: 'It is possible, and with one general function it saves manual work. But consider: type and conversion must agree exactly, also for digits, abbreviations and double underscores. Searching for a field name across back end and front end becomes harder, and errors are more difficult to read. Alternatives are generated types with the original names or a serializer on the server that already delivers camelCase. If you choose the conversion, do it in one place, test it with real responses, and do not convert dictionaries whose keys are data.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Colours', task: 'Write a type for hex colours beginning with "#" and one for `rgb(…)`.', expected: 'You can explain why the type cannot check the number of digits sensibly.' },
    { level: 'intermediate', title: 'Permissions', task: 'Derive types such as "course:read" from resources and actions.', expected: 'A function `can(permission)` accepts only valid combinations.' },
    { level: 'advanced', title: 'Placeholders', task: 'Type `t("Hello {name}", { name })`, so that all placeholders are required.', expected: 'A text without placeholders needs no second argument.' },
  ],
  quiz: [
    { question: 'How many texts does `${"a" | "b"}${1 | 2 | 3}` describe?', options: ['2', '3', '5', '6'], answer: 3, explanation: 'All combinations: 2 × 3.' },
    { question: 'What is Capitalize<"click">?', options: ['"CLICK"', '"Click"', 'string', '"click"'], answer: 1, explanation: 'Only the first letter is changed.' },
    { question: 'Does a value of type string fit `/${string}`?', options: ['Yes', 'No', 'Only if it is const', 'Only at run time'], answer: 1, explanation: 'The compiler does not know whether the text begins with a slash.' },
  ],
  diagrams: [],
};
