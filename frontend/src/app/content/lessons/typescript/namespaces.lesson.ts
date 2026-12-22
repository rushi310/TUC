import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'namespaces',
  title: 'Namespaces',
  level: 'advanced',
  minutes: 15,
  summary: 'The older way of grouping code in TypeScript, why modules have replaced it, and where you still meet it in type declarations.',

  definition: [
    'A namespace groups names under one name within a file or globally: `Geometry.area()`.',
    'It comes from the time before JavaScript had modules. For new code, modules are used.',
  ],
  why: [
    'You will meet namespaces in older projects and above all in type declarations such as `Express.Request` or `Intl.NumberFormat`.',
    'To extend or read such types, you must understand the form.',
  ],
  internals: [
    'A namespace with values is translated into a function that fills an object. So it creates code that is not standard JavaScript.',
    'Only members with `export` are visible outside.',
    'Several namespaces with the same name are merged. A namespace can also be merged with a class, a function or an enum.',
    'Bundlers can hardly remove unused parts of a namespace, whereas with modules they can.',
    'Namespaces with values do not work with `erasableSyntaxOnly` and the type stripping of Node.js. Pure type namespaces are fine.',
    'The old spelling `module Foo {}` is an error since TypeScript 6. `declare module "name"` for modules in quotation marks remains valid.',
  ],
  syntax: [
    {
      title: 'Form and use',
      level: 'beginner',
      language: 'typescript',
      code: `namespace Geometry {
  const PRECISION = 2;                                  // only visible inside
  export interface Point { x: number; y: number; }
  export function distance(a: Point, b: Point): string {
    return Math.hypot(a.x - b.x, a.y - b.y).toFixed(PRECISION);
  }
  export namespace Units { export const CM = 0.01; }    // nested
}
const origin: Geometry.Point = { x: 0, y: 0 };
Geometry.distance(origin, { x: 3, y: 4 });
Geometry.Units.CM;

import Units = Geometry.Units;                          // a short name
Units.CM;

declare namespace Config { type Mode = 'dev' | 'prod'; }   // only types, no code
const mode: Config.Mode = 'dev';`,
    },
  ],
  examples: [
    {
      title: 'Namespace and module in comparison',
      level: 'beginner',
      language: 'typescript',
      filename: 'main.ts',
      code: `// --- money.ts
const TAX = 0.18;
export const withTax = (amount: number) => Math.round(amount * (1 + TAX));
export const format = (amount: number) => '₹' + amount;

// --- main.ts
import * as money from './money.js';

namespace Money {
  const TAX = 0.18;
  export const withTax = (amount: number) => Math.round(amount * (1 + TAX));
  export const format = (amount: number) => '₹' + amount;
}

console.log(Money.format(Money.withTax(100)));     // the old way
console.log(money.format(money.withTax(100)));     // today: the same use

// @ts-expect-error  Property 'TAX' does not exist
void (() => Money.TAX);

console.log(typeof Money, Object.keys(Money));     // a real object at run time`,
      output: `₹118
₹118
object [ 'withTax', 'format' ]`,
      runnable: true,
      steps: [
        'Both versions hide `TAX` and group the functions.',
        '`import * as money` gives the same spelling with a module.',
        'A module is a file of its own, is standard, and unused functions can be left out of the bundle.',
        'The namespace leaves an object in the program.',
      ],
    },
    {
      title: 'Merging with a class or function',
      level: 'intermediate',
      language: 'typescript',
      filename: 'merge.ts',
      code: `// A class with types that belong to it
class Order {
  constructor(readonly id: number, readonly status: Order.Status, readonly items: Order.Item[]) {}
  total(): number { return this.items.reduce((sum, item) => sum + item.price, 0); }
}
namespace Order {
  export type Status = 'open' | 'paid';
  export interface Item { name: string; price: number; }
}
const item: Order.Item = { name: 'Pen', price: 10 };
console.log(new Order(1, 'open', [item, item]).total());

// A function with additional properties
function createId(): string { return createId.prefix + ++createId.count; }
namespace createId {
  export let count = 0;
  export const prefix = 'id-';
}
console.log(createId(), createId(), createId.count);

// The same without a namespace
const nextId = Object.assign(() => nextId.prefix + ++nextId.count, { count: 0, prefix: 'no-' }) as
  { (): string; count: number; prefix: string };
console.log(nextId(), nextId.count);`,
      output: `20
id-1 id-2 2
no-1 1`,
      runnable: true,
      steps: [
        '`Order` is at the same time a class and a collection of types. Because the namespace contains only types, it creates no code.',
        'This form is also found in the declarations of large libraries.',
        'For functions with properties, a namespace works, but direct assignment or `Object.assign` is closer to normal JavaScript.',
      ],
    },
    {
      title: 'Extending global namespaces of libraries',
      level: 'advanced',
      language: 'typescript',
      filename: 'augment.ts',
      code: `// Libraries offer namespaces as a place for extension, as Express does
declare global {
  namespace Shop {
    interface Settings { currency: string; }
  }
}
// Elsewhere in the project: merged with the first declaration
declare global {
  namespace Shop {
    interface Settings { language: 'en' | 'hi'; }
  }
}
const settings: Shop.Settings = { currency: 'INR', language: 'hi' };
console.log(Object.values(settings).join(' '));
// @ts-expect-error  Property 'language' is missing
const incomplete: Shop.Settings = { currency: 'INR' };
void incomplete;

// Built-in namespaces: Intl
const options: Intl.NumberFormatOptions = { style: 'currency', currency: 'INR', maximumFractionDigits: 0 };
console.log(new Intl.NumberFormat('en-IN', options).format(123456));

// Environment variables get names through NodeJS.ProcessEnv
declare global {
  namespace NodeJS { interface ProcessEnv { SHOP_MODE?: 'test' | 'live'; } }
}
process.env['SHOP_MODE'] = 'test';
const mode = process.env.SHOP_MODE;              // 'test' | 'live' | undefined
console.log(mode === 'test' ? 'test mode' : 'live mode');
export {};`,
      output: `INR hi
₹1,23,456
test mode`,
      runnable: true,
      steps: [
        '`declare global` reaches the global scope from a module. Namespaces and interfaces with the same name are merged.',
        'In this way, Express projects add `user` to `Express.Request`.',
        '`Intl` is an example of a built-in namespace with many types.',
        'The entry in `ProcessEnv` gives suggestions, but does not check whether the variable is really set. So check at the start.',
        '`export {}` makes the file a module, which `declare global` requires.',
      ],
    },
  ],
  lineByLine: [
    { code: 'namespace Geometry { export … }', note: 'Groups names. Only what is exported is visible.' },
    { code: 'declare namespace Config', note: 'Only types, no JavaScript.' },
    { code: 'declare global { namespace Express { … } }', note: 'Adds to a global namespace from a module.' },
    { code: 'import Units = Geometry.Units', note: 'An alias for a nested namespace.' },
  ],
  realWorld: [
    'Types from `@types/express`, `@types/node` and older libraries such as jQuery use namespaces.',
    'The TypeScript compiler itself was written with namespaces for a long time. Since version 5.0 it consists of modules and has become faster.',
    'The linter rule `no-namespace` forbids them in normal code and allows declarations.',
  ],
  mistakes: [
    { mistake: 'Using namespaces in new code for order.', fix: 'Use files and folders with modules.' },
    { mistake: 'A namespace inside a module: `import { Shop } from "./shop"; Shop.Cart.add()`.', fix: 'Export the functions directly.' },
    { mistake: 'Writing `module Foo {}`.', fix: 'This is an error since version 6. Write `namespace Foo {}`.' },
    { mistake: '`declare global` in a file without import or export.', fix: 'Add `export {}`.' },
    { mistake: 'Believing that a typed `ProcessEnv` ensures the value.', fix: 'Check the variables at run time.' },
  ],
  bestPractices: [
    'Use modules.',
    'Use namespaces only for types and extensions of declarations.',
    'Put extensions in one clearly named file, such as `types/express.d.ts`.',
    'Convert old namespaces step by step, beginning with those without dependencies.',
    'Use `import * as` if you want a common prefix.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a TypeScript namespace?', answer: 'A block that groups functions, values and types under one name, such as `Geometry.area()`. Only members with `export` are visible from outside. It comes from the time before ES modules and is translated into an object. For new code, modules are recommended.' },
    { level: 'beginner', question: 'Should you use namespaces or modules for new code?', answer: 'Modules. They are a JavaScript standard, work in browsers and Node.js, make dependencies visible and allow unused code to be removed. Namespaces are still sensible in declarations, above all to extend types of libraries.' },
    { level: 'intermediate', question: 'How do namespaces and tree shaking relate?', answer: 'A namespace becomes an object filled by a function. The bundler cannot easily recognise which properties are never used, and keeps everything. With single exports in modules, it sees exactly what is imported and can leave out the rest. So large collections of helper functions as a namespace increase the bundle.' },
    { level: 'intermediate', question: 'What is the difference between declare module "x" and namespace X?', answer: '`declare module "x"` describes or extends a module that is imported by the name "x", and appears in quotation marks. `namespace X` creates or extends a name within the code or globally. The old spelling `module X {}` without quotation marks meant a namespace and is no longer permitted since TypeScript 6.' },
    { level: 'advanced', question: 'How does namespace merging with classes work, and when is it justified?', answer: 'A namespace after a class with the same name in the same file adds its exported members: values as static properties and types as nested types. It is justified for types that belong closely to a class, such as `Order.Status`, and in declarations of JavaScript libraries whose functions have properties. For values, static members are clearer. The namespace must come after the class if it contains values, and both must be exported together.' },
    { level: 'scenario', question: 'A legacy project has 80 files with "namespace App" and script tags in a fixed order. How do you migrate it?', answer: 'Not everything at once. First have the order created by a bundler, with the global `App` continuing to exist. Then convert files without dependencies into modules: remove the namespace, add `export`, and temporarily attach the exports to `App` so that old code works. Continue upwards from the leaves. Cycles that were hidden until now become visible and must be dissolved. At the end, remove the transitional object and forbid namespaces by linter rule. After every step, run tests and compare the size of the bundle.' },
    { level: 'production', question: 'How do you add a "user" property to Express requests for the whole code base, and what are the risks?', answer: 'Create a file such as `types/express.d.ts` with `declare global { namespace Express { interface Request { user?: AuthUser } } }`, and make sure that it is covered by `include`. Make the property optional, because the type applies to all routes, also those without login. Handlers behind the login use a helper function that checks it or their own request type. A risk is that two packages extend the same name differently, for example Passport. Document the extension, and do not keep adding more fields to it.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Convert', task: 'Turn a namespace with five functions into a module.', expected: 'Callers use `import * as` or single names, and the behaviour is the same.' },
    { level: 'intermediate', title: 'Typed environment', task: 'Describe three environment variables in `ProcessEnv` and check them at the start.', expected: 'A missing variable stops the program with a clear message.' },
    { level: 'advanced', title: 'Bundle size', task: 'Build the same helper collection once as a namespace and once as a module, with one function used.', expected: 'You explain the difference in size by means of the output.' },
  ],
  quiz: [
    { question: 'Which members of a namespace are visible outside?', options: ['All', 'Those with export', 'None', 'Only types'], answer: 1, explanation: 'The others are private to the namespace.' },
    { question: 'What is recommended for new code?', options: ['Namespaces', 'Modules', 'Global variables', 'Both mixed'], answer: 1, explanation: 'Modules are standard JavaScript and allow tree shaking.' },
    { question: 'What happens to "declare namespace" when translating?', options: ['It becomes an object', 'It becomes a class', 'It disappears', 'It is an error'], answer: 2, explanation: 'declare only describes and creates no code.' },
  ],
  diagrams: [],
};
