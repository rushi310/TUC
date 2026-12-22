import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'conditional-types',
  title: 'Conditional Types',
  level: 'advanced',
  minutes: 30,
  summary: 'An if for types: T extends U ? X : Y, pulling out parts with infer, and what happens when a union is put in.',

  definition: [
    'A conditional type chooses between two types: `T extends U ? X : Y`. If T is assignable to U, the result is X, otherwise Y.',
    'With `infer`, you give a name to a part of the type being examined and can then use it.',
  ],
  why: [
    'The type of a result often depends on the type of the input. Overloads can express only a few fixed cases.',
    'Many utility types such as `ReturnType`, `Exclude` and `Awaited` are conditional types.',
  ],
  internals: [
    'If a bare type parameter stands before `extends`, the condition is applied to each member of a union separately. This is called distribution.',
    'Square brackets prevent distribution: `[T] extends [U]`.',
    'With `never`, a distributive condition always gives `never`, because the union has no members. The test for `never` is therefore `[T] extends [never]`.',
    '`any` gives the union of both branches.',
    '`infer` may have a condition: `infer N extends number`. In the same condition, several `infer` are possible.',
    'In a generic function, the compiler usually cannot decide the condition. The body therefore needs an assertion or overloads.',
  ],
  syntax: [
    {
      title: 'Condition, infer, distribution',
      level: 'beginner',
      language: 'typescript',
      code: `type IsString<T> = T extends string ? true : false;
type A = IsString<'a'>;                              // true
type B = IsString<5>;                                // false

type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
type C = ElementOf<string[]>;                        // string

type ResultOf<F> = F extends (...args: never[]) => infer R ? R : never;
type D = ResultOf<() => Promise<number>>;            // Promise<number>

type ToArray<T> = T extends unknown ? T[] : never;   // distributed
type E1 = ToArray<string | number>;                  // string[] | number[]
type ToArrayOnce<T> = [T] extends [unknown] ? T[] : never;
type F1 = ToArrayOnce<string | number>;              // (string | number)[]

type IsNever<T> = [T] extends [never] ? true : false;`,
    },
  ],
  examples: [
    {
      title: 'Checking types with types',
      level: 'beginner',
      language: 'typescript',
      filename: 'check.ts',
      code: `// Equal<A, B> is only fulfilled if both types fit in both directions
type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const expectTrue = <T extends true>(): T | void => {};

type Label<T> = T extends number ? 'number' : T extends string ? 'text' : 'other';
expectTrue<Equal<Label<5>, 'number'>>();
expectTrue<Equal<Label<'a'>, 'text'>>();
expectTrue<Equal<Label<boolean>, 'other'>>();
// @ts-expect-error  Type 'false' does not satisfy the constraint 'true'
expectTrue<Equal<Label<'a'>, 'number'>>();

// The same question at run time needs normal code
function label<T>(value: T): Label<T> {
  const result = typeof value === 'number' ? 'number' : typeof value === 'string' ? 'text' : 'other';
  return result as Label<T>;
}
const a: 'number' = label(5);
const b: 'text' = label('x');
console.log(a, b, label(true));`,
      output: 'number text other',
      runnable: true,
      steps: [
        '`Label` is an `if … else if … else` for types.',
        '`expectTrue` is a type test: if a claim is wrong, the program does not compile.',
        'Types do not decide anything at run time. The function needs its own checks.',
        'The assertion `as Label<T>` connects both. The compiler cannot prove it here, so keep such places small and test them.',
      ],
    },
    {
      title: 'Taking types apart with infer',
      level: 'intermediate',
      language: 'typescript',
      filename: 'infer.ts',
      code: `type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const expectTrue = <T extends true>(): T | void => {};

type First<T extends readonly unknown[]> = T extends readonly [infer F, ...unknown[]] ? F : undefined;
type Unwrap<T> = T extends Promise<infer V> ? Unwrap<V> : T;
type PropsOf<F> = F extends (props: infer P) => unknown ? P : never;
type RouteParams<P extends string> =
  P extends \`\${string}:\${infer Name}/\${infer Rest}\` ? Name | RouteParams<Rest>
  : P extends \`\${string}:\${infer Name}\` ? Name : never;

expectTrue<Equal<First<[string, number]>, string>>();
expectTrue<Equal<First<[]>, undefined>>();
expectTrue<Equal<Unwrap<Promise<Promise<number>>>, number>>();
expectTrue<Equal<PropsOf<(props: { title: string }) => void>, { title: string }>>();
expectTrue<Equal<RouteParams<'/courses/:courseId/lessons/:lessonId'>, 'courseId' | 'lessonId'>>();

function link<P extends string>(path: P, params: Record<RouteParams<P>, string | number>): string {
  return path.replace(/:(\\w+)/g, (_, name: string) =>
    encodeURIComponent(String((params as Record<string, string | number>)[name])));
}
console.log(link('/courses/:courseId/lessons/:lessonId', { courseId: 'css', lessonId: 7 }));
// @ts-expect-error  Property 'lessonId' is missing
void (() => link('/courses/:courseId/lessons/:lessonId', { courseId: 'css' }));`,
      output: '/courses/css/lessons/7',
      runnable: true,
      steps: [
        '`infer F` gives the first item of the tuple a name.',
        '`Unwrap` calls itself until no promise is left. `Awaited` does the same more thoroughly.',
        '`RouteParams` takes a path apart at compile time and collects the names after the colon.',
        'So `link` knows which parameters are necessary for each path.',
        'Values are encoded, so that a slash in an id does not change the path.',
      ],
    },
    {
      title: 'Distribution and its traps',
      level: 'advanced',
      language: 'typescript',
      filename: 'distribution.ts',
      code: `type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const expectTrue = <T extends true>(): T | void => {};

// Exclude rebuilt: each member is tested separately
type MyExclude<T, U> = T extends U ? never : T;
expectTrue<Equal<MyExclude<'a' | 'b' | 'c', 'a' | 'c'>, 'b'>>();

// Trap 1: boolean is true | false
type Wrap<T> = T extends unknown ? { value: T } : never;
expectTrue<Equal<Wrap<boolean>, { value: true } | { value: false }>>();

// Trap 2: never disappears
type IsNeverWrong<T> = T extends never ? true : false;
type IsNever<T> = [T] extends [never] ? true : false;
expectTrue<Equal<IsNeverWrong<never>, never>>();
expectTrue<IsNever<never>>();

// Use: one event type per entry of a table
interface Events { login: { user: string }; logout: undefined; }
type Args<K extends keyof Events> = [Events[K]] extends [undefined] ? [] : [data: Events[K]];
type AnyEvent = { [K in keyof Events]: { type: K; args: Args<K> } }[keyof Events];

class Bus {
  readonly #handlers = new Map<string, ((data: unknown) => void)[]>();
  on<K extends keyof Events>(type: K, handler: (data: Events[K]) => void): void {
    const list = this.#handlers.get(type) ?? [];
    list.push(handler as (data: unknown) => void);
    this.#handlers.set(type, list);
  }
  emit<K extends keyof Events>(type: K, ...args: Args<K>): number {
    const list = this.#handlers.get(type) ?? [];
    for (const handler of list) handler(args[0]);
    return list.length;
  }
}
const bus = new Bus();
bus.on('login', ({ user }) => console.log('welcome', user));
bus.emit('login', { user: 'Asha' });
console.log('listeners for logout:', bus.emit('logout'));
// @ts-expect-error  Expected 2 arguments, but got 1
void (() => bus.emit('login'));

const example: AnyEvent = { type: 'logout', args: [] };
console.log(example.type);`,
      output: `welcome Asha
listeners for logout: 0
logout`,
      runnable: true,
      steps: [
        '`MyExclude` tests "a", "b" and "c" one by one and replaces hits by `never`, which disappears.',
        'For `boolean` there are suddenly two results, since it is a union.',
        'With `never` there is nothing to distribute, so the result is `never`. The brackets prevent it.',
        'In `Args`, the brackets ensure that the whole data type is tested and not each part.',
        '`emit` demands data for "login" and none for "logout".',
      ],
    },
  ],
  lineByLine: [
    { code: 'T extends U ? X : Y', note: 'Read: if T fits U, then X, otherwise Y.' },
    { code: 'Promise<infer V>', note: 'Recognises a promise and names its content.' },
    { code: '[T] extends [never]', note: 'The brackets switch off distribution.' },
    { code: 'T extends unknown ? … : never', note: 'Always true, but distributes over the union.' },
  ],
  realWorld: [
    '`Awaited`, `ReturnType`, `Parameters` and `NonNullable` are defined in this way or similarly.',
    'Typed routers, ORMs such as Prisma and Drizzle, and form libraries use them heavily.',
    'In application code they are rarely necessary. Libraries need them so that applications remain simple.',
  ],
  mistakes: [
    { mistake: 'Forgetting distribution.', fix: 'Use brackets if the union should be examined as a whole.' },
    { mistake: 'Solving with a condition what an overload or union can do.', fix: 'Choose the simplest form.' },
    { mistake: 'Believing that the condition is checked at run time.', fix: 'Types disappear. Write the check in the code as well.' },
    { mistake: 'Testing `T extends never`.', fix: 'Write `[T] extends [never]`.' },
    { mistake: 'Endless recursion: "Type instantiation is excessively deep".', fix: 'Add an end condition or limit the depth.' },
  ],
  bestPractices: [
    'Name each step and write an example in a comment.',
    'Write type tests for right and wrong cases.',
    'Keep assertions in the implementation to one line.',
    'Return `never` or a speaking error type for invalid input.',
    'Think of readers: clear code is worth more than a clever type.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a conditional type?', answer: 'A type that depends on a condition: `T extends string ? "text" : "other"`. If `T` is assignable to `string`, the first branch applies, otherwise the second. It is evaluated by the compiler and has no effect at run time.' },
    { level: 'beginner', question: 'What does "extends" mean in a conditional type?', answer: 'It asks whether a type is assignable to another: "does T fit U?". It has nothing to do with the inheritance of classes. `"a" extends string` is true, because each "a" is also a string. `string extends "a"` is false.' },
    { level: 'intermediate', question: 'What does the infer keyword do?', answer: 'It declares a type variable within the condition, which takes over a part of the type examined. `T extends Promise<infer V> ? V : T` gives the content of a promise. `ReturnType` uses it for the result of a function. `infer` is allowed only in the part after `extends`.' },
    { level: 'intermediate', question: 'What are distributive conditional types?', answer: 'If a bare type parameter is examined and a union is put in, the condition is applied to each member separately and the results are united. Thus `Exclude` works. If the union should be examined as a whole, write `[T] extends [U]`. This also affects `boolean`, which is `true | false`.' },
    { level: 'advanced', question: 'Why does a function returning a conditional type usually need an assertion?', answer: 'While checking the body, `T` is unknown, so the compiler postpones the condition. A check such as `typeof value === "string"` narrows the variable, but not the type parameter. So no concrete value is recognised as assignable. You help yourself with one assertion at the end or with overloads, whose implementation is more loosely checked. Newer versions are improving this step by step for simple forms. Tests must secure the assertion.' },
    { level: 'scenario', question: 'A colleague wrote a 40-line conditional type that nobody can maintain. How do you proceed?', answer: 'First write type tests for the cases that are really used, so that the behaviour is fixed. Then look at what callers need: often three overloads, a table from key to type with indexed access, or separate functions are enough. If it must remain, split it into named steps with examples. Check the checking time before and after. Agree in the team where such types are appropriate, for example only in shared libraries.' },
    { level: 'production', question: 'How do you test and document complex types in a library?', answer: 'With type tests that run in CI: `expectTypeOf` from Vitest or `tsd`, and `@ts-expect-error` for calls that must be refused. Test also `any`, `never`, unions and optional values. Check against the lowest and the newest supported TypeScript version, since inference changes. Documentation shows examples of use and not the type itself. Make sure that messages are understandable, for example by returning a type with an explanatory text in the error case. Watch `--extendedDiagnostics` for regressions.' },
  ],
  assignments: [
    { level: 'beginner', title: 'IsArray', task: 'Write `IsArray<T>` and test it with five types.', expected: 'Readonly arrays and tuples are also recognised.' },
    { level: 'intermediate', title: 'Flatten', task: 'Write `Flatten<T>` that removes one level of an array, and a function for it.', expected: '`Flatten<string[][]>` is `string[]`, and other types remain unchanged.' },
    { level: 'advanced', title: 'Query string', task: 'Write a type that makes an object type from "a=1&b=2" with the keys "a" and "b".', expected: 'Type tests for an empty text, one and several parameters.' },
  ],
  quiz: [
    { question: 'What is "T extends string ? 1 : 2" for T = "a" | 5?', options: ['1', '2', '1 | 2', 'never'], answer: 2, explanation: 'The condition is distributed over both members.' },
    { question: 'Where may infer stand?', options: ['Anywhere', 'In the part after extends', 'In the else branch', 'In interfaces'], answer: 1, explanation: 'It names a part of the pattern being compared.' },
    { question: 'How do you test a type for never?', options: ['T extends never', '[T] extends [never]', 'T === never', 'never extends T'], answer: 1, explanation: 'Without brackets, the empty union is distributed and the result is never.' },
  ],
  diagrams: [],
};
