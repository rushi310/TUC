import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'decorators',
  title: 'Decorators',
  level: 'advanced',
  minutes: 30,
  summary: 'Functions with @ that extend classes and their members, the standard form and the older one, and what Angular does with them.',

  definition: [
    'A decorator is a function that is written with `@` before a class or one of its members, and can observe, replace or register it.',
    'There are two variants: the standard form (TC39), which TypeScript supports since version 5.0, and the older one behind the option `experimentalDecorators`. They are not compatible.',
  ],
  why: [
    'Recurring additions, such as logging, storing results or checking permissions, can be attached to methods without changing their body.',
    'Frameworks such as Angular and NestJS use them to describe classes.',
  ],
  internals: [
    'A standard decorator receives two arguments: the decorated thing and a `context` with `kind`, `name`, `static`, `private`, `access`, `metadata` and `addInitializer`.',
    'The return value replaces the original: for a method a new function, for a field a function for the initial value, for a class a new class.',
    'Decorators run once, when the class is defined, and not for each call or each object.',
    'With several decorators, the expressions are evaluated from top to bottom, and the decorators are applied from bottom to top.',
    'The old form receives `(target, key, descriptor)` and can also decorate parameters. Parameter decorators do not exist in the standard.',
    'Angular reads `@Component` and the like at compile time with its own compiler. The decorator functions do not remain in the finished program.',
  ],
  syntax: [
    {
      title: 'The standard form',
      level: 'beginner',
      language: 'typescript',
      code: `// Method decorator: receives the function and returns a replacement
function logged<This, Args extends unknown[], R>(
  method: (this: This, ...args: Args) => R,
  context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => R>,
) {
  return function (this: This, ...args: Args): R {
    console.log('call', String(context.name));
    return method.apply(this, args);
  };
}

// Decorator with a setting: a function that returns a decorator
function tag(name: string) {
  return (_value: abstract new (...args: never[]) => unknown, context: ClassDecoratorContext) => {
    context.addInitializer(() => console.log(name, 'is defined'));
  };
}

@tag('service')
class Service {
  @logged
  load(id: number): string { return 'item ' + id; }
}`,
    },
  ],
  examples: [
    {
      title: 'Logging method calls',
      level: 'beginner',
      language: 'typescript',
      filename: 'logged.ts',
      code: `type Method<This, Args extends unknown[], R> = (this: This, ...args: Args) => R;

function logged<This, Args extends unknown[], R>(
  method: Method<This, Args, R>,
  context: ClassMethodDecoratorContext<This, Method<This, Args, R>>,
): Method<This, Args, R> {
  console.log('decorating', String(context.name));
  return function (...args) {
    const result = method.apply(this, args);
    console.log(String(context.name) + '(' + args.join(', ') + ') =', result);
    return result;
  };
}

class Calculator {
  factor = 2;
  @logged
  multiply(value: number): number { return value * this.factor; }
}

console.log('class is defined');
const calculator = new Calculator();
calculator.multiply(5);
calculator.multiply(8);`,
      output: `decorating multiply
class is defined
multiply(5) = 10
multiply(8) = 16`,
      runnable: true,
      steps: [
        '`@logged` is executed once, when the class is created, so "decorating" appears first.',
        'It returns a new function that calls the original with the same `this`.',
        'Each call now runs through the new function.',
        'Because of the generics, the parameters and the result keep their types.',
      ],
    },
    {
      title: 'Decorators with settings, for methods and fields',
      level: 'intermediate',
      language: 'typescript',
      filename: 'settings.ts',
      code: `type AsyncMethod<This, Args extends unknown[], R> = (this: This, ...args: Args) => Promise<R>;

function retry(times: number) {
  return <This, Args extends unknown[], R>(
    method: AsyncMethod<This, Args, R>,
    _context: ClassMethodDecoratorContext<This, AsyncMethod<This, Args, R>>,
  ): AsyncMethod<This, Args, R> =>
    async function (...args) {
      for (let attempt = 1; ; attempt++) {
        try {
          return await method.apply(this, args);
        } catch (error) {
          if (attempt >= times) throw error;
          console.log('attempt', attempt, 'failed');
        }
      }
    };
}

// Field decorator: returns a function for the initial value
function min(limit: number) {
  return (_value: undefined, _context: ClassFieldDecoratorContext) => (initial: number) => Math.max(initial, limit);
}

// Binds "this" permanently
function bound<This extends object>(_method: unknown, context: ClassMethodDecoratorContext<This>) {
  context.addInitializer(function () {
    const name = context.name as keyof This;
    Object.defineProperty(this, name, { value: (this[name] as (...a: unknown[]) => unknown).bind(this) });
  });
}

class Api {
  #calls = 0;
  @min(100) timeout = 5;

  @retry(3)
  async load(id: number): Promise<string> {
    if (++this.#calls < 3) throw new Error('offline');
    return 'course ' + id;
  }
  @bound
  describe(): string { return 'timeout ' + this.timeout; }
}

const api = new Api();
console.log(await api.load(7));
const { describe } = api;
console.log(describe());

// @ts-expect-error  @retry fits only methods that return a promise
class Wrong { @retry(2) count(): number { return 1; } }
void Wrong;`,
      output: `attempt 1 failed
attempt 2 failed
course 7
timeout 100`,
      runnable: true,
      steps: [
        '`retry(3)` is called first and returns the actual decorator.',
        'Its type demands an asynchronous method. On another one, the compiler reports an error.',
        'A field decorator cannot see the value but may change the initial value.',
        '`addInitializer` runs for each new object. So `describe` is bound to its object and works even when taken out.',
      ],
    },
    {
      title: 'Registering classes and the order of execution',
      level: 'advanced',
      language: 'typescript',
      filename: 'registry.ts',
      code: `type Constructor<T = object> = new () => T;
interface Command { run(): string; }
const commands = new Map<string, Constructor<Command>>();

function command(name: string) {
  return <C extends Constructor<Command>>(Type: C, context: ClassDecoratorContext<C>) => {
    if (commands.has(name)) throw new Error('command ' + name + ' already exists');
    commands.set(name, Type);
    context.metadata['command'] = name;
  };
}
@command('hello')
class Hello implements Command { run() { return 'Hello!'; } }
@command('time')
class Time implements Command { run() { return 'midnight'; } }
void Hello; void Time;
console.log([...commands].map(([name, Type]) => name + ': ' + new Type().run()));

// Evaluated from top to bottom, applied from bottom to top
const order: string[] = [];
function step(name: string) {
  order.push('evaluate ' + name);
  return (method: () => string, _context: ClassMethodDecoratorContext) => {
    order.push('apply ' + name);
    return function (this: unknown) { return name + '(' + method.call(this) + ')'; };
  };
}
class Demo {
  @step('outer')
  @step('inner')
  text() { return 'x'; }
}
console.log(order.join(', '));
console.log(new Demo().text());

// The same without decorators: often enough
const logged = <A extends unknown[], R>(name: string, fn: (...args: A) => R) => (...args: A): R => {
  console.log('call', name);
  return fn(...args);
};
console.log(logged('add', (a: number, b: number) => a + b)(2, 3));`,
      output: `[ 'hello: Hello!', 'time: midnight' ]
evaluate outer, evaluate inner, apply inner, apply outer
outer(inner(x))
call add
5`,
      runnable: true,
      steps: [
        '`@command` enters each class in a table. The program can then find commands by name.',
        'The classes must be loaded for this. If a bundler removes an apparently unused file, the registration is missing.',
        'The inner decorator is applied first, and the outer one wraps its result.',
        'A simple function that takes a function achieves the same for code without classes.',
      ],
    },
  ],
  lineByLine: [
    { code: '@logged', note: 'Without brackets: the function itself is the decorator.' },
    { code: '@retry(3)', note: 'With brackets: the call returns the decorator.' },
    { code: 'context.addInitializer(…)', note: 'Runs per object for methods, or once after the definition for classes.' },
    { code: 'method.apply(this, args)', note: 'Passes `this` and the arguments on to the original.' },
  ],
  realWorld: [
    'Angular: `@Component`, `@Directive`, `@Pipe` and `@Service` describe classes. For inputs, outputs and queries, functions such as `input()` are recommended today instead of decorators.',
    'Angular projects have `experimentalDecorators` switched on, since the Angular compiler expects this form. NestJS and TypeORM also use the old form, with `emitDecoratorMetadata`.',
    'Lit and MobX support the standard form with `accessor` fields.',
  ],
  mistakes: [
    { mistake: 'Using examples of the old form with the new one.', fix: 'Look at the parameters: `(target, key, descriptor)` is old, and `(value, context)` is the standard.' },
    { mistake: 'An arrow function as a replacement for a method.', fix: 'Use `function`, or `this` is lost.' },
    { mistake: 'Hiding business logic in decorators.', fix: 'Readers do not see it. Limit them to cross-cutting tasks.' },
    { mistake: 'Forgetting the brackets: `@retry` instead of `@retry(3)`.', fix: 'The compiler usually reports it, if the decorator is precisely typed.' },
    { mistake: 'Expecting types at run time.', fix: 'They are missing. `emitDecoratorMetadata` gives only rough information, and only in the old form.' },
  ],
  bestPractices: [
    'Use the decorators of your framework, and write your own rarely.',
    'Type them precisely, so that wrong use is reported.',
    'Keep them small and free of side effects when loading.',
    'Consider a simple function first.',
    'Write down which variant the project uses.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a decorator in TypeScript?', answer: 'A function written with `@` before a class, method, field or accessor. It runs when the class is defined and can replace or extend the decorated thing or register it. Examples are `@Component` in Angular or your own `@logged` for methods.' },
    { level: 'beginner', question: 'What is the difference between @log and @log()?', answer: 'With `@log`, `log` itself is the decorator. With `@log()`, the function is called first and must return a decorator. The second form is called a decorator factory and allows settings, such as `@retry(3)`.' },
    { level: 'intermediate', question: 'When is a method decorator executed?', answer: 'Once, when the class is defined, and not for each call or instance. What it returns then replaces the method, and this function is executed at every call. Something that should run per object is registered through `context.addInitializer`.' },
    { level: 'intermediate', question: 'In which order are several decorators on one method applied?', answer: 'The expressions behind the `@` are evaluated from top to bottom, so factories are called in this order. The decorators themselves are then applied from bottom to top. So the top one wraps the others, and its code runs first when called, like functions nested in each other.' },
    { level: 'advanced', question: 'How do standard decorators differ from experimentalDecorators?', answer: 'The standard form receives the value and a context object, and changes by its return value. The old one receives the prototype, name and property descriptor, and changes directly. The old form has parameter decorators and can output type information with `emitDecoratorMetadata`, while the standard has neither, but offers `accessor`, `addInitializer` and `context.metadata`. Both cannot be mixed in one project. Frameworks such as Angular and NestJS still expect the old setting.' },
    { level: 'scenario', question: 'After adding a caching decorator to a method, users see data of other users. What happened, and how do you fix it?', answer: 'The store was probably created once in the decorator, and thus applies to all objects and users, with a key that does not contain the user. The decorator runs once per class. Remove it immediately, and clarify which data was shown. A correct version keeps a store per object in a `WeakMap`, and the key contains everything the result depends on, including user and language. On a server it is better to cache deliberately at one place with an expiry time. A test with two users belongs to it.' },
    { level: 'production', question: 'Would you introduce custom decorators in an Angular application?', answer: 'Sparingly. Angular itself is moving towards functions such as `input()`, `inject()` and functional guards, since these are easier to type and to test. Own decorators also depend on the old form that the project has set, so a later change costs effort. For cross-cutting tasks there are interceptors, directives and helper functions. If one is introduced, then for a clear purpose, precisely typed, documented and tested. Existing ones that only save a line can be replaced by functions.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Measure time', task: 'Write `@timed`, which outputs the duration of a method.', expected: 'The result and `this` remain unchanged.' },
    { level: 'intermediate', title: 'Cache', task: 'Write `@memoize` with one store per object.', expected: 'Two objects do not influence each other, as shown by a test.' },
    { level: 'advanced', title: 'Compare', task: 'Write the same logging decorator in the old and the new form.', expected: 'You explain the differences in three sentences, and each runs with the right setting.' },
  ],
  quiz: [
    { question: 'How often does a method decorator itself run with 100 objects of a class?', options: ['100 times', 'Once', 'At every call', 'Never'], answer: 1, explanation: 'It runs when the class is defined.' },
    { question: 'Which arguments does a standard decorator receive?', options: ['target, key, descriptor', 'value, context', 'class, name', 'None'], answer: 1, explanation: 'Three arguments are the sign of the older form.' },
    { question: 'Which decorator kind does not exist in the standard?', options: ['Class', 'Method', 'Parameter', 'Field'], answer: 2, explanation: 'Only the older variant can decorate parameters.' },
  ],
  diagrams: [],
};
