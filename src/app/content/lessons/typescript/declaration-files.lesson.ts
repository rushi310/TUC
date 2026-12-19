import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'typescript',
  topicId: 'declaration-files',
  title: 'Declaration Files',
  level: 'advanced',
  minutes: 25,
  summary: 'Describing existing JavaScript with .d.ts files, types from @types, ambient declarations, and extending the types of a library.',

  definition: [
    'A declaration file ends with `.d.ts` and contains only types, no executable code. It describes what a JavaScript file or library offers.',
    '`declare` means: "this exists at run time, I only tell you its type". Such a statement is called an ambient declaration.',
  ],
  why: [
    'Many libraries are written in JavaScript or delivered as such. Without a description, the compiler would know nothing about them.',
    'If you publish a library yourself, the `.d.ts` files give users types and suggestions.',
  ],
  internals: [
    'The compiler looks for types first in the package itself (`types` or `exports` in its package.json), then in `node_modules/@types`.',
    '`@types/…` packages come from the DefinitelyTyped project and are maintained separately from the library.',
    'Since TypeScript 6, global types from `@types` are included only if they are listed in `types`, such as `"types": ["node"]`. Types of imported packages are found anyway.',
    'With `declaration: true`, the compiler creates `.d.ts` files from your own code.',
    'A `.d.ts` without import and export applies globally. With an import or export it is a module, and global additions need `declare global`.',
    'A declaration is a claim. If it does not fit the JavaScript, nobody notices it until run time. `skipLibCheck` skips the check of all `.d.ts` files, including your own.',
  ],
  syntax: [
    {
      title: 'The most important forms',
      level: 'beginner',
      language: 'typescript',
      code: `// --- globals.ts
// Global things, for example from a script tag
declare const APP_VERSION: string;
declare function track(event: string, data?: Record<string, unknown>): void;

// Global additions from within a module
declare global {
  interface Window { analytics?: { send(name: string): void }; }
}

// --- packages.d.ts
// Without import or export at the top level, so these describe whole modules
// A package without types
declare module 'old-slider' {
  export interface SliderOptions { speed?: number; }
  export default function createSlider(element: HTMLElement, options?: SliderOptions): { next(): void };
}

// Files that a bundler processes
declare module '*.svg' {
  const url: string;
  export default url;
}

// --- main.ts
import createSlider from 'old-slider';
import logo from './logo.svg';
createSlider(document.body, { speed: 2 }).next();
logo.endsWith('.svg');`,
    },
  ],
  examples: [
    {
      title: 'Describing a global function',
      level: 'beginner',
      language: 'typescript',
      filename: 'globals.ts',
      code: `// Otherwise in a file such as types/globals.d.ts
declare global {
  var shopVersion: string;
  function formatPrice(amount: number, currency?: 'INR' | 'USD'): string;
}

// This would come from a JavaScript file on the page
Object.assign(globalThis, {
  shopVersion: '2.1.0',
  formatPrice: (amount: number, currency = 'INR') => currency + ' ' + amount.toFixed(2),
});

console.log(shopVersion, formatPrice(499), formatPrice(5, 'USD'));

// @ts-expect-error  Argument of type '"EUR"' is not assignable
void (() => formatPrice(5, 'EUR'));
// @ts-expect-error  Cannot find name 'unknownGlobal'
void (() => unknownGlobal);
export {};`,
      output: '2.1.0 INR 499.00 USD 5.00',
      runnable: true,
      steps: [
        '`declare global` tells the compiler that both exist globally. It creates nothing.',
        'For global variables use `var`, because only these become properties of `globalThis`.',
        'Without the part that really sets them, the program would stop with a ReferenceError.',
        'Wrong arguments and unknown names are now reported.',
      ],
    },
    {
      title: 'Extending the types of a library',
      level: 'intermediate',
      language: 'typescript',
      filename: 'main.ts',
      code: `// --- library.ts
export interface Theme { primary: string; }
export interface Options { theme: Theme; }
export function setup(options: Options): string { return Object.keys(options.theme).join(', '); }

// --- main.ts
import { setup, type Theme } from './library.js';

// Module augmentation: adds to interfaces of the library
declare module './library.js' {
  interface Theme { danger: string; }
  interface Options { debug?: boolean; }
}

const theme: Theme = { primary: 'blue', danger: 'red' };
console.log(setup({ theme, debug: true }));

// @ts-expect-error  Property 'danger' is missing
void (() => setup({ theme: { primary: 'blue' } }));

// Further additions must also exist at run time
declare global {
  interface Map<K, V> { getOrThrow(key: K): V; }
}
Map.prototype.getOrThrow = function (key) {
  if (!this.has(key)) throw new RangeError('missing: ' + String(key));
  return this.get(key);
};
try { new Map([['a', 1]]).getOrThrow('b'); } catch (error) { console.log((error as Error).message); }`,
      output: `primary, danger
missing: b`,
      runnable: true,
      steps: [
        '`declare module "./library.js"` with an import in the same file extends the existing module and does not replace it.',
        'Only interfaces and namespaces can be extended. Type aliases cannot.',
        'In real projects the name of the package stands here, such as "express-serve-static-core".',
        'A new method must also be implemented. Changing built-in prototypes is shown for demonstration. A normal function is better.',
      ],
    },
    {
      title: 'Declarations that match the code, and those that lie',
      level: 'advanced',
      language: 'typescript',
      filename: 'describe.ts',
      code: `// The interface of a JavaScript library, as a .d.ts would describe it
interface Parser {
  (text: string): string[];
  (text: string, options: { numbers: true }): number[];
  readonly version: string;
}
// The JavaScript behind it
const source = \`
  const parse = (text, options) => text.split(',').map((x) => (options?.numbers ? Number(x) : x));
  parse.version = '1.0';
  return parse;
\`;
const parse = new Function(source)() as Parser;
console.log(parse('a,b').length, parse('1,2', { numbers: true })[1]!.toFixed(1), parse.version);

// A wrong declaration is not noticed by the compiler
declare global { function getUser(): { name: string }; }
Object.assign(globalThis, { getUser: () => null });
try { console.log(getUser().name); } catch (error) { console.log((error as Error).name); }

// So protect the border with a small typed wrapper
function currentUser(): { name: string } | undefined {
  const user: unknown = getUser();
  return typeof user === 'object' && user !== null && 'name' in user && typeof user.name === 'string'
    ? { name: user.name } : undefined;
}
console.log(currentUser());

// What the compiler creates from this function in the .d.ts:
//   export declare function add(a: number, b?: number): number;
export function add(a: number, b = 1): number { return a + b; }
console.log(add(1));`,
      output: `2 2.0 1.0
TypeError
undefined
2`,
      runnable: true,
      steps: [
        'An interface with call signatures describes a function that can be called in two ways and also has a property.',
        'The declaration of `getUser` promises an object, but the function returns `null`. The compiler trusts the declaration.',
        'A wrapper that checks limits the damage to one place.',
        'In generated declarations, only the signature remains: the default value becomes an optional parameter.',
      ],
    },
  ],
  lineByLine: [
    { code: 'declare const APP_VERSION: string;', note: 'Exists elsewhere. Here is only the type.' },
    { code: "declare module 'old-slider' { … }", note: 'Types for a package that has none.' },
    { code: 'declare global { … }', note: 'Global additions out of a module.' },
    { code: 'var shopVersion: string;', note: '`var`, so that it also exists on `globalThis`.' },
  ],
  realWorld: [
    'The compiler brings its own declarations along: `lib.dom.d.ts` for the browser and `lib.es2025.d.ts` for the language.',
    'DefinitelyTyped contains types for thousands of packages, installed for example with `npm i -D @types/express`.',
    'Generators create `.d.ts` files from GraphQL schemas, OpenAPI descriptions and CSS modules.',
  ],
  mistakes: [
    { mistake: '`declare module "x";` without a body, as a permanent solution.', fix: 'Everything then has the type `any`. Describe at least the functions you use.' },
    { mistake: 'Writing code into a `.d.ts`.', fix: 'Only types are allowed. Code belongs in a `.ts` file.' },
    { mistake: 'The `.d.ts` is not found.', fix: 'It must be covered by `include` in the tsconfig.' },
    { mistake: 'An import at the top makes global declarations local.', fix: 'Use `declare global { … }`.' },
    { mistake: 'Version of `@types/x` does not fit `x`.', fix: 'Keep the main versions equal.' },
  ],
  bestPractices: [
    'Look for existing types first, in the package and under `@types`.',
    'Have `.d.ts` files for your own code generated.',
    'Describe only the part that you use.',
    'Keep your own additions in one folder `types/`.',
    'Check what comes from foreign code at run time as well.',
  ],
  interview: [
    { level: 'beginner', question: 'What is a .d.ts file?', answer: 'A file that contains only type information, without executable code. It describes a JavaScript library or global variables, so that the compiler and editor know them. Such files are supplied by packages, come from `@types`, or are created by the compiler from your own code.' },
    { level: 'beginner', question: 'What are @types packages?', answer: 'Type descriptions for libraries that do not bring their own, maintained in the DefinitelyTyped project. For `express` you install `@types/express` as a development dependency. The main version should match that of the library. If a package contains its own types, no additional one is necessary.' },
    { level: 'intermediate', question: 'What does the declare keyword mean?', answer: 'It tells the compiler that something exists at run time without creating code. `declare const VERSION: string` makes a constant known that, for example, the bundler inserts. If it does not really exist, the program fails with a ReferenceError, because the compiler cannot check the claim.' },
    { level: 'intermediate', question: 'How do you use a JavaScript package that has no types?', answer: 'First look whether `@types/name` exists. Otherwise write a file such as `types/name.d.ts` with `declare module "name" { … }` and describe the functions used. As a first step, `declare module "name";` suppresses the error, but then everything is `any`. Better is a typed wrapper around the package, so that the uncertainty stays in one place.' },
    { level: 'advanced', question: 'What is the difference between declaring a module and augmenting one?', answer: 'If `declare module "x"` is in a global file without import and export, it describes the module completely and can replace existing types. If it is in a file that is itself a module, it extends the existing types of "x": interfaces are merged, and new names can be added. That is why `import "x"` or `export {}` is often necessary in extension files. Default exports and type aliases cannot be changed by this.' },
    { level: 'scenario', question: 'After updating to TypeScript 6, the project reports "Cannot find name \'process\'" and "Cannot find name \'describe\'". What has changed?', answer: 'Formerly, all packages under `node_modules/@types` were included automatically. Since version 6, the default for `types` is an empty list. Add what is needed explicitly, such as `"types": ["node", "vitest/globals"]`. In larger projects do this separately for application and tests, so that test functions are not available in the application. This has the advantage that fewer files are read and global names no longer appear by chance.' },
    { level: 'production', question: 'How do you ensure that the type declarations of your published library are correct?', answer: 'Generate them from the source with `declaration: true`, and do not write them by hand. Test them from outside: pack the library, install it in a test project without `skipLibCheck`, and run type tests with `expectTypeOf` for public functions, also for the oldest supported TypeScript version. Check the package with `@arethetypeswrong/cli`. An API report, such as from API Extractor, shows changes in reviews. Dependencies whose types appear in your declarations belong in `dependencies` or `peerDependencies`. Treat breaking type changes like others in versioning.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Describe a script', task: 'Write a `.d.ts` for a small JavaScript file with three functions.', expected: 'Wrong calls are reported, and no `any` occurs.' },
    { level: 'intermediate', title: 'Extend the window', task: 'Describe an analytics object on `window` that may be missing.', expected: 'Access is possible only with a check or `?.`.' },
    { level: 'advanced', title: 'Own package', task: 'Create a package with generated declarations and use it in a second project.', expected: 'Suggestions and documentation appear in the editor, and `skipLibCheck: false` reports nothing.' },
  ],
  quiz: [
    { question: 'What may a .d.ts file contain?', options: ['Functions with a body', 'Only types and declarations', 'Only interfaces', 'JSON'], answer: 1, explanation: 'It creates no JavaScript.' },
    { question: 'What does "declare const X: string" create at run time?', options: ['A variable X', 'Nothing', 'An empty text', 'An error'], answer: 1, explanation: 'It only claims that X exists.' },
    { question: 'What can be extended by module augmentation?', options: ['Type aliases', 'Interfaces', 'Constants', 'Default exports'], answer: 1, explanation: 'Interfaces with the same name are merged.' },
  ],
  diagrams: [],
};
