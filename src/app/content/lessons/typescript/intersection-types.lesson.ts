import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'intersection-types',
  title: 'Intersection Types',
  level: 'intermediate',
  minutes: 20,
  summary: 'Combining several types into one with &, what happens with contradictions, and when extends is the better choice.',

  definition: [
    'An intersection type combines several types: `A & B`. A value must fulfil all of them at the same time.',
    'For objects this means that it has the properties of both.',
  ],
  why: [
    'Small building blocks, such as "has an id" or "has dates", can be put together as needed.',
    'You can extend a type from a library or a type parameter without changing it.',
  ],
  internals: [
    'The name can be confusing. The set of permitted values becomes smaller, but the number of known properties becomes larger.',
    'If the same property occurs in both, its types are also combined with `&`. `number & string` is `never`.',
    'If the contradiction concerns a distinguishing literal field, the whole type becomes `never`.',
    '`&` binds more strongly than `|`. `A | B & C` is read as `A | (B & C)`. An intersection with a union is distributed: `(A | B) & C` equals `(A & C) | (B & C)`.',
    'An intersection of functions behaves like overloads.',
    'With primitives, `string & { readonly brand: … }` creates a branded type: a text with a mark that exists only for the compiler.',
  ],
  syntax: [
    {
      title: 'Combining types',
      level: 'beginner',
      language: 'typescript',
      code: `type HasId = { id: number };
type HasDates = { createdAt: Date; updatedAt: Date };
type Course = { title: string };

type StoredCourse = HasId & HasDates & Course;

function withId<T extends object>(value: T, id: number): T & HasId {
  return { ...value, id };
}
const course = withId({ title: 'CSS' }, 1);
course.title;                          // from T
course.id;                             // from HasId

type Impossible = string & number;     // never
type Shape = ({ kind: 'circle'; r: number } | { kind: 'square'; a: number }) & { color: string };`,
    },
  ],
  examples: [
    {
      title: 'Putting building blocks together',
      level: 'beginner',
      language: 'typescript',
      filename: 'blocks.ts',
      code: `type Timestamps = { createdAt: string };
type Owned = { ownerId: number };
type Note = { text: string };

type StoredNote = Note & Owned & Timestamps;

const note: StoredNote = { text: 'Learn TypeScript', ownerId: 7, createdAt: '2026-12-01' };

const isMine = (item: Owned, userId: number) => item.ownerId === userId;
const age = (item: Timestamps) => item.createdAt.slice(0, 4);
console.log(isMine(note, 7), age(note), note.text);

// @ts-expect-error  Property 'ownerId' is missing
const incomplete: StoredNote = { text: 'x', createdAt: '2026-12-01' };
console.log(Object.keys(incomplete).length);`,
      output: `true 2026 Learn TypeScript
2`,
      runnable: true,
      steps: [
        'Each block describes one ability.',
        '`StoredNote` has all three, so it must contain all the properties.',
        'Functions ask only for the block they need. So `isMine` works with everything that has an owner.',
        'A missing property is reported.',
      ],
    },
    {
      title: 'Contradictions, and extends in comparison',
      level: 'intermediate',
      language: 'typescript',
      filename: 'conflicts.ts',
      code: `type A = { id: number; tag: string };
type B = { id: string; tag: 'new' | 'old' };
type Both = A & B;

// id: never, tag: 'new' | 'old'
const tag: Both['tag'] = 'new';
// @ts-expect-error  Type 'number' is not assignable to type 'never'
const id: Both['id'] = 5;
console.log(tag, id);

// interface reports the contradiction at once
interface Base { id: number; }
// @ts-expect-error  Types of property 'id' are incompatible
interface Child extends Base { id: string; }

// Overwriting deliberately: first remove, then add
type Overwrite<T, U> = Omit<T, keyof U> & U;
type ApiUser = { id: string; name: string; birthday: string };
type User = Overwrite<ApiUser, { birthday: Date }>;
const toUser = (api: ApiUser): User => ({ ...api, birthday: new Date(api.birthday) });
console.log(toUser({ id: '1', name: 'Asha', birthday: '2004-05-01' }).birthday.getUTCFullYear());

// At run time, spread decides: the last one wins
const merge = <T extends object, U extends object>(a: T, b: U): T & U => ({ ...a, ...b });
const merged = merge({ value: 1 }, { value: 'one' });
console.log(typeof merged.value);          // the type claims: never`,
      output: `new 5
2004
string`,
      runnable: true,
      steps: [
        'For `tag`, the narrower type remains. For `id`, no value is possible.',
        'An interface finds the mistake immediately at the declaration.',
        '`Overwrite` removes the old properties and adds the new ones. This is the right way to exchange a type.',
        'The function `merge` promises `T & U`, which is wrong for equal names. `Overwrite<T, U>` would be the honest result type.',
      ],
    },
    {
      title: 'Branded types and extending functions',
      level: 'advanced',
      language: 'typescript',
      filename: 'branded.ts',
      code: `declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

type UserId = Brand<string, 'UserId'>;
type OrderId = Brand<string, 'OrderId'>;

// The only place at which a UserId is created, with a check
function toUserId(text: string): UserId {
  if (!/^u_\\d+$/.test(text)) throw new TypeError('invalid user id: ' + text);
  return text as UserId;
}
const loadUser = (id: UserId) => 'user ' + id.toUpperCase();
console.log(loadUser(toUserId('u_7')));
// @ts-expect-error  Type 'string' is not assignable to type 'UserId'
void (() => loadUser('u_7'));
// @ts-expect-error  Type '"OrderId"' is not assignable to type '"UserId"'
void ((order: OrderId) => loadUser(order));

// A function with additional properties
type Cached<F extends (key: string) => unknown> = F & { clear(): void; readonly size: number };
function cached<R>(fn: (key: string) => R): Cached<(key: string) => R> {
  const store = new Map<string, R>();
  const call = (key: string): R => {
    if (!store.has(key)) store.set(key, fn(key));
    return store.get(key) as R;
  };
  return Object.defineProperties(call, {
    clear: { value: () => store.clear() },
    size: { get: () => store.size },
  }) as Cached<(key: string) => R>;
}
const length = cached((text) => text.length);
console.log(length('abc') + length('abc'), length.size);
length.clear();
console.log(length.size);

// Distribution over a union
type Shape = ({ kind: 'circle'; r: number } | { kind: 'square'; a: number }) & { color: string };
const area = (s: Shape) => s.color + ' ' + (s.kind === 'circle' ? Math.round(Math.PI * s.r ** 2) : s.a ** 2);
console.log(area({ kind: 'square', a: 3, color: 'red' }));`,
      output: `user U_7
6 1
0
red 9`,
      runnable: true,
      steps: [
        'A `UserId` is a normal text at run time. The mark exists only for the compiler.',
        'So a user id and an order id cannot be mixed up, and unchecked texts are refused.',
        '`F & { clear(): void }` describes a function that also has properties.',
        'The last type adds a colour to each member of the union. The distinguishing field still works.',
      ],
    },
  ],
  lineByLine: [
    { code: 'T & HasId', note: 'Everything that T has, plus an id.' },
    { code: 'Omit<T, keyof U> & U', note: 'Replaces properties instead of creating a contradiction.' },
    { code: 'unique symbol', note: 'A mark that no other code can create by accident.' },
    { code: '(A | B) & C', note: 'Use brackets, because & binds more strongly.' },
  ],
  realWorld: [
    'Express combines its request types with your own data in this way.',
    'Types for component properties in React are often `ButtonHTMLAttributes & { variant: … }`.',
    'Branded types are used for money, ids and checked input such as "cleaned HTML". Angular uses a similar idea for `SafeHtml`.',
  ],
  mistakes: [
    { mistake: 'Reading `&` as "only the common properties".', fix: 'The result has all the properties of both.' },
    { mistake: 'Overwriting a property with `&`.', fix: 'Remove it first with `Omit`.' },
    { mistake: 'Large object hierarchies with `&`.', fix: 'Use `interface … extends`.' },
    { mistake: 'Claiming `T & U` for merged objects.', fix: 'With equal names this is wrong. Use `Omit<T, keyof U> & U`.' },
    { mistake: 'Branded types with `as` all over the code.', fix: 'Create them in exactly one checking function.' },
  ],
  bestPractices: [
    'Use `&` for type parameters, unions and small blocks.',
    'Use `extends` for fixed object hierarchies.',
    'Give combined types a name.',
    'Let functions ask for small blocks.',
    'Check the result in the editor if something becomes `never` unexpectedly.',
  ],
  interview: [
    { level: 'beginner', question: 'What is an intersection type?', answer: 'It combines types with `&`. A value must fulfil all of them. With `{ id: number } & { name: string }` an object needs both properties. It is used to put small types together.' },
    { level: 'beginner', question: 'What is the difference between | and & in types?', answer: '`A | B` means that a value is one or the other, so only the common properties can be used without a check. `A & B` means that it is both, so all properties of A and B are available.' },
    { level: 'intermediate', question: 'What happens if both parts of an intersection contain the same property with different types?', answer: 'The types of the property are also combined with `&`. `string & "a"` gives `"a"`. `string & number` gives `never`, so no object can be created. No error appears at the declaration. With `interface extends`, the contradiction would be reported immediately.' },
    { level: 'intermediate', question: 'How do you replace the type of one property in an existing type?', answer: 'With `Omit<T, "birthday"> & { birthday: Date }`. First the property is removed, then added with the new type. `T & { birthday: Date }` alone would give `string & Date`. With interfaces, `interface User extends Omit<ApiUser, "birthday"> { birthday: Date }` is possible.' },
    { level: 'advanced', question: 'What are branded types, and which problem do they solve?', answer: 'TypeScript compares structures, so `type UserId = string` and `type OrderId = string` are interchangeable. A brand adds a property that exists only in the type: `string & { readonly [brand]: "UserId" }`. Such a value can be created only through a checking function with an assertion. So ids, currencies or checked input cannot be mixed up, without any cost at run time.' },
    { level: 'scenario', question: 'After combining two library types, a property has the type "never", and nothing can be assigned. How do you proceed?', answer: 'Look at the property in both types: they contradict each other, for example `size: string` and `size: number`. Decide which is valid, remove the other with `Omit`, and then combine. If neither should win, rename one or nest both objects. Check in which versions the packages are installed, since sometimes the same type exists twice. Write the new type in one place, with a comment.' },
    { level: 'production', question: 'Where would you use branded types in a payment system, and where not?', answer: 'For values that must not be mixed up and that cross many functions: `Paise`, `AccountId`, `Iban`, and for checked data such as `VerifiedSignature`. They are created at the borders after a check. For values used only locally they are unnecessary. Observe that calculations such as `a + b` return a normal `number`, so small functions for adding are needed, and that the brand is lost with JSON. Explain the pattern in the documentation, so that nobody circumvents it with `as`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build blocks', task: 'Form types for a blog article and a comment from the blocks id, author and dates.', expected: 'A function for sorting by date works for both.' },
    { level: 'intermediate', title: 'Overwrite', task: 'Change three date fields of an API type from text to `Date` and write the conversion.', expected: 'A forgotten field is reported by the compiler.' },
    { level: 'advanced', title: 'Currencies', task: 'Write branded types for rupees and dollars with an addition that accepts only equal currencies.', expected: 'Mixing both is refused, and the conversion needs an exchange rate.' },
  ],
  quiz: [
    { question: 'What does a value of type A & B have?', options: ['Only common properties', 'All properties of A and B', 'Either A or B', 'No properties'], answer: 1, explanation: 'It must fulfil both types.' },
    { question: 'What is string & "a"?', options: ['string', '"a"', 'never', 'An error'], answer: 1, explanation: 'Every "a" is also a string, so the narrower type remains.' },
    { question: 'How is A | B & C read?', options: ['(A | B) & C', 'A | (B & C)', 'From left to right', 'It is not allowed'], answer: 1, explanation: '& binds more strongly than |.' },
  ],
  diagrams: [],
};
