import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'functions',
  title: 'TypeScript Functions',
  level: 'beginner',
  minutes: 30,
  summary: 'Describing functions as types, overloads for several ways of calling, the type of this, and what void means for callbacks.',

  definition: [
    'A function type describes parameters and result: `(a: number, b: number) => number`. Any function with a suitable signature fits.',
    'An overload gives a function several signatures, so that the result type depends on the arguments.',
  ],
  why: [
    'Functions are passed on constantly: as callbacks, handlers and strategies. With a type, both sides know what to expect.',
    'The compiler checks number, order and kind of the arguments at every call.',
  ],
  internals: [
    'In a function type, the names of the parameters serve only as documentation. Only their position and type count.',
    'A function with fewer parameters fits a type with more: `[1, 2].map(() => 0)` is allowed, because additional arguments can be ignored.',
    'The other way round, a function that demands more than it receives does not fit.',
    'With overloads, only the signatures above are visible to callers. The implementation signature below is internal. TypeScript takes the first signature that fits.',
    'A parameter named `this` at the first position is not a real parameter. It only says which object the function must be called on, and is removed.',
    'A result type `void` in a callback type accepts every result. A declared function with `: void`, on the other hand, must not return a value.',
  ],
  syntax: [
    {
      title: 'Function types and overloads',
      level: 'beginner',
      language: 'typescript',
      code: `type Compare = (a: number, b: number) => number;
const ascending: Compare = (a, b) => a - b;              // a and b are inferred

interface Formatter {                                     // a function with a property
  (value: number): string;
  currency: string;
}
const format: Formatter = Object.assign((v: number) => '₹' + v, { currency: 'INR' });

// Overloads
function parse(value: string): string[];
function parse(value: string[]): string;
function parse(value: string | string[]): string | string[] {
  return typeof value === 'string' ? value.split(',') : value.join(',');
}

function onClick(this: HTMLButtonElement, event: MouseEvent): void {
  this.disabled = true;
}

type AsyncLoader<T> = (id: number) => Promise<T>;
type Constructor<T> = new (...args: string[]) => T;`,
    },
  ],
  examples: [
    {
      title: 'Functions as parameters',
      level: 'beginner',
      language: 'typescript',
      filename: 'callbacks.ts',
      code: `interface Course { title: string; price: number; }
type Condition = (course: Course) => boolean;

function select(courses: readonly Course[], condition: Condition): string[] {
  return courses.filter(condition).map((course) => course.title);
}

const courses: Course[] = [
  { title: 'CSS', price: 499 },
  { title: 'Java', price: 1999 },
  { title: 'Git', price: 0 },
];

const isFree: Condition = (course) => course.price === 0;
const cheaperThan = (limit: number): Condition => (course) => course.price < limit;

console.log(select(courses, isFree));
console.log(select(courses, cheaperThan(1000)));
console.log(select(courses, () => true).length);

// @ts-expect-error  Type 'string' is not assignable to type 'boolean'
select(courses, (course) => course.title);`,
      output: `[ 'Git' ]
[ 'CSS', 'Git' ]
3`,
      runnable: true,
      steps: [
        '`Condition` gives the function type a name.',
        'In `isFree`, the parameter needs no annotation, because the type is known.',
        '`cheaperThan` returns a function. Its result type is written before the arrow.',
        '`() => true` ignores the parameter. That is allowed.',
        'A function with the wrong result is reported.',
      ],
    },
    {
      title: 'Overloads, and when a union is enough',
      level: 'intermediate',
      language: 'typescript',
      filename: 'overloads.ts',
      code: `// The result depends on the argument: overloads
function find(id: number): string | undefined;
function find(ids: number[]): string[];
function find(query: number | number[]): string | undefined | string[] {
  const names: Record<number, string> = { 1: 'Asha', 2: 'Ravi' };
  return Array.isArray(query)
    ? query.map((id) => names[id]).filter((name) => name !== undefined)
    : names[query];
}
console.log(find(1)?.toUpperCase());
console.log(find([1, 2, 3]).length);

const either = Math.random() < 2 ? 1 : [1];
// @ts-expect-error  No overload matches this call: the compiler tries each signature separately
void (() => find(either as number | number[]));

// The result is always the same: a union is simpler and more flexible
function length(value: string | readonly unknown[]): number {
  return value.length;
}
console.log(length('abc'), length([1, 2]));

// The result follows the argument: a generic instead of many overloads
function wrap<T>(value: T): { value: T } {
  return { value };
}
console.log(wrap('x').value.toUpperCase(), wrap(5).value.toFixed(1));`,
      output: `ASHA
2
3 2
X 5.0`,
      runnable: true,
      steps: [
        'With an id, `find` returns one name or nothing, and with a list a list. Callers get the exact type.',
        'The third signature contains the code and cannot be called directly.',
        'If the argument itself is a union, no single signature fits. This is the weakness of overloads.',
        'First consider whether a union or a generic solves the problem. Often two functions with clear names, `findOne` and `findMany`, are best.',
      ],
    },
    {
      title: 'this, void and safe event functions',
      level: 'advanced',
      language: 'typescript',
      filename: 'this-void.ts',
      code: `// "this" as a declared parameter
interface Counter { count: number; increase(this: Counter): void; }
const counter: Counter = {
  count: 0,
  increase() { this.count++; },
};
counter.increase();
const { increase } = counter;
// @ts-expect-error  The 'this' context of type 'void' is not assignable to method's 'this' of type 'Counter'
void (() => increase());
console.log(counter.count);

// void in a callback type: the result is ignored
type Listener = (value: number) => void;
const listeners: Listener[] = [];
const log: number[] = [];
listeners.push((v) => log.push(v));              // returns a number, allowed
listeners.forEach((listener) => listener(7));
console.log(log);

// Danger: an async function also fits void, and its errors are lost
const risky: Listener = async (v) => { if (v < 0) throw new Error('lost'); };
void risky;

type SafeListener = (value: number) => void | Promise<void>;
async function emit(listener: SafeListener, value: number): Promise<string> {
  try {
    await listener(value);
    return 'ok';
  } catch (error) {
    return 'caught: ' + (error as Error).message;
  }
}
console.log(await emit(risky, 1), '|', await emit(risky, -1));

// Parameters are compared strictly: a function must accept everything it may receive
type Handler = (event: Event | string) => void;
// @ts-expect-error  Type 'string | Event' is not assignable to type 'string'
const onlyText: Handler = (event: string) => event.trim();
void onlyText;

// Reuse parts of an existing function type
type EmitResult = Awaited<ReturnType<typeof emit>>;        // string
const result: EmitResult = 'ok';
console.log(result);`,
      output: `1
[ 7 ]
ok | caught: lost
ok`,
      runnable: true,
      steps: [
        'With `this: Counter`, the compiler reports when a method is separated from its object.',
        '`(v) => log.push(v)` returns a number. Because of `void`, it is ignored.',
        'An `async` function returns a promise, which is ignored in the same way. Errors in it are lost.',
        '`void | Promise<void>` together with `await` handles both kinds. The linter rule `no-misused-promises` finds such places.',
        'A handler that accepts only texts is not suitable where events may also arrive.',
      ],
    },
  ],
  lineByLine: [
    { code: '(a: number, b: number) => number', note: 'A function type. The names are only documentation.' },
    { code: 'function parse(value: string): string[];', note: 'An overload signature without a body.' },
    { code: 'this: Counter', note: 'Not a real parameter. It is removed on translation.' },
    { code: 'ReturnType<typeof emit>', note: 'Reads the result type from an existing function.' },
  ],
  realWorld: [
    '`document.createElement("canvas")` returns an `HTMLCanvasElement`. Behind it is a table of types per element name.',
    'Express describes handlers with the type `RequestHandler`, so that `req` and `res` are known.',
    'In Angular, functional guards have the type `CanActivateFn`, and interceptors `HttpInterceptorFn`.',
  ],
  mistakes: [
    { mistake: 'Using the type `Function`.', fix: 'It accepts everything and returns `any`. Write a signature.' },
    { mistake: 'Putting a general overload before a special one.', fix: 'The first that fits wins. Special ones come first.' },
    { mistake: 'Optional parameters in a callback type: `(value: T, index?: number) => void`.', fix: 'This means that the index is sometimes missing. Leave out the question mark. Callbacks may ignore parameters anyway.' },
    { mistake: 'Passing async functions where nobody waits.', fix: 'Handle errors inside, or let the caller wait.' },
    { mistake: 'More than three positional parameters.', fix: 'Use an options object.' },
  ],
  bestPractices: [
    'Give function types that occur several times a name.',
    'Prefer unions and generics to overloads.',
    'Write explicit result types for public functions.',
    'Use arrow functions as callbacks so that `this` is preserved.',
    'Keep parameters `readonly` if they are not changed.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you describe the type of a callback parameter?', answer: 'With a function type: `function load(done: (result: string) => void)`. It states the parameters and the result. If it occurs several times, define `type Done = (result: string) => void`. At the call, the parameters of the arrow function are inferred automatically.' },
    { level: 'beginner', question: 'What does the return type void mean?', answer: 'The function gives no useful result. With a declaration such as `function log(): void`, returning a value is an error. With a callback type such as `() => void`, any function fits, and its result is ignored.' },
    { level: 'intermediate', question: 'What are function overloads, and how are they written?', answer: 'Several signatures without a body stand above one implementation. Callers see only the upper ones, and the compiler chooses the first that fits. So the result type can depend on the arguments. The implementation must be able to deal with all variants. Often a union or generic is simpler.' },
    { level: 'intermediate', question: 'Why is a function with fewer parameters assignable to a type with more?', answer: 'Because additional arguments are simply ignored in JavaScript, so nothing can go wrong. `array.map((x) => x * 2)` uses only one of three arguments. The other way round it would be dangerous: a function that needs two would receive only one.' },
    { level: 'advanced', question: 'What does strictFunctionTypes check?', answer: 'It compares parameters of function types contravariantly: a function fits only if it accepts at least everything that the type allows. A handler for `MouseEvent` does not fit where any `Event` may come. Methods in the short notation `method(x: T): void` are excepted and are compared loosely in both directions, so that for example arrays remain usable. Therefore, in interfaces, property notation is stricter.' },
    { level: 'scenario', question: 'A team has a function with eight overloads that nobody understands. How do you simplify it?', answer: 'Look at which variants are really called. Often the result is always the same, and then one signature with a union or an options object is enough. If the result follows the argument, a generic with a type table helps. If the variants do different things, make separate functions with their own names out of them. Keep the old function for a while as a thin, deprecated shell, and write type tests for the important calls.' },
    { level: 'production', question: 'How do you prevent unhandled promises through callbacks typed as void?', answer: 'TypeScript permits an async function for `() => void`. So switch on `no-misused-promises` and `no-floating-promises` from typescript-eslint. In your own interfaces, use `void | Promise<void>` and wait for the result with error handling. For foreign interfaces, such as event listeners, write a wrapper that catches and reports errors. In addition, report `unhandledrejection` to monitoring.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Calculator', task: 'Write a table with four operations that all have the same function type.', expected: 'A fifth operation with the wrong signature is reported.' },
    { level: 'intermediate', title: 'Debounce with types', task: 'Write `debounce` so that the returned function has the same parameters.', expected: 'Wrong arguments are reported, and the result is `void`.' },
    { level: 'advanced', title: 'on and emit', task: 'Write an event function whose parameter type depends on the event name.', expected: '`emit("login", 5)` is refused if `login` expects a user.' },
  ],
  quiz: [
    { question: 'Which signatures of an overloaded function can callers use?', options: ['All, including the implementation', 'Only those without a body', 'Only the last', 'Only the first'], answer: 1, explanation: 'The implementation signature is not visible from outside.' },
    { question: 'Does "() => 5" fit the type "() => void"?', options: ['Yes', 'No', 'Only with as', 'Only in classes'], answer: 0, explanation: 'The result is ignored.' },
    { question: 'What happens to a declared "this" parameter in JavaScript?', options: ['It becomes the first argument', 'It is removed', 'It becomes a property', 'It causes an error'], answer: 1, explanation: 'It exists only for the type checker.' },
  ],
  diagrams: [],
};
