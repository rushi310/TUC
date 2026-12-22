import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'modules',
  title: 'TypeScript Modules',
  level: 'advanced',
  minutes: 25,
  summary: 'How TypeScript finds the file behind an import, type-only imports and exports, and why the path often ends with .js.',

  definition: [
    'A module is a file with at least one `import` or `export` at the top level. Its names are visible only where they are imported.',
    'TypeScript uses the module system of JavaScript and adds types: you can also export and import interfaces and type aliases.',
  ],
  why: [
    'The compiler must know which file an import means, and must find it in the same way as Node.js or the bundler. Otherwise the code compiles but does not start.',
    'Type-only imports make clear what remains in the finished JavaScript.',
  ],
  internals: [
    '`module` determines which syntax is output, and `moduleResolution` how paths are resolved. The second follows sensibly from the first: `nodenext` for Node.js, otherwise `bundler`.',
    'TypeScript does not rewrite import paths. In Node.js you therefore write `./price.js`, although the source file is called `price.ts`. The compiler looks for the `.ts` file.',
    'With `nodenext`, the nearest package.json decides: `"type": "module"` means ES modules. `.mts` and `.cts` determine it per file.',
    'For packages, the field `exports` in their package.json applies, including its `types` entries.',
    '`verbatimModuleSyntax` keeps each import as written, except those with `type`. So types must be marked.',
    'A file without import and export is a global script with `moduleDetection: auto`. Its names collide with those of other files. `export {}` or `moduleDetection: force` helps.',
  ],
  syntax: [
    {
      title: 'Importing values and types',
      level: 'beginner',
      language: 'typescript',
      code: `// --- price.ts
export interface Price { amount: number; currency: 'INR' | 'USD'; }
export const format = (price: Price): string => price.currency + ' ' + price.amount;
export default class Cart { items: Price[] = []; }

// --- index.ts
export { format } from './price.js';              // pass on a value
export type { Price } from './price.js';          // pass on only the type

// --- main.ts
import Cart, { format, type Price } from './price.js';   // mixed
import type { Price as Money } from './index.js';        // only types, disappears completely
import * as prices from './price.js';                    // everything as one object

const price: Price = { amount: 5, currency: 'INR' };
const same: Money = price;
new Cart().items.push(same);
prices.format(price) === format(price);

const lazy = await import('./price.js');                 // loaded when needed
lazy.format(price);`,
    },
  ],
  examples: [
    {
      title: 'Two modules with a shared type',
      level: 'beginner',
      language: 'typescript',
      filename: 'main.ts',
      code: `// --- course.ts
export interface Course { title: string; price: number; }

const TAX = 0.18;                                  // not exported: private to this file
export function withTax(course: Course): number {
  return Math.round(course.price * (1 + TAX));
}

// --- main.ts
import { withTax, type Course } from './course.js';

const courses: Course[] = [{ title: 'CSS', price: 500 }, { title: 'Java', price: 1000 }];
for (const course of courses) console.log(course.title, withTax(course));

// @ts-expect-error  Module './course.js' declares 'TAX' locally, but it is not exported
type Hidden = typeof import('./course.js').TAX;`,
      output: `CSS 590
Java 1180`,
      runnable: true,
      steps: [
        '`Course` is an interface. `type` before it says that it disappears during translation.',
        '`withTax` is a value and remains in the import.',
        'The path ends with `.js`, because this will be the name of the file at run time.',
        '`TAX` is not exported and cannot be reached from outside.',
      ],
    },
    {
      title: 'What is left after translation?',
      level: 'intermediate',
      language: 'typescript',
      filename: 'main.ts',
      code: `// --- log.ts
export const log: string[] = [];

// --- models.ts
import { log } from './log.js';
log.push('models.ts was executed');
export interface User { name: string; }
export class Admin { name = 'root'; }

// --- plugin.ts
import { log } from './log.js';
log.push('plugin.ts was executed');
export const start = () => 'started';

// --- main.ts
import { log } from './log.js';
import type { User, Admin } from './models.js';    // the file is not loaded at all

const user: User = { name: 'Asha' };
const admin: Admin = { name: 'Ravi' };
// @ts-expect-error  'Admin' cannot be used as a value because it was imported using 'import type'
const create = () => new Admin();
console.log(user.name, admin.name, log);

const plugin = await import('./plugin.js');
console.log(plugin.start(), log);`,
      output: `Asha Ravi []
started [ 'plugin.ts was executed' ]`,
      runnable: true,
      steps: [
        'With `import type`, the line disappears. So `models.ts` is never executed, as the empty list shows.',
        'A class imported in this way can be used only as a type, not with `new`.',
        '`import()` loads the module only at this moment. Its result is fully typed.',
        'If a file must run because of its effects, write `import "./setup.js"`.',
      ],
    },
    {
      title: 'Resolving circular imports with types',
      level: 'advanced',
      language: 'typescript',
      filename: 'main.ts',
      code: `// --- order.ts
import { formatCustomer } from './customer.js';     // a real dependency
export interface Order { id: number; customer: { name: string }; }
export const describe = (order: Order) => '#' + order.id + ' for ' + formatCustomer(order.customer);

// --- customer.ts
import type { Order } from './order.js';            // only a type: no cycle at run time
export interface Customer { name: string; orders: Order[]; }
export const formatCustomer = (customer: Pick<Customer, 'name'>) => customer.name.toUpperCase();

// --- settings.ts
const settings = { theme: 'dark', fontSize: 16 };
export type Settings = typeof settings;
export default settings;

// --- api.ts
// The public surface of a folder: chosen, not "export *"
export { describe } from './order.js';
export type { Order } from './order.js';
export type { Customer } from './customer.js';
export { default as settings, type Settings } from './settings.js';

// --- main.ts
import { describe, settings, type Customer, type Settings } from './api.js';

const asha: Customer = { name: 'Asha', orders: [] };
asha.orders.push({ id: 7, customer: asha });
console.log(asha.orders.map(describe));

const copy: Settings = { ...settings, theme: 'light' };
console.log(copy.theme, settings.theme);

// The type of a whole module
type Api = typeof import('./api.js');
const fake: Pick<Api, 'describe'> = { describe: (order) => 'fake ' + order.id };
console.log(fake.describe({ id: 1, customer: asha }));`,
      output: `[ '#7 for ASHA' ]
light dark
fake 1`,
      runnable: true,
      steps: [
        'Both files need each other. Because one direction concerns only types, there is no cycle at run time.',
        '`api.ts` decides what others may use. Single exports are clearer than `export *`.',
        'With `typeof import("…")`, you get the type of all exports, for example for a test replacement.',
        'Large collecting files can slow down the build and cause cycles. Do not use them in every folder.',
      ],
    },
  ],
  lineByLine: [
    { code: "from './course.js'", note: 'The name of the file after translation. The compiler finds course.ts.' },
    { code: 'import type { User }', note: 'Disappears completely.' },
    { code: "await import('./plugin.js')", note: 'Loads when needed, with types.' },
    { code: "typeof import('./api.js')", note: 'The type of the module without loading it.' },
  ],
  realWorld: [
    'Angular projects use `module: "preserve"` with `bundler` resolution. There, paths without an extension are usual.',
    'Node.js projects with `nodenext` need the extension, as Node.js itself does.',
    'Newer versions of Node.js run `.ts` files directly by removing types. Then `import type` is compulsory and the path ends with `.ts`, which `allowImportingTsExtensions` or `rewriteRelativeImportExtensions` permits.',
  ],
  mistakes: [
    { mistake: 'Leaving out the extension with Node.js: "ERR_MODULE_NOT_FOUND".', fix: 'Write `./file.js`, and use `module: "nodenext"` so that the compiler reports it.' },
    { mistake: 'Using `paths` in the tsconfig without telling the run time.', fix: 'The compiler does not rewrite them. Use a bundler or `imports` in package.json.' },
    { mistake: 'Importing types like values.', fix: 'Mark them with `type`.' },
    { mistake: '`module` or `bundler` although Node.js runs the files directly.', fix: 'Use `nodenext`.' },
    { mistake: 'One collecting file that exports everything.', fix: 'Export only the public part.' },
  ],
  bestPractices: [
    'Choose `nodenext` for Node.js and `bundler` with a bundler.',
    'Switch on `verbatimModuleSyntax`.',
    'Prefer named exports. They can be renamed safely.',
    'Avoid cycles, and check them in CI.',
    'Keep the dependencies between folders in one direction.',
  ],
  interview: [
    { level: 'beginner', question: 'What is the difference between import and import type?', answer: '`import type` fetches only types and is removed completely when translating, so the file is not loaded because of it. A normal import can fetch values and remains. In one statement both can be mixed: `import { load, type User } from "./api.js"`.' },
    { level: 'beginner', question: 'When does TypeScript treat a file as a module?', answer: 'If it contains an `import` or `export` at the top level. Otherwise it is a script, and its names are global. With `moduleDetection: "force"`, all files are modules. An empty `export {}` has the same effect for a single file.' },
    { level: 'intermediate', question: 'Why do TypeScript imports for Node.js end with .js instead of .ts?', answer: 'TypeScript does not change import paths. At run time there is the file `price.js`, and Node.js needs the exact name with ES modules. The compiler knows that the source is `price.ts`. If a bundler is used, it finds the file itself, and the extension can be left out.' },
    { level: 'intermediate', question: 'What is the difference between module resolution "nodenext" and "bundler"?', answer: '`nodenext` follows the rules of Node.js exactly: extensions are compulsory in ES modules, and package.json decides on the type. `bundler` is more generous and allows paths without an extension, as Vite, esbuild and webpack do. If you choose `bundler` but run the files directly in Node.js, the program compiles but does not start.' },
    { level: 'advanced', question: 'What does verbatimModuleSyntax change?', answer: 'Without it, the compiler removes imports that are used only as types, by its own analysis. Tools that translate each file separately cannot see this reliably. With the option, a simple rule applies: what has `type` disappears, everything else stays as written. This also makes imports with side effects predictable. In CommonJS output it does not permit ES import syntax, so it mainly suits ES modules.' },
    { level: 'scenario', question: 'The editor shows no errors, but at the start Node.js reports "Cannot find package \'@app/utils\'". The tsconfig contains "paths". What is the cause?', answer: '`paths` is only information for the type checker. The output still contains `@app/utils`, which Node.js looks for as a package. Solutions: use `imports` in package.json with names such as `#utils`, which Node.js and TypeScript both understand. Set up a workspace package. Or use a bundler that resolves the names. Afterwards run the built program once in CI, because type checking alone does not notice such errors.' },
    { level: 'production', question: 'How do you publish a TypeScript library so that types work in all module modes?', answer: 'Deliver JavaScript and `.d.ts` files, and describe both in `exports` with a `types` entry in first place per condition. If ES modules and CommonJS are both offered, each needs its own declaration, `.d.mts` and `.d.cts`. Simpler is to offer only ES modules, because current Node.js versions can load them with `require` too. Check the package with tools such as `@arethetypeswrong/cli` and `publint`, and install it for testing in a small project with `nodenext` and one with `bundler`.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Divide up', task: 'Divide a file of 200 lines into three modules, with types in the right place.', expected: 'Every type import is marked, and the program behaves as before.' },
    { level: 'intermediate', title: 'Find a cycle', task: 'Find and remove a circular import in a project.', expected: 'A tool such as `madge` no longer reports a cycle.' },
    { level: 'advanced', title: 'Both worlds', task: 'Publish a small package locally, and use it in a Node.js and a bundler project.', expected: 'Types and start work in both, without `paths`.' },
  ],
  quiz: [
    { question: 'What remains of "import type { User } from \'./user.js\'"?', options: ['The whole line', 'import "./user.js"', 'Nothing', 'An empty object'], answer: 2, explanation: 'The file is not loaded because of this line.' },
    { question: 'Does TypeScript rewrite aliases from "paths" in the output?', options: ['Yes', 'No', 'Only with nodenext', 'Only for types'], answer: 1, explanation: 'A bundler or package.json "imports" must resolve them at run time.' },
    { question: 'Which setting suits a program run directly by Node.js?', options: ['bundler', 'nodenext', 'preserve', 'amd'], answer: 1, explanation: 'It checks by the rules that Node.js really applies.' },
  ],
  diagrams: [],
};
